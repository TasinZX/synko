import { db } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { emitToTeam, emitToConversation } from "@/lib/socket-server";

function getUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return verifyToken(auth.slice(7));
}

function toDate(v: any): Date {
  if (!v) return new Date();
  const d = new Date(v);
  return isNaN(d.getTime()) ? new Date() : d;
}

export async function POST(req: Request) {
  const payload = getUser(req);
  if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const team = await db.team.findFirst({
    where: { members: { some: { userId: payload.userId } } },
  });
  if (!team) return Response.json({ error: "No team" }, { status: 404 });

  // Keep the extension-connected heartbeat fresh on every sync.
  await db.user.update({ where: { id: payload.userId }, data: { extensionConnectedAt: new Date() } });

  const body = await req.json();
  const { conversations, messages, fiverrUsername: syncingAccount } = body;

  let created = 0;
  let updated = 0;
  let messagesAdded = 0;
  const touchedConvIds = new Set<string>();

  // ---- Resolve or create the FiverrAccount record for the syncing account ----
  let fiverrAccountId: string | null = null;
  if (syncingAccount) {
    const account = await db.fiverrAccount.upsert({
      where: { fiverrUsername_teamId: { fiverrUsername: syncingAccount, teamId: team.id } },
      update: { isConnected: true, lastSyncAt: new Date() },
      create: { fiverrUsername: syncingAccount, teamId: team.id, isConnected: true, lastSyncAt: new Date() },
    });
    fiverrAccountId = account.id;
  }

  // ---- Upsert conversations (matched by Fiverr username) ----
  if (Array.isArray(conversations)) {
    for (const conv of conversations) {
      const username = conv.username || conv.displayName;
      if (!username) continue;

      const existing = await db.conversation.findFirst({
        where: { teamId: team.id, fiverrUsername: username },
      });

      if (existing) {
        await db.conversation.update({
          where: { id: existing.id },
          data: {
            fiverrConvId: conv.id || existing.fiverrConvId,
            lastMessageAt: conv.lastMessageAt ? toDate(conv.lastMessageAt) : existing.lastMessageAt,
            fiverrAccountId: fiverrAccountId || existing.fiverrAccountId,
          },
        });
        updated++;
        touchedConvIds.add(existing.id);
      } else {
        const c = await db.conversation.create({
          data: {
            teamId: team.id,
            fiverrUsername: username,
            fiverrConvId: conv.id || null,
            fiverrAccountId,
            subject: `Chat with ${conv.displayName || username}`,
            status: "NEW",
            lastMessageAt: conv.lastMessageAt ? toDate(conv.lastMessageAt) : null,
          },
        });
        created++;
        touchedConvIds.add(c.id);
      }
    }
  }

  // ---- Add messages, grouped by Fiverr conversation id ----
  if (Array.isArray(messages) && messages.length > 0) {
    const byConv: Record<string, any[]> = {};
    for (const msg of messages) {
      const cid = msg.conversationId || "unknown";
      (byConv[cid] ||= []).push(msg);
    }

    for (const [convKey, msgs] of Object.entries(byConv)) {
      // The message group key IS the participant username (stable join key).
      // Resolve by username first, then by fiverrConvId, then create.
      let conversation = await db.conversation.findFirst({
        where: { teamId: team.id, fiverrUsername: convKey },
      });

      if (!conversation) {
        conversation = await db.conversation.findFirst({
          where: { teamId: team.id, fiverrConvId: convKey },
        });
      }

      if (!conversation) {
        conversation = await db.conversation.create({
          data: {
            teamId: team.id,
            fiverrUsername: convKey !== "unknown" ? convKey : null,
            fiverrAccountId,
            subject: `Chat with ${convKey}`,
            status: "NEW",
          },
        });
        created++;
      }

      touchedConvIds.add(conversation.id);
      let latest: Date | null = null;

      // Batched dedup: load this conversation's existing messages once, plus any
      // globally-existing Fiverr message ids from this batch (one query each),
      // then insert all new rows with a single createMany. Avoids O(2N) queries.
      const incomingIds = msgs.map((m) => (m.id ? String(m.id) : null)).filter(Boolean) as string[];
      const [existing, existingGlobal] = await Promise.all([
        db.message.findMany({
          where: { conversationId: conversation.id },
          select: { fiverrMsgId: true, content: true },
        }),
        incomingIds.length
          ? db.message.findMany({ where: { fiverrMsgId: { in: incomingIds } }, select: { fiverrMsgId: true } })
          : Promise.resolve([]),
      ]);

      const haveId = new Set<string>(existingGlobal.map((e) => e.fiverrMsgId!).filter(Boolean));
      for (const e of existing) if (e.fiverrMsgId) haveId.add(e.fiverrMsgId);
      const haveContent = new Set<string>(existing.map((e) => e.content));

      const toCreate: any[] = [];
      for (const msg of msgs) {
        if (!msg.content || !String(msg.content).trim()) continue;
        const fiverrMsgId = msg.id ? String(msg.id) : null;
        const createdAt = toDate(msg.createdAt);
        if (!latest || createdAt > latest) latest = createdAt;

        if (fiverrMsgId && haveId.has(fiverrMsgId)) continue;
        if (!fiverrMsgId && haveContent.has(msg.content)) continue;

        toCreate.push({
          conversationId: conversation.id,
          content: String(msg.content),
          isFromClient: Boolean(msg.isFromClient),
          fiverrMsgId,
          createdAt,
          isSent: msg.isFromClient ? false : true,
        });
        if (fiverrMsgId) haveId.add(fiverrMsgId);
        haveContent.add(msg.content);
      }

      if (toCreate.length) {
        try {
          await db.message.createMany({ data: toCreate });
        } catch {
          // Fallback (e.g. a rare unique-id race): insert individually, skip dupes.
          for (const row of toCreate) {
            try { await db.message.create({ data: row }); } catch {}
          }
        }
        messagesAdded += toCreate.length;
      }

      if (latest) {
        await db.conversation.update({
          where: { id: conversation.id },
          data: { lastMessageAt: latest },
        });
      }
    }
  }

  // ---- Auto-assign new conversations (round-robin) ----
  const unassigned = await db.conversation.findMany({
    where: { teamId: team.id, assignedToId: null, status: "NEW" },
  });

  if (unassigned.length > 0) {
    const members = await db.teamMember.findMany({ where: { teamId: team.id } });
    if (members.length > 0) {
      const assignedCounts = await db.conversation.groupBy({
        by: ["assignedToId"],
        where: { teamId: team.id, assignedToId: { not: null } },
        _count: true,
      });
      const counts: Record<string, number> = {};
      for (const m of members) counts[m.userId] = 0;
      for (const a of assignedCounts) if (a.assignedToId) counts[a.assignedToId] = a._count;

      for (const conv of unassigned) {
        let minId = members[0].userId, minCount = Infinity;
        for (const [id, c] of Object.entries(counts)) if (c < minCount) { minCount = c; minId = id; }
        await db.conversation.update({
          where: { id: conv.id },
          data: { assignedToId: minId, status: "ASSIGNED" },
        });
        counts[minId]++;
      }
    }
  }

  // ---- Real-time: notify connected dashboards ----
  if (created > 0 || updated > 0 || messagesAdded > 0) {
    emitToTeam(team.id, "conversation:updated", { synced: true });
    for (const cid of touchedConvIds) {
      emitToConversation(cid, "message:created", { conversationId: cid });
    }
  }

  return Response.json({ ok: true, created, updated, messagesAdded });
}

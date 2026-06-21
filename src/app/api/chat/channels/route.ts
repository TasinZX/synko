import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";
import { ensureDefaultChannels } from "@/lib/chat";

// GET — channels the current user can see, with unread counts.
export async function GET() {
  try {
    const { team, userId } = await requireTeam();
    await ensureDefaultChannels(team.id);

    const channels = await db.channel.findMany({
      where: {
        teamId: team.id,
        archived: false,
        OR: [{ isPrivate: false, isDm: false }, { members: { some: { userId } } }],
      },
      include: {
        members: { include: { user: { select: { id: true, name: true, avatar: true } } } },
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    const result = await Promise.all(
      channels.map(async (c) => {
        const me = c.members.find((m) => m.userId === userId);
        const unread = await db.chatMessage.count({
          where: {
            channelId: c.id,
            parentId: null,
            userId: { not: userId },
            ...(me?.lastReadAt ? { createdAt: { gt: me.lastReadAt } } : {}),
          },
        });
        // For DMs, show the other person's name/avatar.
        const other = c.isDm ? c.members.find((m) => m.userId !== userId)?.user : null;
        return {
          id: c.id,
          name: other?.name || c.name,
          description: c.description,
          isPrivate: c.isPrivate,
          isDm: c.isDm,
          memberCount: c._count.members,
          dmAvatar: other?.avatar ?? null,
          unread,
        };
      })
    );

    return Response.json(result);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// POST — create a channel. Any team member can create.
export async function POST(req: Request) {
  try {
    const { team, userId } = await requireTeam();
    const { name, description, isPrivate, memberIds } = await req.json();
    if (!name?.trim()) return Response.json({ error: "Channel name is required" }, { status: 400 });

    const slug = name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

    const channel = await db.channel.create({
      data: {
        name: slug || name.trim(),
        description: description || null,
        isPrivate: !!isPrivate,
        teamId: team.id,
        createdById: userId,
      },
    });

    // Member set: creator + (for public, everyone; for private, selected ids + creator).
    let memberUserIds: string[];
    if (isPrivate) {
      memberUserIds = Array.from(new Set([userId, ...(Array.isArray(memberIds) ? memberIds : [])]));
    } else {
      const all = await db.teamMember.findMany({ where: { teamId: team.id }, select: { userId: true } });
      memberUserIds = all.map((m) => m.userId);
    }
    await db.channelMember.createMany({
      data: memberUserIds.map((uid) => ({ channelId: channel.id, userId: uid })),
    });

    return Response.json({ id: channel.id, name: channel.name }, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to create channel" }, { status: 400 });
  }
}

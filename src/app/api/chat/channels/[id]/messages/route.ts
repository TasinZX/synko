import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";
import { getAccessibleChannel, groupReactions } from "@/lib/chat";
import { getTyping } from "@/lib/typing";

// GET — list messages for a channel (top-level by default, or a thread via ?parentId).
// Also marks the channel read and returns who's currently typing. Supports ?search.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const parentId = searchParams.get("parentId");

    const messages = await db.chatMessage.findMany({
      where: {
        channelId: id,
        parentId: parentId ?? null,
        ...(search ? { content: { contains: search } } : {}),
      },
      include: {
        user: { select: { id: true, name: true, avatar: true } },
        reactions: { select: { emoji: true, userId: true } },
        _count: { select: { replies: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    // Mark channel read for this user (only for the main view, not thread/search).
    if (!parentId && !search) {
      await db.channelMember.updateMany({
        where: { channelId: id, userId },
        data: { lastReadAt: new Date() },
      });
    }

    return Response.json({
      messages: messages.map((m) => ({
        id: m.id,
        userId: m.user.id,
        userName: m.user.name,
        userAvatar: m.user.avatar,
        content: m.content,
        pinned: m.pinned,
        edited: !!m.editedAt,
        replyCount: m._count.replies,
        createdAt: m.createdAt,
        reactions: groupReactions(m.reactions, userId),
        mine: m.user.id === userId,
      })),
      typing: getTyping(id, userId),
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// POST — send a message { content, parentId? }. Mentions notify mentioned users.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const { content, parentId } = await req.json();
    if (!content?.trim()) return Response.json({ error: "Message is empty" }, { status: 400 });

    const message = await db.chatMessage.create({
      data: { channelId: id, userId, content: content.trim(), parentId: parentId || null },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });

    // @mentions → notifications for matching team members.
    const mentions = [...content.matchAll(/@([\w.]+)/g)].map((m) => m[1].toLowerCase());
    if (mentions.length) {
      const members = await db.teamMember.findMany({
        where: { teamId: team.id },
        include: { user: { select: { id: true, name: true } } },
      });
      const sender = members.find((m) => m.userId === userId)?.user.name || "Someone";
      for (const m of members) {
        if (m.userId === userId) continue;
        const handle = m.user.name.toLowerCase().replace(/\s+/g, "");
        const first = m.user.name.toLowerCase().split(" ")[0];
        if (mentions.some((mention) => handle.startsWith(mention) || mention === first)) {
          await db.notification.create({
            data: {
              userId: m.userId,
              title: `${sender} mentioned you in #${channel.name}`,
              body: content.trim().slice(0, 120),
              link: "/dashboard/chat",
            },
          });
        }
      }
    }

    return Response.json({
      id: message.id,
      userId: message.user.id,
      userName: message.user.name,
      userAvatar: message.user.avatar,
      content: message.content,
      createdAt: message.createdAt,
      reactions: [],
      replyCount: 0,
      mine: true,
    }, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to send" }, { status: 400 });
  }
}

import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

// POST — toggle a reaction { emoji } on a message for the current user.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const { emoji } = await req.json();
    if (!emoji) return Response.json({ error: "Emoji required" }, { status: 400 });

    const msg = await db.chatMessage.findFirst({ where: { id, channel: { teamId: team.id } }, select: { id: true } });
    if (!msg) return Response.json({ error: "Not found" }, { status: 404 });

    const existing = await db.chatReaction.findUnique({
      where: { messageId_userId_emoji: { messageId: id, userId, emoji } },
    });
    if (existing) {
      await db.chatReaction.delete({ where: { id: existing.id } });
      return Response.json({ ok: true, reacted: false });
    }
    await db.chatReaction.create({ data: { messageId: id, userId, emoji } });
    return Response.json({ ok: true, reacted: true });
  } catch {
    return Response.json({ error: "Failed to react" }, { status: 400 });
  }
}

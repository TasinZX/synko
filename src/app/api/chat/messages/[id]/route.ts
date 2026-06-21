import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";
import { canModerate } from "@/lib/chat";

async function loadMessage(id: string, teamId: string) {
  return db.chatMessage.findFirst({
    where: { id, channel: { teamId } },
    include: { channel: { select: { createdById: true } } },
  });
}

// PATCH — edit own message { content }, or pin/unpin { pinned } (author/creator/mod).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role, userId } = await requireTeam();
    const { id } = await params;
    const msg = await loadMessage(id, team.id);
    if (!msg) return Response.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();

    if (body.content !== undefined) {
      if (msg.userId !== userId) return Response.json({ error: "You can only edit your own messages" }, { status: 403 });
      if (!body.content.trim()) return Response.json({ error: "Message is empty" }, { status: 400 });
      const updated = await db.chatMessage.update({ where: { id }, data: { content: body.content.trim(), editedAt: new Date() } });
      return Response.json({ ok: true, content: updated.content, edited: true });
    }

    if (body.pinned !== undefined) {
      const allowed = msg.userId === userId || msg.channel.createdById === userId || canModerate(role);
      if (!allowed) return Response.json({ error: "Not allowed to pin" }, { status: 403 });
      await db.chatMessage.update({ where: { id }, data: { pinned: !!body.pinned } });
      return Response.json({ ok: true, pinned: !!body.pinned });
    }

    return Response.json({ error: "Nothing to update" }, { status: 400 });
  } catch {
    return Response.json({ error: "Failed to update message" }, { status: 400 });
  }
}

// DELETE — author or owner/manager.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role, userId } = await requireTeam();
    const { id } = await params;
    const msg = await loadMessage(id, team.id);
    if (!msg) return Response.json({ error: "Not found" }, { status: 404 });
    if (msg.userId !== userId && !canModerate(role)) {
      return Response.json({ error: "You can't delete this message" }, { status: 403 });
    }
    await db.chatMessage.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to delete message" }, { status: 400 });
  }
}

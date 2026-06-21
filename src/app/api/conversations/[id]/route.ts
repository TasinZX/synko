import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { getConversation, updateConversation } from "@/lib/conversations";
import { emitToTeam } from "@/lib/socket-server";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;
    const conversation = await getConversation(id, team.id);
    if (!conversation) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    return Response.json(conversation);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;
    const body = await req.json();

    const conversation = await updateConversation(id, team.id, {
      status: body.status,
      assignedToId: body.assignedToId,
      subject: body.subject,
      priority: body.priority,
    });

    emitToTeam(team.id, "conversation:updated", { id });

    const actor = await getCurrentUser();
    const convoLabel = conversation.fiverrUsername || conversation.subject || "a conversation";
    if (body.assignedToId !== undefined) {
      const assignee = body.assignedToId
        ? await db.user.findUnique({ where: { id: body.assignedToId }, select: { name: true } })
        : null;
      await logActivity({
        teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone",
        type: "assign", target: convoLabel,
        content: assignee ? `Assigned ${convoLabel} to ${assignee.name}` : `Unassigned ${convoLabel}`,
      });
    }
    if (body.status !== undefined) {
      await logActivity({
        teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone",
        type: "status", target: convoLabel,
        content: `Changed ${convoLabel} status to ${body.status}`,
      });
    }
    return Response.json(conversation);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// Delete a conversation (and its messages/notes/tags via cascade). OWNER only.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER") {
      return Response.json({ error: "Only the owner can delete conversations" }, { status: 403 });
    }
    const { id } = await params;
    const convo = await db.conversation.findFirst({ where: { id, teamId: team.id } });
    if (!convo) return Response.json({ error: "Not found" }, { status: 404 });

    await db.conversation.delete({ where: { id } });
    emitToTeam(team.id, "conversation:updated", { id, deleted: true });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

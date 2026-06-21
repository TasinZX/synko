import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { approveDraft, rejectDraft } from "@/lib/conversations";
import { emitToTeam, emitToConversation } from "@/lib/socket-server";
import { logActivity } from "@/lib/audit";

// PATCH = approve a draft (OWNER / MANAGER only). Approving makes the reply
// eligible for the extension to deliver to Fiverr — nothing is sent before this.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Only owners and managers can approve replies" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const actor = await getCurrentUser();

    if (body.action === "reject") {
      const result = await rejectDraft(id, team.id);
      if (!result) return Response.json({ error: "Draft not found" }, { status: 404 });
      emitToTeam(team.id, "message:rejected", { id });
      await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "reject", target: result.conversationId, content: "Rejected a draft reply" });
      return Response.json(result);
    }

    const message = await approveDraft(id, team.id);
    if (!message) return Response.json({ error: "Draft not found" }, { status: 404 });

    emitToTeam(team.id, "message:approved", { id });
    emitToConversation(message.conversationId, "message:approved", message);
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "approve", target: message.conversationId, content: "Approved a draft reply", metadata: { status: "Sent" } });
    return Response.json(message);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// DELETE = reject a draft (OWNER / MANAGER only).
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Only owners and managers can reject replies" }, { status: 403 });
    }
    const { id } = await params;
    const result = await rejectDraft(id, team.id);
    if (!result) return Response.json({ error: "Draft not found" }, { status: 404 });
    emitToTeam(team.id, "message:rejected", { id });
    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "reject", target: result.conversationId, content: "Rejected a draft reply" });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

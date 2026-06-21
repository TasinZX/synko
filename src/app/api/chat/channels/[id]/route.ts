import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";
import { canModerate } from "@/lib/chat";

async function loadChannel(id: string, teamId: string) {
  return db.channel.findFirst({ where: { id, teamId } });
}

// PATCH — edit name/description/privacy, or archive. Creator or owner/manager only.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role, userId } = await requireTeam();
    const { id } = await params;
    const channel = await loadChannel(id, team.id);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });
    if (channel.createdById !== userId && !canModerate(role)) {
      return Response.json({ error: "You can't edit this channel" }, { status: 403 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) {
      data.name = body.name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    }
    if (body.description !== undefined) data.description = body.description || null;
    if (body.isPrivate !== undefined) data.isPrivate = !!body.isPrivate;
    if (body.archived !== undefined) data.archived = !!body.archived;

    const updated = await db.channel.update({ where: { id }, data });
    return Response.json(updated);
  } catch {
    return Response.json({ error: "Failed to update channel" }, { status: 400 });
  }
}

// DELETE — creator or owner/manager only.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role, userId } = await requireTeam();
    const { id } = await params;
    const channel = await loadChannel(id, team.id);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });
    if (channel.createdById !== userId && !canModerate(role)) {
      return Response.json({ error: "You can't delete this channel" }, { status: 403 });
    }
    await db.channel.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to delete channel" }, { status: 400 });
  }
}

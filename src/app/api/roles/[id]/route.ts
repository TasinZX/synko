import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

// PATCH — update a custom role.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { id } = await params;
    const existing = await db.customRole.findFirst({ where: { id, teamId: team.id } });
    if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

    const { name, description, permissions, color } = await req.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description;
    if (permissions !== undefined) data.permissions = JSON.stringify(permissions);
    if (color !== undefined) data.color = color;

    const updated = await db.customRole.update({ where: { id }, data });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: existing.name, content: `Updated custom role "${existing.name}"` });

    return Response.json(updated);
  } catch {
    return Response.json({ error: "Failed to update role" }, { status: 500 });
  }
}

// DELETE — remove a custom role.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { id } = await params;
    const existing = await db.customRole.findFirst({ where: { id, teamId: team.id } });
    if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

    await db.customRole.delete({ where: { id } });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: existing.name, content: `Deleted custom role "${existing.name}"` });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to delete role" }, { status: 500 });
  }
}

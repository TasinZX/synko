import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { team, role } = await requireTeam();
    if (role === "AGENT") return Response.json({ error: "Forbidden" }, { status: 403 });

    const existing = await db.automationRule.findFirst({ where: { id, teamId: team.id } });
    if (!existing) return Response.json({ error: "Rule not found" }, { status: 404 });

    const body = await req.json();
    const rule = await db.automationRule.update({ where: { id }, data: body });

    if (body.enabled !== undefined && body.enabled !== existing.enabled) {
      const actor = await getCurrentUser();
      await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "auto_route", target: rule.name, content: `${body.enabled ? "Enabled" : "Disabled"} automation rule "${rule.name}"` });
    }

    return Response.json(rule);
  } catch {
    return Response.json({ error: "Failed to update rule" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { team, role } = await requireTeam();
    if (role === "AGENT") return Response.json({ error: "Forbidden" }, { status: 403 });

    const existing = await db.automationRule.findFirst({ where: { id, teamId: team.id } });
    if (!existing) return Response.json({ error: "Rule not found" }, { status: 404 });

    await db.automationRule.delete({ where: { id } });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "auto_route", target: existing.name, content: `Deleted automation rule "${existing.name}"` });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to delete rule" }, { status: 500 });
  }
}

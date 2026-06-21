import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();
    const rules = await db.automationRule.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(rules);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role === "AGENT") return Response.json({ error: "Only owners and managers can create rules" }, { status: 403 });

    const { name, description, type, trigger, action, enabled, fiverrAccountId } = await req.json();
    if (!name || !type || !trigger || !action) return Response.json({ error: "Missing required fields" }, { status: 400 });

    const rule = await db.automationRule.create({
      data: { teamId: team.id, name, description: description || "", type, trigger, action, enabled: enabled ?? true, fiverrAccountId: fiverrAccountId || null },
    });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "auto_route", target: name, content: `Created automation rule "${name}"` });

    return Response.json(rule, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to create rule" }, { status: 500 });
  }
}

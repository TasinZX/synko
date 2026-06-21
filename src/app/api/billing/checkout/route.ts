import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { getPlan } from "@/lib/plans";

// POST — TEST-MODE checkout. No payment gateway is involved: this simply
// records the selected plan on the team. Swap the body for a real Stripe
// session creation + webhook later; the plan-application logic stays the same.
export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER") {
      return Response.json({ error: "Only the team owner can change the plan" }, { status: 403 });
    }

    const { plan: planId, billing } = await req.json();
    const plan = getPlan(planId);
    if (!plan) return Response.json({ error: "Unknown plan" }, { status: 400 });

    await db.team.update({ where: { id: team.id }, data: { plan: plan.enumValue } });

    const actor = await getCurrentUser();
    await logActivity({
      teamId: team.id,
      actorId: actor?.id,
      actorName: actor?.name || "Someone",
      type: "member",
      target: plan.name,
      content: `Switched the team to the ${plan.name} plan${billing === "annual" ? " (annual)" : ""} (test mode)`,
    });

    return Response.json({ ok: true, plan: plan.enumValue, testMode: true });
  } catch {
    return Response.json({ error: "Checkout failed" }, { status: 400 });
  }
}

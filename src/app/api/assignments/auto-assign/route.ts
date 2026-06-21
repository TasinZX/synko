import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

// POST — auto-assign a conversation to the best available agent.
// Body: { conversationId } — assigns based on team's routingMode setting.
export async function POST(req: Request) {
  try {
    const { team } = await requireTeam();
    const { conversationId } = await req.json();
    if (!conversationId) return Response.json({ error: "conversationId required" }, { status: 400 });

    const conversation = await db.conversation.findFirst({ where: { id: conversationId, teamId: team.id } });
    if (!conversation) return Response.json({ error: "Conversation not found" }, { status: 404 });

    const settings = await db.teamSettings.findUnique({ where: { teamId: team.id } });
    const routingMode = settings?.routingMode || "round_robin";

    const agents = await db.teamMember.findMany({
      where: { teamId: team.id, role: { in: ["AGENT", "MANAGER"] }, suspended: false, status: { not: "offline" } },
      include: { user: { select: { id: true, name: true } } },
    });

    if (agents.length === 0) return Response.json({ error: "No available agents" }, { status: 422 });

    let chosen;

    if (routingMode === "least_busy") {
      const loads = await Promise.all(
        agents.map(async (a) => {
          const count = await db.conversation.count({ where: { teamId: team.id, assignedToId: a.user.id, status: { in: ["NEW", "ASSIGNED", "PENDING"] } } });
          return { agent: a, load: count, capacity: a.maxCapacity };
        })
      );
      const available = loads.filter((l) => l.load < l.capacity);
      if (available.length === 0) return Response.json({ error: "All agents at capacity" }, { status: 422 });
      available.sort((a, b) => a.load / a.capacity - b.load / b.capacity);
      chosen = available[0].agent;
    } else {
      // round_robin: pick the agent who was assigned longest ago
      const sorted = await Promise.all(
        agents.map(async (a) => {
          const last = await db.conversation.findFirst({ where: { teamId: team.id, assignedToId: a.user.id }, orderBy: { updatedAt: "desc" }, select: { updatedAt: true } });
          return { agent: a, lastAssigned: last?.updatedAt || new Date(0) };
        })
      );
      sorted.sort((a, b) => a.lastAssigned.getTime() - b.lastAssigned.getTime());
      chosen = sorted[0].agent;
    }

    await db.conversation.update({ where: { id: conversationId }, data: { assignedToId: chosen.user.id, status: "ASSIGNED" } });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: "System", type: "assignment", target: conversation.fiverrUsername || conversationId, content: `Auto-assigned to ${chosen.user.name} (${routingMode})` });

    return Response.json({ assignedTo: { id: chosen.user.id, name: chosen.user.name }, routingMode });
  } catch (e) {
    console.error("Auto-assign error:", e);
    return Response.json({ error: "Failed to auto-assign" }, { status: 500 });
  }
}

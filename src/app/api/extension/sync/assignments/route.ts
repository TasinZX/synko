import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

// GET — extension polls this to get current assignment state for syncing.
export async function GET() {
  try {
    const { team } = await requireTeam();

    const assignments = await db.conversation.findMany({
      where: { teamId: team.id, assignedToId: { not: null }, status: { in: ["ASSIGNED", "PENDING"] } },
      select: {
        id: true,
        fiverrUsername: true,
        fiverrConvId: true,
        subject: true,
        status: true,
        priority: true,
        assignedTo: { select: { id: true, name: true, email: true } },
        lastMessageAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    const agents = await db.teamMember.findMany({
      where: { teamId: team.id, role: { in: ["AGENT", "MANAGER"] } },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return Response.json({
      assignments,
      agents: agents.map((a) => ({
        userId: a.user.id,
        name: a.user.name,
        email: a.user.email,
        role: a.role,
        status: a.status,
        maxCapacity: a.maxCapacity,
      })),
      syncedAt: new Date().toISOString(),
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

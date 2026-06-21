import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// GET — list all agents with their availability status and workload.
export async function GET() {
  try {
    const { team } = await requireTeam();
    const members = await db.teamMember.findMany({
      where: { teamId: team.id, role: { in: ["AGENT", "MANAGER"] } },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
    });

    const result = await Promise.all(
      members.map(async (m) => {
        const activeCount = await db.conversation.count({ where: { teamId: team.id, assignedToId: m.user.id, status: { in: ["NEW", "ASSIGNED", "PENDING"] } } });
        return {
          memberId: m.id,
          userId: m.user.id,
          name: m.user.name,
          email: m.user.email,
          avatar: m.user.avatar,
          role: m.role,
          status: m.status,
          suspended: m.suspended,
          maxCapacity: m.maxCapacity,
          activeConversations: activeCount,
          utilizationPct: Math.round((activeCount / m.maxCapacity) * 100),
          lastActiveAt: m.lastActiveAt,
          instructions: m.instructions,
          responsibilities: m.responsibilities,
        };
      })
    );

    return Response.json(result);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// PATCH — update current user's availability status.
export async function PATCH(req: Request) {
  try {
    const { team } = await requireTeam();
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { status } = await req.json();
    if (!["online", "away", "offline"].includes(status)) {
      return Response.json({ error: "Invalid status" }, { status: 400 });
    }

    const member = await db.teamMember.findFirst({ where: { userId: user.id, teamId: team.id } });
    if (!member) return Response.json({ error: "Not a team member" }, { status: 404 });

    await db.teamMember.update({
      where: { id: member.id },
      data: { status, lastActiveAt: status === "online" ? new Date() : member.lastActiveAt },
    });

    return Response.json({ status });
  } catch {
    return Response.json({ error: "Failed to update status" }, { status: 500 });
  }
}

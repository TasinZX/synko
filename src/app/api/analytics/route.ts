import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(todayStart);
    monthStart.setDate(monthStart.getDate() - 30);

    const [
      totalConversations,
      activeConversations,
      closedConversations,
      pendingApprovals,
      totalMessages,
      messagesToday,
      messagesThisWeek,
      teamMembers,
      conversationsByStatus,
      recentConversations,
      messagesByDay,
    ] = await Promise.all([
      db.conversation.count({ where: { teamId: team.id } }),
      db.conversation.count({ where: { teamId: team.id, status: { in: ["NEW", "ASSIGNED", "PENDING"] } } }),
      db.conversation.count({ where: { teamId: team.id, status: "CLOSED" } }),
      db.conversation.count({ where: { teamId: team.id, status: "PENDING" } }),
      db.message.count({ where: { conversation: { teamId: team.id } } }),
      db.message.count({ where: { conversation: { teamId: team.id }, createdAt: { gte: todayStart } } }),
      db.message.count({ where: { conversation: { teamId: team.id }, createdAt: { gte: weekStart } } }),
      db.teamMember.count({ where: { teamId: team.id } }),
      db.conversation.groupBy({
        by: ["status"],
        where: { teamId: team.id },
        _count: true,
      }),
      db.conversation.findMany({
        where: { teamId: team.id },
        include: {
          assignedTo: { select: { name: true } },
          _count: { select: { messages: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      // Messages per day for last 7 days
      db.message.findMany({
        where: { conversation: { teamId: team.id }, createdAt: { gte: weekStart } },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    // Aggregate messages by day
    const dailyMessages: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayStart);
      d.setDate(d.getDate() - i);
      dailyMessages[d.toISOString().split("T")[0]] = 0;
    }
    for (const msg of messagesByDay) {
      const day = msg.createdAt.toISOString().split("T")[0];
      if (dailyMessages[day] !== undefined) dailyMessages[day]++;
    }

    // Agent performance
    const agentStats = await db.conversation.groupBy({
      by: ["assignedToId"],
      where: { teamId: team.id, assignedToId: { not: null } },
      _count: true,
    });

    const agentDetails = await Promise.all(
      agentStats.map(async (a) => {
        const user = await db.user.findUnique({
          where: { id: a.assignedToId! },
          select: { name: true, email: true },
        });
        const msgCount = await db.message.count({
          where: { senderId: a.assignedToId!, conversation: { teamId: team.id } },
        });
        return {
          name: user?.name || "Unknown",
          email: user?.email || "",
          conversations: a._count,
          messagesSent: msgCount,
        };
      })
    );

    const statusBreakdown = conversationsByStatus.map((s) => ({
      status: s.status,
      count: s._count,
    }));

    return Response.json({
      overview: {
        totalConversations,
        activeConversations,
        closedConversations,
        pendingApprovals,
        totalMessages,
        messagesToday,
        messagesThisWeek,
        teamMembers,
      },
      statusBreakdown,
      dailyMessages: Object.entries(dailyMessages).map(([date, count]) => ({ date, count })),
      agentPerformance: agentDetails,
      recentConversations: recentConversations.map((c) => ({
        id: c.id,
        subject: c.subject,
        fiverrUsername: c.fiverrUsername,
        status: c.status,
        assignedTo: c.assignedTo?.name || null,
        messageCount: c._count.messages,
        updatedAt: c.updatedAt,
      })),
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

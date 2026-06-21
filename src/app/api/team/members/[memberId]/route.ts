import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

// GET — full profile + activity stats for one member.
export async function GET(_req: Request, { params }: { params: Promise<{ memberId: string }> }) {
  try {
    const { team } = await requireTeam();
    const { memberId } = await params;

    const member = await db.teamMember.findFirst({
      where: { id: memberId, teamId: team.id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true, department: true, position: true, bio: true, createdAt: true } },
      },
    });
    if (!member) return Response.json({ error: "Not found" }, { status: 404 });

    const userId = member.user.id;
    const [assignedActive, totalHandled, messagesSent, recent] = await Promise.all([
      db.conversation.count({ where: { teamId: team.id, assignedToId: userId, status: { in: ["NEW", "ASSIGNED", "PENDING"] } } }),
      db.conversation.count({ where: { teamId: team.id, assignedToId: userId } }),
      db.message.count({ where: { senderId: userId, conversation: { teamId: team.id } } }),
      db.auditLog.findMany({ where: { teamId: team.id, actorId: userId }, orderBy: { createdAt: "desc" }, take: 6 }),
    ]);

    const assignedConversations = await db.conversation.findMany({
      where: { teamId: team.id, assignedToId: userId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, fiverrUsername: true, subject: true, status: true, updatedAt: true },
    });

    return Response.json({
      id: member.id,
      role: member.role,
      status: member.status,
      suspended: member.suspended,
      instructions: member.instructions,
      responsibilities: member.responsibilities,
      maxCapacity: member.maxCapacity,
      lastActiveAt: member.lastActiveAt,
      joinedAt: member.createdAt,
      user: member.user,
      stats: { assignedActive, totalHandled, messagesSent },
      assignedConversations,
      recentActivity: recent.map((r) => ({ id: r.id, type: r.type, content: r.content, target: r.target, timestamp: r.createdAt })),
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// PATCH — change role (OWNER only) and/or suspend status (OWNER/MANAGER).
export async function PATCH(req: Request, { params }: { params: Promise<{ memberId: string }> }) {
  try {
    const { team, role } = await requireTeam();
    const { memberId } = await params;
    const body = await req.json();
    const actor = await getCurrentUser();

    const target = await db.teamMember.findFirst({
      where: { id: memberId, teamId: team.id },
      include: { user: { select: { name: true } } },
    });
    if (!target) return Response.json({ error: "Not found" }, { status: 404 });
    if (target.role === "OWNER") return Response.json({ error: "The owner can't be modified" }, { status: 403 });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const memberData: Record<string, any> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userData: Record<string, any> = {};
    const logs: string[] = [];

    if (body.role !== undefined) {
      if (role !== "OWNER") return Response.json({ error: "Only owners can change roles" }, { status: 403 });
      memberData.role = body.role;
      logs.push(`Changed ${target.user.name}'s role to ${body.role}`);
    }
    if (body.suspended !== undefined) {
      if (role !== "OWNER" && role !== "MANAGER") return Response.json({ error: "Insufficient permissions" }, { status: 403 });
      memberData.suspended = body.suspended;
      logs.push(`${body.suspended ? "Suspended" : "Reactivated"} ${target.user.name}`);
    }
    if (body.status !== undefined) memberData.status = body.status;
    if (body.instructions !== undefined) memberData.instructions = body.instructions;
    if (body.responsibilities !== undefined) memberData.responsibilities = body.responsibilities;
    if (body.maxCapacity !== undefined) memberData.maxCapacity = body.maxCapacity;

    // User profile fields (name, department, position, bio)
    if (body.name !== undefined) userData.name = body.name;
    if (body.department !== undefined) userData.department = body.department;
    if (body.position !== undefined) userData.position = body.position;
    if (body.bio !== undefined) userData.bio = body.bio;

    if (Object.keys(userData).length > 0) {
      await db.user.update({ where: { id: target.userId }, data: userData });
      if (body.position) logs.push(`Updated ${target.user.name}'s title to "${body.position}"`);
    }

    const updated = await db.teamMember.update({
      where: { id: memberId },
      data: memberData,
      include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true, position: true, bio: true } } },
    });

    for (const content of logs) {
      await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: target.user.name, content });
    }

    return Response.json(updated);
  } catch {
    return Response.json({ error: "Failed to update member" }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ memberId: string }> }) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { memberId } = await params;
    const target = await db.teamMember.findFirst({
      where: { id: memberId, teamId: team.id },
      include: { user: { select: { name: true } } },
    });
    if (!target) return Response.json({ error: "Not found" }, { status: 404 });
    if (target.role === "OWNER") return Response.json({ error: "The owner can't be removed" }, { status: 403 });

    await db.teamMember.delete({ where: { id: memberId } });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: target.user.name, content: `Removed ${target.user.name} from the team` });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to remove member" }, { status: 400 });
  }
}

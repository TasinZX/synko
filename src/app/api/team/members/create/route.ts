import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

// POST — directly create a team member (user account + membership in one step).
// Used by team owners/managers to manually add agents.
export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { name, email, password, memberRole, department, position, bio, instructions, responsibilities, maxCapacity } = await req.json();
    if (!name || !email) return Response.json({ error: "Name and email are required" }, { status: 400 });

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      const alreadyMember = await db.teamMember.findFirst({ where: { userId: existing.id, teamId: team.id } });
      if (alreadyMember) return Response.json({ error: "This user is already a team member" }, { status: 409 });

      const member = await db.teamMember.create({
        data: {
          userId: existing.id,
          teamId: team.id,
          role: memberRole || "AGENT",
          status: "offline",
          instructions: instructions || null,
          responsibilities: responsibilities || null,
          maxCapacity: maxCapacity || 10,
        },
        include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true, position: true, bio: true } } },
      });

      const actor = await getCurrentUser();
      await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: name, content: `Added existing user ${name} as ${memberRole || "AGENT"}` });

      return Response.json(member, { status: 201 });
    }

    const passwordHash = await bcrypt.hash(password || "changeme123", 12);
    const user = await db.user.create({
      data: { name, email, passwordHash, department: department || null, position: position || null, bio: bio || null },
    });

    const member = await db.teamMember.create({
      data: {
        userId: user.id,
        teamId: team.id,
        role: memberRole || "AGENT",
        status: "offline",
        instructions: instructions || null,
        responsibilities: responsibilities || null,
        maxCapacity: maxCapacity || 10,
      },
      include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true, position: true, bio: true } } },
    });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: name, content: `Created ${name} (${email}) as ${memberRole || "AGENT"}` });

    return Response.json(member, { status: 201 });
  } catch (e) {
    console.error("Create member error:", e);
    return Response.json({ error: "Failed to create member" }, { status: 500 });
  }
}

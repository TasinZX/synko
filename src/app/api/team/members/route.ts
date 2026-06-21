import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";
import { randomBytes } from "crypto";

export async function GET() {
  try {
    const { team } = await requireTeam();
    const members = await db.teamMember.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatar: true, department: true, position: true, bio: true },
        },
      },
    });
    return Response.json(members);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { email, memberRole } = await req.json();
    if (!email) return Response.json({ error: "Email required" }, { status: 400 });

    const token = randomBytes(32).toString("hex");
    const invitation = await db.invitation.create({
      data: {
        email,
        role: memberRole || "AGENT",
        teamId: team.id,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: email, content: `Invited ${email} as ${memberRole || "AGENT"}` });

    return Response.json({ invitation, inviteLink: `/invite/${token}` });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

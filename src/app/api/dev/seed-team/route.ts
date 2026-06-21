import { requireTeam } from "@/lib/team";
import { hashPassword } from "@/lib/auth";
import { db } from "@/lib/db";

// Dev-only: seeds demo team members (with rich profiles) into the current team
// and spreads some existing conversations across them so the Team/Workload
// views feel alive. Idempotent — re-running won't create duplicates.
const DEMO_MEMBERS = [
  { name: "Alex Kim", email: "alex@synko.team", role: "AGENT", status: "online", department: "Engineering", position: "Senior Support Agent", bio: "Handles technical and API-related client conversations. 4 years in dev support." },
  { name: "Jessica Lee", email: "jessica@synko.team", role: "AGENT", status: "online", department: "Design", position: "Design Support Specialist", bio: "Specializes in logo, branding, and creative deliverable conversations." },
  { name: "Mike Davis", email: "mike@synko.team", role: "MANAGER", status: "away", department: "Operations", position: "Team Lead", bio: "Leads the support team, owns escalations and approval reviews." },
  { name: "Priya Sharma", email: "priya@synko.team", role: "AGENT", status: "offline", department: "Customer Success", position: "Customer Success Agent", bio: "Focuses on onboarding new clients and follow-ups after delivery." },
];

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Not available in production" }, { status: 403 });
  }
  try {
    const { team } = await requireTeam();
    const passwordHash = await hashPassword("password123");
    const createdUserIds: string[] = [];

    for (const m of DEMO_MEMBERS) {
      let user = await db.user.findUnique({ where: { email: m.email } });
      if (!user) {
        user = await db.user.create({
          data: {
            email: m.email,
            name: m.name,
            passwordHash,
            department: m.department,
            position: m.position,
            bio: m.bio,
            onboardedAt: new Date(),
          },
        });
      } else {
        user = await db.user.update({
          where: { id: user.id },
          data: { department: m.department, position: m.position, bio: m.bio },
        });
      }
      createdUserIds.push(user.id);

      const existing = await db.teamMember.findUnique({
        where: { userId_teamId: { userId: user.id, teamId: team.id } },
      });
      if (!existing) {
        await db.teamMember.create({
          data: { userId: user.id, teamId: team.id, role: m.role as "AGENT" | "MANAGER", status: m.status },
        });
      } else {
        await db.teamMember.update({ where: { id: existing.id }, data: { status: m.status, role: m.role as "AGENT" | "MANAGER" } });
      }
    }

    // Spread some conversations across the demo members so workload isn't empty.
    const convos = await db.conversation.findMany({
      where: { teamId: team.id },
      orderBy: { updatedAt: "desc" },
      take: 16,
    });
    let i = 0;
    for (const c of convos) {
      const assignee = createdUserIds[i % createdUserIds.length];
      await db.conversation.update({
        where: { id: c.id },
        data: { assignedToId: assignee, status: c.status === "NEW" ? "ASSIGNED" : c.status },
      });
      i++;
    }

    return Response.json({ ok: true, members: createdUserIds.length, conversationsAssigned: convos.length });
  } catch (e) {
    console.error("Seed team error:", e);
    return Response.json({ error: "Seed failed" }, { status: 500 });
  }
}

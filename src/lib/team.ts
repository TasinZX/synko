import { db } from "./db";
import { getCurrentUser } from "./auth";

export async function getUserTeam() {
  const user = await getCurrentUser();
  if (!user) return null;

  const membership = await db.teamMember.findFirst({
    where: { userId: user.id },
    include: {
      team: {
        include: {
          members: { include: { user: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!membership) return null;

  return { ...membership.team, currentRole: membership.role };
}

export async function requireTeam() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const membership = await db.teamMember.findFirst({
    where: { userId: user.id },
    include: {
      team: {
        include: {
          members: { include: { user: true } },
        },
      },
    },
  });

  if (!membership) throw new Error("No team found");

  return {
    team: membership.team,
    role: membership.role,
    userId: user.id,
  };
}

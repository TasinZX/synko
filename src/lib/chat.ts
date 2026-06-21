import { db } from "./db";

/**
 * Ensures the team has at least a #general channel. Lazily seeds it (with all
 * current team members) the first time chat is opened, so the UI is never empty.
 */
export async function ensureDefaultChannels(teamId: string) {
  const count = await db.channel.count({ where: { teamId } });
  if (count > 0) return;

  const teamMembers = await db.teamMember.findMany({ where: { teamId }, select: { userId: true } });
  const owner = await db.team.findUnique({ where: { id: teamId }, select: { ownerId: true } });

  for (const name of ["general", "random"]) {
    const channel = await db.channel.create({
      data: { name, teamId, createdById: owner?.ownerId ?? teamMembers[0]?.userId ?? "", description: name === "general" ? "Team-wide announcements and discussion" : "Off-topic chatter" },
    });
    if (teamMembers.length) {
      await db.channelMember.createMany({
        data: teamMembers.map((m) => ({ channelId: channel.id, userId: m.userId })),
      });
    }
  }
}

/**
 * Returns the channel if the user may access it (public channel in their team,
 * or a private/DM channel they're a member of). Returns null otherwise.
 */
export async function getAccessibleChannel(channelId: string, teamId: string, userId: string) {
  const channel = await db.channel.findFirst({
    where: { id: channelId, teamId },
    include: { members: { select: { userId: true, lastReadAt: true } } },
  });
  if (!channel) return null;
  const isMember = channel.members.some((m) => m.userId === userId);
  if ((channel.isPrivate || channel.isDm) && !isMember) return null;
  return channel;
}

export function canModerate(role: string) {
  return role === "OWNER" || role === "MANAGER";
}

/** Groups raw reactions into { emoji, count, userIds, reacted } for the current user. */
export function groupReactions(
  reactions: { emoji: string; userId: string }[],
  currentUserId: string
) {
  const map = new Map<string, { emoji: string; count: number; reacted: boolean }>();
  for (const r of reactions) {
    const e = map.get(r.emoji) || { emoji: r.emoji, count: 0, reacted: false };
    e.count += 1;
    if (r.userId === currentUserId) e.reacted = true;
    map.set(r.emoji, e);
  }
  return [...map.values()];
}

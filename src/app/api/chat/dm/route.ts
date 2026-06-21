import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

// POST — get or create a 1:1 DM channel with { userId }. Returns the channel id.
export async function POST(req: Request) {
  try {
    const { team, userId } = await requireTeam();
    const { userId: otherId } = await req.json();
    if (!otherId || otherId === userId) return Response.json({ error: "Invalid user" }, { status: 400 });

    const onTeam = await db.teamMember.findFirst({ where: { teamId: team.id, userId: otherId } });
    if (!onTeam) return Response.json({ error: "User is not on this team" }, { status: 400 });

    // Find an existing DM that includes exactly these two users.
    const candidates = await db.channel.findMany({
      where: { teamId: team.id, isDm: true, members: { some: { userId } } },
      include: { members: { select: { userId: true } } },
    });
    const existing = candidates.find(
      (c) => c.members.length === 2 && c.members.some((m) => m.userId === otherId)
    );
    if (existing) return Response.json({ id: existing.id });

    const channel = await db.channel.create({
      data: { name: "dm", isDm: true, isPrivate: true, teamId: team.id, createdById: userId },
    });
    await db.channelMember.createMany({
      data: [{ channelId: channel.id, userId }, { channelId: channel.id, userId: otherId }],
    });
    return Response.json({ id: channel.id }, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to start conversation" }, { status: 400 });
  }
}

import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";
import { getAccessibleChannel } from "@/lib/chat";

// GET — members of a channel.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const members = await db.channelMember.findMany({
      where: { channelId: id },
      include: { user: { select: { id: true, name: true, avatar: true, position: true } } },
    });
    return Response.json(members.map((m) => ({ userId: m.user.id, name: m.user.name, avatar: m.user.avatar, position: m.user.position })));
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// POST — add a member { userId }.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const { userId: addId } = await req.json();
    // Confirm target is on the team.
    const onTeam = await db.teamMember.findFirst({ where: { teamId: team.id, userId: addId } });
    if (!onTeam) return Response.json({ error: "User is not on this team" }, { status: 400 });

    await db.channelMember.upsert({
      where: { channelId_userId: { channelId: id, userId: addId } },
      create: { channelId: id, userId: addId },
      update: {},
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to add member" }, { status: 400 });
  }
}

// DELETE — remove a member { userId }.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const { userId: removeId } = await req.json();
    await db.channelMember.deleteMany({ where: { channelId: id, userId: removeId } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to remove member" }, { status: 400 });
  }
}

import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();
    const accounts = await db.fiverrAccount.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(accounts);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team } = await requireTeam();
    const { fiverrUsername } = await req.json();

    if (!fiverrUsername) {
      return Response.json({ error: "Username required" }, { status: 400 });
    }

    const account = await db.fiverrAccount.upsert({
      where: { fiverrUsername_teamId: { fiverrUsername, teamId: team.id } },
      update: { isConnected: true },
      create: { fiverrUsername, teamId: team.id, isConnected: true },
    });

    return Response.json(account, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { team } = await requireTeam();
    const { id } = await req.json();

    await db.fiverrAccount.deleteMany({
      where: { id, teamId: team.id },
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

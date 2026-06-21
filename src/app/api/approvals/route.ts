import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();

    const pendingMessages = await db.message.findMany({
      where: {
        conversation: { teamId: team.id },
        isPending: true,
        isFromClient: false,
        isSent: false,
      },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
        conversation: {
          select: {
            id: true,
            subject: true,
            fiverrUsername: true,
            status: true,
            fiverrAccount: { select: { id: true, fiverrUsername: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(pendingMessages);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

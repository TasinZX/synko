import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { team } = await requireTeam();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "50", 10), 100);

    const logs = await db.auditLog.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return Response.json(
      logs.map((l) => ({
        id: l.id,
        type: l.type,
        actor: l.actorName,
        actorId: l.actorId,
        target: l.target,
        content: l.content,
        metadata: l.metadata ? JSON.parse(l.metadata) : undefined,
        timestamp: l.createdAt,
      }))
    );
  } catch (error) {
    console.error("Activity fetch error:", error);
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

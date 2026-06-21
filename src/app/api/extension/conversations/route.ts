import { db } from "@/lib/db";
import { verifyToken } from "@/lib/auth";

function getUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return verifyToken(auth.slice(7));
}

export async function GET(req: Request) {
  const payload = getUser(req);
  if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const team = await db.team.findFirst({
    where: { members: { some: { userId: payload.userId } } },
  });
  if (!team) return Response.json({ error: "No team" }, { status: 404 });

  const conversations = await db.conversation.findMany({
    where: { teamId: team.id },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      assignedTo: { select: { id: true, name: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  return Response.json(conversations);
}

import { db } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { getOutbox } from "@/lib/conversations";

function getUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return verifyToken(auth.slice(7));
}

// Returns approved-but-unsent replies for the extension to deliver to Fiverr.
// These are messages the OWNER/MANAGER has explicitly approved.
export async function GET(req: Request) {
  const payload = getUser(req);
  if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const team = await db.team.findFirst({
    where: { members: { some: { userId: payload.userId } } },
  });
  if (!team) return Response.json({ error: "No team" }, { status: 404 });

  const outbox = await getOutbox(team.id);

  return Response.json(
    outbox.map((m) => ({
      id: m.id,
      content: m.content,
      conversationId: m.conversationId,
      fiverrUsername: m.conversation.fiverrUsername,
      fiverrConvId: m.conversation.fiverrConvId,
      createdAt: m.createdAt,
    }))
  );
}

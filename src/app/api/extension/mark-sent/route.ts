import { db } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { markMessageSent } from "@/lib/conversations";
import { emitToTeam } from "@/lib/socket-server";

function getUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return verifyToken(auth.slice(7));
}

// The extension calls this after it has successfully delivered an approved
// reply to Fiverr, so the message is marked sent and won't be re-delivered.
export async function POST(req: Request) {
  const payload = getUser(req);
  if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const team = await db.team.findFirst({
    where: { members: { some: { userId: payload.userId } } },
  });
  if (!team) return Response.json({ error: "No team" }, { status: 404 });

  const body = await req.json();
  if (!body.messageId) return Response.json({ error: "messageId required" }, { status: 400 });

  const result = await markMessageSent(body.messageId, team.id);
  if (!result) return Response.json({ error: "Message not found" }, { status: 404 });

  emitToTeam(team.id, "message:sent", { id: body.messageId });
  return Response.json({ ok: true });
}

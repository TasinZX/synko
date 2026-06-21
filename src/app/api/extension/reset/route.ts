import { db } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import { emitToTeam } from "@/lib/socket-server";

function getUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return verifyToken(auth.slice(7));
}

// Testing/debug: delete ALL synced conversations + messages (cascades to notes
// and tags) for the caller's team, so a completely fresh resync can be performed.
// Destructive by design — triggered from the extension's "Reset & Resync" button.
export async function POST(req: Request) {
  const payload = getUser(req);
  if (!payload) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const team = await db.team.findFirst({
    where: { members: { some: { userId: payload.userId } } },
  });
  if (!team) return Response.json({ error: "No team" }, { status: 404 });

  // Count first (for the response), then delete. Messages/Notes/ConversationTags
  // are removed via onDelete: Cascade when conversations are deleted.
  const [conversationCount, messageCount] = await Promise.all([
    db.conversation.count({ where: { teamId: team.id } }),
    db.message.count({ where: { conversation: { teamId: team.id } } }),
  ]);

  await db.conversation.deleteMany({ where: { teamId: team.id } });

  emitToTeam(team.id, "conversation:updated", { reset: true });

  return Response.json({ ok: true, deletedConversations: conversationCount, deletedMessages: messageCount });
}

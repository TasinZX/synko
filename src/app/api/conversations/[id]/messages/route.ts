import { requireTeam } from "@/lib/team";
import { addMessage, addReplyDraft } from "@/lib/conversations";
import { emitToTeam, emitToConversation } from "@/lib/socket-server";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;

    const conversation = await db.conversation.findFirst({
      where: { id, teamId: team.id },
    });
    if (!conversation) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const messages = await db.message.findMany({
      where: { conversationId: id },
      include: { sender: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: "asc" },
    });

    return Response.json(messages);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;

    const conversation = await db.conversation.findFirst({
      where: { id, teamId: team.id },
    });
    if (!conversation) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json();
    if (!body.content) {
      return Response.json({ error: "Content is required" }, { status: 400 });
    }

    // draft: a reply that must be approved before the extension can send it to Fiverr.
    const message = body.draft
      ? await addReplyDraft({
          conversationId: id,
          content: body.content,
          senderId: userId,
        })
      : await addMessage({
          conversationId: id,
          content: body.content,
          senderId: userId,
          isFromClient: body.isFromClient ?? false,
        });

    emitToTeam(team.id, "message:created", { conversationId: id });
    emitToConversation(id, "message:created", message);
    return Response.json(message, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

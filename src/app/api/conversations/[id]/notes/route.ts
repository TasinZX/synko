import { requireTeam } from "@/lib/team";
import { addNote } from "@/lib/conversations";
import { emitToConversation } from "@/lib/socket-server";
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

    const notes = await db.note.findMany({
      where: { conversationId: id },
      include: { author: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(notes);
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

    const note = await addNote({
      conversationId: id,
      content: body.content,
      authorId: userId,
    });

    emitToConversation(id, "note:created", { conversationId: id });
    return Response.json(note, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

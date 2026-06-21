import { requireTeam } from "@/lib/team";
import { getConversations, createConversation } from "@/lib/conversations";
import { emitToTeam } from "@/lib/socket-server";
import type { ConversationStatus } from "@/generated/prisma/client";

export async function GET(req: Request) {
  try {
    const { team } = await requireTeam();
    const url = new URL(req.url);

    const conversations = await getConversations({
      teamId: team.id,
      status: (url.searchParams.get("status") as ConversationStatus) || undefined,
      assignedToId: url.searchParams.get("assignedTo") || undefined,
      tagId: url.searchParams.get("tag") || undefined,
      search: url.searchParams.get("search") || undefined,
      fiverrAccountId: url.searchParams.get("fiverrAccountId") || undefined,
    });

    return Response.json(conversations);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team } = await requireTeam();
    const body = await req.json();

    if (!body.subject) {
      return Response.json({ error: "Subject is required" }, { status: 400 });
    }

    const conversation = await createConversation({
      teamId: team.id,
      subject: body.subject,
      fiverrUsername: body.fiverrUsername,
    });

    emitToTeam(team.id, "conversation:created", conversation);
    return Response.json(conversation, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

import { requireTeam } from "@/lib/team";
import { toggleConversationTag } from "@/lib/conversations";
import { db } from "@/lib/db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;

    const conversation = await db.conversation.findFirst({
      where: { id, teamId: team.id },
    });
    if (!conversation) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json();
    if (!body.tagId) {
      return Response.json({ error: "tagId is required" }, { status: 400 });
    }

    const result = await toggleConversationTag(id, body.tagId);
    return Response.json(result);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

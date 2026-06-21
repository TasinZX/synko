import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { getAccessibleChannel } from "@/lib/chat";
import { markTyping } from "@/lib/typing";

// POST — register that the current user is typing in this channel.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team, userId } = await requireTeam();
    const { id } = await params;
    const channel = await getAccessibleChannel(id, team.id, userId);
    if (!channel) return Response.json({ error: "Not found" }, { status: 404 });

    const user = await getCurrentUser();
    markTyping(id, userId, user?.name || "Someone");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

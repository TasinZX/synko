import { requireTeam } from "@/lib/team";
import { getTeamTags, createTag } from "@/lib/conversations";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();
    const tags = await getTeamTags(team.id);
    return Response.json(tags);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role === "AGENT") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const body = await req.json();
    if (!body.name) {
      return Response.json({ error: "Name is required" }, { status: 400 });
    }

    const tag = await createTag(team.id, body.name, body.color);
    return Response.json(tag, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role === "AGENT") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const url = new URL(req.url);
    const tagId = url.searchParams.get("id");
    if (!tagId) {
      return Response.json({ error: "Tag ID is required" }, { status: 400 });
    }

    await db.tag.delete({ where: { id: tagId, teamId: team.id } });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

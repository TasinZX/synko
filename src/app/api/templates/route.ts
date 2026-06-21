import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const { team } = await requireTeam();
    const templates = await db.template.findMany({
      where: { teamId: team.id },
      orderBy: { createdAt: "desc" },
    });
    return Response.json(templates);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const { team } = await requireTeam();
    const { name, content } = await req.json();

    if (!name || !content) {
      return Response.json({ error: "Name and content required" }, { status: 400 });
    }

    const template = await db.template.create({
      data: { name, content, teamId: team.id },
    });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "template", target: name, content: `Created saved reply "${name}"` });

    return Response.json(template, { status: 201 });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

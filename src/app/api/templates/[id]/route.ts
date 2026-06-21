import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;
    const { name, content } = await req.json();

    const template = await db.template.updateMany({
      where: { id, teamId: team.id },
      data: { ...(name && { name }), ...(content && { content }) },
    });

    if (template.count === 0) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const updated = await db.template.findUnique({ where: { id } });
    return Response.json(updated);
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { team } = await requireTeam();
    const { id } = await params;

    await db.template.deleteMany({ where: { id, teamId: team.id } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { team, role } = await requireTeam();
    if (role === "AGENT") return Response.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const tag = await db.tag.update({ where: { id, teamId: team.id }, data: { name: body.name, ...(body.color ? { color: body.color } : {}) } });
    return Response.json(tag);
  } catch {
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { team, role } = await requireTeam();
    if (role === "AGENT") return Response.json({ error: "Forbidden" }, { status: 403 });

    await db.tag.delete({ where: { id, teamId: team.id } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}

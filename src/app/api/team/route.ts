import { getCurrentUser } from "@/lib/auth";
import { getUserTeam } from "@/lib/team";
import { db } from "@/lib/db";

export async function GET() {
  const team = await getUserTeam();
  if (!team) {
    return Response.json({ error: "No team found" }, { status: 404 });
  }
  return Response.json(team);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { name } = await req.json();
  if (!name) return Response.json({ error: "Team name required" }, { status: 400 });

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const team = await db.team.create({
    data: {
      name,
      slug: `${slug}-${user.id.slice(0, 6)}`,
      ownerId: user.id,
      members: {
        create: { userId: user.id, role: "OWNER" },
      },
    },
  });

  return Response.json(team);
}

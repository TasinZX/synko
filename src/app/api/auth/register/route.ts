import { db } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const { name, email, password, teamName } = await req.json();

  if (!name || !email || !password) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return Response.json({ error: "Email already in use" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);

  const user = await db.user.create({
    data: { name, email, passwordHash },
  });

  if (teamName) {
    const slug = teamName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const team = await db.team.create({
      data: {
        name: teamName,
        slug: `${slug}-${user.id.slice(0, 6)}`,
        ownerId: user.id,
        members: {
          create: { userId: user.id, role: "OWNER" },
        },
      },
    });

    await createSession(user.id);
    return Response.json({ user: { id: user.id, name, email }, team });
  }

  await createSession(user.id);
  return Response.json({ user: { id: user.id, name, email } });
}

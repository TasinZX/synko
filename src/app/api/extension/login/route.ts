import { db } from "@/lib/db";
import { verifyPassword, signToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    const user = await db.user.findUnique({ where: { email } });
    if (!user) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = signToken({ userId: user.id });

    // Record that the browser extension has successfully connected for this user.
    await db.user.update({ where: { id: user.id }, data: { extensionConnectedAt: new Date() } });

    const team = await db.team.findFirst({
      where: { members: { some: { userId: user.id } } },
    });

    return Response.json({
      token,
      user: { id: user.id, email: user.email, name: user.name },
      team: team ? { id: team.id, name: team.name } : null,
    });
  } catch {
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}

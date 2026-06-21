import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword) return Response.json({ error: "Both fields required" }, { status: 400 });
    if (newPassword.length < 8) return Response.json({ error: "Password must be at least 8 characters" }, { status: 400 });

    const full = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
    if (!full?.passwordHash) return Response.json({ error: "No password set" }, { status: 400 });

    const valid = await bcrypt.compare(currentPassword, full.passwordHash);
    if (!valid) return Response.json({ error: "Current password is incorrect" }, { status: 403 });

    const hash = await bcrypt.hash(newPassword, 12);
    await db.user.update({ where: { id: user.id }, data: { passwordHash: hash } });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to change password" }, { status: 500 });
  }
}

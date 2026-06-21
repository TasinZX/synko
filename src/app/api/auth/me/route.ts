import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const membership = await db.teamMember.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    role: membership?.role ?? null,
    teamId: membership?.teamId ?? null,
    onboardedAt: user.onboardedAt,
    extensionConnectedAt: user.extensionConnectedAt,
  });
}

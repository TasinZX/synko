import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// GET — current onboarding + extension-connection status for the signed-in user.
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const fresh = await db.user.findUnique({
      where: { id: user.id },
      select: { onboardedAt: true, extensionConnectedAt: true },
    });

    return Response.json({
      onboarded: !!fresh?.onboardedAt,
      extensionConnected: !!fresh?.extensionConnectedAt,
      extensionConnectedAt: fresh?.extensionConnectedAt ?? null,
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// POST — mark onboarding complete (user has seen the extension setup step).
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    await db.user.update({ where: { id: user.id }, data: { onboardedAt: new Date() } });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to complete onboarding" }, { status: 500 });
  }
}

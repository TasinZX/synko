import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { EXTENSION_VERSION } from "@/lib/extension";

// GET — live extension connection + sync health for the current user/team.
export async function GET() {
  try {
    const { team } = await requireTeam();
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const fresh = await db.user.findUnique({
      where: { id: user.id },
      select: { extensionConnectedAt: true },
    });
    const lastSync = fresh?.extensionConnectedAt ?? null;

    // Health is derived from how recently the extension last checked in.
    const minsSince = lastSync ? (Date.now() - new Date(lastSync).getTime()) / 60000 : null;
    let health: "connected" | "idle" | "stale" | "disconnected";
    if (minsSince === null) health = "disconnected";
    else if (minsSince <= 10) health = "connected";
    else if (minsSince <= 60) health = "idle";
    else health = "stale";

    const accounts = await db.fiverrAccount.findMany({
      where: { teamId: team.id },
      select: { id: true, fiverrUsername: true, isConnected: true, lastSyncAt: true },
      orderBy: { createdAt: "asc" },
    });

    const messagesSynced = await db.message.count({ where: { conversation: { teamId: team.id } } });

    return Response.json({
      version: EXTENSION_VERSION,
      connected: health === "connected" || health === "idle",
      health,
      lastSync,
      accounts,
      messagesSynced,
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

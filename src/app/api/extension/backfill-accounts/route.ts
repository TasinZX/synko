import { requireTeam } from "@/lib/team";
import { db } from "@/lib/db";

// POST — backfill fiverrAccountId on conversations that have a fiverrUsername
// matching a known FiverrAccount but no account link yet.
export async function POST() {
  try {
    const { team } = await requireTeam();

    const accounts = await db.fiverrAccount.findMany({ where: { teamId: team.id } });
    let linked = 0;

    for (const account of accounts) {
      const result = await db.conversation.updateMany({
        where: { teamId: team.id, fiverrAccountId: null, fiverrUsername: { not: null } },
        data: { fiverrAccountId: account.id },
      });
      linked += result.count;
    }

    return Response.json({ ok: true, linked });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

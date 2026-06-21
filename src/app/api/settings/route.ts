import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const DEFAULT_PREFERENCES = {
  defaultView: "Inbox",
  displayNames: "Full name",
  firstDay: "Sunday",
  sendComment: "Enter",
  convertEmoji: true,
  fontSize: "Default",
  theme: "Dark",
  emailNotif: true,
  desktopNotif: true,
  digest: "Daily",
  newMessage: true,
  assignment: true,
  approval: true,
  mention: true,
};

export async function GET() {
  try {
    const { team } = await requireTeam();
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const fresh = await db.user.findUnique({ where: { id: user.id }, select: { preferences: true } });
    const teamSettings = await db.teamSettings.findUnique({ where: { teamId: team.id } });

    let preferences = DEFAULT_PREFERENCES;
    if (fresh?.preferences) {
      try { preferences = { ...DEFAULT_PREFERENCES, ...JSON.parse(fresh.preferences) }; } catch {}
    }

    return Response.json({
      preferences,
      team: {
        requireApproval: teamSettings?.requireApproval ?? true,
        autoAssign: teamSettings?.autoAssign ?? false,
        routingMode: teamSettings?.routingMode ?? "round_robin",
        responseGoalMin: teamSettings?.responseGoalMin ?? 5,
        slaMinutes: teamSettings?.slaMinutes ?? 120,
      },
    });
  } catch (error) {
    console.error("Settings fetch error:", error);
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { team, role } = await requireTeam();
    const user = await getCurrentUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();

    // Personal preferences — any member can update their own.
    if (body.preferences) {
      const existing = await db.user.findUnique({ where: { id: user.id }, select: { preferences: true } });
      let merged = { ...DEFAULT_PREFERENCES };
      if (existing?.preferences) {
        try { merged = { ...merged, ...JSON.parse(existing.preferences) }; } catch {}
      }
      merged = { ...merged, ...body.preferences };
      await db.user.update({ where: { id: user.id }, data: { preferences: JSON.stringify(merged) } });
    }

    // Team settings — owners and managers only.
    if (body.team) {
      if (role !== "OWNER" && role !== "MANAGER") {
        return Response.json({ error: "Only owners and managers can change team settings" }, { status: 403 });
      }
      await db.teamSettings.upsert({
        where: { teamId: team.id },
        create: {
          teamId: team.id,
          requireApproval: body.team.requireApproval ?? true,
          autoAssign: body.team.autoAssign ?? false,
          routingMode: body.team.routingMode ?? "round_robin",
          responseGoalMin: body.team.responseGoalMin ?? 5,
          slaMinutes: body.team.slaMinutes ?? 120,
        },
        update: {
          ...(body.team.requireApproval !== undefined && { requireApproval: body.team.requireApproval }),
          ...(body.team.autoAssign !== undefined && { autoAssign: body.team.autoAssign }),
          ...(body.team.routingMode !== undefined && { routingMode: body.team.routingMode }),
          ...(body.team.responseGoalMin !== undefined && { responseGoalMin: body.team.responseGoalMin }),
          ...(body.team.slaMinutes !== undefined && { slaMinutes: body.team.slaMinutes }),
        },
      });
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Settings update error:", error);
    return Response.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

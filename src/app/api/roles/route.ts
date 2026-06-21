import { requireTeam } from "@/lib/team";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/audit";
import { db } from "@/lib/db";

const PREDEFINED_ROLES = [
  { value: "OWNER", label: "Owner", description: "Full control over the team", color: "#f59e0b" },
  { value: "MANAGER", label: "Manager", description: "Manage members, approve messages, configure settings", color: "#5e6ad2" },
  { value: "SUPERVISOR", label: "Supervisor", description: "Oversee agents, review performance, manage escalations", color: "#8b5cf6" },
  { value: "LEAD", label: "Lead", description: "Lead a sub-team, assign conversations, mentor agents", color: "#06b6d4" },
  { value: "AGENT", label: "Agent", description: "Handle conversations, draft replies, manage orders", color: "#30a46c" },
  { value: "SUPPORT", label: "Support", description: "Handle support-specific conversations, limited permissions", color: "#ec4899" },
  { value: "VIEWER", label: "Viewer", description: "Read-only access to conversations and analytics", color: "#6b7280" },
];

// GET — list predefined + custom roles for this team.
export async function GET() {
  try {
    const { team } = await requireTeam();
    const customRoles = await db.customRole.findMany({ where: { teamId: team.id }, orderBy: { createdAt: "asc" } });

    return Response.json({
      predefined: PREDEFINED_ROLES,
      custom: customRoles,
    });
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
}

// POST — create a custom role.
export async function POST(req: Request) {
  try {
    const { team, role } = await requireTeam();
    if (role !== "OWNER" && role !== "MANAGER") {
      return Response.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { name, description, permissions, color } = await req.json();
    if (!name || name.trim().length < 2) return Response.json({ error: "Role name is required (min 2 chars)" }, { status: 400 });

    const existing = await db.customRole.findFirst({ where: { teamId: team.id, name: name.trim() } });
    if (existing) return Response.json({ error: "A role with this name already exists" }, { status: 409 });

    const customRole = await db.customRole.create({
      data: {
        teamId: team.id,
        name: name.trim(),
        description: description || "",
        permissions: JSON.stringify(permissions || []),
        color: color || "#5e6ad2",
      },
    });

    const actor = await getCurrentUser();
    await logActivity({ teamId: team.id, actorId: actor?.id, actorName: actor?.name || "Someone", type: "member", target: name, content: `Created custom role "${name}"` });

    return Response.json(customRole, { status: 201 });
  } catch {
    return Response.json({ error: "Failed to create role" }, { status: 500 });
  }
}

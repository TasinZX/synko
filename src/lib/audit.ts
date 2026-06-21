import { db } from "./db";

export type AuditType =
  | "message"
  | "assign"
  | "approve"
  | "reject"
  | "transfer"
  | "sync"
  | "escalate"
  | "note"
  | "status"
  | "auto_route"
  | "assignment"
  | "member"
  | "template"
  | "account";

interface LogActivityInput {
  teamId: string;
  actorName: string;
  type: AuditType;
  content: string;
  actorId?: string | null;
  target?: string | null;
  metadata?: Record<string, string>;
}

/**
 * Records a team activity event. Best-effort: never throws into the caller,
 * so a logging failure can't break the primary mutation.
 */
export async function logActivity(input: LogActivityInput) {
  try {
    await db.auditLog.create({
      data: {
        teamId: input.teamId,
        actorId: input.actorId ?? null,
        actorName: input.actorName,
        type: input.type,
        target: input.target ?? null,
        content: input.content,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}

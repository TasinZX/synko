"use client";

import type { ConversationStatus } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

const statusConfig: Record<ConversationStatus, { label: string; dotColor: string; textColor: string }> = {
  NEW: { label: "New", dotColor: "bg-[#5e6ad2]", textColor: "text-[#5e6ad2]" },
  ASSIGNED: { label: "Assigned", dotColor: "bg-[#f59e0b]", textColor: "text-[#f59e0b]" },
  PENDING: { label: "Pending", dotColor: "bg-[#a855f7]", textColor: "text-[#a855f7]" },
  APPROVED: { label: "Approved", dotColor: "bg-[#30a46c]", textColor: "text-[#30a46c]" },
  CLOSED: { label: "Closed", dotColor: "bg-[#4e5158]", textColor: "text-[#4e5158]" },
};

export function StatusBadge({ status }: { status: ConversationStatus }) {
  const config = statusConfig[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-medium", config.textColor)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dotColor)} />
      {config.label}
    </span>
  );
}

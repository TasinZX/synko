"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInboxStore } from "@/stores/inbox-store";

export function AssignAgent({ conversationId, currentAssigneeId }: { conversationId: string; currentAssigneeId?: string | null }) {
  const { teamMembers, updateConversation } = useInboxStore();

  return (
    <Select
      value={currentAssigneeId || "unassigned"}
      onValueChange={(value) => {
        updateConversation(conversationId, {
          assignedToId: value === "unassigned" ? null : value,
          status: value !== "unassigned" ? "ASSIGNED" : undefined,
        });
      }}
    >
      <SelectTrigger className="w-full h-7 text-[11px] bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]">
        <SelectValue placeholder="Assign agent" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="unassigned">Unassigned</SelectItem>
        {teamMembers.map((m) => (
          <SelectItem key={m.id} value={m.id}>
            {m.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

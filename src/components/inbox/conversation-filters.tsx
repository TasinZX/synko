"use client";

import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useInboxStore } from "@/stores/inbox-store";
import { cn } from "@/lib/utils";
import type { ConversationStatus } from "@/generated/prisma/client";

const statuses: { label: string; value: ConversationStatus | undefined }[] = [
  { label: "All", value: undefined },
  { label: "New", value: "NEW" },
  { label: "Assigned", value: "ASSIGNED" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Closed", value: "CLOSED" },
];

export function ConversationFilters() {
  const { filters, setFilters } = useInboxStore();

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4e5158]" />
        <Input
          placeholder="Search..."
          className="pl-8 h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158] focus:border-white/[0.12]"
          value={filters.search || ""}
          onChange={(e) => setFilters({ search: e.target.value || undefined })}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {statuses.map((s) => {
          const isActive = filters.status === s.value;
          return (
            <button
              key={s.label}
              onClick={() => setFilters({ status: s.value })}
              className={cn(
                "px-2.5 py-1 rounded-md text-[13px] font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-[#5e6ad2]/15 text-[#5e6ad2]"
                  : "text-[#4e5158] hover:text-[#7a7d85] hover:bg-white/[0.03]"
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

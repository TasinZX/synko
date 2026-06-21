"use client";

import { useInboxStore } from "@/stores/inbox-store";
import { UserAvatar } from "@/components/user-avatar";
import { ChevronDown, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useRef, useEffect } from "react";

export function AccountSwitcher() {
  const { fiverrAccounts, filters, setFilters } = useInboxStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const activeAccount = fiverrAccounts.find((a) => a.id === filters.fiverrAccountId);
  const label = activeAccount ? `@${activeAccount.fiverrUsername}` : "All Accounts";

  if (fiverrAccounts.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.05] transition-colors cursor-pointer"
      >
        {activeAccount ? (
          <UserAvatar name={activeAccount.fiverrUsername} className="h-5 w-5" fallbackClassName="text-[8px]" />
        ) : (
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#5e6ad2]/15">
            <Layers className="h-3 w-3 text-[#5e6ad2]" />
          </div>
        )}
        <span className="text-[12px] font-medium text-[#e8e8e8] truncate flex-1 text-left">{label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-[#4e5158] transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-white/[0.06] bg-[#111214] shadow-lg overflow-hidden">
          {/* All Accounts option */}
          <button
            onClick={() => { setFilters({ fiverrAccountId: undefined }); setOpen(false); }}
            className={cn(
              "flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-white/[0.04] transition-colors cursor-pointer",
              !filters.fiverrAccountId && "bg-white/[0.06]"
            )}
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5e6ad2]/15">
              <Layers className="h-3.5 w-3.5 text-[#5e6ad2]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-white">All Accounts</p>
              <p className="text-[10px] text-[#4e5158]">{fiverrAccounts.length} connected</p>
            </div>
            {!filters.fiverrAccountId && <span className="h-1.5 w-1.5 rounded-full bg-[#5e6ad2]" />}
          </button>

          <div className="border-t border-white/[0.04]" />

          {/* Individual accounts */}
          {fiverrAccounts.map((account) => (
            <button
              key={account.id}
              onClick={() => { setFilters({ fiverrAccountId: account.id }); setOpen(false); }}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-white/[0.04] transition-colors cursor-pointer",
                filters.fiverrAccountId === account.id && "bg-white/[0.06]"
              )}
            >
              <UserAvatar name={account.fiverrUsername} className="h-6 w-6" fallbackClassName="text-[9px]" />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-medium text-white truncate">@{account.fiverrUsername}</p>
                {account.displayName && <p className="text-[10px] text-[#4e5158] truncate">{account.displayName}</p>}
              </div>
              {filters.fiverrAccountId === account.id && <span className="h-1.5 w-1.5 rounded-full bg-[#5e6ad2]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

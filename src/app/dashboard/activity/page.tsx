"use client";

import { useState, useEffect } from "react";
import { UserAvatar } from "@/components/user-avatar";
import {
  MessageSquare, Users, CheckCircle2, ArrowUpDown, Zap, Bell,
  Shield, Clock, RefreshCw, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMemberLookup } from "@/components/team/use-member-lookup";
import { MemberProfileModal } from "@/components/team/member-profile-modal";
import { useAuthStore } from "@/stores/auth-store";

interface ActivityItem {
  id: string;
  type: "message" | "assign" | "approve" | "transfer" | "sync" | "escalate" | "note" | "status" | "auto_route";
  actor: string;
  actorId?: string | null;
  target?: string;
  content: string;
  timestamp: Date;
  metadata?: Record<string, string>;
}

const typeConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  message: { icon: MessageSquare, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  assign: { icon: Users, color: "text-[#a855f7]", bg: "bg-[#a855f7]/10" },
  approve: { icon: CheckCircle2, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
  transfer: { icon: ArrowUpDown, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10" },
  sync: { icon: RefreshCw, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  escalate: { icon: Bell, color: "text-[#e5484d]", bg: "bg-[#e5484d]/10" },
  note: { icon: MessageSquare, color: "text-[#7a7d85]", bg: "bg-white/[0.04]" },
  status: { icon: Shield, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
  auto_route: { icon: Zap, color: "text-[#a855f7]", bg: "bg-[#a855f7]/10" },
  reject: { icon: Shield, color: "text-[#e5484d]", bg: "bg-[#e5484d]/10" },
  member: { icon: Users, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  template: { icon: MessageSquare, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10" },
  account: { icon: Zap, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
};

const fallbackConfig = { icon: Clock, color: "text-[#7a7d85]", bg: "bg-white/[0.04]" };

const FILTERS = ["All", "Messages", "Approvals", "Assignments", "Sync", "Automation"];

function timeAgo(date: Date): string {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function ActivityPage() {
  const [filter, setFilter] = useState("All");
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [profileId, setProfileId] = useState<string | null>(null);
  const { byUserId } = useMemberLookup();
  const { user } = useAuthStore();

  const fetchActivity = async () => {
    try {
      const res = await fetch("/api/activity?limit=100");
      if (res.ok) {
        const data: (Omit<ActivityItem, "timestamp"> & { timestamp: string })[] = await res.json();
        setActivities(data.map((a) => ({ ...a, timestamp: new Date(a.timestamp) })));
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchActivity(); }, []);

  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(fetchActivity, 15000);
    return () => clearInterval(interval);
  }, [isLive]);

  const filtered = activities.filter(a => {
    if (filter === "All") return true;
    if (filter === "Messages") return a.type === "message";
    if (filter === "Approvals") return a.type === "approve";
    if (filter === "Assignments") return a.type === "assign" || a.type === "transfer";
    if (filter === "Sync") return a.type === "sync";
    if (filter === "Automation") return a.type === "auto_route" || a.type === "escalate";
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Activity Feed</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Real-time log of all team actions and system events</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsLive(!isLive)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              isLive ? "bg-[#30a46c]/10 text-[#30a46c] border border-[#30a46c]/20" : "bg-white/[0.04] text-[#7a7d85] border border-white/[0.06]"
            )}
          >
            <div className={cn("w-1.5 h-1.5 rounded-full", isLive ? "bg-[#30a46c] animate-pulse" : "bg-[#4e5158]")} />
            {isLive ? "Live" : "Paused"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer",
              filter === f ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:bg-white/[0.03] hover:text-[#a0a3ab]"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Activity list */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] mb-4">
              <Activity className="h-6 w-6 text-[#4e5158]" />
            </div>
            <h3 className="text-[15px] font-medium text-white">No activity yet</h3>
            <p className="text-sm text-[#7a7d85] mt-1 max-w-[320px]">
              {filter === "All"
                ? "Team actions like approvals, assignments, and invites will appear here as they happen."
                : `No ${filter.toLowerCase()} activity yet.`}
            </p>
          </div>
        ) : (
        <div className="divide-y divide-white/[0.04]">
          {filtered.map((item) => {
            const config = typeConfig[item.type] || fallbackConfig;
            const Icon = config.icon;
            return (
              <div key={item.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
                <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg shrink-0 mt-0.5", config.bg)}>
                  <Icon className={cn("h-4 w-4", config.color)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-[#e8e8e8]">
                    {(() => {
                      const mid = byUserId(item.actorId);
                      return mid
                        ? <button onClick={() => setProfileId(mid)} className="font-medium text-white hover:text-[#5e6ad2] hover:underline cursor-pointer">{item.actor}</button>
                        : <span className="font-medium text-white">{item.actor}</span>;
                    })()}{" "}
                    {item.content}
                  </p>
                  {item.target && (
                    <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-xs text-[#7a7d85]">
                      <MessageSquare className="h-2.5 w-2.5" /> {item.target}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.metadata?.status && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#30a46c]/10 text-[#30a46c]">{item.metadata.status}</span>
                  )}
                  <span className="text-xs text-[#4e5158] whitespace-nowrap">{timeAgo(item.timestamp)}</span>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {profileId && (
        <MemberProfileModal memberId={profileId} viewerRole={user?.role ?? null} onClose={() => setProfileId(null)} onChanged={() => {}} />
      )}
    </div>
  );
}

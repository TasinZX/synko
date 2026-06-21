"use client";

import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, Clock, MessageSquare, Users, Inbox, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMemberLookup } from "@/components/team/use-member-lookup";
import { MemberProfileModal } from "@/components/team/member-profile-modal";
import { useAuthStore } from "@/stores/auth-store";

interface Analytics {
  overview: {
    totalConversations: number;
    activeConversations: number;
    closedConversations: number;
    pendingApprovals: number;
    totalMessages: number;
    messagesToday: number;
    messagesThisWeek: number;
    teamMembers: number;
  };
  statusBreakdown: { status: string; count: number }[];
  dailyMessages: { date: string; count: number }[];
  agentPerformance: { name: string; email: string; conversations: number; messagesSent: number }[];
  recentConversations: {
    id: string;
    subject: string | null;
    fiverrUsername: string | null;
    status: string;
    assignedTo: string | null;
    messageCount: number;
    updatedAt: string;
  }[];
}

const statusDot: Record<string, string> = {
  NEW: "bg-[#5e6ad2]",
  ASSIGNED: "bg-[#f59e0b]",
  PENDING: "bg-[#a855f7]",
  APPROVED: "bg-[#30a46c]",
  CLOSED: "bg-[#4e5158]",
};

const statusText: Record<string, string> = {
  NEW: "text-[#5e6ad2]",
  ASSIGNED: "text-[#f59e0b]",
  PENDING: "text-[#a855f7]",
  APPROVED: "text-[#30a46c]",
  CLOSED: "text-[#4e5158]",
};

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const { byEmail } = useMemberLookup();
  const { user } = useAuthStore();

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.ok ? r.json() : null)
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Analytics</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Loading...</p>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
        </div>
      </div>
    );
  }

  const o = data.overview;
  const maxDaily = Math.max(...data.dailyMessages.map((d) => d.count), 1);

  const metrics = [
    { title: "Conversations", value: o.totalConversations, icon: MessageSquare },
    { title: "Active", value: o.activeConversations, icon: Inbox },
    { title: "Today", value: o.messagesToday, icon: TrendingUp },
    { title: "This Week", value: o.messagesThisWeek, icon: BarChart3 },
    { title: "Messages", value: o.totalMessages, icon: MessageSquare },
    { title: "Team", value: o.teamMembers, icon: Users },
    { title: "Pending", value: o.pendingApprovals, icon: Clock },
    { title: "Closed", value: o.closedConversations, icon: CheckCircle },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Analytics</h1>
        <p className="text-sm text-[#7a7d85] mt-1">Track your team&apos;s performance</p>
      </div>

      <div className="grid gap-3 grid-cols-4 lg:grid-cols-8">
        {metrics.map((m) => (
          <div key={m.title} className="rounded-xl border border-white/[0.06] bg-[#111214] px-4 py-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-[#7a7d85] font-medium uppercase tracking-wider">{m.title}</span>
              <m.icon className="h-3.5 w-3.5 text-[#2a2b2e]" />
            </div>
            <p className="text-2xl font-bold text-white tracking-tight leading-none">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
        {/* Message Volume Chart */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
          <div className="px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Messages (Last 7 Days)</h3>
          </div>
          <div className="px-5 py-4">
            <div className="flex items-end gap-2 h-28">
              {data.dailyMessages.map((d) => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium text-[#7a7d85]">{d.count}</span>
                  <div
                    className="w-full bg-[#5e6ad2] rounded-t-sm min-h-[3px] transition-all"
                    style={{ height: `${(d.count / maxDaily) * 80}px` }}
                  />
                  <span className="text-xs text-[#7a7d85]">
                    {new Date(d.date).toLocaleDateString("en", { weekday: "short" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
          <div className="px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Status Breakdown</h3>
          </div>
          <div className="px-5 py-4">
            {data.statusBreakdown.length === 0 ? (
              <p className="text-sm text-[#7a7d85] text-center py-8">No data yet</p>
            ) : (
              <div className="space-y-3">
                {data.statusBreakdown.map((s) => (
                  <div key={s.status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2 w-2 rounded-full", statusDot[s.status] || "bg-[#4e5158]")} />
                      <span className="text-sm font-medium text-[#e8e8e8]">{s.status}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-20 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                        <div
                          className={cn("h-full rounded-full", statusDot[s.status] || "bg-[#4e5158]")}
                          style={{ width: `${(s.count / o.totalConversations) * 100}%` }}
                        />
                      </div>
                      <span className="text-[13px] text-[#7a7d85] w-6 text-right">{s.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
        {/* Agent Performance */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
          <div className="px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Agent Performance</h3>
          </div>
          <div className="p-1.5">
            {data.agentPerformance.length === 0 ? (
              <p className="text-sm text-[#7a7d85] text-center py-8">No agents assigned yet</p>
            ) : (
              data.agentPerformance.map((a) => {
                const mid = byEmail(a.email);
                return (
                  <button key={a.email} disabled={!mid} onClick={() => mid && setProfileId(mid)}
                    className={cn("flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-lg transition-colors", mid ? "hover:bg-white/[0.03] cursor-pointer" : "cursor-default")}>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5e6ad2]/10 text-[#5e6ad2] text-sm font-bold">
                        {a.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{a.name}</p>
                        <p className="text-[13px] text-[#7a7d85]">{a.email}</p>
                      </div>
                    </div>
                    <div className="flex gap-4 text-right">
                      <div>
                        <p className="text-sm font-bold text-white">{a.conversations}</p>
                        <p className="text-xs text-[#7a7d85]">convos</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{a.messagesSent}</p>
                        <p className="text-xs text-[#7a7d85]">msgs</p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Conversations */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
          <div className="px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Recent Conversations</h3>
          </div>
          <div className="p-1.5">
            {data.recentConversations.length === 0 ? (
              <p className="text-sm text-[#7a7d85] text-center py-8">No conversations yet</p>
            ) : (
              data.recentConversations.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-3.5 py-2.5 rounded-lg hover:bg-white/[0.03] transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{c.fiverrUsername || c.subject}</p>
                    <p className="text-[13px] text-[#7a7d85]">
                      {c.messageCount} msgs · {c.assignedTo || "Unassigned"}
                    </p>
                  </div>
                  <span className={cn("text-xs font-medium shrink-0 ml-2", statusText[c.status] || "text-[#4e5158]")}>
                    {c.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {profileId && (
        <MemberProfileModal memberId={profileId} viewerRole={user?.role ?? null} onClose={() => setProfileId(null)} onChanged={() => {}} />
      )}
    </div>
  );
}

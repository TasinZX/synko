"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserAvatar } from "@/components/user-avatar";
import {
  Inbox, Users, MessageSquare, Clock, TrendingUp, ArrowUpRight,
  CheckCircle2, Zap, Shield, BarChart3, Activity,
  Send, ChevronRight,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

interface DashboardData {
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
  recentConversations: {
    id: string;
    subject: string | null;
    fiverrUsername: string | null;
    status: string;
    assignedTo: string | null;
    messageCount: number;
    updatedAt: string;
  }[];
  agentPerformance: { name: string; conversations: number; messagesSent: number }[];
}

const statusColors: Record<string, string> = {
  NEW: "text-[#5e6ad2]",
  ASSIGNED: "text-[#f59e0b]",
  PENDING: "text-[#a855f7]",
  APPROVED: "text-[#30a46c]",
  CLOSED: "text-[#4e5158]",
};

const statusDots: Record<string, string> = {
  NEW: "bg-[#5e6ad2]",
  ASSIGNED: "bg-[#f59e0b]",
  PENDING: "bg-[#a855f7]",
  APPROVED: "bg-[#30a46c]",
  CLOSED: "bg-[#4e5158]",
};

const activityIcon: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  approve: { icon: CheckCircle2, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
  reject: { icon: Shield, color: "text-[#e5484d]", bg: "bg-[#e5484d]/10" },
  assign: { icon: Users, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  status: { icon: Shield, color: "text-[#a855f7]", bg: "bg-[#a855f7]/10" },
  member: { icon: Users, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  template: { icon: MessageSquare, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10" },
  message: { icon: Send, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
  sync: { icon: Zap, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
};
const activityFallback = { icon: Activity, color: "text-[#7a7d85]", bg: "bg-white/[0.04]" };

interface ActivityEvent {
  id: string;
  type: string;
  actor: string;
  content: string;
  timestamp: string;
}

const QUICK_ACTIONS = [
  { label: "View Inbox", icon: Inbox, href: "/dashboard/inbox", color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
  { label: "Team Chat", icon: MessageSquare, href: "/dashboard/chat", color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
  { label: "Approvals", icon: Shield, href: "/dashboard/approvals", color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10" },
  { label: "Automation", icon: Zap, href: "/dashboard/automation", color: "text-[#a855f7]", bg: "bg-[#a855f7]/10" },
];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.ok ? r.json() : null)
      .then(setData)
      .catch(() => {});
    fetch("/api/activity?limit=6")
      .then((r) => r.ok ? r.json() : [])
      .then(setActivity)
      .catch(() => {});
  }, []);

  const o = data?.overview;

  const cards = [
    { title: "Conversations", value: o?.totalConversations ?? 0, icon: MessageSquare, href: "/dashboard/inbox", change: "+12%", positive: true },
    { title: "Active", value: o?.activeConversations ?? 0, icon: Inbox, href: "/dashboard/inbox", change: "+3", positive: false },
    { title: "Pending Approval", value: o?.pendingApprovals ?? 0, icon: Clock, href: "/dashboard/approvals", change: o?.pendingApprovals ? `${o.pendingApprovals} waiting` : "Clear", positive: !o?.pendingApprovals },
    { title: "Team Members", value: o?.teamMembers ?? 0, icon: Users, href: "/dashboard/team", change: "All active", positive: true },
  ];

  const timeAgo = (d: string) => {
    const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  return (
    <div className="space-y-5">
      {/* Header with greeting */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-[#7a7d85] mt-1">Here&apos;s what&apos;s happening with your team today.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#30a46c]/10 border border-[#30a46c]/20 text-xs font-medium text-[#30a46c]">
            <div className="w-1.5 h-1.5 rounded-full bg-[#30a46c] animate-pulse" />
            All systems online
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.title} href={card.href}>
            <div className="rounded-xl border border-white/[0.06] bg-[#111214] px-5 py-4 hover:border-white/[0.12] transition-all cursor-pointer group">
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] group-hover:bg-[#5e6ad2]/10 transition-colors">
                  <card.icon className="h-4 w-4 text-[#7a7d85] group-hover:text-[#5e6ad2] transition-colors" />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#2a2b2e] group-hover:text-[#4e5158] transition-colors" />
              </div>
              <p className="text-3xl font-bold text-white tracking-tight leading-none">{card.value}</p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[13px] text-[#7a7d85]">{card.title}</span>
                <span className={cn("text-[11px] font-medium", card.positive ? "text-[#30a46c]" : "text-[#f59e0b]")}>{card.change}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Activity & Messages row */}
      <div className="grid gap-3 grid-cols-3">
        {[
          { label: "Today", value: o?.messagesToday ?? 0, icon: MessageSquare, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10" },
          { label: "This week", value: o?.messagesThisWeek ?? 0, icon: TrendingUp, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10" },
          { label: "Total", value: o?.totalMessages ?? 0, icon: Inbox, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/[0.06] bg-[#111214] px-5 py-3.5 flex items-center gap-3">
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg shrink-0", stat.bg)}>
              <stat.icon className={cn("h-4 w-4", stat.color)} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white leading-none">{stat.value}</p>
              <p className="text-[13px] text-[#7a7d85] mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
        {QUICK_ACTIONS.map((action) => (
          <Link key={action.label} href={action.href}>
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#111214] px-4 py-3 hover:border-white/[0.12] hover:bg-[#131518] transition-all cursor-pointer group">
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", action.bg)}>
                <action.icon className={cn("h-4 w-4", action.color)} />
              </div>
              <span className="text-sm font-medium text-[#7a7d85] group-hover:text-white transition-colors">{action.label}</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#2a2b2e] group-hover:text-[#4e5158] transition-colors ml-auto" />
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-3 grid-cols-1 lg:grid-cols-3">
        {/* Recent Conversations */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] lg:col-span-1">
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Recent Conversations</h3>
            <Link href="/dashboard/inbox" className="text-[13px] text-[#7a7d85] hover:text-white transition-colors flex items-center gap-1">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="p-1.5">
            {!data?.recentConversations?.length ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] mb-3">
                  <Inbox className="h-5 w-5 text-[#4e5158]" />
                </div>
                <p className="text-sm text-[#7a7d85]">No conversations yet</p>
                <p className="text-xs text-[#4e5158] mt-1">Connect your Fiverr account to get started</p>
              </div>
            ) : (
              data.recentConversations.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-3.5 py-2.5 rounded-lg hover:bg-white/[0.03] transition-colors cursor-pointer">
                  <div className="min-w-0 flex-1 flex items-center gap-2.5">
                    <div className="relative shrink-0">
                      <UserAvatar name={c.fiverrUsername || "?"} variant="client" className="h-8 w-8" fallbackClassName="text-xs" />
                      <div className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#111214]", statusDots[c.status] || "bg-[#4e5158]")} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white truncate">{c.fiverrUsername || c.subject}</span>
                      </div>
                      <p className="text-xs text-[#4e5158]">{c.messageCount} msgs · {c.assignedTo || "Unassigned"}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 shrink-0 ml-2">
                    <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded", statusColors[c.status] || "text-[#4e5158]")}>{c.status}</span>
                    <span className="text-[10px] text-[#4e5158]">{timeAgo(c.updatedAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] lg:col-span-1">
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold text-white">Activity</h3>
              <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#30a46c]/10 text-[10px] font-medium text-[#30a46c]">
                <div className="w-1 h-1 rounded-full bg-[#30a46c] animate-pulse" /> Live
              </div>
            </div>
            <Link href="/dashboard/activity" className="text-[13px] text-[#7a7d85] hover:text-white transition-colors flex items-center gap-1">
              All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="p-1.5">
            {activity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] mb-3">
                  <Activity className="h-5 w-5 text-[#4e5158]" />
                </div>
                <p className="text-sm text-[#7a7d85]">No activity yet</p>
                <p className="text-xs text-[#4e5158] mt-1">Team actions will show up here</p>
              </div>
            ) : (
              activity.map((item) => {
                const cfg = activityIcon[item.type] || activityFallback;
                const Icon = cfg.icon;
                return (
                  <div key={item.id} className="flex items-start gap-2.5 px-3.5 py-2 rounded-lg hover:bg-white/[0.02] transition-colors">
                    <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg shrink-0 mt-0.5", cfg.bg)}>
                      <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-[#e8e8e8] leading-snug">
                        <span className="font-medium text-white">{item.actor}</span> {item.content}
                      </p>
                      <span className="text-[10px] text-[#4e5158]">{timeAgo(item.timestamp)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Team Performance */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] lg:col-span-1">
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
            <h3 className="text-[15px] font-semibold text-white">Team Performance</h3>
            <Link href="/dashboard/analytics" className="text-[13px] text-[#7a7d85] hover:text-white transition-colors flex items-center gap-1">
              Analytics <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="p-1.5">
            {!data?.agentPerformance?.length ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] mb-3">
                  <BarChart3 className="h-5 w-5 text-[#4e5158]" />
                </div>
                <p className="text-sm text-[#7a7d85]">No activity yet</p>
                <p className="text-xs text-[#4e5158] mt-1">Invite team members to get started</p>
              </div>
            ) : (
              data.agentPerformance.map((a) => (
                <div key={a.name} className="flex items-center justify-between px-3.5 py-2.5 rounded-lg hover:bg-white/[0.03] transition-colors">
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <UserAvatar name={a.name} className="h-8 w-8" fallbackClassName="text-xs" />
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#30a46c] border-2 border-[#111214]" />
                    </div>
                    <span className="text-sm font-medium text-white">{a.name}</span>
                  </div>
                  <div className="flex gap-4 text-right">
                    <div>
                      <p className="text-sm font-bold text-white">{a.conversations}</p>
                      <p className="text-[10px] text-[#4e5158]">assigned</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{a.messagesSent}</p>
                      <p className="text-[10px] text-[#4e5158]">sent</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

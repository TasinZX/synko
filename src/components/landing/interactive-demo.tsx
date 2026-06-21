"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Check, Clock, Send, Shield, ChevronRight, Inbox, Users, BarChart3,
  CheckCircle2, MessageSquare, Image as ImageIcon, Crown, TrendingUp,
  Circle, ArrowUpRight, Star, MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  id: number;
  sender: "client" | "agent";
  name: string;
  initials: string;
  content: string;
  time: string;
  status?: "typing" | "pending" | "approved" | "sent";
  hasImage?: boolean;
}

type Tab = "Inbox" | "Approvals" | "Team" | "Analytics";

const DEMO_FLOW: Message[] = [
  { id: 1, sender: "client", name: "sarah_designs", initials: "SA", content: "Hi! I love the logo concept you sent. Can we explore a few more color variations? 🎨", time: "2:34 PM" },
  { id: 2, sender: "client", name: "sarah_designs", initials: "SA", content: "I was thinking maybe something with earth tones — browns, olive greens. Here's a reference:", time: "2:34 PM", hasImage: true },
  { id: 3, sender: "agent", name: "Alex", initials: "AX", content: "", time: "2:35 PM", status: "typing" },
  { id: 4, sender: "agent", name: "Alex", initials: "AX", content: "Absolutely! I'll prepare 3 earth-tone variations by tomorrow morning. Great taste — the olive palette will look stunning with your brand.", time: "2:36 PM", status: "pending" },
  { id: 5, sender: "agent", name: "Alex", initials: "AX", content: "Absolutely! I'll prepare 3 earth-tone variations by tomorrow morning. Great taste — the olive palette will look stunning with your brand.", time: "2:36 PM", status: "approved" },
  { id: 6, sender: "agent", name: "Alex", initials: "AX", content: "Absolutely! I'll prepare 3 earth-tone variations by tomorrow morning. Great taste — the olive palette will look stunning with your brand.", time: "2:36 PM", status: "sent" },
];

const conversations = [
  { name: "sarah_designs", msg: "Hi! I love the logo concept...", time: "2m", unread: true },
  { name: "mark_photo", msg: "The final deliverables look great", time: "15m", unread: true },
  { name: "techstartup", msg: "Can we schedule a call to...", time: "1h", unread: false },
  { name: "lisa_brand", msg: "Thanks for the quick turnaround!", time: "3h", unread: false },
  { name: "dev_agency", msg: "We need the API docs updated", time: "5h", unread: false },
];

const APPROVALS_DATA = [
  { id: 1, agent: "Alex K.", initials: "AK", color: "#30a46c", client: "sarah_designs", preview: "Absolutely! I'll prepare 3 earth-tone variations by...", time: "2m ago", status: "pending" as const },
  { id: 2, agent: "Jessica L.", initials: "JL", color: "#e5484d", client: "dev_agency", preview: "Thanks for reaching out! Our API docs are available at...", time: "8m ago", status: "pending" as const },
  { id: 3, agent: "Mike D.", initials: "MD", color: "#f59e0b", client: "techstartup", preview: "Let's schedule a call for Thursday at 2 PM PST...", time: "15m ago", status: "pending" as const },
  { id: 4, agent: "Alex K.", initials: "AK", color: "#30a46c", client: "mark_photo", preview: "The high-res deliverables are ready for download...", time: "1h ago", status: "approved" as const },
  { id: 5, agent: "Jessica L.", initials: "JL", color: "#e5484d", client: "lisa_brand", preview: "We've completed the brand guidelines document...", time: "2h ago", status: "approved" as const },
];

const TEAM_DATA = [
  { name: "Sarah Miller", initials: "SM", role: "Owner", color: "#f59e0b", status: "online", conversations: 0, responseTime: "—", approval: "—" },
  { name: "Alex Kim", initials: "AK", role: "Agent", color: "#30a46c", status: "online", conversations: 5, responseTime: "1.2m", approval: "96%" },
  { name: "Jessica Lee", initials: "JL", role: "Agent", color: "#e5484d", status: "online", conversations: 3, responseTime: "2.1m", approval: "92%" },
  { name: "Mike Davis", initials: "MD", role: "Agent", color: "#f59e0b", status: "away", conversations: 2, responseTime: "3.4m", approval: "88%" },
  { name: "Chris Turner", initials: "CT", role: "Agent", color: "#7a7d85", status: "offline", conversations: 0, responseTime: "—", approval: "—" },
];

const ANALYTICS_DATA = {
  metrics: [
    { label: "Total Conversations", value: "248", change: "+12%", positive: true },
    { label: "Avg. Response Time", value: "1.8m", change: "-18%", positive: true },
    { label: "Approval Rate", value: "94%", change: "+3%", positive: true },
    { label: "Messages Sent", value: "1,247", change: "+24%", positive: true },
  ],
  dailyMessages: [
    { day: "Mon", count: 32 },
    { day: "Tue", count: 45 },
    { day: "Wed", count: 28 },
    { day: "Thu", count: 56 },
    { day: "Fri", count: 41 },
    { day: "Sat", count: 18 },
    { day: "Sun", count: 12 },
  ],
  statusBreakdown: [
    { status: "Active", count: 42, color: "#5e6ad2" },
    { status: "Pending", count: 18, color: "#f59e0b" },
    { status: "Approved", count: 156, color: "#30a46c" },
    { status: "Closed", count: 32, color: "#4e5158" },
  ],
};

const sidebarItems: { label: Tab; icon: React.ElementType; count: number }[] = [
  { label: "Inbox", icon: Inbox, count: 12 },
  { label: "Approvals", icon: CheckCircle2, count: 3 },
  { label: "Team", icon: Users, count: 0 },
  { label: "Analytics", icon: BarChart3, count: 0 },
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-1">
      <div className="w-1.5 h-1.5 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_infinite]" />
      <div className="w-1.5 h-1.5 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
      <div className="w-1.5 h-1.5 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "pending") return <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-[#f59e0b] font-medium animate-in fade-in duration-500"><Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Pending approval</span>;
  if (status === "approved") return <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-[#5e6ad2] font-medium animate-in fade-in duration-500"><Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Approved</span>;
  if (status === "sent") return <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-[#30a46c] font-medium animate-in fade-in duration-500"><Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Sent to Fiverr</span>;
  return null;
}

function WorkflowStep({ label, icon: Icon, active, completed }: { label: string; icon: React.ElementType; active: boolean; completed: boolean }) {
  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium transition-all duration-500",
      completed ? "bg-[#30a46c]/10 text-[#30a46c]" : active ? "bg-[#5e6ad2]/10 text-[#5e6ad2] scale-105" : "bg-white/[0.02] text-[#4e5158]"
    )}>
      {completed ? <Check className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
      <span className="hidden sm:inline">{label}</span>
    </div>
  );
}

/* ─── Approvals Tab ─── */
function ApprovalsView() {
  const [items, setItems] = useState(APPROVALS_DATA);
  const [animatedIdx, setAnimatedIdx] = useState(-1);

  useEffect(() => {
    const t = setTimeout(() => setAnimatedIdx(0), 800);
    return () => clearTimeout(t);
  }, []);

  const handleApprove = (id: number) => {
    setItems(prev => prev.map(a => a.id === id ? { ...a, status: "approved" as const } : a));
  };

  const pending = items.filter(a => a.status === "pending");
  const approved = items.filter(a => a.status === "approved");

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div>
          <p className="text-sm font-semibold text-white">Approval Queue</p>
          <p className="text-[11px] text-[#4e5158]">{pending.length} pending · {approved.length} approved today</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#30a46c]/10 text-[#30a46c] hover:bg-[#30a46c]/20 transition-colors cursor-pointer">Approve All</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {pending.length > 0 && (
          <div className="mb-2">
            <span className="text-[10px] text-[#4e5158] uppercase tracking-wider font-semibold px-1">Pending Review</span>
          </div>
        )}
        {pending.map((a, i) => (
          <div key={a.id} className={cn(
            "rounded-xl border border-[#f59e0b]/15 bg-[#f59e0b]/[0.03] p-3.5 transition-all",
            i <= animatedIdx ? "animate-in slide-in-from-bottom-2 fade-in duration-500" : ""
          )}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold" style={{ backgroundColor: `${a.color}20`, color: a.color }}>{a.initials}</div>
                <span className="text-[13px] font-medium text-white">{a.agent}</span>
                <ChevronRight className="h-3 w-3 text-[#4e5158]" />
                <span className="text-[13px] text-[#7a7d85]">{a.client}</span>
              </div>
              <span className="text-[10px] text-[#4e5158]">{a.time}</span>
            </div>
            <p className="text-[12px] text-[#a0a3ab] mb-3 leading-relaxed px-0.5">&ldquo;{a.preview}&rdquo;</p>
            <div className="flex items-center gap-2">
              <button onClick={() => handleApprove(a.id)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[#30a46c]/10 text-[#30a46c] hover:bg-[#30a46c]/20 transition-colors cursor-pointer">
                <Check className="h-3 w-3" /> Approve
              </button>
              <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer">Reject</button>
              <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-white/[0.04] text-[#7a7d85] hover:bg-white/[0.08] transition-colors cursor-pointer">Edit</button>
            </div>
          </div>
        ))}
        {approved.length > 0 && (
          <div className="mt-4 mb-2">
            <span className="text-[10px] text-[#4e5158] uppercase tracking-wider font-semibold px-1">Approved Today</span>
          </div>
        )}
        {approved.map((a) => (
          <div key={a.id} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-3.5 opacity-70">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold" style={{ backgroundColor: `${a.color}20`, color: a.color }}>{a.initials}</div>
                <span className="text-[13px] font-medium text-[#a0a3ab]">{a.agent}</span>
                <ChevronRight className="h-3 w-3 text-[#4e5158]" />
                <span className="text-[13px] text-[#7a7d85]">{a.client}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-[#30a46c]" />
                <span className="text-[10px] text-[#30a46c] font-medium">Sent</span>
              </div>
            </div>
            <p className="text-[12px] text-[#4e5158] mt-1.5 px-0.5 truncate">&ldquo;{a.preview}&rdquo;</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Team Tab ─── */
function TeamView() {
  const roleColors: Record<string, { bg: string; text: string; icon: React.ElementType }> = {
    Owner: { bg: "bg-[#f59e0b]/10", text: "text-[#f59e0b]", icon: Crown },
    Agent: { bg: "bg-[#5e6ad2]/10", text: "text-[#5e6ad2]", icon: Users },
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div>
          <p className="text-sm font-semibold text-white">Team Members</p>
          <p className="text-[11px] text-[#4e5158]">{TEAM_DATA.filter(m => m.status === "online").length} online · {TEAM_DATA.length} total</p>
        </div>
        <button className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer">+ Invite</button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {/* Table header */}
        <div className="grid grid-cols-[1fr_80px_70px_70px_60px] gap-2 px-4 py-2 border-b border-white/[0.04] text-[10px] text-[#4e5158] uppercase tracking-wider font-semibold">
          <span>Member</span>
          <span className="hidden sm:block">Role</span>
          <span className="text-center hidden sm:block">Active</span>
          <span className="text-center hidden sm:block">Resp. Time</span>
          <span className="text-center hidden sm:block">Rate</span>
        </div>
        {TEAM_DATA.map((member, i) => {
          const rc = roleColors[member.role] || roleColors.Agent;
          const RoleIcon = rc.icon;
          return (
            <div key={member.name} className="grid grid-cols-[1fr_80px_70px_70px_60px] gap-2 items-center px-4 py-3 border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors animate-in slide-in-from-bottom-1 fade-in duration-300" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex items-center gap-2.5">
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: `${member.color}20`, color: member.color }}>{member.initials}</div>
                  <div className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#111214]",
                    member.status === "online" ? "bg-[#30a46c]" : member.status === "away" ? "bg-[#f59e0b]" : "bg-[#4e5158]"
                  )} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-white truncate">{member.name}</p>
                  <p className="text-[10px] text-[#4e5158] capitalize">{member.status}</p>
                </div>
              </div>
              <span className={cn("hidden sm:flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded-md w-fit", rc.bg, rc.text)}>
                <RoleIcon className="h-2.5 w-2.5" /> {member.role}
              </span>
              <span className="text-[13px] font-semibold text-white text-center hidden sm:block">{member.conversations}</span>
              <span className={cn("text-[13px] text-center hidden sm:block", member.responseTime !== "—" ? "text-[#30a46c] font-medium" : "text-[#4e5158]")}>{member.responseTime}</span>
              <span className={cn("text-[13px] text-center hidden sm:block", member.approval !== "—" ? "text-white font-medium" : "text-[#4e5158]")}>{member.approval}</span>
            </div>
          );
        })}
        {/* Workload visualization */}
        <div className="px-4 py-4">
          <p className="text-[10px] text-[#4e5158] uppercase tracking-wider font-semibold mb-3">Workload Distribution</p>
          <div className="space-y-2.5">
            {TEAM_DATA.filter(m => m.status !== "offline").map((m) => (
              <div key={m.name} className="flex items-center gap-3">
                <span className="text-[11px] text-[#7a7d85] w-16 truncate">{m.name.split(" ")[0]}</span>
                <div className="flex-1 h-2 bg-white/[0.04] rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${(m.conversations / 6) * 100}%`, backgroundColor: m.conversations > 4 ? "#f59e0b" : m.color }} />
                </div>
                <span className="text-[11px] text-[#4e5158] w-4 text-right">{m.conversations}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Analytics Tab ─── */
function AnalyticsView() {
  const maxCount = Math.max(...ANALYTICS_DATA.dailyMessages.map(d => d.count));
  const totalStatus = ANALYTICS_DATA.statusBreakdown.reduce((s, b) => s + b.count, 0);

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-4 py-3 border-b border-white/[0.06] shrink-0">
        <p className="text-sm font-semibold text-white">Analytics</p>
        <p className="text-[11px] text-[#4e5158]">Track performance across your team</p>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Metric cards */}
        <div className="grid grid-cols-2 gap-2">
          {ANALYTICS_DATA.metrics.map((m, i) => (
            <div key={m.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 animate-in slide-in-from-bottom-1 fade-in duration-400" style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-[#4e5158] uppercase tracking-wider font-medium">{m.label}</span>
                <span className={cn("text-[10px] font-medium", m.positive ? "text-[#30a46c]" : "text-[#e5484d]")}>{m.change}</span>
              </div>
              <p className="text-xl font-bold text-white tracking-tight">{m.value}</p>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Bar chart */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
            <p className="text-xs font-semibold text-white mb-3">Messages (Last 7 Days)</p>
            <div className="flex items-end gap-1.5 h-24">
              {ANALYTICS_DATA.dailyMessages.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[9px] font-medium text-[#7a7d85]">{d.count}</span>
                  <div className="w-full bg-[#5e6ad2] rounded-t-sm min-h-[3px] transition-all duration-1000" style={{ height: `${(d.count / maxCount) * 70}px` }} />
                  <span className="text-[9px] text-[#4e5158]">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Status breakdown */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
            <p className="text-xs font-semibold text-white mb-3">Status Breakdown</p>
            <div className="space-y-2.5">
              {ANALYTICS_DATA.statusBreakdown.map((s) => (
                <div key={s.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-[12px] font-medium text-[#e8e8e8]">{s.status}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-16 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${(s.count / totalStatus) * 100}%`, backgroundColor: s.color }} />
                    </div>
                    <span className="text-[11px] text-[#7a7d85] w-7 text-right">{s.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top performers */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
          <p className="text-xs font-semibold text-white mb-3">Top Performers</p>
          <div className="space-y-2">
            {[
              { name: "Alex Kim", initials: "AK", color: "#30a46c", convos: 45, rate: "96%", time: "1.2m" },
              { name: "Jessica Lee", initials: "JL", color: "#e5484d", convos: 38, rate: "92%", time: "2.1m" },
              { name: "Mike Davis", initials: "MD", color: "#f59e0b", convos: 22, rate: "88%", time: "3.4m" },
            ].map((a, i) => (
              <div key={a.name} className="flex items-center justify-between py-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#4e5158] w-3">{i + 1}</span>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold" style={{ backgroundColor: `${a.color}20`, color: a.color }}>{a.initials}</div>
                  <span className="text-[12px] font-medium text-white">{a.name}</span>
                </div>
                <div className="flex items-center gap-4 text-[11px]">
                  <span className="text-[#7a7d85]">{a.convos} convos</span>
                  <span className="text-[#30a46c] font-medium">{a.rate}</span>
                  <span className="text-[#7a7d85]">{a.time} avg</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Inbox Tab (Chat view) ─── */
function InboxView({
  visibleMessages, scrollRef, assignee, hasStarted,
}: {
  visibleMessages: Message[]; scrollRef: React.RefObject<HTMLDivElement | null>; assignee: string | null; hasStarted: boolean;
}) {
  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#5e6ad2]/20 flex items-center justify-center text-xs font-medium text-[#5e6ad2]">SA</div>
          <div>
            <p className="text-sm font-medium text-white">sarah_designs</p>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#30a46c]" />
              <p className="text-xs text-[#7a7d85]">Online</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {assignee && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#5e6ad2]/10 border border-[#5e6ad2]/20 text-[10px] sm:text-xs text-[#5e6ad2] font-medium animate-in slide-in-from-right-2 fade-in duration-500">
              <div className="w-4 h-4 rounded-full bg-[#5e6ad2]/30 flex items-center justify-center text-[8px] font-bold">AX</div>
              <span className="hidden sm:inline">Assigned:</span> Alex
            </div>
          )}
        </div>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {visibleMessages.length === 0 && !hasStarted && (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
            <MessageSquare className="h-8 w-8 text-[#4e5158] mb-3" />
            <p className="text-sm text-[#7a7d85]">Watch the live demo...</p>
          </div>
        )}
        {visibleMessages.map((msg) => (
          <div key={`${msg.id}-${msg.status}`} className={cn("flex gap-2.5 animate-in slide-in-from-bottom-2 fade-in duration-500", msg.sender === "client" ? "justify-start" : "justify-end")}>
            {msg.sender === "client" && <div className="w-7 h-7 rounded-full bg-[#2a2c30] flex items-center justify-center text-[10px] text-[#7a7d85] shrink-0 mt-0.5 font-medium">{msg.initials}</div>}
            <div className={cn("max-w-[75%] flex flex-col", msg.sender === "agent" && "items-end")}>
              <p className="text-[10px] sm:text-xs font-medium mb-1 px-0.5 text-[#7a7d85]">{msg.name}</p>
              <div className={cn(
                "rounded-2xl px-3.5 py-2.5 transition-all duration-500",
                msg.sender === "client" ? "bg-white/[0.04] rounded-tl-sm"
                  : msg.status === "pending" ? "bg-[#f59e0b]/10 border border-[#f59e0b]/20 rounded-tr-sm"
                  : msg.status === "approved" ? "bg-[#5e6ad2]/15 border border-[#5e6ad2]/25 rounded-tr-sm"
                  : msg.status === "sent" ? "bg-[#5e6ad2] rounded-tr-sm"
                  : "bg-white/[0.04] rounded-tr-sm"
              )}>
                {msg.status === "typing" ? <div className="py-1"><TypingIndicator /></div> : (
                  <>
                    <p className={cn("text-[13px] sm:text-sm leading-relaxed", msg.status === "sent" ? "text-white" : "text-[#e8e8e8]")}>{msg.content}</p>
                    {msg.hasImage && (
                      <div className="mt-2 rounded-lg bg-white/[0.06] border border-white/[0.06] p-3 flex items-center gap-2.5 cursor-pointer hover:bg-white/[0.08] transition-colors">
                        <div className="w-10 h-10 rounded-md bg-gradient-to-br from-[#5e6ad2]/30 to-[#30a46c]/30 flex items-center justify-center"><ImageIcon className="h-4 w-4 text-[#7a7d85]" /></div>
                        <div><p className="text-xs font-medium text-[#e8e8e8]">color_reference.png</p><p className="text-[10px] text-[#4e5158]">245 KB</p></div>
                      </div>
                    )}
                  </>
                )}
              </div>
              {msg.sender === "agent" && msg.status && msg.status !== "typing" && (
                <div className="flex items-center gap-2 mt-1.5 px-0.5">
                  <span className="text-[10px] sm:text-xs text-[#4e5158]">{msg.time}</span>
                  <StatusBadge status={msg.status} />
                  {msg.status === "pending" && (
                    <div className="flex items-center gap-1 animate-in fade-in slide-in-from-right-2 duration-500">
                      <button className="px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-medium bg-[#30a46c]/10 text-[#30a46c] hover:bg-[#30a46c]/20 transition-colors cursor-pointer">Approve</button>
                      <button className="px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer">Reject</button>
                    </div>
                  )}
                </div>
              )}
              {msg.sender === "client" && <span className="text-[10px] sm:text-xs text-[#4e5158] mt-1 px-0.5">{msg.time}</span>}
            </div>
            {msg.sender === "agent" && msg.status !== "typing" && <div className="w-7 h-7 rounded-full bg-[#5e6ad2]/20 flex items-center justify-center text-[10px] text-[#5e6ad2] shrink-0 mt-0.5 font-medium">{msg.initials}</div>}
          </div>
        ))}
      </div>
      <div className="border-t border-white/[0.06] px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-white/[0.03] rounded-lg px-3.5 py-2.5 border border-white/[0.06]">
            <span className="text-sm text-[#4e5158]">Write a reply...</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center justify-center text-[#4e5158]"><ImageIcon className="h-3.5 w-3.5" /></div>
            <div className="w-8 h-8 rounded-lg bg-[#5e6ad2]/20 flex items-center justify-center text-[#5e6ad2]"><Send className="h-3.5 w-3.5" /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ─── */
export function InteractiveDemo() {
  const [activeTab, setActiveTab] = useState<Tab>("Inbox");
  const [visibleMessages, setVisibleMessages] = useState<Message[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [approvalNotif, setApprovalNotif] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const demoRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, []);

  useEffect(() => { scrollToBottom(); }, [visibleMessages, scrollToBottom]);

  const runDemo = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
    setHasStarted(true);
    setActiveTab("Inbox");
    setVisibleMessages([]);
    setCurrentStep(0);
    setAssignee(null);
    setApprovalNotif(false);

    const timings = [
      { delay: 600, action: () => { setVisibleMessages([DEMO_FLOW[0]]); setCurrentStep(1); } },
      { delay: 2200, action: () => { setVisibleMessages(prev => [...prev, DEMO_FLOW[1]]); } },
      { delay: 3800, action: () => { setAssignee("Alex"); setCurrentStep(2); } },
      { delay: 4800, action: () => { setVisibleMessages(prev => [...prev, DEMO_FLOW[2]]); } },
      { delay: 6500, action: () => {
        setVisibleMessages(prev => prev.filter(m => m.status !== "typing").concat([DEMO_FLOW[3]]));
        setCurrentStep(3);
        setApprovalNotif(true);
      }},
      { delay: 8500, action: () => {
        setVisibleMessages(prev => prev.map(m => m.id === 4 ? DEMO_FLOW[4] : m));
        setCurrentStep(4);
        setApprovalNotif(false);
      }},
      { delay: 10200, action: () => {
        setVisibleMessages(prev => prev.map(m => m.id === 4 || m.id === 5 ? DEMO_FLOW[5] : m));
        setCurrentStep(5);
      }},
      { delay: 13000, action: () => { setIsRunning(false); } },
    ];
    const timeouts = timings.map(t => setTimeout(t.action, t.delay));
    return () => timeouts.forEach(clearTimeout);
  }, [isRunning]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && !hasStarted) runDemo(); },
      { threshold: 0.3 }
    );
    const el = demoRef.current;
    if (el) observer.observe(el);
    return () => { if (el) observer.unobserve(el); };
  }, [hasStarted, runDemo]);

  const workflowSteps = [
    { label: "Client Message", icon: MessageSquare, step: 1 },
    { label: "Agent Reply", icon: Send, step: 2 },
    { label: "Approval", icon: Shield, step: 3 },
    { label: "Approved", icon: Check, step: 4 },
    { label: "Sent", icon: CheckCircle2, step: 5 },
  ];

  const urlMap: Record<Tab, string> = { Inbox: "app.synko.site/inbox", Approvals: "app.synko.site/approvals", Team: "app.synko.site/team", Analytics: "app.synko.site/analytics" };

  return (
    <div ref={demoRef} className="relative mx-auto max-w-5xl mt-16 sm:mt-20 px-4">
      {/* Workflow progress bar — only visible on Inbox tab */}
      {activeTab === "Inbox" && (
        <div className="flex items-center justify-center gap-1 sm:gap-2 mb-4 sm:mb-6">
          {workflowSteps.map((ws, i) => (
            <div key={ws.label} className="flex items-center gap-1 sm:gap-2">
              <WorkflowStep label={ws.label} icon={ws.icon} active={currentStep === ws.step} completed={currentStep > ws.step} />
              {i < workflowSteps.length - 1 && <ChevronRight className={cn("h-3 w-3 transition-colors duration-500", currentStep > ws.step ? "text-[#30a46c]" : "text-[#2a2b2e]")} />}
            </div>
          ))}
        </div>
      )}
      {activeTab !== "Inbox" && <div className="mb-4 sm:mb-6 h-[30px]" />}

      <div className="linear-glow-lg rounded-xl border border-white/[0.08] bg-[#111214] overflow-hidden shadow-2xl shadow-black/50">
        {/* Window chrome */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06] bg-[#0d0e10]">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#e5484d]/80 hover:bg-[#e5484d] transition-colors" />
            <div className="w-3 h-3 rounded-full bg-[#f59e0b]/80 hover:bg-[#f59e0b] transition-colors" />
            <div className="w-3 h-3 rounded-full bg-[#30a46c]/80 hover:bg-[#30a46c] transition-colors" />
          </div>
          <div className="flex-1 flex justify-center">
            <div className="text-xs text-[#7a7d85] bg-[#1a1c20] px-4 py-1 rounded-md flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#30a46c]" />
              {urlMap[activeTab]}
            </div>
          </div>
        </div>

        {/* App content */}
        <div className="flex h-[380px] sm:h-[440px]">
          {/* Sidebar */}
          <div className="w-[52px] sm:w-[200px] border-r border-white/[0.06] flex flex-col">
            <div className="hidden sm:flex items-center gap-2 p-4 pb-5">
              <div className="w-7 h-7 rounded-lg bg-[#5e6ad2] flex items-center justify-center text-xs font-bold text-white">S</div>
              <span className="text-sm font-semibold text-white">Synko</span>
            </div>
            <div className="sm:hidden flex justify-center py-3">
              <div className="w-7 h-7 rounded-lg bg-[#5e6ad2] flex items-center justify-center text-xs font-bold text-white">S</div>
            </div>
            <div className="px-1.5 sm:px-2 space-y-0.5 flex-1">
              {sidebarItems.map((item) => (
                <button
                  key={item.label}
                  onClick={() => !isRunning && setActiveTab(item.label)}
                  className={cn(
                    "flex items-center justify-center sm:justify-between w-full px-2 sm:px-3 py-2 rounded-lg text-[13px] transition-colors",
                    activeTab === item.label ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:bg-white/[0.03] cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </div>
                  {item.count > 0 && (
                    <span className={cn(
                      "hidden sm:flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                      item.label === "Approvals" && approvalNotif ? "bg-[#f59e0b] text-black animate-in zoom-in duration-300" : "bg-white/[0.06] text-[#7a7d85]"
                    )}>
                      {item.label === "Approvals" && approvalNotif ? item.count + 1 : item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation list — only for Inbox */}
          {activeTab === "Inbox" && (
            <div className="w-[240px] border-r border-white/[0.06] hidden md:block">
              <div className="p-2.5 border-b border-white/[0.06]">
                <div className="flex items-center gap-2 bg-white/[0.03] rounded-lg px-3 py-2 text-sm text-[#4e5158]">
                  <MessageSquare className="h-3.5 w-3.5" /> Search messages...
                </div>
              </div>
              <div className="p-1.5">
                {conversations.map((c, i) => (
                  <div key={i} className={cn("flex items-start gap-2.5 p-2.5 rounded-lg mb-0.5 transition-all cursor-pointer", i === 0 ? "bg-white/[0.06]" : "hover:bg-white/[0.03]")}>
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-medium shrink-0", i === 0 ? "bg-[#5e6ad2]/20 text-[#5e6ad2]" : "bg-[#2a2c30] text-[#7a7d85]")}>{c.name.slice(0, 2).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className={cn("text-[13px] font-medium truncate", c.unread ? "text-white" : "text-[#a0a3ab]")}>{c.name}</span>
                        <span className="text-[10px] text-[#4e5158] shrink-0 ml-1">{c.time}</span>
                      </div>
                      <p className="text-xs text-[#4e5158] truncate">{c.msg}</p>
                    </div>
                    {c.unread && <div className="w-2 h-2 rounded-full bg-[#5e6ad2] shrink-0 mt-1.5" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main content area */}
          {activeTab === "Inbox" && <InboxView visibleMessages={visibleMessages} scrollRef={scrollRef} assignee={assignee} hasStarted={hasStarted} />}
          {activeTab === "Approvals" && <ApprovalsView />}
          {activeTab === "Team" && <TeamView />}
          {activeTab === "Analytics" && <AnalyticsView />}
        </div>
      </div>

      {/* Replay button */}
      {!isRunning && hasStarted && activeTab === "Inbox" && (
        <div className="flex justify-center mt-4">
          <button onClick={runDemo} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm text-[#7a7d85] hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer">
            <Send className="h-3.5 w-3.5" /> Replay Demo
          </button>
        </div>
      )}

      <div className="absolute -inset-x-20 top-1/2 -z-10 h-[300px] bg-[#5e6ad2]/[0.06] blur-[100px] rounded-full" />
    </div>
  );
}

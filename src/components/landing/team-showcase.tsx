"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Users, MessageSquare, ArrowRight, Circle, CheckCircle2,
  Bell, BarChart3, Zap, Shield, Send, Hash, AtSign,
  ArrowUpDown, Clock, TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ActivityEvent {
  id: number;
  type: "assign" | "approve" | "transfer" | "route" | "sync" | "escalate" | "note" | "chat";
  user: string;
  initials: string;
  color: string;
  content: string;
  time: string;
  channel?: string;
}

const ACTIVITY_EVENTS: ActivityEvent[] = [
  { id: 1, type: "assign", user: "Sarah M.", initials: "SM", color: "#5e6ad2", content: "assigned techstartup_inc to Alex K.", time: "Just now" },
  { id: 2, type: "chat", user: "Alex K.", initials: "AK", color: "#30a46c", content: "I'll handle the logo revision request — already have context on this one", time: "30s ago", channel: "design-team" },
  { id: 3, type: "approve", user: "Sarah M.", initials: "SM", color: "#5e6ad2", content: "approved reply to sarah_designs", time: "1m ago" },
  { id: 4, type: "sync", user: "System", initials: "SY", color: "#f59e0b", content: "Synced 3 new messages from Fiverr", time: "1m ago" },
  { id: 5, type: "route", user: "Auto-Router", initials: "AR", color: "#a855f7", content: "Routed dev_agency to Engineering queue based on keywords", time: "2m ago" },
  { id: 6, type: "note", user: "Mike D.", initials: "MD", color: "#f59e0b", content: "Added internal note: \"Client prefers earth tones, see ref images\"", time: "2m ago" },
  { id: 7, type: "transfer", user: "Alex K.", initials: "AK", color: "#30a46c", content: "transferred mark_photo to Jessica L.", time: "3m ago" },
  { id: 8, type: "escalate", user: "System", initials: "SY", color: "#e5484d", content: "Escalated: lisa_brand waiting >2h without reply", time: "3m ago" },
  { id: 9, type: "chat", user: "Jessica L.", initials: "JL", color: "#e5484d", content: "Got it! Checking the deliverables now @Alex K.", time: "4m ago", channel: "general" },
  { id: 10, type: "approve", user: "Sarah M.", initials: "SM", color: "#5e6ad2", content: "approved 2 draft replies in bulk", time: "5m ago" },
];

const TEAM_MEMBERS = [
  { name: "Sarah M.", initials: "SM", role: "Manager", status: "online", color: "#5e6ad2", activeConvos: 0, responseTime: "—" },
  { name: "Alex K.", initials: "AK", role: "Agent", status: "online", color: "#30a46c", activeConvos: 5, responseTime: "1.2m" },
  { name: "Jessica L.", initials: "JL", role: "Agent", status: "online", color: "#e5484d", activeConvos: 3, responseTime: "2.1m" },
  { name: "Mike D.", initials: "MD", role: "Agent", status: "away", color: "#f59e0b", activeConvos: 2, responseTime: "3.4m" },
  { name: "Chris T.", initials: "CT", role: "Agent", status: "offline", color: "#7a7d85", activeConvos: 0, responseTime: "—" },
];

const METRICS = [
  { label: "Avg. Response", value: "1.8m", change: "-12%", positive: true, icon: Clock },
  { label: "Resolved Today", value: "24", change: "+18%", positive: true, icon: CheckCircle2 },
  { label: "Approval Rate", value: "94%", change: "+3%", positive: true, icon: Shield },
  { label: "Active Convos", value: "10", change: "+2", positive: false, icon: MessageSquare },
];

const CHAT_MESSAGES = [
  { user: "Sarah M.", initials: "SM", color: "#5e6ad2", text: "Team, we have 3 new conversations from overnight. I've auto-assigned them based on workload.", time: "9:02 AM" },
  { user: "Alex K.", initials: "AK", color: "#30a46c", text: "Got mine! The logo client wants revisions — I'll draft a reply and send for approval.", time: "9:04 AM" },
  { user: "Jessica L.", initials: "JL", color: "#e5484d", text: "Taking the dev_agency one. @Mike D. can you check the API docs they mentioned?", time: "9:05 AM" },
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1">
      <div className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_infinite]" />
      <div className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
      <div className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
    </div>
  );
}

const eventIcons: Record<string, React.ElementType> = {
  assign: Users,
  approve: CheckCircle2,
  transfer: ArrowUpDown,
  route: Zap,
  sync: ArrowRight,
  escalate: Bell,
  note: MessageSquare,
  chat: Hash,
};

const eventColors: Record<string, string> = {
  assign: "text-[#5e6ad2] bg-[#5e6ad2]/10",
  approve: "text-[#30a46c] bg-[#30a46c]/10",
  transfer: "text-[#a855f7] bg-[#a855f7]/10",
  route: "text-[#a855f7] bg-[#a855f7]/10",
  sync: "text-[#f59e0b] bg-[#f59e0b]/10",
  escalate: "text-[#e5484d] bg-[#e5484d]/10",
  note: "text-[#7a7d85] bg-white/[0.04]",
  chat: "text-[#5e6ad2] bg-[#5e6ad2]/10",
};

export function TeamShowcase() {
  const [visibleEvents, setVisibleEvents] = useState<ActivityEvent[]>([]);
  const [chatMessages, setChatMessages] = useState<typeof CHAT_MESSAGES>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [metricsAnimated, setMetricsAnimated] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [activeTab, setActiveTab] = useState<"activity" | "chat">("activity");
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [visibleEvents, chatMessages, scrollToBottom]);

  const runDemo = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
    setHasStarted(true);
    setVisibleEvents([]);
    setChatMessages([]);
    setShowTyping(false);
    setMetricsAnimated(false);
    setActiveTab("activity");

    const timeouts: ReturnType<typeof setTimeout>[] = [];

    timeouts.push(setTimeout(() => setMetricsAnimated(true), 400));

    timeouts.push(setTimeout(() => setVisibleEvents([ACTIVITY_EVENTS[0]]), 800));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[1], ...prev]), 1800));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[2], ...prev]), 3000));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[3], ...prev]), 4200));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[4], ...prev]), 5500));

    timeouts.push(setTimeout(() => setActiveTab("chat"), 7000));
    timeouts.push(setTimeout(() => setChatMessages([CHAT_MESSAGES[0]]), 7500));
    timeouts.push(setTimeout(() => { setChatMessages(prev => [...prev, CHAT_MESSAGES[1]]); }, 9000));
    timeouts.push(setTimeout(() => setShowTyping(true), 10500));
    timeouts.push(setTimeout(() => {
      setShowTyping(false);
      setChatMessages(prev => [...prev, CHAT_MESSAGES[2]]);
    }, 12000));

    timeouts.push(setTimeout(() => setActiveTab("activity"), 14000));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[5], ...prev]), 14500));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[6], ...prev]), 15500));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[7], ...prev]), 16500));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[8], ...prev]), 17500));
    timeouts.push(setTimeout(() => setVisibleEvents(prev => [ACTIVITY_EVENTS[9], ...prev]), 18500));

    timeouts.push(setTimeout(() => setIsRunning(false), 20000));

    return () => timeouts.forEach(clearTimeout);
  }, [isRunning]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasStarted) {
          runDemo();
        }
      },
      { threshold: 0.2 }
    );
    const el = containerRef.current;
    if (el) observer.observe(el);
    return () => { if (el) observer.unobserve(el); };
  }, [hasStarted, runDemo]);

  return (
    <section ref={containerRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-32">
      <div className="text-center mb-10 sm:mb-14">
        <div className="inline-flex items-center gap-2 mb-5 px-3 py-1.5 rounded-full bg-[#30a46c]/10 border border-[#30a46c]/20 text-[12px] text-[#30a46c] font-medium">
          <Users className="h-3 w-3" />
          Real-time Team Collaboration
        </div>
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[-0.03em] text-white">
          Your team, always in sync
        </h2>
        <p className="mt-3 text-[15px] sm:text-base text-[#7a7d85] max-w-xl mx-auto">
          Watch your team collaborate in real time — auto-routing, smart assignments, internal chat, and instant approvals.
        </p>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-[#111214] overflow-hidden shadow-2xl shadow-black/50">
        {/* Top metrics bar */}
        <div className="border-b border-white/[0.06] px-4 sm:px-6 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {METRICS.map((m) => (
              <div key={m.label} className={cn(
                "flex items-center gap-3 transition-all duration-700",
                metricsAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
              )}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] shrink-0">
                  <m.icon className="h-3.5 w-3.5 text-[#7a7d85]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-bold text-white leading-none">{m.value}</span>
                    <span className={cn("text-[10px] font-medium", m.positive ? "text-[#30a46c]" : "text-[#f59e0b]")}>{m.change}</span>
                  </div>
                  <span className="text-[11px] text-[#4e5158]">{m.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex h-[420px] sm:h-[460px]">
          {/* Team presence panel */}
          <div className="w-[200px] lg:w-[220px] border-r border-white/[0.06] hidden md:flex flex-col">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <span className="text-xs font-semibold text-[#7a7d85] uppercase tracking-wider">Team ({TEAM_MEMBERS.filter(m => m.status !== "offline").length} online)</span>
            </div>
            <div className="flex-1 p-2 space-y-0.5 overflow-y-auto">
              {TEAM_MEMBERS.map((member) => (
                <div key={member.name} className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.03] transition-colors cursor-pointer group">
                  <div className="relative shrink-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: `${member.color}20`, color: member.color }}>
                      {member.initials}
                    </div>
                    <div className={cn(
                      "absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#111214]",
                      member.status === "online" ? "bg-[#30a46c]" :
                      member.status === "away" ? "bg-[#f59e0b]" : "bg-[#4e5158]"
                    )} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[#e8e8e8] truncate">{member.name}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#4e5158]">{member.role}</span>
                      {member.activeConvos > 0 && (
                        <span className="text-[10px] text-[#7a7d85]">{member.activeConvos} active</span>
                      )}
                    </div>
                  </div>
                  {member.responseTime !== "—" && (
                    <span className="text-[10px] text-[#30a46c] font-medium shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">{member.responseTime}</span>
                  )}
                </div>
              ))}
            </div>
            {/* Workload bar */}
            <div className="px-3 py-3 border-t border-white/[0.06]">
              <span className="text-[10px] text-[#4e5158] uppercase tracking-wider font-medium">Workload</span>
              <div className="mt-2 space-y-1.5">
                {TEAM_MEMBERS.filter(m => m.status !== "offline").map((m) => (
                  <div key={m.name} className="flex items-center gap-2">
                    <span className="text-[10px] text-[#7a7d85] w-6">{m.initials}</span>
                    <div className="flex-1 h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-1000"
                        style={{
                          width: `${(m.activeConvos / 6) * 100}%`,
                          backgroundColor: m.activeConvos > 4 ? "#f59e0b" : m.color,
                        }}
                      />
                    </div>
                    <span className="text-[10px] text-[#4e5158] w-3 text-right">{m.activeConvos}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main content area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Tabs */}
            <div className="flex items-center gap-0 border-b border-white/[0.06] px-4">
              <button
                onClick={() => setActiveTab("activity")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium border-b-2 transition-all cursor-pointer",
                  activeTab === "activity" ? "border-[#5e6ad2] text-white" : "border-transparent text-[#4e5158] hover:text-[#7a7d85]"
                )}
              >
                <Zap className="h-3.5 w-3.5" /> Activity
              </button>
              <button
                onClick={() => setActiveTab("chat")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium border-b-2 transition-all cursor-pointer",
                  activeTab === "chat" ? "border-[#5e6ad2] text-white" : "border-transparent text-[#4e5158] hover:text-[#7a7d85]"
                )}
              >
                <Hash className="h-3.5 w-3.5" /> Team Chat
                {chatMessages.length > 0 && activeTab !== "chat" && (
                  <span className="h-4 min-w-4 flex items-center justify-center rounded-full bg-[#5e6ad2] text-[9px] font-bold text-white px-1">{chatMessages.length}</span>
                )}
              </button>
              <button className="flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium border-b-2 border-transparent text-[#4e5158] hover:text-[#7a7d85] transition-all cursor-pointer">
                <BarChart3 className="h-3.5 w-3.5" /> Insights
              </button>
            </div>

            {/* Content */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto">
              {activeTab === "activity" ? (
                <div className="p-3 space-y-1">
                  {visibleEvents.length === 0 && !hasStarted && (
                    <div className="flex flex-col items-center justify-center h-64 text-center opacity-60">
                      <Zap className="h-8 w-8 text-[#4e5158] mb-3" />
                      <p className="text-sm text-[#7a7d85]">Watch the live activity feed...</p>
                    </div>
                  )}
                  {visibleEvents.map((event) => {
                    const Icon = eventIcons[event.type];
                    const colorClass = eventColors[event.type];
                    return (
                      <div key={`${event.id}-${event.type}`} className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-white/[0.02] transition-all animate-in slide-in-from-top-2 fade-in duration-400">
                        <div className={cn("flex h-7 w-7 items-center justify-center rounded-lg shrink-0 mt-0.5", colorClass)}>
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] text-[#e8e8e8]">
                            <span className="font-medium text-white">{event.user}</span>{" "}
                            {event.content}
                          </p>
                          <span className="text-[11px] text-[#4e5158]">{event.time}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col h-full">
                  {/* Channel header */}
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06]">
                    <Hash className="h-3.5 w-3.5 text-[#4e5158]" />
                    <span className="text-sm font-medium text-white">design-team</span>
                    <span className="text-xs text-[#4e5158]">4 members</span>
                  </div>
                  {/* Messages */}
                  <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className="flex gap-2.5 animate-in slide-in-from-bottom-2 fade-in duration-500">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5"
                          style={{ backgroundColor: `${msg.color}20`, color: msg.color }}
                        >
                          {msg.initials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[13px] font-medium text-white">{msg.user}</span>
                            <span className="text-[10px] text-[#4e5158]">{msg.time}</span>
                          </div>
                          <p className="text-[13px] text-[#e8e8e8] leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                    ))}
                    {showTyping && (
                      <div className="flex gap-2.5 animate-in fade-in duration-300">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 bg-[#e5484d]/20 text-[#e5484d]">JL</div>
                        <div>
                          <span className="text-[13px] font-medium text-white">Jessica L.</span>
                          <div className="mt-1 bg-white/[0.04] rounded-xl px-3 py-2">
                            <TypingDots />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Input */}
                  <div className="border-t border-white/[0.06] px-4 py-2.5">
                    <div className="flex items-center gap-2 bg-white/[0.03] rounded-lg px-3 py-2 border border-white/[0.06]">
                      <AtSign className="h-3.5 w-3.5 text-[#4e5158]" />
                      <span className="text-sm text-[#4e5158]">Message #design-team</span>
                      <div className="ml-auto">
                        <Send className="h-3.5 w-3.5 text-[#4e5158]" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right panel — Notifications & Routing */}
          <div className="w-[220px] lg:w-[240px] border-l border-white/[0.06] hidden lg:flex flex-col">
            <div className="px-4 py-3 border-b border-white/[0.06]">
              <span className="text-xs font-semibold text-[#7a7d85] uppercase tracking-wider">Smart Notifications</span>
            </div>
            <div className="flex-1 p-2 space-y-1 overflow-y-auto">
              {[
                { icon: Bell, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10", title: "SLA Warning", desc: "lisa_brand waiting 2h+", time: "3m" },
                { icon: CheckCircle2, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10", title: "Approval Complete", desc: "Reply sent to sarah_designs", time: "5m" },
                { icon: Zap, color: "text-[#a855f7]", bg: "bg-[#a855f7]/10", title: "Auto-Routed", desc: "dev_agency → Engineering", time: "8m" },
                { icon: TrendingUp, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10", title: "Daily Report", desc: "24 resolved, 94% approval rate", time: "1h" },
                { icon: Users, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10", title: "Team Update", desc: "Jessica L. is now online", time: "1h" },
              ].map((notif, i) => (
                <div key={i} className={cn(
                  "flex items-start gap-2.5 px-2.5 py-2.5 rounded-lg hover:bg-white/[0.03] transition-all cursor-pointer",
                  metricsAnimated ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4",
                )} style={{ transitionDelay: `${i * 150 + 600}ms`, transitionDuration: "500ms" }}>
                  <div className={cn("flex h-6 w-6 items-center justify-center rounded-md shrink-0", notif.bg)}>
                    <notif.icon className={cn("h-3 w-3", notif.color)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white">{notif.title}</p>
                    <p className="text-[11px] text-[#4e5158] truncate">{notif.desc}</p>
                  </div>
                  <span className="text-[10px] text-[#4e5158] shrink-0">{notif.time}</span>
                </div>
              ))}
            </div>

            {/* Routing Rules */}
            <div className="border-t border-white/[0.06]">
              <div className="px-4 py-2.5">
                <span className="text-[10px] text-[#4e5158] uppercase tracking-wider font-medium">Active Rules</span>
              </div>
              <div className="px-2 pb-2 space-y-1">
                {[
                  { rule: "\"API\" → Engineering", active: true },
                  { rule: "\"design\" → Design Team", active: true },
                  { rule: "Priority clients → Sarah M.", active: true },
                ].map((r, i) => (
                  <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-white/[0.02]">
                    <Circle className={cn("h-1.5 w-1.5 fill-current", r.active ? "text-[#30a46c]" : "text-[#4e5158]")} />
                    <span className="text-[11px] text-[#7a7d85] truncate">{r.rule}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Replay */}
      {!isRunning && hasStarted && (
        <div className="flex justify-center mt-4">
          <button
            onClick={runDemo}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] text-sm text-[#7a7d85] hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" /> Replay Demo
          </button>
        </div>
      )}
    </section>
  );
}

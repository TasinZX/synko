"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Zap, Users, ArrowUpDown, Bell, Shield, Clock,
  Plus, MoreHorizontal, ToggleLeft, ToggleRight, ChevronRight,
  AlertTriangle, Check, Play, X, Pencil, Trash2, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Rule {
  id: string;
  name: string;
  description: string;
  type: string;
  enabled: boolean;
  trigger: string;
  action: string;
  lastTriggeredAt?: string | null;
  triggerCount: number;
}

const typeConfig: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  routing: { icon: ArrowUpDown, color: "text-[#a855f7]", bg: "bg-[#a855f7]/10", label: "Routing" },
  assignment: { icon: Users, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10", label: "Assignment" },
  escalation: { icon: AlertTriangle, color: "text-[#e5484d]", bg: "bg-[#e5484d]/10", label: "Escalation" },
  notification: { icon: Bell, color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10", label: "Notification" },
  approval: { icon: Shield, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10", label: "Approval" },
};
const TYPES = Object.entries(typeConfig).map(([k, v]) => ({ key: k, ...v }));

function timeAgo(d: string | null | undefined) {
  if (!d) return null;
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const SEED_RULES: Omit<Rule, "id">[] = [
  { name: "API Keyword Router", description: "Routes conversations mentioning API, code, or technical terms to Engineering team", type: "routing", enabled: true, trigger: "Message contains: API, code, technical, bug", action: "Route to Engineering queue", triggerCount: 47 },
  { name: "Design Auto-Assign", description: "Assigns design-related conversations to agents with lowest workload", type: "assignment", enabled: true, trigger: "Message contains: logo, design, brand, color", action: "Assign to lowest-workload design agent", triggerCount: 123 },
  { name: "SLA Escalation", description: "Escalates conversations without reply after 2 hours", type: "escalation", enabled: true, trigger: "No reply for 2+ hours", action: "Notify manager + escalate priority", triggerCount: 18 },
  { name: "Priority Client Alert", description: "Instant notification for messages from priority clients", type: "notification", enabled: true, trigger: "Client in priority list", action: "Push notification to manager", triggerCount: 56 },
  { name: "Round-Robin Assignment", description: "Distributes new conversations evenly across online agents", type: "assignment", enabled: true, trigger: "New conversation received", action: "Assign to next available agent", triggerCount: 234 },
  { name: "Off-Hours Auto-Reply", description: "Sends auto-acknowledgment outside business hours", type: "notification", enabled: false, trigger: "Message received outside 9AM-6PM", action: "Send acknowledgment template", triggerCount: 0 },
];

export default function AutomationPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("routing");
  const [trigger, setTrigger] = useState("");
  const [action, setAction] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/automation/rules");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRules(data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setName(""); setDescription(""); setType("routing"); setTrigger(""); setAction("");
    setEditing(null); setModal("create");
  };

  const openEdit = (r: Rule) => {
    setName(r.name); setDescription(r.description); setType(r.type); setTrigger(r.trigger); setAction(r.action);
    setEditing(r); setModal("edit"); setMenuOpen(null);
  };

  const saveRule = async () => {
    if (!name.trim() || !trigger.trim() || !action.trim()) { toast.error("Name, trigger, and action are required"); return; }
    setSaving(true);
    try {
      const body = { name, description, type, trigger, action };
      if (modal === "edit" && editing) {
        const res = await fetch(`/api/automation/rules/${editing.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error();
        toast.success("Rule updated");
      } else {
        const res = await fetch("/api/automation/rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!res.ok) throw new Error();
        toast.success("Rule created");
      }
      setModal(null); load();
    } catch { toast.error("Failed to save rule"); }
    finally { setSaving(false); }
  };

  const toggleRule = async (r: Rule) => {
    try {
      await fetch(`/api/automation/rules/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !r.enabled }) });
      setRules(prev => prev.map(x => x.id === r.id ? { ...x, enabled: !x.enabled } : x));
    } catch { toast.error("Failed to toggle rule"); }
  };

  const deleteRule = async (r: Rule) => {
    setMenuOpen(null);
    try {
      await fetch(`/api/automation/rules/${r.id}`, { method: "DELETE" });
      setRules(prev => prev.filter(x => x.id !== r.id));
      toast.success(`Deleted "${r.name}"`);
    } catch { toast.error("Failed to delete rule"); }
  };

  const filtered = rules.filter(r => {
    if (filter === "all") return true;
    if (filter === "active") return r.enabled;
    return r.type === filter;
  });

  const activeCount = rules.filter(r => r.enabled).length;
  const totalTriggers = rules.reduce((s, r) => s + r.triggerCount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Automation</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Configure routing rules, auto-assignments, and workflow triggers</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer">
          <Plus className="h-4 w-4" /> New Rule
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active Rules", value: String(activeCount), icon: Zap, color: "text-[#5e6ad2]" },
          { label: "Total Rules", value: String(rules.length), icon: Play, color: "text-[#30a46c]" },
          { label: "Total Triggers", value: String(totalTriggers), icon: Clock, color: "text-[#f59e0b]" },
          { label: "Disabled", value: String(rules.length - activeCount), icon: Check, color: "text-[#a855f7]" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-white/[0.06] bg-[#111214] px-5 py-3.5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04] shrink-0">
              <s.icon className={cn("h-4 w-4", s.color)} />
            </div>
            <div>
              <p className="text-2xl font-bold text-white leading-none">{s.value}</p>
              <p className="text-[13px] text-[#7a7d85] mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[{ key: "all", label: "All Rules" }, { key: "active", label: "Active" }, ...TYPES.map(t => ({ key: t.key, label: t.label }))].map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={cn("px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer",
              filter === f.key ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:bg-white/[0.03] hover:text-[#a0a3ab]")}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Rules list */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin text-[#5e6ad2]" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Zap className="h-6 w-6 text-[#4e5158] mx-auto mb-2" />
          <p className="text-sm text-[#7a7d85]">{filter === "all" ? "No rules yet. Create your first automation." : "No rules match this filter."}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((rule) => {
            const config = typeConfig[rule.type] || typeConfig.routing;
            const Icon = config.icon;
            const last = timeAgo(rule.lastTriggeredAt);
            return (
              <div key={rule.id} className={cn("rounded-xl border bg-[#111214] transition-all", rule.enabled ? "border-white/[0.06] hover:border-white/[0.12]" : "border-white/[0.04] opacity-60")}>
                <div className="flex items-start gap-4 px-5 py-4">
                  <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl shrink-0", config.bg)}>
                    <Icon className={cn("h-5 w-5", config.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-white">{rule.name}</h3>
                      <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-medium", config.bg, config.color)}>{config.label}</span>
                    </div>
                    <p className="text-[13px] text-[#7a7d85] mb-3">{rule.description}</p>
                    <div className="flex flex-wrap gap-4">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#4e5158] uppercase tracking-wider font-medium">When</span>
                        <span className="text-xs text-[#7a7d85] bg-white/[0.03] px-2 py-0.5 rounded-md border border-white/[0.06]">{rule.trigger}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <ChevronRight className="h-3 w-3 text-[#4e5158]" />
                        <span className="text-[11px] text-[#4e5158] uppercase tracking-wider font-medium">Then</span>
                        <span className="text-xs text-[#7a7d85] bg-white/[0.03] px-2 py-0.5 rounded-md border border-white/[0.06]">{rule.action}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      {last && <p className="text-[11px] text-[#4e5158]">Last: {last}</p>}
                      <p className="text-xs text-[#7a7d85]">{rule.triggerCount} triggers</p>
                    </div>
                    <button onClick={() => toggleRule(rule)} className="cursor-pointer text-[#7a7d85] hover:text-white transition-colors">
                      {rule.enabled ? <ToggleRight className="h-7 w-7 text-[#5e6ad2]" /> : <ToggleLeft className="h-7 w-7 text-[#4e5158]" />}
                    </button>
                    <div className="relative">
                      <button onClick={() => setMenuOpen(menuOpen === rule.id ? null : rule.id)}
                        className="p-1.5 rounded-md text-[#4e5158] hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer">
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                      {menuOpen === rule.id && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(null)} />
                          <div className="absolute right-0 top-8 z-50 w-36 rounded-lg border border-white/[0.08] bg-[#1a1b1e] shadow-xl py-1">
                            <button onClick={() => openEdit(rule)} className="flex items-center gap-2 w-full px-3 py-2 text-[13px] text-[#e8e8e8] hover:bg-white/[0.06] cursor-pointer">
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button onClick={() => deleteRule(rule)} className="flex items-center gap-2 w-full px-3 py-2 text-[13px] text-red-400 hover:bg-white/[0.06] cursor-pointer">
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Rule Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setModal(null)}>
          <div className="bg-[#18191c] rounded-xl border border-white/[0.08] w-full max-w-lg p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">{modal === "edit" ? "Edit Rule" : "New Automation Rule"}</h2>
              <button onClick={() => setModal(null)} className="p-1 rounded-md text-[#4e5158] hover:text-white hover:bg-white/[0.06] cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">Rule name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. API Keyword Router"
                  className="w-full h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              </div>
              <div>
                <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">Description</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this rule do?"
                  className="w-full h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              </div>
              <div>
                <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">Type</label>
                <div className="flex flex-wrap gap-1.5">
                  {TYPES.map((t) => (
                    <button key={t.key} onClick={() => setType(t.key)}
                      className={cn("flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer border",
                        type === t.key ? `${t.bg} ${t.color} border-current` : "border-white/[0.06] text-[#7a7d85] hover:bg-white/[0.03]")}>
                      <t.icon className="h-3 w-3" /> {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">When (trigger)</label>
                <input value={trigger} onChange={(e) => setTrigger(e.target.value)} placeholder="e.g. Message contains: API, code"
                  className="w-full h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              </div>
              <div>
                <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">Then (action)</label>
                <input value={action} onChange={(e) => setAction(e.target.value)} placeholder="e.g. Route to Engineering queue"
                  className="w-full h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="h-9 px-4 rounded-lg text-sm font-medium text-[#e8e8e8] bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] transition-colors cursor-pointer">Cancel</button>
              <button onClick={saveRule} disabled={saving || !name.trim() || !trigger.trim() || !action.trim()}
                className="h-9 px-4 rounded-lg text-sm font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer disabled:opacity-40 flex items-center gap-1.5">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {modal === "edit" ? "Save Changes" : "Create Rule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/user-avatar";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  UserPlus, Shield, Users, Crown, Activity, Clock,
  TrendingUp, MessageSquare, AlertTriangle, CheckCircle2,
  Plus, Edit2, Pause, Play, Trash2, FileText, Zap, Eye, Headphones, Star,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { MemberProfileModal } from "@/components/team/member-profile-modal";

interface Member {
  id: string;
  role: string;
  status?: string;
  suspended?: boolean;
  instructions?: string | null;
  responsibilities?: string | null;
  maxCapacity?: number;
  lastActiveAt?: string | null;
  user: { id: string; name: string; email: string; avatar?: string | null; department?: string | null; position?: string | null; bio?: string | null };
}

interface AgentStatus {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  status: string;
  suspended: boolean;
  maxCapacity: number;
  activeConversations: number;
  utilizationPct: number;
  lastActiveAt: string | null;
  instructions: string | null;
  responsibilities: string | null;
}

const roleIcons: Record<string, React.ReactNode> = {
  OWNER: <Crown className="h-3 w-3" />,
  MANAGER: <Shield className="h-3 w-3" />,
  SUPERVISOR: <Star className="h-3 w-3" />,
  LEAD: <TrendingUp className="h-3 w-3" />,
  AGENT: <Users className="h-3 w-3" />,
  SUPPORT: <Headphones className="h-3 w-3" />,
  VIEWER: <Eye className="h-3 w-3" />,
};

const roleBg: Record<string, string> = {
  OWNER: "bg-[#f59e0b]/10 text-[#f59e0b]",
  MANAGER: "bg-[#5e6ad2]/10 text-[#5e6ad2]",
  SUPERVISOR: "bg-[#8b5cf6]/10 text-[#8b5cf6]",
  LEAD: "bg-[#06b6d4]/10 text-[#06b6d4]",
  AGENT: "bg-[#30a46c]/10 text-[#30a46c]",
  SUPPORT: "bg-[#ec4899]/10 text-[#ec4899]",
  VIEWER: "bg-[#6b7280]/10 text-[#6b7280]",
};

interface CustomRole {
  id: string;
  name: string;
  description: string;
  permissions: string;
  color: string;
}

type Tab = "workload" | "members" | "create" | "roles";

const PREDEFINED_ROLES = ["OWNER", "MANAGER", "SUPERVISOR", "LEAD", "AGENT", "SUPPORT", "VIEWER"];

function getCapacityColor(pct: number) {
  if (pct >= 80) return { bar: "bg-[#e5484d]", text: "text-[#e5484d]", label: "Overloaded" };
  if (pct >= 60) return { bar: "bg-[#f59e0b]", text: "text-[#f59e0b]", label: "High" };
  if (pct >= 30) return { bar: "bg-[#5e6ad2]", text: "text-[#5e6ad2]", label: "Moderate" };
  return { bar: "bg-[#30a46c]", text: "text-[#30a46c]", label: "Low" };
}

function getStatusColor(status: string) {
  if (status === "online") return "bg-[#30a46c]";
  if (status === "away") return "bg-[#f59e0b]";
  return "bg-[#4e5158]";
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [tab, setTab] = useState<Tab>("workload");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [editMember, setEditMember] = useState<Member | null>(null);
  const { user } = useAuthStore();

  // Custom role form
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#5e6ad2");
  const [creatingRole, setCreatingRole] = useState(false);

  // Invite modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("AGENT");
  const [inviting, setInviting] = useState(false);

  // Create member form
  const [createForm, setCreateForm] = useState({ name: "", email: "", password: "", memberRole: "AGENT", department: "", position: "", instructions: "", responsibilities: "", maxCapacity: "10" });
  const [creating, setCreating] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ instructions: "", responsibilities: "", maxCapacity: "10", department: "", position: "" });
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(() => {
    fetch("/api/team/members").then((r) => r.ok ? r.json() : []).then(setMembers).catch(() => {});
  }, []);

  const fetchAgents = useCallback(() => {
    fetch("/api/agents/status").then((r) => r.ok ? r.json() : []).then(setAgents).catch(() => {});
  }, []);

  const fetchRoles = useCallback(() => {
    fetch("/api/roles").then((r) => r.ok ? r.json() : { custom: [] }).then((data) => setCustomRoles(data.custom || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchMembers();
    fetchAgents();
    fetchRoles();
  }, [fetchMembers, fetchAgents, fetchRoles]);

  const inviteMember = async () => {
    setInviting(true);
    try {
      const res = await fetch("/api/team/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: inviteEmail, memberRole: inviteRole }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Invitation sent", { description: `Invite link: ${data.inviteLink}` });
      setInviteOpen(false); setInviteEmail("");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to invite"); }
    finally { setInviting(false); }
  };

  const createMember = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/team/members/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...createForm, maxCapacity: parseInt(createForm.maxCapacity) || 10 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Member created", { description: `${createForm.name} added as ${createForm.memberRole}` });
      setCreateForm({ name: "", email: "", password: "", memberRole: "AGENT", department: "", position: "", instructions: "", responsibilities: "", maxCapacity: "10" });
      fetchMembers();
      fetchAgents();
      setTab("members");
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to create member"); }
    finally { setCreating(false); }
  };

  const openEdit = (member: Member) => {
    setEditMember(member);
    setEditForm({
      instructions: member.instructions || "",
      responsibilities: member.responsibilities || "",
      maxCapacity: String(member.maxCapacity || 10),
      department: member.user.department || "",
      position: member.user.position || "",
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editMember) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/team/members/${editMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editForm, maxCapacity: parseInt(editForm.maxCapacity) || 10 }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Member updated");
      setEditOpen(false);
      fetchMembers();
      fetchAgents();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to update"); }
    finally { setSaving(false); }
  };

  const toggleSuspend = async (member: Member) => {
    try {
      const res = await fetch(`/api/team/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended: !member.suspended }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(member.suspended ? "Member reactivated" : "Member suspended");
      fetchMembers();
      fetchAgents();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  };

  const removeMember = async (member: Member) => {
    if (!confirm(`Remove ${member.user.name} from the team?`)) return;
    try {
      const res = await fetch(`/api/team/members/${member.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success("Member removed");
      fetchMembers();
      fetchAgents();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  };

  const totalActive = agents.reduce((s, a) => s + a.activeConversations, 0);
  const onlineCount = agents.filter(a => a.status === "online").length;
  const overloadedCount = agents.filter(a => a.utilizationPct >= 80).length;
  const avgUtil = agents.length ? Math.round(agents.reduce((s, a) => s + a.utilizationPct, 0) / agents.length) : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Team Management</h1>
          <p className="text-sm text-[#7a7d85] mt-1">CRM-style team, workload balancing, and agent management</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-white/[0.03] border border-white/[0.06] p-0.5">
            {(["workload", "members", "create", "roles"] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors cursor-pointer capitalize",
                  tab === t ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:text-[#e8e8e8]"
                )}>
                {t === "create" ? "Add Member" : t}
              </button>
            ))}
          </div>
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger render={<Button className="h-9 gap-1.5 text-sm bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 px-3.5" />}>
              <UserPlus className="h-4 w-4" /> Invite
            </DialogTrigger>
            <DialogContent className="bg-[#111214] border-white/[0.06]">
              <DialogHeader>
                <DialogTitle className="text-white text-base">Invite Team Member</DialogTitle>
                <DialogDescription className="text-[#7a7d85] text-sm">Send an invitation link.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[#7a7d85]">Email</Label>
                  <Input type="email" placeholder="member@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)}
                    className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px] text-[#7a7d85]">Role</Label>
                  <Select value={inviteRole} onValueChange={(v) => v && setInviteRole(v)}>
                    <SelectTrigger className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]"><SelectValue /></SelectTrigger>
                    <SelectContent>{PREDEFINED_ROLES.filter(r => r !== "OWNER").map(r => <SelectItem key={r} value={r}>{r.charAt(0) + r.slice(1).toLowerCase()}</SelectItem>)}{customRoles.map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <button onClick={inviteMember} className="w-full h-9 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer" disabled={inviting || !inviteEmail}>
                  {inviting ? "Sending..." : "Send Invitation"}
                </button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* WORKLOAD TAB */}
      {tab === "workload" && (
        <>
          {/* Overview Cards */}
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Active Conversations", value: totalActive, icon: MessageSquare, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10", sub: `${agents.length} agents` },
              { title: "Online Now", value: onlineCount, icon: Activity, color: "text-[#30a46c]", bg: "bg-[#30a46c]/10", sub: `${agents.length - onlineCount} offline/away` },
              { title: "Avg Utilization", value: `${avgUtil}%`, icon: TrendingUp, color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10", sub: "across all agents" },
              { title: "Overloaded", value: overloadedCount, icon: AlertTriangle, color: overloadedCount > 0 ? "text-[#e5484d]" : "text-[#30a46c]", bg: overloadedCount > 0 ? "bg-[#e5484d]/10" : "bg-[#30a46c]/10", sub: overloadedCount > 0 ? "Needs attention" : "All clear" },
            ].map((card) => (
              <div key={card.title} className="rounded-xl border border-white/[0.06] bg-[#111214] px-5 py-4">
                <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg mb-3", card.bg)}>
                  <card.icon className={cn("h-4 w-4", card.color)} />
                </div>
                <p className="text-3xl font-bold text-white tracking-tight leading-none">{card.value}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[13px] text-[#7a7d85]">{card.title}</span>
                  <span className="text-[11px] text-[#4e5158]">{card.sub}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Agent Workload Table */}
          <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
              <h3 className="text-[15px] font-semibold text-white">Agent Workload & Availability</h3>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#30a46c]" /> Low</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#5e6ad2]" /> Moderate</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#f59e0b]" /> High</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#e5484d]" /> Overloaded</span>
              </div>
            </div>

            <div className="grid grid-cols-[minmax(180px,1fr)_80px_minmax(140px,1fr)_80px_60px] gap-2 px-5 py-2.5 border-b border-white/[0.04] text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold">
              <span>Agent</span>
              <span>Status</span>
              <span>Capacity</span>
              <span>Active</span>
              <span>Util %</span>
            </div>

            {agents.length === 0 && (
              <div className="px-5 py-10 text-center text-[#4e5158] text-sm">No agents found. Add team members to see workload data.</div>
            )}

            {agents.map((agent) => {
              const cap = getCapacityColor(agent.utilizationPct);
              return (
                <div key={agent.memberId} className="grid grid-cols-[minmax(180px,1fr)_80px_minmax(140px,1fr)_80px_60px] gap-2 items-center px-5 py-3.5 border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <UserAvatar name={agent.name} className="h-9 w-9" fallbackClassName="text-xs" />
                      <div className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#111214]", getStatusColor(agent.status))} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-medium text-white truncate">{agent.name}</p>
                        <span className={cn("flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium", roleBg[agent.role])}>
                          {roleIcons[agent.role]} {agent.role}
                        </span>
                        {agent.suspended && <span className="px-1 py-0.5 rounded text-[9px] font-medium bg-[#e5484d]/10 text-[#e5484d]">SUSP</span>}
                      </div>
                      <p className="text-[12px] text-[#4e5158] truncate">{agent.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className={cn("w-1.5 h-1.5 rounded-full", getStatusColor(agent.status))} />
                    <span className={cn("text-[13px] font-medium capitalize", agent.status === "online" ? "text-[#30a46c]" : agent.status === "away" ? "text-[#f59e0b]" : "text-[#4e5158]")}>{agent.status}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 bg-white/[0.04] rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all duration-700", cap.bar)} style={{ width: `${Math.min(agent.utilizationPct, 100)}%` }} />
                    </div>
                    <div className="flex items-center gap-1 shrink-0 w-[72px]">
                      <span className={cn("text-[13px] font-bold", cap.text)}>{agent.activeConversations}</span>
                      <span className="text-[11px] text-[#4e5158]">/ {agent.maxCapacity}</span>
                    </div>
                  </div>

                  <div className="text-center">
                    <span className="text-[14px] font-semibold text-white">{agent.activeConversations}</span>
                  </div>

                  <div className="text-center">
                    <span className={cn("text-[14px] font-semibold", cap.text)}>{agent.utilizationPct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* MEMBERS TAB */}
      {tab === "members" && (
        <>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] text-[#7a7d85]">{members.length} {members.length === 1 ? "member" : "members"}</p>
          </div>
          {members.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-[#111214] flex flex-col items-center justify-center py-16 text-center">
              <Users className="h-6 w-6 text-[#4e5158] mb-4" />
              <h3 className="text-[15px] font-medium text-white">No team members yet</h3>
              <p className="text-sm text-[#7a7d85] mt-1">Create or invite members to get started.</p>
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((member) => (
                <div key={member.id} className="rounded-xl border border-white/[0.06] bg-[#111214] p-4 hover:border-white/[0.12] transition-all">
                  <div className="flex items-start gap-3">
                    <button onClick={() => setProfileId(member.id)} className="relative shrink-0 cursor-pointer">
                      <UserAvatar name={member.user.name} src={member.user.avatar} className="h-11 w-11" fallbackClassName="text-base" />
                      <div className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#111214]", getStatusColor(member.status || "offline"))} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setProfileId(member.id)} className="text-sm font-medium text-white truncate hover:underline cursor-pointer">{member.user.name}</button>
                        {member.suspended && <span className="px-1 py-0.5 rounded text-[9px] font-medium bg-[#e5484d]/10 text-[#e5484d]">SUSP</span>}
                      </div>
                      <p className="text-[12px] text-[#7a7d85] truncate">{member.user.position || member.user.email}</p>
                      {member.user.department && <p className="text-[11px] text-[#4e5158] truncate">{member.user.department}</p>}
                    </div>
                  </div>

                  {/* Instructions preview */}
                  {member.instructions && (
                    <div className="mt-3 px-2.5 py-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                      <div className="flex items-center gap-1.5 mb-1">
                        <FileText className="h-3 w-3 text-[#5e6ad2]" />
                        <span className="text-[10px] text-[#4e5158] uppercase font-semibold">Instructions</span>
                      </div>
                      <p className="text-[12px] text-[#7a7d85] line-clamp-2">{member.instructions}</p>
                    </div>
                  )}

                  {/* Footer actions */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.04]">
                    <span className={cn("flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium", roleBg[member.role])}>
                      {roleIcons[member.role]} {member.role}
                    </span>
                    {member.role !== "OWNER" && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(member)} className="p-1.5 rounded-md hover:bg-white/[0.06] text-[#7a7d85] hover:text-white transition-colors cursor-pointer" title="Edit">
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => toggleSuspend(member)} className="p-1.5 rounded-md hover:bg-white/[0.06] text-[#7a7d85] hover:text-white transition-colors cursor-pointer" title={member.suspended ? "Reactivate" : "Suspend"}>
                          {member.suspended ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        </button>
                        <button onClick={() => removeMember(member)} className="p-1.5 rounded-md hover:bg-[#e5484d]/10 text-[#7a7d85] hover:text-[#e5484d] transition-colors cursor-pointer" title="Remove">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* CREATE MEMBER TAB */}
      {tab === "create" && (
        <div className="max-w-2xl">
          <div className="rounded-xl border border-white/[0.06] bg-[#111214] p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5e6ad2]/10">
                <Plus className="h-4 w-4 text-[#5e6ad2]" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-white">Create Team Member</h2>
                <p className="text-[12px] text-[#7a7d85]">Directly add a member or agent with full CRM details.</p>
              </div>
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Full Name *</Label>
                <Input value={createForm.name} onChange={(e) => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="John Doe" className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Email *</Label>
                <Input type="email" value={createForm.email} onChange={(e) => setCreateForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="john@team.com" className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Password</Label>
                <Input type="password" value={createForm.password} onChange={(e) => setCreateForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Leave blank for default" className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Role</Label>
                <Select value={createForm.memberRole} onValueChange={(v) => v && setCreateForm(f => ({ ...f, memberRole: v }))}>
                  <SelectTrigger className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]"><SelectValue /></SelectTrigger>
                  <SelectContent>{PREDEFINED_ROLES.filter(r => r !== "OWNER").map(r => <SelectItem key={r} value={r}>{r.charAt(0) + r.slice(1).toLowerCase()}</SelectItem>)}{customRoles.map(r => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Department</Label>
                <Input value={createForm.department} onChange={(e) => setCreateForm(f => ({ ...f, department: e.target.value }))}
                  placeholder="e.g. Support, Sales" className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Title / Position</Label>
                <Input value={createForm.position} onChange={(e) => setCreateForm(f => ({ ...f, position: e.target.value }))}
                  placeholder="e.g. Senior Agent" className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Max Capacity</Label>
                <Input type="number" value={createForm.maxCapacity} onChange={(e) => setCreateForm(f => ({ ...f, maxCapacity: e.target.value }))}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]" />
              </div>
            </div>

            <div className="grid gap-4 grid-cols-1 mt-4">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Custom Instructions</Label>
                <textarea value={createForm.instructions} onChange={(e) => setCreateForm(f => ({ ...f, instructions: e.target.value }))}
                  placeholder="e.g. Always greet buyers warmly. Focus on logo design orders. Escalate disputes to manager."
                  rows={3} className="w-full rounded-lg px-3 py-2 text-sm bg-white/[0.03] border border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158] resize-none" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Responsibilities</Label>
                <textarea value={createForm.responsibilities} onChange={(e) => setCreateForm(f => ({ ...f, responsibilities: e.target.value }))}
                  placeholder="e.g. Handle initial buyer inquiries, manage revision requests, coordinate deliveries"
                  rows={2} className="w-full rounded-lg px-3 py-2 text-sm bg-white/[0.03] border border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158] resize-none" />
              </div>
            </div>

            <button onClick={createMember} disabled={creating || !createForm.name || !createForm.email}
              className="mt-5 w-full h-10 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2">
              <Zap className="h-4 w-4" />
              {creating ? "Creating..." : "Create Member"}
            </button>
          </div>
        </div>
      )}

      {/* ROLES TAB */}
      {tab === "roles" && (
        <div className="space-y-5">
          {/* Predefined Roles */}
          <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
            <div className="px-5 py-3 border-b border-white/[0.06]">
              <h3 className="text-[15px] font-semibold text-white">Predefined Roles</h3>
              <p className="text-[12px] text-[#7a7d85] mt-0.5">Built-in roles with standard permissions</p>
            </div>
            <div className="divide-y divide-white/[0.03]">
              {[
                { value: "OWNER", desc: "Full control over the team" },
                { value: "MANAGER", desc: "Manage members, approve messages, configure settings" },
                { value: "SUPERVISOR", desc: "Oversee agents, review performance, manage escalations" },
                { value: "LEAD", desc: "Lead a sub-team, assign conversations, mentor agents" },
                { value: "AGENT", desc: "Handle conversations, draft replies, manage orders" },
                { value: "SUPPORT", desc: "Handle support-specific conversations, limited permissions" },
                { value: "VIEWER", desc: "Read-only access to conversations and analytics" },
              ].map((r) => (
                <div key={r.value} className="flex items-center gap-3 px-5 py-3">
                  <span className={cn("flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium min-w-[100px]", roleBg[r.value])}>
                    {roleIcons[r.value]} {r.value}
                  </span>
                  <span className="text-[13px] text-[#7a7d85]">{r.desc}</span>
                  <span className="ml-auto text-[11px] text-[#4e5158]">
                    {members.filter(m => m.role === r.value).length} members
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Roles */}
          <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
            <div className="px-5 py-3 border-b border-white/[0.06]">
              <h3 className="text-[15px] font-semibold text-white">Custom Roles</h3>
              <p className="text-[12px] text-[#7a7d85] mt-0.5">Create your own roles with custom permissions</p>
            </div>

            {customRoles.length > 0 && (
              <div className="divide-y divide-white/[0.03]">
                {customRoles.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium min-w-[100px]" style={{ backgroundColor: `${r.color}15`, color: r.color }}>
                      <Shield className="h-3 w-3" /> {r.name}
                    </span>
                    <span className="text-[13px] text-[#7a7d85] flex-1">{r.description || "No description"}</span>
                    <button onClick={async () => {
                      if (!confirm(`Delete custom role "${r.name}"?`)) return;
                      const res = await fetch(`/api/roles/${r.id}`, { method: "DELETE" });
                      if (res.ok) { toast.success("Role deleted"); fetchRoles(); } else toast.error("Failed to delete");
                    }} className="p-1.5 rounded-md hover:bg-[#e5484d]/10 text-[#7a7d85] hover:text-[#e5484d] transition-colors cursor-pointer">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add custom role form */}
            <div className="px-5 py-4 border-t border-white/[0.06]">
              <p className="text-[12px] text-[#4e5158] uppercase font-semibold tracking-wider mb-3">Add Custom Role</p>
              <div className="flex items-end gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-[12px] text-[#7a7d85]">Name</Label>
                  <Input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="e.g. QA Reviewer"
                    className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label className="text-[12px] text-[#7a7d85]">Description</Label>
                  <Input value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} placeholder="What this role does"
                    className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[12px] text-[#7a7d85]">Color</Label>
                  <input type="color" value={newRoleColor} onChange={(e) => setNewRoleColor(e.target.value)}
                    className="h-9 w-12 rounded-lg border border-white/[0.06] bg-white/[0.03] cursor-pointer" />
                </div>
                <button onClick={async () => {
                  if (!newRoleName.trim()) return;
                  setCreatingRole(true);
                  try {
                    const res = await fetch("/api/roles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newRoleName, description: newRoleDesc, color: newRoleColor }) });
                    if (!res.ok) throw new Error((await res.json()).error);
                    toast.success("Custom role created");
                    setNewRoleName(""); setNewRoleDesc(""); setNewRoleColor("#5e6ad2");
                    fetchRoles();
                  } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
                  finally { setCreatingRole(false); }
                }} disabled={creatingRole || !newRoleName.trim()}
                  className="h-9 px-4 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer whitespace-nowrap">
                  {creatingRole ? "..." : "Add Role"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-[#111214] border-white/[0.06] max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white text-base">Edit {editMember?.user.name}</DialogTitle>
            <DialogDescription className="text-[#7a7d85] text-sm">Update CRM fields, instructions, and capacity.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid gap-3 grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Department</Label>
                <Input value={editForm.department} onChange={(e) => setEditForm(f => ({ ...f, department: e.target.value }))}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Position</Label>
                <Input value={editForm.position} onChange={(e) => setEditForm(f => ({ ...f, position: e.target.value }))}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label className="text-[13px] text-[#7a7d85]">Max Capacity</Label>
                <Input type="number" value={editForm.maxCapacity} onChange={(e) => setEditForm(f => ({ ...f, maxCapacity: e.target.value }))}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] w-32" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] text-[#7a7d85]">Custom Instructions</Label>
              <textarea value={editForm.instructions} onChange={(e) => setEditForm(f => ({ ...f, instructions: e.target.value }))}
                rows={3} className="w-full rounded-lg px-3 py-2 text-sm bg-white/[0.03] border border-white/[0.06] text-[#e8e8e8] resize-none" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] text-[#7a7d85]">Responsibilities</Label>
              <textarea value={editForm.responsibilities} onChange={(e) => setEditForm(f => ({ ...f, responsibilities: e.target.value }))}
                rows={2} className="w-full rounded-lg px-3 py-2 text-sm bg-white/[0.03] border border-white/[0.06] text-[#e8e8e8] resize-none" />
            </div>
            <button onClick={saveEdit} disabled={saving}
              className="w-full h-9 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* PROFILE MODAL */}
      {profileId && (
        <MemberProfileModal
          memberId={profileId}
          viewerRole={user?.role ?? null}
          onClose={() => setProfileId(null)}
          onChanged={() => { fetchMembers(); fetchAgents(); }}
        />
      )}
    </div>
  );
}

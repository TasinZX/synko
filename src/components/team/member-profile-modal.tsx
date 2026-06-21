"use client";

import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { UserAvatar } from "@/components/user-avatar";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  X, Crown, Shield, Users, Mail, Building2, Briefcase, Calendar,
  MessageSquare, CheckCircle2, Send, Loader2, Ban, Trash2, Activity,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Profile {
  id: string;
  role: string;
  status: string;
  suspended: boolean;
  joinedAt: string;
  user: { id: string; name: string; email: string; avatar?: string | null; department?: string | null; position?: string | null; bio?: string | null };
  stats: { assignedActive: number; totalHandled: number; messagesSent: number };
  assignedConversations: { id: string; fiverrUsername: string | null; subject: string | null; status: string; updatedAt: string }[];
  recentActivity: { id: string; type: string; content: string; target: string | null; timestamp: string }[];
}

const roleIcon: Record<string, React.ReactNode> = {
  OWNER: <Crown className="h-3 w-3" />,
  MANAGER: <Shield className="h-3 w-3" />,
  AGENT: <Users className="h-3 w-3" />,
};
const roleBg: Record<string, string> = {
  OWNER: "bg-[#f59e0b]/10 text-[#f59e0b]",
  MANAGER: "bg-[#5e6ad2]/10 text-[#5e6ad2]",
  AGENT: "bg-[#30a46c]/10 text-[#30a46c]",
};
const statusColor: Record<string, string> = { online: "bg-[#30a46c]", away: "bg-[#f59e0b]", offline: "bg-[#4e5158]" };

function timeAgo(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function MemberProfileModal({
  memberId, viewerRole, onClose, onChanged,
}: { memberId: string; viewerRole: string | null; onClose: () => void; onChanged: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/team/members/${memberId}`);
      if (res.ok) setProfile(await res.json());
    } catch {}
  }, [memberId]);

  useEffect(() => { load(); }, [load]);

  const isOwnerTarget = profile?.role === "OWNER";
  const canManage = viewerRole === "OWNER" || viewerRole === "MANAGER";
  const canChangeRole = viewerRole === "OWNER" && !isOwnerTarget;

  async function patch(body: Record<string, unknown>, successMsg: string) {
    setActing(true);
    try {
      const res = await fetch(`/api/team/members/${memberId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error); }
      toast.success(successMsg);
      await load();
      onChanged();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Action failed"); }
    finally { setActing(false); }
  }

  async function remove() {
    setActing(true);
    try {
      const res = await fetch(`/api/team/members/${memberId}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error); }
      toast.success("Member removed");
      onChanged();
      onClose();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to remove"); setActing(false); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-[101] w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#111214] shadow-2xl max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute right-4 top-4 text-[#7a7d85] hover:text-white transition-colors cursor-pointer z-10">
          <X className="h-4 w-4" />
        </button>

        {!profile ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-5 w-5 animate-spin text-[#5e6ad2]" />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-6 border-b border-white/[0.06]">
              <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                  <UserAvatar name={profile.user.name} src={profile.user.avatar} className="h-16 w-16" fallbackClassName="text-xl" />
                  <div className={cn("absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#111214]", statusColor[profile.status] || "bg-[#4e5158]")} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[18px] font-semibold text-white">{profile.user.name}</h2>
                    <span className={cn("flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium", roleBg[profile.role])}>
                      {roleIcon[profile.role]} {profile.role}
                    </span>
                    {profile.suspended && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[#e5484d]/10 text-[#e5484d]">Suspended</span>
                    )}
                  </div>
                  {profile.user.position && <p className="text-[13px] text-[#e8e8e8] mt-0.5">{profile.user.position}</p>}
                  <div className="flex items-center gap-3 mt-1.5 text-[12px] text-[#7a7d85] flex-wrap">
                    <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {profile.user.email}</span>
                    {profile.user.department && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {profile.user.department}</span>}
                  </div>
                </div>
              </div>
              {profile.user.bio && <p className="text-[13px] text-[#7a7d85] mt-4 leading-relaxed">{profile.user.bio}</p>}
              <div className="flex items-center gap-4 mt-4 text-[12px] text-[#4e5158]">
                <span className="flex items-center gap-1.5"><Briefcase className="h-3 w-3" /> {profile.user.position || "—"}</span>
                <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Joined {new Date(profile.joinedAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 divide-x divide-white/[0.06] border-b border-white/[0.06]">
              {[
                { label: "Active", value: profile.stats.assignedActive, icon: MessageSquare, color: "text-[#5e6ad2]" },
                { label: "Handled", value: profile.stats.totalHandled, icon: CheckCircle2, color: "text-[#30a46c]" },
                { label: "Sent", value: profile.stats.messagesSent, icon: Send, color: "text-[#f59e0b]" },
              ].map((s) => (
                <div key={s.label} className="px-5 py-4 text-center">
                  <s.icon className={cn("h-3.5 w-3.5 mx-auto mb-1", s.color)} />
                  <p className="text-xl font-bold text-white leading-none">{s.value}</p>
                  <p className="text-[11px] text-[#4e5158] mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Assigned conversations */}
            {profile.assignedConversations.length > 0 && (
              <div className="px-6 py-4 border-b border-white/[0.06]">
                <p className="text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold mb-2">Assigned conversations</p>
                <div className="space-y-1">
                  {profile.assignedConversations.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-[13px]">
                      <span className="text-[#e8e8e8] truncate">{c.fiverrUsername || c.subject || "Conversation"}</span>
                      <span className="text-[11px] text-[#4e5158] shrink-0 ml-2">{c.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent activity */}
            <div className="px-6 py-4">
              <p className="text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold mb-2">Recent activity</p>
              {profile.recentActivity.length === 0 ? (
                <p className="text-[13px] text-[#4e5158] flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" /> No recent activity</p>
              ) : (
                <div className="space-y-2">
                  {profile.recentActivity.map((a) => (
                    <div key={a.id} className="flex items-start justify-between gap-2 text-[13px]">
                      <span className="text-[#e8e8e8]">{a.content}</span>
                      <span className="text-[11px] text-[#4e5158] shrink-0">{timeAgo(a.timestamp)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Management actions */}
            {canManage && !isOwnerTarget && (
              <div className="px-6 py-4 border-t border-white/[0.06] bg-white/[0.01]">
                <p className="text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold mb-3">Manage</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {canChangeRole && (
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] text-[#7a7d85]">Role</span>
                      <SelectMenu
                        value={profile.role === "MANAGER" ? "Manager" : "Agent"}
                        options={["Manager", "Agent"]}
                        align="start"
                        onChange={(v) => patch({ role: v === "Manager" ? "MANAGER" : "AGENT" }, "Role updated")}
                      />
                    </div>
                  )}
                  <button
                    onClick={() => patch({ suspended: !profile.suspended }, profile.suspended ? "Member reactivated" : "Member suspended")}
                    disabled={acting}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[13px] font-medium bg-white/[0.04] border border-white/[0.06] text-[#e8e8e8] hover:bg-white/[0.08] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" /> {profile.suspended ? "Reactivate" : "Suspend"}
                  </button>
                  <button
                    onClick={remove}
                    disabled={acting}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[13px] font-medium text-[#e5484d] bg-[#e5484d]/10 hover:bg-[#e5484d]/15 transition-colors cursor-pointer disabled:opacity-50 ml-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

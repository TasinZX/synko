"use client";

import { useState, useRef, useEffect, createContext, useContext } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthStore } from "@/stores/auth-store";
import {
  Camera, Trash2, Check, User, Bell, Shield, CreditCard, Users, X,
  Link as LinkIcon, Bot, Palette, Tag, FileText, Clock,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectMenu } from "@/components/ui/select-menu";
import { PLANS, PLAN_BY_ENUM } from "@/lib/plans";

/* ─── Settings state (loaded from / persisted to /api/settings) ─── */

interface Prefs {
  defaultView: string; displayNames: string; firstDay: string; sendComment: string;
  convertEmoji: boolean; fontSize: string; theme: string;
  emailNotif: boolean; desktopNotif: boolean; digest: string;
  newMessage: boolean; assignment: boolean; approval: boolean; mention: boolean;
}
interface TeamConfig {
  requireApproval: boolean; autoAssign: boolean; routingMode: string; responseGoalMin: number; slaMinutes: number;
}

interface SettingsCtx {
  prefs: Prefs | null;
  team: TeamConfig | null;
  savePref: (patch: Partial<Prefs>) => void;
  saveTeam: (patch: Partial<TeamConfig>) => void;
}

const SettingsContext = createContext<SettingsCtx | null>(null);
const useSettings = () => useContext(SettingsContext)!;

const routingLabels: Record<string, string> = {
  round_robin: "Round robin", least_active: "Least active", manual: "Manual only",
};
const routingValues: Record<string, string> = {
  "Round robin": "round_robin", "Least active": "least_active", "Manual only": "manual",
};

type Section = "preferences" | "profile" | "notifications" | "connected" | "agents" | "labels" | "templates" | "sla" | "team" | "billing";

const sidebarNav: { heading: string; items: { key: Section; label: string; icon: React.ElementType }[] }[] = [
  {
    heading: "Personal",
    items: [
      { key: "preferences", label: "Preferences", icon: Palette },
      { key: "profile", label: "Profile", icon: User },
      { key: "notifications", label: "Notifications", icon: Bell },
      { key: "connected", label: "Connected accounts", icon: LinkIcon },
      { key: "agents", label: "Agent personalization", icon: Bot },
    ],
  },
  {
    heading: "Workspace",
    items: [
      { key: "labels", label: "Labels", icon: Tag },
      { key: "templates", label: "Templates", icon: FileText },
      { key: "sla", label: "SLAs", icon: Clock },
    ],
  },
  {
    heading: "Organization",
    items: [
      { key: "team", label: "Team", icon: Users },
      { key: "billing", label: "Billing", icon: CreditCard },
    ],
  },
];

function SettingRow({ title, description, children, border = true }: { title: string; description?: string; children: React.ReactNode; border?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between py-3.5 px-5", border && "border-b border-white/[0.04]")}>
      <div className="min-w-0 mr-4">
        <p className="text-[14px] font-medium text-[#e8e8e8]">{title}</p>
        {description && <p className="text-[13px] text-[#4e5158] mt-0.5">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <h2 className="text-[15px] font-semibold text-[#7a7d85] mt-6 mb-2 first:mt-0">{title}</h2>;
}

function LoadingPanel() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
    </div>
  );
}

const SelectButton = SelectMenu;

/* ─── Content sections ─── */

function PreferencesContent() {
  const { prefs, savePref } = useSettings();
  if (!prefs) return <LoadingPanel />;

  return (
    <>
      <SectionHeader title="General" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Default home view" description="Select which view to display when launching Synko">
          <SelectButton value={prefs.defaultView} options={["Inbox", "Dashboard", "Approvals", "Analytics"]} onChange={(v) => savePref({ defaultView: v })} />
        </SettingRow>
        <SettingRow title="Display names" description="Select how names are displayed in the interface">
          <SelectButton value={prefs.displayNames} options={["Full name", "First name", "Username"]} onChange={(v) => savePref({ displayNames: v })} />
        </SettingRow>
        <SettingRow title="First day of the week" description="Used for date pickers">
          <SelectButton value={prefs.firstDay} options={["Sunday", "Monday", "Saturday"]} onChange={(v) => savePref({ firstDay: v })} />
        </SettingRow>
        <SettingRow title="Convert text emoticons into emojis" description={'Strings like :) will be converted to \u{1F600}'}>
          <Switch checked={prefs.convertEmoji} onCheckedChange={(v) => savePref({ convertEmoji: v })} />
        </SettingRow>
        <SettingRow title="Send comment on..." description="Choose which key press is used to submit a comment" border={false}>
          <SelectButton value={prefs.sendComment} options={["Enter", "Cmd + Enter"]} onChange={(v) => savePref({ sendComment: v })} />
        </SettingRow>
      </div>

      <SectionHeader title="Interface and theme" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Font size" description="Adjust the size of text across the app">
          <SelectButton value={prefs.fontSize} options={["Small", "Default", "Large"]} onChange={(v) => savePref({ fontSize: v })} />
        </SettingRow>
        <SettingRow title="Interface theme" description="Select or customize your interface color scheme" border={false}>
          <SelectButton value={prefs.theme} options={["Dark", "Light", "System preference"]} onChange={(v) => savePref({ theme: v })} />
        </SettingRow>
      </div>
    </>
  );
}

function PasswordSection() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);

  const change = async () => {
    if (!current || next.length < 8) { toast.error("New password must be at least 8 characters"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/profile/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: current, newPassword: next }) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || "Failed"); }
      toast.success("Password updated"); setOpen(false); setCurrent(""); setNext("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to change password"); }
    finally { setSaving(false); }
  };

  if (!open) {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Change password" description="Update your account password" border={false}>
          <button onClick={() => setOpen(true)} className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-[#e8e8e8] bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] transition-colors cursor-pointer">Change</button>
        </SettingRow>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#111214] p-5 space-y-3">
      <div>
        <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">Current password</label>
        <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)}
          className="w-full h-8 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white outline-none" />
      </div>
      <div>
        <label className="text-[12px] text-[#7a7d85] font-medium mb-1 block">New password (min 8 chars)</label>
        <input type="password" value={next} onChange={(e) => setNext(e.target.value)}
          className="w-full h-8 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white outline-none" />
      </div>
      <div className="flex gap-2">
        <button onClick={change} disabled={saving || !current || next.length < 8} className="px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] cursor-pointer disabled:opacity-40">
          {saving ? "Saving..." : "Update password"}
        </button>
        <button onClick={() => { setOpen(false); setCurrent(""); setNext(""); }} className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-[#7a7d85] hover:text-white cursor-pointer">Cancel</button>
      </div>
    </div>
  );
}

function ProfileContent() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || "");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image file"); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Image must be under 2MB"); return; }
    setUploading(true);
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const res = await fetch("/api/profile/avatar", { method: "POST", body: formData });
      if (res.ok) {
        const { avatar } = await res.json();
        if (user) setUser({ ...user, avatar });
        toast.success("Profile photo updated");
      } else { const data = await res.json(); toast.error(data.error || "Upload failed"); }
    } catch { toast.error("Upload failed"); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  }

  async function handleAvatarRemove() {
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (res.ok) { if (user) setUser({ ...user, avatar: null }); toast.success("Profile photo removed"); }
    } catch { toast.error("Failed to remove photo"); }
  }

  return (
    <>
      <SectionHeader title="Profile information" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <div className="flex items-center gap-4 p-5 border-b border-white/[0.04]">
          <div className="relative group">
            <UserAvatar name={user?.name || "User"} src={user?.avatar} className="h-14 w-14" fallbackClassName="text-lg" />
            <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <Camera className="h-4 w-4 text-white" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#e8e8e8]">{uploading ? "Uploading..." : "Profile Photo"}</p>
            <div className="flex items-center gap-2 mt-1">
              <button className="px-2.5 py-1 rounded-md text-[13px] font-medium text-[#7a7d85] bg-white/[0.04] border border-white/[0.06] hover:text-white cursor-pointer" onClick={() => fileInputRef.current?.click()}>Upload</button>
              {user?.avatar && (
                <button className="px-2.5 py-1 rounded-md text-[13px] font-medium text-red-400 hover:bg-red-500/10 cursor-pointer" onClick={handleAvatarRemove}>
                  <span className="flex items-center gap-1"><Trash2 className="h-3 w-3" /> Remove</span>
                </button>
              )}
            </div>
            <p className="text-xs text-[#4e5158] mt-1">JPG, PNG or GIF. Max 2MB.</p>
          </div>
        </div>
        <SettingRow title="Full name" description="Your display name across the workspace">
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 w-48 text-[13px] bg-white/[0.03] border-white/[0.06] text-[#e8e8e8]" />
        </SettingRow>
        <SettingRow title="Email" description="Your login email address" border={false}>
          <span className="text-[13px] text-[#4e5158]">{user?.email || ""}</span>
        </SettingRow>
      </div>

      <SectionHeader title="Security" />
      <PasswordSection />
    </>
  );
}

function NotificationsContent() {
  const { prefs, savePref } = useSettings();
  if (!prefs) return <LoadingPanel />;

  return (
    <>
      <SectionHeader title="Channels" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Email notifications" description="Receive notifications via email">
          <Switch checked={prefs.emailNotif} onCheckedChange={(v) => savePref({ emailNotif: v })} />
        </SettingRow>
        <SettingRow title="Desktop notifications" description="Show browser push notifications">
          <Switch checked={prefs.desktopNotif} onCheckedChange={(v) => savePref({ desktopNotif: v })} />
        </SettingRow>
        <SettingRow title="Digest emails" description="Get a summary of activity on a schedule" border={false}>
          <SelectButton value={prefs.digest} options={["Off", "Daily", "Weekly"]} onChange={(v) => savePref({ digest: v })} />
        </SettingRow>
      </div>

      <SectionHeader title="Activity" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="New message alerts" description="Get notified when a new Fiverr message arrives">
          <Switch checked={prefs.newMessage} onCheckedChange={(v) => savePref({ newMessage: v })} />
        </SettingRow>
        <SettingRow title="Assignment notifications" description="When a conversation is assigned to you">
          <Switch checked={prefs.assignment} onCheckedChange={(v) => savePref({ assignment: v })} />
        </SettingRow>
        <SettingRow title="Approval requests" description="When a draft reply needs your approval">
          <Switch checked={prefs.approval} onCheckedChange={(v) => savePref({ approval: v })} />
        </SettingRow>
        <SettingRow title="Mentions" description="When someone mentions you in a note or chat" border={false}>
          <Switch checked={prefs.mention} onCheckedChange={(v) => savePref({ mention: v })} />
        </SettingRow>
      </div>
    </>
  );
}

function ConnectedContent() {
  const [accounts, setAccounts] = useState<{ id: string; fiverrUsername: string; isConnected: boolean }[]>([]);
  useEffect(() => {
    fetch("/api/extension/status").then(r => r.ok ? r.json() : { accounts: [] }).then(d => setAccounts(d.accounts || [])).catch(() => {});
  }, []);

  const disconnect = async (id: string) => {
    try {
      await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      setAccounts(prev => prev.filter(a => a.id !== id));
      toast.success("Account disconnected");
    } catch { toast.error("Failed to disconnect"); }
  };

  return (
    <>
      <SectionHeader title="Connected accounts" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        {accounts.length === 0 ? (
          <div className="p-5 text-center">
            <p className="text-[13px] text-[#7a7d85]">No Fiverr accounts connected.</p>
            <a href="/dashboard/accounts" className="text-[12px] text-[#5e6ad2] hover:underline mt-1 inline-block">Go to Integrations →</a>
          </div>
        ) : accounts.map((a, i) => (
          <div key={a.id} className={cn("flex items-center justify-between p-5", i < accounts.length - 1 && "border-b border-white/[0.04]")}>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#1dbf73]/10 flex items-center justify-center text-[#1dbf73] font-bold text-sm">F</div>
              <div>
                <p className="text-[14px] font-medium text-[#e8e8e8]">{a.fiverrUsername}</p>
                <p className={cn("text-[12px]", a.isConnected ? "text-[#30a46c]" : "text-[#4e5158]")}>{a.isConnected ? "Connected" : "Idle"}</p>
              </div>
            </div>
            <button onClick={() => disconnect(a.id)} className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-red-400 bg-red-500/10 hover:bg-red-500/15 transition-colors cursor-pointer">Disconnect</button>
          </div>
        ))}
        <div className="flex items-center justify-between p-5 border-t border-white/[0.04]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/[0.04] flex items-center justify-center text-[#4e5158] font-bold text-sm">S</div>
            <div>
              <p className="text-[14px] font-medium text-[#e8e8e8]">Slack</p>
              <p className="text-[12px] text-[#4e5158]">Coming soon</p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-lg text-[13px] font-medium text-[#4e5158] bg-white/[0.02] border border-white/[0.04]">Soon</span>
        </div>
      </div>
    </>
  );
}

const goalLabels: Record<number, string> = { 2: "2 minutes", 5: "5 minutes", 15: "15 minutes", 30: "30 minutes", 60: "1 hour" };
const goalValues: Record<string, number> = { "2 minutes": 2, "5 minutes": 5, "15 minutes": 15, "30 minutes": 30, "1 hour": 60 };

function AgentsContent() {
  const { team, saveTeam } = useSettings();
  if (!team) return <LoadingPanel />;

  return (
    <>
      <SectionHeader title="Assignment rules" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Auto-assignment" description="Automatically assign new conversations to available agents">
          <Switch checked={team.autoAssign} onCheckedChange={(v) => saveTeam({ autoAssign: v })} />
        </SettingRow>
        <SettingRow title="Routing mode" description="How conversations are distributed among agents" border={false}>
          <SelectButton
            value={routingLabels[team.routingMode] || "Round robin"}
            options={["Round robin", "Least active", "Manual only"]}
            onChange={(v) => saveTeam({ routingMode: routingValues[v] })}
          />
        </SettingRow>
      </div>

      <SectionHeader title="Response settings" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <SettingRow title="Require approval" description="All agent replies must be approved before sending">
          <Switch checked={team.requireApproval} onCheckedChange={(v) => saveTeam({ requireApproval: v })} />
        </SettingRow>
        <SettingRow title="Response time goal" description="Target time for agents to respond to new messages" border={false}>
          <SelectButton
            value={goalLabels[team.responseGoalMin] || "5 minutes"}
            options={["2 minutes", "5 minutes", "15 minutes", "30 minutes", "1 hour"]}
            onChange={(v) => saveTeam({ responseGoalMin: goalValues[v] })}
          />
        </SettingRow>
      </div>
    </>
  );
}

function TeamContent() {
  const [members, setMembers] = useState<{ id: string; role: string; status: string; user: { name: string; email: string } }[]>([]);
  const { user } = useAuthStore();

  useEffect(() => {
    fetch("/api/team/members").then(r => r.ok ? r.json() : []).then(setMembers).catch(() => {});
  }, []);

  const changeRole = async (memberId: string, newRole: string) => {
    const roleMap: Record<string, string> = { Owner: "OWNER", Manager: "MANAGER", Agent: "AGENT" };
    try {
      const res = await fetch(`/api/team/members/${memberId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: roleMap[newRole] }) });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error); }
      setMembers(prev => prev.map(m => m.id === memberId ? { ...m, role: roleMap[newRole] } : m));
      toast.success(`Role updated to ${newRole}`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to change role"); }
  };

  const removeMember = async (memberId: string) => {
    try {
      const res = await fetch(`/api/team/members/${memberId}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error); }
      setMembers(prev => prev.filter(m => m.id !== memberId));
      toast.success("Member removed");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to remove"); }
  };

  const roleLabels: Record<string, string> = { OWNER: "Owner", MANAGER: "Manager", AGENT: "Agent" };

  return (
    <>
      <SectionHeader title="Team members" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.04]">
          <span className="text-[13px] text-[#4e5158]">{members.length} members</span>
          <a href="/dashboard/team" className="px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer">Manage team</a>
        </div>
        {members.map((m, i) => (
          <div key={m.id} className={cn("flex items-center justify-between px-5 py-3", i < members.length - 1 && "border-b border-white/[0.04]")}>
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-8 w-8 rounded-full bg-[#5e6ad2]/15 flex items-center justify-center text-[11px] font-bold text-[#5e6ad2]">{m.user.name.split(" ").map(n => n[0]).join("")}</div>
                <div className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#111214]", m.status === "online" ? "bg-[#30a46c]" : "bg-[#4e5158]")} />
              </div>
              <div>
                <p className="text-[13px] font-medium text-[#e8e8e8]">{m.user.name}</p>
                <p className="text-[12px] text-[#4e5158]">{m.user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {user?.role === "OWNER" && m.role !== "OWNER" ? (
                <>
                  <SelectButton value={roleLabels[m.role] || "Agent"} options={["Manager", "Agent"]} onChange={(v) => changeRole(m.id, v)} />
                  <button onClick={() => removeMember(m.id)} className="p-1.5 text-[#4e5158] hover:text-red-400 transition-colors cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </>
              ) : (
                <span className="px-2.5 py-1 rounded-md text-[12px] font-medium bg-white/[0.04] text-[#7a7d85]">{roleLabels[m.role] || m.role}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function BillingContent() {
  const router = useRouter();
  const [planEnum, setPlanEnum] = useState<string>("FREE");

  useEffect(() => {
    fetch("/api/team").then((r) => (r.ok ? r.json() : null)).then((t) => { if (t?.plan) setPlanEnum(t.plan); }).catch(() => {});
  }, []);

  const current = PLAN_BY_ENUM[planEnum] || PLANS[0];
  const currentIndex = PLANS.findIndex((p) => p.enumValue === planEnum);

  return (
    <>
      <SectionHeader title="Current plan" />
      <div className="rounded-xl border border-[#5e6ad2]/25 bg-[#5e6ad2]/[0.04] p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-white">{current.name}</p>
            <p className="text-sm text-[#7a7d85]">${current.monthly}/month</p>
          </div>
          <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#5e6ad2]/15 text-[#5e6ad2]">Current</span>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-[13px] text-[#7a7d85]">
          {current.features.map((f) => (
            <span key={f} className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#30a46c]" />{f}</span>
          ))}
        </div>
      </div>

      <SectionHeader title={currentIndex >= PLANS.length - 1 ? "Plans" : "Upgrade"} />
      <div className="grid gap-3 grid-cols-3">
        {PLANS.filter((p) => p.id !== "free").map((plan) => {
          const isCurrent = plan.enumValue === planEnum;
          const popular = plan.id === "professional";
          return (
            <div key={plan.id} className={cn("rounded-xl border bg-[#111214] px-4 py-4", isCurrent ? "border-[#30a46c]/40" : popular ? "border-[#5e6ad2]/30" : "border-white/[0.06]")}>
              {isCurrent ? <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-[#30a46c]/15 text-[#30a46c] mb-2">Current plan</span>
                : popular ? <span className="inline-block px-2 py-0.5 rounded-md text-xs font-medium bg-[#5e6ad2]/15 text-[#5e6ad2] mb-2">Most Popular</span>
                : <span className="inline-block h-[22px] mb-2" />}
              <p className="text-[15px] font-semibold text-white">{plan.name}</p>
              <p className="mt-1"><span className="text-2xl font-bold text-white">${plan.monthly}</span><span className="text-[13px] text-[#7a7d85]">/mo</span></p>
              <ul className="space-y-1.5 text-[13px] text-[#7a7d85] mt-3 mb-4">
                {plan.features.slice(0, 6).map((f) => (
                  <li key={f} className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-[#30a46c] shrink-0" />{f}</li>
                ))}
              </ul>
              <button
                disabled={isCurrent}
                onClick={() => router.push(`/dashboard/checkout?plan=${plan.id}&billing=monthly`)}
                className={cn("w-full h-9 rounded-lg text-sm font-medium transition-colors",
                  isCurrent ? "bg-white/[0.03] text-[#4e5158] cursor-default"
                    : popular ? "bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] cursor-pointer"
                    : "bg-white/[0.04] text-[#e8e8e8] border border-white/[0.06] hover:bg-white/[0.08] cursor-pointer")}>
                {isCurrent ? "Current plan" : "Choose " + plan.name}
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}

function LabelsContent() {
  const [labels, setLabels] = useState<{ id: string; name: string; color: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState("#5e6ad2");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const COLORS = ["#e5484d", "#5e6ad2", "#f59e0b", "#a855f7", "#30a46c", "#0ea5e9", "#ec4899", "#78716c"];

  useEffect(() => {
    fetch("/api/tags").then(r => r.ok ? r.json() : []).then(setLabels).catch(() => {});
  }, []);

  const create = async () => {
    if (!newName.trim()) return;
    try {
      const res = await fetch("/api/tags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName, color: newColor }) });
      if (!res.ok) throw new Error();
      const tag = await res.json();
      setLabels(prev => [...prev, tag]);
      setNewName(""); setAdding(false);
      toast.success("Label created");
    } catch { toast.error("Failed to create label"); }
  };

  const update = async (id: string) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/tags/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editName }) });
      if (!res.ok) throw new Error();
      setLabels(prev => prev.map(l => l.id === id ? { ...l, name: editName } : l));
      setEditId(null); toast.success("Label updated");
    } catch { toast.error("Failed to update"); }
  };

  const remove = async (id: string) => {
    try {
      await fetch(`/api/tags/${id}`, { method: "DELETE" });
      setLabels(prev => prev.filter(l => l.id !== id));
      toast.success("Label deleted");
    } catch { toast.error("Failed to delete"); }
  };

  return (
    <>
      <SectionHeader title="Labels" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.04]">
          <span className="text-[13px] text-[#4e5158]">{labels.length} labels</span>
          <button onClick={() => setAdding(true)} className="px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer">Create label</button>
        </div>
        {adding && (
          <div className="flex items-center gap-2 px-5 py-3 border-b border-white/[0.04] bg-white/[0.02]">
            <div className="flex gap-1">{COLORS.map(c => <button key={c} onClick={() => setNewColor(c)} className={cn("h-5 w-5 rounded-full cursor-pointer border-2", newColor === c ? "border-white" : "border-transparent")} style={{ backgroundColor: c }} />)}</div>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Label name" autoFocus onKeyDown={(e) => e.key === "Enter" && create()}
              className="flex-1 h-7 px-2 rounded-md bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none" />
            <button onClick={create} className="text-[#30a46c] hover:text-[#3dd68c] cursor-pointer"><Check className="h-4 w-4" /></button>
            <button onClick={() => setAdding(false)} className="text-[#4e5158] hover:text-white cursor-pointer"><Tag className="h-3.5 w-3.5" /></button>
          </div>
        )}
        {labels.map((l, i) => (
          <div key={l.id} className={cn("flex items-center justify-between px-5 py-3", i < labels.length - 1 && "border-b border-white/[0.04]")}>
            <div className="flex items-center gap-2.5">
              <div className="h-3 w-3 rounded-full" style={{ backgroundColor: l.color }} />
              {editId === l.id ? (
                <input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus onKeyDown={(e) => e.key === "Enter" && update(l.id)} onBlur={() => update(l.id)}
                  className="h-6 px-1.5 rounded bg-white/[0.03] border border-white/[0.06] text-[13px] text-white outline-none" />
              ) : (
                <span className="text-[14px] font-medium text-[#e8e8e8]">{l.name}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { setEditId(l.id); setEditName(l.name); }} className="text-[13px] text-[#4e5158] hover:text-[#7a7d85] cursor-pointer">Edit</button>
              <button onClick={() => remove(l.id)} className="text-[13px] text-[#4e5158] hover:text-red-400 cursor-pointer">×</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function TemplatesContent() {
  const [templates, setTemplates] = useState<{ id: string; name: string; content: string }[]>([]);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setTplName] = useState("");
  const [content, setTplContent] = useState("");

  useEffect(() => {
    fetch("/api/templates").then(r => r.ok ? r.json() : []).then(setTemplates).catch(() => {});
  }, []);

  const save = async () => {
    if (!name.trim() || !content.trim()) return;
    try {
      if (editId) {
        const res = await fetch(`/api/templates/${editId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, content }) });
        if (!res.ok) throw new Error();
        setTemplates(prev => prev.map(t => t.id === editId ? { ...t, name, content } : t));
        toast.success("Template updated");
      } else {
        const res = await fetch("/api/templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, content }) });
        if (!res.ok) throw new Error();
        const tpl = await res.json();
        setTemplates(prev => [...prev, tpl]);
        toast.success("Template created");
      }
      setAdding(false); setEditId(null); setTplName(""); setTplContent("");
    } catch { toast.error("Failed to save template"); }
  };

  const remove = async (id: string) => {
    try {
      await fetch(`/api/templates/${id}`, { method: "DELETE" });
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success("Template deleted");
    } catch { toast.error("Failed to delete"); }
  };

  return (
    <>
      <SectionHeader title="Reply templates" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.04]">
          <span className="text-[13px] text-[#4e5158]">{templates.length} templates</span>
          <button onClick={() => { setAdding(true); setEditId(null); setTplName(""); setTplContent(""); }}
            className="px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] transition-colors cursor-pointer">Create template</button>
        </div>
        {(adding || editId) && (
          <div className="px-5 py-3 border-b border-white/[0.04] bg-white/[0.02] space-y-2">
            <input value={name} onChange={(e) => setTplName(e.target.value)} placeholder="Template name" autoFocus
              className="w-full h-8 px-2.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none" />
            <textarea value={content} onChange={(e) => setTplContent(e.target.value)} placeholder="Template content..." rows={3}
              className="w-full px-2.5 py-2 rounded-md bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none resize-none" />
            <div className="flex gap-2">
              <button onClick={save} disabled={!name.trim() || !content.trim()} className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] cursor-pointer disabled:opacity-40">{editId ? "Update" : "Create"}</button>
              <button onClick={() => { setAdding(false); setEditId(null); }} className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#7a7d85] hover:text-white cursor-pointer">Cancel</button>
            </div>
          </div>
        )}
        {templates.map((t, i) => (
          <div key={t.id} className={cn("flex items-center justify-between px-5 py-3", i < templates.length - 1 && "border-b border-white/[0.04]")}>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-[#e8e8e8]">{t.name}</p>
              <p className="text-[12px] text-[#4e5158] truncate max-w-sm">{t.content}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => { setEditId(t.id); setTplName(t.name); setTplContent(t.content); setAdding(false); }} className="text-[13px] text-[#4e5158] hover:text-[#7a7d85] cursor-pointer">Edit</button>
              <button onClick={() => remove(t.id)} className="text-[13px] text-[#4e5158] hover:text-red-400 cursor-pointer">×</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function SLAContent() {
  const { team, saveTeam } = useSettings();
  const slaLabels: Record<number, string> = { 30: "30 minutes", 60: "1 hour", 120: "2 hours", 240: "4 hours", 480: "8 hours" };
  const slaValues: Record<string, number> = { "30 minutes": 30, "1 hour": 60, "2 hours": 120, "4 hours": 240, "8 hours": 480 };
  const current = team?.slaMinutes ?? 120;

  return (
    <>
      <SectionHeader title="SLA Policies" />
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        <div className="px-5 py-3 border-b border-white/[0.04]">
          <span className="text-[13px] text-[#4e5158]">1 policy</span>
        </div>
        <SettingRow title="Default response SLA" description="Escalate if no response within the time limit" border={false}>
          <SelectButton value={slaLabels[current] || "2 hours"} options={["30 minutes", "1 hour", "2 hours", "4 hours", "8 hours"]}
            onChange={(v) => saveTeam({ slaMinutes: slaValues[v] })} />
        </SettingRow>
      </div>
    </>
  );
}

const contentMap: Record<Section, () => React.ReactNode> = {
  preferences: PreferencesContent,
  profile: ProfileContent,
  notifications: NotificationsContent,
  connected: ConnectedContent,
  agents: AgentsContent,
  labels: LabelsContent,
  templates: TemplatesContent,
  sla: SLAContent,
  team: TeamContent,
  billing: BillingContent,
};

export default function SettingsPage() {
  const [active, setActive] = useState<Section>("preferences");
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [team, setTeam] = useState<TeamConfig | null>(null);
  const Content = contentMap[active];

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { setPrefs(d.preferences); setTeam(d.team); } })
      .catch(() => {});
  }, []);

  const savePref = (patch: Partial<Prefs>) => {
    setPrefs((prev) => (prev ? { ...prev, ...patch } : prev));
    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: patch }),
    })
      .then((r) => { if (!r.ok) throw new Error(); })
      .catch(() => toast.error("Couldn't save preference"));
  };

  const saveTeam = (patch: Partial<TeamConfig>) => {
    setTeam((prev) => (prev ? { ...prev, ...patch } : prev));
    fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ team: patch }),
    })
      .then(async (r) => {
        if (!r.ok) {
          const d = await r.json().catch(() => ({}));
          throw new Error(d.error);
        }
      })
      .catch((e) => toast.error(e.message || "Couldn't save team setting"));
  };

  return (
    <SettingsContext.Provider value={{ prefs, team, savePref, saveTeam }}>
    <div className="flex h-full -m-6">
      {/* Sidebar navigation */}
      <div className="w-[220px] shrink-0 border-r border-white/[0.06] py-4 overflow-y-auto">
        {sidebarNav.map((group) => (
          <div key={group.heading} className="mb-4">
            <p className="px-4 text-[11px] font-semibold text-[#4e5158] uppercase tracking-wider mb-1">{group.heading}</p>
            {group.items.map((item) => (
              <button
                key={item.key}
                onClick={() => setActive(item.key)}
                className={cn(
                  "flex items-center gap-2.5 w-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                  active === item.key ? "bg-[#5e6ad2]/10 text-[#5e6ad2]" : "text-[#7a7d85] hover:text-[#e8e8e8] hover:bg-white/[0.03]"
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto py-6 px-8 max-w-2xl">
        <h1 className="text-2xl font-bold text-white tracking-[-0.02em] mb-1">
          {sidebarNav.flatMap(g => g.items).find(i => i.key === active)?.label}
        </h1>
        <Content />
      </div>
    </div>
    </SettingsContext.Provider>
  );
}

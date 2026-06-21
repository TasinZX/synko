"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { UserAvatar } from "@/components/user-avatar";
import { Check, X, Clock, MessageSquare, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useMemberLookup } from "@/components/team/use-member-lookup";
import { MemberProfileModal } from "@/components/team/member-profile-modal";
import { useAuthStore } from "@/stores/auth-store";

interface PendingMessage {
  id: string;
  content: string;
  createdAt: string;
  sender: { id: string; name: string; avatar?: string | null } | null;
  conversation: { id: string; subject: string | null; fiverrUsername: string | null; status: string };
}

export default function ApprovalsPage() {
  const [messages, setMessages] = useState<PendingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const router = useRouter();
  const { byUserId } = useMemberLookup();
  const { user } = useAuthStore();

  const fetchApprovals = useCallback(async () => {
    try { const res = await fetch("/api/approvals"); if (res.ok) setMessages(await res.json()); } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchApprovals(); }, [fetchApprovals]);

  async function handleApprove(id: string) {
    setActing(id);
    try {
      const res = await fetch(`/api/messages/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      if (res.ok) { setMessages((prev) => prev.filter((m) => m.id !== id)); toast.success("Reply approved"); }
      else toast.error("Failed to approve");
    } catch { toast.error("Failed to approve"); }
    setActing(null);
  }

  async function handleReject(id: string) {
    setActing(id);
    try {
      const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
      if (res.ok) { setMessages((prev) => prev.filter((m) => m.id !== id)); toast.success("Reply rejected"); }
      else toast.error("Failed to reject");
    } catch { toast.error("Failed to reject"); }
    setActing(null);
  }

  function timeAgo(date: string) {
    const ms = Date.now() - new Date(date).getTime();
    const m = Math.floor(ms / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Approvals</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Review and approve team replies before they are sent</p>
        </div>
        {messages.length > 0 && (
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#f59e0b] bg-[#f59e0b]/10 px-2.5 py-1 rounded-md">
            <Clock className="h-3.5 w-3.5" />{messages.length} pending
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
        </div>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#30a46c]/10 mb-4">
            <Check className="h-6 w-6 text-[#30a46c]" />
          </div>
          <h3 className="text-[15px] font-medium text-white">All caught up</h3>
          <p className="text-sm text-[#7a7d85] mt-1 max-w-[280px]">No replies waiting for approval.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => {
            const clientName = msg.conversation.fiverrUsername || msg.conversation.subject || "Client";
            const isActing = acting === msg.id;
            return (
              <div key={msg.id} className="rounded-xl border border-white/[0.06] bg-[#111214] p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserAvatar name={clientName} variant="client" className="h-8 w-8 shrink-0" fallbackClassName="text-xs" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{clientName}</p>
                      {msg.conversation.subject && msg.conversation.fiverrUsername && (
                        <p className="text-[13px] text-[#7a7d85] truncate">{msg.conversation.subject}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-[#7a7d85] shrink-0">{timeAgo(msg.createdAt)}</span>
                </div>
                <div className="bg-[#f59e0b]/[0.04] border border-[#f59e0b]/10 rounded-lg px-4 py-3 mb-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="flex items-center gap-1 text-xs font-medium text-[#f59e0b]"><Clock className="h-3 w-3" /> Draft</span>
                    {msg.sender && (() => {
                      const mid = byUserId(msg.sender.id);
                      return mid
                        ? <button onClick={() => setProfileId(mid)} className="text-xs text-[#7a7d85] hover:text-[#5e6ad2] hover:underline cursor-pointer">by {msg.sender.name}</button>
                        : <span className="text-xs text-[#7a7d85]">by {msg.sender.name}</span>;
                    })()}
                  </div>
                  <p className="text-sm text-[#e8e8e8] whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
                <div className="flex items-center gap-2 justify-between">
                  <button className="flex items-center gap-1.5 text-[13px] text-[#7a7d85] hover:text-white transition-colors cursor-pointer"
                    onClick={() => router.push(`/dashboard/inbox?id=${msg.conversation.id}`)}>
                    <MessageSquare className="h-3.5 w-3.5" /> View conversation <ArrowRight className="h-3 w-3" />
                  </button>
                  <div className="flex items-center gap-2">
                    <button className={cn("flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium text-red-400 hover:bg-red-500/10 border border-white/[0.06] cursor-pointer", isActing && "opacity-50 pointer-events-none")}
                      onClick={() => handleReject(msg.id)} disabled={isActing}>
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button className={cn("flex items-center gap-1 px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[#30a46c] text-white hover:bg-[#2b9360] cursor-pointer", isActing && "opacity-50 pointer-events-none")}
                      onClick={() => handleApprove(msg.id)} disabled={isActing}>
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {profileId && (
        <MemberProfileModal memberId={profileId} viewerRole={user?.role ?? null} onClose={() => setProfileId(null)} onChanged={() => {}} />
      )}
    </div>
  );
}

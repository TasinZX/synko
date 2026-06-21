"use client";

import { useInboxStore, type Conversation } from "@/stores/inbox-store";
import { UserAvatar } from "@/components/user-avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

const statusDot: Record<string, string> = {
  NEW: "bg-[#5e6ad2]",
  ASSIGNED: "bg-[#f59e0b]",
  PENDING: "bg-[#a855f7]",
  APPROVED: "bg-[#30a46c]",
  CLOSED: "bg-[#4e5158]",
};

function ConversationItem({ conversation }: { conversation: Conversation }) {
  const { selectedId, setSelectedId } = useInboxStore();
  const isSelected = selectedId === conversation.id;
  const displayName = conversation.fiverrUsername || conversation.subject || "Untitled";
  const lastMessage = conversation.messages[0];
  const timeAgo = conversation.lastMessageAt
    ? formatTimeAgo(new Date(conversation.lastMessageAt))
    : formatTimeAgo(new Date(conversation.createdAt));
  const accountName = conversation.fiverrAccount?.fiverrUsername;

  return (
    <button
      onClick={() => setSelectedId(conversation.id)}
      className={cn(
        "w-full text-left px-3 py-2.5 transition-colors hover:bg-white/[0.03]",
        isSelected && "bg-white/[0.06]"
      )}
    >
      <div className="flex items-start gap-2.5">
        <UserAvatar
          name={displayName}
          variant="client"
          className="h-8 w-8 mt-0.5"
          fallbackClassName="text-[10px]"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className={cn("text-[12px] font-medium truncate", isSelected ? "text-white" : "text-[#e8e8e8]")}>{displayName}</span>
            <span className="text-[10px] text-[#4e5158] shrink-0">{timeAgo}</span>
          </div>
          {lastMessage && (
            <p className="text-[11px] text-[#4e5158] truncate mt-0.5">
              {lastMessage.content}
            </p>
          )}
          <div className="flex items-center gap-1.5 mt-1">
            <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", statusDot[conversation.status] || "bg-[#4e5158]")} />
            <span className="text-[10px] text-[#4e5158]">{conversation.status}</span>
            {conversation.assignedTo && (
              <span className="text-[10px] text-[#4e5158]">· {conversation.assignedTo.name}</span>
            )}
            {accountName && (
              <span className="ml-auto px-1.5 py-0.5 rounded text-[9px] font-medium bg-[#5e6ad2]/10 text-[#5e6ad2] shrink-0 truncate max-w-[80px]">
                @{accountName}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function formatTimeAgo(date: Date) {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return date.toLocaleDateString();
}

function activityTime(c: Conversation) {
  const t = c.lastMessageAt || c.messages[0]?.createdAt || c.createdAt;
  const ms = t ? new Date(t).getTime() : 0;
  return isNaN(ms) ? 0 : ms;
}

export function ConversationList() {
  const { conversations, loading, filters } = useInboxStore();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
      </div>
    );
  }

  const q = (filters.search || "").trim().toLowerCase();
  const visible = conversations
    .filter((c) => {
      if (!q) return true;
      return (
        (c.fiverrUsername || "").toLowerCase().includes(q) ||
        (c.subject || "").toLowerCase().includes(q) ||
        (c.assignedTo?.name || "").toLowerCase().includes(q) ||
        (c.messages[0]?.content || "").toLowerCase().includes(q) ||
        (c.fiverrAccount?.fiverrUsername || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => activityTime(b) - activityTime(a));

  if (visible.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center px-4">
        <Inbox className="h-8 w-8 text-[#4e5158] mb-3" />
        <h3 className="text-[13px] font-medium text-[#7a7d85]">{q ? "No matches" : "No conversations"}</h3>
        <p className="text-[11px] text-[#4e5158] mt-1">
          {q ? "Try a different search." : "Connect Fiverr to get started."}
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      {visible.map((c) => (
        <ConversationItem key={c.id} conversation={c} />
      ))}
    </ScrollArea>
  );
}

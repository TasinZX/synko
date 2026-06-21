"use client";

import { useEffect, useState } from "react";
import { useInboxStore } from "@/stores/inbox-store";
import { ConversationList } from "@/components/inbox/conversation-list";
import { ConversationDetail } from "@/components/inbox/conversation-detail";
import { ConversationFilters } from "@/components/inbox/conversation-filters";
import { AccountSwitcher } from "@/components/inbox/account-switcher";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

function CreateConversationDialog() {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [username, setUsername] = useState("");
  const [creating, setCreating] = useState(false);
  const { createConversation, setSelectedId } = useInboxStore();

  async function handleCreate() {
    if (!subject.trim() || creating) return;
    setCreating(true);
    const convo = await createConversation(subject.trim(), username.trim() || undefined);
    if (convo) {
      setSelectedId(convo.id);
      setSubject("");
      setUsername("");
      setOpen(false);
    }
    setCreating(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" className="gap-1.5 h-7 text-[12px] bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0" />}>
        <Plus className="h-3.5 w-3.5" />
        New
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Subject</Label>
            <Input
              placeholder="e.g. Logo design inquiry"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
          </div>
          <div className="space-y-2">
            <Label>Fiverr Username (optional)</Label>
            <Input
              placeholder="e.g. john_doe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <Button onClick={handleCreate} disabled={!subject.trim() || creating} className="w-full bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0">
            {creating ? "Creating..." : "Create Conversation"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SyncStatusBar() {
  const { realtimeConnected, lastEventAt, conversations } = useInboxStore();
  const [, tick] = useState(0);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!lastEventAt) return;
    setFlash(true);
    const id = setTimeout(() => setFlash(false), 1200);
    return () => clearTimeout(id);
  }, [lastEventAt]);

  const ago = (() => {
    if (!lastEventAt) return null;
    const s = Math.floor((Date.now() - lastEventAt) / 1000);
    if (s < 5) return "just now";
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    return `${Math.floor(m / 60)}h ago`;
  })();

  return (
    <div className={cn(
      "flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
      flash ? "bg-[#30a46c]/10" : "bg-white/[0.02]"
    )}>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={cn(
          "h-1.5 w-1.5 rounded-full shrink-0",
          realtimeConnected ? "bg-[#30a46c]" : "bg-[#f59e0b]"
        )} />
        <span className="font-medium text-[#7a7d85] shrink-0">{realtimeConnected ? "Live" : "Reconnecting…"}</span>
        <span className="text-[#4e5158] shrink-0">· {conversations.length}</span>
      </div>
      <span className="text-[#4e5158] shrink-0 hidden sm:inline">
        {ago ? `${ago}` : "waiting"}
      </span>
    </div>
  );
}

export default function InboxPage() {
  const { selectedId, fetchConversations, fetchTags, fetchTeamMembers, fetchFiverrAccounts, fetchCurrentUser } = useInboxStore();

  useEffect(() => {
    fetchConversations();
    fetchTags();
    fetchTeamMembers();
    fetchFiverrAccounts();
    fetchCurrentUser();
  }, [fetchConversations, fetchTags, fetchTeamMembers, fetchFiverrAccounts, fetchCurrentUser]);

  return (
    <div className="h-[calc(100vh-5rem)]">
      <div className="flex h-full rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        {/* Left panel */}
        <div className={cn(
          "w-full lg:w-[300px] xl:w-[340px] border-r border-white/[0.06] flex flex-col shrink-0",
          selectedId && "hidden lg:flex"
        )}>
          <div className="p-3 border-b border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between">
              <h1 className="text-[14px] font-semibold text-white">Inbox</h1>
              <CreateConversationDialog />
            </div>
            <AccountSwitcher />
            <SyncStatusBar />
            <ConversationFilters />
          </div>
          <div className="flex-1 min-h-0">
            <ConversationList />
          </div>
        </div>

        {/* Right panel */}
        <div className={cn(
          "flex-1 min-w-0",
          !selectedId && "hidden lg:flex"
        )}>
          <ConversationDetail />
        </div>
      </div>
    </div>
  );
}

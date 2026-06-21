"use client";

import { useEffect, useRef } from "react";
import { useInboxStore } from "@/stores/inbox-store";
import { AssignAgent } from "./assign-agent";
import { MessageInput } from "./message-input";
import { NoteInput } from "./note-input";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TagManager } from "./tag-manager";
import { MessageSquare, StickyNote, X, Check, Clock, Send as SendIcon, Trash2, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConversationStatus } from "@/generated/prisma/client";

const allStatuses: ConversationStatus[] = ["NEW", "ASSIGNED", "PENDING", "APPROVED", "CLOSED"];

const statusDot: Record<string, string> = {
  NEW: "bg-[#5e6ad2]",
  ASSIGNED: "bg-[#f59e0b]",
  PENDING: "bg-[#a855f7]",
  APPROVED: "bg-[#30a46c]",
  CLOSED: "bg-[#4e5158]",
};

export function ConversationDetail() {
  const { selectedConversation: convo, detailLoading, setSelectedId, updateConversation, currentUser, approveDraft, rejectDraft, deleteConversation } = useInboxStore();
  const canApprove = currentUser?.role === "OWNER" || currentUser?.role === "MANAGER";
  const isOwner = currentUser?.role === "OWNER";

  const scrollRef = useRef<HTMLDivElement>(null);
  const msgCount = convo?.messages.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [convo?.id, msgCount]);

  async function handleDelete() {
    if (!convo) return;
    if (!window.confirm(`Delete this conversation with "${convo.fiverrUsername || convo.subject || "this contact"}" and all its messages? This cannot be undone.`)) return;
    await deleteConversation(convo.id);
  }

  if (detailLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#08090a]">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
      </div>
    );
  }

  if (!convo) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 bg-[#08090a]">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] mb-4">
          <MessageSquare className="h-6 w-6 text-[#4e5158]" />
        </div>
        <h3 className="text-[15px] font-medium text-[#7a7d85]">Select a conversation</h3>
        <p className="text-sm text-[#7a7d85] mt-1 max-w-[240px]">
          Choose a conversation from the list to view messages.
        </p>
      </div>
    );
  }

  const clientName = convo.fiverrUsername || convo.subject || "Client";

  return (
    <div className="flex flex-col h-full bg-[#08090a]">
      {/* Header */}
      <div className="border-b border-white/[0.06] px-3 sm:px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setSelectedId(null)}
              className="lg:hidden shrink-0 -ml-1 p-1.5 rounded-md text-[#7a7d85] hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <UserAvatar
              name={clientName}
              variant="client"
              className="h-8 w-8 hidden sm:flex"
              fallbackClassName="text-xs"
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                {convo.fiverrUsername || convo.subject || "Untitled"}
              </h2>
              <div className="flex items-center gap-1.5">
                {convo.subject && convo.fiverrUsername && (
                  <p className="text-[13px] text-[#7a7d85] truncate">{convo.subject}</p>
                )}
                {convo.fiverrAccount && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#5e6ad2]/10 text-[#5e6ad2] shrink-0">
                    via @{convo.fiverrAccount.fiverrUsername}
                  </span>
                )}
              </div>
            </div>
          </div>
          {isOwner && (
            <button
              className="p-1.5 rounded-md text-[#4e5158] hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
              onClick={handleDelete}
              title="Delete conversation"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-0.5 scrollbar-none">
          <Select
            value={convo.status}
            onValueChange={(value) => updateConversation(convo.id, { status: value })}
          >
            <SelectTrigger className="w-[120px] h-8 text-[13px] bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {allStatuses.map((s) => (
                <SelectItem key={s} value={s}>
                  <span className="flex items-center gap-1.5">
                    <span className={cn("h-1.5 w-1.5 rounded-full", statusDot[s])} />
                    {s}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="w-[130px] shrink-0">
            <AssignAgent conversationId={convo.id} currentAssigneeId={convo.assignedToId} />
          </div>

          <TagManager conversationId={convo.id} currentTags={convo.tags} />

          {convo.tags.length > 0 && (
            <div className="flex gap-1 shrink-0">
              {convo.tags.map(({ tag }) => (
                <span
                  key={tag.id}
                  className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                  style={{ backgroundColor: tag.color + "20", color: tag.color }}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Messages & Notes tabs */}
      <Tabs defaultValue="messages" className="flex-1 flex flex-col min-h-0">
        <div className="px-4 pt-2">
          <TabsList className="w-fit bg-white/[0.03] border border-white/[0.06] rounded-lg p-0.5">
            <TabsTrigger value="messages" className="gap-1.5 text-[13px] h-8 px-3 rounded-md data-[state=active]:bg-white/[0.08] data-[state=active]:text-white text-[#7a7d85]">
              <MessageSquare className="h-3.5 w-3.5" />
              Messages ({convo.messages.length})
            </TabsTrigger>
            <TabsTrigger value="notes" className="gap-1.5 text-[13px] h-8 px-3 rounded-md data-[state=active]:bg-white/[0.08] data-[state=active]:text-white text-[#7a7d85]">
              <StickyNote className="h-3.5 w-3.5" />
              Notes ({convo.notes?.length || 0})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="messages" className="flex-1 flex flex-col min-h-0 mt-0">
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-4 scrollbar-thin">
            <div className="space-y-3">
              {convo.messages.length === 0 ? (
                <p className="text-sm text-[#7a7d85] text-center py-12">No messages yet</p>
              ) : (
                convo.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-2.5",
                      msg.isFromClient ? "justify-start" : "justify-end"
                    )}
                  >
                    {msg.isFromClient && (
                      <UserAvatar
                        name={clientName}
                        variant="client"
                        className="h-7 w-7 mt-4"
                        fallbackClassName="text-xs"
                      />
                    )}

                    <div className={cn("flex flex-col", msg.isFromClient ? "max-w-[75%]" : "max-w-[75%] items-end")}>
                      <p className="text-xs font-medium mb-0.5 px-1 text-[#7a7d85]">
                        {msg.isFromClient ? clientName : (msg.sender?.name || "Team")}
                      </p>

                      <div
                        className={cn(
                          "rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                          msg.isFromClient
                            ? "bg-white/[0.04] text-[#e8e8e8] rounded-tl-sm"
                            : msg.isPending
                            ? "bg-[#f59e0b]/10 border border-[#f59e0b]/20 text-[#e8e8e8] rounded-tr-sm"
                            : "bg-[#5e6ad2] text-white rounded-tr-sm"
                        )}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <p className={cn(
                          "text-xs mt-1",
                          msg.isFromClient ? "text-[#4e5158]" : msg.isPending ? "text-[#7a7d85]" : "text-white/60"
                        )}>
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>

                      {!msg.isFromClient && (
                        <div className="flex items-center gap-1.5 mt-1">
                          {msg.isPending && (
                            <span className="flex items-center gap-1 text-xs text-[#f59e0b]">
                              <Clock className="h-3 w-3" /> Awaiting approval
                            </span>
                          )}
                          {msg.isApproved && !msg.isSent && (
                            <span className="flex items-center gap-1 text-xs text-[#5e6ad2]">
                              <Check className="h-3 w-3" /> Approved
                            </span>
                          )}
                          {msg.isSent && (
                            <span className="flex items-center gap-1 text-xs text-[#30a46c]">
                              <SendIcon className="h-3 w-3" /> Sent
                            </span>
                          )}

                          {msg.isPending && canApprove && (
                            <>
                              <button
                                className="flex items-center gap-1 px-2 py-0.5 rounded text-xs text-[#30a46c] hover:bg-[#30a46c]/10 transition-colors cursor-pointer"
                                onClick={() => approveDraft(msg.id)}
                              >
                                <Check className="h-3 w-3" /> Approve
                              </button>
                              <button
                                className="flex items-center gap-1 px-2 py-0.5 rounded text-xs text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                onClick={() => rejectDraft(msg.id)}
                              >
                                <X className="h-3 w-3" /> Reject
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {!msg.isFromClient && (
                      <UserAvatar
                        name={msg.sender?.name || "Team"}
                        src={msg.sender?.avatar}
                        className="h-7 w-7 mt-4"
                        fallbackClassName="text-xs"
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          <MessageInput conversationId={convo.id} />
        </TabsContent>

        <TabsContent value="notes" className="flex-1 flex flex-col min-h-0 mt-0">
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-2.5">
              {(!convo.notes || convo.notes.length === 0) ? (
                <p className="text-sm text-[#7a7d85] text-center py-12">No internal notes yet</p>
              ) : (
                convo.notes.map((note) => (
                  <div key={note.id} className="bg-[#f59e0b]/5 border border-[#f59e0b]/10 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <UserAvatar
                        name={note.author.name}
                        src={note.author.avatar}
                        className="h-6 w-6"
                        fallbackClassName="text-xs"
                      />
                      <span className="text-[13px] font-medium text-[#e8e8e8]">{note.author.name}</span>
                      <span className="text-xs text-[#7a7d85]">
                        {new Date(note.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-[#7a7d85] whitespace-pre-wrap">{note.content}</p>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
          <NoteInput conversationId={convo.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

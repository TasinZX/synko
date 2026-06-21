"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthStore } from "@/stores/auth-store";
import { MemberProfileModal } from "@/components/team/member-profile-modal";
import {
  Hash, Send, Search, Plus, Smile, Lock, Users, Pin,
  MessageSquare, X, Pencil, Trash2, Check, Settings, Archive, MessageCircle, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const EMOJIS = ["👍", "❤️", "✅", "🎉", "🔥", "😄", "🙌", "👀"];

interface Channel { id: string; name: string; description?: string | null; isPrivate: boolean; isDm: boolean; memberCount: number; unread: number; dmAvatar?: string | null; }
interface Reaction { emoji: string; count: number; reacted: boolean; }
interface Msg { id: string; userId: string; userName: string; userAvatar?: string | null; content: string; pinned?: boolean; edited?: boolean; replyCount?: number; createdAt: string; reactions: Reaction[]; mine?: boolean; }
interface TeamMember { id: string; role: string; status?: string; user: { id: string; name: string; avatar?: string | null; position?: string | null }; }

function fmtTime(d: string) { return new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }); }
function statusDot(s?: string) { return s === "online" ? "bg-[#30a46c]" : s === "away" ? "bg-[#f59e0b]" : "bg-[#4e5158]"; }

function renderContent(content: string) {
  return content.split(/(@[\w.]+)/g).map((part, i) =>
    part.startsWith("@")
      ? <span key={i} className="text-[#5e6ad2] font-medium bg-[#5e6ad2]/10 px-1 rounded">{part}</span>
      : <span key={i}>{part}</span>
  );
}

export default function ChatPage() {
  const { user } = useAuthStore();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [typing, setTyping] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [emojiFor, setEmojiFor] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [showPinned, setShowPinned] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [thread, setThread] = useState<Msg | null>(null);
  const [threadMsgs, setThreadMsgs] = useState<Msg[]>([]);
  const [threadInput, setThreadInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);

  const active = channels.find((c) => c.id === activeId) || null;

  const loadChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/chat/channels");
      if (res.ok) {
        const data: Channel[] = await res.json();
        setChannels(data);
        setActiveId((cur) => cur ?? data.find((c) => !c.isDm)?.id ?? data[0]?.id ?? null);
      }
    } catch {}
  }, []);

  const loadMessages = useCallback(async (channelId: string, q = "") => {
    try {
      const url = `/api/chat/channels/${channelId}/messages${q ? `?search=${encodeURIComponent(q)}` : ""}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages);
        setTyping(data.typing || []);
      }
    } catch {}
  }, []);

  useEffect(() => { loadChannels(); fetch("/api/team/members").then((r) => r.ok ? r.json() : []).then(setMembers).catch(() => {}); }, [loadChannels]);

  // Load + poll messages for the active channel.
  useEffect(() => {
    if (!activeId || searching) return;
    loadMessages(activeId);
    const interval = setInterval(() => loadMessages(activeId), 4000);
    return () => clearInterval(interval);
  }, [activeId, searching, loadMessages]);

  // Poll channels (unread) periodically.
  useEffect(() => {
    const interval = setInterval(loadChannels, 8000);
    return () => clearInterval(interval);
  }, [loadChannels]);

  useEffect(() => {
    if (scrollRef.current && !searching) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, searching]);

  const onType = () => {
    const now = Date.now();
    if (activeId && now - lastTyping.current > 2500) {
      lastTyping.current = now;
      fetch(`/api/chat/channels/${activeId}/typing`, { method: "POST" }).catch(() => {});
    }
  };

  async function send() {
    if (!input.trim() || !activeId) return;
    const content = input.trim();
    setInput("");
    try {
      const res = await fetch(`/api/chat/channels/${activeId}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error();
      await loadMessages(activeId);
      loadChannels();
    } catch { toast.error("Failed to send"); setInput(content); }
  }

  async function react(messageId: string, emoji: string) {
    setEmojiFor(null);
    await fetch(`/api/chat/messages/${messageId}/reactions`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emoji }),
    }).catch(() => {});
    if (activeId) loadMessages(activeId);
  }

  async function saveEdit(id: string) {
    if (!editText.trim()) return;
    await fetch(`/api/chat/messages/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: editText }),
    }).catch(() => {});
    setEditingId(null); setEditText("");
    if (activeId) loadMessages(activeId);
  }

  async function deleteMsg(id: string) {
    await fetch(`/api/chat/messages/${id}`, { method: "DELETE" }).catch(() => {});
    if (activeId) loadMessages(activeId);
    toast.success("Message deleted");
  }

  async function togglePin(m: Msg) {
    await fetch(`/api/chat/messages/${m.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pinned: !m.pinned }),
    }).catch(() => {});
    if (activeId) loadMessages(activeId);
    toast.success(m.pinned ? "Unpinned" : "Pinned");
  }

  async function runSearch(q: string) {
    setSearch(q);
    if (!q.trim()) { setSearching(false); if (activeId) loadMessages(activeId); return; }
    setSearching(true);
    if (activeId) loadMessages(activeId, q);
  }

  async function openThread(m: Msg) {
    setThread(m);
    const res = await fetch(`/api/chat/channels/${activeId}/messages?parentId=${m.id}`);
    if (res.ok) { const d = await res.json(); setThreadMsgs(d.messages); }
  }
  async function sendThread() {
    if (!threadInput.trim() || !activeId || !thread) return;
    const content = threadInput.trim(); setThreadInput("");
    await fetch(`/api/chat/channels/${activeId}/messages`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content, parentId: thread.id }),
    }).catch(() => {});
    const res = await fetch(`/api/chat/channels/${activeId}/messages?parentId=${thread.id}`);
    if (res.ok) { const d = await res.json(); setThreadMsgs(d.messages); }
    loadMessages(activeId);
  }

  async function startDm(userId: string) {
    const res = await fetch("/api/chat/dm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) });
    if (res.ok) { const { id } = await res.json(); await loadChannels(); setActiveId(id); setProfileId(null); }
  }

  const channelList = channels.filter((c) => !c.isDm);
  const dmList = channels.filter((c) => c.isDm);
  const visibleMessages = showPinned ? messages.filter((m) => m.pinned) : messages;

  return (
    <div className="flex h-[calc(100vh-7rem)] -mx-5 -my-4 sm:-mx-6 sm:-my-5">
      {/* Sidebar */}
      <div className="w-[240px] border-r border-white/[0.06] bg-[#0d0e10] flex flex-col shrink-0 hidden md:flex">
        <div className="flex-1 overflow-y-auto p-2 pt-3">
          <div className="mb-4">
            <div className="flex items-center justify-between px-2 mb-1">
              <span className="text-[11px] font-semibold text-[#4e5158] uppercase tracking-wider">Channels</span>
              <button onClick={() => setCreateOpen(true)} className="p-0.5 rounded text-[#4e5158] hover:text-white hover:bg-white/[0.06] cursor-pointer"><Plus className="h-3.5 w-3.5" /></button>
            </div>
            {channelList.map((c) => (
              <button key={c.id} onClick={() => { setActiveId(c.id); setThread(null); setShowPinned(false); }}
                className={cn("flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer transition-colors",
                  activeId === c.id ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:bg-white/[0.03] hover:text-[#a0a3ab]")}>
                {c.isPrivate ? <Lock className="h-3 w-3 shrink-0" /> : <Hash className="h-3 w-3 shrink-0" />}
                <span className="truncate flex-1 text-left">{c.name}</span>
                {c.unread > 0 && <span className="h-4 min-w-4 flex items-center justify-center rounded-full bg-[#5e6ad2] text-[9px] font-bold text-white px-1">{c.unread}</span>}
              </button>
            ))}
          </div>
          <div>
            <div className="flex items-center px-2 mb-1">
              <span className="text-[11px] font-semibold text-[#4e5158] uppercase tracking-wider">Direct Messages</span>
            </div>
            {dmList.length === 0 && <p className="px-2.5 text-[11px] text-[#4e5158]">Click a teammate to start a DM</p>}
            {dmList.map((c) => (
              <button key={c.id} onClick={() => { setActiveId(c.id); setThread(null); setShowPinned(false); }}
                className={cn("flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer transition-colors",
                  activeId === c.id ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:bg-white/[0.03] hover:text-[#a0a3ab]")}>
                <UserAvatar name={c.name} src={c.dmAvatar} className="h-5 w-5 shrink-0" fallbackClassName="text-[8px]" />
                <span className="truncate flex-1 text-left">{c.name}</span>
                {c.unread > 0 && <span className="h-4 min-w-4 flex items-center justify-center rounded-full bg-[#5e6ad2] text-[9px] font-bold text-white px-1">{c.unread}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="border-t border-white/[0.06] p-3 flex items-center gap-2">
          <UserAvatar name={user?.name || "You"} src={user?.avatar} className="h-7 w-7" fallbackClassName="text-[10px]" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-white truncate">{user?.name}</p>
            <span className="text-[10px] text-[#30a46c]">● Online</span>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {active?.isDm ? <UserAvatar name={active.name} src={active.dmAvatar} className="h-6 w-6" fallbackClassName="text-[9px]" /> : <Hash className="h-4 w-4 text-[#7a7d85]" />}
            <span className="text-sm font-semibold text-white truncate">{active?.name || "Select a channel"}</span>
            {active && !active.isDm && <span className="text-xs text-[#4e5158] flex items-center gap-1 shrink-0"><Users className="h-3 w-3" />{active.memberCount}</span>}
          </div>
          <div className="flex items-center gap-1.5 relative">
            <button onClick={() => setShowPinned((v) => !v)} title="Pinned messages"
              className={cn("p-1.5 rounded-md transition-colors cursor-pointer", showPinned ? "text-[#5e6ad2] bg-[#5e6ad2]/10" : "text-[#4e5158] hover:text-white hover:bg-white/[0.04]")}><Pin className="h-4 w-4" /></button>
            <SearchBox value={search} onChange={runSearch} />
            {active && !active.isDm && (
              <button onClick={() => setSettingsOpen(true)} title="Channel settings" className="p-1.5 rounded-md text-[#4e5158] hover:text-white hover:bg-white/[0.04] cursor-pointer"><Settings className="h-4 w-4" /></button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-0.5">
          {searching && <p className="text-[12px] text-[#7a7d85] mb-2">Search results for &quot;{search}&quot; — {messages.length} found</p>}
          {showPinned && <p className="text-[12px] text-[#7a7d85] mb-2 flex items-center gap-1.5"><Pin className="h-3 w-3" /> Pinned messages — {visibleMessages.length}</p>}
          {visibleMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center text-[#4e5158]">
              <MessageCircle className="h-8 w-8 mb-2" />
              <p className="text-[13px]">{showPinned ? "No pinned messages" : searching ? "No matches" : "No messages yet — say hello 👋"}</p>
            </div>
          )}
          {visibleMessages.map((m, i) => {
            const prev = visibleMessages[i - 1];
            const grouped = prev && prev.userId === m.userId && (new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 300000);
            return (
              <div key={m.id} className={cn("group relative flex items-start gap-2.5 px-2 rounded-lg hover:bg-white/[0.02] transition-colors", grouped ? "py-0.5" : "py-1.5 mt-1")}>
                {grouped ? <div className="w-7 shrink-0" /> : <UserAvatar name={m.userName} src={m.userAvatar} className="h-7 w-7 shrink-0 mt-0.5" fallbackClassName="text-[10px]" />}
                <div className="min-w-0 flex-1">
                  {!grouped && (
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[13px] font-medium text-white">{m.userName}</span>
                      <span className="text-[10px] text-[#4e5158]">{fmtTime(m.createdAt)}</span>
                      {m.pinned && <Pin className="h-2.5 w-2.5 text-[#5e6ad2]" />}
                    </div>
                  )}
                  {editingId === m.id ? (
                    <div className="flex items-center gap-2">
                      <input value={editText} onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") saveEdit(m.id); if (e.key === "Escape") setEditingId(null); }}
                        className="flex-1 h-8 px-2 rounded-md bg-white/[0.04] border border-[#5e6ad2]/40 text-[13px] text-white outline-none" autoFocus />
                      <button onClick={() => saveEdit(m.id)} className="p-1.5 rounded-md bg-[#5e6ad2] text-white cursor-pointer"><Check className="h-3.5 w-3.5" /></button>
                      <button onClick={() => setEditingId(null)} className="p-1.5 rounded-md text-[#7a7d85] hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  ) : (
                    <p className="text-[13px] text-[#e8e8e8] leading-relaxed break-words">
                      {renderContent(m.content)}
                      {m.edited && <span className="text-[10px] text-[#4e5158] ml-1">(edited)</span>}
                    </p>
                  )}
                  {/* Reactions */}
                  {m.reactions.length > 0 && (
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                      {m.reactions.map((r) => (
                        <button key={r.emoji} onClick={() => react(m.id, r.emoji)}
                          className={cn("flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] cursor-pointer transition-colors",
                            r.reacted ? "bg-[#5e6ad2]/15 border-[#5e6ad2]/40" : "bg-white/[0.04] border-white/[0.06] hover:bg-white/[0.08]")}>
                          <span>{r.emoji}</span><span className="text-[#7a7d85] font-medium">{r.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {/* Thread indicator */}
                  {!!m.replyCount && m.replyCount > 0 && !showPinned && (
                    <button onClick={() => openThread(m)} className="flex items-center gap-1.5 mt-1.5 text-[12px] text-[#5e6ad2] hover:underline cursor-pointer">
                      <MessageSquare className="h-3 w-3" /> {m.replyCount} {m.replyCount === 1 ? "reply" : "replies"}
                    </button>
                  )}
                </div>
                {/* Hover actions */}
                {editingId !== m.id && (
                  <div className="absolute right-2 -top-3 hidden group-hover:flex items-center gap-0.5 rounded-lg bg-[#1a1c20] border border-white/[0.08] px-1 py-0.5 shadow-lg">
                    <div className="relative">
                      <button onClick={() => setEmojiFor(emojiFor === m.id ? null : m.id)} className="p-1 rounded text-[#7a7d85] hover:text-white hover:bg-white/[0.06] cursor-pointer"><Smile className="h-3.5 w-3.5" /></button>
                      {emojiFor === m.id && (
                        <div className="absolute right-0 top-7 z-20 flex gap-0.5 rounded-lg bg-[#1a1c20] border border-white/[0.08] p-1 shadow-xl">
                          {EMOJIS.map((e) => <button key={e} onClick={() => react(m.id, e)} className="h-7 w-7 rounded hover:bg-white/[0.08] text-base cursor-pointer">{e}</button>)}
                        </div>
                      )}
                    </div>
                    {!showPinned && <button onClick={() => openThread(m)} title="Reply in thread" className="p-1 rounded text-[#7a7d85] hover:text-white hover:bg-white/[0.06] cursor-pointer"><MessageSquare className="h-3.5 w-3.5" /></button>}
                    <button onClick={() => togglePin(m)} title={m.pinned ? "Unpin" : "Pin"} className="p-1 rounded text-[#7a7d85] hover:text-white hover:bg-white/[0.06] cursor-pointer"><Pin className="h-3.5 w-3.5" /></button>
                    {m.mine && <button onClick={() => { setEditingId(m.id); setEditText(m.content); }} title="Edit" className="p-1 rounded text-[#7a7d85] hover:text-white hover:bg-white/[0.06] cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>}
                    {m.mine && <button onClick={() => deleteMsg(m.id)} title="Delete" className="p-1 rounded text-[#e5484d] hover:bg-[#e5484d]/10 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>}
                  </div>
                )}
              </div>
            );
          })}
          {typing.length > 0 && !searching && !showPinned && (
            <div className="flex items-center gap-2 px-2 py-1 text-[12px] text-[#7a7d85]">
              <div className="flex gap-1">
                <span className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_infinite]" />
                <span className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.2s_infinite]" />
                <span className="w-1 h-1 rounded-full bg-[#7a7d85] animate-[bounce_1.4s_ease-in-out_0.4s_infinite]" />
              </div>
              {typing.join(", ")} {typing.length === 1 ? "is" : "are"} typing...
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-white/[0.06] px-4 sm:px-5 py-3 shrink-0">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] focus-within:border-white/[0.15] transition-colors flex items-end gap-2 p-3">
            <textarea value={input} disabled={!activeId}
              onChange={(e) => { setInput(e.target.value); onType(); }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={active ? `Message ${active.isDm ? active.name : "#" + active.name}` : "Select a channel"}
              className="flex-1 bg-transparent text-sm text-[#e8e8e8] placeholder:text-[#4e5158] resize-none outline-none min-h-[20px] max-h-[120px]" rows={1} />
            <button onClick={send} disabled={!input.trim()} className={cn("p-1.5 rounded-md cursor-pointer transition-colors", input.trim() ? "text-[#5e6ad2] hover:bg-[#5e6ad2]/10" : "text-[#2a2b2e]")}><Send className="h-4 w-4" /></button>
          </div>
          <p className="text-[10px] text-[#4e5158] mt-1.5 px-1">Use @name to mention · Enter to send · Shift+Enter for newline</p>
        </div>
      </div>

      {/* Right panel: thread or members */}
      {thread ? (
        <div className="w-[300px] border-l border-white/[0.06] bg-[#0d0e10] hidden lg:flex flex-col shrink-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
            <span className="text-xs font-semibold text-[#7a7d85] uppercase tracking-wider">Thread</span>
            <button onClick={() => setThread(null)} className="text-[#7a7d85] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            <div className="pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-2 mb-1"><UserAvatar name={thread.userName} src={thread.userAvatar} className="h-6 w-6" fallbackClassName="text-[9px]" /><span className="text-[13px] font-medium text-white">{thread.userName}</span></div>
              <p className="text-[13px] text-[#e8e8e8]">{renderContent(thread.content)}</p>
            </div>
            {threadMsgs.map((t) => (
              <div key={t.id} className="flex items-start gap-2">
                <UserAvatar name={t.userName} src={t.userAvatar} className="h-6 w-6 shrink-0" fallbackClassName="text-[9px]" />
                <div className="min-w-0"><div className="flex items-center gap-1.5"><span className="text-[12px] font-medium text-white">{t.userName}</span><span className="text-[9px] text-[#4e5158]">{fmtTime(t.createdAt)}</span></div><p className="text-[13px] text-[#e8e8e8]">{renderContent(t.content)}</p></div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-white/[0.06]">
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-2 py-1.5">
              <input value={threadInput} onChange={(e) => setThreadInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") sendThread(); }}
                placeholder="Reply..." className="flex-1 bg-transparent text-[13px] text-white placeholder:text-[#4e5158] outline-none" />
              <button onClick={sendThread} disabled={!threadInput.trim()} className={cn("cursor-pointer", threadInput.trim() ? "text-[#5e6ad2]" : "text-[#2a2b2e]")}><Send className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-[220px] border-l border-white/[0.06] bg-[#0d0e10] hidden xl:flex flex-col shrink-0">
          <div className="px-4 py-3 border-b border-white/[0.06]"><span className="text-xs font-semibold text-[#7a7d85] uppercase tracking-wider">Members ({members.length})</span></div>
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {members.map((m) => (
              <div key={m.id} className="group flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.03] transition-colors">
                <button onClick={() => setProfileId(m.id)} className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer text-left">
                  <div className="relative shrink-0">
                    <UserAvatar name={m.user.name} src={m.user.avatar} className="h-7 w-7" fallbackClassName="text-[9px]" />
                    <div className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0e10]", statusDot(m.status))} />
                  </div>
                  <div className="min-w-0"><p className="text-[13px] font-medium text-[#e8e8e8] truncate">{m.user.name}</p><p className="text-[10px] text-[#4e5158] truncate">{m.user.position || m.role}</p></div>
                </button>
                {m.user.id !== user?.id && (
                  <button onClick={() => startDm(m.user.id)} title="Message" className="p-1 rounded text-[#4e5158] hover:text-[#5e6ad2] opacity-0 group-hover:opacity-100 cursor-pointer"><MessageCircle className="h-3.5 w-3.5" /></button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {createOpen && <ChannelModal members={members} onClose={() => setCreateOpen(false)} onCreated={async (id) => { setCreateOpen(false); await loadChannels(); setActiveId(id); }} />}
      {settingsOpen && active && <ChannelSettingsModal channel={active} onClose={() => setSettingsOpen(false)} onChanged={loadChannels} onDeleted={() => { setSettingsOpen(false); setActiveId(null); loadChannels(); }} />}
      {profileId && <MemberProfileModal memberId={profileId} viewerRole={user?.role ?? null} onClose={() => setProfileId(null)} onChanged={() => fetch("/api/team/members").then((r) => r.json()).then(setMembers)} />}
    </div>
  );
}

/* ─── Sub-components ─── */

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center">
      {open && (
        <input autoFocus value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => { if (!value) setOpen(false); }}
          placeholder="Search messages..." className="h-8 w-44 px-2.5 mr-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-[13px] text-white placeholder:text-[#4e5158] outline-none" />
      )}
      <button onClick={() => setOpen((v) => !v)} className="p-1.5 rounded-md text-[#4e5158] hover:text-white hover:bg-white/[0.04] cursor-pointer"><Search className="h-4 w-4" /></button>
    </div>
  );
}

function ChannelModal({ members, onClose, onCreated }: { members: TeamMember[]; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function create() {
    if (!name.trim()) return;
    setSaving(true);
    const res = await fetch("/api/chat/channels", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, isPrivate, memberIds: selected }),
    });
    if (res.ok) { const { id } = await res.json(); toast.success("Channel created"); onCreated(id); }
    else { toast.error("Failed to create channel"); setSaving(false); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-[101] w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111214] shadow-2xl p-6">
        <button onClick={onClose} className="absolute right-4 top-4 text-[#7a7d85] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
        <h2 className="text-[16px] font-semibold text-white mb-4">Create a channel</h2>
        <label className="text-[12px] text-[#7a7d85]">Name</label>
        <div className="flex items-center gap-1.5 mt-1 mb-3 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06]">
          <Hash className="h-3.5 w-3.5 text-[#4e5158]" />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="marketing" className="flex-1 bg-transparent text-[13px] text-white placeholder:text-[#4e5158] outline-none" autoFocus />
        </div>
        <label className="text-[12px] text-[#7a7d85]">Description (optional)</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's this channel about?" className="w-full mt-1 mb-3 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none" />
        <label className="flex items-center justify-between py-2 cursor-pointer">
          <div><p className="text-[13px] text-white flex items-center gap-1.5"><Lock className="h-3 w-3" /> Private channel</p><p className="text-[11px] text-[#4e5158]">Only invited members can view</p></div>
          <button onClick={() => setIsPrivate((v) => !v)} className={cn("w-9 h-5 rounded-full transition-colors relative cursor-pointer", isPrivate ? "bg-[#5e6ad2]" : "bg-white/[0.1]")}>
            <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", isPrivate ? "left-4" : "left-0.5")} />
          </button>
        </label>
        {isPrivate && (
          <div className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-white/[0.06] p-1">
            {members.map((m) => (
              <label key={m.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-white/[0.03] cursor-pointer">
                <input type="checkbox" checked={selected.includes(m.user.id)} onChange={(e) => setSelected((s) => e.target.checked ? [...s, m.user.id] : s.filter((x) => x !== m.user.id))} />
                <UserAvatar name={m.user.name} src={m.user.avatar} className="h-5 w-5" fallbackClassName="text-[8px]" />
                <span className="text-[13px] text-[#e8e8e8]">{m.user.name}</span>
              </label>
            ))}
          </div>
        )}
        <button onClick={create} disabled={!name.trim() || saving} className="mt-4 w-full h-10 rounded-lg bg-[#5e6ad2] text-white text-[14px] font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create channel"}
        </button>
      </div>
    </div>, document.body
  );
}

function ChannelSettingsModal({ channel, onClose, onChanged, onDeleted }: { channel: Channel; onClose: () => void; onChanged: () => void; onDeleted: () => void }) {
  const [name, setName] = useState(channel.name);
  const [description, setDescription] = useState(channel.description || "");
  const [isPrivate, setIsPrivate] = useState(channel.isPrivate);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await fetch(`/api/chat/channels/${channel.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description, isPrivate }),
    });
    if (res.ok) { toast.success("Channel updated"); onChanged(); onClose(); }
    else { toast.error("Failed to update"); setSaving(false); }
  }
  async function archive() {
    const res = await fetch(`/api/chat/channels/${channel.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ archived: true }) });
    if (res.ok) { toast.success("Channel archived"); onDeleted(); } else toast.error("Failed to archive");
  }
  async function del() {
    const res = await fetch(`/api/chat/channels/${channel.id}`, { method: "DELETE" });
    if (res.ok) { toast.success("Channel deleted"); onDeleted(); } else { const d = await res.json().catch(() => ({})); toast.error(d.error || "Failed to delete"); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-[101] w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111214] shadow-2xl p-6">
        <button onClick={onClose} className="absolute right-4 top-4 text-[#7a7d85] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
        <h2 className="text-[16px] font-semibold text-white mb-4">Channel settings</h2>
        <label className="text-[12px] text-[#7a7d85]">Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full mt-1 mb-3 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white outline-none" />
        <label className="text-[12px] text-[#7a7d85]">Description</label>
        <input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mt-1 mb-3 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white outline-none" />
        <label className="flex items-center justify-between py-2 cursor-pointer">
          <p className="text-[13px] text-white flex items-center gap-1.5"><Lock className="h-3 w-3" /> Private</p>
          <button onClick={() => setIsPrivate((v) => !v)} className={cn("w-9 h-5 rounded-full transition-colors relative cursor-pointer", isPrivate ? "bg-[#5e6ad2]" : "bg-white/[0.1]")}>
            <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", isPrivate ? "left-4" : "left-0.5")} />
          </button>
        </label>
        <button onClick={save} disabled={saving} className="mt-3 w-full h-9 rounded-lg bg-[#5e6ad2] text-white text-[13px] font-medium hover:bg-[#4f5bc4] cursor-pointer">Save changes</button>
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.06]">
          <button onClick={archive} className="flex-1 h-9 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[13px] text-[#e8e8e8] hover:bg-white/[0.08] cursor-pointer flex items-center justify-center gap-1.5"><Archive className="h-3.5 w-3.5" /> Archive</button>
          <button onClick={del} className="flex-1 h-9 rounded-lg bg-[#e5484d]/10 text-[13px] text-[#e5484d] hover:bg-[#e5484d]/15 cursor-pointer flex items-center justify-center gap-1.5"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
        </div>
      </div>
    </div>, document.body
  );
}

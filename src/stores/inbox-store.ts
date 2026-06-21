"use client";

import { create } from "zustand";
import type { ConversationStatus } from "@/generated/prisma/client";

interface User {
  id: string;
  name: string;
  email?: string;
  avatar?: string | null;
}

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface Message {
  id: string;
  content: string;
  isFromClient: boolean;
  isApproved: boolean;
  isPending: boolean;
  isSent: boolean;
  senderId?: string | null;
  sender?: { id: string; name: string; avatar?: string | null } | null;
  conversationId: string;
  createdAt: string;
}

interface Note {
  id: string;
  content: string;
  authorId: string;
  author: { id: string; name: string; avatar?: string | null };
  conversationId: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  fiverrUsername?: string | null;
  fiverrAccountId?: string | null;
  fiverrAccount?: FiverrAccountInfo | null;
  subject?: string | null;
  status: ConversationStatus;
  priority: number;
  assignedToId?: string | null;
  assignedTo?: User | null;
  teamId: string;
  tags: { tag: Tag }[];
  messages: Message[];
  notes?: Note[];
  _count: { messages: number; notes: number };
  lastMessageAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface FiverrAccountInfo {
  id: string;
  fiverrUsername: string;
  displayName?: string | null;
  avatar?: string | null;
}

interface InboxFilters {
  status?: ConversationStatus;
  assignedTo?: string;
  tag?: string;
  search?: string;
  fiverrAccountId?: string;
}

interface CurrentUser {
  id: string;
  name: string;
  email?: string;
  role: "OWNER" | "MANAGER" | "AGENT" | null;
  teamId?: string | null;
}

interface InboxStore {
  conversations: Conversation[];
  selectedId: string | null;
  selectedConversation: Conversation | null;
  filters: InboxFilters;
  loading: boolean;
  detailLoading: boolean;
  tags: Tag[];
  teamMembers: User[];
  fiverrAccounts: FiverrAccountInfo[];
  currentUser: CurrentUser | null;
  realtimeConnected: boolean;
  lastEventAt: number | null;

  setRealtime: (connected: boolean) => void;
  markEvent: () => void;
  setFilters: (filters: Partial<InboxFilters>) => void;
  setSelectedId: (id: string | null) => void;
  fetchConversations: () => Promise<void>;
  fetchConversation: (id: string) => Promise<void>;
  fetchTags: () => Promise<void>;
  fetchTeamMembers: () => Promise<void>;
  fetchFiverrAccounts: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  createConversation: (subject: string, fiverrUsername?: string) => Promise<Conversation | null>;
  updateConversation: (id: string, data: Record<string, unknown>) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  sendMessage: (conversationId: string, content: string) => Promise<Message | null>;
  submitDraft: (conversationId: string, content: string) => Promise<Message | null>;
  approveDraft: (messageId: string) => Promise<void>;
  rejectDraft: (messageId: string) => Promise<void>;
  addNote: (conversationId: string, content: string) => Promise<Note | null>;
}

export const useInboxStore = create<InboxStore>((set, get) => ({
  conversations: [],
  selectedId: null,
  selectedConversation: null,
  filters: {},
  loading: false,
  detailLoading: false,
  tags: [],
  teamMembers: [],
  fiverrAccounts: [],
  currentUser: null,
  realtimeConnected: false,
  lastEventAt: null,

  setRealtime: (connected) => set({ realtimeConnected: connected }),
  markEvent: () => set({ lastEventAt: Date.now() }),

  setFilters: (filters) => {
    set((s) => ({ filters: { ...s.filters, ...filters } }));
    // Search filters instantly client-side (see ConversationList) — no refetch.
    // Status/assignee/tag changes need a server query.
    const keys = Object.keys(filters);
    if (keys.some((k) => k !== "search")) get().fetchConversations();
  },

  setSelectedId: (id) => {
    set({ selectedId: id });
    if (id) get().fetchConversation(id);
    else set({ selectedConversation: null });
  },

  fetchConversations: async () => {
    set({ loading: true });
    try {
      const { filters } = get();
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.assignedTo) params.set("assignedTo", filters.assignedTo);
      if (filters.tag) params.set("tag", filters.tag);
      if (filters.search) params.set("search", filters.search);
      if (filters.fiverrAccountId) params.set("fiverrAccountId", filters.fiverrAccountId);

      const res = await fetch(`/api/conversations?${params}`);
      if (res.ok) {
        const conversations = await res.json();
        set({ conversations, loading: false });
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },

  fetchConversation: async (id) => {
    set({ detailLoading: true });
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const conversation = await res.json();
        set({ selectedConversation: conversation, detailLoading: false });
      } else {
        set({ detailLoading: false });
      }
    } catch {
      set({ detailLoading: false });
    }
  },

  fetchTags: async () => {
    try {
      const res = await fetch("/api/tags");
      if (res.ok) set({ tags: await res.json() });
    } catch {}
  },

  fetchTeamMembers: async () => {
    try {
      const res = await fetch("/api/team/members");
      if (res.ok) {
        const members = await res.json();
        set({ teamMembers: members.map((m: { user: User }) => m.user) });
      }
    } catch {}
  },

  fetchFiverrAccounts: async () => {
    try {
      const res = await fetch("/api/fiverr-accounts");
      if (res.ok) {
        const accounts = await res.json();
        set({ fiverrAccounts: accounts.map((a: FiverrAccountInfo & { id: string }) => ({ id: a.id, fiverrUsername: a.fiverrUsername, displayName: a.displayName, avatar: a.avatar })) });
      }
    } catch {}
  },

  fetchCurrentUser: async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) set({ currentUser: await res.json() });
    } catch {}
  },

  createConversation: async (subject, fiverrUsername) => {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, fiverrUsername }),
      });
      if (res.ok) {
        const conversation = await res.json();
        get().fetchConversations();
        return conversation;
      }
    } catch {}
    return null;
  },

  updateConversation: async (id, data) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        set((s) => ({
          conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...updated } : c)),
          selectedConversation: s.selectedId === id ? { ...s.selectedConversation, ...updated } as Conversation : s.selectedConversation,
        }));
      }
    } catch {}
  },

  deleteConversation: async (id) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
      if (res.ok) {
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== id),
          selectedConversation: s.selectedId === id ? null : s.selectedConversation,
          selectedId: s.selectedId === id ? null : s.selectedId,
        }));
      }
    } catch {}
  },

  sendMessage: async (conversationId, content) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        const message = await res.json();
        await get().fetchConversation(conversationId);
        get().fetchConversations();
        return message;
      }
    } catch {}
    return null;
  },

  submitDraft: async (conversationId, content) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, draft: true }),
      });
      if (res.ok) {
        const message = await res.json();
        await get().fetchConversation(conversationId);
        return message;
      }
    } catch {}
    return null;
  },

  approveDraft: async (messageId) => {
    try {
      const res = await fetch(`/api/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      });
      if (res.ok) {
        const updated = await res.json();
        set((s) => {
          if (!s.selectedConversation) return {};
          return {
            selectedConversation: {
              ...s.selectedConversation,
              messages: s.selectedConversation.messages.map((m) =>
                m.id === messageId ? { ...m, isApproved: true, isPending: false } : m
              ),
            },
          };
        });
      }
    } catch {}
  },

  rejectDraft: async (messageId) => {
    try {
      const res = await fetch(`/api/messages/${messageId}`, { method: "DELETE" });
      if (res.ok) {
        set((s) => {
          if (!s.selectedConversation) return {};
          return {
            selectedConversation: {
              ...s.selectedConversation,
              messages: s.selectedConversation.messages.filter((m) => m.id !== messageId),
            },
          };
        });
      }
    } catch {}
  },

  addNote: async (conversationId, content) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        const note = await res.json();
        set((s) => {
          if (s.selectedConversation?.id === conversationId) {
            return {
              selectedConversation: {
                ...s.selectedConversation,
                notes: [note, ...(s.selectedConversation.notes || [])],
              },
            };
          }
          return {};
        });
        return note;
      }
    } catch {}
    return null;
  },
}));

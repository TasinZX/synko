import { db } from "./db";
import type { ConversationStatus } from "@/generated/prisma/client";

export interface ConversationFilters {
  teamId: string;
  status?: ConversationStatus;
  assignedToId?: string;
  tagId?: string;
  search?: string;
  fiverrAccountId?: string;
}

export async function getConversations(filters: ConversationFilters) {
  const where: Record<string, unknown> = { teamId: filters.teamId };

  if (filters.status) where.status = filters.status;
  if (filters.assignedToId) where.assignedToId = filters.assignedToId;
  if (filters.tagId) {
    where.tags = { some: { tagId: filters.tagId } };
  }
  if (filters.fiverrAccountId) where.fiverrAccountId = filters.fiverrAccountId;
  if (filters.search) {
    where.OR = [
      { subject: { contains: filters.search, mode: "default" } },
      { fiverrUsername: { contains: filters.search, mode: "default" } },
      { messages: { some: { content: { contains: filters.search, mode: "default" } } } },
    ];
  }

  return db.conversation.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatar: true } },
      fiverrAccount: { select: { id: true, fiverrUsername: true, displayName: true, avatar: true } },
      tags: { include: { tag: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: true, notes: true } },
    },
    // Newest activity first. On SQLite, NULL lastMessageAt sorts last on DESC,
    // so brand-new conversations without messages fall back to createdAt order.
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function getConversation(id: string, teamId: string) {
  return db.conversation.findFirst({
    where: { id, teamId },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatar: true } },
      fiverrAccount: { select: { id: true, fiverrUsername: true, displayName: true, avatar: true } },
      tags: { include: { tag: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: { sender: { select: { id: true, name: true, avatar: true } } },
      },
      notes: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { id: true, name: true, avatar: true } } },
      },
      _count: { select: { messages: true, notes: true } },
    },
  });
}

export async function createConversation(data: {
  teamId: string;
  subject: string;
  fiverrUsername?: string;
  status?: ConversationStatus;
}) {
  return db.conversation.create({
    data: {
      teamId: data.teamId,
      subject: data.subject,
      fiverrUsername: data.fiverrUsername,
      status: data.status || "NEW",
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatar: true } },
      tags: { include: { tag: true } },
      _count: { select: { messages: true, notes: true } },
    },
  });
}

export async function updateConversation(
  id: string,
  teamId: string,
  data: {
    status?: ConversationStatus;
    assignedToId?: string | null;
    subject?: string;
    priority?: number;
  }
) {
  return db.conversation.update({
    where: { id, teamId },
    data,
    include: {
      assignedTo: { select: { id: true, name: true, email: true, avatar: true } },
      tags: { include: { tag: true } },
      _count: { select: { messages: true, notes: true } },
    },
  });
}

export async function addMessage(data: {
  conversationId: string;
  content: string;
  senderId?: string;
  isFromClient?: boolean;
}) {
  const [message] = await db.$transaction([
    db.message.create({
      data: {
        conversationId: data.conversationId,
        content: data.content,
        senderId: data.senderId,
        isFromClient: data.isFromClient ?? false,
      },
      include: { sender: { select: { id: true, name: true, avatar: true } } },
    }),
    db.conversation.update({
      where: { id: data.conversationId },
      data: { lastMessageAt: new Date() },
    }),
  ]);
  return message;
}

// === Reply workflow: draft → approve → send ===

// Agent creates a reply draft that must be approved before it can be sent to Fiverr.
export async function addReplyDraft(data: {
  conversationId: string;
  content: string;
  senderId: string;
}) {
  const [message] = await db.$transaction([
    db.message.create({
      data: {
        conversationId: data.conversationId,
        content: data.content,
        senderId: data.senderId,
        isFromClient: false,
        isPending: true,
        isApproved: false,
        isSent: false,
      },
      include: { sender: { select: { id: true, name: true, avatar: true } } },
    }),
    db.conversation.update({
      where: { id: data.conversationId },
      data: { status: "PENDING" },
    }),
  ]);
  return message;
}

// Owner/Manager approves a draft. Approved drafts become eligible for the
// extension to deliver to Fiverr. Nothing is sent until this happens.
export async function approveDraft(messageId: string, teamId: string) {
  const message = await db.message.findFirst({
    where: { id: messageId, conversation: { teamId } },
  });
  if (!message) return null;

  return db.message.update({
    where: { id: messageId },
    data: { isApproved: true, isPending: false },
    include: { sender: { select: { id: true, name: true, avatar: true } } },
  });
}

// Owner/Manager rejects a draft — it is removed and never sent.
export async function rejectDraft(messageId: string, teamId: string) {
  const message = await db.message.findFirst({
    where: { id: messageId, conversation: { teamId }, isPending: true, isSent: false },
  });
  if (!message) return null;

  await db.message.delete({ where: { id: messageId } });
  return { id: messageId, rejected: true, conversationId: message.conversationId };
}

// Messages approved but not yet delivered to Fiverr (the extension "outbox").
export async function getOutbox(teamId: string) {
  return db.message.findMany({
    where: {
      conversation: { teamId },
      isApproved: true,
      isSent: false,
      isFromClient: false,
    },
    include: {
      conversation: { select: { id: true, fiverrUsername: true, fiverrConvId: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

// Mark an approved message as delivered to Fiverr.
export async function markMessageSent(messageId: string, teamId: string) {
  const message = await db.message.findFirst({
    where: { id: messageId, conversation: { teamId } },
  });
  if (!message) return null;

  return db.message.update({
    where: { id: messageId },
    data: { isSent: true },
  });
}

export async function addNote(data: {
  conversationId: string;
  content: string;
  authorId: string;
}) {
  return db.note.create({
    data,
    include: { author: { select: { id: true, name: true, avatar: true } } },
  });
}

export async function getTeamTags(teamId: string) {
  return db.tag.findMany({ where: { teamId }, orderBy: { name: "asc" } });
}

export async function createTag(teamId: string, name: string, color?: string) {
  return db.tag.create({
    data: { teamId, name, color: color || "#6366f1" },
  });
}

export async function toggleConversationTag(conversationId: string, tagId: string) {
  const existing = await db.conversationTag.findUnique({
    where: { conversationId_tagId: { conversationId, tagId } },
  });
  if (existing) {
    await db.conversationTag.delete({
      where: { conversationId_tagId: { conversationId, tagId } },
    });
    return { added: false };
  }
  await db.conversationTag.create({ data: { conversationId, tagId } });
  return { added: true };
}

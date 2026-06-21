export interface FiverrConversation {
  id: string;
  username: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface FiverrMessage {
  id: string;
  content: string;
  isFromClient: boolean;
  createdAt: string;
  conversationId: string;
}

export interface SyncStatus {
  lastSyncAt: string | null;
  isSyncing: boolean;
  conversationCount: number;
  messageCount: number;
  error: string | null;
}

export interface ExtensionSettings {
  apiUrl: string;
  sessionToken: string | null;
  autoSync: boolean;
  syncIntervalMinutes: number;
  fiverrAccounts: FiverrAccount[];
}

export interface FiverrAccount {
  username: string;
  isConnected: boolean;
  lastSyncAt: string | null;
}

export type MessageType =
  | { type: "GET_STATUS" }
  | { type: "SYNC_NOW" }
  | { type: "SET_SETTINGS"; settings: Partial<ExtensionSettings> }
  | { type: "GET_SETTINGS" }
  | { type: "FIVERR_DETECTED"; username: string }
  | { type: "FIVERR_CONVERSATIONS"; conversations: FiverrConversation[] }
  | { type: "FIVERR_MESSAGES"; conversationId: string; messages: FiverrMessage[] }
  | { type: "SYNC_COMPLETE"; status: SyncStatus }
  | { type: "SYNC_ERROR"; error: string };

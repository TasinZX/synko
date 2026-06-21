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

export interface SyncStatus {
  lastSyncAt: string | null;
  isSyncing: boolean;
  conversationCount: number;
  messageCount: number;
  error: string | null;
}

export type MessageType =
  | { type: "GET_STATUS" }
  | { type: "SYNC_NOW" }
  | { type: "GET_SETTINGS" }
  | { type: "SET_SETTINGS"; settings: Partial<ExtensionSettings> }
  | { type: "FIVERR_DETECTED"; username: string }
  | { type: "FIVERR_USER_DETECTED"; username: string }
  | { type: "FIVERR_CONVERSATIONS"; conversations: any[] }
  | { type: "FIVERR_MESSAGES"; conversationId: string; messages: any[] }
  | { type: "REALTIME_MESSAGE"; message: any };

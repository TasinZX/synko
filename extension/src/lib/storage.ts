import type { ExtensionSettings, SyncStatus } from "../types";

const DEFAULT_SETTINGS: ExtensionSettings = {
  apiUrl: "",
  sessionToken: null,
  autoSync: true,
  syncIntervalMinutes: 5,
  fiverrAccounts: [],
};

const DEFAULT_STATUS: SyncStatus = {
  lastSyncAt: null,
  isSyncing: false,
  conversationCount: 0,
  messageCount: 0,
  error: null,
};

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...result.settings };
}

export async function saveSettings(settings: Partial<ExtensionSettings>): Promise<ExtensionSettings> {
  const current = await getSettings();
  const updated = { ...current, ...settings };
  await chrome.storage.local.set({ settings: updated });
  return updated;
}

export async function getSyncStatus(): Promise<SyncStatus> {
  const result = await chrome.storage.local.get("syncStatus");
  return { ...DEFAULT_STATUS, ...result.syncStatus };
}

export async function saveSyncStatus(status: Partial<SyncStatus>): Promise<SyncStatus> {
  const current = await getSyncStatus();
  const updated = { ...current, ...status };
  await chrome.storage.local.set({ syncStatus: updated });
  return updated;
}

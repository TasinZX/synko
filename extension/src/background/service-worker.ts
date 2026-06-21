// Background service worker — handles auto-sync, data storage, and dashboard communication

interface StoredData {
  conversations: any[];
  messagesByConv: Record<string, any[]>;
  detectedUsername: string | null;
  lastSyncAt: string | null;
  lastCaptureAt: string | null;
  lastSyncResult: any | null;       // { at, ok, created, updated, messagesAdded, error }
  syncLog: { t: number; m: string }[]; // backend-side activity log
}

interface Settings {
  apiUrl: string;
  sessionToken: string | null;
  autoSync: boolean;
  syncIntervalMinutes: number;
  // Master safety switch for sending approved replies back to Fiverr.
  // OFF by default — the extension will fill the reply box but NOT click send,
  // leaving the final send to the user. Turn ON to fully auto-send approved replies.
  autoDeliver: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  apiUrl: "",
  sessionToken: null,
  autoSync: true,
  syncIntervalMinutes: 2,
  autoDeliver: false,
};

const DEFAULT_DATA: StoredData = {
  conversations: [],
  messagesByConv: {},
  detectedUsername: null,
  lastSyncAt: null,
  lastCaptureAt: null,
  lastSyncResult: null,
  syncLog: [],
};

async function pushSyncLog(m: string) {
  const d = await getData();
  const syncLog = [...(d.syncLog || []), { t: Date.now(), m }].slice(-40);
  await saveData({ syncLog });
}

// === Settings helpers ===
async function getSettings(): Promise<Settings> {
  const r = await chrome.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...r.settings };
}

async function saveSettings(s: Partial<Settings>): Promise<Settings> {
  const cur = await getSettings();
  const upd = { ...cur, ...s };
  await chrome.storage.local.set({ settings: upd });
  return upd;
}

async function getData(): Promise<StoredData> {
  const r = await chrome.storage.local.get("fiverrData");
  return { ...DEFAULT_DATA, ...r.fiverrData };
}

async function saveData(d: Partial<StoredData>): Promise<StoredData> {
  const cur = await getData();
  const upd = { ...cur, ...d };
  await chrome.storage.local.set({ fiverrData: upd });
  return upd;
}

// === Alarm setup ===
async function setupAlarm() {
  const s = await getSettings();
  await chrome.alarms.clearAll();
  if (s.autoSync) {
    chrome.alarms.create("auto-sync", { periodInMinutes: s.syncIntervalMinutes });
  }
}

chrome.runtime.onInstalled.addListener(() => setupAlarm());
chrome.runtime.onStartup.addListener(() => setupAlarm());

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "auto-sync") {
    await captureFromFiverr();
    await syncToDashboard();
    await processOutbox();
  }
});

// === Capture data from content script ===
async function captureFromFiverr(): Promise<boolean> {
  try {
    const tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*", "https://fiverr.com/*"] });
    if (tabs.length === 0) {
      return false;
    }

    for (const tab of tabs) {
      if (!tab.id) continue;
      try {
        // REFRESH_NOW does an awaited fresh fetch of Fiverr's API, then returns the snapshot.
        const response = await chrome.tabs.sendMessage(tab.id, { type: "REFRESH_NOW" });
        if (response) {
          const data = await getData();

          // Merge conversations
          const convMap: Record<string, any> = {};
          for (const c of data.conversations) convMap[c.id] = c;
          if (response.conversations) {
            for (const c of response.conversations) convMap[c.id] = c;
          }

          // Merge messages
          const msgMap = { ...data.messagesByConv };
          if (response.messagesByConversation) {
            for (const [cid, msgs] of Object.entries(response.messagesByConversation)) {
              msgMap[cid] = msgs as any[];
            }
          }

          await saveData({
            conversations: Object.values(convMap),
            messagesByConv: msgMap,
            detectedUsername: response.detectedUsername || data.detectedUsername,
            lastCaptureAt: new Date().toISOString(),
          });

          return true;
        }
      } catch (e) {
        // Content script may not be loaded on this tab
      }
    }
    return false;
  } catch (e) {
    return false;
  }
}

// === Sync to dashboard ===
async function syncToDashboard(): Promise<{ ok: boolean; error?: string; created?: number; updated?: number; messagesAdded?: number }> {
  const settings = await getSettings();
  if (!settings.sessionToken) return { ok: false, error: "Not logged in" };

  const data = await getData();
  if (data.conversations.length === 0 && Object.keys(data.messagesByConv).length === 0) {
    return { ok: false, error: "No data to sync" };
  }

  // Flatten all messages
  const allMessages: any[] = [];
  for (const msgs of Object.values(data.messagesByConv)) {
    for (const m of msgs) allMessages.push(m);
  }

  try {
    const res = await fetch(`${settings.apiUrl}/api/extension/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${settings.sessionToken}`,
      },
      body: JSON.stringify({
        conversations: data.conversations,
        messages: allMessages,
        fiverrUsername: data.detectedUsername,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      const at = new Date().toISOString();
      await saveData({ lastSyncResult: { at, ok: false, error: `API ${res.status}: ${err}` } });
      await pushSyncLog(`Sync failed: API ${res.status}`);
      return { ok: false, error: `API ${res.status}: ${err}` };
    }

    const result = await res.json();
    const at = new Date().toISOString();
    await saveData({ lastSyncAt: at, lastSyncResult: { at, ok: true, ...result } });
    await pushSyncLog(
      `Synced → dashboard: +${result.created || 0} new, ${result.updated || 0} updated, +${result.messagesAdded || 0} messages`
    );

    // Notify content script that sync is complete
    try {
      const tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*"] });
      for (const tab of tabs) {
        if (tab.id) chrome.tabs.sendMessage(tab.id, { type: "SYNC_COMPLETE" }).catch(() => {});
      }
    } catch (e) {}

    return { ok: true, ...result };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Sync failed";
    await saveData({ lastSyncResult: { at: new Date().toISOString(), ok: false, error: msg } });
    await pushSyncLog(`Sync error: ${msg}`);
    return { ok: false, error: msg };
  }
}

// === Outbox delivery — send approved replies back to Fiverr ===
// Only messages the OWNER/MANAGER approved in the dashboard reach here.
// Returns a per-message result so the popup can show what happened.
async function processOutbox(): Promise<{ ok: boolean; error?: string; delivered?: number; filled?: number; results?: any[] }> {
  const settings = await getSettings();
  if (!settings.sessionToken) return { ok: false, error: "Not logged in" };

  // Find an open, logged-in Fiverr tab to deliver through.
  const tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*", "https://fiverr.com/*"] });
  if (tabs.length === 0) return { ok: false, error: "Open fiverr.com to deliver replies" };

  // Pull approved-but-unsent replies.
  let outbox: any[] = [];
  try {
    const res = await fetch(`${settings.apiUrl}/api/extension/outbox`, {
      headers: { "Authorization": `Bearer ${settings.sessionToken}` },
    });
    if (!res.ok) return { ok: false, error: `Outbox API ${res.status}` };
    outbox = await res.json();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Outbox fetch failed" };
  }

  if (outbox.length === 0) return { ok: true, delivered: 0, filled: 0, results: [] };

  const fiverrTab = tabs[0];
  const results: any[] = [];
  let delivered = 0;
  let filled = 0;

  for (const item of outbox) {
    if (!item.fiverrUsername) {
      results.push({ id: item.id, ok: false, reason: "No Fiverr username on conversation" });
      continue;
    }
    try {
      const resp = await chrome.tabs.sendMessage(fiverrTab.id!, {
        type: "DELIVER_MESSAGE",
        username: item.fiverrUsername,
        content: item.content,
        autoSend: settings.autoDeliver, // false => fill only, true => click send
      });

      if (resp && resp.ok && resp.sent) {
        // Fully sent — mark it sent in the dashboard.
        await fetch(`${settings.apiUrl}/api/extension/mark-sent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${settings.sessionToken}` },
          body: JSON.stringify({ messageId: item.id }),
        });
        delivered++;
        results.push({ id: item.id, ok: true, sent: true });
      } else if (resp && resp.ok && resp.filled) {
        // Filled into the box but not sent (autoDeliver off) — awaits user click.
        filled++;
        results.push({ id: item.id, ok: true, sent: false, filled: true });
      } else {
        results.push({ id: item.id, ok: false, reason: (resp && resp.error) || "Delivery failed" });
      }
    } catch (e) {
      results.push({ id: item.id, ok: false, reason: e instanceof Error ? e.message : "Tab message failed" });
    }
  }

  return { ok: true, delivered, filled, results };
}

// Reset & Resync (testing/debug): wipe the dashboard DB, clear all local state
// and mappings, reset the content script, then perform one clean full resync.
async function resetAndResync(): Promise<any> {
  const settings = await getSettings();
  if (!settings.sessionToken) return { ok: false, error: "Not logged in" };

  // 1. Wipe the dashboard database for this team.
  let wiped: any;
  try {
    const res = await fetch(`${settings.apiUrl}/api/extension/reset`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${settings.sessionToken}` },
    });
    if (!res.ok) return { ok: false, error: `Reset API ${res.status}` };
    wiped = await res.json();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Reset failed" };
  }

  // 2. Clear all local cached data + sync state/mappings.
  await chrome.storage.local.remove("fiverrData");
  if (syncDebounce) { clearTimeout(syncDebounce); syncDebounce = null; }
  await pushSyncLog(`Reset: cleared ${wiped.deletedConversations} conversations, ${wiped.deletedMessages} messages`);

  // 3. Reset the content script's in-memory mappings (seenStamp etc.).
  const tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*", "https://fiverr.com/*"] });
  let hadTab = false;
  for (const tab of tabs) {
    if (!tab.id) continue;
    try { await chrome.tabs.sendMessage(tab.id, { type: "RESET_STATE" }); hadTab = true; } catch {}
  }

  // 4. Fresh full capture + sync.
  if (hadTab) {
    await captureFromFiverr();
    const sync = await syncToDashboard();
    return { ok: true, wiped, resynced: true, sync };
  }
  return { ok: true, wiped, resynced: false, error: tabs.length ? "Fiverr tab not ready — refresh it" : "Open fiverr.com, then resync" };
}

// Debounced auto-sync: the content script pushes ~30 conversations in a burst;
// coalesce them into ONE sync ~4s after the last push instead of syncing per item.
let syncDebounce: ReturnType<typeof setTimeout> | null = null;
function scheduleSync() {
  if (syncDebounce) clearTimeout(syncDebounce);
  syncDebounce = setTimeout(async () => {
    syncDebounce = null;
    const s = await getSettings();
    if (s.autoSync && s.sessionToken) syncToDashboard().catch(() => {});
  }, 4000);
}

// === Message handler ===
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case "GET_SETTINGS":
        sendResponse(await getSettings());
        break;

      case "SAVE_SETTINGS":
        const updated = await saveSettings(message.settings);
        await setupAlarm();
        sendResponse(updated);
        break;

      case "LOGIN": {
        const settings = await getSettings();
        try {
          const res = await fetch(`${settings.apiUrl}/api/extension/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: message.email, password: message.password }),
          });
          const data = await res.json();
          if (!res.ok) {
            sendResponse({ ok: false, error: data.error || "Login failed" });
          } else {
            await saveSettings({ sessionToken: data.token });
            sendResponse({ ok: true, user: data.user, team: data.team });
          }
        } catch (e) {
          sendResponse({ ok: false, error: e instanceof Error ? e.message : "Network error" });
        }
        break;
      }

      case "LOGOUT":
        await saveSettings({ sessionToken: null });
        sendResponse({ ok: true });
        break;

      case "SYNC_NOW": {
        await captureFromFiverr();
        const result = await syncToDashboard();
        sendResponse(result);
        break;
      }

      case "PROCESS_OUTBOX": {
        const result = await processOutbox();
        sendResponse(result);
        break;
      }

      case "RESET_AND_RESYNC": {
        const result = await resetAndResync();
        sendResponse(result);
        break;
      }

      case "GET_OUTBOX": {
        const settings = await getSettings();
        if (!settings.sessionToken) { sendResponse({ ok: false, error: "Not logged in" }); break; }
        try {
          const res = await fetch(`${settings.apiUrl}/api/extension/outbox`, {
            headers: { "Authorization": `Bearer ${settings.sessionToken}` },
          });
          if (!res.ok) { sendResponse({ ok: false, error: `API ${res.status}` }); break; }
          sendResponse({ ok: true, outbox: await res.json() });
        } catch (e) {
          sendResponse({ ok: false, error: e instanceof Error ? e.message : "Failed" });
        }
        break;
      }

      case "GET_DATA":
        sendResponse(await getData());
        break;

      case "CAPTURE_NOW": {
        const ok = await captureFromFiverr();
        const data = await getData();
        sendResponse({ ok, data });
        break;
      }

      case "GET_DASHBOARD_CONVERSATIONS": {
        const settings = await getSettings();
        if (!settings.sessionToken) {
          sendResponse({ ok: false, error: "Not logged in" });
          break;
        }
        try {
          const res = await fetch(`${settings.apiUrl}/api/extension/conversations`, {
            headers: { "Authorization": `Bearer ${settings.sessionToken}` },
          });
          if (!res.ok) throw new Error(`${res.status}`);
          const convos = await res.json();
          sendResponse({ ok: true, conversations: convos });
        } catch (e) {
          sendResponse({ ok: false, error: e instanceof Error ? e.message : "Fetch failed" });
        }
        break;
      }

      // From content script
      case "FIVERR_USER_DETECTED": {
        await saveData({ detectedUsername: message.username });
        sendResponse({ ok: true });
        break;
      }

      case "FIVERR_CONVERSATIONS": {
        const data = await getData();
        const convMap: Record<string, any> = {};
        for (const c of data.conversations) convMap[c.id] = c;
        for (const c of message.conversations) convMap[c.id] = c;
        await saveData({
          conversations: Object.values(convMap),
          lastCaptureAt: new Date().toISOString(),
        });
        scheduleSync();
        sendResponse({ ok: true });
        break;
      }

      case "FIVERR_MESSAGES": {
        const data = await getData();
        const msgMap = { ...data.messagesByConv };
        msgMap[message.conversationId] = message.messages;
        await saveData({
          messagesByConv: msgMap,
          lastCaptureAt: new Date().toISOString(),
        });
        // Debounced — many per-conversation pushes coalesce into a single sync.
        scheduleSync();
        sendResponse({ ok: true });
        break;
      }

      default:
        sendResponse({ ok: true });
    }
  })();
  return true;
});


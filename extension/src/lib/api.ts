import { getSettings, saveSettings } from "./storage";

async function apiRequest(path: string, options: RequestInit = {}) {
  const settings = await getSettings();
  const url = `${settings.apiUrl}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (settings.sessionToken) {
    headers["Authorization"] = `Bearer ${settings.sessionToken}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`API ${res.status}: ${error}`);
  }

  return res.json();
}

export async function login(email: string, password: string) {
  const settings = await getSettings();
  const res = await fetch(`${settings.apiUrl}/api/extension/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Login failed");
  }

  await saveSettings({ sessionToken: data.token });
  return data;
}

export async function fetchConversations() {
  return apiRequest("/api/extension/conversations");
}

export async function syncToDashboard(data: {
  conversations: any[];
  messages: any[];
  activeConversationUser: string | null;
  fiverrUsername: string | null;
}) {
  return apiRequest("/api/extension/sync", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function testConnection(): Promise<{ ok: boolean; error?: string }> {
  try {
    await apiRequest("/api/extension/conversations");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Connection failed" };
  }
}

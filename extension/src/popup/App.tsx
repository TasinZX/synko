import React, { useEffect, useState, useCallback } from "react";

type Tab = "status" | "dashboard" | "fiverr" | "debug";

interface DashConvo {
  id: string;
  subject: string;
  fiverrUsername: string | null;
  status: string;
  updatedAt: string;
  messages: { content: string; createdAt: string }[];
  assignedTo: { name: string } | null;
}

function App() {
  const [tab, setTab] = useState<Tab>("status");
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fiverr data
  const [fiverrData, setFiverrData] = useState<any>(null);
  const [liveData, setLiveData] = useState<any>(null);

  // Dashboard data
  const [dashConvos, setDashConvos] = useState<DashConvo[]>([]);

  // Sync state
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [capturing, setCapturing] = useState(false);

  // Automation master switch
  const [autoSync, setAutoSync] = useState(true);

  // Delivery (approved replies → Fiverr)
  const [autoDeliver, setAutoDeliver] = useState(false);
  const [outbox, setOutbox] = useState<any[]>([]);
  const [delivering, setDelivering] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Connection
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    init();
  }, []);

  // Live refresh: while the popup is open, poll the content script + background
  // every 2s so the Status view reflects sync progress/logs in real time.
  useEffect(() => {
    if (!loggedIn) return;
    const id = setInterval(async () => {
      try {
        const data = await msg("GET_DATA");
        setFiverrData(data);
        await loadLiveData(true);
      } catch {}
    }, 2000);
    return () => clearInterval(id);
  }, [loggedIn]);

  async function init() {
    try {
      const settings = await msg("GET_SETTINGS");
      setApiUrl(settings.apiUrl);
      setAutoDeliver(!!settings.autoDeliver);
      setAutoSync(settings.autoSync !== false);
      if (settings.sessionToken) {
        setLoggedIn(true);
        loadDashboard();
        loadOutbox();
      }
      // Load stored Fiverr data
      const data = await msg("GET_DATA");
      setFiverrData(data);

      // Check if Fiverr is open
      checkFiverrConnection();
    } catch (e) {}
    setLoading(false);
  }

  async function loadOutbox() {
    try {
      const r = await msg("GET_OUTBOX");
      if (r.ok) setOutbox(r.outbox || []);
    } catch {}
  }

  async function toggleAutoDeliver() {
    const next = !autoDeliver;
    setAutoDeliver(next);
    await msg("SAVE_SETTINGS", { settings: { autoDeliver: next } });
  }

  async function toggleAutoSync() {
    const next = !autoSync;
    setAutoSync(next);
    await msg("SAVE_SETTINGS", { settings: { autoSync: next } });
    if (next) {
      // Turning it back on — kick an immediate sync so it catches up.
      setSuccess("Automatic sync ON");
      msg("SYNC_NOW").catch(() => {});
    } else {
      setSuccess("Automatic sync paused");
    }
    setTimeout(() => setSuccess(""), 4000);
  }

  async function handleDeliver() {
    setDelivering(true);
    setError("");
    try {
      const r = await msg("PROCESS_OUTBOX");
      if (!r.ok) {
        setError(r.error || "Delivery failed");
      } else {
        const parts = [];
        if (r.delivered) parts.push(`${r.delivered} sent`);
        if (r.filled) parts.push(`${r.filled} filled (click send on Fiverr)`);
        setSuccess(parts.length ? `Delivery: ${parts.join(", ")}` : "Nothing to deliver");
        setTimeout(() => setSuccess(""), 6000);
        loadOutbox();
        loadDashboard();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delivery failed");
    }
    setDelivering(false);
  }

  async function handleReset() {
    if (!window.confirm("Delete ALL synced conversations and messages from the dashboard, then do a fresh resync from Fiverr?\n\nThis only clears your dashboard's local data — nothing on Fiverr is touched.")) return;
    setResetting(true);
    setError("");
    setSuccess("");
    try {
      const r = await msg("RESET_AND_RESYNC");
      if (!r.ok) {
        setError(r.error || "Reset failed");
      } else {
        const w = r.wiped || {};
        setSuccess(
          `Cleared ${w.deletedConversations || 0} conversations, ${w.deletedMessages || 0} messages. ` +
          (r.resynced ? "Resyncing fresh from Fiverr…" : (r.error || ""))
        );
        setTimeout(() => setSuccess(""), 8000);
        const data = await msg("GET_DATA");
        setFiverrData(data);
        loadLiveData(true);
        loadDashboard();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reset failed");
    }
    setResetting(false);
  }

  async function msg(type: string, extra?: any) {
    return chrome.runtime.sendMessage({ type, ...extra });
  }

  async function checkFiverrConnection() {
    try {
      const tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*", "https://fiverr.com/*"] });
      setConnected(tabs.length > 0);
    } catch { setConnected(false); }
  }

  async function handleLogin() {
    setError("");
    try {
      await msg("SAVE_SETTINGS", { settings: { apiUrl } });
      const result = await msg("LOGIN", { email, password });
      if (!result.ok) throw new Error(result.error);
      setLoggedIn(true);
      setSuccess("Logged in successfully!");
      setTimeout(() => setSuccess(""), 3000);
      loadDashboard();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed");
    }
  }

  async function handleLogout() {
    await msg("LOGOUT");
    setLoggedIn(false);
    setDashConvos([]);
  }

  async function loadDashboard() {
    try {
      const result = await msg("GET_DASHBOARD_CONVERSATIONS");
      if (result.ok) setDashConvos(result.conversations || []);
    } catch (e) {}
  }

  async function handleCapture() {
    setCapturing(true);
    setError("");
    try {
      const result = await msg("CAPTURE_NOW");
      if (result.ok) {
        setFiverrData(result.data);
        setSuccess("Captured Fiverr data!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError("No Fiverr tabs open. Open fiverr.com/inbox first.");
      }
    } catch (e) {
      setError("Failed to capture. Make sure Fiverr is open.");
    }
    setCapturing(false);
  }

  async function handleSync() {
    setSyncing(true);
    setError("");
    setSyncResult(null);
    try {
      const result = await msg("SYNC_NOW");
      if (result.ok) {
        setSyncResult(result);
        setSuccess(`Synced! ${result.created || 0} new, ${result.messagesAdded || 0} messages`);
        setTimeout(() => setSuccess(""), 5000);
        loadDashboard();
        // Refresh stored data
        const data = await msg("GET_DATA");
        setFiverrData(data);
      } else {
        setError(result.error || "Sync failed");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sync failed");
    }
    setSyncing(false);
  }

  async function loadLiveData(silent?: boolean) {
    try {
      // Prefer any open Fiverr tab (not just the active one).
      let tabs = await chrome.tabs.query({ url: ["https://www.fiverr.com/*", "https://fiverr.com/*"] });
      if (!tabs.length) {
        const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (active?.url?.includes("fiverr.com")) tabs = [active];
      }
      setConnected(tabs.length > 0);
      if (tabs.length && tabs[0].id) {
        const response = await chrome.tabs.sendMessage(tabs[0].id, { type: "GET_CAPTURED_DATA" });
        if (response) setLiveData(response);
      } else if (!silent) {
        setError("Open fiverr.com first");
      }
    } catch {
      if (!silent) setError("Content script not ready — refresh the Fiverr page.");
    }
  }

  function timeAgo(d: string) {
    if (!d) return "";
    try {
      const ms = Date.now() - new Date(d).getTime();
      if (isNaN(ms) || ms < 0) return d;
      const m = Math.floor(ms / 60000);
      if (m < 1) return "now";
      if (m < 60) return `${m}m ago`;
      const h = Math.floor(m / 60);
      if (h < 24) return `${h}h ago`;
      return `${Math.floor(h / 24)}d ago`;
    } catch { return d; }
  }

  const statusColors: Record<string, string> = {
    NEW: "#3b82f6", ASSIGNED: "#f59e0b", PENDING: "#a855f7",
    APPROVED: "#22c55e", CLOSED: "#6b7280",
  };

  if (loading) {
    return <div style={S.container}><div style={S.center}><div style={S.spinner} /><p style={S.muted}>Loading...</p></div></div>;
  }

  if (!loggedIn) {
    return (
      <div style={S.container}>
        <div style={S.center}>
          <div style={S.logo}>S</div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 8 }}>Synko</h2>
          <p style={{ ...S.muted, marginBottom: 16 }}>Sign in to sync your Fiverr messages</p>
        </div>
        <label style={S.label}>Dashboard URL</label>
        <input value={apiUrl} onChange={e => setApiUrl(e.target.value)} style={S.input} />
        <label style={S.label}>Email</label>
        <input value={email} onChange={e => setEmail(e.target.value)} style={S.input} />
        <label style={S.label}>Password</label>
        <input value={password} onChange={e => setPassword(e.target.value)} type="password" style={S.input}
          onKeyDown={e => e.key === "Enter" && handleLogin()} />
        {error && <div style={S.errorBox}>{error}</div>}
        <button onClick={handleLogin} style={{ ...S.btnPrimary, width: "100%", marginTop: 14 }}>Sign In</button>
      </div>
    );
  }

  const convCount = fiverrData?.conversations?.length || 0;
  const msgCount = Object.values(fiverrData?.messagesByConv || {}).reduce((a: number, b: any) => a + (b?.length || 0), 0) as number;

  return (
    <div style={S.container}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={S.logoSm}>S</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1 }}>Synko</div>
            <div style={{ fontSize: 10, color: connected ? "#22c55e" : "#f59e0b", marginTop: 2 }}>
              {connected ? "● Fiverr connected" : "○ Fiverr not detected"}
            </div>
          </div>
        </div>
        <button onClick={handleLogout} style={S.btnIcon} title="Sign out">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
        </button>
      </div>

      {/* Status strip */}
      <div style={S.statusStrip}>
        <span>{convCount} conversations</span>
        <span>{msgCount} messages</span>
        <span>{fiverrData?.lastSyncAt ? `Synced ${timeAgo(fiverrData.lastSyncAt)}` : "Not synced"}</span>
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button onClick={handleCapture} disabled={capturing} style={{ ...S.btnOutline, flex: 1 }}>
          {capturing ? "Capturing..." : "Capture"}
        </button>
        <button onClick={handleSync} disabled={syncing} style={{ ...S.btnPrimary, flex: 1 }}>
          {syncing ? "Syncing..." : "Sync Now"}
        </button>
      </div>

      {/* Approved replies delivery */}
      <div style={S.deliverBox}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: outbox.length ? 8 : 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Approved replies</span>
            {outbox.length > 0 && <span style={{ ...S.badge, background: "#3b82f6" }}>{outbox.length}</span>}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 11, color: "#94a3b8" }}>
            <input type="checkbox" checked={autoDeliver} onChange={toggleAutoDeliver} style={{ accentColor: "#10b981" }} />
            Auto-send
          </label>
        </div>
        {outbox.length > 0 && (
          <>
            <div style={{ maxHeight: 90, overflowY: "auto", marginBottom: 8 }}>
              {outbox.map((o: any, i: number) => (
                <div key={o.id || i} style={{ fontSize: 11, padding: "4px 6px", background: "#0f172a", borderRadius: 4, marginBottom: 3 }}>
                  <b style={{ color: "#60a5fa" }}>→ {o.fiverrUsername || "?"}</b>
                  <span style={{ color: "#cbd5e1" }}> {o.content?.slice(0, 60)}{o.content?.length > 60 ? "…" : ""}</span>
                </div>
              ))}
            </div>
            <button onClick={handleDeliver} disabled={delivering} style={{ ...S.btnPrimary, width: "100%", background: autoDeliver ? "linear-gradient(135deg,#10b981,#059669)" : "linear-gradient(135deg,#3b82f6,#2563eb)" }}>
              {delivering ? "Delivering…" : autoDeliver ? `Send ${outbox.length} approved to Fiverr` : `Fill ${outbox.length} into Fiverr box`}
            </button>
            <div style={{ fontSize: 10, color: "#64748b", marginTop: 5, lineHeight: 1.4 }}>
              {autoDeliver
                ? "Auto-send ON: messages are typed and sent automatically on the open conversation."
                : "Auto-send OFF (safe): messages are typed into the Fiverr box — you click send yourself."}
            </div>
          </>
        )}
      </div>

      {/* Notifications */}
      {error && <div style={S.errorBox}>{error}</div>}
      {success && <div style={S.successBox}>{success}</div>}

      {/* Tabs */}
      <div style={S.tabBar}>
        {(["status", "fiverr", "dashboard", "debug"] as Tab[]).map(t => (
          <button key={t} onClick={() => {
            setTab(t);
            if (t === "status") loadLiveData(true);
            if (t === "dashboard") loadDashboard();
            if (t === "debug") { loadLiveData(); checkFiverrConnection(); }
          }} style={{ ...S.tabBtn, ...(tab === t ? S.tabActive : {}) }}>
            {t === "status" ? "Status" : t === "fiverr" ? "Inbox" : t === "dashboard" ? "Dashboard" : "Debug"}
          </button>
        ))}
      </div>

      {/* Status Tab — the at-a-glance pipeline health view */}
      {tab === "status" && (() => {
        const ph = liveData?.phase || "idle";
        const prog = liveData?.progress || { done: 0, total: 0 };
        const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
        const lastSync = fiverrData?.lastSyncAt || liveData?.lastSyncAt;
        const sr = fiverrData?.lastSyncResult;
        const fiverrErr = liveData?.lastError;
        // Merge content-script logs + backend sync logs into one timeline.
        const merged = [
          ...((liveData?.logs || []).map((l: any) => ({ ...l, src: "Fiverr" }))),
          ...((fiverrData?.syncLog || []).map((l: any) => ({ ...l, src: "Backend" }))),
        ].sort((a, b) => b.t - a.t).slice(0, 30);
        const phaseColor = !autoSync ? "#94a3b8" : ph === "error" ? "#ef4444" : ph === "fetching" ? "#f59e0b" : ph === "done" ? "#22c55e" : "#64748b";
        const phaseLabel = !autoSync ? "Automation paused" : ph === "fetching" ? "Syncing from Fiverr…" : ph === "done" ? "Up to date" : ph === "error" ? "Error" : "Idle";

        return (
          <div style={S.scroll}>
            {/* Connection row */}
            <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
              <div style={{ ...S.statusPill, borderColor: connected ? "#16a34a" : "#7f1d1d" }}>
                <span style={{ ...S.dot, background: connected ? "#22c55e" : "#ef4444" }} />
                Fiverr {connected ? "connected" : "not open"}
              </div>
              <div style={{ ...S.statusPill, borderColor: loggedIn ? "#16a34a" : "#7f1d1d" }}>
                <span style={{ ...S.dot, background: loggedIn ? "#22c55e" : "#ef4444" }} />
                Dashboard {loggedIn ? "linked" : "off"}
              </div>
            </div>

            {/* Automation master switch */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "10px 12px", borderRadius: 8, marginBottom: 8,
              background: autoSync ? "#0f2a1f" : "#1e293b",
              border: `1px solid ${autoSync ? "#16a34a" : "#334155"}`,
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: autoSync ? "#34d399" : "#94a3b8" }}>
                  Automatic sync {autoSync ? "ON" : "OFF"}
                </div>
                <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                  {autoSync ? "Watching Fiverr & syncing automatically" : "Paused — use Sync Now to sync manually"}
                </div>
              </div>
              {/* Toggle switch */}
              <button onClick={toggleAutoSync} aria-label="Toggle automatic sync" style={{
                width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", position: "relative",
                background: autoSync ? "#10b981" : "#475569", transition: "background .2s", flexShrink: 0,
              }}>
                <span style={{
                  position: "absolute", top: 2, left: autoSync ? 22 : 2, width: 20, height: 20,
                  borderRadius: "50%", background: "#fff", transition: "left .2s",
                }} />
              </button>
            </div>

            {/* Sync phase + progress */}
            <div style={S.deliverBox}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: phaseColor }}>{phaseLabel}</span>
                <span style={{ fontSize: 10, color: "#64748b" }}>
                  {lastSync ? `synced ${timeAgo(lastSync)}` : "never synced"}
                </span>
              </div>
              {ph === "fetching" && prog.total > 0 && (
                <>
                  <div style={{ height: 6, background: "#0f172a", borderRadius: 4, overflow: "hidden", marginBottom: 4 }}>
                    <div style={{ width: pct + "%", height: "100%", background: "linear-gradient(90deg,#10b981,#059669)", transition: "width .3s" }} />
                  </div>
                  <div style={{ fontSize: 10, color: "#94a3b8" }}>Fetching threads {prog.done}/{prog.total}</div>
                </>
              )}
              <div style={S.statsRow}>
                <div style={S.stat}><span style={S.statNum}>{convCount}</span><span style={S.statLabel}>Convos</span></div>
                <div style={S.stat}><span style={S.statNum}>{msgCount}</span><span style={S.statLabel}>Messages</span></div>
                <div style={S.stat}><span style={S.statNum}>{sr?.messagesAdded ?? 0}</span><span style={S.statLabel}>Last +msgs</span></div>
              </div>
              {(fiverrErr || (sr && !sr.ok)) && (
                <div style={{ ...S.errorBox, marginTop: 8, marginBottom: 0 }}>
                  {fiverrErr || sr?.error}
                </div>
              )}
            </div>

            {/* Activity log: Fiverr → Backend pipeline */}
            <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", margin: "4px 0 6px" }}>Activity log</div>
            <div style={{ maxHeight: 200, overflowY: "auto", fontFamily: "monospace", fontSize: 10 }}>
              {merged.length === 0 ? (
                <div style={{ color: "#64748b", padding: 8 }}>No activity yet. Open your Fiverr inbox to start syncing.</div>
              ) : merged.map((l: any, i: number) => (
                <div key={i} style={{ padding: "3px 6px", marginBottom: 2, background: "#1e293b", borderRadius: 3, lineHeight: 1.4 }}>
                  <span style={{ color: "#475569" }}>{new Date(l.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>{" "}
                  <span style={{ color: l.src === "Backend" ? "#a855f7" : "#3b82f6" }}>[{l.src}]</span>{" "}
                  <span style={{ color: "#cbd5e1" }}>{l.m}</span>
                </div>
              ))}
            </div>

            {/* Reset & Resync (testing/debug) */}
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #334155" }}>
              <button onClick={handleReset} disabled={resetting}
                style={{
                  width: "100%", padding: "9px 12px", borderRadius: 7, cursor: "pointer",
                  border: "1px solid #7f1d1d", background: "#1e1314", color: "#fca5a5",
                  fontSize: 12, fontWeight: 600,
                }}>
                {resetting ? "Resetting & resyncing…" : "Reset & Resync (clear all + fresh sync)"}
              </button>
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 5, lineHeight: 1.4 }}>
                Deletes all synced conversations/messages from the dashboard and pulls a clean copy from Fiverr. Nothing on Fiverr is changed.
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fiverr Tab */}
      {tab === "fiverr" && (
        <div style={S.scroll}>
          {convCount === 0 ? (
            <div style={S.empty}>
              <p style={{ fontSize: 13, marginBottom: 8 }}>No Fiverr data captured yet</p>
              <p style={{ fontSize: 11 }}>1. Open <b>fiverr.com/inbox</b> in a tab</p>
              <p style={{ fontSize: 11 }}>2. Browse your conversations</p>
              <p style={{ fontSize: 11 }}>3. Click <b>Capture</b> above</p>
            </div>
          ) : (
            <>
              {fiverrData.detectedUsername && (
                <div style={{ fontSize: 11, color: "#22c55e", marginBottom: 8 }}>
                  Logged in as <b>{fiverrData.detectedUsername}</b>
                </div>
              )}
              {fiverrData.conversations.map((c: any, i: number) => (
                <div key={c.id || i} style={S.card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{c.displayName || c.username}</span>
                        {c.unreadCount > 0 && <span style={{ ...S.badge, background: "#ef4444" }}>{c.unreadCount}</span>}
                      </div>
                      {c.lastMessage && (
                        <div style={S.preview}>{c.lastMessage}</div>
                      )}
                    </div>
                    {c.lastMessageAt && <span style={S.time}>{timeAgo(c.lastMessageAt)}</span>}
                  </div>
                </div>
              ))}

              {/* Show messages if any */}
              {Object.keys(fiverrData.messagesByConv || {}).length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>
                    Captured Messages
                  </div>
                  {Object.entries(fiverrData.messagesByConv || {}).map(([cid, msgs]: [string, any]) => (
                    <div key={cid}>
                      <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3 }}>Conv: {cid}</div>
                      {msgs.slice(-5).map((m: any, i: number) => (
                        <div key={i} style={{
                          padding: "6px 8px", marginBottom: 3, borderRadius: 5, fontSize: 12,
                          background: m.isFromClient ? "#1e293b" : "#0f2a1f",
                          borderLeft: `3px solid ${m.isFromClient ? "#3b82f6" : "#10b981"}`,
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                            <span style={{ fontSize: 10, fontWeight: 600, color: m.isFromClient ? "#60a5fa" : "#34d399" }}>
                              {m.sender}
                            </span>
                            {m.createdAt && <span style={{ fontSize: 9, color: "#64748b" }}>{m.createdAt}</span>}
                          </div>
                          <div style={{ color: "#e2e8f0", lineHeight: 1.3, wordBreak: "break-word" }}>
                            {m.content?.substring(0, 120)}{m.content?.length > 120 ? "..." : ""}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Dashboard Tab */}
      {tab === "dashboard" && (
        <div style={S.scroll}>
          <button onClick={loadDashboard} style={{ ...S.btnOutline, width: "100%", marginBottom: 8 }}>
            Refresh Dashboard
          </button>
          <button onClick={() => chrome.tabs.create({ url: apiUrl + "/dashboard/inbox" })}
            style={{ ...S.btnOutline, width: "100%", marginBottom: 10 }}>
            Open Full Dashboard
          </button>
          {dashConvos.length === 0 ? (
            <div style={S.empty}>No conversations in dashboard yet. Capture and sync Fiverr data first.</div>
          ) : dashConvos.map(conv => (
            <div key={conv.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                    <span style={{ ...S.badge, background: statusColors[conv.status] || "#6b7280" }}>{conv.status}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{conv.fiverrUsername || "Unknown"}</span>
                  </div>
                  <div style={{ fontSize: 11, color: "#cbd5e1" }}>{conv.subject}</div>
                  {conv.messages[0] && <div style={S.preview}>{conv.messages[0].content}</div>}
                  {conv.assignedTo && (
                    <div style={{ fontSize: 10, color: "#a855f7", marginTop: 3 }}>Assigned to {conv.assignedTo.name}</div>
                  )}
                </div>
                <span style={S.time}>{timeAgo(conv.updatedAt)}</span>
              </div>
            </div>
          ))}
          <div style={S.footer}>{dashConvos.length} conversations</div>
        </div>
      )}

      {/* Debug Tab */}
      {tab === "debug" && (
        <div style={S.scroll}>
          <button onClick={loadLiveData} style={{ ...S.btnOutline, width: "100%", marginBottom: 8 }}>
            Refresh Live Data
          </button>
          <div style={{ fontFamily: "monospace", fontSize: 10 }}>
            <div style={{ color: "#94a3b8", marginBottom: 6, lineHeight: 1.6 }}>
              Connected: {String(connected)}<br />
              User: {fiverrData?.detectedUsername || "?"}<br />
              Stored convos: {convCount}<br />
              Stored msgs: {msgCount}<br />
              Last capture: {fiverrData?.lastCaptureAt || "never"}<br />
              Last sync: {fiverrData?.lastSyncAt || "never"}
            </div>

            {liveData && (
              <>
                <div style={{ fontWeight: 700, color: "#f59e0b", marginBottom: 4, fontSize: 11 }}>
                  Live from Fiverr (via Fiverr API):
                </div>
                <div style={{ color: "#94a3b8", marginBottom: 6, lineHeight: 1.6 }}>
                  Page: {liveData.url}<br />
                  User: {liveData.detectedUsername || "?"}<br />
                  Conversations: {liveData.conversations?.length || 0}<br />
                  Messages: {liveData.messages?.length || 0}<br />
                  Syncing: {String(liveData.debug?.syncing)}<br />
                  Last fetch: {liveData.debug?.lastSyncAt || "never"}<br />
                  {liveData.debug?.lastError && (
                    <span style={{ color: "#ef4444" }}>Error: {liveData.debug.lastError}</span>
                  )}
                </div>

                {liveData.conversations?.length > 0 && (
                  <>
                    <div style={{ fontWeight: 700, color: "#22c55e", marginBottom: 4, fontSize: 11 }}>
                      Conversations (with message counts):
                    </div>
                    <div style={{ maxHeight: 220, overflow: "auto", marginBottom: 8 }}>
                      {liveData.conversations.map((c: any, i: number) => {
                        const mc = (liveData.messagesByConversation?.[c.id] || []).length;
                        return (
                          <div key={i} style={{ padding: "3px 5px", marginBottom: 2, background: "#1e293b", borderRadius: 3, fontSize: 9 }}>
                            <b style={{ color: "#10b981" }}>{c.username}</b>
                            {c.unreadCount > 0 ? ` (${c.unreadCount} unread)` : ""}
                            {" · "}<span style={{ color: mc > 0 ? "#22c55e" : "#ef4444" }}>{mc} msgs</span>
                            {c.lastMessage ? ` — ${c.lastMessage.slice(0, 40)}` : ""}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// === Styles ===
const S: Record<string, React.CSSProperties> = {
  container: {
    width: 380, minHeight: 480, padding: 14,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    background: "#0f172a", color: "#e2e8f0", boxSizing: "border-box",
    display: "flex", flexDirection: "column",
  },
  center: { display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" },
  logo: {
    width: 48, height: 48, borderRadius: 14,
    background: "linear-gradient(135deg, #10b981, #059669)",
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    fontSize: 24, fontWeight: "bold", color: "#fff",
  },
  logoSm: {
    width: 30, height: 30, borderRadius: 8,
    background: "linear-gradient(135deg, #10b981, #059669)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 15, fontWeight: "bold", color: "#fff", flexShrink: 0,
  },
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8,
  },
  statusStrip: {
    display: "flex", justifyContent: "space-between", fontSize: 10, color: "#64748b",
    padding: "5px 8px", background: "#1e293b", borderRadius: 6, marginBottom: 8,
    border: "1px solid #334155",
  },
  deliverBox: {
    padding: "8px 10px", background: "#1e293b", borderRadius: 7,
    border: "1px solid #334155", marginBottom: 8,
  },
  statusPill: {
    flex: 1, display: "flex", alignItems: "center", gap: 6, justifyContent: "center",
    fontSize: 11, color: "#cbd5e1", padding: "6px 8px", borderRadius: 6,
    background: "#1e293b", border: "1px solid #334155",
  },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  label: { fontSize: 12, color: "#94a3b8", display: "block", marginBottom: 3, marginTop: 10 },
  input: {
    width: "100%", padding: "9px 10px", borderRadius: 6,
    border: "1px solid #334155", background: "#1e293b", color: "#e2e8f0",
    fontSize: 13, outline: "none", boxSizing: "border-box",
  },
  btnPrimary: {
    padding: "9px 14px", borderRadius: 7, border: "none",
    background: "linear-gradient(135deg, #10b981, #059669)",
    color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer",
  },
  btnOutline: {
    padding: "8px 10px", borderRadius: 6, border: "1px solid #334155",
    background: "transparent", color: "#94a3b8", fontSize: 11, cursor: "pointer",
  },
  btnIcon: {
    background: "none", border: "1px solid #334155", borderRadius: 6,
    color: "#94a3b8", padding: "5px 7px", cursor: "pointer", display: "flex",
    alignItems: "center",
  },
  tabBar: {
    display: "flex", gap: 2, marginBottom: 8, background: "#1e293b",
    borderRadius: 7, padding: 2,
  },
  tabBtn: {
    flex: 1, padding: "7px 0", borderRadius: 5, border: "none",
    fontSize: 11, fontWeight: 600, cursor: "pointer", textAlign: "center",
    background: "transparent", color: "#64748b",
  },
  tabActive: { background: "#334155", color: "#e2e8f0" },
  scroll: { flex: 1, overflowY: "auto", maxHeight: 320 },
  card: {
    background: "#1e293b", borderRadius: 7, padding: "9px 11px",
    border: "1px solid #334155", marginBottom: 5, cursor: "default",
  },
  badge: {
    fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 4,
    color: "#fff", textTransform: "uppercase" as const, letterSpacing: 0.4, flexShrink: 0,
  },
  preview: {
    fontSize: 11, color: "#64748b", overflow: "hidden",
    textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2,
  },
  time: { fontSize: 10, color: "#475569", marginLeft: 8, flexShrink: 0, whiteSpace: "nowrap" },
  empty: {
    textAlign: "center", padding: "24px 12px", color: "#64748b", fontSize: 12, lineHeight: 1.7,
  },
  footer: { textAlign: "center", fontSize: 10, color: "#475569", marginTop: 6 },
  errorBox: {
    fontSize: 11, padding: "7px 10px", borderRadius: 6,
    background: "#7f1d1d", color: "#fca5a5", marginBottom: 6,
  },
  successBox: {
    fontSize: 11, padding: "7px 10px", borderRadius: 6,
    background: "#052e16", color: "#86efac", marginBottom: 6,
  },
  muted: { fontSize: 12, color: "#94a3b8" },
  spinner: {
    width: 28, height: 28, border: "3px solid #334155",
    borderTopColor: "#10b981", borderRadius: "50%",
    marginBottom: 10,
  },
};

export default App;

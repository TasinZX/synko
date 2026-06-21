"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Download, RefreshCw, CheckCircle2, AlertTriangle, XCircle, Clock,
  Puzzle, Zap, MessageSquare, ChevronDown, Loader2, Link2,
} from "lucide-react";
import { EXTENSION_DOWNLOAD_URL, EXTENSION_INSTALL_STEPS } from "@/lib/extension";
import { cn } from "@/lib/utils";

interface Status {
  version: string;
  connected: boolean;
  health: "connected" | "idle" | "stale" | "disconnected";
  lastSync: string | null;
  accounts: { id: string; fiverrUsername: string; isConnected: boolean; lastSyncAt: string | null }[];
  messagesSynced: number;
}

const HEALTH: Record<Status["health"], { label: string; color: string; bg: string; border: string; icon: React.ElementType; desc: string }> = {
  connected: { label: "Connected", color: "text-[#30a46c]", bg: "bg-[#30a46c]/10", border: "border-[#30a46c]/30", icon: CheckCircle2, desc: "Your extension is active and syncing in real time." },
  idle: { label: "Idle", color: "text-[#5e6ad2]", bg: "bg-[#5e6ad2]/10", border: "border-[#5e6ad2]/30", icon: Clock, desc: "Connected, but no recent sync. Open Fiverr to resume syncing." },
  stale: { label: "Needs attention", color: "text-[#f59e0b]", bg: "bg-[#f59e0b]/10", border: "border-[#f59e0b]/30", icon: AlertTriangle, desc: "Haven't synced in a while. Reconnect or open your Fiverr inbox." },
  disconnected: { label: "Not connected", color: "text-[#e5484d]", bg: "bg-[#e5484d]/10", border: "border-[#e5484d]/30", icon: XCircle, desc: "Install the extension and sign in to start syncing." },
};

const TROUBLESHOOTING = [
  { q: "The extension isn't connecting", a: "Make sure you've signed in to the extension with this same Synko account, and that you have a Fiverr tab open. Then click Reconnect above." },
  { q: "Messages aren't syncing", a: "Open your Fiverr inbox (fiverr.com) in a tab and keep it open. The extension syncs while that tab is active. Check the extension popup for errors." },
  { q: "I don't see the extension icon", a: "Open chrome://extensions, confirm Synko is enabled, then click the puzzle icon in Chrome's toolbar and pin Synko." },
  { q: "How do I update the extension?", a: "Download the latest version below, remove the old one from chrome://extensions, and load the new unzipped folder." },
];

function timeAgo(d: string | null) {
  if (!d) return "never";
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function ExtensionPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [checking, setChecking] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const load = useCallback(async (manual = false) => {
    if (manual) setChecking(true);
    try {
      const res = await fetch("/api/extension/status");
      if (res.ok) setStatus(await res.json());
    } catch {}
    if (manual) setTimeout(() => setChecking(false), 500);
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(), 8000);
    return () => clearInterval(interval);
  }, [load]);

  const h = status ? HEALTH[status.health] : HEALTH.disconnected;

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Browser Extension</h1>
        <p className="text-sm text-[#7a7d85] mt-1">The Synko extension syncs your Fiverr conversations into your team inbox.</p>
      </div>

      {/* Connection status hero */}
      <div className={cn("rounded-xl border p-5", h.border, h.bg)}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl shrink-0", h.bg)}>
              {status ? <h.icon className={cn("h-5 w-5", h.color)} /> : <Loader2 className="h-5 w-5 animate-spin text-[#7a7d85]" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={cn("text-[16px] font-semibold", h.color)}>{status ? h.label : "Checking…"}</h2>
                {status?.health === "connected" && <span className="w-1.5 h-1.5 rounded-full bg-[#30a46c] animate-pulse" />}
              </div>
              <p className="text-[13px] text-[#7a7d85] mt-0.5 max-w-md">{h.desc}</p>
            </div>
          </div>
          <button onClick={() => load(true)} disabled={checking}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[13px] font-medium bg-white/[0.06] border border-white/[0.08] text-[#e8e8e8] hover:bg-white/[0.1] transition-colors cursor-pointer disabled:opacity-50 shrink-0">
            <RefreshCw className={cn("h-3.5 w-3.5", checking && "animate-spin")} /> Reconnect
          </button>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Version", value: status ? `v${status.version}` : "—", icon: Puzzle, color: "text-[#5e6ad2]" },
          { label: "Last sync", value: status ? timeAgo(status.lastSync) : "—", icon: RefreshCw, color: "text-[#30a46c]" },
          { label: "Messages synced", value: status ? status.messagesSynced.toLocaleString() : "—", icon: MessageSquare, color: "text-[#f59e0b]" },
          { label: "Sync health", value: status ? h.label : "—", icon: Zap, color: h.color },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-white/[0.06] bg-[#111214] px-4 py-3.5">
            <div className="flex items-center gap-1.5 mb-1.5">
              <s.icon className={cn("h-3.5 w-3.5", s.color)} />
              <span className="text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold">{s.label}</span>
            </div>
            <p className="text-[18px] font-bold text-white leading-none">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Download + install */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] p-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5e6ad2]/10 shrink-0">
              <Download className="h-5 w-5 text-[#5e6ad2]" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-white">Download the extension</h3>
              <p className="text-[13px] text-[#7a7d85]">Synko v{status?.version || "5.0.0"} for Chrome · install manually</p>
            </div>
          </div>
          <a href={EXTENSION_DOWNLOAD_URL} download
            className="inline-flex items-center gap-2 px-4 h-9 rounded-lg bg-[#5e6ad2] text-white text-[13px] font-medium hover:bg-[#4f5bc4] transition-colors">
            <Download className="h-4 w-4" /> Download
          </a>
        </div>
        <div className="mt-4 pt-4 border-t border-white/[0.06]">
          <p className="text-[11px] text-[#4e5158] uppercase tracking-wider font-semibold mb-2">Install guide</p>
          <ol className="space-y-1.5">
            {EXTENSION_INSTALL_STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-2.5 text-[13px] text-[#e8e8e8]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/[0.06] text-[11px] font-semibold text-[#7a7d85] shrink-0">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Connected Fiverr accounts */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
          <h3 className="text-[15px] font-semibold text-white">Synced Fiverr accounts</h3>
          <a href="/dashboard/accounts" className="text-[12px] text-[#5e6ad2] hover:underline">Manage</a>
        </div>
        {!status?.accounts.length ? (
          <div className="px-5 py-8 text-center">
            <Link2 className="h-5 w-5 text-[#4e5158] mx-auto mb-2" />
            <p className="text-[13px] text-[#7a7d85]">No Fiverr accounts linked yet.</p>
            <a href="/dashboard/accounts" className="text-[12px] text-[#5e6ad2] hover:underline">Link an account →</a>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {status.accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#1dbf73]/10 flex items-center justify-center text-[#1dbf73] font-bold text-xs">F</div>
                  <div>
                    <p className="text-[13px] font-medium text-white">{a.fiverrUsername}</p>
                    <p className="text-[11px] text-[#4e5158]">Last synced {timeAgo(a.lastSyncAt)}</p>
                  </div>
                </div>
                <span className={cn("flex items-center gap-1.5 text-[12px] font-medium", a.isConnected ? "text-[#30a46c]" : "text-[#4e5158]")}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", a.isConnected ? "bg-[#30a46c]" : "bg-[#4e5158]")} />
                  {a.isConnected ? "Connected" : "Idle"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Troubleshooting */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
        <div className="px-5 py-3 border-b border-white/[0.06]">
          <h3 className="text-[15px] font-semibold text-white">Troubleshooting</h3>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {TROUBLESHOOTING.map((t, i) => (
            <div key={t.q}>
              <button onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex items-center justify-between w-full px-5 py-3 text-left cursor-pointer hover:bg-white/[0.02] transition-colors">
                <span className="text-[13px] font-medium text-[#e8e8e8]">{t.q}</span>
                <ChevronDown className={cn("h-4 w-4 text-[#4e5158] transition-transform shrink-0", openFaq === i && "rotate-180")} />
              </button>
              {openFaq === i && <p className="px-5 pb-3.5 text-[13px] text-[#7a7d85] leading-relaxed">{t.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

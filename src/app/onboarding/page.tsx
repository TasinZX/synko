"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Download, Check, Loader2, ArrowRight, RefreshCw, Puzzle, Link2, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EXTENSION_DOWNLOAD_URL, EXTENSION_INSTALL_STEPS } from "@/lib/extension";

export default function OnboardingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [connected, setConnected] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");

  const checkStatus = useCallback(async (showSpinner = false) => {
    if (showSpinner) setChecking(true);
    try {
      const res = await fetch("/api/onboarding");
      if (res.ok) {
        const data = await res.json();
        if (data.onboarded) { router.replace("/dashboard"); return; }
        setConnected(data.extensionConnected);
      } else {
        router.replace("/login");
        return;
      }
    } catch {}
    if (showSpinner) setChecking(false);
  }, [router]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((u) => { if (u) { setName(u.name?.split(" ")[0] || ""); setReady(true); } else router.replace("/login"); })
      .catch(() => router.replace("/login"));
  }, [router]);

  // Poll for the extension connecting while the user sets it up.
  useEffect(() => {
    checkStatus();
    const id = setInterval(() => checkStatus(), 4000);
    return () => clearInterval(id);
  }, [checkStatus]);

  async function finish() {
    setFinishing(true);
    try {
      await fetch("/api/onboarding", { method: "POST" });
      router.replace("/dashboard");
    } catch { setFinishing(false); }
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090a]">
        <Loader2 className="h-6 w-6 animate-spin text-[#5e6ad2]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08090a] text-[#e8e8e8]">
      <div className="mx-auto max-w-2xl px-6 py-12">
        {/* Brand */}
        <div className="flex items-center gap-2 mb-10">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5e6ad2] text-white font-bold text-xs">S</div>
          <span className="text-[15px] font-semibold text-white tracking-tight">Synko</span>
        </div>

        <h1 className="text-2xl font-bold text-white tracking-[-0.02em]">
          {name ? `Welcome, ${name} — ` : ""}one quick step
        </h1>
        <p className="text-sm text-[#7a7d85] mt-1.5 max-w-lg">
          Synko syncs your Fiverr conversations through our browser extension. Install it and connect
          your account to unlock your team inbox.
        </p>

        {/* Step 1 — install */}
        <div className="mt-8 rounded-xl border border-white/[0.06] bg-[#111214] p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5e6ad2]/10 shrink-0">
              <Puzzle className="h-4 w-4 text-[#5e6ad2]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold text-white">1. Download &amp; install the extension</h3>
              <p className="text-[13px] text-[#7a7d85] mt-0.5">Download the Synko extension and load it into Chrome so it can sync your Fiverr inbox.</p>
              <a href={EXTENSION_DOWNLOAD_URL} download
                className="inline-flex items-center gap-2 mt-3 px-3.5 h-9 rounded-lg bg-[#5e6ad2] text-white text-[13px] font-medium hover:bg-[#4f5bc4] transition-colors">
                <Download className="h-4 w-4" /> Download extension
              </a>
              <ol className="mt-3 space-y-1 text-[12px] text-[#7a7d85] list-decimal list-inside">
                {EXTENSION_INSTALL_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Step 2 — connect */}
        <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#111214] p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#a855f7]/10 shrink-0">
              <Link2 className="h-4 w-4 text-[#a855f7]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold text-white">2. Sign in through the extension</h3>
              <p className="text-[13px] text-[#7a7d85] mt-0.5">
                Open the Synko extension, sign in with this same account, then keep your Fiverr inbox tab open.
              </p>
            </div>
          </div>
        </div>

        {/* Step 3 — verify */}
        <div className={cn("mt-3 rounded-xl border p-5 transition-colors", connected ? "border-[#30a46c]/30 bg-[#30a46c]/[0.04]" : "border-white/[0.06] bg-[#111214]")}>
          <div className="flex items-start gap-3">
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg shrink-0", connected ? "bg-[#30a46c]/15" : "bg-white/[0.04]")}>
              {connected ? <ShieldCheck className="h-4 w-4 text-[#30a46c]" /> : <RefreshCw className="h-4 w-4 text-[#7a7d85]" />}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold text-white">3. Verify connection</h3>
              {connected ? (
                <p className="text-[13px] text-[#30a46c] mt-0.5 flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5" /> Extension connected — you&apos;re all set.
                </p>
              ) : (
                <>
                  <p className="text-[13px] text-[#7a7d85] mt-0.5">
                    We&apos;ll detect your extension automatically. You can also check now.
                  </p>
                  <button onClick={() => checkStatus(true)} disabled={checking}
                    className="inline-flex items-center gap-2 mt-3 px-3.5 h-9 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[13px] font-medium text-[#e8e8e8] hover:bg-white/[0.08] transition-colors disabled:opacity-50">
                    {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Check connection
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Continue */}
        <div className="mt-8 flex items-center justify-between gap-4">
          <button onClick={finish} disabled={finishing}
            className="text-[13px] text-[#4e5158] hover:text-[#7a7d85] transition-colors disabled:opacity-50">
            I&apos;ve installed it — continue
          </button>
          <button onClick={finish} disabled={!connected || finishing}
            className={cn(
              "inline-flex items-center gap-2 px-5 h-10 rounded-lg text-sm font-medium transition-colors",
              connected ? "bg-[#5e6ad2] text-white hover:bg-[#4f5bc4]" : "bg-white/[0.04] text-[#4e5158] cursor-not-allowed"
            )}>
            {finishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Continue to Dashboard <ArrowRight className="h-4 w-4" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}

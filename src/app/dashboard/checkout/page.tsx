"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Check, ArrowLeft, ArrowRight, Loader2, ShieldCheck, Sparkles, FlaskConical } from "lucide-react";
import { getPlan, type Billing } from "@/lib/plans";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function CheckoutInner() {
  const params = useSearchParams();
  const router = useRouter();
  const planId = params.get("plan") || "professional";
  const billing = (params.get("billing") as Billing) || "monthly";
  const plan = getPlan(planId);

  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  if (!plan || plan.id === "free") {
    return (
      <div className="max-w-md mx-auto py-20 text-center">
        <p className="text-sm text-[#7a7d85]">{plan?.id === "free" ? "The Free plan doesn't require checkout." : "That plan doesn't exist."}</p>
        <Link href="/dashboard/settings" className="inline-block mt-4 text-[13px] text-[#5e6ad2] hover:underline">Back to billing</Link>
      </div>
    );
  }

  const perMonth = billing === "annual" ? plan.annual : plan.monthly;
  const total = billing === "annual" ? plan.annual * 12 : plan.monthly;

  async function complete() {
    setProcessing(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, billing }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error); }
      setDone(true);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Checkout failed"); setProcessing(false); }
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#30a46c]/15 mb-4">
          <Check className="h-7 w-7 text-[#30a46c]" />
        </div>
        <h1 className="text-xl font-semibold text-white tracking-[-0.02em]">You&apos;re on {plan!.name}!</h1>
        <p className="text-sm text-[#7a7d85] mt-1.5">Your team has been upgraded to the {plan!.name} plan (test mode — no charge was made).</p>
        <div className="flex items-center justify-center gap-2 mt-6">
          <Link href="/dashboard">
            <button className="h-9 px-4 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] transition-colors cursor-pointer flex items-center gap-1.5">
              Go to dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </Link>
          <Link href="/dashboard/settings">
            <button className="h-9 px-4 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[#e8e8e8] text-sm font-medium hover:bg-white/[0.08] transition-colors cursor-pointer">View billing</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-6">
      <button onClick={() => router.back()} className="flex items-center gap-1.5 text-[13px] text-[#7a7d85] hover:text-white transition-colors cursor-pointer mb-5">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </button>

      <h1 className="text-xl font-semibold text-white tracking-[-0.02em]">Checkout</h1>
      <p className="text-sm text-[#7a7d85] mt-1">Review your plan and confirm.</p>

      {/* Test-mode banner */}
      <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#f59e0b]/25 bg-[#f59e0b]/[0.06] px-4 py-3">
        <FlaskConical className="h-4 w-4 text-[#f59e0b] shrink-0" />
        <p className="text-[13px] text-[#e8e8e8]">
          <span className="font-medium text-[#f59e0b]">Test mode</span> — no payment gateway is connected yet. Confirming will upgrade your plan without any charge.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr] mt-4">
        {/* Order summary */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-[#5e6ad2]" />
            <h3 className="text-[15px] font-semibold text-white">{plan!.name} plan</h3>
          </div>
          <p className="text-[13px] text-[#7a7d85] mb-4">{plan!.blurb}</p>
          <ul className="space-y-2 text-[13px] text-[#7a7d85]">
            {plan!.features.map((f) => (
              <li key={f} className="flex items-start gap-2"><Check className="h-3.5 w-3.5 text-[#30a46c] shrink-0 mt-0.5" />{f}</li>
            ))}
          </ul>
        </div>

        {/* Price + confirm */}
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] p-5 h-fit">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-white tracking-tight">${perMonth}</span>
            <span className="text-[13px] text-[#7a7d85]">/mo</span>
          </div>
          <div className="mt-3 space-y-1.5 text-[13px] border-t border-white/[0.06] pt-3">
            <div className="flex justify-between"><span className="text-[#7a7d85]">Billing</span><span className="text-[#e8e8e8] capitalize">{billing}</span></div>
            <div className="flex justify-between"><span className="text-[#7a7d85]">{billing === "annual" ? "Billed yearly" : "Billed monthly"}</span><span className="text-[#e8e8e8]">${total}{billing === "annual" ? "/yr" : "/mo"}</span></div>
            {billing === "annual" && <div className="flex justify-between"><span className="text-[#30a46c]">Annual savings</span><span className="text-[#30a46c]">20%</span></div>}
          </div>
          <div className="flex justify-between text-[14px] font-semibold mt-3 pt-3 border-t border-white/[0.06]">
            <span className="text-white">Due today</span><span className="text-white">${total}</span>
          </div>
          <button onClick={complete} disabled={processing}
            className={cn("mt-4 w-full h-10 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2",
              processing ? "bg-white/[0.06] text-[#7a7d85] cursor-wait" : "bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] cursor-pointer")}>
            {processing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing…</> : <>Complete purchase</>}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#4e5158] mt-2.5">
            <ShieldCheck className="h-3 w-3" /> No card required in test mode
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="h-5 w-5 animate-spin text-[#5e6ad2]" /></div>}>
      <CheckoutInner />
    </Suspense>
  );
}

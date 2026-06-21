"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Billing = "monthly" | "annual";

interface Plan {
  id: string;
  name: string;
  monthly: number;
  annual: number; // per-month price when billed annually
  description: string;
  features: string[];
  cta: string;
  popular?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    annual: 0,
    description: "For solo sellers getting started.",
    features: ["Up to 3 team members", "100 conversations/mo", "Basic analytics", "1 Fiverr account"],
    cta: "Start for free",
  },
  {
    id: "starter",
    name: "Starter",
    monthly: 5,
    annual: 4,
    description: "For small teams scaling up.",
    features: ["5 team members", "Unlimited conversations", "Advanced analytics", "3 Fiverr accounts", "Saved replies", "Email alerts"],
    cta: "Choose Starter",
  },
  {
    id: "professional",
    name: "Professional",
    monthly: 20,
    annual: 16,
    description: "For busy agencies and power users.",
    features: ["15 team members", "Unlimited conversations", "Full analytics", "10 Fiverr accounts", "Automations", "Priority support", "API access"],
    cta: "Choose Professional",
    popular: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthly: 40,
    annual: 32,
    description: "For large teams with custom needs.",
    features: ["Unlimited team", "Unlimited conversations", "Custom analytics", "Unlimited accounts", "SSO / SAML", "Dedicated support", "SLA guarantee"],
    cta: "Choose Enterprise",
  },
];

export function PricingSection() {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-32">
      <div className="text-center mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
          Simple, transparent pricing
        </h2>
        <p className="mt-3 text-[15px] text-[#7a7d85] max-w-lg mx-auto">
          Start free, upgrade as your team grows. No credit card required.
        </p>

        {/* Billing toggle */}
        <div className="mt-7 inline-flex items-center gap-1 rounded-lg bg-white/[0.03] border border-white/[0.06] p-0.5">
          <button
            onClick={() => setBilling("monthly")}
            className={cn(
              "px-4 py-1.5 rounded-md text-[13px] font-medium transition-colors cursor-pointer",
              billing === "monthly" ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:text-white"
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setBilling("annual")}
            className={cn(
              "px-4 py-1.5 rounded-md text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-1.5",
              billing === "annual" ? "bg-white/[0.08] text-white" : "text-[#7a7d85] hover:text-white"
            )}
          >
            Annual
            <span className="text-[10px] font-semibold text-[#30a46c] bg-[#30a46c]/10 px-1.5 py-0.5 rounded">Save 20%</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const price = billing === "monthly" ? plan.monthly : plan.annual;
          const href = plan.id === "free" ? "/register" : `/register?plan=${plan.id}&billing=${billing}`;
          return (
            <div
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-xl border bg-[#111214] p-5",
                plan.popular ? "border-[#5e6ad2]/40 ring-1 ring-[#5e6ad2]/20" : "border-white/[0.06]"
              )}
            >
              {plan.popular && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#5e6ad2] text-white">
                  Most Popular
                </span>
              )}
              <h3 className="text-[15px] font-semibold text-white">{plan.name}</h3>
              <p className="text-[12px] text-[#7a7d85] mt-1 min-h-[32px]">{plan.description}</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-white tracking-tight">${price}</span>
                <span className="text-[13px] text-[#7a7d85]">/mo</span>
              </div>
              {billing === "annual" && plan.monthly > 0 && (
                <p className="text-[11px] text-[#4e5158] mt-1">billed annually (${price * 12}/yr)</p>
              )}
              {(billing === "monthly" || plan.monthly === 0) && (
                <p className="text-[11px] text-[#4e5158] mt-1">&nbsp;</p>
              )}

              <Link href={href} className="mt-4">
                <button
                  className={cn(
                    "w-full h-9 rounded-lg text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5",
                    plan.popular
                      ? "bg-[#5e6ad2] text-white hover:bg-[#4f5bc4]"
                      : "bg-white/[0.04] text-[#e8e8e8] border border-white/[0.06] hover:bg-white/[0.08]"
                  )}
                >
                  {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>

              <ul className="mt-5 space-y-2 text-[13px] text-[#7a7d85]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-[#30a46c] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="text-center text-[12px] text-[#4e5158] mt-8">
        All plans include real-time sync, approval workflow, and the Synko browser extension.
      </p>
    </section>
  );
}

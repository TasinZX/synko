// Shared plan catalog used by pricing, checkout, and the billing API.
export type PlanId = "free" | "starter" | "professional" | "enterprise";
export type Billing = "monthly" | "annual";

export interface Plan {
  id: PlanId;
  name: string;
  enumValue: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
  monthly: number;
  annual: number; // per-month price when billed annually
  blurb: string;
  features: string[];
}

export const PLANS: Plan[] = [
  { id: "free", name: "Free", enumValue: "FREE", monthly: 0, annual: 0, blurb: "For solo sellers getting started.", features: ["Up to 3 team members", "100 conversations/mo", "Basic analytics", "1 Fiverr account"] },
  { id: "starter", name: "Starter", enumValue: "STARTER", monthly: 5, annual: 4, blurb: "For small teams scaling up.", features: ["5 team members", "Unlimited conversations", "Advanced analytics", "3 Fiverr accounts", "Saved replies", "Email alerts"] },
  { id: "professional", name: "Professional", enumValue: "PROFESSIONAL", monthly: 20, annual: 16, blurb: "For busy agencies and power users.", features: ["15 team members", "Unlimited conversations", "Full analytics", "10 Fiverr accounts", "Automations", "Priority support", "API access"] },
  { id: "enterprise", name: "Enterprise", enumValue: "ENTERPRISE", monthly: 40, annual: 32, blurb: "For large teams with custom needs.", features: ["Unlimited team", "Unlimited conversations", "Custom analytics", "Unlimited accounts", "SSO / SAML", "Dedicated support", "SLA guarantee"] },
];

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

export const PLAN_BY_ENUM: Record<string, Plan> = Object.fromEntries(PLANS.map((p) => [p.enumValue, p]));

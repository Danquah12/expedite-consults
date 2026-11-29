import type { BillingCycle, PlanId } from "./types";

export interface CoachingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceUsd: number;
  popular?: boolean;
  badge?: string;
  features: string[];
  turnaround: string;
}

export const COACHING_PLANS: CoachingPlan[] = [
  {
    id: "starter",
    name: "Starter",
    tagline: "Structured workout split & macro targets for self-starters.",
    monthlyPriceUsd: 79,
    turnaround: "Weekly async check-in",
    features: [
      "Custom 4 or 5-day hypertrophy/fat-loss split",
      "Personalized calorie & macro target blueprint",
      "Exercise video form library access",
      "Weekly ConnectLn App progress check-in",
      "Monthly program progression update",
    ],
  },
  {
    id: "pro",
    name: "Transformation Pro",
    tagline: "Complete training, flexible global nutrition & weekly form audits.",
    monthlyPriceUsd: 149,
    popular: true,
    badge: "Most Popular",
    turnaround: "24h coach support",
    features: [
      "Fully tailored training periodization (Gym or Home)",
      "Flexible US & global meal plans + macro swaps",
      "Bi-weekly video form & lifting technique review",
      "Priority 24-hour direct coach messaging",
      "Body-comp & measurement tracking dashboard",
      "Travel & dine-out nutrition survival guides",
    ],
  },
  {
    id: "elite",
    name: "Elite 1-on-1",
    tagline: "High-touch executive & athletic coaching with live video sessions.",
    monthlyPriceUsd: 249,
    badge: "Executive Tier",
    turnaround: "Direct 1-on-1 access",
    features: [
      "4 live 1-on-1 virtual or studio coaching sessions/mo",
      "Daily habit, recovery, sleep & step optimization",
      "Bloodwork & supplement protocol guidance",
      "Real-time nutrition adjustments for work travel",
      "Unlimited video form analysis within 6 hours",
      "Direct phone & SMS access to Coach Marcus Vance",
    ],
  },
];

export function computePlanPricing(plan: CoachingPlan, cycle: BillingCycle) {
  if (cycle === "quarterly") {
    const discountedMonthly = Math.round(plan.monthlyPriceUsd * 0.85);
    const totalUsd = discountedMonthly * 3;
    const savingsUsd = plan.monthlyPriceUsd * 3 - totalUsd;
    return {
      effectiveMonthlyUsd: discountedMonthly,
      totalUsd,
      savingsUsd,
      cycleLabel: "3 months (15% off)",
    };
  }
  return {
    effectiveMonthlyUsd: plan.monthlyPriceUsd,
    totalUsd: plan.monthlyPriceUsd,
    savingsUsd: 0,
    cycleLabel: "per month",
  };
}

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

// Display copy for plans. Runtime source of truth is the subscription_plans / feature_entitlements tables
// (admin-editable); this mirror seeds them and renders the marketing page when the database is unavailable.
export type Plan = { key: string; audience: "home" | "contractor"; name: string; priceCents: number; interval: "month" | "one_time"; blurb: string; features: string[]; highlight?: boolean };

export const PLANS: Plan[] = [
  { key: "home_free", audience: "home", name: "Home Free", priceCents: 0, interval: "month", blurb: "Start one project and see what it could cost.",
    features: ["1 active project", "3 introductory renovation images", "Basic estimate", "Contractor discovery", "Messaging"] },
  { key: "home_plus", audience: "home", name: "Home Plus", priceCents: 1499, interval: "month", highlight: true, blurb: "For homeowners comparing options seriously.",
    features: ["5 active projects", "30 renovation images / mo", "100 Bro Credits / mo", "Advanced estimates & material comparisons", "Budget optimization", "Bid comparison"] },
  { key: "home_project_pass", audience: "home", name: "Project Pass", priceCents: 3900, interval: "one_time", blurb: "90 days of premium access for one project.",
    features: ["60 renovation images", "200 Bro Credits", "Everything in Plus, for one project"] },
  { key: "contractor_starter", audience: "contractor", name: "Starter", priceCents: 2900, interval: "month", blurb: "Small crews getting organized.",
    features: ["3 employee seats", "5 active projects", "150 Bro Credits", "10 design images / mo", "Time tracking", "Estimates", "Project documentation", "Issue tracking"] },
  { key: "contractor_professional", audience: "contractor", name: "Professional", priceCents: 7900, interval: "month", highlight: true, blurb: "Run every job from one place.",
    features: ["10 employee seats", "25 active projects", "500 Bro Credits", "40 design images / mo", "Crew scheduling", "Job costing", "Change orders", "Customer portals", "Advanced reporting"] },
  { key: "contractor_business", audience: "contractor", name: "Business", priceCents: 17900, interval: "month", blurb: "Multiple crews and office staff.",
    features: ["30 employee seats", "100 active projects", "1,500 Bro Credits", "100 design images / mo", "Advanced permissions", "Equipment management", "Business analytics", "Accounting integrations (planned)"] },
];

export const FOUNDING_OFFER = { planKey: "contractor_professional", priceCents: 3900, label: "Founding Contractor", note: "Professional for $39/mo. Limited spots; eligibility and end date are configurable." };

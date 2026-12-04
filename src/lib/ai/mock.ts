// Deterministic mock provider for the public demo: no external calls, no cost. Answers from fictional demo data only.
type AskInput = { message?: string; context?: string; title?: string; description?: string; records?: { type: string; id: string; text: string }[] };

const has = (s: string, ...words: string[]) => words.some((w) => s.includes(w));

export function mockGenerate(system: string, raw: unknown): unknown {
  const data = (raw ?? {}) as AskInput;
  if (system.startsWith("Classify")) {
    const t = `${data.title} ${data.description}`.toLowerCase();
    const category = has(t, "leak", "water", "rot", "subfloor") ? "site_condition" : has(t, "injur", "hazard", "unsafe") ? "safety" : has(t, "wrong", "mismatch", "spec") ? "material" : "other";
    const severity = has(t, "injur", "structural", "active leak") ? "high" : has(t, "water", "subfloor", "damage") ? "high" : "medium";
    return { category, severity, affectsScope: has(t, "replace", "damage", "added", "extra"), rationale: "Mock classification from keywords (demo). A person must confirm." };
  }
  if (system.startsWith("Draft a construction daily report")) {
    const recs = data.records ?? [];
    const by = (type: string) => recs.filter((r) => r.type === type);
    const section = (heading: string, type: string) => ({ heading, statements: by(type).map((r) => ({ text: r.text, refs: [{ type: r.type, id: r.id }] })) });
    return {
      summary: `${by("time_entry").length} time records, ${by("task").length} completed tasks, ${by("issue").length} issues and ${by("photo").length} photos recorded.`,
      sections: [section("Crew & hours", "time_entry"), section("Work completed", "task"), section("Issues", "issue"), section("Photos", "photo")].filter((s) => s.statements.length),
      gaps: ["Weather conditions were not recorded", "No safety incident records — confirm none occurred before publishing", "Material deliveries not confirmed"],
    };
  }
  const m = (data.message ?? "").toLowerCase();
  const ctx = data.context;
  if (has(m, "change order", "subfloor", "co #", "extra cost")) {
    return { reply: "Change order #1 covers replacing about 9 sq ft of water-damaged subfloor at the sink wall: $1,850 and 1 extra day. The contractor has approved it; it takes effect only after the homeowner approves it too. When both approve, a new scope version is recorded and the contract value updates — the original agreement stays in the history.",
      suggestedActions: [{ label: ctx === "homeowner" ? "Review change order" : "Open change orders", href: ctx === "homeowner" ? "/home/agreements" : "/pro/change-orders" }], missingInfo: [] };
  }
  if (has(m, "profit", "margin", "job cost")) {
    return { reply: "Job costing is calculated from time entries × burdened labor rates plus recorded expenses, compared against the budget for each category. I don't do the math myself — the numbers on the Analytics page are computed deterministically from those records.",
      suggestedActions: [{ label: "Open job costing", href: "/pro/analytics" }], missingInfo: [] };
  }
  if (has(m, "budget", "cost", "estimate", "price", "how much")) {
    return { reply: "The current itemized estimate for a 208 sq ft kitchen in San Leandro is roughly $45k–$57k (demonstration pricing, low confidence). The biggest levers are cabinet tier and countertop material — switching quartzite to quartz or semi-custom to stock cabinets moves the total most. Estimates aren't quotes; contractor proposals set the actual price.",
      suggestedActions: [{ label: "See estimate breakdown", href: "/home/estimates" }], missingInfo: ctx === "homeowner" ? ["Ceiling height near the window", "Whether appliances are being replaced"] : [] };
  }
  if (has(m, "clock", "break", "timesheet", "hours")) {
    return { reply: "Use the big Clock in button on Today. Breaks and job switches are tracked as separate segments; if you forget to clock out, submit a correction with a reason — a manager approves it and the change is recorded with the original times.",
      suggestedActions: [{ label: "Go to Today", href: "/crew" }], missingInfo: [] };
  }
  if (has(m, "schedule", "when", "timeline", "done")) {
    return { reply: "The Whitfield kitchen is about 42% complete. Upper cabinets are going in today, countertop templating is in 3 days, and target completion is about 30 days out (plus 1 day if change order #1 is approved).",
      suggestedActions: [{ label: "View schedule", href: ctx === "contractor" ? "/pro/schedule" : "/home/projects" }], missingInfo: [] };
  }
  return { reply: "I can help with designs, estimates, bids, schedules, change orders and daily reports for this project. Try asking “what does change order #1 cover?” or “where can I save money?”. (Demo mode: answers come from fictional sample data.)", suggestedActions: [], missingInfo: [] };
}

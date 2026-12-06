/**
 * BidBro demonstration dataset — FICTIONAL. All people, companies, addresses and prices are invented
 * for demonstration and are not current market data. This module is the single source of truth for
 * both the SQL seed (scripts/generate-seed.ts) and the in-browser demo store.
 */
import { rel, type Rel } from "./time";

const uid = (ns: number, n: number) =>
  `${ns.toString(16).padStart(8, "0")}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

export const IDS = {
  org: uid(1, 1),
  rivalOrg: uid(1, 2),
  project: uid(3, 1),
  rivalProject: uid(3, 9),
  jobSite: uid(4, 1),
  customerConversation: uid(9, 1),
  projectChannel: uid(9, 2),
  crewChannel: uid(9, 3),
  orgChannel: uid(9, 4),
  crew: uid(5, 1),
  estimate: uid(11, 1),
  bidAccepted: uid(12, 1),
  bidDeclined: uid(12, 2),
  issueSubfloor: uid(13, 1),
  changeOrder: uid(14, 1),
  contract: uid(15, 1),
  demoSession: uid(99, 1),
};

export type DemoUser = {
  id: string; email: string; fullName: string; accountType: "homeowner" | "contractor" | "platform";
  orgId?: string; role?: string; title?: string; trades?: string[]; hourlyRateCents?: number; burdenPct?: number;
  initials: string; platformAdmin?: boolean;
};

export const users: DemoUser[] = [
  { id: uid(2, 1), email: "dana.whitfield@demo.bidbro.app", fullName: "Dana Whitfield", accountType: "homeowner", initials: "DW" },
  { id: uid(2, 2), email: "marcus@oakandanchor.demo", fullName: "Marcus Reyes", accountType: "contractor", orgId: IDS.org, role: "owner", title: "Owner", initials: "MR" },
  { id: uid(2, 3), email: "priya@oakandanchor.demo", fullName: "Priya Nair", accountType: "contractor", orgId: IDS.org, role: "project_manager", title: "Project Manager", initials: "PN" },
  { id: uid(2, 4), email: "luis@oakandanchor.demo", fullName: "Luis Ortega", accountType: "contractor", orgId: IDS.org, role: "foreman", title: "Foreman", trades: ["carpentry", "cabinets"], hourlyRateCents: 4200, burdenPct: 28, initials: "LO" },
  { id: uid(2, 5), email: "hannah@oakandanchor.demo", fullName: "Hannah Cole", accountType: "contractor", orgId: IDS.org, role: "estimator", title: "Estimator", initials: "HC" },
  { id: uid(2, 6), email: "grace@oakandanchor.demo", fullName: "Grace Kim", accountType: "contractor", orgId: IDS.org, role: "office_admin", title: "Office Manager", initials: "GK" },
  { id: uid(2, 7), email: "tyrell@oakandanchor.demo", fullName: "Tyrell Brooks", accountType: "contractor", orgId: IDS.org, role: "employee", title: "Lead Carpenter", trades: ["carpentry", "trim"], hourlyRateCents: 3400, burdenPct: 28, initials: "TB" },
  { id: uid(2, 8), email: "sam@oakandanchor.demo", fullName: "Sam Patel", accountType: "contractor", orgId: IDS.org, role: "employee", title: "Carpenter", trades: ["carpentry", "drywall"], hourlyRateCents: 3000, burdenPct: 28, initials: "SP" },
  { id: uid(2, 9), email: "ana@oakandanchor.demo", fullName: "Ana Morales", accountType: "contractor", orgId: IDS.org, role: "employee", title: "Tile Setter", trades: ["tile", "finish"], hourlyRateCents: 3200, burdenPct: 28, initials: "AM" },
  { id: uid(2, 10), email: "jordan@brightlineelectric.demo", fullName: "Jordan Lee", accountType: "contractor", orgId: IDS.org, role: "subcontractor", title: "Electrician (Brightline Electric)", trades: ["electrical"], initials: "JL" },
  { id: uid(2, 11), email: "erik@summitridge.demo", fullName: "Erik Lund", accountType: "contractor", orgId: IDS.rivalOrg, role: "owner", title: "Owner", initials: "EL" },
  { id: uid(2, 12), email: "admin@bidbro.demo", fullName: "BidBro Platform Admin", accountType: "platform", platformAdmin: true, initials: "BA" },
];
export const U = Object.fromEntries(users.map((u) => [u.fullName.split(" ")[0].toLowerCase(), u])) as Record<
  "dana" | "marcus" | "priya" | "luis" | "hannah" | "grace" | "tyrell" | "sam" | "ana" | "jordan" | "erik" | "bidbro", DemoUser>;

export const organizations = [
  { id: IDS.org, name: "Oak & Anchor Renovation Co.", slug: "oak-and-anchor", city: "San Leandro", region: "CA", license: "DEMO-000000", verification: "verified", trades: ["kitchens", "bathrooms", "additions"] },
  { id: IDS.rivalOrg, name: "Summit Ridge Contracting", slug: "summit-ridge", city: "Fremont", region: "CA", license: "DEMO-111111", verification: "verified", trades: ["kitchens", "decks"] },
];

export type ProjectStatus = "planning" | "designing" | "estimating" | "bidding" | "contracted" | "scheduled" | "in_progress" | "on_hold" | "punch_list" | "completed";
export type DemoProject = {
  id: string; orgId: string | null; ownerUserId?: string; customerId?: string; code?: string; title: string; category: string;
  status: ProjectStatus; health: "on_track" | "at_risk" | "off_track"; address: string; city: string; region: string; postal: string;
  budgetCents?: number; originalContractCents?: number; currentContractCents?: number; start?: Rel; target?: Rel; description: string;
  dimensions?: Record<string, number | string>; percentComplete: number;
};

export const customers = [
  { id: uid(6, 1), orgId: IDS.org, userId: U.dana.id, fullName: "Dana Whitfield", email: U.dana.email, phone: "(555) 010-2231", city: "San Leandro", source: "marketplace" },
  { id: uid(6, 2), orgId: IDS.org, fullName: "Rosa Castillo", email: "rosa.c@example.test", phone: "(555) 010-4410", city: "Hayward", source: "referral" },
  { id: uid(6, 3), orgId: IDS.org, fullName: "Minh Nguyen", email: "minh.n@example.test", phone: "(555) 010-7782", city: "Castro Valley", source: "repeat" },
  { id: uid(6, 4), orgId: IDS.org, fullName: "Chidi Okafor", email: "chidi.o@example.test", phone: "(555) 010-3398", city: "Oakland", source: "website" },
  { id: uid(6, 5), orgId: IDS.rivalOrg, fullName: "Helen Park", email: "helen.p@example.test", phone: "(555) 010-9001", city: "Fremont", source: "manual" },
];

export const projects: DemoProject[] = [
  {
    id: IDS.project, orgId: IDS.org, ownerUserId: U.dana.id, customerId: customers[0].id, code: "OA-2614", title: "Whitfield Kitchen Remodel",
    category: "kitchen", status: "in_progress", health: "on_track", address: "1847 Maple Ridge Ct", city: "San Leandro", region: "CA", postal: "94577",
    budgetCents: 5500000, originalContractCents: 5240000, currentContractCents: 5240000, start: rel(-12), target: rel(30), percentComplete: 42,
    description: "Full kitchen remodel: new shaker cabinets, quartz counters, relocated pendant lighting, tile backsplash and LVP flooring. Layout stays L-shaped with a new 6-ft island.",
    dimensions: { length_ft: 16, width_ft: 13, ceiling_ft: 9, cabinet_lf: 28, counter_sqft: 62, backsplash_sqft: 38, floor_sqft: 208 },
  },
  { id: uid(3, 2), orgId: IDS.org, customerId: customers[1].id, code: "OA-2609", title: "Castillo Bathroom Refresh", category: "bathroom", status: "in_progress", health: "at_risk",
    address: "322 Linden Ave", city: "Hayward", region: "CA", postal: "94541", originalContractCents: 1860000, currentContractCents: 1945000, start: rel(-20), target: rel(4), percentComplete: 78,
    description: "Hall bath: tub-to-shower conversion, new vanity, tile floor." },
  { id: uid(3, 3), orgId: IDS.org, customerId: customers[2].id, code: "OA-2617", title: "Nguyen Deck Rebuild", category: "exterior", status: "scheduled", health: "on_track",
    address: "58 Cedar Knoll Rd", city: "Castro Valley", region: "CA", postal: "94546", originalContractCents: 2410000, currentContractCents: 2410000, start: rel(9), target: rel(28), percentComplete: 0,
    description: "Demo and rebuild 340 sq ft composite deck with new stairs." },
  { id: uid(3, 4), orgId: IDS.org, customerId: customers[3].id, code: "OA-2620", title: "Okafor Basement Finish", category: "basement", status: "estimating", health: "on_track",
    address: "910 Harbor View Dr", city: "Oakland", region: "CA", postal: "94610", percentComplete: 0, description: "Finish 700 sq ft basement with egress window and half bath." },
  { id: IDS.rivalProject, orgId: IDS.rivalOrg, customerId: customers[4].id, code: "SR-0412", title: "Park Pantry Conversion", category: "kitchen", status: "in_progress", health: "on_track",
    address: "71 Mission Blvd", city: "Fremont", region: "CA", postal: "94539", originalContractCents: 980000, currentContractCents: 980000, start: rel(-3), target: rel(10), percentComplete: 20,
    description: "PRIVATE to Summit Ridge — used to verify cross-organization isolation." },
];

export const jobSites = [
  { id: IDS.jobSite, orgId: IDS.org, projectId: IDS.project, name: "Whitfield residence", address: "1847 Maple Ridge Ct, San Leandro, CA", access: "Lockbox on side gate (code shared in-person). Park on street — no driveway parking." },
  { id: uid(4, 2), orgId: IDS.org, projectId: uid(3, 2), name: "Castillo residence", address: "322 Linden Ave, Hayward, CA", access: "Homeowner present until 9am." },
];

export const crews = [{ id: IDS.crew, orgId: IDS.org, name: "Crew A — Interiors", trade: "carpentry", members: [U.luis.id, U.tyrell.id, U.sam.id], leadId: U.luis.id }];

// Project membership (contractor side = assigned employees; customer side = homeowner)
export const projectMembers = [
  { projectId: IDS.project, userId: U.dana.id, side: "customer", role: "homeowner" },
  { projectId: IDS.project, userId: U.priya.id, side: "contractor", role: "project_manager" },
  { projectId: IDS.project, userId: U.luis.id, side: "contractor", role: "foreman" },
  { projectId: IDS.project, userId: U.tyrell.id, side: "contractor", role: "employee" },
  { projectId: IDS.project, userId: U.sam.id, side: "contractor", role: "employee" },
  { projectId: IDS.project, userId: U.jordan.id, side: "contractor", role: "subcontractor" },
  { projectId: uid(3, 2), userId: U.ana.id, side: "contractor", role: "employee" },
  { projectId: uid(3, 2), userId: U.priya.id, side: "contractor", role: "project_manager" },
  { projectId: IDS.rivalProject, userId: U.erik.id, side: "contractor", role: "owner" },
] as const;

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type DemoTask = { id: string; projectId: string; title: string; phase: string; status: TaskStatus; assignedTo?: string; date: Rel; hours: number; customerVisible: boolean; instructions?: string };
export const tasks: DemoTask[] = [
  { id: uid(7, 1), projectId: IDS.project, title: "Demo existing cabinets and soffits", phase: "Demolition", status: "done", assignedTo: U.tyrell.id, date: rel(-12), hours: 16, customerVisible: true },
  { id: uid(7, 2), projectId: IDS.project, title: "Rough plumbing — relocate sink supply", phase: "Rough-in", status: "done", assignedTo: U.luis.id, date: rel(-9), hours: 6, customerVisible: true },
  { id: uid(7, 3), projectId: IDS.project, title: "Rough electrical — pendant boxes and island circuit", phase: "Rough-in", status: "done", assignedTo: U.jordan.id, date: rel(-8), hours: 10, customerVisible: true },
  { id: uid(7, 4), projectId: IDS.project, title: "Patch and skim drywall at soffit line", phase: "Drywall", status: "done", assignedTo: U.sam.id, date: rel(-5), hours: 12, customerVisible: false },
  { id: uid(7, 5), projectId: IDS.project, title: "Protect dining room hardwood", phase: "Site prep", status: "done", assignedTo: U.sam.id, date: rel(0), hours: 1, customerVisible: false },
  { id: uid(7, 6), projectId: IDS.project, title: "Shim and level base cabinets — west wall", phase: "Cabinets", status: "done", assignedTo: U.sam.id, date: rel(0), hours: 3, customerVisible: true },
  { id: uid(7, 7), projectId: IDS.project, title: "Install upper cabinets — north wall", phase: "Cabinets", status: "todo", assignedTo: U.tyrell.id, date: rel(0), hours: 5, customerVisible: true,
    instructions: "Start from the corner unit. Upper bottoms at 54\" AFF. Use the laser line on the wall; confirm stud locations before driving cabinet screws." },
  { id: uid(7, 8), projectId: IDS.project, title: "Set island base and anchor to floor", phase: "Cabinets", status: "todo", assignedTo: U.tyrell.id, date: rel(0), hours: 3, customerVisible: true },
  { id: uid(7, 9), projectId: IDS.project, title: "Run under-cabinet lighting circuit", phase: "Electrical", status: "todo", assignedTo: U.jordan.id, date: rel(1), hours: 4, customerVisible: false },
  { id: uid(7, 10), projectId: IDS.project, title: "Countertop template visit", phase: "Countertops", status: "todo", assignedTo: U.luis.id, date: rel(3), hours: 2, customerVisible: true },
  { id: uid(7, 11), projectId: IDS.project, title: "Replace subfloor section under sink base", phase: "Repairs", status: "blocked", assignedTo: U.luis.id, date: rel(1), hours: 6, customerVisible: true,
    instructions: "Blocked pending change order approval (CO #1)." },
  { id: uid(7, 12), projectId: uid(3, 2), title: "Grout shower walls", phase: "Tile", status: "in_progress", assignedTo: U.ana.id, date: rel(0), hours: 6, customerVisible: true },
];

// Schedule blocks for this week
export const assignments = [
  ...[0, 1, 2, 3, 4].map((d) => ({ id: uid(8, 10 + d), projectId: IDS.project, crewId: IDS.crew, userId: undefined as string | undefined, start: rel(d, 7), end: rel(d, 15, 30), kind: "work" as const, notes: d === 3 ? "Countertop template 10am" : undefined })),
  ...[0, 1].map((d) => ({ id: uid(8, 20 + d), projectId: uid(3, 2), crewId: undefined, userId: U.ana.id, start: rel(d, 8), end: rel(d, 16), kind: "work" as const, notes: undefined })),
  { id: uid(8, 30), projectId: IDS.project, crewId: undefined, userId: U.jordan.id, start: rel(1, 8), end: rel(1, 12), kind: "work" as const, notes: "Under-cabinet lighting" },
  { id: uid(8, 31), projectId: IDS.project, crewId: undefined, userId: U.luis.id, start: rel(2, 9), end: rel(2, 10), kind: "inspection" as const, notes: "City framing/electrical rough inspection (demo)" },
  { id: uid(8, 32), projectId: IDS.project, crewId: undefined, userId: U.luis.id, start: rel(1, 7, 30), end: rel(1, 8, 30), kind: "delivery" as const, notes: "Island countertop support brackets + LVP flooring delivery" },
  ...[2, 3, 4].map((d) => ({ id: uid(8, 40 + d), projectId: uid(3, 2), crewId: undefined, userId: U.ana.id, start: rel(d, 7), end: rel(d, 15), kind: "work" as const, notes: undefined })),
  { id: uid(8, 50), projectId: uid(3, 3), crewId: IDS.crew, userId: undefined, start: rel(9, 7), end: rel(9, 15, 30), kind: "work" as const, notes: "Deck demo day" },
];

// Time entries: generated past workdays + today's open shifts.
export type DemoTimeEntry = { id: string; userId: string; projectId: string | null; taskId?: string; kind: "work" | "break"; start: Rel; end?: Rel; shiftId: string };
export type DemoShift = { id: string; userId: string; start: Rel; end?: Rel };

const crewOnProject = [U.luis, U.tyrell, U.sam];
const pastDays = [-12, -11, -9, -8, -5, -4, -2, -1];
export const shifts: DemoShift[] = [];
export const timeEntries: DemoTimeEntry[] = [];
let n = 1;
for (const d of pastDays) {
  for (const [i, u] of crewOnProject.entries()) {
    const shiftId = uid(10, n);
    const startMin = 7 * 60 + i * 5;
    const endMin = 15 * 60 + 30 + (d % 3 === 0 ? 60 : 0); // occasional long day
    shifts.push({ id: shiftId, userId: u.id, start: rel(d, 0, startMin), end: rel(d, 0, endMin) });
    timeEntries.push({ id: uid(16, n * 3), shiftId, userId: u.id, projectId: IDS.project, kind: "work", start: rel(d, 0, startMin), end: rel(d, 12) });
    timeEntries.push({ id: uid(16, n * 3 + 1), shiftId, userId: u.id, projectId: null, kind: "break", start: rel(d, 12), end: rel(d, 12, 30) });
    timeEntries.push({ id: uid(16, n * 3 + 2), shiftId, userId: u.id, projectId: IDS.project, kind: "work", start: rel(d, 12, 30), end: rel(d, 0, endMin) });
    n++;
  }
}
// Today: Luis and Sam clocked in on the Whitfield job (open shifts); Ana on Castillo. Tyrell (crew demo persona) starts clocked out.
for (const [i, [u, project, task]] of ([[U.luis, IDS.project, undefined], [U.sam, IDS.project, uid(7, 6)], [U.ana, uid(3, 2), uid(7, 12)]] as const).entries()) {
  const shiftId = uid(10, 500 + i);
  shifts.push({ id: shiftId, userId: u.id, start: { ...rel(0, 6, 55 + i * 6), past: true } });
  timeEntries.push({ id: uid(16, 5000 + i), shiftId, userId: u.id, projectId: project, taskId: task, kind: "work", start: { ...rel(0, 6, 55 + i * 6), past: true } });
}

export const pendingCorrections = [
  { id: uid(17, 1), userId: U.sam.id, requestedBy: U.sam.id, reason: "Forgot to clock out — left site at 3:30pm", entryId: uid(16, 3 * 3 * 1 + 2), original: "3:30 PM → 4:30 PM", revised: "3:30 PM", status: "pending" as const },
];

export type IssueStatus = "open" | "assigned" | "in_progress" | "blocked" | "awaiting_review" | "resolved" | "closed";
export type DemoIssue = {
  id: string; projectId: string; number: number; title: string; description: string; category: string; severity: "low" | "medium" | "high" | "critical";
  priority: "p1" | "p2" | "p3" | "p4"; status: IssueStatus; reporterId: string; assigneeId?: string; costImpactCents: number; scheduleImpactDays: number;
  location: string; customerVisible: boolean; changeOrderId?: string; created: Rel; resolved?: Rel; resolution?: string;
};
export const issues: DemoIssue[] = [
  { id: IDS.issueSubfloor, projectId: IDS.project, number: 1, title: "Water damage in subfloor beneath sink base", category: "site_condition", severity: "high", priority: "p1",
    description: "After removing the old sink base, about 9 sq ft of subfloor is soft and delaminated from a long-term slow leak. Joists look sound from above. Needs replacement before the new sink base and LVP go in.",
    status: "awaiting_review", reporterId: U.tyrell.id, assigneeId: U.luis.id, costImpactCents: 185000, scheduleImpactDays: 1, location: "Sink wall, below window", customerVisible: true, changeOrderId: IDS.changeOrder, created: rel(-1, 10, 42) },
  { id: uid(13, 2), projectId: IDS.project, number: 2, title: "Upper cabinet hinge plates don't match spec", category: "material", severity: "low", priority: "p3",
    description: "Two upper boxes shipped with face-frame hinge plates; spec is soft-close full overlay. Supplier contacted for swap.", status: "in_progress",
    reporterId: U.luis.id, assigneeId: U.luis.id, costImpactCents: 0, scheduleImpactDays: 0, location: "North wall uppers", customerVisible: false, created: rel(0, 8, 15) },
  { id: uid(13, 3), projectId: IDS.project, number: 3, title: "Dumpster partially blocking neighbor's driveway", category: "site_condition", severity: "medium", priority: "p2",
    description: "Neighbor at 1849 asked us to shift the roll-off 4 ft.", status: "resolved", reporterId: U.sam.id, assigneeId: U.luis.id, costImpactCents: 0, scheduleImpactDays: 0,
    location: "Street frontage", customerVisible: false, created: rel(-10, 9), resolved: rel(-10, 14), resolution: "Hauler repositioned the bin same day." },
  { id: uid(13, 4), projectId: uid(3, 2), number: 1, title: "Shower valve rough-in 2\" off center", category: "quality", severity: "medium", priority: "p2",
    description: "Valve body sits 2\" left of the niche centerline.", status: "blocked", reporterId: U.ana.id, assigneeId: U.priya.id, costImpactCents: 42000, scheduleImpactDays: 2,
    location: "Shower wet wall", customerVisible: false, created: rel(-2, 11) },
];

export const changeOrders = [
  { id: IDS.changeOrder, projectId: IDS.project, number: 1, issueId: IDS.issueSubfloor, title: "Replace water-damaged subfloor at sink wall",
    description: "Remove ~9 sq ft of damaged subfloor, sister one joist if needed, install new 3/4\" T&G plywood glued and screwed, and apply moisture barrier under the new sink base.",
    reason: "Hidden condition discovered during demolition (Issue BB-1).", amountCents: 185000, internalCostCents: 112000, scheduleDays: 1,
    status: "proposed" as "proposed" | "approved" | "rejected", contractorApproved: rel(-1, 15, 10), customerApproved: undefined as Rel | undefined },
];

export const decisions = [
  { id: uid(18, 1), projectId: IDS.project, title: "Quartz countertops — Calacatta-style, eased edge", kind: "material", costDeltaCents: 0, scheduleDays: 0, status: "approved", created: rel(-20), approvedBy: ["contractor", "customer"] },
  { id: uid(18, 2), projectId: IDS.project, title: "Move pendant lights 6 inches east to center on island", kind: "design", costDeltaCents: 0, scheduleDays: 0, status: "approved", created: rel(-9), approvedBy: ["contractor", "customer"] },
  { id: uid(18, 3), projectId: IDS.project, title: "Upgrade drawer slides to soft-close throughout", kind: "material", costDeltaCents: 42000, scheduleDays: 0, status: "proposed", created: rel(-1, 17), approvedBy: ["customer"] },
] as const;

export const scopeVersions = [
  { version: 1, summary: "Accepted proposal — Oak & Anchor", valueCents: 5240000, from: "contract", created: rel(-24) },
];

// Job costing inputs (estimated cost basis by category; integer cents)
export const projectBudgets: Record<string, number> = {
  labor: 1380000, material: 1690000, subcontractor: 560000, equipment: 75000, permit: 115000, disposal: 82000, transportation: 38000, overhead: 230000,
};
export const estimatedLaborMinutes = 330 * 60;
/** Project manager forecast of material still to buy (countertops, tile, LVP, hardware). */
export const materialRemainingForecastCents = 640000;
export const expenses = [
  { id: uid(19, 1), projectId: IDS.project, category: "material", description: "Shaker cabinet package (28 LF) — deposit + balance", vendor: "Demo Cabinet Supply", amountCents: 1124000, date: rel(-6) },
  { id: uid(19, 2), projectId: IDS.project, category: "subcontractor", description: "Rough plumbing relocation", vendor: "Demo Plumbing Co.", amountCents: 290000, date: rel(-9) },
  { id: uid(19, 3), projectId: IDS.project, category: "subcontractor", description: "Rough electrical (Brightline Electric)", vendor: "Brightline Electric (demo)", amountCents: 165000, date: rel(-8) },
  { id: uid(19, 4), projectId: IDS.project, category: "permit", description: "Building + electrical permit (illustrative)", vendor: "City permit office (demo)", amountCents: 115000, date: rel(-15) },
  { id: uid(19, 5), projectId: IDS.project, category: "disposal", description: "20-yd roll-off dumpster", vendor: "Demo Hauling", amountCents: 82000, date: rel(-12) },
  { id: uid(19, 6), projectId: IDS.project, category: "equipment", description: "Dust extractor + laser level rental", vendor: "Demo Rentals", amountCents: 31000, date: rel(-11) },
  { id: uid(19, 7), projectId: IDS.project, category: "transportation", description: "Material pickups", vendor: "—", amountCents: 21000, date: rel(-4) },
  { id: uid(19, 8), projectId: IDS.project, category: "overhead", description: "Allocated overhead (to date)", vendor: "—", amountCents: 96000, date: rel(-1) },
];

export const invoices = [
  { id: uid(20, 1), projectId: IDS.project, number: "INV-1041", status: "paid", amountCents: 1572000, paidCents: 1572000, issued: rel(-24), due: rel(-17), memo: "Deposit (30%)" },
  { id: uid(20, 2), projectId: IDS.project, number: "INV-1048", status: "sent", amountCents: 1310000, paidCents: 0, issued: rel(-2), due: rel(5), memo: "Progress — rough-in complete (25%)" },
  { id: uid(20, 3), projectId: uid(3, 2), number: "INV-1039", status: "overdue", amountCents: 744000, paidCents: 0, issued: rel(-21), due: rel(-6), memo: "Progress — tile" },
  { id: uid(20, 4), projectId: uid(3, 2), number: "INV-1030", status: "paid", amountCents: 558000, paidCents: 558000, issued: rel(-30), due: rel(-23), memo: "Deposit" },
];

// Monthly revenue (paid invoices) for the trailing 6 months — illustrative, cents
export const monthlyRevenue = [
  { month: -5, cents: 6120000 }, { month: -4, cents: 7480000 }, { month: -3, cents: 5960000 },
  { month: -2, cents: 8830000 }, { month: -1, cents: 9210000 }, { month: 0, cents: 4440000 },
];

export const leads = [
  { id: uid(21, 1), title: "Okafor basement finish", customer: "Chidi Okafor", stage: "estimate_in_preparation", source: "website", valueCents: 6800000, probability: 50, next: "Send estimate", nextAt: rel(2), assigned: U.hannah.id, city: "Oakland" },
  { id: uid(21, 2), title: "Alvarez primary bath", customer: "M. Alvarez", stage: "consultation_scheduled", source: "referral", valueCents: 3200000, probability: 30, next: "Site consult", nextAt: rel(1, 16), assigned: U.priya.id, city: "Hayward" },
  { id: uid(21, 3), title: "Chen ADU kitchenette", customer: "L. Chen", stage: "new_lead", source: "marketplace", valueCents: 2100000, probability: 10, next: "First call", nextAt: rel(0, 15), assigned: U.hannah.id, city: "San Lorenzo" },
  { id: uid(21, 4), title: "Brooks siding repair", customer: "T. Brooks Sr.", stage: "contacted", source: "repeat", valueCents: 1150000, probability: 25, next: "Schedule site visit", nextAt: rel(3), assigned: U.priya.id, city: "San Leandro" },
  { id: uid(21, 5), title: "Patel kitchen + laundry", customer: "R. Patel", stage: "negotiation", source: "marketplace", valueCents: 7400000, probability: 65, next: "Revise cabinet allowance", nextAt: rel(1), assigned: U.hannah.id, city: "Union City" },
  { id: uid(21, 6), title: "Nguyen deck rebuild", customer: "Minh Nguyen", stage: "won", source: "repeat", valueCents: 2410000, probability: 100, next: "—", nextAt: undefined, assigned: U.priya.id, city: "Castro Valley" },
  { id: uid(21, 7), title: "Ibarra roof tear-off", customer: "J. Ibarra", stage: "lost", source: "website", valueCents: 2900000, probability: 0, next: "—", nextAt: undefined, assigned: U.hannah.id, city: "Hayward" },
  { id: uid(21, 8), title: "Moreno hall bath", customer: "E. Moreno", stage: "proposal_submitted", source: "website", valueCents: 2650000, probability: 45, next: "Follow up on proposal", nextAt: rel(2), assigned: U.priya.id, city: "Fremont" },
];
export const marketplaceLeads = [
  { id: uid(22, 1), title: "Galley kitchen refresh — cabinets & counters", city: "San Leandro", budgetCents: 3500000, posted: rel(0, 7), category: "kitchen" },
  { id: uid(22, 2), title: "Two-bath remodel, mid-range finishes", city: "Castro Valley", budgetCents: 6000000, posted: rel(-1), category: "bathroom" },
  { id: uid(22, 3), title: "Replace 400 sq ft of flooring with LVP", city: "Hayward", budgetCents: 900000, posted: rel(-2), category: "flooring" },
];

// Homeowner estimate (engine) — demo pricing source, clearly labelled
export const estimateItems = [
  { category: "demolition", description: "Remove cabinets, counters, soffits; protect adjacent rooms", qty: 1, unit: "job", unitCents: 240000, waste: 0 },
  { category: "material", description: "Shaker cabinets, painted maple (mid tier)", qty: 28, unit: "LF", unitCents: 42000, waste: 0 },
  { category: "material", description: "Quartz countertops, 3cm, fabricated & installed", qty: 62, unit: "sq ft", unitCents: 9500, waste: 8 },
  { category: "material", description: "Ceramic subway backsplash tile + setting materials", qty: 38, unit: "sq ft", unitCents: 1800, waste: 12 },
  { category: "material", description: "LVP flooring, 20 mil wear layer", qty: 208, unit: "sq ft", unitCents: 650, waste: 10 },
  { category: "labor", description: "Cabinet & trim installation", qty: 64, unit: "hr", unitCents: 8500, waste: 0 },
  { category: "labor", description: "Tile and flooring installation", qty: 40, unit: "hr", unitCents: 8000, waste: 0 },
  { category: "subcontractor", description: "Plumbing relocation & fixture set", qty: 1, unit: "job", unitCents: 420000, waste: 0 },
  { category: "subcontractor", description: "Electrical: pendants, island circuit, under-cabinet lighting", qty: 1, unit: "job", unitCents: 380000, waste: 0 },
  { category: "permit", description: "Building & electrical permits (estimate)", qty: 1, unit: "ea", unitCents: 115000, waste: 0 },
  { category: "disposal", description: "Dumpster and haul-away", qty: 1, unit: "ea", unitCents: 82000, waste: 0 },
];

export const designs = [
  { id: "warm-modern", name: "Warm Modern", image: "/demo/designs/warm-modern.svg", summary: "Rift-oak lowers, matte white uppers, warm quartz, brass pulls.", deltaCents: 310000 },
  { id: "classic-shaker", name: "Classic White Shaker", image: "/demo/designs/classic-shaker.svg", summary: "Painted white shaker, Calacatta-style quartz, subway tile.", deltaCents: 0, selected: true },
  { id: "coastal-slate", name: "Coastal Slate", image: "/demo/designs/coastal-slate.svg", summary: "Slate-blue island, white perimeter, zellige-look tile.", deltaCents: 180000 },
];

export const materials = [
  { id: uid(23, 1), category: "Cabinets", name: "Stock shaker, thermofoil", tier: "budget", unit: "LF", unitCents: 26000 },
  { id: uid(23, 2), category: "Cabinets", name: "Semi-custom shaker, painted maple", tier: "mid", unit: "LF", unitCents: 42000, selected: true },
  { id: uid(23, 3), category: "Cabinets", name: "Custom inset, rift white oak", tier: "premium", unit: "LF", unitCents: 78000 },
  { id: uid(23, 4), category: "Countertops", name: "Laminate, square edge", tier: "budget", unit: "sq ft", unitCents: 3800 },
  { id: uid(23, 5), category: "Countertops", name: "Quartz 3cm, Calacatta-style", tier: "mid", unit: "sq ft", unitCents: 9500, selected: true },
  { id: uid(23, 6), category: "Countertops", name: "Quartzite 3cm", tier: "premium", unit: "sq ft", unitCents: 15500 },
  { id: uid(23, 7), category: "Backsplash", name: "Ceramic subway 3x6", tier: "budget", unit: "sq ft", unitCents: 1800, selected: true },
  { id: uid(23, 8), category: "Backsplash", name: "Zellige-look glazed 4x4", tier: "mid", unit: "sq ft", unitCents: 3200 },
  { id: uid(23, 9), category: "Flooring", name: "LVP 20 mil", tier: "mid", unit: "sq ft", unitCents: 650, selected: true },
  { id: uid(23, 10), category: "Flooring", name: "Porcelain 24x24", tier: "premium", unit: "sq ft", unitCents: 1200 },
];

export const bids = [
  { id: IDS.bidAccepted, orgId: IDS.org, orgName: "Oak & Anchor Renovation Co.", totalCents: 5240000, timelineDays: 42, status: "accepted", rating: 4.9, reviews: 87,
    summary: "Full scope as designed; includes island electrical and pendant relocation. 2-year workmanship warranty.", exclusions: "Appliances supplied by owner. Hidden conditions billed by change order." },
  { id: IDS.bidDeclined, orgId: IDS.rivalOrg, orgName: "Summit Ridge Contracting", totalCents: 5690000, timelineDays: 35, status: "declined", rating: 4.7, reviews: 41,
    summary: "Full scope; faster schedule with two crews. 1-year warranty.", exclusions: "Permit fees billed at cost. Appliances by owner." },
];

export type DemoMessage = { id: string; conversationId: string; senderId: string; body: string; at: Rel; kind?: "text" | "image" | "voice" };
export const conversations = [
  { id: IDS.customerConversation, kind: "customer", name: "Whitfield Kitchen — with Dana", projectId: IDS.project, members: [U.dana.id, U.priya.id, U.marcus.id] },
  { id: IDS.projectChannel, kind: "project_channel", name: "#whitfield-kitchen (internal)", projectId: IDS.project, members: [U.priya.id, U.luis.id, U.tyrell.id, U.sam.id, U.marcus.id] },
  { id: IDS.crewChannel, kind: "crew_channel", name: "Crew A", projectId: undefined, members: [U.luis.id, U.tyrell.id, U.sam.id] },
  { id: IDS.orgChannel, kind: "org_channel", name: "#general", projectId: undefined, members: users.filter((u) => u.orgId === IDS.org && u.role !== "subcontractor").map((u) => u.id) },
] as const;
export const messages: DemoMessage[] = [
  { id: uid(24, 1), conversationId: IDS.customerConversation, senderId: U.priya.id, at: rel(-1, 15, 20), body: "Hi Dana — when the crew pulled the old sink base they found water damage in the subfloor. Photos and a change order are in your portal. It's about $1,850 and one extra day." },
  { id: uid(24, 2), conversationId: IDS.customerConversation, senderId: U.dana.id, at: rel(-1, 18, 4), body: "Yikes, glad you caught it. Is the leak still active?" },
  { id: uid(24, 3), conversationId: IDS.customerConversation, senderId: U.priya.id, at: rel(-1, 18, 30), body: "No — it was the old supply line, which we already replaced during rough plumbing. Joists look sound." },
  { id: uid(24, 4), conversationId: IDS.customerConversation, senderId: U.dana.id, at: rel(0, 7, 45), body: "OK. Also, can we do soft-close drawers everywhere? I approved it in the decisions tab." },
  { id: uid(24, 10), conversationId: IDS.projectChannel, senderId: U.tyrell.id, at: rel(-1, 10, 44), body: "Subfloor under the sink is soft, roughly 3x3. Photos uploaded to BB-1." },
  { id: uid(24, 11), conversationId: IDS.projectChannel, senderId: U.luis.id, at: rel(-1, 11, 5), body: "Checked it. Joists fine. Half a day for me + a sheet of 3/4 T&G." },
  { id: uid(24, 12), conversationId: IDS.projectChannel, senderId: U.priya.id, at: rel(-1, 14, 50), body: "INTERNAL: our cost is ~$1,120 incl. labor. Proposing CO at $1,850. Don't quote numbers on site, send Dana to the portal." },
  { id: uid(24, 13), conversationId: IDS.projectChannel, senderId: U.luis.id, at: rel(0, 8, 20), body: "Hinge plates on 2 uppers are wrong. Logged BB-2, supplier swapping Thursday." },
  { id: uid(24, 20), conversationId: IDS.crewChannel, senderId: U.luis.id, at: rel(0, 6, 40), body: "Morning. Uppers on the north wall today, island base after lunch. Hardwood is covered — keep it that way." },
  { id: uid(24, 21), conversationId: IDS.crewChannel, senderId: U.sam.id, at: rel(0, 6, 52), body: "👍 bringing the long level" },
  { id: uid(24, 30), conversationId: IDS.orgChannel, senderId: U.grace.id, at: rel(-1, 16), body: "Timesheets for last week are due Monday 10am. Reminder: request a correction in the Crew app if you forgot to clock out." },
];

export const photos = [
  { id: uid(25, 1), projectId: IDS.project, src: "/demo/photos/before-kitchen.svg", caption: "Existing kitchen — before demo", kind: "before", phase: "Pre-construction", at: rel(-26), by: U.priya.id, customerVisible: true },
  { id: uid(25, 2), projectId: IDS.project, src: "/demo/photos/demo-complete.svg", caption: "Demolition complete, soffits removed", kind: "progress", phase: "Demolition", at: rel(-11, 15), by: U.tyrell.id, customerVisible: true },
  { id: uid(25, 3), projectId: IDS.project, src: "/demo/photos/subfloor-damage.svg", caption: "Soft subfloor at sink wall (BB-1)", kind: "issue", phase: "Repairs", at: rel(-1, 10, 40), by: U.tyrell.id, customerVisible: true, issueId: IDS.issueSubfloor },
  { id: uid(25, 4), projectId: IDS.project, src: "/demo/photos/base-cabinets.svg", caption: "West wall base cabinets set and leveled", kind: "progress", phase: "Cabinets", at: rel(0, 10, 5), by: U.sam.id, customerVisible: true },
];

export const dailyReports = [
  { id: uid(26, 1), projectId: IDS.project, date: rel(-1), status: "published", aiGenerated: true, publishedBy: U.priya.id,
    summary: "3 crew on site, 24.0 crew-hours. Finished drywall touch-ups at soffit line. Discovered water-damaged subfloor at sink wall (BB-1); CO #1 proposed.",
    customerSummary: "Drywall patching is complete. While preparing the sink wall we found some old water damage under the floor — details and a proposed fix are in your Change Orders tab.",
    sourceRefs: 7 },
  { id: uid(26, 2), projectId: IDS.project, date: rel(0), status: "draft", aiGenerated: true, publishedBy: undefined,
    summary: "Draft — generated from 3 open shifts, 2 completed tasks, 1 new issue (BB-2) and 1 photo. Review before publishing.",
    customerSummary: undefined, sourceRefs: 6 },
];

export const equipment = [
  { id: uid(27, 1), name: "Festool CT dust extractor", category: "Dust control", status: "assigned", projectId: IDS.project, dailyCents: 2500 },
  { id: uid(27, 2), name: "Rotary laser level", category: "Layout", status: "assigned", projectId: IDS.project, dailyCents: 1800 },
  { id: uid(27, 3), name: "Wet tile saw 10\"", category: "Tile", status: "assigned", projectId: uid(3, 2), dailyCents: 2200 },
  { id: uid(27, 4), name: "Ford Transit — Van 2", category: "Vehicle", status: "available", projectId: undefined, dailyCents: 9500 },
  { id: uid(27, 5), name: "Track saw", category: "Cutting", status: "maintenance", projectId: undefined, dailyCents: 1500 },
];

export const deliveries = [
  { id: uid(28, 1), projectId: IDS.project, supplier: "Demo Flooring Depot", items: "LVP flooring (230 sq ft incl. waste)", at: rel(1, 7, 30), status: "ordered" },
  { id: uid(28, 2), projectId: IDS.project, supplier: "Demo Stone Fabricators", items: "Quartz countertops (after template)", at: rel(12, 9), status: "ordered" },
  { id: uid(28, 3), projectId: uid(3, 2), supplier: "Demo Plumbing Supply", items: "Replacement shower valve trim", at: rel(2, 10), status: "ordered" },
];

export const activitySeed = [
  { kind: "photo", title: "West wall base cabinets set and leveled", actor: U.sam.id, at: rel(0, 10, 5), customerVisible: true },
  { kind: "task_completed", title: "Completed: Shim and level base cabinets — west wall", actor: U.sam.id, at: rel(0, 9, 50), customerVisible: true },
  { kind: "issue_opened", title: "Issue BB-2: Upper cabinet hinge plates don't match spec", actor: U.luis.id, at: rel(0, 8, 15), customerVisible: false },
  { kind: "task_completed", title: "Completed: Protect dining room hardwood", actor: U.sam.id, at: rel(0, 7, 25), customerVisible: false },
  { kind: "arrival", title: "Sam Patel clocked in", actor: U.sam.id, at: rel(0, 7, 1), customerVisible: false },
  { kind: "arrival", title: "Luis Ortega clocked in", actor: U.luis.id, at: rel(0, 6, 55), customerVisible: false },
  { kind: "daily_report", title: "Daily report published", actor: U.priya.id, at: rel(-1, 17, 30), customerVisible: true },
  { kind: "change_order", title: "Change order #1 proposed: Replace water-damaged subfloor at sink wall", actor: U.priya.id, at: rel(-1, 15, 10), customerVisible: true },
  { kind: "issue_opened", title: "Issue BB-1: Water damage in subfloor beneath sink base", actor: U.tyrell.id, at: rel(-1, 10, 42), customerVisible: true },
  { kind: "milestone", title: "Rough-in complete", actor: U.priya.id, at: rel(-8, 16), customerVisible: true },
] as const;

export const contractDraft = {
  id: IDS.contract, status: "signed", version: 1, totalCents: 5240000, signed: rel(-24),
  note: "Demonstration agreement. Any production contract template requires review by a licensed attorney in the relevant jurisdiction.",
};

export const DEMO_DISCLAIMER = "Fictional demonstration data. Prices are illustrative, not current market rates.";

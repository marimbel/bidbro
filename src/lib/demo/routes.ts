// Static route params for dynamic segments (plain module so server components can import it).
import { IDS, projects } from "./dataset";
export const PRO_SECTIONS = ["leads", "customers", "estimates", "promotions", "crew", "materials", "equipment", "contracts", "invoices", "expenses", "settings"] as const;
export const ORG_PROJECT_IDS = projects.filter((p) => p.orgId === IDS.org).map((p) => p.id);

/** Seeded projects have prerendered pages; projects created during a session use the query-string view. */
export const projectHref = (id: string) => (ORG_PROJECT_IDS.includes(id) ? `/pro/projects/${id}` : `/pro/projects/view?id=${encodeURIComponent(id)}`);

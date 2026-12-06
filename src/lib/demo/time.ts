// Relative timestamps keep the demo looking current: "day 0" is always today.
/** `past`: never later than 30 minutes ago (for open shifts seeded "today", so they never start in the future). */
export type Rel = { d: number; h?: number; m?: number; past?: boolean };

export const rel = (d: number, h = 0, m = 0): Rel => ({ d, h, m });

export function relToDate(r: Rel, now = new Date()): Date {
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() + r.d);
  base.setHours(r.h ?? 0, r.m ?? 0, 0, 0);
  if (r.past && base.getTime() > now.getTime() - 30 * 60_000) return new Date(now.getTime() - 30 * 60_000);
  return base;
}

export const relToIso = (r: Rel, now?: Date) => relToDate(r, now).toISOString();

export function relToDateString(r: Rel, now?: Date): string {
  const d = relToDate(r, now);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// SQL expressions for the seed generator (evaluated in the database's timezone at seed time).
export const relToSqlTs = (r: Rel) => {
  const t = `(date_trunc('day', now()) + interval '${r.d} days ${r.h ?? 0} hours ${r.m ?? 0} minutes')`;
  return r.past ? `least(${t}, now() - interval '30 minutes')` : t;
};
export const relToSqlDate = (r: Rel) => `(current_date + ${r.d})`;

/** Monday of the week containing `date` (local time). */
export function weekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - dow);
  return d;
}

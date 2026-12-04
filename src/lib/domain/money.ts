// Integer-cent money helpers. Never use floating point for stored amounts.

export type Cents = number;

export function assertCents(v: number, label = "amount"): asserts v is Cents {
  if (!Number.isSafeInteger(v)) throw new Error(`${label} must be an integer number of cents, got ${v}`);
}

/** Multiply cents by a percentage expressed in basis points (1% = 100 bp), rounding half away from zero. */
export function applyBasisPoints(cents: Cents, bp: number): Cents {
  assertCents(cents);
  if (!Number.isInteger(bp)) throw new Error("basis points must be an integer");
  const product = cents * bp;
  const q = Math.trunc(product / 10000);
  const r = product - q * 10000;
  return Math.abs(r) * 2 >= 10000 ? q + Math.sign(product) : q;
}

/** Convert a percentage like 12.5 to basis points exactly (supports up to 2 decimals). */
export const pctToBp = (pct: number): number => Math.round(pct * 100);

/** cents × quantity where quantity may have up to 3 decimals (e.g. 62.5 sq ft). */
export function multiplyQuantity(unitCents: Cents, quantity: number): Cents {
  assertCents(unitCents);
  const milli = Math.round(quantity * 1000);
  const product = unitCents * milli;
  const q = Math.trunc(product / 1000);
  const r = product - q * 1000;
  return Math.abs(r) * 2 >= 1000 ? q + Math.sign(product) : q;
}

export const sumCents = (values: Cents[]): Cents => values.reduce((a, b) => { assertCents(b); return a + b; }, 0);

/** Ratio in basis points (e.g. margin), rounded; returns null when the denominator is zero. */
export function ratioBp(numerator: Cents, denominator: Cents): number | null {
  if (denominator === 0) return null;
  return Math.round((numerator * 10000) / denominator);
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const formatCents = (c: Cents, opts: { whole?: boolean } = {}) => (opts.whole ? usd0 : usd).format(c / 100);
export const formatCentsCompact = (c: Cents) => {
  const d = Math.abs(c) / 100;
  const s = d >= 1_000_000 ? `$${(d / 1_000_000).toFixed(1)}M` : d >= 10_000 ? `$${Math.round(d / 1000)}k` : d >= 1000 ? `$${(d / 1000).toFixed(1)}k` : `$${Math.round(d)}`;
  return c < 0 ? `-${s}` : s;
};
export const formatBp = (bp: number | null) => (bp === null ? "—" : `${(bp / 100).toFixed(1)}%`);

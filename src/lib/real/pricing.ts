// Deterministic pricing math over Gemini's search-grounded material list. The model finds products and listed prices;
// quantities, waste, totals and ranges are computed here in integer cents.
import { multiplyQuantity } from "@/lib/domain/money";
import type { MaterialLine, PricedLine } from "./schemas";

/** Retailers we link to without a warning. Other domains are shown but flagged for the user to check. */
export const TRUSTED_SUPPLIERS = [
  "homedepot.com", "lowes.com", "flooranddecor.com", "build.com", "ferguson.com", "wayfair.com", "acehardware.com", "tileshop.com",
  "ikea.com", "costco.com", "menards.com", "lumberliquidators.com", "llflooring.com", "bedrosians.com", "emser.com", "daltile.com",
  "kohler.com", "moen.com", "delta.com", "sherwin-williams.com", "benjaminmoore.com", "behr.com", "rejuvenation.com", "potterybarn.com",
  "westelm.com", "cb2.com", "crateandbarrel.com", "lumens.com", "ylighting.com", "amazon.com", "target.com", "overstock.com", "zoro.com", "grainger.com",
];

export function isTrustedSupplier(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    return TRUSTED_SUPPLIERS.some((d) => host === d || host.endsWith("." + d));
  } catch { return false; }
}

/** Only http(s) links; drops javascript:, data:, search-redirect wrappers etc. */
export function isSafeLink(url: string) {
  try { const u = new URL(url); return (u.protocol === "https:" || u.protocol === "http:") && !u.hostname.includes("vertexaisearch"); } catch { return false; }
}

export const dollarsToCents = (d: number) => Math.round(d * 100);

export function priceLines(lines: MaterialLine[]): { lines: PricedLine[]; totals: { lowCents: number; highCents: number; linesWithoutPrice: number } } {
  let low = 0, high = 0, missing = 0;
  const priced = lines.map((l) => {
    const extendedQuantity = Math.round(l.quantity * (1 + l.wastePct / 100) * 1000) / 1000;
    const offers = l.offers.filter((o) => isSafeLink(o.url)).map((o) => {
      const priceCents = dollarsToCents(o.price);
      return { ...o, priceCents, trustedDomain: isTrustedSupplier(o.url), extendedCents: multiplyQuantity(priceCents, extendedQuantity) };
    }).filter((o) => o.priceCents > 0).sort((a, b) => a.extendedCents - b.extendedCents);
    const lowCents = offers[0]?.extendedCents ?? null;
    const highCents = offers.at(-1)?.extendedCents ?? null;
    if (lowCents === null) missing++; else { low += lowCents; high += highCents!; }
    return { ...l, extendedQuantity, offers, lowCents, highCents };
  });
  return { lines: priced, totals: { lowCents: low, highCents: high, linesWithoutPrice: missing } };
}

export function areaSqft(lengthFt?: number, widthFt?: number) {
  return lengthFt && widthFt ? Math.round(lengthFt * widthFt) : undefined;
}

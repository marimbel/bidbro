// Modular pricing engine. Inputs are structured line items with explicit sources; markups are basis points.
// Never invents prices: every line must reference a pricing source (or be marked as a contractor override).
import { z } from "zod";
import { applyBasisPoints, multiplyQuantity, pctToBp, sumCents, type Cents } from "./money";

export const PricingLineSchema = z.object({
  category: z.enum(["labor", "material", "equipment", "demolition", "disposal", "delivery", "permit", "inspection", "subcontractor", "other"]),
  description: z.string().min(1),
  quantity: z.number().nonnegative(),
  unit: z.string().min(1),
  unitCents: z.number().int().nonnegative(),
  wastePct: z.number().min(0).max(100).default(0),
  taxable: z.boolean().default(false),
  sourceId: z.string().min(1),
  confidence: z.enum(["low", "medium", "high"]).default("medium"),
});
export type PricingLine = z.input<typeof PricingLineSchema>;

export const PricingInputSchema = z.object({
  location: z.object({ city: z.string(), region: z.string(), postalCode: z.string().optional() }),
  lines: z.array(PricingLineSchema).min(1),
  overheadPct: z.number().min(0).max(100).default(10),
  profitPct: z.number().min(0).max(100).default(10),
  contingencyPct: z.number().min(0).max(50).default(5),
  salesTaxPct: z.number().min(0).max(20).default(0), // applied to taxable material only; jurisdiction-specific rate must come from a source
  rangePct: z.number().min(0).max(50).default(12),    // +/- band shown to homeowners
});
export type PricingInput = z.input<typeof PricingInputSchema>;

export type PricedLine = Required<Omit<PricingLine, "wastePct" | "taxable" | "confidence">> & {
  wastePct: number; taxable: boolean; confidence: "low" | "medium" | "high"; extendedQuantity: number; totalCents: Cents;
};

export function priceEstimate(raw: PricingInput) {
  const input = PricingInputSchema.parse(raw);
  const lines: PricedLine[] = input.lines.map((l) => {
    const extendedQuantity = Math.round(l.quantity * (1 + l.wastePct / 100) * 1000) / 1000;
    return { ...l, extendedQuantity, totalCents: multiplyQuantity(l.unitCents, extendedQuantity) };
  });
  const subtotal = sumCents(lines.map((l) => l.totalCents));
  const overhead = applyBasisPoints(subtotal, pctToBp(input.overheadPct));
  const profit = applyBasisPoints(subtotal + overhead, pctToBp(input.profitPct));
  const contingency = applyBasisPoints(subtotal, pctToBp(input.contingencyPct));
  const taxableBase = sumCents(lines.filter((l) => l.taxable).map((l) => l.totalCents));
  const tax = applyBasisPoints(taxableBase, pctToBp(input.salesTaxPct));
  const total = subtotal + overhead + profit + contingency + tax;
  const band = applyBasisPoints(total, pctToBp(input.rangePct));
  const byCategory = lines.reduce<Record<string, Cents>>((acc, l) => ({ ...acc, [l.category]: (acc[l.category] ?? 0) + l.totalCents }), {});
  const lowConfidenceShareBp = subtotal ? Math.round((sumCents(lines.filter((l) => l.confidence === "low").map((l) => l.totalCents)) * 10000) / subtotal) : 0;
  return { lines, subtotal, overhead, profit, contingency, tax, total, low: total - band, high: total + band, byCategory, lowConfidenceShareBp, location: input.location };
}

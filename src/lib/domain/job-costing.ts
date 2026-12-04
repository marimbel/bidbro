// Job costing: estimated vs actual. All amounts are integer cents; no AI arithmetic is used.
import { ratioBp, sumCents, type Cents } from "./money";

export const COST_CATEGORIES = ["labor", "material", "subcontractor", "equipment", "permit", "disposal", "transportation", "overhead", "other"] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

export type JobCostInput = {
  originalContractCents: Cents;
  approvedChangeOrdersCents: Cents;            // sum of approved CO amounts
  budget: Partial<Record<CostCategory, Cents>>; // estimated cost basis (original + approved CO internal costs)
  actual: Partial<Record<CostCategory, Cents>>; // actual cost to date (labor from time × burdened rates)
  projectedRemaining?: Partial<Record<CostCategory, Cents>>; // explicit forecasts; defaults to max(budget - actual, 0)
  estimatedLaborMinutes?: number;
  actualLaborMinutes?: number;
};

export type CategoryLine = { category: CostCategory; budget: Cents; actual: Cents; remaining: Cents; forecast: Cents; variance: Cents };

export type JobCostResult = {
  originalContractCents: Cents;
  currentContractCents: Cents;
  totalBudgetCents: Cents;
  totalActualCents: Cents;
  costToCompleteCents: Cents;
  estimatedFinalCostCents: Cents;
  grossProfitCents: Cents;
  grossMarginBp: number | null;
  budgetVarianceCents: Cents;   // positive = under budget (favorable)
  laborVarianceCents: Cents;
  materialVarianceCents: Cents;
  laborHoursVarianceMinutes: number | null;
  percentCostComplete: number | null; // bp
  lines: CategoryLine[];
};

export function computeJobCost(input: JobCostInput): JobCostResult {
  const lines: CategoryLine[] = COST_CATEGORIES.map((category) => {
    const budget = input.budget[category] ?? 0;
    const actual = input.actual[category] ?? 0;
    const remaining = input.projectedRemaining?.[category] ?? Math.max(budget - actual, 0); // undefined entries fall back to budget burn-down
    const forecast = actual + remaining;
    return { category, budget, actual, remaining, forecast, variance: budget - forecast };
  }).filter((l) => l.budget || l.actual || l.remaining);

  const currentContractCents = input.originalContractCents + input.approvedChangeOrdersCents;
  const totalBudgetCents = sumCents(lines.map((l) => l.budget));
  const totalActualCents = sumCents(lines.map((l) => l.actual));
  const costToCompleteCents = sumCents(lines.map((l) => l.remaining));
  const estimatedFinalCostCents = totalActualCents + costToCompleteCents;
  const grossProfitCents = currentContractCents - estimatedFinalCostCents;
  const line = (c: CostCategory) => lines.find((l) => l.category === c);

  return {
    originalContractCents: input.originalContractCents,
    currentContractCents,
    totalBudgetCents,
    totalActualCents,
    costToCompleteCents,
    estimatedFinalCostCents,
    grossProfitCents,
    grossMarginBp: ratioBp(grossProfitCents, currentContractCents),
    budgetVarianceCents: totalBudgetCents - estimatedFinalCostCents,
    laborVarianceCents: line("labor")?.variance ?? 0,
    materialVarianceCents: line("material")?.variance ?? 0,
    laborHoursVarianceMinutes:
      input.estimatedLaborMinutes != null && input.actualLaborMinutes != null ? input.estimatedLaborMinutes - input.actualLaborMinutes : null,
    percentCostComplete: ratioBp(totalActualCents, estimatedFinalCostCents),
    lines,
  };
}

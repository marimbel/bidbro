import { describe, expect, it } from "vitest";
import { applyBasisPoints, multiplyQuantity, ratioBp } from "@/lib/domain/money";
import { assertTransition, laborCostCents, summarize, weeklyOvertimeMinutes } from "@/lib/domain/time-tracking";
import { computeJobCost } from "@/lib/domain/job-costing";
import { priceEstimate } from "@/lib/domain/pricing-engine";
import { buildWhitfieldJobCost } from "@/lib/demo/selectors";

describe("money", () => {
  it("rounds basis points half away from zero with integers only", () => {
    expect(applyBasisPoints(1005, 5000)).toBe(503);
    expect(applyBasisPoints(-1005, 5000)).toBe(-503);
    expect(applyBasisPoints(999, 1)).toBe(0);
    expect(() => applyBasisPoints(10.5, 100)).toThrow();
  });
  it("multiplies fractional quantities without float drift", () => {
    expect(multiplyQuantity(9500, 66.96)).toBe(636120);
    expect(multiplyQuantity(1, 0.1 + 0.2)).toBe(0);
    expect(multiplyQuantity(333, 3)).toBe(999);
  });
  it("returns null margin for zero revenue", () => expect(ratioBp(100, 0)).toBeNull());
});

describe("time tracking", () => {
  const d = (h: number, m = 0) => new Date(2026, 11, 1, h, m);
  it("summarizes work and breaks per project", () => {
    const s = summarize([
      { userId: "u", projectId: "p1", kind: "work", startedAt: d(7), endedAt: d(12) },
      { userId: "u", projectId: null, kind: "break", startedAt: d(12), endedAt: d(12, 30) },
      { userId: "u", projectId: "p2", kind: "work", startedAt: d(12, 30), endedAt: d(15, 30) },
    ]);
    expect(s.workMinutes).toBe(480);
    expect(s.breakMinutes).toBe(30);
    expect(s.byProject.get("p2")).toBe(180);
  });
  it("computes burdened labor in cents", () => {
    expect(laborCostCents(480, 3400, 28)).toBe(34816); // 8h × $34 × 1.28
    expect(laborCostCents(0, 3400, 28)).toBe(0);
  });
  it("flags weekly overtime above 40 hours only", () => {
    expect(weeklyOvertimeMinutes(2400)).toBe(0);
    expect(weeklyOvertimeMinutes(2530)).toBe(130);
  });
  it("rejects invalid clock transitions", () => {
    expect(() => assertTransition("working", "clock_in")).toThrow();
    expect(() => assertTransition("off", "break_start")).toThrow();
    expect(() => assertTransition("on_break", "break_end")).not.toThrow();
  });
});

describe("job costing", () => {
  it("computes contract value, forecast and margin deterministically", () => {
    const r = computeJobCost({
      originalContractCents: 1_000_000,
      approvedChangeOrdersCents: 50_000,
      budget: { labor: 300_000, material: 400_000 },
      actual: { labor: 200_000, material: 450_000 },
    });
    expect(r.currentContractCents).toBe(1_050_000);
    expect(r.estimatedFinalCostCents).toBe(200_000 + 100_000 + 450_000);
    expect(r.grossProfitCents).toBe(300_000);
    expect(r.grossMarginBp).toBe(2857);
    expect(r.materialVarianceCents).toBe(-50_000);
  });
  it("demo job cost is internally consistent", () => {
    const r = buildWhitfieldJobCost({ coApproved: false });
    expect(r.currentContractCents).toBe(5_240_000);
    expect(r.grossMarginBp).toBeGreaterThan(1000);
    const approved = buildWhitfieldJobCost({ coApproved: true });
    expect(approved.currentContractCents).toBe(5_425_000);
  });
});

describe("pricing engine", () => {
  it("applies waste, overhead, profit, contingency and taxable materials", () => {
    const r = priceEstimate({
      location: { city: "San Leandro", region: "CA" },
      lines: [
        { category: "material", description: "Tile", quantity: 100, unit: "sq ft", unitCents: 1000, wastePct: 10, taxable: true, sourceId: "demo" },
        { category: "labor", description: "Install", quantity: 10, unit: "hr", unitCents: 8000, sourceId: "demo" },
      ],
      overheadPct: 10, profitPct: 10, contingencyPct: 5, salesTaxPct: 10,
    });
    expect(r.subtotal).toBe(110_000 + 80_000);
    expect(r.overhead).toBe(19_000);
    expect(r.profit).toBe(20_900);
    expect(r.contingency).toBe(9_500);
    expect(r.tax).toBe(11_000);
    expect(r.total).toBe(190_000 + 19_000 + 20_900 + 9_500 + 11_000);
    expect(r.low).toBeLessThan(r.total);
  });
  it("rejects lines without a pricing source", () => {
    expect(() => priceEstimate({ location: { city: "x", region: "CA" }, lines: [{ category: "labor", description: "x", quantity: 1, unit: "hr", unitCents: 1, sourceId: "" }] })).toThrow();
  });
});

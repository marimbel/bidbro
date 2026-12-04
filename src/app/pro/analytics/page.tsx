"use client";
import { useEffect, useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import { buildWhitfieldJobCost, laborActuals } from "@/lib/demo/selectors";
import * as D from "@/lib/demo/dataset";
import { formatBp, formatCents } from "@/lib/domain/money";
import { formatMinutes } from "@/lib/domain/time-tracking";
import { cn, titleCase } from "@/lib/utils";

export default function Analytics() {
  const { state, dispatch } = useDemo();
  const jc = useMemo(() => buildWhitfieldJobCost({ state }), [state]);
  const labor = useMemo(() => laborActuals(state, D.IDS.project), [state]);
  useEffect(() => { if (!state.workflow.profitReviewed && state.workflow.coApproved) dispatch({ type: "workflow", key: "profitReviewed" }); }, [state.workflow, dispatch]);
  const chart = jc.lines.map((l) => ({ category: titleCase(l.category), Budget: l.budget / 100, Actual: l.actual / 100, Forecast: l.forecast / 100 }));
  const v = (c: number) => <span className={cn("tabular", c < 0 ? "text-danger" : "text-success")}>{c >= 0 ? "+" : ""}{formatCents(c, { whole: true })}</span>;

  return (
    <>
      <PageHeader eyebrow="Job costing" title="Whitfield Kitchen Remodel" description="Estimated vs. actual cost. Labor = server-recorded time × burdened rates; other categories = recorded expenses. Calculated in integer cents — no AI arithmetic." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          ["Original contract", formatCents(jc.originalContractCents, { whole: true })],
          ["Current contract", formatCents(jc.currentContractCents, { whole: true })],
          ["Actual cost to date", formatCents(jc.totalActualCents, { whole: true })],
          ["Cost to complete", formatCents(jc.costToCompleteCents, { whole: true })],
          ["Est. final cost", formatCents(jc.estimatedFinalCostCents, { whole: true })],
          ["Gross profit · margin", `${formatCents(jc.grossProfitCents, { whole: true })} · ${formatBp(jc.grossMarginBp)}`],
        ].map(([l, val]) => <Card key={l} className="p-3"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-lg font-semibold tabular">{val}</p></Card>)}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Budget vs. actual vs. forecast" description="By cost category" />
          <CardBody className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: 8 }}>
                <CartesianGrid vertical={false} stroke="#DFE5EB" />
                <XAxis dataKey="category" tickLine={false} axisLine={false} fontSize={11} stroke="#667585" interval={0} />
                <YAxis tickFormatter={(x) => `$${x / 1000}k`} tickLine={false} axisLine={false} fontSize={12} stroke="#667585" width={48} />
                <Tooltip formatter={(x) => formatCents(Number(x) * 100, { whole: true })} cursor={{ fill: "#DCE7EF66" }} />
                <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="Budget" fill="#DCE7EF" stroke="#64849D" radius={[3, 3, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="Actual" fill="#344F68" radius={[3, 3, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="Forecast" fill="#E8B65D" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Variances" description="Positive = favorable" />
          <CardBody className="space-y-3 text-sm">
            <div className="flex justify-between"><span>Budget variance</span>{v(jc.budgetVarianceCents)}</div>
            <div className="flex justify-between"><span>Labor variance</span>{v(jc.laborVarianceCents)}</div>
            <div className="flex justify-between"><span>Material variance</span>{v(jc.materialVarianceCents)}</div>
            <div className="flex justify-between"><span>Labor hours used</span><span className="tabular">{formatMinutes(labor.minutes)} of {formatMinutes(D.estimatedLaborMinutes)}</span></div>
            <div className="flex justify-between"><span>Approved change orders</span><span className="tabular">{formatCents(jc.currentContractCents - jc.originalContractCents, { whole: true })}</span></div>
            <p className="border-t border-line pt-3 text-xs text-muted">Payroll burden and overhead allocation use company settings (28% burden in demo). Figures are fictional.</p>
          </CardBody>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader title="Cost lines" />
        <Table head={["Category", "Budget", "Actual", "Remaining", "Forecast", "Variance"]} rows={jc.lines.map((l) => [
          titleCase(l.category), <span key="b" className="tabular">{formatCents(l.budget, { whole: true })}</span>, <span key="a" className="tabular">{formatCents(l.actual, { whole: true })}</span>,
          <span key="r" className="tabular">{formatCents(l.remaining, { whole: true })}</span>, <span key="f" className="tabular">{formatCents(l.forecast, { whole: true })}</span>, v(l.variance)])} />
      </Card>
      <Card className="mt-4">
        <CardHeader title="Labor by employee" description="Restricted: visible to roles with finance or pay-rate permission" />
        <Table head={["Employee", "Hours on project", "Burdened cost"]} rows={[...labor.byUser.entries()].map(([id, x]) => [D.users.find((u) => u.id === id)?.fullName, <span key="h" className="tabular">{formatMinutes(x.minutes)}</span>, <span key="c" className="tabular">{formatCents(x.cents)}</span>])} />
      </Card>
    </>
  );
}

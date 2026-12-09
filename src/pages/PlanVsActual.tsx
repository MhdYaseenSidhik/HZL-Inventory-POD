import { useMemo, useState } from 'react'
import { useDataset } from '../data/useDataset'
import { useFilters } from '../lib/urlState'
import { aggregatePlan, filterPlan, type PlanAgg } from '../data/selectors/plan'
import { PageHeader, Section, Segmented, Badge, label } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { DataTable, type Col } from '../components/ui/DataTable'
import { BarsChart } from '../components/charts/BarsChart'
import { EmptyState } from '../components/ui/States'
import { formatInr, formatInrFull, formatPct } from '../data/format'
import type { PlanRow } from '../data/types'

export default function PlanVsActual() {
  const state = useDataset('plan_vs_actual')
  const [f] = useFilters()
  const [sd, setSd] = useState(false)
  return (
    <>
      <PageHeader title="Plan versus actual" subtitle={<>Business plan against purchase orders and goods receipts. <Badge tone="info">Value-based · INR</Badge> This source has no quantities.</>} />
      <FilterBar show={{ type: true, group: true, months: true }} />
      <Gate state={state} name="plan vs actual">{(d) => <Body rows={d.rows} f={f} sd={sd} setSd={setSd} />}</Gate>
    </>
  )
}

function Body({ rows, f, sd, setSd }: { rows: PlanRow[]; f: ReturnType<typeof useFilters>[0]; sd: boolean; setSd: (b: boolean) => void }) {
  const list = useMemo(() => filterPlan(rows, f, sd), [rows, f, sd])
  const byMonth = useMemo(() => aggregatePlan(list, 'month'), [list])
  const byGroup = useMemo(() => aggregatePlan(list, 'materialGroup'), [list])
  const byType = useMemo(() => aggregatePlan(list, 'materialType'), [list])
  const cols = (head: string, fmt: (k: string) => string): Col<PlanAgg>[] => [
    { id: 'k', header: head, sort: (a) => a.key, cell: (a) => fmt(a.key) },
    { id: 'plan', header: 'Plan (INR)', numeric: true, sort: (a) => a.planValueInr, cell: (a) => <span title={formatInrFull(a.planValueInr)}>{formatInr(a.planValueInr)}</span> },
    { id: 'po', header: 'PO (INR)', numeric: true, sort: (a) => a.actualPoValueInr, cell: (a) => <span title={formatInrFull(a.actualPoValueInr)}>{formatInr(a.actualPoValueInr)}</span> },
    { id: 'gr', header: 'GR (INR)', numeric: true, sort: (a) => a.actualGrValueInr, cell: (a) => <span title={formatInrFull(a.actualGrValueInr)}>{formatInr(a.actualGrValueInr)}</span> },
    { id: 'var', header: 'Variance (INR)', numeric: true, sort: (a) => a.varianceInr, cell: (a) => <span title={formatInrFull(a.varianceInr)}>{formatInr(a.varianceInr)}</span> },
    { id: 'pct', header: 'Variance %', numeric: true, sort: (a) => a.variancePct ?? 0, cell: (a) => formatPct(a.variancePct) },
  ]
  if (!list.length) return <EmptyState title="No plan data matches" hint="Widen the month range or clear the filters." />
  const totals = byType.reduce((t, a) => ({ plan: t.plan + a.planValueInr, po: t.po + a.actualPoValueInr, gr: t.gr + a.actualGrValueInr, v: t.v + a.varianceInr }), { plan: 0, po: 0, gr: 0, v: 0 })
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="plan-totals">
        {([['Plan', totals.plan], ['PO', totals.po], ['GR', totals.gr], ['Variance (PO - plan)', totals.v]] as const).map(([k, v]) => (
          <div key={k} className="card p-4"><div className="text-xs font-medium text-muted">{k} (INR)</div><div className="num text-xl font-semibold" title={formatInrFull(v)}>{formatInr(v)}</div></div>
        ))}
      </div>
      <Section title="By month" subtitle="Plan, PO and GR value (INR); the line is the variance" actions={<Segmented label="Shutdown-driven" value={sd ? 'sd' : 'all'} onChange={(v) => setSd(v === 'sd')} options={[{ value: 'all', label: 'All rows' }, { value: 'sd', label: 'Shutdown-driven only' }]} />}>
        <BarsChart label="Plan, PO and GR value by month" unit="INR" categories={byMonth.map((a) => a.key)} height={300} formatter={(v) => formatInr(v)}
          series={[{ name: 'Plan', data: byMonth.map((a) => a.planValueInr), color: 'actual' }, { name: 'PO', data: byMonth.map((a) => a.actualPoValueInr), color: 'accent' }, { name: 'GR', data: byMonth.map((a) => a.actualGrValueInr), color: 'success' }, { name: 'Variance', type: 'line', data: byMonth.map((a) => a.varianceInr), color: 'danger' }]} />
        <div className="mt-4"><DataTable caption="Plan versus actual by month" rows={byMonth} cols={cols('Month', (k) => k)} rowKey={(a) => a.key} maxHeight="20rem" /></div>
      </Section>
      <Section title="By material group" subtitle="Variance % is the summed variance over the summed plan; n/a when the plan is 0">
        <DataTable caption="Plan versus actual by material group" rows={byGroup} cols={cols('Material group', label)} rowKey={(a) => a.key} maxHeight="24rem" />
      </Section>
      <Section title="By material type">
        <DataTable caption="Plan versus actual by material type" rows={byType} cols={cols('Material type', (k) => k)} rowKey={(a) => a.key} maxHeight="12rem" />
      </Section>
    </div>
  )
}

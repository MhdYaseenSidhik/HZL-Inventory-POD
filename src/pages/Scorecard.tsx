import { useMemo, useState } from 'react'
import { useCore } from '../data/CoreData'
import { useFilters } from '../lib/urlState'
import { kpiPlantId, kpiSeries, kpiSummary, latestMonth, kpiTone } from '../data/selectors/kpi'
import { PageHeader, Section, TONE_CLASS } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { KpiNotice } from '../components/kpi/KpiNotice'
import { DeltaBadge } from '../components/kpi/KpiTile'
import { Sparkline } from '../components/charts/Sparkline'
import { DataTable, type Col } from '../components/ui/DataTable'
import { BarsChart } from '../components/charts/BarsChart'
import { formatKpi, formatKpiFull, formatMonth } from '../data/format'
import type { KpiDef } from '../data/types'
import { ALL_PLANTS } from '../data/types'

interface Row { def: KpiDef; s: ReturnType<typeof kpiSummary>; spark: number[] }

export default function Scorecard() {
  const { kpis, manifest } = useCore()
  const [f] = useFilters()
  const plantId = kpiPlantId(f.plant)
  const month = f.to || latestMonth(kpis.rows)
  const [sel, setSel] = useState('GROSS_INVENTORY_VALUE_INR')

  const rows: Row[] = useMemo(
    () => kpis.catalog.map((def) => {
      const series = kpiSeries(kpis.rows, plantId, def.code)
      return { def, s: kpiSummary(series, month), spark: series.filter((p) => p.month <= month).slice(-24).map((p) => p.value) }
    }),
    [kpis, plantId, month],
  )
  const cols: Col<Row>[] = [
    { id: 'kpi', header: 'KPI', width: 'minmax(14rem,2fr)', sort: (r) => r.def.label, cell: (r) => <span title={r.def.definition}>{r.def.label}</span> },
    { id: 'unit', header: 'Unit', width: '5rem', cell: (r) => r.def.uom },
    { id: 'value', header: 'Latest', width: '9rem', numeric: true, sort: (r) => r.s.value ?? -1, cell: (r) => <span title={formatKpiFull(r.s.value, r.def.uom)}>{formatKpi(r.s.value, r.def.uom)}</span> },
    { id: 'mom', header: 'vs prior month', width: '9rem', numeric: true, sort: (r) => r.s.prevDeltaPct ?? 0, cell: (r) => <DeltaBadge def={r.def} delta={r.s.prevDelta} pct={r.s.prevDeltaPct} /> },
    { id: 'yoy', header: 'vs same month last year', width: '11rem', numeric: true, sort: (r) => r.s.yoyDeltaPct ?? 0, cell: (r) => <DeltaBadge def={r.def} delta={r.s.yoyDelta} pct={r.s.yoyDeltaPct} /> },
    { id: 'dir', header: 'Direction', width: '9rem', cell: (r) => r.def.direction.replace(/_/g, ' ') },
    { id: 'trend', header: 'Trend (24 m)', width: '8rem', cell: (r) => <Sparkline values={r.spark} className={TONE_CLASS[kpiTone(r.def.direction, r.s.prevDelta)]} /> },
  ]
  const chosen = rows.find((r) => r.def.code === sel)?.def ?? kpis.catalog[0]
  const plantSeries = kpiSeries(kpis.rows, f.plant === 'ALL' ? ALL_PLANTS : f.plant, chosen.code)

  return (
    <>
      <PageHeader title="KPI scorecard" subtitle={<>All {kpis.catalog.length} catalog KPIs · {formatMonth(month)} · {f.plant === 'ALL' ? 'All plants (portfolio rows)' : f.plant}. Select a row for its monthly trend.</>} />
      <FilterBar show={{ type: true, group: true, crit: true, months: false }} />
      <KpiNotice f={f} />
      <Section title="Scorecard" subtitle={`Green = moved in the good direction, red = bad, grey = neutral KPI. As of ${manifest.asOf}.`}>
        <DataTable caption="KPI scorecard" rows={rows} cols={cols} rowKey={(r) => r.def.code} maxHeight="36rem" onRow={(r) => setSel(r.def.code)} />
      </Section>
      <div className="mt-6">
        <Section title={chosen.label} subtitle={chosen.definition}>
          <BarsChart label={`Monthly trend of ${chosen.label}`} unit={chosen.uom} categories={plantSeries.map((p) => p.month)} series={[{ name: chosen.label, type: 'line', data: plantSeries.map((p) => p.value), color: 'accent' }]} height={280} formatter={(v) => (chosen.uom === 'INR' ? formatKpi(v, 'INR') : String(Math.round(v * 10) / 10))} />
        </Section>
      </div>
    </>
  )
}

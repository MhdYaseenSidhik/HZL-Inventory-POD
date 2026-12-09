import { useMemo } from 'react'
import { useDataset } from '../data/useDataset'
import { useFilters, useParam } from '../lib/urlState'
import { dailyForUom, filterConsumption, monthlyTotals, movingAverage, rangeStats, scopeFromFilters, uomsIn } from '../data/selectors/consumption'
import { PageHeader, Section, Segmented, Notice } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { EmptyState } from '../components/ui/States'
import { DailyChart } from '../components/charts/DailyChart'
import { BarsChart } from '../components/charts/BarsChart'
import { formatDate, formatNum, formatQty } from '../data/format'
import type { ConsumptionRow, Uom } from '../data/types'

export default function Consumption() {
  const state = useDataset('consumption_daily')
  const [f] = useFilters()
  const [mat, setMat] = useParam('mat', '')
  const [uomP, setUom] = useParam('uom', '')
  return (
    <>
      <PageHeader title="Daily consumption" subtitle="Net consumption per day (issues 261 minus reversals 262). Quantity is shown for one unit of measure at a time; units are never added." />
      <FilterBar show={{ type: true, group: true, months: true }} />
      <Gate state={state} name="daily consumption">
        {(d) => <Body rows={d.rows} from={d.from} to={d.to} f={f} mat={mat} setMat={setMat} uomP={uomP} setUom={setUom} />}
      </Gate>
    </>
  )
}

function Body({ rows, from, to, f, mat, setMat, uomP, setUom }: { rows: ConsumptionRow[]; from: string; to: string; f: ReturnType<typeof useFilters>[0]; mat: string; setMat: (v: string) => void; uomP: string; setUom: (v: string) => void }) {
  const scoped = useMemo(() => filterConsumption(rows, scopeFromFilters(f, mat)), [rows, f, mat])
  const materials = useMemo(() => {
    const m = new Map<string, string>()
    for (const r of filterConsumption(rows, scopeFromFilters(f, '')))  m.set(r.materialId, r.materialGroup)
    return [...m.keys()].sort()
  }, [rows, f])
  const uoms = uomsIn(scoped)
  const uom: Uom | null = (uoms.includes(uomP as Uom) ? (uomP as Uom) : uoms[0]) ?? null

  const points = useMemo(() => (uom ? dailyForUom(scoped, uom) : []), [scoped, uom])
  const dates = points.map((p) => p.date)
  const vals = points.map((p) => p.value)
  const ma7 = movingAverage(vals, 7)
  const ma30 = movingAverage(vals, 30)
  const stats = rangeStats(points)
  const monthly = monthlyTotals(points)

  return (
    <>
      <div className="card mb-6 flex flex-wrap items-end gap-3 p-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted" htmlFor="c-mat">Material
          <select id="c-mat" className="field text-sm text-ink" value={mat} onChange={(e) => setMat(e.target.value)}>
            <option value="">All materials in scope</option>
            {materials.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        {uoms.length > 0 && (
          <div className="flex flex-col gap-1 text-xs font-medium text-muted">Unit of measure
            <Segmented label="Unit of measure" value={uom ?? ''} onChange={setUom} options={uoms.map((u) => ({ value: u, label: u }))} />
          </div>
        )}
        <p className="ml-auto text-xs text-muted">Source covers {formatDate(from)} to {formatDate(to)}.</p>
      </div>
      {uom === null || points.length === 0 ? (
        <EmptyState title="No consumption matches" hint="No daily rows for this plant, group, material and month range. Clear the filters to see all days." />
      ) : (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="consumption-stats">
            {[['Total', formatQty(stats.total, uom)], ['Average per day', formatQty(Math.round(stats.avg * 10) / 10, uom)], ['Peak day', `${formatQty(stats.peak, uom)} · ${formatDate(stats.peakDate)}`], ['Days', formatNum(stats.days, 0)]].map(([k, v]) => (
              <div key={k} className="card p-4"><div className="text-xs font-medium text-muted">{k}</div><div className="num text-xl font-semibold">{v}</div></div>
            ))}
          </div>
          <Section title={`Daily net consumption (${uom})`} subtitle="Drag the range brush under the chart to zoom. Moving averages are trailing 7 and 30 days.">
            <DailyChart label="Daily net consumption with 7 and 30 day moving averages" dates={dates} unit={uom} brush height={380}
              lines={[
                { name: 'Daily', kind: 'actual', data: new Map(points.map((p) => [p.date, p.value])) },
                { name: '7-day average', kind: 'average', data: new Map(dates.map((d, i) => [d, ma7[i]])) },
                { name: '30-day average', kind: 'average', data: new Map(dates.map((d, i) => [d, ma30[i]])) },
              ]} />
            <div className="mt-4"><Notice>Planned shutdown shading: the source publishes planned shutdown dates only for 2026 (forecast.json), so no shutdown days fall inside this history. They are shaded on the Demand forecast screen.</Notice></div>
          </Section>
          <Section title={`Monthly totals (${uom})`} subtitle="Sum of daily net consumption per calendar month">
            <BarsChart label="Monthly consumption totals" unit={uom} categories={monthly.map((m) => m.month)} series={[{ name: `Net consumption (${uom})`, data: monthly.map((m) => m.value), color: 'accent' }]} height={260} />
          </Section>
        </div>
      )}
    </>
  )
}

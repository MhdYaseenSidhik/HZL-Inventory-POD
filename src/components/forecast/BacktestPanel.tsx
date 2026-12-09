import { useMemo } from 'react'
import { useDataset } from '../../data/useDataset'
import type { Uom } from '../../data/types'
import { backtestDaily, backtestMonthly, wape, type FScope } from '../../data/selectors/forecast'
import { Gate } from '../ui/Gate'
import { Notice, Section, Badge } from '../ui/Primitives'
import { DailyChart } from '../charts/DailyChart'
import { BarsChart } from '../charts/BarsChart'
import { DataTable, type Col } from '../ui/DataTable'
import { formatDate, formatNum, formatPct, formatQty } from '../../data/format'

/** Backtest view: always labelled BACKTEST; actual vs predicted on the held-out 2025 days. */
export function BacktestPanel({ uom, scope }: { uom: Uom; scope: FScope }) {
  const state = useDataset('forecast_holdout')
  return (
    <Gate state={state} name="backtest (forecast_holdout)">
      {(h) => <Body h={h} uom={uom} scope={scope} />}
    </Gate>
  )
}

function Body({ h, uom, scope }: { h: import('../../data/types').ForecastHoldout; uom: Uom; scope: FScope }) {
  const pts = useMemo(() => backtestDaily(h.series, uom, scope), [h, uom, scope])
  const monthly = useMemo(() => backtestMonthly(pts), [pts])
  const dates = pts.map((p) => p.date)
  const w = wape(pts)
  const sd = h.error.shutdownDays
  const mcols: Col<(typeof monthly)[number]>[] = [
    { id: 'm', header: 'Month', sort: (r) => r.month, cell: (r) => r.month },
    { id: 'a', header: `Actual (${uom})`, numeric: true, cell: (r) => formatQty(Math.round(r.actual), uom) },
    { id: 'p', header: `Backtest predicted (${uom})`, numeric: true, cell: (r) => formatQty(Math.round(r.predicted), uom) },
    { id: 'e', header: 'Error', numeric: true, cell: (r) => formatPct(r.actual ? ((r.predicted - r.actual) / r.actual) * 100 : null) },
  ]
  return (
    <div className="grid gap-6" data-testid="backtest">
      <Notice tone="warning"><Badge tone="warning">BACKTEST</Badge> {h.note} Held-out days {formatDate(h.holdoutFrom)} to {formatDate(h.holdoutTo)}. These are predictions for days that already happened, not a forecast of the future.</Notice>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat k="Daily MAE (all materials)" v={formatNum(h.error.mae, 2)} />
        <Stat k="Daily WAPE (all materials)" v={formatPct(h.error.wape, false)} />
        {h.error.totals.map((t) => <Stat key={t.days} k={`WAPE of ${t.days}-day totals`} v={formatPct(t.wape, false)} />)}
        <Stat k={`WAPE of this view (${uom})`} v={w == null ? 'n/a' : formatPct(w, false)} />
      </div>
      <Section title={`Backtest: actual vs predicted (${uom})`} subtitle={scope.materialId ? `Material ${scope.materialId} with its backtest band` : 'Held-out 2025 days, one unit of measure, no band (bands cannot be summed)'}>
        <DailyChart label={`Backtest actual vs predicted in ${uom}`} dates={dates} unit={uom} height={340} brush
          lines={[{ name: 'Actual', kind: 'actual', data: new Map(pts.map((p) => [p.date, p.actual])) }, { name: 'Backtest prediction', kind: 'backtest', data: new Map(pts.map((p) => [p.date, p.predicted])) }]}
          band={scope.materialId ? { name: 'Backtest band (10-90%)', lower: new Map(pts.map((p) => [p.date, p.lower ?? p.predicted])), upper: new Map(pts.map((p) => [p.date, p.upper ?? p.predicted])) } : undefined} />
      </Section>
      <Section title="Backtest by month" subtitle="Held-out 2025">
        <div className="grid gap-6 lg:grid-cols-2">
          <BarsChart label="Backtest monthly actual vs predicted" unit={uom} categories={monthly.map((m) => m.month)} series={[{ name: 'Actual', data: monthly.map((m) => Math.round(m.actual)), color: 'actual' }, { name: 'Backtest prediction', data: monthly.map((m) => Math.round(m.predicted)), color: 'warning' }]} height={260} />
          <DataTable caption="Backtest by month" rows={monthly} cols={mcols} rowKey={(r) => r.month} maxHeight="20rem" />
        </div>
      </Section>
      <Section title="Shutdown-day comparison (backtest)" subtitle="Average per material-day on held-out days that were planned shutdown days (published by the source, all materials)">
        <div className="grid grid-cols-2 gap-4" data-testid="shutdown-compare">
          <Stat k="Actual average" v={formatNum(sd.actualAvg, 2)} />
          <Stat k="Backtest predicted average" v={formatNum(sd.predictedAvg, 2)} />
        </div>
        <p className="mt-2 text-xs text-muted">Difference {formatNum(sd.predictedAvg - sd.actualAvg, 2)} per material-day ({formatPct(((sd.predictedAvg - sd.actualAvg) / sd.actualAvg) * 100)}). Shutdown dates of past years are not published, so they cannot be shaded on the chart.</p>
      </Section>
    </div>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return <div className="card p-4"><div className="text-xs font-medium text-muted">{k}</div><div className="num text-xl font-semibold">{v}</div></div>
}

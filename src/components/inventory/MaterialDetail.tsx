import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useDataset } from '../../data/useDataset'
import type { MaterialRow } from '../../data/types'
import { formatDate, formatInr, formatInrFull, formatNum, formatQty, formatPct } from '../../data/format'
import { Badge, critTone, label, priorityTone, statusTone } from '../ui/Primitives'
import { backtestDaily, wape } from '../../data/selectors/forecast'
import { DailyChart } from '../charts/DailyChart'

function Dl({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map(([k, v]) => (
        <div key={k}><dt className="text-xs font-medium text-muted">{k}</dt><dd className="num font-medium">{v}</dd></div>
      ))}
    </dl>
  )
}

/** Material detail: stock, classification, reorder recommendation, backtest series and forecast totals when present. */
export function MaterialDetail({ m, onClose }: { m: MaterialRow; onClose: () => void }) {
  const reorder = useDataset('reorder')
  const holdout = useDataset('forecast_holdout')
  const forecast = useDataset('forecast')
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  const rec = reorder.status === 'ready' ? reorder.data.rows.find((r) => r.materialId === m.materialId) : undefined
  const bt = holdout.status === 'ready' ? backtestDaily(holdout.data.series.filter((s) => s.materialId === m.materialId), m.uom, { plant: 'ALL', type: '', group: '', materialId: m.materialId }) : null
  const tot = forecast.status === 'ready' && forecast.data.available ? forecast.data.totals.filter((t) => t.materialId === m.materialId) : []
  const btDates = bt?.map((p) => p.date) ?? []

  return (
    <div className="fixed inset-0 z-20 flex justify-end bg-[var(--shutdown)]" onClick={onClose} role="presentation">
      <aside role="dialog" aria-modal="true" aria-label={`Material ${m.materialId}`} onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-2xl overflow-y-auto border-l border-line bg-surface p-6 shadow-3">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{m.materialId}</h2>
            <p className="text-muted">{m.description}</p>
          </div>
          <button className="btn !px-3" onClick={onClose} aria-label="Close detail"><X size={16} /></button>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge tone={statusTone(m.inventoryStatus)}>{label(m.inventoryStatus)}</Badge>
          <Badge tone={critTone(m.criticality)}>{label(m.criticality)}</Badge>
          <Badge>{label(m.materialGroup)}</Badge>
          <Badge>{m.materialType}</Badge>
        </div>

        <h3 className="mb-2 mt-6 font-semibold">Stock ({m.uom})</h3>
        <Dl items={[
          ['Available', formatQty(m.availableQty, m.uom)], ['Safety stock', formatQty(m.safetyStockQty, m.uom)],
          ['Reorder point', formatQty(m.reorderPointQty, m.uom)], ['Max stock', formatQty(m.maxStockQty, m.uom)],
          ['Trailing 12m demand', formatQty(m.trailing12mDemandQty, m.uom)], ['Days on hand', formatNum(m.daysOnHand, 1)],
          ['Days since last consumption', formatNum(m.daysSinceLastConsumption, 0)], ['Value (INR, secondary)', <span title={formatInrFull(m.valueInr)}>{formatInr(m.valueInr)}</span>],
        ]} />

        <h3 className="mb-2 mt-6 font-semibold">Classification</h3>
        <Dl items={[['ABC', m.abcClass], ['XYZ', m.xyzClass], ['Movement', label(m.movementClass)], ['Plant', m.plantId]]} />

        <h3 className="mb-2 mt-6 font-semibold">Reorder recommendation</h3>
        {rec ? (
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2"><Badge tone={priorityTone(rec.priority)}>{label(rec.priority)}</Badge>
              <span>PR date {formatDate(rec.recommendedPrDate)} · qty <strong className="num">{formatQty(rec.recommendedQty, rec.uom)}</strong> · {formatInr(rec.estimatedValueInr)}</span>
              {rec.shutdownId && <Badge tone="warning">Shutdown {rec.shutdownId}</Badge>}</div>
            <p className="text-muted">{rec.reason}</p>
          </div>
        ) : <p className="text-muted">No reorder recommendation for this material.</p>}

        <h3 className="mb-2 mt-6 font-semibold">Forecast totals ({m.uom})</h3>
        {tot.length ? (
          <div className="flex flex-wrap gap-6">{tot.sort((a, b) => a.days - b.days).map((t) => (
            <div key={t.days}><div className="text-xs font-medium text-muted">{t.days} days ({Math.round(t.days / 30.4)} months)</div><div className="num text-lg font-semibold">{formatQty(t.predicted, m.uom)}</div></div>))}</div>
        ) : <p className="text-muted">{forecast.status === 'loading' ? 'Loading forecast…' : 'No forecast for this material.'}</p>}

        <h3 className="mb-2 mt-6 font-semibold">Backtest 2025 (held-out days, not a forecast)</h3>
        {bt && bt.length ? (
          <>
            <p className="mb-2 text-muted">WAPE on held-out days: <strong className="num">{formatPct(((wape(bt) ?? 0) * 100))}</strong></p>
            <DailyChart label={`Backtest actual vs predicted for ${m.materialId}`} dates={btDates} unit={m.uom} height={240}
              lines={[{ name: 'Actual', kind: 'actual', data: new Map(bt.map((p) => [p.date, p.actual])) }, { name: 'Backtest prediction', kind: 'backtest', data: new Map(bt.map((p) => [p.date, p.predicted])) }]}
              band={{ name: 'Backtest band (10-90%)', lower: new Map(bt.map((p) => [p.date, p.lower ?? p.predicted])), upper: new Map(bt.map((p) => [p.date, p.upper ?? p.predicted])) }} />
          </>
        ) : <p className="text-muted">{holdout.status === 'loading' ? 'Loading backtest…' : 'No backtest series for this material.'}</p>}
      </aside>
    </div>
  )
}

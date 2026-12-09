import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { KpiDef } from '../../data/types'
import { kpiTone, type KpiSummary, type Point } from '../../data/selectors/kpi'
import { formatKpi, formatKpiFull, formatMonth } from '../../data/format'
import { Sparkline } from '../charts/Sparkline'
import { TONE_CLASS } from '../ui/Primitives'

export function DeltaBadge({ def, delta, pct }: { def: KpiDef; delta: number | null; pct: number | null }) {
  const tone = kpiTone(def.direction, delta)
  const Icon = delta == null || delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight
  const text = delta == null ? 'n/a' : pct != null ? `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%` : formatKpi(delta, def.uom)
  return (
    <span className={`inline-flex items-center gap-1 font-medium num ${TONE_CLASS[tone]}`} data-tone={tone}>
      <Icon size={14} aria-hidden /> {text}
    </span>
  )
}

export function KpiTile({ def, summary, series, asOf }: { def: KpiDef; summary: KpiSummary; series: Point[]; asOf: string }) {
  const tone = kpiTone(def.direction, summary.prevDelta)
  const spark = series.slice(-12).map((p) => p.value)
  return (
    <article className="card flex flex-col gap-2 p-4" data-kpi={def.code} aria-label={def.label}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium text-muted" title={def.definition}>{def.label}</h3>
        <span className="text-xs text-muted">{def.uom}</span>
      </div>
      <div className="num text-xl font-semibold" title={formatKpiFull(summary.value, def.uom)} data-testid="kpi-value">{formatKpi(summary.value, def.uom)}</div>
      <div className="flex items-end justify-between gap-2">
        <div className="text-xs text-muted">
          <DeltaBadge def={def} delta={summary.prevDelta} pct={summary.prevDeltaPct} /> vs prior month
        </div>
        <Sparkline values={spark} className={TONE_CLASS[tone === 'flat' ? 'flat' : tone]} />
      </div>
      <p className="line-clamp-2 text-xs text-muted">{def.definition}</p>
      <p className="text-xs text-muted">{formatMonth(summary.month)} · as of {asOf}</p>
    </article>
  )
}

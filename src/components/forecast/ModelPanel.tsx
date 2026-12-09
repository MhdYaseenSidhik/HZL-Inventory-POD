import type { Manifest } from '../../data/types'
import { Section } from '../ui/Primitives'
import { formatDate, formatNum, formatPct } from '../../data/format'

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><dt className="text-xs font-medium text-muted">{k}</dt><dd className="num font-medium break-words">{v}</dd></div>
}

/** Model facts and backtest errors, all from manifest.json. */
export function ModelPanel({ manifest }: { manifest: Manifest }) {
  const f = manifest.forecast
  if (!f) return null
  const e = f.backtestError
  return (
    <Section title="Model and backtest accuracy" subtitle="Errors come from the BACKTEST on held-out 2025 days, not from the future forecast.">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4" data-testid="model-panel">
        <KV k="Experiment" v={<span className="font-mono text-xs">{f.experimentId}</span>} />
        <KV k="Created" v={f.experimentCreatedAt.replace('T', ' ').slice(0, 19) + ' UTC'} />
        <KV k="Best model" v={f.bestModel} />
        <KV k={`${f.metric.name} (primary metric)`} v={formatNum(f.metric.value, 3)} />
        <KV k="Preset / granularity" v={`${f.preset} / ${f.granularity}`} />
        <KV k="Series · prediction length" v={`${f.seriesCount} · ${f.predictionLength} days`} />
        <KV k="Forecast covers" v={`${formatDate(f.forecastFrom)} to ${formatDate(f.forecastTo)}`} />
        <KV k="Generalization verdict" v="Not read back" />
        <KV k="Backtest daily MAE" v={formatNum(e.mae, 2)} />
        <KV k="Backtest daily WAPE" v={formatPct(e.wape, false)} />
        <KV k="Backtest WAPE, 90-day totals" v={formatPct(e.totalsWape['90'], false)} />
        <KV k="Backtest WAPE, 180-day totals" v={formatPct(e.totalsWape['180'], false)} />
        <KV k="Backtest WAPE, 365-day totals" v={formatPct(e.totalsWape['365'], false)} />
        <KV k="Known-in-advance covariates" v={f.knownCovariateColumns.join(', ')} />
      </dl>
    </Section>
  )
}

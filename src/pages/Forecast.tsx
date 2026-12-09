import { useMemo } from 'react'
import { useCore } from '../data/CoreData'
import { useDataset } from '../data/useDataset'
import { useFilters, useParam } from '../lib/urlState'
import { scopeOf, inFScope } from '../data/selectors/forecast'
import { PageHeader, Segmented, Notice, Badge } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { EmptyState, LoadingBlock } from '../components/ui/States'
import { HorizonTotals } from '../components/forecast/HorizonTotals'
import { ForecastDaily } from '../components/forecast/ForecastDaily'
import { ForecastMonthly } from '../components/forecast/ForecastMonthly'
import { ModelPanel } from '../components/forecast/ModelPanel'
import { BacktestPanel } from '../components/forecast/BacktestPanel'
import { formatDate } from '../data/format'
import type { Forecast as Fc, Uom } from '../data/types'

export default function Forecast() {
  const state = useDataset('forecast')
  const [tab, setTab] = useParam('view', 'forecast')
  const { manifest } = useCore()
  return (
    <>
      <PageHeader title="Demand forecast" subtitle="Daily demand forecast per material (Module B). Quantities are per unit of measure; EA, SET and L are never added."
        actions={<Segmented label="View" value={tab} onChange={setTab} options={[{ value: 'forecast', label: 'Forecast (2026)' }, { value: 'backtest', label: 'Backtest (2025, held-out)' }]} />} />
      <FilterBar show={{ type: true, group: true }} />
      <Gate state={state} name="forecast">
        {(fc) => <Body fc={fc} tab={tab} manifest={manifest} />}
      </Gate>
    </>
  )
}

function Body({ fc, tab, manifest }: { fc: Fc; tab: string; manifest: ReturnType<typeof useCore>['manifest'] }) {
  const [f] = useFilters()
  const [daysP, setDays] = useParam('h', '365')
  const [mat, setMat] = useParam('mat', '')
  const [uomP, setUom] = useParam('uom', '')
  const days = fc.horizons.some((h) => String(h.days) === daysP) ? Number(daysP) : 365
  const scope = useMemo(() => scopeOf(f, mat), [f.plant, f.type, f.group, mat]) // eslint-disable-line react-hooks/exhaustive-deps
  const scopeNoMat = useMemo(() => scopeOf(f, ''), [f.plant, f.type, f.group]) // eslint-disable-line react-hooks/exhaustive-deps
  const materials = useMemo(() => [...new Set(fc.totals.filter((t) => inFScope(t, scopeNoMat)).map((t) => t.materialId))].sort(), [fc, scopeNoMat])
  const uoms = useMemo(() => (['EA', 'SET', 'L'] as Uom[]).filter((u) => fc.totals.some((t) => t.uom === u && inFScope(t, scope))), [fc, scope])
  const uom = (uoms.includes(uomP as Uom) ? (uomP as Uom) : uoms[0]) ?? null

  const controls = (
    <div className="card mb-6 flex flex-wrap items-end gap-3 p-3">
      {tab === 'forecast' && fc.available && (
        <div className="flex flex-col gap-1 text-xs font-medium text-muted">Horizon
          <Segmented label="Forecast horizon" value={String(days)} onChange={setDays} options={fc.horizons.map((h) => ({ value: String(h.days), label: `${Math.round(h.days / 30.4)} months · ${h.days} d` }))} />
        </div>
      )}
      <label className="flex flex-col gap-1 text-xs font-medium text-muted" htmlFor="fc-mat">Material
        <select id="fc-mat" className="field text-sm text-ink" value={mat} onChange={(e) => setMat(e.target.value)}>
          <option value="">All materials in scope</option>
          {materials.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </label>
      {uoms.length > 0 && (
        <div className="flex flex-col gap-1 text-xs font-medium text-muted">Unit of measure
          <Segmented label="Unit of measure" value={uom ?? ''} onChange={setUom} options={uoms.map((u) => ({ value: u, label: u }))} />
        </div>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-2 text-xs text-muted">
        {tab === 'forecast' ? <><Badge tone="accent">Forecast</Badge> {formatDate(fc.forecastFrom)} to {formatDate(fc.forecastTo)}</> : <Badge tone="warning">Backtest</Badge>}
      </div>
    </div>
  )

  if (tab === 'backtest' || !fc.available) {
    return (
      <>
        {!fc.available && <div className="mb-6"><Notice tone="warning">Forecast not available: {fc.reason ?? 'no reason published'}. Showing the backtest only.</Notice></div>}
        {controls}
        {uom ? <BacktestPanel uom={uom} scope={scope} /> : <EmptyState title="No series match" hint="Clear the filters or pick another material." />}
        <div className="mt-6"><ModelPanel manifest={manifest} /></div>
      </>
    )
  }
  return (
    <>
      {controls}
      {!uom ? <EmptyState title="No forecast matches" hint="No forecast series for this plant, type, group and material. Clear the filters to see all." /> : <ForecastBody fc={fc} days={days} uom={uom} scope={scope} scopeNoMat={scopeNoMat} setMat={setMat} manifest={manifest} />}
    </>
  )
}

function ForecastBody({ fc, days, uom, scope, scopeNoMat, setMat, manifest }: { fc: Fc; days: number; uom: Uom; scope: ReturnType<typeof scopeOf>; scopeNoMat: ReturnType<typeof scopeOf>; setMat: (m: string) => void; manifest: ReturnType<typeof useCore>['manifest'] }) {
  const cons = useDataset('consumption_daily')
  return (
    <div className="grid gap-6">
      <Notice>Forecast of daily net consumption, <strong>{formatDate(fc.forecastFrom)} to {formatDate(fc.forecastTo)}</strong>. Selected horizon: <strong>{days} days (about {Math.round(days / 30.4)} months)</strong>, from day 1 to day {days}. Totals are the source totals rows, not one day times a number of days.</Notice>
      <HorizonTotals fc={fc} days={days} scope={scopeNoMat} onPick={setMat} />
      <Gate state={cons} name="daily consumption (actuals)">
        {(c) => <ForecastDaily fc={fc} actuals={c.rows} uom={uom} days={days} scope={scope} />}
      </Gate>
      <ForecastMonthly fc={fc} uom={uom} days={days} scope={scope} />
      <ModelPanel manifest={manifest} />
    </div>
  )
}

export { LoadingBlock }

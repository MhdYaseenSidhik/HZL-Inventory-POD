import { useMemo } from 'react'
import type { ConsumptionRow, Forecast, Uom } from '../../data/types'
import { forecastDaily, lastActuals, materialBand, shutdownDates, type FScope } from '../../data/selectors/forecast'
import { Notice, Section } from '../ui/Primitives'
import { DailyChart } from '../charts/DailyChart'
import { formatDate } from '../../data/format'

/** Last 90 days of actuals followed by the forecast up to the horizon, with band (one material), shutdown shading. */
export function ForecastDaily({ fc, actuals, uom, days, scope }: { fc: Forecast; actuals: ConsumptionRow[]; uom: Uom; days: number; scope: FScope }) {
  const model = useMemo(() => {
    const act = lastActuals(actuals, uom, 90, scope)
    const fcst = forecastDaily(fc.rows, uom, days, scope)
    const dates = [...act.map((p) => p.date), ...fcst.map((p) => p.date)]
    const band = scope.materialId ? materialBand(fc.rows, scope.materialId, days) : null
    return { act, fcst, dates, band }
  }, [fc, actuals, uom, days, scope])
  const sd = useMemo(() => shutdownDates(fc.plannedShutdownDays), [fc])
  const horizonEnd = model.fcst.at(-1)?.date
  return (
    <Section title={`Daily: last 90 days of actuals, then forecast (${uom})`}
      subtitle={<>Forecast {formatDate(fc.forecastFrom)} to {horizonEnd ? formatDate(horizonEnd) : 'n/a'} · horizon {days} days. {scope.materialId ? `Material ${scope.materialId} with its lower-upper band (10% to 90% quantiles).` : 'Plant total for one unit; a band is not shown because bands cannot be summed.'}</>}>
      <DailyChart label={`Actuals and ${days}-day forecast in ${uom}`} dates={model.dates} unit={uom} height={360} shutdown={sd}
        lines={[
          { name: 'Actual (last 90 days)', kind: 'actual', data: new Map(model.act.map((p) => [p.date, p.value])) },
          { name: `Forecast (${days} days)`, kind: 'forecast', data: new Map(model.fcst.map((p) => [p.date, p.value])) },
        ]}
        band={model.band ? { name: 'Forecast band (10-90%)', lower: new Map(model.band.map((p) => [p.date, p.lower])), upper: new Map(model.band.map((p) => [p.date, p.upper])) } : undefined} />
      <div className="mt-4 grid gap-2">
        <Notice>Shaded columns are the {fc.plannedShutdownDays.length} planned 2026 shutdown days. The model <strong>was given</strong> these future shutdown dates (shutdown_day covariate, known in advance); the forecast dips on them. The model reports covariate importance 0, so the dip is read from the output.</Notice>
        {model.fcst.length > 0 && !scope.materialId && <Notice>Plant-level lines add materials of one unit only ({uom}); EA, SET and L are never combined.</Notice>}
      </div>
    </Section>
  )
}

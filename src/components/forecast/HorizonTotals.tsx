import { useMemo } from 'react'
import type { Forecast } from '../../data/types'
import { horizonMonths, horizonTotalsBy, horizonTotalsByUom, totalsForHorizon, type FScope } from '../../data/selectors/forecast'
import { Section } from '../ui/Primitives'
import { DataTable, type Col } from '../ui/DataTable'
import { formatQty } from '../../data/format'
import { label } from '../ui/Primitives'

export function HorizonTotals({ fc, days, scope, onPick }: { fc: Forecast; days: number; scope: FScope; onPick: (id: string) => void }) {
  const t = useMemo(() => horizonTotalsByUom(fc.totals, days, scope), [fc, days, scope])
  const byGroup = useMemo(() => horizonTotalsBy(fc.totals, days, scope, 'materialGroup'), [fc, days, scope])
  const byType = useMemo(() => horizonTotalsBy(fc.totals, days, scope, 'materialType'), [fc, days, scope])
  const mats = useMemo(() => totalsForHorizon(fc.totals, days, scope), [fc, days, scope])
  const months = horizonMonths(days)
  type G = (typeof byGroup)[number]
  const gcols = (head: string, fmt: (k: string) => string): Col<G>[] => [
    { id: 'k', header: head, sort: (g) => g.key, cell: (g) => fmt(g.key) },
    { id: 'u', header: 'Unit', width: '5rem', cell: (g) => g.uom },
    { id: 'n', header: 'Materials', width: '7rem', numeric: true, sort: (g) => g.materials, cell: (g) => g.materials },
    { id: 'p', header: `Forecast ${days} days`, numeric: true, sort: (g) => g.predicted, cell: (g) => formatQty(Math.round(g.predicted), g.uom) },
  ]
  const mcols: Col<(typeof mats)[number]>[] = [
    { id: 'm', header: 'Material', width: '9rem', sort: (r) => r.materialId, cell: (r) => r.materialId },
    { id: 'g', header: 'Group', width: '12rem', sort: (r) => r.materialGroup, cell: (r) => label(r.materialGroup) },
    { id: 'u', header: 'Unit', width: '5rem', cell: (r) => r.uom },
    { id: 'p', header: `Forecast ${days} days`, numeric: true, sort: (r) => r.predicted, cell: (r) => formatQty(Math.round(r.predicted), r.uom) },
  ]
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" data-testid="horizon-totals">
        {(['EA', 'SET', 'L'] as const).map((u) => (
          <div key={u} className="card p-4" data-uom={u}>
            <div className="text-xs font-medium text-muted">Forecast total, next {months} months ({days} days) · {u}</div>
            <div className="num text-2xl font-semibold" data-testid={`total-${u}`}>{formatQty(Math.round(t[u]), u)}</div>
            <div className="text-xs text-muted">{fc.forecastFrom} to day {days}; sum of the totals rows, units not mixed</div>
          </div>
        ))}
      </div>
      <Section title="Totals by material group and type" subtitle={`Sum of forecast.totals rows for ${days} days, split per unit of measure`}>
        <div className="grid gap-6 lg:grid-cols-2">
          <DataTable caption="Forecast totals by material group" rows={byGroup} cols={gcols('Material group', label)} rowKey={(g) => `${g.key}|${g.uom}`} maxHeight="20rem" />
          <DataTable caption="Forecast totals by material type" rows={byType} cols={gcols('Material type', (k) => k)} rowKey={(g) => `${g.key}|${g.uom}`} maxHeight="20rem" />
        </div>
      </Section>
      <Section title="Totals by material" subtitle="Select a material to see its daily forecast with the lower-upper band">
        <DataTable caption="Forecast totals by material" rows={mats} cols={mcols} rowKey={(r) => r.seriesId} onRow={(r) => onPick(r.materialId)} maxHeight="22rem" defaultSort={{ id: 'p', dir: 'desc' }} />
      </Section>
    </div>
  )
}

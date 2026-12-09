import type { ConsumptionRow, Filters, ForecastRow, ForecastTotal, HoldoutSeriesRow, Uom } from '../types'
import { emptyUom, type UomTotals } from './inventory'
import type { DayPoint } from './consumption'

export interface FScope { plant: string; type: string; group: string; materialId: string }
export const scopeOf = (f: Filters, materialId = ''): FScope => ({ plant: f.plant, type: f.type, group: f.group, materialId })

type Scoped = { plantId: string; materialType: string; materialGroup: string; materialId: string }
export function inFScope<T extends Scoped>(r: T, s: FScope): boolean {
  return (
    (s.plant === 'ALL' || s.plant === '' || r.plantId === s.plant) &&
    (!s.type || r.materialType === s.type) &&
    (!s.group || r.materialGroup === s.group) &&
    (!s.materialId || r.materialId === s.materialId)
  )
}

/** Horizon filtering: the totals rows for exactly `days` (90 / 180 / 365). Never a day x n product. */
export function totalsForHorizon(totals: ForecastTotal[], days: number, s: FScope): ForecastTotal[] {
  return totals.filter((t) => t.days === days && inFScope(t, s))
}

/** Sum of totals rows per unit of measure. */
export function horizonTotalsByUom(totals: ForecastTotal[], days: number, s: FScope): UomTotals {
  const t = emptyUom()
  for (const r of totalsForHorizon(totals, days, s)) t[r.uom] += r.predicted
  return t
}

export interface GroupTotal { key: string; uom: Uom; predicted: number; materials: number }
/** Totals per material group or type (sum of totals rows, split per uom so units never mix). */
export function horizonTotalsBy(totals: ForecastTotal[], days: number, s: FScope, dim: 'materialGroup' | 'materialType'): GroupTotal[] {
  const m = new Map<string, GroupTotal>()
  for (const r of totalsForHorizon(totals, days, s)) {
    const k = `${r[dim]}|${r.uom}`
    const g = m.get(k) ?? { key: r[dim], uom: r.uom, predicted: 0, materials: 0 }
    g.predicted += r.predicted
    g.materials += 1
    m.set(k, g)
  }
  return [...m.values()].sort((a, b) => a.key.localeCompare(b.key) || a.uom.localeCompare(b.uom))
}

export function horizonMonths(days: number): number {
  return Math.round(days / 30.4167)
}

/** Daily forecast for a scope, ONE uom, up to `days` days ahead. */
export function forecastDaily(rows: ForecastRow[], uom: Uom, days: number, s: FScope): DayPoint[] {
  const m = new Map<string, number>()
  for (const r of rows) {
    if (r.uom !== uom || r.dayAhead > days || !inFScope(r, s)) continue
    m.set(r.date, (m.get(r.date) ?? 0) + r.predicted)
  }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, value }))
}

export interface BandPoint { date: string; predicted: number; lower: number; upper: number }
/** One material: its daily rows with the lower-upper band. */
export function materialBand(rows: ForecastRow[], materialId: string, days: number): BandPoint[] {
  return rows
    .filter((r) => r.materialId === materialId && r.dayAhead <= days)
    .sort((a, b) => a.dayAhead - b.dayAhead)
    .map((r) => ({ date: r.date, predicted: r.predicted, lower: r.lower, upper: r.upper }))
}

export interface MonthTotal { month: string; value: number; daysCovered: number; daysInMonth: number; partial: boolean }
export const daysInMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number)
  return new Date(Date.UTC(y, mo, 0)).getUTCDate()
}
/** Monthly totals for one uom within the horizon; a month only partly inside the horizon is flagged by its days. */
export function forecastMonthly(rows: ForecastRow[], uom: Uom, days: number, s: FScope): MonthTotal[] {
  const m = new Map<string, { value: number; dates: Set<string> }>()
  for (const r of rows) {
    if (r.uom !== uom || r.dayAhead > days || !inFScope(r, s)) continue
    const k = r.date.slice(0, 7)
    const x = m.get(k) ?? { value: 0, dates: new Set<string>() }
    x.value += r.predicted
    x.dates.add(r.date)
    m.set(k, x)
  }
  return [...m.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, x]) => ({ month, value: x.value, daysCovered: x.dates.size, daysInMonth: daysInMonth(month), partial: x.dates.size < daysInMonth(month) }))
}

/** Last n days of actuals for a scope, one uom, ending at the last day in the data. */
export function lastActuals(rows: ConsumptionRow[], uom: Uom, n: number, s: FScope): DayPoint[] {
  const m = new Map<string, number>()
  for (const r of rows) if (r.uom === uom && inFScope(r, s)) m.set(r.date, (m.get(r.date) ?? 0) + r.netConsumption)
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-n).map(([date, value]) => ({ date, value }))
}

export interface BacktestPoint { date: string; actual: number; predicted: number; lower?: number; upper?: number }
/** Backtest actual vs predicted for one uom (summed, no band) or one material (with its band). */
export function backtestDaily(series: HoldoutSeriesRow[], uom: Uom, s: FScope): BacktestPoint[] {
  const m = new Map<string, BacktestPoint>()
  for (const r of series) {
    if (r.uom !== uom || !inFScope(r, s)) continue
    const x = m.get(r.date) ?? { date: r.date, actual: 0, predicted: 0 }
    x.actual += r.actual
    x.predicted += r.predicted
    if (s.materialId) { x.lower = r.lower; x.upper = r.upper }
    m.set(r.date, x)
  }
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export function backtestMonthly(points: BacktestPoint[]): { month: string; actual: number; predicted: number }[] {
  const m = new Map<string, { actual: number; predicted: number }>()
  for (const p of points) {
    const k = p.date.slice(0, 7)
    const x = m.get(k) ?? { actual: 0, predicted: 0 }
    x.actual += p.actual
    x.predicted += p.predicted
    m.set(k, x)
  }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, x]) => ({ month, ...x }))
}

/** Weighted absolute percentage error of the points: sum|a-p| / sum a. */
export function wape(points: { actual: number; predicted: number }[]): number | null {
  let err = 0
  let act = 0
  for (const p of points) { err += Math.abs(p.actual - p.predicted); act += p.actual }
  return act === 0 ? null : err / act
}

export const shutdownDates = (days: { date: string }[]): Set<string> => new Set(days.map((d) => d.date))

/** Contiguous [from,to] spans of shutdown dates that appear in the plotted dates (for chart shading). */
export function shutdownSpans(plotted: string[], shutdown: Set<string>): [string, string][] {
  const spans: [string, string][] = []
  let start = ''
  let prev = ''
  for (const d of plotted) {
    if (shutdown.has(d)) {
      if (!start) start = d
      prev = d
    } else if (start) {
      spans.push([start, prev])
      start = ''
    }
  }
  if (start) spans.push([start, prev])
  return spans
}

import { ALL_PLANTS, type Direction, type Filters, type KpiRow } from '../types'

export type Tone = 'good' | 'bad' | 'neutral' | 'flat'

/** All plants view of kpis.json uses the ALL_PLANTS rows published by the source, never a sum. */
export function kpiPlantId(plant: string): string {
  return plant === 'ALL' || plant === '' ? ALL_PLANTS : plant
}

/** True when a filter that kpis.json cannot honour (it is per plant only) is set. */
export function kpiFilterNotApplied(f: Pick<Filters, 'type' | 'group' | 'crit'>): boolean {
  return Boolean(f.type || f.group || f.crit)
}

export interface Point { month: string; value: number }

export function kpiSeries(rows: KpiRow[], plantId: string, code: string, from = '', to = ''): Point[] {
  return rows
    .filter((r) => r.plantId === plantId && r.kpiCode === code && (!from || r.month >= from) && (!to || r.month <= to))
    .map((r) => ({ month: r.month, value: r.value }))
    .sort((a, b) => a.month.localeCompare(b.month))
}

export function shiftMonth(m: string, delta: number): string {
  const [y, mo] = m.split('-').map(Number)
  const t = y * 12 + (mo - 1) + delta
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

export function latestMonth(rows: KpiRow[]): string {
  let m = ''
  for (const r of rows) if (r.month > m) m = r.month
  return m
}

export interface KpiSummary {
  month: string
  value: number | null
  prev: number | null
  prevDelta: number | null
  prevDeltaPct: number | null
  yoy: number | null
  yoyDelta: number | null
  yoyDeltaPct: number | null
}

export function kpiSummary(series: Point[], month: string): KpiSummary {
  const at = (m: string) => series.find((p) => p.month === m)?.value ?? null
  const value = at(month)
  const prev = at(shiftMonth(month, -1))
  const yoy = at(shiftMonth(month, -12))
  const d = (a: number | null, b: number | null) => (a == null || b == null ? null : a - b)
  const pct = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : ((a - b) / Math.abs(b)) * 100)
  return {
    month, value, prev, prevDelta: d(value, prev), prevDeltaPct: pct(value, prev),
    yoy, yoyDelta: d(value, yoy), yoyDeltaPct: pct(value, yoy),
  }
}

/** Colour a change against catalog.direction: neutral is never good or bad. */
export function kpiTone(direction: Direction, delta: number | null): Tone {
  if (delta == null || delta === 0) return 'flat'
  if (direction === 'neutral') return 'neutral'
  const rising = delta > 0
  if (direction === 'higher_is_better') return rising ? 'good' : 'bad'
  return rising ? 'bad' : 'good'
}

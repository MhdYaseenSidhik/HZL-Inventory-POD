import type { ConsumptionRow, Filters, Uom } from '../types'

export interface DayPoint { date: string; value: number }

export interface ConsumptionScope {
  plant: string
  type: string
  group: string
  materialId: string
  from: string // YYYY-MM-DD or ''
  to: string
}

export function filterConsumption(rows: ConsumptionRow[], s: ConsumptionScope): ConsumptionRow[] {
  return rows.filter(
    (r) =>
      (s.plant === 'ALL' || s.plant === '' || r.plantId === s.plant) &&
      (!s.type || r.materialType === s.type) &&
      (!s.group || r.materialGroup === s.group) &&
      (!s.materialId || r.materialId === s.materialId) &&
      (!s.from || r.date >= s.from) &&
      (!s.to || r.date <= s.to),
  )
}

/** Distinct units of measure present in a row set. */
export function uomsIn(rows: { uom: Uom }[]): Uom[] {
  const order: Uom[] = ['EA', 'SET', 'L']
  const present = new Set(rows.map((r) => r.uom))
  return order.filter((u) => present.has(u))
}

/** Daily net consumption for ONE unit of measure (rows of other units are ignored, never added). */
export function dailyForUom(rows: ConsumptionRow[], uom: Uom): DayPoint[] {
  const m = new Map<string, number>()
  for (const r of rows) if (r.uom === uom) m.set(r.date, (m.get(r.date) ?? 0) + r.netConsumption)
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, value }))
}

/** Trailing moving average; the first n-1 points average what is available so far (null before a full window). */
export function movingAverage(values: number[], n: number): (number | null)[] {
  const out: (number | null)[] = []
  let sum = 0
  for (let i = 0; i < values.length; i++) {
    sum += values[i]
    if (i >= n) sum -= values[i - n]
    out.push(i >= n - 1 ? sum / n : null)
  }
  return out
}

export function monthlyTotals(points: DayPoint[]): { month: string; value: number; days: number }[] {
  const m = new Map<string, { value: number; days: number }>()
  for (const p of points) {
    const k = p.date.slice(0, 7)
    const x = m.get(k) ?? { value: 0, days: 0 }
    x.value += p.value
    x.days += 1
    m.set(k, x)
  }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, x]) => ({ month, ...x }))
}

export function rangeStats(points: DayPoint[]) {
  if (!points.length) return { total: 0, avg: 0, peak: 0, peakDate: '', days: 0 }
  let total = 0
  let peak = -Infinity
  let peakDate = ''
  for (const p of points) {
    total += p.value
    if (p.value > peak) { peak = p.value; peakDate = p.date }
  }
  return { total, avg: total / points.length, peak, peakDate, days: points.length }
}

export const monthStart = (m: string) => (m ? `${m}-01` : '')
export function monthEnd(m: string): string {
  if (!m) return ''
  const [y, mo] = m.split('-').map(Number)
  return `${m}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, '0')}`
}

export function scopeFromFilters(f: Filters, materialId = ''): ConsumptionScope {
  return { plant: f.plant, type: f.type, group: f.group, materialId, from: monthStart(f.from), to: monthEnd(f.to) }
}

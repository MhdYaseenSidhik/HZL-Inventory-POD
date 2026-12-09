import type { Filters, MaterialRow, ReorderRow, SummaryRow, Uom } from '../types'

type Scope = Pick<Filters, 'plant' | 'type' | 'group' | 'crit'>

function inScope(r: { plantId: string; materialType: string; materialGroup: string; criticality: string }, f: Scope): boolean {
  return (
    (f.plant === 'ALL' || f.plant === '' || r.plantId === f.plant) &&
    (!f.type || r.materialType === f.type) &&
    (!f.group || r.materialGroup === f.group) &&
    (!f.crit || r.criticality === f.crit)
  )
}

/** Other files hold real plants only: All plants = every row. */
export const filterMaterials = (rows: MaterialRow[], f: Scope) => rows.filter((r) => inScope(r, f))
export const filterReorder = (rows: ReorderRow[], f: Scope) => rows.filter((r) => inScope(r, f))
export const filterSummary = (rows: SummaryRow[], f: Scope) => rows.filter((r) => inScope(r, f))

export type UomTotals = Record<Uom, number>
export const emptyUom = (): UomTotals => ({ EA: 0, SET: 0, L: 0 })

export function sumByUom<T extends { uom: Uom }>(rows: T[], pick: (r: T) => number): UomTotals {
  const t = emptyUom()
  for (const r of rows) t[r.uom] += pick(r)
  return t
}

export interface Bucket {
  key: string
  materials: number
  valueInr: number
  qty: UomTotals
}

/** Group the inventory summary by one dimension. Quantity stays split per uom. */
export function bucketSummary(rows: SummaryRow[], dim: 'inventoryStatus' | 'criticality' | 'abcClass' | 'materialType' | 'movementClass' | 'materialGroup', order?: string[]): Bucket[] {
  const m = new Map<string, Bucket>()
  for (const r of rows) {
    const k = r[dim]
    const b = m.get(k) ?? { key: k, materials: 0, valueInr: 0, qty: emptyUom() }
    b.materials += r.materials
    b.valueInr += r.valueInr
    b.qty[r.uom] += r.availableQty
    m.set(k, b)
  }
  const out = [...m.values()]
  if (order) out.sort((a, b) => (order.indexOf(a.key) + 99) % 99 - (order.indexOf(b.key) + 99) % 99)
  else out.sort((a, b) => b.materials - a.materials)
  return out
}

export function countByStatus(rows: MaterialRow[]): Record<string, number> {
  const o: Record<string, number> = {}
  for (const r of rows) o[r.inventoryStatus] = (o[r.inventoryStatus] ?? 0) + 1
  return o
}

const PRIORITY_RANK: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }
const CRIT_RANK: Record<string, number> = { VITAL: 0, ESSENTIAL: 1, DESIRABLE: 2 }

/** Top alerts: HIGH priority reorders, VITAL first. */
export function topAlerts(rows: ReorderRow[], limit = 6): ReorderRow[] {
  return rows
    .filter((r) => r.priority === 'HIGH')
    .sort((a, b) => (CRIT_RANK[a.criticality] ?? 9) - (CRIT_RANK[b.criticality] ?? 9) || b.estimatedValueInr - a.estimatedValueInr)
    .slice(0, limit)
}

export function sortReorder(rows: ReorderRow[]): ReorderRow[] {
  return [...rows].sort(
    (a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) || a.recommendedPrDate.localeCompare(b.recommendedPrDate) || b.estimatedValueInr - a.estimatedValueInr,
  )
}

export interface ReorderTotals {
  count: number
  byPriority: Record<string, number>
  qty: UomTotals
  valueInr: number
  shutdownLinked: number
}
export function reorderTotals(rows: ReorderRow[]): ReorderTotals {
  const byPriority: Record<string, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 }
  let valueInr = 0
  let shutdownLinked = 0
  for (const r of rows) {
    byPriority[r.priority] = (byPriority[r.priority] ?? 0) + 1
    valueInr += r.estimatedValueInr
    if (r.shutdownId) shutdownLinked++
  }
  return { count: rows.length, byPriority, qty: sumByUom(rows, (r) => r.recommendedQty), valueInr, shutdownLinked }
}

/** Distinct values for a filter dropdown. */
export const distinct = <T>(rows: T[], pick: (r: T) => string): string[] => [...new Set(rows.map(pick))].sort()

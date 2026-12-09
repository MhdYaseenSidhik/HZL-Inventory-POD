import { describe, expect, it } from 'vitest'
import { dailyForUom, filterConsumption, monthEnd, monthlyTotals, movingAverage, rangeStats, uomsIn } from './consumption'
import { bucketSummary, filterMaterials, reorderTotals, sumByUom, topAlerts } from './inventory'
import type { ConsumptionRow, MaterialRow, ReorderRow, SummaryRow } from '../types'

const c = (date: string, materialId: string, uom: 'EA' | 'SET', netConsumption: number, plantId = 'P1', group = 'G1'): ConsumptionRow => ({
  date, plantId, materialId, materialType: 'ZSPR', materialGroup: group, uom, netConsumption,
})
const rows = [c('2025-01-01', 'A', 'EA', 3), c('2025-01-01', 'B', 'EA', 4), c('2025-01-01', 'S', 'SET', 9), c('2025-01-02', 'A', 'EA', 0), c('2025-02-01', 'A', 'EA', 5, 'P2')]
const scope = { plant: 'ALL', type: '', group: '', materialId: '', from: '', to: '' }

describe('consumption selectors', () => {
  it('All plants sums every real plant; a plant filter narrows it', () => {
    expect(dailyForUom(filterConsumption(rows, scope), 'EA').map((p) => p.value)).toEqual([7, 0, 5])
    expect(dailyForUom(filterConsumption(rows, { ...scope, plant: 'P1' }), 'EA').map((p) => p.value)).toEqual([7, 0])
  })
  it('never adds quantities across units of measure', () => {
    expect(dailyForUom(rows, 'SET')).toEqual([{ date: '2025-01-01', value: 9 }])
    expect(uomsIn(rows)).toEqual(['EA', 'SET'])
  })
  it('filters by date range and by material', () => {
    expect(filterConsumption(rows, { ...scope, from: '2025-01-02', to: '2025-01-31' })).toHaveLength(1)
    expect(filterConsumption(rows, { ...scope, materialId: 'B' })).toHaveLength(1)
    expect(filterConsumption(rows, { ...scope, group: 'nope' })).toHaveLength(0)
  })
  it('computes trailing moving averages with null before a full window', () => {
    expect(movingAverage([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5])
  })
  it('totals per month and gives range stats', () => {
    const pts = dailyForUom(rows, 'EA')
    expect(monthlyTotals(pts)).toEqual([{ month: '2025-01', value: 7, days: 2 }, { month: '2025-02', value: 5, days: 1 }])
    expect(rangeStats(pts)).toMatchObject({ total: 12, peak: 7, peakDate: '2025-01-01', days: 3 })
    expect(rangeStats([]).days).toBe(0)
    expect(monthEnd('2024-02')).toBe('2024-02-29')
  })
})

const m = (id: string, plantId: string, crit: string, status = 'ACTIVE'): MaterialRow => ({
  materialId: id, plantId, description: id, materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', criticality: crit, abcClass: 'A', xyzClass: 'X',
  movementClass: 'FAST', inventoryStatus: status, availableQty: 1, valueInr: 1, daysOnHand: 1, daysSinceLastConsumption: 1,
  safetyStockQty: 1, reorderPointQty: 1, maxStockQty: 1, trailing12mDemandQty: 1,
})
const ro = (id: string, priority: 'HIGH' | 'LOW', crit: string, qty: number, inr: number, shutdownId: string | null = null): ReorderRow => ({
  recommendationId: id, materialId: id, plantId: 'P1', materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', criticality: crit, priority,
  recommendedPrDate: '2026-01-01', recommendedQty: qty, estimatedValueInr: inr, availableQty: 0, openPrQty: 0, openPoQty: 0, safetyStockQty: 0, reorderPointQty: 0, reason: 'x', shutdownId,
})
const sm = (status: string, uom: 'EA' | 'L', materials: number, qty: number, inr: number): SummaryRow => ({
  plantId: 'P1', materialGroup: 'G1', materialType: 'ZSPR', uom, criticality: 'VITAL', movementClass: 'FAST', inventoryStatus: status, abcClass: 'A', materials, availableQty: qty, valueInr: inr,
})

describe('inventory selectors', () => {
  it('filters materials by plant and criticality', () => {
    const ms = [m('a', 'P1', 'VITAL'), m('b', 'P2', 'VITAL'), m('c', 'P1', 'DESIRABLE')]
    expect(filterMaterials(ms, { plant: 'ALL', type: '', group: '', crit: '' })).toHaveLength(3)
    expect(filterMaterials(ms, { plant: 'P1', type: '', group: '', crit: 'VITAL' })).toHaveLength(1)
  })
  it('buckets the summary keeping quantity split per uom', () => {
    const b = bucketSummary([sm('ACTIVE', 'EA', 2, 10, 100), sm('ACTIVE', 'L', 1, 5, 50), sm('OBSOLETE', 'EA', 1, 1, 10)], 'inventoryStatus')
    expect(b[0]).toMatchObject({ key: 'ACTIVE', materials: 3, valueInr: 150, qty: { EA: 10, SET: 0, L: 5 } })
  })
  it('orders top alerts HIGH only, VITAL first', () => {
    const a = topAlerts([ro('1', 'LOW', 'VITAL', 1, 1), ro('2', 'HIGH', 'ESSENTIAL', 1, 9), ro('3', 'HIGH', 'VITAL', 1, 1)])
    expect(a.map((r) => r.materialId)).toEqual(['3', '2'])
  })
  it('totals reorder per priority, per uom and counts shutdown-linked', () => {
    const t = reorderTotals([ro('1', 'HIGH', 'VITAL', 5, 100, 'SD1'), ro('2', 'LOW', 'VITAL', 2, 20)])
    expect(t).toMatchObject({ count: 2, valueInr: 120, shutdownLinked: 1, byPriority: { HIGH: 1, LOW: 1 } })
    expect(t.qty.EA).toBe(7)
    expect(sumByUom([{ uom: 'L' as const, v: 3 }], (r) => r.v).L).toBe(3)
  })
})

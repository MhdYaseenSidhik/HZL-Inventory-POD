import { describe, expect, it } from 'vitest'
import { kpiFilterNotApplied, kpiPlantId, kpiSeries, kpiSummary, kpiTone, shiftMonth } from './kpi'
import type { KpiRow } from '../types'

const row = (month: string, plantId: string, value: number): KpiRow => ({ month, plantId, kpiCode: 'DOH', value, uom: 'DAYS', scenario: 'actual' })
const rows = [
  row('2025-12', 'ALL_PLANTS', 50), row('2025-11', 'ALL_PLANTS', 40), row('2024-12', 'ALL_PLANTS', 25),
  row('2025-12', 'HZL_DEMO_01', 60), row('2025-11', 'HZL_DEMO_01', 80),
]

describe('All plants rule', () => {
  it('maps All plants to the ALL_PLANTS rows, never a sum of plants', () => {
    expect(kpiPlantId('ALL')).toBe('ALL_PLANTS')
    expect(kpiPlantId('HZL_DEMO_01')).toBe('HZL_DEMO_01')
    expect(kpiSeries(rows, kpiPlantId('ALL'), 'DOH').map((p) => p.value)).toEqual([25, 40, 50])
  })
  it('flags filters that kpis.json cannot honour', () => {
    expect(kpiFilterNotApplied({ type: '', group: '', crit: '' })).toBe(false)
    expect(kpiFilterNotApplied({ type: 'ZSPR', group: '', crit: '' })).toBe(true)
    expect(kpiFilterNotApplied({ type: '', group: '', crit: 'VITAL' })).toBe(true)
  })
})

describe('summary and direction colouring', () => {
  it('computes change versus prior month and same month last year', () => {
    const s = kpiSummary(kpiSeries(rows, 'ALL_PLANTS', 'DOH'), '2025-12')
    expect(s.prev).toBe(40)
    expect(s.prevDelta).toBe(10)
    expect(s.prevDeltaPct).toBe(25)
    expect(s.yoy).toBe(25)
    expect(s.yoyDeltaPct).toBe(100)
  })
  it('returns null when the comparison month is missing', () => {
    const s = kpiSummary(kpiSeries(rows, 'HZL_DEMO_01', 'DOH'), '2025-12')
    expect(s.yoy).toBeNull()
    expect(s.yoyDeltaPct).toBeNull()
  })
  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2025-01', -1)).toBe('2024-12')
    expect(shiftMonth('2025-12', -12)).toBe('2024-12')
  })
  it('colours against the catalog direction; neutral is never good or bad', () => {
    expect(kpiTone('lower_is_better', -5)).toBe('good')
    expect(kpiTone('lower_is_better', 5)).toBe('bad')
    expect(kpiTone('higher_is_better', 5)).toBe('good')
    expect(kpiTone('higher_is_better', -5)).toBe('bad')
    expect(kpiTone('neutral', 5)).toBe('neutral')
    expect(kpiTone('lower_is_better', 0)).toBe('flat')
    expect(kpiTone('lower_is_better', null)).toBe('flat')
  })
})

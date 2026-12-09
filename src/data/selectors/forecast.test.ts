import { describe, expect, it } from 'vitest'
import {
  backtestDaily, forecastDaily, forecastMonthly, horizonMonths, horizonTotalsBy, horizonTotalsByUom,
  shutdownSpans, totalsForHorizon, wape, type FScope,
} from './forecast'
import type { ForecastRow, ForecastTotal, HoldoutSeriesRow } from '../types'

const all: FScope = { plant: 'ALL', type: '', group: '', materialId: '' }
const tot = (materialId: string, uom: 'EA' | 'SET' | 'L', days: number, predicted: number, group = 'G1'): ForecastTotal => ({
  seriesId: `${materialId}|P1`, materialId, plantId: 'P1', materialGroup: group, materialType: 'ZSPR', uom, days, predicted,
})
const totals = [
  tot('A', 'EA', 90, 100), tot('A', 'EA', 180, 210), tot('B', 'EA', 90, 50, 'G2'), tot('C', 'SET', 90, 7, 'G3'), tot('C', 'SET', 180, 15, 'G3'),
]

describe('horizon filtering', () => {
  it('takes the totals rows for exactly the selected days', () => {
    expect(totalsForHorizon(totals, 90, all)).toHaveLength(3)
    expect(totalsForHorizon(totals, 180, all)).toHaveLength(2)
    expect(totalsForHorizon(totals, 365, all)).toHaveLength(0)
  })
  it('never adds quantities across units of measure', () => {
    const t = horizonTotalsByUom(totals, 90, all)
    expect(t).toEqual({ EA: 150, SET: 7, L: 0 })
  })
  it('sums groups from totals rows, split per uom', () => {
    const g = horizonTotalsBy(totals, 90, all, 'materialGroup')
    expect(g.map((x) => [x.key, x.uom, x.predicted])).toEqual([['G1', 'EA', 100], ['G2', 'EA', 50], ['G3', 'SET', 7]])
  })
  it('respects the material filter', () => {
    expect(horizonTotalsByUom(totals, 90, { ...all, materialId: 'B' }).EA).toBe(50)
  })
  it('labels 90 / 180 / 365 days as 3 / 6 / 12 months', () => {
    expect([90, 180, 365].map(horizonMonths)).toEqual([3, 6, 12])
  })
})

const fr = (date: string, dayAhead: number, predicted: number, uom: 'EA' | 'L' = 'EA', materialId = 'A'): ForecastRow => ({
  seriesId: `${materialId}|P1`, materialId, plantId: 'P1', materialGroup: 'G1', materialType: 'ZSPR', uom, date, dayAhead, predicted, lower: 0, upper: predicted * 2,
})
const rows = [fr('2026-01-30', 1, 1), fr('2026-01-31', 2, 2), fr('2026-02-01', 3, 4), fr('2026-02-01', 3, 9, 'L'), fr('2026-02-02', 4, 8)]

describe('daily and monthly forecast', () => {
  it('cuts at the horizon and keeps one unit', () => {
    expect(forecastDaily(rows, 'EA', 3, all).map((p) => p.value)).toEqual([1, 2, 4])
  })
  it('flags a month only partly inside the horizon', () => {
    const m = forecastMonthly(rows, 'EA', 3, all)
    expect(m).toEqual([
      { month: '2026-01', value: 3, daysCovered: 2, daysInMonth: 31, partial: true },
      { month: '2026-02', value: 4, daysCovered: 1, daysInMonth: 28, partial: true },
    ])
  })
})

describe('backtest', () => {
  const h = (date: string, actual: number, predicted: number, uom: 'EA' | 'L' = 'EA'): HoldoutSeriesRow => ({
    seriesId: 'A|P1', materialId: 'A', plantId: 'P1', materialGroup: 'G1', materialType: 'ZSPR', uom, date, actual, predicted, lower: 0, upper: 9,
  })
  it('sums actual and predicted per day for one unit only', () => {
    const pts = backtestDaily([h('2025-01-01', 10, 8), h('2025-01-01', 5, 5), h('2025-01-01', 99, 99, 'L')], 'EA', all)
    expect(pts).toEqual([{ date: '2025-01-01', actual: 15, predicted: 13 }])
  })
  it('computes WAPE as sum of absolute errors over sum of actuals', () => {
    expect(wape([{ actual: 10, predicted: 8 }, { actual: 10, predicted: 13 }])).toBeCloseTo(0.25)
    expect(wape([{ actual: 0, predicted: 3 }])).toBeNull()
  })
})

describe('shutdown shading', () => {
  it('merges consecutive shutdown dates into spans on the plotted axis', () => {
    const plotted = ['2026-03-18', '2026-03-19', '2026-03-20', '2026-03-21', '2026-03-22', '2026-03-23']
    expect(shutdownSpans(plotted, new Set(['2026-03-20', '2026-03-21', '2026-03-23']))).toEqual([
      ['2026-03-20', '2026-03-21'], ['2026-03-23', '2026-03-23'],
    ])
  })
})

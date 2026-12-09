import { describe, expect, it } from 'vitest'
import { formatInr, formatInrFull, formatKpi, formatPct, formatQty } from './format'

describe('INR formatting', () => {
  it('uses crore and lakh', () => {
    expect(formatInr(12_500_000)).toBe('₹1.25 Cr')
    expect(formatInr(430_000)).toBe('₹4.3 L')
    expect(formatInr(-430_000)).toBe('-₹4.3 L')
  })
  it('groups small values the Indian way and keeps full value for tooltips', () => {
    expect(formatInr(98_765)).toBe('₹98,765')
    expect(formatInrFull(12_345_678.5)).toBe('₹1,23,45,678.5')
  })
  it('handles missing values', () => {
    expect(formatInr(null)).toBe('n/a')
    expect(formatQty(undefined)).toBe('n/a')
  })
})

describe('quantity, percent and KPI formatting', () => {
  it('appends the unit of measure', () => {
    expect(formatQty(1234, 'EA')).toBe('1,234 EA')
    expect(formatQty(5, 'L')).toBe('5 L')
  })
  it('shows percentages with one decimal', () => {
    expect(formatPct(12.345)).toBe('12.3%')
    expect(formatPct(0.0412, false)).toBe('4.1%')
  })
  it('formats a KPI by its catalog unit', () => {
    expect(formatKpi(2_500_000, 'INR')).toBe('₹25.0 L')
    expect(formatKpi(45.25, 'DAYS')).toBe('45.3 days')
    expect(formatKpi(3, 'COUNT')).toBe('3')
  })
})

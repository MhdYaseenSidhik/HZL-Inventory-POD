const nf = (max: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: max })

/** Indian lakh / crore formatting for INR, e.g. ₹1.25 Cr, ₹4.3 L. */
export function formatInr(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return 'n/a'
  const sign = v < 0 ? '-' : ''
  const a = Math.abs(v)
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(1)} L`
  return `${sign}₹${nf(0).format(a)}`
}
export function formatInrFull(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return 'n/a'
  return `₹${nf(2).format(v)}`
}
export function formatQty(v: number | null | undefined, uom?: string): string {
  if (v == null || Number.isNaN(v)) return 'n/a'
  return `${nf(Math.abs(v) < 100 && !Number.isInteger(v) ? 1 : 0).format(v)}${uom ? ` ${uom}` : ''}`
}
export function formatPct(v: number | null | undefined, alreadyPct = true): string {
  if (v == null || Number.isNaN(v)) return 'n/a'
  return `${(alreadyPct ? v : v * 100).toFixed(1)}%`
}
export function formatNum(v: number | null | undefined, digits = 1): string {
  if (v == null || Number.isNaN(v)) return 'n/a'
  return nf(digits).format(v)
}
/** Format a KPI value by its catalog unit. */
export function formatKpi(v: number | null | undefined, uom: string): string {
  if (v == null) return 'n/a'
  switch (uom) {
    case 'INR': return formatInr(v)
    case 'PCT': return formatPct(v)
    case 'DAYS': return `${formatNum(v, 1)} days`
    case 'RATIO': return `${formatNum(v, 2)}×`
    case 'COUNT': return formatNum(v, 0)
    case 'QTY': return formatNum(v, 0)
    default: return formatNum(v, 1)
  }
}
export function formatKpiFull(v: number | null | undefined, uom: string): string {
  if (v == null) return 'n/a'
  return uom === 'INR' ? formatInrFull(v) : formatKpi(v, uom)
}
export function formatMonth(m: string): string {
  const [y, mo] = m.split('-').map(Number)
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}
export function formatDate(d: string): string {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

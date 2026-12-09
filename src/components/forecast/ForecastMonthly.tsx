import { useMemo } from 'react'
import type { Forecast, Uom } from '../../data/types'
import { forecastMonthly, type FScope } from '../../data/selectors/forecast'
import { Section, Badge } from '../ui/Primitives'
import { BarsChart } from '../charts/BarsChart'
import { DataTable, type Col } from '../ui/DataTable'
import { formatMonth, formatQty } from '../../data/format'

export function ForecastMonthly({ fc, uom, days, scope }: { fc: Forecast; uom: Uom; days: number; scope: FScope }) {
  const rows = useMemo(() => forecastMonthly(fc.rows, uom, days, scope), [fc, uom, days, scope])
  const cols: Col<(typeof rows)[number]>[] = [
    { id: 'm', header: 'Month', sort: (r) => r.month, cell: (r) => formatMonth(r.month) },
    { id: 'v', header: `Forecast (${uom})`, numeric: true, sort: (r) => r.value, cell: (r) => formatQty(Math.round(r.value), uom) },
    { id: 'd', header: 'Days covered', numeric: true, sort: (r) => r.daysCovered, cell: (r) => `${r.daysCovered} of ${r.daysInMonth}` },
    { id: 'p', header: '', width: '8rem', cell: (r) => (r.partial ? <Badge tone="warning">Partial month</Badge> : null) },
  ]
  return (
    <Section title={`Monthly forecast totals (${uom})`} subtitle="Within the selected horizon; a month cut by the horizon is flagged with the days it covers">
      <div className="grid gap-6 lg:grid-cols-2">
        <BarsChart label={`Monthly forecast in ${uom}`} unit={uom} categories={rows.map((r) => r.month)} series={[{ name: `Forecast (${uom})`, data: rows.map((r) => Math.round(r.value)), color: 'accent' }]} height={260} />
        <DataTable caption="Monthly forecast totals" rows={rows} cols={cols} rowKey={(r) => r.month} maxHeight="20rem" />
      </div>
    </Section>
  )
}

import { useMemo } from 'react'
import { useCore } from '../data/CoreData'
import { useDataset } from '../data/useDataset'
import { useFilters } from '../lib/urlState'
import { kpiPlantId, kpiSeries, kpiSummary, latestMonth } from '../data/selectors/kpi'
import { countByStatus, filterMaterials, filterReorder, topAlerts } from '../data/selectors/inventory'
import { PageHeader, Section, Badge } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { KpiNotice } from '../components/kpi/KpiNotice'
import { KpiTile } from '../components/kpi/KpiTile'
import { Gate } from '../components/ui/Gate'
import { AlertsTable } from '../components/inventory/AlertsTable'
import { formatDate, formatMonth } from '../data/format'

/** Tiles shown on the Overview, in order. Codes exist in kpis.json catalog. */
export const OVERVIEW_KPIS = [
  'GROSS_INVENTORY_QTY', 'CONSUMPTION_QTY', 'GROSS_INVENTORY_VALUE_INR', 'DAYS_ON_HAND', 'INVENTORY_TURNOVER',
  'CRITICAL_SPARE_AVAILABILITY_PCT', 'STOCKOUT_LINES', 'NON_MOVING_VALUE_INR', 'SLOW_MOVING_VALUE_INR', 'OBSOLETE_VALUE_INR',
]

export default function Overview() {
  const { kpis, manifest } = useCore()
  const [f] = useFilters()
  const plantId = kpiPlantId(f.plant)
  const month = latestMonth(kpis.rows)
  const mats = useDataset('materials')
  const reorder = useDataset('reorder')

  const tiles = useMemo(
    () => OVERVIEW_KPIS.map((code) => {
      const def = kpis.catalog.find((c) => c.code === code)
      if (!def) return null
      const series = kpiSeries(kpis.rows, plantId, code)
      return { def, series, summary: kpiSummary(series, month) }
    }).filter(Boolean) as { def: (typeof kpis.catalog)[number]; series: ReturnType<typeof kpiSeries>; summary: ReturnType<typeof kpiSummary> }[],
    [kpis, plantId, month],
  )

  return (
    <>
      <PageHeader title="Overview" subtitle={<>Plant inventory position for {formatMonth(month)} · {f.plant === 'ALL' ? 'All plants (ALL_PLANTS portfolio rows from the source)' : f.plant}</>} />
      <FilterBar show={{ type: true, group: true, crit: true }} />
      <KpiNotice f={f} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" data-testid="kpi-tiles">
        {tiles.map((t) => <KpiTile key={t.def.code} def={t.def} summary={t.summary} series={t.series} asOf={formatDate(manifest.asOf)} />)}
      </div>
      <p className="mb-6 text-xs text-muted">Quantity KPIs (QTY) are published by the source as totals over all units of measure; unit-safe quantities are on Inventory health, Materials and Demand forecast.</p>

      <Gate state={mats} name="materials">
        {(m) => {
          const rows = filterMaterials(m.rows, f)
          const c = countByStatus(rows)
          return (
            <Section title="Stock position" subtitle="Materials by inventory status (materials.json, filtered by the global filters)">
              <div className="flex flex-wrap gap-6" data-testid="status-counts">
                <Stat label="Materials" value={rows.length} />
                <Stat label="Understock" value={c.UNDERSTOCK ?? 0} tone="warning" />
                <Stat label="Critical shortage" value={c.CRITICAL_SHORTAGE ?? 0} tone="danger" />
                <Stat label="Normal" value={c.NORMAL ?? 0} tone="success" />
              </div>
            </Section>
          )
        }}
      </Gate>

      <div className="mt-6">
        <Gate state={reorder} name="reorder recommendations">
          {(r) => {
            const alerts = topAlerts(filterReorder(r.rows, f), 10)
            return (
              <Section title="Top alerts" subtitle={<>High-priority reorders, VITAL spares first <Badge tone="danger">{alerts.length} high priority</Badge></>}>
                {alerts.length ? <AlertsTable rows={alerts} /> : <p className="text-muted">No high-priority reorders for this selection.</p>}
              </Section>
            )
          }}
        </Gate>
      </div>
    </>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'warning' | 'danger' | 'success' }) {
  const c = tone === 'warning' ? 'text-warning' : tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-ink'
  return (
    <div>
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={`num text-2xl font-semibold ${c}`}>{value}</div>
    </div>
  )
}

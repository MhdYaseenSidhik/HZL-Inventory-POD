import { kpiFilterNotApplied } from '../../data/selectors/kpi'
import type { Filters } from '../../data/types'
import { Notice } from '../ui/Primitives'

export function KpiNotice({ f }: { f: Filters }) {
  if (!kpiFilterNotApplied(f)) return null
  const set = [f.type && `material type ${f.type}`, f.group && `group ${f.group}`, f.crit && `criticality ${f.crit}`].filter(Boolean).join(', ')
  return (
    <div className="mb-4" data-testid="kpi-not-filtered">
      <Notice tone="warning">KPI values are published per plant only and are <strong>not filtered</strong> by {set}. They keep the plant values.</Notice>
    </div>
  )
}

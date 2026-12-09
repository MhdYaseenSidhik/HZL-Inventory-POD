import type { ReorderRow } from '../../data/types'
import { formatInr, formatInrFull, formatQty, formatDate } from '../../data/format'
import { Badge, critTone, label, priorityTone } from '../ui/Primitives'
import { DataTable, type Col } from '../ui/DataTable'

export const reorderCols = (): Col<ReorderRow>[] => [
  { id: 'priority', header: 'Priority', width: '6.5rem', sort: (r) => ({ HIGH: 0, MEDIUM: 1, LOW: 2 }[r.priority]), cell: (r) => <Badge tone={priorityTone(r.priority)}>{label(r.priority)}</Badge> },
  { id: 'material', header: 'Material', width: '9rem', sort: (r) => r.materialId, cell: (r) => r.materialId },
  { id: 'group', header: 'Group', width: '11rem', sort: (r) => r.materialGroup, cell: (r) => label(r.materialGroup) },
  { id: 'crit', header: 'Criticality', width: '8rem', sort: (r) => r.criticality, cell: (r) => <Badge tone={critTone(r.criticality)}>{label(r.criticality)}</Badge> },
  { id: 'date', header: 'PR date', width: '8rem', sort: (r) => r.recommendedPrDate, cell: (r) => formatDate(r.recommendedPrDate) },
  { id: 'qty', header: 'Recommended qty', width: '9rem', numeric: true, sort: (r) => r.recommendedQty, cell: (r) => formatQty(r.recommendedQty, r.uom) },
  { id: 'avail', header: 'Available', width: '8rem', numeric: true, sort: (r) => r.availableQty, cell: (r) => formatQty(r.availableQty, r.uom) },
  { id: 'value', header: 'Est. value (INR)', width: '9rem', numeric: true, sort: (r) => r.estimatedValueInr, cell: (r) => <span title={formatInrFull(r.estimatedValueInr)}>{formatInr(r.estimatedValueInr)}</span> },
]

export function AlertsTable({ rows }: { rows: ReorderRow[] }) {
  return <DataTable caption="High priority reorder alerts" rows={rows} cols={reorderCols()} rowKey={(r) => r.recommendationId} maxHeight="22rem" />
}

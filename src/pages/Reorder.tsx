import { useMemo, useState } from 'react'
import { useDataset } from '../data/useDataset'
import { useFilters } from '../lib/urlState'
import { filterReorder, reorderTotals, sortReorder } from '../data/selectors/inventory'
import { PageHeader, Section, Segmented, Badge, priorityTone, label } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { DataTable, type Col } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/States'
import { reorderCols } from '../components/inventory/AlertsTable'
import { formatInr, formatInrFull, formatQty } from '../data/format'
import type { ReorderRow } from '../data/types'

export default function Reorder() {
  const state = useDataset('reorder')
  const [f, , clear] = useFilters()
  const [prio, setPrio] = useState('')
  const [sd, setSd] = useState<'all' | 'shutdown'>('all')
  return (
    <>
      <PageHeader title="Replenishment" subtitle="Reorder recommendations with recommended PR date, quantity in the material's unit, estimated value and reason." />
      <FilterBar show={{ type: true, group: true, crit: true }} />
      <Gate state={state} name="reorder recommendations">
        {(d) => <Body rows={d.rows} f={f} prio={prio} setPrio={setPrio} sd={sd} setSd={setSd} clear={clear} />}
      </Gate>
    </>
  )
}

function Body({ rows, f, prio, setPrio, sd, setSd, clear }: { rows: ReorderRow[]; f: ReturnType<typeof useFilters>[0]; prio: string; setPrio: (p: string) => void; sd: 'all' | 'shutdown'; setSd: (s: 'all' | 'shutdown') => void; clear: () => void }) {
  const list = useMemo(() => sortReorder(filterReorder(rows, f).filter((r) => (!prio || r.priority === prio) && (sd === 'all' || r.shutdownId))), [rows, f, prio, sd])
  const t = reorderTotals(list)
  const cols: Col<ReorderRow>[] = [
    ...reorderCols(),
    { id: 'sd', header: 'Shutdown', width: '8rem', sort: (r) => r.shutdownId ?? '', cell: (r) => (r.shutdownId ? <Badge tone="warning">{r.shutdownId}</Badge> : <span className="text-muted">None</span>) },
    { id: 'why', header: 'Reason', width: 'minmax(18rem,3fr)', cell: (r) => <span title={r.reason}>{r.reason}</span> },
  ]
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5" data-testid="reorder-totals">
        <Tile k="Recommendations" v={String(t.count)} />
        <Tile k="High / Med / Low" v={`${t.byPriority.HIGH} / ${t.byPriority.MEDIUM} / ${t.byPriority.LOW}`} />
        <Tile k="Qty (EA / SET / L)" v={`${formatQty(t.qty.EA)} / ${formatQty(t.qty.SET)} / ${formatQty(t.qty.L)}`} small />
        <Tile k="Estimated value (INR)" v={formatInr(t.valueInr)} title={formatInrFull(t.valueInr)} />
        <Tile k="Shutdown-linked" v={String(t.shutdownLinked)} />
      </div>
      <Section title="Recommendations" subtitle="Sorted by priority, then PR date. Select a column header to re-sort."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Segmented label="Priority" value={prio} onChange={setPrio} options={[{ value: '', label: 'All' }, { value: 'HIGH', label: 'High' }, { value: 'MEDIUM', label: 'Medium' }, { value: 'LOW', label: 'Low' }]} />
            <Segmented label="Shutdown" value={sd} onChange={setSd} options={[{ value: 'all', label: 'All' }, { value: 'shutdown', label: 'Shutdown-linked' }]} />
          </div>
        }>
        {list.length ? <DataTable caption="Reorder recommendations" rows={list} cols={cols} rowKey={(r) => r.recommendationId} maxHeight="36rem" />
          : <EmptyState title="No recommendations match" hint={`No ${prio ? label(prio) + ' priority ' : ''}recommendations for this selection. Clear filters to see all.`} action={<button className="btn" onClick={() => { setPrio(''); setSd('all'); clear() }}>Clear filters</button>} />}
      </Section>
    </>
  )
}

function Tile({ k, v, title, small }: { k: string; v: string; title?: string; small?: boolean }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-muted">{k}</div>
      <div className={`num font-semibold ${small ? 'text-base' : 'text-xl'}`} title={title}>{v}</div>
    </div>
  )
}

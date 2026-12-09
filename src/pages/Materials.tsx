import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useDataset } from '../data/useDataset'
import { useFilters } from '../lib/urlState'
import { filterMaterials } from '../data/selectors/inventory'
import { PageHeader, Section, Badge, critTone, label, statusTone } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { DataTable, type Col } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/States'
import { MaterialDetail } from '../components/inventory/MaterialDetail'
import { formatInr, formatInrFull, formatNum, formatQty } from '../data/format'
import type { MaterialRow } from '../data/types'

export const materialCols: Col<MaterialRow>[] = [
  { id: 'id', header: 'Material', width: '8.5rem', sort: (r) => r.materialId, cell: (r) => r.materialId },
  { id: 'desc', header: 'Description', width: 'minmax(14rem,2fr)', sort: (r) => r.description, cell: (r) => r.description },
  { id: 'group', header: 'Group', width: '11rem', sort: (r) => r.materialGroup, cell: (r) => label(r.materialGroup) },
  { id: 'type', header: 'Type', width: '5rem', sort: (r) => r.materialType, cell: (r) => r.materialType },
  { id: 'crit', header: 'Criticality', width: '8rem', sort: (r) => r.criticality, cell: (r) => <Badge tone={critTone(r.criticality)}>{label(r.criticality)}</Badge> },
  { id: 'status', header: 'Status', width: '10rem', sort: (r) => r.inventoryStatus, cell: (r) => <Badge tone={statusTone(r.inventoryStatus)}>{label(r.inventoryStatus)}</Badge> },
  { id: 'abc', header: 'ABC', width: '4rem', sort: (r) => r.abcClass, cell: (r) => r.abcClass },
  { id: 'avail', header: 'Available qty', width: '9rem', numeric: true, sort: (r) => r.availableQty, cell: (r) => formatQty(r.availableQty, r.uom) },
  { id: 'rop', header: 'Reorder point', width: '9rem', numeric: true, sort: (r) => r.reorderPointQty, cell: (r) => formatQty(r.reorderPointQty, r.uom) },
  { id: 'ss', header: 'Safety stock', width: '9rem', numeric: true, sort: (r) => r.safetyStockQty, cell: (r) => formatQty(r.safetyStockQty, r.uom) },
  { id: 'doh', header: 'Days on hand', width: '8rem', numeric: true, sort: (r) => r.daysOnHand, cell: (r) => formatNum(r.daysOnHand, 1) },
  { id: 'd12', header: 'T12M demand qty', width: '10rem', numeric: true, sort: (r) => r.trailing12mDemandQty, cell: (r) => formatQty(r.trailing12mDemandQty, r.uom) },
  { id: 'val', header: 'Value (INR)', width: '8rem', numeric: true, sort: (r) => r.valueInr, cell: (r) => <span title={formatInrFull(r.valueInr)}>{formatInr(r.valueInr)}</span> },
]

export default function Materials() {
  const state = useDataset('materials')
  const [f, , clear] = useFilters()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<MaterialRow | null>(null)
  return (
    <>
      <PageHeader title="Materials" subtitle="One row per material and plant. Quantities are in each material's own unit of measure; value in INR is secondary." />
      <FilterBar show={{ type: true, group: true, crit: true }} />
      <Gate state={state} name="materials">
        {(d) => <MaterialsBody rows={d.rows} f={f} q={q} setQ={setQ} clear={clear} open={open} setOpen={setOpen} />}
      </Gate>
    </>
  )
}

function MaterialsBody({ rows, f, q, setQ, clear, open, setOpen }: { rows: MaterialRow[]; f: ReturnType<typeof useFilters>[0]; q: string; setQ: (s: string) => void; clear: () => void; open: MaterialRow | null; setOpen: (m: MaterialRow | null) => void }) {
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return filterMaterials(rows, f).filter((r) => !s || r.materialId.toLowerCase().includes(s) || r.description.toLowerCase().includes(s))
  }, [rows, f, q])
  return (
    <Section title={`${list.length} materials`} subtitle="Select a row for the material detail."
      actions={
        <label className="relative">
          <span className="sr-only">Search materials</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-3 text-muted" aria-hidden />
          <input className="field w-64 max-w-full pl-8" placeholder="Search id or description" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      }>
      {list.length ? <DataTable caption="Materials" rows={list} cols={materialCols} rowKey={(r) => r.materialId} onRow={setOpen} maxHeight="38rem" />
        : <EmptyState title="No materials match" hint="Widen the filters or clear the search to see materials again." action={<button className="btn" onClick={() => { setQ(''); clear() }}>Clear filters</button>} />}
      {open && <MaterialDetail m={open} onClose={() => setOpen(null)} />}
    </Section>
  )
}

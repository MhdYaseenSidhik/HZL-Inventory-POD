import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useDataset } from '../data/useDataset'
import { useFilters, useParam } from '../lib/urlState'
import { bucketSummary, filterMaterials, filterSummary, type Bucket } from '../data/selectors/inventory'
import { PageHeader, Section, Segmented, label } from '../components/ui/Primitives'
import { FilterBar } from '../components/shell/FilterBar'
import { Gate } from '../components/ui/Gate'
import { DataTable, type Col } from '../components/ui/DataTable'
import { BarsChart } from '../components/charts/BarsChart'
import { EmptyState } from '../components/ui/States'
import { MaterialDetail } from '../components/inventory/MaterialDetail'
import { materialCols } from './Materials'
import { formatInr, formatInrFull, formatQty } from '../data/format'
import { useCore } from '../data/CoreData'
import type { MaterialRow, SummaryRow } from '../data/types'

type Dim = 'inventoryStatus' | 'criticality' | 'abcClass' | 'materialType' | 'movementClass'
const DIMS: { value: Dim; label: string }[] = [
  { value: 'inventoryStatus', label: 'Status' }, { value: 'criticality', label: 'Criticality' }, { value: 'abcClass', label: 'ABC class' },
  { value: 'materialType', label: 'Material type' }, { value: 'movementClass', label: 'Movement class' },
]

export default function Health() {
  const summary = useDataset('inventory_summary')
  const mats = useDataset('materials')
  const [f] = useFilters()
  const [dim, setDim] = useState<Dim>('inventoryStatus')
  const [group, setGroup] = useParam('dgroup', '')
  const [open, setOpen] = useState<MaterialRow | null>(null)
  const { dims } = useCore()

  return (
    <>
      <PageHeader title="Inventory health" subtitle="Materials and available quantity by classification. Quantity is split per unit of measure (EA, SET, L) and never added across units; INR is secondary." />
      <FilterBar show={{ type: true, group: true, crit: true }} />
      <Gate state={summary} name="inventory summary">
        {(s) => <HealthBody rows={filterSummary(s.rows, f)} dim={dim} setDim={setDim} />}
      </Gate>
      <div className="mt-6">
        <Gate state={mats} name="materials">
          {(m) => (
            <DrillDown rows={filterMaterials(m.rows, f)} plant={f.plant === 'ALL' ? 'All plants' : f.plant} group={group} setGroup={setGroup} setOpen={setOpen} groupName={(c) => dims.materialGroups.find((g) => g.code === c)?.name ?? label(c)} />
          )}
        </Gate>
      </div>
      {open && <MaterialDetail m={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function HealthBody({ rows, dim, setDim }: { rows: SummaryRow[]; dim: Dim; setDim: (d: Dim) => void }) {
  const buckets = useMemo(() => bucketSummary(rows, dim), [rows, dim])
  const cols: Col<Bucket>[] = [
    { id: 'k', header: DIMS.find((d) => d.value === dim)!.label, sort: (b) => b.key, cell: (b) => label(b.key) },
    { id: 'n', header: 'Materials', numeric: true, sort: (b) => b.materials, cell: (b) => b.materials },
    { id: 'ea', header: 'Available EA', numeric: true, sort: (b) => b.qty.EA, cell: (b) => formatQty(b.qty.EA) },
    { id: 'set', header: 'Available SET', numeric: true, sort: (b) => b.qty.SET, cell: (b) => formatQty(b.qty.SET) },
    { id: 'l', header: 'Available L', numeric: true, sort: (b) => b.qty.L, cell: (b) => formatQty(b.qty.L) },
    { id: 'v', header: 'Value (INR)', numeric: true, sort: (b) => b.valueInr, cell: (b) => <span title={formatInrFull(b.valueInr)}>{formatInr(b.valueInr)}</span> },
  ]
  return (
    <Section title="Breakdown" subtitle="From inventory_summary.json" actions={<Segmented label="Dimension" value={dim} options={DIMS} onChange={setDim} />}>
      {buckets.length === 0 ? <EmptyState title="No inventory matches" hint="Clear the filters to see the full summary." /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <BarsChart label={`Materials by ${dim}`} unit="materials" categories={buckets.map((b) => label(b.key))} series={[{ name: 'Materials', data: buckets.map((b) => b.materials), color: 'accent' }]} height={260} />
          <DataTable caption="Breakdown table" rows={buckets} cols={cols} rowKey={(b) => b.key} maxHeight="18rem" />
        </div>
      )}
    </Section>
  )
}

function DrillDown({ rows, plant, group, setGroup, setOpen, groupName }: { rows: MaterialRow[]; plant: string; group: string; setGroup: (g: string) => void; setOpen: (m: MaterialRow) => void; groupName: (c: string) => string }) {
  const groups = useMemo(() => {
    const m = new Map<string, { code: string; uom: string; materials: number; qty: number; valueInr: number }>()
    for (const r of rows) {
      const g = m.get(r.materialGroup) ?? { code: r.materialGroup, uom: r.uom, materials: 0, qty: 0, valueInr: 0 }
      g.materials += 1; g.qty += r.availableQty; g.valueInr += r.valueInr
      m.set(r.materialGroup, g) // one group has one uom, so qty is a same-unit sum
    }
    return [...m.values()]
  }, [rows])
  const gcols: Col<(typeof groups)[number]>[] = [
    { id: 'g', header: 'Material group', sort: (g) => g.code, cell: (g) => groupName(g.code) },
    { id: 'u', header: 'Unit', width: '5rem', cell: (g) => g.uom },
    { id: 'n', header: 'Materials', numeric: true, sort: (g) => g.materials, cell: (g) => g.materials },
    { id: 'q', header: 'Available qty', numeric: true, sort: (g) => g.qty, cell: (g) => formatQty(g.qty, g.uom) },
    { id: 'v', header: 'Value (INR)', numeric: true, sort: (g) => g.valueInr, cell: (g) => <span title={formatInrFull(g.valueInr)}>{formatInr(g.valueInr)}</span> },
  ]
  const inGroup = rows.filter((r) => r.materialGroup === group)
  return (
    <Section title="Drill-down" subtitle="Plant, then material group, then material, then detail."
      actions={
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
          <button className="btn !h-ctlsm !border-0" onClick={() => setGroup('')} aria-current={!group ? 'page' : undefined}>{plant}</button>
          {group && <><ChevronRight size={14} className="text-muted" aria-hidden /><span className="font-medium">{groupName(group)}</span></>}
        </nav>
      }>
      {rows.length === 0 ? <EmptyState title="No materials match" hint="Clear the filters to drill down again." />
        : !group ? <DataTable caption="Material groups" rows={groups} cols={gcols} rowKey={(g) => g.code} onRow={(g) => setGroup(g.code)} maxHeight="26rem" />
        : <DataTable caption={`Materials in ${group}`} rows={inGroup} cols={materialCols} rowKey={(r) => r.materialId} onRow={setOpen} maxHeight="26rem" />}
    </Section>
  )
}

import { FilterX } from 'lucide-react'
import { useCore } from '../../data/CoreData'
import { useFilters } from '../../lib/urlState'
import { monthRange } from '../../lib/months'

function Select({ id, text, value, onChange, children }: { id: string; text: string; value: string; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted" htmlFor={id}>
      {text}
      <select id={id} className="field text-sm text-ink" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  )
}

/** Global filters; all state lives in the URL query string. */
export function FilterBar({ show }: { show: { type?: boolean; group?: boolean; crit?: boolean; months?: boolean } }) {
  const { dims, kpis } = useCore()
  const [f, set, clear] = useFilters()
  const months = monthRange(kpis.rows.map((r) => r.month))
  const dirty = Boolean(f.type || f.group || f.crit || f.from || f.to || f.plant !== 'ALL')
  return (
    <div className="card mb-6 flex flex-wrap items-end gap-3 p-3" role="group" aria-label="Global filters">
      <Select id="f-plant" text="Plant" value={f.plant} onChange={(v) => set({ plant: v })}>
        <option value="ALL">All plants</option>
        {dims.plants.map((p) => <option key={p.plantId} value={p.plantId}>{p.plantId}</option>)}
      </Select>
      {show.type && (
        <Select id="f-type" text="Material type" value={f.type} onChange={(v) => set({ type: v })}>
          <option value="">All types</option>
          {dims.materialTypes.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
        </Select>
      )}
      {show.group && (
        <Select id="f-group" text="Material group" value={f.group} onChange={(v) => set({ group: v })}>
          <option value="">All groups</option>
          {dims.materialGroups.map((g) => <option key={g.code} value={g.code}>{g.name} ({g.uom})</option>)}
        </Select>
      )}
      {show.crit && (
        <Select id="f-crit" text="Criticality" value={f.crit} onChange={(v) => set({ crit: v })}>
          <option value="">All criticality</option>
          {dims.criticality.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </Select>
      )}
      {show.months && (
        <>
          <Select id="f-from" text="From month" value={f.from} onChange={(v) => set({ from: v })}>
            <option value="">First</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Select id="f-to" text="To month" value={f.to} onChange={(v) => set({ to: v })}>
            <option value="">Last</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
        </>
      )}
      <button type="button" className="btn ml-auto" onClick={clear} disabled={!dirty}>
        <FilterX size={16} aria-hidden /> Clear filters
      </button>
    </div>
  )
}

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { ArrowDown, ArrowUp } from 'lucide-react'

export interface Col<T> {
  id: string
  header: string
  cell: (r: T) => ReactNode
  sort?: (r: T) => string | number
  numeric?: boolean
  width?: string
}

interface Props<T> {
  rows: T[]
  cols: Col<T>[]
  rowKey: (r: T) => string
  onRow?: (r: T) => void
  maxHeight?: string
  defaultSort?: { id: string; dir: 'asc' | 'desc' }
  caption: string
}

/** Sortable table with row virtualisation (only visible rows are rendered). */
export function DataTable<T>({ rows, cols, rowKey, onRow, maxHeight = '32rem', defaultSort, caption }: Props<T>) {
  const [sort, setSort] = useState(defaultSort ?? null)
  const sorted = useMemo(() => {
    const c = cols.find((x) => x.id === sort?.id)
    if (!c?.sort || !sort) return rows
    const f = c.sort
    const out = [...rows].sort((a, b) => {
      const x = f(a)
      const y = f(b)
      return typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    })
    return sort.dir === 'desc' ? out.reverse() : out
  }, [rows, cols, sort])

  const parent = useRef<HTMLDivElement>(null)
  const v = useVirtualizer({ count: sorted.length, getScrollElement: () => parent.current, estimateSize: () => 44, overscan: 8 })
  const items = v.getVirtualItems()
  const pad = items.length ? [items[0].start, v.getTotalSize() - items[items.length - 1].end] : [0, 0]
  const template = cols.map((c) => c.width ?? 'minmax(7rem,1fr)').join(' ')
  const minW = `calc(${cols.length} * 7rem)`

  return (
    <div ref={parent} className="overflow-auto rounded-sm border border-line" style={{ maxHeight }} role="region" aria-label={caption} tabIndex={0}>
      <div role="table" aria-label={caption} aria-rowcount={sorted.length + 1} style={{ minWidth: minW }}>
        <div role="row" className="sticky top-0 z-[1] grid" style={{ gridTemplateColumns: template }}>
          {cols.map((c) => {
            const active = sort?.id === c.id
            return (
              <div key={c.id} role="columnheader" aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`th ${c.numeric ? 'text-right' : ''}`}>
                {c.sort ? (
                  <button type="button" className={`inline-flex items-center gap-1 border-0 bg-transparent p-0 font-medium text-muted hover:text-ink ${c.numeric ? 'flex-row-reverse' : ''}`}
                    onClick={() => setSort(active && sort!.dir === 'asc' ? { id: c.id, dir: 'desc' } : { id: c.id, dir: 'asc' })}>
                    {c.header}
                    {active && (sort!.dir === 'asc' ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}
                  </button>
                ) : c.header}
              </div>
            )
          })}
        </div>
        <div style={{ paddingTop: pad[0], paddingBottom: pad[1] }}>
          {(items.length ? items : sorted.slice(0, 20).map((_, i) => ({ index: i, key: i }))).map((it) => {
            const r = sorted[it.index]
            return (
              <div key={rowKey(r)} role="row" tabIndex={onRow ? 0 : undefined}
                onClick={() => onRow?.(r)} onKeyDown={(e) => { if (onRow && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onRow(r) } }}
                className={`grid items-center ${onRow ? 'cursor-pointer hover:bg-surface2' : ''}`} style={{ gridTemplateColumns: template, minHeight: 44 }}>
                {cols.map((c) => (
                  <div key={c.id} role="cell" className={`td min-w-0 truncate ${c.numeric ? 'num text-right' : ''}`}>{c.cell(r)}</div>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

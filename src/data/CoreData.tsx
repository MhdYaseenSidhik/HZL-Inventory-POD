import { createContext, useContext, type ReactNode } from 'react'
import { useDataset } from './useDataset'
import { SCHEMA_VERSION, type Dims, type Kpis, type Manifest } from './types'
import { ErrorState, LoadingBlock } from '../components/ui/States'

export interface Core { manifest: Manifest; dims: Dims; kpis: Kpis }
const Ctx = createContext<Core | null>(null)

export function useCore(): Core {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCore outside CoreProvider')
  return c
}

/** Provide already-loaded core data (used by tests). */
export function CoreProvider({ value, children }: { value: Core; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Loads manifest, dims and kpis at start; refuses to render on a schemaVersion mismatch. */
export function CoreLoader({ children }: { children: ReactNode }) {
  const m = useDataset('manifest')
  const d = useDataset('dims')
  const k = useDataset('kpis')
  const wrap = (n: ReactNode) => <div className="mx-auto max-w-content p-6">{n}</div>
  const failed = [m, d, k].find((x) => x.status === 'error')
  if (failed && failed.status === 'error') {
    return wrap(<ErrorState title="Could not load the dashboard data" detail={failed.error} onRetry={() => { m.retry(); d.retry(); k.retry() }} />)
  }
  if (m.status !== 'ready' || d.status !== 'ready' || k.status !== 'ready') return wrap(<LoadingBlock label="Loading manifest, dimensions and KPIs" />)
  if (m.data.schemaVersion !== SCHEMA_VERSION) {
    return wrap(<ErrorState title="Data version mismatch" detail={`manifest.json declares schemaVersion ${m.data.schemaVersion}, but this dashboard is built for schemaVersion ${SCHEMA_VERSION} (SCHEMA.md). Nothing is shown rather than guessing.`} />)
  }
  return <Ctx.Provider value={{ manifest: m.data, dims: d.data, kpis: k.data }}>{children}</Ctx.Provider>
}

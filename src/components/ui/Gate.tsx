import type { ReactNode } from 'react'
import type { Async } from '../../data/useDataset'
import { ErrorState, LoadingBlock } from './States'

/** Renders loading / error / content for a lazily loaded dataset. */
export function Gate<T>({ state, name, children }: { state: Async<T> & { retry: () => void }; name: string; children: (data: T) => ReactNode }) {
  if (state.status === 'loading') return <LoadingBlock label={`Loading ${name}`} />
  if (state.status === 'error') return <ErrorState title={`Could not load ${name}`} detail={state.error} onRetry={state.retry} />
  return <>{children(state.data)}</>
}

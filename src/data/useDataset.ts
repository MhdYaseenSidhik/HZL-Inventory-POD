import { useCallback, useEffect, useState } from 'react'
import { loadDataset } from './loader'
import type { DatasetMap, DatasetName } from './types'

export type Async<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T }

export function useDataset<N extends DatasetName>(name: N): Async<DatasetMap[N]> & { retry: () => void } {
  const [state, setState] = useState<Async<DatasetMap[N]>>({ status: 'loading' })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    setState({ status: 'loading' })
    loadDataset(name).then(
      (data) => live && setState({ status: 'ready', data }),
      (e: Error) => live && setState({ status: 'error', error: e.message }),
    )
    return () => {
      live = false
    }
  }, [name, n])
  const retry = useCallback(() => setN((x) => x + 1), [])
  return { ...state, retry }
}

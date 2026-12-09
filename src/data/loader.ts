import type { DatasetMap, DatasetName } from './types'

const cache = new Map<string, Promise<unknown>>()

/** Single place that knows where data lives. Swap this for Cloud Storage later. */
export function datasetUrl(name: DatasetName): string {
  return `${import.meta.env.BASE_URL}data/${name}.json`
}

export function loadDataset<N extends DatasetName>(name: N): Promise<DatasetMap[N]> {
  const hit = cache.get(name)
  if (hit) return hit as Promise<DatasetMap[N]>
  const p = fetch(datasetUrl(name)).then((r) => {
    if (!r.ok) throw new Error(`Could not load ${name}.json (HTTP ${r.status})`)
    return r.json() as Promise<DatasetMap[N]>
  })
  p.catch(() => cache.delete(name))
  cache.set(name, p)
  return p
}

export function clearDatasetCache(): void {
  cache.clear()
}

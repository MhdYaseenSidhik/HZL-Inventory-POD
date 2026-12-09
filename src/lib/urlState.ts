import { useCallback, useSyncExternalStore } from 'react'
import type { Filters } from '../data/types'

/** Filters and route live in the URL: route in the hash (#/forecast), filters in the query string (?plant=...). */
const EVT = 'urlstate'
const subscribe = (cb: () => void) => {
  window.addEventListener(EVT, cb)
  window.addEventListener('popstate', cb)
  window.addEventListener('hashchange', cb)
  return () => {
    window.removeEventListener(EVT, cb)
    window.removeEventListener('popstate', cb)
    window.removeEventListener('hashchange', cb)
  }
}
const snapshot = () => window.location.search + window.location.hash

export const DEFAULT_FILTERS: Filters = { plant: 'ALL', type: '', group: '', crit: '', from: '', to: '' }
const KEYS = Object.keys(DEFAULT_FILTERS) as (keyof Filters)[]

export function parseFilters(search: string): Filters {
  const p = new URLSearchParams(search)
  const f = { ...DEFAULT_FILTERS }
  for (const k of KEYS) {
    const v = p.get(k)
    if (v) f[k] = v
  }
  return f
}

export function useParams(): URLSearchParams {
  useSyncExternalStore(subscribe, snapshot)
  return new URLSearchParams(window.location.search)
}

export function setParams(patch: Record<string, string | null>): void {
  const p = new URLSearchParams(window.location.search)
  for (const [k, v] of Object.entries(patch)) {
    if (v == null || v === '' || (k === 'plant' && v === 'ALL')) p.delete(k)
    else p.set(k, v)
  }
  const q = p.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}${window.location.hash}`)
  window.dispatchEvent(new Event(EVT))
}

export function useFilters(): [Filters, (patch: Partial<Filters>) => void, () => void] {
  const params = useParams()
  const f = parseFilters(params.toString())
  const set = useCallback((patch: Partial<Filters>) => setParams(patch as Record<string, string>), [])
  const clear = useCallback(() => setParams(Object.fromEntries(KEYS.map((k) => [k, null]))), [])
  return [f, set, clear]
}

/** A single extra param (tab, horizon, material ...) kept in the URL. */
export function useParam(key: string, fallback: string): [string, (v: string) => void] {
  const params = useParams()
  return [params.get(key) ?? fallback, (v: string) => setParams({ [key]: v === fallback ? null : v })]
}

export function useRoute(): string {
  useSyncExternalStore(subscribe, snapshot)
  const h = window.location.hash.replace(/^#/, '')
  return h.split('?')[0] || '/'
}

export function href(route: string): string {
  return `${window.location.search}#${route}`
}

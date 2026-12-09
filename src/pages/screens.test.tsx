import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComponentType } from 'react'
import { fixtures } from '../test/fixtures'
import { CoreProvider } from '../data/CoreData'

// jsdom has no canvas: charts are replaced by a labelled placeholder (their options are covered by selector tests).
vi.mock('../components/charts/EChart', () => ({
  EChart: ({ label }: { label: string }) => <div role="img" aria-label={label} data-testid="chart" />,
  axisStyle: () => ({}),
  compact: (v: number) => String(v),
}))
vi.mock('../data/loader', () => ({
  loadDataset: (name: keyof typeof fixtures) => Promise.resolve(fixtures[name]),
  datasetUrl: (n: string) => `/data/${n}.json`,
  clearDatasetCache: () => undefined,
}))

const core = { manifest: fixtures.manifest, dims: fixtures.dims, kpis: fixtures.kpis }

async function renderPage(load: () => Promise<{ default: ComponentType }>) {
  const Page = (await load()).default
  return render(<CoreProvider value={core}><Page /></CoreProvider>)
}

beforeEach(() => { window.history.replaceState(null, '', '/') })
afterEach(() => vi.restoreAllMocks())

describe('screens render with fixture data', () => {
  const cases: [string, () => Promise<{ default: ComponentType }>, RegExp][] = [
    ['Overview', () => import('./Overview'), /overview/i],
    ['KPI scorecard', () => import('./Scorecard'), /scorecard/i],
    ['Inventory health', () => import('./Health'), /inventory health/i],
    ['Materials', () => import('./Materials'), /materials/i],
    ['Replenishment', () => import('./Reorder'), /replenishment|reorder/i],
    ['Daily consumption', () => import('./Consumption'), /daily consumption/i],
    ['Demand forecast', () => import('./Forecast'), /demand forecast/i],
    ['Plan vs actual', () => import('./PlanVsActual'), /plan/i],
  ]
  for (const [name, load, heading] of cases) {
    it(`${name} shows its heading and finishes loading`, async () => {
      await renderPage(load)
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
      await waitFor(() => expect(screen.queryByText(/^Loading /)).not.toBeInTheDocument(), { timeout: 3000 })
      expect(screen.queryByText(/could not load/i)).not.toBeInTheDocument()
    })
  }

  it('Demand forecast offers 3 / 6 / 12 months and labels the backtest as a backtest', async () => {
    await renderPage(() => import('./Forecast'))
    expect(await screen.findByRole('button', { name: /3 months/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /6 months/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /12 months/i })).toBeInTheDocument()
    window.history.replaceState(null, '', '/?view=backtest')
    window.dispatchEvent(new Event('urlstate'))
    await waitFor(() => expect(screen.getAllByText(/backtest/i).length).toBeGreaterThan(1))
  })
})

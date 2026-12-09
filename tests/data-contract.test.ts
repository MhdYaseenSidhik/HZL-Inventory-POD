// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const PLANT = 'HZL_DEMO_01'
const UOMS = ['EA', 'SET', 'L']

const read = <T = any>(name: string): T =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../public/data/${name}`, import.meta.url)), 'utf8')) as T

const manifest = read('manifest.json')
const dims = read('dims.json')
const kpis = read('kpis.json')
const summary = read('inventory_summary.json')
const materials = read('materials.json')
const reorder = read('reorder.json')
const plan = read('plan_vs_actual.json')
const consumption = read('consumption_daily.json')
const holdout = read('forecast_holdout.json')
const forecast = read('forecast.json')

const groupUom: Record<string, string> = Object.fromEntries(dims.materialGroups.map((g: any) => [g.code, g.uom]))
const dayMs = 86_400_000
const dayNumber = (d: string) => Date.parse(`${d}T00:00:00Z`) / dayMs
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= Math.max(rel * Math.max(Math.abs(a), Math.abs(b)), 1e-6)

describe('manifest and schema (Ticket 1)', () => {
  it('declares schemaVersion 4 and the same version in SCHEMA.md', () => {
    expect(manifest.schemaVersion).toBe(4)
    const schema = readFileSync(fileURLToPath(new URL('../public/data/SCHEMA.md', import.meta.url)), 'utf8')
    expect(schema).toMatch(/schemaVersion 4/)
  })
  it('is scoped to Plant 1 and the two spare material types', () => {
    expect(manifest.plantScope).toBe(PLANT)
    expect([...manifest.materialTypes].sort()).toEqual(['ZSPN', 'ZSPR'])
  })
  it('states whether backcast rows are included, as a boolean with a note', () => {
    expect(typeof manifest.backcastIncluded).toBe('boolean')
    expect(manifest.backcastNote.length).toBeGreaterThan(0)
  })
  it('carries the simulated-POC disclaimer', () => {
    expect(manifest.disclaimer).toMatch(/Simulated POC/i)
  })
  it('lists every ticket-1 file and its row count matches the file', () => {
    const actual: Record<string, number> = {
      'kpis.json': kpis.rows.length,
      'inventory_summary.json': summary.rows.length,
      'materials.json': materials.rows.length,
      'reorder.json': reorder.rows.length,
      'plan_vs_actual.json': plan.rows.length,
      'consumption_daily.json': consumption.rows.length,
    }
    const listed = new Map<string, any>(manifest.files.map((f: any) => [f.name, f]))
    expect(listed.has('dims.json')).toBe(true)
    for (const [name, rows] of Object.entries(actual)) {
      expect(listed.get(name), `${name} missing from manifest`).toBeDefined()
      expect(listed.get(name).rows, name).toBe(rows)
    }
  })
})

describe('plant scope', () => {
  it('keeps only HZL_DEMO_01 in every file except kpis.json', () => {
    expect(dims.plants.map((p: any) => p.plantId)).toEqual([PLANT])
    const sets: [string, any[]][] = [
      ['inventory_summary', summary.rows], ['materials', materials.rows], ['reorder', reorder.rows],
      ['plan_vs_actual', plan.rows], ['consumption_daily', consumption.rows],
      ['forecast_holdout.series', holdout.series], ['forecast.rows', forecast.rows], ['forecast.totals', forecast.totals],
    ]
    for (const [name, rows] of sets) {
      const other = new Set(rows.map((r) => r.plantId).filter((p) => p !== PLANT))
      expect([...other], `${name} has other plants`).toEqual([])
    }
  })
  it('keeps ALL_PLANTS only in kpis.json', () => {
    const plants = new Set(kpis.rows.map((r: any) => r.plantId))
    expect([...plants].sort()).toEqual(['ALL_PLANTS', PLANT])
  })
  it('only has the ZSPR and ZSPN material types', () => {
    for (const r of materials.rows) expect(['ZSPR', 'ZSPN']).toContain(r.materialType)
  })
})

describe('units of measure', () => {
  const quantityRows: [string, any[]][] = [
    ['materials', materials.rows], ['inventory_summary', summary.rows], ['reorder', reorder.rows],
    ['consumption_daily', consumption.rows], ['forecast_holdout.series', holdout.series],
    ['forecast.rows', forecast.rows], ['forecast.totals', forecast.totals],
  ]
  it('puts a valid uom on every row that has a quantity, taken from the material group', () => {
    for (const [name, rows] of quantityRows) {
      const bad = rows.filter((r) => !UOMS.includes(r.uom) || r.uom !== groupUom[r.materialGroup])
      expect(bad.length, `${name}: ${bad.length} rows with a missing or wrong uom`).toBe(0)
    }
  })
  it('keeps plan_vs_actual value-based: INR, no quantity or uom columns', () => {
    expect(plan.valueBasis).toBe('INR')
    for (const r of plan.rows.slice(0, 50)) {
      expect(r).not.toHaveProperty('uom')
      expect(r).not.toHaveProperty('qty')
    }
  })
  it('summary available quantity reconciles with materials, per uom', () => {
    const sum = (rows: any[], pick: (r: any) => number) => {
      const t: Record<string, number> = { EA: 0, SET: 0, L: 0 }
      for (const r of rows) t[r.uom] += pick(r)
      return t
    }
    const a = sum(materials.rows, (r) => r.availableQty)
    const b = sum(summary.rows, (r) => r.availableQty)
    for (const u of UOMS) expect(near(a[u], b[u], 1e-9), `${u}: ${a[u]} vs ${b[u]}`).toBe(true)
    expect(summary.rows.reduce((s: number, r: any) => s + r.materials, 0)).toBe(materials.rows.length)
  })
  it('only recommends reorders for materials that exist', () => {
    const ids = new Set(materials.rows.map((r: any) => r.materialId))
    for (const r of reorder.rows) expect(ids.has(r.materialId)).toBe(true)
  })
})

describe('daily consumption: dense spine from first to last day', () => {
  const days = dayNumber(consumption.to) - dayNumber(consumption.from) + 1
  const ids = new Set(materials.rows.map((r: any) => r.materialId))

  it('covers 2022-01-01 to 2025-12-31 and the rows agree with from/to', () => {
    expect(consumption.from).toBe('2022-01-01')
    expect(consumption.to).toBe('2025-12-31')
    expect(days).toBe(1461)
    const dates = consumption.rows.map((r: any) => r.date)
    expect(dates.reduce((m: string, d: string) => (d < m ? d : m))).toBe(consumption.from)
    expect(dates.reduce((m: string, d: string) => (d > m ? d : m))).toBe(consumption.to)
  })
  it('has exactly materials x days rows', () => {
    expect(ids.size).toBe(50)
    expect(consumption.rows.length).toBe(ids.size * days)
  })
  it('has no duplicate material-day and every material has every day', () => {
    const seen = new Set<string>()
    const perMaterial = new Map<string, number>()
    for (const r of consumption.rows) {
      const k = `${r.materialId}|${r.date}`
      expect(seen.has(k), `duplicate ${k}`).toBe(false)
      seen.add(k)
      perMaterial.set(r.materialId, (perMaterial.get(r.materialId) ?? 0) + 1)
      expect(Number.isFinite(r.netConsumption)).toBe(true)
    }
    expect([...perMaterial.keys()].sort()).toEqual([...ids].sort())
    for (const [m, n] of perMaterial) expect(n, m).toBe(days)
  })
  it('reconciles December 2025 with the published CONSUMPTION_QTY KPI', () => {
    const total = consumption.rows.filter((r: any) => r.date.startsWith('2025-12')).reduce((s: number, r: any) => s + r.netConsumption, 0)
    const kpi = kpis.rows.find((r: any) => r.plantId === PLANT && r.kpiCode === 'CONSUMPTION_QTY' && r.month.startsWith('2025-12'))
    expect(kpi).toBeDefined()
    expect(Math.abs(total - kpi.value)).toBeLessThan(1)
  })
})

describe('kpis', () => {
  it('every row has a kpi in the catalog and a simulated scenario', () => {
    const codes = new Set(kpis.catalog.map((k: any) => k.code))
    for (const r of kpis.rows) {
      expect(codes.has(r.kpiCode)).toBe(true)
      expect(r.scenario).toBe('SIMULATED_BASELINE')
    }
  })
  it('gives every catalog KPI a direction the dashboard can colour by', () => {
    for (const k of kpis.catalog) expect(['higher_is_better', 'lower_is_better', 'neutral']).toContain(k.direction)
  })
})

describe('forecast (Ticket 2): 2026-01-01 to 2026-12-31, daily', () => {
  const addDays = (d: string, n: number) => new Date((dayNumber(d) + n) * dayMs).toISOString().slice(0, 10)

  it('is available, labelled a forecast and covers 365 days', () => {
    expect(forecast.available).toBe(true)
    expect(forecast.kind).toBe('forecast')
    expect(forecast.granularity).toBe('day')
    expect(forecast.predictionLength).toBe(365)
    expect(forecast.forecastFrom).toBe('2026-01-01')
    expect(forecast.forecastTo).toBe('2026-12-31')
    expect(forecast.horizons.map((h: any) => h.days)).toEqual([90, 180, 365])
  })
  it('has one row per material per day, dayAhead 1..365 matching the date', () => {
    expect(forecast.rows.length).toBe(50 * 365)
    const seen = new Set<string>()
    for (const r of forecast.rows) {
      expect(r.date).toBe(addDays('2026-01-01', r.dayAhead - 1))
      const k = `${r.seriesId}|${r.date}`
      expect(seen.has(k)).toBe(false)
      seen.add(k)
      expect(Number.isFinite(r.predicted)).toBe(true)
    }
    expect(new Set(forecast.rows.map((r: any) => r.seriesId)).size).toBe(50)
  })
  it('makes the 90 / 180 / 365-day totals the sums of the first 90 / 180 / 365 forecast days', () => {
    expect(forecast.totals.length).toBe(150)
    const sums = new Map<string, number>()
    for (const t of forecast.totals) {
      const first = forecast.rows.filter((r: any) => r.seriesId === t.seriesId && r.dayAhead <= t.days)
      expect(first.length).toBe(t.days)
      const sum = first.reduce((s: number, r: any) => s + r.predicted, 0)
      expect(near(sum, t.predicted, 1e-6), `${t.seriesId} ${t.days}d: ${sum} vs ${t.predicted}`).toBe(true)
      sums.set(`${t.seriesId}|${t.days}`, sum)
    }
    expect(sums.size).toBe(150)
  }, 60_000)
  it('has a plant day series and 12 plant months that add up to the 365 days', () => {
    expect(forecast.byPlantDay.length).toBe(365)
    expect(forecast.byPlantMonth.length).toBe(12)
    expect(forecast.byPlantMonth.reduce((s: number, m: any) => s + m.days, 0)).toBe(365)
  })
  it('lists the 23 planned 2026 shutdown days, all inside the forecast window', () => {
    const dates: string[] = forecast.plannedShutdownDays.map((d: any) => d.date)
    expect(dates.length).toBe(23)
    for (const d of dates) expect(d >= '2026-01-01' && d <= '2026-12-31').toBe(true)
    expect(dates).toContain('2026-03-20')
    expect(dates).toContain('2026-04-03')
    expect(dates).toContain('2026-09-16')
    expect(dates).toContain('2026-09-23')
  })
  it('records what Context Flow was given about the future shutdown dates', () => {
    expect(forecast.note.length).toBeGreaterThan(0)
  })
  it('contains no day that is already history', () => {
    for (const r of forecast.rows) expect(r.date > consumption.to).toBe(true)
  })
})

describe('backtest is never presented as the forecast', () => {
  it('is labelled a backtest over the last 365 days of history', () => {
    expect(holdout.kind).toBe('backtest')
    expect(holdout.granularity).toBe('day')
    expect(holdout.holdoutFrom).toBe('2025-01-01')
    expect(holdout.holdoutTo).toBe('2025-12-31')
    expect(holdout.series.length).toBe(50 * 365)
    for (const r of holdout.series) expect(r.date <= consumption.to).toBe(true)
  })
  it('reports daily MAE and WAPE, WAPE of the 90 / 180 / 365-day totals and the shutdown-day comparison', () => {
    expect(holdout.error.mae).toBeGreaterThan(0)
    expect(holdout.error.wape).toBeGreaterThan(0)
    expect(holdout.error.totals.map((t: any) => t.days)).toEqual([90, 180, 365])
    expect(holdout.error.shutdownDays.actualAvg).toBeGreaterThan(0)
    expect(holdout.error.shutdownDays.predictedAvg).toBeGreaterThan(0)
  })
  it('reports an MAE and WAPE that match its own series', () => {
    let abs = 0
    let act = 0
    for (const r of holdout.series) { abs += Math.abs(r.actual - r.predicted); act += r.actual }
    expect(near(abs / holdout.series.length, holdout.error.mae, 0.02)).toBe(true)
    const wape = abs / act
    expect(near(wape, holdout.error.wape, 0.02) || near(wape * 100, holdout.error.wape, 0.02)).toBe(true)
  })
  it('uses the real consumption as the held-out actuals', () => {
    const real = new Map<string, number>()
    for (const r of consumption.rows) if (r.date >= '2025-01-01') real.set(`${r.materialId}|${r.date}`, r.netConsumption)
    for (const r of holdout.series) {
      const v = real.get(`${r.materialId}|${r.date}`)
      expect(v, `${r.materialId} ${r.date}`).toBeDefined()
      expect(Math.abs((v as number) - r.actual)).toBeLessThan(0.01)
    }
  }, 60_000)
})

describe('experiment record is consistent across files', () => {
  it('uses one experiment id in the manifest, the forecast and the backtest', () => {
    expect(manifest.forecast).not.toBeNull()
    expect(forecast.experimentId).toBe(manifest.forecast.experimentId)
    expect(holdout.experimentId).toBe(manifest.forecast.experimentId)
  })
  it('records a time_series, 365-day, RMSE experiment with a creation time and a best model', () => {
    const f = manifest.forecast
    expect(f.problemType).toBe('time_series')
    expect(f.predictionLength).toBe(365)
    expect(f.metric.name.toUpperCase()).toBe('RMSE')
    expect(f.seriesCount).toBe(50)
    expect(Number.isNaN(Date.parse(f.experimentCreatedAt))).toBe(false)
    expect(f.bestModel.length).toBeGreaterThan(0)
    expect(f.knownCovariateColumns.length).toBeGreaterThan(0)
  })
})

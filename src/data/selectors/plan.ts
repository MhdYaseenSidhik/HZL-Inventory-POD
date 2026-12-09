import type { Filters, PlanRow } from '../types'

export function filterPlan(rows: PlanRow[], f: Pick<Filters, 'plant' | 'type' | 'group' | 'from' | 'to'>, shutdownOnly = false): PlanRow[] {
  return rows.filter(
    (r) =>
      (f.plant === 'ALL' || f.plant === '' || r.plantId === f.plant) &&
      (!f.type || r.materialType === f.type) &&
      (!f.group || r.materialGroup === f.group) &&
      (!f.from || r.month >= f.from) &&
      (!f.to || r.month <= f.to) &&
      (!shutdownOnly || r.shutdownDriven),
  )
}

export interface PlanAgg {
  key: string
  planValueInr: number
  actualPoValueInr: number
  actualGrValueInr: number
  varianceInr: number
  /** variance of PO against plan, as published by the source rows summed; null when plan is 0 */
  variancePct: number | null
}

export function aggregatePlan(rows: PlanRow[], by: 'month' | 'materialGroup' | 'materialType'): PlanAgg[] {
  const m = new Map<string, PlanAgg>()
  for (const r of rows) {
    const k = r[by]
    const a = m.get(k) ?? { key: k, planValueInr: 0, actualPoValueInr: 0, actualGrValueInr: 0, varianceInr: 0, variancePct: null }
    a.planValueInr += r.planValueInr
    a.actualPoValueInr += r.actualPoValueInr
    a.actualGrValueInr += r.actualGrValueInr
    a.varianceInr += r.varianceInr
    m.set(k, a)
  }
  const out = [...m.values()]
  for (const a of out) a.variancePct = a.planValueInr === 0 ? null : (a.varianceInr / a.planValueInr) * 100
  return out.sort((a, b) => a.key.localeCompare(b.key))
}

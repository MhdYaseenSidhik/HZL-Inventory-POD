// Typed models mirroring public/data/SCHEMA.md (schemaVersion 4).
export const SCHEMA_VERSION = 4

export type Uom = 'EA' | 'SET' | 'L'
export type Direction = 'higher_is_better' | 'lower_is_better' | 'neutral'

export interface ManifestFile {
  name: string
  rows: number
  dateFrom: string | null
  dateTo: string | null
  bytes: number
  generatedAt: string
}
export interface ManifestForecast {
  experimentId: string
  experimentCreatedAt: string
  problemType: string
  granularity: string
  predictionLength: number
  seriesCount: number
  preset: string
  knownCovariateColumns: string[]
  futureAssetId: string
  bestModel: string
  metric: { name: string; value: number }
  backtestError: { mae: number; wape: number; totalsWape: Record<'90' | '180' | '365', number> }
  verdict: string
  verdictReasons: string[]
  forecastAssetId: string
  forecastFrom: string
  forecastTo: string
}
export interface Manifest {
  schemaVersion: number
  generatedAt: string
  asOf: string
  plantScope: string
  materialTypes: string[]
  disclaimer: string
  backcastIncluded: boolean
  backcastNote: string
  files: ManifestFile[]
  forecast: ManifestForecast | null
}

export interface Dims {
  plants: { plantId: string; name: string; type: string; region: string }[]
  materialGroups: { code: string; name: string; uom: Uom }[]
  materialTypes: { code: string; name: string }[]
  criticality: { code: string; name: string; serviceLevelPct: number }[]
  movementClasses: string[]
  inventoryStatuses: string[]
}

export interface KpiDef {
  code: string
  label: string
  uom: string
  direction: Direction
  definition: string
}
export interface KpiRow {
  month: string
  plantId: string
  kpiCode: string
  value: number
  uom: string
  scenario: string
}
export interface Kpis {
  catalog: KpiDef[]
  rows: KpiRow[]
}

export interface SummaryRow {
  plantId: string
  materialGroup: string
  materialType: string
  uom: Uom
  criticality: string
  movementClass: string
  inventoryStatus: string
  abcClass: string
  materials: number
  availableQty: number
  valueInr: number
}
export interface InventorySummary {
  asOf: string
  rows: SummaryRow[]
}

export interface MaterialRow {
  materialId: string
  plantId: string
  description: string
  materialGroup: string
  materialType: string
  uom: Uom
  criticality: string
  abcClass: string
  xyzClass: string
  movementClass: string
  inventoryStatus: string
  availableQty: number
  valueInr: number
  daysOnHand: number
  daysSinceLastConsumption: number
  safetyStockQty: number
  reorderPointQty: number
  maxStockQty: number
  trailing12mDemandQty: number
}
export interface Materials {
  asOf: string
  rows: MaterialRow[]
}

export interface ReorderRow {
  recommendationId: string
  materialId: string
  plantId: string
  materialGroup: string
  materialType: string
  uom: Uom
  criticality: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  recommendedPrDate: string
  recommendedQty: number
  estimatedValueInr: number
  availableQty: number
  openPrQty: number
  openPoQty: number
  safetyStockQty: number
  reorderPointQty: number
  reason: string
  shutdownId: string | null
}
export interface Reorder {
  asOf: string
  rows: ReorderRow[]
}

export interface PlanRow {
  month: string
  plantId: string
  materialGroup: string
  materialType: string
  shutdownDriven: boolean
  planValueInr: number
  actualPoValueInr: number
  actualGrValueInr: number
  varianceInr: number
  variancePct: number | null
}
export interface PlanVsActual {
  valueBasis: 'INR'
  rows: PlanRow[]
}

export interface ConsumptionRow {
  date: string
  plantId: string
  materialId: string
  materialType: string
  materialGroup: string
  uom: Uom
  netConsumption: number
}
export interface ConsumptionDaily {
  from: string
  to: string
  uom: null
  uomNote: string
  rows: ConsumptionRow[]
}

export interface HoldoutSeriesRow {
  seriesId: string
  materialId: string
  plantId: string
  materialGroup: string
  materialType: string
  uom: Uom
  date: string
  actual: number
  predicted: number
  lower: number
  upper: number
}
export interface ForecastHoldout {
  kind: 'backtest'
  granularity: 'day'
  note: string
  experimentId: string
  predictionLength: number
  holdoutFrom: string
  holdoutTo: string
  metric: { name: string; value: number }
  error: {
    mae: number
    wape: number
    totals: { days: number; wape: number }[]
    shutdownDays: { actualAvg: number; predictedAvg: number }
  }
  leaderboard: { model: string; metric: number }[]
  byPlantDay: { plantId: string; date: string; actual: number; predicted: number }[]
  byPlantMonth: { plantId: string; month: string; actual: number; predicted: number }[]
  series: HoldoutSeriesRow[]
}

export interface ForecastRow {
  seriesId: string
  materialId: string
  plantId: string
  materialGroup: string
  materialType: string
  uom: Uom
  date: string
  dayAhead: number
  predicted: number
  lower: number
  upper: number
}
export interface ForecastTotal {
  seriesId: string
  materialId: string
  plantId: string
  materialGroup: string
  materialType: string
  uom: Uom
  days: number
  predicted: number
}
export interface Forecast {
  available: boolean
  reason: string | null
  kind: 'forecast'
  granularity: 'day'
  experimentId: string
  assetId: string
  predictionLength: number
  forecastFrom: string
  forecastTo: string
  horizons: { label: string; days: number }[]
  note: string
  plannedShutdownDays: { plantId: string; date: string; shutdownId: string }[]
  totals: ForecastTotal[]
  byPlantDay: { plantId: string; date: string; dayAhead: number; predicted: number }[]
  byPlantMonth: { plantId: string; month: string; predicted: number; days: number }[]
  rows: ForecastRow[]
}

export interface DatasetMap {
  'manifest': Manifest
  'dims': Dims
  'kpis': Kpis
  'inventory_summary': InventorySummary
  'materials': Materials
  'reorder': Reorder
  'plan_vs_actual': PlanVsActual
  'consumption_daily': ConsumptionDaily
  'forecast_holdout': ForecastHoldout
  'forecast': Forecast
}
export type DatasetName = keyof DatasetMap

export interface Filters {
  plant: string // 'ALL' or a plantId
  type: string // '' = all
  group: string
  crit: string
  from: string // YYYY-MM or ''
  to: string
}
export const ALL_PLANTS = 'ALL_PLANTS'

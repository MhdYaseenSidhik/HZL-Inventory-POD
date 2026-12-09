import type { DatasetMap } from '../data/types'

const P = 'HZL_DEMO_01'
const base = { plantId: P, materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA' as const }

export const manifest: DatasetMap['manifest'] = {
  schemaVersion: 4, generatedAt: '2026-12-09T14:00:00Z', asOf: '2025-12-31', plantScope: P, materialTypes: ['ZSPR'],
  disclaimer: 'Simulated POC data for demonstration only.', backcastIncluded: false, backcastNote: 'No backcast rows.', files: [],
  forecast: {
    experimentId: 'exp1', experimentCreatedAt: '2026-12-09T14:45:38Z', problemType: 'time_series', granularity: 'day', predictionLength: 365,
    seriesCount: 1, preset: 'fast', knownCovariateColumns: ['shutdown_day'], futureAssetId: 'f', bestModel: 'WeightedEnsemble',
    metric: { name: 'RMSE', value: 8.7 }, backtestError: { mae: 14.7, wape: 0.0412, totalsWape: { '90': 0.0358, '180': 0.0354, '365': 0.0406 } },
    verdict: 'n/a', verdictReasons: [], forecastAssetId: 'a', forecastFrom: '2026-01-01', forecastTo: '2026-12-31',
  },
}
export const dims: DatasetMap['dims'] = {
  plants: [{ plantId: P, name: 'Plant 1', type: 'MINE', region: 'North' }],
  materialGroups: [{ code: 'G1', name: 'Bearings', uom: 'EA' }],
  materialTypes: [{ code: 'ZSPR', name: 'Spares' }],
  criticality: [{ code: 'VITAL', name: 'Vital', serviceLevelPct: 99 }],
  movementClasses: ['FAST'], inventoryStatuses: ['ACTIVE'],
}
export const kpis: DatasetMap['kpis'] = {
  catalog: [{ code: 'DOH', label: 'Days on hand', uom: 'DAYS', direction: 'lower_is_better', definition: 'Stock over daily demand.' }],
  rows: ['2024-12', '2025-11', '2025-12'].flatMap((month, i) => [P, 'ALL_PLANTS'].map((plantId) => ({ month, plantId, kpiCode: 'DOH', value: 40 + i, uom: 'DAYS', scenario: 'actual' }))),
}
export const inventory_summary: DatasetMap['inventory_summary'] = {
  asOf: '2025-12-31',
  rows: [{ ...base, criticality: 'VITAL', movementClass: 'FAST', inventoryStatus: 'ACTIVE', abcClass: 'A', materials: 2, availableQty: 30, valueInr: 120000 }],
}
export const materials: DatasetMap['materials'] = {
  asOf: '2025-12-31',
  rows: [{ ...base, materialId: 'M1', description: 'Bearing 6205', criticality: 'VITAL', abcClass: 'A', xyzClass: 'X', movementClass: 'FAST', inventoryStatus: 'ACTIVE', availableQty: 10, valueInr: 50000, daysOnHand: 20, daysSinceLastConsumption: 3, safetyStockQty: 5, reorderPointQty: 8, maxStockQty: 40, trailing12mDemandQty: 200 }],
}
export const reorder: DatasetMap['reorder'] = {
  asOf: '2025-12-31',
  rows: [{ ...base, recommendationId: 'R1', materialId: 'M1', criticality: 'VITAL', priority: 'HIGH', recommendedPrDate: '2026-01-05', recommendedQty: 12, estimatedValueInr: 60000, availableQty: 10, openPrQty: 0, openPoQty: 0, safetyStockQty: 5, reorderPointQty: 8, reason: 'Below reorder point', shutdownId: 'SD0049' }],
}
export const plan_vs_actual: DatasetMap['plan_vs_actual'] = {
  valueBasis: 'INR',
  rows: [{ month: '2025-12', plantId: P, materialGroup: 'G1', materialType: 'ZSPR', shutdownDriven: false, planValueInr: 100000, actualPoValueInr: 90000, actualGrValueInr: 80000, varianceInr: -10000, variancePct: -10 }],
}
const days = ['2025-12-29', '2025-12-30', '2025-12-31']
export const consumption_daily: DatasetMap['consumption_daily'] = {
  from: '2022-01-01', to: '2025-12-31', uom: null, uomNote: 'per row', 
  rows: days.map((date, i) => ({ date, plantId: P, materialId: 'M1', materialType: 'ZSPR', materialGroup: 'G1', uom: 'EA' as const, netConsumption: 5 + i })),
}
const fcRows = ['2026-01-01', '2026-01-02', '2026-01-03'].map((date, i) => ({
  seriesId: `M1|${P}`, materialId: 'M1', plantId: P, materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA' as const, date, dayAhead: i + 1, predicted: 10 + i, lower: 5, upper: 20,
}))
export const forecast: DatasetMap['forecast'] = {
  available: true, reason: null, kind: 'forecast', granularity: 'day', experimentId: 'exp1', assetId: 'a', predictionLength: 365,
  forecastFrom: '2026-01-01', forecastTo: '2026-12-31',
  horizons: [{ label: '3 months', days: 90 }, { label: '6 months', days: 180 }, { label: '12 months', days: 365 }],
  note: 'The model was given the planned shutdown dates as known covariates.',
  plannedShutdownDays: [{ plantId: P, date: '2026-01-02', shutdownId: 'SD0049' }],
  totals: [90, 180, 365].map((d) => ({ seriesId: `M1|${P}`, materialId: 'M1', plantId: P, materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA' as const, days: d, predicted: d * 10 })),
  byPlantDay: fcRows.map((r) => ({ plantId: P, date: r.date, dayAhead: r.dayAhead, predicted: r.predicted })),
  byPlantMonth: [{ plantId: P, month: '2026-01', predicted: 33, days: 3 }],
  rows: fcRows,
}
export const forecast_holdout: DatasetMap['forecast_holdout'] = {
  kind: 'backtest', granularity: 'day', note: 'Backtest on held-out 2025.', experimentId: 'exp1', predictionLength: 365,
  holdoutFrom: '2025-01-01', holdoutTo: '2025-12-31', metric: { name: 'RMSE', value: 8.7 },
  error: { mae: 14.7, wape: 0.0412, totals: [{ days: 90, wape: 0.0358 }, { days: 180, wape: 0.0354 }, { days: 365, wape: 0.0406 }], shutdownDays: { actualAvg: 38.4, predictedAvg: 37.4 } },
  leaderboard: [{ model: 'WeightedEnsemble', metric: 8.7 }],
  byPlantDay: [{ plantId: P, date: '2025-01-01', actual: 5, predicted: 6 }],
  byPlantMonth: [{ plantId: P, month: '2025-01', actual: 5, predicted: 6 }],
  series: [{ seriesId: `M1|${P}`, materialId: 'M1', plantId: P, materialGroup: 'G1', materialType: 'ZSPR', uom: 'EA', date: '2025-01-01', actual: 5, predicted: 6, lower: 2, upper: 9 }],
}

export const fixtures: DatasetMap = { manifest, dims, kpis, inventory_summary, materials, reorder, plan_vs_actual, consumption_daily, forecast_holdout, forecast }

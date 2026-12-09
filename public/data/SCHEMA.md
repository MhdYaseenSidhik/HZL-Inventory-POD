# Dashboard data contract (schemaVersion 4)

Files in `public/data/` are static JSON written by the Inventory Data Agent from Neon (`neondb`, schema `public`) through Context Flow. Nobody else writes them. `manifest.json` is written last and describes what is there.

**Scope of this release:** plant `HZL_DEMO_01` only; material types `ZSPR` and `ZSPN`. `kpis.json` also keeps the `ALL_PLANTS` portfolio rows the source publishes. **Data as of 2025-12-31** (latest date the source describes; not the run date).

**Disclaimer (from `inventory_kpi_monthly`):** Simulated POC figure. Not actual Vedanta or Hindustan Zinc performance and not a claim of realised savings.

**Backcast:** no backcast rows are included. `is_backcast_period = 'Y'` has 0 rows in the movement partitions for this plant, so `backcastIncluded` is `false`.

**Units of measure:** quantity is the primary measure; INR is secondary. Every row that carries a quantity also carries `uom` (from `ref_material_group.base_uom` by material group: EA, SET, L). Never add quantities across different units: group by material group or by `uom`. The one exception is `kpis.json`, whose quantity KPIs (`CONSUMPTION_QTY`, `GROSS_INVENTORY_QTY`) are published by the source as plant totals with uom `QTY`.

Numbers are JSON numbers, dates are `YYYY-MM-DD`, months are `YYYY-MM`, missing values are `null`. Large files are compact JSON.

## manifest.json
`{schemaVersion: 4, generatedAt, asOf, plantScope, materialTypes, disclaimer, backcastIncluded, backcastNote, files: [{name, rows, dateFrom, dateTo, bytes, generatedAt, source: {integrationId, syncId, assetId, sql}}], forecast: null | {experimentId, experimentCreatedAt, problemType, granularity: "day", predictionLength, seriesCount, preset, knownCovariateColumns: [string], futureAssetId, bestModel, metric: {name, value}, backtestError: {mae, wape, totalsWape: {"90","180","365"}}, verdict, verdictReasons: [string], forecastAssetId, forecastFrom, forecastTo}}`

`source.syncId` / `assetId` are null where the file was derived from the datasets of other files (see `source.sql`).

## dims.json
`{plants: [{plantId, name, type, region}], materialGroups: [{code, name, uom}], materialTypes: [{code, name}], criticality: [{code, name, serviceLevelPct}], movementClasses: [string], inventoryStatuses: [string]}`. Real plants only, never `ALL_PLANTS`. Sources: `dim_plant`, `ref_material_group`, `ref_criticality`, distinct values of `inventory_classification`.

## kpis.json
`{catalog: [{code, label, uom, direction: "higher_is_better" | "lower_is_better" | "neutral", definition}], rows: [{month, plantId, kpiCode, value, uom, scenario}]}`. Source: `inventory_kpi_monthly`, every KPI code and month for `HZL_DEMO_01` and `ALL_PLANTS`. `ALL_PLANTS` is the portfolio value published by the source; show it for an all-plants view instead of summing plants. No material type: the table is per plant only. `scenario` is `SIMULATED_BASELINE`.

## inventory_summary.json
`{asOf, rows: [{plantId, materialGroup, materialType, uom, criticality, movementClass, inventoryStatus, abcClass, materials, availableQty, valueInr}]}`. Source: `inventory_classification` joined to `dim_material` and `ref_material_group`, grouped by those dimensions; `materials` is a count, the others are sums. Real plants only.

## materials.json
`{asOf, rows: [{materialId, plantId, description, materialGroup, materialType, uom, criticality, abcClass, xyzClass, movementClass, inventoryStatus, availableQty, valueInr, daysOnHand, daysSinceLastConsumption, safetyStockQty, reorderPointQty, maxStockQty, trailing12mDemandQty}]}`. One row per material x plant (storage locations summed). Quantities are in `uom`.

## reorder.json
`{asOf, rows: [{recommendationId, materialId, plantId, materialGroup, materialType, uom, criticality, priority, recommendedPrDate, recommendedQty, estimatedValueInr, availableQty, openPrQty, openPoQty, safetyStockQty, reorderPointQty, reason, shutdownId}]}`. Source: `reorder_recommendation` joined to `dim_material`. Quantities are in `uom`.

## plan_vs_actual.json
`{valueBasis: "INR", rows: [{month, plantId, materialGroup, materialType, shutdownDriven (boolean), planValueInr, actualPoValueInr, actualGrValueInr, varianceInr, variancePct}]}`. Source: `business_plan_vs_actual` (`calendar_month` as `month`). Value-based (INR) only; it has no quantities. `variancePct` is null where the source has none.

## consumption_daily.json
`{from, to, uom: null, uomNote, rows: [{date, plantId, materialId, materialType, materialGroup, uom, netConsumption}]}`. Daily net consumption (issues 261 minus reversals 262) per material for every day from the first to the last day the source has; days without movements are 0 (dense spine: rows = materials x days, no duplicate days). `uom` is per row; do not add across units.

## forecast_holdout.json / forecast.json
Written by the forecast ticket. Until then `forecast.json` is `{available: false, reason: "No forecast has been run yet.", kind: "forecast", granularity: "day", horizons: [], plannedShutdownDays: [], totals: [], byPlantDay: [], byPlantMonth: [], rows: []}` and `forecast_holdout.json` does not exist.

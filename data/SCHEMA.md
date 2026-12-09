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

## forecast_holdout.json
`{kind: "backtest", granularity: "day", note, experimentId, predictionLength, holdoutFrom, holdoutTo, metric: {name, value}, error: {mae, wape, totals: [{days: 90|180|365, wape}], shutdownDays: {actualAvg, predictedAvg}}, leaderboard: [{model, metric}], byPlantDay: [{plantId, date, actual, predicted}], byPlantMonth: [{plantId, month, actual, predicted}], series: [{seriesId, materialId, plantId, materialGroup, materialType, uom, date, actual, predicted, lower, upper}]}`.
**This is a BACKTEST**: predictions for the last 365 days of history (2025-01-01 to 2025-12-31) that the model did not see. It is not a forecast of future days. `lower`/`upper` are the 0.1 / 0.9 quantiles. `byPlantDay` and `byPlantMonth` add up materials with different units (EA, SET, L) and are only for the shape of the curve; use `series` per material or per `uom` for quantities. `error.shutdownDays` compares the average actual and predicted value per material-day on held-out days that were planned shutdown days.

## forecast.json
`{available, reason, kind: "forecast", granularity: "day", experimentId, assetId, predictionLength: 365, forecastFrom: "2026-01-01", forecastTo: "2026-12-31", horizons: [{label, days}], note, plannedShutdownDays: [{plantId, date, shutdownId}], totals: [{seriesId, materialId, plantId, materialGroup, materialType, uom, days, predicted}], byPlantDay: [{plantId, date, dayAhead, predicted}], byPlantMonth: [{plantId, month, predicted, days}], rows: [{seriesId, materialId, plantId, materialGroup, materialType, uom, date, dayAhead, predicted, lower, upper}]}`.
`dayAhead` is 1 for 2026-01-01 up to 365 for 2026-12-31. `totals` has one row per material and horizon: the sum of `predicted` over dayAhead 1 to `days` (90, 180, 365 = the 3, 6 and 12-month views). `predicted` is the mean forecast from Context Flow; `lower`/`upper` are its 0.1 / 0.9 quantiles; totals, byPlantDay and byPlantMonth have no interval because quantiles cannot be summed. Quantities are in each row's `uom`: never add a total across units. `byPlantDay` / `byPlantMonth` add materials of different units and show shape only. Values are not clipped.

**Shutdown dates and the model:** the model was trained with `shutdown_day`, `planned_maintenance_qty` and `season_index` as covariates known in advance. For the forecast days Context Flow was given their 2026 values in a future values file (asset 6b196976ea482f3b9ef01e6e), including the planned 2026 shutdown days SD0049 (2026-03-20 to 2026-04-03) and SD0050 (2026-09-16 to 2026-09-23), so it *did* receive the future shutdown dates. (The ticket expected the opposite; this file records what was actually done.) Context Flow reports feature importance 0 for all covariates, so the dip on shutdown days is read from the output, not from that metric.

**Experiment:** 6b196992f31ac42cc5affebc (created 2026-12-09T14:45:38.037Z), time_series, fast preset, primary metric RMSE, engine onprem, 50 series, target learned on log1p (metrics and forecasts are in the target's units). Best model WeightedEnsemble, RMSE 8.699849.

**Not published:** a generalization verdict (the get_experiment response was truncated before it).

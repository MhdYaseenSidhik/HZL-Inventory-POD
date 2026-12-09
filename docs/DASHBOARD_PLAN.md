# Dashboard plan

Data: `public/data/` only, loaded through `src/data/` (`loadDataset(name)`). Quantity is the primary measure; INR secondary. Quantities are never added across units: every quantity view is per `uom` (EA / SET / L) or per material group. Every screen shows the simulated-POC disclaimer (manifest.disclaimer) and the as-of date (manifest.asOf, 2025-12-31). Global filters in the URL: `plant`, `type`, `group`, `crit`, `from`, `to` (month range). Each screen has skeleton loading, empty and error states. A schemaVersion other than 4 shows an error naming the mismatch.

## 1. Overview (`#/`)
- Tiles from kpis.json (plant HZL_DEMO_01, or ALL_PLANTS rows when plant = All): latest month value, change vs prior month, sparkline (last 12 months), coloured by catalog.direction (neutral = grey). KPIs: GROSS_INVENTORY_QTY and CONSUMPTION_QTY (published QTY totals, labelled "all units combined as published by source"), GROSS_INVENTORY_VALUE_INR, NON_MOVING_VALUE_INR, SLOW_MOVING_VALUE_INR, OBSOLETE_VALUE_INR, DAYS_ON_HAND, INVENTORY_TURNOVER, CRITICAL_SPARE_AVAILABILITY_PCT, STOCKOUT_LINES. Each tile shows definition (catalog) and unit.
- Understock / critical shortage counts: count of materials.json rows by inventoryStatus (UNDERSTOCK, CRITICAL_SHORTAGE).
- Top alerts: reorder.json rows with priority HIGH, VITAL first; and materials with inventoryStatus CRITICAL_SHORTAGE. Columns: material, group, criticality, priority, PR date, recommended qty + uom.
- When type / group / crit filter is set: banner "KPI tiles are plant-level and not filtered by ...".

## 2. KPI scorecard (`#/scorecard`)
- Table of all 25 catalog KPIs: label, unit, latest value, prior month change, same month last year change (months 2022-01..2025-12), 12-month sparkline, colour from direction. Plant selector (plant / All plants). Month picker limited to months in kpis.json. KPI without a prior-year value shows "n/a" (12-month KPIs start 2022-12).
- Click a row: line chart of the monthly series, both plant and ALL_PLANTS.

## 3. Inventory health (`#/health`)
- Source inventory_summary.json. Stacked bar cards: materials count and available qty **per uom** by inventoryStatus, criticality, ABC class, material type, movement class (only ACTIVE: shown as a note). Value (INR) as secondary toggle.
- Drill-down plant -> material group -> material list (materials.json) -> material detail drawer: stock, classification, safety / reorder / max, days on hand, reorder recommendation, backtest series (forecast_holdout.series) and 90/180/365 forecast totals when present. Breadcrumb navigates back.

## 4. Materials (`#/materials`)
- Virtualised table of materials.json (50 rows): id, description, group, type, uom, criticality, ABC/XYZ, status, available qty, safety, reorder point, max, days on hand, t12m demand qty, value INR (secondary, last). Sort on any column, text search, filters from the global set. Row opens the material detail.

## 5. Replenishment (`#/reorder`)
- reorder.json: filter priority, criticality, group, shutdown-linked (shutdownId not null). Table: priority, material, group, uom, recommendedPrDate, recommendedQty (+uom), available, open PR/PO qty, estimated value INR, reason (expandable), shutdown flag. Totals: count per priority; recommended qty per uom; INR total.

## 6. Daily consumption (`#/consumption`)
- consumption_daily.json (lazy). Select plant / group / material; the unit is fixed by selection: when "all groups" is chosen, the chart is per uom (a segmented control EA / SET / L), never a mixed sum.
- Daily netConsumption line with date-range brush (dataZoom), 7-day and 30-day moving averages (computed in selector), monthly totals bar (per uom), KPI strip: total, average per day, peak day for the range.
- Shutdown shading: only dates published in forecast.json.plannedShutdownDays can be shaded (2026), so history shows no shading; see GAPS.

## 7. Demand forecast (`#/forecast`) (Module B, daily)
- Horizon selector 3 / 6 / 12 months built from forecast.horizons (90 / 180 / 365 days); dates covered forecastFrom..forecastTo shown with days and months.
- Horizon totals: forecast.totals rows for the selected `days`, summed **per uom** (cards EA, SET, L), and per material group and material type (sum of totals rows). Material table with totals.
- Daily chart: last 90 days of actuals (consumption_daily) then forecast to the horizon. Scope: plant per uom (sum of rows per uom, no band since bands are not summable) or one material (rows with the lower-upper band). plannedShutdownDays shaded, with the note that the model WAS given the 2026 shutdown dates (per SCHEMA.md; this corrects the original ticket wording).
- Monthly forecast totals: byPlantMonth with `days`; partial months (days < calendar days, or beyond horizon) flagged. byPlantMonth adds units: labelled "shape only, mixed units"; the unit-safe monthly view is computed per uom from rows.
- Model panel: experiment id, created time, best model, RMSE, preset, granularity, series count; backtest MAE / WAPE and WAPE of 90 / 180 / 365-day totals; leaderboard.
- Backtest tab, labelled BACKTEST: actual vs predicted on held-out 2025 days (series, per material or per uom), monthly actual vs predicted, shutdown-day comparison (actualAvg vs predictedAvg per material-day).
- If forecast.available is false: show reason and only the backtest.

## 8. Plan versus actual (`#/plan`)
- plan_vs_actual.json, labelled **Value-based (INR)**. Plan, PO, GR value and variance by month (grouped bars + variance line), by material group (table), by material type, shutdownDriven toggle. variancePct null shows "n/a".

## GAPS
1. Planned shutdown days of 2022-2025 are not published in any file, so the history (consumption, backtest) charts cannot be shaded; only the 23 planned 2026 shutdown days are shaded (forecast.json.plannedShutdownDays). Backtest shutdown comparison is shown as the two published averages only.
2. kpis.json is plant-level: no material type, group or criticality cut; the KPIs are not filtered by those filters.
3. CONSUMPTION_QTY and GROSS_INVENTORY_QTY are published by the source as all-unit totals (uom QTY); shown as published with the caveat; unit-safe totals come from consumption_daily / materials.
4. Potential inventory reduction, working-capital opportunity, excess value and inventory days by criticality are not in the KPI catalog; not shown. Non-moving, slow-moving and obsolete are 0 in Dec 2025 and the movement class has a single value (ACTIVE).
5. Lower-upper band exists per material only (rows); no band for plant, group, type or monthly totals.
6. forecast.byPlantDay / byPlantMonth mix units (EA, SET, L): shown only as labelled shape; headline figures are per uom.
7. manifest.forecast.verdict (generalization) not published: shown as "not read back".
8. Only one plant exists in dims.json: "All plants" equals that plant for non-KPI files; KPI All plants uses ALL_PLANTS (portfolio) rows.
9. Plan versus actual has no quantities (INR only) and 75 rows without variancePct.
10. Reorder recommendations all carry PR date 2025-12-31 (single snapshot); no history of recommendations.

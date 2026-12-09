# Data profile (public/data/, schemaVersion 4, asOf 2025-12-31)

Computed with node scripts over the files at commit 0d80a93 (data PR #1 + forecast PR #2). Nothing here is estimated.

| File | Rows | Coverage | Notes |
|---|---|---|---|
| manifest.json | 9 files | generatedAt 2026-12-09T14:55:00Z | schemaVersion 4 = SCHEMA.md; backcastIncluded false |
| dims.json | 1 plant, 12 material groups, 2 types, 3 criticality, 1 movement class, 3 statuses | | plant HZL_DEMO_01 only; uom: 10 groups EA, FASTENERS SET, LUBRICANTS L |
| kpis.json | 2,092 rows; 25 catalog KPIs | 2022-01 .. 2025-12 | plants HZL_DEMO_01 + ALL_PLANTS; no nulls; 37 KPI series start 2022-12 (12-month KPIs), the rest 48 months from 2022-01 |
| inventory_summary.json | 46 rows | 2025-12-31 | 50 materials: NORMAL 43, UNDERSTOCK 6, CRITICAL_SHORTAGE 1; VITAL 6, ESSENTIAL 18, DESIRABLE 26; ABC A22/B13/C15; ZSPR 29, ZSPN 21; uom EA 46, SET 2, L 2; movementClass ACTIVE only |
| materials.json | 50 rows | 2025-12-31 | no nulls; one row per material x plant |
| reorder.json | 18 rows | all recommendedPrDate 2025-12-31 | priority HIGH 6, MEDIUM 4, LOW 8; 4 rows carry a shutdownId |
| plan_vs_actual.json | 687 rows | 2024-01 .. 2025-12 (24 months) | INR only; 12 groups x 2 types; variancePct null on 75 rows; 111 shutdownDriven rows |
| consumption_daily.json | 73,050 rows (50 x 1,461) | 2022-01-01 .. 2025-12-31 | uom EA/SET/L; no negative days; grand total 23,624,335 (all units, for reconciliation only); Dec 2025 all-unit total 586,975 = kpis CONSUMPTION_QTY |
| forecast_holdout.json | 18,250 series rows, 365 byPlantDay, 12 byPlantMonth | backtest 2025-01-01 .. 2025-12-31 | kind backtest; MAE 14.74, WAPE 4.12%; totals WAPE 90/180/365 = 3.58 / 3.54 / 4.06%; shutdown-day avg actual 38.45 vs predicted 37.41 |
| forecast.json | available true; 18,250 rows, 150 totals (50 x 3), 365 byPlantDay, 12 byPlantMonth | 2026-01-01 .. 2026-12-31 | horizons 90/180/365; 23 plannedShutdownDays (2026-03-20..04-03, 2026-09-16..09-23); no negative predictions; totals re-add to rows (0 mismatches) |

Experiment 6b196992f31ac42cc5affebc, created 2026-12-09T14:45:38.037Z, time_series, preset fast, RMSE, onprem, best model WeightedEnsemble RMSE 8.699849.

Forecast totals per unit (sum of totals rows): EA 1,421,049 / 2,980,594 / 6,189,305; SET 62,822 / 129,794 / 267,112; L 61,982 / 134,848 / 274,132 (90 / 180 / 365 days).

Contract checks: row counts equal manifest; required fields present; manifest.forecast.verdict is "not read back" (generalization verdict not published). The model received the future shutdown dates (SCHEMA.md records this; it differs from the ticket wording).

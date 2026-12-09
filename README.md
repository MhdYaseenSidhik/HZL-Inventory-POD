# HZL-Inventory-POD

Plant 1 (HZL_DEMO_01) inventory dashboard with a daily demand forecast. All figures are simulated POC figures.

## Tests

```
npm ci
npm test
```

`npm test` runs Vitest once over every `*.test.ts(x)` file:

- `tests/data-contract.test.ts` checks the published files in `public/data/` against the acceptance criteria: plant scope, `uom` on every quantity row, the dense daily consumption spine (materials x days, no duplicates), the 90 / 180 / 365-day totals being sums of the first N forecast days, the 2026 forecast window, and the backtest being kept apart from the forecast.
- `src/**/*.test.ts(x)` are unit and render tests for the selectors and screens.

Run one file with `npx vitest run tests/data-contract.test.ts`. The suite needs Node 20.19 or later.

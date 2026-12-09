# Design

No Figma or brand file exists in the repository; direction chosen: **Stripe-dense, calm** — data-dense enterprise, neutral slate surfaces, one indigo accent.

All values live in `src/styles/tokens.css` (CSS variables); `tailwind.config.js` maps them to utility names. Components never use literal colours, sizes or spacing.

## Tokens
- **Type**: Inter / system-ui stack. Scale 12 / 14 / 16 / 20 / 24 / 32 (`--text-xs..2xl`). Figures use `font-variant-numeric: tabular-nums`. Headings 600, labels 500 muted, body 400.
- **Spacing**: 4px base: 4 / 8 / 12 / 16 / 24 / 32 / 48 (`--space-*`).
- **Radii**: two — `--radius-sm` 6px (controls, chips), `--radius-md` 10px (cards).
- **Elevation**: three levels `--shadow-1..3` (card, popover, drawer); in dark mode depth comes from lighter surfaces plus a hairline ring.
- **Motion**: one duration/easing `--motion` (180ms ease-out); disabled under prefers-reduced-motion.
- **Controls**: heights 32 (`--control-sm`) and 40 (`--control-md`); touch targets are 40.
- **Layout**: centred content, max 80rem; sidebar 14.5rem collapses to a top bar with a menu on phones.
- **Light / dark**: `[data-theme]` on `<html>`; follows the system by default, the toggle overrides and persists.
- **Colour**: neutral surface scale (`--bg`, `--surface`, `--surface-2`), borders at 12-14% alpha, one accent, semantic success / warning / danger / info. KPI colour follows catalog direction (good = success, bad = danger, neutral = muted). Charts: six-colour categorical series palette tuned per theme, `--series-actual` for actuals, `--band` for the lower-upper band, `--shutdown` for planned-shutdown shading.
- **Focus**: 2px accent ring with 2px offset on every interactive element.

## Component inventory
AppShell (sidebar, top bar, theme toggle) · FilterBar (URL-bound selects) · Disclaimer footer · KpiTile · Sparkline · DeltaBadge · Card / Section · DataTable (sortable, virtualised) · SegmentedControl (horizon, unit, tabs) · Badge (priority, status, criticality) · Skeleton · EmptyState · ErrorState · Breadcrumb · Drawer (material detail) · Chart wrappers (ECharts with token theme): TrendChart, BarChart, DailyChart with brush, shutdown shading and band.

## States
Loading: skeleton in final layout. Empty: says what belongs there and offers "Clear filters". Error: inline, names the file or version mismatch, with Retry.

# Utilization Trend Narrative — Portable MVP

A portable, backend-ready **Next.js App Router** MVP for **capacity planning utilization trend analysis and breach forecasting**, combining SharePoint/CSV export ingestion with deterministic least-squares math and strict analytical guardrails.

---

## Core Method & Guardrails

- **Trend Fitting**: Ordinary least-squares (OLS) linear slope calculated over timestamped observations (`x` in fractional days), ensuring identical exports always yield identical projections.
- **Minimum Data Gate**: Requires **at least 14 observations spanning at least 14 days**. Series below this threshold report `Insufficient Data` with `Low` confidence and withhold trend fitting and breach projection.
- **2-Sigma Anomaly Exclusion**: Observations deviating `> 2σ` from the initial OLS trend line are excluded from the final slope calculation and reported separately in the **Anomalies Excluded from Trend Calculation** table.
- **Threshold & Breach Formula**:
  `Projected Breach Date = current_date + (threshold - current_value) / slope_per_day`
  Explicitly labeled as assuming the current linear rate continues unchanged, with a 95% slope confidence interval. If no capacity threshold is provided, breach projection is withheld rather than inventing a default.
- **Confidence Levels**:
  - `High`: `30+` clean points with low variance (`σ <= 3.5`)
  - `Medium`: `14–29` clean points or moderate variance (`σ <= 6.5`)
  - `Low`: `< 14` points, `< 14` days span, or high variance (`σ > 6.5`, explicitly flagged unreliable)

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Production verification:

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Key Files

- `lib/pipeline/trend-math.ts` — Pure OLS regression, 2σ outlier filter, breach projection, and 95% slope confidence interval.
- `lib/pipeline/csv-parser.ts` — CSV/TSV parser supporting `resource`, `metric`, `timestamp`, `value`, optional `threshold`, and optional `prior_baseline`.
- `lib/pipeline/narrative-generator.ts` — Produces structured narrative tables, caveats, and copyable Markdown output.
- `data/mock-utilization-exports.ts` — Deterministic SharePoint utilization sample exports + staged incoming file + paste-ready CSV sample.
- `lib/data-source/` — `UtilizationDataSource` interface and mock store (`index.ts` swap point for Microsoft Graph / DB integration).
- `components/charts/utilization-trend-chart.tsx` — Zero-dependency SVG scatter + OLS + ±2σ band + threshold visualization.
- `styles/globals.css` & `app/layout.tsx` — Global `Lexend` typography and restrained enterprise theme.

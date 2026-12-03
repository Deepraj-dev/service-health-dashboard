# Service Health Dashboard

A Next.js App Router project for reviewing daily service usage. The overview opens on the latest reporting day. Search for a service, select a table row, or apply an inclusive date range to update the report. The single-day view charts historical error rates through that day. A multi-day selection charts the selected range. The reading selector exposes each chart value by keyboard.

## Run locally

Use Node.js 22.6 or later with npm. From the project directory, run:

```sh
npm ci && npm run dev
```

Open http://localhost:3000. Run `npm run build` for a production build and `npm run typecheck` to check TypeScript.

## Project structure

- `app/` contains the page, root layout, and Tailwind theme. Shared tokens define the canvas, surfaces, typography, borders, accent color, and panel radius.
- `data/service-usage.json` contains the original assignment data. The server-rendered overview counts distinct dates and case-normalized service names.

## Data handling

Run `npm test` to check the data rules. The page and API share the pure functions in `lib/usage.ts`. The original file stays intact.

- Each service has one expected reading per reporting date. Of 241 source rows, 239 usable service-day readings remain.
- October 12 contains an exact payments duplicate. Count it once.
- October 19 contains conflicting payments readings. Keep the unique lowercase service-name match and flag the conflict. The mixed-case row carries 588,035 requests whose owner is uncertain. Flag the missing web-gateway reading for that date. When multiple conflicting rows have equal standing, omit the reading.
- Keep the two missing latency values and the negative cost as unavailable in the cleaned records. Valid request and error counts still contribute.
- Compute the error percentage as total errors divided by total requests, multiplied by 100. An empty selection returns unavailable totals. Observed zero requests yield a zero request count and an unavailable rate.

## Usage API

`GET /api/usage` returns the latest reporting day across all services. Request a service with `/api/usage?service=search` or combine it with an inclusive range, for example `/api/usage?service=search&from=2026-10-24&to=2026-10-30`. Service names are case-insensitive. The end date defaults to the latest reporting day and the start date defaults to the end date. Invalid filters return HTTP 400 with a JSON error message.

Each response includes available filter options, applied filters, totals, service rows sorted by error count, daily trend points, and data-quality issues within the selection. Coverage reports observed versus expected service-day readings. Partial totals include only observed readings. Each service row reports p95 latency for the end date in milliseconds, or null when unavailable.

## Daily insight

The insight compares the last day of the selection with the preceding seven calendar days, even when those days fall outside the selected range. It uses each service’s weighted baseline rate and requires all seven daily records, positive total baseline traffic and positive traffic on the comparison day. Among services with an increased rate, it highlights the one with the most errors on the comparison day. Ties resolve alphabetically. The error-count denominator includes all observed errors in scope on that day. When coverage limits a comparison, the card shows how many services qualified.

## One thing I’d change

I’d rank worsening services by estimated excess errors. Multiplying each service’s baseline error rate by its current request count gives an expected error count for the day. Subtracting that from observed errors would help the lead spot a smaller service whose sudden deterioration deserves attention even when a busier service has more errors overall.

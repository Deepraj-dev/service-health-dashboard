# Service Health Dashboard

A Next.js App Router project for reviewing daily service usage. The initial page shows the reporting period and service coverage from the supplied dataset.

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

Run `npm test` to check the data rules. The page and future API share the pure functions in `lib/usage.ts`. The original file stays intact.

- Each service has one expected reading per reporting date. Of 241 source rows, 239 usable service-day readings remain.
- October 12 contains an exact payments duplicate. Count it once.
- October 19 contains conflicting payments readings. Keep the unique lowercase service-name match and flag the conflict. The mixed-case row carries 588,035 requests whose owner is uncertain. Flag the missing web-gateway reading for that date. When multiple conflicting rows have equal standing, omit the reading.
- Keep the two missing latency values and the negative cost as unavailable in the cleaned records. Valid request and error counts still contribute.
- Compute the error percentage as total errors divided by total requests, multiplied by 100. An empty selection returns unavailable totals. Observed zero requests yield a zero request count and an unavailable rate.

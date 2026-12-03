# Service Health Dashboard

A Next.js App Router project for reviewing daily service usage. The initial page shows the reporting period and service coverage from the supplied dataset.

## Run locally

Use Node.js 22 or later with npm. From the project directory, run:

```sh
npm ci && npm run dev
```

Open http://localhost:3000. Run `npm run build` for a production build and `npm run typecheck` to check TypeScript.

## Project structure

- `app/` contains the page, root layout, and Tailwind theme. Shared tokens define the canvas, surfaces, typography, borders, accent color, and panel radius.
- `data/service-usage.json` contains the original assignment data. The server-rendered overview counts distinct dates and case-normalized service names.

# CoAchI

A personal training dashboard and AI coach built on the Garmin Personal API. It shows today's readiness and training status, activities with routes and intervals, a route heatmap, mileage, records, load and recovery trends, sleep and HRV, shoe mileage, steps and goals. A coach writes a morning brief and a daily suggestion, and a chat answers questions about your own training.

Status: working and in daily use by its author. It is a single-user project: bring your own Garmin API key. Not affiliated with Garmin. All data in the mocks and test fixtures is invented.

## How it works

- **Sync**: a GitHub Actions job (`sync/`) pulls from Garmin every three hours, decodes the FIT files and writes to Cloudflare D1 and R2. It also recomputes the derived metrics.
- **Metrics**: plain, tested functions in `src/metrics/` (load, readiness, HRV, sleep, records, goals, correlations). The coach explains the numbers, it does not invent them.
- **Dashboard**: a Preact single-page app in `web/`, served with the API by a Cloudflare Worker (Hono) behind Cloudflare Access.
- **Coach**: a Claude API loop with a monthly spend cap (`src/coach.ts`). The same tool registry (`src/tools.ts`) is also exposed as an MCP server, a second Worker (`src/mcp/`, setup in `docs/mcp.md`).

The architecture is in `docs/plan.md`, the metric formulas in `docs/metrics.md`, and the clickable design mock in `design/`.

## Develop

```
npm ci
npm run web:dev      # dashboard
npm run typecheck
npm test
```

Copy `wrangler.example.toml` to `wrangler.toml` and fill in your own ids and secrets; they are not committed.

## Tests

- `npm test` runs everything on synthetic data: unit, the Worker routes end to end (Access JWT, D1 and R2 shims, sync rate limit), the mileage reconciliation, and the frontend mounted in happy-dom (hash-route navigation, error card with retry).
- `npm run reconcile [path]` checks the mileage endpoints against a plain sum of `activities.distance_m` in a real SQLite export (default `exports/local.sqlite`, opened read-only). It prints only pass/fail per year and the largest difference in metres.
- Not covered: chart tooltips and real-browser layout (needs a browser framework, not added).

## License

MIT

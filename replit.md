# Retain — Banking Intelligence

Customer engagement and product utilization analytics for retention strategy, using the supplied European Bank snapshot.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/retention-intelligence run dev` — dashboard, using its managed workflow
- `python scripts/prepare-bank-data.py` — reproduce the validated dataset and downloadable reports from the supplied CSV
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/retention-intelligence test:e2e` — browser regressions through the shared proxy; start the managed dashboard and API workflows first (see `artifacts/retention-intelligence/e2e/README.md`)
- `pnpm --filter @workspace/retention-intelligence test:e2e:types` — typecheck the browser test suite
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

- The requested output is a React web artifact, rather than the Streamlit implementation named in the source brief.
- This is a static cross-sectional dataset, not a live bank connection. No external services or authentication are required.
- Scores are transparent descriptive heuristics, not validated predictions. Product depth is not assumed to monotonically improve retention.
- Current outreach candidates must have `Exited=0`; historical exits are reported separately.
- Currency was not specified by the source. EUR is a display assumption, not verified source metadata.

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

# Retain — Banking Intelligence

Customer engagement and product utilization analytics for retention strategy. Includes an interactive React dashboard, Express API, a 52-second animated overview, and research and executive reports.

## Privacy
This archive includes the supplied customer CSV and a processed snapshot containing customer-level records. Use a PRIVATE GitHub repository unless you have permission to publish the dataset. No environment secrets or installed dependencies are included.

## Requirements
Node.js 24 and pnpm. Python 3 is only needed to regenerate the data and reports.

## Install
Run `pnpm install` in this directory.

## Run locally
Use separate terminals:

1. API: `PORT=8080 pnpm --filter @workspace/api-server run dev`
2. Dashboard: `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/retention-intelligence run dev`
3. Video: `PORT=5174 BASE_PATH=/retain-film/ pnpm --filter @workspace/retain-project-film run dev`

The dashboard requests `/api` on its own origin. On Replit, the registered artifact routing handles this. Outside Replit, configure a reverse proxy so `/api` routes to port 8080 and `/` routes to port 5173; optionally route `/retain-film/` to port 5174. Without this routing, the dashboard cannot load API data.

## Contents
- `artifacts/retention-intelligence/`: interactive dashboard and printable reports in `public/reports/`
- `artifacts/api-server/`: data API and validated snapshot
- `artifacts/retain-project-film/`: editable animated film, script, and soundtrack; not an exported MP4
- `lib/`: API contract, generated client, validation, and database package
- `attached_assets/`: supplied dataset
- `scripts/prepare-bank-data.py`: reproducible validation and report generation

## Regenerate reports and data
`python scripts/prepare-bank-data.py`

## Interpretation
A single 2025 observational snapshot of 10,000 customers, not a live bank feed. Scores are descriptive heuristics, not validated predictions. EUR is a display assumption. Associations do not prove causal retention impact.

## Upload to GitHub
Extract this ZIP, create a private repository, and upload the extracted contents (not only the ZIP). Keep secrets in your hosting environment, never in version control. GitHub stores the source; hosting the full application requires a Node-capable host and API routing.

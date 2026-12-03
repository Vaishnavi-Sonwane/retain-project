# Dashboard browser regressions

Run from the workspace root with the **Retain web** and **API Server** managed
workflows running (all traffic goes through the shared preview proxy):

```sh
pnpm --filter @workspace/retention-intelligence test:e2e
pnpm --filter @workspace/retention-intelligence test:e2e:types
```

Chromium at `/repl/tools/bin/chromium` is used automatically on Replit.
Elsewhere run `pnpm --filter @workspace/retention-intelligence exec playwright install chromium`,
or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a compatible installed browser.
Set `E2E_BASE_URL` to test another **already running** environment; include its
trailing slash and artifact base path, for example `http://localhost:80/`.
The suite does not start duplicate servers, publish, or change stored data.

Most tests intercept only `/api/bank/customers` with a typed, synthetic snapshot.
The fixture crosses all filter dimensions, includes inclusive cutoff values,
two recorded years, historical exits and retained customers, more than two pages
of outreach candidates, and names containing commas, quotes and embedded newlines.
Expected membership/counts are calculated outside the app; tests do not import
the production filtering or analytics functions.

Coverage:
- All six pages via direct URLs and shared desktop/mobile navigation.
- Geography, active/inactive, both product endpoints, balance and salary
  independently, then combined and retained across all pages.
- Every chart CSV, actual bytes/filenames/CSV parsing, cohort totals, exits and
  selected visible table/KPI counts; overlapping profiles checked individually.
- Risk CSV fields, exact candidate membership, full-list export from later pages,
  every sortable column in both directions, all search fields, pagination,
  cohort shrinking, thresholds, mismatch filtering and no-candidate state.
- Filtered-empty and source-empty states, reset, failed fetch and retry.
- Real report popups/content, full-dataset scope independent of filters, and
  print invocation (not the OS print dialog or the resulting PDF bytes).
- Phone-width drawer, collapsed filters, no page-level overflow, desktop resize,
  dark/light rendered background and theme persistence after reload.
- A separate unmocked API smoke check compares the real visible cohort with
  downloaded aggregate CSV counts. It requires the API workflow.

Reports, traces and failure screenshots go under the ignored
`generated-artifacts/retention-e2e/` directory at the workspace root.
To open the HTML report:

```sh
pnpm --filter @workspace/retention-intelligence exec playwright show-report ../../generated-artifacts/retention-e2e/report
```

The suite uses Chromium with isolated contexts and no retries so failures remain
visible. It is regression coverage, not a validation of the scoring heuristic,
cross-browser certification, pixel-perfect visual testing, or an accessibility audit.

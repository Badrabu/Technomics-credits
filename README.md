# TECHNOMICS

A curated desk sample of AI-infrastructure debt. The dashboard is a static React app. It reads `public/data/bonds.json`, `public/data/macro_benchmarks.json`, `public/data/rates_history.json`, and `public/data/pending_deals.json` when the page loads, and falls back to a copy baked into the bundle if a file is missing or fails the app's checks. Clean dollar bond prices and 1-day moves are **rate-adjusted desk marks** repriced daily from official US Treasury (`2Y`, `5Y`, `10Y`, `30Y` via FRED) and NY Fed `SOFR` prints using duration/convexity (not FINRA TRACE quotes).

Three GitHub Actions keep the public rates current and monitor freshness. A weekday rates job commits SOFR and the US Treasury curve (`DGS2`, `DGS5`, `DGS10`, `DGS30`) straight to `main`. A weekday SEC filing & data validation job lists new SEC filings in a single rolling pull request (`data-update/daily-review`) whenever new filings or errors appear. A weekday staleness check verifies `update_status.json` is not stale or failing. Bond rows change only when you edit them yourself.

## Daily SEC & data check

The workflow [`.github/workflows/weekly-data-update.yml`](.github/workflows/weekly-data-update.yml) runs Monday through Friday at 14:23 UTC (the odd minute avoids top-of-hour runner queue delays). That is 06:23 Pacific during standard time and 07:23 Pacific during daylight time. GitHub's scheduler is UTC only. You can also start it by hand.

The job does four things:

1. Reads SOFR from the New York Fed (`https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json`). No key.
2. Reads the US Treasury curve (`DGS2`, `DGS5`, `DGS10`, `DGS30`) from FRED when the `FRED_API_KEY` secret is set. `DGS10` is required for the rates step; auxiliary tenors fall back cleanly to the prior values if omitted.
3. Reads SEC submissions for the CIKs derived from `bonds.json`, plus a short full-text sweep for issuers that are not on that list.
4. Maintains one conflict-free rolling pull request, branch `data-update/daily-review`, always rebased cleanly onto `origin/main` while preserving any `accepted`/`rejected`/`deferred` statuses already marked in the open PR's `data-review/queue.json`. On quiet weekdays with zero new filings and zero errors (and no open rolling PR), it skips opening an empty PR.

Merging that pull request updates `data-review/queue.json` and `public/data/update_status.json` (while weekday rate commits land on `main` automatically).

The job never edits `bonds.json` or `pending_deals.json`. Accepting a queue item does not add a bond. Adding or changing a bond is a separate edit. When you do that, update `scripts/data-update/expected-totals.json` in the same edit so the next check still knows the book total.

### What you need to set

In the GitHub repository settings:

| Name | Kind | Required | Purpose |
| --- | --- | --- | --- |
| `FRED_API_KEY` | Secret | Required for the daily rates commit. The weekday SEC filing check still runs without it and says Treasury yields were skipped. | Free key from [fredaccount.stlouisfed.org/apikeys](https://fredaccount.stlouisfed.org/apikeys). A request with no key returns HTTP 400. |
| `SEC_USER_AGENT` | Variable or secret | Yes, for the weekday filing check | A name and an email you read, for example `Technomics AI Capital Stack Monitor (you@example.com)`. SEC returns 403 "Undeclared Automated Tool" without a contact email. |

Enable Actions on the repository. This workflow asks for permission to write contents and open pull requests. If a run cannot push, set Actions → General → Workflow permissions to read and write.

The workflow files have to be on the default branch before a schedule or **Run workflow** will run from `main`. Merge this change first.

If `main` is protected, allow GitHub Actions to push. Otherwise the weekday job fails and leaves the previous rates in place.

## Daily rates & bond desk marks

[`.github/workflows/rates-daily.yml`](.github/workflows/rates-daily.yml) runs Monday through Friday at three odd-minute UTC windows (`16:17`, `18:43`, and `21:11` UTC), and from **Run workflow**.

Using multiple odd-minute windows avoids top-of-hour GitHub Actions queue delays and catches both the morning NY Fed SOFR print (~8:30 AM Eastern) and afternoon FRED `DGS2`/`DGS5`/`DGS10`/`DGS30` Treasury releases. When nothing changed since an earlier window, the job exits without creating an empty commit. The as-of date on the file is the print's date.

When any value or as-of date changed, it commits straight to `main` so the existing Cloudflare build can redeploy. The commit message looks like `rates: SOFR 4.03 / UST10Y 4.93 as of 2026-11-30`. No change means no commit.

That commit only touches:

- `public/data/macro_benchmarks.json` (SOFR, the US Treasury curve `2Y`/`5Y`/`10Y`/`30Y`, their as-of dates, and `lastDataSync`)
- `public/data/update_status.json` (the rate dates and `ratesUpdatedAt`)
- `public/data/rates_history.json` (one row per recorded date, kept for about 90 business days, deduped by date)

It does not edit `bonds.json`, `pending_deals.json`, or the filing queue. Both workflows share the concurrency group `technomics-data`, and both reset cleanly onto `origin/main`.

It commits nothing, and leaves the previous values in place, when either SOFR or `DGS10` errors (including a missing `FRED_API_KEY`), a print is outside 0 to 15, a print moves by more than 0.50 percentage points from the value already on `main`, or an as-of date is older than the one already published.

The dashboard reads `macro_benchmarks.json` and `rates_history.json` via [`src/core/dailyMarking.ts`](src/core/dailyMarking.ts) to compute daily rate-adjusted clean prices and 1-day yield/price moves across fixed-rate bonds (via interpolated Treasury curve shifts + duration/convexity) and floating-rate loans (via SOFR resets).

```bash
export FRED_API_KEY="your-key"
bun run rates:daily
```

That writes the three rate files in the working tree when the prints pass. It does not commit. Without the key it exits non-zero and writes nothing.

### How to review

Open the pull request (`data-update/daily-review`) if active. The description is the report.

- Every queued filing has a direct `sec.gov/Archives/edgar/` link.
- Check the rates against the source lines in the report.
- Confirm the diff does not touch `bonds.json` or `pending_deals.json`.
- Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred`. The next run keeps that status. It still does not edit a bond.
- Merge when you want that queue snapshot recorded on `main`. Weekday rate commits land on `main` on their own.

The summary strip footnote and footer chip read `public/data/update_status.json`. With a rate date they display `Rates as of <date>`. After a filing check the footer chip also says `Filings last checked <date>`. Neither describes the rates as live. If `ratesAsOf` falls more than 2 business days behind or `consecutiveFailedRuns` is above 0, an amber warning badge appears on the dashboard. The placeholder file in the repo has neither date, so the chip stays hidden.

### Daily staleness check

[`.github/workflows/data-staleness-check.yml`](.github/workflows/data-staleness-check.yml) runs weekdays at `22:37` UTC (`bun run data:check-stale`) to verify `public/data/update_status.json` is fresh (`ratesAsOf` within 2 business days), `consecutiveFailedRuns` is `0`, and `validationOk` is not `false`. When the check fails, it opens or updates an alert issue in GitHub and closes it automatically once data recovers.

### If a run fails, or several days are empty

A failed validation, a missing SEC user agent, or a total EDGAR outage still opens/updates the rolling review pull request when the script managed to write files, and the workflow ends in red. The report says what failed. `update_status.json` counts consecutive failed runs and consecutive checks that found no new filings. At three empty checks in a row the report says so at the top.

Stale bond rows (source date older than 90 days) are listed and do not fail the run. The dashboard already flags those. Fixing them means editing the bond by hand.

A red run with no pull request means the job broke before it could write files (install, tests, or a crash). GitHub's log is the record for that case.

### Roll back

- A daily rates commit: revert that commit on `main`. The next weekday run commits again if the official prints still differ from the reverted file.
- A filing pull request: close or revert it, or revert the commit on `main`. The next weekday run re-creates/updates the rolling PR from `origin/main` if new items remain.
- This whole feature: revert the pull request that added the workflow. Nothing in the job runs unless the workflow file is on the default branch.
- A bad bond edit (those are manual): revert that commit. The scheduled job will not have made it.

### Run it on your machine

```bash
bun install
export SEC_USER_AGENT="Technomics AI Capital Stack Monitor (you@example.com)"
export FRED_API_KEY="your-key"   # optional; omit it and the report will say UST 10Y was skipped
bun run data:update -- --out data-review/local-run
```

`--out` writes under that directory and does not touch the public files. Leave `--out` off only when you mean to modify the working tree the way the Action does. The script still will not write `bonds.json` or `pending_deals.json`.

```bash
bun run test
bun run lint
bun run build
```

The first run with no previous check looks back 14 days. Later runs start the day before the last filing check, so a filing on the boundary is not missed. The window is capped at 90 days. `LOOKBACK_DAYS` overrides the first-run window.

### CIK watchlist

CIKs are read from `/Archives/edgar/data/{cik}/` links already stored on each bond. Two extras are added only after the SEC name matches:

- Anthropic, PBC, CIK `0002130357` (SEC ticker ANT, dashboard ticker ANTH).
- Nscale plc, CIK `0002110365`.

Blue Owl (`0001823945`) and BlackRock, Inc. (`0002012383`) are crawled as sponsors of the Hyperion and Sopaipilla SPVs. A sponsor hit is labeled as the sponsor, not the SPV. Sponsor 8-Ks are kept only when they carry item 1.01, 1.02, 2.03, or 2.04.

These are refused even if a URL contains them:

- `0001050446` is Strategy Inc (formerly MicroStrategy), ticker MSTR. The MSTR row on this book is Mistral.
- `0002027160` is Vantage Corp (Singapore). It is not Vantage Data Centers.

Zayo's old CIK `0001608249` last filed Form 15-12B on 2020-03-19. It is not crawled. BlackRock Finance, Inc. (`0001364742`) is not the parent and is not crawled.

Foreign filers are also watched for 6-K and 20-F, because several names on the book file those instead of 8-K and 10-K.

### Full-text sweep

Known issuers are covered by the CIK crawl, including their senior notes. The extra sweep uses the SEC full-text index `https://efts.sec.gov/LATEST/search-index` for terms that can surface someone new. Each sweep keeps at most 25 new accessions and links the search URL for the rest.

On 1 Dec 2026 a plain "senior notes" search returned 476 hits in a week, mostly bank structured notes, and a "delayed draw term loan" search that included 10-Qs was mostly business-development-company holdings. The job therefore requires a second term for senior notes (GPU, or "data center") and does not search 10-Q/10-K for the delayed-draw phrase. Space-separated terms behaved like AND. The word AND itself returned no hits.

### Moving this to a Cloudflare Worker later

`runUpdate` in `scripts/data-update/src/run.ts` takes the current JSON, a `fetch`, and the clock, and returns the new macro object, queue, report, and status. It does not know about GitHub. A Worker scheduled handler can call the same function and store those objects instead of opening a pull request. Keep the human approval step: the Worker should not write bond rows on its own. The FRED key stays a secret. The SEC user agent stays configuration. `scripts/data-update/open-pr.sh` is the only GitHub-specific piece and would not be copied into the Worker.

## Sources the job calls

- SOFR: `https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json`
- Treasury (`DGS2`, `DGS5`, `DGS10`, `DGS30`): `https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8` (the key is a query parameter and is not printed in the report)
- Submissions: `https://data.sec.gov/submissions/CIK##########.json`
- Filing URL: `https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{document}`
- Full-text: `https://efts.sec.gov/LATEST/search-index`

SEC asks for at most 10 requests per second. The job stays at about 5 and backs off on HTTP 429 and 503.

# TECHNOMICS

A curated desk sample of AI-infrastructure debt. The dashboard is a static React app. It reads `public/data/bonds.json`, `public/data/macro_benchmarks.json`, and `public/data/pending_deals.json` when the page loads, and falls back to a copy baked into the bundle if a file is missing or fails the app's checks.

Rates and filing leads can be refreshed by a weekly GitHub Action. Bond rows change only when you edit them yourself.

## Weekly data check

The workflow [`.github/workflows/weekly-data-update.yml`](.github/workflows/weekly-data-update.yml) runs at 14:00 UTC on Mondays. That is 06:00 Pacific during standard time and 07:00 Pacific during daylight time. GitHub's scheduler is UTC only. You can also start it by hand.

The job does four things:

1. Reads SOFR from the New York Fed (`https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json`). No key.
2. Reads the 10-year Treasury, FRED series `DGS10`, when the `FRED_API_KEY` secret is set. If the secret is missing, that series is left as it was and the pull request says so.
3. Reads SEC submissions for the CIKs derived from `bonds.json`, plus a short full-text sweep for issuers that are not on that list.
4. Opens one pull request, branch `data-update/YYYY-MM-DD`, containing the macro file, `data-review/queue.json`, `data-review/REPORT.md`, and `public/data/update_status.json`.

Merging that pull request is what updates the public dashboard. Until you merge, nothing on the site changes.

The job never edits `bonds.json` or `pending_deals.json`. Accepting a queue item does not add a bond. Adding or changing a bond is a separate edit. When you do that, update `scripts/data-update/expected-totals.json` in the same edit so the next check still knows the book total.

### What you need to set

In the GitHub repository settings:

| Name | Kind | Required | Purpose |
| --- | --- | --- | --- |
| `FRED_API_KEY` | Secret | For the 10-year yield | Free key from [fredaccount.stlouisfed.org/apikeys](https://fredaccount.stlouisfed.org/apikeys). A request with no key returns HTTP 400. |
| `SEC_USER_AGENT` | Variable or secret | Yes, for filings | A name and an email you read, for example `Technomics AI Capital Stack Monitor (you@example.com)`. SEC returns 403 "Undeclared Automated Tool" without a contact email. |

Enable Actions on the repository. This workflow asks for permission to write contents and open pull requests. If a run cannot push, set Actions → General → Workflow permissions to read and write.

The workflow file has to be on the default branch before the schedule or **Run workflow** will appear. Merge this change first, then use Actions → Weekly data update → Run workflow.

### How to review

Open the pull request. The description is the report.

- Every queued filing has a direct `sec.gov/Archives/edgar/` link.
- Check the rates against the source lines in the report.
- Confirm the diff does not touch `bonds.json` or `pending_deals.json`.
- Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred`. The next run keeps that status. It still does not edit a bond.
- Merge when you want the new rates and the footer chip to go live.

The footer chip reads `public/data/update_status.json`. It stays hidden until a check has both a rate date and a filing-check date. The placeholder file in the repo does not claim that a check has run.

### If a run fails, or several weeks are empty

A failed validation, a missing SEC user agent, or a total EDGAR outage still opens the pull request when the script managed to write files, and the workflow ends in red. The report says what failed. `update_status.json` counts consecutive failed runs and consecutive checks that found no new filings. At three empty checks in a row the report says so at the top.

Stale bond rows (source date older than 90 days) are listed and do not fail the run. The dashboard already flags those. Fixing them means editing the bond by hand.

A red run with no pull request means the job broke before it could write files (install, tests, or a crash). GitHub's log is the record for that case.

### Roll back

- Rates and the status chip: revert the data pull request, or revert the commit on `main`. The next weekly run opens a fresh pull request; it does not force the reverted rates back unless the official prints still differ.
- This whole feature: revert the pull request that added the workflow. Nothing in the job runs unless the workflow file is on the default branch.
- A bad bond edit (those are manual): revert that commit. The weekly job will not have made it.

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
- Treasury: `https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8` (the key is a query parameter and is not printed in the report)
- Submissions: `https://data.sec.gov/submissions/CIK##########.json`
- Filing URL: `https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{document}`
- Full-text: `https://efts.sec.gov/LATEST/search-index`

SEC asks for at most 10 requests per second. The job stays at about 5 and backs off on HTTP 429 and 503.

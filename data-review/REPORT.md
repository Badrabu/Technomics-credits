# Data review 2026-12-01

This check refreshes public rates and lists SEC filings for a person to read. It does not edit `bonds.json` or `pending_deals.json`. Merging publishes the macro file and the status chip only.

> **This check failed** (1 in a row). Do not assume the filing list is current.

Window: filings dated 2026-11-17 through 2026-12-01 (America/Los_Angeles). Generated 2026-12-01T23:20:42.025Z.

## Rates

- **SOFR:** 4.03 (2026-11-30) → 4.03 (2026-11-30). Unchanged. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **UST 10Y:** 4.93 (2026-11-30) → 4.93 (2026-11-30). Unchanged. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8

## Sources

- **NY Fed SOFR** (ok): 4.03 as of 2026-11-30. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **FRED DGS10** (ok): 4.93 as of 2026-11-30. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8
- **EDGAR AMZN** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001018724.json
- **EDGAR ANTH** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0002130357.json
- **EDGAR APLD** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001144879.json
- **EDGAR AVGO** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001730168.json
- **EDGAR CIFR** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001819989.json
- **EDGAR COHR** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000820318.json
- **EDGAR CORZ** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001839341.json
- **EDGAR CRWV** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001769628.json
- **EDGAR EQIX** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001101239.json
- **EDGAR GOOGL** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001652044.json
- **EDGAR HUT** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001964789.json
- **EDGAR HYPR** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001823945.json
- **EDGAR INTC** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000050863.json
- **EDGAR IREN** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001878848.json
- **EDGAR LITE** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001633978.json
- **EDGAR LUMN** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000018926.json
- **EDGAR META** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001326801.json
- **EDGAR MSFT** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000789019.json
- **EDGAR NBIS** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001513845.json
- **EDGAR NSCL** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0002110365.json
- **EDGAR NVDA** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001045810.json
- **EDGAR ORCL** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001341439.json
- **EDGAR SMCI** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001375365.json
- **EDGAR SNPS** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000883241.json
- **EDGAR SOPP** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0002012383.json
- **EDGAR TLN** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001622536.json
- **EDGAR VRT** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001674101.json
- **EDGAR VST** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001692819.json
- **EDGAR WOLF** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0000895419.json
- **EDGAR WULF** (failed): Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value. https://data.sec.gov/submissions/CIK0001083301.json
- **SEC submissions** (failed): 0 of 30 CIK requests succeeded. https://data.sec.gov/submissions/CIK##########.json

## Filings to review (0 new)

No new filings in this window. Items already in the queue were left as they were.

0 queue item(s) were already on file and were not changed.

## Issuers watched

| Ticker | CIK | Role | SEC name | Result |
| --- | --- | --- | --- | --- |
| AMZN | 0001018724 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| ANTH | 0002130357 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| APLD | 0001144879 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| AVGO | 0001730168 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| CIFR | 0001819989 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| COHR | 0000820318 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| CORZ | 0001839341 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| CRWV | 0001769628 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| EQIX | 0001101239 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| GOOGL | 0001652044 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| HUT | 0001964789 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| HYPR | 0001823945 | sponsor |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| INTC | 0000050863 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| IREN | 0001878848 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| LITE | 0001633978 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| LUMN | 0000018926 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| META | 0001326801 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| MSFT | 0000789019 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| NBIS | 0001513845 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| NSCL | 0002110365 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| NVDA | 0001045810 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| ORCL | 0001341439 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| SMCI | 0001375365 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| SNPS | 0000883241 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| SOPP | 0002012383 | sponsor |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| TLN | 0001622536 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| VRT | 0001674101 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| VST | 0001692819 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| WOLF | 0000895419 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |
| WULF | 0001083301 | issuer |  | Headers.append: ""Technomics mr.abuabdalah@gmail.com"" is an invalid header value. |

## Not crawled

- **CRSO:** Crusoe is private. No EDGAR CIK on the book.
- **FLDS:** Fluidstack is private. No EDGAR CIK on the book.
- **HGRD:** Helion is private. No EDGAR CIK on the book.
- **JPTR:** Project Jupiter has only an Oracle news link on the book. No distinct EDGAR CIK.
- **LMBD:** Lambda is private. No EDGAR CIK on the book.
- **MARC:** Meridian Arc / Vantage campus has no EDGAR CIK on the book. Do not use Vantage Corp (Singapore).
- **MSTR:** Mistral AI is private. Do not use Strategy Inc / MicroStrategy CIK 0001050446.
- **OAI:** OpenAI is private. No EDGAR CIK on the book.
- **SPCX:** SpaceX is private. No EDGAR CIK on the book.
- **SSI:** Safe Superintelligence is private. No EDGAR CIK on the book.
- **STGT:** Stargate is private. No distinct EDGAR CIK on the book.
- **VNTG:** Vantage Data Centers is private. Do not use Vantage Corp (Singapore) CIK 0002027160.
- **XAI:** xAI is private. No EDGAR CIK on the book.
- **ZAYO:** Zayo Group Holdings CIK 0001608249 last filed Form 15-12B on 2020-03-19 (deregistration). Keep the IR page. Do not crawl it.

## Full-text sweep

Known issuers are covered by the CIK crawl above. These searches look for debt language at other filers. Each search keeps at most 25 new accessions. The total is the live hit count.

- **gpu** — 0 hit(s) from this search, out of an unknown number of. The filing list above keeps one row per accession. Error: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.. The word GPU on prospectus supplements, free writing prospectuses, and 8-Ks.
  https://efts.sec.gov/LATEST/search-index?q=GPU&forms=424B2%2C424B3%2C424B4%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-11-17&enddt=2026-12-01
- **ddtl** — 0 hit(s) from this search, out of an unknown number of. The filing list above keeps one row per accession. Error: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.. Delayed-draw term loan on 8-Ks and prospectus supplements. 10-Q and 10-K are left out: on 2026-12-01 a one-month search that included them was mostly business-development-company holdings (415 hits).
  https://efts.sec.gov/LATEST/search-index?q=%22delayed+draw+term+loan%22&forms=8-K%2C8-K%2FA%2C424B2%2C424B5%2CFWP&startdt=2026-11-17&enddt=2026-12-01
- **senior-notes-gpu** — 0 hit(s) from this search, out of an unknown number of. The filing list above keeps one row per accession. Error: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.. Both "senior notes" and GPU. A senior-notes search with no second term returned 476 hits from 2026-11-24 to 2026-12-01, mostly bank notes.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+GPU&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-11-17&enddt=2026-12-01
- **senior-notes-data-center** — 0 hit(s) from this search, out of an unknown number of. The filing list above keeps one row per accession. Error: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.. Both "senior notes" and "data center", to surface data-center issuers that are not on the watchlist.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+%22data+center%22&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-11-17&enddt=2026-12-01

## Validation

Bond rows read: 117. Total par: 356,385M.
Validation passed. Stale rows are listed and do not fail the check.

## Stale rows (58 closed rows older than 90 days)

The dashboard already flags these. This job does not rewrite them.

| Ticker | Stale rows | Oldest source date |
| --- | --- | --- |
| GOOGL | 17 | 2026-02-13 |
| AMZN | 9 | 2026-06-08 |
| ORCL | 8 | 2026-02-04 |
| META | 7 | 2025-10-30 |
| SPCX | 2 | 2026-06-15 |
| XAI | 2 | 2026-06-30 |
| APLD | 1 | 2026-08-31 |
| AVGO | 1 | 2026-08-02 |
| CRSO | 1 | 2026-08-20 |
| FLDS | 1 | 2026-07-15 |
| HGRD | 1 | 2026-05-22 |
| HYPR | 1 | 2025-10-16 |
| LMBD | 1 | 2026-05-15 |
| MARC | 1 | 2026-06-12 |
| SNPS | 1 | 2026-07-31 |
| SOPP | 1 | 2026-07-27 |
| SSI | 1 | 2026-04-14 |
| STGT | 1 | 2025-01-21 |
| VNTG | 1 | 2026-08-14 |

## Warnings

- AMZN 0001018724: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- ANTH 0002130357: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- APLD 0001144879: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- AVGO 0001730168: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- CIFR 0001819989: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- COHR 0000820318: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- CORZ 0001839341: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- CRWV 0001769628: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- EQIX 0001101239: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- GOOGL 0001652044: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- HUT 0001964789: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- HYPR 0001823945: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- INTC 0000050863: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- IREN 0001878848: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- LITE 0001633978: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- LUMN 0000018926: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- META 0001326801: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- MSFT 0000789019: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- NBIS 0001513845: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- NSCL 0002110365: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- NVDA 0001045810: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- ORCL 0001341439: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- SMCI 0001375365: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- SNPS 0000883241: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- SOPP 0002012383: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- TLN 0001622536: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- VRT 0001674101: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- VST 0001692819: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- WOLF 0000895419: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- WULF 0001083301: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- Every EDGAR submissions request failed. The filing check is incomplete.
- EFTS gpu: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- EFTS ddtl: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- EFTS senior-notes-gpu: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.
- EFTS senior-notes-data-center: Headers.append: ""Technomics
mr.abuabdalah@gmail.com"" is an invalid header value.

## Checklist

- [ ] Open every filing link and decide whether the book should change
- [ ] Rates match the source, or the skip reason is acceptable
- [ ] The diff does not touch `bonds.json` or `pending_deals.json`
- [ ] Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred` (the next run keeps it; it does not edit a bond)
- [ ] Merge only if you want the macro file and the status chip to update

Adding or changing a bond stays a separate edit. Update `scripts/data-update/expected-totals.json` in that edit so the next check still knows the closed total.

# Data review 2027-01-01

This check refreshes public rates and lists SEC filings for a person to read. It does not edit `bonds.json` or `pending_deals.json`. Merging publishes the macro file and the status chip only.

Window: filings dated 2026-12-15 through 2027-01-01 (America/Los_Angeles). Generated 2027-01-01T21:22:42.874Z.

## Rates

- **SOFR:** 4.20 (2026-12-30) → 4.20 (2026-12-30). Unchanged. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **UST 10Y:** 5.06 (2026-12-30) → 5.06 (2026-12-30). Unchanged. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8

## Sources

- **NY Fed SOFR** (ok): 4.20 as of 2026-12-30. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **FRED DGS10** (ok): 5.06 as of 2026-12-30. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8
- **SEC submissions** (ok): 30 of 30 CIK requests succeeded. https://data.sec.gov/submissions/CIK##########.json

## Filings to review (13 new)

| Filed | Form | Issuer | Hint | Filing |
| --- | --- | --- | --- | --- |
| 2026-12-16 | 10-K | Broadcom Inc. (AVGO) | annual update | [open](https://www.sec.gov/Archives/edgar/data/1730168/000173016826000094/avgo-20261101.htm) |
| 2026-12-21 | 8-K | Core Scientific, Inc./tx (CORZ) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1839341/000183934126000037/core-20261218.htm) |
| 2026-12-17 | 8-K | Core Scientific, Inc./tx (CORZ) | current report | [open](https://www.sec.gov/Archives/edgar/data/1839341/000183934126000035/core-20261216.htm) |
| 2026-12-29 | 8-K | Alphabet Inc. (GOOGL) | current report | [open](https://www.sec.gov/Archives/edgar/data/1652044/000165204426000091/goog-20261224.htm) |
| 2026-12-31 | 8-K | INTEL CORP (INTC) | current report | [open](https://www.sec.gov/Archives/edgar/data/50863/000005086326000199/intc-20261224.htm) |
| 2026-12-17 | 10-K | SYNOPSYS INC (SNPS) | annual update | [open](https://www.sec.gov/Archives/edgar/data/883241/000088324126000027/snps-20261031.htm) |
| 2026-12-17 | 8-K | SYNOPSYS INC (SNPS) | current report | [open](https://www.sec.gov/Archives/edgar/data/883241/000119312526500401/d14631d8k.htm) |
| 2026-12-22 | 8-K | Vistra Corp. (VST) | current report | [open](https://www.sec.gov/Archives/edgar/data/1692819/000114036126049274/ef20088413_8k.htm) |
| 2026-12-21 | 8-K | Vistra Corp. (VST) | current report | [open](https://www.sec.gov/Archives/edgar/data/1692819/000114036126048913/ef20088225_8k.htm) |
| 2026-12-17 | 8-K | WOLFSPEED, INC. (WOLF) | material agreement | [open](https://www.sec.gov/Archives/edgar/data/895419/000119312526500457/d77365d8k.htm) |
| 2026-12-28 | 8-K | TERAWULF INC. (WULF) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1083301/000162828026081321/wulf-20261228.htm) |
| 2026-12-16 | 8-K | TERAWULF INC. (WULF) | current report | [open](https://www.sec.gov/Archives/edgar/data/1083301/000162828026079803/wulf-20261216.htm) |
| 2026-12-21 | 8-K/A | Trane Technologies plc (TT) | amendment | [open](https://www.sec.gov/Archives/edgar/data/1466258/000162828026080656/0001628280-26-080656-index.html) |

Details:

- **2026-12-16 10-K AVGO** (0001730168-26-000094): Annual report (10-K). Read the debt footnote.
  https://www.sec.gov/Archives/edgar/data/1730168/000173016826000094/avgo-20261101.htm
- **2026-12-21 8-K CORZ** (0001839341-26-000037): 8-K Item 2.03 means the issuer created a direct financial obligation. Items 2.03.
  https://www.sec.gov/Archives/edgar/data/1839341/000183934126000037/core-20261218.htm
- **2026-12-17 8-K CORZ** (0001839341-26-000035): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 7.01.
  https://www.sec.gov/Archives/edgar/data/1839341/000183934126000035/core-20261216.htm
- **2026-12-29 8-K GOOGL** (0001652044-26-000091): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 1.05.
  https://www.sec.gov/Archives/edgar/data/1652044/000165204426000091/goog-20261224.htm
- **2026-12-31 8-K INTC** (0000050863-26-000199): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 5.02.
  https://www.sec.gov/Archives/edgar/data/50863/000005086326000199/intc-20261224.htm
- **2026-12-17 10-K SNPS** (0000883241-26-000027): Annual report (10-K). Read the debt footnote.
  https://www.sec.gov/Archives/edgar/data/883241/000088324126000027/snps-20261031.htm
- **2026-12-17 8-K SNPS** (0001193125-26-500401): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 8.01.
  https://www.sec.gov/Archives/edgar/data/883241/000119312526500401/d14631d8k.htm
- **2026-12-22 8-K VST** (0001140361-26-049274): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 8.01.
  https://www.sec.gov/Archives/edgar/data/1692819/000114036126049274/ef20088413_8k.htm
- **2026-12-21 8-K VST** (0001140361-26-048913): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 7.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1692819/000114036126048913/ef20088225_8k.htm
- **2026-12-17 8-K WOLF** (0001193125-26-500457): 8-K Item 1.01 means a material definitive agreement. Items 1.01, 3.02, 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/895419/000119312526500457/d77365d8k.htm
- **2026-12-28 8-K WULF** (0001628280-26-081321): 8-K Item 2.03 means the issuer created a direct financial obligation. Items 1.01, 2.03, 9.01.
  https://www.sec.gov/Archives/edgar/data/1083301/000162828026081321/wulf-20261228.htm
- **2026-12-16 8-K WULF** (0001628280-26-079803): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 7.01, 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1083301/000162828026079803/wulf-20261216.htm
- **2026-12-21 8-K/A TT** (0001628280-26-080656): Issuer is not on the CIK watchlist. 8-K/A amends an earlier filing. Sweep: senior-notes-data-center.
  https://www.sec.gov/Archives/edgar/data/1466258/000162828026080656/0001628280-26-080656-index.html

38 queue item(s) were already on file and were not changed.

## Issuers watched

| Ticker | CIK | Role | SEC name | Result |
| --- | --- | --- | --- | --- |
| AMZN | 0001018724 | issuer | AMAZON COM INC | SEC ticker list includes AMZN (AMAZON COM INC). 0 filing(s) in the window. |
| ANTH | 0002130357 | issuer | Anthropic, PBC | SEC name "Anthropic, PBC" matches anthropic. 0 filing(s) in the window. |
| APLD | 0001144879 | issuer | Applied Digital Corp. | SEC ticker list includes APLD (Applied Digital Corp.). 0 filing(s) in the window. |
| AVGO | 0001730168 | issuer | Broadcom Inc. | SEC ticker list includes AVGO (Broadcom Inc.). 1 filing(s) in the window. |
| CIFR | 0001819989 | issuer | Cipher Digital Inc. | SEC ticker list includes CIFR (Cipher Digital Inc.). 0 filing(s) in the window. |
| COHR | 0000820318 | issuer | COHERENT CORP. | SEC ticker list includes COHR (COHERENT CORP.). 0 filing(s) in the window. |
| CORZ | 0001839341 | issuer | Core Scientific, Inc./tx | SEC ticker list includes CORZ (Core Scientific, Inc./tx). 2 filing(s) in the window. |
| CRWV | 0001769628 | issuer | CoreWeave, Inc. | SEC ticker list includes CRWV (CoreWeave, Inc.). 0 filing(s) in the window. |
| EQIX | 0001101239 | issuer | EQUINIX INC | SEC ticker list includes EQIX (EQUINIX INC). 0 filing(s) in the window. |
| GOOGL | 0001652044 | issuer | Alphabet Inc. | SEC ticker list includes GOOGL (Alphabet Inc.). 1 filing(s) in the window. |
| HUT | 0001964789 | issuer | Hut 8 Corp. | SEC ticker list includes HUT (Hut 8 Corp.). 0 filing(s) in the window. |
| HYPR | 0001823945 | sponsor | BLUE OWL CAPITAL INC. | SEC name "BLUE OWL CAPITAL INC." matches blue owl. 0 filing(s) in the window. |
| INTC | 0000050863 | issuer | INTEL CORP | SEC ticker list includes INTC (INTEL CORP). 1 filing(s) in the window. |
| IREN | 0001878848 | issuer | IREN Ltd | SEC ticker list includes IREN (IREN Ltd). 0 filing(s) in the window. |
| LITE | 0001633978 | issuer | Lumentum Holdings Inc. | SEC ticker list includes LITE (Lumentum Holdings Inc.). 0 filing(s) in the window. |
| LUMN | 0000018926 | issuer | Lumen Technologies, Inc. | SEC ticker list includes LUMN (Lumen Technologies, Inc.). 0 filing(s) in the window. |
| META | 0001326801 | issuer | Meta Platforms, Inc. | SEC ticker list includes META (Meta Platforms, Inc.). 0 filing(s) in the window. |
| MSFT | 0000789019 | issuer | MICROSOFT CORP | SEC ticker list includes MSFT (MICROSOFT CORP). 0 filing(s) in the window. |
| NBIS | 0001513845 | issuer | Nebius Group N.V. | SEC ticker list includes NBIS (Nebius Group N.V.). 0 filing(s) in the window. |
| NSCL | 0002110365 | issuer | Nscale plc | SEC name "Nscale plc" matches nscale. 0 filing(s) in the window. |
| NVDA | 0001045810 | issuer | NVIDIA CORP | SEC ticker list includes NVDA (NVIDIA CORP). 0 filing(s) in the window. |
| ORCL | 0001341439 | issuer | ORACLE CORP | SEC ticker list includes ORCL (ORACLE CORP). 1 filing(s) in the window. |
| SMCI | 0001375365 | issuer | Super Micro Computer, Inc. | SEC ticker list includes SMCI (Super Micro Computer, Inc.). 0 filing(s) in the window. |
| SNPS | 0000883241 | issuer | SYNOPSYS INC | SEC ticker list includes SNPS (SYNOPSYS INC). 2 filing(s) in the window. |
| SOPP | 0002012383 | sponsor | BlackRock, Inc. | SEC name "BlackRock, Inc." matches blackrock. 0 filing(s) in the window. |
| TLN | 0001622536 | issuer | Talen Energy Corp | SEC ticker list includes TLN (Talen Energy Corp). 0 filing(s) in the window. |
| VRT | 0001674101 | issuer | Vertiv Holdings Co | SEC ticker list includes VRT (Vertiv Holdings Co). 0 filing(s) in the window. |
| VST | 0001692819 | issuer | Vistra Corp. | SEC ticker list includes VST (Vistra Corp.). 2 filing(s) in the window. |
| WOLF | 0000895419 | issuer | WOLFSPEED, INC. | SEC ticker list includes WOLF (WOLFSPEED, INC.). 1 filing(s) in the window. |
| WULF | 0001083301 | issuer | TERAWULF INC. | SEC ticker list includes WULF (TERAWULF INC.). 2 filing(s) in the window. |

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

- **gpu** — 0 hit(s) from this search, out of an unknown number of. The filing list above keeps one row per accession. Error: HTTP 500. The word GPU on prospectus supplements, free writing prospectuses, and 8-Ks.
  https://efts.sec.gov/LATEST/search-index?q=GPU&forms=424B2%2C424B3%2C424B4%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-15&enddt=2027-01-01
- **ddtl** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. Delayed-draw term loan on 8-Ks and prospectus supplements. 10-Q and 10-K are left out: on 2026-12-01 a one-month search that included them was mostly business-development-company holdings (415 hits).
  https://efts.sec.gov/LATEST/search-index?q=%22delayed+draw+term+loan%22&forms=8-K%2C8-K%2FA%2C424B2%2C424B5%2CFWP&startdt=2026-12-15&enddt=2027-01-01
- **senior-notes-gpu** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. Both "senior notes" and GPU. A senior-notes search with no second term returned 476 hits from 2026-11-24 to 2026-12-01, mostly bank notes.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+GPU&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-15&enddt=2027-01-01
- **senior-notes-data-center** — 1 hit(s) from this search, out of 1. The filing list above keeps one row per accession. Both "senior notes" and "data center", to surface data-center issuers that are not on the watchlist.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+%22data+center%22&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-15&enddt=2027-01-01

## Validation

Bond rows read: 117. Total par: 356,385M.
Validation passed. Stale rows are listed and do not fail the check.

## Stale rows (98 closed rows older than 90 days)

The dashboard already flags these. This job does not rewrite them.

| Ticker | Stale rows | Oldest source date |
| --- | --- | --- |
| CRWV | 20 | 2026-09-30 |
| GOOGL | 17 | 2026-02-13 |
| AMZN | 9 | 2026-06-08 |
| ORCL | 8 | 2026-02-04 |
| META | 7 | 2025-10-30 |
| SPCX | 2 | 2026-06-15 |
| XAI | 2 | 2026-06-30 |
| ANTH | 1 | 2026-09-24 |
| APLD | 1 | 2026-08-31 |
| AVGO | 1 | 2026-08-02 |
| CIFR | 1 | 2026-09-30 |
| COHR | 1 | 2026-09-30 |
| CORZ | 1 | 2026-09-30 |
| CRSO | 1 | 2026-08-20 |
| FLDS | 1 | 2026-07-15 |
| HGRD | 1 | 2026-05-22 |
| HUT | 1 | 2026-09-30 |
| HYPR | 1 | 2025-10-16 |
| INTC | 1 | 2026-09-26 |
| IREN | 1 | 2026-09-30 |
| JPTR | 1 | 2026-09-18 |
| LITE | 1 | 2026-09-26 |
| LMBD | 1 | 2026-05-15 |
| LUMN | 1 | 2026-09-30 |
| MARC | 1 | 2026-06-12 |
| MSTR | 1 | 2026-09-10 |
| NSCL | 1 | 2026-09-25 |
| OAI | 1 | 2026-10-02 |
| SMCI | 1 | 2026-09-30 |
| SNPS | 1 | 2026-07-31 |
| SOPP | 1 | 2026-07-27 |
| SSI | 1 | 2026-04-14 |
| STGT | 1 | 2025-01-21 |
| TLN | 1 | 2026-09-30 |
| VNTG | 1 | 2026-08-14 |
| VRT | 1 | 2026-09-30 |
| VST | 1 | 2026-09-30 |
| WOLF | 1 | 2026-09-27 |
| WULF | 1 | 2026-09-30 |
| ZAYO | 1 | 2026-09-30 |

## Warnings

- EFTS gpu: HTTP 500

## Checklist

- [ ] Open every filing link and decide whether the book should change
- [ ] Rates match the source, or the skip reason is acceptable
- [ ] The diff does not touch `bonds.json` or `pending_deals.json`
- [ ] Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred` (the next run keeps it; it does not edit a bond)
- [ ] Merge only if you want the macro file and the status chip to update

Adding or changing a bond stays a separate edit. Update `scripts/data-update/expected-totals.json` in that edit so the next check still knows the closed total.

# Data review 2026-12-16

This check refreshes public rates and lists SEC filings for a person to read. It does not edit `bonds.json` or `pending_deals.json`. Merging publishes the macro file and the status chip only.

Window: filings dated 2026-12-06 through 2026-12-16 (America/Los_Angeles). Generated 2026-12-16T17:51:04.455Z.

## Rates

- **SOFR:** 4.14 (2026-12-14) → 4.20 (2026-12-15). NY Fed secured overnight financing rate. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **UST 10Y:** 4.86 (2026-12-14) → 4.86 (2026-12-14). Unchanged. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8

## Sources

- **NY Fed SOFR** (ok): 4.20 as of 2026-12-15. https://markets.newyorkfed.org/api/rates/secured/sofr/last/1.json
- **FRED DGS10** (ok): 4.86 as of 2026-12-14. https://api.stlouisfed.org/fred/series/observations?series_id=DGS10&file_type=json&sort_order=desc&limit=8
- **SEC submissions** (ok): 30 of 30 CIK requests succeeded. https://data.sec.gov/submissions/CIK##########.json

## Filings to review (17 new)

| Filed | Form | Issuer | Hint | Filing |
| --- | --- | --- | --- | --- |
| 2026-12-14 | 8-K | Applied Digital Corp. (APLD) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1144879/000149315226056589/form8-k.htm) |
| 2026-12-08 | 8-K | Applied Digital Corp. (APLD) | current report | [open](https://www.sec.gov/Archives/edgar/data/1144879/000149315226055870/form8-k.htm) |
| 2026-12-09 | 8-K | Broadcom Inc. (AVGO) | current report | [open](https://www.sec.gov/Archives/edgar/data/1730168/000173016826000089/avgo-20261209.htm) |
| 2026-12-14 | 8-K | CoreWeave, Inc. (CRWV) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1769628/000176962826000496/crwv-20261211.htm) |
| 2026-12-09 | 8-K | CoreWeave, Inc. (CRWV) | current report | [open](https://www.sec.gov/Archives/edgar/data/1769628/000176962826000490/crwv-20261207.htm) |
| 2026-12-14 | 8-K | EQUINIX INC (EQIX) | current report | [open](https://www.sec.gov/Archives/edgar/data/1101239/000110465926136948/tm2631772d1_8k.htm) |
| 2026-12-08 | 424B2 | EQUINIX INC (EQIX) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1101239/000110465926135586/tm2630906d2_ex-filingfees.htm) |
| 2026-12-08 | FWP | EQUINIX INC (EQIX) | new issue | [open](https://www.sec.gov/Archives/edgar/data/1101239/000110465926135311/tm2630906d3_fwp.htm) |
| 2026-12-08 | 8-K | Meta Platforms, Inc. (META) | current report | [open](https://www.sec.gov/Archives/edgar/data/1326801/000162828026077948/meta-20261203.htm) |
| 2026-12-09 | 8-K | MICROSOFT CORP (MSFT) | current report | [open](https://www.sec.gov/Archives/edgar/data/789019/000119312526492053/d189247d8k.htm) |
| 2026-12-09 | 10-Q | NVIDIA CORP (NVDA) | quarterly update | [open](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000101/nvda-20261025.htm) |
| 2026-12-09 | 8-K | NVIDIA CORP (NVDA) | current report | [open](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000100/nvda-20261207.htm) |
| 2026-12-15 | 10-Q | ORACLE CORP (ORCL) | quarterly update | [open](https://www.sec.gov/Archives/edgar/data/1341439/000119312526497485/orcl-20261130.htm) |
| 2026-12-14 | 8-K | ORACLE CORP (ORCL) | current report | [open](https://www.sec.gov/Archives/edgar/data/1341439/000119312526495937/orcl-20261214.htm) |
| 2026-12-14 | 8-K | SYNOPSYS INC (SNPS) | current report | [open](https://www.sec.gov/Archives/edgar/data/883241/000119312526496038/d240584d8k.htm) |
| 2026-12-08 | 8-K | SYNOPSYS INC (SNPS) | current report | [open](https://www.sec.gov/Archives/edgar/data/883241/000119312526491035/d165275d8k.htm) |
| 2026-12-14 | 8-K | TERAWULF INC. (WULF) | current report | [open](https://www.sec.gov/Archives/edgar/data/1083301/000162828026078720/wulf-20261214.htm) |

Details:

- **2026-12-14 8-K APLD** (0001493152-26-056589): 8-K Item 2.03 means the issuer created a direct financial obligation. Items 1.01, 2.03, 9.01.
  https://www.sec.gov/Archives/edgar/data/1144879/000149315226056589/form8-k.htm
- **2026-12-08 8-K APLD** (0001493152-26-055870): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1144879/000149315226055870/form8-k.htm
- **2026-12-09 8-K AVGO** (0001730168-26-000089): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 2.02, 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1730168/000173016826000089/avgo-20261209.htm
- **2026-12-14 8-K CRWV** (0001769628-26-000496): 8-K Item 2.03 means the issuer created a direct financial obligation. Items 1.01, 2.03, 7.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1769628/000176962826000496/crwv-20261211.htm
- **2026-12-09 8-K CRWV** (0001769628-26-000490): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1769628/000176962826000490/crwv-20261207.htm
- **2026-12-14 8-K EQIX** (0001104659-26-136948): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1101239/000110465926136948/tm2631772d1_8k.htm
- **2026-12-08 424B2 EQIX** (0001104659-26-135586): Prospectus supplement (424B2), typically a note offering.
  https://www.sec.gov/Archives/edgar/data/1101239/000110465926135586/tm2630906d2_ex-filingfees.htm
- **2026-12-08 FWP EQIX** (0001104659-26-135311): Free writing prospectus (FWP), often a pricing term sheet.
  https://www.sec.gov/Archives/edgar/data/1101239/000110465926135311/tm2630906d3_fwp.htm
- **2026-12-08 8-K META** (0001628280-26-077948): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 5.02.
  https://www.sec.gov/Archives/edgar/data/1326801/000162828026077948/meta-20261203.htm
- **2026-12-09 8-K MSFT** (0001193125-26-492053): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 5.07.
  https://www.sec.gov/Archives/edgar/data/789019/000119312526492053/d189247d8k.htm
- **2026-12-09 10-Q NVDA** (0001045810-26-000101): Quarterly report (10-Q). Read the debt footnote for draws, repayments, and amendments.
  https://www.sec.gov/Archives/edgar/data/1045810/000104581026000101/nvda-20261025.htm
- **2026-12-09 8-K NVDA** (0001045810-26-000100): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 5.02.
  https://www.sec.gov/Archives/edgar/data/1045810/000104581026000100/nvda-20261207.htm
- **2026-12-15 10-Q ORCL** (0001193125-26-497485): Quarterly report (10-Q). Read the debt footnote for draws, repayments, and amendments.
  https://www.sec.gov/Archives/edgar/data/1341439/000119312526497485/orcl-20261130.htm
- **2026-12-14 8-K ORCL** (0001193125-26-495937): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 2.02, 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1341439/000119312526495937/orcl-20261214.htm
- **2026-12-14 8-K SNPS** (0001193125-26-496038): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 5.02.
  https://www.sec.gov/Archives/edgar/data/883241/000119312526496038/d240584d8k.htm
- **2026-12-08 8-K SNPS** (0001193125-26-491035): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 2.02, 9.01.
  https://www.sec.gov/Archives/edgar/data/883241/000119312526491035/d165275d8k.htm
- **2026-12-14 8-K WULF** (0001628280-26-078720): 8-K without Items 2.04, 2.03, 1.02, 1.01. Items 7.01, 8.01, 9.01.
  https://www.sec.gov/Archives/edgar/data/1083301/000162828026078720/wulf-20261214.htm

21 queue item(s) were already on file and were not changed.

## Issuers watched

| Ticker | CIK | Role | SEC name | Result |
| --- | --- | --- | --- | --- |
| AMZN | 0001018724 | issuer | AMAZON COM INC | SEC ticker list includes AMZN (AMAZON COM INC). 0 filing(s) in the window. |
| ANTH | 0002130357 | issuer | Anthropic, PBC | SEC name "Anthropic, PBC" matches anthropic. 0 filing(s) in the window. |
| APLD | 0001144879 | issuer | Applied Digital Corp. | SEC ticker list includes APLD (Applied Digital Corp.). 3 filing(s) in the window. |
| AVGO | 0001730168 | issuer | Broadcom Inc. | SEC ticker list includes AVGO (Broadcom Inc.). 1 filing(s) in the window. |
| CIFR | 0001819989 | issuer | Cipher Digital Inc. | SEC ticker list includes CIFR (Cipher Digital Inc.). 0 filing(s) in the window. |
| COHR | 0000820318 | issuer | COHERENT CORP. | SEC ticker list includes COHR (COHERENT CORP.). 1 filing(s) in the window. |
| CORZ | 0001839341 | issuer | Core Scientific, Inc./tx | SEC ticker list includes CORZ (Core Scientific, Inc./tx). 0 filing(s) in the window. |
| CRWV | 0001769628 | issuer | CoreWeave, Inc. | SEC ticker list includes CRWV (CoreWeave, Inc.). 4 filing(s) in the window. |
| EQIX | 0001101239 | issuer | EQUINIX INC | SEC ticker list includes EQIX (EQUINIX INC). 4 filing(s) in the window. |
| GOOGL | 0001652044 | issuer | Alphabet Inc. | SEC ticker list includes GOOGL (Alphabet Inc.). 0 filing(s) in the window. |
| HUT | 0001964789 | issuer | Hut 8 Corp. | SEC ticker list includes HUT (Hut 8 Corp.). 0 filing(s) in the window. |
| HYPR | 0001823945 | sponsor | BLUE OWL CAPITAL INC. | SEC name "BLUE OWL CAPITAL INC." matches blue owl. 0 filing(s) in the window. |
| INTC | 0000050863 | issuer | INTEL CORP | SEC ticker list includes INTC (INTEL CORP). 0 filing(s) in the window. |
| IREN | 0001878848 | issuer | IREN Ltd | SEC ticker list includes IREN (IREN Ltd). 0 filing(s) in the window. |
| LITE | 0001633978 | issuer | Lumentum Holdings Inc. | SEC ticker list includes LITE (Lumentum Holdings Inc.). 0 filing(s) in the window. |
| LUMN | 0000018926 | issuer | Lumen Technologies, Inc. | SEC ticker list includes LUMN (Lumen Technologies, Inc.). 0 filing(s) in the window. |
| META | 0001326801 | issuer | Meta Platforms, Inc. | SEC ticker list includes META (Meta Platforms, Inc.). 1 filing(s) in the window. |
| MSFT | 0000789019 | issuer | MICROSOFT CORP | SEC ticker list includes MSFT (MICROSOFT CORP). 1 filing(s) in the window. |
| NBIS | 0001513845 | issuer | Nebius Group N.V. | SEC ticker list includes NBIS (Nebius Group N.V.). 0 filing(s) in the window. |
| NSCL | 0002110365 | issuer | Nscale plc | SEC name "Nscale plc" matches nscale. 0 filing(s) in the window. |
| NVDA | 0001045810 | issuer | NVIDIA CORP | SEC ticker list includes NVDA (NVIDIA CORP). 2 filing(s) in the window. |
| ORCL | 0001341439 | issuer | ORACLE CORP | SEC ticker list includes ORCL (ORACLE CORP). 2 filing(s) in the window. |
| SMCI | 0001375365 | issuer | Super Micro Computer, Inc. | SEC ticker list includes SMCI (Super Micro Computer, Inc.). 0 filing(s) in the window. |
| SNPS | 0000883241 | issuer | SYNOPSYS INC | SEC ticker list includes SNPS (SYNOPSYS INC). 2 filing(s) in the window. |
| SOPP | 0002012383 | sponsor | BlackRock, Inc. | SEC name "BlackRock, Inc." matches blackrock. 0 filing(s) in the window. |
| TLN | 0001622536 | issuer | Talen Energy Corp | SEC ticker list includes TLN (Talen Energy Corp). 0 filing(s) in the window. |
| VRT | 0001674101 | issuer | Vertiv Holdings Co | SEC ticker list includes VRT (Vertiv Holdings Co). 0 filing(s) in the window. |
| VST | 0001692819 | issuer | Vistra Corp. | SEC ticker list includes VST (Vistra Corp.). 0 filing(s) in the window. |
| WOLF | 0000895419 | issuer | WOLFSPEED, INC. | SEC ticker list includes WOLF (WOLFSPEED, INC.). 0 filing(s) in the window. |
| WULF | 0001083301 | issuer | TERAWULF INC. | SEC ticker list includes WULF (TERAWULF INC.). 1 filing(s) in the window. |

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

- **gpu** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. The word GPU on prospectus supplements, free writing prospectuses, and 8-Ks.
  https://efts.sec.gov/LATEST/search-index?q=GPU&forms=424B2%2C424B3%2C424B4%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-06&enddt=2026-12-16
- **ddtl** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. Delayed-draw term loan on 8-Ks and prospectus supplements. 10-Q and 10-K are left out: on 2026-12-01 a one-month search that included them was mostly business-development-company holdings (415 hits).
  https://efts.sec.gov/LATEST/search-index?q=%22delayed+draw+term+loan%22&forms=8-K%2C8-K%2FA%2C424B2%2C424B5%2CFWP&startdt=2026-12-06&enddt=2026-12-16
- **senior-notes-gpu** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. Both "senior notes" and GPU. A senior-notes search with no second term returned 476 hits from 2026-11-24 to 2026-12-01, mostly bank notes.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+GPU&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-06&enddt=2026-12-16
- **senior-notes-data-center** — 0 hit(s) from this search, out of 0. The filing list above keeps one row per accession. Both "senior notes" and "data center", to surface data-center issuers that are not on the watchlist.
  https://efts.sec.gov/LATEST/search-index?q=%22senior+notes%22+%22data+center%22&forms=424B2%2C424B5%2CFWP%2C8-K%2C8-K%2FA&startdt=2026-12-06&enddt=2026-12-16

## Validation

Bond rows read: 117. Total par: 356,385M.
Validation passed. Stale rows are listed and do not fail the check.

## Stale rows (59 closed rows older than 90 days)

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
| MSTR | 1 | 2026-09-10 |
| SNPS | 1 | 2026-07-31 |
| SOPP | 1 | 2026-07-27 |
| SSI | 1 | 2026-04-14 |
| STGT | 1 | 2025-01-21 |
| VNTG | 1 | 2026-08-14 |

## Checklist

- [ ] Open every filing link and decide whether the book should change
- [ ] Rates match the source, or the skip reason is acceptable
- [ ] The diff does not touch `bonds.json` or `pending_deals.json`
- [ ] Optional: set a queue item's `status` to `accepted`, `rejected`, or `deferred` (the next run keeps it; it does not edit a bond)
- [ ] Merge only if you want the macro file and the status chip to update

Adding or changing a bond stays a separate edit. Update `scripts/data-update/expected-totals.json` in that edit so the next check still knows the closed total.

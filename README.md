# Beyond Shelter: Mental health, substance use and persistent homelessness in Providence

Brown University · MPA 2479 · AI & Policy Lab

## Final project — Interactive policy analysis

**[Open the final project website](https://rafaelintriago-ctrl.github.io/providence-homelessness-project/)**

This academic decision-support project examines how Providence can improve continuity of housing, voluntary treatment and recovery services for people experiencing persistent homelessness and behavioral-health needs. It is prepared for the Mayor's Office, with the Rhode Island Coalition to End Homelessness as the shadow organization. It is not an official City platform.

The published website is the final deliverable. This repository preserves its source code, evidence, methods, limitations and earlier course checkpoints.

[Website source](docs/index.html) | [Behavioral health dataset](docs/providence_behavioral_health_2024.csv) | [Original homelessness dataset](docs/providence_pit_2024.csv)

### Website features and evidence

The map-led interface presents a selectable 2024 evidence briefing, a filterable public-service layer, a location directory and an evidence-bound municipal decision-support sequence. The redesign uses a locally vendored copy of MapLibre GL JS with custom dark cartography rendered from OpenFreeMap vector tiles and an OpenStreetMap raster fallback, so the map engine, service markers and controls remain available on GitHub Pages without relying on a JavaScript CDN or API key. [Service locations CSV](docs/service_locations.csv) records the selected public service addresses, categories, provider links and source coordinates.

The decision-support sequence includes:

- a funding explorer that keeps calendar-year 2025 settlement aggregates separate from selected FY2025 housing-program records;
- a non-linear service pathway that explicitly allows housing before treatment and preserves missing baselines;
- an outcome-specific academic evidence explorer and four-option comparison with no combined score or ranking;
- a hypothetical additional-funding sandbox whose three buckets always sum to 100 percent;
- an accountability framework with proposed indicators, likely data owners, priority data requests and a 17-record source registry;
- two verified policy precedents that distinguish Seattle and King County's observational provider-coordination findings from Denver's randomized supportive-housing evidence; and
- the complete pre-existing academic proposal, datasets, methods and limitations.

The canonical interface evidence is [municipal_evidence.json](docs/research/municipal_evidence.json). It contains 17 sources, 19 measures, six selected local program records, nine academic evidence records, two policy precedents, six proposed pathway stages and four policy options. Reported municipal figures, external studies, hypothetical assumptions and proposed measures are visually and semantically distinguished. Missing balances, unit costs, capacity, baselines and outcome projections remain missing; the interface never converts them to zero.

### Central policy opportunity

Providence expects to receive approximately **$10 million over the 18-year opioid-settlement period**. The City's 2025 release reports approximately **$1.63 million allocated, $1.26 million encumbered and $1.12 million spent**, supporting **14 projects**, **10 community-based organizations** and **more than 3,000 people reached**. These accounting measures are distinct, rounded and not additive. Expected lifetime receipts are not current cash, the actual uncommitted balance is not verified, and a generic mental-health or housing expenditure does not automatically qualify for opioid-settlement funding. The interface links every use decision to Rhode Island eligibility guidance and keeps other funding streams separate.

### Eightfold policy analysis

The decision-support sequence follows Bardach and Patashnik's eight steps in order:

1. **Define the problem:** identify the Mayor's Office decision, the intersection of persistent homelessness and behavioral-health needs, and the long-horizon settlement opportunity without implying causation or available cash.
2. **Assemble evidence:** keep the 2024 homelessness measures, 2025 municipal finance records, selected service infrastructure, program activity and external studies in their correct reporting universes.
3. **Construct alternatives:** retain the four alternatives and identify the municipal role, settlement relationship, other funding needs and unresolved implementation question for each.
4. **Select criteria:** compare housing effectiveness, mental-health outcomes, substance-use outcomes, fiscal impact, sustainability, feasibility and accessibility.
5. **Project outcomes:** display outcome-specific external evidence without converting study findings into Providence forecasts.
6. **Confront trade-offs:** compare all four options under every criterion using qualitative evidence signals, financial implications, implementation constraints and uncertainties—never numerical ratings.
7. **Decide:** propose a provider coordination and accountability pilot, subject to municipal review, rather than a final funding allocation or quantified promise.
8. **Tell the story:** make the site itself a decision workbench for investment review, hypothetical allocation, accountability design and data requests.

### Policy recommendation

The final website proposes **Option D — a provider coordination and accountability network** through a competitive request for proposals (RFP). The proposed 12-month pilot would establish a lead provider, clear delivery-partner obligations, closed-loop referrals, follow-up on unresolved cases and City oversight of aggregate outcomes. Housing and treatment remain parallel and voluntary. This is a proposed implementation model, not an existing program or a proven superior intervention; the underlying evidence record retains its preliminary review status.

Housing First evidence and treatment-retention evidence address different outcomes and cannot be added. Implementation depends on eligibility, ledger, capacity, cost and data-definition checks. Opioid-settlement funds should support only confirmed eligible components, with other costs assigned to separately authorized sources. No award amount, provider participation or local outcome is assumed.

Coordinates are rounded to two decimal places as published by Prevent Overdose RI; this is an illustrative sample, not a comprehensive inventory or an accessibility analysis. No personal locations, service capacity or historical trend are inferred. Design inspiration: [The Refugee Project](https://therefugeeproject.org/).

Run the site locally from the repository root:

```bash
python3 -m http.server 8000 --directory docs
```

Then open `http://localhost:8000/`.

Validate the evidence references and non-fabrication constraints with Node.js:

```bash
node --check docs/app.js
node --check docs/decision-tool.js
node scripts/validate_decision_tool.mjs
```

The validator checks record counts, source and evidence links, all 28 option-by-criterion trade-off records, eightfold-path sections, allowed qualifiers and the required null values for current available funds, unit costs and pathway baselines. It also checks that the exported budget scenario contains no projected outcome, that no trade-off record contains a numerical rating and that the preliminary direction and peer-replication status retain their review flags.

**Validation status:** The validation script retains assertions from an earlier interface version, including the previous recommendation heading. It has not been rerun against the final interface as part of this documentation update; a passing result is not claimed.

For browser verification, run the local server, open the site in a real browser and test:

- map load status, vector/raster fallback, service markers, filters, zoom, reset and location details;
- funding search and period filters;
- pathway nodes, evidence filters, option and criterion keyboard navigation;
- hypothetical budget allocations at 0 and 100 percent, empty and user-entered unit assumptions, reset, copy and JSON export;
- accountability, source, AI-disclosure and peer-replication sections; and
- desktop and narrow mobile layouts with no horizontal page overflow.

### AI contribution and replication status

AI assisted with source collection and transcription, evidence structuring, interface development, validation and browser testing. The first map implementation depended on externally hosted Leaflet assets and did not render reliably in the reported browser state. It was replaced with locally vendored MapLibre GL JS, OpenFreeMap vector tiles, an OpenStreetMap raster fallback and explicit tile-error status handling. AI review does not replace a municipal ledger audit, legal eligibility review, primary capacity data, lived-experience consultation or independent human policy judgment.

**Human peer replication:** No human peer replication findings for the current eight-step policy analysis are documented in this repository. Earlier AI-agent checks of prior data collection remain documented in the historical Checkpoint 2 record and are not labeled as peer feedback.

The [archived development handoff](research/archive/CODEX_HANDOFF.md) preserves the original AI implementation instructions and acceptance criteria for transparency.

### Decision-support limitations

- The six local program records are selected evidence records, not a complete city ledger and not a distribution of all opioid settlement funds.
- Accounting measures labeled allocated, encumbered and spent are distinct and must not be added together. The spent/allocated figure is descriptive arithmetic based on rounded reported values, not a performance score.
- Program records cover different reporting periods and funding streams. Four FY2025 amounts were text-extracted from the City's housing report and still require visual page verification.
- The statewide overdose figure is not a Providence count. The external studies are not Providence-specific effect estimates and cannot supply local costs, capacity or projected outcomes.
- The map is approximate and non-exhaustive. It shows selected public services, never individuals, and does not establish current openings or treatment capacity.
- The hypothetical budget tool is arithmetic only. Its starting amount and allocation percentages are interface assumptions, not current city funds or a recommendation. Every proposed use still requires eligibility review.

## Historical coursework — Checkpoint 3 policy proposal

How can the City of Providence address persistent homelessness among individuals experiencing mental health and substance use disorders through more effective treatment and recovery services?

**Audience:** Mayor's Office, City of Providence.  
**Shadow organization:** Rhode Island Coalition to End Homelessness.

The revised project investigates treatment access and continuity of care alongside housing stability without assuming mental illness or substance use is the primary cause of homelessness. Housing affordability remains relevant context.

### Preliminary evidence

The 2025–2029 City of Providence Consolidated Plan (NA-40, p. 87) reports 128 individuals with mental illness, 21 with chronic substance abuse (source terminology), 120 with co-occurring mental illness and substance use, and 408 chronically homeless individuals. These categories may overlap; they are not restricted to unsheltered people, must not be summed, and cannot establish causation. The new CSV is transcribed from the [saved narrative excerpt](data/providence_page87_narrative.txt).

### Proposed alternatives and criteria

Alternatives: status quo; voluntary treatment and recovery expansion; Housing First; integrated housing, treatment and case management. Criteria: housing effectiveness, mental health outcomes, substance use outcomes, fiscal impact, sustainability, feasibility, and equity/access.

Additional sources to investigate include BHDDH, HUD, the Rhode Island Coalition to End Homelessness, city opioid settlement spending, community providers and Census ACS. The project will examine service gaps, costs and municipal authority before recommending a policy.

The original Checkpoint 2 work below is retained as a historical record of the broader project scope. The [Week 5 coding exercise](week05/README.md) is also preserved separately from the final deliverable.

## Checkpoint 2 - Data Collection

**Research question:** What factors are most associated with the recent rise in unsheltered homelessness affecting Providence, and which of those factors can the City of Providence realistically address through local policy?

This checkpoint contains the required Federal Register exercise and an initial dataset for the Providence policy project. The Providence snapshot is a starting point for later analysis; it does not yet establish the rise assumed in the research question or identify its causes.

### 1. Federal Register course exercise

**Source:** [Federal Register API documentation](https://www.federalregister.gov/developers/documentation/api/v1).

**Collection:** Environmental Protection Agency, rules and proposed rules published in 2025. This is a separate class exercise, not direct evidence about Providence homelessness.

- Collected: **October 14, 2026 at 10:53 PM EDT** (2026-10-15T02:53:21.485297+00:00 UTC).
- Retrieved: **100 documents**, out of **523** matches reported by the API.
- Order: newest first. The sample spans **November 14-December 31, 2025**.
- Abstracts: **98 present and 2 missing**. Missing values are preserved as blanks in the CSV; no abstract was invented or substituted.
- Missing-abstract document numbers: `2025-24084` and `C1-2025-22565`.
- Fields: document number, publication date, agency, type, title, abstract, and source link.

| Request parameter | Meaning |
| --- | --- |
| `conditions[agencies][]=environmental-protection-agency` | Select EPA documents |
| `conditions[publication_date][year]=2025` | Select publication year 2025 |
| `conditions[type][]=RULE` and `conditions[type][]=PRORULE` | Include rules and proposed rules |
| `per_page=100` | Retrieve at most 100 documents on the first page |
| `order=newest` | Sort by publication date, newest first |

The full encoded request URL, filters, collection timestamp, total match count, returned count, and missing-abstract count are in the metadata JSON.

| File | Contents |
| --- | --- |
| `data/federal_register_2025_environmental-protection-agency_raw.json` | Exact API response bytes, unchanged by cleaning |
| `data/federal_register_2025_environmental-protection-agency_metadata.json` | Request and collection provenance |
| `data/federal_register_2025_environmental-protection-agency_clean.csv` | One row per document, with abstracts |
| `output/federal_register_2025_environmental-protection-agency_first100_by_month.csv` | Monthly counts within the 100-document sample |
| `output/federal_register_2025_environmental-protection-agency_first100_by_month.svg` | Sample monthly chart |
| `output/federal_register_2025_environmental-protection-agency_validation.json` | Structural checks and five document-page comparisons |

![EPA first 100 documents by month](output/federal_register_2025_environmental-protection-agency_first100_by_month.svg)

**Interpretation:** The 66 November and 34 December records sum to 100. Zeroes in earlier months mean those months are outside this newest-first sample; they do not mean the EPA published no documents in those months. This is not a random sample or a full-year activity trend.

**Validation:** Five evenly spaced records were compared with the official Federal Register pages for title, publication date, and summary. The validation report records each result, source URL, and verification date. The HTML pages were checked during collection; their snapshots are not included in this repository. Running the validator again downloads and saves fresh copies. Comparison normalizes whitespace and typographic punctuation and removes inline print-page navigation labels. The CSV preserves the original API abstract text. Structural checks verify unique document numbers, requested agency and year, allowed types, descending dates, matching raw/clean values, monthly totals, and unchanged raw bytes.

### Reproduce the collection

Install **Python 3**. The collection, cleaning, download, and validation scripts use only the standard library; no API key or third-party Python package is required. Run these commands from the repository root:

```bash
python3 scripts/collect_federal_register.py
python3 scripts/make_federal_register_table.py
python3 scripts/validate_federal_register.py
```

The first command downloads the API response and records the request metadata. The second creates the clean table and chart without changing the raw response. The third checks the saved data and fetches five official document pages. Use `--local-only` with the validator to check tables without a network request. Rerunning collection replaces that agency/year snapshot and records the new collection time; Git history preserves earlier committed versions.

### Rerun with another agency - completed

The script was also run for the **Department of Labor, 2025**, on **October 14, 2026 at 10:56 PM EDT**. It returned **100 of 116 matching documents**, with **0 missing abstracts**. Its raw JSON, metadata, clean CSV, chart, monthly CSV, and validation reports are saved under the same naming pattern with `labor-department`. The October 15 independent audit also compared five Labor documents with their official pages; all five passed. This is a separate demonstration; it is not mixed into the EPA collection.

```bash
python3 scripts/collect_federal_register.py --agency labor-department --year 2025
python3 scripts/make_federal_register_table.py --agency labor-department --year 2025
python3 scripts/validate_federal_register.py --agency labor-department --year 2025 --local-only
```

Both collection and cleaning accept `--agency` and `--year`; pass the same values to both. The default remains EPA and 2025. To repeat the Labor web-page checks, omit `--local-only` from its validation command.

**Week 5 coding:** The [Labor clean CSV](data/federal_register_2025_labor-department_clean.csv) supplies **100 nonempty abstracts** if the coding exercise needs an abstract for every row. The EPA collection retains its two genuine missing abstracts as documented above.

### 2. Providence homelessness project data

**Source:** City of Providence, [2025-2029 Consolidated Plan](https://www.providenceri.gov/wp-content/uploads/2025/10/2025-2029-Consolidated-Plan.pdf), section **NA-40 Homeless Needs Assessment**, introductory narrative on **printed page 87 / PDF page 87**.

**Collection route:** Direct download of the public government PDF, followed by manual transcription of five selected narrative measures into a CSV. A downloadable report was available, so no website scraper was needed.

**Downloaded:** October 14, 2026 at 10:53 PM EDT (2026-10-15T02:53:21.140457+00:00 UTC). The report was published in 2025; the narrative identifies its counts as **2024 PIT data**. Extraction and source verification dates are in `data/providence_extraction_metadata.json`.

| Geography | Measure reported in the narrative | People |
| --- | --- | ---: |
| Providence | Individuals counted in emergency shelter | 267 |
| Providence | Individuals counted as unsheltered | 141 |
| Providence | Individuals in families counted | 283 |
| Providence | Individuals from families counted as unsheltered | 7 |
| Rhode Island statewide | Individuals experiencing homelessness, as reported in the plan | 2,442 |

These are **five aggregate measures, not five person-level observations**. The final row is a statewide contextual figure and must never be labeled as a Providence city count. The figures above are transcribed as reported, not independently reconciled with the original CoC PIT dataset.

| File | Contents |
| --- | --- |
| [Official Providence PDF](https://www.providenceri.gov/wp-content/uploads/2025/10/2025-2029-Consolidated-Plan.pdf) | Original report, approximately 7.9 MB; download using the script below |
| `data/providence_pdf_download_metadata.json` | Source URL, download timestamp, and file size |
| `data/providence_pit_2024_extracted.csv` | Five narrative measures, with geography, year, units, and notes |
| `data/providence_extraction_metadata.json` | Extraction method, page, verification, downloaded-file fingerprint, and limitations |
| `data/providence_page87_narrative.txt` | Text excerpt of the source narrative for checking the transcription |

### Reproduce the Providence collection

```bash
python3 scripts/download_providence_report.py
```

Alternatively, open the official PDF link above, download it, and save it as `data/providence_2025_2029_consolidated_plan.pdf`. Open PDF page 87, read the introductory narrative, and transcribe the five rows shown above into the CSV with their year, geography, measure, value, unit, source document, source page, extraction method, and notes. The CSV is a manual extraction; the download script does not regenerate it.

**Why this source:** It is an official city planning document with explicitly labeled Providence counts and relevant local policy context. The full report is available through the official download link and saved download script so later work can examine housing conditions, service capacity, and the report's methodology. The 7.9 MB PDF was downloaded and checked during collection; its upload exceeded the available transfer route, so it is linked rather than committed. The extracted CSV is committed here.

**Limitations and next steps:**

- The report's adjoining Homeless Needs Assessment table uses different figures and groupings. This extraction uses only the introductory narrative; those table values are not combined with it.
- The relationship between the narrative's individual counts and its separately reported family counts is not explicit. Do not sum the rows or infer a denominator for percentages. The report also warns that HMIS categories may overlap.
- A PIT count is a one-night snapshot. This file alone cannot show whether homelessness increased, estimate associations with rents or services, or establish causation.
- Before analysis, reconcile the narrative counts with the original 2024 CoC PIT source and seek comparable city observations across years, housing-cost measures, shelter capacity, and supportive-housing indicators.

### Two-agent source comparison and independent verification

On October 15, 2026, one agent assessed the Providence report and another assessed Census ACS for the [two-source comparison](output/project_source_comparison.md). Both used the same questions about collection method, fields, years, places, access limits and missing information. The coordinating agent opened the official documentation and compared their reports.

**Source choice:** Retain the Providence report for the initial project collection because its download is reproducible and it explicitly identifies local homelessness measures. ACS is a complementary future source for housing and income factors. The ACS metadata and coverage were checked, but its data endpoint required an API key; no Census data collection is claimed.

Separately, the agents independently tested both submitted collections using the current GitHub files. Fresh Federal Register API responses matched the saved raw bytes, both clean/monthly tables reproduced, ten official document-page comparisons passed, and all five Providence values matched a fresh PDF download. The [dated checkpoint audit](output/checkpoint2_audit_2026-10-15.md) maps each submission requirement to its evidence and records remaining research limitations.

### Existing exploratory code

The earlier HUD Federal Register script remains in `checkpoint2/collect_hud_2025.py`. The completed 100-document class collection documented above is the EPA dataset in `data/`; the two datasets should not be combined.

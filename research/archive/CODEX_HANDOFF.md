# Codex handoff — Providence municipal decision tool

Research reviewed December 3, 2026. This is an academic project, not an official City of Providence site.

## Goal

Retain the existing map-led interface and academic proposal, but make the site useful to the Mayor's Office as a transparent **funding, service coordination and accountability explorer**. Do not present it as an operational placement tool or claim that the research identifies the city's largest service gap. Main decision: how to prioritize municipal investments that support people experiencing persistent homelessness and co-occurring behavioral health needs, subject to opioid-remediation restrictions and other funding authority.

## Read before changing code

- `docs/research/municipal_evidence.json` — canonical machine-readable research, source registry, 19 metrics, 6 selected local program records, 9 study evidence records, policy options, pathway/KPI definitions, budget rules and verification log.
- `docs/index.html`, `docs/styles.css`, `docs/app.js` and the existing vendored map library — preserve the existing successful map design and working controls.
- `docs/providence_behavioral_health_2024.csv`, `docs/providence_pit_2024.csv`, `docs/service_locations.csv` — original data.
- `README.md` — existing scope and research history; do not remove prior checkpoint work.

JSON source IDs resolve to the source registry in the same file. Display the title, reporting period, geography, qualifier, exact source link, and caveat. For study records, cite the associated study; for program records, use the specified page locator when available. Keep null values null. Treat "more_than" as >, "plus" as +, and "approximately" as ≈; never turn threshold figures into exact counts.

## Build these sections

### 1. Overview / decision brief
One concise question and a visual explanation of the municipal decision. The map remains the entry experience; add navigation for Funding, Pathway, Evidence, Scenarios and Accountability. Provide a compact briefing with separate displays for citywide 2024 homelessness measures and calendar-year 2025 municipal spending. The source measures overlap. Do not show a pie chart or compute prevalence using 408 as the denominator.

### 2. Follow the money
Show three horizontal bars from the city's 2025 opioid settlement release: allocated ≈$1.63M, encumbered ≈$1.26M, spent ≈$1.12M. These are distinct reported accounting measures, not additive categories. Separately show ≈$10M anticipated over 18 years; never label that as current funds available. A descriptive spent/allocated ratio (~68.7%) may be shown only if labeled derived from rounded figures, not a compliance or performance rating. Do not show unspent or unobligated funds as cash available.

Create a searchable/filterable table of the six selected program records. Separate calendar-year 2025 opioid-settlement output records from FY2025 housing progress records. Show reported investment type, source, and funding stream as recorded. Missing project amounts: "Not verified". Do not produce a full 14-project funding distribution, sum the sample as a total, or use a pie/Sankey allocating all settlement dollars. These six records are a selective evidence sample and may have overlapping funding streams. Four FY2025 investment amounts come from the city's report text; visual page verification was not available. Provide link to the report and flag the verification status in a methodology view. Do not assume Crossroads rapid rehousing, A Hand Up or SOAR are settlement-funded.

### 3. Service pathway
Use a clickable, branching diagram: outreach, assessment, treatment, continuity, housing, stability. Housing can occur before treatment and treatment is voluntary; do not imply a mandatory sequential gate, sobriety requirement, or observed funnel. Each node shows (a) the proposed measure, (b) data owner, (c) "Baseline not obtained" where null, and (d) relevant local service evidence if available. Use the public map and existing CSV for location exploration. Do not geocode guessed locations; citywide counts are not neighborhood data. Link to the state shelter dashboard, BHDDH clinics and behavioral health open-beds resource, rather than claiming live capacity.

### 4. Evidence explorer and alternatives
Use the policy_options and evidence records. Display the four alternatives with outcome-specific evidence rather than fabricated numeric scores. An interactive forest-style chart may display the three Baxter ratio estimates and confidence intervals, but clearly separate RR for housing from IRR for service use; include direction of desirable effect, reference line 1 and study risk-of-bias caveat. Sordo in/out treatment mortality rates may be shown as paired bars within each medication, in deaths per 1,000 person-years, explicitly observational and not specific to unhoused Providence residents. No comparison ranking between medications. Show qualitative evidence where no number is verified. Housing First in the cited studies included supportive services; option D is not a proven superior treatment package. Do not add effect sizes, infer local outcomes, or make a final recommendation unsupported by cost and baseline data.

### 5. Budget scenario sandbox
User-entered hypothetical additional funding, default $500,000 clearly labeled hypothetical; adjustable 0–100% allocations to three mutually exclusive spending buckets (must sum to 100%). Show dollar allocations only. Optional unit-cost inputs start empty; if implemented, label as user assumptions and calculate only arithmetic service units with explicit units and no double counting, no treatment success/housing/overdose predictions. Actual current available balance and all validated unit costs are null. A generic housing or mental health program does not automatically qualify for opioid settlement funding; show eligibility review warning and source link. Funding from other sources is distinct. No endorsement of a specific allocation. Provide reset and copy/export of hypothetical scenario with assumptions, not as actual municipal commitments.

### 6. Accountability and data gaps
Build a table of proposed KPIs with blank baselines; no fake performance scores, targets, percentages or timelines. Suggested reporting cadence is quarterly, clearly proposed. Define denominators and cohort dates before any rate is calculated. For cost per retained placement use verified matching-cohort expenditure divided by verified 12-month retained placements only; show "Unavailable" for either missing value or zero denominator. Link each missing data request to the likely custodian. Include exact scope and evidence-status labels for each metric. Show the verification log; include AI disclosure and do not claim independent human review.

## Data caveats that MUST remain visible
- Full 2025 city opioid report PDF could not be retrieved. The September 1, 2026 official release was read directly. It reports aggregate finances and outputs for EBCAP and Project Weber/RENEW, not the full project ledger. Link the PDF as an outstanding verification item, not an audited source.
- FY2025 Housing Progress Report: text extraction read; visual PDF screenshot attempts failed. Amounts must be described as reported investments, not expenditures, and periods kept separate. If original PDF becomes accessible, verify printed pages 21–23 and record any changes.
- The 2024 city report categories may overlap and include sheltered people; no individual-level linkage or prevalence denominator.
- 219 fatal overdoses is Rhode Island statewide for 2025 (not Providence, not exclusively homeless or necessarily opioid-only); counts can change pending cause-of-death confirmation. Do not attribute the statewide decrease to city-funded interventions.
- Referral, visit, training, support and placement counts are not interchangeable. Do not calculate referral-completion or 12-month retention rates without matching denominators and outcomes.
- The sample service map is approximate and non-exhaustive. No evidence of neighborhood need, waiting times, real-time capacity or person-level locations.
- Evidence from external studies is not an effect estimate for Providence. Distinguish clinical outcomes from housing outcomes and observed data from proposed metrics.

## Acceptance tests

Work on a separate branch. Keep the current public site functioning until reviewed. Use only the committed data for factual display. Validate JSON parsing and all source references; assert that all cited records exist. Test all links, keyboard interaction, desktop and mobile screenshots, map tile fallback, filters and state changes, budget totals including 0%/100%, no NaN or null-to-zero coercion. Verify that no generated chart implies all project-level spending is known. Keep existing academic proposal, policy question, audience, alternatives, evaluation criteria, source notes and downloads. Update README with features, sources, limitations and how to reproduce locally. Run a real browser before requesting merge; report any untested functionality. Do not publish unverified new factual claims. No need for API keys or a paid map service. Preserve existing GitHub Pages URL.

## Recommended additional data request
Ask City HHS for the full settlement ledger (project, grantee, budget/encumbrance/payment dates, amount, funding source, reporting period, outputs, outcome definitions, remaining uncommitted funds, and future commitments). Ask BHDDH and contracted providers for aggregate capacity, referrals, waiting days, intake completion, 90-day retention and eligible population information. Ask Rhode Island Coalition to End Homelessness for aggregate cohort data on permanent housing placements and 12-month retention, and comparable city-level historical PIT/HMIS figures. Request data dictionaries and suppression rules, not personally identifying records. Use a common reporting period and deduplicate only with authorized aggregate linkage. Consult people with lived experience about actual service barriers. No fabricated data substitutes.

**Source audit:** The JSON provides 15 traceable sources; access status and limits are recorded per source. This is a targeted initial desk review, not a systematic review of all research or an audit of all municipal spending.

# Checkpoint 2 verification — October 15, 2026

Two independent agents audited the current GitHub collection files and scripts at commit [`69afeb8196df249b1e75730ad7ee3dfa75c60280`](https://github.com/rafaelintriago-ctrl/providence-homelessness-project/commit/69afeb8196df249b1e75730ad7ee3dfa75c60280). The coordinating agent compared the repository with the [Week 4 assignments](https://hanzhang.xyz/mpa2479/week04.html#wrap). This follow-up adds documentation and fresh validation reports; the audited collection data and scripts are unchanged.

## Submission requirements

| Checkpoint 2 item | Verified repository evidence | Status |
| --- | --- | --- |
| A 2025 agency collection containing 100 final/proposed rules, with abstracts saved | EPA has 100 records and 98 source-provided abstracts; the separate Labor collection has 100 records and 100 nonempty abstracts | Pass |
| Data relevant to the individual policy project | Five labeled Providence/Rhode Island measures from the city's report | Pass — initial collection |
| README identifies sources, links and collection dates | Both collection sections and provenance JSON | Pass |
| Saved API/scraping code and execution instructions | Collection, cleaning and validation scripts with Python commands | Pass |
| Reproducible file-download instructions | Official PDF URL, download script and manual extraction instructions | Pass |
| Data saved, or documented acquisition for large/restricted files | Raw/clean API data and project CSV committed; 7.9 MB original PDF linked with working download instructions | Pass |

The instructor account `philohistoria` was also confirmed to have **write access** to this private repository. No new invitation was required.

## Independent collection tests

| Reviewer scope | Tests actually performed | Result |
| --- | --- | --- |
| Federal Register agent | Downloaded current remote files and checked Git blob hashes; ran both API collectors; regenerated both clean/monthly CSVs; checked agency/year/type/order/uniqueness and every raw-to-clean field; compared five official pages per agency | Pass for EPA and Labor; 10/10 page comparisons |
| Providence agent | Ran the exact committed downloader in an isolated directory; compared the fresh PDF fingerprint; independently checked all five values, years, units and city/state labels against page 87 | Pass; 5/5 transcriptions |

The fresh API responses matched the committed raw bytes exactly. Cleaning reproduced both clean CSVs and monthly CSVs byte-for-byte, without modifying raw responses. SVG coordinates differed only in equivalent number formatting, such as `93` versus `93.0`; chart data and labels matched.

Fresh, script-generated reports with timestamps and individual document-page results:

- [EPA validation](federal_register_2025_environmental-protection-agency_validation.json)
- [Labor validation](federal_register_2025_labor-department_validation.json)

The validator's `saved_page` paths identify HTML snapshots produced locally during the audit. Those HTML snapshots are not committed; rerunning the validator retrieves them again.

| Source | Fingerprint verified |
| --- | --- |
| EPA raw JSON, SHA-256 | `fc486765c2e9fecc5702c812a1cad24d7989762d7aca20aca2a586f1bcb67c1f` |
| Labor raw JSON, SHA-256 | `21d17c3f7b2e396c344c14923dd7efe980e0f72f166101a0cace388984ad3db8` |
| Providence PDF, Git blob SHA-1 | `dfea280189be8670a8193177499e4fd49480081e` (7,906,628 bytes) |

## The agent exercise

The Week 4 hands-on source exercise assigns one agent to each of two candidate project sources, asks for matching reports on methods/fields/coverage/limits, and asks for a documented source choice. It is distinct from testing the two submitted collections.

That exercise is now documented in the [two-agent source comparison](project_source_comparison.md): one agent assessed the Providence report and the other assessed Census ACS. The coordinating agent opened the official documentation and recorded the source decision in README. Census metadata were checked, but its data endpoint required a key; no unsuccessful query is represented as a completed collection.

The later Skill-building step is labeled **try more**. A reusable Skill is not listed among the Checkpoint 2 submission items and is not claimed here.

## Scope and known limits

- EPA contains two genuine source-null abstracts, identified in README and validation. They remain blank. The separate Labor collection contains **100 nonempty abstracts** available for Week 5 coding.
- Providence is an initial aggregate snapshot. Broader time coverage, original-PIT reconciliation and explanatory variables remain later research work; this checkpoint does not complete the final policy analysis.
- The original PDF is linked with verified acquisition instructions rather than committed. The extracted project data are committed.
- This audit verifies the repository against the linked Week 4 instructions. It does not certify an instructor's grading decision or a separate Canvas submission.

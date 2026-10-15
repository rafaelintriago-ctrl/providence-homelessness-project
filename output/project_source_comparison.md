# Two-agent project source comparison

Reviewed October 15, 2026 for the Week 4 **Several sources at once** exercise. One agent examined the city report; a second examined Census ACS. The coordinating agent opened the official documentation and compared coverage before retaining the project source. This source-selection exercise is separate from the independent collection tests in the [checkpoint audit](checkpoint2_audit_2026-10-15.md).

| Question | Source A: City of Providence | Source B: U.S. Census Bureau |
| --- | --- | --- |
| Source and official documentation | [2025–2029 Consolidated Plan](https://www.providenceri.gov/wp-content/uploads/2025/10/2025-2029-Consolidated-Plan.pdf), NA-40, page 87 | [2024 ACS 5-Year Detailed Tables](https://api.census.gov/data/2024/acs/acs5.html); [API guide](https://www2.census.gov/data/api-documentation/api-user-guide.pdf) |
| Collection route | PDF download, then manual transcription of selected narrative measures; successful fresh download verified | API queries by variable and geography. Metadata retrieved; the unkeyed data request returned a missing-key page instead of JSON |
| Relevant fields/measures | Emergency-shelter, unsheltered and family counts; wider housing/service sections remain uncollected | Median gross rent and household income, with margins of error; poverty and rent-burden tables |
| Verified years | Selected counts: 2024. Plan period: 2025–2029; these are distinct | The 2024 ACS5 vintage covers 2020–2024, not a single-year observation |
| Verified places | Four selected Providence measures; one separately identified Rhode Island measure | Providence city: state `44`, place `59000`; verified against official FIPS `4459000` |
| Access/request limits | No login/key needed for the PDF; published request quota unknown | Current guide requires a key for data queries; at most 50 individually selected variables per query; daily quota unverified |
| What it can support | An initial documented homelessness snapshot and local policy context | Housing/income context and later comparisons with matched geography, periods and uncertainty |
| What it cannot support | Trends or causal claims from five aggregates; summing categories with unresolved overlap | Direct homeless counts, causal attribution, or a recent annual trend from one five-year window |
| What could not be verified | Reconciliation with original PIT data; category overlap; download quota | Keyed retrieval, Providence API values/margins of error, daily quota and a comparable multi-year series |

## Documentation checks for Census

The second agent opened the variable metadata; the coordinating agent independently checked the rent and income definitions, reference period, geography and key requirement:

- [`B25064_001E`](https://api.census.gov/data/2024/acs/acs5/variables/B25064_001E.json): median gross rent; [`B25064_001M`](https://api.census.gov/data/2024/acs/acs5/variables/B25064_001M.json): margin of error.
- [`B19013_001E`](https://api.census.gov/data/2024/acs/acs5/variables/B19013_001E.json): median household income in 2024 inflation-adjusted dollars; [`B19013_001M`](https://api.census.gov/data/2024/acs/acs5/variables/B19013_001M.json): margin of error.
- [`B17001_001E`](https://api.census.gov/data/2024/acs/acs5/variables/B17001_001E.json) and [`B17001_002E`](https://api.census.gov/data/2024/acs/acs5/variables/B17001_002E.json): poverty-universe total and below-poverty estimates. [`B25070_010E`](https://api.census.gov/data/2024/acs/acs5/variables/B25070_010E.json): households in the gross-rent-to-income category of 50% or more. These are estimates with specific universes, not interchangeable denominators.
- [Release documentation](https://www.census.gov/programs-surveys/acs/news/data-releases/2024/release.html) identifies the January 2020–December 2024 observation window.
- [Geography catalog](https://api.census.gov/data/2024/acs/acs5/geography.html) and [Providence QuickFacts](https://www.census.gov/quickfacts/providencecityrhodeisland) verify city geography. QuickFacts was inspected as a reference, not saved as a new project collection.

The following diagnostic request was attempted without a key:

```text
https://api.census.gov/data/2024/acs/acs5?get=NAME,B25064_001E,B25064_001M,B19013_001E,B19013_001M&for=place:59000&in=state:44
```

It redirected to `https://api.census.gov/data/missing_key.html`. HTTP 200 with an HTML warning is not successful data retrieval. No Census dataset or API key is claimed in this submission. The current official guide requires keys for all data queries; the older allowance for unkeyed requests should not be assumed.

## Selection and reason

Retain the **Providence report for this checkpoint** because the download is reproducible and provides explicitly identified local homelessness measures. Keep **ACS as a complementary future source** for housing and income factors, using an authorized API key or an official downloadable table. The two sources measure different concepts and periods; comparing them does not establish an association or cause. The README records this decision.

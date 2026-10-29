# Text coding discussion: HUD rental support

## Scope and provenance

This is a **worked example using AI-assisted reference labels**, not a comparison
against the student's independent hand coding. The reference coder had access to
the dictionary design, so agreement is not an independent validation of the
automated method. No separate model API was used; the Federal Register API was
used to collect the source texts.

The complete saved source contains 168 HUD documents published in 2025. All have
nonempty titles and abstracts. Twenty were selected without replacement using
seed 20261029, after sorting by publication date and document number. The
original draw, codebook, and dictionary were retained without tuning or
resampling. The reference labels were saved before running the dictionary.

## Variable and method

`rental_support = 1` when the title or abstract explicitly identifies rental
assistance or publicly assisted rental housing; otherwise it is 0. Named programs
specified by the codebook also qualify. This measures **mentions**, not whether
the policy improves affordability or reduces homelessness. The reference coder
and dictionary receive the same title/abstract text, without full-text lookups.

The dictionary normalizes Unicode, capitalization, dashes, and whitespace, then
checks the fixed expressions in `../dictionary.json`. A match produces 1; no
match produces 0. Reference decisions and uncertainties are documented in
`reference_codes.csv`; exact rule matches appear in `comparison.csv`.

## Results

Metrics use the AI-assisted reference labels as the comparison standard and 1
as the positive class. These are measures of agreement with that reference, not
independently established human accuracy.

| Metric | Result |
| --- | ---: |
| Accuracy | 20/20 = 100% |
| Precision | 2/(2 + 0) = 100% |
| Recall | 2/(2 + 0) = 100% |
| F1 | 2 × 2/(2 × 2 + 0 + 0) = 1.00 |

Confusion matrix: rows are the AI-assisted reference labels; columns are the
dictionary predictions.

| | Dictionary 0 | Dictionary 1 |
| --- | ---: | ---: |
| Reference 0 | 18 (TN) | 0 (FP) |
| Reference 1 | 0 (FN) | 2 (TP) |

Both methods identify two positive documents: **2025-09884** and **2025-03758**.
Eighteen are negative under the narrow mention rule. An always-negative method
would already achieve 18/20 = **90% accuracy**. Only two positive cases support
the observed precision and recall, so perfect sample scores are weak evidence
of performance on new or more varied documents.

## Short discussion

### Prior expectation and interpretation

The analytic expectation recorded before the dictionary run was that explicit
program names would be easy to identify, while boilerplate abstracts would
provide little policy context. This expectation was recorded by the assistant
preparing the example; the student's personal prior expectation was not supplied.

Perfect agreement is unsurprising for a narrow presence/absence variable with a
codebook that names recognizable programs. It is also less persuasive because
the reference coder knew the dictionary design. It does not demonstrate that an
LLM can infer affordability effects, detect every relevant rental policy, or
replace independent human review.

The **Rental Assistance Demonstration** notice (2025-09884) explicitly names a
qualifying program in its title. The energy-efficiency compliance notice
(2025-03758) names Public Housing Capital Fund, Section 202, Section 811, and
Section 8 Project Based Vouchers in its abstract. Both are positive even though
the second concerns an administrative change in compliance dates: the variable
does not measure the direction of policy effects.

The **Stepped and Tiered Rent Demonstration** notice (2025-10299) illustrates a
limitation. Its supplied title/abstract does not explicitly establish assistance,
subsidies, public housing, or a program designated in the codebook. It is coded
0 with an uncertainty note. That is not a finding that the actual program lacks
housing-policy relevance. Similar caution applies to generic notices naming the
Housing Trust Fund and HOME Investment Partnerships. Evaluating broader policy
relevance would require richer text and a revised variable, followed by testing
on fresh documents rather than changing this sample's labels to manufacture
errors or improve scores.

### Potential role in the Providence project

Automated coding could provide an initial screen of federal policy texts for
rental-support programs. Full-text review would then assess program scope,
eligibility, local applicability, and evidence of outcomes. An LLM could be
tested for contextual interpretation on a separate, independently hand-coded
sample. This exercise does not establish the student's original plan for AI or
claim that a dictionary measures an LLM's capabilities.

The main lesson is that agreement depends on the variable, the amount of text,
the class distribution, and the independence of the reference labels. Identical
codes can reflect a consistent narrow rule while leaving important policy
questions unanswered. National administrative texts alone cannot explain changes
in homelessness in Providence.

## Remaining requirement

The assignment calls for personal hand coding before viewing automated results.
That part has not been completed. Once these predictions have been viewed, a
fresh, previously unseen sample is needed for an unexposed manual-first exercise.
The original manual sheet and personal prior-reflection file remain blank.
Optional topic modeling was not performed.

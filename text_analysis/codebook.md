# Codebook: rental assistance in HUD documents

## Source and unit

The source is the Federal Register API collection of all documents attributed to
the U.S. Department of Housing and Urban Development (HUD), published January 1
through December 31, 2025. All document types are included. One observation is
one document's **title and abstract together**, not its full text. Both the human
coder and automated method use exactly these two fields.

HUD documents can identify federal rental-support programs and administrative
requirements that could inform the Providence project's policy-options review.
They do not measure local homelessness, establish causes, or establish that a
program is available or effective in Providence.

## Variable

`rental_support`: Does the title or abstract explicitly discuss rental assistance
or publicly assisted rental housing?

| Code | Definition |
| --- | --- |
| **1** | The text explicitly mentions rental assistance/subsidies, housing vouchers, public housing, or a named subsidized rental-housing program. |
| **0** | No qualifying reference appears in the title or abstract. |

Qualifying programs include Section 8/Housing Choice Vouchers, project-based or
tenant-based rental assistance, the Rental Assistance Demonstration, public
housing (including Public and Indian Housing), Housing Assistance Payments, and
the Section 202/811 supportive-housing programs. Subsidized or income-based
rental housing also qualifies when described without a formal program name.

## Decision rules

1. Code the presence of a topic, not whether the policy helps renters. Expanding,
   restricting, ending, evaluating, or collecting information about a qualifying
   program all count as 1.
2. Administrative notices, forms, corrections, and requests for comments count
   when the title or abstract identifies a qualifying program. Publication type
   alone never determines the code.
3. Generic affordable housing, homelessness, shelters, community development,
   mortgage insurance, homeownership, or manufactured housing do not qualify
   unless rental assistance or a qualifying rental program is also mentioned.
4. Generic references to HUD, a housing authority, or "housing assistance" do
   not qualify without rental context or a named qualifying program. The explicit
   phrase "public housing" does qualify, including within an office/agency name.
5. If several topics appear, any qualifying reference makes the document 1.
6. Use only the title and abstract. Do not follow source links for extra evidence
   while coding. If the abstract lacks detail, code the observed text and record
   uncertainty in `notes`; do not infer missing content.

## Manual coding

Read `manual_packet.md` in order. Enter 0 or 1 for every document in
`manual_codes.csv`, with a brief supporting phrase or explanation in `notes`.
Do this before opening automated output. Record your prior expectation in
`reflection.json` before running the comparison. Do not revise the manual codes
to agree with the computer after seeing its predictions; discuss disagreements
in the report instead.

The codebook and dictionary are fixed before sampling. The dictionary is a
limited approximation of these semantic rules, so paraphrases and ambiguous
program references may produce disagreements. No labels or results have been
supplied in the manual sheet.

# Worked example: reference coding versus a fixed dictionary

**This comparison uses AI-assisted reference labels, not independent human
coding. It does not fulfill the assignment's manual-first validation requirement.**

All 20 documents were read and assigned a reference label using the existing
codebook before the dictionary was run on this sample. The original random draw
and dictionary were retained. Each reference decision has a rationale; uncertain
cases are marked in `reference_codes.csv`.

The reference coder was the ChatGPT assistant in the preparation session. It had
access to both the codebook and the dictionary, so the two coding methods are
not independent and the reference coding was not blinded to the automated rule
design. No separate model API was called. The student's manual sheet and prior
reflection remain unfilled.

`provenance.json` records the reference-label fingerprint and the analytic
expectation before running the dictionary. That expectation belongs to this
worked example; it is not a claim about the student's prior belief.

## Reproduce

From the repository root:

```bash
python3 text_analysis/worked_example/evaluate.py
```

The script verifies the original sample and frozen reference inputs, applies the
unchanged dictionary, and writes `automated_codes.csv`, `comparison.csv`,
`metrics.json`, and `run.json` in this folder. Repeated runs replace only these
derived files; they never modify reference labels or the manual sheet.

Read `report.md` for results and limitations, and `canvas_discussion.md` for the
short discussion draft. No claims of human validation or policy effectiveness
should be inferred from agreement between these two coding methods.

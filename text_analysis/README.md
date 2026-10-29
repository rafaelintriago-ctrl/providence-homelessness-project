# Text analysis exercise: rental support in HUD documents

**Status: a [worked comparison](worked_example/report.md) and
[Canvas discussion draft](worked_example/canvas_discussion.md) are complete using
AI-assisted reference labels. Independent manual-first validation remains
outstanding; this is not a completed human-coding submission.**

This exercise uses HUD Federal Register documents to identify references to
rental assistance and publicly assisted rental housing. The texts could help
identify federal policy options for the Providence homelessness project; they
are not observations of homelessness or evidence of policy effectiveness.

## Start here

If you have already seen the worked example's predictions or labels, use a fresh,
previously unseen sample for the manual-first assignment. The sequence below
applies only before exposure to results. The worked example does not fill or
replace the student's manual sheet or personal prior reflection.

1. Read the [codebook](codebook.md). Record your prior expectation, the reason for
   it, and whether you originally planned to use AI in [reflection.json](reflection.json).
2. Read the **[20-document packet](manual_packet.md)** and fill every `human_code`
   in [manual_codes.csv](manual_codes.csv) with **0 or 1**. Use `notes` for any
   uncertain decisions. Do this yourself, before seeing automated results.
3. Freeze those decisions, then run the comparison with the commands below.
4. Review `results/report.md`, complete the two personal reflection fields, and
   explain any disagreements. Keep your original manual labels unchanged.
5. Commit the completed inputs and results to the repository. Update the status
   above only after the actual exercise and personal discussion are finished.

## Reproduce the analysis

Python 3.9+ is sufficient; all scripts use the standard library. No package
installation, model account, or paid API key is needed. From the repository root:

```bash
# Check the saved source, sample, and frozen coding definitions.
python3 text_analysis/sample.py --verify

# Run only after personally completing all 20 manual labels and the prior reflection.
python3 text_analysis/analyze.py freeze
python3 text_analysis/analyze.py run
```

The script joins by document number and rejects missing, duplicate, or invalid
labels. It records the manual inputs before making predictions and refuses to
overwrite them. This records file order; it is not independent proof of who
coded the texts. The automated method never uses the manual labels to make its
predictions; it uses them only for evaluation.

## Source and random selection

The [Federal Register API](https://www.federalregister.gov/developers/documentation/api/v1)
was used to collect **all HUD documents published in 2025**, without a document
type filter. Original API response bytes, request URL, collection time, total
count, and SHA-256 fingerprint are saved in [source/](source/).

The eligible frame contains documents with both a title and abstract. Documents
are ordered by publication date and document number, then 20 are selected without
replacement with `random.Random(20261029).sample`. The same title and abstract
are shown to the human coder and passed to the automated method. No selection
or resampling based on predicted labels or desired scores is used.

The exact eligible count, exclusions, selected IDs, Python version, and source,
sample, codebook, dictionary, and sampler hashes are in [sampling.json](sampling.json).
The codebook and dictionary were specified before the draw.

To reconstruct from a fresh directory with no source or sample files:

```bash
python3 text_analysis/collect.py
python3 text_analysis/sample.py
```

For exact reproduction, use the **committed source snapshot**, because the live
API may change. The collector and sampler refuse to replace existing files.

## Automated approach and evaluation

The primary method is the fixed dictionary in [dictionary.json](dictionary.json).
It normalizes case, Unicode, dashes, and whitespace, then assigns 1 when any
predeclared rental-support expression matches; otherwise it assigns 0. This is
the dictionary-based option permitted by the assignment. A language-model API
is not used. The API learning component here is source collection, not model
inference.

The program generates **accuracy, precision, recall, F1, and a confusion matrix**
with manual labels as the reference and class 1 as positive. It also saves
document-level comparisons, matched dictionary rules, and a majority-class
baseline. Zero-denominator metrics are marked undefined. The report discusses
the small sample, imperfect human reference, and limits of national policy
documents for a local causal question. It leaves personal reactions for the
coder to complete after reviewing the results.

Optional topic modeling is omitted. The exercise evaluates one variable on 20
documents, rather than attempting to infer topics from this small sample.

## Files

| File | Purpose |
| --- | --- |
| `source/hud_2025_raw.json`, `source/metadata.json` | Unchanged API response and collection provenance |
| `codebook.md`, `dictionary.json` | Variable definitions and fixed automated rules |
| `sampling.json`, `sample_20.csv` | Reproducible draw and exact analysis text |
| `manual_packet.md`, `manual_codes.csv` | Reading packet and initially blank manual sheet |
| `reflection.json` | Prior expectation, reason, and original AI plan |
| `collect.py`, `sample.py`, `analyze.py` | Collection, sampling, and guarded evaluation |
| `results/README.md` | Current results status; generated files appear here after coding |

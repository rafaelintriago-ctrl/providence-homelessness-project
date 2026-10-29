# Independent manual-validation results pending

The 20 student manual labels and personal prior reflection have not yet been
supplied. This folder therefore contains no human-reference evaluation results.

A separate [worked example](../worked_example/report.md) contains an actual
dictionary run, scores, and a confusion matrix compared with **AI-assisted
reference labels**, not human coding. Once those predictions have been viewed,
use a fresh, previously unseen sample for an unexposed manual-first exercise.

After manual coding, run `python3 text_analysis/analyze.py freeze` followed by
`python3 text_analysis/analyze.py run` from the repository root. The generated
`report.md` contains the metrics and a short discussion with two personal
post-result reflection fields to complete.

The frozen manual sheet and prior reflection are retained separately from the
automated output. Do not replace them after seeing the predictions.

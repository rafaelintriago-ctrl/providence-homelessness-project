# Week 5 — AI text coding class kit (October 15, 2026)

Source: Week 4 EPA Federal Register dataset already in this repository (`data/federal_register_2025_environmental-protection-agency_clean.csv`).
Selection: first 30 records with nonempty abstracts, in original newest-first source order. Documents with missing abstracts were skipped. The selection is **not random** and is limited to a late-2025 EPA sample.

## Files

- `epa_pilot_10.csv` — 10 intact abstracts for pilot coding.
- `hand_codes_pilot.csv` — fill `human_code` yourself as `Stricter`, `Looser`, or `Technical` before checking model output.
- `epa_heldout_20.csv` — 20 **different** intact abstracts for unbiased validation.
- `hand_codes_heldout.csv` — manually code these 20 **before you view predictions**.
- `codebook.md` — instructor's initial categories and questions to clarify personally.
- `lab.py` — standard-library tool to compare predictions and print agreement/confusion matrix, with a simple keyword baseline.

## In-class sequence

1. Open `epa_pilot_10.csv` and read each abstract. Fill your 10 `human_code` cells in `hand_codes_pilot.csv`.
2. Revise `codebook.md` based on ambiguous cases. Use the agent on the 10 pilot documents with your revised codebook; compare with *your own* codes.
3. For few-shot coding, add 2–3 labeled **pilot** examples to your model prompt.
4. Freeze the codebook; open `epa_heldout_20.csv` and manually fill `hand_codes_heldout.csv` BEFORE running AI on these new texts.
5. Give the model both the zero-shot and few-shot codebooks and ask it to label the held-out 20. Save the outputs in a CSV with `document_number,model_code` columns.
6. Run the comparison program for each model-prediction CSV; it also scores the simple keyword baseline on those same 20, so you can compare accuracy.

## Example commands (from the repository root)

    python3 week05/lab.py
    python3 week05/lab.py --predictions week05/zero_shot_predictions.csv
    python3 week05/lab.py --predictions week05/few_shot_predictions.csv

These commands require no packages or API key. The program refuses to claim an accuracy percentage when your human labels are blank. A model API call is **not** included or secretly executed here; model prediction files must first be generated with your chosen provider/agent. Record model/version and estimated API pricing when you do.

**Important:** These templates are preparatory materials, not human judgments or completed validation. Do not represent empty hand-coding sheets as finished exercises. The October 22 memo must be written in your own words without AI, as the course page explicitly requires.

Class: https://hanzhang.xyz/mpa2479/week05.html

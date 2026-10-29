#!/usr/bin/env python3
"""Freeze manual coding, then apply a fixed dictionary and report binary metrics."""
import argparse
import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results"
PRIOR_FIELDS = ("prior_expectation", "prior_reason", "original_plan_for_ai")
FROZEN_INPUTS = ("sample_20.csv", "manual_codes.csv", "reflection.json", "codebook.md", "dictionary.json", "analyze.py")


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows, fields):
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def save_json(path, obj):
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def validated_inputs():
    sample = read_csv(ROOT / "sample_20.csv")
    manual = read_csv(ROOT / "manual_codes.csv")
    if len(sample) != 20 or len(manual) != 20:
        raise ValueError("Exactly 20 sampled documents and 20 manual-code rows are required.")
    sample_ids = [r["document_number"] for r in sample]
    manual_ids = [r["document_number"] for r in manual]
    if len(set(sample_ids)) != 20 or len(set(manual_ids)) != 20 or set(sample_ids) != set(manual_ids):
        raise ValueError("Manual and sample IDs must match exactly, without duplicates.")
    labels = {r["document_number"]: r for r in manual}
    for row in sample:
        human = labels[row["document_number"]]
        if human.get("sample_order") != row["sample_order"]:
            raise ValueError(f"Sample order does not match for {row['document_number']}.")
        if human.get("human_code", "").strip() not in ("0", "1"):
            raise ValueError("Complete all 20 manual labels with 0 or 1 before automated coding.")
    prior = json.loads((ROOT / "reflection.json").read_text(encoding="utf-8"))
    if any(not isinstance(prior.get(k), str) or not prior[k].strip() for k in PRIOR_FIELDS):
        raise ValueError("Complete the three prior-reflection fields before viewing automated results.")
    return sample, labels, prior


def verify_sample():
    subprocess.run([sys.executable, str(ROOT / "sample.py"), "--verify"], check=True, capture_output=True, text=True)


def freeze():
    verify_sample()
    validated_inputs()
    RESULTS.mkdir(exist_ok=True)
    protected = [RESULTS / p for p in ("freeze.json", "manual_frozen.csv", "prior_reflection.json", "automated_codes.csv", "metrics.json")]
    if any(p.exists() for p in protected):
        raise ValueError("Frozen inputs or results already exist; they will not be overwritten.")
    shutil.copyfile(ROOT / "manual_codes.csv", RESULTS / "manual_frozen.csv")
    shutil.copyfile(ROOT / "reflection.json", RESULTS / "prior_reflection.json")
    save_json(RESULTS / "freeze.json", {
        "frozen_at_utc": datetime.now(timezone.utc).isoformat(),
        "input_sha256": {name: sha(ROOT / name) for name in FROZEN_INPUTS},
        "archive_sha256": {name: sha(RESULTS / name) for name in ("manual_frozen.csv", "prior_reflection.json")},
        "scope": "Records file state before this script generates predictions; does not independently verify who coded the documents.",
    })
    print("Manual labels and prior reflection frozen. Automated coding has not yet run.")


def normalize(text):
    text = unicodedata.normalize("NFKC", text).lower()
    text = re.sub(r"[-\u2010-\u2015\u2212]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def predict(text, dictionary):
    text = normalize(text)
    matches = [entry["name"] for entry in dictionary["patterns"] if re.search(entry["regex"], text)]
    return int(bool(matches)), matches


def divide(numerator, denominator):
    return numerator / denominator if denominator else None


def compute_metrics(human, automated):
    if not human or len(human) != len(automated):
        raise ValueError("Both label lists must be nonempty and have the same length.")
    if any(value not in (0, 1) for value in [*human, *automated]):
        raise ValueError("Metrics require binary 0/1 labels.")
    tn = sum(h == 0 and a == 0 for h, a in zip(human, automated))
    fp = sum(h == 0 and a == 1 for h, a in zip(human, automated))
    fn = sum(h == 1 and a == 0 for h, a in zip(human, automated))
    tp = sum(h == 1 and a == 1 for h, a in zip(human, automated))
    return {
        "n": len(human), "positive_class": 1,
        "accuracy": (tp + tn) / len(human),
        "precision": divide(tp, tp + fp),
        "recall": divide(tp, tp + fn),
        "f1": divide(2 * tp, 2 * tp + fp + fn),
        "true_negatives": tn, "false_positives": fp,
        "false_negatives": fn, "true_positives": tp,
        "confusion_matrix": [[tn, fp], [fn, tp]],
        "matrix_rows": "manual labels [0, 1]", "matrix_columns": "automated labels [0, 1]",
        "human_positive_count": sum(human),
        "predicted_positive_count": sum(automated),
        "majority_class_accuracy": max(sum(human), len(human) - sum(human)) / len(human),
        "undefined_policy": "Zero-denominator metrics are null in JSON and undefined in Markdown; they are never silently assigned zero.",
    }


def markdown_report(metrics, prior, comparisons):
    def pct(value):
        return "Undefined (zero denominator)" if value is None else f"{value:.3f} ({value:.1%})"
    source = json.loads((ROOT / "source" / "metadata.json").read_text())
    sampling = json.loads((ROOT / "sampling.json").read_text())
    lines = [
        "# Text analysis: rental support in HUD documents\n",
        "## Source, variable, and method\n",
        f"The Federal Register API returned {source['retrieved_count']} HUD documents published in 2025. After requiring nonempty titles and abstracts, the frame contained {sampling['eligible_count']} documents. Twenty were selected without replacement using seed {sampling['seed']}. The saved source, sample, codebook, dictionary, and input fingerprints accompany this report.\n",
        "The variable `rental_support` equals 1 when the title or abstract explicitly discusses rental assistance or publicly assisted rental housing; otherwise it equals 0. Manual coding uses the same title/abstract text as the fixed dictionary method. The dictionary uses normalized text and predeclared regular expressions; it is not an LLM. No model API was called. The Federal Register API was used for data collection.\n",
        "## Results\n",
        "Manual labels are the reference judgments. Class 1 is the positive class.\n",
        "| Metric | Result |", "| --- | ---: |",
    ]
    for key in ("accuracy", "precision", "recall", "f1"):
        lines.append(f"| {key.upper() if key == 'f1' else key.title()} | {pct(metrics[key])} |")
    lines.extend([
        "\nConfusion matrix: **rows = manual**, **columns = automated**.\n",
        "| | Automated 0 | Automated 1 |", "| --- | ---: | ---: |",
        f"| Manual 0 | {metrics['true_negatives']} (TN) | {metrics['false_positives']} (FP) |",
        f"| Manual 1 | {metrics['false_negatives']} (FN) | {metrics['true_positives']} (TP) |",
        f"\nManual positives: {metrics['human_positive_count']}/20. Predicted positives: {metrics['predicted_positive_count']}/20. Always predicting the manual majority class would give {metrics['majority_class_accuracy']:.1%} accuracy.\n",
        "Accuracy = (TP + TN)/N; precision = TP/(TP + FP); recall = TP/(TP + FN); F1 = 2TP/(2TP + FP + FN). A zero denominator is reported as undefined.\n",
        "## Short discussion\n",
        "### Prior expectation and reaction\n",
        f"**Expectation recorded before automated coding:** {prior['prior_expectation']}\n",
        f"**Reason recorded beforehand:** {prior['prior_reason']}\n",
        "**Reaction after seeing the results:** [Complete personally: were the results surprising, and why? Refer to specific disagreements or, if none, to whether the texts used explicit program names.]\n",
        "### Potential role in policy analysis\n",
        f"**Original plan for AI:** {prior['original_plan_for_ai']}\n",
        "A potential use is screening a larger set of policy texts for rental-support programs before a closer review of eligibility, funding, and local applicability. A dictionary makes that first pass inexpensive and inspectable. An LLM could be tested later on paraphrases or ambiguous descriptions using a separate manually coded validation set. This dictionary exercise does not establish an LLM's performance. Neither method alone can show why homelessness changed in Providence or which policy would reduce it.\n",
        "**Personal assessment:** [Complete personally: does this change your planned use of AI, at what project step, and how?]\n",
        "### Limitations\n",
        "Twenty documents provide a small diagnostic test: one changed classification moves accuracy by five percentage points. Class balance matters, and one human coder is an imperfect reference. Title/abstract coding can miss details in the full text; corrections or notices may cover the same underlying program. The sample represents the saved eligible HUD 2025 frame, not municipal records or all housing policy. There was no tuning on these 20 labeled cases. Optional topic modeling was not performed.\n",
        "## Disagreements for review\n",
        "Keep original manual labels unchanged; explain disagreements instead of changing the reference to improve scores.\n",
        "| Document | Manual | Automated |", "| --- | ---: | ---: |",
    ])
    errors = [r for r in comparisons if r["human_code"] != r["automated_code"]]
    lines.extend(f"| {r['document_number']} | {r['human_code']} | {r['automated_code']} |" for r in errors)
    if not errors:
        lines.append("| No disagreements | — | — |")
    lines.append("\nFull text, matched rules, and manual notes appear in `comparison.csv`.\n")
    return "\n".join(lines)


def run():
    lock_path = RESULTS / "freeze.json"
    if not lock_path.exists():
        raise ValueError("Freeze your completed manual coding and prior reflection before generating predictions.")
    lock = json.loads(lock_path.read_text())
    for name, expected in lock["input_sha256"].items():
        if sha(ROOT / name) != expected:
            raise ValueError(f"Frozen input changed: {name}. Preserve original coding; investigate before evaluation.")
    for name, expected in lock["archive_sha256"].items():
        if sha(RESULTS / name) != expected:
            raise ValueError(f"Frozen archive changed: {name}.")
    verify_sample()
    sample, labels, prior = validated_inputs()
    output_names = ["automated_codes.csv", "comparison.csv", "metrics.json", "report.md", "run.json"]
    if any((RESULTS / name).exists() for name in output_names):
        raise ValueError("Results already exist; this command does not overwrite them.")
    dictionary = json.loads((ROOT / "dictionary.json").read_text())
    comparisons = []
    for row in sample:
        prediction, matches = predict(row["title"] + "\n" + row["abstract"], dictionary)
        human = int(labels[row["document_number"]]["human_code"].strip())
        comparisons.append({**row, "human_code": human, "automated_code": prediction,
                            "correct": int(human == prediction), "matched_rules": "; ".join(matches),
                            "human_notes": labels[row["document_number"]]["notes"]})
    metrics = compute_metrics([r["human_code"] for r in comparisons], [r["automated_code"] for r in comparisons])
    write_csv(RESULTS / "comparison.csv", comparisons, list(comparisons[0]))
    predictions = [{k: r[k] for k in ("document_number", "automated_code", "matched_rules")} for r in comparisons]
    write_csv(RESULTS / "automated_codes.csv", predictions, list(predictions[0]))
    save_json(RESULTS / "metrics.json", metrics)
    (RESULTS / "report.md").write_text(markdown_report(metrics, prior, comparisons), encoding="utf-8")
    save_json(RESULTS / "run.json", {
        "run_at_utc": datetime.now(timezone.utc).isoformat(),
        "method": "Fixed dictionary, version " + dictionary["version"],
        "python_version": sys.version,
        "input_sha256": lock["input_sha256"],
        "results_sha256": {name: sha(RESULTS / name) for name in output_names if name != "run.json"},
        "report_status": "Metrics complete; personal post-result reflection still required. report.md hash records its pre-reflection draft.",
    })
    print("Generated results/metrics.json, comparison.csv, and report.md. Complete the personal post-result reflection in report.md.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=("freeze", "run"))
    args = parser.parse_args()
    try:
        freeze() if args.step == "freeze" else run()
    except (ValueError, KeyError, OSError, subprocess.CalledProcessError) as error:
        parser.exit(2, f"Not run: {error}\n")


if __name__ == "__main__":
    main()

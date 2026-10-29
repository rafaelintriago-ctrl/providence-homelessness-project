#!/usr/bin/env python3
"""Compare AI-assisted reference labels with the frozen dictionary; not human validation."""
import csv
import hashlib
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
from analyze import compute_metrics, predict, read_csv, save_json, write_csv


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    subprocess.run([sys.executable, str(ROOT / "sample.py"), "--verify"], check=True)
    provenance = json.loads((HERE / "provenance.json").read_text())
    for name, expected in provenance["input_sha256"].items():
        if digest(ROOT / name) != expected:
            raise ValueError(f"Frozen input changed: {name}")
    sample = read_csv(ROOT / "sample_20.csv")
    references = read_csv(HERE / "reference_codes.csv")
    sample_ids = [row["document_number"] for row in sample]
    reference_ids = [row["document_number"] for row in references]
    if len(sample) != 20 or len(references) != 20 or len(set(sample_ids)) != 20 or len(set(reference_ids)) != 20:
        raise ValueError("Exactly 20 unique sample and reference IDs are required.")
    if set(sample_ids) != set(reference_ids):
        raise ValueError("Reference and sample IDs do not match.")
    reference_map = {row["document_number"]: row for row in references}
    if any(row["reference_code"] not in ("0", "1") or not row["rationale"].strip() for row in references):
        raise ValueError("Every reference label must be 0/1 and have a rationale.")
    dictionary = json.loads((ROOT / "dictionary.json").read_text())
    compared = []
    for row in sample:
        reference = reference_map[row["document_number"]]
        if row["sample_order"] != reference["sample_order"]:
            raise ValueError("Document ID/order mismatch.")
        automated_code, matched_rules = predict(row["title"] + "\n" + row["abstract"], dictionary)
        reference_code = int(reference["reference_code"])
        compared.append({
            **row,
            "reference_code": reference_code,
            "automated_code": automated_code,
            "agreement": int(reference_code == automated_code),
            "matched_rules": "; ".join(matched_rules),
            "reference_rationale": reference["rationale"],
            "uncertainty_note": reference["uncertainty_note"],
        })
    scores = compute_metrics([r["reference_code"] for r in compared], [r["automated_code"] for r in compared])
    scores["reference_positive_count"] = scores.pop("human_positive_count")
    scores["matrix_rows"] = "AI-assisted reference labels [0, 1]"
    scores["matrix_columns"] = "Dictionary predictions [0, 1]"
    scores["reference_standard"] = "AI-assisted reference coding, not independent human coding"
    scores["interpretation"] = "Agreement with the supplied reference labels; not independently validated human accuracy or evidence of general policy understanding."
    write_csv(HERE / "comparison.csv", compared, list(compared[0]))
    predictions = [{k: r[k] for k in ("document_number", "automated_code", "matched_rules")} for r in compared]
    write_csv(HERE / "automated_codes.csv", predictions, list(predictions[0]))
    save_json(HERE / "metrics.json", scores)
    save_json(HERE / "run.json", {
        "run_at_utc": datetime.now(timezone.utc).isoformat(),
        "method": "Fixed dictionary version " + dictionary["version"],
        "reference_coding": "AI-assisted; no manual human baseline supplied",
        "python_version": sys.version,
        "input_sha256": provenance["input_sha256"],
        "evaluator_sha256": digest(Path(__file__)),
        "shared_functions_sha256": digest(ROOT / "analyze.py"),
        "provenance_sha256": digest(HERE / "provenance.json"),
        "output_sha256": {name: digest(HERE / name) for name in ("comparison.csv", "automated_codes.csv", "metrics.json")},
    })
    print(json.dumps(scores, indent=2))


if __name__ == "__main__":
    main()

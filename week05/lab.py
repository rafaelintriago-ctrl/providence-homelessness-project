#!/usr/bin/env python3
"""Week 5: Compare model predictions to your own hand labels (standard library only)."""
import argparse
import csv
from collections import Counter
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
LABELS = ("Stricter", "Looser", "Technical")
WORDS = {
    "Stricter": ("require", "required", "requirements", "establish", "tighten", "limit", "new standard"),
    "Looser": ("withdraw", "rescind", "delay", "exemption", "exempt", "remove", "extend compliance", "relax", "repeal"),
    "Technical": ("correction", "technical amendment", "address update", "clarif", "clerical"),
}

def read_rows(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def normalize(x):
    x = (x or "").strip().capitalize()
    return x if x in LABELS else None

def dictionary_code(abstract):
    t = abstract.lower()
    scores = {}
    for label, phrases in WORDS.items():
        scores[label] = sum(len(re.findall(r"\b" + re.escape(p), t)) for p in phrases)
    best = max(scores.values())
    if best == 0:
        return "Technical"  # deliberately naive; inspect its mistakes
    tied = [k for k, v in scores.items() if v == best]
    return tied[0] if len(tied) == 1 else "Technical"  # documented tie rule

def compare(human, predictions, label):
    keys = sorted(human)
    n = len(keys)
    unfilled = [k for k in keys if not normalize(human[k])]
    missing = [k for k in keys if not normalize(predictions.get(k))]
    print("\n" + label)
    if unfilled:
        print("Not scored: " + str(len(unfilled)) + " of " + str(n) + " human labels missing/invalid.")
        return
    if missing:
        print("Not scored: " + str(len(missing)) + " model predictions missing/invalid.")
        return
    confusion = {(a,b):0 for a in LABELS for b in LABELS}
    for k in keys:
        confusion[(normalize(human[k]),normalize(predictions[k]))]+=1
    correct = sum(confusion[(c,c)] for c in LABELS)
    print("Agreement: %d/%d = %.1f%%" % (correct,n,100*correct/n))
    print("%-18s %10s %10s %10s" % ("Human \\ Model", *LABELS))
    for a in LABELS:
        print("%-18s %10d %10d %10d" % (a,*[confusion[(a,b)] for b in LABELS]))
    errors=[k for k in keys if normalize(human[k])!=normalize(predictions[k])]
    if errors:
        print("Disagreements (document numbers): " + ", ".join(errors))

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--predictions",help="CSV with document_number,model_code (held-out 20)")
    args=ap.parse_args()
    test = read_rows(HERE/"epa_heldout_20.csv")
    human_rows=read_rows(HERE/"hand_codes_heldout.csv")
    assert len(test)==20 and len(human_rows)==20, "Expected exactly twenty test and hand-code records"
    ids=[r["document_number"] for r in test]
    assert len(ids)==len(set(ids)), "Repeated test document number"
    assert set(ids)=={r["document_number"] for r in human_rows}, "Human and test identifiers differ"
    pilot_ids={r["document_number"] for r in read_rows(HERE/"epa_pilot_10.csv")}
    assert not pilot_ids.intersection(ids), "Pilot and held-out samples overlap"
    human={r["document_number"]:r["human_code"] for r in human_rows}
    baseline={r["document_number"]:dictionary_code(r["abstract"]) for r in test}
    print("Held-out sample: 20 records; overlap with pilot: zero.")
    compare(human,baseline,"Dictionary keyword baseline")
    if args.predictions:
        predictions=read_rows(args.predictions)
        assert set(r["document_number"] for r in predictions)==set(ids), "Prediction IDs must match exactly 20 held-out documents."
        assert len(predictions)==20, "Prediction file must have 20 rows"
        compare(human,{r["document_number"]:r["model_code"] for r in predictions},"Model predictions")
    else:
        print("\nNo model prediction CSV supplied. To compare one, pass --predictions path/to/file.csv.")

if __name__=="__main__":
    main()

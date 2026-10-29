#!/usr/bin/env python3
"""Draw 20 documents without replacement and prepare an unlabeled reading packet."""
import argparse
import csv
import hashlib
import io
import json
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SEED = 20261029
N = 20
FIELDS = ["sample_order", "document_number", "publication_date", "type", "title", "abstract", "source_url"]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sample_records():
    source = ROOT / "source" / "hud_2025_raw.json"
    metadata = json.loads((ROOT / "source" / "metadata.json").read_text())
    if digest(source) != metadata["raw_sha256"]:
        raise ValueError("Raw source differs from the saved collection fingerprint.")
    records = json.loads(source.read_text())["results"]
    eligible = sorted(
        [r for r in records if (r.get("title") or "").strip() and (r.get("abstract") or "").strip()],
        key=lambda r: (r["publication_date"], r["document_number"]),
    )
    if len(eligible) < N:
        raise ValueError("Fewer than 20 eligible documents.")
    selected = random.Random(SEED).sample(eligible, N)
    rows = [{
        "sample_order": str(i),
        "document_number": r["document_number"],
        "publication_date": r["publication_date"],
        "type": r["type"],
        "title": r["title"],
        "abstract": r["abstract"],
        "source_url": r["html_url"],
    } for i, r in enumerate(selected, 1)]
    excluded = [r["document_number"] for r in records if not (r.get("title") or "").strip() or not (r.get("abstract") or "").strip()]
    return rows, len(eligible), excluded


def csv_text(rows, fields):
    out = io.StringIO(newline="")
    writer = csv.DictWriter(out, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def packet_text(rows):
    parts = [
        "# Manual coding packet: 20 HUD documents\n",
        "Read the [codebook](codebook.md) first. Code **1** for explicit rental assistance/publicly assisted rental housing; otherwise code **0**. Use the title and abstract together. No automated labels are included.\n",
        "Before coding, record your expectation and original plan for AI in [reflection.json](reflection.json). Record all 20 decisions and short reasons in [manual_codes.csv](manual_codes.csv).\n",
        "Source links identify provenance. Do not use the full document as extra evidence while coding these title/abstract units.\n",
    ]
    for row in rows:
        parts.append(f"## {row['sample_order']}. {row['title']}\n")
        parts.append(f"**ID:** {row['document_number']} · **Date:** {row['publication_date']} · **Type:** {row['type']}\n")
        parts.append(row["abstract"] + "\n")
        parts.append(f"[Source]({row['source_url']})\n\n**Your code (0/1):** ____  **Reason:** ____\n")
    return "\n".join(parts)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify", action="store_true", help="Check the committed sample without changing files")
    args = parser.parse_args()
    rows, eligible_count, excluded = sample_records()
    sample = csv_text(rows, FIELDS)
    sample_path = ROOT / "sample_20.csv"
    if args.verify:
        saved = sample_path.read_text(encoding="utf-8")
        if saved != sample:
            raise SystemExit("Sample differs from seeded draw.")
        meta = json.loads((ROOT / "sampling.json").read_text())
        checks = {
            "sample_sha256": digest(sample_path),
            "source_sha256": digest(ROOT / "source" / "hud_2025_raw.json"),
            "codebook_sha256": digest(ROOT / "codebook.md"),
            "dictionary_sha256": digest(ROOT / "dictionary.json"),
            "sampler_sha256": digest(Path(__file__)),
        }
        if any(meta.get(key) != value for key, value in checks.items()):
            raise SystemExit("A frozen input differs from its sampling fingerprint.")
        if (ROOT / "manual_packet.md").read_text() != packet_text(rows):
            raise SystemExit("Manual packet differs from sampled text.")
        print(f"Verified: {N} unique documents, seeded sample from {eligible_count} eligible records; unchanged source, codebook, dictionary, and reading packet.")
        return
    paths = [sample_path, ROOT / "manual_codes.csv", ROOT / "manual_packet.md", ROOT / "sampling.json"]
    if any(p.exists() for p in paths):
        raise SystemExit("Sample files already exist; use --verify. Do not overwrite manual coding.")
    sample_path.write_text(sample, encoding="utf-8")
    blank_rows = [{"sample_order": r["sample_order"], "document_number": r["document_number"], "human_code": "", "notes": ""} for r in rows]
    (ROOT / "manual_codes.csv").write_text(csv_text(blank_rows, ["sample_order", "document_number", "human_code", "notes"]), encoding="utf-8")
    (ROOT / "manual_packet.md").write_text(packet_text(rows), encoding="utf-8")
    meta = {
        "sampled_at_utc": datetime.now(timezone.utc).isoformat(),
        "method": "Python random.Random(seed).sample: simple random sample without replacement",
        "seed": SEED,
        "sample_size": N,
        "eligible_count": eligible_count,
        "eligibility": "Nonempty title and abstract; deduplicated document numbers in complete HUD 2025 API response",
        "frame_order": "publication_date ascending, then document_number ascending",
        "excluded_document_numbers": excluded,
        "selected_document_numbers_in_order": [r["document_number"] for r in rows],
        "python_version": sys.version,
        "source_sha256": digest(ROOT / "source" / "hud_2025_raw.json"),
        "sample_sha256": digest(sample_path),
        "codebook_sha256": digest(ROOT / "codebook.md"),
        "dictionary_sha256": digest(ROOT / "dictionary.json"),
        "sampler_sha256": digest(Path(__file__)),
    }
    (ROOT / "sampling.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {N} documents from {eligible_count} eligible records (seed {SEED}). Manual labels remain blank.")


if __name__ == "__main__":
    main()

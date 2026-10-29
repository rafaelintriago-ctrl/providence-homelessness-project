#!/usr/bin/env python3
"""Collect the complete HUD 2025 Federal Register API response without an API key."""
import hashlib
import json
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
URL = "https://www.federalregister.gov/api/v1/documents.json?" + urllib.parse.urlencode({
    "conditions[agencies][]": "housing-and-urban-development-department",
    "conditions[publication_date][year]": "2025",
    "per_page": 1000,
    "order": "oldest",
})


def main():
    folder = ROOT / "source"
    folder.mkdir(exist_ok=True)
    raw_path = folder / "hud_2025_raw.json"
    metadata_path = folder / "metadata.json"
    if raw_path.exists() or metadata_path.exists():
        raise SystemExit("Source snapshot already exists. Use the committed snapshot to reproduce this exercise.")
    request = urllib.request.Request(URL, headers={"User-Agent": "MPA2479-text-analysis/1.0"})
    with urllib.request.urlopen(request, timeout=60) as response:
        raw = response.read()
        final_url = response.url
    payload = json.loads(raw)
    records = payload["results"]
    if payload.get("next_page_url") or len(records) != payload["count"]:
        raise SystemExit("Response is incomplete; retrieve all pages before sampling.")
    ids = [r["document_number"] for r in records]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate document numbers in API response.")
    for record in records:
        if not record["publication_date"].startswith("2025-"):
            raise SystemExit("Unexpected publication year.")
        if not any(a.get("slug") == "housing-and-urban-development-department" for a in record["agencies"]):
            raise SystemExit("Record without the requested HUD agency.")
    raw_path.write_bytes(raw)
    metadata = {
        "source": "Federal Register API, HUD documents published in 2025",
        "documentation_url": "https://www.federalregister.gov/developers/documentation/api/v1",
        "requested_url": URL,
        "response_url": final_url,
        "collected_at_utc": datetime.now(timezone.utc).isoformat(),
        "document_types": "All types; no type filter",
        "api_reported_count": payload["count"],
        "retrieved_count": len(records),
        "all_pages_retrieved": True,
        "date_min": min(r["publication_date"] for r in records),
        "date_max": max(r["publication_date"] for r in records),
        "raw_sha256": hashlib.sha256(raw).hexdigest(),
        "raw_bytes": len(raw),
    }
    metadata_path.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(records)} documents; no coding performed.")


if __name__ == "__main__":
    main()

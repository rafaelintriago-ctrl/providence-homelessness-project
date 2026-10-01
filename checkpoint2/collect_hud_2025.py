import requests
import json
import csv
from pathlib import Path
from datetime import datetime, timezone


# --------------------------------------------------
# 1. SET UP FOLDERS
# --------------------------------------------------

BASE_DIR = Path(__file__).parent

RAW_DIR = BASE_DIR / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
METADATA_DIR = BASE_DIR / "data" / "metadata"

RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
METADATA_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# 2. FEDERAL REGISTER API
# --------------------------------------------------

API_URL = "https://www.federalregister.gov/api/v1/documents.json"

params = {
    "conditions[agencies][]": "housing-and-urban-development-department",
    "conditions[type][]": ["RULE", "PRORULE"],
    "conditions[publication_date][gte]": "2025-01-01",
    "conditions[publication_date][lte]": "2025-12-31",
    "per_page": 100,
    "order": "newest",
    "fields[]": [
        "document_number",
        "publication_date",
        "type",
        "agencies",
        "title",
        "abstract",
        "html_url"
    ]
}


# --------------------------------------------------
# 3. REQUEST DATA
# --------------------------------------------------

response = requests.get(API_URL, params=params, timeout=30)

response.raise_for_status()

data = response.json()

retrieval_date = datetime.now(timezone.utc).date().isoformat()


# --------------------------------------------------
# 4. SAVE RAW RESPONSE
# --------------------------------------------------

raw_file = RAW_DIR / "hud_2025_raw.json"

with open(raw_file, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)


# --------------------------------------------------
# 5. CREATE CLEAN TABLE
# --------------------------------------------------

processed_file = PROCESSED_DIR / "hud_2025_rules.csv"

fieldnames = [
    "document_number",
    "publication_date",
    "document_type",
    "agency",
    "title",
    "abstract",
    "source_url"
]

with open(processed_file, "w", newline="", encoding="utf-8") as f:

    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()

    for document in data.get("results", []):

        agencies = document.get("agencies", [])

        agency_names = "; ".join(
            agency.get("name", "")
            for agency in agencies
        )

        writer.writerow({
            "document_number": document.get("document_number"),
            "publication_date": document.get("publication_date"),
            "document_type": document.get("type"),
            "agency": agency_names,
            "title": document.get("title"),
            "abstract": document.get("abstract"),
            "source_url": document.get("html_url")
        })


# --------------------------------------------------
# 6. SAVE COLLECTION METADATA
# --------------------------------------------------

metadata = {
    "source": "Federal Register API",
    "agency": "U.S. Department of Housing and Urban Development (HUD)",
    "selection_rule": (
        "Up to 100 rules and proposed rules published by HUD "
        "between January 1, 2025 and December 31, 2025."
    ),
    "retrieval_date": retrieval_date,
    "api_endpoint": API_URL,
    "request_url": response.url,
    "query_parameters": params,
    "total_matching_documents": data.get("count"),
    "records_saved": len(data.get("results", []))
}

metadata_file = METADATA_DIR / "hud_2025_metadata.json"

with open(metadata_file, "w", encoding="utf-8") as f:
    json.dump(metadata, f, indent=2, ensure_ascii=False)


# --------------------------------------------------
# 7. PRINT RESULTS
# --------------------------------------------------

print("Collection complete.")
print(f"Total matching documents: {data.get('count')}")
print(f"Records saved: {len(data.get('results', []))}")
print(f"Raw data saved to: {raw_file}")
print(f"Clean CSV saved to: {processed_file}")
print(f"Metadata saved to: {metadata_file}")

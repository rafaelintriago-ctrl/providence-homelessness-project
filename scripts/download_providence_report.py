#!/usr/bin/env python3
"""Download the official Providence Consolidated Plan PDF and save provenance."""
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
URL = 'https://www.providenceri.gov/wp-content/uploads/2025/10/2025-2029-Consolidated-Plan.pdf'

def main():
    DATA.mkdir(exist_ok=True)
    request = Request(URL, headers={'User-Agent': 'Mozilla/5.0 (educational research)'})
    try:
        with urlopen(request, timeout=70) as response:
            data = response.read()
    except Exception as exc:
        raise SystemExit(f'Could not download PDF: {exc}\nOpen this link and save the PDF into data/:\n{URL}')
    if not data.startswith(b'%PDF'):
        raise SystemExit('Server did not return a PDF; use the official source link.')
    filename = 'providence_2025_2029_consolidated_plan.pdf'
    (DATA / filename).write_bytes(data)
    metadata = {
        'source': 'City of Providence 2025-2029 Consolidated Plan',
        'source_url': URL,
        'collected_at_utc': datetime.now(timezone.utc).isoformat(),
        'download_method': 'HTTP GET of official government PDF',
        'filename': filename,
        'bytes': len(data),
        'data_year': 2024,
        'relevant_section': 'NA-40 Homeless Needs Assessment, printed page 87 / PDF page 87',
        'geographic_caution': 'Providence-specific counts and statewide counts are not interchangeable.',
    }
    (DATA / 'providence_pdf_download_metadata.json').write_text(
        json.dumps(metadata, indent=2) + '\n', encoding='utf-8')
    print(f'Downloaded {filename} ({len(data):,} bytes) and saved source metadata.')
    print('Check page 87 against data/providence_pit_2024_extracted.csv.')

if __name__ == '__main__':
    main()

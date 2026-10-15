#!/usr/bin/env python3
"""Checkpoint 2 Federal Register collection. Python 3 standard library only."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
API = 'https://www.federalregister.gov/api/v1/documents.json'

def main():
    p = argparse.ArgumentParser(description='Download up to 100 rules and proposed rules.')
    p.add_argument('--agency', default='environmental-protection-agency')
    p.add_argument('--year', type=int, default=2025)
    args = p.parse_args()
    params = [
        ('conditions[agencies][]', args.agency),
        ('conditions[publication_date][year]', str(args.year)),
        ('conditions[type][]', 'RULE'),
        ('conditions[type][]', 'PRORULE'),
        ('per_page', '100'),
        ('order', 'newest'),
    ]
    url = API + '?' + urlencode(params)
    out = ROOT / 'data'
    out.mkdir(exist_ok=True)
    stem = f'federal_register_{args.year}_{args.agency}'
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0 (educational research; public API)'})
    try:
        with urlopen(request, timeout=40) as response:
            raw_bytes = response.read()
    except Exception as exc:
        raise SystemExit(f'API request failed: {exc}\nRequest URL: {url}')
    payload = json.loads(raw_bytes)
    records = payload.get('results', [])
    if not records:
        raise SystemExit('API returned no records. Check the agency slug and year.')
    raw_path = out / (stem + '_raw.json')
    raw_path.write_bytes(raw_bytes)
    metadata = {
        'source': 'Federal Register API',
        'documentation': 'https://www.federalregister.gov/developers/documentation/api/v1',
        'request_url': url,
        'parameters': params,
        'collected_at_utc': datetime.now(timezone.utc).isoformat(),
        'records_returned': len(records),
        'total_matching_documents_reported_by_API': payload.get('count'),
        'sort_order': 'newest first (order=newest)',
        'sampling_note': 'First 100 results in descending publication order; not every document from the year.',
        'missing_abstracts': sum(not r.get('abstract') for r in records),
    }
    (out / (stem + '_metadata.json')).write_text(
        json.dumps(metadata, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'Saved {len(records)} records: {raw_path.relative_to(ROOT)}')
    print(f"Of these, {metadata['missing_abstracts']} lack abstracts.")
    print(f"Matching in full year (API count): {payload.get('count')}")
    print(f'Order: newest first. Request: {url}')
    print(f'Next: python3 scripts/make_federal_register_table.py --agency {args.agency} --year {args.year}')

if __name__ == '__main__':
    main()

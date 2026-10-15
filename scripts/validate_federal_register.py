#!/usr/bin/env python3
"""Validate saved tables and compare five records with official document pages.

Python 3 standard library only. Raw API responses are never modified.
"""
import argparse
import csv
import hashlib
import json
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]

class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.metadata = {}

    def handle_data(self, data):
        self.parts.append(data)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta':
            self.metadata[attrs.get('name') or attrs.get('property')] = attrs.get('content', '')

def plain(html):
    parser = PageText()
    parser.feed(html)
    return ' '.join(''.join(parser.parts).split())

def normalized(value):
    value = unicodedata.normalize('NFKC', value).translate(str.maketrans({
        '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"',
        '\u2013': '-', '\u2014': '-', '\u2011': '-',
    }))
    return re.sub(r'\s+', '', value)

def check_page(item):
    index, row, folder = item
    url = row['html_url']
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0 (educational data validation)'})
    with urlopen(request, timeout=40) as response:
        raw = response.read()
        final_url = response.url
        status = response.status
    source = folder / (row['document_number'] + '.html')
    source.write_bytes(raw)
    html = raw.decode('utf-8')
    parser = PageText()
    parser.feed(html)
    title = parser.metadata.get('title', '')
    date_match = re.search(r'<dt>\s*Publication Date\s*</dt>\s*<dd>(.*?)</dd>', html, re.S)
    date = datetime.strptime(plain(date_match.group(1)), '%m/%d/%Y').date().isoformat() if date_match else ''
    summary_match = re.search(r'<div\s+id="summary"[^>]*>(.*?)</div>', html, re.S)
    summary = re.sub(r'^SUMMARY:\s*', '', plain(summary_match.group(1))) if summary_match else ''
    # Printed-page navigation labels are not part of the substantive abstract.
    summary_without_page_markers = re.sub(r'\(\s*printed\s+page\s+[\d,]+\s*\)', '', summary)
    return {
        'sample_row_1_based': index + 1,
        'document_number': row['document_number'],
        'title': row['title'],
        'publication_date': row['publication_date'],
        'url': url,
        'resolved_url': final_url,
        'http_status': status,
        'checked_at_utc': datetime.now(timezone.utc).isoformat(),
        'title_matches': normalized(title) == normalized(row['title']),
        'publication_date_matches': date == row['publication_date'],
        'abstract_matches_summary': bool(summary) and normalized(summary_without_page_markers) == normalized(row['abstract']),
        'printed_page_marker_removed_for_comparison': summary_without_page_markers != summary,
        'page_title': title,
        'page_publication_date': date,
        'page_summary': summary,
        'saved_page': str(source.relative_to(ROOT)),
        'saved_page_sha256': hashlib.sha256(raw).hexdigest(),
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--agency', default='environmental-protection-agency')
    parser.add_argument('--year', type=int, default=2025)
    parser.add_argument('--local-only', action='store_true', help='Check saved tables without fetching document pages.')
    args = parser.parse_args()
    stem = f'federal_register_{args.year}_{args.agency}'
    raw_path = ROOT / 'data' / (stem + '_raw.json')
    raw_bytes = raw_path.read_bytes()
    raw = json.loads(raw_bytes)
    docs = raw['results']
    with (ROOT / 'data' / (stem + '_clean.csv')).open(newline='', encoding='utf-8') as file:
        rows = list(csv.DictReader(file))
    with (ROOT / 'output' / (stem + '_first100_by_month.csv')).open(newline='', encoding='utf-8') as file:
        months = list(csv.DictReader(file))
    checks = {
        'between_1_and_100_records': 0 < len(docs) <= 100,
        'clean_row_count_matches_raw': len(rows) == len(docs),
        'unique_document_numbers': len({d['document_number'] for d in docs}) == len(docs),
        'all_dates_in_requested_year': all(d['publication_date'].startswith(f'{args.year}-') for d in docs),
        'all_types_are_rules_or_proposed_rules': all(d['type'] in ('Rule', 'Proposed Rule') for d in docs),
        'all_records_include_requested_agency': all(any(a.get('slug') == args.agency for a in d['agencies']) for d in docs),
        'newest_first': [d['publication_date'] for d in docs] == sorted((d['publication_date'] for d in docs), reverse=True),
        'monthly_counts_sum_to_total': sum(int(m['count']) for m in months) == len(docs),
        'clean_values_preserve_raw_fields': len(rows) == len(docs) and all(
            all(row[key] == (doc.get(key) or '') for key in ('document_number', 'publication_date', 'type', 'title', 'abstract', 'html_url'))
            for row, doc in zip(rows, docs)
        ),
    }
    validation = {
        'collection': stem,
        'validated_at_utc': datetime.now(timezone.utc).isoformat(),
        'record_count': len(docs),
        'raw_sha256': hashlib.sha256(raw_bytes).hexdigest(),
        'missing_abstract_document_numbers': [d['document_number'] for d in docs if not d.get('abstract')],
        'local_checks': checks,
    }
    if not args.local_only:
        indices = sorted({round(i * (len(rows) - 1) / 4) for i in range(5)})
        folder = ROOT / 'data' / 'validation_pages' / stem
        folder.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(max_workers=5) as pool:
            pages = list(pool.map(check_page, [(i, rows[i], folder) for i in indices]))
        validation['spot_check_selection'] = 'Five rows spaced across the saved sample, including the first and last.'
        validation['comparison_method'] = 'Official HTML title metadata, displayed Publication Date, and SUMMARY text; normalize whitespace and typographic quote/dash differences and remove inline printed-page navigation labels.'
        validation['document_page_checks'] = pages
        checks['five_official_pages_match'] = len(pages) == 5 and all(
            p['title_matches'] and p['publication_date_matches'] and p['abstract_matches_summary'] for p in pages
        )
    checks['raw_bytes_unchanged'] = raw_path.read_bytes() == raw_bytes
    validation['all_checks_passed'] = all(checks.values())
    suffix = '_local_validation.json' if args.local_only else '_validation.json'
    target = ROOT / 'output' / (stem + suffix)
    target.write_text(json.dumps(validation, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(json.dumps({'validation_file': str(target.relative_to(ROOT)), 'checks': checks}, indent=2))
    if not validation['all_checks_passed']:
        raise SystemExit('Some validation checks failed; inspect the saved report before submitting.')

if __name__ == '__main__':
    main()

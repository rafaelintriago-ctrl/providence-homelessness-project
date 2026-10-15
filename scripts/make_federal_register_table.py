#!/usr/bin/env python3
"""Clean saved Federal Register data and make a monthly CSV and SVG chart."""
import argparse
import csv
import json
import math
from collections import Counter
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

def main():
    p = argparse.ArgumentParser(description='Clean a saved Federal Register API response.')
    p.add_argument('--agency', default='environmental-protection-agency')
    p.add_argument('--year', type=int, default=2025)
    args = p.parse_args()
    stem = f'federal_register_{args.year}_{args.agency}'
    raw_path = ROOT / 'data' / (stem + '_raw.json')
    if not raw_path.is_file():
        raise SystemExit(f'Missing {raw_path.name}; first run collect_federal_register.py.')
    raw = json.loads(raw_path.read_text(encoding='utf-8'))
    docs = raw['results']
    rows = []
    for d in docs:
        agencies = d.get('agencies') or []
        agency_names = '; '.join(a.get('name', '') if isinstance(a, dict) else str(a) for a in agencies)
        rows.append({
            'document_number': d.get('document_number') or '',
            'publication_date': d.get('publication_date') or '',
            'agency': agency_names,
            'type': d.get('type') or '',
            'title': d.get('title') or '',
            'abstract': d.get('abstract') or '',
            'html_url': d.get('html_url') or '',
        })
    out_data = ROOT / 'data' / (stem + '_clean.csv')
    with out_data.open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    out = ROOT / 'output'
    out.mkdir(exist_ok=True)
    counts = Counter(row['publication_date'][:7] for row in rows if row['publication_date'])
    bymonth = out / (stem + '_first100_by_month.csv')
    with bymonth.open('w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)
        writer.writerow(['month','count','sample_definition'])
        for month in range(1, 13):
            writer.writerow([f'{args.year}-{month:02d}', counts.get(f'{args.year}-{month:02d}', 0), 'first 100 newest matching documents'])
    svg_path = out / (stem + '_first100_by_month.svg')
    values = [counts.get(f'{args.year}-{month:02d}', 0) for month in range(1, 13)]
    max_count = max(10, math.ceil(max(values + [1]) / 10) * 10)
    chart_left, chart_top, chart_bottom = 65, 115, 320
    barspace, barwidth = 64, 36
    agency_label = {'environmental-protection-agency': 'Environmental Protection Agency',
                    'labor-department': 'Department of Labor'}.get(args.agency, args.agency)
    pieces = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="420" viewBox="0 0 900 420" role="img" aria-labelledby="chart-title chart-desc">',
        '<title id="chart-title">Federal Register documents by month</title>',
        f'<desc id="chart-desc">First {len(rows)} newest matching rules and proposed rules for {escape(agency_label)} in {args.year}; not a full-year count.</desc>',
        '<rect width="100%" height="100%" fill="white"/>',
        '<text x="36" y="34" font-family="Arial" font-size="24" font-weight="bold" fill="#173a4c">Federal Register documents by month</text>',
        f'<text x="36" y="60" font-family="Arial" font-size="14">{escape(agency_label)} | {args.year} | First {len(rows)} matching documents</text>',
        '<text x="36" y="82" font-family="Arial" font-size="12" fill="#555">Newest first; rules and proposed rules. This is a limited sample, not a full-year count.</text>',
    ]
    for tick in range(0, max_count + 1, max(10, math.ceil(max_count / 5 / 10) * 10)):
        y = chart_bottom - tick / max_count * (chart_bottom - chart_top)
        pieces.extend([
            f'<line x1="{chart_left}" y1="{y}" x2="850" y2="{y}" stroke="#e2e8ec"/>',
            f'<text x="53" y="{y+4}" font-family="Arial" font-size="11" text-anchor="end" fill="#555">{tick}</text>',
        ])
    for i, (month, value) in enumerate(zip(MONTHS, values)):
        x = chart_left + 10 + i * barspace
        h = round(value / max_count * (chart_bottom - chart_top))
        pieces.extend([
            f'<rect x="{x}" y="{chart_bottom-h}" width="{barwidth}" height="{h}" fill="#326a86"/>',
            f'<text x="{x+barwidth/2}" y="{chart_bottom-h-7}" font-family="Arial" font-size="11" text-anchor="middle">{value}</text>',
            f'<text x="{x+barwidth/2}" y="342" font-family="Arial" font-size="12" text-anchor="middle">{month}</text>',
        ])
    pieces.extend([
        '<text x="36" y="379" font-family="Arial" font-size="11" fill="#555">A zero means no records from that month in this sample; it does not mean the agency published none.</text>',
        '<text x="36" y="400" font-family="Arial" font-size="11" fill="#555">Source: Federal Register API. Request details and collection time are saved in data/*_metadata.json.</text>',
        '</svg>',
    ])
    svg_path.write_text('\n'.join(pieces), encoding='utf-8')
    print(f'Created {out_data.relative_to(ROOT)}, {bymonth.relative_to(ROOT)}, {svg_path.relative_to(ROOT)}')

if __name__ == '__main__':
    main()

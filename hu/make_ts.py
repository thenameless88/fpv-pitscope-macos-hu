#!/usr/bin/env python3
"""Builds translations/FPV-PitScope_hu.ts from the Spanish .ts (it has every message) and hu.json.

  python3 -I make_ts.py <FPV-PitScope_es.ts> <output _hu.ts>

hu.json: [{"context", "source", "hu"}], matched on context + English source text. A message with no Hungarian
(new upstream text) stays unfinished, so it shows in English, and is listed as a warning.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
PH = re.compile(r'%\d|%n')


def main(src, out):
    hu = {(e['context'], e['source']): e['hu'] for e in json.loads((HERE / 'hu.json').read_text(encoding='utf-8'))}
    tree = ET.parse(src)
    root = tree.getroot()
    root.set('language', 'hu_HU')
    errors, missing, total = [], [], 0
    for ctx in root.findall('context'):
        name = ctx.find('name').text
        for m in ctx.findall('message'):
            total += 1
            source = m.find('source').text
            tr = m.find('translation')
            for child in list(tr):
                tr.remove(child)
            text = hu.get((name, source))
            if text is None:
                missing.append(f'{name}: {source!r}')
                tr.text = None
                tr.set('type', 'unfinished')
                continue
            if sorted(PH.findall(source)) != sorted(PH.findall(text)):
                errors.append(f'placeholders differ: {source!r} -> {text!r}')
            tr.attrib.pop('type', None)
            if m.get('numerus') == 'yes':
                tr.text = None
                ET.SubElement(tr, 'numerusform').text = text  # Hungarian: one form in Qt
            else:
                tr.text = text
    if errors:
        sys.exit('\n'.join(errors))
    ET.indent(tree, space='    ')
    with open(out, 'wb') as f:
        f.write(b'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE TS>\n')
        tree.write(f, encoding='utf-8', xml_declaration=False)
    print(f'{out}: {total - len(missing)} of {total} messages in Hungarian')
    for s in missing:
        print(f'  WARNING, still in English: {s}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

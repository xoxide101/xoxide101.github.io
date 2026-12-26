"""Build a test art pack from qa/pack-sample.html (needs the local dev server on :8776 and Chrome).

  python -I qa/build-pack.py Office            -> data/test-packs/<date>-office-doodles/
  python -I qa/build-pack.py "October,November,December" brushpen Holidays 36

Writes: sheet.svg (preview sheet), sheet-preview.png, svg/NN-name-colour.svg + -colouring.svg (2400 px masters),
png/ (made from the SVGs, transparent). data/ is not in git: packs never go in a repo.
"""
import sys, os, re, subprocess, datetime, tempfile, pathlib

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
cat = sys.argv[1] if len(sys.argv) > 1 else 'Office'          # one category, or several: "October,November,December"
typ = sys.argv[2] if len(sys.argv) > 2 else 'brushpen'
title = sys.argv[3] if len(sys.argv) > 3 else cat.split(',')[0]  # sheet title (and folder name)
num = sys.argv[4] if len(sys.argv) > 4 else '24'                 # how many pictures at most
root = pathlib.Path(__file__).resolve().parent.parent
slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
out = root / 'data' / 'test-packs' / f'{datetime.date.today():%Y-%m-%d}-{slug}-doodles{"" if typ == "brushpen" else "-" + typ}'
(out / 'svg').mkdir(parents=True, exist_ok=True); (out / 'png').mkdir(exist_ok=True)
prof = tempfile.mkdtemp(prefix='abdpack')
base = [CHROME, '--headless', '--disable-gpu', f'--user-data-dir={prof}', '--hide-scrollbars']

from urllib.parse import quote
url = f'http://localhost:8776/qa/pack-sample.html?cat={quote(cat)}&type={typ}&title={quote(title)}&n={num}'
page = subprocess.run(base + ['--virtual-time-budget=8000', '--dump-dom', url], capture_output=True, text=True, encoding='utf-8').stdout
m = re.search(r'(<svg id="sheetsvg".*?</svg>)</div>', page, re.S)
if not m: sys.exit('no sheet: is the dev server running, and is the category name right?')
sheet = m.group(1).replace(' id="sheetsvg"', '')
(out / 'sheet.svg').write_text('<?xml version="1.0" encoding="UTF-8"?>\n' + sheet, encoding='utf-8')
W, H = re.search(r'width="(\d+)" height="(\d+)"', sheet).groups()
pieces = re.findall(r'<script type="text/plain" data-name="([^"]+)">(.*?)</script>', page, re.S)
import xml.dom.minidom
ATTR = re.compile(r'\s([\w:.-]+)\s*=\s*("[^"]*"|\'[^\']*\')')
def one_each(tag):   # a start tag with an attribute twice (some library icons have it) is not valid XML; keep the first, as browsers do
    seen = set()
    def keep(m):
        k = m.group(1)
        if k in seen: return ''
        seen.add(k); return m.group(0)
    return ATTR.sub(keep, tag)
bad = []
for name, body in pieces:
    body = re.sub(r'<[A-Za-z][^<>]*>', lambda m: one_each(m.group(0)), body)
    doc = '<?xml version="1.0" encoding="UTF-8"?>\n' + body
    try: xml.dom.minidom.parseString(doc.encode('utf-8'))
    except Exception as e: bad.append(f'{name}: {e}')
    (out / 'svg' / name).write_text(doc, encoding='utf-8')
if bad: sys.exit('not valid SVG, no PNGs made:\n  ' + '\n  '.join(bad[:20]))   # never ship a picture of an error page

subprocess.run(base + [f'--window-size={W},{H}', f'--screenshot={out / "sheet-preview.png"}', (out / 'sheet.svg').as_uri()], capture_output=True)
for name, _ in pieces:
    subprocess.run(base + ['--default-background-color=00000000', '--window-size=2400,2400', f'--screenshot={out / "png" / name.replace(".svg", ".png")}', (out / 'svg' / name).as_uri()], capture_output=True)
print(f'{len(pieces)} pieces -> {out}')

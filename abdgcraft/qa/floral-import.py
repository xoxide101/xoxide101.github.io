"""The user's Floral Border pack (100 SVG flourishes) → abdcraft/packs/floral-borders.js (server only: abdcraft/packs/ is gitignored).
   python -I qa/floral-import.py <folder with "Floral Border (n).svg"> abdcraft/packs/floral-borders.js
   window.ABD_FLORAL = [[name, width, height, [path d, …]], …] in their own units; the Dividers draw them along a line."""
import sys, re, pathlib, json
def main(folder, out):
    rows = []
    files = sorted(pathlib.Path(folder).glob('*.svg'), key=lambda f: int((re.search(r'\((\d+)\)', f.name) or [0, 0])[1]))
    for f in files:
        s = f.read_text(encoding='utf-8', errors='replace')
        vb = re.search(r'viewBox="([^"]+)"', s); x, y, w, h = map(float, vb.group(1).replace(',', ' ').split())
        ds = re.findall(r'<path[^>]*\sd="([^"]+)"', s)
        if not ds or re.search(r'transform=', s): print('skip', f.name); continue
        rows.append([f.stem, round(w, 2), round(h, 2), [re.sub(r'\s+', ' ', d) for d in ds]])
    pathlib.Path(out).write_text('// The user’s Floral Border pack (purchased art: server only, never in a repo). Made by qa/floral-import.py.\nwindow.ABD_FLORAL = ' + json.dumps(rows, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(len(rows), 'flourishes')
if __name__ == '__main__': main(*sys.argv[1:3])

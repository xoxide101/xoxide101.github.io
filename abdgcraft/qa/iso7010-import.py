"""ISO 7010 safety signs → abdcraft/border_icons_safety.js (LAB_ICONS: [label, 'Safety sign: <kind>', svg]).
   python -I qa/iso7010-import.py <folder of ISO 7010 *.svg> <names.txt CODE|Meaning> abdcraft/border_icons_safety.js
   Each sign is kept exactly as drawn (its own viewBox inside a 24 × 24 box); Inkscape/metadata clutter removed;
   ids get a per-sign prefix so many signs on one sheet never clash. Raster-only files are skipped."""
import sys, re, pathlib, json
KIND = {'E': 'Safe condition', 'F': 'Fire', 'M': 'Mandatory', 'P': 'Prohibition', 'W': 'Warning', 'S': 'Safe condition'}
def clean(src, pre):
    s = re.sub(r'<\?xml.*?\?>|<!--.*?-->|<metadata.*?</metadata>|<title.*?</title>|<desc.*?</desc>', '', src, flags=re.S)
    # editor-only elements (Inkscape, Sodipodi, any prefix:tag): paired ones first (they can hold children), then single ones
    for _ in range(3): s = re.sub(r'<([a-zA-Z]+:[\w-]+)\b[^>]*?(?<!/)>.*?</\1>', '', s, flags=re.S)
    s = re.sub(r'<[a-zA-Z]+:[\w-]+\b[^>]*/>', '', s)
    s = re.sub(r'</[a-zA-Z]+:[\w-]+>', '', s)
    m = re.search(r'<svg\b([^>]*)>(.*)</svg>', s, re.S)
    if not m: return None
    head, body = m.group(1), m.group(2)
    vb = re.search(r'viewBox="([^"]+)"', head)
    if vb: vb = vb.group(1)
    else:
        w = re.search(r'\bwidth="([\d.]+)', head); h = re.search(r'\bheight="([\d.]+)', head)
        if not (w and h): return None
        vb = f'0 0 {w.group(1)} {h.group(1)}'
    body = re.sub(r'\s(?:inkscape|sodipodi):[\w-]+="[^"]*"', '', body)
    body = re.sub(r'<(?:inkscape|sodipodi):[^>]*/>', '', body)
    if '<image' in body: return None
    body = re.sub(r'\bid="([^"]+)"', lambda g: f'id="{pre}{g.group(1)}"', body)
    body = re.sub(r'url\(#([^)]+)\)', lambda g: f'url(#{pre}{g.group(1)})', body)
    body = re.sub(r'href="#([^"]+)"', lambda g: f'href="#{pre}{g.group(1)}"', body)
    body = re.sub(r'\s+', ' ', body).strip()
    # the outer <svg>'s own drawing settings (fill-rule, fill, stroke, style…) are inherited by everything inside: keep them
    keep = ' '.join(f'{k}="{v}"' for k, v in re.findall(r'\s([\w:-]+)="([^"]*)"', head)
                    if not re.match(r'(xmlns|width|height|viewBox|id|version|x|y|preserveAspectRatio|enable-background|xml:space|baseProfile)$|(inkscape|sodipodi|xmlns):', k))
    return f'<svg x="0" y="0" width="24" height="24" viewBox="{vb}" preserveAspectRatio="xMidYMid meet"{" " + keep if keep else ""}>{body}</svg>'
def main(folder, names, out):
    N = dict(l.split('|', 1) for l in pathlib.Path(names).read_text(encoding='utf-8').splitlines() if '|' in l)
    rows, seen, skip = [], set(), []
    for f in sorted(pathlib.Path(folder).glob('*.svg')):
        stem = f.stem.replace('ISO 7010 ', '')
        m = re.match(r'([EFMPWS])(\d{3})(\S*)\s*(.*)', stem)
        if m:
            code = m.group(1) + m.group(2); var = m.group(3).strip('-_ '); extra = m.group(4).replace('warning_', '').strip()
            label = N.get(code) or extra.capitalize() or code; kind = KIND[m.group(1)]
            key = 'iso-' + code.lower() + ('-' + re.sub(r'\W+', '', var.lower()) if var else '')
            label = f'{label} ({code}{" " + var if var else ""})'
        else:
            kind = 'Fire' if 'Fire' in stem else 'Safe condition'; label = stem; key = 'iso-' + re.sub(r'\W+', '-', stem.lower()).strip('-')
        while key in seen: key += 'b'
        svg = clean(f.read_text(encoding='utf-8', errors='replace'), key.replace('iso-', 's') + '_')
        if not svg: skip.append(f.name); continue
        seen.add(key); rows.append([key, label, 'Safety sign: ' + kind, svg])
    js = ['// ISO 7010 safety signs (the user’s set, 2026-12-26): warning, prohibition, mandatory, fire and safe-condition signs,',
          '// kept exactly as drawn (own viewBox inside 24 × 24). Made by qa/iso7010-import.py. Sources: Wikimedia Commons ISO 7010',
          '// drawings (public domain / CC0). LAB_ICONS[key] = [label, category, svg].', '(function () {', '  const I = window.LAB_ICONS = window.LAB_ICONS || {};', '  [']
    js += ['  ' + json.dumps(r, ensure_ascii=False) + ',' for r in rows]
    js += ['  ].forEach(([k, label, cat, svg]) => { I[k] = [label, cat, svg]; });', '})();', '']
    pathlib.Path(out).write_text('\n'.join(js), encoding='utf-8')
    print(len(rows), 'signs;', 'skipped', skip)
if __name__ == '__main__': main(*sys.argv[1:4])

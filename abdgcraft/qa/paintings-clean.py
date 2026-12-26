"""Clean traced painting SVGs (colour layer + ink layer) into two masters each:
     <name>.svg        the colour painting: the colour regions only (the scribbly traced ink layer is dropped)
     <name>-line.svg   a colouring page: the same regions drawn white with a thin outline, in the same stacking order,
                       so each upper region hides the edges beneath it and only the true region edges stay
                       (paint-by-numbers style); regions smaller than LINE_MIN (diagonal, in the picture's units) are left out
   Coordinates are rounded to ROUND decimals. Input files are only read (run with python -I).
   Usage: python -I qa/paintings-clean.py <input svg folder> <output folder>          (the two SVG masters each)
          python -I qa/paintings-clean.py <input svg folder> <output folder> js       (data files for the app: paintings/<key>.js + index.js)"""
import os, re, sys, math

LINE_MIN = 18      # colouring page: leave out regions whose box diagonal is under this (specks), per 1100 units
ROUND = 1
NUM = re.compile(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')
TOK = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?')
ARGS = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'C': 6, 'S': 4, 'Q': 4, 'T': 2, 'A': 7, 'Z': 0}

def bbox(d):
    """The box round a path's points (end points and control points: enough to tell a speck from a region)."""
    xs, ys, x, y, sx, sy, cmd, i, t = [], [], 0.0, 0.0, 0.0, 0.0, None, 0, TOK.findall(d)
    while i < len(t):
        if t[i].isalpha(): cmd = t[i]; i += 1
        if cmd in 'Zz': x, y = sx, sy; continue
        n = ARGS[cmd.upper()]; a = [float(v) for v in t[i:i + n]]; i += n
        if len(a) < n: break
        rel = cmd.islower(); C = cmd.upper()
        if C == 'H': x = x + a[0] if rel else a[0]
        elif C == 'V': y = y + a[0] if rel else a[0]
        elif C == 'A': x, y = (x + a[5], y + a[6]) if rel else (a[5], a[6])
        else:
            for k in range(0, n, 2):
                px, py = (x + a[k], y + a[k + 1]) if rel else (a[k], a[k + 1]); xs.append(px); ys.append(py)
            x, y = (x + a[-2], y + a[-1]) if rel else (a[-2], a[-1])
        xs.append(x); ys.append(y)
        if C == 'M': sx, sy = x, y; cmd = 'l' if rel else 'L'   # more pairs after M are lines
    return (min(xs), min(ys), max(xs), max(ys)) if xs else (0, 0, 0, 0)

def rnd(d):
    def one(m):
        t = ('%.' + str(ROUND) + 'f') % float(m.group(0))
        if '.' in t: t = t.rstrip('0').rstrip('.')   # only trim zeros after a decimal point (120 stays 120)
        return '0' if t in ('', '-0') else t
    return NUM.sub(one, d)

def clean(src):
    vb = re.search(r'viewBox="([^"]+)"', src).group(1); W, H = [float(v) for v in vb.split()[2:4]]
    m = re.search(r'<g id="color">([\s\S]*?)</g>', src)
    paths = re.findall(r'<path d="([^"]+)" fill="(#[0-9A-Fa-f]{6})"/>', m.group(1)) if m else []
    k = max(W, H) / 1100.0; sw = round(1.1 * k, 2)
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{int(W)}" height="{int(H)}">\n'
    colour, line, dropped = [], [], 0
    for i, (d, f) in enumerate(paths):
        d2 = rnd(d); colour.append(f'<path d="{d2}" fill="{f.lower()}"/>')
        x0, y0, x1, y1 = bbox(d)
        if i and math.hypot(x1 - x0, y1 - y0) < LINE_MIN * k: dropped += 1; continue
        line.append(f'<path d="{d2}"/>')
    c = head + f'<rect width="{int(W)}" height="{int(H)}" fill="#ffffff"/>\n<g id="colour">\n' + '\n'.join(colour) + '\n</g>\n</svg>\n'
    l = head + f'<rect width="{int(W)}" height="{int(H)}" fill="#ffffff"/>\n<g id="line" fill="#ffffff" stroke="#1a1a1a" stroke-width="{sw}" stroke-linejoin="round">\n' + '\n'.join(line) + '\n</g>\n</svg>\n'
    return c, l, len(paths), dropped

def build_js(src, key, title):
    """One painting as a data file for the app: its colours once, each region as (colour number, path), whole-number coordinates."""
    global ROUND
    vb = re.search(r'viewBox="([^"]+)"', src).group(1); W, H = [float(v) for v in vb.split()[2:4]]
    m = re.search(r'<g id="color">([\s\S]*?)</g>', src); paths = re.findall(r'<path d="([^"]+)" fill="(#[0-9A-Fa-f]{6})"/>', m.group(1)) if m else []
    old, ROUND = ROUND, 1; pal, idx, rows = [], {}, []   # one decimal: the paths are relative steps, whole numbers would drift
    for d, f in paths:
        f = f.lower()
        if f not in idx: idx[f] = len(pal); pal.append(f)
        rows.append(f'[{idx[f]},"{re.sub(r"(?<=[a-zA-Z,]) +| +(?=[a-zA-Z])", "", rnd(d))}"]')
    ROUND = old
    import json
    return (f'(window.ABD_PAINT = window.ABD_PAINT || {{}})[{json.dumps(key)}] = {{ t: {json.dumps(title)}, w: {int(W)}, h: {int(H)}, pal: {json.dumps(pal)},\n r: [' + ',\n'.join(rows) + '] };\n')

FIX = {'p-003': 'Sudden Shower over Shin-Ōhashi Bridge and Atake', 'p-008': 'Sunflowers (Van Gogh)', 'p-009': 'Irises (Van Gogh)', 'p-018': 'The Last Supper (Leonardo)', 'p-020': 'Salvator Mundi (Leonardo)',
  'p-023': 'Primavera (Botticelli)', 'p-027': 'The Last Judgment (Michelangelo)', 'p-030': 'The Return of the Prodigal Son (Rembrandt)', 'p-033': 'The Milkmaid (Vermeer)', 'p-035': 'The Astronomer (Vermeer)',
  'p-036': 'The Geographer (Vermeer)', 'p-045': 'The Dog (Goya)', 'p-047': 'The Colossus (Goya)', 'p-054': 'Rain, Steam and Speed – The Great Western Railway', 'p-061': 'The Angelus (Millet)', 'p-062': 'Le Déjeuner sur l’herbe',
  'p-063': 'Olympia (Manet)', 'p-064': 'A Bar at the Folies-Bergère', 'p-065': 'Impression, Sunrise', 'p-066': 'Woman with a Parasol – Madame Monet and Her Son', 'p-067': 'Water Lilies (Monet)', 'p-068': 'Bal du moulin de la Galette',
  'p-071': 'L’Absinthe', 'p-072': 'A Sunday Afternoon on the Island of La Grande Jatte', 'p-074': 'The Circus (Seurat)', 'p-076': 'Where Do We Come From? What Are We? Where Are We Going?', 'p-081': 'The Bathers (Cézanne)',
  'p-082': 'Mont Sainte-Victoire (Cézanne)', 'p-083': 'The Kiss (Klimt)', 'p-087': 'The Dream (Rousseau)', 'p-090': 'Whistler’s Mother', 'p-091': 'Nocturne in Black and Gold – The Falling Rocket', 'p-094': 'The Lady of Shalott (Waterhouse)',
  'p-097': 'The Harvesters (Bruegel)', 'p-099': 'The Tower of Babel (Bruegel)', 'p-001': 'The Great Wave off Kanagawa', 'p-014': 'Self-Portrait with Bandaged Ear', 'p-029': 'The Anatomy Lesson of Dr Nicolaes Tulp', 'p-015': 'Portrait of Dr Gachet',
  'p-043': 'The Third of May 1808', 'p-086': 'The Sleeping Gypsy', 'p-084': 'Portrait of Adele Bloch-Bauer I', 'p-092': 'Portrait of Madame X', 'p-093': 'Carnation, Lily, Lily, Rose', 'p-002': 'Fine Wind, Clear Morning'}

def title_of(base):
    if base[:5] in FIX: return FIX[base[:5]]
    t = re.sub(r'^p-\d+-', '', base).replace('-', ' ')
    small = {'of', 'the', 'and', 'in', 'on', 'at', 'with', 'a', 'an', 'over', 'from', 'to', 'du', 'de', 'la', 'le', 'l', 'sur'}
    w = t.split(); return ' '.join(x if (i and x in small) else x.capitalize() for i, x in enumerate(w)).replace(' S ', '’s ').replace('L Absinthe', 'L’Absinthe')

def main_js(inp, out):
    os.makedirs(out, exist_ok=True); idx = []; tot = 0
    for f in sorted(os.listdir(inp)):
        if not f.endswith('.svg'): continue
        base = f[:-4]; key = base[:5]; src = open(os.path.join(inp, f), encoding='utf-8').read(); t = title_of(base); js = build_js(src, key, t)
        open(os.path.join(out, key + '.js'), 'w', encoding='utf-8').write(js); idx.append([key, t]); tot += len(js)
    import json
    open(os.path.join(out, 'index.js'), 'w', encoding='utf-8').write('/* Famous paintings (cleaned tracings): key and title; each painting\u2019s shapes are in paintings/<key>.js, loaded when used */\nwindow.ABD_PAINT_LIST = ' + json.dumps(idx, ensure_ascii=False) + ';\n')
    print(len(idx), 'paintings,', round(tot / 1e6, 1), 'MB of data')

def main(inp, out):
    os.makedirs(out, exist_ok=True); tot = [0, 0, 0]
    for f in sorted(os.listdir(inp)):
        if not f.endswith('.svg'): continue
        src = open(os.path.join(inp, f), encoding='utf-8').read(); c, l, n, dr = clean(src)
        base = f[:-4]; open(os.path.join(out, base + '.svg'), 'w', encoding='utf-8').write(c); open(os.path.join(out, base + '-line.svg'), 'w', encoding='utf-8').write(l)
        tot[0] += len(src); tot[1] += len(c); tot[2] += len(l)
        print(f'{base[:48]:48} regions {n:4}  colour {len(c)//1024:5} KB  line {len(l)//1024:5} KB  (specks left out of the page: {dr})')
    print(f'in {tot[0]/1e6:.1f} MB -> colour {tot[1]/1e6:.1f} MB + line {tot[2]/1e6:.1f} MB')

if __name__ == '__main__':
    (main_js if len(sys.argv) > 3 and sys.argv[3] == 'js' else main)(sys.argv[1], sys.argv[2])

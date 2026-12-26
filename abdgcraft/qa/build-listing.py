"""Make an Etsy listing kit from a built test pack (see qa/build-pack.py).

  python -I qa/build-listing.py data/test-packs/2026-12-26-holidays-doodles

Writes into <pack>/listing/:
  01-cover.png        colour pictures on a soft card, title + count (2700 x 2025, 4:3 like Etsy thumbnails)
  02-colouring.png    colour beside colouring-page versions of the same pictures
  03-whats-inside.png file formats and sizes
  listing.md          title, description, 13 tags, file list (to paste into Etsy)
  <slug>.zip          the download: svg/ + png/ + README.txt
Nothing here is published: the kit stays on this computer until you upload it yourself.
"""
import sys, os, re, subprocess, tempfile, pathlib, zipfile, html

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
pack = pathlib.Path(sys.argv[1]).resolve()
svg = pack / 'svg'; png = pack / 'png'; out = pack / 'listing'; out.mkdir(exist_ok=True)
names = sorted({re.sub(r'-(colour|colouring)\.svg$', '', f.name) for f in svg.glob('*.svg')})
title = re.sub(r'^\d{4}-\d\d-\d\d-', '', pack.name).replace('-doodles', '').replace('-', ' ').title()
nice = lambda n: re.sub(r'^\d+-', '', n).replace('-', ' ')
N = len(names)
W, H = 2700, 2025
prof = tempfile.mkdtemp(prefix='abdlist')

def shoot(page, name):
    f = out / ('_' + name + '.html'); f.write_text(page, encoding='utf-8')
    subprocess.run([CHROME, '--headless', '--disable-gpu', f'--user-data-dir={prof}', '--hide-scrollbars', f'--window-size={W},{H}',
                    '--virtual-time-budget=4000', f'--screenshot={out / name}', f.as_uri()], capture_output=True)
    f.unlink()

CSS = f"""<style>html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;font-family:Georgia,'Times New Roman',serif;color:#2b2118}}
body{{background:radial-gradient(ellipse at 30% 20%,#fffaf0,#f6ead6 70%,#efdcc0)}}
.card{{position:absolute;inset:70px;border-radius:44px;background:#fffdf8;box-shadow:0 18px 50px rgba(90,60,20,.18);overflow:hidden;display:flex;flex-direction:column}} .fill{{flex:1;align-content:space-evenly}}
h1{{margin:0;font-weight:700;letter-spacing:-1px}} .sub{{color:#8a6a48}}
.grid{{display:grid;gap:18px;justify-items:center;align-items:center}} .grid img{{width:100%;height:auto;display:block}}
.badge{{position:absolute;right:120px;top:110px;background:#c8553d;color:#fff;border-radius:50%;width:300px;height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(8deg);box-shadow:0 10px 30px rgba(120,40,20,.3)}}
.badge b{{font-size:110px;line-height:1}} .badge span{{font-size:38px}}</style>"""
rel = lambda p: '../' + p  # pages live in listing/, files in ../svg

# 1. cover: up to 12 colour pictures
pick = names[:18]
cells = ''.join(f'<img src="{rel("svg/" + n + "-colour.svg")}">' for n in pick)
shoot(f"""<!doctype html><html><head>{CSS}</head><body><div class="card">
<div style="padding:90px 120px 0"><h1 style="font-size:150px">{html.escape(title)} Doodles</h1>
<div class="sub" style="font-size:58px;margin-top:10px">Hand-inked clip art · colour + colouring pages</div></div>
<div class="grid fill" style="grid-template-columns:repeat(6,1fr);padding:20px 130px 60px;column-gap:80px">{cells}</div>
<div class="sub" style="text-align:center;font-size:46px;padding-bottom:60px">SVG + PNG · instant download</div></div>
<div class="badge"><b>{N}</b><span>designs</span><span style="font-size:28px;opacity:.85">{N * 2} files</span></div></body></html>""", '01-cover.png')

# 2. colour beside colouring, 5 pairs
pairs = ''.join(f'<div style="display:flex;gap:30px;align-items:center"><img style="width:400px" src="{rel("svg/" + n + "-colour.svg")}"><span style="font-size:70px;color:#c8a27a">→</span><img style="width:400px" src="{rel("svg/" + n + "-colouring.svg")}"></div>'
                for n in names[:6])
shoot(f"""<!doctype html><html><head>{CSS}</head><body><div class="card">
<div style="padding:90px 120px 0"><h1 style="font-size:120px">Every picture, two ways</h1>
<div class="sub" style="font-size:54px;margin-top:10px">Full colour for crafts and planners · clean lines to colour in</div></div>
<div class="fill" style="display:grid;grid-template-columns:1fr 1fr;column-gap:120px;padding:20px 150px 60px;justify-items:center">{pairs}</div></div></body></html>""", '02-colouring.png')

# 3. what's inside
shoot(f"""<!doctype html><html><head>{CSS}</head><body><div class="card" style="flex-direction:row;align-items:center;gap:80px;padding:90px 130px;box-sizing:border-box">
<div style="flex:1"><h1 style="font-size:130px">What’s inside</h1>
<ul style="font-size:62px;line-height:1.6;margin-top:50px;padding-left:60px">
<li><b>{N}</b> hand-inked designs</li><li><b>Colour</b> + <b>colouring-page</b> versions</li>
<li><b>SVG</b> — any size, Cricut &amp; Silhouette</li><li><b>PNG</b> — 2400 px, transparent</li>
<li>Instant download · one zip file</li></ul></div>
<div style="width:1150px;display:grid;grid-template-columns:1fr 1fr;gap:60px;align-content:center">
{''.join(f'<img style="width:100%" src="{rel("svg/" + n + ("-colour" if i % 2 == 0 else "-colouring") + ".svg")}">' for i, n in enumerate(names[6:10]))}</div></div></body></html>""", '03-whats-inside.png')

# listing text
items = ', '.join(nice(n) for n in names)
tags = [f'{title.lower()} clipart', f'{title.lower()} svg', 'doodle clipart', 'hand drawn clipart', 'coloring pages', 'kids coloring', 'cricut svg',
        'png clipart', 'planner stickers', 'digital download', 'commercial clipart', 'line art bundle', 'printable coloring']
tags = [t[:20] for t in tags][:13]   # Etsy: 13 tags, 20 characters each
md = f"""# {title} Doodles — Etsy listing draft

## Title (max 140 characters)
{title} Doodle Clipart Bundle, {N * 2} Hand-Drawn SVG PNG, Colour + Colouring Pages, Cricut Cut Files, Kids Printable, Planner Stickers

## Description
Bring a hand-drawn touch to your projects with {N} {title.lower()} doodles, each inked with a natural brush-pen line.

Every picture comes two ways:
• Full colour — for planners, stickers, cards, classroom displays and crafts
• Colouring page — clean black lines, ready to print and colour in

WHAT YOU GET
• {N * 2} files in SVG (scales to any size; works with Cricut and Silhouette)
• {N * 2} PNG files, 2400 × 2400 px, transparent background
• One zip download

PICTURES INCLUDED
{items}

USE
[Fill in your licence terms here — e.g. personal use, or small-business commercial use up to N items.]

This is a digital download; nothing is shipped. Colours may look slightly different on different screens.

## Tags (13, each ≤ 20 characters)
{chr(10).join('- ' + t for t in tags)}

## Images
01-cover.png · 02-colouring.png · 03-whats-inside.png (plus sheet-preview.png from the pack, as a 4th image)

## Download file
{pack.name}.zip — upload as the digital file.
"""
(out / 'listing.md').write_text(md, encoding='utf-8')

readme = f"""{title} Doodles
{N} pictures, each in colour and colouring-page versions.

svg/  — vector files (scale to any size, cut machines, print)
png/  — 2400 x 2400 px, transparent background

Thank you for your purchase!
[Licence terms go here.]
"""
z = out / f'{pack.name}.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as Z:
    Z.writestr('README.txt', readme)
    for d in ('svg', 'png'):
        for f in sorted((pack / d).iterdir()): Z.write(f, f'{d}/{f.name}')
print(f'{out}  ({N} pictures, zip {z.stat().st_size // 1024} KB)')

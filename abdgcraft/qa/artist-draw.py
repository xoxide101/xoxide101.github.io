"""Artist's drawings: hand-built picture masters in two renderings from one geometry each.
     photo   - tonal layers (base, shadow side, light side), fur or foil detail, catch-lights, a soft ground shadow
     drawing - sepia ink lines (class "k" keeps them ink in every colour mode), a light watercolour wash and hatching on the shadow side
   24 x 24 units like every picture (LAB_ICONS[key] = [label, category, svg]); flat fills with opacity only (no gradient ids,
   so many copies on one page never clash). Random detail (fur, confetti) is seeded, so the output is the same every run.
   Usage: python -I qa/artist-draw.py abdcraft/border_icons_artist.js"""
import json, math, random, sys

def f(v): return ('%.2f' % v).rstrip('0').rstrip('.')
def P(*pts): return ' '.join(f(p) for p in pts)

INK = '#3a2616'
def ink(d, w=.2, op=1, extra=''):
    return f'<path class="k" d="{d}" fill="none" stroke="{INK}" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"{"" if op == 1 else f" stroke-opacity=\"{f(op)}\""}{extra}/>'
def fill(d, c, op=1): return f'<path d="{d}" fill="{c}"{"" if op == 1 else f" fill-opacity=\"{f(op)}\""}/>'
def stroke(d, c, w, op=1): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{f(w)}" stroke-linecap="round"{"" if op == 1 else f" stroke-opacity=\"{f(op)}\""}/>'
def ell(cx, cy, rx, ry, c, op=1, rot=0):
    t = f' transform="rotate({f(rot)} {f(cx)} {f(cy)})"' if rot else ''
    return f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}" fill="{c}"{"" if op == 1 else f" fill-opacity=\"{f(op)}\""}{t}/>'

# ---------------------------------------------------------------- GROUNDHOG: sitting up, half out of its burrow
GH = dict(
    body='M7.5 19.4C6.9 15.6 7.7 12.3 9.6 10.9L14.4 10.9C16.3 12.3 17.1 15.6 16.5 19.4Z',
    head='M8.8 9.5C8.3 7.1 9.6 5.1 12 5.1C14.4 5.1 15.7 7.1 15.2 9.5C14.9 11.2 13.6 12.1 12 12.1C10.4 12.1 9.1 11.2 8.8 9.5Z',
    mound='M1.8 22.4C2.9 18.9 6.8 17.9 12 17.9C17.2 17.9 21.1 18.9 22.2 22.4Z',
    lip='M5.6 19.5C8 20.7 16 20.7 18.4 19.5C17.8 21.2 6.2 21.2 5.6 19.5Z',
    shade='M13.6 11.2C15.9 12.4 16.9 15.4 16.5 19.4L13.9 19.4C14.9 16.4 14.8 13.4 13.6 11.2Z',
    light='M9.6 11.3C8.2 12.9 7.7 15.8 8.2 19.2L9.4 19.2C9 16.4 9.2 13.6 9.6 11.3Z',
    headshade='M13.4 5.5C14.9 6.1 15.6 7.7 15.2 9.5C15 10.6 14.3 11.4 13.4 11.8C14.4 10.2 14.5 7.6 13.4 5.5Z',
)
def inside_ell(rnd, cx, cy, rx, ry):
    while True:
        x, y = rnd.uniform(-1, 1), rnd.uniform(-1, 1)
        if x * x + y * y <= 1: return cx + x * rx, cy + y * ry

def groundhog(style):
    rnd = random.Random(7); o = []
    if style == 'photo':
        o.append(ell(12, 22.1, 10.2, .9, '#000', .18))
        o.append(fill(GH['mound'], '#6d4a2c')); o.append(fill('M3.4 21.6C5 19.6 8 19 12 19C16 19 19 19.6 20.6 21.6Z', '#5a3b22', .55))
        o.append(ell(12, 19.3, 5.3, 1.25, '#241710'))
        o.append(fill(GH['body'], '#87592f')); o.append(fill(GH['shade'], '#3d2615', .55)); o.append(fill(GH['light'], '#c99a63', .45))
        o.append(ell(12, 15.9, 2.5, 3.2, '#b38654', .75))
        for _ in range(150):   # fur: short strokes that follow the body downwards
            x, y = inside_ell(rnd, 12, 15.2, 4.1, 4.1)
            if y < 11.2 or y > 19.2 or abs(x - 12) > 3.2 + (y - 11) * .17: continue
            dx = (x - 12) * .09 + rnd.uniform(-.12, .12); L = rnd.uniform(.45, .9)
            c = rnd.choice(['#5a3a1f', '#4a2f19', '#a8784a', '#c49564', '#6e4826'])
            o.append(stroke(f'M{P(x, y)}q{P(dx * .4, L * .5, dx, L)}', c, rnd.uniform(.07, .13), rnd.uniform(.45, .8)))
        for sx in (9.1, 14.9): o.append(ell(sx, 6.7, .8, .72, '#6b4423')); o.append(ell(sx, 6.8, .42, .38, '#3a2414'))
        o.append(fill(GH['head'], '#8d5f33')); o.append(fill(GH['headshade'], '#3d2615', .45))
        o.append(fill('M9.4 6.7C10 5.7 11 5.3 12 5.3C11 6 10.3 6.6 9.4 6.7Z', '#d1a571', .55))
        for _ in range(70):
            x, y = inside_ell(rnd, 12, 7.9, 2.9, 2.6)
            dx = (x - 12) * .12; L = rnd.uniform(.3, .55)
            o.append(stroke(f'M{P(x, y)}l{P(dx, L)}', rnd.choice(['#5a3a1f', '#a8784a', '#c49564']), .08, rnd.uniform(.4, .7)))
        o.append(ell(12, 10.15, 1.85, 1.35, '#cfab80')); o.append(ell(12.5, 10.4, 1.1, .8, '#a07850', .35))
        for ex in (10.45, 13.55):
            o.append(ell(ex, 7.95, .62, .56, '#160d07')); o.append(ell(ex - .17, 7.78, .17, .15, '#ffffff', .9)); o.append(ell(ex + .14, 8.12, .07, .06, '#ffffff', .5))
        o.append(fill('M11.25 9.25C11.4 8.85 12.6 8.85 12.75 9.25C12.8 9.6 12.3 9.95 12 9.95C11.7 9.95 11.2 9.6 11.25 9.25Z', '#24150d'))
        o.append(ell(11.8, 9.2, .2, .1, '#ffffff', .45))
        o.append(stroke('M12 9.95V10.35M12 10.35C11.6 10.75 11.1 10.7 10.8 10.45M12 10.35C12.4 10.75 12.9 10.7 13.2 10.45', '#2a1810', .1))
        o.append(fill('M11.45 10.5H12.55V11.75C12.55 11.9 12.4 12 12.25 12H11.75C11.6 12 11.45 11.9 11.45 11.75Z', '#f1e6c8')); o.append(stroke('M12 10.55V11.95', '#b9a47a', .07))
        for w in ('M10.6 10M8 9.5', 'M10.6 10.3M8.1 10.5', 'M10.7 10.6M8.4 11.3', 'M13.4 10M16 9.5', 'M13.4 10.3M15.9 10.5', 'M13.3 10.6M15.6 11.3'):
            a, b = w.split('M')[1:]; o.append(stroke(f'M{a}L{b}', '#f3ead8', .05, .75))
        for px in (10.7, 13.3):
            o.append(ell(px, 13.45, .95, .62, '#5c3a1f')); o.append(ell(px - .15, 13.3, .5, .25, '#9b6c40', .6))
            for k in (-.45, -.15, .15, .45): o.append(stroke(f'M{P(px + k, 13.85)}l{P(k * .1, .32)}', '#1d120a', .07))
        o.append(fill(GH['lip'], '#7e5634')); o.append(fill('M6.8 20.1C9 20.8 15 20.8 17.2 20.1', '#9c6f45', .5))
        for _ in range(26):   # earth clods and grass
            x = rnd.uniform(3, 21); y = rnd.uniform(19.9, 22); r = rnd.uniform(.12, .32)
            o.append(ell(x, y, r, r * .8, rnd.choice(['#4a3019', '#8a6440', '#5e3f24'])))
        for _ in range(34):
            x = rnd.choice([rnd.uniform(1.6, 6.5), rnd.uniform(17.5, 22.4)]); h = rnd.uniform(.8, 2.2); lean = rnd.uniform(-.5, .5)
            o.append(stroke(f'M{P(x, 22.3)}q{P(lean * .3, -h * .6, lean, -h)}', rnd.choice(['#4f7a2a', '#6a9a34', '#3d6322', '#86b04a']), rnd.uniform(.1, .16)))
    else:
        o.append(fill(GH['mound'], '#eadcc4')); o.append(ell(12, 19.3, 5.3, 1.25, '#5a4330', .8))
        o.append(fill(GH['body'], '#d9b98e', .85)); o.append(fill(GH['head'], '#ddbe93', .9)); o.append(ell(12, 10.15, 1.85, 1.35, '#f2e4cc'))
        o.append(fill(GH['shade'], '#8a6a48', .28))
        for i in range(12):   # hatching on the shadow side (top right light)
            y = 11.8 + i * .62; x0 = 14.2 + (i * .05)
            o.append(ink(f'M{P(x0, y)}l{P(1.5, .55)}', .09, .7))
        for i in range(6): o.append(ink(f'M{P(13.9 + i * .22, 6 + i * .3)}l{P(.6, .9)}', .08, .6))
        o.append(ink(GH['mound'], .16, .55)); o.append(ink(GH['body'], .24)); o.append(ink(GH['head'], .24))
        for sx in (9.1, 14.9): o.append(ell(sx, 6.7, .8, .72, '#d9b98e')); o.append(ink(f'M{P(sx - .78, 6.9)}a.8 .72 0 1 1 {P(1.56, 0)}', .18))
        o.append(ink('M10.2 10.2C10.3 9.2 13.7 9.2 13.8 10.2C13.8 11.1 12.9 11.5 12 11.5C11.1 11.5 10.2 11.1 10.2 10.2', .14, .8))
        for ex in (10.45, 13.55): o.append(ell(ex, 7.95, .55, .5, INK)); o.append(ell(ex - .16, 7.8, .15, .13, '#ffffff'))
        o.append(fill('M11.25 9.25C11.4 8.85 12.6 8.85 12.75 9.25C12.8 9.6 12.3 9.95 12 9.95C11.7 9.95 11.2 9.6 11.25 9.25Z', INK))
        o.append(ink('M12 9.95V10.35M12 10.35C11.6 10.75 11.1 10.7 10.8 10.45M12 10.35C12.4 10.75 12.9 10.7 13.2 10.45', .12))
        o.append(fill('M11.45 10.5H12.55V11.75C12.55 11.9 12.4 12 12.25 12H11.75C11.6 12 11.45 11.9 11.45 11.75Z', '#fffaf0')); o.append(ink('M11.45 10.5H12.55V11.75C12.55 11.9 12.4 12 12.25 12H11.75C11.6 12 11.45 11.9 11.45 11.75ZM12 10.55V11.95', .1))
        for w in ('10.6 10 8 9.5', '10.6 10.3 8.1 10.5', '13.4 10 16 9.5', '13.4 10.3 15.9 10.5'):
            a = w.split(); o.append(ink(f'M{a[0]} {a[1]}L{a[2]} {a[3]}', .06, .7))
        for px in (10.7, 13.3): o.append(ell(px, 13.45, .95, .62, '#cfa979')); o.append(ink(f'M{P(px - .95, 13.45)}a.95 .62 0 1 0 {P(1.9, 0)}', .16))
        rnd2 = random.Random(3)
        for _ in range(40):   # fur as quick pen ticks
            x, y = inside_ell(rnd2, 12, 15.4, 3.6, 3.8)
            if y < 11.6 or y > 19: continue
            o.append(ink(f'M{P(x, y)}l{P((x - 12) * .06, .45)}', .07, .55))
        o.append(fill(GH['lip'], '#e6d4b6')); o.append(ink('M5.6 19.5C8 20.7 16 20.7 18.4 19.5', .18))
        for _ in range(18):
            x = rnd2.choice([rnd2.uniform(2, 6.5), rnd2.uniform(17.5, 22)]); h = rnd2.uniform(.8, 2)
            o.append(ink(f'M{P(x, 22.2)}q{P(.1, -h * .6, rnd2.uniform(-.5, .5), -h)}', .1, .8))
    return ''.join(o)

# ---------------------------------------------------------------- PARTY POPPER: a foil cone, streamers curling out, confetti
def popper(style):
    rnd = random.Random(11); o = []
    tip, A, B = (3.0, 21.0), (9.6, 10.2), (13.8, 14.4)     # cone tip and the two ends of its mouth
    lerp = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    cone = f'M{P(*tip)}L{P(*A)}A3 1.25 45 0 0 {P(*B)}Z'
    mouth_c = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
    streams = [('M11.4 11.9C12.6 9.2 11.2 7.6 13.2 6.1C14.8 5 15.6 6.6 14.6 7.3C13.7 7.9 13.2 6.6 14.3 5.4C15.4 4.3 17.2 4.8 18 3.6', '#e8346b'),
               ('M12.2 12.6C14.6 11.8 15.6 9.6 17.8 9.9C19.4 10.1 19.3 11.8 18.2 11.7C17.2 11.6 17.6 10.3 18.9 10.1C20.3 9.9 21.2 10.9 22 10.4', '#2b9be0'),
               ('M11.8 12.2C12.9 10.6 14.9 10.2 15.6 8.4C16.1 7.1 15.2 6.2 16.4 5.6', '#22b06a'),
               ('M12.6 13.1C14.2 13.4 15.4 14.6 17.2 14.2C18.8 13.9 18.9 12.6 20.2 12.8', '#f2b400'),
               ('M11.2 11.6C11.4 9.6 10.4 8.2 10.9 6.4C11.3 5 12.6 4.6 12.4 3.4', '#8b47c9')]
    if style == 'photo':
        o.append(ell(8.8, 21.4, 6.4, .7, '#000', .16, -8))
        o.append(fill(cone, '#e8b31e'))
        for i in range(7):   # spiral foil bands
            t1, t2 = i / 7, i / 7 + .075
            if i % 2: continue
            a1, a2 = lerp(tip, A, t1), lerp(tip, A, min(1, t2)); b2, b1 = lerp(tip, B, min(1, t2 + .07)), lerp(tip, B, min(1, t1 + .07))
            o.append(fill(f'M{P(*a1)}L{P(*a2)}L{P(*b2)}L{P(*b1)}Z', '#d6332e'))
        o.append(fill(f'M{P(*tip)}L{P(*lerp(A, B, .18))}L{P(*lerp(A, B, .34))}Z', '#ffffff', .38))   # the shine running down the foil
        o.append(fill(f'M{P(*tip)}L{P(*lerp(A, B, .78))}L{P(*B)}Z', '#000000', .22))
        o.append(ell(mouth_c[0], mouth_c[1], 3.0, 1.25, '#f6d35a', 1, 45)); o.append(ell(mouth_c[0] + .1, mouth_c[1] + .1, 2.55, .9, '#3a1a0c', 1, 45))
        for d, c in streams:   # ribbon: colour, a darker edge under it, a light line along it
            o.append(stroke(d, '#000000', .62, .18)); o.append(stroke(d, c, .5)); o.append(stroke(d, '#ffffff', .12, .45))
        shapes = 0
        while shapes < 44:
            x, y = rnd.uniform(9, 23), rnd.uniform(1, 15)
            if math.hypot(x - mouth_c[0], y - mouth_c[1]) < 2.4: continue
            c = rnd.choice(['#e8346b', '#2b9be0', '#22b06a', '#f2b400', '#8b47c9', '#ff7a1a', '#14c2c2']); k = rnd.random(); rot = rnd.uniform(0, 180)
            if k < .55:
                w, h = rnd.uniform(.35, .7), rnd.uniform(.16, .3)
                o.append(f'<rect x="{f(x - w / 2)}" y="{f(y - h / 2)}" width="{f(w)}" height="{f(h)}" fill="{c}" transform="rotate({f(rot)} {f(x)} {f(y)})"/>')
                o.append(f'<rect x="{f(x - w / 2)}" y="{f(y - h / 2)}" width="{f(w)}" height="{f(h * .4)}" fill="#ffffff" fill-opacity=".35" transform="rotate({f(rot)} {f(x)} {f(y)})"/>')
            elif k < .85:
                r = rnd.uniform(.14, .26); o.append(ell(x, y, r, r, c)); o.append(ell(x - r * .3, y - r * .3, r * .35, r * .35, '#ffffff', .5))
            else:
                o.append(stroke(f'M{P(x, y)}c{P(.3, -.4, .6, .4, .9, 0)}', c, .14))
            shapes += 1
        for sx, sy in ((19.5, 6.5), (16.2, 2.4), (21.6, 13.6)):
            o.append(fill(f'M{P(sx, sy - .7)}L{P(sx + .16, sy - .16)}L{P(sx + .7, sy)}L{P(sx + .16, sy + .16)}L{P(sx, sy + .7)}L{P(sx - .16, sy + .16)}L{P(sx - .7, sy)}L{P(sx - .16, sy - .16)}Z', '#fff3b0'))
    else:
        o.append(fill(cone, '#f7e3a6', .9))
        for i in range(0, 7, 2):
            t1, t2 = i / 7, i / 7 + .075
            a1, a2 = lerp(tip, A, t1), lerp(tip, A, min(1, t2)); b2, b1 = lerp(tip, B, min(1, t2 + .07)), lerp(tip, B, min(1, t1 + .07))
            o.append(fill(f'M{P(*a1)}L{P(*a2)}L{P(*b2)}L{P(*b1)}Z', '#f0a49a', .8)); o.append(ink(f'M{P(*a1)}L{P(*b1)}M{P(*a2)}L{P(*b2)}', .1, .8))
        for i in range(9):   # hatching on the shadow side of the cone
            t = .15 + i * .09; p = lerp(tip, B, t); q = lerp(tip, lerp(A, B, .7), t)
            o.append(ink(f'M{P(*p)}L{P(*q)}', .08, .6))
        o.append(ink(cone, .22)); o.append(ell(mouth_c[0] + .1, mouth_c[1] + .1, 2.55, .9, '#5a3a22', .85, 45))
        for d, c in streams: o.append(stroke(d, c, .42, .55)); o.append(ink(d, .14))
        for _ in range(26):
            x, y = rnd.uniform(9, 23), rnd.uniform(1, 15)
            if math.hypot(x - mouth_c[0], y - mouth_c[1]) < 2.4: continue
            c = rnd.choice(['#f2a3b8', '#9ccbee', '#9fdcb8', '#f6d36e', '#c9a6e6']); rot = rnd.uniform(0, 180)
            o.append(f'<rect x="{f(x - .28)}" y="{f(y - .12)}" width=".56" height=".24" fill="{c}" stroke="{INK}" stroke-width=".06" class="k" transform="rotate({f(rot)} {f(x)} {f(y)})"/>')
    return ''.join(o)

# ================================================================ the shading kit: shapes as point lists, smoothed; photo and drawing renderings
LIGHT = (-0.62, -0.78)   # light from the top left
def hexrgb(c): return [int(c[i:i + 2], 16) for i in (1, 3, 5)]
def mix(a, b, t): A, B = hexrgb(a), hexrgb(b); return '#' + ''.join('%02x' % round(A[i] + (B[i] - A[i]) * t) for i in range(3))
def epts(cx, cy, rx, ry, n=40, rot=0, egg=0):
    r = math.radians(rot); out = []
    for i in range(n):
        a = 2 * math.pi * i / n; x, y = math.cos(a) * rx, math.sin(a) * ry * (1 + egg * math.sin(a))
        out.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return out
def smooth(pts, closed=True):   # Catmull-Rom through the points, as cubic curves
    n = len(pts); d = f'M{P(*pts[0])}'
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0, p1, p2, p3 = pts[(i - 1) % n] if closed or i else pts[0], pts[i], pts[(i + 1) % n], pts[(i + 2) % n] if closed or i + 2 < n else pts[-1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6); c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f'C{P(*c1)} {P(*c2)} {P(*p2)}'
    return d + ('Z' if closed else '')
def poly(pts): return 'M' + 'L'.join(P(*p) for p in pts) + 'Z'
def centre(pts): return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
def radius(pts): c = centre(pts); return max(math.hypot(p[0] - c[0], p[1] - c[1]) for p in pts)
def scaled(pts, s, shift=(0, 0)): c = centre(pts); return [(c[0] + (p[0] - c[0]) * s + shift[0], c[1] + (p[1] - c[1]) * s + shift[1]) for p in pts]
def pip(x, y, pts):
    ins = False; n = len(pts)
    for i in range(n):
        (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1): ins = not ins
    return ins
def hatch(pts, gap=.42, ang=40, side=.05, w=.08, op=.6):
    """ink hatching inside the shape, only on its shadow side (away from the light)"""
    c, R = centre(pts), radius(pts); a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux; o = []
    k = -R
    while k <= R:
        segs = []; prev = None; t = -R
        while t <= R + .001:
            x, y = c[0] + nx * k + ux * t, c[1] + ny * k + uy * t
            ok = pip(x, y, pts) and ((x - c[0]) * -LIGHT[0] + (y - c[1]) * -LIGHT[1]) / R > side
            if ok and prev is None: prev = (x, y)
            if not ok and prev is not None: segs.append((prev, last)); prev = None
            last = (x, y); t += .08
        if prev is not None: segs.append((prev, last))
        for p, q in segs:
            if math.hypot(q[0] - p[0], q[1] - p[1]) > .2: o.append(ink(f'M{P(*p)}L{P(*q)}', w, op))
        k += gap
    return ''.join(o)

def body(pts, col, style, shiny=0, rough=False, line=.2, flatface=None):
    """one shape: photo = dark edge, mid tone, lit side (and a shine if shiny); drawing = wash, hatching on the shadow side, ink outline"""
    R = radius(pts); d = smooth(pts) if not flatface else poly(pts)
    if style == 'photo':
        if flatface is not None:   # a flat face (box sides): one tone for the face, a soft light band
            return fill(d, mix(col, '#000000', flatface) if flatface > 0 else mix(col, '#ffffff', -flatface)) + fill(poly(scaled(pts, .7, (-.08 * R, -.08 * R))), '#ffffff', .07)
        o = [fill(d, mix(col, '#000000', .38)), fill(smooth(scaled(pts, .9, (LIGHT[0] * .07 * R, LIGHT[1] * .07 * R))), col),
             fill(smooth(scaled(pts, .58, (LIGHT[0] * .2 * R, LIGHT[1] * .2 * R))), mix(col, '#ffffff', .3), .55)]
        if shiny: o.append(ell(centre(pts)[0] + LIGHT[0] * .45 * R, centre(pts)[1] + LIGHT[1] * .45 * R, .22 * R, .13 * R, '#ffffff', .85 * shiny, -40))
        o.append(f'<path d="{d}" fill="none" stroke="{mix(col, "#000000", .55)}" stroke-width=".08" stroke-opacity=".5"/>')
        return ''.join(o)
    paper = '#fbf6ec'; o = [fill(d, mix(col, paper, .62))]
    if flatface is None or flatface > .15: o.append(hatch(pts, side=(-1 if flatface else .08)))
    o.append(ink(d, line)); return ''.join(o)

def shadow(cx, cy, rx, ry, style): return ell(cx, cy, rx, ry, '#000000', .16) if style == 'photo' else ink(f'M{P(cx - rx, cy)}q{P(rx, ry * 1.2, rx * 2, 0)}', .1, .5)

# ---------------------------------------------------------------- JACK-O'-LANTERN: ribbed pumpkin, carved face glowing from inside
def jack(style):
    o = [shadow(12, 21.2, 8.6, .8, style)]; col = '#e8731c'
    for cx, rx, ry in ((5.7, 3.4, 5.1), (18.3, 3.4, 5.1), (8.4, 4.3, 5.7), (15.6, 4.3, 5.7), (12, 4.0, 6.1)):
        o.append(body(epts(cx, 14.2, rx, ry), col if abs(cx - 12) < 5 else mix(col, '#000000', .12), style))
    stem = [(11.1, 8.4), (10.9, 6.6), (11.5, 5.0), (12.5, 4.2), (13.4, 4.5), (12.6, 5.6), (12.9, 8.4)]
    o.append(body(stem, '#6b7a2e', style, line=.16))
    o.append(stroke('M12.9 6C14.6 4.6 16.4 5.6 15.6 6.8C15 7.7 13.9 7 14.6 6.3', '#4f6a24' if style == 'photo' else INK, .14))
    face = [[(8.3, 12.4), (10.4, 12.4), (9.5, 10.2)], [(13.6, 12.4), (15.7, 12.4), (14.5, 10.2)], [(11.3, 14.1), (12.7, 14.1), (12, 12.9)],
            [(6.9, 15.2), (8.2, 16.0), (9.2, 15.3), (10.3, 16.4), (11.3, 15.6), (12.7, 15.6), (13.7, 16.4), (14.8, 15.3), (15.8, 16.0), (17.1, 15.2), (16.6, 17.2), (15.2, 18.4), (13.5, 18.0), (12.6, 18.9), (11.4, 18.9), (10.5, 18.0), (8.8, 18.4), (7.4, 17.2)]]
    if style == 'photo': o.append(ell(12, 14.6, 6.4, 4.6, '#ffb000', .12))
    for fp in face:
        if style == 'photo':
            o.append(fill(poly(fp), '#6e2a06')); o.append(fill(poly(scaled(fp, .84, (.12, .22))), '#ffb52e')); o.append(fill(poly(scaled(fp, .5, (.12, .3))), '#fff1a0', .9))
        else:
            o.append(fill(poly(fp), '#f6d36e')); o.append(ink(poly(fp), .18)); o.append(ink(poly(scaled(fp, .82, (.1, .2))), .07, .6))
    return ''.join(o)

# ---------------------------------------------------------------- CUPCAKE: pleated wrapper, piped frosting, a cherry, sprinkles
def cupcake(style):
    rnd = random.Random(5); o = [shadow(12, 21.4, 5.6, .6, style)]
    wrap = [(6.6, 13.4), (17.4, 13.4), (16.0, 21.0), (8.0, 21.0)]
    o.append(body(wrap, '#e86a8a', style, flatface=0 if style == 'photo' else .3))
    for i in range(1, 9):   # the pleats
        t = i / 9; xa, xb = 6.6 + 10.8 * t, 8 + 8 * t
        o.append(stroke(f'M{P(xa, 13.5)}L{P(xb, 20.9)}', mix('#e86a8a', '#000000', .35), .12, .55) if style == 'photo' else ink(f'M{P(xa, 13.5)}L{P(xb, 20.9)}', .07, .6))
    if style == 'photo': o.append(fill(poly([(14.6, 13.4), (17.4, 13.4), (16, 21), (14.2, 21)]), '#000000', .18))
    fr = '#fbe0ec'
    for cy, rx, ry in ((13.0, 6.4, 1.9), (11.2, 5.3, 2.0), (9.3, 4.0, 1.85), (7.7, 2.5, 1.5)):
        o.append(body(epts(12, cy, rx, ry), fr, style, shiny=.5))
    o.append(body([(10.9, 7.2), (12, 4.9), (13.1, 7.2)], fr, style))
    o.append(stroke('M12.7 4.7C12.9 3.6 13.6 2.9 14.5 2.6', '#5a7a2a' if style == 'photo' else INK, .13))
    o.append(body(epts(12.7, 5.2, 1.25, 1.2), '#c8102e', style, shiny=1, line=.16))
    if style == 'photo':
        for _ in range(30):
            x, y = rnd.uniform(6.5, 17.5), rnd.uniform(6.5, 14)
            inside = any(((x - 12) / rx) ** 2 + ((y - cy) / ry) ** 2 < .8 for cy, rx, ry in ((13.0, 6.4, 1.9), (11.2, 5.3, 2.0), (9.3, 4.0, 1.85)))
            if not inside: continue
            r = rnd.uniform(0, 180); c = rnd.choice(['#2b9be0', '#22b06a', '#f2b400', '#8b47c9', '#ff5a5a'])
            o.append(f'<rect x="{f(x - .3)}" y="{f(y - .09)}" width=".6" height=".18" rx=".09" fill="{c}" transform="rotate({f(r)} {f(x)} {f(y)})"/>')
    return ''.join(o)

# ---------------------------------------------------------------- GIFT BOX: three-quarter view, ribbon round it, a bow on top
def giftbox(style):
    o = [shadow(12.2, 21.6, 8.6, .8, style)]; red, gold = '#d6283a', '#f2c230'
    front, side = [(4.5, 11.2), (14, 12.4), (14, 21.5), (4.5, 20.1)], [(14, 12.4), (19.5, 10.8), (19.5, 19.7), (14, 21.5)]
    lidf, lidt, lids = [(4, 9.4), (14.3, 10.7), (14.3, 12.8), (4, 11.5)], [(4, 9.4), (9.6, 7.8), (19.8, 9.0), (14.3, 10.7)], [(14.3, 10.7), (19.8, 9.0), (19.8, 11.1), (14.3, 12.8)]
    for pts, sh in ((front, 0), (side, .3), (lidf, -.05), (lids, .25), (lidt, -.18)): o.append(body(pts, red, style, flatface=sh))
    bands = [([(8.6, 11.7), (9.9, 11.9), (9.9, 20.9), (8.6, 20.7)], 0), ([(16.3, 11.6), (17.4, 11.3), (17.4, 20.3), (16.3, 20.6)], .3),
             ([(8.4, 9.9), (9.9, 10.1), (9.9, 12.2), (8.4, 12.0)], -.05), ([(16.3, 10.1), (17.5, 9.7), (17.5, 11.8), (16.3, 12.2)], .25),
             ([(6.4, 8.7), (7.5, 8.4), (17.6, 9.9), (16.5, 10.2)], -.2), ([(8.6, 10.0), (14.6, 8.2), (15.7, 8.5), (9.8, 10.2)], -.2)]
    for pts, sh in bands: o.append(body(pts, gold, style, flatface=sh, line=.12))
    for cx, rot in ((10.6, -18), (13.6, 18)): o.append(body(epts(cx, 7.9, 1.9, 1.0, rot=rot), gold, style, shiny=.5, line=.14))
    o.append(body(epts(12.1, 8.4, .7, .55), mix(gold, '#000000', .15), style, line=.12))
    for d in ('M11.8 8.8C11 9.8 10.4 10.4 9.6 10.6', 'M12.4 8.8C13 9.9 13.8 10.3 14.6 10.4'):
        o.append(stroke(d, mix(gold, '#000000', .2), .45) if style == 'photo' else ink(d, .3, .9))
    return ''.join(o)

# ---------------------------------------------------------------- BALLOONS: three glossy balloons, knots and strings tied together
def balloons(style):
    o = []
    strings = ['M8.9 12.6C9.6 15 11.6 17 12 21.3', 'M15.2 13.2C14.4 15.6 12.4 17.4 12 21.3', 'M12.3 9.3C12.6 13 11.6 17.4 12 21.3']
    for d in strings: o.append(stroke(d, '#8a8a8a', .07) if style == 'photo' else ink(d, .07, .8))
    for cx, cy, rx, ry, col in ((12.3, 5.3, 3.0, 3.6, '#f2b400'), (8.9, 8.6, 3.1, 3.8, '#e0263f'), (15.2, 9.2, 3.0, 3.7, '#2b7fe0')):
        pts = epts(cx, cy, rx, ry, egg=.08); o.append(body(pts, col, style, shiny=1, line=.18))
        k = [(cx - .35, cy + ry * 1.07 + .35), (cx + .35, cy + ry * 1.07 + .35), (cx, cy + ry * 1.04)]
        o.append(fill(poly(k), mix(col, '#000000', .2)) if style == 'photo' else fill(poly(k), mix(col, '#fbf6ec', .6)) + ink(poly(k), .1))
        if style == 'photo': o.append(ell(cx + rx * .35, cy + ry * .45, rx * .35, ry * .2, '#ffffff', .12, -30))
    o.append(stroke('M11.4 20.6C11.8 21.1 12.2 21.1 12.6 20.6M11.5 21.6C11.8 21.3 12.2 21.3 12.5 21.6', '#c0392b' if style == 'photo' else INK, .12))
    return ''.join(o)

# ---------------------------------------------------------------- SNOWMAN: three snowballs, scarf, top hat, carrot nose, twig arms
def snowman(style):
    o = [shadow(12, 22, 7, .7, style)]; snow = '#eef3fa'
    if style == 'photo': o.append(fill('M2 22.6C4 20.6 8 20.2 12 20.2C16 20.2 20 20.6 22 22.6Z', '#dfe8f3'))
    for d in ('M8.8 11.8L5.2 9.4M6.4 10.2L5.9 8.9M6.4 10.2L5 10.5', 'M15.2 11.8L18.8 9.2M17.6 10L18.1 8.7M17.6 10L19 10.2'):
        o.append(stroke(d, '#5a3a1e', .2) if style == 'photo' else ink(d, .18))
    for cy, r in ((17.5, 4.4), (11.8, 3.3), (7.3, 2.5)): o.append(body(epts(12, cy, r, r * .96), snow, style, line=.18) if style == 'drawing' else
        fill(smooth(epts(12, cy, r, r * .96)), '#b8c6da') + fill(smooth(scaled(epts(12, cy, r, r * .96), .92, (-.18 * r * .4, -.22 * r * .4))), snow) + ell(12 - r * .3, cy - r * .35, r * .35, r * .25, '#ffffff', .8, -30))
    scarf = [(9.4, 9.3), (14.6, 9.5), (14.5, 10.6), (9.5, 10.5)]
    o.append(body(scarf, '#c62828', style, line=.14)); o.append(body([(13.2, 10.2), (14.6, 10.3), (14.9, 13.4), (13.6, 13.6)], '#b71c1c', style, line=.14))
    o.append(body([(9.4, 4.9), (14.6, 4.9), (14.6, 5.5), (9.4, 5.5)], '#222222', style, flatface=.1, line=.14))
    o.append(body([(10.5, 1.8), (13.5, 1.8), (13.6, 5.0), (10.4, 5.0)], '#2a2a2a', style, flatface=0, line=.14))
    o.append(body([(10.4, 4.1), (13.6, 4.1), (13.6, 4.7), (10.4, 4.7)], '#c62828', style, flatface=0, line=.1))
    for x, y, r in ((11.1, 6.8, .26), (12.9, 6.8, .26), (10.8, 8.3, .15), (11.4, 8.65, .15), (12, 8.8, .15), (12.6, 8.65, .15), (13.2, 8.3, .15), (12, 11.4, .3), (12, 12.8, .3), (12, 15.6, .34), (12, 17.2, .34)):
        o.append(ell(x, y, r, r, '#1b1b1b' if style == 'photo' else INK))
        if style == 'photo': o.append(ell(x - r * .3, y - r * .35, r * .3, r * .3, '#ffffff', .6))
    o.append(body([(12.1, 7.4), (15.2, 7.95), (12.1, 8.2)], '#f07a14', style, line=.12))
    return ''.join(o)

# ---------------------------------------------------------------- DOG PAW PRINT: soft leather pads in a big fluffy coat
def paw(style):
    rnd = random.Random(9); o = []; fur, pad = '#c99a62', '#3d2b2b'
    main = [(12, 12.3), (14.6, 13.0), (16.0, 15.3), (15.4, 17.6), (13.6, 18.3), (12, 17.6), (10.4, 18.3), (8.6, 17.6), (8.0, 15.3), (9.4, 13.0)]
    toes = [epts(7.6, 10.6, 1.45, 1.85, 28, rot=-25), epts(10.4, 7.9, 1.5, 1.95, 28, rot=-8), epts(13.6, 7.9, 1.5, 1.95, 28, rot=8), epts(16.4, 10.6, 1.45, 1.85, 28, rot=25)]
    pads = [main] + toes
    for layer, (L0, L1, ws, ops) in enumerate(((1.0, 1.9, .2, .55), (.6, 1.3, .14, .75))):   # the fluffy coat: strokes out from every pad edge
        for pts in pads:
            c = centre(pts); n = len(pts)
            for i in range(n * 2):
                p, q = pts[i // 2 % n], pts[(i // 2 + 1) % n]; t = (i % 2) / 2; x, y = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t
                dx, dy = x - c[0], y - c[1]; m = math.hypot(dx, dy) or 1; L = rnd.uniform(L0, L1); bend = rnd.uniform(-.35, .35)
                d = f'M{P(x, y)}q{P(dx / m * L * .5 - dy / m * bend, dy / m * L * .5 + dx / m * bend, dx / m * L, dy / m * L)}'
                if style == 'photo': o.append(stroke(d, rnd.choice([fur, mix(fur, '#ffffff', .3), mix(fur, '#000000', .25)]), ws, ops))
                elif layer: o.append(ink(d, .07, .6))
    for pts in pads: o.append(body(pts, pad, style, shiny=.6, line=.2) if style == 'photo' else body(pts, '#9a8578', style, line=.2))
    return ''.join(o)

# ---------------------------------------------------------------- CREDIT CARD: a plain bank card, chip, tap symbol, embossed numbers (no brand marks)
def card(style):
    o = []; base = '#1f3f8a'
    rr = 'M3.9 6.6H20.1A1.4 1.4 0 0 1 21.5 8V17.6A1.4 1.4 0 0 1 20.1 19H3.9A1.4 1.4 0 0 1 2.5 17.6V8A1.4 1.4 0 0 1 3.9 6.6Z'
    if style == 'photo':
        o.append(f'<path d="{rr}" fill="#000000" fill-opacity=".18" transform="translate(.35 .45)"/>'); o.append(fill(rr, base))
        o.append(fill('M2.5 15.5L21.5 9.4V8A1.4 1.4 0 0 0 20.1 6.6H13.8L2.5 12.2Z', '#3b63c4', .55)); o.append(fill('M2.5 12.2L13.8 6.6H9.4L2.5 10Z', '#ffffff', .1))
        o.append(f'<path d="{rr}" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width=".1"/>')
        o.append('<rect x="4.6" y="9.6" width="3.1" height="2.4" rx=".45" fill="#d9b44a"/><path d="M4.6 10.8H7.7M5.6 9.6V12M6.7 9.6V12M5.6 10.4H6.7M5.6 11.2H6.7" stroke="#8a6a1e" stroke-width=".09" fill="none"/><rect x="4.6" y="9.6" width="3.1" height="1" rx=".45" fill="#ffffff" fill-opacity=".3"/>')
        for i, r in enumerate((.5, .85, 1.2)): o.append(stroke(f'M{P(9.2 + r * .55, 10.8 - r)}a{P(r, r)} 0 0 1 0 {P(r * 2)}', '#e8eefc', .14, .9))
        for g in range(4):
            for j in range(4): o.append(f'<rect x="{f(4.6 + g * 3.9 + j * .82)}" y="13.7" width=".6" height=".85" rx=".1" fill="#e8eefc"/><rect x="{f(4.6 + g * 3.9 + j * .82)}" y="14.45" width=".6" height=".12" fill="#000000" fill-opacity=".35"/>')
        o.append('<rect x="4.6" y="16.5" width="6.4" height=".55" rx=".2" fill="#e8eefc" fill-opacity=".85"/><rect x="15.8" y="16.4" width="3.2" height=".55" rx=".2" fill="#e8eefc" fill-opacity=".7"/>')
        o.append(ell(18.4, 9.6, 1.25, .8, '#cfd8ef', .55)); o.append(ell(18.1, 9.4, .5, .3, '#ffffff', .6))
    else:
        o.append(fill(rr, '#dfe6f5')); o.append(hatch([(2.6, 15.4), (21.4, 9.3), (21.4, 18.9), (2.6, 18.9)], side=-1, gap=.5)); o.append(ink(rr, .2))
        o.append('<rect x="4.6" y="9.6" width="3.1" height="2.4" rx=".45" fill="#f3e2a6"/>' + ink('M4.6 10.8H7.7M5.6 9.6V12M6.7 9.6V12M5.05 9.6H7.25A.45 .45 0 0 1 7.7 10.05V11.55A.45 .45 0 0 1 7.25 12H5.05A.45 .45 0 0 1 4.6 11.55V10.05A.45 .45 0 0 1 5.05 9.6Z', .1))
        for r in (.5, .85, 1.2): o.append(ink(f'M{P(9.2 + r * .55, 10.8 - r)}a{P(r, r)} 0 0 1 0 {P(r * 2)}', .12))
        for g in range(4):
            for j in range(4): o.append(ink(f'M{P(4.7 + g * 3.9 + j * .82, 13.8)}h.4v.7h-.4z', .08))
        o.append(ink('M4.6 16.8H11M15.8 16.7H19', .14, .8)); o.append(ink('M17.15 9.6a1.25 .8 0 1 0 2.5 0a1.25 .8 0 1 0 -2.5 0', .1))
    return ''.join(o)


# ---------------------------------------------------------------- HANDS: drawn as hands (proper fingers, nails, creases), photo + drawing
SKIN, SKIN2, SLEEVE, SLEEVE2 = '#e8b08a', '#b9794f', '#3f6db5', '#5d6068'
def capsule(x1, y1, x2, y2, w, n=10):
    a = math.atan2(y2 - y1, x2 - x1); r = w / 2; pts = []
    for i in range(n + 1): t = a - math.pi / 2 + math.pi * i / n; pts.append((x2 + math.cos(t) * r, y2 + math.sin(t) * r))
    for i in range(n + 1): t = a + math.pi / 2 + math.pi * i / n; pts.append((x1 + math.cos(t) * r, y1 + math.sin(t) * r))
    return pts
def rrect(x, y, w, h, r, n=4):
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts
def crease(d, style, col=SKIN, w=.1, op=.8):
    return stroke(d, mix(col, '#000000', .45), w, op) if style == 'photo' else ink(d, w * .9, op)
def nail(cx, cy, rx, ry, style, rot=0):
    return (ell(cx, cy, rx, ry, '#f4cdb9', 1, rot) + ell(cx - rx * .25, cy - ry * .3, rx * .45, ry * .3, '#ffffff', .55, rot)) if style == 'photo' else \
        ell(cx, cy, rx, ry, '#fbf6ec', 1, rot) + ink(f'M{P(cx - rx, cy)}a{P(rx, ry)} 0 1 0 {P(rx * 2, 0)}a{P(rx, ry)} 0 1 0 {P(-rx * 2, 0)}', .08)
def sleeve(pts, col, style): return body(pts, col, style, line=.18)

def thumbsup(style):
    o = [shadow(12, 23.2, 5.5, .5, style), sleeve([(6.6, 18.4), (15.6, 18.4), (16, 23.3), (6.2, 23.3)], SLEEVE, style), sleeve([(6.4, 18.2), (15.8, 18.2), (15.9, 19.6), (6.3, 19.6)], mix(SLEEVE, '#ffffff', .25), style)]
    o.append(body([(7.2, 11.2), (9.2, 10.4), (12.5, 10.2), (15.4, 10.8), (16.6, 12.4), (16.6, 15.8), (15.8, 18.2), (13.8, 19), (9.5, 19), (7.4, 18), (6.6, 15.4)], SKIN, style))
    for yc, rx, cx in ((11.9, 2.6, 15.0), (13.85, 2.55, 15.1), (15.8, 2.4, 14.95), (17.6, 2.05, 14.6)):
        o.append(body(epts(cx, yc, rx, 1.0), SKIN, style, line=.16))
        o.append(nail(cx + rx - .75, yc + .05, .45, .55, style))
    o.append(body([(7.9, 11.6), (7.7, 8.2), (8.1, 5.1), (9.1, 3.5), (10.5, 3.4), (11.3, 4.6), (11.4, 8.3), (11.8, 11.2)], SKIN, style))
    o.append(nail(10.25, 4.75, .8, 1.05, style))
    o.append(crease('M8.3 8.2Q9.6 8.8 11 8.1', style)); o.append(crease('M8.4 12.6Q9.8 13.4 11.6 12.3', style, w=.08, op=.6))
    return ''.join(o)

def openpalm(style):
    o = [shadow(12, 23.2, 5, .5, style), sleeve([(8.1, 19.4), (15.9, 19.4), (16.3, 23.3), (7.7, 23.3)], SLEEVE, style), sleeve([(7.9, 19.1), (16.1, 19.1), (16.2, 20.4), (7.8, 20.4)], mix(SLEEVE, '#ffffff', .25), style)]
    fingers = [((9.3, 11.6), (8.5, 4.6), 2.05), ((11.6, 11.2), (11.5, 3.4), 2.2), ((13.9, 11.4), (14.5, 4.0), 2.1), ((15.8, 12.4), (17.2, 6.6), 1.8)]
    for (a, b, w) in fingers:
        o.append(body(capsule(*a, *b, w), SKIN, style, line=.17))
        for t in (.36, .62):   # finger joints
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; ang = math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi / 2; dx, dy = math.cos(ang) * w * .32, math.sin(ang) * w * .32
            o.append(crease(f'M{P(x - dx, y - dy)}L{P(x + dx, y + dy)}', style, w=.08, op=.6))
    o.append(body(capsule(9, 16.4, 4.6, 11.8, 2.4), SKIN, style, line=.17)); o.append(crease('M6.4 13Q6.9 14 6 14.4', style, w=.08, op=.6))
    o.append(body([(7.8, 12.4), (9.2, 10.6), (12, 10.2), (15.2, 10.6), (16.8, 12.1), (16.6, 16), (15.3, 18.8), (12, 19.9), (9, 19.1), (7.7, 16.4)], SKIN, style))
    o.append(crease('M10.2 12.8C9 15.2 9.5 17.6 11 18.9', style, w=.11)); o.append(crease('M9.4 13.2C11.6 12.5 14 12.6 16.3 13.6', style, w=.1)); o.append(crease('M10 15C12 14.3 14.2 14.6 15.6 15.6', style, w=.09, op=.6))
    return ''.join(o)

def fistbump(style):
    o = []
    for a in range(-150, 160, 38):   # the bump: impact lines round the fist
        r1, r2_ = 9.2, 11.2; t = math.radians(a - 90)
        o.append(stroke(f'M{P(12 + math.cos(t) * r1, 11.6 + math.sin(t) * r1 * .92)}L{P(12 + math.cos(t) * r2_, 11.6 + math.sin(t) * r2_ * .92)}', '#f2b400', .35) if style == 'photo' else ink(f'M{P(12 + math.cos(t) * r1, 11.6 + math.sin(t) * r1 * .92)}L{P(12 + math.cos(t) * r2_, 11.6 + math.sin(t) * r2_ * .92)}', .14, .8))
    o.append(sleeve(epts(12, 20.6, 4.4, 2.5), SLEEVE, style)); o.append(body(epts(12, 18.8, 3.5, 2.1), mix(SKIN, '#000000', .1), style))
    o.append(body([(5.6, 9.2), (7.8, 6.8), (12, 6.1), (16.1, 6.6), (18.6, 8.8), (19, 12.8), (18, 16.3), (15, 18.2), (9, 18.2), (6.2, 16.4), (5.2, 12.8)], SKIN, style))
    for cx in (7.75, 10.65, 13.55, 16.35):   # the four middle finger bones facing you, knuckles on top
        o.append(body(epts(cx, 7.9, 1.25, .75), mix(SKIN, '#ffffff', .12), style, line=.12))
        o.append(body(rrect(cx - 1.4, 8.6, 2.8, 5.6, 1.15), SKIN, style, line=.15))
        o.append(crease(f'M{P(cx - .8, 10.9)}Q{P(cx, 11.3, cx + .8, 10.9)}', style, w=.08, op=.55))
    o.append(body(capsule(6.4, 15.6, 13.6, 14.4, 2.5), SKIN, style, line=.16))   # the thumb across the front
    o.append(nail(12.9, 14.45, .85, .8, style, -8)); o.append(crease('M9.6 14.4Q9.8 15.3 9.5 16.2', style, w=.08, op=.6))
    return ''.join(o)

def handshake(style):
    o = [shadow(12, 21.6, 9, .6, style)]
    o.append(sleeve([(0.6, 10.8), (5.8, 11.4), (5.8, 17.6), (0.6, 18.1)], SLEEVE, style)); o.append(sleeve([(4.8, 11.2), (6.2, 11.3), (6.2, 17.7), (4.8, 17.8)], mix(SLEEVE, '#ffffff', .3), style))
    o.append(sleeve([(18.2, 10.1), (23.4, 9.6), (23.4, 16.6), (18.2, 16.2)], SLEEVE2, style)); o.append(sleeve([(17.6, 10.2), (19, 10.1), (19, 16.3), (17.6, 16.2)], mix(SLEEVE2, '#ffffff', .3), style))
    o.append(body([(5.6, 11.8), (9.2, 11.6), (13.6, 12.4), (16.6, 13.6), (16.9, 15.3), (14, 16.8), (9, 17.2), (5.6, 17)], SKIN, style))   # left hand, palm in
    o.append(body([(18.6, 10.6), (15, 9.3), (10.6, 9.5), (7.6, 10.7), (7.2, 12.6), (9.4, 14), (14, 14.4), (18.6, 15.8)], SKIN2, style))   # right hand, back to you
    for x, y in ((8.4, 16.5), (10.1, 16.9), (11.8, 17.0)):   # its fingers wrapping under the other hand
        o.append(body(epts(x, y, .95, .72), SKIN2, style, line=.13))
    o.append(crease('M9.4 10.3C9.1 11.5 9.3 12.6 9.9 13.7', style, SKIN2, .1)); o.append(crease('M11.4 10C11.2 11.3 11.4 12.5 11.9 13.8', style, SKIN2, .08, .6))
    for x in (12.6, 14.4, 16.2): o.append(ell(x, 10.1 + (x - 12.6) * .05, .55, .3, '#ffffff', .3) if style == 'photo' else '')
    o.append(body(capsule(7.2, 11.4, 13.8, 10.0, 1.95), SKIN, style, line=.16))   # left thumb over the top
    o.append(nail(13.25, 10.1, .7, .55, style, -12)); o.append(crease('M10.2 10.7Q10.5 11.4 10.3 12', style, w=.08, op=.6))
    return ''.join(o)

# ---------------------------------------------------------------- CAT PAW PRINT and a PAW TRAIL (prints walking across)
def catpaw(style):
    rnd = random.Random(4); o = []; pad = '#4a3434'
    shapes = [[(12, 11.2), (14.6, 12.2), (16.4, 14.6), (16, 17.4), (14.2, 18.4), (12, 17.6), (9.8, 18.4), (8, 17.4), (7.6, 14.6), (9.4, 12.2)],
              epts(7.2, 9.6, 1.55, 2.0, rot=-20), epts(10.3, 6.9, 1.6, 2.1, rot=-6), epts(13.7, 6.9, 1.6, 2.1, rot=6), epts(16.8, 9.6, 1.55, 2.0, rot=20)]
    if style == 'photo':
        for pts in shapes:
            c = centre(pts)
            for i in range(0, len(pts), 1):
                x, y = pts[i]; dx, dy = x - c[0], y - c[1]; m = math.hypot(dx, dy) or 1; L = rnd.uniform(.3, .7)
                o.append(stroke(f'M{P(x, y)}l{P(dx / m * L, dy / m * L)}', rnd.choice(['#b9b2a8', '#9a938a', '#d8d2c8']), .12, .6))
    for pts in shapes: o.append(body(pts, pad if style == 'photo' else '#a08a86', style, shiny=.5))
    return ''.join(o)

def print_pads(style):   # a lean dog print (pads only, shaded) for trails: no fur strokes, so four of them stay small
    main = [(12, 12.3), (14.6, 13.0), (16.0, 15.3), (15.4, 17.6), (13.6, 18.3), (12, 17.6), (10.4, 18.3), (8.6, 17.6), (8.0, 15.3), (9.4, 13.0)]
    toes = [epts(7.6, 10.6, 1.45, 1.85, 16, rot=-25), epts(10.4, 7.9, 1.5, 1.95, 16, rot=-8), epts(13.6, 7.9, 1.5, 1.95, 16, rot=8), epts(16.4, 10.6, 1.45, 1.85, 16, rot=25)]
    return ''.join(body(p, '#3d2b2b' if style == 'photo' else '#9a8578', style, shiny=.6, line=.5) for p in [main] + toes)

def pawtrail(style):
    o = []
    for i, (x, y, rot, s) in enumerate(((5, 19.5, 28, .34), (10.2, 14.8, 38, .34), (14.6, 11.2, 30, .34), (19.6, 6.2, 40, .34))):
        dx = (-1.2 if i % 2 else 1.2)
        o.append(f'<g transform="translate({f(x + dx)} {f(y)}) rotate({rot}) scale({s}) translate(-12 -14)">{print_pads(style)}</g>')
    return ''.join(o)

SUBJECTS = [('thumbsup', 'Thumbs up', 'Hands', thumbsup), ('openpalm', 'Open hand', 'Hands', openpalm), ('fistbump', 'Fist bump (face on)', 'Hands', fistbump),
            ('handshake', 'Handshake', 'Hands', handshake), ('catpaw', 'Cat paw print', 'Animals', catpaw), ('pawtrail', 'Paw trail', 'Animals', pawtrail)] + [
    ('groundhog', 'Groundhog', 'Animals', groundhog), ('partypopper', 'Party popper', 'Party', popper), ('jackolantern', 'Jack-o’-lantern', 'Halloween', jack),
            ('cupcake', 'Cupcake', 'Party', cupcake), ('giftbox', 'Gift box', 'Party', giftbox), ('balloons', 'Balloons', 'Party', balloons),
            ('snowman', 'Snowman', 'Winter', snowman), ('dogpaw', 'Dog paw print (fluffy)', 'Animals', paw), ('creditcard', 'Credit card', 'Office & money', card)]
REBUILT = [['groundhog', 'ar-groundhog'], ['partypopper', 'ar-partypopper'], ['cupcake', 'ar-cupcake'], ['snowman', 'ar-snowman'], ['paw', 'ar-dogpaw'], ['creditcard', 'ar-creditcard'], ['handshake', 'ar-handshake']]
ITEMS = [(f'ar-{k}-{st}', f'{l} (artist, {st})', f'Artist drawings: {c}', fn(st)) for k, l, c, fn in SUBJECTS for st in ('photo', 'drawing')]

def main(out):
    js = ['// Artist\u2019s drawings: picture masters drawn as art (photo: tonal layers, fur/foil, light and shadow; drawing: sepia ink, wash, hatching).',
          '// Made by qa/artist-draw.py (edit there and run it again). Same rules as border_icons.js: 24 x 24; LAB_ICONS[key] = [label, category, svg]; class "k" keeps ink lines ink.',
          '(function () {', '  const I = window.LAB_ICONS || (window.LAB_ICONS = {});', '  [']
    for k, l, c, s in ITEMS: js.append(f"    ['{k}', '{l}', '{c}', '{s}'],")
    js += ['  ].forEach(([k, l, c, s]) => { I[k] = [l, c, s]; });',
           '  // rebuilt masters: the weak originals give way to these (the old drawing stays as "<name> (classic)"); ink modes use the -drawing version',
           '  const REB = window.ABD_REBUILT || (window.ABD_REBUILT = {});',
           f"  {json.dumps(REBUILT)}.forEach(([orig, ar]) => {{ const o = I[orig], n = I[ar + '-photo']; if (!o || !n) return; if (!I[orig + '-classic']) I[orig + '-classic'] = [o[0] + ' (classic)', o[1], o[2]]; I[orig] = [o[0], o[1], n[2]]; REB[orig] = ar; }});",
           '  window.LAB_ICONS = I;', '})();', '']
    open(out, 'w', encoding='utf-8').write('\n'.join(js)); print(len(ITEMS), 'pictures,', sum(len(s) for *_, s in ITEMS), 'bytes')

if __name__ == '__main__':
    main(sys.argv[1])

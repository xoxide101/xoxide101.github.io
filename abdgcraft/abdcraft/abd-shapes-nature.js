/* ABDCraft shape plugins, set 1: flower, leafy tree (fractal), Christmas tree, snowflake, snow crystal (grown), wreath.
   Each shape = base(o, x): the construction geometry (hidden; all randomness comes from the Mix seed, so the same
   settings always give the same picture) + parts: layers drawn bottom → top, each on/off with its own colour.
   x: o (slider values) · r() seeded random · j(k) = random ± k scaled by Randomness · geo (what base made)
      F(d, c) filled shape · L(d, c, lw) line · L2/F2 details on top (white in one ink) · D(x, y, r, c) dot · shine(d)
      colOf(part) · mode ('colour' | 'bw' | 'one') · w (line weight) · uid (unique id for clips) */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2, P, poly, circ, starPts, hollyLeaf, dk } = ABD_geo.lib;
  const RAD = Math.PI / 180;
  const pol = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const at = (x, y, a, s) => `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(a)})">${s}</g>`;
  const ngon = (cx, cy, r, n, a0 = -Math.PI / 2) => poly(Array.from({ length: n }, (_, i) => pol(cx, cy, r, a0 + i * 2 * Math.PI / n)), true);
  const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
  const ell = (cx, cy, rx, ry) => `M${P(cx - rx, cy)}a${r2(rx)} ${r2(ry)} 0 1 0 ${r2(2 * rx)} 0a${r2(rx)} ${r2(ry)} 0 1 0 ${r2(-2 * rx)} 0Z`;
  const leafD = (Lg, W) => `M0 0Q${r2(Lg * 0.45)} ${r2(-W)} ${r2(Lg)} 0Q${r2(Lg * 0.45)} ${r2(W)} 0 0Z`;
  const quad = (a, c, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  // a band along a centre line, tapering from width w0 to w1
  function ribbon(pts, w0, w1) { const A = [], B = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, hw = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2;
      A.push([p[0] - dy / n * hw, p[1] + dx / n * hw]); B.push([p[0] + dy / n * hw, p[1] - dx / n * hw]); }); return poly([...A, ...B.reverse()], true); }
  // a leafy clump: sharp tips joined by curved scoops (the jagged foliage look)
  function clump(cx, cy, R, n, jag, r) { const tips = Array.from({ length: n }, (_, k) => { const a = (k + r() * 0.4) * 2 * Math.PI / n; return pol(cx, cy, R * (0.85 + 0.3 * r()), a); });
    let d = `M${P(tips[0][0], tips[0][1])}`; for (let k = 0; k < n; k++) { const a = tips[k], b = tips[(k + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ci = [cx + (m[0] - cx) * (1 - jag), cy + (m[1] - cy) * (1 - jag)];
      d += `Q${P(ci[0], ci[1])} ${P(b[0], b[1])}`; } return d + 'Z'; }
  const bow = (x, cx, cy, s, c) => x.F(`M${P(cx, cy)}C${P(cx - s * 1.1, cy - s * 0.9)} ${P(cx - s * 1.6, cy + s * 0.1)} ${P(cx - s * 1.1, cy + s * 0.45)}C${P(cx - s * 0.7, cy + s * 0.75)} ${P(cx - s * 0.25, cy + s * 0.25)} ${P(cx, cy)}Z`, c)
    + x.F(`M${P(cx, cy)}C${P(cx + s * 1.1, cy - s * 0.9)} ${P(cx + s * 1.6, cy + s * 0.1)} ${P(cx + s * 1.1, cy + s * 0.45)}C${P(cx + s * 0.7, cy + s * 0.75)} ${P(cx + s * 0.25, cy + s * 0.25)} ${P(cx, cy)}Z`, c)
    + x.F(poly([[cx - s * 0.1, cy], [cx - s * 0.6, cy + s * 1.5], [cx - s * 0.3, cy + s * 1.35], [cx - s * 0.15, cy + s * 1.6]], true), c) + x.F(poly([[cx + s * 0.1, cy], [cx + s * 0.6, cy + s * 1.5], [cx + s * 0.3, cy + s * 1.35], [cx + s * 0.15, cy + s * 1.6]], true), c) + x.D(cx, cy, s * 0.28, c);
  const list = (c) => [].concat(c);

  // garden colourways for the flower: [name, outer petals, inner petals, centre, seeds]
  const FCOL = [['pink', '#e8457a', '#f7a8c4', '#f2b705', '#7a4a10'], ['red', '#d32f2f', '#ff8a80', '#ffd54f', '#5d2a0a'], ['yellow', '#fbc02d', '#fff59d', '#e65100', '#4e2a00'],
    ['purple', '#7e57c2', '#d1c4e9', '#ffeb3b', '#5d3a00'], ['blue', '#3f7be0', '#a9c7ff', '#fff176', '#3e2723'], ['white', '#fafafa', '#eeeeee', '#fbc02d', '#8d5a00'],
    ['orange', '#fb8c00', '#ffcc80', '#6d4c41', '#2e1806'], ['lilac', '#c39bd3', '#f3e5f5', '#f9a825', '#6d4c41'], ['coral', '#ff7061', '#ffc1b8', '#ffe082', '#7a4a10']];
  // leaf outlines along +x, length Lg, half-width W: 1 plain, 2 toothed, 3 long, 4 round, 5 lobed
  function leafShape(k, Lg, W) { if (k >= 6 && ABD_geo.leafKit) return ABD_geo.leafKit.sprig(k - 5, Lg);   // 6–9: small compound leaves from the Leaf maker (pinnate, fern, feathery, trifoliate)
    if (k === 3) return leafD(Lg * 1.1, W * 0.55); if (k === 4) return `M0 0C${P(Lg * 0.05, -W * 1.7)} ${P(Lg, -W * 1.5)} ${P(Lg, 0)}C${P(Lg, W * 1.5)} ${P(Lg * 0.05, W * 1.7)} 0 0Z`;
    if (k === 2 || k === 5) { const A = [], B = [], n = k === 2 ? 14 : 40; for (let i = 0; i <= n; i++) { const t = i / n, base = W * 1.05 * Math.pow(Math.sin(Math.PI * Math.min(t, 0.999)), 0.8),
        hw = k === 2 ? base * (i % 2 ? 0.8 : 1.08) : base * (0.7 + 0.35 * Math.abs(Math.cos(t * Math.PI * 3.5))); A.push([Lg * t, -hw]); B.push([Lg * t, hw]); } return poly([...A, ...B.reverse()], true); }
    return leafD(Lg, W); }

  // ================================================================ FLOWER: stem → leaves → outer petals → petal lines → inner petals → centre → seeds
  function petalD(shape, Lg, W) {
    if (shape === 4) { const A = [], B = []; for (let i = 0; i <= 28; i++) { const t = i / 28, hw = W * Math.pow(Math.sin(Math.PI * t), 0.7) * (1 + 0.14 * Math.sin(t * Math.PI * 9)); A.push([Lg * t, -hw]); B.push([Lg * t, hw]); } return poly([...A, ...B.reverse()], true); }
    if (shape === 1) return `M0 0C${P(Lg * 0.3, -W * 1.2)} ${P(Lg * 0.75, -W * 0.7)} ${P(Lg, 0)}C${P(Lg * 0.75, W * 0.7)} ${P(Lg * 0.3, W * 1.2)} 0 0Z`;
    if (shape === 2) return `M0 0C${P(Lg * 0.15, -W * 1.2)} ${P(Lg * 1.02, -W * 1.3)} ${P(Lg * 0.97, -W * 0.28)}Q${P(Lg * 0.84, 0)} ${P(Lg * 0.97, W * 0.28)}C${P(Lg * 1.02, W * 1.3)} ${P(Lg * 0.15, W * 1.2)} 0 0Z`;
    return `M0 0C${P(Lg * 0.1, -W * 1.1)} ${P(Lg * 0.95, -W * 1.15)} ${P(Lg, 0)}C${P(Lg * 0.95, W * 1.15)} ${P(Lg * 0.1, W * 1.1)} 0 0Z`;
  }
  ABD_geo.addShape('flower', { l: 'Flower', tip: 'Stacked from the stem up: stem, leaves, outer petals, inner petals, centre and seeds', mainPart: 'outer',
    pal: { stem: '#3f8f3a', leaves: '#4caf50', outer: '#e8457a', veins: '#b8325f', inner: '#f7a8c4', core: '#f2b705', seeds: '#7a4a10' },
    s: [['petals', 'Petals', 3, 8, 18, 'Petals in each ring', 1], ['shape', 'Petal shape', 0, 0, 4, 'Round, pointed, heart (notched), thin (daisy), frilled', 1], ['size', 'Flower size', 30, 52, 72, 'How big the flower head is'],
      ['wide', 'Petal width', 20, 60, 100, 'How wide the petals are'], ['inner', 'Inner ring', 0, 60, 90, 'Inner petals, in % of the outer (0 = none)'], ['core', 'Centre', 0, 14, 30, 'The centre’s size'],
      ['seeds', 'Seeds', 0, 24, 80, 'Seeds in the centre (a sunflower spiral)', 1], ['turn', 'Turn', -45, 0, 45, 'Turn the petals'], ['stem', 'Stem', 0, 1, 1, 'A stem (0: just the flower head)', 1],
      ['bend', 'Stem bend', -40, 12, 40, 'How much the stem curves'], ['leaves', 'Leaves', 0, 2, 6, 'Leaves on the stem', 1], ['golden', 'Golden growth', 0, 100, 100, 'How the leaves grow up the stem: 100 = like a real plant, each leaf 137.5° (the golden angle) round the stem from the one below, the gaps shorter by the golden ratio going up and the leaves smaller; 0 = even pairs'], ['leaf', 'Leaf size', 20, 34, 50, 'How long the leaves are'],
      ['hue', 'Colours', 0, 0, FCOL.length, '0 = by the seed; 1–' + FCOL.length + ': ' + FCOL.map((c) => c[0]).join(', '), 1], ['lshape', 'Leaf shape', 0, 0, 9, '0 = by the seed (1–5); 1 plain, 2 toothed, 3 long, 4 round, 5 lobed, 6 pinnate (rose-like), 7 fern, 8 feathery (cosmos-like), 9 trifoliate (clover-like)', 1],
      ['vary', 'Variety', 0, 60, 100, 'How far the seed may change the petal shape and count, inner ring, leaves and stem bend (only the sliders you left at 0)']],
    base(o0, x) { const V = (o0.vary || 0) / 100, p0 = x.pos || {}, cw = FCOL[Math.min(FCOL.length, o0.hue || 1 + Math.floor(x.rs() * FCOL.length)) - 1];
      x.note('colours', cw[0], o0.hue ? 'slider' : 'slider 0 → by the seed: 1 + ⌊r × ' + FCOL.length + '⌋');
      const o = { ...o0 }; if (!p0.shape && V) { o.shape = Math.floor(x.rs() * 5); x.note('shape', o.shape, 'slider 0 → by the seed: ⌊r × 5⌋ (round, pointed, heart, thin, frilled)'); }
      const nv = (k, add, int, lo, hi) => { if (p0[k] || !V) return; const r = x.rs(); o[k] = Math.max(lo, Math.min(hi, (int ? Math.round : (q) => q)(o0[k] + (2 * r - 1) * add * V))); x.note(k, o[k], o0[k] + ' + (2r − 1) × ' + add + ' × ' + V + ', r = ' + r.toFixed(4)); };
      nv('petals', 5, 1, 3, 18); nv('inner', 40, 0, 0, 90); nv('leaves', 2.5, 1, 0, 6); nv('bend', 25, 0, -40, 40); nv('wide', 25, 0, 20, 100); nv('core', 6, 0, 0, 30);
      o.lshape = o0.lshape || 1 + Math.floor(x.rs() * 5); x.note('leaf shape', o.lshape, o0.lshape ? 'slider' : 'slider 0 → by the seed: 1 + ⌊r × 5⌋'); x.o = o;
      const st = o.stem >= 1, R = o.size * (st ? 0.85 : 1.3), hx = st ? 100 + o.bend * 0.4 : 100, hy = st ? 74 : 100, k = R / 44, wf = o.shape === 3 ? 0.32 : 1;
      const ring = (len, off) => Array.from({ length: o.petals }, (_, i) => { const ln = len * (1 + x.j(0.18)); return { a: -90 + o.turn + off + i * 360 / o.petals + x.j(360 / o.petals * 0.25), len: ln, wd: ln * o.wide / 100 * 0.5 * wf * (1 + x.j(0.15)) }; });
      return { pal: { outer: cw[1], veins: dk(cw[1]), inner: cw[2], core: cw[3], seeds: cw[4] }, st, R, hx, hy, k, stem: st ? quad([100, 195], [100 + o.bend * 1.2, 140], [hx, hy]) : [], outer: ring(R, 0), inner: o.inner > 1 ? ring(R * o.inner / 100, 180 / o.petals) : [], cr: o.core * R / 52 }; },
    parts: [
      { id: 'stem', l: 'Stem', tip: 'The stem (the bottom layer)', draw: (x, c) => (x.geo.st ? x.F(ribbon(x.geo.stem, 8 * x.geo.k, 4.5 * x.geo.k), c) : '') },
      { id: 'leaves', l: 'Leaves', tip: 'Leaves on the stem', draw: (x, c) => { const g = x.geo, o = x.o; if (!g.st) return ''; let s = '';
        // golden growth: gaps between leaves shrink by 1/φ going up, each leaf turns 137.5° round the stem (seen from the side: which side it
        // shows on and how long it looks), upper leaves smaller. The stem runs from the ground (0) up to the flower (1): leaf 0 is the lowest
        const G = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100)), PHI = 1.6180339887, GA = 137.50776 * Math.PI / 180, n = o.leaves;
        const gap = Array.from({ length: n }, (_, i) => Math.pow(PHI, -i)), tot = gap.reduce((a2, b2) => a2 + b2, 0); let acc = 0;
        for (let i = 0; i < n; i++) { acc += gap[i]; const tg = 0.12 + 0.6 * (acc - gap[i] / 2) / tot, te = 0.12 + 0.6 * (i + 0.5) / n, t = te + (tg - te) * G;
          const turn = Math.cos(i * GA + 0.6), sideG = turn >= 0 ? 1 : -1, side = G >= 0.5 ? sideG : (i % 2 ? 1 : -1), face = 1 - G * (1 - (0.55 + 0.45 * Math.abs(turn)));
          const p = g.stem[Math.round(t * (g.stem.length - 1))], Lg = o.leaf * g.k * 1.2 * (1 + x.j(0.2)) * face * (1 - G * 0.35 * i / Math.max(1, n - 1));
          s += at(p[0], p[1], (side > 0 ? -30 : -150) + x.j(20), x.F(leafShape(o.lshape, Lg, Lg * 0.3), c) + x.L2(`M3 0L${r2(Lg * 0.85)} 0`, dk(c), x.w * 0.5)); } return s; } },
      { id: 'outer', l: 'Outer petals', tip: 'The back ring of petals', draw: (x, c) => x.geo.outer.map((p) => at(x.geo.hx, x.geo.hy, p.a, x.F(petalD(x.o.shape, p.len, p.wd), c))).join('') },
      { id: 'veins', l: 'Petal lines', tip: 'A line down each outer petal', draw: (x, c) => x.geo.outer.map((p) => at(x.geo.hx, x.geo.hy, p.a, x.L2(`M${r2(p.len * 0.2)} 0L${r2(p.len * 0.78)} 0`, c, x.w * 0.5))).join('') },
      { id: 'inner', l: 'Inner petals', tip: 'The front ring of petals', draw: (x, c) => x.geo.inner.map((p) => at(x.geo.hx, x.geo.hy, p.a, x.F(petalD(x.o.shape, p.len, p.wd), c))).join('') },
      { id: 'core', l: 'Centre', tip: 'The centre', draw: (x, c) => { const g = x.geo; return g.cr > 0.5 ? x.D(g.hx, g.hy, g.cr, c) + x.shine(circ(g.hx - g.cr * 0.35, g.hy - g.cr * 0.35, g.cr * 0.25)) : ''; } },
      { id: 'seeds', l: 'Seeds', tip: 'Seeds in a sunflower (golden-angle) spiral', draw: (x, c) => { const g = x.geo, n = x.o.seeds; if (g.cr < 3 || !n) return ''; let s = '';
        for (let k = 0; k < n; k++) { const rr = g.cr * 0.84 * Math.sqrt((k + 0.5) / n), a = k * 2.39996; s += x.F2(circ(g.hx + rr * Math.cos(a), g.hy + rr * Math.sin(a), Math.max(0.5, g.cr * 0.075)), c); } return s; } },
    ] });

  // ================================================================ LEAFY TREE (fractal): back leaves → trunk and branches → bark → leaves → sunlit leaves
  ABD_geo.addShape('leafy', { l: 'Leafy tree (fractal)', tip: 'A trunk that splits into branches that split again; a crown of leaf clumps in three greens', mainPart: 'leaves',
    pal: { back: '#2e7d32', trunk: '#8d5a2b', bark: '#5d3a1a', leaves: '#66bb2a', light: '#a5e04a' },
    s: [['depth', 'Splits', 1, 4, 6, 'How many times the branches split (the fractal depth)', 1], ['split', 'Branches', 2, 2, 4, 'Branches at each split', 1], ['spread', 'Spread', 10, 34, 70, 'The angle between branches (34° = a quarter of the golden angle, as standard)'],
      ['ratio', 'Shrink', 50, 62, 90, 'Each branch’s length, in % of the one before (62 = the golden ratio, 1 ÷ 1.618, as standard: how many real trees branch)'], ['trunk', 'Trunk', 20, 34, 55, 'Trunk height'], ['girth', 'Girth', 5, 13, 24, 'Trunk thickness'],
      ['crown', 'Crown', 0, 1, 1, 'Leaves (0: a bare winter tree)', 1], ['leaf', 'Clump size', 30, 60, 100, 'How big the leaf clumps are'], ['jag', 'Jagged', 0, 45, 80, 'How spiky the clumps are'],
      ['lean', 'Lean', -20, 0, 20, 'Lean the tree'], ['reach', 'Reach up', 0, 22, 60, 'How much the branches turn up towards the light (rounder or wider crowns)'], ['fill', 'Fullness', 0, 60, 150, 'Extra clumps filling the crown']],
    base(o, x) { const segs = [], tips = [];
      const grow = (p, ang, len, wd, d) => { const e = [p[0] + len * Math.cos(ang * RAD), p[1] + len * Math.sin(ang * RAD)], bend = x.j(len * 0.25) + len * 0.08 * (x.r() - 0.5);
        const c = [(p[0] + e[0]) / 2 - Math.sin(ang * RAD) * bend, (p[1] + e[1]) / 2 + Math.cos(ang * RAD) * bend]; segs.push({ p, c, e, w0: wd, w1: wd * 0.68, d }); tips.push({ e, d, len });
        if (d >= o.depth) return; const n = Math.max(2, o.split + (d && x.r() < 0.3 ? 1 : 0) - (d > 1 && x.r() < 0.15 ? 1 : 0));
        for (let i = 0; i < n; i++) { const f = i / (n - 1) - 0.5; let a = ang + f * 2 * o.spread * (0.7 + 0.6 * x.r()) + x.j(o.spread * 0.6);
          a += (-90 - a) * o.reach / 100;   // branches bend back towards the light: a rounder crown
          grow(e, a, len * o.ratio / 100 * (0.7 + 0.6 * x.r()), wd * 0.68, d + 1); } };
      grow([0, 0], -90 + o.lean + (x.r() - 0.5) * 8, o.trunk, o.girth, 0);
      const R0 = o.leaf / 100 * o.trunk * 0.55, outer = tips.filter((t) => t.d >= Math.max(1, o.depth - 2)), cl = o.crown >= 1 ? outer.map((t) => ({ x: t.e[0], y: t.e[1], R: R0 * (t.d >= o.depth ? 1 : 0.8) * (0.8 + 0.4 * x.r()) })) : [];
      if (cl.length) { const mx = cl.reduce((s, c) => s + c.x, 0) / cl.length, my = cl.reduce((s, c) => s + c.y, 0) / cl.length;   // fill the crown between the tips
        for (let k = Math.round(cl.length * o.fill / 100); k > 0; k--) { const c = cl[Math.floor(x.r() * outer.length)], f = 0.25 + 0.6 * x.r(); cl.push({ x: mx + (c.x - mx) * f, y: my + (c.y - my) * f, R: R0 * (0.8 + 0.4 * x.r()) }); }
        cl.sort((a, b) => a.y - b.y); }
      // fit everything into the 200 square, standing on the ground line
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = 0; segs.forEach((s) => [s.p, s.e].forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); }));
      cl.forEach((c) => { x0 = Math.min(x0, c.x - c.R * 1.3); x1 = Math.max(x1, c.x + c.R * 1.3); y0 = Math.min(y0, c.y - c.R * 1.3); });
      const k = Math.min(184 / (x1 - x0), 186 / (y1 - y0)), ox = 100 - (x0 + x1) / 2 * k, oy = 195, T = (q) => [ox + q[0] * k, oy + q[1] * k];
      return { k, segs: segs.map((s) => ({ ...s, p: T(s.p), c: T(s.c), e: T(s.e), w0: s.w0 * k, w1: s.w1 * k })), cl: cl.map((c) => ({ x: ox + c.x * k, y: oy + c.y * k, R: c.R * k })) }; },
    parts: [
      { id: 'back', l: 'Back leaves', tip: 'The shaded leaves behind the branches', draw: (x, c) => x.geo.cl.map((q) => x.F(clump(q.x + x.j(3), q.y + q.R * 0.3, q.R * 1.25, 9, x.o.jag / 100, x.r), c)).join('') },
      { id: 'trunk', l: 'Trunk and branches', tip: 'The trunk and every branch (the fractal)', draw: (x, c) => x.F(x.geo.segs.map((s) => ribbon(quad(s.p, s.c, s.e, 10), s.w0, s.w1)).join(''), c) },
      { id: 'bark', l: 'Bark lines', tip: 'Grain lines on the trunk and big branches', draw: (x, c) => x.geo.segs.filter((s) => s.d <= 1).map((s) => [-0.22, 0.18].map((f) => { const dx = s.e[0] - s.p[0], dy = s.e[1] - s.p[1], n = Math.hypot(dx, dy) || 1, ox = -dy / n * s.w0 * f, oy = dx / n * s.w0 * f;
        return x.L2(`M${P(s.p[0] + ox, s.p[1] + oy)}Q${P(s.c[0] + ox * 0.8, s.c[1] + oy * 0.8)} ${P(s.e[0] + ox * 0.6, s.e[1] + oy * 0.6)}`, c, x.w * 0.45); }).join('')).join('') },
      { id: 'leaves', l: 'Leaves', tip: 'The main leaf clumps', draw: (x, c) => x.geo.cl.map((q) => x.F(clump(q.x, q.y, q.R, 10, x.o.jag / 100, x.r), c)).join('') },
      { id: 'light', l: 'Sunlit leaves', tip: 'Light catching the top of each clump (colour only: outlines would crowd)', colourOnly: true, draw: (x, c) => x.geo.cl.map((q) => x.F(clump(q.x - q.R * 0.22, q.y - q.R * 0.3, q.R * 0.55, 8, x.o.jag / 100, x.r), c)).join('') },
    ] });

  // ================================================================ CHRISTMAS TREE: trunk → pot → branches → snow → garland → lights → baubles → topper
  function tierD(q, o, st) { const h = q.base - q.apex, rs = [];
    if (st === 3) for (let s = 1; s <= 3; s++) { const f = s / 3; rs.push([100 + q.hw * f, q.apex + h * f]); if (s < 3) rs.push([100 + q.hw * f * 0.72, q.apex + h * f + h * 0.04]); } else rs.push([100 + q.hw, q.base]);
    let d = `M${P(100, q.apex)}` + rs.map((p) => `L${P(p[0], p[1])}`).join('');
    if (o.jag > 0) { const m = o.jag * 2; for (let k = 1; k <= m; k++) d += `L${P(100 + q.hw - 2 * q.hw * k / m, q.base - (k % 2 ? h * 0.1 : 0) + q.dr * 0.6 * Math.sin(Math.PI * k / m))}`; }
    else { const nb = st === 2 ? Math.max(3, Math.round(q.hw / 16)) : 2; for (let k = 0; k < nb; k++) { const a = 100 + q.hw - 2 * q.hw * k / nb, b = 100 + q.hw - 2 * q.hw * (k + 1) / nb; d += `Q${P((a + b) / 2, q.base + (st === 2 ? Math.max(6, q.dr) : q.dr))} ${P(b, k === nb - 1 ? q.base : q.base - q.dr * 0.25)}`; } }
    return d + rs.slice(0, -1).reverse().map((p) => `L${P(200 - p[0], p[1])}`).join('') + 'Z'; }
  ABD_geo.addShape('tree', { l: 'Christmas tree', tip: 'Stacked: trunk, pot, branches, snow, garland, lights, baubles and a topper', mainPart: 'body',
    pal: { trunk: '#7a4a24', pot: '#b5432f', body: '#1f7a3a', snow: '#ffffff', garland: '#e8b923', lights: ['#ffe066', '#ff6b6b', '#74c0fc', '#8ce99a'], balls: ['#d62828', '#f2b705', '#2a6fdb', '#e86fb0'], top: '#f2b705' },
    s: [['style', 'Style', 0, 0, 4, 'Tiers, one cone, rounded, pine (notched), spiral', 1], ['tiers', 'Tiers', 1, 3, 6, 'Layers of branches', 1], ['wide', 'Width', 40, 72, 100, 'How wide, in % of its height'],
      ['droop', 'Droop', 0, 40, 100, 'How much each tier’s edge hangs down'], ['jag', 'Points', 0, 0, 12, 'Points along each tier’s edge (0: smooth)', 1], ['garland', 'Garland', 0, 1, 2, 'Garland swags on each tier (0 none)', 1],
      ['lights', 'Lights', 0, 0, 40, 'Little lights', 1], ['balls', 'Baubles', 0, 9, 30, 'Baubles', 1], ['top', 'Topper', 0, 1, 3, 'None, a star, a sparkle star, a bow', 1],
      ['trunk', 'Trunk', 0, 12, 24, 'Trunk size (0 none)'], ['pot', 'Pot', 0, 0, 1, 'A pot under it', 1]],
    base(o, x) { const t = o.tiers, yt = 36, yb = o.pot >= 1 ? 156 : 166, Ht = yb - yt, Wm = 176 * o.wide / 100, T = [];
      for (let i = 0; i < t; i++) T.push({ apex: yt + i * Ht / t * 0.78 + (i ? x.j(4) : 0), base: yt + (i + 1) * Ht / t, hw: Wm / 2 * (0.4 + 0.6 * (i + 1) / t) * (1 + x.j(0.08)), dr: o.droop / 100 * 16 * (1 + x.j(0.3)) });
      const cone = o.style === 1 || o.style === 4; return { yt, yb, Wm, T, body: cone ? [{ apex: yt, base: yb, hw: Wm / 2, dr: o.droop / 100 * 10 }] : T }; },
    parts: [
      { id: 'trunk', l: 'Trunk', tip: 'The trunk', draw: (x, c) => { const o = x.o, g = x.geo, tw = o.trunk * 1.4; return o.trunk > 1 ? x.F(rect(100 - tw / 2, g.yb - 4, tw, o.pot >= 1 ? 14 : o.trunk + 8), c) : ''; } },
      { id: 'pot', l: 'Pot', tip: 'The pot or tub', draw: (x, c) => { const yb = x.geo.yb; return x.o.pot >= 1 ? x.F(poly([[74, yb + 9], [126, yb + 9], [119, 195], [81, 195]], true), c) + x.F(rect(69, yb + 4, 62, 9), c) : ''; } },
      { id: 'body', l: 'Branches', tip: 'The green tiers', draw: (x, c) => x.geo.body.map((q) => x.F(tierD(q, x.o, x.o.style), c)).join('') },
      { id: 'snow', l: 'Snow', tip: 'Snow resting on each tier (off at first: tick it)', off: true, draw: (x, c) => x.geo.body.map((q) => { const h = q.base - q.apex, f = 0.3, y = q.apex + h * f, xr = 100 + q.hw * f; let d = `M${P(100, q.apex)}L${P(xr, y)}`;
        for (let k = 0; k < 3; k++) { const a = xr - 2 * q.hw * f * k / 3, b = xr - 2 * q.hw * f * (k + 1) / 3; d += `Q${P((a + b) / 2, y + 5 + x.j(3))} ${P(b, y + x.j(1.5))}`; } return x.F(d + 'Z', c); }).join('') },
      { id: 'garland', l: 'Garland', tip: 'Garland swags (a spiral on the spiral style)', draw: (x, c) => { const o = x.o, g = x.geo; let s = '';
        if (o.style === 4) { const n = o.tiers * 2, H = g.yb - g.yt, hw = (y) => g.Wm / 2 * (y - g.yt) / H; for (let k = 0; k < n; k++) { const y0 = g.yt + H * (k + 0.6) / (n + 0.5), y1 = y0 + H / (n + 0.5) * 0.55; s += x.L2(`M${P(100 - hw(y0) * 0.92, y0)}Q${P(100, y0 + 10)} ${P(100 + hw(y1) * 0.92, y1)}`, c, x.w * 1.2); } return s; }
        if (o.garland < 1) return ''; g.T.forEach((q) => (o.garland >= 2 ? [0.45, 0.8] : [0.62]).forEach((f) => { const y = q.apex + (q.base - q.apex) * f, hx = q.hw * f * 0.92; s += x.L2(`M${P(100 - hx, y - 3)}Q${P(100, y + 10 + x.j(4))} ${P(100 + hx, y - 3)}`, c, x.w * 1.1); })); return s; } },
      { id: 'lights', l: 'Lights', tip: 'Little lights (in colour they glow)', draw: (x, c) => { const g = x.geo, cs = list(c); let s = ''; for (let k = 0; k < x.o.lights; k++) { const q = g.T[Math.floor(x.r() * g.T.length)], fy = 0.3 + 0.62 * x.r(), y = q.apex + (q.base - q.apex) * fy, xx = 100 + (x.r() * 2 - 1) * q.hw * fy * 0.8, cc = cs[k % cs.length];
        s += (x.mode === 'colour' ? `<circle cx="${r2(xx)}" cy="${r2(y)}" r="4.2" fill="${cc}" fill-opacity=".3"/>` : '') + x.D(xx, y, 1.9, cc); } return s; } },
      { id: 'balls', l: 'Baubles', tip: 'Baubles on the branches', draw: (x, c) => { const g = x.geo, cs = list(c); let s = ''; for (let k = 0; k < x.o.balls; k++) { const q = g.T[Math.floor(x.r() * g.T.length)], fy = 0.4 + 0.52 * x.r(), y = q.apex + (q.base - q.apex) * fy, xx = 100 + (x.r() * 2 - 1) * q.hw * fy * 0.75, rr = 4.6 * (1 + x.j(0.3));
        s += x.D(xx, y, rr, cs[k % cs.length]) + x.shine(circ(xx - rr * 0.3, y - rr * 0.3, rr * 0.28)); } return s; } },
      { id: 'top', l: 'Topper', tip: 'The star or bow on top', draw: (x, c) => { const yt = x.geo.yt, t = x.o.top; return t === 1 ? x.F(poly(starPts(100, yt - 5, 16, 7, 5), true), c) : t === 2 ? x.F(poly(starPts(100, yt - 5, 18, 4.5, 8), true), c) : t === 3 ? bow(x, 100, yt - 2, 11, c) : ''; } },
    ] });

  // ================================================================ SNOWFLAKE (drawn): crystal → arms → branches → plates → tips → sparkles
  ABD_geo.addShape('snow', { l: 'Snowflake', tip: 'Arms with side branches, plates and tips round a crystal; Style, Randomness and Mix make each one different', mainPart: 'arms',
    pal: { crystal: '#d6ecfb', arms: '#2f7fc1', branches: null, plates: '#9fd0f5', tips: null, sparkle: '#7fb8e6' },
    s: [['n', 'Arms', 4, 6, 12, 'Arms', 1], ['style', 'Style', 0, 0, 4, 'Fern (twigs on the branches), plates, stellar, needle (plain arms), mixed', 1], ['len', 'Arm length', 40, 82, 92, 'How long the arms are'],
      ['br', 'Branches', 0, 3, 7, 'Side branches on each arm', 1], ['ang', 'Branch angle', 25, 58, 80, 'Angle of the branches, in degrees'], ['blen', 'Branch length', 20, 55, 95, 'How long the branches are, in % of the room left'],
      ['crys', 'Crystal', 0, 16, 42, 'The crystal plate in the middle (0 none)'], ['plate', 'Plates', 0, 40, 100, 'Size of the little plates on the arms'], ['tips', 'Tips', 0, 1, 3, 'Arm ends: plain, dots, diamonds, forks', 1],
      ['spark', 'Sparkles', 0, 1, 2, 'Dots or little stars between the arms (0 none)', 1], ['thick', 'Arm weight', 0, 30, 100, 'How heavy the arms are']],
    base(o, x) { const Lr = o.len, st = o.style, pick = () => (st === 4 ? Math.floor(x.r() * 4) : st), br = st === 3 ? 0 : o.br, items = [], plates = [];
      for (let i = 0; i < br; i++) { const a0 = Lr * (0.2 + 0.68 * (i + 1) / (br + 1)) * (1 + x.j(0.08)); items.push({ at: a0, len: (Lr - a0) * o.blen / 100 * (0.75 + 0.5 * x.r()) * (1 + x.j(0.3)), ang: o.ang + x.j(18), kind: pick() }); }
      if (st === 1 || st === 4) [0.38, 0.68].forEach((f) => { if (st === 1 || x.r() < 0.5) plates.push({ at: Lr * f * (1 + x.j(0.08)), size: 4 + o.plate / 100 * 12 * (1 + x.j(0.2)) }); });
      items.forEach((b) => { if (b.kind === 2) plates.push({ at: b.at, size: 3 + o.plate / 100 * 8 }); });
      return { Lr, items, plates, rot: Array.from({ length: o.n }, (_, i) => -90 + i * 360 / o.n + x.j(5)), sc: Array.from({ length: o.n }, () => 1 + x.j(0.06)) }; },
    parts: (() => { const arm = (x, body) => x.geo.rot.map((a, i) => `<g transform="translate(100 100) rotate(${r2(a)}) scale(${r2(x.geo.sc[i])})">${body(i)}</g>`).join('');
      return [
        { id: 'crystal', l: 'Crystal', tip: 'The plate in the middle', draw: (x, c) => (x.o.crys > 1 ? x.F(ngon(100, 100, x.o.crys, x.o.n), c) + x.L2(ngon(100, 100, x.o.crys * 0.55, x.o.n), dk(c), x.w * 0.6) : '') },
        { id: 'arms', l: 'Arms', tip: 'The main arms', draw: (x, c) => arm(x, () => x.L(`M0 0L${r2(x.geo.Lr)} 0`, c, x.w * (1 + x.o.thick / 35))) },
        { id: 'branches', l: 'Branches', tip: 'Side branches (and twigs on the fern style)', draw: (x, c) => arm(x, () => x.geo.items.map((b) => { const dx = b.len * Math.cos(b.ang * RAD), dy = b.len * Math.sin(b.ang * RAD);
          let d = `M${r2(b.at)} 0l${r2(dx)} ${r2(-dy)}M${r2(b.at)} 0l${r2(dx)} ${r2(dy)}`; if (b.kind === 0 && b.len > 10) [-1, 1].forEach((sg) => { d += `M${r2(b.at + dx * 0.55)} ${r2(sg * dy * 0.55)}l${r2(b.len * 0.32)} 0`; }); return x.L(d, c, x.w * 0.85); }).join('')) },
        { id: 'plates', l: 'Plates', tip: 'Little hexagon plates on the arms', draw: (x, c) => arm(x, () => x.geo.plates.map((p) => x.F(ngon(p.at, 0, p.size, 6, 0), c) + x.L2(`M${r2(p.at - p.size * 0.6)} 0L${r2(p.at + p.size * 0.6)} 0`, dk(c), x.w * 0.4)).join('')) },
        { id: 'tips', l: 'Tips', tip: 'The arm ends', draw: (x, c) => { const t = x.o.tips, L = x.geo.Lr; return t ? arm(x, () => (t === 1 ? x.D(L, 0, x.w * 1.7, c) : t === 2 ? x.F(poly([[L - 8, 0], [L - 2, -4.5], [L + 4, 0], [L - 2, 4.5]], true), c) : x.L(`M${r2(L - 10)} 0l8 -6M${r2(L - 10)} 0l8 6`, c, x.w * 0.8))) : ''; } },
        { id: 'sparkle', l: 'Sparkles', tip: 'Between the arms', draw: (x, c) => { const g = x.geo, o = x.o; if (!o.spark) return ''; return g.rot.map((a) => { const t = (a + 180 / o.n) * RAD, rr = g.Lr * 0.66 * (1 + x.j(0.1)), px = 100 + rr * Math.cos(t), py = 100 + rr * Math.sin(t);
          return o.spark === 1 ? x.D(px, py, 1.8 + x.w * 0.4, c) : x.F(poly(starPts(px, py, 6, 1.8, 4), true), c); }).join(''); } },
      ]; })() });

  // ================================================================ SNOW CRYSTAL (grown): a hex-grid growth rule, seeded. One cell grows by rules that only look at
  // the layout of each cell's six neighbours (the same under turning and mirroring), so whatever grows is six-fold symmetric.
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const LOOK = (() => { const norm = (v) => { let s = v.toString(2).padStart(6, '0'); const all = []; for (let i = 0; i < 6; i++) { all.push(parseInt(s, 2), parseInt([...s].reverse().join(''), 2)); s = s.slice(1) + s[0]; } return Math.min(...all); };
    const l = Array.from({ length: 64 }, (_, v) => norm(v)), d = [...new Set(l)].sort((a, b) => a - b); return l.map((v) => d.indexOf(v)); })();
  const grownMemo = new Map();
  function linksOf(x, c, lw) { const g = x.geo, idx = new Map(g.cells.map((cc, i) => [cc.join(','), i])); let d = '';
    g.cells.forEach(([q, s], i) => [[1, 0], [0, 1], [-1, 1]].forEach(([a, b]) => { const j = idx.get((q + a) + ',' + (s + b)); if (j != null) d += `M${P(g.pts[i][0], g.pts[i][1])}L${P(g.pts[j][0], g.pts[j][1])}`; }));
    return d ? x.L(d, c, lw) : x.D(100, 100, lw, c); }
  function grow(steps, seedR) { const key = steps + ':' + seedR.k; if (grownMemo.has(key)) return grownMemo.get(key); const r = seedR.r; let best = null;
    for (let tryN = 0; tryN < 60; tryN++) { const on = LOOK.map(() => r()), off = LOOK.map(() => r()); let cells = new Set(['0,0']);
      for (let i = 0; i < steps; i++) { const onB = on.map((p) => r() < p), offB = off.map((p) => r() < p), near = new Set(cells), next = new Set();
        cells.forEach((k) => { const [q, s] = k.split(',').map(Number); DIRS.forEach(([a, b]) => near.add((q + a) + ',' + (s + b))); });
        near.forEach((k) => { const [q, s] = k.split(',').map(Number); let m = 0; DIRS.forEach(([a, b], n) => { if (cells.has((q + a) + ',' + (s + b))) m |= 1 << n; }); const cls = LOOK[m];
          if (cells.has(k) ? !offB[cls] : onB[cls]) next.add(k); });
        cells = next; if (cells.size < 2 || cells.size > 4000) break; }
      const n = cells.size; if (n > 6 && n <= 4000 && (!best || n > best.size)) best = cells; if (best && best.size > steps * 4) break; }
    const out = [...(best || new Set(['0,0']))].map((k) => k.split(',').map(Number)); if (grownMemo.size > 200) grownMemo.clear(); grownMemo.set(key, out); return out; }
  ABD_geo.addShape('crystal', { l: 'Snow crystal (grown)', tip: 'Grown cell by cell on a hexagon grid from one seed by random rules (a cellular automaton): every Mix grows a different crystal', mainPart: 'cells',
    pal: { glow: '#d6ecfb', cells: '#2f7fc1', links: '#1b4f80' },
    s: [['grow', 'Growth', 6, 16, 30, 'Growth steps (bigger crystals)', 1], ['look', 'Look', 0, 0, 2, 'Hexagon cells, dots, or links (lines between cells)', 1], ['cell', 'Cell size', 50, 100, 115, 'Cell size, in % (gaps or touching)'],
      ['glow', 'Glow', 0, 0, 1, 'A soft hexagon behind', 1], ['seed', 'Mix', 1, 7, 999, 'Another crystal (each number grows its own)', 1]],
    base(o, x) { const seedR = { k: o.seed, r: ABD_geo.lib.rnd(o.seed * 104729 + 17) }, cells = grow(o.grow, seedR), S3 = Math.sqrt(3);
      const pts = cells.map(([q, s]) => [S3 * (q + s / 2), 1.5 * s]), far = Math.max(1, ...pts.map((p) => Math.hypot(p[0], p[1]))), u = 86 / (far + 1);
      return { u, cells, pts: pts.map((p) => [100 + p[0] * u, 100 + p[1] * u]), set: new Set(cells.map((c) => c.join(','))) }; },
    parts: [
      { id: 'glow', l: 'Glow', tip: 'A soft hexagon behind', draw: (x, c) => (x.o.glow ? x.F(ngon(100, 100, 94, 6, 0), c) : '') },
      { id: 'cells', l: 'Cells', tip: 'The grown cells', draw: (x, c) => { const g = x.geo, rr = g.u * x.o.cell / 100;
        if (x.o.look === 2) return linksOf(x, c, x.w * 1.4);
        return x.o.look === 1 ? x.F(g.pts.map((p) => circ(p[0], p[1], rr * 0.55)).join(''), c) : x.F(g.pts.map((p) => ngon(p[0], p[1], rr, 6, -Math.PI / 2)).join(''), c); } },
      { id: 'links', l: 'Links', tip: 'Lines between touching cells, over the cells (the Look “links” draws only these)', off: true, draw: (x, c) => linksOf(x, c, x.w * 0.7) },
    ] });

  // ================================================================ SNOWFLAKE GROWN BY PHYSICS (2026-12-26, user: "you draw a snowflake, you don't grow one")
  // Reiter's model (2005): a hexagonal grid of water vapour; one frozen cell in the middle. Each step the vapour spreads (diffusion α)
  // over the cells that are not touching ice, the cells that touch ice (receptive) take in vapour (+γ), and any cell reaching 1 freezes.
  // Humidity β, freezing γ and spread α decide the form, as in real clouds: dry and cold → fern-like dendrites; damp → plates.
  // Every cell remembers WHEN it froze: the ridges are drawn between growth stages (the nested hexagons in a real crystal), and the
  // thicker (more vapour) ice is lighter. Flaws add a little uneven humidity, so no two are perfectly the same, like real ones.
  const SG_CACHE = new Map();
  // speed: with no flaws the crystal is the same in all 12 mirror wedges, so only one 30° wedge is grown (12× less work, finer detail);
  // every cell of the full grid maps to its twin in that wedge (rep). With flaws the whole grid is grown (smaller, slower).
  function sgGrow(N, a, b, g, noise, seed) {
    const key = [N, a, b, g, noise, seed].join('|'); if (SG_CACHE.has(key)) return SG_CACHE.get(key);
    const W = 2 * N + 1, inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) < N;
    const canon = (q, r) => { if (noise > 0) return [q, r]; let c = [q, r]; for (let m = 0; m < 2; m++) { for (let t = 0; t < 6; t++) { if (c[1] >= 0 && c[1] <= c[0]) return c; c = [-c[1], c[0] + c[1]]; } c = [c[0] + c[1], -c[1]]; } return [q, r]; };
    const widx = new Map(), cells = []; for (let q = -N; q <= N; q++) for (let r = -N; r <= N; r++) { if (!inside(q, r)) continue; const [cq, cr] = canon(q, r), k = cq + ',' + cr; if (!widx.has(k)) { widx.set(k, cells.length); cells.push([cq, cr]); } }
    const m = cells.length, nb = new Int32Array(m * 6), D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
    cells.forEach(([q, r], i) => D.forEach(([dq, dr], d) => { const nq = q + dq, nr = r + dr; nb[i * 6 + d] = inside(nq, nr) ? widx.get(canon(nq, nr).join(',')) : -1; }));
    const rnd = ABD_geo.lib.rnd(seed * 7919 + 3), s = new Float32Array(m), u = new Float32Array(m), fr = new Int32Array(m).fill(-1), rec = new Uint8Array(m), dist = new Int32Array(m);
    cells.forEach(([q, r], i) => { s[i] = b * (1 + noise * (rnd() - 0.5)); dist[i] = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); });
    const c0 = widx.get('0,0'); s[c0] = 1; fr[c0] = 0; let reach = 0, step = 1;
    for (; step < 8000 && reach < N - 3; step++) {
      for (let i = 0; i < m; i++) { let rr = fr[i] >= 0 ? 1 : 0; if (!rr) for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; if (j >= 0 && fr[j] >= 0) { rr = 1; break; } } rec[i] = rr; }
      for (let i = 0; i < m; i++) u[i] = rec[i] ? 0 : s[i];
      for (let i = 0; i < m; i++) { let sum = 0; for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; sum += j >= 0 ? u[j] : b; } s[i] = u[i] + a / 12 * (sum - 6 * u[i]) + (rec[i] ? s[i] + g : 0); }
      for (let i = 0; i < m; i++) if (fr[i] < 0 && s[i] >= 1) { fr[i] = step; if (dist[i] > reach) reach = dist[i]; } }
    const look = (q, r) => { if (!inside(q, r)) return -1; return widx.get(canon(q, r).join(',')); };
    const out = { N, W, fr, s, look, steps: step, reach: Math.max(1, reach) }; SG_CACHE.set(key, out); if (SG_CACHE.size > 24) SG_CACHE.delete(SG_CACHE.keys().next().value); return out; }
  // join hexagon edges into long lines (closed where they meet again): far smaller SVG than one stroke per edge
  function sgChain(segs, tol) { const f = (v) => (Math.round(v * 10) / 10).toString(), K = (x, y) => f(x) + ',' + f(y), ends = new Map(), used = new Uint8Array(segs.length);
    segs.forEach((sg, i) => { [K(sg[0], sg[1]), K(sg[2], sg[3])].forEach((k) => { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(i); }); });
    let d = ''; for (let i = 0; i < segs.length; i++) { if (used[i]) continue; used[i] = 1; const pts = [K(segs[i][0], segs[i][1]), K(segs[i][2], segs[i][3])];
      for (let grow = 0; grow < 2; grow++) { for (;;) { const tail = pts[pts.length - 1], nx = (ends.get(tail) || []).find((j) => !used[j]); if (nx == null) break; used[nx] = 1; const sg = segs[nx], a1 = K(sg[0], sg[1]); pts.push(a1 === tail ? K(sg[2], sg[3]) : a1); } pts.reverse(); }
      const closed = pts.length > 2 && pts[0] === pts[pts.length - 1]; let P2 = pts.slice(0, closed ? -1 : undefined).map((k) => k.split(',').map(Number));
      if (tol && P2.length > 4) P2 = sgSimplify(P2, tol, closed);
      d += 'M' + P2.map((q) => f(q[0]) + ',' + f(q[1])).join('L') + (closed ? 'Z' : ''); } return d; }
  // Douglas–Peucker: drop the points that stray less than tol from the line (smooths the hexagon staircase, much smaller SVG)
  function sgSimplify(pts, tol, closed) { const t2 = tol * tol, keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1;
    while (stack.length) { const [a, b] = stack.pop(); let mx = 0, mi = -1; const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-9;
      for (let i = a + 1; i < b; i++) { const t = Math.max(0, Math.min(1, ((pts[i][0] - x1) * dx + (pts[i][1] - y1) * dy) / L2)), ex = x1 + t * dx - pts[i][0], ey = y1 + t * dy - pts[i][1], d2 = ex * ex + ey * ey; if (d2 > mx) { mx = d2; mi = i; } }
      if (mx > t2) { keep[mi] = 1; stack.push([a, mi], [mi, b]); } }
    const out = pts.filter((_, i) => keep[i]); return closed && out.length < 3 ? pts : out; }
  const sg12 = (x, s) => (x.geo.twelve ? `<g transform="translate(100 100) rotate(30) scale(.82) translate(-100 -100)">${s}</g>${s}` : s);   // twelve-branched: a second crystal turned 30° under the first
  const SG_KINDS = [null, [1, 0.4, 0.001], [1, 0.35, 0.0005], [1, 0.6, 0.0035], [1, 0.8, 0.002], [1, 0.95, 0.0], [1, 0.5, 0.0025], [2.2, 0.4, 0.0001]];
  ABD_geo.addShape('snowgrown', { l: 'Snowflake (grown by physics)', tip: 'A real snow crystal grown from one frozen seed in the middle: water vapour spreads over a hexagon grid and freezes onto the ice (Reiter’s model). Humidity and freezing pick the form: fern-like dendrites, stellar plates, sectored plates, hexagon plates', mainPart: 'ice',
    pal: { backdrop: '#0b0f14', ice: '#cfe6f7', thick: '#ffffff', ridges: '#5f86a8', edge: '#2f5a80' },
    s: [['kind', 'Form', 0, 1, 8, 'By the Mix (any), stellar dendrite, fern-like dendrite, sectored plate, plate, hexagon plate, stellar plate, needle-fine branches, or BY THE WEATHER (Temperature and Air moisture pick it, as in a cloud: the Nakaya diagram)', 1],
      ['temp', 'Temperature', -22, -15, -10, 'For Form “by the weather”: the cloud’s temperature in °C (plates grow from −10 to −22; the branchiest at about −15)'], ['sat', 'Air moisture', 0, 60, 100, 'For Form “by the weather”: how much extra water vapour (low: plain hexagon plates; high: fern-like dendrites)'],
      ['twelve', 'Twelve branches', 0, 0, 1, 'Two crystals joined at the centre, turned 30° apart (a twelve-branched star)', 1],
      ['humid', 'Humidity', -50, 0, 50, 'More or less water vapour in the air (β): damper grows fuller plates, drier grows thin branches'],
      ['freeze', 'Freezing', -80, 0, 200, 'How readily vapour freezes onto the edge (γ), in %: more makes thicker, rounder growth'],
      ['size', 'Detail', 30, 100, 160, 'How many hexagon cells from the middle to the tip (finer detail: more side branches, takes longer to grow)', 1], ['flaws', 'Flaws', 0, 0, 100, 'Uneven air: real snowflakes are never perfectly the same in all six arms (grows the whole crystal: slower, so the detail is capped at 70)'],
      ['rings', 'Growth ridges', 0, 3, 14, 'Ridges where the crystal paused between growth stages (the nested hexagons)', 1], ['thick', 'Thickness', 0, 60, 100, 'Thicker ice drawn lighter (colour)'],
      ['photo', 'Dark backdrop', 0, 0, 1, 'On a dark disc like a photomicrograph', 1], ['seed', 'Mix', 1, 7, 999, 'Another crystal (with Form 0 also another form)', 1]],
    base(o, x) { const r = ABD_geo.lib.rnd(o.seed * 104729 + 5); let k = SG_KINDS[o.kind];
      if (o.kind === 8) { const near = 1 - Math.min(1, Math.abs(o.temp + 15) / 7), wet = o.sat / 100 * (0.35 + 0.65 * near);   // nearest −15 °C and wettest = branchiest
        k = [1 + wet * 1.2, 0.95 - wet * 0.6, wet > 0.55 ? 0.0001 + (1 - wet) * 0.002 : 0.004 * (1 - wet) + 0.0005]; }
      if (!k) k = [1 + r() * 1.4, 0.32 + r() * 0.6, Math.pow(10, -4 + r() * 1.6)];
      const b = Math.max(0.2, Math.min(0.97, k[1] * (1 + o.humid / 100))), g = k[2] * (1 + o.freeze / 100);
      const G = sgGrow(Math.round(o.flaws > 0 ? Math.min(70, o.size) : o.size), k[0], b, g, o.flaws / 400, o.seed), S3 = Math.sqrt(3), N = G.N, W = G.W, u = 92 / (S3 * (G.reach + 1));
      const cen = (q, rr) => [100 + u * S3 * (q + rr / 2), 100 + u * 1.5 * rr], ix = (q, rr) => G.look(q, rr), frT = (q, rr) => { const i = ix(q, rr); return i >= 0 ? G.fr[i] : -1; };
      const T = []; for (let i = 0; i < G.fr.length; i++) if (G.fr[i] >= 0) T.push(G.fr[i]); T.sort((p, q) => p - q);
      const cut = Array.from({ length: o.rings }, (_, i) => T[Math.floor(T.length * (i + 1) / (o.rings + 1))]), stage = (t) => { let i = 0; while (i < cut.length && t > cut[i]) i++; return i; };
      const sv = []; for (let i = 0; i < G.fr.length; i++) if (G.fr[i] >= 0) sv.push(G.s[i]); sv.sort((p, q) => p - q); const thr = sv[Math.floor(sv.length * 0.55)] || 1;
      const thick = (q, rr) => { const i = ix(q, rr); return i >= 0 && G.fr[i] >= 0 && G.s[i] >= thr; };
      const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], E1 = [], E2 = [], E3 = [];   // outline, ridges, thick-ice outline
      for (let q = -N; q <= N; q++) for (let rr = -N; rr <= N; rr++) { const t0 = frT(q, rr); if (t0 < 0) continue; const c = cen(q, rr), st = stage(t0), th = thick(q, rr);
        for (const [dq, dr] of DIR) { const nq = q + dq, nr = rr + dr, vx = u * S3 * (dq + dr / 2), vy = u * 1.5 * dr, mx = c[0] + vx / 2, my = c[1] + vy / 2, Lh = Math.hypot(vx, vy), px = -vy / Lh * u * 0.577, py = vx / Lh * u * 0.577, sg = [mx + px, my + py, mx - px, my - py], tn = frT(nq, nr);
          if (tn < 0) E1.push(sg); else if (stage(tn) > st) E2.push(sg); if (th && !thick(nq, nr)) E3.push(sg); } }
      const tl = u * 0.55; return { ice: sgChain(E1, tl), thick: sgChain(E3, tl), ridge: sgChain(E2, tl), twelve: !!o.twelve }; },
    parts: [
      { id: 'backdrop', l: 'Dark backdrop', tip: 'A dark disc behind, like a photograph through a microscope', draw: (x, c) => (x.o.photo ? x.F(circ(100, 100, 98), c) : '') },
      { id: 'ice', l: 'Ice', tip: 'The grown crystal', draw: (x, c) => sg12(x, `<path d="${x.geo.ice}" fill="${x.mode === 'bw' ? '#fff' : [].concat(c)[0]}" fill-rule="evenodd"/>`) },
      { id: 'thick', l: 'Thick ice', tip: 'The thicker ice, lighter (colour)', colourOnly: true, draw: (x, c) => (x.o.thick > 0 ? sg12(x, `<path d="${x.geo.thick}" fill="${[].concat(c)[0]}" fill-rule="evenodd" opacity="${r2(x.o.thick / 100 * 0.8)}"/>`) : '') },
      { id: 'ridges', l: 'Growth ridges', tip: 'Ridges between the growth stages', draw: (x, c) => (x.geo.ridge ? sg12(x, x.L2(x.geo.ridge, c, x.w * 0.45)) : '') },
      { id: 'edge', l: 'Edge', tip: 'The crystal’s outline', draw: (x, c) => sg12(x, x.L(x.geo.ice, c, x.w * 0.7)) },
    ] });

  // ================================================================ KOCH SNOWFLAKE (the maths one): a triangle, and every step each edge grows a smaller triangle on its middle third
  // (edge × 4/3 each step, area → 8/5 of the triangle). Added beside the grown crystal, not instead of it.
  // ================================================================ GRAVNER–GRIFFEATH SNOW CRYSTAL (2008), 7 numbers. Each cell holds vapour d, a thin wet (quasi-liquid)
  // layer b and ice c. Every step: 1 vapour diffuses (cells next to ice reflect it); 2 on the boundary part of the vapour freezes outright (κ),
  // the rest becomes wet layer; 3 a boundary cell joins the crystal when its wet layer passes a bar: β with 1–2 frozen neighbours (tips, flat
  // edges), 1 with 3 (notches) or α if the vapour nearby is under θ; 4+ always; 4 the wet layer melts back to vapour (μ), loose ice sublimates (γ).
  // Nobody tells it to be symmetric: the hexagon grid treats all six directions alike. With no Flaws only one 30° wedge is computed.
  const GG_GRID = new Map();
  function ggGrid(N, full) { const key = N + '|' + full; if (GG_GRID.has(key)) return GG_GRID.get(key);
    const inside = (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) < N;
    const canon = (q, r) => { if (full) return [q, r]; let c = [q, r]; for (let m = 0; m < 2; m++) { for (let t = 0; t < 6; t++) { if (c[1] >= 0 && c[1] <= c[0]) return c; c = [-c[1], c[0] + c[1]]; } c = [c[0] + c[1], -c[1]]; } return [q, r]; };
    const widx = new Map(), cells = []; for (let q = -N; q <= N; q++) for (let r = -N; r <= N; r++) { if (!inside(q, r)) continue; const [cq, cr] = canon(q, r), k = cq + ',' + cr; if (!widx.has(k)) { widx.set(k, cells.length); cells.push([cq, cr]); } }
    const m = cells.length, nb = new Int32Array(m * 6), D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], dist = new Int32Array(m);
    cells.forEach(([q, r], i) => { dist[i] = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); D.forEach(([dq, dr], d) => { const nq = q + dq, nr = r + dr; nb[i * 6 + d] = inside(nq, nr) ? widx.get(canon(nq, nr).join(',')) : -1; }); });
    const g = { N, m, nb, dist, look: (q, r) => (inside(q, r) ? widx.get(canon(q, r).join(',')) : -1) }; GG_GRID.set(key, g); if (GG_GRID.size > 6) GG_GRID.delete(GG_GRID.keys().next().value); return g; }
  const GG_CACHE = new Map();
  function ggGrow(N, P7, noise, seed, sched) {   // sched(progress 0..1) → the 7 numbers for that moment of the fall (weather changes as it grows)
    const key = [N, ...P7, noise, seed, sched ? sched.key : ''].join('|'); if (GG_CACHE.has(key)) return GG_CACHE.get(key);
    let [rho, beta, alpha, theta, kappa, mu, gam] = P7; const G = ggGrid(N, noise > 0), m = G.m, nb = G.nb, rnd = ABD_geo.lib.rnd(seed * 6151 + 11);
    const at = new Uint8Array(m), b = new Float32Array(m), c = new Float32Array(m), d = new Float32Array(m).fill(rho), d2 = new Float32Array(m), bd = new Uint8Array(m), when = new Int32Array(m).fill(-1);
    const c0 = G.look(0, 0); at[c0] = 1; c[c0] = 1; d[c0] = 0; when[c0] = 0; let reach = 0, step = 1;
    let lastR = -1;
    for (; step < 12000 && reach < N - 4; step++) {
      if (sched && reach !== lastR) { lastR = reach; [rho, beta, alpha, theta, kappa, mu, gam] = sched(reach / N); }
      for (let i = 0; i < m; i++) { if (at[i]) { bd[i] = 0; continue; } let n = 0; for (let k = 0; k < 6; k++) { const j = nb[i * 6 + k]; if (j >= 0 && at[j]) n++; } bd[i] = n; }
      for (let i = 0; i < m; i++) { if (at[i]) { d2[i] = 0; continue; } let s = d[i]; for (let k = 0; k < 6; k++) { const j = nb[i * 6 + k]; s += j < 0 ? rho : at[j] ? d[i] : d[j]; } d2[i] = s / 7; }
      d.set(d2);
      if (noise > 0) for (let i = 0; i < m; i++) if (!at[i]) d[i] *= 1 + noise * (rnd() < 0.5 ? -1 : 1);
      for (let i = 0; i < m; i++) if (bd[i]) { b[i] += (1 - kappa) * d[i]; c[i] += kappa * d[i]; d[i] = 0; }
      const join = []; for (let i = 0; i < m; i++) { const n = bd[i]; if (!n) continue; let ok = n >= 4 || ((n === 1 || n === 2) && b[i] >= beta);
        if (!ok && n === 3) { if (b[i] >= 1) ok = true; else if (b[i] >= alpha) { let s = d[i]; for (let k = 0; k < 6; k++) { const j = nb[i * 6 + k]; s += j < 0 ? rho : d[j]; } ok = s < theta; } }
        if (ok) join.push(i); }
      for (const i of join) { at[i] = 1; c[i] += b[i]; b[i] = 0; when[i] = step; if (G.dist[i] > reach) reach = G.dist[i]; }
      for (let i = 0; i < m; i++) if (bd[i] && !at[i]) { d[i] += mu * b[i] + gam * c[i]; b[i] *= 1 - mu; c[i] *= 1 - gam; } }
    const out = { G, at, c, d, when, steps: step, reach: Math.max(1, reach), rho }; GG_CACHE.set(key, out); if (GG_CACHE.size > 16) GG_CACHE.delete(GG_CACHE.keys().next().value); return out; }
  //            ρ      β      α      θ       κ       μ      γ
  const GG_REC = [null,   // named by what each grows here (tested 2026-12-26)
    [0.9, 3.6, 0.002, 0.001, 0.08, 0.01, 0.0001],        // 1 hexagonal plate (ridged)
    [0.8, 2.6, 0.004, 0.001, 0.05, 0.015, 0.0001],       // 2 sectored plate
    [0.5, 1.4, 0.1, 0.005, 0.001, 0.04, 0.0001],         // 3 stellar dendrite
    [0.36, 1.09, 0.01, 0.0745, 0.0001, 0.14, 0.00001],   // 4 fern-like dendrite
    [0.795, 1.069, 0.155, 0.062, 0.022, 0.092, 0.00007], // 5 broad branches
    [0.635, 1.6, 0.4, 0.025, 0.0025, 0.015, 0.0005],     // 6 leafy star
    [0.65, 1.75, 0.2, 0.026, 0.15, 0.015, 0.00001],      // 7 spindly star
    [0.4, 1.3, 0.08, 0.025, 0.003, 0.07, 0.00005],       // 8 plate with branches
    [0.795, 1.0, 0, 0.001, 0.0005, 0.01, 0],              // 9 star plate (user's recipe, 2026-12-26)
    [0.795, 1.975, 0.196, 0.001, 0.0005, 0.01, 0]];       // 10 feather fern (user's recipe)
  const GG_KEYS = ['rho', 'beta', 'alpha', 'theta', 'kappa', 'mu', 'gam'];
  // OUR WEATHER FORMULA (2026-12-26). Every tested recipe gets a place on Nakaya’s diagram (temperature °C, supersaturation 0..1); any weather
  // blends the recipes near it (inverse-distance weights, ×2 on temperature/4 °C; κ and γ blended as logarithms because they span decades).
  // Outside −10…−22 °C real snow grows columns, seen end-on as hexagons, so the formula leans toward the plate recipes there.
  // A fall: the crystal drops through changing air for half an hour, so the Mix seed draws a smooth path (temperature ± and moisture ±,
  // a few gentle waves) and the numbers follow it as the crystal grows: the centre records the first weather, the tips the last (real ridges).
  const GG_PLACE = [null, [-12, 0.1], [-13.5, 0.35], [-15, 0.6], [-15.5, 0.25], [-17, 0.5], [-14, 0.8], [-16, 0.7], [-19, 0.45], [-11, 0.6], [-15, 0.95]];
  function ggWeather(T, S) { let ws = 0; const acc = [0, 0, 0, 0, 0, 0, 0], plate = T > -10 ? (-10 - T) / -8 : T < -22 ? (T + 22) / -8 : 0;
    const Ts = Math.max(-22, Math.min(-10, T)), Ss = Math.max(0, Math.min(1, S * (1 - 0.7 * Math.min(1, plate))));
    for (let i = 1; i < GG_PLACE.length; i++) { const dT = (GG_PLACE[i][0] - Ts) / 4, dS = (GG_PLACE[i][1] - Ss) * 2, w = 1 / Math.pow(dT * dT + dS * dS + 0.25, 1.5); ws += w;
      GG_REC[i].forEach((v, k) => { acc[k] += w * (k >= 4 ? Math.log(Math.max(v, 1e-7)) : v); }); }
    return acc.map((v, k) => (k >= 4 ? Math.exp(v / ws) : v / ws)); }
  function ggFall(T0, S0, change, seed) { const r = ABD_geo.lib.rnd(seed * 3571 + 17), A = change / 100, w = [0, 1, 2].map(() => [r() * 2 - 1, r() * 2 - 1, 1 + r() * 2.5, r() * 6.28]);
    const t0 = T0 + A * 2.5 * (r() * 2 - 1), s0 = S0 + A * 0.18 * (r() * 2 - 1);   // each fall starts in its own spot of the cloud
    const f = (p) => { let T = t0, S = s0; w.forEach(([aT, aS, fr, ph], k) => { const z = Math.sin(ph + p * fr * 3.14) / (k + 1); T += A * 7 * aT * z; S += A * 0.5 * aS * z; }); return ggWeather(T, Math.max(0, Math.min(1, S))); };
    f.key = [T0, S0, change, change ? seed : 0].join(','); return f; }
  ABD_geo.addShape('snowgg', { l: 'Snow crystal (Gravner–Griffeath)', tip: 'The 2008 Gravner–Griffeath model: vapour, a thin wet layer and ice on a hexagon grid, grown from one frozen cell; seven numbers decide the crystal, and the same seven always give the same crystal', mainPart: 'ice',
    pal: { ice: '#9fd0f0', thick: '#ffffff', ridges: '#4f7fa6', edge: '#24527a' },
    s: [['recipe', 'Recipe', 0, 11, 11, 'By the Mix (a blend of two), hexagonal plate, sectored plate, stellar dendrite, fern-like dendrite, broad branches, leafy star, spindly star, plate with branches, star plate, feather fern, or BY THE WEATHER (our formula: Temperature, Moisture and the weather changing through the fall)', 1],
      ['temp', 'Temperature', -30, -15, -2, 'For “by the weather”: the cloud in °C. Plates and stars grow from −10 to −22 (branchiest near −15); warmer or colder grows columns, which look like hexagons from above'],
      ['sat', 'Moisture', 0, 55, 100, 'For “by the weather”: extra water vapour (supersaturation). Low: plain plates; middle: sectored plates and stars; high: dendrites and ferns'],
      ['change', 'Weather change', 0, 35, 100, 'For “by the weather”: how much the air changes while the crystal falls (0 = steady air: a perfect recipe; more: plates with branches, ridges, branches with plates — and each Mix a different fall)'],
      ['rho', 'ρ vapour in the air', -60, 0, 60, 'ρ: how much vapour (%, from the recipe): more grows faster and branchier'],
      ['beta', 'β bar for tips and edges', -40, 0, 60, 'β: wet layer needed for a tip or flat edge to grow (%): lower grows more freely'],
      ['alpha', 'α bar for notches', -90, 0, 200, 'α: wet layer needed to fill a notch when the air is thin (%)'],
      ['theta', 'θ vapour ceiling for notches', -90, 0, 200, 'θ: notches fill only where the vapour is under this (%): higher fills more (towards a solid hexagon)'],
      ['kappa', 'κ freezes outright', -90, 0, 300, 'κ: share of vapour that freezes at once on the edge (%)'],
      ['mu', 'μ melts from the wet layer', -90, 0, 200, 'μ: share of the wet layer that melts back to vapour each step (%)'],
      ['gam', 'γ sublimates from loose ice', -90, 0, 300, 'γ: loose ice turning back to vapour (%)'],
      ['size', 'Detail', 40, 110, 170, 'Hexagon cells from the middle to the tip (finer takes longer)', 1], ['flaws', 'Flaws', 0, 0, 100, 'Uneven air (grows the whole crystal: slower, detail capped at 80)'],
      ['levels', 'Ice levels', 0, 4, 8, 'Bands of thicker ice (whiter where it is thicker)', 1], ['twelve', 'Twelve branches', 0, 0, 1, 'A second crystal turned 30° under the first', 1],
      ['seed', 'Mix', 1, 7, 999, 'Another crystal (with Recipe 0 also another recipe; with Flaws other flaws)', 1]],
    base(o) { const r = ABD_geo.lib.rnd(o.seed * 7727 + 1), fall = o.recipe === 11 ? ggFall(o.temp, o.sat / 100, o.change, o.seed) : null; let R = fall ? fall(0) : GG_REC[o.recipe];
      if (!R) { const n = GG_REC.length - 1, a = GG_REC[1 + Math.floor(r() * n)], bb = GG_REC[1 + Math.floor(r() * n)], t = r(), lg = (v) => Math.log(Math.max(v, 1e-7)); R = a.map((v, i) => (i >= 4 ? Math.exp(lg(v) * (1 - t) + lg(bb[i]) * t) : v * (1 - t) + bb[i] * t)); }
      const P7 = R.map((v, i) => v * (1 + o[GG_KEYS[i]] / 100)), noise = o.flaws / 2500, N = Math.round(noise > 0 ? Math.min(80, o.size) : o.size);
      const mul = GG_KEYS.map((k) => 1 + o[k] / 100), sched = fall ? Object.assign((p) => fall(p).map((v, i) => v * mul[i]), { key: fall.key + '|' + mul.join(',') }) : null;
      const S = ggGrow(N, P7, noise, o.seed, sched), G = S.G, S3 = Math.sqrt(3), u = 92 / (S3 * (S.reach + 2));
      const cen = (q, rr) => [100 + u * S3 * (q + rr / 2), 100 + u * 1.5 * rr], ix = (q, rr) => G.look(q, rr), on = (q, rr) => { const i = ix(q, rr); return i >= 0 && S.at[i]; };
      const cv = []; for (let i = 0; i < G.m; i++) if (S.at[i]) cv.push(S.c[i]); cv.sort((p, q) => p - q);
      const cut = Array.from({ length: o.levels }, (_, i) => cv[Math.floor(cv.length * (0.35 + 0.6 * (i + 1) / (o.levels + 1)))]), lev = (i) => { let k = 0; while (k < cut.length && S.c[i] > cut[k]) k++; return k; };
      const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]], E = [], L = Array.from({ length: o.levels }, () => []);
      const N2 = G.N; for (let q = -N2; q <= N2; q++) for (let rr = -N2; rr <= N2; rr++) { const i = ix(q, rr); if (i < 0) continue; if (!S.at[i]) continue; const c = cen(q, rr), lv = lev(i);
        for (const [dq, dr] of DIR) { const j = ix(q + dq, rr + dr), vx = u * S3 * (dq + dr / 2), vy = u * 1.5 * dr, mx = c[0] + vx / 2, my = c[1] + vy / 2, Lh = Math.hypot(vx, vy), px = -vy / Lh * u * 0.577, py = vx / Lh * u * 0.577, sg = [mx + px, my + py, mx - px, my - py];
          if (j < 0 || !S.at[j]) E.push(sg); else { const lj = lev(j); for (let k = lv; k < lj; k++) L[k].push(sg); } } }
      const tl = u * 0.55, stack = []; for (let k = 0; k < L.length; k++) stack.push(sgChain(L[k], tl));
      return { ice: sgChain(E, tl), levels: stack, twelve: !!o.twelve }; },
    parts: [
      { id: 'ice', l: 'Ice', tip: 'The grown crystal', draw: (x, c) => sg12(x, `<path d="${x.geo.ice}" fill="${x.mode === 'bw' ? '#fff' : [].concat(c)[0]}" fill-rule="evenodd"/>`) },
      { id: 'thick', l: 'Thicker ice', tip: 'Whiter where the ice is thicker (bands)', colourOnly: true, draw: (x, c) => sg12(x, x.geo.levels.map((d, k) => (d ? `<path d="${d}" fill="${[].concat(c)[0]}" fill-rule="evenodd" opacity="${r2(0.18 + 0.5 * k / Math.max(1, x.geo.levels.length))}"/>` : '')).join('')) },
      { id: 'ridges', l: 'Ridges', tip: 'Lines where the ice changes thickness', draw: (x, c) => sg12(x, x.geo.levels.map((d) => (d ? x.L2(d, c, x.w * 0.35) : '')).join('')) },
      { id: 'edge', l: 'Edge', tip: 'The crystal’s outline', draw: (x, c) => sg12(x, x.L(x.geo.ice, c, x.w * 0.6)) },
    ] });
  ABD_geo.addShape('snowkoch', { l: 'Snowflake (Koch fractal)', tip: 'The mathematical snowflake: start with a triangle; at every step each edge grows a triangle on its middle third. The edge grows without limit, the area never passes 8/5 of the triangle', mainPart: 'flake',
    pal: { flake: '#dcecf8', edge: '#1d4466', inner: '#7fa6c6' },
    s: [['steps', 'Steps', 0, 4, 6, 'Growth steps (0 = the triangle, 1 = the six-pointed star…)', 1], ['bump', 'Bump height', -100, 0, 100, 'Height of each new triangle (0 = the true Koch 60°; − flatter, + spikier)'],
      ['inward', 'Grow inward', 0, 0, 1, 'Triangles point in instead of out (the anti-snowflake)', 1], ['ghosts', 'Earlier steps', 0, 0, 1, 'Show the earlier steps as faint lines inside', 1], ['turn', 'Turn', -30, 0, 30, 'Rotate']],
    base(o) { const h = Math.sqrt(3) / 2 * (1 + o.bump / 140) * (o.inward ? 1 : -1), R = 90, tri = [0, 1, 2].map((i) => { const a = (-90 + o.turn + i * 120) * RAD; return [100 + R * Math.cos(a), 100 + R * Math.sin(a)]; });
      const step = (pts) => { const out = []; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], dx = (x2 - x1) / 3, dy = (y2 - y1) / 3, A = [x1 + dx, y1 + dy], B = [x1 + 2 * dx, y1 + 2 * dy], M = [x1 + 1.5 * dx, y1 + 1.5 * dy], L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L;
        out.push([x1, y1], A, [M[0] - nx * L * h, M[1] - ny * L * h], B); } return out; };
      const all = [tri]; for (let i = 0; i < o.steps; i++) all.push(step(all[all.length - 1]));
      let mx = 0; all[all.length - 1].forEach(([x, y]) => { mx = Math.max(mx, Math.hypot(x - 100, y - 100)); }); const k = 94 / mx, sc = (pts) => pts.map(([x, y]) => [100 + (x - 100) * k, 100 + (y - 100) * k]);
      return { d: poly(sc(all[all.length - 1]), true), ghosts: all.slice(0, -1).map((p) => poly(sc(p), true)).join('') }; },
    parts: [
      { id: 'flake', l: 'Snowflake', tip: 'The filled fractal', draw: (x, c) => x.F(x.geo.d, c) },
      { id: 'inner', l: 'Earlier steps', tip: 'The earlier growth steps, faint', draw: (x, c) => (x.o.ghosts ? x.L2(x.geo.ghosts, c, x.w * 0.35) : '') },
      { id: 'edge', l: 'Edge', tip: 'The outline', draw: (x, c) => x.L(x.geo.d, c, x.w * 0.6) },
    ] });

  // ================================================================ WREATH: ring → back leaves → front leaves → ribbon wrap → pine cones → berries → bow
  function wreathItem(x, p, c) { const o = x.o, Ll = o.thick * o.leaf / 100 * 1.5 * p.s, rot = p.a / RAD + 90 + p.tw;
    if (o.style === 1) { let s = ''; for (let q = -4; q <= 4; q++) s += at(p.x, p.y, rot + q * 13, x.L(`M0 0L${r2(Ll * (0.7 + 0.3 * Math.cos(q / 3)))} 0`, c, x.w * 0.6)); return s; }
    if (o.style === 2) return at(p.x, p.y, rot, x.F(hollyLeaf(Ll, Ll * 0.3, 4), c));
    if (o.style === 3) return x.F(circ(p.x, p.y, o.thick * 0.28 * p.s), c);
    return at(p.x, p.y, rot, x.F(leafD(Ll, Ll * 0.32), c)); }
  ABD_geo.addShape('wreath', { l: 'Wreath', tip: 'Stacked: ring, back leaves, front leaves, ribbon, pine cones, berries and a bow', mainPart: 'front',
    pal: { ring: '#5b3a1e', back: '#1b5530', front: '#2d7d46', wrap: '#c1121f', cones: '#8a5a2b', berries: '#c1121f', bow: '#c1121f' },
    s: [['style', 'Style', 0, 0, 3, 'Leaves, pine needles, holly, round puffs', 1], ['n', 'Bunches', 8, 22, 44, 'Leaves or bunches round each row', 1], ['rad', 'Size', 40, 62, 80, 'How big the ring is'],
      ['thick', 'Thickness', 10, 24, 36, 'How thick the ring is'], ['leaf', 'Leaf length', 40, 75, 110, 'How long the leaves are, in % of the thickness'], ['berries', 'Berries', 0, 8, 20, 'Berry clusters (0 none)', 1],
      ['cones', 'Pine cones', 0, 0, 8, 'Pine cones (0 none)', 1], ['wrap', 'Ribbon wrap', 0, 0, 10, 'Ribbon turns round the ring (0 none)', 1], ['bow', 'Bow', 0, 1, 2, 'None, at the bottom, at the top', 1]],
    base(o, x) { const R = o.rad, T = o.thick, rows = [-1, 1, 0].map((k) => Array.from({ length: o.n }, (_, i) => { const a = (i + (k === 0 ? 0.5 : 0)) * 2 * Math.PI / o.n + x.j(0.12), rr = R + k * T * 0.32 + x.j(T * 0.15);
      return { a, x: 100 + rr * Math.cos(a), y: 100 + rr * Math.sin(a), s: 1 + x.j(0.25), tw: k * 28 + x.j(25) }; })); return { R, T, back: [...rows[0], ...rows[1]], front: rows[2] }; },
    parts: [
      { id: 'ring', l: 'Ring', tip: 'The twig ring underneath', draw: (x, c) => x.F(circ(100, 100, x.geo.R + x.geo.T * 0.3) + circ(100, 100, x.geo.R - x.geo.T * 0.3), c, ' fill-rule="evenodd"') },
      { id: 'back', l: 'Back leaves', tip: 'The shaded outer and inner rows', draw: (x, c) => x.geo.back.map((p) => wreathItem(x, p, c)).join('') },
      { id: 'front', l: 'Front leaves', tip: 'The middle row on top', draw: (x, c) => x.geo.front.map((p) => wreathItem(x, p, c)).join('') },
      { id: 'wrap', l: 'Ribbon wrap', tip: 'A ribbon wound round the ring', draw: (x, c) => { const g = x.geo, n = x.o.wrap; let s = ''; for (let k = 0; k < n; k++) { const a = (k + 0.25) * 2 * Math.PI / n, ri = g.R - g.T * 0.5, ro = g.R + g.T * 0.5, bw = 0.09;
        s += x.F(poly([pol(100, 100, ri, a), pol(100, 100, ro, a + 0.22), pol(100, 100, ro, a + 0.22 + bw), pol(100, 100, ri, a + bw)], true), c); } return s; } },
      { id: 'cones', l: 'Pine cones', tip: 'Pine cones', draw: (x, c) => { const g = x.geo, n = x.o.cones; let s = ''; for (let k = 0; k < n; k++) { const a = (k + 0.6) * 2 * Math.PI / n + x.j(0.15), p = pol(100, 100, g.R + x.j(g.T * 0.2), a), rx = g.T * 0.36, ry = g.T * 0.22;
        let sc = ''; for (let q = -1; q <= 1; q++) { const xq = q * rx * 0.45; sc += `M${r2(xq - 3)} ${r2(-ry * 0.6)}L${r2(xq + 2)} 0L${r2(xq - 3)} ${r2(ry * 0.6)}`; } s += at(p[0], p[1], a / RAD + 90 + x.j(30), x.F(ell(0, 0, rx, ry), c) + x.L2(sc, dk(c), x.w * 0.45)); } return s; } },
      { id: 'berries', l: 'Berries', tip: 'Berry clusters', draw: (x, c) => { const g = x.geo, n = x.o.berries; let s = ''; for (let j = 0; j < n; j++) { const a = (j + 0.25) * 2 * Math.PI / n + x.j(0.2);
        [[0, 0], [5, -3], [4, 4]].forEach(([dx, dy]) => { const px = 100 + g.R * Math.cos(a) + dx, py = 100 + g.R * Math.sin(a) + dy, rr = 3.4 * (1 + x.j(0.2)); s += x.D(px, py, rr, c) + x.shine(circ(px - 1, py - 1, 1)); }); } return s; } },
      { id: 'bow', l: 'Bow', tip: 'A bow at the bottom or the top', draw: (x, c) => (x.o.bow ? bow(x, 100, x.o.bow === 2 ? 100 - x.geo.R : 100 + x.geo.R, 15, c) : '') },
    ] });
})();

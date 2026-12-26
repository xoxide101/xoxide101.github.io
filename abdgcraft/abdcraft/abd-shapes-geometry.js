/* ABDGCraft shape plugin: Geometry & maths (the GeoCraft formulas as generator components).
   Eleven families, each its own component (clip art, Kept, packs, Surprise me, Shape maker):
   polygons & stars, math curves, rose curves (and Maurer roses), spirograph, Lissajous & harmonograph,
   spirals & phyllotaxis, guilloché, diatoms & radiolaria, sacred geometry, pattern tiles and fractals.
   One shared finish: every family makes points in its own units; finish() repeats them in layers (each
   smaller, turned by Twist), fits them into the 200 box and writes the fills (even-odd, so crossings
   alternate), lines, dots or beads. Every choice is a slider with 0 = by the seed. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2, circ } = ABD_geo.lib;
  const TAU = Math.PI * 2, PHI = (1 + Math.sqrt(5)) / 2, GA = Math.PI * (3 - Math.sqrt(5));
  const pick = (v, n, rs) => v || 1 + Math.floor(rs() * n);
  const by = (o, k) => (o[k] ? 'slider' : 'by the seed');
  const r1 = (v) => Math.round(v * 10) / 10;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const hx = (c) => { const h = String(c).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); };
  const mixC = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const curve = (f, t0, t1, n) => { const p = []; for (let i = 0; i <= n; i++) { const q = f(t0 + (t1 - t0) * i / n); if (isFinite(q[0]) && isFinite(q[1])) p.push(q); } return p; };
  const polar = (rf, t0, t1, n) => curve((t) => { const r = rf(t); return [r * Math.cos(t), r * Math.sin(t)]; }, t0, t1, n);
  const ring = (cx, cy, r, n = 72) => curve((t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)], 0, TAU, n).slice(0, -1);
  const ngon = (n, R = 1, a0 = -Math.PI / 2, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + R * Math.cos(a0 + i * TAU / n), cy + R * Math.sin(a0 + i * TAU / n)]);
  const chaikin = (p, it, cut = 0.25) => { for (let k = 0; k < it; k++) { const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut], [a[0] + (b[0] - a[0]) * (1 - cut), a[1] + (b[1] - a[1]) * (1 - cut)]); } p = q; } return p; };
  const C = (p) => ({ p, c: true }), O = (p) => ({ p, c: false }), A = (p) => ({ p, c: true, alt: true });

  // colour schemes: [name, line, fill, fill2]
  const SCH = [['Ink & sky', '#1f3b57', '#8ecae6', '#ffb703'], ['Teal & coral', '#0b4f4a', '#5ec2b7', '#f28482'], ['Gold & navy', '#14213d', '#fca311', '#e5e5e5'],
    ['Rose', '#6d213c', '#f4a6b7', '#ffd6e0'], ['Forest', '#1b4332', '#74c69d', '#d8f3dc'], ['Violet', '#3c096c', '#c77dff', '#e0aaff'], ['Sunset', '#7f1d1d', '#fb923c', '#fde68a'],
    ['Ocean', '#023e8a', '#48cae4', '#caf0f8'], ['Mono', '#222222', '#9a9a9a', '#e6e6e6'], ['Copper', '#5a2e0e', '#d08c4a', '#f3d9b1'], ['Berry & lime', '#5f0f40', '#b5e48c', '#ffd6ff'],
    ['Banknote green', '#1e3d2f', '#a7c4a0', '#e9efe4']];
  const DRAWS = ['lines', 'filled (even-odd)', 'filled + lines', 'beads'];
  const COMMON = [
    ['draw', 'Draw', 0, 0, 4, '0 = by the seed; 1 lines, 2 filled (even-odd: where lines cross, the fill alternates), 3 filled + lines, 4 beads (dots along the lines)', 1],
    ['layers', 'Layers', 0, 0, 8, '0 = by the seed; how many copies, each smaller than the one outside it', 1],
    ['twist', 'Twist', -45, 0, 45, 'Turn each layer this much more than the one outside it (degrees)'],
    ['line', 'Line', -80, 0, 80, 'Line thickness: 0 (the middle) = normal, − thinner, + thicker'],
    ['scheme', 'Colours', 0, 0, SCH.length, '0 = by the seed; ' + SCH.map((c, i) => `${i + 1} ${c[0]}`).join(', '), 1],
    ['back', 'Backing', 0, 0, 5, '0 = by the seed; 1 none, 2 disc, 3 rounded square, 4 ring (colour only), 5 square', 1],
    ['size', 'Size', 55, 84, 92, 'How big'], ['turn', 'Turn', -180, 0, 180, 'Turn the whole shape (degrees)']];

  // ------------------------------------------------ the shared finish: layers, turn, fit, paths
  function finish(g, layers, twist, o) {
    const items = g.items || [], out = [], gap = g.gap != null ? g.gap : Math.min(0.16, 0.7 / Math.max(1, layers));
    let cx = 0, cy = 0; { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; items.forEach((it) => (it.p || [it.dot]).forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); })); if (x0 < 1e9) { cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; } }
    const turn = (o.turn || 0) * Math.PI / 180;
    for (let L = 0; L < layers; L++) {
      const s = 1 - L * gap, a = turn + L * twist * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), T = (q) => { const u = (q[0] - cx) * s, v = (q[1] - cy) * s; return [u * ca - v * sa, u * sa + v * ca]; };
      items.forEach((it) => { if (it.dot) { const q = T(it.dot); out.push({ dot: [q[0], q[1], it.dot[2] * s], lay: L }); } else out.push({ p: it.p.map(T), c: it.c, alt: it.alt, lay: L }); });
    }
    const boxPts = g.box ? g.box.map((q) => { const u = q[0] - cx, v = q[1] - cy; return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)]; }) : null;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const grow = (q, r = 0) => { x0 = Math.min(x0, q[0] - r); x1 = Math.max(x1, q[0] + r); y0 = Math.min(y0, q[1] - r); y1 = Math.max(y1, q[1] + r); };
    if (boxPts) boxPts.forEach((q) => grow(q)); else out.forEach((it) => (it.dot ? grow(it.dot, it.dot[2]) : it.p.forEach((q) => grow(q))));
    const tgt = 182 * (o.size || 84) / 88, k = x0 < 1e9 ? Math.min(tgt / Math.max(1e-6, x1 - x0), tgt / Math.max(1e-6, y1 - y0)) : 1, ox = 100 - (x0 + x1) / 2 * k, oy = 100 - (y0 + y1) / 2 * k;
    const F = (q) => r1(q[0] * k + ox) + ' ' + r1(q[1] * k + oy), D = (p, c) => p.length < 2 ? '' : 'M' + p.map(F).join('L') + (c ? 'Z' : '');
    let fillA = '', fillB = '', line = '', dots = ''; const paths = [];
    out.forEach((it) => { if (it.dot) { dots += circ(r1(it.dot[0] * k + ox), r1(it.dot[1] * k + oy), Math.max(0.4, r1(it.dot[2] * k))); return; }
      const d = D(it.p, it.c); if (!d) return; line += d; paths.push(it.p.map((q) => [q[0] * k + ox, q[1] * k + oy]));
      if (it.c) { if ((it.lay % 2 === 1) !== !!it.alt) fillB += d; else fillA += d; } });
    return { fillA, fillB, line, dots, paths, k, clip: boxPts ? D(boxPts, true) : '' };
  }
  function beads(paths, step, r) {   // dots along the lines, evenly spaced by length
    let d = '', n = 0;
    for (const p of paths) { let acc = step; for (let i = 1; i < p.length && n < 1800; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - acc; while (t <= L && n < 1800) { d += circ(r1(a[0] + (b[0] - a[0]) * t / L), r1(a[1] + (b[1] - a[1]) * t / L), r); n++; t += step; } acc = (acc + L) % step; } }
    return d;
  }

  // ------------------------------------------------ one family = own sliders + a generator
  const FINE_LINES = ['geoguill'];   // dense engraving lines: the shaded look's emboss lighting turns them nearly black (measured 2026-12-26), so it stays off
  function fam(id, l, tip, own, gen, opt = {}) {
    ABD_geo.addShape(id, { l, grp: 'Geometry & maths', tip, mainPart: 'line', noLight: opt.noLight || (FINE_LINES.includes(id) ? () => true : undefined), fineInk: FINE_LINES.includes(id) ? () => true : undefined,
      pal: { back: '#fbf3df', fill: '#8ecae6', fill2: '#ffb703', dots: '#1f3b57', line: '#1f3b57' },
      s: own.concat(COMMON.filter((c) => !(opt.skip || []).includes(c[0]))),
      base(o, x) { const rs = x.rs, sc = pick(o.scheme, SCH.length, rs), g = gen(o, x, rs) || {}, hasC = (g.items || []).some((it) => it.c), hasL = (g.items || []).some((it) => it.p);
        let draw = o.draw || g.draw || (!hasC ? (rs() < 0.85 ? 1 : 4) : [1, 2, 3, 3, 1, 2][Math.floor(rs() * 6)]); if (!hasC && (draw === 2 || draw === 3)) draw = 1;
        const layers = g.noLayers ? 1 : o.layers || g.layers || (rs() < 0.55 ? 1 : 2 + Math.floor(rs() * 4)), back = o.back || (rs() < 0.65 ? 1 : 2 + Math.floor(rs() * 3)), S = SCH[sc - 1];
        x.note('colours', S[0], by(o, 'scheme')); if (hasL) x.note('draw', DRAWS[draw - 1], by(o, 'draw')); if (!g.noLayers) x.note('layers', layers, by(o, 'layers'));
        const G = finish(g, layers, o.twist || 0, o), lw = Math.max(0.25, x.w * (g.lw || 1) * (1 + (o.line || 0) / 100));
        return { pal: { line: S[1], dots: S[1], fill: S[2], fill2: S[3], back: mixC(S[3], '#ffffff', 0.55) }, G, draw, back, lw, frame: g.frame };
      },
      parts: [
        { id: 'back', l: 'Backing', tip: 'A disc, square, rounded square or ring behind it', colourOnly: true, draw: (x, c) => { const g = x.geo; if (g.back === 1) return '';
          if (g.back === 2) return x.F(circ(100, 100, 97), c); if (g.back === 5) return x.F('M3 3H197V197H3Z', c); if (g.back === 3) return x.F('M22 3H178Q197 3 197 22V178Q197 197 178 197H22Q3 197 3 178V22Q3 3 22 3Z', c); return x.L(circ(100, 100, 95), mixC(c, '#000000', 0.45), 3); } },
        { id: 'fill', l: 'Fill', tip: 'The filled shapes (even-odd: crossings alternate)', draw: (x, c) => { const g = x.geo; if (!(g.draw === 2 || g.draw === 3) || !g.G.fillA) return ''; return clipWrap(x, 'f', x.F(g.G.fillA, c, ' fill-rule="evenodd"')); } },
        { id: 'fill2', l: 'Second fill', tip: 'Every other layer (or the other cells of a pattern)', draw: (x, c) => { const g = x.geo; if (!(g.draw === 2 || g.draw === 3) || !g.G.fillB) return ''; return clipWrap(x, 'g', x.F(g.G.fillB, c, ' fill-rule="evenodd"')); } },
        { id: 'dots', l: 'Dots', tip: 'Seeds, pores and beads', draw: (x, c) => { const g = x.geo; let d = g.G.dots; if (g.draw === 4) d += beads(g.G.paths, Math.max(2.4, g.lw * 3.2), r2(Math.max(0.7, g.lw * 0.95))); return d ? clipWrap(x, 'd', x.F(d, c)) : ''; } },
        { id: 'line', l: 'Lines', tip: 'The lines', draw: (x, c) => { const g = x.geo; let b = ''; if ((g.draw === 1 || g.draw === 3) && g.G.line) b = clipWrap(x, 'l', x.L(g.G.line, c, g.lw)); if (g.G.clip && g.frame !== false) b += x.L(g.G.clip, c, g.lw * 1.8); return b; } },
      ] });
  }
  function clipWrap(x, s, body) { const g = x.geo; if (!g.G.clip) return body; const id = x.uid + 'gt' + s; return `<defs><clipPath id="${id}"><path d="${g.G.clip}"/></clipPath></defs><g clip-path="url(#${id})">${body}</g>`; }
  const pickL = (v, L, rs) => pick(v, L.length, rs);
  const tipL = (L, pre = '0 = by the seed; ') => pre + L.map((c, i) => `${i + 1} ${Array.isArray(c) ? c[0] : c}`).join(', ');

  // ================================================================ 1 POLYGONS & STARS
  const PK = ['regular polygon', 'star', 'star polygon {n/k} (one line)', 'Reuleaux (constant width)', 'superellipse / squircle', 'rounded polygon', 'gear / cog', 'starburst', 'nested polygons (alternating)'];
  fam('geopoly', 'Polygon & star (n-gons, {n/k}, Reuleaux, gears)', 'Regular polygons, stars, star polygons {n/k}, Reuleaux shapes, squircles, gears and bursts',
    [['kind', 'Kind', 0, 0, PK.length, tipL(PK), 1], ['n', 'Sides / points', 0, 0, 16, '0 = by the seed (3–12); how many sides or points', 1], ['pinch', 'Pinch', -50, 0, 50, 'Stars: how deep the points are: 0 = normal, − fatter, + sharper'], ['round', 'Round', 0, 0, 4, '0 = by the seed; corners rounded 1 (sharp) to 4 (soft)', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, PK, rs), n = Math.max(3, o.n || 3 + Math.floor(rs() * 10)), rd = o.round || (rs() < 0.6 ? 1 : 2 + Math.floor(rs() * 3)), inner = Math.max(0.08, Math.min(0.95, 0.46 - (o.pinch || 0) / 100 * 0.7));
      x.note('kind', PK[kind - 1], by(o, 'kind')); x.note('sides', n, o.n ? 'slider' : 'by the seed');
      const sm = (p) => (rd > 1 ? chaikin(p, rd - 1, 0.18 + rd * 0.03) : p); let items = [];
      if (kind === 1) items = [C(sm(ngon(n)))];
      else if (kind === 2) items = [C(sm(Array.from({ length: n * 2 }, (_, i) => { const R = i % 2 ? inner : 1, a = -Math.PI / 2 + i * Math.PI / n; return [R * Math.cos(a), R * Math.sin(a)]; })))];
      else if (kind === 3) { const nn = Math.max(5, n), kk = Math.max(2, Math.min(Math.floor((nn - 1) / 2), 2 + Math.floor(rs() * Math.max(1, Math.floor((nn - 1) / 2) - 1)))), V = ngon(nn), loops = gcd(nn, kk); x.note('step k', kk, 'by the seed');
        for (let s = 0; s < loops; s++) { const p = []; for (let i = 0; i < nn / loops; i++) p.push(V[(s + i * kk) % nn]); items.push(C(p)); } }
      else if (kind === 4) { const m = n % 2 ? n : n + 1, V = ngon(m), p = []; for (let i = 0; i < m; i++) { const a = V[i], b = V[(i + 1) % m], c0 = V[(i + (m + 1) / 2) % m], R = Math.hypot(a[0] - c0[0], a[1] - c0[1]), t0 = Math.atan2(a[1] - c0[1], a[0] - c0[0]); let t1 = Math.atan2(b[1] - c0[1], b[0] - c0[0]); while (t1 < t0) t1 += TAU; if (t1 - t0 > Math.PI) t1 -= TAU; for (let j = 0; j < 24; j++) { const t = t0 + (t1 - t0) * j / 24; p.push([c0[0] + R * Math.cos(t), c0[1] + R * Math.sin(t)]); } } items = [C(p)]; }
      else if (kind === 5) { const e = 1.2 + n * 0.45; items = [C(curve((t) => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / e), Math.sign(s) * Math.pow(Math.abs(s), 2 / e)]; }, 0, TAU, 240).slice(0, -1))]; }
      else if (kind === 6) items = [C(chaikin(ngon(n), 4, 0.3))];
      else if (kind === 7) { const t = Math.max(6, n * 2), p = []; for (let i = 0; i < t; i++) { const a = i * TAU / t, w = TAU / t; [[0, 0.78], [0.18, 1], [0.5, 1], [0.68, 0.78]].forEach(([f, R]) => p.push([R * Math.cos(a + f * w), R * Math.sin(a + f * w)])); } items = [C(p), C(ring(0, 0, 0.26, 48).reverse())]; }
      else if (kind === 8) { const t = n * 3; items = [C(Array.from({ length: t * 2 }, (_, i) => { const R = i % 2 ? 0.7 + inner * 0.25 : 1, a = -Math.PI / 2 + i * Math.PI / t; return [R * Math.cos(a), R * Math.sin(a)]; }))]; }
      else { for (let i = 0; i < 6; i++) { const R = Math.pow(Math.cos(Math.PI / n), i); items.push(C(sm(ngon(n, R, -Math.PI / 2 + i * Math.PI / n)))); } return { items, noLayers: true, draw: o.draw || (rs() < 0.5 ? 3 : 1) }; }
      return { items };
    });

  // ================================================================ 2 MATH CURVES
  const CK = ['superformula (Gielis)', 'astroid', 'deltoid', 'cardioid', 'nephroid', 'epicycloid (k cusps)', 'hypocycloid (k cusps)', 'limaçon', 'heart', 'lemniscate (∞)', 'butterfly (Fay)', 'trefoil', 'Cassini oval', 'polar wave loop'];
  const SF = [[5, 2, 7, 7], [6, 1, 7, 8], [3, 4.5, 10, 10], [4, 12, 15, 15], [7, 10, 6, 6], [8, 3, 9, 9], [16, 0.6, 0.6, 16], [2, 1, 4, 8], [5, 0.3, 0.3, 0.3], [9, 4, 6, 4], [12, 15, 20, 3], [4, 0.5, 0.5, 4]];
  fam('geocurve', 'Math curve (superformula, astroid, heart, ∞…)', 'Classic curves from formulas: superformula, astroid, deltoid, cardioid, nephroid, epi- and hypocycloids, limaçon, heart, lemniscate, butterfly, trefoil, Cassini oval, polar waves',
    [['curve', 'Curve', 0, 0, CK.length, tipL(CK), 1], ['p', 'Form', 0, 0, 12, '0 = by the seed; the curve’s number: superformula preset, cusps, lobes or loop size', 1]],
    (o, x, rs) => { const k = pickL(o.curve, CK, rs), p = o.p || 1 + Math.floor(rs() * 12), N = 900; x.note('curve', CK[k - 1], by(o, 'curve')); x.note('form', p, o.p ? 'slider' : 'by the seed');
      let pts;
      if (k === 1) { const [m, n1, n2, n3] = SF[(p - 1) % SF.length]; pts = polar((t) => Math.pow(Math.pow(Math.abs(Math.cos(m * t / 4)), n2) + Math.pow(Math.abs(Math.sin(m * t / 4)), n3), -1 / n1), 0, TAU, N); }
      else if (k === 2) pts = curve((t) => [Math.pow(Math.cos(t), 3), Math.pow(Math.sin(t), 3)], 0, TAU, N);
      else if (k === 3) pts = curve((t) => [2 * Math.cos(t) + Math.cos(2 * t), 2 * Math.sin(t) - Math.sin(2 * t)], 0, TAU, N);
      else if (k === 4) pts = polar((t) => 1 - Math.sin(t), 0, TAU, N);
      else if (k === 5) pts = curve((t) => [3 * Math.cos(t) - Math.cos(3 * t), 3 * Math.sin(t) - Math.sin(3 * t)], 0, TAU, N);
      else if (k === 6) { const c = 1 + (p % 9); pts = curve((t) => [(c + 1) * Math.cos(t) - Math.cos((c + 1) * t), (c + 1) * Math.sin(t) - Math.sin((c + 1) * t)], 0, TAU, N); }
      else if (k === 7) { const c = 3 + (p % 8); pts = curve((t) => [(c - 1) * Math.cos(t) + Math.cos((c - 1) * t), (c - 1) * Math.sin(t) - Math.sin((c - 1) * t)], 0, TAU, N); }
      else if (k === 8) { const b = 0.2 + p * 0.12; pts = polar((t) => b + Math.cos(t), 0, TAU, N); }
      else if (k === 9) pts = curve((t) => [16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))], 0, TAU, N);
      else if (k === 10) pts = curve((t) => { const d = 1 + Math.sin(t) ** 2; return [Math.cos(t) / d, Math.sin(t) * Math.cos(t) / d]; }, 0, TAU, N);
      else if (k === 11) pts = polar((t) => Math.exp(Math.sin(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin((2 * t - Math.PI) / 24), 5), 0, 12 * Math.PI, 3600).map((q) => [q[0], -q[1]]);
      else if (k === 12) pts = curve((t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t)], 0, TAU, N);
      else if (k === 13) { const B = 1.01 + p * 0.04; pts = polar((t) => Math.sqrt(Math.max(0, Math.cos(2 * t) + Math.sqrt(B ** 4 - Math.sin(2 * t) ** 2))), 0, TAU, N); }
      else { const lob = 3 + p, w = Math.floor(rs() * 4); x.note('wave', ['sine', 'square', 'triangle', 'sawtooth'][w], 'by the seed'); const wf = (u) => (w === 0 ? Math.sin(u) : w === 1 ? Math.tanh(4 * Math.sin(u)) : w === 2 ? 2 / Math.PI * Math.asin(Math.sin(u)) : 2 * ((u / TAU) % 1) - 1);
        pts = polar((t) => 1 + 0.22 * wf(lob * t), 0, TAU, N); }
      return { items: [C(pts)] };
    });

  // ================================================================ 3 ROSE CURVES
  const RK = ['rose curve r = cos(n/d·θ)', 'Maurer rose (straight lines on a rose)', 'rose with a ring'];
  const RP = [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [3, 2], [5, 2], [7, 2], [4, 3], [5, 3], [7, 3], [5, 4], [7, 4], [8, 5], [9, 7], [1, 3], [2, 5]];
  fam('georose', 'Rose curve (petals, Maurer roses)', 'Rhodonea roses r = cos(n/d·θ): n/d sets the petals and how they overlap; Maurer roses join points on a rose with straight lines',
    [['kind', 'Kind', 0, 0, RK.length, tipL(RK), 1], ['n', 'n (petals)', 0, 0, 9, '0 = by the seed; the n in n/d', 1], ['d', 'd', 0, 0, 9, '0 = by the seed; the d in n/d (1 = simple petals)', 1], ['deg', 'Maurer step', 0, 0, 180, '0 = by the seed; Maurer rose: degrees between joined points', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, RK, rs), pr = RP[Math.floor(rs() * RP.length)], n = o.n || pr[0], d = o.d || pr[1], g = gcd(n, d), nn = n / g, dd = d / g, span = (nn * dd) % 2 ? Math.PI * dd : TAU * dd;
      x.note('kind', RK[kind - 1], by(o, 'kind')); x.note('n/d', `${n}/${d}`, o.n || o.d ? 'slider' : 'by the seed');
      const rose = (t) => Math.cos(nn / dd * t);
      if (kind === 2) { const deg = o.deg || [29, 37, 47, 59, 71, 73, 97, 101, 113, 127][Math.floor(rs() * 10)]; x.note('Maurer step', deg + '°', o.deg ? 'slider' : 'by the seed'); const p = []; for (let i = 0; i <= 360; i++) { const t = i * deg * Math.PI / 180; p.push([rose(t) * Math.cos(t), rose(t) * Math.sin(t)]); }
        return { items: [O(p), O(polar(rose, 0, span, 600))], lw: 0.55 }; }
      const items = [C(polar(rose, 0, span, 1200))]; if (kind === 3) items.push(C(ring(0, 0, 1.06, 120)));
      return { items };
    });

  // ================================================================ 4 SPIROGRAPH
  const SK = ['inside the ring (hypotrochoid)', 'outside the ring (epitrochoid)', 'inside and outside'];
  const RAT = [[3, 8], [2, 5], [3, 7], [5, 12], [4, 9], [7, 16], [5, 13], [3, 10], [7, 20], [11, 24], [5, 8], [7, 12], [2, 7], [9, 20]];
  fam('geospiro', 'Spirograph (inside, outside)', 'A wheel rolling inside or outside a ring, the pen a set distance from its centre: the toy’s loops, exact',
    [['kind', 'Kind', 0, 0, SK.length, tipL(SK), 1], ['ratio', 'Wheel', 0, 0, RAT.length, '0 = by the seed; wheel/ring teeth: ' + RAT.map((r, i) => `${i + 1} ${r[0]}/${r[1]}`).join(', '), 1], ['pen', 'Pen hole', -60, 0, 60, 'How far the pen is from the wheel’s centre: 0 = normal, − nearer, + further']],
    (o, x, rs) => { const kind = pickL(o.kind, SK, rs), [p, q] = RAT[pickL(o.ratio, RAT, rs) - 1], R = 1, r = R * p / q, dpen = r * (0.82 + (o.pen || 0) / 100), N = Math.min(1800, 150 * q);
      x.note('kind', SK[kind - 1], by(o, 'kind')); x.note('wheel', `${p}/${q} of the ring`, by(o, 'ratio'));
      const hypo = curve((t) => [(R - r) * Math.cos(t) + dpen * Math.cos((R - r) / r * t), (R - r) * Math.sin(t) - dpen * Math.sin((R - r) / r * t)], 0, TAU * p, N);
      const epi = curve((t) => [(R + r) * Math.cos(t) - dpen * Math.cos((R + r) / r * t), (R + r) * Math.sin(t) - dpen * Math.sin((R + r) / r * t)], 0, TAU * p, N);
      return { items: kind === 1 ? [C(hypo)] : kind === 2 ? [C(epi)] : [C(epi), C(hypo)], lw: 0.6, gap: 0.07 };
    });

  // ================================================================ 5 LISSAJOUS & HARMONOGRAPH
  const LK = ['Lissajous figure', 'harmonograph (fading pendulums)', 'Lissajous with three tones'];
  fam('geoliss', 'Lissajous & harmonograph', 'Two (or three) waves at right angles: Lissajous figures, and harmonograph spirals as the pendulums slow down',
    [['kind', 'Kind', 0, 0, LK.length, tipL(LK), 1], ['a', 'a (across)', 0, 0, 9, '0 = by the seed; the across frequency', 1], ['b', 'b (up)', 0, 0, 9, '0 = by the seed; the up-down frequency', 1], ['phase', 'Phase', -90, 0, 90, 'Shift between the waves: 0 = normal, − or + turns the figure'], ['damp', 'Fading', -50, 0, 50, 'Harmonograph: how fast it slows: 0 = normal']],
    (o, x, rs) => { const kind = pickL(o.kind, LK, rs); let a = o.a || 1 + Math.floor(rs() * 6), b = o.b || 1 + Math.floor(rs() * 6); if (a === b && !o.b) b = a + 1; const ph = Math.PI / 2 * (0.5 + rs() * 0.5) + (o.phase || 0) * Math.PI / 180;
      x.note('kind', LK[kind - 1], by(o, 'kind')); x.note('a:b', `${a}:${b}`, o.a || o.b ? 'slider' : 'by the seed');
      if (kind === 2) { const dm = 0.012 * (1 + (o.damp || 0) / 60), f1 = a + 0.01 * (rs() - 0.5) * 4, f2 = b + 0.01 * (rs() - 0.5) * 4, p2 = rs() * TAU;
        return { items: [O(curve((t) => { const e = Math.exp(-dm * t); return [e * (Math.sin(f1 * t + ph) + Math.sin(f2 * t + p2) * 0.6), e * (Math.sin(f2 * t) + Math.sin(f1 * t + p2 * 0.5) * 0.6)]; }, 0, 160, 5200))], lw: 0.5, noLayers: true }; }
      const g = gcd(a, b), A2 = a / g, B2 = b / g;
      if (kind === 3) { const c = 1 + Math.floor(rs() * 5); return { items: [C(curve((t) => [Math.sin(A2 * t + ph) * 0.75 + 0.25 * Math.sin(c * A2 * t), Math.sin(B2 * t) * 0.75 + 0.25 * Math.cos(c * B2 * t)], 0, TAU, 1600))], lw: 0.75 }; }
      return { items: [C(curve((t) => [Math.sin(A2 * t + ph), Math.sin(B2 * t)], 0, TAU, 1200))], lw: 0.8 };
    });

  // ================================================================ 6 SPIRALS & PHYLLOTAXIS
  const PSK = ['Archimedean spiral', 'golden spiral (logarithmic)', 'Fermat spiral (two arms)', 'phyllotaxis (sunflower seeds)', 'phyllotaxis rings of petals', 'galaxy (spiral arms)', 'square spiral', 'Fibonacci squares + golden spiral'];
  fam('geospiral', 'Spiral & phyllotaxis (golden angle)', 'Archimedean, golden and Fermat spirals, sunflower seed heads (each seed 137.5° on from the last), galaxies, square spirals and the Fibonacci squares',
    [['kind', 'Kind', 0, 0, PSK.length, tipL(PSK), 1], ['arms', 'Arms', 0, 0, 8, '0 = by the seed; how many arms', 1], ['turns', 'Turns / seeds', 0, 0, 10, '0 = by the seed; more turns, or more seeds', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, PSK, rs), arms = o.arms || (kind === 3 ? 1 : 1 + Math.floor(rs() * (kind === 6 ? 5 : 3))), turns = o.turns || 3 + Math.floor(rs() * 6);
      x.note('kind', PSK[kind - 1], by(o, 'kind')); const items = [], arm = (f, t1, n) => { for (let i = 0; i < arms; i++) { const a = i * TAU / arms; items.push(O(curve((t) => { const q = f(t); return [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)]; }, 0, t1, n))); } };
      if (kind === 1) arm((t) => [t * Math.cos(t), t * Math.sin(t)], TAU * turns, 260 * turns);
      else if (kind === 2) { const b = Math.log(PHI) / (Math.PI / 2); arm((t) => { const r = Math.exp(b * t); return [r * Math.cos(t), r * Math.sin(t)]; }, TAU * Math.min(4, turns * 0.55), 900); }
      else if (kind === 3) { const t1 = TAU * turns; items.push(O(curve((t) => [Math.sqrt(t) * Math.cos(t), Math.sqrt(t) * Math.sin(t)], 0, t1, 300 * turns)), O(curve((t) => [-Math.sqrt(t) * Math.cos(t), -Math.sqrt(t) * Math.sin(t)], 0, t1, 300 * turns))); }
      else if (kind === 4 || kind === 5) { const n = 120 + turns * 60; for (let i = 1; i <= n; i++) { const r = Math.sqrt(i), a = i * GA; if (kind === 4) items.push({ dot: [r * Math.cos(a), r * Math.sin(a), 0.32 + 0.22 * i / n] }); else { const s = 0.5 + 0.5 * i / n, ca = Math.cos(a), sa = Math.sin(a), q = (u, v) => [r * ca + u * ca - v * sa, r * sa + u * sa + v * ca]; items.push(C([q(-0.5 * s, 0), q(0, -0.36 * s), q(0.6 * s, 0), q(0, 0.36 * s)])); } }
        return { items, noLayers: true, draw: kind === 5 ? (o.draw || 3) : undefined }; }
      else if (kind === 6) { const b = 0.22; arm((t) => { const r = Math.exp(b * t); return [r * Math.cos(t), r * Math.sin(t)]; }, TAU * 1.6, 500); for (let i = 0; i < 160; i++) { const a = rs() * TAU, r = Math.pow(rs(), 0.6) * Math.exp(b * TAU * 1.6); items.push({ dot: [r * Math.cos(a), r * Math.sin(a), 0.05 + rs() * 0.12] }); } return { items, noLayers: true }; }
      else if (kind === 7) { const p = [[0, 0]]; let xx = 0, yy = 0; for (let i = 1; i <= turns * 4; i++) { const d = i * 1, dir = (i - 1) % 4; if (dir === 0) xx += d; else if (dir === 1) yy += d; else if (dir === 2) xx -= d; else yy -= d; p.push([xx, yy]); } items.push(O(p)); }
      else { const F = [1, 1]; while (F.length < 8 + Math.min(2, Math.floor(turns / 4))) F.push(F[F.length - 1] + F[F.length - 2]); let x0 = 0, y0 = 0, x1 = 1, y1 = 1; const sp = [];
        items.push(C([[0, 0], [1, 0], [1, 1], [0, 1]]));
        for (let i = 1; i < F.length; i++) { const s = F[i], dir = i % 4; let sq, cx, cy, a0;
          if (dir === 1) { sq = [[x1, y0], [x1 + s, y0], [x1 + s, y0 + s], [x1, y0 + s]]; cx = x1; cy = y0 + s; a0 = -Math.PI / 2; x1 += s; y1 = Math.max(y1, y0 + s); }
          else if (dir === 2) { sq = [[x0, y1], [x0 + s, y1], [x0 + s, y1 + s], [x0, y1 + s]]; cx = x0; cy = y1; a0 = 0; y1 += s; }
          else if (dir === 3) { sq = [[x0 - s, y1 - s], [x0, y1 - s], [x0, y1], [x0 - s, y1]]; cx = x0; cy = y1 - s; a0 = Math.PI / 2; x0 -= s; }
          else { sq = [[x0, y0 - s], [x0 + s, y0 - s], [x0 + s, y0], [x0, y0]]; cx = x0 + s; cy = y0; a0 = Math.PI; y0 -= s; }
          items.push(C(sq)); for (let j = 0; j <= 16; j++) { const t = a0 + Math.PI / 2 * j / 16; sp.push([cx + s * Math.cos(t), cy + s * Math.sin(t)]); } }
        items.forEach((it, i) => { if (i % 2) it.alt = true; }); items.push(O(sp)); return { items, noLayers: true }; }
      return { items };
    });

  // ================================================================ 7 GUILLOCHÉ
  const GK = ['rosette (banknote disc)', 'ring band', 'double band', 'star rosette', 'braided ribbon ring'];
  fam('geoguill', 'Guilloché (banknote rosettes, bands)', 'Banknote engraving: many closed waves, each shifted a little, r(θ) = R + A₁·sin(f₁θ + φ) + A₂·cos(f₂θ − 2φ)',
    [['kind', 'Kind', 0, 0, GK.length, tipL(GK), 1], ['lines', 'Lines', 0, 0, 60, '0 = by the seed (16–44); how many waves', 1], ['f1', 'Waves', 0, 0, 24, '0 = by the seed; waves round the circle', 1], ['amp', 'Depth', -50, 0, 50, 'How deep the waves are: 0 = normal']],
    (o, x, rs) => { const kind = pickL(o.kind, GK, rs), N = Math.max(4, o.lines || 16 + Math.floor(rs() * 29)), f1 = o.f1 || 4 + Math.floor(rs() * 14), f2 = 1 + Math.floor(rs() * 5) * (rs() < 0.5 ? 1 : 2), am = 1 + (o.amp || 0) / 60, items = [];
      x.note('kind', GK[kind - 1], by(o, 'kind')); x.note('lines', N, o.lines ? 'slider' : 'by the seed'); x.note('waves', f1, o.f1 ? 'slider' : 'by the seed');
      const band = (R0, A1, A2, n) => { for (let kk = 0; kk < n; kk++) { const ph = kk * TAU / n / (kind === 5 ? 2 : 1); items.push(C(polar((t) => R0 + am * (A1 * Math.sin(f1 * t + ph) + A2 * Math.cos(f2 * t - 2 * ph)), 0, TAU, 480).slice(0, -1))); } };
      if (kind === 1) band(0.55, 0.3, 0.12, N); else if (kind === 2) band(0.82, 0.12, 0.05, N); else if (kind === 3) { band(0.86, 0.1, 0.04, Math.ceil(N / 2)); band(0.5, 0.14, 0.05, Math.ceil(N / 2)); }
      else if (kind === 4) { for (let kk = 0; kk < N; kk++) { const ph = kk * TAU / N; items.push(C(polar((t) => 0.45 + am * 0.45 * Math.pow(Math.abs(Math.sin(f1 / 2 * t + ph / f1)), 0.6), 0, TAU, 900).slice(0, -1))); } }
      else band(0.8, 0.14, 0, Math.min(12, N));
      return { items, lw: 0.38, layers: o.layers || 1, draw: o.draw || (rs() < 0.75 ? 1 : 2) };
    });

  // ================================================================ 8 DIATOMS & RADIOLARIA
  const DK = ['centric diatom (rings of pores)', 'radiolarian (spines)', 'star diatom', 'pennate diatom (boat shape)', 'lattice sphere'];
  fam('geodiatom', 'Diatom & radiolarian (micro-art)', 'Ernst Haeckel-style micro shells: rings of pores, ribs, spines and lattices, all from circles and spokes',
    [['kind', 'Kind', 0, 0, DK.length, tipL(DK), 1], ['rings', 'Rings', 0, 0, 8, '0 = by the seed; rings of pores', 1], ['spokes', 'Spokes', 0, 0, 36, '0 = by the seed (8–30); ribs round the circle', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, DK, rs), R = o.rings || 3 + Math.floor(rs() * 4), S = o.spokes || 8 + 2 * Math.floor(rs() * 12), items = [];
      x.note('kind', DK[kind - 1], by(o, 'kind')); x.note('rings', R, by(o, 'rings')); x.note('spokes', S, by(o, 'spokes'));
      if (kind === 4) { const el = (t, s) => [Math.cos(t) * s, Math.sin(t) * s * 0.3 * (1 - 0.25 * Math.cos(2 * t) * 0)]; items.push(C(curve((t) => el(t, 1), 0, TAU, 200).slice(0, -1)), O([[-0.9, 0], [0.9, 0]]));
        for (let i = 1; i < S; i++) { const u = -0.92 + 1.84 * i / S, h = 0.3 * Math.sqrt(Math.max(0, 1 - u * u)); items.push(O([[u, -h * 0.92], [u, -0.03]]), O([[u, 0.03], [u, h * 0.92]])); for (let j = 1; j < R; j++) { items.push({ dot: [u + 0.92 / S, h * (j / R) * 0.85, 0.012] }, { dot: [u + 0.92 / S, -h * (j / R) * 0.85, 0.012] }); } }
        return { items, noLayers: true }; }
      items.push(C(ring(0, 0, 1, 144)));
      if (kind === 3) { const pts = Array.from({ length: S }, (_, i) => { const a = i * TAU / S, r = i % 2 ? 0.55 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }); items[0] = C(chaikin(pts, 2, 0.2)); }
      for (let i = 0; i < S; i++) { const a = i * TAU / S; items.push(O([[0.18 * Math.cos(a), 0.18 * Math.sin(a)], [0.96 * Math.cos(a), 0.96 * Math.sin(a)]])); }
      for (let j = 1; j <= R; j++) { const r = 0.2 + 0.74 * j / (R + 1), n = Math.round(S * (1 + j * 0.6)); if (kind !== 5) for (let i = 0; i < n; i++) { const a = (i + 0.5 * (j % 2)) * TAU / n; items.push({ dot: [r * Math.cos(a), r * Math.sin(a), Math.min(0.045, 1.2 * r / n)] }); } items.push(C(ring(0, 0, r, 96))); }
      items.push(C(ring(0, 0, 0.16, 40)));
      if (kind === 2) for (let i = 0; i < S; i += 2) { const a = i * TAU / S, L = 1.25 + 0.2 * (i % 4 ? 0 : 1); items.push(O([[Math.cos(a), Math.sin(a)], [L * Math.cos(a), L * Math.sin(a)]])); items.push({ dot: [L * Math.cos(a), L * Math.sin(a), 0.03] }); }
      if (kind === 5) { const n = Math.max(6, Math.round(S / 2)); for (let j = 0; j < R; j++) { const r = 0.25 + 0.7 * j / R; ngon(n, r, j * Math.PI / n).forEach((q) => items.push(C(ring(q[0], q[1], 0.42 * r * Math.PI / n, 18)))); } }
      return { items, lw: 0.7 };
    });

  // ================================================================ 9 SACRED GEOMETRY
  const QK = ['seed of life', 'flower of life', 'egg of life', 'vesica piscis', 'Metatron’s cube', 'fruit of life', 'hexagram nest', 'nine triangles (yantra-like)', 'triquetra'];
  fam('geosacred', 'Sacred geometry (flower of life, Metatron…)', 'Compass constructions: seed, flower, egg and fruit of life, vesica piscis, Metatron’s cube, nested hexagrams, nine triangles and the triquetra',
    [['kind', 'Kind', 0, 0, QK.length, tipL(QK), 1], ['frame', 'Circle round it', 0, 0, 2, '0 = by the seed; 1 no, 2 yes', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, QK, rs), fr = pick(o.frame, 2, rs), items = [], cir = (cx, cy, r) => items.push(C(ring(cx, cy, r, 96)));
      x.note('kind', QK[kind - 1], by(o, 'kind'));
      const hexC = (rings) => { const out = [[0, 0]]; for (let q = -rings; q <= rings; q++) for (let r = -rings; r <= rings; r++) { const s = -q - r; if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) > rings || (q === 0 && r === 0)) continue; out.push([q + r / 2, r * Math.sqrt(3) / 2]); } return out; };
      if (kind === 1) { cir(0, 0, 1); ngon(6, 1, 0).forEach((q) => cir(q[0], q[1], 1)); if (fr === 2) cir(0, 0, 2); }
      else if (kind === 2) { hexC(2).forEach((q) => cir(q[0], q[1], 1)); cir(0, 0, 3); }
      else if (kind === 3) { cir(0, 0, 1); ngon(6, 2, 0).forEach((q) => cir(q[0], q[1], 1)); if (fr === 2) cir(0, 0, 3); }
      else if (kind === 4) { cir(-0.5, 0, 1); cir(0.5, 0, 1); if (fr === 2) items.push(C([[0, -0.87], [0.5, 0], [0, 0.87], [-0.5, 0]])); }
      else if (kind === 5 || kind === 6) { const P13 = [[0, 0], ...ngon(6, 2, -Math.PI / 2), ...ngon(6, 4, -Math.PI / 2)]; P13.forEach((q) => cir(q[0], q[1], 1));
        if (kind === 5) for (let i = 0; i < 13; i++) for (let j = i + 1; j < 13; j++) items.push(O([P13[i], P13[j]])); if (fr === 2) cir(0, 0, 5); }
      else if (kind === 7) { for (let i = 0; i < 5; i++) { const R = Math.pow(0.58, i); items.push(C(ngon(3, R, -Math.PI / 2 + (i % 2) * Math.PI / 6 * 0)), A(ngon(3, R, Math.PI / 2))); } if (fr === 2) cir(0, 0, 1.06); }
      else if (kind === 8) { const T = [[-0.9, 0.62, 0.9, 0.62, 0, -0.98], [-0.78, 0.36, 0.78, 0.36, 0, -0.62], [-0.62, 0.1, 0.62, 0.1, 0, -0.34], [-0.42, -0.14, 0.42, -0.14, 0, -0.1], [-0.9, -0.5, 0.9, -0.5, 0, 0.96], [-0.74, -0.24, 0.74, -0.24, 0, 0.6], [-0.56, 0.02, 0.56, 0.02, 0, 0.34], [-0.36, 0.24, 0.36, 0.24, 0, 0.12], [-0.22, -0.32, 0.22, -0.32, 0, 0.16]];
        T.forEach((t, i) => items.push((i % 2 ? A : C)([[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]]))); cir(0, 0, 1.08); if (fr === 2) { const n = 16; for (let i = 0; i < n; i++) { const a = i * TAU / n, w = Math.PI / n; items.push(C([[1.12 * Math.cos(a - w), 1.12 * Math.sin(a - w)], [1.4 * Math.cos(a), 1.4 * Math.sin(a)], [1.12 * Math.cos(a + w), 1.12 * Math.sin(a + w)]])); } } }
      else { const lens = (a) => { const T = [Math.cos(a), Math.sin(a)], B = [-0.42 * T[0], -0.42 * T[1]], c = 1.42, h = 0.27 * c, rho = (c * c / 4 + h * h) / (2 * h), nx = -T[1], ny = T[0], mx = (B[0] + T[0]) / 2, my = (B[1] + T[1]) / 2, p = [];   // a pointed loop (two arcs) from behind the centre to the tip, so the three loops interlace
          [1, -1].forEach((sd) => { const cx = mx - sd * nx * (rho - h), cy = my - sd * ny * (rho - h), t0 = Math.atan2(B[1] - cy, B[0] - cx); let t1 = Math.atan2(T[1] - cy, T[0] - cx); while (t1 - t0 > Math.PI) t1 -= TAU; while (t1 - t0 < -Math.PI) t1 += TAU; const arc = curve((t) => [cx + rho * Math.cos(t), cy + rho * Math.sin(t)], t0, t1, 48); p.push(...(sd > 0 ? arc : arc.reverse())); }); return p; };
        [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].forEach((a) => items.push(C(lens(a)))); if (fr === 2) cir(0, 0, 0.5); }
      return { items, lw: 0.75, layers: o.layers || 1 };
    });

  // ================================================================ 10 PATTERN TILES
  const TK = ['Truchet arcs', 'Truchet maze (diagonals)', 'checker', 'hexagon grid', 'triangles', 'eight-point stars', 'dots grid', 'waves', 'chevrons', 'scales (fish scale)'];
  const FRM = ['circle', 'square', 'hexagon', 'shield', 'heart'];
  fam('geotile', 'Pattern tile (Truchet, hex, stars…)', 'A repeating pattern cut to a shape: Truchet arcs and mazes, checker, hexagons, triangles, eight-point stars, dots, waves, chevrons and scales',
    [['kind', 'Pattern', 0, 0, TK.length, tipL(TK), 1], ['frame', 'Shape', 0, 0, FRM.length, tipL(FRM), 1], ['cells', 'Cells', 0, 0, 14, '0 = by the seed (4–10); cells across', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, TK, rs), fr = pickL(o.frame, FRM, rs), n = Math.max(2, o.cells || 4 + Math.floor(rs() * 7)), s = 2 / n, items = [];
      x.note('pattern', TK[kind - 1], by(o, 'kind')); x.note('shape', FRM[fr - 1], by(o, 'frame')); x.note('cells', n, by(o, 'cells'));
      const box = fr === 1 ? ring(0, 0, 1, 120) : fr === 2 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : fr === 3 ? ngon(6, 1, 0) : fr === 4 ? [[-0.9, -1], [0.9, -1], [0.9, 0.1], ...curve((t) => [0.9 * Math.cos(t), 0.1 + 0.9 * Math.sin(t) * 1.0], 0, Math.PI, 40).slice(1), [-0.9, 0.1]]
        : curve((t) => [Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 - 0.1], 0, TAU, 160);
      const g0 = -1 - s, g1 = 1 + s;
      if (kind === 1 || kind === 2) { for (let i = 0; i < n + 2; i++) for (let j = 0; j < n + 2; j++) { const x0 = g0 + i * s, y0 = g0 + j * s, f = rs() < 0.5;
        if (kind === 2) items.push(O(f ? [[x0, y0], [x0 + s, y0 + s]] : [[x0 + s, y0], [x0, y0 + s]]));
        else { const a = f ? [[x0, y0, 0], [x0 + s, y0 + s, Math.PI]] : [[x0 + s, y0, Math.PI / 2], [x0, y0 + s, -Math.PI / 2]]; a.forEach(([cx, cy, a0]) => items.push(O(curve((t) => [cx + s / 2 * Math.cos(t), cy + s / 2 * Math.sin(t)], a0, a0 + Math.PI / 2, 12)))); } } }
      else if (kind === 3) { for (let i = 0; i < n + 2; i++) for (let j = 0; j < n + 2; j++) { const x0 = g0 + i * s, y0 = g0 + j * s; items.push(((i + j) % 2 ? A : C)([[x0, y0], [x0 + s, y0], [x0 + s, y0 + s], [x0, y0 + s]])); } }
      else if (kind === 4) { const r = s * 0.58; for (let i = -1; i < n * 1.3 + 2; i++) for (let j = -1; j < n * 1.3 + 2; j++) { const cx = -1.2 + i * r * 1.5, cy = -1.2 + j * r * Math.sqrt(3) + (i % 2) * r * Math.sqrt(3) / 2; items.push(((i * 2 + j) % 3 ? C : A)(ngon(6, r * 0.97, 0, cx, cy))); } }
      else if (kind === 5) { const h = s * Math.sqrt(3) / 2; for (let j = -1; j < n * 1.2 + 2; j++) for (let i = -2; i < n * 2 + 3; i++) { const x0 = -1.2 + i * s / 2 + (j % 2) * s / 2, y0 = -1.2 + j * h, up = i % 2 === 0; items.push((up ? C : A)(up ? [[x0, y0 + h], [x0 + s / 2, y0], [x0 + s, y0 + h]] : [[x0, y0], [x0 + s, y0], [x0 + s / 2, y0 + h]])); } }
      else if (kind === 6) { for (let i = 0; i < n + 2; i++) for (let j = 0; j < n + 2; j++) { const cx = g0 + (i + 0.5) * s, cy = g0 + (j + 0.5) * s, st = Array.from({ length: 16 }, (_, k2) => { const R = k2 % 2 ? s * 0.27 : s * 0.48, a = k2 * Math.PI / 8 + Math.PI / 8; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; }); items.push(C(st)); items.push(A([[cx + s / 2, cy - s * 0.18], [cx + s * 0.68, cy], [cx + s / 2, cy + s * 0.18], [cx + s * 0.32, cy]])); } }
      else if (kind === 7) { for (let i = 0; i < n + 2; i++) for (let j = 0; j < n + 2; j++) items.push({ dot: [g0 + (i + 0.5) * s + (j % 2) * s / 2, g0 + (j + 0.5) * s, s * (0.18 + 0.12 * ((i + j) % 3 === 0))] }); }
      else if (kind === 8) { for (let j = 0; j < n * 2 + 3; j++) { const y0 = g0 + j * s / 2; items.push(O(curve((t) => [t, y0 + s * 0.22 * Math.sin(t * Math.PI / s)], g0, g1, 160))); } }
      else if (kind === 9) { for (let j = 0; j < n * 2 + 3; j++) { const y0 = g0 + j * s / 2, p = []; for (let i = 0; i <= n * 2 + 4; i++) p.push([g0 + i * s / 2, y0 + (i % 2 ? s * 0.3 : 0)]); items.push(O(p)); } }
      else { for (let j = n + 2; j >= 0; j--) for (let i = 0; i < n + 3; i++) { const cx = g0 + i * s + (j % 2) * s / 2, cy = g0 + j * s * 0.5; items.push(((i + j) % 2 ? A : C)([...curve((t) => [cx + s / 2 * Math.cos(t), cy + s / 2 * Math.sin(t)], 0, Math.PI, 16)])); } }
      return { items, box, noLayers: true, lw: 0.8, draw: o.draw || (kind === 3 || kind === 10 ? 2 : [1, 3, 3][Math.floor(rs() * 3)]) };
    }, { skip: ['layers', 'twist'] });

  // ================================================================ 11 FRACTALS
  const FK = ['Koch snowflake', 'Koch anti-snowflake', 'Sierpiński triangle', 'Sierpiński carpet', 'dragon curve', 'Hilbert curve', 'Pythagoras tree', 'H-tree', 'Lévy C curve', 'fractal tree', 'Vicsek cross', 'Minkowski island'];
  const FMAX = [5, 5, 6, 4, 13, 6, 9, 8, 12, 10, 4, 3];
  fam('geofractal', 'Fractal (Koch, Sierpiński, dragon, Hilbert…)', 'Shapes made of smaller copies of themselves: Koch snowflakes, Sierpiński triangle and carpet, dragon, Hilbert and Lévy curves, Pythagoras and fractal trees, H-tree, Vicsek cross, Minkowski island',
    [['kind', 'Kind', 0, 0, FK.length, tipL(FK), 1], ['depth', 'Depth', 0, 0, 13, '0 = by the seed; how many times it repeats inside itself (each kind has its own limit)', 1]],
    (o, x, rs) => { const kind = pickL(o.kind, FK, rs), mx = FMAX[kind - 1], dep = Math.min(mx, o.depth || Math.max(1, mx - Math.floor(rs() * 3))), items = [];
      x.note('kind', FK[kind - 1], by(o, 'kind')); x.note('depth', dep, o.depth ? (o.depth > mx ? 'slider (limit ' + mx + ')' : 'slider') : 'by the seed');
      const koch = (a, b, d, inv) => { if (d === 0) return [a]; const dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, p1 = [a[0] + dx, a[1] + dy], p3 = [a[0] + 2 * dx, a[1] + 2 * dy], sg = inv ? -1 : 1, p2 = [p1[0] + dx * 0.5 - sg * dy * Math.sqrt(3) / 2, p1[1] + dy * 0.5 + sg * dx * Math.sqrt(3) / 2]; return [...koch(a, p1, d - 1, inv), ...koch(p1, p2, d - 1, inv), ...koch(p2, p3, d - 1, inv), ...koch(p3, b, d - 1, inv)]; };
      if (kind === 1 || kind === 2) { const V = ngon(3, 1, -Math.PI / 2).reverse(), p = []; for (let i = 0; i < 3; i++) p.push(...koch(V[i], V[(i + 1) % 3], dep, kind === 2)); items.push(C(p)); }
      else if (kind === 3) { const tri = (a, b, c, d) => { if (d === 0) { items.push(C([a, b, c])); return; } const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(a, b), bc = m(b, c), ca = m(c, a); tri(a, ab, ca, d - 1); tri(ab, b, bc, d - 1); tri(ca, bc, c, d - 1); }; const V = ngon(3, 1, -Math.PI / 2); tri(V[0], V[1], V[2], dep); return { items, draw: o.draw || 2 }; }
      else if (kind === 4 || kind === 11) { const sq = (x0, y0, w, d) => { if (d === 0) { items.push(C([[x0, y0], [x0 + w, y0], [x0 + w, y0 + w], [x0, y0 + w]])); return; } const t = w / 3; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (kind === 4 ? (i === 1 && j === 1) : (i + j) % 2 === 1) continue; sq(x0 + i * t, y0 + j * t, t, d - 1); } }; sq(-1, -1, 2, dep); return { items, draw: o.draw || 2 }; }
      else if (kind === 5 || kind === 9) { let p = [[0, 0], [1, 0]]; for (let d = 0; d < dep; d++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], mx2 = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = (b[0] - a[0]) / 2, dy = (b[1] - a[1]) / 2, sg = kind === 9 ? 1 : (i % 2 ? -1 : 1); q.push([mx2 - sg * dy, my + sg * dx], b); } p = q; } items.push(O(p)); return { items, lw: 0.7 }; }
      else if (kind === 6) { const n = 1 << dep, p = []; for (let i = 0; i < n * n; i++) { let t = i, xx = 0, yy = 0; for (let s = 1; s < n; s *= 2) { const rx = 1 & (t / 2), ry = 1 & (t ^ rx); if (ry === 0) { if (rx === 1) { xx = s - 1 - xx; yy = s - 1 - yy; } const tt = xx; xx = yy; yy = tt; } xx += s * rx; yy += s * ry; t = Math.floor(t / 4); } p.push([xx, yy]); } items.push(O(p)); return { items, lw: 0.7 }; }
      else if (kind === 7) { const tree = (a, b, d) => { const dx = b[0] - a[0], dy = b[1] - a[1], c = [b[0] - dy, b[1] + dx], e = [a[0] - dy, a[1] + dx]; items.push((d % 2 ? A : C)([a, b, c, e])); if (d >= dep) return; const m = [e[0] + (dx - dy) / 2, e[1] + (dy + dx) / 2]; tree(e, m, d + 1); tree(m, c, d + 1); }; tree([-0.5, 0], [0.5, 0], 0); items.forEach((it) => { it.p = it.p.map((q) => [q[0], -q[1]]); }); return { items, draw: o.draw || 3 }; }
      else if (kind === 8) { const h = (cx, cy, L, d, hor) => { if (d === 0) return; const a = hor ? [cx - L, cy] : [cx, cy - L], b = hor ? [cx + L, cy] : [cx, cy + L]; items.push(O([a, b])); h(a[0], a[1], L / Math.SQRT2, d - 1, !hor); h(b[0], b[1], L / Math.SQRT2, d - 1, !hor); }; h(0, 0, 1, dep, true); return { items, lw: 0.8 }; }
      else if (kind === 10) { const br = (x0, y0, a, L, d) => { const x1 = x0 + L * Math.cos(a), y1 = y0 + L * Math.sin(a); items.push(O([[x0, y0], [x1, y1]])); if (d >= dep) { items.push({ dot: [x1, y1, 0.02 + L * 0.12] }); return; } const sp = 0.38 + rs() * 0.2; br(x1, y1, a - sp, L * (0.68 + rs() * 0.08), d + 1); br(x1, y1, a + sp, L * (0.68 + rs() * 0.08), d + 1); }; br(0, 0, -Math.PI / 2, 1, 1); return { items, noLayers: true, lw: 0.9 }; }
      else { const seg = (a, b, d) => { if (d === 0) return [a]; const dx = (b[0] - a[0]) / 4, dy = (b[1] - a[1]) / 4, nx = -dy, ny = dx, P = [a, [a[0] + dx, a[1] + dy], [a[0] + dx + nx, a[1] + dy + ny], [a[0] + 2 * dx + nx, a[1] + 2 * dy + ny], [a[0] + 2 * dx, a[1] + 2 * dy], [a[0] + 2 * dx - nx, a[1] + 2 * dy - ny], [a[0] + 3 * dx - nx, a[1] + 3 * dy - ny], [a[0] + 3 * dx, a[1] + 3 * dy], b]; let out = []; for (let i = 0; i < 8; i++) out = out.concat(seg(P[i], P[i + 1], d - 1)); return out; };
        const V = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = []; for (let i = 0; i < 4; i++) p.push(...seg(V[i], V[(i + 1) % 4], dep)); items.push(C(p)); }
      return { items };
    });
})();

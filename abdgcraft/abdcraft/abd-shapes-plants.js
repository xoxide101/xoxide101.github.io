/* ABDCraft shape plugins, set 2: plants for general use, with more detail.
   · Flowers seen from above (rose, peony, daisy, sunflower, water lily, dahlia, poppy, hibiscus): one generator, rings of
     petals from the outside in (shaded towards the centre, cupped tips, ruffled edges, veins) over leaves or a lily pad,
     with a centre of a disc, seeds, stamens, a rose bud spiral or a poppy pod. Each kind is the same maths with its own
     starting settings: every slider works on every kind.
   · Tree from above (bonsai in its pot, park or map trees), shrub, conifer (spruce, fir, cypress, pine), palm tree, and
     single leaves (plain, maple, oak, monstera, fern, ginkgo, heart).
   Same plugin form as abd-shapes-nature.js: base(o, x) = hidden construction geometry, parts = layers bottom → top. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2, P, poly, circ, dk, smoothLoop } = ABD_geo.lib;
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  // golden growth (2026-12-26): plants place each new part 137.508° (the golden angle) round from the last, and petal counts are
  // Fibonacci numbers; PHI = 1.618…, the golden ratio. Used by the flowers (petals and leaves) and the trees and shrubs from above
  const PHI = (1 + Math.sqrt(5)) / 2, GA = 360 * (2 - PHI), FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  const fibNear = (n) => FIB.reduce((b, f) => (Math.abs(f - n) < Math.abs(b - n) ? f : b), FIB[0]);
  // balance: golden growth makes each part a little smaller than the one before, so the big ones bunch on one side and the plant leans.
  // Find where the weight sits (each part's size² in its direction) and shrink the parts on the heavy side, grow the light side, until centred
  const balance = (L, ang, get, set, k = 1) => { if (k <= 0) return; for (let it = 0; it < 3; it++) { let mx = 0, my = 0, tot = 0; L.forEach((q) => { const w = get(q) * get(q), a = ang(q) * RAD; mx += w * Math.cos(a); my += w * Math.sin(a); tot += w; }); if (!tot) return;
      mx /= tot; my /= tot; L.forEach((q) => { const a = ang(q) * RAD; set(q, get(q) * Math.max(0.6, 1 - 0.9 * k * (Math.cos(a) * mx + Math.sin(a) * my))); }); } };
  const angTo = (a, b, t) => { const d = ((b - a) % 360 + 540) % 360 - 180; return a + d * t; };   // a turned toward b by t (the short way)
  const pol = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const at = (x, y, a, s) => `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(a)})">${s}</g>`;
  const hx = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const n = m ? parseInt(m[1], 16) : 0x888888; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const one = (c) => [].concat(c)[0];
  const ellR = (cx, cy, rx, ry, deg) => { const a = deg * RAD, dx = rx * Math.cos(a), dy = rx * Math.sin(a); return `M${P(cx - dx, cy - dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${P(cx + dx, cy + dy)}A${r2(rx)} ${r2(ry)} ${r2(deg)} 1 0 ${P(cx - dx, cy - dy)}Z`; };
  // a thin pointed leaf from p along angle a, in page coordinates (so many can share one path)
  const blade = (p, a, len, wd) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => P(p[0] + c * u - s * v, p[1] + s * u + c * v); return `M${q(0, 0)}Q${q(len * 0.45, -wd)} ${q(len, 0)}Q${q(len * 0.45, wd)} ${q(0, 0)}Z`; };
  const quad = (a, c, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  function ribbon(pts, w0, w1) { const A = [], B = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, hw = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2;
      A.push([p[0] - dy / n * hw, p[1] + dx / n * hw]); B.push([p[0] + dy / n * hw, p[1] - dx / n * hw]); }); return poly([...A, ...B.reverse()], true); }
  function clump(cx, cy, R, n, jag, r) { const tips = Array.from({ length: n }, (_, k) => pol(cx, cy, R * (0.85 + 0.3 * r()), (k + r() * 0.4) * TAU / n));
    let d = `M${P(tips[0][0], tips[0][1])}`; for (let k = 0; k < n; k++) { const a = tips[k], b = tips[(k + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += `Q${P(cx + (m[0] - cx) * (1 - jag), cy + (m[1] - cy) * (1 - jag))} ${P(b[0], b[1])}`; } return d + 'Z'; }
  // one clump of foliage: 0 leafy (jagged), 1 small leaves (bonsai), 2 round puffs, 3 needle tuft
  function bunch(style, cx, cy, R, r, jag) {
    if (style === 1) { let d = ''; for (let k = 0; k < 9; k++) { const a = r() * TAU, rr = R * 0.62 * Math.sqrt(r()); d += ellR(cx + rr * Math.cos(a), cy + rr * Math.sin(a), R * 0.3, R * 0.15, a / RAD + (r() - 0.5) * 60); } return d; }
    if (style === 2) { let d = circ(cx, cy, R * 0.62); for (let k = 0; k < 5; k++) { const p = pol(cx, cy, R * 0.45, k * TAU / 5 + r()); d += circ(p[0], p[1], R * 0.42); } return d; }
    if (style === 3) return clump(cx, cy, R, 18, 0.6, r);
    return clump(cx, cy, R, 9 + Math.floor(r() * 3), jag, r);
  }
  // black and white: overlapping clumps as one clean silhouette (a thick black outline, then the same shapes in white over it)
  const sil = (x, d, c) => (x.mode === 'bw' ? `<path d="${d}" fill="#fff" stroke="#111" stroke-width="${r2(x.w * 2)}" stroke-linejoin="round"/><path d="${d}" fill="#fff"/>` : x.F(d, c));
  // colour-only shading overlays (bounding-box gradients, so they follow each petal or leaf however it is turned)
  const gradPetal = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient></defs>`;
  const gradLeaf = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  const gradSide = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  const tone = (x, c, k) => (x.mode === 'colour' ? mix(one(c), k > 0 ? '#ffffff' : '#000000', Math.abs(k)) : one(c));   // a lighter or darker line colour (colour mode)

  // ================================================================ FLOWERS FROM ABOVE
  function petalPts(shape, L, W, ru, ph, s0) {
    const N = ru > 0.15 ? 16 : 9, notch = shape === 2 || shape === 3;
    const f = [(t) => Math.pow(Math.sin(Math.PI * Math.min(t, 0.995)), 0.55), (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 1.05), (t) => Math.pow(Math.sin(Math.PI * (0.08 + t * 0.8)), 0.5),
      (t) => Math.min(1, t * 6 + 0.15) * Math.sqrt(Math.max(0, 1 - Math.pow(t * 0.97, 10))), (t) => Math.pow(Math.sin(Math.PI * Math.min(t, 0.995)), 0.5), (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 1.5),
      (t) => (t < 0.3 ? 0.12 + t * 0.45 : 0.255 + 0.745 * Math.pow(Math.sin(Math.PI * Math.min(0.995, 0.08 + (t - 0.3) / 0.7 * 0.92)), 0.6))][shape] || ((t) => Math.sin(Math.PI * t));
    const side = (sg, p) => Array.from({ length: N }, (_, i) => { const t = (i + 1) / N; return [s0 + (L - s0) * t, sg * W * f(t) * (1 + ru * 0.22 * Math.sin(t * Math.PI * 7 + p) * t)]; });
    const top = side(-1, ph), bot = side(1, ph + 1.7).reverse(); if (!notch) bot.shift();
    return [[s0, 0], ...top, ...(notch ? [[L - (L - s0) * 0.13, 0]] : []), ...bot];
  }
  function petal(x, p, col, gid, s0) { const o = x.o, sh = Math.max(0, Math.min(6, o.shape)), d = smoothLoop(petalPts(sh, p.len, p.wd, (o.ruffle + (sh === 4 ? 45 : 0)) / 100, p.ph, s0)); let s = x.F(d, col);
    if (x.mode === 'colour' && o.shade > 0) s += `<path d="${d}" fill="url(#${gid})" opacity="${r2(o.shade / 100)}"/>`;
    if (o.veins > 0) { const nv = 1 + Math.round(o.veins / 30); let v = ''; for (let k = -nv; k <= nv; k++) { const e = k / (nv + 0.5); v += `M${r2(s0 + 2)} 0Q${r2(p.len * 0.5)} ${r2(e * p.wd * 0.45)} ${r2(p.len * 0.86)} ${r2(e * p.wd * 0.75)}`; } s += x.L2(v, tone(x, col, -0.28), x.w * 0.3); }
    if (sh === 5) s += x.L2(`M${r2(s0 + 2)} 0L${r2(p.len * 0.9)} 0`, tone(x, col, -0.3), x.w * 0.45);
    if (o.cup > 0) { const xa = s0 + (p.len - s0) * 0.74, hw = p.wd * 0.72; s += x.L2(`M${r2(xa)} ${r2(-hw)}Q${r2(xa + (p.len - xa) * 1.1 * o.cup / 100)} 0 ${r2(xa)} ${r2(hw)}`, tone(x, col, 0.5), x.w * 0.55); }
    // the eye: a second colour at the petal’s base, fading out (the bullseye bees see); nectar lines from the centre over it
    if (o.eye > 0 && x.geo.eyeId) s += `<path d="${d}" fill="url(#${x.geo.eyeId})"/>`;
    if (o.guides > 0) { const ng = 2 + Math.round(o.guides / 25), reach = s0 + (p.len - s0) * Math.max(0.3, Math.min(0.7, (o.eye || 30) / 100 + 0.15)); let v = '';
      for (let k = -ng; k <= ng; k++) { const e = k / (ng + 0.6); v += `M${r2(s0 + 1)} ${r2(e * p.wd * 0.12)}Q${r2(s0 + (reach - s0) * 0.55)} ${r2(e * p.wd * 0.4)} ${r2(reach * (1 - Math.abs(e) * 0.25))} ${r2(e * p.wd * 0.55)}`; }
      s += x.L2(v, x.geo.eyeLine || tone(x, col, -0.45), x.w * (0.25 + o.guides / 400)); }
    // pinwheel: the petal leans like a propeller blade (frangipani, periwinkle)
    if (o.pin) s = `<g transform="skewY(${r2(o.pin * 0.32)})">${s}</g>`;
    return at(100, 100, p.a, s); }
  const BS = (d) => [['rings', 'Petal rings', 1, d.rings, 10, 'Rings of petals, from the outside in', 1], ['petals', 'Petals', 3, d.petals, 40, 'Petals in the outer ring', 1],
    ['grow', 'More inside', -40, d.grow || 0, 40, 'How the petal count changes ring by ring (− fewer inside, + more)'], ['size', 'Size', 40, d.size, 96, 'How big the flower is'],
    ['shrink', 'Ring step', 40, d.shrink || 72, 95, 'Each ring’s size, in % of the ring outside it'], ['wide', 'Petal width', 10, d.wide, 130, 'How wide the petals are'],
    ['shape', 'Petal shape', 0, d.shape, 6, 'Round, pointed, heart (notched), strap (daisy), frilled, rolled, clawed (a narrow stalk then a broad blade: carnation, phlox)', 1], ['ruffle', 'Ruffle', 0, d.ruffle || 0, 100, 'Wavy petal edges'],
    ['cup', 'Cupped', 0, d.cup || 0, 100, 'Petal tips curl up (a light lip line)'], ['shade', 'Shading', 0, d.shade == null ? 60 : d.shade, 100, 'Darker towards the centre (colour)'],
    ['veins', 'Veins', 0, d.veins || 0, 100, 'Lines on the petals'], ['twist', 'Stagger', 0, d.twist == null ? 50 : d.twist, 100, 'How each ring turns against the one outside it'],
    ['sym', 'Two-sided', 0, d.sym || 0, 100, 'Symmetry: 0 = radial (actinomorphic, the same all round, like a cranesbill); up = two-sided (zygomorphic, like a violet, pansy or orchid): the lower petals larger, the upper smaller, mirrored left and right'],
    ['pin', 'Pinwheel', -100, d.pin || 0, 100, 'Petals lean like a propeller (frangipani, periwinkle, mandevilla): − one way, + the other'],
    ['eye', 'Eye', 0, d.eye || 0, 90, 'A second colour at the base of every petal (desert rose, periwinkle, black-eyed Susan, pansy face): how far out it reaches'],
    ['guides', 'Nectar lines', 0, d.guides || 0, 100, 'Fine lines from the centre over the petal bases (geranium, azalea, violet: the guides bees follow)'],
    ['bal', 'Balance', 0, 70, 100, 'Nature is never quite even: 0 = the raw golden growth (it leans to one side), 100 = weighed and centred; in between keeps a natural lean'], 
    ['golden', 'Golden growth', 0, d.golden == null ? 100 : d.golden, 100, 'How the plant grows: 100 = like a real flower, every petal 137.5° (the golden angle) round from the last, a little smaller each time, in one spiral with Fibonacci petal counts (3, 5, 8, 13, 21, 34); 0 = even rings'],
    ['centre', 'Centre', 0, d.centre, 8, 'None, disc, seeds (sunflower), stamens, rose bud spiral, poppy pod, domed florets (daisy), trumpet crown (coronate: daffodil), tube throat (salverform / funnel: phlox, periwinkle, morning glory)', 1], ['crad', 'Centre size', 0, d.crad, 45, 'The centre’s size'],
    ['leaves', 'Leaves', 0, d.leaves || 0, 8, 'Leaves showing behind', 1], ['leaf', 'Leaf size', 20, d.leaf || 45, 70, 'How far the leaves reach'], ['pad', 'Lily pad', 0, d.pad || 0, 1, 'A lily pad behind', 1]];
  function bloomBase(o, x) { const g = { R: o.size, rings: [], cr: o.crad * o.size / 90, spin: x.r() * TAU }; let r = o.size;
    const G = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100)), step = o.shrink / 100; let q = 0;   // q: the petal’s number in the whole spiral
    for (let i = 0; i < o.rings; i++) { let n = Math.max(3, Math.round(o.petals * Math.pow(1 + o.grow / 100, i))); if (G >= 0.5) n = Math.max(3, fibNear(n));
      const off = i * (o.twist / 100) * (360 / n) + x.j(10);
      g.rings.push({ r, ps: Array.from({ length: n }, (_, k) => {
        const even = off + k * 360 / n + x.j(360 / n * 0.2 * (1 - 0.7 * G)) - 90, gold = (q++) * GA - 90 + x.j(4);
        const len = r * Math.pow(step, G * k / n) * (1 + x.j(0.12 * (1 - 0.5 * G)));   // golden: each petal a step smaller, so the rings run into one spiral
        return { a: angTo(even, gold, G), len, wd: Math.min(len * o.wide / 100 * 0.5, len * 1.1) * (1 + x.j(0.12)), ph: x.r() * 6 }; }) });
      // a single whorl (one or two rings: daisy, sunflower) stands evenly like the real thing: the golden angle decides each petal’s turn
      // (its size), and the petals keep even places in the order the golden angle visits them
      if (o.rings <= 2 && G > 0) { const ps = g.rings[g.rings.length - 1].ps, ord = ps.map((p, k) => [((p.a + 90) % 360 + 360) % 360, k]).sort((u, v) => u[0] - v[0]);
        ord.forEach(([, k], rank) => { ps[k].a = angTo(ps[k].a, off + rank * 360 / n - 90 + x.j(360 / n * 0.08), G); }); }
      r *= step; if (r < 4 || (i && r < g.cr * 0.8)) break; }
    // two-sided (zygomorphic): even places with one petal straight down (the lip), lower petals larger, upper ones smaller, mirrored
    g.rings.forEach((rg) => { if (rg.ps.length > 2) balance(rg.ps, (p) => p.a, (p) => p.len, (p, v) => { p.len = v; }, (o.bal == null ? 70 : o.bal) / 100); });   // no leaning flowers
    const Sy = Math.max(0, Math.min(1, (o.sym || 0) / 100));
    if (Sy > 0) g.rings.forEach((rg) => { const n = rg.ps.length; rg.ps.forEach((p, k) => { p.a = angTo(p.a, 90 + k * 360 / n, Math.min(1, Sy * 1.6)); const f = Math.cos((p.a - 90) * RAD);
      p.len *= 1 + Sy * 0.42 * f; p.wd *= 1 + Sy * 0.35 * f; }); });
    return g; }
  const ringsDraw = (which) => (x) => { const g = x.geo; if (x.o.eye > 0 && !g.eyeId) { g.eyeId = x.uid + 'e'; g.eyeCol = x.mode === 'colour' ? one(x.colOf('eye') || '#7a1030') : '#777777'; g.eyeLine = x.mode === 'colour' ? mix(g.eyeCol, '#000000', 0.35) : '#333333'; } const n = g.rings.length, half = Math.ceil(n / 2), cO = one(x.colOf('outer')), cI = one(x.colOf('inner')), gid = x.uid + 'g'; let s = '';
    g.rings.forEach((rg, i) => { if (which === 'outer' ? i >= half : i < half) return; const col = mix(cO, cI, n > 1 ? i / (n - 1) : 0), s0 = Math.min(rg.r * 0.25, g.cr * 0.5); rg.ps.forEach((p) => { s += petal(x, p, col, gid, s0); }); });
    const eg = g.eyeId && which === 'outer' ? `<defs><linearGradient id="${g.eyeId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${g.eyeCol}"/><stop offset="${r2(Math.max(0.05, x.o.eye / 100 * 0.7))}" stop-color="${g.eyeCol}" stop-opacity=".95"/><stop offset="${r2(Math.min(1, x.o.eye / 100 * 1.05 + 0.05))}" stop-color="${g.eyeCol}" stop-opacity="0"/></linearGradient></defs>` : '';
    return s ? eg + (x.mode === 'colour' ? gradPetal(gid) : '') + s : ''; };
  const BLOOM_PARTS = [
    { id: 'pad', l: 'Lily pad', tip: 'A lily pad behind (the Lily pad slider)', draw: (x, c) => { if (!x.o.pad) return ''; const rp = Math.min(97, x.geo.R * 1.12), a = 70 * RAD, wv = 0.2; let v = '';
      for (let k = 1; k < 14; k++) { const t = a + wv + k * (TAU - 2 * wv) / 14; v += `M100 100L${P(...pol(100, 100, rp * 0.93, t))}`; }
      return x.F(`M100 100L${P(...pol(100, 100, rp, a + wv))}A${r2(rp)} ${r2(rp)} 0 1 1 ${P(...pol(100, 100, rp, a - wv))}Z`, c) + x.L2(v, tone(x, c, -0.25), x.w * 0.45); } },
    { id: 'leaves', l: 'Leaves', tip: 'Leaves behind the flower', draw: (x, c) => { const o = x.o, g = x.geo, n = o.leaves; if (!n) return ''; const r0 = g.R * 0.4, len = Math.min(g.R * o.leaf / 100 * 1.5, 98 - r0), gid = x.uid + 'g'; let s = '';
      const G = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100));   // golden: leaves come round the stem at 137.5°, the later ones smaller
      for (let k = 0; k < n; k++) { const a = angTo(-90 + 360 / n * (k + 0.5) + x.j(25) + (x.r() - 0.5) * 14, -60 + k * GA + x.j(6), G), L = len * (0.85 + 0.3 * x.r()) * (1 - G * 0.3 * k / Math.max(1, n)), W = L * 0.3, d = `M0 0C${P(L * 0.3, -W)} ${P(L * 0.72, -W * 0.62)} ${P(L, 0)}C${P(L * 0.72, W * 0.62)} ${P(L * 0.3, W)} 0 0Z`;
        let v = `M2 0L${r2(L * 0.92)} 0`; for (let q = 1; q <= 4; q++) { const xv = L * q / 5.5; v += `M${r2(xv)} 0l${r2(L * 0.12)} ${r2(-W * 0.55)}M${r2(xv)} 0l${r2(L * 0.12)} ${r2(W * 0.55)}`; }
        s += at(100, 100, a, `<g transform="translate(${r2(r0)} 0)">${x.F(d, c)}${x.mode === 'colour' ? `<path d="${d}" fill="url(#${gid})"/>` : ''}${x.L2(v, tone(x, c, -0.3), x.w * 0.4)}</g>`); }
      return (x.mode === 'colour' ? gradLeaf(gid) : '') + s; } },
    { id: 'outer', l: 'Outer petals', tip: 'The outer rings of petals (their colour blends into the inner petals’ colour)', draw: ringsDraw('outer') },
    { id: 'inner', l: 'Inner petals', tip: 'The inner rings of petals', draw: ringsDraw('inner') },
    { id: 'centre', l: 'Centre', tip: 'The centre: disc, seed head, rose bud or poppy blotch', draw: (x, c) => { const g = x.geo, k = x.o.centre, cr = g.cr; if (!k || cr < 1) return '';
      if (k === 4) { let s = ''; for (let i = 0; i < 7; i++) { const rk = cr * (1 - i * 0.12), a0 = i * 2.4 + g.spin, a1 = a0 + 3.5, p0 = pol(100, 100, rk, a0), p1 = pol(100, 100, rk, a1), col = tone(x, c, -i * 0.06);
          s += x.F(`M${P(...p0)}A${r2(rk)} ${r2(rk)} 0 1 1 ${P(...p1)}A${r2(rk * 1.6)} ${r2(rk * 1.6)} 0 0 0 ${P(...p0)}Z`, col) + x.L2(`M${P(...pol(100, 100, rk * 0.9, a0 + 0.35))}A${r2(rk * 0.9)} ${r2(rk * 0.9)} 0 0 1 ${P(...pol(100, 100, rk * 0.9, a1 - 0.35))}`, tone(x, col, 0.45), x.w * 0.5); }
        return s + x.D(100, 100, cr * 0.12, tone(x, c, -0.4)); }
      if (k === 1) return x.D(100, 100, cr, c) + x.L2(circ(100, 100, cr * 0.72), tone(x, c, -0.3), x.w * 0.5);
      if (k === 6) { const id = x.uid + 'd'; return x.D(100, 100, cr, c) + (x.mode === 'colour' ? `<defs><radialGradient id="${id}" cx=".4" cy=".38" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient></defs><circle cx="100" cy="100" r="${r2(cr)}" fill="url(#${id})"/>` : ''); }
      if (k === 2) return x.D(100, 100, cr, c) + (x.mode === 'colour' ? `<circle cx="100" cy="100" r="${r2(cr * 0.88)}" fill="none" stroke="${tone(x, c, 0.22)}" stroke-width="${r2(cr * 0.2)}"/><circle cx="100" cy="100" r="${r2(cr * 0.42)}" fill="${tone(x, c, -0.25)}"/>` : '');
      // 7 trumpet crown (coronate, the daffodil’s corona): a frilled cup seen from above, its rim ruffled, darker inside, the stamens deep in it
      if (k === 7) { const rim = Array.from({ length: 72 }, (_, i) => { const t = i / 72 * TAU; return pol(100, 100, cr * (1 + 0.07 * Math.sin(t * 13 + g.spin) + 0.03 * Math.sin(t * 29)), t); });
        const id = x.uid + 'cw'; return x.F(smoothLoop(rim), c) + (x.mode === 'colour' ? `<defs><radialGradient id="${id}"><stop offset=".3" stop-color="#000" stop-opacity=".45"/><stop offset=".78" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></radialGradient></defs><circle cx="100" cy="100" r="${r2(cr * 1.05)}" fill="url(#${id})"/>` : '')
          + x.L2(circ(100, 100, cr * 0.68), tone(x, c, -0.3), x.w * 0.5) + x.L2(smoothLoop(rim.map((q) => [100 + (q[0] - 100) * 0.93, 100 + (q[1] - 100) * 0.93])), tone(x, c, 0.35), x.w * 0.45); }
      // 8 tube throat (salverform / funnel): the petals join into a tube: a lighter ring, then the dark opening
      if (k === 8) return x.D(100, 100, cr, c) + x.D(100, 100, cr * 0.42, tone(x, c, -0.55)) + x.L2(circ(100, 100, cr * 0.7), tone(x, c, -0.2), x.w * 0.4);
      return x.D(100, 100, k === 3 ? cr * 0.55 : k === 5 ? cr * 1.25 : cr, c); } },
    { id: 'detail', l: 'Seeds and stamens', tip: 'Seeds in a spiral, stamens, or the poppy’s pod', draw: (x, c) => { const g = x.geo, k = x.o.centre, cr = g.cr; if (!k || cr < 2) return ''; let d = '';
      if (k === 1) { const n = Math.round(cr * 1.2); for (let i = 0; i < n; i++) { const p = pol(100, 100, cr * 0.86, i * TAU / n); d += circ(p[0], p[1], cr * 0.06); } return x.F2(d, c); }
      if (k === 7) { for (let i = 0; i < 6; i++) { const p = pol(100, 100, cr * 0.22, i * TAU / 6 + g.spin); d += circ(p[0], p[1], cr * 0.07); } return x.F2(d + circ(100, 100, cr * 0.09), c); }
      if (k === 6) { const n = Math.min(500, Math.round(cr * cr * 0.7)); for (let i = 0; i < n; i++) { const rr = cr * 0.9 * Math.sqrt((i + 0.5) / n), p = pol(100, 100, rr, i * 2.39996); d += circ(p[0], p[1], cr * 0.045); }
        return x.mode === 'colour' ? `<path d="${d}" fill="${tone(x, c, 0)}" fill-opacity=".8"/>` : x.F2(d, c); }
      if (k === 2) { const n = Math.min(700, Math.round(cr * cr * 0.45)); for (let i = 0; i < n; i++) { const rr = cr * 0.93 * Math.sqrt((i + 0.5) / n), p = pol(100, 100, rr, i * 2.39996); d += circ(p[0], p[1], (0.55 + 0.6 * rr / cr) * cr * 0.045); } return x.F2(d, c); }
      if (k === 3 || k === 5) { const N = k === 5 ? 48 : 36; let f = ''; for (let i = 0; i < N; i++) { const a = i * 2.39996, e = k === 5 ? cr * (0.95 + 0.2 * x.r()) : cr * (0.55 + 0.9 * Math.sqrt((i + 1) / N)), p0 = pol(100, 100, cr * (k === 5 ? 0.5 : 0.3), a), p1 = pol(100, 100, e, a);
          f += `M${P(...p0)}L${P(...p1)}`; d += circ(p1[0], p1[1], k === 5 ? 1.1 : 1.4); }
        let s = x.L2(f, tone(x, c, 0.15), x.w * 0.35) + x.F2(d, c);
        if (k === 5) { let ry = ''; for (let i = 0; i < 9; i++) ry += `M100 100L${P(...pol(100, 100, cr * 0.4, i * TAU / 9))}`; s += x.F(circ(100, 100, cr * 0.45), x.mode === 'colour' ? '#9aa86a' : c) + x.L2(ry, tone(x, '#9aa86a', -0.45), x.w * 0.45); }
        return s; }
      return ''; } },
  ];
  // ---- variety: real colourways for each kind [name, outer, inner, centre?, stamens/seeds?] and the other petal shapes it may take
  const BCOL = {
    rose: [['red', '#d11a3a', '#8c0a22'], ['pink', '#f6a5c0', '#d23f7a', '#c2185b'], ['white', '#fbf8f3', '#eadfcd', '#dccbb0'], ['yellow', '#ffe07a', '#f4b400', '#e09a00'],
      ['peach', '#ffc8a8', '#f08a5d', '#e0784e'], ['coral', '#ff8a78', '#d9463b', '#b83a30'], ['deep purple', '#a0559f', '#561a5a', '#45124a'], ['orange', '#ffa040', '#e0561b', '#c24a12'],
      ['lavender', '#d7c2ec', '#9575cd', '#7e57c2'], ['two-tone', '#fff3c4', '#e8314f', '#c2183a']],
    peony: [['coral', '#f08a7e', '#f9c4b4'], ['pink', '#f7a8c8', '#fde0ec'], ['white', '#fbf7f0', '#f3e7cf'], ['magenta', '#c2185b', '#f06292'], ['cream', '#fff3d6', '#ffe0a3'], ['blush', '#fde3e3', '#f4a3b0']],
    daisy: [['white', '#ffffff', '#f4f4f4'], ['cream', '#fffbea', '#fff3cc'], ['pink-tipped', '#fde4ec', '#ffffff'], ['blush', '#f8c8d8', '#fde4ec'], ['golden marguerite', '#ffe45c', '#ffd21f', '#f29d00', '#b86b00']],
    sunflower: [['golden', '#f7c600', '#e9a800'], ['lemon', '#fff06a', '#ffe14d'], ['orange', '#ff9d2e', '#f07800'], ['red bronze', '#b5401d', '#e0782a'], ['two-tone', '#f7c600', '#c0392b'], ['cream', '#fff5cc', '#ffe08a']],
    lily: [['pink', '#f7d9e8', '#ec7fae'], ['white', '#ffffff', '#f3eef7'], ['yellow', '#fff3a8', '#ffd54f'], ['purple', '#e1bee7', '#9c27b0'], ['red', '#ffb3b3', '#d32f2f'], ['blue', '#d6e4ff', '#5c7cfa']],
    dahlia: [['fire', '#d9412b', '#f6a33a'], ['purple', '#7b1fa2', '#ce93d8'], ['pink', '#f06292', '#f8bbd0'], ['yellow', '#fbc02d', '#fff59d'], ['white', '#f5f5f5', '#fffde7', '#e8c35a', '#a07a10'],
      ['wine', '#7a0f2e', '#c2185b'], ['bicolour', '#ffffff', '#c2185b']],
    poppy: [['red', '#e3261b', '#c81e14'], ['orange', '#ff7a1a', '#f05a00'], ['white', '#f7f4ef', '#e9e2d6'], ['pink', '#f48fb1', '#e05a8a'], ['purple', '#8e3a9c', '#6a1b7a'], ['yellow', '#ffd23f', '#f5b400', '#3b3b3b']],
    hibiscus: [['red', '#e0283f', '#b0122a'], ['pink', '#f48fb1', '#d81b60', '#8c0f3a'], ['yellow', '#ffd740', '#ffab00', '#c62828'], ['orange', '#ff8a50', '#e64a19', '#8c1d0a'], ['white', '#fbfbf7', '#f0e6e6', '#b71c3c'], ['coral', '#ff7b6b', '#e8473a', '#7a0f1c']],
  };
  const BALT = { rose: [4], peony: [0], daisy: [0, 5], sunflower: [0], lily: [0, 2], dahlia: [1, 5], poppy: [4], hibiscus: [4, 2] };
  const SHAPE_N = ['round', 'pointed', 'heart', 'strap', 'frilled', 'rolled'];
  // the seed varies only what you left at 0: a slider you moved is never touched (x.pos = the slider positions)
  function vary(o, x, V, list) { const o2 = { ...o }, p = x.pos || {};
    list.forEach(([k, mul, add, int, lo, hi]) => { if (p[k] || !V) return; const r = x.rs(), v0 = o[k], v = Math.max(lo, Math.min(hi, (int ? Math.round : (q) => Math.round(q * 10) / 10)(v0 * (1 + (2 * r - 1) * mul * V) + (2 * r - 1) * add * V)));
      o2[k] = v; x.note(k, v, `${v0} × (1 + (2r − 1) × ${mul} × ${V})${add ? ` + (2r − 1) × ${add} × ${V}` : ''}, r = ${r.toFixed(4)}`); });
    return o2; }
  function pickCol(o, x, cols) { let ci = o.hue; if (!ci) { const r = x.rs(); ci = 1 + Math.floor(r * cols.length); x.note('colours', `${ci} (${cols[ci - 1][0]})`, `slider 0 → by the seed: 1 + ⌊r × ${cols.length}⌋, r = ${r.toFixed(4)}`); }
    else x.note('colours', `${ci} (${cols[Math.min(ci, cols.length) - 1][0]})`, 'slider'); return cols[Math.min(ci, cols.length) - 1]; }
  const bloomVary = (id) => (o, x) => { const V = (o.vary || 0) / 100, cw = pickCol(o, x, BCOL[id]), pal = { outer: cw[1], inner: cw[2] }; if (cw[3]) pal.centre = cw[3]; if (cw[4]) pal.detail = cw[4];
    const o2 = vary(o, x, V, [['petals', 0.35, 0, 1, 3, 40], ['rings', 0.3, 0, 1, 1, 10], ['wide', 0.25, 0, 0, 10, 160], ['ruffle', 0, 30, 0, 0, 100], ['cup', 0, 30, 0, 0, 100],
      ['twist', 0, 30, 0, 0, 100], ['crad', 0.25, 0, 0, 0, 45], ['leaves', 0, 3, 1, 0, 8], ['size', 0.06, 0, 0, 40, 100]]);
    if (!(x.pos || {}).shape && V) { const r = x.rs(); if (r < V * 0.35) { const alt = BALT[id], k = alt[Math.floor(r / (V * 0.35) * alt.length)]; o2.shape = k; x.note('shape', `${k} (${SHAPE_N[k]})`, `r = ${r.toFixed(4)} < ${(V * 0.35).toFixed(2)} → another petal shape`); }
      else x.note('shape', `${o2.shape} (${SHAPE_N[o2.shape]})`, `r = ${r.toFixed(4)} ≥ ${(V * 0.35).toFixed(2)} → its own shape`); }
    x.o = o2; const g = bloomBase(o2, x); g.pal = pal; return g; };
  const addBloom = (id, l, tip, pal, d) => ABD_geo.addShape(id, { l, tip, mainPart: 'outer', pal, base: bloomVary(id), parts: BLOOM_PARTS,
    s: [...BS(d), ['hue', 'Colours', 0, 0, BCOL[id].length, `0 = by the seed; 1–${BCOL[id].length}: ${BCOL[id].map((c) => c[0]).join(', ')}`, 1],
      ['vary', 'Variety', 0, 60, 100, 'How far the seed may change the petals, rings, ruffle, cup, centre, leaves and petal shape (only the sliders you left at 0)']] });
  const LEAFG = '#2e7d32';
  addBloom('rose', 'Rose (from above)', 'Rings of round cupped petals round a tight spiral bud', { pad: '#3f8f3a', leaves: LEAFG, outer: '#d11a3a', inner: '#8c0a22', centre: '#9e0f2b', detail: '#f2c14e' },
    { rings: 6, petals: 5, size: 88, shrink: 80, wide: 105, shape: 0, ruffle: 8, cup: 75, shade: 70, twist: 62, centre: 4, crad: 22, leaves: 5, leaf: 40 });
  addBloom('peony', 'Peony (from above)', 'Many rings of ruffled petals with golden stamens in the middle', { pad: '#3f8f3a', leaves: '#2f7d32', outer: '#f08a7e', inner: '#f9c4b4', centre: '#f2c14e', detail: '#e8a317' },
    { rings: 7, petals: 9, grow: -8, size: 92, shrink: 84, wide: 95, shape: 4, ruffle: 55, cup: 60, shade: 55, twist: 50, centre: 3, crad: 14, leaves: 7, leaf: 48 });
  addBloom('daisy', 'Daisy (from above)', 'Thin white petals with small gaps round a domed yellow centre', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffffff', inner: '#f4f4f4', centre: '#ffc61a', detail: '#e09a00' },
    { rings: 2, petals: 24, grow: 0, size: 90, shrink: 93, wide: 16, shape: 3, cup: 0, shade: 22, twist: 50, centre: 6, crad: 19 });
  addBloom('sunflower', 'Sunflower (from above)', 'Two rings of pointed petals round a seed head in golden-angle spirals', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f7c600', inner: '#e9a800', centre: '#6b4316', detail: '#2e1806' },
    { rings: 2, petals: 26, size: 94, shrink: 96, wide: 24, shape: 1, ruffle: 0, cup: 0, shade: 35, veins: 20, twist: 50, centre: 2, crad: 44, leaves: 12, leaf: 36 });
  addBloom('lily', 'Water lily (from above)', 'Pointed petals in rings on a lily pad', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f7d9e8', inner: '#ec7fae', centre: '#f2c14e', detail: '#e8a317' },
    { rings: 4, petals: 8, size: 78, shrink: 80, wide: 42, shape: 1, cup: 55, shade: 45, twist: 50, centre: 3, crad: 12, pad: 1 });
  addBloom('dahlia', 'Dahlia (from above)', 'A ball of many tight rings of broad cupped petals (another petal shape by the seed: pointed or rolled cactus)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#d9412b', inner: '#f6a33a', centre: '#c25a14', detail: '#7a2e05' },
    { rings: 8, petals: 12, grow: 4, size: 92, shrink: 86, wide: 72, shape: 0, cup: 65, shade: 55, twist: 50, centre: 1, crad: 6 });
  addBloom('poppy', 'Poppy (from above)', 'Four crinkled petals, a dark blotch, a ring of stamens and the seed pod', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e3261b', inner: '#c81e14', centre: '#1c1c1c', detail: '#2b2b2b' },
    { golden: 0, rings: 2, petals: 4, size: 90, shrink: 70, wide: 125, shape: 0, ruffle: 55, cup: 25, shade: 45, veins: 30, twist: 50, centre: 5, crad: 20 });
  addBloom('hibiscus', 'Hibiscus (from above)', 'Five wide veined petals, dark in the throat, with stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e0283f', inner: '#b0122a', centre: '#6d0716', detail: '#f7d046' },
    { golden: 0, rings: 1, petals: 5, size: 94, shrink: 80, wide: 118, shape: 0, ruffle: 28, cup: 20, shade: 75, veins: 70, centre: 3, crad: 9 });

  // more kinds (2026-12-21): each a preset of the same engine + its own colourways (BCOL) and other petal shapes (BALT)
  Object.assign(BCOL, {
    gerbera: [['orange', '#ff8a3d', '#ff6d00', '#5d3a12', '#2e1806'], ['red', '#e53935', '#c62828', '#3e2410', '#1d0f05'], ['pink', '#f06292', '#f8bbd0', '#5d3a12', '#2e1806'],
      ['yellow', '#ffd54f', '#ffecb3', '#6d4c00', '#3a2800'], ['white', '#fafafa', '#eeeeee', '#7a6a20', '#3a3000'], ['hot pink', '#e91e63', '#ff80ab', '#3e1a25', '#1d0a10']],
    cosmos: [['pink', '#f48fb1', '#f8bbd0'], ['magenta', '#d81b60', '#f06292'], ['white', '#fdfdfd', '#f6eef2'], ['sulphur orange', '#ff9e2c', '#ffc46b'], ['chocolate', '#5d1a1a', '#7b2a2a', '#3a0c0c', '#ffb74d']],
    anemone: [['red', '#d50000', '#ff1744'], ['purple', '#6a1b9a', '#8e24aa'], ['blue violet', '#3d5afe', '#536dfe'], ['white', '#fafafa', '#f0f0f0'], ['pink', '#ec407a', '#f48fb1']],
    sakura: [['pale pink', '#fde4ec', '#f8bbd0'], ['white', '#ffffff', '#fdeef3'], ['deep pink', '#f48fb1', '#f06292']],
    marigold: [['orange', '#ff8f00', '#ffb300'], ['yellow', '#ffd600', '#ffea00'], ['french red-gold', '#b71c1c', '#ffb300'], ['lemon', '#fff176', '#fff59d'], ['gold', '#ffa000', '#ffd54f']],
    zinnia: [['red', '#e53935', '#c62828'], ['pink', '#f06292', '#ec407a'], ['orange', '#ff7043', '#f4511e'], ['lime', '#c6e377', '#aed581', '#5d2a0a'], ['purple', '#8e24aa', '#6a1b9a'], ['white', '#fafafa', '#eeeeee'], ['yellow', '#ffd54f', '#ffca28']],
    aster: [['lilac', '#b39ddb', '#d1c4e9'], ['purple', '#7e57c2', '#9575cd'], ['pink', '#f48fb1', '#f8bbd0'], ['white', '#fafafa', '#f0f0f0'], ['blue', '#7986cb', '#9fa8da']],
    mum: [['yellow', '#ffd54f', '#ffe082'], ['bronze', '#c66a2b', '#e9a05c'], ['white', '#fafafa', '#fff8e1'], ['burgundy', '#7b1f3a', '#a83a5a'], ['pink', '#f48fb1', '#f8bbd0'], ['lavender', '#b39ddb', '#d1c4e9']],
    lotus: [['pink', '#f8bbd0', '#ec407a'], ['white', '#fffdf8', '#fde4ec'], ['deep pink', '#ec407a', '#ad1457'], ['yellow', '#fff3a8', '#ffd54f']],
    camellia: [['red', '#d32f2f', '#b71c1c'], ['pink', '#f48fb1', '#ec407a'], ['white', '#fffdf8', '#f6efe4'], ['two-tone', '#fde4ec', '#d81b60'], ['coral', '#ff8a80', '#ff5252']],
    clematis: [['purple', '#7b3fa0', '#9c5cc4'], ['blue', '#4f6bd8', '#7189e6'], ['white', '#fafafa', '#f0f0f0'], ['pink', '#e68ab8', '#f3b6d4'], ['wine', '#8e1b3a', '#b0304f']],
    tulip: [['red', '#e53935', '#b71c1c'], ['yellow', '#ffd54f', '#ffb300'], ['pink', '#f48fb1', '#e91e63'], ['purple', '#7e57c2', '#4a148c'], ['white', '#fafafa', '#eeeeee'], ['orange', '#ff7043', '#e64a19'], ['flame', '#ffd54f', '#d32f2f']],
  });
  BCOL.poinsettia = [['red', '#c8102e', '#a50d26', '#e8c41a', '#3f8f3a'], ['white', '#f7f3e8', '#ece4cf', '#e8c41a', '#3f8f3a'], ['pink', '#f48fb1', '#ec6f9a', '#e8c41a', '#3f8f3a'],
    ['marble', '#fbe3e8', '#e57396', '#e8c41a', '#3f8f3a'], ['burgundy', '#7a0f2e', '#5c0a22', '#e8c41a', '#3f8f3a']];
  BALT.poinsettia = [1];
  addBloom('poinsettia', 'Poinsettia (from above)', 'Two rings of pointed veined bracts round a cluster of small yellow buds', { pad: '#3f8f3a', leaves: LEAFG, outer: '#c8102e', inner: '#a50d26', centre: '#e8c41a', detail: '#3f8f3a' },
    { rings: 2, petals: 6, size: 92, shrink: 70, wide: 46, shape: 1, cup: 10, shade: 45, veins: 55, twist: 50, centre: 1, crad: 9, leaves: 5, leaf: 45 });
  ABD_geo.flowerCols = BCOL;   // the colourways, for shapes that place flowers (the occasion wreaths)
  Object.assign(BALT, { gerbera: [0], cosmos: [0], anemone: [2], sakura: [0], marigold: [0], zinnia: [4], aster: [5], mum: [5], lotus: [0], camellia: [4], clematis: [3], tulip: [2] });
  addBloom('gerbera', 'Gerbera (from above)', 'Two rings of long strap petals, a short inner fringe and a dark eye', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ff8a3d', inner: '#ff6d00', centre: '#5d3a12', detail: '#2e1806' },
    { rings: 2, petals: 22, size: 92, shrink: 76, wide: 19, shape: 3, shade: 35, twist: 50, centre: 2, crad: 24 });
  addBloom('cosmos', 'Cosmos (from above)', 'Eight broad petals with toothed tips round a small yellow dome', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f48fb1', inner: '#f8bbd0', centre: '#ffc61a', detail: '#e09a00' },
    { rings: 1, petals: 8, size: 90, wide: 72, shape: 4, ruffle: 15, shade: 45, veins: 45, centre: 6, crad: 15 });
  addBloom('anemone', 'Anemone (from above)', 'Six round petals round a dark button ringed with dark stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#d50000', inner: '#ff1744', centre: '#1a1a2e', detail: '#24243e' },
    { golden: 40, rings: 1, petals: 6, size: 90, wide: 100, shape: 0, ruffle: 10, cup: 20, shade: 55, veins: 20, centre: 3, crad: 22 });
  addBloom('sakura', 'Cherry blossom (from above)', 'Five notched petals with pink stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#fde4ec', inner: '#f8bbd0', centre: '#e05a8a', detail: '#c2185b' },
    { rings: 1, petals: 5, size: 88, wide: 112, shape: 2, cup: 15, shade: 55, veins: 30, centre: 3, crad: 20 });
  addBloom('marigold', 'Marigold (from above)', 'A ball of many rings of frilled petals', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ff8f00', inner: '#ffb300', centre: '#e65100', detail: '#bf360c' },
    { rings: 7, petals: 12, grow: 6, size: 90, shrink: 85, wide: 78, shape: 4, ruffle: 70, cup: 30, shade: 55, twist: 50, centre: 1, crad: 5 });
  addBloom('zinnia', 'Zinnia (from above)', 'Neat rings of rounded petals round a dark eye with yellow star florets', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e53935', inner: '#c62828', centre: '#5d2a0a', detail: '#ffd54f' },
    { rings: 5, petals: 13, size: 90, shrink: 82, wide: 58, shape: 0, cup: 35, shade: 50, twist: 50, centre: 3, crad: 13 });
  addBloom('aster', 'Aster (from above)', 'Many thin petals in three rings round a yellow dome', { pad: '#3f8f3a', leaves: LEAFG, outer: '#b39ddb', inner: '#d1c4e9', centre: '#ffc61a', detail: '#e09a00' },
    { rings: 3, petals: 30, size: 90, shrink: 86, wide: 14, shape: 3, shade: 35, twist: 50, centre: 6, crad: 17 });
  addBloom('mum', 'Chrysanthemum (from above)', 'A dome of many rings of incurved petals (by the seed sometimes rolled spider petals)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffd54f', inner: '#ffe082', centre: '#f9a825', detail: '#e65100' },
    { rings: 9, petals: 16, grow: 3, size: 92, shrink: 87, wide: 48, shape: 0, cup: 75, shade: 50, twist: 50, centre: 1, crad: 4 });
  addBloom('lotus', 'Lotus (from above)', 'Three rings of pointed cupped petals round a flat seed pod', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f8bbd0', inner: '#ec407a', centre: '#c5d86d', detail: '#7a8a2a' },
    { rings: 3, petals: 8, size: 92, shrink: 74, wide: 58, shape: 1, cup: 65, shade: 50, veins: 35, twist: 50, centre: 1, crad: 16, pad: 1 });
  addBloom('camellia', 'Camellia (from above)', 'Rings of broad rounded petals round a tuft of yellow stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#d32f2f', inner: '#b71c1c', centre: '#f2c14e', detail: '#e8a317' },
    { rings: 5, petals: 6, grow: 10, size: 92, shrink: 78, wide: 110, shape: 0, cup: 45, shade: 55, twist: 55, centre: 3, crad: 12, leaves: 4, leaf: 42 });
  addBloom('clematis', 'Clematis (from above)', 'Six pointed veined petals round a crown of pale stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#7b3fa0', inner: '#9c5cc4', centre: '#f5f0d0', detail: '#efe2a0' },
    { golden: 40, rings: 1, petals: 6, size: 92, wide: 55, shape: 1, ruffle: 8, shade: 50, veins: 60, centre: 3, crad: 17 });
  addBloom('tulip', 'Tulip (from above)', 'Two rings of three deep cupped petals, a dark eye', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e53935', inner: '#b71c1c', centre: '#1a1a1a', detail: '#3b3b3b' },
    { golden: 40, rings: 2, petals: 3, size: 86, shrink: 86, wide: 140, shape: 0, cup: 90, shade: 60, twist: 50, centre: 3, crad: 9, leaves: 2, leaf: 55 });

  // ---- 2026-12-26: kinds from the reference sheets (photos, botanical form charts): forms named in the tips
  BCOL.carnation = [['pink', '#f48fb1', '#e05a8a'], ['red', '#d11a3a', '#a50d26'], ['white', '#fbf8f3', '#ece4d6'], ['coral', '#ff8a65', '#f4511e'], ['picotee', '#fdf2f5', '#d81b60'], ['yellow', '#ffe082', '#ffb300']];
  BALT.carnation = [0, 5];
  addBloom('carnation', 'Carnation (from above)', 'Many rings of frilly fringed petals, no centre showing', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e8567a', inner: '#c2185b', centre: '#9e1048', detail: '#7a0c36', eye: '#8c0f3a' },
    { rings: 7, petals: 8, grow: 6, size: 90, shrink: 86, wide: 72, shape: 4, ruffle: 90, cup: 30, shade: 50, centre: 0, crad: 0, leaves: 3, leaf: 40 });
  BCOL.ranunculus = [['pink', '#f8bbd0', '#ec407a', '#7cb342'], ['coral', '#ffab91', '#ff7043', '#7cb342'], ['yellow', '#fff59d', '#fbc02d', '#7cb342'], ['white', '#fffdf7', '#f0e6d2', '#7cb342'], ['red', '#ef5350', '#b71c1c', '#33691e'], ['peach', '#ffe0b2', '#ffb74d', '#7cb342']];
  BALT.ranunculus = [4];
  addBloom('ranunculus', 'Ranunculus (from above)', 'Tight layers of thin cupped round petals spiralling into a green eye', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f7a6b8', inner: '#e8567a', centre: '#7cb342', detail: '#33691e', eye: '#7a1030' },
    { rings: 9, petals: 8, size: 88, shrink: 87, wide: 118, shape: 0, ruffle: 4, cup: 92, shade: 70, twist: 50, centre: 1, crad: 9, leaves: 0 });
  BCOL.spidermum = [['lime', '#dce775', '#afb42b'], ['white', '#fafafa', '#e0e0e0'], ['pink', '#f8bbd0', '#ec407a'], ['yellow', '#fff176', '#fbc02d'], ['bronze', '#ffb74d', '#e65100'], ['lilac', '#e1bee7', '#ab47bc']];
  BALT.spidermum = [3];
  addBloom('spidermum', 'Spider chrysanthemum (from above)', 'Long thin rolled petals curling out from a small centre', { pad: '#3f8f3a', leaves: LEAFG, outer: '#d4e157', inner: '#9e9d24', centre: '#827717', detail: '#5f5a12', eye: '#7a1030' },
    { rings: 3, petals: 21, size: 95, shrink: 78, wide: 12, shape: 5, ruffle: 25, cup: 20, shade: 40, centre: 6, crad: 7 });
  BCOL.pompon = [['green', '#c5e1a5', '#8bc34a'], ['white', '#fafafa', '#e6e0d4'], ['yellow', '#fff176', '#f9a825'], ['pink', '#f48fb1', '#d81b60'], ['wine', '#ad1457', '#6a0f3a'], ['orange', '#ffb74d', '#ef6c00']];
  BALT.pompon = [0];
  addBloom('pompon', 'Pompon chrysanthemum (from above)', 'A tight ball of many small rolled petals', { pad: '#3f8f3a', leaves: LEAFG, outer: '#c5e1a5', inner: '#8bc34a', centre: '#689f38', detail: '#33691e', eye: '#7a1030' },
    { rings: 10, petals: 13, grow: 6, size: 84, shrink: 88, wide: 62, shape: 5, cup: 80, shade: 60, centre: 0, crad: 0 });
  BCOL.cornflower = [['blue', '#4f7de6', '#2547b8', '#1a237e'], ['pink', '#f48fb1', '#d81b60', '#880e4f'], ['white', '#fafafa', '#e3e3e3', '#424242'], ['purple', '#9575cd', '#5e35b1', '#311b92'], ['black', '#4a1430', '#2b0a1c', '#1a0510']];
  BALT.cornflower = [1];
  addBloom('cornflower', 'Cornflower (from above)', 'A ring of ragged fringed florets round dark stamens', { pad: '#3f8f3a', leaves: LEAFG, outer: '#3f6fe0', inner: '#2547b8', centre: '#1a237e', detail: '#0d1452', eye: '#7a1030' },
    { rings: 2, petals: 13, size: 88, shrink: 66, wide: 42, shape: 4, ruffle: 75, cup: 10, shade: 40, veins: 25, centre: 3, crad: 16 });
  BCOL.daffodil = [['yellow', '#fff176', '#ffe94a', '#ffc107', '#c17900'], ['white and orange', '#fffdf5', '#f6f1e2', '#ff8f00', '#bf360c'], ['white and yellow', '#fffdf5', '#f6f1e2', '#ffe066', '#c79200'], ['pink crown', '#fffdf5', '#f3ede0', '#f6a5a0', '#c2185b'], ['all orange', '#ffcc80', '#ffb74d', '#ef6c00', '#bf360c']];
  BALT.daffodil = [0];
  addBloom('daffodil', 'Daffodil (from above)', 'Six pointed tepals round a frilled trumpet (the corona: coronate form)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#fff3a6', inner: '#ffe66b', centre: '#ffb300', detail: '#c17900', eye: '#7a1030' },
    { golden: 0, rings: 1, petals: 6, size: 92, wide: 66, shape: 1, cup: 25, shade: 30, centre: 7, crad: 34, leaves: 0 });
  BCOL.periwinkle = [['pink', '#f8a5c2', '#f48fb1', '#c2185b'], ['white red eye', '#fdfdfd', '#f4f4f4', '#d81b60'], ['purple', '#b39ddb', '#9575cd', '#4527a0'], ['red', '#e53950', '#c62840', '#7a0f22'], ['white', '#fdfdfd', '#f1f1f1', '#f2c14e']];
  BALT.periwinkle = [2];
  addBloom('periwinkle', 'Periwinkle (from above)', 'Five flat petals turning like a pinwheel round a coloured eye and a tube (salverform)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f48fb1', inner: '#ec6f9a', centre: '#c2185b', detail: '#7a0c36', eye: '#c2185b' },
    { golden: 0, rings: 1, petals: 5, size: 88, wide: 108, shape: 0, shade: 30, pin: 45, eye: 24, centre: 8, crad: 8, leaves: 4, leaf: 50 });
  BCOL.frangipani = [['white gold', '#fffdf5', '#f9f3e3'], ['pink', '#f8bbd0', '#f48fb1'], ['red', '#e53950', '#c62840'], ['sunset', '#ffcc80', '#ffab91'], ['yellow', '#fff59d', '#fff176']];
  BALT.frangipani = [0];
  addBloom('frangipani', 'Frangipani (from above)', 'Five thick petals turning like a propeller, a golden eye', { pad: '#3f8f3a', leaves: LEAFG, outer: '#fffdf5', inner: '#f9f3e3', centre: '#f2b705', detail: '#c88f00', eye: '#f6c21a' },
    { golden: 0, rings: 1, petals: 5, size: 90, wide: 82, shape: 0, cup: 30, shade: 30, pin: 70, eye: 46, centre: 8, crad: 6, leaves: 3, leaf: 60 });
  BCOL.mandevilla = [['pink', '#ff6f9a', '#ec407a'], ['red', '#e0283f', '#b0122a'], ['white', '#fdfdfd', '#f3f3f3'], ['coral', '#ff8a65', '#ff7043'], ['blush', '#fce4ec', '#f8bbd0']];
  BALT.mandevilla = [0];
  addBloom('mandevilla', 'Mandevilla (from above)', 'Five pointed petals twisting like a pinwheel round a yellow throat (funnel form)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ff5c8a', inner: '#e91e63', centre: '#ffd54f', detail: '#c79200', eye: '#ffca28' },
    { golden: 0, rings: 1, petals: 5, size: 90, wide: 98, shape: 1, shade: 40, veins: 12, pin: 55, eye: 30, centre: 8, crad: 13, leaves: 4, leaf: 50 });
  BCOL.desertrose = [['pink', '#e91e63', '#d81b60'], ['red', '#c62828', '#b71c1c'], ['candy', '#f06292', '#ec407a'], ['purple', '#8e24aa', '#7b1fa2']];
  BALT.desertrose = [0];
  addBloom('desertrose', 'Desert rose (from above)', 'Five round petals, white towards the middle and deep pink at the edge', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e91e63', inner: '#d81b60', centre: '#f7e7ef', detail: '#b0125a', eye: '#fbf3f6' },
    { golden: 0, rings: 1, petals: 5, size: 90, wide: 98, shape: 0, shade: 25, pin: 22, eye: 44, centre: 8, crad: 7, leaves: 0 });
  BCOL.geranium = [['magenta', '#ec407a', '#d81b60'], ['scarlet', '#f44336', '#d32f2f'], ['salmon', '#ff8a80', '#ff6e6e'], ['white', '#fdfdfd', '#f4f4f4'], ['lilac', '#ce93d8', '#ba68c8']];
  BALT.geranium = [0];
  addBloom('geranium', 'Geranium (from above)', 'Five round petals, the upper ones marked with dark nectar lines', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ec407a', inner: '#d81b60', centre: '#f48fb1', detail: '#880e4f', eye: '#ad1457' },
    { golden: 0, rings: 1, petals: 5, size: 86, wide: 112, shape: 0, shade: 35, sym: 25, eye: 14, guides: 60, centre: 3, crad: 10, leaves: 5, leaf: 50 });
  BCOL.violet = [['violet', '#7e57c2', '#5e35b1'], ['white', '#fafafa', '#ececec'], ['blue', '#5c6bc0', '#3949ab'], ['yellow', '#ffe082', '#ffca28']];
  BALT.violet = [0];
  addBloom('violet', 'Violet (from above)', 'Five petals, two-sided (zygomorphic): a wide lower lip with dark nectar lines', { pad: '#3f8f3a', leaves: LEAFG, outer: '#7e57c2', inner: '#5e35b1', centre: '#ffd54f', detail: '#c79200', eye: '#311b92' },
    { golden: 0, rings: 1, petals: 5, size: 86, wide: 98, shape: 0, shade: 40, sym: 70, eye: 18, guides: 70, centre: 1, crad: 6, leaves: 3, leaf: 55 });
  BCOL.pansy = [['yellow', '#ffe066', '#ffca28'], ['purple', '#9575cd', '#673ab7'], ['blue', '#7986cb', '#3f51b5'], ['orange', '#ffb74d', '#fb8c00'], ['white', '#fafafa', '#eeeeee'], ['wine', '#ad1457', '#880e4f']];
  BALT.pansy = [0];
  addBloom('pansy', 'Pansy (from above)', 'Five wide two-sided petals with a dark face (the eye) and fine lines', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffd54f', inner: '#ffb300', centre: '#ffeb3b', detail: '#5d4037', eye: '#311b2e' },
    { golden: 0, rings: 1, petals: 5, size: 92, wide: 130, shape: 0, ruffle: 22, shade: 30, sym: 60, eye: 55, guides: 40, centre: 1, crad: 5, leaves: 0 });
  BCOL.orchid = [['pink', '#f3c5e8', '#e08ad0', '#ad1457'], ['white', '#fdfdfd', '#f2eef3', '#c2185b'], ['purple', '#ba68c8', '#9c27b0', '#4a148c'], ['yellow', '#fff59d', '#fdd835', '#bf360c'], ['green', '#dcedc8', '#c5e1a5', '#880e4f']];
  BALT.orchid = [0];
  addBloom('orchid', 'Orchid (from above)', 'Two-sided: three narrow sepals behind two broad petals and a marked lip', { pad: '#3f8f3a', leaves: LEAFG, outer: '#e1bee7', inner: '#ce93d8', centre: '#ad1457', detail: '#6a0f3a', eye: '#ad1457' },
    { golden: 0, rings: 2, petals: 3, size: 92, shrink: 90, wide: 84, shape: 1, shade: 40, veins: 20, twist: 100, sym: 75, eye: 26, guides: 45, centre: 7, crad: 12, leaves: 0 });
  BCOL.azalea = [['pink', '#f06292', '#ec407a'], ['white', '#fafafa', '#f0f0f0'], ['coral', '#ff8a65', '#ff7043'], ['magenta', '#d81b60', '#c2185b'], ['lilac', '#ce93d8', '#ba68c8']];
  BALT.azalea = [4];
  addBloom('azalea', 'Azalea (from above)', 'Five ruffled petals, two-sided, with spots and lines on the upper petal', { pad: '#3f8f3a', leaves: LEAFG, outer: '#f06292', inner: '#ec407a', centre: '#f8bbd0', detail: '#ad1457', eye: '#ad1457' },
    { golden: 0, rings: 1, petals: 5, size: 88, wide: 92, shape: 1, ruffle: 28, shade: 35, sym: 30, eye: 10, guides: 75, centre: 3, crad: 15, leaves: 5, leaf: 45 });
  BCOL.wallflower = [['orange', '#ffb300', '#fb8c00'], ['yellow', '#ffee58', '#fdd835'], ['red', '#c62828', '#8e1414'], ['purple', '#8e24aa', '#6a1b9a'], ['white', '#fafafa', '#ececec']];
  BALT.wallflower = [0];
  addBloom('wallflower', 'Wallflower (from above)', 'Four petals in a cross (cruciform), like the cabbage family', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffb300', inner: '#fb8c00', centre: '#7cb342', detail: '#33691e', eye: '#7a1030' },
    { golden: 0, rings: 1, petals: 4, size: 86, wide: 118, shape: 0, shade: 40, veins: 25, centre: 1, crad: 8, leaves: 4, leaf: 45 });
  BCOL.buttercup = [['yellow', '#ffe11a', '#f5c400'], ['white', '#fdfdfd', '#ececec'], ['orange', '#ffb300', '#f57c00'], ['red', '#ef5350', '#c62828']];
  BALT.buttercup = [0];
  addBloom('buttercup', 'Buttercup (from above)', 'Five glossy round petals in a deep cup (cyathiform)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffe11a', inner: '#f5c400', centre: '#c6a300', detail: '#8a7000', eye: '#7a1030' },
    { golden: 0, rings: 1, petals: 5, size: 84, wide: 122, shape: 0, cup: 100, shade: 85, centre: 3, crad: 20, leaves: 3, leaf: 50 });
  BCOL.blackeyedsusan = [['gold', '#ffc107', '#ffa000'], ['orange', '#ffa726', '#f57c00'], ['lemon', '#ffee58', '#fdd835'], ['bronze', '#ff8f00', '#bf360c']];
  BALT.blackeyedsusan = [3];
  addBloom('blackeyedsusan', 'Black-eyed Susan (from above)', 'Thirteen notched golden rays round a domed dark centre', { pad: '#3f8f3a', leaves: LEAFG, outer: '#ffc107', inner: '#ffa000', centre: '#3e2312', detail: '#1f1008', eye: '#e65100' },
    { rings: 1, petals: 13, size: 92, wide: 34, shape: 2, shade: 35, eye: 28, centre: 6, crad: 26, leaves: 3, leaf: 45 });
  BCOL.magnolia = [['white blush', '#fbf6f4', '#f3e4ec'], ['pink', '#f3c5d8', '#e591b5'], ['purple', '#ce93d8', '#ab47bc'], ['cream', '#fff8e1', '#ffecb3'], ['white', '#ffffff', '#f5f5f0']];
  BALT.magnolia = [0];
  addBloom('magnolia', 'Magnolia (from above)', 'Large cupped tepals in two rings of three, flushed pink at the base', { pad: '#3f8f3a', leaves: LEAFG, outer: '#fbf6f4', inner: '#f3e4ec', centre: '#c5a35a', detail: '#8d6e2f', eye: '#c2185b' },
    { golden: 0, rings: 2, petals: 5, size: 92, shrink: 72, wide: 60, shape: 0, cup: 85, shade: 55, twist: 50, eye: 36, centre: 3, crad: 11, leaves: 0 });
  // ---- succulents and cactus from above (golden-angle rosettes; the user’s spiral-aloe reference)
  BCOL.spiralaloe = [['green', '#9ccc4a', '#5e9a2a'], ['blue green', '#8fb9a0', '#4e8a70'], ['yellow green', '#c5d65a', '#7fa83a'], ['red tipped', '#a8c060', '#7a4a3a']];
  BALT.spiralaloe = [1];
  addBloom('spiralaloe', 'Spiral aloe (from above)', 'Succulent: pointed toothed leaves in a golden spiral (phyllotaxis: each leaf 137.5° on from the last)', { pad: '#3f8f3a', leaves: LEAFG, outer: '#8bbf3a', inner: '#5e9a2a', centre: '#4a7d22', detail: '#c9a227', eye: '#c9b23a' },
    { rings: 10, petals: 21, grow: 6, size: 96, shrink: 90, wide: 46, shape: 1, ruffle: 35, cup: 55, shade: 75, veins: 0, centre: 0, crad: 0, leaves: 0 });
  BCOL.echeveria = [['blue grey', '#b4ccca', '#7fa8a8'], ['pink', '#e8c1c8', '#b98a96'], ['green', '#a9cf8a', '#6f9e4e'], ['purple', '#b49ac0', '#7c5e8c'], ['jade', '#8fc2a0', '#3f8a5c']];
  BALT.echeveria = [0];
  addBloom('echeveria', 'Echeveria (from above)', 'Succulent rosette: plump pointed leaves on the golden spiral, often blue-grey with pink tips', { pad: '#3f8f3a', leaves: LEAFG, outer: '#a7c4c2', inner: '#7fa8a8', centre: '#6f9a98', detail: '#4c7a78', eye: '#e0a0b0' },
    { rings: 8, petals: 13, grow: 6, size: 92, shrink: 86, wide: 92, shape: 1, cup: 70, shade: 70, centre: 0, crad: 0, leaves: 0 });
  BCOL.agave = [['blue', '#9cbcb0', '#5f8f80'], ['green', '#9cc070', '#5e8a3a'], ['variegated', '#e8e090', '#6f9a50'], ['grey', '#b0bab4', '#77857c']];
  BALT.agave = [3];
  addBloom('agave', 'Agave (from above)', 'Succulent: long stiff pointed leaves with toothed edges, a tight spiral cone in the middle', { pad: '#3f8f3a', leaves: LEAFG, outer: '#8fb3a5', inner: '#5f8f80', centre: '#4a7568', detail: '#3a5a50', eye: '#c9b23a' },
    { rings: 5, petals: 8, grow: 5, size: 97, shrink: 76, wide: 30, shape: 1, ruffle: 18, cup: 40, shade: 65, veins: 15, centre: 0, crad: 0, leaves: 0 });
  BCOL.barrelcactus = [['green', '#6aa352', '#3f7a34'], ['blue green', '#6f9e8a', '#3e6e5c'], ['golden spines', '#79a85a', '#4a7f3a'], ['in flower', '#6aa352', '#3f7a34', '#ff5a8a', '#ffd23f']];
  BALT.barrelcactus = [0];
  addBloom('barrelcactus', 'Barrel cactus (from above)', 'Cactus: ribs radiating from a woolly top, rows of spines along each rib', { pad: '#3f8f3a', leaves: LEAFG, outer: '#5f9a4a', inner: '#3f7a34', centre: '#d8c890', detail: '#c09a3a', eye: '#e8d27a' },
    { golden: 0, rings: 3, petals: 21, size: 92, shrink: 80, wide: 34, shape: 0, cup: 60, shade: 70, veins: 0, guides: 0, centre: 3, crad: 22, leaves: 0 });
  // ================================================================ TREE FROM ABOVE: pot → soil → shadow → branches → back leaves → leaves → sunlit → leaf marks
  ABD_geo.addShape('canopy', { l: 'Tree from above (bonsai, park)', tip: 'Seen from straight above: branches spreading from the trunk under clumps of leaves, in a pot or on the ground', mainPart: 'leaves',
    pal: { pot: '#9a8f80', soil: '#4a3a2a', shadow: '#1b2a12', branches: '#6d4c32', back: '#2f6b2a', leaves: '#4f9a3c', light: '#8cc65a', marks: '#2c5e24' },
    s: [['style', 'Foliage', 0, 1, 3, 'Leafy clumps, small leaves (bonsai), round puffs, needle tufts', 1], ['spread', 'Spread', 40, 80, 96, 'How far the branches reach'], ['arms', 'Main branches', 2, 5, 9, 'Branches from the trunk', 1], ['golden', 'Golden growth', 0, 100, 100, 'How the tree grows: 100 = like a real tree, the main branches 137.5° (the golden angle) apart as they spiral up the trunk, the higher ones shorter, each branch 1 ÷ 1.618 of the one before, and the crown filled like a sunflower head; 0 = even and random'],
      ['depth', 'Splits', 1, 3, 4, 'How often the branches split', 1], ['clump', 'Clump size', 8, 18, 40, 'Size of each leaf clump'], ['gaps', 'Openness', 0, 40, 100, '0: a full crown · 100: open, the branches show'],
      ['pot', 'Pot', 0, 1, 1, 'A round pot (bonsai)', 1], ['potr', 'Pot size', 30, 62, 90, 'Pot size'], ['jag', 'Jagged', 0, 40, 80, 'Spiky clump edges']],
    base(o, x) { const segs = [], ends = [], L0 = o.spread * 0.42;
      const br = (p, a, len, wd, d) => { const e = pol(p[0], p[1], len, a), c = [(p[0] + e[0]) / 2 + (x.r() - 0.5) * len * 0.3 + x.j(len * 0.2), (p[1] + e[1]) / 2 + (x.r() - 0.5) * len * 0.3 + x.j(len * 0.2)];
        segs.push({ p, c, e, w0: wd, w1: wd * 0.62 }); ends.push({ e, d }); if (d >= o.depth) return; [-1, 1].forEach((sg) => br(e, a + sg * (0.35 + 0.3 * x.r()), len * ((0.6 + 0.2 * x.r()) * (1 - (o.golden == null ? 1 : o.golden / 100)) + (1 / PHI) * (0.94 + 0.12 * x.r()) * (o.golden == null ? 1 : o.golden / 100)), wd * 0.62, d + 1)); };
      const Gt = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100)), GR = GA * RAD;
      const a0 = x.r() * TAU; for (let k = 0; k < o.arms; k++) { const ev = a0 + k * TAU / o.arms + x.j(0.5), go = a0 + k * GR + x.j(0.08);
        br([100, 100], angTo(ev / RAD, go / RAD, Gt) * RAD, L0 * (0.8 + 0.4 * x.r()) * (1 - Gt * 0.25 * k / Math.max(1, o.arms - 1)), 8, 1); }
      const R = o.clump, cl = [], lim = (v, r) => Math.max(2 + r, Math.min(198 - r, v));
      ends.forEach((t) => { if (t.d >= o.depth || x.r() * 100 > o.gaps) cl.push({ x: t.e[0], y: t.e[1], R: R * (0.8 + 0.4 * x.r()) }); });
      const nf = Math.round((100 - o.gaps) / 100 * ends.length * 0.8), sp0 = x.r() * TAU;   // golden: the filler clumps on a sunflower spiral (even, never in heaps)
      for (let k = nf; k > 0; k--) { const ra = x.r() * TAU, rv = Math.sqrt(x.r()), a = Gt >= 0.5 ? sp0 + k * GR + x.j(0.15) : ra, rr = o.spread * 0.75 * (Gt >= 0.5 ? Math.sqrt((k - 0.5) / nf) * (0.92 + 0.16 * rv) : rv); cl.push({ x: 100 + rr * Math.cos(a), y: 100 + rr * Math.sin(a), R: R * (0.8 + 0.4 * x.r()) }); }
      cl.forEach((c) => { c.x = lim(c.x, c.R); c.y = lim(c.y, c.R); });
      return { segs, cl, potR: o.potr }; },
    parts: [
      { id: 'pot', l: 'Pot', tip: 'The pot’s rim', draw: (x, c) => (x.o.pot ? x.F(circ(100, 100, x.geo.potR), c) + x.L2(circ(100, 100, x.geo.potR * 0.93), tone(x, c, 0.35), x.w * 0.6) : '') },
      { id: 'soil', l: 'Soil', tip: 'The soil in the pot', draw: (x, c) => { if (!x.o.pot) return ''; const R = x.geo.potR * 0.86; let sp = ''; if (x.mode === 'colour') for (let k = 0; k < 60; k++) { const p = pol(100, 100, R * Math.sqrt(x.r()), x.r() * TAU); sp += circ(p[0], p[1], 0.6 + x.r()); }
        return x.F(circ(100, 100, R), c) + (sp ? `<path d="${sp}" fill="${tone(x, c, 0.25)}"/>` : ''); } },
      { id: 'shadow', l: 'Shadow', tip: 'The crown’s shadow (colour)', colourOnly: true, draw: (x, c) => `<path d="${x.geo.cl.map((q) => circ(q.x + 5, q.y + 6, q.R)).join('')}" fill="${one(c)}" fill-opacity=".22"/>` },
      { id: 'branches', l: 'Branches', tip: 'The trunk and branches spreading out', draw: (x, c) => x.F(x.geo.segs.map((s) => ribbon(quad(s.p, s.c, s.e, 8), s.w0, s.w1)).join(''), c) + x.D(100, 100, 6, c) },
      { id: 'back', l: 'Back leaves', tip: 'The shaded under-layer of leaves (colour)', colourOnly: true, draw: (x, c) => x.F(x.geo.cl.map((q) => bunch(x.o.style, q.x + 2, q.y + 3, q.R * 1.1, x.r, x.o.jag / 100)).join(''), c) },
      { id: 'leaves', l: 'Leaves', tip: 'The leaf clumps', draw: (x, c) => sil(x, x.geo.cl.map((q) => bunch(x.mode === 'colour' || x.o.style !== 1 ? x.o.style : 0, q.x, q.y, q.R, x.r, x.o.jag / 100)).join(''), c) + (x.mode === 'bw' ? x.L2(x.geo.cl.filter(() => x.r() < 0.3).map((q) => `M${P(q.x - q.R * 0.5, q.y)}Q${P(q.x, q.y - q.R * 0.6)} ${P(q.x + q.R * 0.5, q.y)}`).join(''), c, x.w * 0.6) : '') },
      { id: 'light', l: 'Sunlit leaves', tip: 'Light on the top of each clump (colour)', colourOnly: true, draw: (x, c) => x.F(x.geo.cl.map((q) => bunch(x.o.style, q.x - q.R * 0.25, q.y - q.R * 0.28, q.R * 0.5, x.r, x.o.jag / 100)).join(''), c) },
      { id: 'marks', l: 'Leaf marks', tip: 'Little leaf marks for texture (colour)', colourOnly: true, draw: (x, c) => { let d = ''; x.geo.cl.forEach((q) => { for (let k = 0; k < 4; k++) { const p = pol(q.x, q.y, q.R * 0.7 * Math.sqrt(x.r()), x.r() * TAU); d += ellR(p[0], p[1], q.R * 0.16, q.R * 0.07, x.r() * 180); } }); return `<path d="${d}" fill="${one(c)}" fill-opacity=".55"/>`; } },
    ] });

  // ================================================================ LANDSCAPE PLAN SYMBOLS (2026-12-26, roadmap 4): trees and shrubs as an architect draws them
  // on a garden plan, from straight above. One outline (a circle that squares off into a hedge: a superellipse) + an edge (smooth, scalloped
  // cloud, zigzag, spiky) + an inside (spokes, rings, bare branches, palm fronds, flower dots). Lobe counts snap to Fibonacci numbers when
  // Golden is on, like real crowns. Added beside “Tree from above”, which stays the picture-style crown.
  const PLAN_STY = ['Outline + spokes', 'Cloud edge', 'Star palm', 'Clipped hedge', 'Shrub mass (clumps)', 'Winter tree (bare)', 'Flowering shrub', 'Conifer (spiky)', 'Zigzag crown', 'Modern rings'];
  function planOutline(cx, cy, rx, ry, sq, n, wob, r) {   // n points EVENLY SPACED along a superellipse (sq 0 = round, 1 = nearly square)
    const e = 2 + sq * 10, M = 360, raw = [], len = [0];   // stepping by angle bunches the points into the corners of square shapes, so resample by length
    for (let k = 0; k <= M; k++) { const t = k * TAU / M, c = Math.cos(t), s = Math.sin(t); raw.push([rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / e)]); if (k) len.push(len[k - 1] + Math.hypot(raw[k][0] - raw[k - 1][0], raw[k][1] - raw[k - 1][1])); }
    const tot = len[M], out = []; let j = 0; for (let k = 0; k < n; k++) { const want = (k + 0.5) * tot / n; while (j < M - 1 && len[j + 1] < want) j++; const f = (want - len[j]) / ((len[j + 1] - len[j]) || 1), w = 1 + wob * (r() - 0.5);
      out.push([cx + (raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f) * w, cy + (raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f) * w]); } return out; }
  function planEdge(pts, kind, depth, cx, cy) { const n = pts.length; let d = '';
    if (kind === 'scallop') { d = `M${P(pts[0][0], pts[0][1])}`; for (let k = 0; k < n; k++) { const a = pts[k], b = pts[(k + 1) % n], ch = Math.hypot(b[0] - a[0], b[1] - a[1]); d += `A${r2(ch * (0.75 - 0.25 * depth))} ${r2(ch * (0.75 - 0.25 * depth))} 0 0 1 ${P(b[0], b[1])}`; } return d + 'Z'; }
    if (kind === 'zig' || kind === 'spiky') { const k2 = kind === 'spiky' ? 0.35 + 0.5 * depth : 0.08 + 0.25 * depth; d = `M${P(pts[0][0], pts[0][1])}`;
      for (let k = 0; k < n; k++) { const a = pts[k], b = pts[(k + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += `L${P(cx + (m[0] - cx) * (1 - k2), cy + (m[1] - cy) * (1 - k2))}L${P(b[0], b[1])}`; } return d + 'Z'; }
    return smoothLoop(pts); }
  ABD_geo.addShape('plansym', { l: 'Landscape plan symbol', tip: 'Trees and shrubs as drawn on a garden or landscape plan, from straight above: outline with spokes, cloud edge, star palm, clipped hedge, shrub mass, bare winter tree, flowering shrub, conifer, zigzag crown, modern rings', mainPart: 'canopy', grp: 'Plants from above',
    pal: { shadow: '#1f3a1a', canopy: '#86b862', edge: '#2d4f22', inner: '#3f6b30', trunk: '#5a3e2b', flowers: '#e0679a' },
    s: [['style', 'Style', 0, 0, 9, PLAN_STY.join(', '), 1], ['size', 'Size', 40, 84, 96, 'How wide the crown is'], ['lobes', 'Lobes', 5, 13, 40, 'Scallops, points or zigzags round the edge', 1],
      ['depth', 'Edge depth', 0, 40, 100, 'How deep the scallops, points or zigzags go'], ['spokes', 'Spokes', 0, 8, 34, 'Lines from the trunk (spokes, fronds, branches)', 1],
      ['square', 'Squareness', 0, 0, 100, 'Round → square (hedges and clipped shapes)'], ['long', 'Length', 0, 0, 100, 'Stretch into a long hedge or border'],
      ['wobble', 'Wobble', 0, 20, 100, 'Hand-drawn unevenness'], ['clumps', 'Clumps', 2, 5, 13, 'Shrub mass: how many plants in the group', 1], ['dots', 'Flowers', 0, 0, 80, 'Coloured flower dots (Flowering shrub starts at 30)', 1],
      ['ring', 'Inner ring', 0, 0, 1, 'A second line inside the edge', 1], ['trunk', 'Trunk', 0, 1, 1, 'The trunk dot in the middle', 1], ['golden', 'Golden', 0, 1, 1, 'Lobe and spoke counts snap to Fibonacci numbers (5, 8, 13, 21, 34) like real crowns; clumps sit on a golden spiral', 1],
      ['shadow', 'Shadow', 0, 25, 60, 'Shadow cast to the lower right (colour)']],
    base(o, x) { const st = o.style, G = !!o.golden, nL = G ? fibNear(o.lobes) : o.lobes, nS = G && o.spokes > 2 ? fibNear(o.spokes) : o.spokes, wob = o.wobble / 100 * 0.12, dep = o.depth / 100;
      let sq = o.square / 100, lg = o.long / 100; if (st === 3) { sq = Math.max(sq, 0.8); lg = Math.max(lg, 0.55); }
      const R = o.size, rx = R * (1 - 0.1 * lg) * 1.0, ry = R * (1 - 0.62 * lg), kind = [null, 'scallop', 'spiky', 'scallop', 'scallop', null, 'scallop', 'spiky', 'zig', null][st];
      const bodies = [];   // each: {cx, cy, rx, ry, d (outline path)}
      const one1 = (cx, cy, a, b, n) => { const pts = planOutline(cx, cy, a, b, sq, n, wob, x.r); bodies.push({ cx, cy, rx: a, ry: b, d: planEdge(pts, st === 2 ? 'spiky' : kind, st === 3 ? dep * 0.4 : dep, cx, cy), pts }); };
      if (st === 4) { const n = o.clumps, sp = x.r() * TAU; for (let k = 0; k < n; k++) { const t = n === 1 ? 0 : Math.sqrt((k + 0.5) / n), a = G ? sp + k * GA * RAD : sp + k * TAU / n + x.j(0.4), rr = R * 0.55 * t, cr = R * (0.42 - 0.12 * t) * (0.85 + 0.3 * x.r());
          one1(100 + rr * Math.cos(a), 100 + rr * Math.sin(a) * (1 - 0.62 * lg), cr, cr, Math.max(5, Math.round(nL * 0.6))); } }
      else one1(100, 100, rx, ry, st === 2 ? Math.max(5, nS || 8) : st === 7 ? Math.max(nL, 21) : st === 3 ? Math.max(nL * 2, 30) : nL);
      // insides
      let inner = '', fronds = '';
      const B = bodies[0];
      if (st === 0 || st === 7 || st === 6 || st === 8) { const n = st === 7 ? Math.max(nS, 13) : nS, a0 = x.r() * TAU; for (let k = 0; k < n; k++) { const a = a0 + k * TAU / n + x.j(0.08), r1 = (st === 7 ? 0.9 : 0.78) * (1 + x.j(0.06)), p0 = pol(100, 100, R * 0.1, a), p1 = [100 + Math.cos(a) * B.rx * r1, 100 + Math.sin(a) * B.ry * r1], c = pol((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, R * 0.04 * x.j(1), a + Math.PI / 2);
          inner += `M${P(p0[0], p0[1])}Q${P(c[0], c[1])} ${P(p1[0], p1[1])}`;
          if (st === 7) for (let t = 0.35; t < 0.9; t += 0.18) { const q = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t], L = R * 0.06 * (1 - t * 0.6); [-1, 1].forEach((sg) => { const e = pol(q[0], q[1], L, a + sg * 0.6); inner += `M${P(q[0], q[1])}L${P(e[0], e[1])}`; }); } } }
      if (st === 2) { const n = Math.max(5, nS || 8), a0 = x.r() * TAU; for (let k = 0; k < n; k++) { const a = a0 + k * TAU / n + x.j(0.1), L = R * (0.92 + x.j(0.06)), tip = pol(100, 100, L, a), mid = pol(100, 100, L * 0.55, a + 0.08);
          fronds += `M${P(100, 100)}Q${P(mid[0], mid[1])} ${P(tip[0], tip[1])}`; for (let t = 0.2; t < 0.95; t += 0.075) { const q = pol(100, 100, L * t, a + 0.08 * Math.sin(t * Math.PI)), ln = R * 0.2 * Math.sin(t * Math.PI) * (1 - 0.3 * t);
            [-1, 1].forEach((sg) => { const e = pol(q[0], q[1], ln, a + sg * 0.75 + 0.25); fronds += `M${P(q[0], q[1])}L${P(e[0], e[1])}`; }); } } }
      if (st === 5) { const br = (p, a, len, d) => { const e = pol(p[0], p[1], len, a); inner += `M${P(p[0], p[1])}L${P(e[0], e[1])}`; if (d >= 4 || len < 4) return; const k = d < 2 ? 2 + (x.r() < 0.4 ? 1 : 0) : 2; for (let i = 0; i < k; i++) br(e, a + (i - (k - 1) / 2) * (0.55 + 0.25 * x.r()), len * (G ? 1 / PHI : 0.6 + 0.15 * x.r()) * (0.9 + 0.2 * x.r()), d + 1); };
        const n = Math.max(3, Math.min(9, nS || 5)), a0 = x.r() * TAU; for (let k = 0; k < n; k++) br([100, 100], a0 + k * TAU / n + x.j(0.3), R * 0.36 * (0.85 + 0.3 * x.r()), 1); }
      if (st === 9) { const n = Math.max(2, Math.round(2 + dep * 4)); for (let k = 1; k <= n; k++) inner += `M${P(100 + B.rx * k / (n + 1), 100)}` + `A${r2(B.rx * k / (n + 1))} ${r2(B.ry * k / (n + 1))} 0 1 0 ${P(100 - B.rx * k / (n + 1), 100)}A${r2(B.rx * k / (n + 1))} ${r2(B.ry * k / (n + 1))} 0 1 0 ${P(100 + B.rx * k / (n + 1), 100)}`; }
      const ring = (o.ring || st === 8) && st !== 5 ? bodies.map((b) => smoothLoop(planOutline(b.cx, b.cy, b.rx * 0.72, b.ry * 0.72, sq, 24, wob * 0.5, x.r))).join('') : '';
      const nd = o.dots || (st === 6 ? 30 : 0), dots = []; for (let k = 0; k < nd; k++) { const b = bodies[k % bodies.length], t = Math.sqrt((k + 0.5) / nd), a = k * GA * RAD + x.j(0.2); dots.push([b.cx + Math.cos(a) * b.rx * 0.85 * t, b.cy + Math.sin(a) * b.ry * 0.85 * t, R * 0.035 * (0.8 + 0.5 * x.r())]); }
      const outline = st === 5 ? smoothLoop(planOutline(100, 100, rx * 0.95, ry * 0.95, sq, 30, wob, x.r)) : bodies.map((b) => b.d).join('');
      return { outline, inner, fronds, ring, dots, bodies, stack: st === 4, bare: st === 5, palm: st === 2, trunks: st === 4 ? bodies.map((b) => [b.cx, b.cy]) : [[100, 100]] }; },
    parts: [
      { id: 'shadow', l: 'Shadow', tip: 'The shadow cast to the lower right (colour)', colourOnly: true, draw: (x, c) => (x.o.shadow > 0 && !x.geo.bare ? `<path d="${x.geo.palm ? x.geo.fronds : x.geo.outline}" transform="translate(${r2(x.o.shadow / 6)} ${r2(x.o.shadow / 5)})" fill="${x.geo.palm ? 'none' : one(c)}" stroke="${x.geo.palm ? one(c) : 'none'}" stroke-width="${r2(x.w * 1.4)}" fill-rule="nonzero" opacity=".28"/>` : '') },
      { id: 'canopy', l: 'Crown', tip: 'The crown fill', draw: (x, c) => (x.geo.bare || x.geo.palm ? '' : x.geo.stack ? x.geo.bodies.map((b) => x.F(b.d, c) + (x.partOn ? '' : x.L(b.d, x.colOf('edge'), x.w * 0.8))).join('') : x.F(x.geo.outline, c)) },   // shrub mass: each plant filled and outlined in turn, the later ones cover the lines behind
      { id: 'inner', l: 'Inside lines', tip: 'Spokes, rings, branches or fronds inside', draw: (x, c) => (x.geo.inner || x.geo.ring || x.geo.fronds ? x.L(x.geo.inner + x.geo.ring + x.geo.fronds, c, x.w * (x.geo.bare || x.geo.palm ? 0.8 : 0.45)) : '') },
      { id: 'edge', l: 'Edge', tip: 'The outline', draw: (x, c) => (x.geo.palm || x.geo.stack ? '' : x.geo.bare ? `<path d="${x.geo.outline}" fill="none" stroke="${one(c)}" stroke-width="${r2(x.w * 0.5)}" stroke-dasharray="${r2(x.w * 2)} ${r2(x.w * 2)}"/>` : x.L(x.geo.outline, c, x.w * 0.8)) },
      { id: 'flowers', l: 'Flowers', tip: 'Coloured flower dots', draw: (x, c) => (x.geo.dots.length ? x.F(x.geo.dots.map((q) => circ(q[0], q[1], q[2])).join(''), c) : '') },
      { id: 'trunk', l: 'Trunk', tip: 'The trunk dot in the middle', draw: (x, c) => (x.o.trunk ? x.F(x.geo.trunks.map((t) => circ(t[0], t[1], x.geo.palm ? 4 : 2.6)).join(''), c) : '') },
    ] });

  // ================================================================ STEMS AND LEAVES — PHYLLOTAXIS (2026-12-26, roadmap 5): how leaves sit along a stem, side view.
  // Each leaf has a real compass direction round the stem (azimuth φ) and a lean from the stem (θ). Its 3D direction (sinθ·cosφ, cosθ, sinθ·sinφ)
  // is projected to the page: leaves pointing at you or away look short (foreshortened); leaves behind the stem (sinφ < 0) are drawn first,
  // darker. Alternate = the golden angle 137.5° between leaves (Golden on), or any divergence (180° two-ranked, 144° = 2/5, 135° = 3/8).
  // Internodes shorten toward the tip by 1/φ steps; leaves are biggest low-middle, like real shoots.
  const PX_ARR = ['Alternate (spiral)', 'Opposite', 'Decussate (pairs turn 90°)', 'Whorled', 'Two-ranked (180°)', 'Basal rosette'];
  const PX_LEAF = ['Simple', 'Heart', 'Grass-like', 'Pinnate (compound)', 'Palmate (compound)', 'Doubly compound'];
  function pxBlade(L, W, kind) {   // one simple blade in local coordinates: base at 0,0, tip at L,0 → closed outline points + midrib
    const n = 18, up = [], dn = [];
    for (let i = 0; i <= n; i++) { const t = i / n; let hw;
      if (kind === 1) hw = W / 2 * (Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.9 + 0.55 * Math.pow(1 - t, 3) * (t > 0.02 ? 1 : 0)) * (1 - 0.15 * t);   // heart: wide lobes at the base
      else if (kind === 2) hw = L * 0.05 * (1 - Math.pow(t, 3));   // grass: long and narrow
      else hw = W / 2 * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.2 * t);
      up.push([t * L, -hw]); dn.push([t * L, hw]); }
    if (kind === 1) { up[0] = [L * 0.06, 0]; dn[0] = [L * 0.06, 0]; }   // the notch where the stalk joins
    return { outline: [...up, ...dn.reverse()], mid: [[0, 0], [L, 0]] }; }
  function pxLeaf(L, W, kind) {   // a whole leaf (maybe compound) as a list of blades placed in local coordinates
    const out = [], rach = [], put = (bl, x0, y0, a, k = 1) => { const c = Math.cos(a), s = Math.sin(a), tf = ([u, v]) => [x0 + (u * c - v * s) * k, y0 + (u * s + v * c) * k]; out.push({ outline: bl.outline.map(tf), mid: bl.mid.map(tf) }); };
    if (kind <= 2) { put(pxBlade(L, W, kind), 0, 0, 0); return { blades: out, rach }; }
    if (kind === 3) { const pairs = 4; rach.push([[0, 0], [L * 0.78, 0]]); for (let i = 0; i < pairs; i++) { const t = 0.22 + 0.56 * i / (pairs - 1), ll = L * 0.3 * (1 - 0.25 * i / pairs); [-1, 1].forEach((sg) => put(pxBlade(ll, ll * 0.55, 0), t * L, 0, sg * 0.95)); } put(pxBlade(L * 0.3, L * 0.17, 0), L * 0.74, 0, 0); return { blades: out, rach }; }
    if (kind === 4) { const n = 5, P0 = [L * 0.28, 0]; rach.push([[0, 0], P0]); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.5, ll = L * 0.72 * (1 - 0.18 * Math.abs(i - (n - 1) / 2)); put(pxBlade(ll, ll * 0.36, 0), P0[0], P0[1], a); } return { blades: out, rach }; }
    const pin = 4; rach.push([[0, 0], [L * 0.85, 0]]);   // doubly compound: pinnae, each with small leaflets
    for (let i = 0; i < pin; i++) { const t = 0.2 + 0.6 * i / (pin - 1), pl = L * 0.36 * (1 - 0.3 * i / pin);
      [-1, 1].forEach((sg) => { const a = sg * 0.9, c = Math.cos(a), s = Math.sin(a), bx = t * L, ex = bx + pl * c, ey = pl * s; rach.push([[bx, 0], [ex, ey]]);
        for (let j = 1; j <= 4; j++) { const u = j / 4.6, qx = bx + pl * u * c, qy = pl * u * s; [-1, 1].forEach((s2) => put(pxBlade(pl * 0.26, pl * 0.14, 0), qx, qy, a + s2 * 1.0)); } }); }
    put(pxBlade(L * 0.18, L * 0.1, 0), L * 0.84, 0, 0); return { blades: out, rach }; }
  const pxSil = (x, d, c) => (x.mode === 'bw' ? `<path d="${d}" fill="#fff" stroke="#111" stroke-width="${r2(x.w * (x.geo.thin ? 0.42 : 0.9))}" stroke-linejoin="round"/>` : x.F(d, c));   // line art: thinner lines on small leaflets
  ABD_geo.addShape('stemleaf', { l: 'Stem and leaves (phyllotaxis)', tip: 'How leaves sit along a stem, seen from the side: alternate (golden-angle spiral), opposite, decussate, whorled, two-ranked or a basal rosette; simple, heart, grass, pinnate, palmate or doubly compound leaves; tendrils, thorns, buds, a flower', mainPart: 'leaves', grp: 'Flowers from the side',
    pal: { stem: '#4f7a34', back: '#3d6a2b', leaves: '#6aac46', veins: '#2c5520', extras: '#c8567c' },
    s: [['arr', 'Arrangement', 0, 0, 5, PX_ARR.join(', '), 1], ['leaf', 'Leaf', 0, 0, 5, PX_LEAF.join(', '), 1], ['nodes', 'Nodes', 2, 9, 21, 'How many leaf joints up the stem', 1],
      ['height', 'Height', 40, 86, 100, 'Stem height'], ['size', 'Leaf size', 10, 42, 70, 'Leaf length'], ['wide', 'Leaf width', 10, 42, 100, 'Leaf width'], ['lean', 'Leaf angle', 20, 58, 90, 'Angle between leaf and stem (°)'],
      ['droop', 'Droop', 0, 25, 100, 'Leaves curve down toward their tips'], ['curve', 'Stem curve', -100, 15, 100, 'Stem leans and bends'], ['golden', 'Golden', 0, 1, 1, 'Alternate leaves 137.5° apart (the golden angle) and golden internodes; off: use Divergence', 1],
      ['div', 'Divergence', 90, 144, 180, 'Turn between one leaf and the next when Golden is off (180 two-ranked, 144 = 2/5, 135 = 3/8, 120 = 1/3)'], ['whorl', 'Whorl', 3, 3, 6, 'Leaves at each joint (Whorled)', 1],
      ['stalk', 'Leaf stalk', 0, 8, 30, 'Petiole length'], ['extra', 'Extras', 0, 0, 4, 'None, tendrils, thorns, buds in the leaf joints, a flower on top', 1], ['veins', 'Veins', 0, 1, 1, 'Midribs and stalk lines', 1], ['turn', 'Turn', -180, 0, 180, 'Turn the plant round its stem (°)']],
    base(o, x) { const G = !!o.golden, rot = o.turn * RAD, ros = o.arr === 5, H = o.height * (ros ? 1.2 : 1.75), y0 = ros ? 160 : 190, n = o.nodes;
      // stem: a gentle curve; node heights shrink toward the tip (golden: 1/φ^(k/n·2) steps)
      const stemPt = (t) => [100 + o.curve / 100 * 26 * Math.sin(t * Math.PI * 0.9) + o.curve / 100 * 8 * t, y0 - H * t];
      const stem = Array.from({ length: 25 }, (_, i) => stemPt(i / 24 * (ros ? (o.extra === 4 ? 1 : 0.06) : 1)));
      const ws = []; let acc = 0; for (let k = 0; k < n; k++) { const w = G ? Math.pow(1 / PHI, 1.6 * k / n) : 1 - 0.45 * k / n; ws.push(w); acc += w; }
      const tN = []; let run = 0.06; for (let k = 0; k < n; k++) { tN.push(ros ? 0.02 + 0.004 * k : run); run += ws[k] / acc * 0.86; }
      const leaves = [], extras = [], div = G ? GA : o.div;
      for (let k = 0; k < n; k++) { const t = tN[k], p = stemPt(t), sz = ros ? 1.9 * (1 - 0.5 * k / n) : 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, (k + 1) / (n * 0.85))) * (1 - 0.35 * k / n);
        let az; if (o.arr === 0) az = [k * div]; else if (o.arr === 1) az = [0, 180]; else if (o.arr === 2) az = k % 2 ? [90, 270] : [0, 180]; else if (o.arr === 3) az = Array.from({ length: o.whorl }, (_, i) => i * 360 / o.whorl + (k % 2) * 180 / o.whorl); else if (o.arr === 4) az = [k % 2 ? 180 : 0]; else az = [k * GA];
        az.forEach((a) => { const ph = a * RAD + rot, th = (ros ? Math.min(88, o.lean * 0.5 + 52 - 46 * k / n) : o.lean) * RAD * (1 + x.j(0.06)), dx = Math.sin(th) * Math.cos(ph), dy = -Math.cos(th), dz = Math.sin(th) * Math.sin(ph);
          leaves.push({ p, dx, dy, dz, sz: sz * (1 + x.j(0.08)), k }); });
        if (o.extra === 1 && !ros) { const a0 = (az[0] + 180) * RAD + rot, sx = Math.cos(a0), L = o.size * 0.7; let d = `M${P(p[0], p[1])}`; for (let i = 1; i <= 30; i++) { const u = i / 30, rr = L * (1 - u) * 0.18 + 1.2, cx = p[0] + sx * L * Math.min(1, u * 1.6) * 0.8, cy = p[1] - L * 0.25 * u, ang = u * 14; d += `L${P(cx + rr * Math.cos(ang) * (u > 0.55 ? 1 : 0), cy + rr * Math.sin(ang) * (u > 0.55 ? 1 : 0))}`; } extras.push({ line: d }); }
        if (o.extra === 2 && !ros) { const a0 = (az[0] + 90) * RAD + rot, sx = Math.cos(a0) >= 0 ? 1 : -1; extras.push({ fill: `M${P(p[0], p[1] + 3)}L${P(p[0] + sx * 7, p[1] + 6)}L${P(p[0], p[1] + 8)}Z` }); }
        if (o.extra === 3 && !ros) az.forEach((a) => { const ph = a * RAD + rot, sx = Math.sin(o.lean * RAD) * Math.cos(ph); extras.push({ fill: ellR(p[0] + sx * 4, p[1] - 4, 2.6, 1.7, -70 * Math.sign(sx || 1)) }); }); }
      const top = stem[stem.length - 1]; if (o.extra === 4) { let d = ''; for (let i = 0; i < 6; i++) { const a = -90 + (i - 2.5) * 30; d += ellR(top[0] + 7 * Math.cos(a * RAD), top[1] - 2 + 7 * Math.sin(a * RAD), 7, 3, a); } extras.push({ fill: d + circ(top[0], top[1] - 2, 3) }); }
      // draw each leaf: local leaf → page (projected direction, foreshortened length, droop curves the tips down)
      const back = [], front = [], LF = pxLeaf(o.size, o.size * o.wide / 100, o.leaf), big = o.leaf >= 3 ? 1.55 : 1;   // compound leaves are bigger than one blade
      leaves.forEach((lf) => { const pl = Math.max(0.2, Math.hypot(lf.dx, lf.dy)), ux = lf.dx / pl, uy = lf.dy / pl, nx = -uy, ny = ux, S = lf.sz * big, Lx = o.size * S, st = o.stalk * S * pl;
        const base = [lf.p[0] + ux * st, lf.p[1] + uy * st], drp = o.droop / 100 * Lx * 0.45;
        const tf = ([u, v]) => { const tt = Math.max(0, u) / (o.size || 1); return [base[0] + ux * u * S * pl + nx * v * S, base[1] + uy * u * S * pl + ny * v * S + drp * tt * tt]; };
        const shape = LF.blades.map((b) => smoothLoop(b.outline.map(tf))).join(''), mids = LF.blades.map((b) => `M${b.mid.map((q) => P(...tf(q))).join('L')}`).join('') + LF.rach.map((r) => `M${r.map((q) => P(...tf(q))).join('L')}`).join('');
        const stalk = st > 0.5 ? `M${P(lf.p[0], lf.p[1])}L${P(base[0], base[1])}` : '';
        (lf.dz < -0.05 ? back : front).push({ shape, mids, stalk, z: lf.dz }); });
      back.sort((a, b) => a.z - b.z); front.sort((a, b) => a.z - b.z);
      return { stem, ros, back, front, extras, top, thin: o.leaf >= 3 }; },
    parts: [
      { id: 'back', l: 'Leaves behind', tip: 'Leaves on the far side of the stem, drawn first and darker (colour)', draw: (x, c) => x.geo.back.map((q) => (q.stalk ? x.L(q.stalk, c, x.w * 0.5) : '') + pxSil(x, q.shape, c) + (x.o.veins ? (x.mode === 'bw' ? x.L(q.mids, '#111', x.w * 0.3) : x.L2(q.mids, tone(x, one(c), -0.25), x.w * 0.3)) : '')).join('') },
      { id: 'stem', l: 'Stem', tip: 'The stem', draw: (x, c) => (x.geo.ros && x.o.extra !== 4 ? '' : x.F(ribbon(x.geo.stem, 3.2, 1.2), c)) },
      { id: 'leaves', l: 'Leaves', tip: 'The leaves on the near side', draw: (x, c) => x.geo.front.map((q) => (q.stalk ? x.L(q.stalk, x.colOf('stem'), x.w * 0.55) : '') + pxSil(x, q.shape, c) + (x.o.veins ? (x.mode === 'bw' ? x.L(q.mids, '#111', x.w * 0.32) : x.L2(q.mids, x.colOf('veins'), x.w * 0.32)) : '')).join('') },
      { id: 'extras', l: 'Extras', tip: 'Tendrils, thorns, buds or the flower', draw: (x, c) => x.geo.extras.map((e) => (e.line ? x.L(e.line, x.colOf('stem'), x.w * 0.45) : x.F(e.fill, c))).join('') },
      { id: 'veins', l: 'Veins (colour)', tip: 'Midrib colour (the lines are drawn with each leaf)', colourOnly: true, draw: () => '' },
    ] });

  // ================================================================ MEADOWS AND GROUND COVER (2026-12-26, roadmap 6): a side-view strip of mixed low plants
  // that fades out toward both ends, so it can run along a border segment and taper into the blank space. Plants are placed on the golden
  // sequence x = frac(i·φ) (Golden on): the most even scatter there is (no clumps, no rows), like a meadow that has filled in by itself.
  const MD_MIX = ['Mixed meadow', 'Grass drift', 'Broad-leaf clumps', 'Seed heads', 'Fern patch', 'Flower spikes', 'Wildflower meadow', 'Low ground cover'];
  //            grass broad seeds fern spike wild cover
  const MD_W = [[5, 2, 2, 1, 1, 2, 1], [10, 0, 2, 0, 0, 0, 0], [2, 8, 0, 0, 0, 1, 1], [3, 0, 8, 0, 0, 0, 0], [1, 1, 0, 8, 0, 0, 1], [3, 1, 0, 0, 7, 1, 0], [4, 1, 1, 0, 1, 7, 0], [1, 1, 0, 0, 0, 1, 9]];
  const MD_FLOWERS = ['#e0679a', '#f2c14e', '#8f6bd6', '#ffffff', '#e8743b', '#5b8fe0'];
  function mdBlade(x0, y0, h, w, lean) { const tx = x0 + lean * h, ty = y0 - h; return `M${P(x0 - w / 2, y0)}Q${P(x0 - w * 0.15 + lean * h * 0.35, y0 - h * 0.6)} ${P(tx, ty)}Q${P(x0 + w * 0.35 + lean * h * 0.42, y0 - h * 0.55)} ${P(x0 + w / 2, y0)}Z`; }
  const mdArt = (x, list, c, thin) => (x.mode === 'bw' ? list.map((d) => `<path d="${d}" fill="#fff" stroke="#111" stroke-width="${r2(x.w * thin)}" stroke-linejoin="round"/>`).join('') : `<path d="${list.join('')}" fill="${one(c)}" stroke="${tone(x, one(c), -0.3)}" stroke-width="${r2(x.w * 0.12)}"/>`);   // line art: each item outlined in turn, so overlaps hide the lines behind; colour: own fill with a fine edge (the inked look's heavy outline drowns thin blades)
  ABD_geo.addShape('meadow', { l: 'Meadow and ground cover', tip: 'A strip of low plants seen from the side that fades out at both ends: grass drifts, broad-leaf clumps, seed heads, ferns, flower spikes, wildflowers, ground cover. For border segments that taper into the space', mainPart: 'grass', grp: 'Flowers from the side', noLight: () => true,   // the emboss lighting is for big solid shapes: it turns hundreds of thin blades muddy
    pal: { ground: '#7a6646', back: '#7aa452', grass: '#93c65a', leaves: '#a6d06a', stems: '#5f8c3e', seeds: '#d9b46a', flowers: '#e0679a' },
    s: [['mix', 'Mix', 0, 0, 7, MD_MIX.join(', '), 1], ['density', 'Density', 10, 55, 100, 'How many plants'], ['height', 'Height', 15, 50, 100, 'How tall the tallest plants grow'],
      ['taper', 'Taper', 0, 65, 100, 'Fade to nothing toward both ends (0 = a full block)'], ['width', 'Width', 30, 96, 100, 'How much of the width the strip uses'], ['wind', 'Wind', -100, 15, 100, 'Everything leans with the breeze'],
      ['flowers', 'Flowers', 0, 30, 100, 'Share of plants in flower'], ['colours', 'Flower colours', 1, 3, 6, 'How many flower colours (colour)', 1], ['back', 'Back row', 0, 1, 1, 'A smaller, darker row behind', 1],
      ['ground', 'Ground line', 0, 1, 1, 'A soft ground line under the plants', 1], ['golden', 'Golden', 0, 1, 1, 'Plants on the golden sequence (the most even scatter); off: plain random', 1], ['curve', 'Rise', -100, 0, 100, 'The ground rises in the middle (+) or dips (−)']],
    base(o, x) { const W = o.width, y0 = 172, H = o.height * 1.3, wv = o.wind / 100 * 0.35, w8 = MD_W[o.mix], tw = w8.reduce((a, b) => a + b, 0);
      const env = (u) => { const e = 1 - Math.abs(u * 2 - 1); return o.taper ? Math.pow(Math.max(0, Math.min(1, e * (1 + (100 - o.taper) / 40))), 0.6 + o.taper / 60) : 1; };   // 0 at the ends → 1 in the middle
      const gy = (u) => y0 - o.curve / 100 * 14 * Math.sin(u * Math.PI);
      const pick = () => { let t = x.r() * tw; for (let i = 0; i < 7; i++) { t -= w8[i]; if (t < 0) return i; } return 0; };
      const L = { back: [], grass: [], leaves: [], stems: [], seeds: [], fl: [] }, n = Math.round(30 + o.density * 1.6);
      const plant = (u, row) => { const e = env(u); if (e < 0.04 || x.r() > 0.15 + 0.85 * e) return; const bx = 100 - W + 2 * W * u, by = gy(u) + (row ? -3 : x.r() * 4), sc = (row ? 0.7 : 1) * (0.12 + 0.88 * e) * (0.75 + 0.5 * x.r()), h = H * sc, lean = wv + x.j(0.12), kind = pick(), bloom = x.r() * 100 < o.flowers;
        const G = row ? L.back : null, fl = (d, k) => L.fl.push({ d, k: Math.floor(x.r() * o.colours) % MD_FLOWERS.length, row });
        if (kind === 0) { const nb = 3 + Math.floor(x.r() * 4); for (let i = 0; i < nb; i++) (G || L.grass).push(mdBlade(bx + (i - nb / 2) * 1.6, by, h * (0.55 + 0.5 * x.r()), 2.2 * sc + 0.8, lean + (i - nb / 2) * 0.12)); }
        if (kind === 1) { const nb = 3 + Math.floor(x.r() * 3); for (let i = 0; i < nb; i++) { const a = -Math.PI / 2 + (i - (nb - 1) / 2) * 0.55 + lean; (G || L.leaves).push(blade([bx, by], a, h * 0.45 * (0.8 + 0.3 * x.r()), h * 0.11)); } }
        if (kind === 2) { const tx = bx + lean * h, ty = by - h; L.stems.push(`M${P(bx, by)}Q${P(bx + lean * h * 0.3, by - h * 0.6)} ${P(tx, ty)}`); const oat = x.r() < 0.5;
          if (oat) { let d = ''; for (let i = 0; i < 6; i++) { const t = i / 6, q = [tx - lean * h * 0.15 * t, ty + h * 0.22 * t], sg = i % 2 ? 1 : -1; d += ellR(q[0] + sg * 1.6, q[1] + 1, 2.6 * sc + 0.6, 1.1 * sc + 0.4, 90 + sg * 35); } L.seeds.push(d); }
          else { let d = ''; for (let i = 0; i < 14; i++) { const a = i * TAU / 14, e2 = pol(tx, ty, 4.5 * sc + 1.5, a); d += `M${P(tx, ty)}L${P(e2[0], e2[1])}`; } L.seeds.push({ line: d }); } }
        if (kind === 3) { const sgn = x.r() < 0.5 ? -1 : 1, ln = h * 0.9, pts = quad([bx, by], [bx + sgn * ln * 0.15 + lean * ln * 0.5, by - ln * 0.85], [bx + sgn * ln * 0.55 + lean * ln, by - ln * 0.55], 12);
          L.stems.push(`M${pts.map((q) => P(q[0], q[1])).join('L')}`); for (let i = 1; i < 12; i++) { const a = pts[i], b = pts[i - 1], ang = Math.atan2(a[1] - b[1], a[0] - b[0]), ll = ln * 0.16 * (1 - i / 13); [-1, 1].forEach((s2) => (G || L.leaves).push(blade(a, ang + s2 * 1.1, ll, ll * 0.32))); } }
        if (kind === 4) { const tx = bx + lean * h, ty = by - h * 1.05; L.stems.push(`M${P(bx, by)}L${P(tx, ty)}`); for (let i = 0; i < 3; i++) (G || L.leaves).push(blade([bx, by], -Math.PI / 2 + (i - 1) * 0.8, h * 0.25, h * 0.06));
          if (bloom || !row) { let d = ''; for (let i = 0; i < 9; i++) { const t = i / 9, q = [tx - lean * h * 0.38 * t, ty + h * 0.38 * t], r0 = (0.9 + 1.3 * t) * (0.45 + sc * 0.45); d += ellR(q[0] - r0 * 0.6, q[1], r0, r0 * 0.6, 15) + ellR(q[0] + r0 * 0.6, q[1], r0, r0 * 0.6, -15); } fl(d); } }
        if (kind === 5) { const tx = bx + lean * h * 0.8, ty = by - h * 0.8; L.stems.push(`M${P(bx, by)}Q${P(bx + lean * h * 0.2, by - h * 0.5)} ${P(tx, ty)}`); (G || L.leaves).push(blade([bx, by - h * 0.25], -Math.PI / 2 - 0.9, h * 0.18, h * 0.05));
          if (bloom || x.r() < 0.6) { const R = (2.4 + 2.6 * x.r()) * (0.6 + sc * 0.5); let d = ''; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; d += ellR(tx + R * 0.55 * Math.cos(a), ty + R * 0.3 * Math.sin(a), R * 0.55, R * 0.22, a / RAD); } fl(d); L.seeds.push(circ(tx, ty, R * 0.25)); } }
        if (kind === 6) { const nb = 4 + Math.floor(x.r() * 4); for (let i = 0; i < nb; i++) { const q = [bx + (i - nb / 2) * 2.6 * sc, by - 2 - x.r() * h * 0.12]; (G || L.leaves).push(circ(q[0], q[1], (1.8 + x.r() * 1.6) * (0.6 + sc * 0.5))); }
          if (bloom) fl(circ(bx + x.j(4), by - h * 0.14, 1.2 + sc)); } };
      const order = (k, m) => (o.golden ? (k * PHI) % 1 : x.r());
      if (o.back) for (let k = 0; k < Math.round(n * 0.6); k++) plant(order(k + 0.5), 1);
      for (let k = 0; k < n; k++) plant(order(k), 0);
      const gl = o.ground ? `M${Array.from({ length: 41 }, (_, i) => { const u = i / 40; return P(100 - W + 2 * W * u, gy(u) + 1.5); }).join('L')}` : '';
      const gEnv = o.ground ? Array.from({ length: 41 }, (_, i) => env(i / 40)) : [];
      return { L, gl, gEnv, W }; },
    parts: [
      { id: 'ground', l: 'Ground line', tip: 'A soft line under the plants, fading with the strip', draw: (x, c) => (x.geo.gl ? `<defs><linearGradient id="mdg${x.uid}" x1="${r2(100 - x.geo.W)}" x2="${r2(100 + x.geo.W)}" gradientUnits="userSpaceOnUse">${x.geo.gEnv.filter((_, i) => i % 4 === 0).map((e, i, A) => `<stop offset="${r2(i / (A.length - 1))}" stop-color="${x.mode === 'bw' ? '#111' : one(c)}" stop-opacity="${r2(Math.min(1, e * 1.3))}"/>`).join('')}</linearGradient></defs><path d="${x.geo.gl}" fill="none" stroke="url(#mdg${x.uid})" stroke-width="${r2(x.w * 0.7)}" stroke-linecap="round"/>` : '') },
      { id: 'back', l: 'Back row', tip: 'The smaller, darker plants behind (colour)', colourOnly: true, draw: (x, c) => (x.geo.L.back.length ? mdArt(x, x.geo.L.back, c, 0.3) : '') },
      { id: 'stems', l: 'Stems', tip: 'Flower and seed stems, fern ribs', draw: (x, c) => (x.geo.L.stems.length ? x.L(x.geo.L.stems.join(''), c, x.w * 0.4) : '') },
      { id: 'leaves', l: 'Leaves', tip: 'Broad leaves, fern leaflets, ground-cover leaves', draw: (x, c) => (x.geo.L.leaves.length ? mdArt(x, x.geo.L.leaves, c, 0.32) : '') },
      { id: 'grass', l: 'Grass', tip: 'Grass blades', draw: (x, c) => (x.geo.L.grass.length ? mdArt(x, x.geo.L.grass, c, 0.28) : '') },
      { id: 'seeds', l: 'Seed heads', tip: 'Oat-like seed heads, dandelion clocks, flower eyes', draw: (x, c) => x.geo.L.seeds.map((q) => (typeof q === 'string' ? mdArt(x, [q], c, 0.3) : x.L(q.line, c, x.w * 0.25))).join('') },
      { id: 'flowers', l: 'Flowers', tip: 'Flower heads (several colours in colour; the first is this one)', draw: (x, c) => { const by = {}; x.geo.L.fl.forEach((f) => { (by[f.k] = by[f.k] || []).push(f.d); });
        return Object.keys(by).map((k) => mdArt(x, by[k], +k === 0 ? c : MD_FLOWERS[k], 0.3)).join(''); } },
    ] });

  // ================================================================ FLOWER CLUSTERS (2026-12-26, roadmap 7): many small florets making one head
  // Florets sit on a Fibonacci sphere: point i of N at height z = 1 − 2·cap·(i+½)/N, turned i × 137.5° (the golden angle) round the axis,
  // so they spread evenly over a ball, dome, cone or flat cap with no seams, as they grow in real heads. Each floret faces outward (its
  // normal): seen edge-on it is squashed, it is shaded by how it faces the light, back ones are drawn first. Side view or from above.
  const CLCOL = {}, CL_CFG = {};
  function clFloret(n, kind, R, petW) { let d = '';   // one floret in local coordinates, centre 0,0, facing the viewer
    if (kind === 'star') { for (let i = 0; i < n; i++) { const a = i * TAU / n; d += ellR(R * 0.5 * Math.cos(a), R * 0.5 * Math.sin(a), R * 0.5, R * 0.12 * petW, a / RAD); } return d; }
    if (kind === 'bract') { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; d += ellR(R * 0.48 * Math.cos(a), R * 0.48 * Math.sin(a), R * 0.55, R * 0.42 * petW, a / RAD); } return d; }
    for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.4; d += ellR(R * 0.46 * Math.cos(a), R * 0.46 * Math.sin(a), R * 0.46, R * 0.3 * petW, a / RAD); } return d; }
  const clBase = (id) => (o, x) => { const C = CL_CFG[id], cw = pickCol(o, x, CLCOL[id]), pal = { florets: cw[1], centres: cw[2] || '#f4e6a0' };
    const top = o.view === 1, el = (top ? 88 : 18) * RAD, ce = Math.cos(el), se = Math.sin(el), R = o.size * 0.62, cx = 100, cy = top ? 100 : 30 + R * (C.form === 'cone' ? 1.1 : 0.85);
    const N = Math.round(o.florets * (C.mult || 1)), pts = [], light = [-0.45, 0.75, 0.5], ln = Math.hypot(...light);
    const proj = (p) => { const y2 = p[1] * ce - p[2] * se, dz = p[1] * se + p[2] * ce; return [cx + R * p[0], cy - R * y2, dz]; };
    const add = (p, nrm, big, kind) => { const s2 = proj(p), n2 = [nrm[0], nrm[1] * ce - nrm[2] * se, nrm[1] * se + nrm[2] * ce], face = Math.max(0.25, Math.abs(n2[2])), ang = Math.atan2(-n2[1], n2[0]);
      const lit = (nrm[0] * light[0] + nrm[1] * light[1] + nrm[2] * light[2]) / ln; pts.push({ x: s2[0], y: s2[1], z: s2[2], face, ang, lit, big, kind, p }); };
    const cap = C.cap, G = !!o.golden;
    if (C.form === 'cone') { for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, h = 1 - 2.4 * t, rr = 0.2 + 0.8 * Math.pow(t, 0.8), a = (G ? i * GA * RAD : x.r() * TAU), p = [rr * 0.62 * Math.cos(a), h * 0.9 + 0.2, rr * 0.62 * Math.sin(a)];
        add(p, [Math.cos(a) * 0.85, 0.35, Math.sin(a) * 0.85], 1, C.pet); } }
    else if (C.form === 'umbels') { const K = fibNear(Math.max(5, Math.round(N / 9))); for (let k = 0; k < K; k++) { const t = Math.sqrt((k + 0.5) / K), a = k * GA * RAD, ux = 0.82 * t * Math.cos(a), uz = 0.82 * t * Math.sin(a), uy = 0.25 - 0.18 * t * t;
        for (let j = 0; j < 9; j++) { const t2 = Math.sqrt((j + 0.5) / 9) * 0.13, a2 = j * GA * RAD; add([ux + t2 * Math.cos(a2), uy, uz + t2 * Math.sin(a2)], [0, 1, 0], 1, C.pet); } } }
    else for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, z = 1 - 2 * cap * t, rr = Math.sqrt(Math.max(0, 1 - z * z)), a = G ? i * GA * RAD : x.r() * TAU, fl = C.flat || 1;
      const p = [rr * Math.cos(a), (z - (1 - cap)) * fl + (C.lift || 0), rr * Math.sin(a)], big = C.lace ? (t > 0.72 ? 2.4 : 0.45) : 1; add(p, [rr * Math.cos(a), z, rr * Math.sin(a)], big, C.lace && t <= 0.72 ? 'dot' : C.pet); }
    pts.sort((a, b) => a.z - b.z); const fr = R * 0.13 * o.fsize / 100 * Math.sqrt(120 / Math.max(30, N)) * (C.fr || 1);
    const buckets = {}, centres = [], rays = [];
    pts.forEach((q) => { if (q.z < -0.35 && C.form !== 'umbels') return;   // hidden behind the head
      const k = Math.max(0, Math.min(5, Math.round((q.lit * 0.5 + 0.5) * (o.shade / 100) * 5 + (1 - o.shade / 100) * 2.5 + (q.z < 0 ? -1 : 0)))), vary = x.r() < o.vary / 100 ? 1 : 0;
      const loc = q.kind === 'dot' ? circ(0, 0, fr * 0.35) : clFloret(C.n, q.kind, fr * q.big, C.petW || 1);
      const sq = q.face;   // squash along the outward direction (a floret seen edge-on is thin)
      (buckets[k + '|' + vary] = buckets[k + '|' + vary] || []).push(`<path d="${loc}" transform="translate(${r2(q.x)} ${r2(q.y)}) rotate(${r2(q.ang / RAD)}) scale(${r2(sq)} 1)"/>`);
      if (C.eye && q.kind !== 'dot') centres.push(circ(q.x, q.y, fr * 0.14 * q.big));
      if (C.rays) rays.push(`M${P(cx, cy + R * (C.form === 'umbels' ? 0.55 : 0.05))}L${P(q.x, q.y)}`); });
    // the head's body: the outline (convex hull) of the floret centres, a little inside, so nothing shows through the gaps
    const hp = pts.filter((q) => q.z >= -0.35).map((q) => [q.x, q.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o2, a, b) => (a[0] - o2[0]) * (b[1] - o2[1]) - (a[1] - o2[1]) * (b[0] - o2[0]);
    const lo = [], hi = []; hp.forEach((q) => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }); hp.slice().reverse().forEach((q) => { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); });
    const hull = lo.slice(0, -1).concat(hi.slice(0, -1)), hx0 = hull.reduce((a, q) => a + q[0], 0) / (hull.length || 1), hy0 = hull.reduce((a, q) => a + q[1], 0) / (hull.length || 1), bk = C.bodyK == null ? 0.96 : C.bodyK;
    const body = hull.length > 2 && bk > 0 ? smoothLoop(hull.map((q) => [hx0 + (q[0] - hx0) * bk, hy0 + (q[1] - hy0) * bk])) : '';
    const stemTop = [cx, cy + R * (C.form === 'cone' ? 1.0 : C.form === 'umbels' ? 0.55 : 0.6)];
    return { pal, buckets, centres, body, rays: o.rays && C.rays ? rays.join('') : '', stem: !top && o.stem ? ribbon(quad(stemTop, [cx + 6, (stemTop[1] + 196) / 2], [cx - 2, 196], 10), 2.8, 4) : '',
      leaves: o.leaves ? (top ? [0, 1, 2, 3, 4].map((i) => blade([cx, cy], i * TAU / 5 + 0.3, R * 1.25, R * 0.3)).join('') : [-1, 1].map((sg) => blade([cx + sg, Math.min(190, stemTop[1] + 40)], -Math.PI / 2 + sg * 1.05, R * 0.75, R * 0.22)).join('')) : '', top }; };
  const CL_PARTS = [
    { id: 'leaves', l: 'Leaves', tip: 'Leaves under the head', draw: (x, c) => (x.geo.leaves ? sil(x, x.geo.leaves, c) : '') },
    { id: 'stem', l: 'Stem', tip: 'The stem (side view)', draw: (x, c) => (x.geo.stem ? x.F(x.geo.stem, c) : '') },
    { id: 'body', l: 'Head', tip: 'The shaded mass under the florets', draw: (x, c) => (x.geo.body ? (x.mode === 'colour' ? `<path d="${x.geo.body}" fill="${tone(x, x.colOf('florets'), -0.38)}"/>` : `<path d="${x.geo.body}" fill="#fff"/>`) : '') },
    { id: 'rays', l: 'Rays', tip: 'The little stalks from the centre to each floret (umbels, allium)', draw: (x, c) => (x.geo.rays ? x.L(x.geo.rays, c, x.w * 0.18) : '') },
    { id: 'florets', l: 'Florets', tip: 'The florets, lit on the side facing the light', draw: (x, c) => { const base = one(c); return Object.keys(x.geo.buckets).sort().map((k) => { const [lv, vy] = k.split('|').map(Number);
      const col = x.mode !== 'colour' ? '#fff' : tone(x, vy ? mix(base, '#ffffff', 0.35) : base, (lv - 2.5) * 0.12); return `<g fill="${col}"${x.mode === 'bw' ? ` stroke="#111" stroke-width="${r2(x.w * 0.25)}"` : ` stroke="${tone(x, base, -0.35)}" stroke-width="${r2(x.w * 0.08)}"`}>${x.geo.buckets[k].join('')}</g>`; }).join(''); } },
    { id: 'centres', l: 'Floret eyes', tip: 'The tiny centre of each floret', draw: (x, c) => (x.geo.centres.length ? x.F(x.geo.centres.join(''), c) : '') },
  ];
  const CL_S = (d) => [['view', 'View', 0, 0, 1, 'From the side or from above', 1], ['florets', 'Florets', 20, d.florets || 120, 400, 'How many florets', 1], ['size', 'Head size', 30, d.size || 72, 95, 'How big the head is'],
    ['fsize', 'Floret size', 50, 100, 170, 'Size of each floret'], ['shade', 'Dome shading', 0, 60, 100, 'Light on one side of the head, shade on the other'], ['vary', 'Colour mix', 0, d.vary == null ? 25 : d.vary, 100, 'Some florets paler (colour)'],
    ['rays', 'Rays', 0, 1, 1, 'Stalks to each floret (umbels, allium)', 1], ['stem', 'Stem', 0, 1, 1, 'A stem (side view)', 1], ['leaves', 'Leaves', 0, 1, 1, 'Leaves under the head', 1],
    ['golden', 'Golden', 0, 1, 1, 'Florets on the golden angle (even, no seams); off: random', 1], ['hue', 'Colour', 0, 0, 4, 'Colourway: 0 = by the Mix', 1]];
  const addCluster = (id, l, tip, cfg, cols, d = {}) => { CLCOL[id] = cols; CL_CFG[id] = cfg; ABD_geo.addShape(id, { l, tip, mainPart: 'florets', grp: 'Flower clusters', noLight: () => true,
    pal: { leaves: '#4f8a3a', stem: '#5a7a3a', rays: '#6a8a4a', florets: cols[0][1], centres: cols[0][2] || '#f4e6a0' }, s: CL_S(d), base: clBase(id), parts: CL_PARTS }); };
  addCluster('clhydrangea', 'Hydrangea (mophead)', 'A ball of four-petal florets', { form: 'ball', cap: 0.78, n: 4, pet: 'petal', fr: 1.4 }, [['blue', '#7f9be0'], ['pink', '#e88ab8'], ['white', '#eef2f6'], ['violet', '#a88ad8']], { florets: 160 });
  addCluster('cllacecap', 'Hydrangea (lacecap)', 'A flat cap of tiny fertile buds ringed by big open florets', { form: 'ball', cap: 0.28, flat: 1.4, lift: 0.3, n: 4, pet: 'petal', lace: true, fr: 0.9 }, [['blue', '#6f8fe0', '#3c4fa8'], ['pink', '#e88ab8', '#a84a7a'], ['white', '#f2f4f2', '#a8b8a0']], { florets: 140 });
  addCluster('clgeranium', 'Geranium umbel', 'A dome of five-petal florets on stalks from one point', { form: 'ball', cap: 0.55, n: 5, pet: 'petal', rays: true, eye: true, fr: 1.5 }, [['red', '#e23a3a', '#ffd0d0'], ['coral', '#f2705a', '#ffe0d0'], ['pink', '#ee7aa8', '#ffffff'], ['white', '#f8f4f4', '#e86a8a']], { florets: 40 });
  addCluster('cllilac', 'Lilac panicle', 'A cone of tiny four-petal florets', { form: 'cone', n: 4, pet: 'petal', fr: 0.85 }, [['lilac', '#b48ad8'], ['purple', '#7a4ab0'], ['white', '#f4f0f8'], ['pink', '#e0a0d0']], { florets: 220, vary: 35 });
  addCluster('clallium', 'Allium', 'A ball of six-pointed star florets on fine rays', { form: 'ball', cap: 1, n: 6, pet: 'star', rays: true, petW: 1.2, fr: 1.0, bodyK: 0.45 }, [['purple', '#9a5ad0'], ['violet', '#7a5ae0'], ['white', '#f0f0f6'], ['pink', '#d87ac0']], { florets: 180 });
  addCluster('clbougain', 'Bougainvillea', 'Loose clusters of three papery bracts, a tiny white flower in each', { form: 'ball', cap: 0.6, n: 3, pet: 'bract', eye: true, fr: 1.6, bodyK: 0.8 }, [['magenta', '#d8308a', '#fff6e0'], ['orange', '#f08a3a', '#fff6e0'], ['purple', '#a03ab0', '#fff6e0'], ['white', '#f6f0f4', '#f0e060']], { florets: 34, vary: 15 });
  addCluster('clqal', 'Queen Anne’s lace', 'A flat umbel of small umbels, each a cluster of tiny white florets', { form: 'umbels', n: 5, pet: 'petal', rays: true, fr: 0.75, bodyK: 0 }, [['white', '#fbfbf6', '#3a2020'], ['cream', '#f4ecd0', '#5a3030'], ['pink', '#f0c8d8', '#7a2040']], { florets: 160, vary: 10 });
  addCluster('clverbena', 'Verbena', 'A low dome of five-petal florets with pale eyes', { form: 'ball', cap: 0.32, flat: 1.2, lift: 0.25, n: 5, pet: 'petal', eye: true, fr: 1.4 }, [['purple', '#7a3ab0', '#f4e8ff'], ['red', '#d02a40', '#ffffff'], ['pink', '#e870a8', '#ffffff'], ['blue', '#5a5ad0', '#ffffff']], { florets: 40 });

  // ================================================================ SHRUB (side view): shadow → stems → back → leaves → sunlit → flowers
  const SHRUB_PROF = [(v) => 0.5 * Math.sqrt(Math.max(0, 1 - v * v)), (v) => 0.5 * Math.pow(Math.max(0, 1 - v * v), 0.3), (v) => 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.9)), 0.6), (v) => (v < 0.85 ? 0.5 : 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.85) / 0.15, 2))))];
  ABD_geo.addShape('shrub', { l: 'Shrub or bush', tip: 'A bush made of leaf clumps: dome, mound, column or clipped hedge, with flowers or berries', mainPart: 'leaves',
    pal: { shadow: '#3b4a2a', stems: '#6d4c32', back: '#2f6b2a', leaves: '#4f9a3c', light: '#8cc65a', flowers: ['#f06292', '#ffffff', '#ffd54f'] },
    s: [['form', 'Form', 0, 0, 3, 'Dome, wide mound, tall column, clipped hedge', 1], ['wide', 'Width', 30, 80, 96, 'How wide'], ['tall', 'Height', 20, 50, 90, 'How tall'],
      ['style', 'Foliage', 0, 0, 3, 'Leafy clumps, small leaves, round puffs, needle tufts', 1], ['clump', 'Clump size', 8, 16, 30, 'Size of each clump'], ['jag', 'Jagged', 0, 40, 80, 'Spiky edges'],
      ['flowers', 'Flowers', 0, 0, 60, 'Flowers or berries (0 none)', 1], ['fkind', 'Flower kind', 0, 1, 2, 'Berries, little flowers, blossoms', 1]],
    base(o, x) { const W = o.wide * 1.9, H = o.tall * 1.9, gy = 184 - o.clump * 0.5, hw = SHRUB_PROF[o.form] || SHRUB_PROF[0], cl = [], R = o.clump;
      for (let v = 0.04; v <= 1.001; v += R / H * 0.9) { const half = hw(v) * W; if (half < R * 0.3) continue; const y = gy - v * H + R * 0.4;
        for (let u = -half; u <= half + 0.1; u += R * 1.1) cl.push({ x: 100 + u + x.j(R * 0.4) + (x.r() - 0.5) * R * 0.3, y: y + x.j(R * 0.3), R: R * (0.8 + 0.4 * x.r()), edge: Math.abs(u) > half - R * 1.2 || v > 0.85 }); }
      cl.forEach((c) => { c.x = Math.max(c.R + 2, Math.min(198 - c.R, c.x)); c.y = Math.max(c.R + 2, Math.min(gy + 2, c.y)); }); cl.sort((a, b) => a.y - b.y); return { W, H, gy, cl }; },
    parts: [
      { id: 'shadow', l: 'Ground shadow', tip: 'The shadow on the ground (colour)', colourOnly: true, draw: (x, c) => `<path d="${ellR(100, x.geo.gy + 4, x.geo.W * 0.55, 6, 0)}" fill="${one(c)}" fill-opacity=".35"/>` },
      { id: 'stems', l: 'Stems', tip: 'Stems at the base', draw: (x, c) => { const g = x.geo; let d = ''; for (let k = 0; k < 5; k++) { const bx = 100 + (k - 2) * 5, tx = 100 + (k - 2) * g.W * 0.12; d += ribbon(quad([bx, g.gy + 2], [bx + (tx - bx) * 0.3, g.gy - g.H * 0.2], [tx, g.gy - g.H * 0.4], 8), 4, 1.6); } return x.F(d, c); } },
      { id: 'back', l: 'Back leaves', tip: 'The shaded under-layer (colour)', colourOnly: true, draw: (x, c) => x.F(x.geo.cl.map((q) => bunch(x.o.style, q.x + 2, q.y + 3, q.R * 1.12, x.r, x.o.jag / 100)).join(''), c) },
      { id: 'leaves', l: 'Leaves', tip: 'The leaf clumps', draw: (x, c) => sil(x, x.geo.cl.map((q) => bunch(x.mode === 'colour' || x.o.style !== 1 ? x.o.style : 0, q.x, q.y, q.R, x.r, x.o.jag / 100)).join(''), c) + (x.mode === 'bw' ? x.L2(x.geo.cl.filter(() => x.r() < 0.3).map((q) => `M${P(q.x - q.R * 0.5, q.y)}Q${P(q.x, q.y - q.R * 0.6)} ${P(q.x + q.R * 0.5, q.y)}`).join(''), c, x.w * 0.6) : '') },
      { id: 'light', l: 'Sunlit leaves', tip: 'Light on the top of the clumps (colour)', colourOnly: true, draw: (x, c) => x.F(x.geo.cl.filter((q) => q.edge || x.r() < 0.4).map((q) => bunch(x.o.style, q.x - q.R * 0.25, q.y - q.R * 0.3, q.R * 0.5, x.r, x.o.jag / 100)).join(''), c) },
      { id: 'flowers', l: 'Flowers', tip: 'Flowers or berries on the bush', draw: (x, c) => { const g = x.geo, n = x.o.flowers, cs = [].concat(c), k = x.o.fkind; let s = ''; if (!n || !g.cl.length) return '';
        for (let i = 0; i < n; i++) { const q = g.cl[Math.floor(x.r() * g.cl.length)], p = pol(q.x, q.y, q.R * 0.7 * x.r(), x.r() * TAU), col = cs[i % cs.length];
          if (k === 0) s += x.D(p[0], p[1], 2.4, col) + x.shine(circ(p[0] - 0.8, p[1] - 0.8, 0.7));
          else { const pr = k === 2 ? 3.4 : 2.2; let d = ''; for (let j = 0; j < 5; j++) { const pp = pol(p[0], p[1], pr, j * TAU / 5 + i); d += circ(pp[0], pp[1], pr * 0.62); } s += x.F(d, col) + x.D(p[0], p[1], pr * 0.45, '#f2b705'); } }
        return s; } },
    ] });

  // ================================================================ CONIFER (side view): trunk → back → boughs → sunlit → snow → cones
  function bough(L, o) { const fd = 1.5 + o.fringe * 0.06, m = Math.max(3, Math.round(L.hw / 4)), top = [L.cx, L.y - L.lh]; let d = `M${P(top[0], top[1])}Q${P(L.cx + L.hw * 0.55, L.y - L.lh * 0.35)} ${P(L.cx + L.hw, L.y + L.dr)}`;
    for (let k = 1; k <= 2 * m; k++) { const u = 1 - k / m, yb = L.y + L.dr * Math.pow(Math.abs(u), 1.5); d += `L${P(L.cx + L.hw * u, yb - (o.fringe > 0 && k % 2 ? fd : 0))}`; }
    return d + `Q${P(L.cx - L.hw * 0.55, L.y - L.lh * 0.35)} ${P(top[0], top[1])}Z`; }
  function pad(L, o, r) { const pts = [], N = 30, fd = 1.5 + o.fringe * 0.05; for (let i = 0; i < N; i++) { const a = i * TAU / N, s = Math.sin(a), rr = 1 - (s > 0 && i % 2 ? fd / (L.lh * 0.6) : 0) + (r() - 0.5) * 0.1; pts.push([L.cx + L.hw * Math.cos(a) * rr, L.y + L.lh * 0.45 * s * rr]); } return smoothLoop(pts); }
  ABD_geo.addShape('conifer', { l: 'Conifer (spruce, fir, cypress, pine)', tip: 'Layers of needled boughs, the lower ones wider; or cloud-like pads on a pine', mainPart: 'boughs',
    pal: { trunk: '#6d4c32', back: '#1d4a2b', boughs: '#2f6e3e', light: '#5e9e5a', snow: '#ffffff', cones: '#8a5a2b' },
    s: [['kind', 'Kind', 0, 0, 3, 'Spruce, fir (flat tiers), cypress (flame), pine (cloud pads)', 1], ['tall', 'Height', 50, 92, 96, 'How tall'], ['wide', 'Width', 25, 62, 95, 'How wide'],
      ['layers', 'Layers', 3, 9, 16, 'Layers of boughs', 1], ['droop', 'Droop', 0, 45, 100, 'How much the boughs hang'], ['fringe', 'Needles', 0, 55, 100, 'Needle points along each bough'],
      ['cones', 'Cones', 0, 0, 20, 'Cones hanging under the boughs', 1]],
    base(o, x) { const gy = 194, H = o.tall * 1.95, top = gy - H, W = o.wide * 1.95, L = [], k = o.kind;
      const prof = [(t) => Math.pow(t, 0.9), (t) => 0.15 + 0.85 * t, (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)), 0.9) * 0.5, (t) => 0.5 + 0.3 * t][k] || ((t) => t);
      for (let i = 0; i < o.layers; i++) { const t = (i + 1) / o.layers, lh = H * 0.86 / o.layers * (k === 1 ? 1.2 : 1.7);
        if (k === 3) { const side = i % 2 ? -1 : 1, hw = W * 0.26 * prof(t) * (0.75 + 0.5 * x.r()); L.push({ y: top + H * 0.75 * t, hw, lh: lh * 0.9, dr: 0, cx: 100 + side * W * 0.2 * t + x.j(8) }); }
        else L.push({ y: top + H * 0.86 * t, hw: W / 2 * prof(t) * (1 + x.j(0.12)), lh, dr: o.droop / 100 * lh * 0.7 * (1 + x.j(0.3)), cx: 100 + x.j(3) }); }
      return { gy, top, H, W, L }; },
    parts: [
      { id: 'trunk', l: 'Trunk', tip: 'The trunk (and the pine’s branches out to its pads)', draw: (x, c) => { const g = x.geo, tw = Math.max(4, g.W * 0.05), yt = x.o.kind === 3 ? g.top + g.H * 0.2 : g.top + g.H * 0.6; let s = x.F(poly([[100 - tw * 0.6, yt], [100 + tw * 0.6, yt], [100 + tw, g.gy], [100 - tw, g.gy]], true), c);
        if (x.o.kind === 3) s += x.F(g.L.map((L) => ribbon(quad([100, L.y + L.lh * 0.6], [(100 + L.cx) / 2, L.y + L.lh * 0.5], [L.cx, L.y], 8), tw * 0.7, tw * 0.3)).join(''), c); return s; } },
      { id: 'back', l: 'Back boughs', tip: 'The shaded boughs behind', draw: (x, c) => { const o = x.o; return x.F(x.geo.L.slice().reverse().map((L) => (o.kind === 3 ? pad({ ...L, cx: L.cx + 2, y: L.y + 3, hw: L.hw * 1.06 }, o, x.r) : bough({ ...L, cx: L.cx + 2, y: L.y + 3, hw: L.hw * 1.05 }, o))).join(''), c); } },
      { id: 'boughs', l: 'Boughs', tip: 'The layers of boughs, lower ones first', draw: (x, c) => { const o = x.o; return x.geo.L.map((L, i) => ({ L, i })).reverse().map(({ L, i }) => x.F(o.kind === 3 ? pad(L, o, x.r) : bough(L, o), i % 2 && x.mode === 'colour' ? mix(one(c), '#000000', 0.12) : c)).join(''); } },
      { id: 'light', l: 'Sunlit edges', tip: 'Light along the top of each bough (colour)', colourOnly: true, draw: (x, c) => x.geo.L.map((L) => (x.o.kind === 3 ? `<path d="${ellR(L.cx - L.hw * 0.2, L.y - L.lh * 0.18, L.hw * 0.6, L.lh * 0.16, 0)}" fill="${one(c)}" fill-opacity=".7"/>`
        : `<path d="M${P(L.cx, L.y - L.lh)}Q${P(L.cx - L.hw * 0.5, L.y - L.lh * 0.3)} ${P(L.cx - L.hw * 0.85, L.y + L.dr * 0.7)}Q${P(L.cx - L.hw * 0.42, L.y - L.lh * 0.12)} ${P(L.cx, L.y - L.lh)}Z" fill="${one(c)}" fill-opacity=".7"/>`)).join('') },
      { id: 'snow', l: 'Snow', tip: 'Snow along the top of each bough (off at first: tick it)', off: true, draw: (x, c) => x.F(x.geo.L.map((L) => (x.o.kind === 3 ? ellR(L.cx, L.y - L.lh * 0.3, L.hw * 0.8, L.lh * 0.14, 0)
        : `M${P(L.cx, L.y - L.lh)}Q${P(L.cx + L.hw * 0.5, L.y - L.lh * 0.32)} ${P(L.cx + L.hw * 0.8, L.y + L.dr * 0.5)}Q${P(L.cx + L.hw * 0.45, L.y - L.lh * 0.08)} ${P(L.cx, L.y - L.lh * 0.6)}Q${P(L.cx - L.hw * 0.45, L.y - L.lh * 0.08)} ${P(L.cx - L.hw * 0.8, L.y + L.dr * 0.5)}Q${P(L.cx - L.hw * 0.5, L.y - L.lh * 0.32)} ${P(L.cx, L.y - L.lh)}Z`)).join(''), c) },
      { id: 'cones', l: 'Cones', tip: 'Cones hanging under the boughs', draw: (x, c) => { const g = x.geo, n = x.o.cones; let d = ''; for (let k = 0; k < n; k++) { const L = g.L[Math.floor(x.r() * g.L.length)], px = L.cx + (x.r() * 2 - 1) * L.hw * 0.7, py = L.y + L.dr * 0.4 + 5; d += ellR(px, py, 2.6, 5, 90); } return n ? x.F(d, c) : ''; } },
    ] });

  // ================================================================ PALM TREE: trunk → rings → back fronds → coconuts → fronds
  function frondPath(f, o) { let d = ''; const pts = f.pts, n = o.leaflets;
    for (let i = 1; i <= n; i++) { const t = i / (n + 1), j = Math.round(t * (pts.length - 1)), p = pts[j], q = pts[Math.min(pts.length - 1, j + 1)], th = Math.atan2(q[1] - p[1], q[0] - p[0]) || f.a, len = f.len * 0.34 * Math.sin(Math.PI * (0.12 + 0.88 * t)) * (1 - 0.35 * t);
      [-1, 1].forEach((s) => { let a = th + s * 0.95; a += (Math.PI / 2 - a) * o.droop / 100 * 0.3; d += blade(p, a, len, len * 0.13); }); }
    return d; }
  ABD_geo.addShape('palm', { l: 'Palm tree', tip: 'A curved ringed trunk, coconuts and feathery fronds of many leaflets', mainPart: 'fronds',
    pal: { trunk: '#a27b52', rings: '#6e4f30', back: '#2e7d32', nuts: '#6b4a26', fronds: '#43a047' },
    s: [['tall', 'Height', 40, 80, 96, 'How tall'], ['lean', 'Lean', -30, 12, 30, 'Lean and curve of the trunk'], ['fronds', 'Fronds', 4, 9, 14, 'Fronds', 1], ['flen', 'Frond length', 30, 58, 75, 'How long the fronds are'],
      ['droop', 'Droop', 0, 55, 100, 'How much the fronds hang'], ['leaflets', 'Leaflets', 6, 18, 32, 'Leaflets on each side of a frond', 1], ['nuts', 'Coconuts', 0, 3, 7, 'Coconuts', 1], ['rings', 'Trunk rings', 4, 16, 30, 'Rings on the trunk', 1]],
    base(o, x) { const gy = 196, H = o.tall * 1.5, b = [100 - o.lean * 0.6, gy], tp = [100 + o.lean * 1.1, gy - H], ctl = [100 + o.lean * 1.4 + x.j(10), gy - H * 0.5], trunk = quad(b, ctl, tp, 28), fr = [];
      for (let k = 0; k < o.fronds; k++) { const a = (-90 + (k + 0.5) * 360 / o.fronds + x.j(15)) * RAD, len = o.flen * (0.85 + 0.3 * x.r()), dir = [Math.cos(a), Math.sin(a)], sag = o.droop / 100 * len * 0.65 * (1 - 0.4 * Math.max(0, -dir[1]));
        const end = [tp[0] + dir[0] * len, tp[1] + dir[1] * len * 0.8 + sag], c = [tp[0] + dir[0] * len * 0.55, tp[1] + dir[1] * len * 0.55 - len * 0.12];
        fr.push({ a, len, pts: quad(tp, c, [Math.max(3, Math.min(197, end[0])), Math.min(196, end[1])], 16), back: k % 2 === 1 }); }
      return { trunk, tp, fr }; },
    parts: [
      { id: 'trunk', l: 'Trunk', tip: 'The trunk', draw: (x, c) => x.F(ribbon(x.geo.trunk, 14, 7), c) },
      { id: 'rings', l: 'Trunk rings', tip: 'Rings round the trunk', draw: (x, c) => { const g = x.geo, n = x.o.rings; let d = ''; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, j = Math.round(t * (g.trunk.length - 1)), p = g.trunk[j], q = g.trunk[Math.min(g.trunk.length - 1, j + 1)], a = g.trunk[Math.max(0, j - 1)], dx = q[0] - a[0], dy = q[1] - a[1], m = Math.hypot(dx, dy) || 1, hw = (14 - 7 * t) / 2 * 0.9;
        d += `M${P(p[0] - dy / m * hw, p[1] + dx / m * hw)}Q${P(p[0] + dx / m * 2.5, p[1] + dy / m * 2.5)} ${P(p[0] + dy / m * hw, p[1] - dx / m * hw)}`; } return x.L2(d, c, x.w * 0.5); } },
      { id: 'back', l: 'Back fronds', tip: 'The fronds behind (darker)', draw: (x, c) => x.geo.fr.filter((f) => f.back).map((f) => x.L(poly(f.pts), c, x.w * 0.8) + x.F(frondPath(f, x.o), c)).join('') },
      { id: 'nuts', l: 'Coconuts', tip: 'Coconuts under the fronds', draw: (x, c) => { const g = x.geo; let s = ''; for (let k = 0; k < x.o.nuts; k++) { const a = (k / Math.max(1, x.o.nuts)) * Math.PI + 0.3 + x.j(0.3), p = pol(g.tp[0], g.tp[1] + 6, 6 + x.r() * 3, a); s += x.D(p[0], p[1], 5, c) + x.shine(circ(p[0] - 1.6, p[1] - 1.6, 1.4)); } return s; } },
      { id: 'fronds', l: 'Fronds', tip: 'The front fronds', draw: (x, c) => x.geo.fr.filter((f) => !f.back).map((f) => x.L(poly(f.pts), tone(x, c, -0.2), x.w * 0.8) + x.F(frondPath(f, x.o), c)).join('') },
    ] });

  // ================================================================ LEAF: stem → blade (holes cut in a monstera) → shading → veins
  function leafGeo(o, r) { const Lf = o.len * 1.75, W = Lf * o.wide / 100 * 0.5, k = o.type, teeth = o.teeth / 100, lobes = o.lobes, out = { Lf, holes: '', stemTo: 0, veins: '' };
    const sides = (hw, yOf, N) => { const L = [], R = []; for (let i = 0; i <= N; i++) { const t = i / N, cut = teeth > 0 && i % 2 ? 1 - teeth * 0.14 : 1, h = hw(t) * cut, y = yOf(t); L.push([-h, y]); R.push([h, y]); } return [...L, ...R.reverse().slice(1)]; };
    const sideVeins = (hw, n, yOf) => { let v = `M0 ${r2(yOf(0))}L0 ${r2(yOf(0.95))}`; for (let i = 1; i <= n; i++) { const t = 0.08 + 0.82 * i / (n + 1), y = yOf(t), y2 = yOf(Math.min(1, t + 0.1)), h = hw(Math.min(1, t + 0.1)) * 0.85; v += `M0 ${r2(y)}Q${r2(-h * 0.5)} ${r2((y + y2) / 2)} ${r2(-h)} ${r2(y2)}M0 ${r2(y)}Q${r2(h * 0.5)} ${r2((y + y2) / 2)} ${r2(h)} ${r2(y2)}`; } return v; };
    if (k === 1) {   // maple: 3 big pointed lobes + 2 small lower ones, each with a few teeth; U-shaped notches between (the seed varies each)
      const C = -Lf * 0.42, Rm = Lf * 0.5, nl = Math.max(3, Math.min(7, lobes)), side = (nl - 1) / 2, J = (a) => (r() * 2 - 1) * a, pts = [], vein = [];
      // lobe angles: the top one straight up, the others fanning down to about 100° each side; the lower ones shorter
      const lob = Array.from({ length: nl }, (_, q) => { const f = (q - side) / side, ang = -90 + f * (side >= 2 ? 112 : 70) + J(6), len = Rm * (1 - 0.42 * Math.pow(Math.abs(f), 1.6)) * (0.92 + J(0.08)); return { ang: ang * RAD, len, half: (Math.PI / nl) * (0.55 + J(0.06)) }; });
      const sinus = Rm * (0.3 + 0.1 * r()), nt = 1 + (teeth > 0.4 ? 2 : 1) + (r() < 0.5 ? 1 : 0), pol = (rr, a) => [rr * Math.cos(a), C + rr * Math.sin(a)];
      pts.push([0, C + sinus * 0.55]);   // the stem notch at the bottom
      lob.forEach((L, q) => { const a0 = L.ang - L.half, a1 = L.ang + L.half, prev = q ? lob[q - 1] : null;
        if (prev) { const am = (prev.ang + L.ang) / 2; pts.push(pol(sinus * 0.92, am - 0.05), pol(sinus, am), pol(sinus * 0.92, am + 0.05)); }   // the round bottom of the notch
        // a broad lobe: its width swells from the notch, then narrows to a sharp tip; teeth stick out along both sides
        const u = [Math.cos(L.ang), Math.sin(L.ang)], nv = [-u[1], u[0]], hw = (f) => L.len * 0.25 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * f)), at = (f, w) => [u[0] * (sinus + (L.len - sinus) * f) + nv[0] * w, C + u[1] * (sinus + (L.len - sinus) * f) + nv[1] * w];
        for (let t = 0; t < nt; t++) { const f0 = (t + 0.35) / (nt + 1), f1 = (t + 0.9) / (nt + 1); pts.push(at(f0, -hw(f0) * 0.84), at(f1, -hw(f1) * 1.12)); }
        pts.push(at(1, 0));
        for (let t = nt - 1; t >= 0; t--) { const f0 = (t + 0.35) / (nt + 1), f1 = (t + 0.9) / (nt + 1); pts.push(at(f1, hw(f1) * 1.12), at(f0, hw(f0) * 0.84)); }
        vein.push(`M0 ${r2(C + sinus * 0.55)}L${P(...pol(L.len * 0.9, L.ang))}`); });
      return { ...out, d: poly(pts, true), stemTo: C + sinus * 0.55, veins: vein.join('') }; }
    if (k === 2) {   // oak: long, widest past the middle, rounded lobes with deep narrow notches; the two sides offset; a round tip
      const n = Math.max(3, Math.min(9, lobes + (r() < 0.45 ? (r() < 0.5 ? -1 : 1) : 0))), depth = 0.42 + 0.2 * r(), sc = [0, 1].map(() => Array.from({ length: n + 1 }, () => 0.82 + 0.3 * r())), off = 0.25 + 0.25 * r();
      const env = (t) => W * 1.15 * Math.pow(Math.sin(Math.PI * Math.min(t, 0.985)), 0.5) * (0.55 + 0.6 * t) * (t > 0.85 ? 1 - Math.pow((t - 0.85) / 0.15, 2) * 0.55 : 1);
      const edge = (side, t) => { const u = t * n + (side ? off : 0), i = Math.floor(u), bump = Math.pow(Math.abs(Math.sin(Math.PI * u)), 0.45), lift = t < 0.12 ? t / 0.12 : 1; return env(t) * (1 - depth + depth * bump) * sc[side][Math.min(n, i)] * lift; };
      const N = 160, Lp = [], Rp = []; for (let q = 0; q <= N; q++) { const t = q / N, y = -Lf * t; Lp.push([-edge(0, t), y]); Rp.push([edge(1, t), y]); }
      let v = `M0 0L0 ${r2(-Lf * 0.97)}`; [0, 1].forEach((side) => { for (let i = 0; i < n; i++) { const t = (i + 0.5 - (side ? off : 0)) / n; if (t < 0.12 || t > 0.93) continue; const w = edge(side, t) * 0.85, sg = side ? 1 : -1; v += `M0 ${r2(-Lf * (t - 0.06))}Q${r2(sg * w * 0.45)} ${r2(-Lf * (t - 0.02))} ${r2(sg * w)} ${r2(-Lf * t)}`; } });
      return { ...out, d: smoothLoop([...Lp, ...Rp.reverse().slice(1, -1)]), veins: v }; }
    if (k === 4) {   // fern frond: pinnae along the rachis, each made of little leaflets (two levels: a fractal)
      let d = ''; const n = 10 + lobes * 2; for (let i = 0; i < n; i++) { const t = 0.06 + 0.92 * i / n, y = -Lf * t, len = W * 1.6 * Math.sin(Math.PI * (0.1 + 0.9 * t)) * (1 - 0.35 * t);
        [-1, 1].forEach((s) => { const a = (s < 0 ? Math.PI : 0) - s * 0.55, m = Math.max(3, Math.round(len / 4)); for (let q = 0; q < m; q++) { const f = q / m, p = [s * len * f * Math.cos(0.55) * 1, y - len * f * Math.sin(0.55)], sz = (len / m) * 0.95 * (1 - f * 0.6); d += ellR(p[0], p[1], sz * 0.7, sz * 0.42, a / RAD); } }); }
      return { ...out, d, veins: `M0 0L0 ${r2(-Lf * 0.98)}`, fern: true }; }
    if (k === 5) {   // ginkgo: a fan with a notch
      const B = -Lf * 0.42, Rg = Lf * 0.5, pts = [[0, B]]; for (let i = 0; i <= 40; i++) { const ph = (-90 - 75 + 150 * i / 40) * RAD, dd = (ph / RAD + 90) / 7, rr = Rg * (1 - 0.22 * Math.exp(-dd * dd)) * (1 + 0.025 * Math.sin(i * 1.7)); pts.push([rr * Math.cos(ph), B + rr * Math.sin(ph)]); }
      let v = ''; for (let i = 0; i <= 16; i++) { const ph = (-90 - 70 + 140 * i / 16) * RAD; v += `M0 ${r2(B)}L${P(Rg * 0.9 * Math.cos(ph), B + Rg * 0.9 * Math.sin(ph))}`; }
      return { ...out, d: smoothLoop(pts), stemTo: B, veins: v }; }
    if (k === 6 || k === 3) {   // heart (and monstera, a big heart with holes and slits)
      const Wk = k === 3 ? W * 1.1 : W, hw = (t) => Wk * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.7) * (1 - 0.2 * t), yOf = (t) => -Lf * t + Lf * 0.12 * Math.max(0, 1 - t / 0.2);
      const pts = [[0, -Lf * 0.03], ...sides(hw, yOf, 40).slice(0)], res = { ...out, d: teeth > 0 ? poly(pts, true) : smoothLoop(pts), stemTo: -Lf * 0.03, veins: sideVeins(hw, 6, yOf) };
      if (k === 3) { let h = ''; for (let i = 1; i <= lobes; i++) { const t = 0.16 + 0.68 * i / (lobes + 1), y = yOf(t), w = hw(t);
          [-1, 1].forEach((s) => { h += ellR(s * w * 0.32, y, Math.max(2, w * 0.1), Math.max(1.5, Lf * 0.022), s * 25); const y0 = y - Lf * 0.04; h += poly([[s * w * 0.55, y0], [s * w * 0.93, y0 - Lf * 0.05], [s * w * 0.93, y0 - Lf * 0.05 - 2.6], [s * w * 0.55, y0 - 2.4]], true); }); }
        res.holes = h; }
      return res; }
    const hw = k === 2 ? (t) => W * Math.pow(Math.sin(Math.PI * t), 0.75) * (1 - 0.25 * t) * (0.58 + 0.42 * Math.abs(Math.sin(t * Math.PI * lobes))) : (t) => W * Math.pow(Math.sin(Math.PI * t), 0.75) * (1 - 0.25 * t), yOf = (t) => -Lf * t;
    const pts = sides(hw, yOf, teeth > 0 || k === 2 ? 60 : 30);
    return { ...out, d: teeth > 0 ? poly(pts, true) : smoothLoop(pts), veins: sideVeins(hw, k === 2 ? lobes : 7, yOf) }; }
  ABD_geo.addShape('leaf1', { l: 'Leaf (maple, oak, monstera, fern…)', tip: 'One leaf: plain, maple, oak, monstera, fern frond, ginkgo or heart; stem, shading and veins as layers', mainPart: 'blade',
    pal: { stem: '#5d7f2d', blade: '#4caf50', shade: '#000000', veins: '#2e7d32' },
    s: [['type', 'Kind', 0, 0, 6, 'Plain, maple, oak, monstera, fern frond, ginkgo, heart', 1], ['len', 'Length', 50, 88, 98, 'How long'], ['wide', 'Width', 25, 55, 110, 'How wide'],
      ['tilt', 'Tilt', -50, -15, 50, 'Turn the leaf'], ['teeth', 'Teeth', 0, 0, 100, 'A saw-tooth edge'], ['lobes', 'Lobes', 3, 5, 9, 'Lobes (maple, oak), holes (monstera) or pinnae (fern)', 1],
      ['veins', 'Veins', 0, 60, 100, 'How strong the veins are'], ['shade', 'Shading', 0, 60, 100, 'Light and dark halves (colour)'], ['stem', 'Stem', 0, 1, 1, 'A stem', 1]],
    base(o, x) { const big = o.type === 3 || o.type === 6, g = leafGeo({ ...o, len: o.len * (big ? 0.85 : 1) }, x.r); g.bx = 100 - o.tilt * (o.type === 5 ? 0.9 : 0.5); g.by = 186 - (big ? g.Lf * 0.13 : 0); return g; },
    parts: (() => { const put = (x, s) => at(x.geo.bx, x.geo.by, x.o.tilt, s);
      return [
        { id: 'stem', l: 'Stem', tip: 'The leaf stalk', draw: (x, c) => (x.o.stem ? put(x, x.L(`M0 ${r2(Math.min(12, 196 - x.geo.by))}L0 ${r2(x.geo.stemTo)}`, c, x.w * 1.4 + 1)) : '') },
        { id: 'blade', l: 'Leaf', tip: 'The leaf blade (a monstera’s holes are cut out of it)', draw: (x, c) => put(x, x.F(x.geo.d + x.geo.holes, c, x.geo.holes ? ' fill-rule="evenodd"' : '')) },
        { id: 'shade', l: 'Shading', tip: 'A darker and a lighter half (colour)', colourOnly: true, draw: (x) => (x.o.shade > 0 && !x.geo.fern ? gradSide(x.uid + 'g') + put(x, `<path d="${x.geo.d + x.geo.holes}" fill="url(#${x.uid}g)" fill-rule="evenodd" opacity="${r2(x.o.shade / 100 * 1.6)}"/>`) : '') },
        { id: 'veins', l: 'Veins', tip: 'The midrib and veins', draw: (x, c) => (x.o.veins > 0 ? put(x, x.L2(x.geo.veins, c, x.w * (0.25 + 0.5 * x.o.veins / 100))) : '') },
      ]; })() });

  // ================================================================ HOUSEPLANTS FROM ABOVE (2026-12-26, from the user's reference sheets)
  // Leaves come out of the centre one after another, each 137.5° (the golden angle) round from the last; the newest leaves are in the
  // middle, smaller and more upright (so they look shorter from above), the oldest outside and biggest (each φ^-1.1 per turn).
  // Every leaf: a stalk from the centre, then the blade from the Leaf maker's shapes, its pattern (stripes, coloured veins, blotches,
  // edge band…) clipped inside it, shading and veins. Drawn oldest first, so the young leaves lie on top, as they do.
  const HP_TYPE = { 0: 0, 1: 0, 2: 6, 3: 3, 6: 4, 7: 1, 8: 6 };
  function hpLeaf(o, Lf, W, r) {
    if (o.leaf === 4) { const R = Lf / 2; let v = ''; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; v += `M0 ${r2(-R * 0.72)}L${P(Math.cos(a) * R * 0.85, -R * 0.72 + Math.sin(a) * R * 0.85)}`; }   // round, the stalk joins under the middle (pilea)
      return { d: circ(0, -R * 0.72, R), veins: v, holes: '', stemTo: -R * 0.72, hw: (t) => R }; }
    if (o.leaf === 5) { const hw = (t) => W * Math.min(1, t * 7 + 0.25) * (t < 0.72 ? 1 : Math.sqrt(Math.max(0, (1 - t) / 0.28)));   // sword (snake plant, spider plant)
      const L = [], R2 = []; for (let i = 0; i <= 30; i++) { const t = i / 30, h = hw(t) * (1 + (o.teeth / 100) * 0.12 * Math.sin(t * 40)); L.push([-h, -Lf * t]); R2.push([h, -Lf * t]); }
      return { d: smoothLoop([...L, ...R2.reverse().slice(1)]), veins: `M0 0L0 ${r2(-Lf * 0.94)}`, holes: '', stemTo: 0, hw }; }
    if (o.leaf === 3) {   // monstera: a heart leaf with real fenestration: deep slits along the side veins, nearly to the edge, and holes by the midrib
      const g = leafGeo({ type: 6, len: Lf / 1.75, wide: o.wide, teeth: 0, lobes: o.lobes }, r), hw = (t) => W * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.7) * (1 - 0.2 * t), yOf = (t) => -Lf * t + Lf * 0.12 * Math.max(0, 1 - t / 0.2);
      const n = Math.max(3, o.lobes + 1); let h = '', v = `M0 ${r2(yOf(0))}L0 ${r2(yOf(0.96))}`;
      for (let i = 1; i <= n; i++) { const t = 0.14 + 0.72 * i / (n + 1), y = yOf(t), w = hw(t), sw = Lf * (0.022 + 0.01 * r());
        [-1, 1].forEach((sg) => { const y1 = y - Lf * 0.1, x0 = sg * w * (0.3 + 0.08 * r()), x1 = sg * hw(Math.min(0.95, t + 0.1)) * 0.86;   // the slit runs out and up, like the vein beside it
          h += `M${P(x0, y)}Q${P((x0 + x1) / 2, y - Lf * 0.04)} ${P(x1, y1)}L${P(x1, y1 - sw)}Q${P((x0 + x1) / 2, y - Lf * 0.04 - sw)} ${P(x0, y - sw * 0.6)}Z`;
          if (i < n && r() < 0.8) h += ellR(sg * w * 0.16, y - Lf * 0.05, Math.max(1.2, w * 0.07), Math.max(1, Lf * 0.018), sg * 30);
          v += `M0 ${r2(y + Lf * 0.03)}Q${P(sg * w * 0.5, y - Lf * 0.02)} ${P(sg * w * 0.95, y - Lf * 0.12)}`; }); }
      return { d: g.d, holes: h, veins: v, stemTo: g.stemTo, hw }; }
    const g = leafGeo({ type: HP_TYPE[o.leaf] || 0, len: Lf / 1.75 * (o.leaf === 7 ? 1.3 : 1), wide: o.leaf === 8 ? o.wide * 0.8 : o.wide, teeth: o.teeth, lobes: o.lobes }, r);
    g.hw = (t) => W * Math.pow(Math.sin(Math.PI * Math.min(t, 0.999)), 0.75); return g; }
  function hpPattern(k, Lf, hw, r, pc, w) {
    const ys = (t) => -Lf * t; let s = '';
    if (k === 1) { let d = ''; for (let i = 1; i <= 9; i++) { const t = 0.08 + 0.84 * i / 10, h = hw(t); d += `M0 ${r2(ys(t))}Q${r2(-h * 0.5)} ${r2(ys(t + 0.03))} ${r2(-h * 1.05)} ${r2(ys(t + 0.09))}M0 ${r2(ys(t))}Q${r2(h * 0.5)} ${r2(ys(t + 0.03))} ${r2(h * 1.05)} ${r2(ys(t + 0.09))}`; }
      return `<path d="${d}" fill="none" stroke="${pc}" stroke-width="${r2(Lf * 0.035)}" stroke-linecap="round"/>`; }
    if (k === 3 || k === 5) { const n = k === 3 ? 16 : 40; let d = ''; for (let i = 0; i < n; i++) { const t = 0.1 + 0.82 * r(), h = hw(t) * 0.85, xx = (r() * 2 - 1) * h;
        d += k === 3 ? `M${r2(xx - Lf * 0.05)} ${r2(ys(t))}a${r2(Lf * 0.05)} ${r2(Lf * 0.025)} ${r2(r() * 60 - 30)} 1 0 ${r2(Lf * 0.1)} 0a${r2(Lf * 0.05)} ${r2(Lf * 0.025)} 0 1 0 ${r2(-Lf * 0.1)} 0Z` : circ(xx, ys(t), Lf * (0.008 + 0.012 * r())); }
      return `<path d="${d}" fill="${pc}" fill-opacity="${k === 3 ? 0.75 : 0.85}"/>`; }
    if (k === 6) return `<path d="M0 ${r2(-Lf * 0.02)}Q${r2(hw(0.5) * 0.5)} ${r2(-Lf * 0.5)} 0 ${r2(-Lf * 0.97)}Q${r2(-hw(0.5) * 0.5)} ${r2(-Lf * 0.5)} 0 ${r2(-Lf * 0.02)}Z" fill="${pc}"/>`;
    if (k === 7) { let d = ''; for (let i = 1; i <= 8; i++) { const t = 0.08 + 0.84 * i / 9, h = hw(t), big = i % 2 ? 0.62 : 0.34;
        [-1, 1].forEach((sg) => { d += `M${r2(sg * h * 0.08)} ${r2(ys(t))}Q${r2(sg * h * big * 0.7)} ${r2(ys(t) - Lf * 0.035)} ${r2(sg * h * big)} ${r2(ys(t + 0.02))}Q${r2(sg * h * big * 0.6)} ${r2(ys(t) + Lf * 0.03)} ${r2(sg * h * 0.08)} ${r2(ys(t))}Z`; }); }
      return `<path d="${d}" fill="${pc}"/>`; }
    if (k === 8) { let d = ''; for (let i = 1; i <= 11; i++) { const t = 0.05 + 0.9 * i / 12, h = hw(t) * 1.1, y = ys(t); d += `M${r2(-h)} ${r2(y)}`; for (let q = 1; q <= 6; q++) d += `L${r2(-h + 2 * h * q / 6)} ${r2(y + (q % 2 ? -1 : 1) * Lf * 0.018)}`; }
      return `<path d="${d}" fill="none" stroke="${pc}" stroke-width="${r2(Lf * 0.022)}" stroke-opacity=".7"/>`; }
    return s; }
  const PCOL = {};
  const hpBase = (id) => (o, x) => { const cw = pickCol(o, x, PCOL[id]); const pal = { leaves: cw[1], pattern: cw[2] || cw[1], veins: cw[3] || mix(cw[1], '#000000', 0.3), stems: cw[4] || mix(cw[1], '#000000', 0.2) };
    const n = Math.max(3, Math.round(o.count)), G = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100)), spin = x.r() * 360, L = [];
    for (let k = 0; k < n; k++) { const ev = -90 + k * 360 / n + x.j(360 / n * 0.25), go = spin + k * GA + x.j(4), a = angTo(ev, go, G);
      const f = Math.max(0, (k / n - 0.3) / 0.7), sc = (1 - G) * (0.82 + 0.18 * x.r()) * (1 - 0.3 * k / n) + G * Math.pow(1 / PHI, 1.2 * f) * (0.95 + 0.1 * x.r());   // the outer leaves about the same size, the young middle ones smaller
      const reach = Math.min(97, o.size) * sc;
      L.push({ k, a, reach, sc }); }
    balance(L, (q) => q.a, (q) => q.reach, (q, v) => { q.reach = v; }, (o.bal == null ? 70 : o.bal) / 100);
    L.forEach((q) => { q.reach = Math.min(97, q.reach); q.r0 = q.reach * o.pet / 100; q.Lf = Math.max(6, q.reach - q.r0); q.W = q.Lf * o.wide / 100 * 0.5; q.g = hpLeaf(o, q.Lf, q.W, x.r); });
    return { L, pal, potR: o.potr }; };
  const hpPut = (lf, dx, dy, s) => { const p = pol(100, 100, lf.r0, lf.a * RAD); return at(p[0] + (dx || 0), p[1] + (dy || 0), lf.a + 90, s); };
  const HP_PARTS = [
    { id: 'pot', l: 'Pot', tip: 'The pot’s rim seen from above', draw: (x, c) => (x.o.pot ? x.F(circ(100, 100, x.geo.potR), c) + x.L2(circ(100, 100, x.geo.potR * 0.9), tone(x, c, 0.3), x.w * 0.6) : '') },
    { id: 'soil', l: 'Soil', tip: 'The soil in the pot', draw: (x, c) => { if (!x.o.pot) return ''; const R = x.geo.potR * 0.84; let sp = ''; if (x.mode === 'colour') for (let k = 0; k < 50; k++) { const p = pol(100, 100, R * Math.sqrt(x.r()), x.r() * TAU); sp += circ(p[0], p[1], 0.5 + x.r() * 0.9); }
      return x.F(circ(100, 100, R), c) + (sp ? `<path d="${sp}" fill="${tone(x, c, 0.22)}"/>` : ''); } },
    { id: 'shadow', l: 'Shadow', tip: 'The leaves’ shadow on what is below (colour)', colourOnly: true, draw: (x, c) => `<g fill="${one(c)}" fill-opacity=".2">${x.geo.L.map((lf) => hpPut(lf, 4, 5, `<path d="${lf.g.d}"/>`)).join('')}</g>` },
    { id: 'stems', l: 'Leaf stalks', tip: 'The stalks from the middle out to each leaf', draw: (x, c) => { if (!x.o.pet) return ''; let d = ''; x.geo.L.forEach((lf) => { const e = pol(100, 100, lf.r0 - (lf.g.stemTo || 0) + 2, lf.a * RAD); d += `M100 100L${P(...e)}`; }); return x.L(d, c, x.w * 0.9 + 1.2); } },
    { id: 'leaves', l: 'Leaves', tip: 'Every leaf with its pattern, shading and veins (oldest first, the young ones on top)', draw: (x, c) => { const o = x.o, gid = x.uid + 'g', pc = one(x.colOf('pattern')), vc = one(x.colOf('veins')); let s = x.mode === 'colour' ? gradSide(gid) : '';
      x.geo.L.forEach((lf) => { const d = lf.g.d + (lf.g.holes || ''), ev = lf.g.holes ? ' fill-rule="evenodd"' : '', cid = x.uid + 'c' + lf.k; let q = x.mode === 'bw' ? sil(x, d, c) : x.F(d, c, ev);
        if (x.mode === 'colour' && o.pattern) { const pk = o.pattern; const inner = pk === 2 ? `<path d="${lf.g.veins}" fill="none" stroke="${pc}" stroke-width="${r2(lf.Lf * 0.028)}" stroke-linecap="round"/>` : pk === 4 ? `<path d="${lf.g.d}" fill="none" stroke="${pc}" stroke-width="${r2(Math.max(2, lf.W * 0.32))}"/>` : hpPattern(pk, lf.Lf, lf.g.hw, x.r, pc, x.w);
          q += `<clipPath id="${cid}"><path d="${d}"${ev ? ' clip-rule="evenodd"' : ''}/></clipPath><g clip-path="url(#${cid})">${inner}</g>`; }
        if (x.mode === 'colour' && o.shade > 0 && o.leaf !== 6) q += `<path d="${d}" fill="url(#${gid})"${ev} opacity="${r2(o.shade / 100 * 1.4)}"/>`;
        const vs = o.pattern === 2 && x.mode !== 'colour' ? 45 : o.pattern === 2 ? 0 : o.veinsS; if (vs > 0) q += x.L2(lf.g.veins, x.mode === 'colour' ? vc : c, x.w * (0.2 + 0.45 * vs / 100));   // coloured veins in colour; plain veins in black and white
        s += hpPut(lf, 0, 0, q); });
      return s; } },
    { id: 'pattern', l: 'Pattern', tip: 'The colour of the leaf pattern (drawn with each leaf: stripes, veins, blotches, edge band…)', draw: () => '' },
    { id: 'veins', l: 'Veins', tip: 'The colour of the veins (drawn with each leaf)', draw: () => '' },
  ];
  const addPlant = (id, l, tip, pal, d, cols) => { PCOL[id] = cols; ABD_geo.addShape(id, { l, tip, mainPart: 'leaves', grp: 'Plants from above', pal: { pot: '#b86a3c', soil: '#4a3526', shadow: '#1b2a12', ...pal }, base: hpBase(id), parts: HP_PARTS,
    s: [['leaf', 'Leaf', 0, d.leaf, 8, 'Oval (ficus, calathea), lance (rattlesnake plant), heart (philodendron), monstera, round (pilea), sword (snake plant, spider plant), frond (fern, palm), hand (fatsia, schefflera), arrow (alocasia, caladium)', 1],
      ['count', 'Leaves', 3, d.count, 34, 'How many leaves (13, 21… the Fibonacci numbers look most natural)', 1], ['size', 'Size', 50, d.size || 94, 98, 'How far the biggest leaves reach'],
      ['wide', 'Leaf width', 10, d.wide, 120, 'How wide each leaf is'], ['pet', 'Stalks', 0, d.pet, 70, 'How long the leaf stalks are, as a share of the reach (pilea, alocasia: long; snake plant: none)'],
      ['lobes', 'Lobes or holes', 3, d.lobes || 5, 9, 'Lobes of a hand leaf, holes of a monstera, pinnae of a frond', 1], ['teeth', 'Wavy edge', 0, d.teeth || 0, 100, 'A wavy or toothed edge'],
      ['pattern', 'Pattern', 0, d.pattern || 0, 8, 'None, stripes (calathea orbifolia), coloured veins (caladium, alocasia), blotches (aglaonema, dieffenbachia), edge band (hosta, snake plant), speckles (croton, polka-dot), centre band (spider plant), feathering (rattlesnake, peacock plant), cross bands (snake plant)', 1],
      ['shade', 'Shading', 0, d.shade == null ? 55 : d.shade, 100, 'A darker and a lighter half on each leaf (colour)'], ['veinsS', 'Veins', 0, d.veins == null ? 40 : d.veins, 100, 'How strong the veins are'],
      ['bal', 'Balance', 0, 70, 100, 'Nature is never quite even: 0 = the raw golden growth (it leans to one side), 100 = weighed and centred; in between keeps a natural lean'], ['golden', 'Golden growth', 0, 100, 100, 'How the plant grows: 100 = like a real plant, each new leaf 137.5° (the golden angle) round from the last and a little smaller; 0 = evenly round'],
      ['pot', 'Pot', 0, d.pot == null ? 1 : d.pot, 1, 'A pot under the plant', 1], ['potr', 'Pot size', 20, d.potr || 44, 80, 'Pot size'],
      ['hue', 'Colours', 0, 0, cols.length, `0 = by the seed; 1–${cols.length}: ${cols.map((q) => q[0]).join(', ')}`, 1]] }); };
  const HPG = { leaves: '#3f8f3a', stems: '#4f7a2a', pattern: '#c9e3a0', veins: '#2c5e24' };
  // [name, leaf, pattern, veins, stalks]
  addPlant('monstera', 'Monstera (from above)', 'Big heart leaves with holes and slits on long stalks', HPG, { leaf: 3, count: 8, size: 98, wide: 100, pet: 26, lobes: 5, veins: 35 },
    [['green', '#2f7d32', '#9ccc65', '#1b5e20'], ['dark', '#1f5e2a', '#7cb342', '#123d1a'], ['variegated', '#3f8f3a', '#f1f3e0', '#1f5e20'], ['lime', '#7cb342', '#c5e1a5', '#33691e']]);
  addPlant('calathea', 'Calathea orbifolia (from above)', 'Round leaves with pale silver stripes, in a dense rosette', HPG, { leaf: 0, count: 13, size: 92, wide: 95, pet: 30, pattern: 1, veins: 0, shade: 45 },
    [['silver stripes', '#4f8a4a', '#c8dcb8', '#2c5e24'], ['dark', '#2f6b3a', '#a5c8a0', '#1b3f20'], ['bright', '#6aa84f', '#e0efc8', '#33691e']]);
  addPlant('rattlesnake', 'Rattlesnake plant (from above)', 'Long wavy lance leaves with dark ovals in a feather pattern (calathea lancifolia)', HPG, { leaf: 1, count: 13, size: 95, wide: 28, pet: 22, teeth: 30, pattern: 7, veins: 0 },
    [['classic', '#9ccc65', '#2e5d2a', '#33691e'], ['peacock', '#a5c99a', '#3a5a2a', '#2c4a20'], ['pale', '#c5e1a5', '#558b2f', '#33691e']]);
  addPlant('snakeplant', 'Snake plant (from above)', 'Stiff upright swords with cross bands and a yellow edge (sansevieria), no stalks', HPG, { leaf: 5, count: 8, size: 90, wide: 26, pet: 0, pattern: 8, veins: 0, shade: 50, potr: 40 },
    [['banded', '#3f6f3a', '#1e3b1e', '#2c5e24'], ['laurentii', '#3f6f3a', '#1e3b1e', '#2c5e24'], ['moonshine', '#a5c0a8', '#7c9a80', '#5c7a60'], ['dark', '#1f3f22', '#0f2412', '#163018']]);
  addPlant('pilea', 'Chinese money plant (from above)', 'Round coin leaves held out on long stalks (pilea)', HPG, { leaf: 4, count: 13, size: 92, wide: 100, pet: 55, veins: 30, shade: 40, potr: 34 },
    [['green', '#5aa84a', '#5aa84a', '#3a7a30'], ['dark', '#3f8f3a', '#3f8f3a', '#2a5e24'], ['variegated', '#6ab04c', '#eef3dc', '#3a7a30']]);
  addPlant('ficus', 'Rubber plant / fiddle-leaf fig (from above)', 'Big glossy oval leaves spiralling up the stem (ficus)', HPG, { leaf: 0, count: 13, size: 95, wide: 62, pet: 18, veins: 45, shade: 70 },
    [['rubber plant', '#1f4d2a', '#1f4d2a', '#5a8a5a', '#7a2a2a'], ['fiddle-leaf', '#3f7f3a', '#3f7f3a', '#b5d39a'], ['burgundy', '#3a1f2a', '#3a1f2a', '#8a4a5a', '#5a1a2a'], ['tineke', '#6f9f5a', '#f0ecd0', '#c0d8a0']]);
  addPlant('fern', 'Fern (from above)', 'Arching fronds of many small leaflets (Boston fern)', HPG, { leaf: 6, count: 21, size: 96, wide: 34, pet: 12, lobes: 9, veins: 0, shade: 0 },
    [['green', '#4f9a3c', '#4f9a3c', '#2f6b2a'], ['lime', '#8bc34a', '#8bc34a', '#558b2f'], ['blue', '#5f9a7a', '#5f9a7a', '#3a6a50']]);
  addPlant('aglaonema', 'Chinese evergreen (from above)', 'Lance leaves splashed silver or pink (aglaonema)', HPG, { leaf: 1, count: 13, size: 92, wide: 42, pet: 24, pattern: 3, veins: 25 },
    [['silver', '#3f7a46', '#d8e6d0', '#2c5e30'], ['pink', '#4f7a46', '#f4a6b8', '#c2185b'], ['red', '#5a3a3a', '#e0526a', '#3a1a1a'], ['cream', '#4f8a40', '#f2ecc8', '#2c5e24']]);
  addPlant('caladium', 'Caladium (from above)', 'Papery arrow leaves with bold coloured veins', HPG, { leaf: 8, count: 8, size: 94, wide: 80, pet: 40, pattern: 2, veins: 0, shade: 35 },
    [['white queen', '#e8f0dc', '#d81b60', '#d81b60'], ['pink', '#f4b6c6', '#c2185b', '#c2185b'], ['red heart', '#3f8f3a', '#e0283f', '#e0283f'], ['green and white', '#4f9a3c', '#f4f6ee', '#f4f6ee']]);
  addPlant('alocasia', 'Alocasia (from above)', 'Dark arrow leaves with white veins on long stalks (elephant ear)', HPG, { leaf: 8, count: 6, size: 98, wide: 105, pet: 30, pattern: 2, veins: 0, shade: 65 },
    [['polly', '#1f3a2a', '#e8f0e0', '#e8f0e0'], ['zebrina', '#3f6f3a', '#a5c89a', '#a5c89a'], ['black velvet', '#151f1a', '#c8d8c8', '#c8d8c8']]);
  addPlant('fatsia', 'Fatsia / schefflera (from above)', 'Glossy hand-shaped leaves on long stalks', HPG, { leaf: 7, count: 8, size: 97, wide: 100, pet: 26, lobes: 7, veins: 40, shade: 55 },
    [['green', '#2f7d32', '#2f7d32', '#1b5e20'], ['variegated', '#4f9a3c', '#f0f2dc', '#2c5e24'], ['bright', '#6aa84f', '#6aa84f', '#33691e']]);
  addPlant('hosta', 'Hosta (from above)', 'Broad leaves with a cream edge band, in a mound', HPG, { leaf: 0, count: 13, size: 94, wide: 72, pet: 22, pattern: 4, veins: 55, shade: 50, pot: 0 },
    [['cream edge', '#3f7a3a', '#f2ecc8', '#2c5e24'], ['blue', '#5f8a8a', '#5f8a8a', '#3a6060'], ['gold', '#b5c84a', '#6a8a3a', '#7a8a2a'], ['white edge', '#2f6b3a', '#fafaf2', '#1f4d2a']]);
  addPlant('spiderplant', 'Spider plant (from above)', 'Arching narrow leaves with a white centre band (chlorophytum)', HPG, { leaf: 5, count: 21, size: 96, wide: 12, pet: 8, pattern: 6, veins: 0, shade: 30 },
    [['variegated', '#4f9a3c', '#f2f5e8', '#2c5e24'], ['reverse', '#f2f5e8', '#4f9a3c', '#2c5e24'], ['green', '#5aa84a', '#5aa84a', '#3a7a30']]);
  addPlant('croton', 'Croton (from above)', 'Leathery leaves in yellow, orange and red with speckles and veins', HPG, { leaf: 1, count: 13, size: 92, wide: 36, pet: 16, pattern: 2, veins: 0, shade: 55 },
    [['petra', '#2f5a2a', '#f4c430', '#f4c430'], ['red', '#8a2a1a', '#f4a030', '#f4a030'], ['gold dust', '#2f6b2a', '#f2d24a', '#f2d24a']]);
  addPlant('dieffenbachia', 'Dumb cane (from above)', 'Big oval leaves blotched cream (dieffenbachia)', HPG, { leaf: 0, count: 8, size: 95, wide: 52, pet: 26, pattern: 3, veins: 35 },
    [['camille', '#3f8f3a', '#f2ecc8', '#2c5e24'], ['tropic', '#2f6b2a', '#cfe3b0', '#1f4d20'], ['compacta', '#5a9a4a', '#f6f2dc', '#3a7a30']]);
  addPlant('bananaplant', 'Banana / bird of paradise (from above)', 'A few huge paddle leaves on long stalks', HPG, { leaf: 1, count: 6, size: 98, wide: 50, pet: 18, veins: 65, shade: 60, potr: 36 },
    [['green', '#4f9a3c', '#4f9a3c', '#2f6b2a'], ['red banana', '#4f7a3a', '#4f7a3a', '#8a2a2a'], ['blue-green', '#5f8f7a', '#5f8f7a', '#3a6050']]);

  // ================================================================ FLOWERS FROM THE SIDE (2026-12-26, the user's botanical form charts + magnolia photos)
  // One engine, the corolla forms from the charts: cup (tulip, magnolia, crocus, rose bud), bell (campanulate: bluebell, campanula,
  // fuchsia skirt), funnel (infundibular: morning glory, petunia), trumpet (lily, daylily; with a crown = daffodil), tube (tubular:
  // salvia, foxglove), urn (urceolate: heather, lily of the valley, blueberry) and calla (a spathe round a spadix). A head is drawn
  // along its own axis (base at 0, opening up), then turned by Tilt (0 up, 90 sideways, 180 hanging). Several heads make a spray up an
  // arching stem, on alternate sides by the golden angle (or all on one side, like a bluebell), the top ones smaller buds.
  const sPet = (L, w, tip, curl) => { const tx = (curl || 0) * L * 0.3, cy2 = -L * (0.95 - 0.3 * tip), cx2 = w * (1 - 0.35 * tip);
    return `M0 0C${P(w * 0.9, -L * 0.18)} ${P(cx2 + tx * 0.4, cy2)} ${P(tx, -L)}C${P(-cx2 + tx * 0.4, cy2)} ${P(-w * 0.9, -L * 0.18)} 0 0Z`; };
  const rotG = (a, s) => `<g transform="rotate(${r2(a)})">${s}</g>`;
  const ellD = (cx, cy, rx, ry) => `M${P(cx - rx, cy)}A${r2(rx)} ${r2(Math.max(0.3, ry))} 0 1 0 ${P(cx + rx, cy)}A${r2(rx)} ${r2(Math.max(0.3, ry))} 0 1 0 ${P(cx - rx, cy)}Z`;
  // a body of revolution seen from the side: radius rf(t) from the base (t 0) to the rim (t 1), y0 = where it starts; the rim's front edge
  // lobed (nl lobes, flaring) and seen as an ellipse (f = how much of the opening shows)
  function sBody(rf, y0, L, f, nl, lob) { const A = [], B = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * 0.98; A.push([-rf(t), y0 - L * t]); B.push([rf(t), y0 - L * t]); }
    const R = rf(1), rim = []; for (let i = 0; i <= 36; i++) { const an = Math.PI - Math.PI * i / 36, k = Math.cos(an * nl), rr = R * (1 + lob * 0.12 * k); rim.push([rr * Math.cos(an), y0 - L + rr * f * Math.sin(an) - lob * R * 0.1 * (k + 1) / 2]); }
    return { d: smoothLoop([...A, ...rim, ...B.reverse()]), R, top: y0 - L }; }
  function sHead(x, o, S, op, cols, gid) {
    const W = S * o.wide / 200, f = o.face / 100, nl = Math.max(3, Math.round(o.lobes)), { pc, ic, sc, stc } = cols, col = x.mode === 'colour';
    const Fp = (d, c) => (x.mode === 'bw' ? sil(x, d, c) : x.F(d, c) + (o.shade > 0 ? `<path d="${d}" fill="url(#${gid})" opacity="${r2(o.shade / 100 * 1.3)}"/>` : ''));
    const dark = (c, k) => tone(x, c, -k), stam = (y0, y1, n, spread) => { let l = '', a = ''; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, ex = u * spread, ey = y1 + Math.abs(u) * S * 0.08;
        l += `M0 ${r2(y0)}Q${P(ex * 0.3, (y0 + ey) / 2)} ${P(ex, ey)}`; a += ellD(ex, ey, Math.max(0.8, S * 0.025), Math.max(0.6, S * 0.04)); } return x.L2(l, col ? stc : '#333', x.w * 0.45) + x.F(a, col ? stc : '#333'); };
    let s = '', off = 0;
    if (o.sepals === 2) { off = S * 0.28; s += x.L(`M0 0L0 ${r2(-off)}`, col ? sc : '#222', x.w * 0.5 + S * 0.06); }   // fuchsia: a thin tube up to the sepals
    const Sb = S - off;
    if (o.form === 0) {   // cup: two back petals (darker), stamens if open, then two front petals and the middle one
      const sp = 6 + op * 0.4, w = W * 0.62;
      [-1, 1].forEach((g) => { s += rotG(g * (sp + 6), Fp(sPet(Sb, w * 0.9, o.tip / 100, g * op / 200), dark(pc, 0.16))); });
      if (op > 30) s += stam(-Sb * 0.1, -Sb * (0.35 + op / 400), 7, W * 0.5);
      [-1, 1].forEach((g) => { s += rotG(g * sp * 0.55, Fp(sPet(Sb * 0.97, w, o.tip / 100, g * op / 250), pc)); });
      s += Fp(sPet(Sb * (0.92 - op / 700), w * 0.9, o.tip / 100, 0), tone(x, pc, 0.06)); }
    else if (o.form === 1 || o.form === 4 || o.form === 5) {   // bell, tube, urn
      const rf = o.form === 1 ? (t) => W * (0.28 + 0.6 * Math.pow(t, 1.7)) * (1 + (op / 100) * 0.35 * Math.pow(t, 6))
        : o.form === 4 ? (t) => W * (0.2 + 0.12 * t) * (1 + (op / 100) * 0.9 * Math.pow(t, 10))
        : (t) => W * Math.pow(Math.sin(Math.PI * (0.12 + 0.76 * t)), 0.75) * (t > 0.85 ? 1 + (op / 100) * 0.6 * (t - 0.85) / 0.15 : 1) * 0.85;
      const b = sBody(rf, -off, Sb, f, nl, o.form === 5 ? 0.6 : 1);
      if (f > 0.02) s += x.F(ellD(0, b.top, b.R, b.R * f), col ? ic : '#555');
      if (o.stamens > 0) s += stam(-off - Sb * 0.5, b.top - S * o.stamens / 220, o.form === 4 ? 3 : 5, b.R * 0.6);
      s += Fp(b.d, pc);
      if (o.spots > 0 && col) { let d = ''; for (let i = 0; i < Math.round(o.spots / 6); i++) { const t = 0.55 + 0.4 * x.r(), rr = rf(t) * 0.8 * (x.r() * 2 - 1); d += circ(rr, -off - Sb * t, S * 0.02); } s += `<path d="${d}" fill="${ic}" fill-opacity=".8"/>`; } }
    else if (o.form === 2) {   // funnel: a narrow tube flaring to a wide lobed face, the throat and its star
      const rf = (t) => W * (0.13 + 0.87 * Math.pow(Math.max(0, (t - 0.5) / 0.5), 2.2)), b = sBody(rf, -off, Sb, 0, nl, 0); s += Fp(b.d, dark(pc, 0.08));
      const R = W * (0.6 + 0.4 * op / 100), fc = Math.max(0.12, f), face = []; for (let i = 0; i < 60; i++) { const an = i / 60 * TAU, rr = R * (1 + 0.09 * Math.cos(an * nl)); face.push([rr * Math.cos(an), b.top + rr * fc * Math.sin(an)]); }
      s += Fp(smoothLoop(face), tone(x, pc, 0.1)); let st = ''; for (let i = 0; i < nl; i++) { const an = (i + 0.5) / nl * TAU; st += `M0 ${r2(b.top)}L${P(R * 0.95 * Math.cos(an), b.top + R * 0.95 * fc * Math.sin(an))}`; }
      s += x.L2(st, col ? dark(pc, 0.3) : '#333', x.w * 0.5) + x.F(ellD(0, b.top, R * 0.3, R * 0.3 * fc), col ? ic : '#555');
      if (o.stamens > 0) s += stam(b.top, b.top - S * o.stamens / 300, 3, R * 0.2); }
    else if (o.form === 3) {   // trumpet: six tepals, the back three darker, curling back at the tips; long stamens; freckles; a crown (daffodil)
      const sp = o.crown ? 30 + op * 0.5 : 14 + op * 0.45, w = W * (o.crown ? 0.42 : 0.36), cu = op / 120, Lt = o.crown ? 0.72 : 1;
      [-1, 0, 1].forEach((g) => { s += rotG(g * sp * 1.15, Fp(sPet(Sb * Lt, w, 0.8, g * cu), dark(pc, 0.15))); });
      if (!o.crown && o.stamens > 0) s += stam(-Sb * 0.15, -Sb * (0.7 + o.stamens / 160), 6, W * 0.9);
      [-1, 1].forEach((g) => { s += rotG(g * sp * 0.6, Fp(sPet(Sb * 0.95 * Lt, w * 1.05, 0.8, g * cu * 1.2), pc) + (o.spots > 0 && col ? `<path d="${Array.from({ length: Math.round(o.spots / 8) }, () => circ((x.r() - 0.5) * w * 0.8, -Sb * (0.15 + 0.4 * x.r()), S * 0.018)).join('')}" fill="${ic}"/>` : '')); });
      if (o.crown) { const b = sBody((t) => W * 0.28 * (0.55 + 0.6 * t), -off, Sb * 0.78, Math.max(0.2, f), 6, 1); s += x.F(ellD(0, b.top, b.R, b.R * Math.max(0.2, f)), col ? dark(ic, 0.25) : '#555') + Fp(b.d, col ? ic : pc); } }
    else {   // calla: the spathe with its open mouth, the spadix inside, the front fold
      const back = `M0 0C${P(W * 0.5, -Sb * 0.2)} ${P(W * 0.9, -Sb * 0.6)} ${P(W * 0.75, -Sb * 0.85)}Q${P(W * 0.3, -Sb * 1.12)} ${P(-W * 0.15, -Sb * 1.08)}Q${P(-W * 0.6, -Sb * 0.95)} ${P(-W * 0.55, -Sb * 0.7)}C${P(-W * 0.6, -Sb * 0.4)} ${P(-W * 0.3, -Sb * 0.15)} 0 0Z`;
      s += Fp(back, pc) + `<g transform="translate(${P(W * 0.08, -Sb * 0.82)}) rotate(-18)">${x.F(ellD(0, 0, W * 0.55, W * 0.24), col ? ic : '#eee')}</g>`;
      s += x.F(`M${P(-W * 0.05, -Sb * 0.3)}L${P(W * 0.02, -Sb * 0.8)}A${r2(W * 0.08)} ${r2(W * 0.08)} 0 0 1 ${P(W * 0.18, -Sb * 0.78)}L${P(W * 0.12, -Sb * 0.3)}Z`, col ? stc : '#333');
      s += Fp(`M0 0C${P(W * 0.45, -Sb * 0.2)} ${P(W * 0.62, -Sb * 0.5)} ${P(W * 0.52, -Sb * 0.68)}Q${P(0, -Sb * 0.6)} ${P(-W * 0.45, -Sb * 0.66)}C${P(-W * 0.5, -Sb * 0.4)} ${P(-W * 0.25, -Sb * 0.15)} 0 0Z`, tone(x, pc, 0.05)); }
    if (o.sepals === 2) [-1, 1].forEach((g) => { s += `<g transform="translate(0 ${r2(-off)})">${rotG(g * (48 + op * 0.4), Fp(sPet(S * 0.62, W * 0.24, 1, 0), sc))}</g>`; });
    if (o.sepals === 1) [-1, 0, 1].forEach((g) => { s += rotG(g * 42, Fp(sPet(S * 0.3, W * 0.2, 1, 0), dark(sc, g ? 0.1 : 0))); });
    return s + x.F(ellD(0, 0, W * 0.16, W * 0.12), col ? sc : '#222'); }
  const SCOL = {};
  const sideBase = (id) => (o, x) => { const cw = pickCol(o, x, SCOL[id]), pal = { flowers: cw[1], inner: cw[2] || cw[1] }; if (cw[3]) pal.sepals = cw[3]; if (cw[4]) pal.stamens = cw[4];
    const n = Math.max(1, Math.round(o.heads)), S0 = o.size * (n > 1 ? 0.5 : 1), lift = o.stemL / 100;
    const yb = n > 1 ? 196 - lift * 168 : 196 - lift * Math.max(0, 182 - S0 * (Math.cos(o.tilt * RAD) > 0 ? Math.cos(o.tilt * RAD) : 0.15));
    const p0 = [100 + x.j(3), 197], top = [100 + o.arch * 0.9, yb], c = [100 + o.arch * 0.15, (197 + yb) / 2], q = (t) => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * c[0] + t * t * top[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * top[1]]; };
    const tang = (t) => { const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (top[0] - c[0]), dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (top[1] - c[1]); return Math.atan2(dx, -dy) / RAD; };
    const heads = [], peds = [];
    for (let i = 0; i < n; i++) { const fi = n > 1 ? i / (n - 1) : 0, t = n > 1 ? 0.34 + 0.66 * Math.pow(fi, 0.85) : 1, sd = o.oneside || n === 1 ? (o.arch < 0 ? -1 : 1) : (Math.cos(i * GA * RAD) >= 0 ? 1 : -1);
      const S = S0 * (1 - 0.45 * (o.buds / 100) * fi), op = o.open * (1 - (o.buds / 100) * Math.pow(fi, 1.4)), base = q(t), tg = tang(t);
      if (n === 1) heads.push({ x: base[0], y: base[1], tilt: tg + o.tilt * (sd || 1), mir: sd, S, op });
      else { // each stalk leaves the stem at its own angle, arches up and droops under the flower's weight (more for a hanging flower); every flower turned a little differently
        const pa = (tg + sd * (55 + x.j(14)) - 90) * RAD, pl = S0 * (0.32 + 0.12 * x.r()) * (1 - 0.3 * fi), hang = Math.max(0, Math.cos((o.tilt - 180) * RAD * 0.5)), dr = pl * (0.15 + 0.5 * hang);
        const e = [base[0] + Math.cos(pa) * pl, base[1] + Math.sin(pa) * pl + dr], cp = [base[0] + Math.cos(pa) * pl * 0.55, base[1] + Math.sin(pa) * pl * 0.55 - pl * 0.25];
        peds.push(`M${P(...base)}Q${P(...cp)} ${P(...e)}`); heads.push({ x: e[0], y: e[1], tilt: tg + sd * (o.tilt + x.j(12)), mir: sd, S: S * (0.92 + 0.16 * x.r()), op }); } }
    const leaves = []; for (let k = 0; k < o.leaves; k++) { const t = 0.06 + 0.45 * k / Math.max(1, o.leaves), sd = Math.cos(k * GA * RAD + 0.6) >= 0 ? 1 : -1, b = q(t), a = (tang(t) - 90 + sd * (32 + x.j(8))) * RAD, L = o.leaf * 1.3 * (1 - 0.3 * k / Math.max(1, o.leaves));
      leaves.push({ b, a, L, W: L * o.leafw / 200 }); }
    return { stem: `M${P(...p0)}Q${P(...c)} ${P(...top)}`, peds: peds.join(''), heads: heads.reverse(), leaves, pal }; };
  const SIDE_PARTS = [
    { id: 'stem', l: 'Stem', tip: 'The stem and the little stalks to each flower', draw: (x, c) => (x.o.stemL > 0 ? x.L(x.geo.stem, c, x.w * 0.8 + 1.4) + (x.geo.peds ? x.L(x.geo.peds, c, x.w * 0.5 + 0.8) : '') : '') },
    { id: 'leaves', l: 'Leaves', tip: 'Leaves up the stem, on alternate sides by the golden angle', draw: (x, c) => { let s = x.mode === 'colour' ? gradLeaf(x.uid + 'l') : ''; x.geo.leaves.forEach((lf) => { const d = blade(lf.b, lf.a, lf.L, lf.W);
      s += x.mode === 'bw' ? sil(x, d, c) : x.F(d, c) + `<path d="${d}" fill="url(#${x.uid}l)"/>`; s += x.L2(`M${P(...lf.b)}L${P(lf.b[0] + Math.cos(lf.a) * lf.L * 0.9, lf.b[1] + Math.sin(lf.a) * lf.L * 0.9)}`, tone(x, c, -0.3), x.w * 0.4); }); return s; } },
    { id: 'flowers', l: 'Flowers', tip: 'Each flower: sepals, petals, the inside, stamens (the top ones of a spray drawn first, so the lower ones lie in front)', draw: (x, c) => { const gid = x.uid + 'g';
      const cols = { pc: one(c), ic: one(x.colOf('inner')), sc: one(x.colOf('sepals')), stc: one(x.colOf('stamens')) };
      return (x.mode === 'colour' ? gradSide(gid) : '') + x.geo.heads.map((h) => `<g transform="translate(${P(h.x, h.y)}) rotate(${r2(h.tilt)}) scale(${h.mir < 0 ? -1 : 1} 1)">${sHead(x, x.o, h.S, h.op, cols, gid)}</g>`).join(''); } },
    { id: 'inner', l: 'Inside', tip: 'The colour inside: throat, freckles, crown, the calla’s mouth', draw: () => '' },
    { id: 'sepals', l: 'Sepals', tip: 'The colour of the sepals and the flower’s base', draw: () => '' },
    { id: 'stamens', l: 'Stamens', tip: 'The colour of the stamens (and a calla’s spadix)', draw: () => '' },
  ];
  const addSide = (id, l, tip, pal, d, cols) => { SCOL[id] = cols; ABD_geo.addShape(id, { l, tip, mainPart: 'flowers', grp: 'Flowers from the side', pal: { stem: '#4f7a2a', leaves: '#4f8f3a', sepals: '#5a8a3a', stamens: '#e8c020', ...pal }, base: sideBase(id), parts: SIDE_PARTS,
    s: [['form', 'Form', 0, d.form, 6, 'The corolla form: cup (tulip, magnolia), bell (campanulate), funnel (infundibular), trumpet (lily; with a crown = daffodil), tube (tubular), urn (urceolate), calla', 1],
      ['heads', 'Flowers', 1, d.heads || 1, 12, 'One flower, or a spray of them up an arching stem', 1], ['size', 'Flower size', 20, d.size || 70, 100, 'How big each flower is'],
      ['open', 'Open', 0, d.open == null ? 40 : d.open, 100, 'From a closed bud to wide open'], ['wide', 'Width', 20, d.wide || 70, 140, 'How wide the flower is for its length'],
      ['tip', 'Pointed', 0, d.tip == null ? 40 : d.tip, 100, 'Round or pointed petal tips (cup)'], ['lobes', 'Lobes', 3, d.lobes || 5, 8, 'Lobes round the rim (bell, funnel, urn)', 1],
      ['face', 'Opening shows', 0, d.face == null ? 25 : d.face, 100, 'How much you see into the flower'], ['tilt', 'Tilt', -180, d.tilt || 0, 180, '0 = facing up, 90 = sideways, 180 = hanging down (bluebell, fuchsia)'],
      ['stemL', 'Stem', 0, d.stemL == null ? 70 : d.stemL, 100, 'How tall the stem is'], ['arch', 'Arch', -60, d.arch || 0, 60, 'How the stem bends (− left, + right)'],
      ['oneside', 'One side', 0, d.oneside || 0, 1, 'A spray with every flower on one side (bluebell, foxglove) or on alternate sides', 1], ['buds', 'Buds at the top', 0, d.buds == null ? 50 : d.buds, 100, 'The top flowers of a spray smaller and still closed'],
      ['sepals', 'Sepals', 0, d.sepals || 0, 2, 'None, a small green calyx, or long coloured sepals (fuchsia)', 1], ['crown', 'Crown', 0, d.crown || 0, 1, 'A trumpet crown in the middle (daffodil)', 1],
      ['spots', 'Freckles', 0, d.spots || 0, 100, 'Spots inside (lily, foxglove)'], ['stamens', 'Stamens', 0, d.stamens == null ? 40 : d.stamens, 100, 'How far the stamens reach out'],
      ['leaves', 'Leaves', 0, d.leaves == null ? 2 : d.leaves, 6, 'Leaves up the stem', 1], ['leaf', 'Leaf length', 10, d.leaf || 45, 90, 'How long the leaves are'], ['leafw', 'Leaf width', 6, d.leafw || 30, 90, 'How wide the leaves are'],
      ['shade', 'Shading', 0, d.shade == null ? 50 : d.shade, 100, 'A darker and a lighter side (colour)'],
      ['hue', 'Colours', 0, 0, cols.length, `0 = by the seed; 1–${cols.length}: ${cols.map((q) => q[0]).join(', ')}`, 1]] }); };
  // [name, petals, inside, sepals, stamens]
  addSide('tulipside', 'Tulip (side)', 'A cup of six petals on a straight stem with two long sword leaves', { flowers: '#e53935', inner: '#2a1a1a' }, { form: 0, open: 15, wide: 72, tip: 30, stamens: 0, leaves: 2, leaf: 60, leafw: 28 },
    [['red', '#e53935', '#2a1a1a'], ['yellow', '#fdd835', '#6a4a00'], ['pink', '#f48fb1', '#5a2a3a'], ['white', '#fafafa', '#6a6a40'], ['purple', '#7b3fa0', '#2a1a2a'], ['orange', '#ff8a3d', '#4a2a10']]);
  addSide('magnoliaside', 'Magnolia (side)', 'Big cupped tepals opening on a woody twig, flushed pink at the base', { flowers: '#f3c5d8', inner: '#c2185b', stem: '#6d5a4a', sepals: '#7a6a5a' }, { form: 0, open: 45, wide: 80, tip: 20, sepals: 1, stamens: 40, leaves: 0, stemL: 45, arch: 10 },
    [['saucer', '#f3c5d8', '#c2185b', '#7a6a5a'], ['white', '#fbf8f4', '#e8dcd0', '#7a6a5a'], ['purple', '#c060a8', '#7a1f5c', '#6a5a4a'], ['yellow', '#f8e9a0', '#d4b030', '#6a5a4a']]);
  addSide('crocus', 'Crocus (side)', 'A small goblet on a short stem with thin grassy leaves', { flowers: '#9c6ad8', inner: '#ffb300' }, { form: 0, open: 25, wide: 58, tip: 45, size: 60, stemL: 30, stamens: 30, leaves: 3, leaf: 45, leafw: 10 },
    [['purple', '#9c6ad8', '#ffb300'], ['white', '#f8f6fc', '#ffb300'], ['yellow', '#ffd740', '#ff8f00'], ['striped', '#d8c8f0', '#ffb300']]);
  addSide('rosebud', 'Rose bud (side)', 'A pointed closed bud in a green calyx', { flowers: '#c8102e', inner: '#7a0a1c' }, { form: 0, open: 5, wide: 52, tip: 85, size: 60, sepals: 1, stamens: 0, leaves: 2, leaf: 32, leafw: 50 },
    [['red', '#c8102e', '#7a0a1c'], ['pink', '#f48fb1', '#c2185b'], ['white', '#fbf8f3', '#e0d8c8'], ['yellow', '#ffe07a', '#e0a000'], ['peach', '#ffbfa0', '#e08060']]);
  addSide('campanula', 'Campanula (side)', 'Upturned bells with pointed lobes on a leafy stem', { flowers: '#7e57c2', inner: '#4a2a80' }, { form: 1, heads: 3, open: 50, wide: 72, size: 80, lobes: 5, face: 30, tilt: 40, buds: 30, stamens: 30, leaves: 3, leaf: 30, leafw: 40 },
    [['violet', '#7e57c2', '#4a2a80'], ['blue', '#6f8fe0', '#3a4fa0'], ['white', '#f6f4fc', '#c0b8d8'], ['pink', '#e8a0d0', '#a04a8a']]);
  addSide('bluebell', 'Bluebell (side)', 'Narrow hanging bells all down one side of an arching stem', { flowers: '#5c6bc0', inner: '#2a2f70' }, { form: 1, heads: 7, open: 60, wide: 64, size: 50, lobes: 6, face: 15, tilt: 165, oneside: 1, arch: 40, buds: 45, stamens: 20, leaves: 2, leaf: 55, leafw: 14 },
    [['blue', '#5c6bc0', '#2a2f70'], ['violet', '#8e6ad0', '#4a2a80'], ['white', '#f8f8fc', '#c8c8d8'], ['pink', '#f0a8c8', '#a04a7a']]);
  addSide('lilyvalley', 'Lily of the valley (side)', 'Tiny white round bells hanging along one arching stalk', { flowers: '#fbfbf6', inner: '#d8d8c8' }, { form: 5, heads: 8, open: 70, wide: 95, size: 34, lobes: 6, face: 10, tilt: 175, oneside: 1, arch: 44, buds: 60, stamens: 0, leaves: 2, leaf: 70, leafw: 40 },
    [['white', '#fbfbf6', '#d8d8c8'], ['pink', '#f6d8e0', '#d8a8b8']]);
  addSide('heather', 'Heather (side)', 'Tiny urn flowers crowded up a stem', { flowers: '#c060a8', inner: '#7a2a6a' }, { form: 5, heads: 12, open: 40, wide: 80, size: 34, lobes: 4, face: 10, tilt: 120, buds: 50, stamens: 0, leaves: 0 },
    [['heather', '#c060a8', '#7a2a6a'], ['white', '#f8f4f6', '#d0c8cc'], ['blueberry', '#f6efe4', '#c8a090'], ['red', '#c8304a', '#7a1a2a']]);
  addSide('foxglove', 'Foxglove (side)', 'Long tubular bells with spotted throats all up one side of a tall spike', { flowers: '#c25aa8', inner: '#5a1a40' }, { form: 1, heads: 9, open: 70, wide: 62, size: 62, lobes: 5, face: 30, tilt: 140, oneside: 1, buds: 60, spots: 60, stamens: 0, leaves: 3, leaf: 50, leafw: 40, stemL: 90 },
    [['purple', '#c25aa8', '#5a1a40'], ['white', '#f8f4f6', '#7a3a5a'], ['apricot', '#f6c0a0', '#8a3a2a'], ['pink', '#f0a0c8', '#6a1a3a']]);
  addSide('salvia', 'Salvia (side)', 'Narrow red tubes up a spike', { flowers: '#e53935', inner: '#8a1a1a', sepals: '#8a2a2a' }, { form: 4, heads: 9, open: 50, wide: 55, size: 50, face: 20, tilt: 70, buds: 40, stamens: 40, sepals: 1, leaves: 2, leaf: 40, leafw: 40 },
    [['red', '#e53935', '#8a1a1a', '#8a2a2a'], ['blue', '#5a5ad0', '#2a2a7a', '#4a3a7a'], ['pink', '#f06292', '#8a1a4a', '#8a3a5a'], ['white', '#fafafa', '#c8c8c8', '#8a9a7a']]);
  addSide('morningglory', 'Morning glory (side)', 'A slim tube opening into a wide round face with a star', { flowers: '#5c8ef0', inner: '#fff6c0' }, { form: 2, open: 85, wide: 100, size: 72, lobes: 5, face: 55, tilt: 30, stamens: 0, leaves: 2, leaf: 40, leafw: 70, arch: -20 },
    [['blue', '#5c8ef0', '#fff6c0'], ['purple', '#8a4ad0', '#ffffff'], ['pink', '#f06aa8', '#ffffff'], ['white', '#fafafa', '#f0f0d0'], ['red', '#d02a4a', '#ffffff']]);
  addSide('petunia', 'Petunia (side)', 'A ruffled funnel with darker veins in the throat', { flowers: '#c0389a', inner: '#5a1040' }, { form: 2, open: 70, wide: 100, size: 66, lobes: 5, face: 45, tilt: 40, stemL: 40, stamens: 20, leaves: 3, leaf: 30, leafw: 55 },
    [['magenta', '#c0389a', '#5a1040'], ['purple', '#6a3aa8', '#2a1040'], ['white', '#fafafa', '#e0d8a0'], ['red', '#d0283a', '#5a0a1a'], ['pink', '#f6a8c8', '#c0387a']]);
  addSide('lilyside', 'Lily (side)', 'Six tepals curling back from long stamens, freckled inside', { flowers: '#f8f4f0', inner: '#c2185b', stamens: '#a0401a' }, { form: 3, open: 70, wide: 70, size: 86, tilt: 30, spots: 50, stamens: 60, leaves: 4, leaf: 40, leafw: 20 },
    [['stargazer', '#f6a8c8', '#c2185b', null, '#8a3a1a'], ['white', '#f8f6f2', '#d0c890', null, '#a0401a'], ['tiger', '#ff7a2a', '#3a1a0a', null, '#6a2a0a'], ['yellow', '#ffd740', '#a0601a', null, '#8a4a0a'], ['red', '#d0283a', '#5a0a1a', null, '#6a2a0a']]);
  addSide('daffodilside', 'Daffodil (side)', 'Six tepals behind a frilled trumpet, nodding on a tall stem with sword leaves', { flowers: '#fff176', inner: '#ffb300' }, { form: 3, open: 80, wide: 76, size: 74, tilt: 70, crown: 1, face: 45, stamens: 0, leaves: 2, leaf: 70, leafw: 16, arch: 12 },
    [['yellow', '#fff176', '#ffc107'], ['white and orange', '#fbf8ee', '#ff8f00'], ['white and yellow', '#fbf8ee', '#ffe066'], ['pink crown', '#fbf8ee', '#f6a5a0']]);
  addSide('fuchsia', 'Fuchsia (side)', 'A hanging flower: four coloured sepals flaring over a bell skirt, stamens hanging below', { flowers: '#7b3fa0', inner: '#4a1a60', sepals: '#e0285a', stamens: '#e0285a' }, { form: 1, heads: 2, open: 40, wide: 62, size: 82, lobes: 4, face: 15, tilt: 170, sepals: 2, stamens: 80, buds: 30, leaves: 2, leaf: 30, leafw: 45, arch: 30 },
    [['red and purple', '#7b3fa0', '#4a1a60', '#e0285a', '#e0285a'], ['pink and white', '#fafafa', '#e0c0d0', '#f06292', '#f06292'], ['red', '#c8102e', '#7a0a1c', '#e0285a', '#e0285a'], ['white and violet', '#9c6ad8', '#5a3a8a', '#f8f4f8', '#f06292']]);
  addSide('calla', 'Calla lily (side)', 'One smooth spathe wrapped round a golden spadix', { flowers: '#fbfbf6', inner: '#f2f0dc' }, { form: 6, open: 50, wide: 62, size: 82, tilt: 15, stamens: 0, leaves: 1, leaf: 50, leafw: 50 },
    [['white', '#fbfbf6', '#f2f0dc', null, '#f2c400'], ['yellow', '#ffe066', '#fff2a0', null, '#e8a000'], ['black', '#3a1028', '#6a2a48', null, '#e8c020'], ['pink', '#f6b0c8', '#fbd8e4', null, '#f2c400'], ['orange', '#ff9a4a', '#ffc890', null, '#e8a000']]);

  // ================================================================ POTTED PLANTS AND BUSHES (side view, 2026-12-26)
  // A pot (terracotta, modern, bowl) or the ground, then the plant: arching leaves (spider plant, peace lily), upright swords (snake
  // plant), a succulent rosette, a leafy bush (roses, hydrangea balls, daisies, geranium clusters, lavender spikes on it), fern fronds or a
  // cactus. Leaves go round the stem by the golden angle; seen from the side, those at the back are drawn first and darker. Flower
  // stalks can rise out of any of them, topped with the side-view flower heads (calla = peace lily, trumpet = amaryllis, bell…).
  function bendLeaf(p0, c, p1, W, N = 18) { const A = [], B = []; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, q = [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
      const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]), n = Math.hypot(dx, dy) || 1, w = W * Math.pow(Math.sin(Math.PI * Math.min(0.999, 0.04 + t * 0.96)), 0.7);
      A.push([q[0] - dy / n * w, q[1] + dx / n * w]); B.push([q[0] + dy / n * w, q[1] - dx / n * w]); } return smoothLoop([...A, ...B.reverse()]); }
  const bloomDot = (type, cx, cy, R, r) => {   // one flower on a bush, seen from the side and a little above
    if (type === 0) { let d = circ(cx, cy, R), l = ''; for (let k = 0; k < 3; k++) { const rk = R * (0.75 - k * 0.22), a0 = r() * TAU; l += `M${P(cx + rk * Math.cos(a0), cy + rk * Math.sin(a0))}A${r2(rk)} ${r2(rk)} 0 1 1 ${P(cx + rk * Math.cos(a0 + 4.2), cy + rk * Math.sin(a0 + 4.2))}`; } return { d, l }; }
    if (type === 1) { let d = ''; for (let k = 0; k < 10; k++) d += ellR(cx + Math.cos(k * TAU / 10) * R * 0.55, cy + Math.sin(k * TAU / 10) * R * 0.4, R * 0.5, R * 0.18, k * 36); return { d, c: circ(cx, cy, R * 0.28) }; }
    if (type === 2) { let d = circ(cx, cy, R), l = ''; for (let k = 0; k < 40; k++) { const rr = R * 0.9 * Math.sqrt((k + 0.5) / 40), a = k * GA * RAD; const fx = cx + rr * Math.cos(a), fy = cy + rr * Math.sin(a), fr = R * 0.13; l += `M${P(fx - fr, fy)}L${P(fx + fr, fy)}M${P(fx, fy - fr)}L${P(fx, fy + fr)}`; } return { d, l }; }
    if (type === 3) { let d = ''; for (let k = 0; k < 7; k++) { const a = k * GA * RAD, rr = R * 0.6 * Math.sqrt((k + 0.5) / 7); d += circ(cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 0.8, R * 0.34); } return { d }; }
    let d = ''; for (let k = 0; k < 9; k++) d += ellR(cx + (k % 2 ? 1 : -1) * R * 0.12, cy - k * R * 0.3, R * 0.16, R * 0.12, 0); return { d };   // 4 lavender spike
  };
  const PPCOL = {};
  const potBase = (id) => (o, x) => { const cw = pickCol(o, x, PPCOL[id]), pal = { leaves: cw[1], flowers: cw[2] || cw[1] }; if (cw[3]) pal.inner = cw[3]; if (cw[4]) pal.pot = cw[4];
    const ph = o.pot ? o.poth : 6, yr = 196 - ph, wt = o.potw * 0.5, by = o.pot ? yr + 2 : 190, G = Math.max(0, Math.min(1, (o.golden == null ? 100 : o.golden) / 100)), spin = x.r() * 360;
    const H = o.height / 100 * (by - 8), R = o.spread / 100 * 92, n = Math.max(1, Math.round(o.count)), L = [], blooms = [], branches = [];
    const ang = (k) => angTo(k * 360 / n + x.j(10), spin + k * GA, G);
    if (o.plant === 0 || o.plant === 1 || o.plant === 4) { for (let k = 0; k < n; k++) { const a = ang(k) * RAD, cs = Math.cos(a), sn = Math.sin(a), up = o.plant === 1, f = 1 - 0.35 * k / n;
        const tip = [100 + cs * R * (up ? 0.35 : 1) * f + x.j(3), by - H * f * (up ? 0.85 + 0.15 * x.r() : 0.25 + 0.35 * (1 - Math.abs(cs)) + 0.2 * x.r())], c = [100 + cs * R * (up ? 0.12 : 0.4) * f, by - H * f * (up ? 0.7 : 0.9)];
        L.push({ z: sn, p0: [100 + cs * 3, by], c, p1: tip, W: o.leafw / 100 * (up ? 9 : 6) * (0.8 + 0.4 * x.r()) }); } }
    if (o.plant === 2) { const rings = Math.max(2, Math.round(n / 8)); for (let j = 0; j < rings; j++) { const m = fibNear(13 - j * 3) || 3; for (let k = 0; k < m; k++) { const a = (spin + k * 360 / m + j * GA) * RAD, cs = Math.cos(a), sn = Math.sin(a), lean = 82 - j * (60 / rings);
          L.push({ z: sn - j * 0.01, rose: true, rot: cs * lean, len: H * (1 - j * 0.12) * (0.75 + 0.25 * Math.abs(sn) * 0) + 0, fore: 0.55 + 0.45 * Math.abs(cs), W: o.leafw / 100 * 12 * (1 - j * 0.1), j }); } } }
    if (o.plant === 3) { const cy = by - H * 0.52, ry = H * 0.5; for (let k = 0; k < n * 2; k++) { const rr = Math.sqrt((k + 0.5) / (n * 2)), a = k * GA * RAD + spin, px = 100 + rr * R * Math.cos(a), py = cy + rr * ry * Math.sin(a) * 0.95 - (1 - rr) * ry * 0.15;
          L.push({ z: py, sh: Math.max(-1, Math.min(1, (cy - py) / ry)), clump: true, x: px, y: py, R: (7 + o.leafw / 8) * (0.8 + 0.4 * x.r()) }); }
      for (let k = 0; k < 5; k++) { const e = [100 + (k - 2) * R * 0.28, cy + ry * 0.2]; branches.push(`M${P(100 + (k - 2) * 2, by)}Q${P(100 + (k - 2) * 5, (by + e[1]) / 2)} ${P(...e)}`); }
      for (let k = 0; k < o.blooms; k++) { const rr = Math.sqrt((k + 0.5) / Math.max(1, o.blooms)) * 0.95, a = k * GA * RAD + spin * 1.3, py = cy + rr * ry * Math.sin(a) * 0.9 - (1 - rr) * ry * 0.2; blooms.push({ x: 100 + rr * R * Math.cos(a), y: o.bloom === 4 ? py - ry * 0.35 : py, R: o.bsize / 10 * (0.85 + 0.3 * x.r()) }); }
      blooms.sort((a, b) => a.y - b.y); }
    if (o.plant === 5) { const cw2 = Math.max(8, o.leafw / 100 * 34), arms = []; L.push({ z: 0, cactus: true, x: 100, y0: by, top: by - H, w: cw2 });
      for (let k = 0; k < Math.min(4, Math.round(n / 8)); k++) { const sd = k % 2 ? 1 : -1, ay = by - H * (0.35 + 0.15 * k + 0.1 * x.r()); L.push({ z: -1 + k * 0.1, cactus: true, arm: true, x: 100 + sd * (cw2 * 0.5 + 12 + 6 * x.r()), y0: ay + cw2 * 0.2, top: ay - H * (0.25 + 0.15 * x.r()), w: cw2 * 0.65, sd, from: 100 + sd * cw2 * 0.3 }); } }
    L.sort((a, b) => a.z - b.z);
    const heads = []; for (let k = 0; k < o.stems; k++) { const a = (spin * 0.7 + k * GA) * RAD, top = [100 + Math.cos(a) * R * 0.35 + x.j(4), by - H - (by - H - 12) * (o.stalk / 100) * (0.75 + 0.25 * x.r())], c = [100 + Math.cos(a) * R * 0.1, (by + top[1]) / 2];
      heads.push({ stem: `M${P(100, by)}Q${P(...c)} ${P(...top)}`, x: top[0], y: top[1], tilt: Math.cos(a) * 25 + o.tilt * (Math.cos(a) >= 0 ? 1 : -1), mir: Math.cos(a) >= 0 ? 1 : -1, S: o.fsize * (0.9 + 0.2 * x.r()) }); }
    return { L, blooms, branches, heads, yr, wt, by, ph, pal }; };
  const POT_PARTS = [
    { id: 'pot', l: 'Pot', tip: 'The pot (or the ground)', draw: (x, c) => { const o = x.o, g = x.geo, yr = g.yr, wt = g.wt, rh = Math.min(10, g.ph * 0.22);
      if (!o.pot) return x.F(ellD(100, 192, 60, 5), x.mode === 'colour' ? '#6d5a3e' : c);
      let body; if (o.pot === 1) body = `M${P(100 - wt * 0.72, 196)}L${P(100 + wt * 0.72, 196)}L${P(100 + wt, yr + rh)}L${P(100 - wt, yr + rh)}Z`;
      else if (o.pot === 2) body = `M${P(100 - wt * 0.92, 196)}L${P(100 + wt * 0.92, 196)}L${P(100 + wt, yr)}L${P(100 - wt, yr)}Z`;
      else body = `M${P(100 - wt, yr)}A${r2(wt)} ${r2(g.ph)} 0 0 0 ${P(100 + wt, yr)}Z`;
      let s = x.F(body, c) + (x.mode === 'colour' ? gradSide(x.uid + 'p') + `<path d="${body}" fill="url(#${x.uid}p)" opacity=".8"/>` : '');
      if (o.pot === 1) s += x.F(`M${P(100 - wt * 1.07, yr)}h${r2(wt * 2.14)}v${r2(rh)}h${r2(-wt * 2.14)}Z`, tone(x, c, 0.08));
      return s; } },
    { id: 'soil', l: 'Soil', tip: 'The soil in the pot', draw: (x, c) => (x.o.pot ? x.F(ellD(100, x.geo.yr + 1.5, x.geo.wt * 0.95, Math.max(2, x.geo.wt * 0.12)), c) : '') },
    { id: 'stems', l: 'Stems', tip: 'Branches of a bush and the flower stalks', draw: (x, c) => (x.geo.branches.length ? x.L(x.geo.branches.join(''), c, x.w * 0.8 + 1.6) : '') + x.geo.heads.map((h) => x.L(h.stem, c, x.w * 0.6 + 1.1)).join('') },
    { id: 'leaves', l: 'Leaves', tip: 'The leaves, back ones first and darker', draw: (x, c) => { const o = x.o, g = x.geo, col = x.mode === 'colour', gid = x.uid + 'g'; let s = col ? gradSide(gid) : '';
      g.L.forEach((lf) => { const zz = lf.sh != null ? lf.sh : lf.z, cc = col ? tone(x, c, zz < 0 ? -0.2 * Math.min(1, -zz) : 0.1 * Math.min(1, zz)) : c, F = (d) => (x.mode === 'bw' ? sil(x, d, c) : x.F(d, cc) + (o.shade > 0 && col ? `<path d="${d}" fill="url(#${gid})" opacity="${r2(o.shade / 130)}"/>` : ''));
        if (lf.clump) { s += F(bunch(0, lf.x, lf.y, lf.R, x.r, 0.18)); return; }
        if (lf.rose) { s += `<g transform="translate(100 ${r2(g.by)}) rotate(${r2(lf.rot)}) scale(1 ${r2(lf.fore)})">${F(sPet(lf.len, lf.W, 0.9, 0))}${x.L2(`M0 0L0 ${r2(-lf.len * 0.8)}`, tone(x, cc, -0.25), x.w * 0.35)}</g>`; return; }
        if (lf.cactus) { const w = lf.w, d = `M${P(lf.x - w / 2, lf.y0)}L${P(lf.x - w / 2, lf.top + w / 2)}A${r2(w / 2)} ${r2(w / 2)} 0 0 1 ${P(lf.x + w / 2, lf.top + w / 2)}L${P(lf.x + w / 2, lf.y0)}Z`;
          if (lf.arm) s += x.F(`M${P(lf.from, lf.y0 + w * 0.3)}Q${P(lf.x, lf.y0 + w * 0.3)} ${P(lf.x, lf.y0 - w * 0.2)}L${P(lf.x - lf.sd * w * 0.01, lf.y0 + w * 0.7)}Q${P(lf.from, lf.y0 + w)} ${P(lf.from, lf.y0 + w)}Z`, cc);
          let rib = '', sp = ''; for (let k = 1; k < 5; k++) { const xx = lf.x - w / 2 + w * k / 5; rib += `M${P(xx, lf.y0)}L${P(xx, lf.top + w * 0.3)}`; for (let yy = lf.y0 - 4; yy > lf.top + w * 0.4; yy -= 7) sp += circ(xx, yy, 0.7); }
          s += F(d) + x.L2(rib, tone(x, cc, -0.25), x.w * 0.4) + (col ? `<path d="${sp}" fill="#f4ecc8"/>` : ''); return; }
        if (o.plant === 4) { const d = `M${P(...lf.p0)}Q${P(...lf.c)} ${P(...lf.p1)}`; let pin = ''; for (let i = 2; i <= 16; i++) { const t = i / 17, u = 1 - t, q = [u * u * lf.p0[0] + 2 * u * t * lf.c[0] + t * t * lf.p1[0], u * u * lf.p0[1] + 2 * u * t * lf.c[1] + t * t * lf.p1[1]], ll = 7 * Math.sin(Math.PI * t) + 1.5;
            pin += blade(q, -Math.PI / 2 - 0.9 + (lf.p1[0] > 100 ? 0.4 : -0.4), ll, ll * 0.3) + blade(q, -Math.PI / 2 + 0.9 + (lf.p1[0] > 100 ? 0.4 : -0.4), ll, ll * 0.3); }
          s += x.L(d, tone(x, cc, -0.2), x.w * 0.5 + 0.6) + (x.mode === 'bw' ? sil(x, pin, c) : x.F(pin, cc)); return; }
        const d = bendLeaf(lf.p0, lf.c, lf.p1, lf.W); s += F(d) + x.L2(`M${P(...lf.p0)}Q${P(...lf.c)} ${P(...lf.p1)}`, tone(x, cc, o.plant === 1 ? 0.35 : -0.25), x.w * (o.plant === 1 ? 0.9 : 0.35)); });
      return s; } },
    { id: 'flowers', l: 'Flowers', tip: 'Flowers on the bush, and the heads on the flower stalks', draw: (x, c) => { const o = x.o, g = x.geo, col = x.mode === 'colour', pc = one(c); let s = '';
      g.blooms.forEach((b) => { const q = bloomDot(o.bloom, b.x, b.y, b.R, x.r), cc = col ? tone(x, pc, (b.y - g.by) / 400) : pc; s += x.mode === 'bw' ? sil(x, q.d, c) : x.F(q.d, cc);
        if (q.l) s += x.L2(q.l, col ? tone(x, cc, o.bloom === 2 ? 0.35 : -0.3) : '#333', x.w * 0.4); if (q.c) s += x.F(q.c, col ? one(x.colOf('inner')) : '#333'); });
      if (g.heads.length) { const gid = x.uid + 'h', cols = { pc, ic: one(x.colOf('inner')), sc: col ? '#5a8a3a' : '#222', stc: col ? '#e8c020' : '#333' };
        s += (col ? gradSide(gid) : '') + g.heads.map((h) => `<g transform="translate(${P(h.x, h.y)}) rotate(${r2(h.tilt)}) scale(${h.mir} 1)">${sHead(x, { ...o, wide: o.fwide, face: 30, lobes: 5, tip: 40, sepals: 0, crown: 0, spots: 0, stamens: 30, shade: o.shade }, h.S, o.fopen, cols, gid)}</g>`).join(''); }
      return s; } },
    { id: 'inner', l: 'Flower centres', tip: 'The colour of the flower centres and throats', draw: () => '' },
  ];
  const addPot = (id, l, tip, pal, d, cols) => { PPCOL[id] = cols; ABD_geo.addShape(id, { l, tip, mainPart: 'leaves', grp: 'Potted plants and bushes', pal: { pot: '#b86a3c', soil: '#4a3526', stems: '#5a6a2a', leaves: '#3f8f3a', flowers: '#e53950', inner: '#f2c400', ...pal }, base: potBase(id), parts: POT_PARTS,
    s: [['plant', 'Plant', 0, d.plant, 5, 'Arching leaves (spider plant, peace lily), upright swords (snake plant), succulent rosette, leafy bush (roses, hydrangea, geranium…), fern fronds, cactus', 1],
      ['pot', 'Pot', 0, d.pot == null ? 1 : d.pot, 3, 'In the ground, a terracotta pot, a modern pot, a bowl', 1], ['potw', 'Pot width', 20, d.potw || 54, 100, 'How wide the pot is'], ['poth', 'Pot height', 10, d.poth || 44, 80, 'How tall the pot is'],
      ['count', 'Leaves', 3, d.count || 13, 40, 'Leaves, rosette leaves, leaf clumps of a bush or cactus arms (×8)', 1], ['height', 'Height', 15, d.height || 70, 100, 'How tall the plant grows'], ['spread', 'Spread', 15, d.spread || 60, 100, 'How wide it spreads'],
      ['leafw', 'Leaf width', 5, d.leafw || 40, 100, 'How wide the leaves (or clumps, or the cactus) are'],
      ['blooms', 'Flowers on the bush', 0, d.blooms || 0, 60, 'Flowers dotted over a bush, on a golden spiral', 1], ['bloom', 'Bush flower', 0, d.bloom || 0, 4, 'Rose, daisy, hydrangea ball, geranium cluster, lavender spike', 1], ['bsize', 'Bush flower size', 20, d.bsize || 55, 160, 'How big the flowers on the bush are'],
      ['stems', 'Flower stalks', 0, d.stems || 0, 6, 'Stalks rising out of the plant, each with a flower head', 1], ['form', 'Head form', 0, d.form || 0, 6, 'The heads on the stalks: cup, bell, funnel, trumpet, tube, urn, calla (peace lily)', 1],
      ['fsize', 'Head size', 10, d.fsize || 30, 80, 'How big the heads are'], ['fopen', 'Heads open', 0, d.fopen == null ? 50 : d.fopen, 100, 'Bud to wide open'], ['fwide', 'Head width', 20, d.fwide || 70, 140, 'How wide each head is'],
      ['stalk', 'Stalk height', 0, d.stalk == null ? 40 : d.stalk, 100, 'How far the stalks rise above the leaves'], ['tilt', 'Head tilt', -180, d.tilt || 0, 180, '0 up, 90 sideways, 180 hanging'],
      ['golden', 'Golden growth', 0, 100, 100, 'Leaves round the stem 137.5° (the golden angle) apart, the later ones smaller; 0 = evenly round'],
      ['shade', 'Shading', 0, d.shade == null ? 50 : d.shade, 100, 'A darker and a lighter side (colour)'],
      ['hue', 'Colours', 0, 0, cols.length, `0 = by the seed; 1–${cols.length}: ${cols.map((q) => q[0]).join(', ')}`, 1]] }); };
  // [name, leaves, flowers, centres, pot]
  addPot('rosebush', 'Rose bush', 'A leafy bush in the ground covered in roses', {}, { plant: 3, pot: 0, count: 26, height: 78, spread: 62, leafw: 40, blooms: 16, bloom: 0, bsize: 62 },
    [['red', '#3f7a3a', '#c8102e'], ['pink', '#3f7a3a', '#f48fb1'], ['white', '#3f7a3a', '#fbf8f3'], ['yellow', '#3f7a3a', '#ffd54f'], ['coral', '#3f7a3a', '#ff7f6a']]);
  addPot('hydrangea', 'Hydrangea bush', 'A round bush with big balls of tiny four-petal florets', {}, { plant: 3, pot: 0, count: 24, height: 72, spread: 66, leafw: 70, blooms: 7, bloom: 2, bsize: 140 },
    [['blue', '#3f7a3a', '#7fa8e8'], ['pink', '#3f7a3a', '#f4a6c8'], ['white', '#3f7a3a', '#f4f6ee'], ['purple', '#3f7a3a', '#a07ad0'], ['lime', '#3f7a3a', '#d4e8a0']]);
  addPot('azaleabush', 'Azalea bush', 'A low mound smothered in flowers', {}, { plant: 3, pot: 0, count: 28, height: 55, spread: 70, leafw: 25, blooms: 40, bloom: 3, bsize: 50 },
    [['pink', '#3f6a2a', '#f06292'], ['magenta', '#3f6a2a', '#d81b60'], ['white', '#3f6a2a', '#fafafa'], ['coral', '#3f6a2a', '#ff8a65']]);
  addPot('daisybush', 'Daisy bush', 'A bush dotted with daisies (marguerite)', { inner: '#f2c400' }, { plant: 3, pot: 1, count: 22, height: 70, spread: 60, leafw: 30, blooms: 18, bloom: 1, bsize: 60, potw: 50 },
    [['white', '#4f8f3a', '#fafafa', '#f2c400'], ['pink', '#4f8f3a', '#f8bbd0', '#f2c400'], ['yellow', '#4f8f3a', '#ffe066', '#c88a00']]);
  addPot('lavender', 'Lavender', 'Grey-green foliage with purple flower spikes', {}, { plant: 3, pot: 1, count: 22, height: 48, spread: 56, leafw: 18, blooms: 26, bloom: 4, bsize: 70, potw: 54 },
    [['lavender', '#7a9a7a', '#8a6ad0'], ['white', '#7a9a7a', '#f2f0fa'], ['pink', '#7a9a7a', '#e8a8d0']]);
  addPot('geraniumpot', 'Potted geranium', 'A terracotta pot with round leaves and clusters of flowers', {}, { plant: 3, pot: 1, count: 18, height: 60, spread: 58, leafw: 50, blooms: 7, bloom: 3, bsize: 80, potw: 56 },
    [['red', '#3f8f3a', '#e53935'], ['pink', '#3f8f3a', '#f06292'], ['salmon', '#3f8f3a', '#ff8a80'], ['white', '#3f8f3a', '#fafafa']]);
  addPot('spiderpot', 'Potted spider plant', 'Long arching striped leaves spilling over a pot', {}, { plant: 0, pot: 1, count: 21, height: 60, spread: 88, leafw: 30, potw: 50, poth: 46 },
    [['green', '#5aa84a'], ['dark', '#3f8f3a'], ['lime', '#9ccc65']]);
  addPot('snakepot', 'Potted snake plant', 'Stiff upright sword leaves in a modern pot', {}, { plant: 1, pot: 2, count: 8, height: 88, spread: 50, leafw: 90, potw: 48, poth: 40 },
    [['green', '#3f6f3a'], ['dark', '#1f3f22'], ['grey', '#7a9a80']]);
  addPot('peacelily', 'Peace lily', 'Glossy arching leaves with white calla-like flowers on stalks', { flowers: '#fbfbf6', inner: '#f2f0dc' }, { plant: 0, pot: 2, count: 13, height: 62, spread: 70, leafw: 75, stems: 3, form: 6, fsize: 34, fopen: 50, fwide: 62, stalk: 45 },
    [['white', '#2f6b2a', '#fbfbf6', '#f2f0dc'], ['cream', '#3f7a3a', '#fff8e1', '#f6eccc']]);
  addPot('amaryllis', 'Amaryllis', 'Strap leaves and tall stalks with big trumpet flowers', { flowers: '#d0283a', inner: '#3a7a2a' }, { plant: 0, pot: 1, count: 6, height: 50, spread: 50, leafw: 50, stems: 2, form: 3, fsize: 44, fopen: 70, fwide: 80, stalk: 70, tilt: 70 },
    [['red', '#4f8f3a', '#d0283a', '#3a7a2a'], ['white', '#4f8f3a', '#fafafa', '#9ac07a'], ['pink', '#4f8f3a', '#f6a8c8', '#c2185b'], ['striped', '#4f8f3a', '#f8d0d8', '#d0283a']]);
  addPot('echeveriapot', 'Potted echeveria', 'A succulent rosette in a shallow bowl', {}, { plant: 2, pot: 3, count: 24, height: 52, spread: 60, leafw: 75, potw: 62, poth: 26 },
    [['blue grey', '#9cb8b6'], ['pink', '#d8b0b8'], ['green', '#9cc480'], ['purple', '#a890b4']]);
  addPot('fernpot', 'Potted fern', 'Arching fronds spilling over a pot', {}, { plant: 4, pot: 1, count: 13, height: 60, spread: 90, potw: 50, poth: 42 },
    [['green', '#4f9a3c'], ['lime', '#8bc34a'], ['blue', '#5f9a7a']]);
  addPot('cactuspot', 'Potted cactus', 'A ribbed spiny column with arms, sometimes a flower on top', { flowers: '#ff5a8a' }, { plant: 5, pot: 1, count: 16, height: 70, leafw: 70, potw: 46, poth: 40, stems: 1, form: 0, fsize: 16, fopen: 70, stalk: 0 },
    [['green', '#4f8f4a', '#ff5a8a'], ['blue green', '#5f8f7a', '#ffd23f'], ['dark', '#2f6b3a', '#ff8a3d']]);
})();

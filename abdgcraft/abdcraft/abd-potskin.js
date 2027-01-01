/* ABDGCraft POT SKINS (2026-12-27): pots, vases and bowls as one recipe, like book skins.
   MATH: ten base shapes, each a profile r(t) (t = 0 at the foot, 1 at the lip; r as a part of the widest radius) turned round its axis
   and seen from a little above, so every level is an ellipse (ry = rx · TILT). Anything put on the surface goes through
   surf(θ, t) → the point on the turned shape (θ from −90° on the left edge to +90° on the right, 0 = facing us), so bands curve,
   stripes bend round and dots narrow towards the sides.
   LAYERS: body (the shape and its material: terracotta, glazed, stoneware, porcelain, concrete, metal, glass, wicker, wood),
   colour, pattern (the art on the surface), rim (gilding: a gold or silver lip and foot), and what is on top (soil, a lid).
   Two looks from the same recipe: 'photo' (light, texture, gloss) and 'art' (flat colours, an ink line, a little hatching).
   ABD_potskin.render(o, seed, uid) → { svg, body, geom, shape, mat, colour, pattern, rim, look } */
(function () {
  'use strict';
  const r2 = (v) => Math.round(v * 100) / 100, P = (x, y) => r2(x) + ' ' + r2(y);
  const rng = (s) => { s = Math.imul((s | 0) ^ 0x9e3779b9, 2654435761) >>> 0; s = (s ^ (s >>> 15)) >>> 0; return () => { s = Math.imul(s ^ (s >>> 13), 1274126177) >>> 0; s = (s ^ (s >>> 16)) >>> 0; return s / 4294967296; }; };
  let TILT = 0.17;   // how far above we look from (each render sets it: o.tilt, 0.02 straight on … 0.4 from above; 0.17 usual)
  // the ten base shapes: [name, aspect (height ÷ widest width), profile points [t, r], lid]
  const SHAPES = [null,
    ['flowerpot', 0.95, [[0, 0.7], [0.04, 0.72], [0.8, 0.97], [0.81, 1], [0.98, 1], [1, 0.99]]],
    ['cylinder planter', 1.05, [[0, 0.94], [0.025, 1], [0.975, 1], [1, 0.98]]],
    ['low bowl', 0.45, [[0, 0.42], [0.08, 0.58], [0.4, 0.86], [0.75, 0.98], [1, 1]]],
    ['urn', 1.05, [[0, 0.5], [0.05, 0.5], [0.09, 0.3], [0.17, 0.33], [0.45, 1], [0.72, 0.84], [0.85, 0.52], [0.93, 0.58], [1, 0.8]]],
    ['amphora', 1.6, [[0, 0.24], [0.07, 0.3], [0.3, 0.82], [0.45, 0.99], [0.55, 1], [0.66, 0.9], [0.78, 0.6], [0.87, 0.36], [0.95, 0.34], [1, 0.45]]],
    ['bulb vase', 1.3, [[0, 0.55], [0.05, 0.76], [0.3, 1], [0.55, 0.8], [0.7, 0.3], [0.92, 0.22], [1, 0.3]]],
    ['bottle vase', 2.0, [[0, 0.9], [0.04, 1], [0.6, 1], [0.72, 0.7], [0.8, 0.32], [0.97, 0.3], [1, 0.36]]],
    ['ovoid planter', 1.15, [[0, 0.45], [0.04, 0.6], [0.4, 1], [0.75, 0.88], [0.95, 0.6], [1, 0.62]]],
    ['trumpet vase', 1.7, [[0, 0.42], [0.05, 0.42], [0.12, 0.25], [0.5, 0.32], [0.85, 0.7], [1, 1]]],
    ['ginger jar', 1.05, [[0, 0.6], [0.04, 0.7], [0.35, 1], [0.7, 0.95], [0.86, 0.55], [0.9, 0.5], [1, 0.5]], 1],
    // 2026-12-28: cups, mugs, jugs and more; the 5th item = what comes with the shape: h (usual height mm), hd (handle), sp (spout), sc (saucer), ft (feet), wv (wavy sides)
    ['mug', 0.95, [[0, 0.93], [0.03, 1], [0.97, 1], [1, 1]], 0, { h: 95, hd: 2 }],
    ['tapered mug', 1.1, [[0, 0.72], [0.03, 0.75], [0.97, 0.99], [1, 1]], 0, { h: 105, hd: 2 }],
    ['barrel mug', 1.0, [[0, 0.82], [0.04, 0.9], [0.5, 1], [0.96, 0.9], [1, 0.89]], 0, { h: 100, hd: 3 }],
    ['belly mug', 0.85, [[0, 0.72], [0.05, 0.86], [0.38, 1], [0.8, 0.93], [1, 0.96]], 0, { h: 90, hd: 2 }],
    ['teacup', 0.6, [[0, 0.42], [0.06, 0.46], [0.13, 0.62], [0.5, 0.88], [0.85, 0.98], [1, 1]], 0, { h: 60, hd: 5, sc: 2 }],
    ['tulip teacup', 0.78, [[0, 0.38], [0.08, 0.44], [0.35, 0.8], [0.62, 0.84], [1, 1]], 0, { h: 70, hd: 5, sc: 2 }],
    ['stemmed glass mug', 1.5, [[0, 0.62], [0.03, 0.62], [0.07, 0.18], [0.24, 0.15], [0.3, 0.55], [0.4, 0.86], [1, 1]], 0, { h: 150, hd: 2 }],
    ['jug', 1.25, [[0, 0.62], [0.05, 0.74], [0.35, 1], [0.66, 0.82], [0.86, 0.56], [1, 0.64]], 0, { h: 200, hd: 4, sp: 2 }],
    ['pitcher', 1.45, [[0, 0.7], [0.04, 0.78], [0.3, 1], [0.68, 0.74], [0.88, 0.62], [1, 0.78]], 0, { h: 230, hd: 4, sp: 2 }],
    ['handled amphora', 1.55, [[0, 0.24], [0.07, 0.3], [0.3, 0.82], [0.45, 0.99], [0.55, 1], [0.66, 0.9], [0.78, 0.6], [0.87, 0.36], [0.95, 0.34], [1, 0.45]], 0, { h: 290, hd: 6 }],
    ['krater', 1.0, [[0, 0.4], [0.05, 0.42], [0.11, 0.26], [0.2, 0.3], [0.48, 0.82], [0.62, 0.86], [0.72, 0.8], [1, 1]], 0, { h: 210, hd: 8 }],
    ['gourd vase', 1.55, [[0, 0.55], [0.05, 0.72], [0.25, 1], [0.45, 0.62], [0.58, 0.68], [0.72, 0.48], [0.88, 0.18], [1, 0.22]], 0, { h: 240 }],
    ['pedestal bowl', 0.55, [[0, 0.45], [0.04, 0.45], [0.1, 0.12], [0.42, 0.12], [0.52, 0.48], [0.8, 0.92], [1, 1]], 0, { h: 110 }],
    ['crock jar', 1.0, [[0, 0.86], [0.04, 0.93], [0.5, 1], [0.88, 0.9], [0.9, 0.8], [1, 0.8]], 1, { h: 170 }],
    ['oil bottle', 1.9, [[0, 0.85], [0.05, 0.95], [0.5, 1], [0.62, 0.6], [0.72, 0.2], [0.95, 0.18], [1, 0.24]], 0, { h: 230, hd: 4 }],
    ['ribbed vase', 1.5, [[0, 0.6], [0.05, 0.75], [0.35, 1], [0.75, 0.7], [0.9, 0.4], [1, 0.5]], 0, { h: 220, wv: 4 }],
    ['cauldron pot', 0.75, [[0, 0.55], [0.1, 0.84], [0.4, 1], [0.8, 0.93], [0.9, 0.88], [1, 0.92]], 0, { h: 130, hd: 7, ft: 2 }],
    ['beaker', 1.15, [[0, 0.8], [0.03, 0.83], [0.97, 1], [1, 1]], 0, { h: 110 }],
    ['tea bowl', 0.62, [[0, 0.5], [0.06, 0.55], [0.5, 0.95], [1, 1]], 0, { h: 75 }],
    ['hourglass vase', 1.6, [[0, 0.85], [0.05, 0.9], [0.5, 0.45], [0.95, 0.9], [1, 0.92]], 0, { h: 230 }],
    ['teapot', 0.8, [[0, 0.62], [0.05, 0.76], [0.4, 1], [0.8, 0.82], [0.9, 0.58], [1, 0.56]], 1, { h: 140, hd: 2, sp: 3 }],
    ['lobed vase', 1.3, [[0, 0.6], [0.05, 0.75], [0.4, 1], [0.8, 0.75], [0.92, 0.5], [1, 0.6]], 0, { h: 200, wv: 2 }],
    ['flared bowl', 0.42, [[0, 0.35], [0.06, 0.36], [0.1, 0.42], [0.6, 0.85], [1, 1]], 0, { h: 70 }],
    ['rimmed dish', 0.26, [[0, 0.3], [0.1, 0.32], [0.25, 0.5], [0.7, 0.78], [0.8, 0.94], [1, 1]], 0, { h: 55 }],
    ['deep bowl', 0.56, [[0, 0.4], [0.06, 0.42], [0.12, 0.55], [0.5, 0.9], [1, 1]], 0, { h: 85 }],
    ['serving bowl', 0.45, [[0, 0.45], [0.05, 0.47], [0.15, 0.7], [0.6, 0.95], [1, 1]], 0, { h: 90 }],
    ['footed urn', 1.2, [[0, 0.55], [0.05, 0.55], [0.09, 0.25], [0.25, 0.22], [0.3, 0.45], [0.55, 0.7], [0.85, 0.9], [0.92, 1], [1, 1]], 0, { h: 230 }],
    ['pedestal planter', 1.0, [[0, 0.6], [0.05, 0.6], [0.1, 0.3], [0.35, 0.28], [0.42, 0.85], [0.9, 1], [1, 1]], 0, { h: 180 }],
    ['sugar bowl', 0.8, [[0, 0.55], [0.06, 0.65], [0.4, 1], [0.85, 0.85], [1, 0.8]], 1, { h: 95, hd: 7 }],
    ['decanter', 1.3, [[0, 0.95], [0.04, 1], [0.25, 0.85], [0.55, 0.35], [0.75, 0.18], [0.95, 0.17], [1, 0.22]], 0, { h: 230 }]];
  const NS = SHAPES.length - 1;
  const HANDLES = [null, 'none', 'loop', 'square loop', 'tall ear (jug)', 'teacup curl', 'two side handles', 'two small lugs', 'two volute curls', 'bail over the top (kettle)'];
  const SPOUTS = [null, 'none', 'pinched lip (pitcher)', 'spout (teapot)'];
  const WAVES = [null, 'smooth', 'gentle lobes', 'deep lobes', 'fine ribs'];
  const FAMS = [null, 'pots and vases', 'jugs, pitchers and bottles', 'cups and mugs', 'everything', 'plant pots (open, with a plant)', 'bowls and dishes'];
  const PLANTS = [null, 'none', 'leafy', 'succulent rosette', 'grass', 'trailing vine'];
  const FAM = { 1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 21, 22, 23, 24, 26, 30, 32], 2: [18, 19, 20, 25, 27, 31], 3: [11, 12, 13, 14, 15, 16, 17, 28, 29], 4: Array.from({ length: 40 }, (_, i) => i + 1), 5: [1, 1, 2, 2, 3, 4, 8, 8, 9, 11, 12, 13, 15, 21, 23, 24, 27, 28, 29, 32, 33, 35, 37, 38, 38], 6: [3, 23, 29, 33, 34, 35, 36, 39] };
  FAM[1].push(37, 38, 40); FAM[2].push(40);
  const MATS = [null, 'terracotta', 'glazed ceramic', 'speckled stoneware', 'porcelain', 'concrete', 'brass', 'copper', 'glass', 'wicker', 'wood staves', 'plastic', 'matte ceramic', 'enamel', 'fibreglass', 'stone'];
  const PAL = { 1: ['#c4673a', '#b55a32', '#d17b4e', '#a85030', '#c97f5a'], 2: ['#2f6f8f', '#2a7a5a', '#b8452f', '#e2b23a', '#3d4a7a', '#c95f7a', '#2b2b2b', '#efe8da', '#6a8f4a', '#7a3f6a'],
    3: ['#d8cdb8', '#a9a08e', '#7d8a8e', '#c9b79a', '#5e6a62'], 4: ['#f4f1ea', '#eef2f6', '#f6efe6', '#e9eef0'], 5: ['#9a9a96', '#b8b6b0', '#7a7c7e', '#c9c3b6'],
    6: ['#c9a24a', '#b8912f', '#d6b25e'], 7: ['#b86a3a', '#a85a2e', '#c97a4a'], 8: ['#9fd0c8', '#c8dfe8', '#b5d6a0', '#e8d3a0', '#d0b8e0'], 9: ['#c8a46a', '#a8844a', '#d8bc88', '#8a6a3a'], 10: ['#a8743e', '#8a5a2e', '#c08a52'],
    11: ['#e8463a', '#2f8fd8', '#f2c230', '#3aa860', '#f4f4f0', '#2b2b2b', '#e86aa0', '#8a5ad0'], 12: ['#e9e3d8', '#c9b8a2', '#8a9a8a', '#d8a890', '#5a6a7a', '#f2ede6'], 13: ['#f4f2ec', '#2f5f9f', '#c8402e', '#3a7a5a', '#1d2330'], 14: ['#3a3a3a', '#e8e4dc', '#6a7a6a', '#8a6a4a', '#2a3a5a'], 15: ['#8a8680', '#a8a296', '#6a665e', '#c0b8a8'] };
  const PATS = [null, 'plain', 'bands', 'stripes', 'dots', 'painted flowers', 'zigzag band', 'drip glaze', 'leaf vine', 'chevrons', 'Greek key band', 'scallops'];
  const RIMS = [null, 'none', 'gold lip', 'gold lip and foot', 'silver lip', 'dark lip'];
  const INKS = ['#1f3f8f', '#7a1f2b', '#1d2330', '#f2efe6', '#e2b23a', '#2a6a4a', '#b8452f', '#5a2a6a'];
  const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255; };

  // the profile as a smooth curve r(t): a monotone cubic (Fritsch–Carlson) through the points, so it never overshoots: no spikes under
  // the foot or over the lip where points are close together (2026-12-28; the old Catmull-Rom bent t itself below 0 and above 1)
  function profile(pts, n = 90) { const k = pts.length, h = [], d = [], m = new Array(k).fill(0), out = [];
    for (let i = 0; i < k - 1; i++) { h[i] = Math.max(1e-6, pts[i + 1][0] - pts[i][0]); d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; }
    m[0] = d[0]; m[k - 1] = d[k - 2];
    for (let i = 1; i < k - 1; i++) { if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; } const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    for (let i = 0; i < k - 1; i++) { const steps = Math.max(2, Math.round(n * h[i])), y0 = pts[i][1], y1 = pts[i + 1][1];
      for (let j = 0; j < steps; j++) { const u = j / steps, u2 = u * u, u3 = u2 * u;
        out.push([pts[i][0] + u * h[i], Math.max(0.05, (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h[i] * m[i + 1])]); } }
    out.push(pts[k - 1].slice()); return out; }

  function geom(o, R, seed) { const sh0 = 1 + Math.floor(R() * 10), hk = 0.85 + R() * 0.3, F = FAM[o.fam];   // (old recipes: no family = the first ten, same draws)
    const sh = o.shape > 0 ? Math.min(NS, o.shape) : F ? F[Math.floor(rng(seed * 17 + 7)() * F.length)] : sh0, S = SHAPES[sh], X = S[4] || {}, lid = o.lid > 0 ? o.lid === 2 : o.fam === 5 ? false : !!S[3];
    const H = o.h > 0 ? +o.h : Math.round((X.h || [0, 140, 150, 80, 220, 300, 200, 260, 170, 240, 190][sh]) * hk), Rw = H / S[1] / 2;
    const pl = o.plant > 0 ? Math.min(5, o.plant) : o.fam === 5 ? 2 + Math.floor(rng(seed * 23 + 1)() * 4) : 1, ph = pl > 1 ? Math.min(Rw * 1.45, H * 1.1) : 0;
    const hd = o.handle > 0 ? Math.min(9, o.handle) : X.hd || 1, sp = o.spout > 0 ? Math.min(3, o.spout) : X.sp || 1, sc = o.saucer > 0 ? o.saucer === 2 : X.sc === 2, ft = o.feet > 0 ? o.feet === 2 : X.ft === 2, wv = o.wave > 0 ? Math.min(4, o.wave) : X.wv || 1;
    let prof = profile(S[2], wv > 1 ? 260 : 90);
    if (wv > 1) { const [amp, n] = [0, 0, [0.07, 3], [0.17, 3], [0.045, 9]][wv]; prof = prof.map(([t, r]) => { const u = Math.max(0, Math.min(1, (t - 0.05) / 0.9)), win = Math.pow(Math.sin(Math.PI * u), 0.6); return [t, r * (1 - amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * n * u)) * win)]; }); }
    const side = hd === 2 || hd === 3 || hd === 5 ? 0.55 : hd === 4 ? 0.5 : hd === 6 ? 0.42 : hd === 7 ? 0.22 : hd === 8 ? 0.38 : 0, two = hd >= 6;
    const Rs = Rw * 1.18, half = Math.max(Rw * (1 + side), two ? 0 : 0, sp === 2 ? Rw * 1.3 : sp === 3 ? Rw * 1.6 : 0, sc ? Rs : 0, pl === 5 ? Rw * 1.3 : pl > 1 ? Rw * 1.15 : 0);
    const pad = 6, top = pad + Rw * TILT + (lid ? Rw * 0.5 : 0) + (lid ? 0 : ph) + (hd === 9 ? Rw * (lid ? 0.55 : 0.95) : hd === 6 || hd === 8 || sp === 3 ? Rw * 0.12 : 0), base = top + H, W = half * 2 + pad * 2;
    const Ht = base + Math.max(Rw * TILT * 1.6, sc ? Rs * TILT + Rw * 0.12 + 2 : 0, ft ? Rw * 0.22 : 0) + pad;
    const rAt = (t) => { if (t <= prof[0][0]) return prof[0][1]; for (let i = 1; i < prof.length; i++) if (prof[i][0] >= t) { const a = prof[i - 1], b = prof[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return prof[prof.length - 1][1]; };
    return { sh, name: S[0], lid, pl, ph, hd, sp, sc, ft, wv, Rs: r2(Rs), H: r2(H), R: r2(Rw), W: r2(W), Ht: r2(Ht), cx: r2(W / 2), top: r2(top), base: r2(base), prof, rAt, tilt: TILT,
      opening: { rx: r2(Rw * rAt(1)), ry: r2(Rw * rAt(1) * TILT) }, foot: { rx: r2(Rw * rAt(0)), ry: r2(Rw * rAt(0) * TILT) } }; }

  // the pot's extra parts in 3D (mm, y up, handle on +x, spout on −x), from the same numbers the picture uses: ABDG_pbr.build(parts) makes the solid
  function parts3d(G) { const Rw = G.R, H = G.H, ro = (t) => Rw * G.rAt(Math.max(0, Math.min(1, t))), P = [], hw = Rw * ([0, 0, 0.11, 0.11, 0.1, 0.09, 0.075, 0.07, 0.065, 0.06][G.hd] || 0.1), tr = hw * 0.5, tall = H / (Rw * 2) > 1.2;
    const bez = (a, b, c, d, n = 30) => Array.from({ length: n + 1 }, (_, k) => { const u = k / n, v = 1 - u; return [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]); });
    const at = (t, sd) => [sd * (ro(t) - tr * 0.6), t * H, 0];   /* starts just inside the wall, so the handle is joined to it */
    const loop = (t1, t2, reach, sd) => { const a = at(t1, sd), d = at(t2, sd), xm = Math.max(Math.abs(a[0]), Math.abs(d[0])) + reach * 1.35, k = (t1 - t2) * H * 0.08; return bez(a, [sd * xm, a[1] + k, 0], [sd * xm, d[1] - k, 0], d); };
    const chaikin = (pts, n = 3) => { for (let r = 0; r < n; r++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push(a.map((v, j) => v * 0.75 + b[j] * 0.25), a.map((v, j) => v * 0.25 + b[j] * 0.75)); } o.push(pts[pts.length - 1]); pts = o; } return pts; };
    const bar = (path, r = tr) => P.push({ tube: path, r });
    if (G.hd === 2) bar(loop(0.86, tall ? 0.45 : 0.2, Math.min(Rw * 0.45, H * 0.32), 1));
    if (G.hd === 3) { const a = at(0.84, 1), d = at(0.2, 1), xm = Math.max(a[0], d[0]) + Math.min(Rw * 0.4, H * 0.3); bar(chaikin([a, [xm, a[1], 0], [xm, d[1], 0], d])); }
    if (G.hd === 4) { const a = at(0.93, 1), d = at(0.42, 1), rc = Rw * 0.38; bar(bez(a, [a[0] + rc * 1.3, a[1] + H * 0.12, 0], [Math.max(a[0], d[0]) + rc * 1.5, d[1] + H * 0.08, 0], d)); }
    if (G.hd === 5) bar(loop(0.88, 0.3, Rw * 0.34, 1));
    if (G.hd === 6) [-1, 1].forEach((sd) => { const a = at(0.9, sd), d = at(0.62, sd); bar(bez(a, [a[0] + sd * Rw * 0.32, 1.05 * H, 0], [d[0] + sd * Rw * 0.36, d[1] + H * 0.04, 0], d)); });
    if (G.hd === 7) [-1, 1].forEach((sd) => bar(loop(0.9, 0.76, Rw * 0.15, sd)));
    if (G.hd === 8) [-1, 1].forEach((sd) => { const r0 = Rw * 0.15, xc = sd * (ro(0.97) + Rw * 0.18), yc = 0.92 * H, a0 = sd > 0 ? Math.PI : 0;
      bar([at(0.97, sd)].concat(Array.from({ length: 31 }, (_, k) => { const an = a0 + sd * k / 30 * 1.3 * Math.PI * 2, rr = r0 * (1 - 0.72 * k / 30); return [xc + Math.cos(an) * rr, yc - Math.sin(an) * rr, 0]; }))); });
    if (G.hd === 9) { const y = 0.98 * H, up = Rw * (G.lid ? 0.95 : 1.25), x = ro(0.98) - tr * 0.4; bar(bez([-x, y, 0], [-Rw * 0.95, y + up, 0], [Rw * 0.95, y + up, 0], [x, y, 0])); }
    if (G.sp === 3) { const x0 = ro(0.3); P.push({ tube: bez([-(x0 - Rw * 0.1), 0.3 * H, 0], [-(x0 + Rw * 0.45), 0.32 * H, 0], [-(x0 + Rw * 0.62), 0.6 * H, 0], [-(x0 + Rw * 0.9), 0.86 * H, 0]), r: [Rw * 0.16, Rw * 0.065] }); }
    if (G.lid) { const lr = ro(1) * 1.08, lh = Rw * 0.42, kn = Rw * 0.1, d = [[H, lr * 0.9], [H, lr]]; for (let k = 1; k <= 24; k++) { const r = lr * (1 - k / 24); d.push([H + lh * Math.sqrt(Math.max(0, 1 - (r / lr) ** 2)), Math.max(0.05, r)]); }
      P.push({ lathe: d }); const yc = H + lh + kn * 0.7; P.push({ lathe: Array.from({ length: 13 }, (_, k) => { const a = -Math.PI / 2 + k / 12 * Math.PI; return [yc + kn * Math.sin(a), Math.max(0.05, kn * Math.cos(a))]; }) }); }
    if (G.sc) { const Rs = G.Rs; P.push({ lathe: [[-6, Rs * 0.5], [-5, Rs * 0.62], [-2.5, Rs * 0.9], [-0.5, Rs]], wall: 1.6 }); }
    if (G.ft) { const fr = Rw * 0.12, rr = ro(0) * 0.78; [0, 2.094, 4.189].forEach((a) => P.push({ at: [Math.cos(a) * rr, 0, Math.sin(a) * rr], lathe: Array.from({ length: 11 }, (_, k) => { const q = -Math.PI / 2 + k / 10 * Math.PI; return [fr * Math.sin(q), Math.max(0.05, fr * Math.cos(q))]; }) })); }
    return P; }
  function render(o, seed, uid) {
    o = o || {}; uid = uid || 'pk' + seed; TILT = o.tilt > 0 ? Math.max(0.02, Math.min(0.4, +o.tilt)) : 0.17; const R = rng(seed), G = geom(o, R, seed), { cx, R: Rw, top, base, H, rAt } = G, look = o.look === 'art' || o.look === 'sil' ? o.look : 'photo', silh = look === 'sil', art = look === 'art' || silh;
    // every pick drawn every time, settings override (adjust again: one change = one change); details use their own streams
    const q = [R(), R(), R(), R(), R()], Rm = rng(seed * 11 + 3), Rp = rng(seed * 7 + 11), Rs = rng(seed * 13 + 5);
    const mat = o.mat > 0 ? Math.min(15, o.mat) : 1 + Math.floor(q[0] * (o.fam ? 15 : 10)), pal = PAL[mat], col = o.col && /^#[0-9a-f]{6}$/i.test(o.col) ? o.col : pal[Math.floor(q[1] * pal.length)];
    const pat = o.pat > 0 ? Math.min(11, o.pat) : [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11][Math.floor(q[2] * 12)], rim = o.rim > 0 ? Math.min(5, o.rim) : [1, 1, 1, 2, 3, 4, 5][Math.floor(q[3] * 7)];
    const ink = o.ink && /^#[0-9a-f]{6}$/i.test(o.ink) ? o.ink : (lum(col) > 0.6 ? ['#1f3f8f', '#7a1f2b', '#2a6a4a', '#1d2330'] : ['#f2efe6', '#e2b23a', '#1d2330', '#f6d6a8'])[Math.floor(q[4] * 4)];
    const yT = (t) => base - t * H, UW = !!o.unwrap, surf = UW ? (th, t) => [(th + Math.PI / 2) / Math.PI * G.W, yT(t)] : (th, t) => { const rr = Rw * rAt(t); return [cx + rr * Math.sin(th), yT(t) + rr * TILT * Math.cos(th)]; }, fs = (th) => (UW ? 1 : Math.cos(th));   /* o.unwrap: the front half laid flat (angle across, height down) with no foreshortening: the picture that wraps round the 3D pot */
    const arc = (t, a0 = -Math.PI / 2, a1 = Math.PI / 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => surf(a0 + (a1 - a0) * i / n, t));
    const line = (pts) => 'M' + pts.map((p) => P(p[0], p[1])).join('L');
    // the silhouette: foot (front half ellipse), right side up, lip (back half), left side down
    const prof = G.prof, right = prof.map(([t, r]) => [cx + Rw * r, yT(t)]), left = right.slice().reverse().map(([x, y]) => [2 * cx - x, y]);
    const sil = `M${P(cx - G.foot.rx, base)}A${r2(G.foot.rx)} ${r2(G.foot.ry)} 0 0 0 ${P(cx + G.foot.rx, base)}L` + right.map((p) => P(p[0], p[1])).join('L')
      + `A${r2(G.opening.rx)} ${r2(G.opening.ry)} 0 0 0 ${P(cx - G.opening.rx, yT(1))}L` + left.map((p) => P(p[0], p[1])).join('L') + 'Z';
    const inkC = silh ? (o.col && /^#[0-9a-f]{6}$/i.test(o.col) ? o.col : '#141414') : null;
    const defs = [], body = [], ol = silh ? '#ffffff' : art ? '#2a1d14' : mix(col, '#000000', 0.45), olw = art ? r2(Math.max(0.6, Rw * 0.012)) : r2(Math.max(0.25, Rw * 0.004));
    defs.push(`<clipPath id="${uid}c"><path d="${sil}"/></clipPath>`);
    // ground shadow
    defs.push(`<filter id="${uid}sb" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="${r2(Math.max(1, Rw * 0.06))}"/></filter>`);
    const sth = Rw * 0.09, RS = G.Rs;
    if (!silh && o.shadow !== 0) body.push(G.sc ? `<ellipse cx="${r2(cx + Rw * 0.08)}" cy="${r2(base + sth)}" rx="${r2(RS * 1.08)}" ry="${r2(RS * TILT * 1.3)}" fill="#000" opacity="${art ? 0.18 : 0.32}" filter="url(#${uid}sb)"/>`
      : `<ellipse cx="${r2(cx + Rw * 0.08)}" cy="${r2(base + G.foot.ry * 0.4)}" rx="${r2(G.foot.rx * 1.25 + Rw * 0.1)}" ry="${r2(G.foot.ry * 1.5 + 1)}" fill="#000" opacity="${art ? 0.18 : 0.32}" filter="url(#${uid}sb)"/>`);
    // BODY + MATERIAL
    const glass = mat === 8, metal = mat === 6 || mat === 7, glossy = mat === 2 || mat === 4 || mat === 11 || mat === 13 || mat === 14 || metal || glass;
    let fill = silh ? inkC : col;
    if (!art) { const id = uid + 'm';
      if (metal) defs.push(`<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(col, '#000000', 0.55)}"/><stop offset=".18" stop-color="${mix(col, '#ffffff', 0.25)}"/><stop offset=".3" stop-color="${mix(col, '#ffffff', 0.7)}"/><stop offset=".42" stop-color="${col}"/><stop offset=".65" stop-color="${mix(col, '#000000', 0.25)}"/><stop offset=".85" stop-color="${mix(col, '#ffffff', 0.2)}"/><stop offset="1" stop-color="${mix(col, '#000000', 0.5)}"/></linearGradient>`);
      else defs.push(`<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(col, '#000000', 0.42)}"/><stop offset=".22" stop-color="${col}"/><stop offset=".36" stop-color="${mix(col, '#ffffff', glossy ? 0.3 : 0.12)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${mix(col, '#000000', 0.5)}"/></linearGradient>`);
      fill = `url(#${id})`; }
    // PARTS that are not turned: saucer and handles behind the body, feet in front (2026-12-28)
    const ex = (t, sd) => cx + sd * Rw * rAt(t), hc = silh ? inkC : art ? col : mix(col, '#000000', 0.08), dark = silh ? inkC : mix(col, '#000000', 0.28);
    if (G.sc) { const ry = RS * TILT;
      body.push(`<g id="${uid}saucer"><path d="M${P(cx - RS, base)}A${r2(RS)} ${r2(ry)} 0 0 0 ${P(cx + RS, base)}L${P(cx + RS * 0.86, base + sth)}A${r2(RS * 0.86)} ${r2(ry * 0.86)} 0 0 1 ${P(cx - RS * 0.86, base + sth)}Z" fill="${dark}" stroke="${ol}" stroke-width="${olw}"/>`
        + `<ellipse cx="${r2(cx)}" cy="${r2(base)}" rx="${r2(RS)}" ry="${r2(ry)}" fill="${silh ? inkC : mix(col, '#ffffff', art ? 0 : 0.08)}" stroke="${ol}" stroke-width="${olw}"/>`
        + (silh ? '' : `<ellipse cx="${r2(cx)}" cy="${r2(base)}" rx="${r2(G.foot.rx * 1.3)}" ry="${r2(G.foot.ry * 1.3)}" fill="${mix(col, '#000000', 0.18)}"/>`) + '</g>'); }
    const hw = Rw * ([0, 0, 0.11, 0.11, 0.1, 0.09, 0.075, 0.07, 0.065, 0.06][G.hd] || 0.1), hds = [], tall = H / (Rw * 2) > 1.2;
    const loop = (t1, t2, reach, sd) => { const x1 = ex(t1, sd) - sd * hw * 0.6, y1 = yT(t1), x2 = ex(t2, sd) - sd * hw * 0.6, y2 = yT(t2), k = (y2 - y1) * 0.08;
      return `M${P(x1, y1)}C${P(Math.max(x1 * sd, x2 * sd) * sd + sd * reach * 1.35, y1 - k)} ${P(Math.max(x1 * sd, x2 * sd) * sd + sd * reach * 1.35, y2 + k)} ${P(x2, y2)}`; };
    const spiral = (xc, yc, r0, a0, turns, sd) => Array.from({ length: 31 }, (_, k) => { const a = a0 + sd * k / 30 * turns * Math.PI * 2, rr = r0 * (1 - 0.72 * k / 30); return [xc + Math.cos(a) * rr, yc + Math.sin(a) * rr]; });
    if (G.hd === 2) hds.push(loop(0.86, tall ? 0.45 : 0.2, Math.min(Rw * 0.45, H * 0.32), 1));
    if (G.hd === 3) { const x1 = ex(0.84, 1) - hw * 0.6, x2 = ex(0.2, 1) - hw * 0.6, xm = Math.max(x1, x2) + Math.min(Rw * 0.4, H * 0.3); hds.push(`M${P(x1, yT(0.84))}L${P(xm, yT(0.84))}L${P(xm, yT(0.2))}L${P(x2, yT(0.2))}`); }
    if (G.hd === 4) { const x1 = ex(0.93, 1) - hw * 0.6, x2 = ex(0.42, 1) - hw * 0.6, rc = Rw * 0.38; hds.push(`M${P(x1, yT(0.93))}C${P(x1 + rc * 1.3, yT(0.93) - H * 0.12)} ${P(Math.max(x1, x2) + rc * 1.5, yT(0.42) - H * 0.05)} ${P(x2, yT(0.42))}`); }
    if (G.hd === 5) { const d = loop(0.88, 0.3, Rw * 0.34, 1); hds.push(d); const x2 = ex(0.3, 1) + Rw * 0.12, y2 = yT(0.3); hds.push(line(spiral(x2 + Rw * 0.06, y2 + Rw * 0.02, Rw * 0.07, Math.PI, 0.8, -1))); }
    if (G.hd === 6) [-1, 1].forEach((sd) => { const x1 = ex(0.9, sd) - sd * hw * 0.5, y1 = yT(0.9), x2 = ex(0.62, sd) - sd * hw * 0.5, y2 = yT(0.62); hds.push(`M${P(x1, y1)}C${P(x1 + sd * Rw * 0.32, yT(1.05))} ${P(x2 + sd * Rw * 0.4, y2 - H * 0.12)} ${P(x2, y2)}`); });
    if (G.hd === 7) [-1, 1].forEach((sd) => hds.push(loop(0.9, 0.76, Rw * 0.15, sd)));
    if (G.hd === 8) [-1, 1].forEach((sd) => { const r0 = Rw * 0.15, xc = ex(0.97, sd) + sd * Rw * 0.18, yc = yT(0.92), sp0 = spiral(xc, yc, r0, sd > 0 ? Math.PI : 0, 1.3, sd);
      hds.push(`M${P(ex(0.98, sd) - sd * hw * 0.5, yT(0.98))}L` + sp0.map((q2) => P(q2[0], q2[1])).join('L')); hds.push(`M${P(ex(0.74, sd) - sd * hw * 0.5, yT(0.74))}Q${P(xc + sd * r0 * 0.4, yT(0.8))} ${P(xc, yc + r0)}`); });
    if (G.hd === 9) { const yl1 = yT(0.98), up = Rw * (G.lid ? 0.95 : 1.25); hds.push(`M${P(ex(0.98, -1) + hw * 0.4, yl1)}C${P(cx - Rw * 0.95, yl1 - up)} ${P(cx + Rw * 0.95, yl1 - up)} ${P(ex(0.98, 1) - hw * 0.4, yl1)}`); }
    const hg = hds.map((d) => (silh ? '' : `<path d="${d}" stroke="${ol}" stroke-width="${r2(hw + olw * 2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
      + `<path d="${d}" stroke="${hc}" stroke-width="${r2(hw)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + (art ? '' : `<path d="${d}" stroke="#fff" stroke-width="${r2(hw * 0.25)}" fill="none" stroke-linecap="round" opacity=".28"/>`)).join('');
    let spoutBack = '';
    if (G.sp === 3) { const a1 = [ex(0.55, -1) + Rw * 0.1, yT(0.55)], a2 = [ex(0.25, -1) + Rw * 0.1, yT(0.25)], tx = cx - Rw * 1.5, ty = yT(1);
      spoutBack = `<path d="M${P(a1[0], a1[1])}Q${P(cx - Rw * 1.2, yT(0.62))} ${P(tx + Rw * 0.03, ty - Rw * 0.02)}L${P(tx - Rw * 0.02, ty + Rw * 0.11)}Q${P(cx - Rw * 1.15, yT(0.28))} ${P(a2[0], a2[1])}Z" fill="${fill}" stroke="${silh ? 'none' : ol}" stroke-width="${olw}"/>`; }
    if (hg || spoutBack) body.push(`<g id="${uid}handle">${spoutBack}${hg}</g>`);
    body.push(`<path d="${sil}" fill="${fill}"${glass && !silh ? ' fill-opacity=".55"' : ''}/>`);
    if (G.ft) { let fg = ''; [-1.1, 1.1, 0].forEach((th) => { const q2 = surf(th, 0.03), lw = Rw * 0.08 * (0.55 + 0.45 * Math.cos(th)), lh = Rw * 0.2;
        fg += `<path d="M${P(q2[0] - lw, q2[1] - lw * 0.5)}L${P(q2[0] + lw, q2[1] - lw * 0.5)}L${P(q2[0] + lw * 0.45, q2[1] + lh)}L${P(q2[0] - lw * 0.45, q2[1] + lh)}Z" fill="${silh ? inkC : dark}" stroke="${silh ? 'none' : ol}" stroke-width="${olw}" stroke-linejoin="round"/>`; });
      body.push(`<g id="${uid}feet">${fg}</g>`); }
    const inside = [];
    if (!art) { // texture by material, inside the silhouette
      const tx = (bf, oct, mtx, op) => { const id = uid + 't' + defs.length; defs.push(`<filter id="${id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="${oct}" seed="${seed % 997}"/><feColorMatrix type="matrix" values="${mtx}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`); inside.push(`<rect x="0" y="0" width="${G.W}" height="${G.Ht}" fill="#fff" filter="url(#${id})" opacity="${op}"/>`); };
      if (mat === 1) tx('0.9', 3, '0 0 0 0 0.35  0 0 0 0 0.16  0 0 0 0 0.08  0 0 0 2.2 -1.1', 0.55);
      if (mat === 3) { for (let i = 0; i < 260; i++) { const th = (Rm() - 0.5) * Math.PI, t = Rm(), p = surf(th, t), s = 0.25 + Rm() * 0.5; inside.push(`<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r2(s * Math.max(0.3, fs(th)))}" fill="${Rm() < 0.7 ? '#3a3028' : '#f4efe6'}" opacity=".55"/>`); } tx('1.4', 2, '0 0 0 0 0.3  0 0 0 0 0.28  0 0 0 0 0.25  0 0 0 1.6 -0.9', 0.3); }
      if (mat === 12) tx('1.8', 2, '0 0 0 0 0.3  0 0 0 0 0.28  0 0 0 0 0.26  0 0 0 1.4 -0.8', 0.25);
      if (mat === 14) tx('0.35 2.2', 2, '0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 1.6 -0.9', 0.2);
      if (mat === 15) { tx('0.5', 5, '0 0 0 0 0.2  0 0 0 0 0.19  0 0 0 0 0.17  0 0 0 3 -1.5', 0.7); tx('3', 1, '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 2 -1.6', 0.25); }
      if (mat === 5) tx('0.6', 4, '0 0 0 0 0.25  0 0 0 0 0.25  0 0 0 0 0.24  0 0 0 2.6 -1.4', 0.6);
      if (mat === 9) { for (let t = 0.02; t < 1; t += 0.035) inside.push(`<path d="${line(arc(t))}" stroke="${mix(col, '#000000', 0.4)}" stroke-width="${r2(H * 0.006)}" fill="none" opacity=".7"/>`);
        for (let k = -10; k <= 10; k++) { const th = k / 10.5 * Math.PI / 2; for (let t = (k & 1) * 0.035; t < 1; t += 0.07) { const a = surf(th, t), b = surf(th, Math.min(1, t + 0.035)); inside.push(`<path d="M${P(a[0], a[1])}L${P(b[0], b[1])}" stroke="${mix(col, '#ffffff', 0.25)}" stroke-width="${r2(Rw * 0.06 * fs(th) + 0.3)}" stroke-linecap="round" opacity=".55"/>`); } } }
      if (mat === 10) { for (let k = -8; k <= 8; k++) { const th = k / 8.6 * Math.PI / 2; inside.push(`<path d="${line(Array.from({ length: 30 }, (_, i) => surf(th, i / 29)))}" stroke="${mix(col, '#000000', 0.45)}" stroke-width="${r2(Rw * 0.008 + 0.2)}" fill="none" opacity=".7"/>`); }
        [0.12, 0.88].forEach((t) => inside.push(`<path d="${line(arc(t - 0.03).concat(arc(t + 0.03).reverse()))}Z" fill="#3a3632" opacity=".85"/>`)); tx('0.08 1.2', 2, '0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.06  0 0 0 2 -1', 0.4); }
      if (glass && !UW) for (let k = 0; k < 3; k++) { const th = -0.9 + k * 0.25; inside.push(`<path d="${line(Array.from({ length: 24 }, (_, i) => surf(th, 0.08 + i / 23 * 0.84)))}" stroke="#fff" stroke-width="${r2(Rw * (0.05 - k * 0.012))}" fill="none" opacity="${0.5 - k * 0.12}" stroke-linecap="round"/>`); }
    } else if (!silh && !UW) { // art look: a hatch on the shadow side
      for (let k = 0; k < 9; k++) { const th = 0.75 + k * 0.09; inside.push(`<path d="${line(Array.from({ length: 20 }, (_, i) => surf(th, 0.04 + i / 19 * 0.92)))}" stroke="${ol}" stroke-width="${r2(olw * 0.45)}" fill="none" opacity=".45"/>`); } }
    // PATTERN (the art), on the surface
    const band = (t1, t2, c, op = 1) => `<path d="${line(arc(t2).concat(arc(t1).reverse()))}Z" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
    const deco = [];
    const ofs = 0.1 + Rp() * 0.15;
    if (pat === 2) { const n = 2 + Math.floor(Rp() * 3); for (let i = 0; i < n; i++) { const t = 0.2 + (0.6 * (i + 0.5)) / n; deco.push(band(t - 0.018 - Rp() * 0.02, t + 0.018, ink)); } }
    if (pat === 3) { const n = 9 + Math.floor(Rp() * 8), w = 0.35 / n * Math.PI; for (let k = 0; k < n * 2; k++) { const th0 = -Math.PI / 2 + k * Math.PI / n / 2; if (k & 1) continue; const a = Array.from({ length: 24 }, (_, i) => surf(th0, 0.06 + i / 23 * 0.86)), b = Array.from({ length: 24 }, (_, i) => surf(Math.min(Math.PI / 2, th0 + w * 2), 0.06 + i / 23 * 0.86)).reverse(); deco.push(`<path d="${line(a.concat(b))}Z" fill="${ink}" opacity=".9"/>`); } }
    if (pat === 4) { const rows = 5 + Math.floor(Rp() * 4); for (let j = 0; j < rows; j++) { const t = 0.12 + j / (rows - 1) * 0.76, cols = 9; for (let k = 0; k < cols; k++) { const th = -Math.PI / 2 + (k + (j & 1) * 0.5 + 0.25) / cols * Math.PI; if (Math.abs(th) > 1.5) continue; const p = surf(th, t), s = Rw * 0.06; deco.push(`<ellipse cx="${r2(p[0])}" cy="${r2(p[1])}" rx="${r2(s * fs(th))}" ry="${r2(s)}" fill="${ink}"/>`); } } }
    if (pat === 5) { const fl = (th, t, s, c) => { const p = surf(th, t), cs = fs(th); let g = ''; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g += `<ellipse cx="${r2(p[0] + Math.cos(a) * s * 0.55 * cs)}" cy="${r2(p[1] + Math.sin(a) * s * 0.55)}" rx="${r2(s * 0.42 * cs)}" ry="${r2(s * 0.26)}" transform="rotate(${r2(a * 180 / Math.PI)} ${r2(p[0] + Math.cos(a) * s * 0.55 * cs)} ${r2(p[1] + Math.sin(a) * s * 0.55)})" fill="${c}"/>`; } return g + `<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r2(s * 0.22)}" fill="${INKS[4]}"/>`; };
      const s = Rw * 0.16; [[0, 0.5, 1], [-0.7, 0.38, 0.7], [0.7, 0.62, 0.7], [0.35, 0.3, 0.55], [-0.4, 0.68, 0.55]].forEach(([th, t, k]) => { const a = surf(th, t - 0.1), b = surf(th + 0.15, t - 0.22); deco.push(`<path d="M${P(a[0], a[1])}Q${P((a[0] + b[0]) / 2 + s * 0.4, (a[1] + b[1]) / 2)} ${P(b[0], b[1])}" stroke="${INKS[5]}" stroke-width="${r2(s * 0.08)}" fill="none"/>`); deco.push(fl(th, t, s * k, ink)); }); }
    if (pat === 6) { const t1 = 0.45 + Rp() * 0.2, t2 = t1 + 0.09, n = 14, pts = []; for (let k = 0; k <= n * 2; k++) pts.push(surf(-Math.PI / 2 + k / (n * 2) * Math.PI, k & 1 ? t2 : t1)); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.035)}" fill="none" stroke-linejoin="round"/>`); deco.push(band(t1 - 0.025, t1 - 0.012, ink), band(t2 + 0.012, t2 + 0.025, ink)); }
    if (pat === 7) { const gc = INKS[Math.floor(Rp() * INKS.length)], top0 = Array.from({ length: 41 }, (_, i) => surf(-Math.PI / 2 + i / 40 * Math.PI, 1.02)), low = Array.from({ length: 41 }, (_, i) => { const th = -Math.PI / 2 + i / 40 * Math.PI, d = 0.12 + 0.05 * Math.sin(i * 1.7) + (Rp() < 0.18 ? 0.12 + Rp() * 0.15 : 0); return surf(th, 1 - d); }).reverse();
      deco.push(`<path d="${line(top0.concat(low))}Z" fill="${gc}" opacity=".95"/>`); if (!art) deco.push(`<path d="${line(low.slice().reverse())}" stroke="#fff" stroke-width="${r2(Rw * 0.012)}" fill="none" opacity=".35"/>`); }
    if (pat === 8) { const t0 = 0.5 + (Rp() - 0.5) * 0.2, pts = Array.from({ length: 41 }, (_, i) => surf(-Math.PI / 2 + i / 40 * Math.PI, t0 + 0.05 * Math.sin(i / 40 * Math.PI * 5))); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.02)}" fill="none"/>`);
      for (let i = 2; i < 40; i += 3) { const p = pts[i], th = -Math.PI / 2 + i / 40 * Math.PI, cs = fs(th), up = i % 2 ? -1 : 1, s = Rw * 0.09; deco.push(`<ellipse cx="${r2(p[0])}" cy="${r2(p[1] + up * s * 0.6)}" rx="${r2(s * 0.35 * cs + 0.2)}" ry="${r2(s * 0.62)}" fill="${ink}" transform="rotate(${up * 25} ${r2(p[0])} ${r2(p[1])})"/>`); } }
    if (pat === 9) { for (let j = 0; j < 4; j++) { const t1 = 0.22 + j * 0.16, pts = []; for (let k = 0; k <= 16; k++) pts.push(surf(-Math.PI / 2 + k / 16 * Math.PI, t1 + (k & 1 ? 0.06 : 0))); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.03)}" fill="none"/>`); } }
    if (pat === 10) { const t1 = 0.55 + Rp() * 0.15, h = 0.09, n = 9, pts = []; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * Math.PI, b = a + Math.PI / n, q = (x, t) => surf(a + (b - a) * x, t1 + h * t); [[0, 0], [0, 1], [0.8, 1], [0.8, 0.3], [0.35, 0.3], [0.35, 0.65], [0.55, 0.65]].forEach(([x, t]) => pts.push(q(x, t))); deco.push(`<path d="${line(pts.splice(0))}" stroke="${ink}" stroke-width="${r2(Rw * 0.018)}" fill="none" stroke-linejoin="miter"/>`); }
      deco.push(band(t1 - 0.03, t1 - 0.018, ink), band(t1 + h + 0.018, t1 + h + 0.03, ink)); }
    if (pat === 11) { const t1 = 0.78 - Rp() * 0.2, n = 12; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * Math.PI, b = a + Math.PI / n, pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return surf(a + (b - a) * u, t1 - 0.06 * Math.sin(u * Math.PI)); }); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.022)}" fill="none"/>`); } deco.push(band(t1, t1 + 0.012, ink)); }
    if (silh) for (let i = 0; i < deco.length; i++) deco[i] = deco[i].replace(/(fill|stroke)="#[0-9a-f]{6}"/gi, '$1="#ffffff"');   // silhouette: the art is cut out of the black
    // light over the art (photo look) and the outline
    const light = [];
    if (!art) { defs.push(`<linearGradient id="${uid}l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".14" stop-color="#000" stop-opacity=".1"/><stop offset=".3" stop-color="#fff" stop-opacity="${glossy ? 0.4 : 0.14}"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>`);
      light.push(`<rect x="${r2(cx - Rw)}" y="0" width="${r2(Rw * 2)}" height="${G.Ht}" fill="url(#${uid}l)"/>`);
      if (glossy) light.push(`<path d="${line(Array.from({ length: 24 }, (_, i) => surf(-0.55, 0.12 + i / 23 * 0.78)))}" stroke="#fff" stroke-width="${r2(Rw * 0.035)}" stroke-linecap="round" fill="none" opacity=".55"/>`); }
    // RIM (gilding) and the top
    const lip = G.opening, yl = yT(1), rimC = silh ? (rim > 1 && rim < 5 ? '#ffffff' : null) : rim === 2 || rim === 3 ? '#d4a93a' : rim === 4 ? '#c8ccd2' : rim === 5 ? mix(col, '#000000', 0.5) : null, top0 = [];
    if (G.sp === 2) top0.push(`<path d="M${P(ex(0.86, -1) + Rw * 0.03, yT(0.86))}Q${P(cx - lip.rx - Rw * 0.05, yT(0.97))} ${P(cx - lip.rx - Rw * 0.22, yl - Rw * 0.1)}Q${P(cx - lip.rx * 0.7, yl - lip.ry * 1.3)} ${P(cx - lip.rx * 0.35, yl - lip.ry * 0.95)}L${P(cx - lip.rx * 0.35, yl + lip.ry)}Z" fill="${fill}" stroke="${silh ? 'none' : ol}" stroke-width="${olw}" stroke-linejoin="round"/>`);
    if (rimC) { top0.push(band(0.965, 1, rimC)); if (!art && rim < 5) top0.push(band(0.975, 0.99, '#fff', 0.35)); }
    if (G.lid) { const lr = lip.rx * 1.08, lh = Rw * 0.42, kn = Rw * 0.1, lc = silh ? inkC : rimC && rim !== 5 ? rimC : col;
      top0.push(`<path d="M${P(cx - lr, yl)}A${r2(lr)} ${r2(lr * TILT)} 0 0 0 ${P(cx + lr, yl)}C${P(cx + lr, yl - lh * 0.9)} ${P(cx + lr * 0.3, yl - lh)} ${P(cx, yl - lh)}C${P(cx - lr * 0.3, yl - lh)} ${P(cx - lr, yl - lh * 0.9)} ${P(cx - lr, yl)}Z" fill="${art ? lc : `url(#${uid}m)`}" stroke="${ol}" stroke-width="${olw}"/>`);
      top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl - lh - kn * 0.4)}" rx="${r2(kn)}" ry="${r2(kn * 0.8)}" fill="${rimC || lc}" stroke="${ol}" stroke-width="${olw}"/>`);
    } else { const inr = 0.86; top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl)}" rx="${r2(lip.rx)}" ry="${r2(lip.ry)}" fill="${silh ? inkC : rimC && rim !== 5 ? rimC : mix(col, '#ffffff', art ? 0 : 0.1)}" stroke="${ol}" stroke-width="${olw}"/>`);
      const soil = o.soil === 1 || (o.soil == null && (/planter|flowerpot/.test(G.name) || G.pl > 1)), ic = silh ? inkC : soil ? '#4a3222' : mix(col, '#000000', 0.62);
      top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl)}" rx="${r2(lip.rx * inr)}" ry="${r2(lip.ry * inr)}" fill="${ic}"/>`);
      if (soil && !art) for (let i = 0; i < 40; i++) { const a = Rs() * Math.PI * 2, d = Math.sqrt(Rs()) * 0.82; top0.push(`<circle cx="${r2(cx + Math.cos(a) * d * lip.rx)}" cy="${r2(yl + Math.sin(a) * d * lip.ry)}" r="${r2(Rw * 0.012 + Rs() * Rw * 0.01)}" fill="${Rs() < 0.5 ? '#6a4a32' : '#2e1e14'}"/>`); }
      if (!soil && !art) top0.push(`<path d="${line(Array.from({ length: 21 }, (_, i) => [cx - lip.rx * inr + i / 20 * 2 * lip.rx * inr, yl - lip.ry * inr * Math.sqrt(Math.max(0, 1 - Math.pow(i / 10 - 1, 2)))]))}" stroke="#000" stroke-width="${r2(lip.ry * 0.5)}" fill="none" opacity=".25"/>`); }
    // PLANT (2026-12-28): grows out of the soil; leaves, rosette, grass or a vine over the rim
    const plant = [];
    if (G.pl > 1 && !G.lid) { const Rq = rng(seed * 29 + 3), ph = G.ph, bx = cx, by = yl, GR = silh ? [inkC] : ['#3f7a3a', '#5a9a48', '#2e5e2e', '#6aa850'], pc = () => GR[Math.floor(Rq() * GR.length)];
      const pst = silh ? ` stroke="${ol}" stroke-width="${r2(olw * 0.8)}"` : art ? ` stroke="${ol}" stroke-width="${r2(olw * 0.7)}"` : '', leaf = (x0, y0, ang, len, wd, c) => { const tx = x0 + Math.sin(ang) * len, ty = y0 - Math.cos(ang) * len, mx = (x0 + tx) / 2, my = (y0 + ty) / 2, nx = Math.cos(ang) * wd, ny = Math.sin(ang) * wd;
        return `<path d="M${P(x0, y0)}Q${P(mx + nx, my + ny)} ${P(tx, ty)}Q${P(mx - nx, my - ny)} ${P(x0, y0)}Z" fill="${c}"${pst}/>`; };
      if (G.pl === 2) { const n = 7 + Math.floor(Rq() * 5); for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.4 + (Rq() - 0.5) * 0.2, len = ph * (0.55 + 0.45 * Rq()) * (1 - Math.abs(a) * 0.18); plant.push(leaf(bx + (Rq() - 0.5) * lip.rx * 0.5, by, a, len, len * 0.2, pc())); } }
      if (G.pl === 3) { for (let ring = 0; ring < 3; ring++) { const n = 9 - ring * 2; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (2.9 - ring * 0.7), len = ph * (0.32 + ring * 0.1) * (1 - Math.abs(a) * 0.12); plant.push(leaf(bx, by + lip.ry * 0.2, a, len, len * 0.34, silh ? inkC : ring === 2 ? '#8ab878' : ring === 1 ? '#6a9a62' : '#4f7f52')); } } }
      if (G.pl === 4) { const n = 18 + Math.floor(Rq() * 10); for (let i = 0; i < n; i++) { const x0 = bx + (Rq() - 0.5) * lip.rx * 1.2, a = (x0 - bx) / lip.rx * 0.9 + (Rq() - 0.5) * 0.4, len = ph * (0.5 + 0.5 * Rq()), tx = x0 + Math.sin(a) * len, ty = by - Math.cos(a) * len;
          plant.push(`<path d="M${P(x0 - Rw * 0.018, by)}Q${P(x0 + Math.sin(a) * len * 0.5, by - Math.cos(a) * len * 0.55)} ${P(tx, ty)}Q${P(x0 + Math.sin(a) * len * 0.5 + Rw * 0.02, by - Math.cos(a) * len * 0.5)} ${P(x0 + Rw * 0.018, by)}Z" fill="${pc()}"${silh ? '' : pst}/>`); } }
      if (G.pl === 5) { for (let k = 0; k < 4; k++) plant.push(leaf(bx + (k - 1.5) * lip.rx * 0.3, by, (k - 1.5) * 0.5, ph * 0.45, ph * 0.12, pc()));
        [-1, 1, -1, 1].forEach((sd, k) => { const x0 = bx + sd * lip.rx * (0.3 + k * 0.12), drop = H * (0.35 + 0.35 * Rq()), x1 = cx + sd * (Rw * Math.max(rAt(0.95), rAt(0.6)) + Rw * 0.12), pts = Array.from({ length: 14 }, (_, i) => { const u = i / 13; return [x0 + (x1 - x0) * Math.min(1, u * 2.2) + sd * Math.sin(u * 7) * Rw * 0.03, by - Rw * 0.12 * Math.sin(Math.min(1, u * 2.2) * Math.PI) + Math.max(0, u - 0.4) / 0.6 * drop]; });
          plant.push(`<path d="${line(pts)}" stroke="${silh ? inkC : '#3a6a34'}" stroke-width="${r2(Rw * 0.025)}" fill="none"/>`); pts.forEach((q2, i) => { if (i > 1 && i % 2 === 0) plant.push(`<ellipse cx="${r2(q2[0] + sd * Rw * 0.04 * (i % 4 ? 1 : -1))}" cy="${r2(q2[1])}" rx="${r2(Rw * 0.06)}" ry="${r2(Rw * 0.045)}" fill="${pc()}"${pst}/>`); }); }); } }
    if (UW) { const y1 = r2(yT(1)), hh = r2(H);   // the wrap picture: body colour, material, pattern and the rim band (light comes from the 3D scene)
      return { tex: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y1} ${G.W} ${hh}" width="${G.W}" height="${hh}" preserveAspectRatio="none"><defs>${defs.join('')}</defs><rect x="0" y="${y1}" width="${G.W}" height="${hh}" fill="${silh ? inkC : col}"/>${inside.join('')}${deco.join('')}${rimC ? band(0.965, 1, rimC) : ''}</svg>`, colour: silh ? inkC : col, circ: r2(2 * Math.PI * Rw), height: hh }; }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G.W} ${G.Ht}" width="${G.W}mm" height="${G.Ht}mm"><defs>${defs.join('')}</defs>`
      + `<g id="${uid}body">${body.join('')}</g><g clip-path="url(#${uid}c)"><g id="${uid}material">${inside.join('')}</g><g id="${uid}pattern">${deco.join('')}</g><g id="${uid}light">${light.join('')}</g><g id="${uid}rimfoot">${rim === 3 && rimC ? band(0, 0.035, rimC) : ''}</g></g>`
      + `<path d="${sil}" fill="none" stroke="${ol}" stroke-width="${olw}"/><g id="${uid}rim">${top0.join('')}</g>` + (plant.length ? `<g id="${uid}plant">${plant.join('')}</g>` : '')
      + `<metadata>${JSON.stringify({ engine: 'abd-potskin.js', v: 1, seed, o: Object.assign({}, o, { shape: G.sh, mat, col, pat, rim, ink, look, handle: G.hd, spout: G.sp, lid: G.lid ? 2 : 1, plant: G.pl }) }).replace(/</g, '\\u003c')}</metadata></svg>`;
    return { svg, body: svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), vb: [0, 0, G.W, G.Ht], geom: { shape: G.name, height: G.H, width: r2(G.R * 2), opening: r2(lip.rx * 2), foot: r2(G.foot.rx * 2), tilt: TILT, units: 'mm', base: G.base, lid: G.lid, handle: HANDLES[G.hd], spout: SPOUTS[G.sp], saucer: G.sc, feet: G.ft, plant: PLANTS[G.pl], wave: WAVES[G.wv] }, shape: G.name, handle: HANDLES[G.hd], lidded: G.lid, mat: MATS[mat], colour: col, pattern: PATS[pat], rim: RIMS[rim], ink, look,
      lathe: G.prof.map(([t, r]) => [r2(t * G.H), r2(r * G.R)]), parts3d: parts3d(G), mouth3d: G.lid ? null : { top: r2(G.H), floor: r2(G.H * ((P) => { const rm = P[P.length - 1][1]; for (let i = P.length - 1; i >= 0; i--) if (P[i][1] < rm * 0.55) return P[i][0]; return 0; })(G.prof)), r: r2(G.R * G.rAt(1)), rMax: r2(G.R * Math.max(...G.prof.map((q) => q[1]))), R: r2(G.R), seed }, plant3d: G.pl > 1 && !G.lid ? { kind: G.pl, h: r2(G.ph), top: r2(G.H), r: r2(G.R * G.rAt(1)), rMax: r2(G.R * Math.max(...G.prof.map((q) => q[1]))), seed } : null };   /* the side profile in mm, foot to lip: ABDG_pbr.lathe makes the real 3D pot from it */
  }
  window.ABD_potskin = { render, SHAPES: SHAPES.map((s) => (s ? s[0] : '')), MATS, PATS, RIMS, PAL, HANDLES, SPOUTS, WAVES, FAMS, FAM, PLANTS };
})();

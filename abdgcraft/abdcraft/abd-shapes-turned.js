/* ABDCraft shape plugin: TURNED WARE. Everything made by turning a profile round an axis (a potter's wheel, a lathe, a
   glass blower): vases, urns, jars, bottles, bowls, cups and mugs, teapots, pitchers, goblets and glasses (with wine,
   champagne or water), candles (with flames), candlesticks, Chinese lanterns (lit from inside), flower pots, a cauldron,
   chess pieces, spinning tops, an hourglass, a light bulb, tiered cakes, pears and onions.
   A profile is a list of (height, radius) points; the outline, the rim seen from a little above, the bands, dots and ribs
   on the body all follow it, so patterns wrap round the form. Materials: glazed ceramic, glass, gold, silver, brass,
   terracotta, blue-and-white porcelain, wax, wood, cast iron, paper. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape || !window.ABD_obj) return;
  const { r2, P } = ABD_geo.lib;
  const K = window.ABD_obj, { mix, lt, dk, rich, fill, clip, cylShade, contact, glow, glint, tube, spline, ell, pickOf } = K;
  // materials: label, gradient kind, colour (null = from the colourway), gloss streak
  const MATS = [['glazed ceramic', 'cyl', null, 1], ['glass', 'glass', null, 1], ['gold', 'metal', '#d4a017', 1], ['silver', 'metal', '#b9bec7', 1], ['brass', 'metal', '#b7863a', 1], ['terracotta', 'cylsoft', '#c4683a', 0],
    ['blue-and-white porcelain', 'cylsoft', '#f3f5fa', 1], ['wax', 'cylsoft', null, 0], ['wood', 'cylsoft', '#9a6434', 0], ['cast iron', 'cyl', '#2a2a30', 1], ['paper', 'cylsoft', null, 0], ['skin (fruit, onion)', 'cylsoft', null, 0]];
  const HUES = [['cobalt', '#1f4e9c', '#f2c14e'], ['celadon', '#8fbfa0', '#fbfaf5'], ['red', '#b3261e', '#f2d16b'], ['cream', '#efe3c8', '#7a5230'], ['black', '#1d1d22', '#d4a017'], ['turquoise', '#2a9d8f', '#e9c46a'],
    ['blush', '#e8a0a8', '#ffffff'], ['mustard', '#d9a521', '#2d3a4a'], ['white', '#f5f5f2', '#1f4e9c'], ['amber', '#c77d1e', '#fff1c1'], ['forest', '#2f5d3a', '#e8d9a8'], ['plum', '#6b2d5c', '#f0c6dd']];
  const GLASS = { clear: '#cfe6f2', green: '#4f8a4a', amber: '#b7701b', blue: '#3b7dd8', rose: '#e7a1b0' };
  const LIQ = { wine: '#6d0f1f', champagne: '#f1d27a', water: '#bfe3f5', coffee: '#3b2414', tea: '#9a5a1e', soil: '#4a3424', brew: '#5fbf3a', sand: '#e3c48a', milk: '#fbfbf7', honey: '#e0a21b', oil: '#d8c06a' };
  // the profiles: label, points [height 0 top … 1 bottom, radius as a part of the height, sharp?], options
  const PR = [
    ['Vase', [[0.16, 0], [0.12, 0.06], [0.1, 0.18], [0.26, 0.45], [0.22, 0.75], [0.12, 0.95], [0.12, 1]], { open: 1 }],
    ['Bud vase', [[0.06, 0], [0.045, 0.1], [0.05, 0.45], [0.15, 0.75], [0.12, 0.95], [0.1, 1]], { open: 1 }],
    ['Urn', [[0.2, 0], [0.17, 0.05], [0.15, 0.15], [0.28, 0.4], [0.24, 0.65], [0.12, 0.8], [0.1, 0.88, 1], [0.16, 0.94], [0.16, 1]], { open: 1, mat: 3 }],
    ['Amphora', [[0.12, 0], [0.1, 0.05], [0.09, 0.2], [0.24, 0.36], [0.26, 0.6], [0.12, 0.86], [0.04, 1]], { open: 1, mat: 6, handle: 'amph' }],
    ['Ginger jar', [[0.001, 0], [0.04, 0.02], [0.05, 0.06, 1], [0.15, 0.08], [0.17, 0.14, 1], [0.2, 0.19], [0.28, 0.5], [0.2, 0.85], [0.16, 1]], { mat: 7 }],
    ['Wine bottle', [[0.035, 0], [0.04, 0.02], [0.04, 0.26], [0.11, 0.38], [0.12, 0.45], [0.12, 1]], { open: 1, mat: 2, glass: 'green', liquid: 'wine' }],
    ['Milk bottle', [[0.09, 0], [0.085, 0.05], [0.14, 0.25], [0.17, 0.4], [0.17, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'milk' }],
    ['Perfume bottle', [[0.001, 0], [0.05, 0.03], [0.05, 0.1, 1], [0.03, 0.12], [0.03, 0.16, 1], [0.2, 0.2], [0.25, 0.4], [0.25, 0.9], [0.22, 1]], { mat: 2, glass: 'rose', liquid: 'oil' }],
    ['Mason jar', [[0.17, 0], [0.17, 0.08, 1], [0.19, 0.1], [0.2, 0.18], [0.2, 0.95], [0.19, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'honey' }],
    ['Honey pot', [[0.12, 0], [0.12, 0.1, 1], [0.2, 0.16], [0.3, 0.5], [0.25, 0.85], [0.18, 1]], { open: 1, hue: 10, liquid: 'honey' }],
    ['Bowl', [[0.95, 0], [0.9, 0.3], [0.6, 0.7], [0.3, 0.9], [0.3, 1]], { open: 1 }],
    ['Teacup and saucer', [[0.42, 0], [0.36, 0.5], [0.18, 0.85], [0.13, 0.92], [0.16, 1]], { open: 1, handle: 'cup', saucer: 1, liquid: 'tea', mat: 6 }],
    ['Mug', [[0.3, 0], [0.3, 1]], { open: 1, handle: 'mug', liquid: 'coffee' }],
    ['Teapot', [[0.001, 0], [0.04, 0.02], [0.04, 0.08, 1], [0.1, 0.12], [0.12, 0.2, 1], [0.2, 0.24], [0.32, 0.55], [0.26, 0.85], [0.18, 1]], { handle: 'tea', spout: 1, mat: 7 }],
    ['Pitcher', [[0.2, 0], [0.18, 0.15], [0.25, 0.5], [0.22, 0.9], [0.2, 1]], { open: 1, handle: 'mug', liquid: 'milk' }],
    ['Goblet', [[0.28, 0], [0.3, 0.15], [0.22, 0.4], [0.04, 0.5], [0.03, 0.55], [0.03, 0.8], [0.08, 0.85], [0.22, 0.97], [0.22, 1]], { open: 1, mat: 3, liquid: 'wine' }],
    ['Wine glass', [[0.17, 0], [0.22, 0.25], [0.15, 0.45], [0.02, 0.52], [0.015, 0.9], [0.2, 0.97], [0.2, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'wine' }],
    ['Champagne flute', [[0.09, 0], [0.08, 0.4], [0.04, 0.55], [0.015, 0.6], [0.012, 0.93], [0.15, 0.98], [0.15, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'champagne' }],
    ['Cocktail glass', [[0.33, 0, 1], [0.02, 0.35, 1], [0.015, 0.9], [0.18, 0.97], [0.18, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'brew' }],
    ['Tumbler', [[0.3, 0], [0.26, 1]], { open: 1, mat: 2, glass: 'clear', liquid: 'water' }],
    ['Pillar candle', [[0.16, 0], [0.16, 1]], { mat: 8, hue: 4, flame: 1, top: 1 }],
    ['Taper candle in a holder', [[0.045, 0], [0.05, 0.58, 1], [0.2, 0.6], [0.2, 0.64, 1], [0.06, 0.67], [0.05, 0.84], [0.18, 0.95], [0.18, 1]], { mat: 8, hue: 3, flame: 1, top: 1, split: [0.59, 5] }],
    ['Candlestick', [[0.12, 0, 1], [0.12, 0.04, 1], [0.05, 0.08], [0.04, 0.4], [0.07, 0.5], [0.04, 0.6], [0.05, 0.85], [0.22, 0.96], [0.22, 1]], { mat: 5, top: 1 }],
    ['Chinese lantern', [[0.12, 0, 1], [0.12, 0.06, 1], [0.32, 0.12], [0.42, 0.5], [0.32, 0.88], [0.12, 0.94, 1], [0.12, 1]], { mat: 11, hue: 3, ribs: 1, lit: 1, tassel: 1, top: 1 }],
    ['Flower pot', [[0.36, 0, 1], [0.36, 0.12, 1], [0.32, 0.13], [0.25, 1]], { open: 1, mat: 6, liquid: 'soil' }],
    ['Cauldron', [[0.34, 0], [0.32, 0.05], [0.42, 0.25], [0.45, 0.6], [0.32, 0.9], [0.24, 1]], { open: 1, mat: 10, liquid: 'brew', legs: 1 }],
    ['Chess pawn', [[0.001, 0], [0.1, 0.02], [0.13, 0.12], [0.1, 0.22], [0.06, 0.26, 1], [0.12, 0.3], [0.06, 0.33, 1], [0.09, 0.6], [0.17, 0.8], [0.22, 0.88], [0.24, 0.95], [0.24, 1]], { mat: 9, top: 1 }],
    ['Chess rook', [[0.17, 0, 1], [0.17, 0.12, 1], [0.13, 0.16], [0.12, 0.5], [0.18, 0.75], [0.22, 0.85], [0.26, 0.95], [0.26, 1]], { mat: 9, top: 1, crenel: 1 }],
    ['Chess bishop', [[0.001, 0], [0.03, 0.02], [0.02, 0.05], [0.09, 0.1], [0.12, 0.2], [0.07, 0.3], [0.13, 0.33], [0.06, 0.36, 1], [0.09, 0.62], [0.17, 0.82], [0.22, 0.9], [0.24, 1]], { mat: 9, top: 1 }],
    ['Chess queen', [[0.05, 0, 1], [0.15, 0.06], [0.12, 0.12], [0.07, 0.35], [0.14, 0.39], [0.07, 0.42, 1], [0.1, 0.65], [0.18, 0.84], [0.23, 0.92], [0.25, 1]], { mat: 9, top: 1, crown: 1 }],
    ['Chess king', [[0.06, 0, 1], [0.13, 0.08], [0.11, 0.14], [0.07, 0.36], [0.14, 0.4], [0.07, 0.43, 1], [0.1, 0.66], [0.18, 0.85], [0.23, 0.93], [0.25, 1]], { mat: 9, top: 1, cross: 1 }],
    ['Spinning top', [[0.02, 0], [0.03, 0.1, 1], [0.3, 0.15], [0.36, 0.25], [0.3, 0.35], [0.04, 0.9], [0.001, 1]], { hue: 3, deco: 2, top: 1 }],
    ['Hourglass', [[0.3, 0, 1], [0.3, 0.04, 1], [0.27, 0.1], [0.05, 0.45], [0.05, 0.55], [0.27, 0.9], [0.3, 0.96, 1], [0.3, 1]], { mat: 2, glass: 'clear', liquid: 'sand', frame: 1, top: 1 }],
    ['Light bulb', [[0.001, 0], [0.18, 0.04], [0.3, 0.28], [0.2, 0.54], [0.12, 0.68, 1], [0.13, 0.7], [0.12, 0.92], [0.05, 1]], { mat: 2, glass: 'clear', split: [0.69, 4], filament: 1, top: 1 }],
    ['Tiered cake', null, { tiers: [[0.42, 0.38], [0.31, 0.3], [0.2, 0.26]], hue: 4, mat: 0, top: 1 }],
    ['Birthday cake', null, { tiers: [[0.44, 0.5], [0.3, 0.36]], hue: 7, mat: 0, top: 1, candles: 5 }],
    ['Pear', [[0.001, 0], [0.04, 0.03], [0.12, 0.3], [0.24, 0.55], [0.27, 0.82], [0.17, 0.97], [0.001, 1]], { mat: 12, hue: 11, top: 1, stem: 1 }],
    ['Onion', [[0.001, 0], [0.03, 0.12], [0.24, 0.4], [0.3, 0.68], [0.16, 0.92], [0.03, 1]], { mat: 12, hue: 12, top: 1, ribs: 1, roots: 1 }],
  ];
  const TW = 'Turned ware';
  ABD_geo.addShape('turned', { l: 'Turned ware (vases, glasses, candles…)', grp: TW, tip: 'Anything turned round an axis: vases, jars, bottles, bowls, cups, teapots, goblets, glasses with wine or champagne, candles with flames, lanterns, flower pots, a cauldron, chess pieces, an hourglass, a light bulb, cakes, pears, onions. Patterns wrap round the form',
    mainPart: 'body', noLight: () => true,
    pal: { shadow: '#000000', back: '#7a5230', liquid: '#6d0f1f', body: '#1f4e9c', deco: '#f2c14e', rim: '#1f4e9c', front: '#ffb52e' },
    s: [['kind', 'Kind', 0, 0, PR.length, '0 = by the seed; ' + PR.map((p, i) => `${i + 1} ${p[0]}`).join(', '), 1],
      ['mat', 'Material', 0, 0, MATS.length, '0 = what suits the kind; ' + MATS.map((m, i) => `${i + 1} ${m[0]}`).join(', '), 1],
      ['hue', 'Colourway', 0, 0, HUES.length, '0 = by the seed; ' + HUES.map((h, i) => `${i + 1} ${h[0]}`).join(', '), 1],
      ['deco', 'Pattern', 0, 0, 6, '0 = by the seed; 1 none, 2 bands, 3 dots, 4 ribs, 5 gold rims, 6 flowers', 1],
      ['tall', 'Height', 60, 100, 140, 'Taller or shorter, in %'], ['wide', 'Width', 60, 100, 150, 'Wider or narrower, in %'], ['view', 'View from above', 6, 20, 40, 'How far you look down onto the rim and the bands'],
      ['liquid', 'Filled', 0, 0, 2, '0 = what suits the kind; 1 empty, 2 filled', 1]],
    base(o, x) { const rs = x.rs, kind = pickOf(o.kind, PR.length, rs), pr = PR[kind - 1], op = pr[2], mat = o.mat ? Math.round(o.mat) : op.mat || (rs() < 0.75 ? 1 : 1 + Math.floor(rs() * 2) * 6), M = MATS[mat - 1] || MATS[0];
      const hue = o.hue ? Math.round(o.hue) : op.hue || 1 + Math.floor(rs() * HUES.length), Hc = HUES[hue - 1] || HUES[0], deco = o.deco ? Math.round(o.deco) : op.deco || (mat === 7 ? 6 : [1, 1, 2, 3, 4, 5, 2][Math.floor(rs() * 7)]);
      const glassC = GLASS[op.glass] || (mat === 2 ? Object.values(GLASS)[Math.floor(rs() * 5)] : null), bodyC = mat === 2 ? glassC : M[2] || Hc[1], acc = mat === 7 ? '#1f4e9c' : mat === 3 || mat === 4 || mat === 5 ? dk(bodyC, 0.35) : Hc[2];
      const liq = o.liquid ? o.liquid === 2 : !!op.liquid, liqC = LIQ[op.liquid || (mat === 2 ? 'water' : 'coffee')];
      x.note('kind', pr[0], o.kind ? 'slider' : 'by the seed'); x.note('material', M[0], o.mat ? 'slider' : 'the kind'); x.note('colourway', Hc[0], o.hue ? 'slider' : 'by the seed');
      // size: the profile is in units of its height; fit it in the picture (room for a flame, a saucer, a tassel)
      const pts = pr[1] ? spline(pr[1], 10) : null, maxr = op.tiers ? Math.max(...op.tiers.map((t) => t[0])) : Math.max(...pr[1].map((p) => p[0])), wf = o.wide / 100, k = o.view / 100;
      const room = (op.flame || op.candles ? 0.22 : 0) + (op.tassel ? 0.16 : 0) + (op.saucer ? 0.08 : 0) + (op.cross || op.stem ? 0.08 : 0);
      const H = Math.max(30, Math.min(150 * o.tall / 100, 168 / (1 + room), 90 / Math.max(0.05, maxr * wf * (op.saucer ? 1.4 : 1)))), Rs = H * wf;
      const y0 = 100 - H * (1 + room) / 2 + H * ((op.flame || op.candles ? 0.22 : 0) + (op.cross || op.stem ? 0.08 : 0)) + (op.tiers ? H * 0.05 : 0);
      const S = pts ? pts.map(([r, y]) => [Math.max(0, r) * Rs, y0 + y * H]) : [];
      return { kind, op, mat, M, hue, deco, bodyC, acc, rimC: mat === 2 ? glassC : bodyC, liq, liqC, H, Rs, k, y0, y1: y0 + H, S, glassC }; },
    parts: [
      { id: 'shadow', l: 'Shadow', tip: 'A soft shadow where it stands', colourOnly: true, draw: (x) => { const g = x.geo, rb = g.op.tiers ? g.op.tiers[0][0] * g.Rs : Math.max(10, ...g.S.slice(-4).map((p) => p[0])); return contact(x, 100 + rb * 0.15, g.y1 + 1, rb * (g.op.saucer ? 1.9 : 1.35), Math.max(3, rb * g.k * 1.3 + 3)); } },
      { id: 'back', l: 'Handles, spout, saucer, legs', tip: 'What sits behind or under the body: handles, a spout, a saucer, legs, the hourglass frame', draw: (x, c) => back(x, x.geo) },
      { id: 'liquid', l: 'Inside (wine, water…)', tip: 'What is inside a glass (the level and the bubbles)', draw: (x) => liquidIn(x, x.geo) },
      { id: 'body', l: 'Body', tip: 'The turned body', draw: (x, c) => body(x, x.geo, x.userCol('body') ? c : x.geo.bodyC) },
      { id: 'deco', l: 'Pattern', tip: 'Bands, dots, ribs, gold rims or flowers, wrapped round the form', draw: (x, c) => decoOf(x, x.geo, x.userCol('deco') ? c : x.geo.acc) },
      { id: 'rim', l: 'Rim and top', tip: 'The open rim seen from above (with what is inside), a lid, a crown, a cross', draw: (x) => rimOf(x, x.geo) },
      { id: 'front', l: 'Flame, glow, tassel', tip: 'Candle flames, a lantern’s glow and tassel, a stem and leaf, glints', draw: (x) => front(x, x.geo) },
    ] });

  // ---- geometry helpers on the sampled profile
  const rAt = (g, y) => { const S = g.S; if (!S.length) return 0; if (y <= S[0][1]) return S[0][0]; for (let i = 1; i < S.length; i++) if (S[i][1] >= y) { const a = S[i - 1], b = S[i], t = (y - a[1]) / Math.max(1e-6, b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } return S[S.length - 1][0]; };
  function outline(S, k, cx = 100) { if (S.length < 2) return ''; const t = S[0], b = S[S.length - 1];
    let d = t[0] > 0.4 ? `M${P(cx - t[0], t[1])}A${r2(t[0])} ${r2(Math.max(0.2, t[0] * k))} 0 0 1 ${P(cx + t[0], t[1])}` : `M${P(cx, t[1])}`;
    S.forEach((p) => { d += `L${P(cx + p[0], p[1])}`; });
    d += b[0] > 0.4 ? `A${r2(b[0])} ${r2(Math.max(0.2, b[0] * k))} 0 0 1 ${P(cx - b[0], b[1])}` : `L${P(cx, b[1])}`;
    for (let i = S.length - 1; i >= 0; i--) d += `L${P(cx - S[i][0], S[i][1])}`; return d + 'Z'; }
  const band = (g, ya, yb) => { const a = rAt(g, ya), b = rAt(g, yb); return `M${P(100 - a, ya)}A${r2(Math.max(0.2, a))} ${r2(Math.max(0.2, a * g.k))} 0 0 0 ${P(100 + a, ya)}L${P(100 + b, yb)}A${r2(Math.max(0.2, b))} ${r2(Math.max(0.2, b * g.k))} 0 0 1 ${P(100 - b, yb)}Z`; };
  const merid = (g, th, ya = g.y0, yb = g.y1, n = 30) => { let d = ''; for (let i = 0; i <= n; i++) { const y = ya + (yb - ya) * i / n, r = rAt(g, y); d += (i ? 'L' : 'M') + P(100 + r * Math.cos(th), y + r * g.k * Math.sin(th)); } return d; };
  const cylinder = (r, ya, yb, k) => `M${P(100 - r, ya)}A${r2(r)} ${r2(r * k)} 0 0 1 ${P(100 + r, ya)}L${P(100 + r, yb)}A${r2(r)} ${r2(r * k)} 0 0 1 ${P(100 - r, yb)}Z`;
  const kindOf = (g) => (g.mat === 2 ? 'glass' : g.M[1]);

  function body(x, g, c) {
    if (g.op.tiers) { let s = '', yb = g.y1; const icing = lt(c, 0.55);
      g.op.tiers.forEach(([r, h], i) => { const R = r * g.Rs, ya = yb - h * g.H, d = cylinder(R, ya, yb, g.k); s += fill(x, d, c, 'cylsoft') + cylShade(x, d, 0.45) + fill(x, ell(100, ya, R, R * g.k), icing, 'vert');
        // icing drips over the top edge
        let dr = `M${P(100 - R, ya)}`; const n = 9; for (let j = 0; j <= n; j++) { const th = Math.PI - j * Math.PI / n, px = 100 + R * Math.cos(th), py = ya + R * g.k * Math.sin(th), dl = (0.05 + 0.06 * K.hash(i, j)) * g.H; dr += `L${P(px, py)}`; if (j < n) { const th2 = th - Math.PI / n / 2; dr += `Q${P(100 + R * Math.cos(th2), ya + R * g.k * Math.sin(th2) + dl * 2)} ${P(100 + R * Math.cos(th - Math.PI / n), ya + R * g.k * Math.sin(th - Math.PI / n))}`; } }
        s += fill(x, dr + 'Z', icing, 'flat'); yb = ya; });
      return s; }
    const d = outline(g.S, g.k), kd = kindOf(g);
    if (g.op.split) { const [sy, m2] = g.op.split, ys = g.y0 + sy * g.H, M2 = MATS[m2 - 1], top = `M0 -10H200V${r2(ys)}H0Z`, bot = `M0 ${r2(ys)}H200V210H0Z`;
      return clip(x, top, fill(x, d, c, kd)) + clip(x, bot, fill(x, d, M2[2], M2[1]) + (g.op.filament ? '' : '') + screw(x, g, ys)); }
    let s = fill(x, d, c, kd, g.mat === 2 && x.mode === 'colour' && !K.rich(x) ? ' fill-opacity=".4"' : '');
    if (g.mat === 8 && K.rich(x)) s += clip(x, d, `<rect x="0" y="${r2(g.y0)}" width="200" height="${r2(g.H * 0.2)}" fill="#fff" fill-opacity=".18"/>`);   // wax: lighter, translucent near the flame
    if (g.mat === 9 && x.mode === 'colour') { let w = ''; for (let i = 0; i < 7; i++) w += merid(g, 0.5 + i * 0.32 + K.hash(i, 3) * 0.1); s += clip(x, d, `<path d="${w}" fill="none" stroke="${dk(c, 0.35)}" stroke-opacity=".35" stroke-width=".6"/>`); }   // wood grain
    return s; }
  function screw(x, g, ys) { let s = ''; const n = 5, yb = g.y0 + 0.92 * g.H; for (let i = 0; i < n; i++) { const y = ys + (yb - ys) * (i + 0.5) / n, r = rAt(g, y); s += x.L(`M${P(100 - r, y)}A${r2(r)} ${r2(r * g.k)} 0 0 0 ${P(100 + r, y)}`, '#6b7078', 0.7); } return s; }
  function decoOf(x, g, a) { if (g.op.tiers) { if (g.deco === 1) return ''; let s = '', yb = g.y1; g.op.tiers.forEach(([r, h], i) => { const R = r * g.Rs, ya = yb - h * g.H, ym = (ya + yb) / 2 + R * g.k * 0.6;
          for (let j = 1; j < 10; j++) { const th = j * Math.PI / 10, px = 100 + R * Math.cos(th), py = ym + R * g.k * Math.sin(th) * 0.6; s += x.F(ell(px, py, 2.2 * Math.max(0.3, Math.sin(th)), 2.2), ['#e63946', '#f4a261', '#2a9d8f', '#a06cd5', '#ffd166'][j % 5]); } yb = ya; }); return s; }
    if (!g.S.length || g.deco === 1) return ''; const d = outline(g.S, g.k), Y = (t) => g.y0 + t * g.H, mx = Math.max(...g.S.map((p) => p[0])); let s = '';
    if (g.deco === 2) { s = [0.18, 0.24, 0.72, 0.78].map((t, i) => (i % 2 ? '' : fill(x, band(g, Y(t), Y(t + 0.035 + (i ? 0 : 0.02))), a, 'flat'))).join(''); }
    else if (g.deco === 3) { [0.38, 0.58].forEach((t, j) => { const y = Y(t), r = rAt(g, y), n = 9; for (let i = 0; i < n; i++) { const th = (i + 0.5 + j * 0.5) * Math.PI / n, sz = Math.max(1, mx * 0.06); s += x.F(ell(100 + r * Math.cos(th), y + r * g.k * Math.sin(th), sz * Math.max(0.25, Math.sin(th)), sz), a); } }); }
    else if (g.deco === 4) { let w = ''; for (let i = 1; i < 12; i++) w += merid(g, i * Math.PI / 12); s = x.L(w, a, Math.max(0.6, mx * 0.025)); }
    else if (g.deco === 5) { const gold = '#d4a017'; s = fill(x, band(g, Y(0.005), Y(0.035)), gold, 'flat') + fill(x, band(g, Y(0.955), Y(0.99)), gold, 'flat') + x.L(`M${P(100 - rAt(g, Y(0.5)), Y(0.5))}A${r2(rAt(g, Y(0.5)))} ${r2(rAt(g, Y(0.5)) * g.k)} 0 0 0 ${P(100 + rAt(g, Y(0.5)), Y(0.5))}`, gold, 0.9); }
    else if (g.deco === 6) { const y = Y(0.5), r = rAt(g, y); [Math.PI * 0.5, Math.PI * 0.22, Math.PI * 0.78].forEach((th, i) => { const px = 100 + r * Math.cos(th), py = y + r * g.k * Math.sin(th), sz = mx * (i ? 0.13 : 0.2), sq = Math.max(0.3, Math.sin(th));
        for (let p = 0; p < 6; p++) { const an = p * Math.PI / 3; s += x.F(ell(px + Math.cos(an) * sz * 0.55 * sq, py + Math.sin(an) * sz * 0.55, sz * 0.38 * sq, sz * 0.38), a); } s += x.F(ell(px, py, sz * 0.22 * sq, sz * 0.22), lt(a, 0.5));
        s += x.L(`M${P(px - sz * 1.1 * sq, py + sz * 0.9)}Q${P(px, py + sz * 1.6)} ${P(px + sz * 1.1 * sq, py + sz * 0.9)}`, a, Math.max(0.6, sz * 0.08)); }); }
    return clip(x, d, s) + (g.mat === 2 ? '' : cylShade(x, d, g.M[1] === 'metal' ? 0.4 : 0.85)) + (K.rich(x) && g.M[3] && g.mat !== 2 ? clip(x, d, `<path d="${merid(g, Math.PI * 0.72, g.y0 + g.H * 0.06, g.y1 - g.H * 0.08)}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="${r2(Math.max(1, mx * 0.05))}" stroke-linecap="round"/>`) : '');
  }
  function liquidIn(x, g) { if (!g.liq || g.mat !== 2 || !g.S.length) return ''; const S = g.S, rmax = Math.max(...S.map((p) => p[0])), wi = S.findIndex((p) => p[0] === rmax);
    let ye = g.y1; for (let i = wi; i < S.length; i++) if (S[i][0] < rmax * 0.35) { ye = S[i][1]; break; }
    const sand = g.op.liquid === 'sand', yl = sand ? g.y0 + g.H * 0.68 : S[0][1] + (ye - S[0][1]) * (g.op.liquid === 'champagne' ? 0.12 : 0.38), inner = S.filter((p) => p[1] >= yl && p[1] <= ye).map((p) => [p[0] * 0.9, p[1]]);
    if (inner.length < 2) return ''; inner.unshift([rAt(g, yl) * 0.9, yl]); const d = outline(inner, g.k), c = g.liqC, top = ell(100, yl, inner[0][0], inner[0][0] * g.k);
    let s = fill(x, d, c, 'cylsoft', K.colour(x) ? ' fill-opacity=".9"' : '') + fill(x, top, lt(c, 0.25), 'flat');
    if (sand) { const yt = g.y0 + g.H * 0.3, r = rAt(g, yt) * 0.85; s += fill(x, `M${P(100 - r, yt)}A${r2(r)} ${r2(r * g.k)} 0 0 0 ${P(100 + r, yt)}L100 ${r2(g.y0 + g.H * 0.46)}Z`, c, 'flat') + x.L(`M100 ${r2(g.y0 + g.H * 0.46)}V${r2(yl)}`, c, Math.max(0.6, g.H * 0.008)); }
    if (g.op.liquid === 'champagne' && K.colour(x)) for (let i = 0; i < 14; i++) { const by = yl + (ye - yl) * K.hash(i, 1), br = rAt(g, by) * 0.7 * (K.hash(i, 2) * 2 - 1); s += `<circle cx="${r2(100 + br)}" cy="${r2(by)}" r="${r2(0.5 + K.hash(i, 3))}" fill="#fff" fill-opacity=".8"/>`; }
    return s; }
  function rimOf(x, g) { let s = ''; if (g.op.tiers) { if (g.op.candles) { const R = g.op.tiers[g.op.tiers.length - 1][0] * g.Rs, yt = g.y1 - g.op.tiers.reduce((a, t) => a + t[1], 0) * g.H, n = g.op.candles;
        for (let i = 0; i < n; i++) { const th = Math.PI * (0.15 + 0.7 * i / (n - 1)), px = 100 + R * 0.7 * Math.cos(th), py = yt + R * 0.7 * g.k * Math.sin(th), h = g.H * 0.16, w = g.H * 0.022, col = ['#e63946', '#2a9d8f', '#ffd166', '#a06cd5', '#4cc9f0'][i % 5];
          s += fill(x, `M${P(px - w, py)}V${r2(py - h)}H${r2(px + w)}V${r2(py)}Z`, col, 'cyl') + flame(x, px, py - h, g.H * 0.55); } } return s; }
    if (!g.S.length) return ''; const t = g.S[0], r = t[0], y = t[1], c = g.rimC;
    if (g.op.open && r > 1) { const inner = r * (g.mat === 2 ? 0.92 : 0.86), inC = g.liq && g.mat !== 2 ? g.liqC : g.mat === 2 ? lt(g.glassC, 0.4) : dk(c, 0.55);
      s += fill(x, ell(100, y, r, r * g.k), g.mat === 2 ? lt(c, 0.3) : lt(c, 0.18), 'flat', g.mat === 2 && K.colour(x) ? ' fill-opacity=".5"' : '');
      s += fill(x, ell(100, y + r * g.k * 0.06, inner, inner * g.k), inC, g.liq && g.mat !== 2 ? 'flat' : 'vert', g.mat === 2 && K.colour(x) ? ' fill-opacity=".45"' : '');
      if (g.liq && g.mat !== 2 && g.op.liquid === 'soil' && x.mode === 'colour') for (let i = 0; i < 6; i++) s += `<circle cx="${r2(100 + inner * (K.hash(i, 5) * 1.6 - 0.8))}" cy="${r2(y + inner * g.k * (K.hash(i, 6) - 0.5))}" r="${r2(1 + K.hash(i, 7) * 1.5)}" fill="${dk(inC, 0.3)}"/>`;
      if (g.op.legs === 1 && g.liq && K.colour(x)) for (let i = 0; i < 5; i++) s += `<circle cx="${r2(100 + inner * (K.hash(i, 8) * 1.2 - 0.6))}" cy="${r2(y - 2 - K.hash(i, 9) * 4)}" r="${r2(1.5 + K.hash(i, 10) * 3)}" fill="${lt(g.liqC, 0.3)}" fill-opacity=".8" stroke="${dk(g.liqC, 0.3)}" stroke-width=".5"/>`;   // a bubbling brew
    } else if (r > 1 && g.op.top) s += fill(x, ell(100, y, r, r * g.k), lt(g.mat === 2 ? g.glassC : g.bodyC, g.mat === 2 ? 0.3 : 0.15), g.mat === 2 ? 'flat' : 'vert');
    if (g.op.crenel && r > 1) for (let i = 0; i < 4; i++) { const th = Math.PI * (0.2 + i * 0.2), px = 100 + r * 0.82 * Math.cos(th), py = y + r * g.k * 0.82 * Math.sin(th); s += x.F(ell(px, py, r * 0.12 * Math.max(0.35, Math.sin(th)), r * 0.12 * g.k + 1.2), dk(g.bodyC, 0.45)); }
    if (g.op.crown) { const n = 7; for (let i = 0; i < n; i++) { const th = Math.PI * (0.08 + 0.84 * i / (n - 1)), px = 100 + r * Math.cos(th), py = y + r * g.k * Math.sin(th); s += fill(x, ell(px, py - g.H * 0.03, g.H * 0.022, g.H * 0.022), g.bodyC, 'sphere'); } }
    if (g.op.cross) { const w = g.H * 0.03, h = g.H * 0.09, cy = y - h * 0.6; s += fill(x, `M${P(100 - w / 2, y)}V${r2(cy - h * 0.5)}H${r2(100 + w / 2)}V${r2(y)}Z`, g.bodyC, 'cyl') + fill(x, `M${P(100 - w * 1.6, cy - w / 2 - h * 0.2)}H${r2(100 + w * 1.6)}V${r2(cy + w / 2 - h * 0.2)}H${r2(100 - w * 1.6)}Z`, g.bodyC, 'vert'); }
    return s; }
  function flame(x, px, py, H) { const f = H * 0.2, w = H * 0.05; let s = x.L(`M${P(px, py)}V${r2(py - f * 0.18)}`, '#2b2118', Math.max(0.6, H * 0.008));
    const d = `M${P(px, py - f)}C${P(px + w, py - f * 0.55)} ${P(px + w * 1.15, py - f * 0.18)} ${P(px, py - f * 0.1)}C${P(px - w * 1.15, py - f * 0.18)} ${P(px - w, py - f * 0.55)} ${P(px, py - f)}Z`;
    if (!K.colour(x)) return s + x.F(d, '#ffb52e');
    const g = K.rad(x, [[0, '#ffffff'], [0.35, '#fff3a0'], [0.75, '#ffb52e'], [1, '#e8590c', 0.9]], 0.5, 0.7, 0.6);
    return glow(x, px, py - f * 0.45, f * 1.4, '#ffd35a', 0.55) + s + K.defs(g) + `<path d="${d}" fill="url(#${g.id})"/>` + `<path d="${d}" fill="#3b82f6" fill-opacity=".35" transform="translate(${r2(px * 0.55)} ${r2((py - f * 0.1) * 0.55)}) scale(.45)"/>`; }
  function back(x, g) { let s = ''; const op = g.op, H = g.H, c = g.bodyC, Y = (t) => g.y0 + t * H;
    if (op.saucer) { const rs = Math.max(...g.S.map((p) => p[0])) * 1.45, y = g.y1; s += fill(x, ell(100, y, rs, rs * g.k * 1.1), dk(c, 0.08), 'vert') + fill(x, ell(100, y - 1, rs * 0.55, rs * 0.55 * g.k), lt(c, 0.15), 'flat'); }
    if (op.legs) for (const sx of [-0.62, 0, 0.62]) { const rb = rAt(g, Y(0.85)), px = 100 + rb * sx; s += fill(x, `M${P(px - H * 0.04, Y(0.85))}L${P(px - H * 0.025 + sx * 4, g.y1 + H * 0.06)}H${r2(px + H * 0.025 + sx * 4)}L${P(px + H * 0.04, Y(0.85))}Z`, c, 'cyl'); }
    if (op.frame) { const R = Math.max(...g.S.map((p) => p[0])) * 1.12, wd = '#8a5a2b', ph = H * 0.05; s += fill(x, cylinder(R, g.y0 - ph * 0.5, g.y0 + ph * 0.5, g.k), wd, 'cyl') + fill(x, cylinder(R, g.y1 - ph, g.y1, g.k), wd, 'cyl') + x.L(`M${P(100 + R * 0.86, g.y0)}V${r2(g.y1 - ph)}`, dk(wd, 0.2), H * 0.025); }
    if (op.handle === 'mug' || op.handle === 'cup' || op.handle === 'tea') { const a = Y(op.handle === 'cup' ? 0.12 : 0.22), b = Y(op.handle === 'cup' ? 0.55 : 0.72), ra = rAt(g, a), rb = rAt(g, b), hw = H * (op.handle === 'cup' ? 0.18 : op.handle === 'tea' ? 0.26 : 0.24);
      s += tube(x, `M${P(100 + ra - 2, a)}C${P(100 + ra + hw, a - hw * 0.25)} ${P(100 + rb + hw * 1.05, b + hw * 0.1)} ${P(100 + rb - 2, b)}`, c, H * (op.handle === 'cup' ? 0.045 : 0.07)); }
    if (op.handle === 'amph') for (const sg of [-1, 1]) { const a = Y(0.1), b = Y(0.36), ra = rAt(g, a), rb = rAt(g, b); s += tube(x, `M${P(100 + sg * (ra - 1), a)}C${P(100 + sg * (ra + H * 0.18), a - H * 0.02)} ${P(100 + sg * (rb + H * 0.1), b - H * 0.12)} ${P(100 + sg * (rb - 2), b)}`, c, H * 0.035); }
    if (op.spout) { const by = Y(0.6), bx = 100 - rAt(g, by) + 4, tx = bx - H * 0.4, ty = Y(0.22), N = 12, L = [], R = [];
      for (let i = 0; i <= N; i++) { const t = i / N, px = (1 - t) * (1 - t) * bx + 2 * (1 - t) * t * (bx - H * 0.3) + t * t * tx, py = (1 - t) * (1 - t) * by + 2 * (1 - t) * t * by + t * t * ty, dx = -2 * (1 - t) * (bx - (bx - H * 0.3)) + 2 * t * (tx - (bx - H * 0.3)), dy = 2 * (1 - t) * (by - by) * -1 + 2 * t * (ty - by), l = Math.hypot(dx, dy) || 1, w = H * (0.07 - 0.045 * t);
        L.push([px - dy / l * w, py + dx / l * w]); R.push([px + dy / l * w, py - dx / l * w]); }
      s += fill(x, K.poly([...L, ...R.reverse()], true), c, 'cyl'); }
    return s; }
  function front(x, g) { let s = ''; const op = g.op, H = g.H, Y = (t) => g.y0 + t * H;
    if (op.flame && g.S.length) s += flame(x, 100, g.S[0][1] - (g.S[0][0] * g.k) * 0.2, H);
    if (op.lit && K.colour(x)) { const d = outline(g.S, g.k); s += clip(x, d, glow(x, 100, Y(0.5), H * 0.42, '#ffd35a', 0.6)); }
    if (op.ribs && g.S.length) { let w = ''; for (let i = 1; i < 10; i++) w += merid(g, i * Math.PI / 10, Y(0.06), Y(0.94)); s += x.L(w, dk(g.bodyC, 0.4), Math.max(0.5, H * 0.006)); }
    if (op.tassel) { const yb = g.y1, n = 9; let d = `M100 ${r2(yb)}V${r2(yb + H * 0.04)}`; for (let i = 0; i < n; i++) d += `M${P(100 - H * 0.03 + i * H * 0.0075, yb + H * 0.04)}L${P(100 - H * 0.04 + i * H * 0.01, yb + H * 0.15)}`; s += x.L(d, op.hue === 3 ? '#d4a017' : '#b3261e', Math.max(0.6, H * 0.008)) + x.L(`M100 ${r2(g.y0)}V${r2(g.y0 - H * 0.06)}`, '#2b2118', Math.max(0.6, H * 0.006)); }
    if (op.stem) { const y = g.y0; s += tube(x, `M100 ${r2(y + 2)}Q${P(101, y - H * 0.05)} ${P(104, y - H * 0.08)}`, '#5b3b1e', Math.max(1.2, H * 0.025)) + fill(x, `M${P(103, y - H * 0.05)}C${P(112, y - H * 0.12)} ${P(124, y - H * 0.1)} ${P(130, y - H * 0.05)}C${P(122, y - H * 0.01)} ${P(110, y - H * 0.01)} ${P(103, y - H * 0.05)}Z`, '#4f8a3a', 'vert'); }
    if (op.roots) { let d = ''; for (let i = 0; i < 7; i++) d += `M${P(100 + (i - 3) * H * 0.012, g.y1 - 1)}q${r2((i - 3) * H * 0.01)} ${r2(H * 0.05)} ${r2((i - 3) * H * 0.02)} ${r2(H * 0.07)}`; s += x.L(d, '#c9b48a', Math.max(0.5, H * 0.006)); }
    if (op.filament && K.colour(x)) { const y = Y(0.3); s += x.L(`M${P(96, Y(0.66))}L${P(95, y)}l2 -3l2 3l2 -3l2 3L${P(104, Y(0.66))}`, '#ffb52e', 0.9) + glow(x, 100, y, H * 0.3, '#ffe680', 0.55); }
    if (K.rich(x) && (g.mat === 2 || g.M[1] === 'metal') && g.S.length) s += glint(x, 100 - Math.max(...g.S.map((p) => p[0])) * 0.45, Y(0.3), H * 0.035);
    return s; }
  window.ABD_turned = { PR, MATS, HUES };
})();

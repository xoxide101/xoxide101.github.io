/* ABDCraft shape plugin: GEMS & JEWELS. Cut stones seen from the top or the side, each facet its own shade so the
   stone sparkles (brilliant round, princess square, emerald step cut, oval, pear, marquise, heart, cushion, trillion,
   baguette, cabochon, raw crystal cluster, the classic side-view diamond), in twelve stones; and jewellery made from
   them: a solitaire ring, a pendant on a chain, stud earrings, a tiara, a crown, a brooch, a pearl necklace. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape || !window.ABD_obj) return;
  const { r2, P } = ABD_geo.lib;
  const K = window.ABD_obj, { mix, lt, dk, rich, fill, clip, contact, glow, glint, tube, ell, pickOf, hash, poly } = K;
  const STONES = [['diamond', '#dfefff'], ['ruby', '#c0122a'], ['sapphire', '#1f45b5'], ['emerald', '#0f8a4a'], ['amethyst', '#8a3fc4'], ['topaz', '#f2a52e'], ['aquamarine', '#5fd0e0'], ['peridot', '#9acd32'],
    ['garnet', '#7a1020'], ['citrine', '#f5c518'], ['pink sapphire', '#f26aa5'], ['onyx', '#1c1c22']];
  const CUTS = ['Brilliant round', 'Princess (square)', 'Emerald (step cut)', 'Oval', 'Pear', 'Marquise', 'Heart', 'Cushion', 'Trillion', 'Baguette', 'Cabochon', 'Crystal cluster', 'Diamond from the side',
    'Solitaire ring', 'Pendant on a chain', 'Stud earrings', 'Tiara', 'Crown', 'Brooch', 'Pearl necklace'];
  const METALS = [['gold', '#d4a017'], ['white gold', '#d9dde3'], ['rose gold', '#d98f7a'], ['silver', '#b9bec7']];
  ABD_geo.addShape('gem', { l: 'Gems & jewels', grp: 'Gems & jewels', tip: 'Cut stones that sparkle (13 cuts in 12 stones) and jewellery made from them: rings, pendants, earrings, a tiara, a crown, a brooch, a pearl necklace',
    mainPart: 'stone', noLight: () => true,
    pal: { shadow: '#000000', metal: '#d4a017', stone: '#c0122a', facets: '#ffffff', sparkle: '#ffffff' },
    s: [['cut', 'Cut or piece', 0, 0, CUTS.length, '0 = by the seed; ' + CUTS.map((c, i) => `${i + 1} ${c}`).join(', '), 1],
      ['stone', 'Stone', 0, 0, STONES.length, '0 = by the seed; ' + STONES.map((c, i) => `${i + 1} ${c[0]}`).join(', '), 1],
      ['metal', 'Metal', 0, 0, METALS.length, '0 = by the seed; ' + METALS.map((c, i) => `${i + 1} ${c[0]}`).join(', '), 1],
      ['size', 'Size', 50, 80, 95, 'How big, in % of the picture'], ['spark', 'Sparkle', 0, 60, 100, 'Glints and the fire in the stone'], ['turn', 'Turn', -45, 0, 45, 'Turn it a little']],
    base(o, x) { const rs = x.rs, cut = pickOf(o.cut, CUTS.length, rs), st = pickOf(o.stone, STONES.length, rs), me = pickOf(o.metal, METALS.length, rs);
      x.note('cut', CUTS[cut - 1], o.cut ? 'slider' : 'by the seed'); x.note('stone', STONES[st - 1][0], o.stone ? 'slider' : 'by the seed');
      return { cut, st, sc: STONES[st - 1][1], mc: METALS[me - 1][1], S: 148 * o.size / 100, spark: o.spark / 100, turn: o.turn }; },
    wrap: (o, b, x) => (x.geo.turn ? `<g transform="rotate(${r2(x.geo.turn)} 100 100)">${b}</g>` : b),
    parts: [
      { id: 'shadow', l: 'Shadow', tip: 'A soft shadow', colourOnly: true, draw: (x) => { const g = x.geo; return g.cut >= 14 ? '' : contact(x, 104, 100 + g.S * 0.62, g.S * 0.55, g.S * 0.08, 0.3); } },
      { id: 'metal', l: 'Metal (band, chain, setting)', tip: 'The ring band, chain, prongs and settings', draw: (x, c) => metal(x, x.geo, x.userCol('metal') ? c : x.geo.mc) },
      { id: 'stone', l: 'Stones', tip: 'The cut stones, each facet shaded', draw: (x, c) => stones(x, x.geo, x.userCol('stone') ? c : x.geo.sc) },
      { id: 'sparkle', l: 'Sparkle', tip: 'Glints and stars of light', colourOnly: true, draw: (x) => sparkle(x, x.geo) },
    ] });
  // facet shading: a facet's normal angle (where it faces) sets how much light it catches; the colour runs from deep to bright
  const shadeOf = (c, a, k, x) => { if (x.mode !== 'colour') return x.mode === 'bw' ? '#ffffff' : null; const l = 0.5 + 0.5 * Math.cos(a - (-2.3)) * k; return l > 0.5 ? lt(c, (l - 0.5) * 1.3) : dk(c, (0.5 - l) * 1.1); };
  // a faceted top view of any outline: ring of points (outline), table (inner), crown facets between, and star facets
  function faceted(x, cx, cy, outline, tableF, c, edge) { let s = ''; const n = outline.length, T = outline.map(([px, py]) => [cx + (px - cx) * tableF, cy + (py - cy) * tableF]);
    const pen = x.mode === 'colour' ? ` stroke="${lt(c, 0.5)}" stroke-width=".35" stroke-opacity=".7"` : '';
    s += x.F(poly(outline, true), x.mode === 'colour' ? dk(c, 0.25) : '#fff');
    for (let i = 0; i < n; i++) { const a = outline[i], b = outline[(i + 1) % n], ta = T[i], tb = T[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ang = Math.atan2(m[1] - cy, m[0] - cx);
      const col1 = shadeOf(c, ang, 1, x), col2 = shadeOf(c, ang + 0.6, 0.8, x);
      s += x.mode === 'colour' ? `<path d="${poly([a, m, ta], true)}" fill="${col1}"${pen}/><path d="${poly([m, b, tb, ta], true)}" fill="${col2}"${pen}/>` : x.L(poly([a, b, tb, ta], true), null, 0.5); }
    const tc = x.mode === 'colour' ? lt(c, 0.28) : '#fff'; s += x.mode === 'colour' ? `<path d="${poly(T, true)}" fill="${tc}"${pen}/>` : x.L(poly(T, true), null, 0.6);
    if (rich(x)) { const gr = K.radU(x, [[0, '#ffffff', 0.55], [1, '#ffffff', 0]], cx - (outline[0][0] - cx) * 0.2, cy - Math.abs(outline[0][0] - cx) * 0.3, Math.abs(outline[0][0] - cx) * 0.9); s += K.defs(gr) + `<path d="${poly(T, true)}" fill="url(#${gr.id})"/>`; }
    if (x.mode === 'colour' && edge !== false) s += `<path d="${poly(outline, true)}" fill="none" stroke="${dk(c, 0.55)}" stroke-width=".8"/>`;
    return s; }
  const ring = (cx, cy, rx, ry, n, rot = -Math.PI / 2, f) => { const L = []; for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n; L.push(f ? f(a) : [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return L; };
  function cutShape(x, cut, cx, cy, R, c) {
    switch (cut) {
      case 1: return faceted(x, cx, cy, ring(cx, cy, R, R, 16), 0.55, c);
      case 2: return faceted(x, cx, cy, ring(cx, cy, R, R, 4, -Math.PI / 4).flatMap((p, i, A) => { const q = A[(i + 1) % 4]; return [p, [(p[0] * 2 + q[0]) / 3, (p[1] * 2 + q[1]) / 3], [(p[0] + q[0] * 2) / 3, (p[1] + q[1] * 2) / 3]]; }), 0.5, c);
      case 3: { let s = '', w = R * 0.75, h = R; for (let i = 0; i < 4; i++) { const f = 1 - i * 0.18, ww = w * f, hh = h * f, cc = R * 0.22 * f, L = [[cx - ww + cc, cy - hh], [cx + ww - cc, cy - hh], [cx + ww, cy - hh + cc], [cx + ww, cy + hh - cc], [cx + ww - cc, cy + hh], [cx - ww + cc, cy + hh], [cx - ww, cy + hh - cc], [cx - ww, cy - hh + cc]]; s += x.F(poly(L, true), x.mode === 'colour' ? (i % 2 ? lt(c, 0.12 + i * 0.08) : dk(c, 0.15 - i * 0.04)) : '#fff'); }
        if (rich(x)) s += `<path d="M${P(cx - w * 0.6, cy - h * 0.7)}L${P(cx - w * 0.1, cy - h * 0.7)}L${P(cx - w * 0.6, cy + h * 0.2)}Z" fill="#fff" fill-opacity=".35"/>`; return s; }
      case 4: return faceted(x, cx, cy, ring(cx, cy, R * 0.72, R, 16), 0.55, c);
      case 5: return faceted(x, cx, cy, ring(cx, cy, R, R, 18, -Math.PI / 2, (a) => { const t = (a + Math.PI / 2) / (2 * Math.PI), y = -Math.cos(t * 2 * Math.PI), w = Math.sin(t * 2 * Math.PI) * (y < 0 ? 0.72 * (1 + y) ** 0.8 * 1.2 : 0.72); return [cx + w * R * 0.9, cy + y * R]; }), 0.5, c);
      case 6: return faceted(x, cx, cy, ring(cx, cy, R, R, 18, -Math.PI / 2, (a) => [cx + R * 0.45 * Math.cos(a) * Math.abs(Math.cos(a)) ** -0.1, cy + R * Math.sin(a) * 1.0]).map(([px, py]) => [cx + (px - cx) * (1 - Math.abs((py - cy) / R) ** 2 * 0.0), py]), 0.5, c);
      case 7: return faceted(x, cx, cy, ring(cx, cy, R, R, 24, -Math.PI / 2, (a) => { const t = a + Math.PI / 2, X = 16 * Math.sin(t) ** 3, Y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); return [cx + X / 17 * R, cy + Y / 17 * R + R * 0.1]; }), 0.5, c);
      case 8: return faceted(x, cx, cy, ring(cx, cy, R, R, 16, -Math.PI / 2, (a) => { const k = 1 / (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3) ** (1 / 3); return [cx + R * k * Math.cos(a) * 0.95, cy + R * k * Math.sin(a) * 0.95]; }), 0.5, c);
      case 9: return faceted(x, cx, cy, ring(cx, cy, R, R, 3).flatMap((p, i, A) => { const q = A[(i + 1) % 3], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], o = [cx + (m[0] - cx) * 1.18, cy + (m[1] - cy) * 1.18]; return [p, o]; }), 0.5, c);
      case 10: { let s = '', w = R * 0.42, h = R; for (let i = 0; i < 3; i++) { const f = 1 - i * 0.22; s += x.F(`M${P(cx - w * f, cy - h * f)}H${r2(cx + w * f)}V${r2(cy + h * f)}H${r2(cx - w * f)}Z`, x.mode === 'colour' ? (i % 2 ? lt(c, 0.2) : dk(c, 0.15 - i * 0.1)) : '#fff'); } return s; }
      case 11: { const d = ell(cx, cy, R * 0.8, R); let s = fill(x, d, c, 'dome'); if (rich(x)) s += `<ellipse cx="${r2(cx - R * 0.25)}" cy="${r2(cy - R * 0.45)}" rx="${r2(R * 0.28)}" ry="${r2(R * 0.16)}" fill="#fff" fill-opacity=".6" transform="rotate(-30 ${r2(cx - R * 0.25)} ${r2(cy - R * 0.45)})"/>`; return s; }
      case 12: { let s = ''; const C = [[0, 0.1, 0.34, -6], [-0.42, 0.25, 0.26, -28], [0.4, 0.22, 0.28, 24], [-0.2, 0.42, 0.2, -50], [0.22, 0.45, 0.18, 46]];
        s += fill(x, `M${P(cx - R, cy + R * 0.75)}Q${P(cx, cy + R * 0.4)} ${P(cx + R, cy + R * 0.75)}L${P(cx + R * 0.8, cy + R)}H${r2(cx - R * 0.8)}Z`, '#8a7f74', 'vert');
        C.sort((a, b) => a[2] - b[2]).forEach(([dx, dy, w, ang]) => { const L = R * w * 3.2, W = R * w, px = cx + dx * R, py = cy + dy * R + R * 0.35; const pts = [[0, -L], [W * 0.5, -L * 0.82], [W * 0.5, 0], [-W * 0.5, 0], [-W * 0.5, -L * 0.82]];
          const rot = (p) => { const a = ang * Math.PI / 180; return [px + p[0] * Math.cos(a) - p[1] * Math.sin(a), py + p[0] * Math.sin(a) + p[1] * Math.cos(a)]; };
          const A = pts.map(rot); s += x.F(poly([A[0], A[1], A[2], [((A[2][0] + A[3][0]) / 2), ((A[2][1] + A[3][1]) / 2)], rot([0, -L * 0.82])], true), x.mode === 'colour' ? lt(c, 0.3) : '#fff') + x.F(poly([A[0], rot([0, -L * 0.82]), [((A[2][0] + A[3][0]) / 2), ((A[2][1] + A[3][1]) / 2)], A[3], A[4]], true), x.mode === 'colour' ? dk(c, 0.15) : '#fff'); });
        return s; }
      case 13: { const top = cy - R * 0.45, gird = cy - R * 0.15, tip = cy + R * 0.95, w = R, tw = R * 0.55; let s = '';
        const L = [[cx - tw, top], [cx + tw, top], [cx + w, gird], [cx, tip], [cx - w, gird]]; s += x.F(poly(L, true), x.mode === 'colour' ? c : '#fff');
        const fac = [[[cx - tw, top], [cx - tw * 0.3, top], [cx - w * 0.55, gird]], [[cx - tw * 0.3, top], [cx + tw * 0.3, top], [cx, gird]], [[cx + tw * 0.3, top], [cx + tw, top], [cx + w * 0.55, gird]], [[cx - tw, top], [cx - w * 0.55, gird], [cx - w, gird]], [[cx + tw, top], [cx + w * 0.55, gird], [cx + w, gird]], [[cx - tw * 0.3, top], [cx - w * 0.55, gird], [cx, gird]], [[cx + tw * 0.3, top], [cx, gird], [cx + w * 0.55, gird]]];
        fac.forEach((f, i) => { s += x.mode === 'colour' ? `<path d="${poly(f, true)}" fill="${i % 3 === 0 ? lt(c, 0.45) : i % 3 === 1 ? lt(c, 0.15) : dk(c, 0.15)}" stroke="${lt(c, 0.5)}" stroke-width=".4"/>` : x.L(poly(f, true), null, 0.6); });
        [[cx - w, gird, cx - w * 0.3, tip * 0 + cy + R * 0.5], [cx - w * 0.55, gird, cx, tip], [cx, gird, cx, tip], [cx + w * 0.55, gird, cx, tip], [cx + w, gird, cx + w * 0.3, cy + R * 0.5]].forEach(([a, b, c2, d], i) => { const f = [[a, b], [c2, d], [cx, tip]]; s += x.mode === 'colour' ? `<path d="${poly(i < 2 ? [[a, b], [cx + (i ? 0 : -w * 0.55), gird], [cx, tip]] : i === 2 ? [[cx - w * 0.2, gird], [cx + w * 0.2, gird], [cx, tip]] : [[a, b], [cx + (i === 3 ? 0 : w * 0.55), gird], [cx, tip]], true)}" fill="${i % 2 ? dk(c, 0.3) : lt(c, 0.2)}" stroke="${lt(c, 0.4)}" stroke-width=".4"/>` : ''; });
        if (x.mode !== 'colour') s += x.L(`M${P(cx - w, gird)}H${r2(cx + w)}M${P(cx - w * 0.55, gird)}L${P(cx, tip)}L${P(cx + w * 0.55, gird)}`, null, 0.6);
        s += x.mode === 'colour' ? `<path d="${poly(L, true)}" fill="none" stroke="${dk(c, 0.5)}" stroke-width=".8"/>` : ''; return s; }
    } return ''; }
  const isJewel = (g) => g.cut >= 14;
  function metal(x, g, mc) { if (!isJewel(g)) return ''; const S = g.S, cx = 100; let s = '';
    if (g.cut === 14) { const cy = 120, rx = S * 0.48, ry = S * 0.5, t = S * 0.07; s += fill(x, `${ell(cx, cy, rx, ry)}${ell(cx, cy, rx - t, ry - t)}`, mc, 'metal', ' fill-rule="evenodd"');
      s += fill(x, `M${P(cx - S * 0.13, cy - ry + 2)}L${P(cx - S * 0.18, cy - ry - S * 0.16)}H${r2(cx + S * 0.18)}L${P(cx + S * 0.13, cy - ry + 2)}Z`, mc, 'metal'); return s; }
    if (g.cut === 15) { const y = 120; s += x.L(`M${P(cx - S * 0.55, 40)}Q${P(cx - S * 0.3, y - S * 0.2)} ${P(cx, y - S * 0.28)}Q${P(cx + S * 0.3, y - S * 0.2)} ${P(cx + S * 0.55, 40)}`, mc, 1.6); let d = ''; for (let i = 0; i < 26; i++) { const t = i / 25, px = i < 13 ? cx - S * 0.55 + t * 2 * S * 0.55 : cx - S * 0.55 + t * 2 * S * 0.55; } s += fill(x, ell(cx, y - S * 0.28, S * 0.05, S * 0.05), mc, 'metal'); return s; }
    if (g.cut === 16) { [-1, 1].forEach((sg) => { const px = cx + sg * S * 0.32, py = 100; s += fill(x, ell(px, py, S * 0.24, S * 0.24), mc, 'metal'); }); return s; }
    if (g.cut === 17 || g.cut === 18) { const tia = g.cut === 17, y = tia ? 130 : 140, w = S * (tia ? 0.62 : 0.5), h = S * (tia ? 0.42 : 0.62); let d;
      if (tia) { d = `M${P(cx - w, y)}Q${P(cx, y - S * 0.12)} ${P(cx + w, y)}`; const pts = [[-1, 0], [-0.75, -0.35], [-0.5, -0.2], [-0.25, -0.62], [0, -0.45], [0, -1], [0, -0.45], [0.25, -0.62], [0.5, -0.2], [0.75, -0.35], [1, 0]];
        const L = [[cx - w, y]]; for (let i = 0; i <= 20; i++) { const t = -1 + i / 10, ph = Math.cos(t * Math.PI * 2.5), hh = h * (0.35 + 0.65 * Math.max(0, ph) * (1 - Math.abs(t) * 0.5)); L.push([cx + t * w, y - S * 0.1 * (1 - t * t) - hh]); } L.push([cx + w, y]); L.push([cx + w * 0.95, y + S * 0.05]); L.push([cx - w * 0.95, y + S * 0.05]);
        s += fill(x, poly(L, true), mc, 'metal'); }
      else { const L = [[cx - w, y], [cx - w * 1.05, y - h], [cx - w * 0.55, y - h * 0.6], [cx, y - h * 1.08], [cx + w * 0.55, y - h * 0.6], [cx + w * 1.05, y - h], [cx + w, y]]; s += fill(x, poly(L, true), mc, 'metal') + fill(x, `M${P(cx - w * 1.04, y)}H${r2(cx + w * 1.04)}V${r2(y + h * 0.2)}H${r2(cx - w * 1.04)}Z`, dk(mc, 0.1), 'metal');
        [[cx - w * 1.05, y - h], [cx, y - h * 1.08], [cx + w * 1.05, y - h]].forEach(([px, py]) => { s += fill(x, ell(px, py - S * 0.03, S * 0.045, S * 0.045), '#f4eee4', 'sphere'); }); }
      return s; }
    if (g.cut === 19) { const R = S * 0.42; let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += ell(100 + R * 0.95 * Math.cos(a), 100 + R * 0.95 * Math.sin(a), R * 0.18, R * 0.18); } s += fill(x, ell(100, 100, R * 1.02, R * 1.02), mc, 'metal') + fill(x, ell(100, 100, R * 0.82, R * 0.82), dk(mc, 0.15), 'flat'); return s; }
    if (g.cut === 20) return x.L(`M${P(cx - S * 0.55, 40)}Q${P(cx, 40 + S * 1.3)} ${P(cx + S * 0.55, 40)}`, mc, 0.9);
    return s; }
  function stones(x, g, c) { const S = g.S; if (!isJewel(g)) return cutShape(x, g.cut, 100, 100, S * 0.62, c);
    switch (g.cut) {
      case 14: return cutShape(x, 1, 100, 120 - S * 0.5 - S * 0.2, S * 0.22, c);
      case 15: return cutShape(x, 5, 100, 120 - S * 0.28 + S * 0.25, S * 0.24, c);
      case 16: return [-1, 1].map((sg) => cutShape(x, 1, 100 + sg * S * 0.32, 100, S * 0.2, c)).join('');
      case 17: { let s = ''; const w = S * 0.62, y = 130; for (let i = -4; i <= 4; i++) { const t = i / 5, ph = Math.cos(t * Math.PI * 2.5); if (ph < 0.3) continue; const hh = S * 0.42 * (0.35 + 0.65 * ph * (1 - Math.abs(t) * 0.5)); s += cutShape(x, i === 0 ? 5 : 1, 100 + t * w, y - S * 0.1 * (1 - t * t) - hh * 0.55, S * (i === 0 ? 0.09 : 0.055), c); } return s; }
      case 18: { let s = ''; const w = S * 0.5, y = 140, h = S * 0.62; [[-0.6, 0.35, 1], [0, 0.42, 5], [0.6, 0.35, 1]].forEach(([dx, dy, cut]) => { s += cutShape(x, cut, 100 + dx * w, y - h * dy, S * 0.08, c); }); for (let i = -3; i <= 3; i++) s += cutShape(x, 1, 100 + i * w * 0.28, y + h * 0.1, S * 0.035, i % 2 ? '#0f8a4a' : c); return s; }
      case 19: { const R = S * 0.42; let s = cutShape(x, 4, 100, 100, R * 0.62, c); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += fill(x, ell(100 + R * 0.92 * Math.cos(a), 100 + R * 0.92 * Math.sin(a), R * 0.13, R * 0.13), '#f4eee4', 'sphere'); } return s; }
      case 20: { let s = ''; for (let i = 0; i <= 18; i++) { const t = i / 18, px = 100 - S * 0.55 + t * S * 1.1, py = 40 + (1 - (2 * t - 1) ** 2) * S * 0.65; s += fill(x, ell(px, py, S * 0.05, S * 0.05), '#f4eee4', 'sphere'); } s += cutShape(x, 5, 100, 40 + S * 0.65 + S * 0.16, S * 0.13, c); return s; }
    } return ''; }
  function sparkle(x, g) { if (!rich(x) || g.spark <= 0) return ''; let s = ''; const n = Math.round(2 + g.spark * 4); for (let i = 0; i < n; i++) { const a = hash(g.cut, i) * 6.28, r = g.S * 0.45 * hash(i, g.st); s += glint(x, 100 + r * Math.cos(a), 100 + r * Math.sin(a) - g.S * 0.1, g.S * (0.04 + 0.05 * hash(i, 7)) * (0.5 + g.spark), 0.9); } return s + glow(x, 100 - g.S * 0.2, 100 - g.S * 0.25, g.S * 0.25, '#ffffff', 0.25 * g.spark); }
  window.ABD_gems = { STONES, CUTS, METALS };
})();

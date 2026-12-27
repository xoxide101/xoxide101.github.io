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
  const TILT = 0.17;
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
    ['ginger jar', 1.05, [[0, 0.6], [0.04, 0.7], [0.35, 1], [0.7, 0.95], [0.86, 0.55], [0.9, 0.5], [1, 0.5]], 1]];
  const MATS = [null, 'terracotta', 'glazed ceramic', 'speckled stoneware', 'porcelain', 'concrete', 'brass', 'copper', 'glass', 'wicker', 'wood staves'];
  const PAL = { 1: ['#c4673a', '#b55a32', '#d17b4e', '#a85030', '#c97f5a'], 2: ['#2f6f8f', '#2a7a5a', '#b8452f', '#e2b23a', '#3d4a7a', '#c95f7a', '#2b2b2b', '#efe8da', '#6a8f4a', '#7a3f6a'],
    3: ['#d8cdb8', '#a9a08e', '#7d8a8e', '#c9b79a', '#5e6a62'], 4: ['#f4f1ea', '#eef2f6', '#f6efe6', '#e9eef0'], 5: ['#9a9a96', '#b8b6b0', '#7a7c7e', '#c9c3b6'],
    6: ['#c9a24a', '#b8912f', '#d6b25e'], 7: ['#b86a3a', '#a85a2e', '#c97a4a'], 8: ['#9fd0c8', '#c8dfe8', '#b5d6a0', '#e8d3a0', '#d0b8e0'], 9: ['#c8a46a', '#a8844a', '#d8bc88', '#8a6a3a'], 10: ['#a8743e', '#8a5a2e', '#c08a52'] };
  const PATS = [null, 'plain', 'bands', 'stripes', 'dots', 'painted flowers', 'zigzag band', 'drip glaze', 'leaf vine', 'chevrons', 'Greek key band', 'scallops'];
  const RIMS = [null, 'none', 'gold lip', 'gold lip and foot', 'silver lip', 'dark lip'];
  const INKS = ['#1f3f8f', '#7a1f2b', '#1d2330', '#f2efe6', '#e2b23a', '#2a6a4a', '#b8452f', '#5a2a6a'];
  const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255; };

  // the profile as a smooth curve: Catmull-Rom through the points, sampled evenly in t
  function profile(pts, n = 90) { const out = [], seg = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
    for (let i = 0; i < pts.length - 1; i++) { const p0 = seg(i - 1), p1 = seg(i), p2 = seg(i + 1), p3 = seg(i + 2), m = Math.max(2, Math.round(n * (p2[0] - p1[0])));
      for (let k = 0; k < m; k++) { const u = k / m, u2 = u * u, u3 = u2 * u, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), Math.max(0.05, f(p0[1], p1[1], p2[1], p3[1]))]); } }
    out.push(pts[pts.length - 1].slice()); return out; }

  function geom(o, R) { const sh0 = 1 + Math.floor(R() * 10), hk = 0.85 + R() * 0.3, sh = o.shape > 0 ? Math.min(10, o.shape) : sh0, S = SHAPES[sh];
    const H = o.h > 0 ? +o.h : Math.round([0, 140, 150, 80, 220, 300, 200, 260, 170, 240, 190][sh] * hk), Rw = H / S[1] / 2;
    const prof = profile(S[2]), pad = 6, top = pad + Rw * TILT + (S[3] ? Rw * 0.5 : 0), base = top + H, W = Rw * 2 + pad * 2, Ht = base + Rw * TILT * 1.6 + pad;
    const rAt = (t) => { if (t <= prof[0][0]) return prof[0][1]; for (let i = 1; i < prof.length; i++) if (prof[i][0] >= t) { const a = prof[i - 1], b = prof[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return prof[prof.length - 1][1]; };
    return { sh, name: S[0], lid: !!S[3], H: r2(H), R: r2(Rw), W: r2(W), Ht: r2(Ht), cx: r2(W / 2), top: r2(top), base: r2(base), prof, rAt, tilt: TILT,
      opening: { rx: r2(Rw * rAt(1)), ry: r2(Rw * rAt(1) * TILT) }, foot: { rx: r2(Rw * rAt(0)), ry: r2(Rw * rAt(0) * TILT) } }; }

  function render(o, seed, uid) {
    o = o || {}; uid = uid || 'pk' + seed; const R = rng(seed), G = geom(o, R), { cx, R: Rw, top, base, H, rAt } = G, look = o.look === 'art' ? 'art' : 'photo', art = look === 'art';
    // every pick drawn every time, settings override (adjust again: one change = one change); details use their own streams
    const q = [R(), R(), R(), R(), R()], Rm = rng(seed * 11 + 3), Rp = rng(seed * 7 + 11), Rs = rng(seed * 13 + 5);
    const mat = o.mat > 0 ? Math.min(10, o.mat) : 1 + Math.floor(q[0] * 10), pal = PAL[mat], col = o.col && /^#[0-9a-f]{6}$/i.test(o.col) ? o.col : pal[Math.floor(q[1] * pal.length)];
    const pat = o.pat > 0 ? Math.min(11, o.pat) : [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11][Math.floor(q[2] * 12)], rim = o.rim > 0 ? Math.min(5, o.rim) : [1, 1, 1, 2, 3, 4, 5][Math.floor(q[3] * 7)];
    const ink = o.ink && /^#[0-9a-f]{6}$/i.test(o.ink) ? o.ink : (lum(col) > 0.6 ? ['#1f3f8f', '#7a1f2b', '#2a6a4a', '#1d2330'] : ['#f2efe6', '#e2b23a', '#1d2330', '#f6d6a8'])[Math.floor(q[4] * 4)];
    const yT = (t) => base - t * H, surf = (th, t) => { const rr = Rw * rAt(t); return [cx + rr * Math.sin(th), yT(t) + rr * TILT * Math.cos(th)]; };
    const arc = (t, a0 = -Math.PI / 2, a1 = Math.PI / 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => surf(a0 + (a1 - a0) * i / n, t));
    const line = (pts) => 'M' + pts.map((p) => P(p[0], p[1])).join('L');
    // the silhouette: foot (front half ellipse), right side up, lip (back half), left side down
    const prof = G.prof, right = prof.map(([t, r]) => [cx + Rw * r, yT(t)]), left = right.slice().reverse().map(([x, y]) => [2 * cx - x, y]);
    const sil = `M${P(cx - G.foot.rx, base)}A${r2(G.foot.rx)} ${r2(G.foot.ry)} 0 0 0 ${P(cx + G.foot.rx, base)}L` + right.map((p) => P(p[0], p[1])).join('L')
      + `A${r2(G.opening.rx)} ${r2(G.opening.ry)} 0 0 0 ${P(cx - G.opening.rx, yT(1))}L` + left.map((p) => P(p[0], p[1])).join('L') + 'Z';
    const defs = [], body = [], ol = art ? '#2a1d14' : mix(col, '#000000', 0.45), olw = art ? r2(Math.max(0.6, Rw * 0.012)) : r2(Math.max(0.25, Rw * 0.004));
    defs.push(`<clipPath id="${uid}c"><path d="${sil}"/></clipPath>`);
    // ground shadow
    defs.push(`<filter id="${uid}sb" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="${r2(Math.max(1, Rw * 0.06))}"/></filter>`);
    body.push(`<ellipse cx="${r2(cx + Rw * 0.08)}" cy="${r2(base + G.foot.ry * 0.4)}" rx="${r2(G.foot.rx * 1.25 + Rw * 0.1)}" ry="${r2(G.foot.ry * 1.5 + 1)}" fill="#000" opacity="${art ? 0.18 : 0.32}" filter="url(#${uid}sb)"/>`);
    // BODY + MATERIAL
    const glass = mat === 8, metal = mat === 6 || mat === 7, glossy = mat === 2 || mat === 4 || metal || glass;
    let fill = col;
    if (!art) { const id = uid + 'm';
      if (metal) defs.push(`<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(col, '#000000', 0.55)}"/><stop offset=".18" stop-color="${mix(col, '#ffffff', 0.25)}"/><stop offset=".3" stop-color="${mix(col, '#ffffff', 0.7)}"/><stop offset=".42" stop-color="${col}"/><stop offset=".65" stop-color="${mix(col, '#000000', 0.25)}"/><stop offset=".85" stop-color="${mix(col, '#ffffff', 0.2)}"/><stop offset="1" stop-color="${mix(col, '#000000', 0.5)}"/></linearGradient>`);
      else defs.push(`<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${mix(col, '#000000', 0.42)}"/><stop offset=".22" stop-color="${col}"/><stop offset=".36" stop-color="${mix(col, '#ffffff', glossy ? 0.3 : 0.12)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${mix(col, '#000000', 0.5)}"/></linearGradient>`);
      fill = `url(#${id})`; }
    body.push(`<path d="${sil}" fill="${fill}"${glass ? ' fill-opacity=".55"' : ''}/>`);
    const inside = [];
    if (!art) { // texture by material, inside the silhouette
      const tx = (bf, oct, mtx, op) => { const id = uid + 't' + defs.length; defs.push(`<filter id="${id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="${oct}" seed="${seed % 997}"/><feColorMatrix type="matrix" values="${mtx}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`); inside.push(`<rect x="0" y="0" width="${G.W}" height="${G.Ht}" fill="#fff" filter="url(#${id})" opacity="${op}"/>`); };
      if (mat === 1) tx('0.9', 3, '0 0 0 0 0.35  0 0 0 0 0.16  0 0 0 0 0.08  0 0 0 2.2 -1.1', 0.55);
      if (mat === 3) { for (let i = 0; i < 260; i++) { const th = (Rm() - 0.5) * Math.PI, t = Rm(), p = surf(th, t), s = 0.25 + Rm() * 0.5; inside.push(`<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r2(s * Math.max(0.3, Math.cos(th)))}" fill="${Rm() < 0.7 ? '#3a3028' : '#f4efe6'}" opacity=".55"/>`); } tx('1.4', 2, '0 0 0 0 0.3  0 0 0 0 0.28  0 0 0 0 0.25  0 0 0 1.6 -0.9', 0.3); }
      if (mat === 5) tx('0.6', 4, '0 0 0 0 0.25  0 0 0 0 0.25  0 0 0 0 0.24  0 0 0 2.6 -1.4', 0.6);
      if (mat === 9) { for (let t = 0.02; t < 1; t += 0.035) inside.push(`<path d="${line(arc(t))}" stroke="${mix(col, '#000000', 0.4)}" stroke-width="${r2(H * 0.006)}" fill="none" opacity=".7"/>`);
        for (let k = -10; k <= 10; k++) { const th = k / 10.5 * Math.PI / 2; for (let t = (k & 1) * 0.035; t < 1; t += 0.07) { const a = surf(th, t), b = surf(th, Math.min(1, t + 0.035)); inside.push(`<path d="M${P(a[0], a[1])}L${P(b[0], b[1])}" stroke="${mix(col, '#ffffff', 0.25)}" stroke-width="${r2(Rw * 0.06 * Math.cos(th) + 0.3)}" stroke-linecap="round" opacity=".55"/>`); } } }
      if (mat === 10) { for (let k = -8; k <= 8; k++) { const th = k / 8.6 * Math.PI / 2; inside.push(`<path d="${line(Array.from({ length: 30 }, (_, i) => surf(th, i / 29)))}" stroke="${mix(col, '#000000', 0.45)}" stroke-width="${r2(Rw * 0.008 + 0.2)}" fill="none" opacity=".7"/>`); }
        [0.12, 0.88].forEach((t) => inside.push(`<path d="${line(arc(t - 0.03).concat(arc(t + 0.03).reverse()))}Z" fill="#3a3632" opacity=".85"/>`)); tx('0.08 1.2', 2, '0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.06  0 0 0 2 -1', 0.4); }
      if (glass) for (let k = 0; k < 3; k++) { const th = -0.9 + k * 0.25; inside.push(`<path d="${line(Array.from({ length: 24 }, (_, i) => surf(th, 0.08 + i / 23 * 0.84)))}" stroke="#fff" stroke-width="${r2(Rw * (0.05 - k * 0.012))}" fill="none" opacity="${0.5 - k * 0.12}" stroke-linecap="round"/>`); }
    } else { // art look: a hatch on the shadow side
      for (let k = 0; k < 9; k++) { const th = 0.75 + k * 0.09; inside.push(`<path d="${line(Array.from({ length: 20 }, (_, i) => surf(th, 0.04 + i / 19 * 0.92)))}" stroke="${ol}" stroke-width="${r2(olw * 0.45)}" fill="none" opacity=".45"/>`); } }
    // PATTERN (the art), on the surface
    const band = (t1, t2, c, op = 1) => `<path d="${line(arc(t2).concat(arc(t1).reverse()))}Z" fill="${c}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
    const deco = [];
    const ofs = 0.1 + Rp() * 0.15;
    if (pat === 2) { const n = 2 + Math.floor(Rp() * 3); for (let i = 0; i < n; i++) { const t = 0.2 + (0.6 * (i + 0.5)) / n; deco.push(band(t - 0.018 - Rp() * 0.02, t + 0.018, ink)); } }
    if (pat === 3) { const n = 9 + Math.floor(Rp() * 8), w = 0.35 / n * Math.PI; for (let k = 0; k < n * 2; k++) { const th0 = -Math.PI / 2 + k * Math.PI / n / 2; if (k & 1) continue; const a = Array.from({ length: 24 }, (_, i) => surf(th0, 0.06 + i / 23 * 0.86)), b = Array.from({ length: 24 }, (_, i) => surf(Math.min(Math.PI / 2, th0 + w * 2), 0.06 + i / 23 * 0.86)).reverse(); deco.push(`<path d="${line(a.concat(b))}Z" fill="${ink}" opacity=".9"/>`); } }
    if (pat === 4) { const rows = 5 + Math.floor(Rp() * 4); for (let j = 0; j < rows; j++) { const t = 0.12 + j / (rows - 1) * 0.76, cols = 9; for (let k = 0; k < cols; k++) { const th = -Math.PI / 2 + (k + (j & 1) * 0.5 + 0.25) / cols * Math.PI; if (Math.abs(th) > 1.5) continue; const p = surf(th, t), s = Rw * 0.06; deco.push(`<ellipse cx="${r2(p[0])}" cy="${r2(p[1])}" rx="${r2(s * Math.cos(th))}" ry="${r2(s)}" fill="${ink}"/>`); } } }
    if (pat === 5) { const fl = (th, t, s, c) => { const p = surf(th, t), cs = Math.cos(th); let g = ''; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g += `<ellipse cx="${r2(p[0] + Math.cos(a) * s * 0.55 * cs)}" cy="${r2(p[1] + Math.sin(a) * s * 0.55)}" rx="${r2(s * 0.42 * cs)}" ry="${r2(s * 0.26)}" transform="rotate(${r2(a * 180 / Math.PI)} ${r2(p[0] + Math.cos(a) * s * 0.55 * cs)} ${r2(p[1] + Math.sin(a) * s * 0.55)})" fill="${c}"/>`; } return g + `<circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r2(s * 0.22)}" fill="${INKS[4]}"/>`; };
      const s = Rw * 0.16; [[0, 0.5, 1], [-0.7, 0.38, 0.7], [0.7, 0.62, 0.7], [0.35, 0.3, 0.55], [-0.4, 0.68, 0.55]].forEach(([th, t, k]) => { const a = surf(th, t - 0.1), b = surf(th + 0.15, t - 0.22); deco.push(`<path d="M${P(a[0], a[1])}Q${P((a[0] + b[0]) / 2 + s * 0.4, (a[1] + b[1]) / 2)} ${P(b[0], b[1])}" stroke="${INKS[5]}" stroke-width="${r2(s * 0.08)}" fill="none"/>`); deco.push(fl(th, t, s * k, ink)); }); }
    if (pat === 6) { const t1 = 0.45 + Rp() * 0.2, t2 = t1 + 0.09, n = 14, pts = []; for (let k = 0; k <= n * 2; k++) pts.push(surf(-Math.PI / 2 + k / (n * 2) * Math.PI, k & 1 ? t2 : t1)); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.035)}" fill="none" stroke-linejoin="round"/>`); deco.push(band(t1 - 0.025, t1 - 0.012, ink), band(t2 + 0.012, t2 + 0.025, ink)); }
    if (pat === 7) { const gc = INKS[Math.floor(Rp() * INKS.length)], top0 = Array.from({ length: 41 }, (_, i) => surf(-Math.PI / 2 + i / 40 * Math.PI, 1.02)), low = Array.from({ length: 41 }, (_, i) => { const th = -Math.PI / 2 + i / 40 * Math.PI, d = 0.12 + 0.05 * Math.sin(i * 1.7) + (Rp() < 0.18 ? 0.12 + Rp() * 0.15 : 0); return surf(th, 1 - d); }).reverse();
      deco.push(`<path d="${line(top0.concat(low))}Z" fill="${gc}" opacity=".95"/>`); if (!art) deco.push(`<path d="${line(low.slice().reverse())}" stroke="#fff" stroke-width="${r2(Rw * 0.012)}" fill="none" opacity=".35"/>`); }
    if (pat === 8) { const t0 = 0.5 + (Rp() - 0.5) * 0.2, pts = Array.from({ length: 41 }, (_, i) => surf(-Math.PI / 2 + i / 40 * Math.PI, t0 + 0.05 * Math.sin(i / 40 * Math.PI * 5))); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.02)}" fill="none"/>`);
      for (let i = 2; i < 40; i += 3) { const p = pts[i], th = -Math.PI / 2 + i / 40 * Math.PI, cs = Math.cos(th), up = i % 2 ? -1 : 1, s = Rw * 0.09; deco.push(`<ellipse cx="${r2(p[0])}" cy="${r2(p[1] + up * s * 0.6)}" rx="${r2(s * 0.35 * cs + 0.2)}" ry="${r2(s * 0.62)}" fill="${ink}" transform="rotate(${up * 25} ${r2(p[0])} ${r2(p[1])})"/>`); } }
    if (pat === 9) { for (let j = 0; j < 4; j++) { const t1 = 0.22 + j * 0.16, pts = []; for (let k = 0; k <= 16; k++) pts.push(surf(-Math.PI / 2 + k / 16 * Math.PI, t1 + (k & 1 ? 0.06 : 0))); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.03)}" fill="none"/>`); } }
    if (pat === 10) { const t1 = 0.55 + Rp() * 0.15, h = 0.09, n = 9, pts = []; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * Math.PI, b = a + Math.PI / n, q = (x, t) => surf(a + (b - a) * x, t1 + h * t); [[0, 0], [0, 1], [0.8, 1], [0.8, 0.3], [0.35, 0.3], [0.35, 0.65], [0.55, 0.65]].forEach(([x, t]) => pts.push(q(x, t))); deco.push(`<path d="${line(pts.splice(0))}" stroke="${ink}" stroke-width="${r2(Rw * 0.018)}" fill="none" stroke-linejoin="miter"/>`); }
      deco.push(band(t1 - 0.03, t1 - 0.018, ink), band(t1 + h + 0.018, t1 + h + 0.03, ink)); }
    if (pat === 11) { const t1 = 0.78 - Rp() * 0.2, n = 12; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * Math.PI, b = a + Math.PI / n, pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return surf(a + (b - a) * u, t1 - 0.06 * Math.sin(u * Math.PI)); }); deco.push(`<path d="${line(pts)}" stroke="${ink}" stroke-width="${r2(Rw * 0.022)}" fill="none"/>`); } deco.push(band(t1, t1 + 0.012, ink)); }
    // light over the art (photo look) and the outline
    const light = [];
    if (!art) { defs.push(`<linearGradient id="${uid}l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".14" stop-color="#000" stop-opacity=".1"/><stop offset=".3" stop-color="#fff" stop-opacity="${glossy ? 0.4 : 0.14}"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>`);
      light.push(`<rect x="${r2(cx - Rw)}" y="0" width="${r2(Rw * 2)}" height="${G.Ht}" fill="url(#${uid}l)"/>`);
      if (glossy) light.push(`<path d="${line(Array.from({ length: 24 }, (_, i) => surf(-0.55, 0.12 + i / 23 * 0.78)))}" stroke="#fff" stroke-width="${r2(Rw * 0.035)}" stroke-linecap="round" fill="none" opacity=".55"/>`); }
    // RIM (gilding) and the top
    const lip = G.opening, yl = yT(1), rimC = rim === 2 || rim === 3 ? '#d4a93a' : rim === 4 ? '#c8ccd2' : rim === 5 ? mix(col, '#000000', 0.5) : null, top0 = [];
    if (rimC) { top0.push(band(0.965, 1, rimC)); if (!art && rim < 5) top0.push(band(0.975, 0.99, '#fff', 0.35)); }
    if (G.lid) { const lr = lip.rx * 1.08, lh = Rw * 0.42, kn = Rw * 0.1, lc = rimC && rim !== 5 ? rimC : col;
      top0.push(`<path d="M${P(cx - lr, yl)}A${r2(lr)} ${r2(lr * TILT)} 0 0 0 ${P(cx + lr, yl)}C${P(cx + lr, yl - lh * 0.9)} ${P(cx + lr * 0.3, yl - lh)} ${P(cx, yl - lh)}C${P(cx - lr * 0.3, yl - lh)} ${P(cx - lr, yl - lh * 0.9)} ${P(cx - lr, yl)}Z" fill="${art ? lc : `url(#${uid}m)`}" stroke="${ol}" stroke-width="${olw}"/>`);
      top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl - lh - kn * 0.4)}" rx="${r2(kn)}" ry="${r2(kn * 0.8)}" fill="${rimC || lc}" stroke="${ol}" stroke-width="${olw}"/>`);
    } else { const inr = 0.86; top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl)}" rx="${r2(lip.rx)}" ry="${r2(lip.ry)}" fill="${rimC && rim !== 5 ? rimC : mix(col, '#ffffff', art ? 0 : 0.1)}" stroke="${ol}" stroke-width="${olw}"/>`);
      const soil = o.soil === 1 || (o.soil == null && /planter|flowerpot/.test(G.name)), ic = soil ? '#4a3222' : mix(col, '#000000', 0.62);
      top0.push(`<ellipse cx="${r2(cx)}" cy="${r2(yl)}" rx="${r2(lip.rx * inr)}" ry="${r2(lip.ry * inr)}" fill="${ic}"/>`);
      if (soil && !art) for (let i = 0; i < 40; i++) { const a = Rs() * Math.PI * 2, d = Math.sqrt(Rs()) * 0.82; top0.push(`<circle cx="${r2(cx + Math.cos(a) * d * lip.rx)}" cy="${r2(yl + Math.sin(a) * d * lip.ry)}" r="${r2(Rw * 0.012 + Rs() * Rw * 0.01)}" fill="${Rs() < 0.5 ? '#6a4a32' : '#2e1e14'}"/>`); }
      if (!soil && !art) top0.push(`<path d="${line(Array.from({ length: 21 }, (_, i) => [cx - lip.rx * inr + i / 20 * 2 * lip.rx * inr, yl - lip.ry * inr * Math.sqrt(Math.max(0, 1 - Math.pow(i / 10 - 1, 2)))]))}" stroke="#000" stroke-width="${r2(lip.ry * 0.5)}" fill="none" opacity=".25"/>`); }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G.W} ${G.Ht}" width="${G.W}mm" height="${G.Ht}mm"><defs>${defs.join('')}</defs>`
      + `<g id="${uid}body">${body.join('')}</g><g clip-path="url(#${uid}c)"><g id="${uid}material">${inside.join('')}</g><g id="${uid}pattern">${deco.join('')}</g><g id="${uid}light">${light.join('')}</g><g id="${uid}rimfoot">${rim === 3 && rimC ? band(0, 0.035, rimC) : ''}</g></g>`
      + `<path d="${sil}" fill="none" stroke="${ol}" stroke-width="${olw}"/><g id="${uid}rim">${top0.join('')}</g>`
      + `<metadata>${JSON.stringify({ engine: 'abd-potskin.js', v: 1, seed, o: Object.assign({}, o, { shape: G.sh, mat, col, pat, rim, ink, look }) }).replace(/</g, '\\u003c')}</metadata></svg>`;
    return { svg, body: svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), vb: [0, 0, G.W, G.Ht], geom: { shape: G.name, height: G.H, width: r2(G.R * 2), opening: r2(lip.rx * 2), foot: r2(G.foot.rx * 2), tilt: TILT, units: 'mm' }, shape: G.name, mat: MATS[mat], colour: col, pattern: PATS[pat], rim: RIMS[rim], ink, look };
  }
  window.ABD_potskin = { render, SHAPES: SHAPES.map((s) => (s ? s[0] : '')), MATS, PATS, RIMS, PAL };
})();

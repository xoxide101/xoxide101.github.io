/* ABDCraft object kit: shared depth tools for the photo-style object makers (turned ware, orbs, gems, wings, food, sea,
   lights, buildings). In the Shaded, Realistic and Photo looks things get real volume: gradients that follow the form,
   a soft shading overlay (dark towards the edges, a highlight where the light hits, a thin rim of reflected light), contact
   shadows and glints. In Flat, Inked, Drawing, black-and-white and one-ink the same shapes stay plain, so every look works.
   Light comes from the top left everywhere. Ids are made from the part's id and a counter, so a recipe always draws the same. */
(function () {
  'use strict';
  if (!window.ABD_geo) return;
  const { r2, P } = ABD_geo.lib;
  const hex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
  const h2 = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { if (!hex(a) || !hex(b)) return hex(a) ? a : hex(b) ? b : '#888888'; const A = h2(a), B = h2(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join(''); };
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#000000', t);
  const rich = (x) => x.mode === 'colour' && (x.look === 'shaded' || x.look === 'real' || x.look === 'photo');
  const colour = (x) => x.mode === 'colour';
  const gid = (x) => x.uid + 'k' + (x._gn = (x._gn || 0) + 1);
  const stops = (S) => S.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const lin = (x, S, x1 = 0, y1 = 0, x2 = 1, y2 = 0) => { const id = gid(x); return { id, def: `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(S)}</linearGradient>` }; };
  const rad = (x, S, cx = 0.5, cy = 0.5, r = 0.5, fx = cx, fy = cy) => { const id = gid(x); return { id, def: `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}">${stops(S)}</radialGradient>` }; };
  const radU = (x, S, cx, cy, r, fx = cx, fy = cy) => { const id = gid(x); return { id, def: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fx="${r2(fx)}" fy="${r2(fy)}">${stops(S)}</radialGradient>` }; };
  const defs = (...g) => `<defs>${g.map((q) => q.def).join('')}</defs>`;
  // GRADIENT KINDS for a fill: cyl (turned, lit from the left), sphere, vert (top light), metal (banded reflections), glass, matte
  const KIND = {
    cyl: (x, c) => lin(x, [[0, dk(c, 0.5)], [0.14, dk(c, 0.1)], [0.3, lt(c, 0.38)], [0.4, c], [0.78, dk(c, 0.22)], [1, dk(c, 0.55)]]),
    cylsoft: (x, c) => lin(x, [[0, dk(c, 0.3)], [0.3, lt(c, 0.15)], [0.6, c], [1, dk(c, 0.35)]]),
    sphere: (x, c) => rad(x, [[0, lt(c, 0.6)], [0.3, lt(c, 0.12)], [0.75, dk(c, 0.22)], [1, dk(c, 0.55)]], 0.5, 0.5, 0.6, 0.34, 0.3),
    vert: (x, c) => lin(x, [[0, lt(c, 0.28)], [0.55, c], [1, dk(c, 0.3)]], 0, 0, 0, 1),
    horiz: (x, c) => lin(x, [[0, lt(c, 0.2)], [0.5, c], [1, dk(c, 0.3)]]),
    metal: (x, c) => lin(x, [[0, dk(c, 0.55)], [0.12, lt(c, 0.25)], [0.22, dk(c, 0.2)], [0.36, lt(c, 0.65)], [0.46, c], [0.66, dk(c, 0.3)], [0.82, lt(c, 0.3)], [1, dk(c, 0.6)]]),
    glass: (x, c) => lin(x, [[0, dk(c, 0.35), 0.75], [0.12, c, 0.25], [0.25, '#ffffff', 0.55], [0.32, c, 0.12], [0.75, c, 0.18], [0.9, dk(c, 0.2), 0.45], [1, dk(c, 0.45), 0.8]]),
    dome: (x, c) => rad(x, [[0, lt(c, 0.45)], [0.5, c], [1, dk(c, 0.35)]], 0.4, 0.3, 0.85, 0.35, 0.25),
  };
  // a filled path with depth (or plain in the plain looks). kind: one of KIND or 'flat'. e: extra attributes
  function fill(x, d, c, kind = 'flat', e = '') {
    if (!rich(x) || kind === 'flat' || !KIND[kind] || !hex(c)) return x.F(d, c, e);
    const g = KIND[kind](x, c), sw = x.look === 'shaded' ? r2(Math.max(0.5, x.w * 0.45)) : '0.5';
    return defs(g) + `<path d="${d}" fill="url(#${g.id})" stroke="${dk(c, x.look === 'shaded' ? 0.65 : 0.45)}" stroke-width="${sw}" stroke-opacity="${x.look === 'shaded' ? 1 : 0.55}" stroke-linejoin="round"${e}/>`;
  }
  const clip = (x, d, inner) => { const id = gid(x); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
  // SHADING OVERLAYS (rich looks only): put over anything flat-coloured to give it volume
  function sphereShade(x, cx, cy, R, gloss = 0.7) { if (!rich(x)) return '';
    const a = radU(x, [[0, '#000', 0], [0.55, '#000', 0.05], [0.85, '#000', 0.32], [1, '#000', 0.6]], cx, cy, R, cx - R * 0.38, cy - R * 0.42),
      s = radU(x, [[0, '#fff', 0.85 * gloss], [0.4, '#fff', 0.3 * gloss], [1, '#fff', 0]], cx - R * 0.36, cy - R * 0.4, R * 0.42);
    return defs(a, s) + `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R)}" fill="url(#${a.id})"/>` + `<circle cx="${r2(cx - R * 0.36)}" cy="${r2(cy - R * 0.4)}" r="${r2(R * 0.42)}" fill="url(#${s.id})"/>`
      + `<path d="M${P(cx + R * 0.92 * Math.cos(0.2), cy + R * 0.92 * Math.sin(0.2))}A${r2(R * 0.92)} ${r2(R * 0.92)} 0 0 1 ${P(cx + R * 0.92 * Math.cos(1.9), cy + R * 0.92 * Math.sin(1.9))}" fill="none" stroke="#dfe9ff" stroke-opacity=".28" stroke-width="${r2(R * 0.06)}" stroke-linecap="round"/>`; }
  function cylShade(x, d, strength = 1) { if (!rich(x)) return '';
    const g = lin(x, [[0, '#000', 0.45 * strength], [0.18, '#000', 0.06], [0.3, '#fff', 0.32 * strength], [0.42, '#fff', 0], [0.7, '#000', 0.08], [1, '#000', 0.5 * strength]]);
    return defs(g) + `<path d="${d}" fill="url(#${g.id})"/>`; }
  function topShade(x, d, strength = 1) { if (!rich(x)) return ''; const g = lin(x, [[0, '#fff', 0.25 * strength], [0.45, '#fff', 0], [1, '#000', 0.35 * strength]], 0, 0, 0, 1); return defs(g) + `<path d="${d}" fill="url(#${g.id})"/>`; }
  function contact(x, cx, cy, rx, ry, a = 0.35) { if (!rich(x)) return ''; const g = rad(x, [[0, '#000', a], [0.6, '#000', a * 0.45], [1, '#000', 0]]);
    return defs(g) + `<ellipse cx="${r2(cx)}" cy="${r2(cy)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="url(#${g.id})"/>`; }
  function glow(x, cx, cy, R, c, a = 0.7) { if (!colour(x)) return ''; const g = radU(x, [[0, c, a], [0.35, c, a * 0.45], [1, c, 0]], cx, cy, R); return defs(g) + `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(R)}" fill="url(#${g.id})"/>`; }
  const glint = (x, px, py, s, a = 0.95) => (colour(x) && x.look !== 'flat' ? `<path d="M${P(px, py - s)}Q${P(px, py)} ${P(px + s, py)}Q${P(px, py)} ${P(px, py + s)}Q${P(px, py)} ${P(px - s, py)}Q${P(px, py)} ${P(px, py - s)}Z" fill="#fff" fill-opacity="${a}"/>` : '');
  // a tube along a path (handles, stems, wires): body colour with a highlight line in rich looks
  function tube(x, d, c, w) { if (x.mode === 'bw') return `<path d="${d}" fill="none" stroke="#111" stroke-width="${r2(w + x.w * 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${r2(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (x.mode === 'one') return x.L(d, c, w);
    const col = x.look === 'drawn' ? '#2b2118' : c;
    let s = `<path d="${d}" fill="none" stroke="${x.mode === 'colour' && x.look !== 'flat' && x.look !== 'drawn' ? dk(col, 0.35) : col}" stroke-width="${r2(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (x.mode === 'colour' && x.look !== 'drawn') s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(w * 0.62)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (rich(x)) s += `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${r2(w * 0.18)}" stroke-linecap="round" transform="translate(${r2(-w * 0.18)} ${r2(-w * 0.18)})"/>`;
    return s; }
  // a seeded, repeatable random from numbers (for textures that must not shift between renders)
  const hash = (...n) => { let h = 2166136261; n.forEach((v) => { h ^= Math.round(v * 1000); h = Math.imul(h, 16777619); }); return ((h >>> 0) % 100000) / 100000; };
  // Catmull-Rom through points [x, y, sharp?]: a smooth polyline (sharp points break the curve)
  function spline(pts, per = 8) { const out = []; let run = [pts[0]];
    const flush = () => { if (run.length < 2) { if (run.length) out.push(run[0]); return; } for (let i = 0; i < run.length - 1; i++) { const p0 = run[Math.max(0, i - 1)], p1 = run[i], p2 = run[i + 1], p3 = run[Math.min(run.length - 1, i + 2)];
        for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } } };
    for (let i = 1; i < pts.length; i++) { run.push(pts[i]); if (pts[i][2] && i < pts.length - 1) { flush(); run = [pts[i]]; } }
    flush(); out.push(pts[pts.length - 1].slice(0, 2)); return out; }
  const poly = (L, close) => 'M' + L.map((p) => P(p[0], p[1])).join('L') + (close ? 'Z' : '');
  const ell = (cx, cy, rx, ry) => `M${P(cx - rx, cy)}A${r2(Math.max(0.01, rx))} ${r2(Math.max(0.01, ry))} 0 1 0 ${P(cx + rx, cy)}A${r2(Math.max(0.01, rx))} ${r2(Math.max(0.01, ry))} 0 1 0 ${P(cx - rx, cy)}Z`;
  // a plain-look helper: lines only in black-and-white and one ink, colour otherwise
  const line = (x, d, c, w) => x.L(d, c, w);
  // a colourway: pick from a list by a slider (0 = by the seed)
  const pickOf = (v, n, rs) => (v && v >= 1 ? Math.min(n, Math.round(v)) : 1 + Math.floor(rs() * n));
  window.ABD_obj = { hex, mix, lt, dk, rich, colour, gid, lin, rad, radU, defs, KIND, fill, clip, sphereShade, cylShade, topShade, contact, glow, glint, tube, hash, spline, poly, ell, line, pickOf };
})();

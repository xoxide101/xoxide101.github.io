/* ABDCraft shape plugin: COMPASS & SUNDIAL. A compass rose (4, 8, 16 or 32 points, two-tone halves, a fleur-de-lis
   north), N E S W letters, a degree ring and a heading needle; looks: classic, modern, nautical, heading dial, sundial
   (hour lines for a latitude, Roman numerals, a gnomon and its shadow at the hour you pick) and engraved (a pen drawing:
   outlines, hatched dark halves). Every point and tick is maths round the centre (100, 100). */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2, poly } = ABD_geo.lib;
  const RAD = Math.PI / 180, cx = 100, cy = 100;
  const mix2 = (a, b, t) => { if (!/^#[0-9a-f]{6}$/i.test(a)) return a; const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const pt = (a, r) => [cx + Math.cos(a * RAD) * r, cy + Math.sin(a * RAD) * r];
  const circ = (r) => `M${r2(cx - r)} ${cy}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r)} ${cy}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx - r)} ${cy}Z`;
  // round or square frames: a ray from the centre to the frame, the frame’s outline, points round it
  const SQ = { on: false };
  const rad = (a, r) => (SQ.on ? r / Math.max(Math.abs(Math.cos(a * RAD)), Math.abs(Math.sin(a * RAD))) : r);
  const ptF = (a, r) => pt(a, rad(a, r));
  const ring = (r) => (SQ.on ? (() => { const k = r * 0.06; return `M${r2(cx - r + k)} ${r2(cy - r)}H${r2(cx + r - k)}Q${r2(cx + r)} ${r2(cy - r)} ${r2(cx + r)} ${r2(cy - r + k)}V${r2(cy + r - k)}Q${r2(cx + r)} ${r2(cy + r)} ${r2(cx + r - k)} ${r2(cy + r)}H${r2(cx - r + k)}Q${r2(cx - r)} ${r2(cy + r)} ${r2(cx - r)} ${r2(cy + r - k)}V${r2(cy - r + k)}Q${r2(cx - r)} ${r2(cy - r)} ${r2(cx - r + k)} ${r2(cy - r)}Z`; })() : circ(r));
  const around = (r, n) => { if (!SQ.on) return Array.from({ length: n }, (_, i) => pt(-90 + i * 360 / n, r)); const o = [], per = 8 * r; for (let i = 0; i < n; i++) { let d = (i / n * per + r) % per; const side = Math.floor(d / (2 * r)), u = d - side * 2 * r - r;
      o.push(side === 0 ? [cx + u, cy - r] : side === 1 ? [cx + r, cy + u] : side === 2 ? [cx - u, cy + r] : [cx - r, cy - u]); } return o; };
  const scallop = (r, n, b) => { const P = around(r, n); let d = `M${r2(P[0][0])} ${r2(P[0][1])}`; P.forEach((p, i) => { const q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1; d += `Q${r2(mx + dx / l * b)} ${r2(my + dy / l * b)} ${r2(q[0])} ${r2(q[1])}`; }); return d + 'Z'; };
  const LOOKS = ['classic', 'modern', 'nautical (classic, coloured)', 'heading dial (modern)', 'sundial', 'engraved (pen drawing)', 'ornate (beaded ring, scrolls)', 'ornate gold (scalloped, filigree)'];
  const PAL = { 1: { star: '#f3e7c9', dark: '#3b2f22', ring: '#7a5a2a', letters: '#3b2f22', needle: '#b91c1c' }, 2: { star: '#ffffff', dark: '#111827', ring: '#111827', letters: '#111827', needle: '#ef4444' },
    3: { star: '#f8f1dc', dark: '#1e3a8a', ring: '#b8860b', letters: '#7f1d1d', needle: '#b91c1c' }, 4: { star: '#e5e7eb', dark: '#1f2937', ring: '#111827', letters: '#111827', needle: '#dc2626' },
    5: { star: '#e9dcc0', dark: '#5b4a2e', ring: '#8a6a3a', letters: '#4a3a22', needle: '#2b2118' }, 6: { star: '#ffffff', dark: '#2b2118', ring: '#2b2118', letters: '#2b2118', needle: '#2b2118' },
    7: { star: '#f5e6b8', dark: '#1e2a4a', ring: '#8a6a1a', letters: '#1e2a4a', needle: '#9f1239' }, 8: { star: '#f7d774', dark: '#5a3a12', ring: '#b8860b', letters: '#5a3a12', needle: '#7f1d1d' } };
  const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const txt = (x, y, s, size, col, font, rot = 0, weight = 'normal') => `<text x="${r2(x)}" y="${r2(y)}" font-family="${font}" font-size="${r2(size)}" font-weight="${weight}" fill="${col}" text-anchor="middle" dominant-baseline="central"${rot ? ` transform="rotate(${r2(rot)} ${r2(x)} ${r2(y)})"` : ''}>${s}</text>`;
  function rosePts(n, R, look) { const out = [], lv = (i) => (i % (n / 4) === 0 ? 0 : i % (n / 8) === 0 ? 1 : i % (n / 16) === 0 ? 2 : 3), LEN = [0.95, 0.7, 0.55, 0.44], W = look === 2 ? 0.11 : 0.24;
    for (let i = 0; i < n; i++) { const a = -90 + i * 360 / n, l = lv(i), L = R * LEN[l] * (look === 2 && l > 0 ? 0.8 : 1), half = 360 / Math.min(n, 8) / 2 * (l === 0 ? 1 : 0.85), r0 = L * W;
      out.push({ l, tip: pt(a, L), lt: pt(a - half, r0), rt: pt(a + half, r0), a }); }
    return out.sort((p, q) => q.l - p.l); }
  ABD_geo.addShape('compass', { l: 'Compass & sundial', grp: 'Geometry & maths', tip: 'A compass rose (4–32 points, N E S W, degree ring, heading needle) in classic, modern, nautical, heading-dial or engraved looks, or a sundial with hour lines, numerals and the gnomon’s shadow',
    wrap: (o, b) => { const c = Math.round(o.cut || 0); if (c === 1) return `<g transform="scale(2.2) translate(-94 -94)">${b}</g>`; if (c === 2) return `<g transform="translate(0 44)">${b}</g>`; return b; },   // fan: the quarter right-below the centre fills the picture; arch: the top half sits low in it
    mainPart: 'star', noLight: (o) => o.look === 2 || o.look === 6,
    pal: PAL[1],
    s: [['look', 'Look', 0, 0, LOOKS.length, '0 = by the seed; ' + LOOKS.map((l, i) => `${i + 1} ${l}`).join(', '), 1], ['points', 'Points', 0, 2, 3, '0 = 4, 1 = 8, 2 = 16, 3 = 32 points', 1],
      ['heading', 'Heading', 0, 0, 359, 'The needle’s heading in degrees (0 = north)', 1], ['letters', 'Letters', 0, 1, 2, '0 none, 1 N E S W, 2 with NE SE SW NW', 1], ['ticks', 'Degree ring', 0, 1, 1, 'A ring of degree ticks', 1],
      ['hour', 'Sundial hour', 6, 15, 18, 'Sundial: the hour the shadow shows (6 to 18)'], ['lat', 'Sundial latitude', 20, 45, 65, 'Sundial: the latitude the hour lines are drawn for'], ['frame', 'Frame', 0, 0, 2, '0 = by the seed, 1 round, 2 square (the rings, ticks, sundial plate and ornaments follow it)', 1], ['cut', 'Cut', 0, 0, 2, '0 whole; 1 corner fan (the quarter beside the centre, its centre in the top-left corner: for border corners); 2 half arch (the top half: for the middle of a side)', 1], ['dial', 'Compass or sundial', 0, 0, 2, '0 = by the seed, 1 compass, 2 sundial (any look: classic, modern, ornate rings round the hour lines)', 1], ['size', 'Size', 55, 76, 92, 'How big']],
    base(o, x) { const look = o.look || 1 + Math.floor(x.rs() * LOOKS.length), sq = o.frame ? o.frame === 2 : x.rs() < 0.35, dial = look === 5 || (o.dial ? o.dial === 2 : x.rs() < 0.3); SQ.on = sq;
      x.note('look', `${look} (${LOOKS[look - 1]})${dial ? ', sundial' : ''}${sq ? ', square' : ''}`, o.look ? 'slider' : 'by the seed');
      return { look, sq, dial, inner: { 4: 0.8, 7: 0.88, 8: 0.84 }[look] || 0.93, pal: PAL[look], n: [4, 8, 16, 32][o.points == null ? 2 : o.points] || 16 }; },
    parts: [
      { id: 'ring', l: 'Rings & ticks', tip: 'The rings, the degree ticks and the sundial plate (round or square)', draw: (x, c) => { const g = x.geo, R = x.o.size, lk = g.look; let s = ''; SQ.on = g.sq;
        if (g.dial && lk !== 5) s += x.F(ring(R * g.inner), lk === 4 ? '#f3f4f6' : lk === 2 ? '#ffffff' : mix2(x.colOf('star'), '#ffffff', 0.35));
        if (lk === 5) { s += x.F(ring(R), x.colOf('star')) + x.L(ring(R * 0.93), c, 1) + x.L(ring(R * 0.72), c, 0.6); return s; }
        if (lk === 2) { s += x.L(ring(R), c, 0.9); } else if (lk === 4) { s += x.F(ring(R) + ring(R * 0.8), c, ' fill-rule="evenodd"') + x.L(ring(R * 0.8), c, 0.6); }
        else if (lk === 7) { s += x.L(ring(R), c, 1.6) + x.L(ring(R * 0.9), c, 1); around(R * 0.95, SQ.on ? 96 : 72).forEach((p) => { s += x.F(`M${r2(p[0] - 1.3)} ${r2(p[1])}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z`, c); });
          [0, 90, 180, 270].forEach((a) => { const p = ptF(a - 90, R * 1.0), q = pt(a - 90, 1), t = [q[0] - cx, q[1] - cy], n = [-t[1], t[0]], w = R * 0.11;
            const P = (u, v) => `${r2(p[0] + t[0] * v + n[0] * u)} ${r2(p[1] + t[1] * v + n[1] * u)}`; s += x.L(`M${P(-w, 0)}C${P(-w, w * 0.9)} ${P(-w * 0.2, w * 0.9)} ${P(-w * 0.25, w * 0.4)}C${P(-w * 0.3, w * 0.1)} ${P(-w * 0.6, w * 0.2)} ${P(-w * 0.55, w * 0.45)}M${P(w, 0)}C${P(w, w * 0.9)} ${P(w * 0.2, w * 0.9)} ${P(w * 0.25, w * 0.4)}C${P(w * 0.3, w * 0.1)} ${P(w * 0.6, w * 0.2)} ${P(w * 0.55, w * 0.45)}`, c, 1.1); }); }
        else if (lk === 8) { s += x.F(scallop(R * 0.97, SQ.on ? 40 : 32, R * 0.06) + ring(R * 0.86), c, ' fill-rule="evenodd"') + x.L(ring(R * 0.86), x.colOf('dark'), 0.6);
          around(R * 0.915, SQ.on ? 40 : 32).forEach((p) => { s += x.F(`M${r2(p[0] - 1)} ${r2(p[1])}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z`, x.colOf('dark')); }); s += x.L(ring(R * 0.5), c, 0.5); }
        else { s += x.L(ring(R), c, lk === 6 ? 1.1 : 1.8) + x.L(ring(R * 0.94), c, 0.6) + (lk === 3 ? x.L(ring(R * 0.62), c, 0.6) : ''); }
        if (x.o.ticks !== 0 && lk !== 8 && !(g.dial && lk !== 4)) { let d = ''; const r1 = lk === 4 ? R * 0.8 : lk === 7 ? R * 0.9 : R * 0.94; for (let a = 0; a < 360; a += lk === 2 ? 2.5 : 5) { const big = a % 30 === 0, mid = a % 10 === 0, l = big ? 6 : mid ? 4 : 2.2, rr = rad(a - 90, r1), p = pt(a - 90, rr), q = pt(a - 90, rr + (lk === 4 ? l : -l)); d += `M${r2(p[0])} ${r2(p[1])}L${r2(q[0])} ${r2(q[1])}`; }
          s += x.L(d, lk === 4 ? x.colOf('star') : c, 0.5); }
        if (lk === 4) for (let a = 0; a < 360; a += 30) { const p = ptF(a - 90, R * 0.9); s += txt(p[0], p[1], a, R * 0.075, x.colOf('star'), 'Arial, sans-serif', a); }
        return s; } },
      { id: 'star', l: 'Rose (light halves)', tip: 'The compass points, light halves (sundial: hour lines)', draw: (x, c) => { const g = x.geo, R = x.o.size, lk = g.look; let s = '';
        if (g.dial) { SQ.on = g.sq; const R0 = R * (lk === 5 ? 1 : g.inner), modern = lk === 2 || lk === 4, G = [cx, cy + R0 * 0.45], sinp = Math.sin((x.o.lat || 45) * RAD), ink = x.colOf('dark');
          for (let h = 6; h <= 18; h++) { const th = Math.atan(sinp * Math.tan((h - 12) * 15 * RAD)) / RAD + (h < 6.01 ? -0.01 : 0), a = -90 + (Math.abs(h - 12) === 6 ? Math.sign(h - 12) * 90 : th); let rr = R0 * 0.93, p = [G[0] + Math.cos(a * RAD) * 300, G[1] + Math.sin(a * RAD) * 300];
            const dx = p[0] - G[0], dy = p[1] - G[1], A = dx * dx + dy * dy, B = 2 * (dx * (G[0] - cx) + dy * (G[1] - cy)), C = (G[0] - cx) ** 2 + (G[1] - cy) ** 2 - rr * rr, toBox = (h) => Math.min(dx > 1e-9 ? (cx + h - G[0]) / dx : dx < -1e-9 ? (cx - h - G[0]) / dx : 1e9, dy > 1e-9 ? (cy + h - G[1]) / dy : dy < -1e-9 ? (cy - h - G[1]) / dy : 1e9), t = SQ.on ? toBox(rr) : (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A), e = [G[0] + dx * t, G[1] + dy * t];
            s += x.L(`M${r2(G[0])} ${r2(G[1])}L${r2(e[0])} ${r2(e[1])}`, ink, h === 12 ? 0.9 : 0.5); const tq = SQ.on ? toBox(R0 * 0.83) : (-B + Math.sqrt(B * B - 4 * A * (C + rr * rr - (R0 * 0.83) ** 2))) / (2 * A); s += txt(G[0] + dx * tq, G[1] + dy * tq, modern ? String(h > 12 ? h - 12 : h) : ROMAN[(h + 12) % 12], R0 * (modern ? 0.09 : 0.085), lk === 4 ? '#111827' : x.colOf('letters'), modern ? 'Arial, Helvetica, sans-serif' : 'Georgia, serif', modern ? 0 : a + 90, modern ? 'bold' : 'normal'); }
          if (!modern) s += txt(cx, cy + R0 * 0.66, 'TEMPVS FVGIT', R0 * 0.07, x.colOf('letters'), 'Georgia, serif'); return s; }
        if (!g.dial) rosePts(g.n, R * (lk === 4 ? 0.62 : lk === 8 ? 0.84 : lk === 7 ? 0.86 : 0.9), lk).forEach((p) => { s += x.F(poly([[cx, cy], p.lt, p.tip], true), c) + (lk === 2 ? x.L(poly([[cx, cy], p.lt, p.tip, p.rt], true), x.colOf('dark'), 0.5) : ''); });
        return s; } },
      { id: 'dark', l: 'Rose (dark halves)', tip: 'The dark halves of the points (engraved: hatched); the sundial’s gnomon', draw: (x, c) => { const g = x.geo, R = x.o.size, lk = g.look; let s = '';
        if (g.dial) { const R = x.o.size * (lk === 5 ? 1 : g.inner), G = [cx, cy + R * 0.45], hr = x.o.hour == null ? 15 : x.o.hour, sinp = Math.sin((x.o.lat || 45) * RAD), th = Math.atan(sinp * Math.tan((hr - 12) * 15 * RAD)) / RAD, a = 90 - th, sh = [G[0] + Math.cos(a * RAD) * R * 0.75, G[1] + Math.sin(a * RAD) * R * 0.75];
          // the gnomon’s shadow falls opposite the sun: from the foot towards the hour line on the far side
          const sa = -90 + th, se = [G[0] + Math.cos(sa * RAD) * R * 0.95, G[1] + Math.sin(sa * RAD) * R * 0.95]; void sh;
          s += `<path d="M${r2(G[0] - 2.5)} ${r2(G[1])}L${r2(se[0])} ${r2(se[1])}L${r2(G[0] + 2.5)} ${r2(G[1])}Z" fill="#000" opacity="0.28"/>`;
          s += x.F(poly([[G[0] - 3, G[1]], [cx, cy - R * 0.32], [G[0] + 3, G[1]]], true), c) + x.L(`M${r2(cx)} ${r2(G[1])}L${r2(cx)} ${r2(cy - R * 0.32)}`, '#fff', 0.5); return s; }
        const hatch = lk === 6; if (hatch) s += `<pattern id="${x.uid}h" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V2.2" stroke="${c}" stroke-width="0.7"/></pattern>`;
        if (!g.dial) rosePts(g.n, R * (lk === 4 ? 0.62 : lk === 8 ? 0.84 : lk === 7 ? 0.86 : 0.9), lk).forEach((p) => { const d = poly([[cx, cy], p.tip, p.rt], true); s += lk === 2 ? `<path d="${d}" fill="${c}"/>` : hatch ? `<path d="${d}" fill="url(#${x.uid}h)"/>` + x.L(poly([[cx, cy], p.lt, p.tip, p.rt], true), c, 0.7) : x.F(d, c); });
        if (!g.dial && (lk === 1 || lk === 3 || lk === 6 || lk === 7 || lk === 8)) { const t = pt(-90, R * (lk === 8 ? 0.5 : 0.9) * 0.95 + 4), w = R * 0.05; s += x.F(`M${r2(t[0])} ${r2(t[1] - w * 2.6)}C${r2(t[0] + w * 1.1)} ${r2(t[1] - w * 1.4)} ${r2(t[0] + w * 0.6)} ${r2(t[1] - w * 0.3)} ${r2(t[0])} ${r2(t[1])}C${r2(t[0] - w * 0.6)} ${r2(t[1] - w * 0.3)} ${r2(t[0] - w * 1.1)} ${r2(t[1] - w * 1.4)} ${r2(t[0])} ${r2(t[1] - w * 2.6)}Z`
          + `M${r2(t[0] - w * 0.4)} ${r2(t[1] - w * 0.4)}C${r2(t[0] - w * 2)} ${r2(t[1] - w * 2.2)} ${r2(t[0] - w * 2.6)} ${r2(t[1] - w * 0.2)} ${r2(t[0] - w * 1.5)} ${r2(t[1] + w * 0.3)}Z` + `M${r2(t[0] + w * 0.4)} ${r2(t[1] - w * 0.4)}C${r2(t[0] + w * 2)} ${r2(t[1] - w * 2.2)} ${r2(t[0] + w * 2.6)} ${r2(t[1] - w * 0.2)} ${r2(t[0] + w * 1.5)} ${r2(t[1] + w * 0.3)}Z`, c); }
        if (!g.dial) s += x.F(circ(R * 0.035), c); return s; } },
      { id: 'letters', l: 'Letters', tip: 'N E S W (and NE SE SW NW)', draw: (x, c) => { const g = x.geo, R = x.o.size, lk = g.look; if (g.dial || x.o.letters === 0) return ''; let s = '';
        const font = lk === 2 || lk === 4 ? 'Arial, Helvetica, sans-serif' : 'Georgia, Times New Roman, serif', rr = lk === 4 ? R * 0.7 : R * 1.04 + 7, big = lk === 2 ? R * 0.11 : R * 0.13;
        ['N', 'E', 'S', 'W'].forEach((L, i) => { const p = pt(-90 + i * 90, lk === 4 ? rr : lk === 2 ? R * 0.8 : rr); s += txt(p[0], p[1], L, big, c, font, 0, lk === 2 ? 'bold' : 'normal'); });
        if (x.o.letters === 2) ['NE', 'SE', 'SW', 'NW'].forEach((L, i) => { const p = pt(-45 + i * 90, lk === 2 ? R * 0.8 : R * 0.75); s += txt(p[0], p[1], L, big * 0.55, c, font); });
        return s; } },
      { id: 'needle', l: 'Needle', tip: 'The heading needle (north half coloured)', draw: (x, c) => { const g = x.geo, R = x.o.size, lk = g.look; if (lk !== 2 && lk !== 4 && !x.o.heading) return ''; if (g.dial) return '';
        const a = (x.o.heading || 0) - 90, L = R * (lk === 4 ? 0.6 : 0.72), w = R * 0.07, tip = pt(a, L), tail = pt(a + 180, L), l = pt(a - 90, w), rr = pt(a + 90, w);
        return x.F(poly([tip, l, [cx, cy], rr], true), c) + x.F(poly([tail, l, [cx, cy], rr], true), lk === 6 ? '#fff' : '#f8fafc') + x.L(poly([tip, l, tail, rr], true), x.colOf('dark'), 0.5) + x.F(circ(R * 0.03), x.colOf('dark')); } },
    ] });
})();

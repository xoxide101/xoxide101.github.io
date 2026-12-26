/* ABDCraft shape plugin: WINGS. Butterflies and moths with real wing patterns (veins that follow the wing, eye spots,
   bands, edge dots, see-through windows, shimmer), seen from above or with the wings tilted; and other winged insects:
   bee, ladybird, dragonfly, beetle (scarab), firefly. Patterns are mirrored left and right, the seed changes the details. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape || !window.ABD_obj) return;
  const { r2, P } = ABD_geo.lib;
  const K = window.ABD_obj, { mix, lt, dk, rich, fill, clip, contact, glow, glint, tube, ell, pickOf, hash, poly, spline } = K;
  // species: label, fore colour, hind colour, edge colour, pattern (eye, band, tiger, monarch, glass, dots, plain, morpho), wing shape (0 round, 1 pointed, 2 tails, 3 moth)
  const SP = [['Monarch', '#f07d0c', '#f07d0c', '#141414', 'monarch', 1], ['Blue morpho', '#1f7bff', '#1f7bff', '#0b1630', 'morpho', 0], ['Swallowtail', '#f5d33a', '#f5d33a', '#141414', 'tiger', 2], ['Peacock', '#b3261e', '#b3261e', '#3a1410', 'eye', 0],
    ['Painted lady', '#f29b4a', '#e8853a', '#2a1a10', 'dots', 1], ['Cabbage white', '#f7f5ee', '#f3f1e8', '#3a3a3a', 'plain', 0], ['Glasswing', '#e9f2f7', '#e9f2f7', '#3b2416', 'glass', 1], ['Red admiral', '#1d1a1a', '#1d1a1a', '#1d1a1a', 'band', 1],
    ['Brimstone', '#e9e04a', '#e3da40', '#a39a20', 'plain', 1], ['Common blue', '#7fa8ff', '#7fa8ff', '#f4f4f4', 'dots', 0], ['Luna moth', '#b8e8a4', '#b8e8a4', '#8a6a3a', 'eye', 3], ['Atlas moth', '#b5532a', '#9a3f1e', '#f2d2a0', 'band', 3],
    ['Rainbow (fantasy)', '#ff5d8f', '#4cc9f0', '#2b1640', 'band', 0], ['Gold (fantasy)', '#d4a017', '#b8862f', '#5a3a0a', 'eye', 2], ['Bee', 0, 0, 0, 'bee', 0], ['Ladybird', 0, 0, 0, 'lady', 0], ['Dragonfly', 0, 0, 0, 'dragon', 0], ['Scarab beetle', 0, 0, 0, 'scarab', 0], ['Firefly', 0, 0, 0, 'firefly', 0]];
  ABD_geo.addShape('wings', { l: 'Butterflies & insects', grp: 'Butterflies & insects', tip: 'Butterflies and moths with real wing patterns (veins, eye spots, bands, glass windows, shimmer) and bees, ladybirds, dragonflies, scarabs, fireflies',
    mainPart: 'wing', noLight: () => true,
    pal: { shadow: '#000000', wing: '#f07d0c', pattern: '#141414', body: '#1d1a1a', shine: '#ffffff' },
    s: [['kind', 'Kind', 0, 0, SP.length, '0 = by the seed; ' + SP.map((p, i) => `${i + 1} ${p[0]}`).join(', '), 1],
      ['open', 'Wings open', 30, 100, 100, 'Seen from above (100) or tilted, wings partly closed'], ['size', 'Size', 50, 86, 98, 'How big, in % of the picture'], ['tilt', 'Tilt', -45, 0, 45, 'Turn it'],
      ['detail', 'Detail', 0, 60, 100, 'Veins, scales and small marks'], ['shadow', 'Shadow', 0, 1, 1, 'A soft shadow below (as if it rests on the page)', 1]],
    base(o, x) { const rs = x.rs, kind = pickOf(o.kind, SP.length, rs), sp = SP[kind - 1]; x.note('kind', sp[0], o.kind ? 'slider' : 'by the seed');
      return { kind, sp, S: 150 * o.size / 100, op: o.open / 100, det: o.detail / 100, sh: o.shadow, tilt: o.tilt, r: (i, j) => hash(kind, i, j, Math.round(o.seed || 0)) }; },
    wrap: (o, b, x) => (x.geo.tilt ? `<g transform="rotate(${r2(x.geo.tilt)} 100 100)">${b}</g>` : b),
    parts: [
      { id: 'shadow', l: 'Shadow', tip: 'A soft shadow under it', colourOnly: true, draw: (x) => { const g = x.geo; return g.sh ? contact(x, 106, 108, g.S * 0.8 * g.op, g.S * 0.4, 0.22) : ''; } },
      { id: 'wing', l: 'Wings', tip: 'The wings in their ground colour', draw: (x, c) => wings(x, x.geo, x.userCol('wing') ? c : null) },
      { id: 'pattern', l: 'Pattern', tip: 'Veins, eye spots, bands, edge dots and windows', draw: (x, c) => pattern(x, x.geo, x.userCol('pattern') ? c : null) },
      { id: 'body', l: 'Body', tip: 'Head, body and antennae', draw: (x, c) => body(x, x.geo, x.userCol('body') ? c : null) },
      { id: 'shine', l: 'Shine', tip: 'The shimmer on the wings and the gloss on shells and bodies', colourOnly: true, draw: (x) => shine(x, x.geo) },
    ] });
  // wing outlines for the right side (mirrored for the left), in units of S, from the body at (0,0)
  const FORE = [[[0, -0.06], [0.25, -0.42], [0.62, -0.62], [0.82, -0.52], [0.74, -0.2], [0.5, 0.02], [0.1, 0.04]], [[0, -0.06], [0.2, -0.45], [0.55, -0.7], [0.92, -0.66], [0.78, -0.35], [0.55, -0.04], [0.1, 0.04]],
    [[0, -0.06], [0.2, -0.45], [0.55, -0.68], [0.88, -0.62], [0.76, -0.3], [0.5, -0.02], [0.1, 0.04]], [[0, -0.06], [0.22, -0.4], [0.6, -0.62], [0.95, -0.55], [0.85, -0.22], [0.5, 0.02], [0.1, 0.04]]];
  const HIND = [[[0.05, 0.02], [0.45, 0.02], [0.66, 0.22], [0.6, 0.5], [0.34, 0.62], [0.1, 0.42]], [[0.05, 0.02], [0.42, 0], [0.6, 0.2], [0.52, 0.48], [0.28, 0.55], [0.08, 0.38]],
    [[0.05, 0.02], [0.45, 0.02], [0.6, 0.24], [0.5, 0.48], [0.36, 0.56], [0.33, 0.86], [0.27, 0.86], [0.24, 0.56], [0.08, 0.38]], [[0.05, 0.02], [0.42, 0.04], [0.48, 0.3], [0.38, 0.6], [0.3, 0.98], [0.22, 1.0], [0.2, 0.62], [0.06, 0.35]]];
  const isBug = (g) => g.kind >= 15;
  const wpts = (g, L, side, hind) => { const S = g.S * 0.62, op = g.op; return spline(L.map(([u, v]) => [100 + side * u * S * op, 100 + v * S - (hind ? 0 : 0) + S * 0.05]).concat([]), 6); };
  const close = (pts) => poly(pts, true);
  function wings(x, g, cu) { if (isBug(g)) return bugWings(x, g, cu); const sp = g.sp, sh = sp[5]; let s = '';
    [-1, 1].forEach((side) => { const hd = close(wpts(g, HIND[sh], side, 1)), fd = close(wpts(g, FORE[sh], side, 0));
      s += wingFill(x, g, hd, cu || sp[2], side, 1) + wingFill(x, g, fd, cu || sp[1], side, 0); });
    return s; }
  function wingFill(x, g, d, c, side, hind) { const sp = g.sp; if (x.mode !== 'colour') return x.F(d, c);
    if (sp[4] === 'glass') return `<path d="${d}" fill="${c}" fill-opacity="${rich(x) ? 0.28 : 0.4}" stroke="${sp[3]}" stroke-width="${r2(g.S * 0.03)}"/>`;
    if (!rich(x)) return x.F(d, c);
    const gr = K.radU(x, [[0, lt(c, 0.25)], [0.55, c], [1, dk(c, 0.35)]], 100, 100, g.S * 0.75);
    return K.defs(gr) + `<path d="${d}" fill="url(#${gr.id})" stroke="${dk(sp[3] || c, 0.1)}" stroke-width=".6"/>`; }
  function pattern(x, g, cu) { if (isBug(g)) return bugPattern(x, g, cu); const sp = g.sp, sh = sp[5], S = g.S * 0.62, op = g.op, edge = cu || sp[3]; let s = '';
    const M = (u, v, side) => [100 + side * u * S * op, 100 + v * S + S * 0.05];
    [-1, 1].forEach((side) => { const fd = close(wpts(g, FORE[sh], side, 0)), hd = close(wpts(g, HIND[sh], side, 1)); let f = '', h = '';
      // veins from the wing root
      const vein = (L, n, k) => { let d = ''; for (let i = 0; i < n; i++) { const p = L[1 + Math.floor(i * (L.length - 2) / n)], q = L[1 + Math.min(L.length - 2, Math.floor(i * (L.length - 2) / n) + 1)], t = 0.5, e = [(p[0] + q[0]) * t, (p[1] + q[1]) * t]; const a = M(L[0][0] + 0.04, L[0][1], side), b = M(e[0] * 0.98, e[1] * 0.98, side); d += `M${P(a[0], a[1])}Q${P((a[0] + b[0]) / 2 + side * S * 0.05, (a[1] + b[1]) / 2)} ${P(b[0], b[1])}`; } return d; };
      const vw = Math.max(0.4, S * 0.012 * (0.5 + g.det));
      if (sp[4] === 'monarch' || sp[4] === 'tiger' || sp[4] === 'glass') { f += x.L(vein(FORE[sh], 6), edge, vw * (sp[4] === 'monarch' ? 2.2 : 1.6)); h += x.L(vein(HIND[sh], 5), edge, vw * (sp[4] === 'monarch' ? 2 : 1.4)); }
      else if (g.det > 0.2) { f += x.L(vein(FORE[sh], 6), dk(sp[1], 0.4), vw * 0.6); h += x.L(vein(HIND[sh], 5), dk(sp[2], 0.4), vw * 0.6); }
      // borders: a dark edge band with white dots
      const band = (L, w) => x.L(close(wpts(g, L, side, 0)), edge, S * w);
      if (sp[4] !== 'plain' && sp[4] !== 'glass') { f += band(FORE[sh], sp[4] === 'morpho' ? 0.14 : 0.1); h += band(HIND[sh], sp[4] === 'morpho' ? 0.14 : 0.09); }
      const dots = (L, n, r, col) => { let d = ''; const pts = wpts(g, L, side, 0); for (let i = 1; i < n; i++) { const p = pts[Math.floor(pts.length * (0.1 + 0.6 * i / n))], c0 = M(0.25, 0, side), k = 0.9; d += x.F(ell(c0[0] + (p[0] - c0[0]) * k, c0[1] + (p[1] - c0[1]) * k, S * r, S * r), col); } return d; };
      if (['monarch', 'tiger', 'dots', 'band', 'eye'].includes(sp[4])) { f += dots(FORE[sh], 8, 0.018, '#fbfbf8'); h += dots(HIND[sh], 7, 0.016, '#fbfbf8'); }
      if (sp[4] === 'tiger') for (let i = 0; i < 4; i++) { const a = M(0.12 + i * 0.16, -0.62 + i * 0.05, side), b = M(0.05 + i * 0.12, -0.1, side); f += x.L(`M${P(a[0], a[1])}L${P(b[0], b[1])}`, edge, S * 0.06); }
      if (sp[4] === 'band') { const a = M(0.32, -0.6, side), b = M(0.7, -0.22, side), col = g.kind === 8 ? '#e8401c' : g.kind === 13 ? '#ffd166' : '#f2d2a0'; f += x.L(`M${P(a[0], a[1])}Q${P((a[0] + b[0]) / 2 - side * S * 0.06, (a[1] + b[1]) / 2 + S * 0.08)} ${P(b[0], b[1])}`, col, S * 0.09); h += x.L(close(wpts(g, HIND[sh].map(([u, v]) => [u * 0.82, v * 0.82]), side, 1)), g.kind === 8 ? '#e8401c' : col, S * 0.05);
        if (g.kind === 8) f += x.F(ell(...M(0.66, -0.52, side), S * 0.035, S * 0.03), '#fbfbf8'); }
      if (sp[4] === 'eye' || sp[4] === 'morpho' && false) { const e = M(0.55, -0.4, side), e2 = M(0.36, 0.34, side), ring = (p, r, cols) => cols.map((c, i) => x.F(ell(p[0], p[1], r * (1 - i * 0.25), r * (1 - i * 0.25)), c)).join('') + glint(x, p[0] - r * 0.25, p[1] - r * 0.25, r * 0.2);
        f += ring(e, S * 0.12, g.kind === 11 ? ['#f5d33a', '#8a3fc4', '#141414', '#f5f3ea'] : ['#141414', '#4a7bd8', '#f5d33a', '#141414']); h += ring(e2, S * 0.09, g.kind === 11 ? ['#f5d33a', '#8a3fc4', '#141414'] : ['#141414', '#4a7bd8', '#141414']); }
      if (sp[4] === 'dots') for (let i = 0; i < 5; i++) { const p = M(0.3 + hash(i, 1) * 0.35, -0.5 + hash(i, 2) * 0.4, side); f += x.F(ell(p[0], p[1], S * 0.04, S * 0.03), dk(sp[1], 0.6)); }
      if (sp[4] === 'plain' && g.kind === 6) f += x.F(ell(...M(0.82, -0.56, side), S * 0.07, S * 0.05), '#3a3a3a') + x.F(ell(...M(0.48, -0.3, side), S * 0.04, S * 0.04), '#3a3a3a');
      if (sp[4] === 'plain' && g.kind === 9) f += x.F(ell(...M(0.45, -0.3, side), S * 0.025, S * 0.025), '#e8701c');
      s += clip(x, fd, f) + clip(x, hd, h); });
    return s; }
  function body(x, g, cu) { if (isBug(g)) return bugBody(x, g, cu); const S = g.S * 0.62, c = cu || (g.kind === 6 || g.kind === 7 ? '#3a3a3a' : '#1d1a1a'); let s = '';
    s += tube(x, `M100 ${r2(100 - S * 0.1)}L100 ${r2(100 + S * 0.55)}`, c, S * 0.11) + fill(x, ell(100, 100 - S * 0.16, S * 0.075, S * 0.075), c, 'sphere');
    const ant = (sd) => `M${P(100 + sd * S * 0.03, 100 - S * 0.2)}Q${P(100 + sd * S * 0.12, 100 - S * 0.55)} ${P(100 + sd * S * 0.26, 100 - S * 0.68)}`;
    s += x.L(ant(-1) + ant(1), c, Math.max(0.6, S * 0.018)) + x.F(ell(100 - S * 0.26, 100 - S * 0.68, S * 0.022, S * 0.022), c) + x.F(ell(100 + S * 0.26, 100 - S * 0.68, S * 0.022, S * 0.022), c);
    if (g.det > 0.4 && x.mode === 'colour') for (let i = 0; i < 6; i++) s += `<path d="M${P(100 - S * 0.045, 100 + i * S * 0.08)}h${r2(S * 0.09)}" stroke="${lt(c, 0.35)}" stroke-width=".5"/>`;
    return s; }
  function shine(x, g) { if (!rich(x)) return ''; const S = g.S * 0.62;
    if (g.kind === 2) { let s = ''; [-1, 1].forEach((side) => { const fd = close(wpts(g, FORE[1 + 0 * g.sp[5]], side, 0)); });
      const gr = K.radU(x, [[0, '#a8f0ff', 0.7], [0.5, '#4fb2ff', 0.25], [1, '#4fb2ff', 0]], 100 - S * 0.35, 100 - S * 0.25, S * 0.6); s += K.defs(gr); [-1, 1].forEach((side) => { s += `<path d="${close(wpts(g, FORE[g.sp[5]], side, 0))}" fill="url(#${gr.id})" style="mix-blend-mode:screen"/>`; }); return s; }
    if (isBug(g) && (g.kind === 16 || g.kind === 18)) return glint(x, 100 - S * 0.2, 100 - S * 0.12, S * 0.08) + `<ellipse cx="${r2(100 - S * 0.18)}" cy="${r2(100 - S * 0.05)}" rx="${r2(S * 0.12)}" ry="${r2(S * 0.22)}" fill="#fff" fill-opacity=".28" transform="rotate(20 ${r2(100 - S * 0.18)} ${r2(100 - S * 0.05)})"/>`;
    return ''; }
  // ---- other insects
  function bugWings(x, g, cu) { const S = g.S * 0.62, k = g.kind; let s = '';
    const clear = (d) => (x.mode === 'colour' ? `<path d="${d}" fill="${cu || '#dff3ff'}" fill-opacity="${rich(x) ? 0.38 : 0.55}" stroke="#5a6e80" stroke-width=".7"/>` : x.F(d, '#fff'));
    if (k === 15) [-1, 1].forEach((sd) => { s += clear(ell(100 + sd * S * 0.32, 100 - S * 0.28, S * 0.3, S * 0.16).replace(/^/, '')) + clear(ell(100 + sd * S * 0.28, 100 - S * 0.05, S * 0.2, S * 0.11)); });
    if (k === 17) [-1, 1].forEach((sd) => { [[-0.2, 0], [0.05, 0.1]].forEach(([dy, ang], i) => { const L = spline([[100 + sd * S * 0.05, 100 + dy * S], [100 + sd * S * 0.5, 100 + dy * S - S * 0.1], [100 + sd * S * 1.0, 100 + dy * S - S * 0.02 + i * S * 0.08], [100 + sd * S * 0.95, 100 + dy * S + S * 0.07 + i * S * 0.08], [100 + sd * S * 0.4, 100 + dy * S + S * 0.07], [100 + sd * S * 0.05, 100 + dy * S + S * 0.04]], 6); s += clear(poly(L, true)); if (g.det > 0.3) { let v = ''; for (let j = 1; j < 9; j++) { const px = 100 + sd * S * (0.1 + j * 0.1); v += `M${P(px, 100 + dy * S - S * 0.06)}l${r2(sd * S * 0.02)} ${r2(S * 0.12)}`; } s += x.L(v, '#5a6e80', 0.4); } }); });
    if (k === 19) [-1, 1].forEach((sd) => { s += clear(ell(100 + sd * S * 0.22, 100 - S * 0.12, S * 0.24, S * 0.12)); });
    return s; }
  function bugPattern(x, g, cu) { const S = g.S * 0.62, k = g.kind; let s = '';
    if (k === 16) { const sh = ell(100, 100 + S * 0.05, S * 0.48, S * 0.52); s += fill(x, sh, cu || '#d62828', 'dome') + x.L(`M100 ${r2(100 - S * 0.47)}V${r2(100 + S * 0.57)}`, '#141414', S * 0.03);
      [[-0.22, -0.1, 0.1], [0.22, -0.1, 0.1], [-0.28, 0.22, 0.09], [0.28, 0.22, 0.09], [-0.12, 0.4, 0.07], [0.12, 0.4, 0.07]].forEach(([dx, dy, r]) => { s += x.F(ell(100 + dx * S, 100 + dy * S, r * S, r * S), '#141414'); }); }
    if (k === 18) { const sh = `M${P(100, 100 - S * 0.25)}C${P(100 + S * 0.48, 100 - S * 0.3)} ${P(100 + S * 0.5, 100 + S * 0.55)} ${P(100, 100 + S * 0.68)}C${P(100 - S * 0.5, 100 + S * 0.55)} ${P(100 - S * 0.48, 100 - S * 0.3)} ${P(100, 100 - S * 0.25)}Z`;
      s += fill(x, sh, cu || '#1f8a5a', 'dome') + (x.mode === 'colour' ? clip(x, sh, `<path d="${sh}" fill="#c77dff" fill-opacity=".35" transform="translate(${r2(S * 0.12)} ${r2(S * 0.1)})" style="mix-blend-mode:screen"/>`) : '') + x.L(`M100 ${r2(100 - S * 0.25)}V${r2(100 + S * 0.68)}`, '#0b2a1a', S * 0.02); }
    return s; }
  function bugBody(x, g, cu) { const S = g.S * 0.62, k = g.kind; let s = ''; const legs = (y0, n, len, c) => { let d = ''; for (let i = 0; i < n; i++) { const y = y0 + i * S * 0.12; [-1, 1].forEach((sd) => { d += `M${P(100 + sd * S * 0.1, y)}l${r2(sd * S * len)} ${r2(-S * 0.05 + i * S * 0.06)}l${r2(sd * S * len * 0.6)} ${r2(S * 0.12)}`; }); } return x.L(d, c, Math.max(0.6, S * 0.025)); };
    if (k === 15) { s += legs(100, 3, 0.18, '#1d1a1a'); const bd = ell(100, 100 + S * 0.18, S * 0.24, S * 0.36); let st = ''; for (let i = 0; i < 4; i++) st += `<rect x="60" y="${r2(100 + S * (-0.08 + i * 0.16))}" width="80" height="${r2(S * 0.08)}" fill="#1d1a1a"/>`;
      s += fill(x, bd, cu || '#f5b700', 'sphere') + clip(x, bd, x.mode === 'colour' ? st : '') + (x.mode !== 'colour' ? x.L(`M${P(100 - S * 0.22, 100 + S * 0.1)}h${r2(S * 0.44)}M${P(100 - S * 0.22, 100 + S * 0.28)}h${r2(S * 0.44)}`, null, S * 0.06) : '') + fill(x, ell(100, 100 - S * 0.16, S * 0.15, S * 0.12), '#3a2a10', 'sphere') + fill(x, ell(100, 100 - S * 0.33, S * 0.12, S * 0.1), '#1d1a1a', 'sphere') + x.L(`M${P(100 - S * 0.04, 100 - S * 0.4)}q${r2(-S * 0.08)} ${r2(-S * 0.14)} ${r2(-S * 0.15)} ${r2(-S * 0.16)}M${P(100 + S * 0.04, 100 - S * 0.4)}q${r2(S * 0.08)} ${r2(-S * 0.14)} ${r2(S * 0.15)} ${r2(-S * 0.16)}`, '#1d1a1a', S * 0.02) + x.F(`M100 ${r2(100 + S * 0.54)}l${r2(-S * 0.03)} ${r2(-S * 0.04)}h${r2(S * 0.06)}Z`, '#1d1a1a'); }
    if (k === 16 || k === 18) { s += legs(100 - S * 0.05, 3, 0.45, '#141414') + fill(x, ell(100, 100 - S * 0.5, S * 0.18, S * 0.12), '#141414', 'sphere'); if (k === 16) s += x.F(ell(100 - S * 0.08, 100 - S * 0.52, S * 0.04, S * 0.03), '#fbfbf8') + x.F(ell(100 + S * 0.08, 100 - S * 0.52, S * 0.04, S * 0.03), '#fbfbf8'); s += x.L(`M${P(100 - S * 0.06, 100 - S * 0.6)}q${r2(-S * 0.08)} ${r2(-S * 0.12)} ${r2(-S * 0.16)} ${r2(-S * 0.1)}M${P(100 + S * 0.06, 100 - S * 0.6)}q${r2(S * 0.08)} ${r2(-S * 0.12)} ${r2(S * 0.16)} ${r2(-S * 0.1)}`, '#141414', S * 0.02); }
    if (k === 17) { const c = cu || '#1f8ab5'; s += tube(x, `M100 ${r2(100 - S * 0.12)}L100 ${r2(100 + S * 0.95)}`, c, S * 0.07) + fill(x, ell(100, 100 - S * 0.08, S * 0.09, S * 0.13), c, 'sphere') + fill(x, ell(100, 100 - S * 0.26, S * 0.1, S * 0.08), dk(c, 0.2), 'sphere');
      if (x.mode === 'colour') { let d = ''; for (let i = 1; i < 10; i++) d += `M${P(100 - S * 0.035, 100 + i * S * 0.1)}h${r2(S * 0.07)}`; s += x.L(d, dk(c, 0.45), 0.6); } s += x.F(ell(100 - S * 0.06, 100 - S * 0.29, S * 0.05, S * 0.05), '#0b3a2a') + x.F(ell(100 + S * 0.06, 100 - S * 0.29, S * 0.05, S * 0.05), '#0b3a2a'); }
    if (k === 19) { s += legs(100, 3, 0.16, '#2a2018'); const bd = ell(100, 100 + S * 0.15, S * 0.14, S * 0.34); s += fill(x, bd, '#3a2a1a', 'sphere') + glow(x, 100, 100 + S * 0.36, S * 0.5, '#d6ff4a', 0.8) + fill(x, ell(100, 100 + S * 0.36, S * 0.12, S * 0.14), '#e9ff7a', 'flat') + fill(x, ell(100, 100 - S * 0.25, S * 0.1, S * 0.08), '#e8401c', 'sphere'); }
    return s; }
  window.ABD_wings = { SP: SP.map((p) => p[0]) };
})();

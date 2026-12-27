/* ABDGCraft shape plugin: SKETCH & SILHOUETTE (2026-12-26). Our own originals in two popular pack styles.
   1. Tree branch (silhouette): grown, not drawn: a limb that bends with two slow waves, side shoots that alternate,
      thinning to twigs; bare, leafy, sparse, willow, blossom or berries. From a corner (tree branch), from the side
      (sprig) or a small tree on its own trunk. All one ink, like a cut silhouette, or natural colours.
   2. Plumeria (line art): five petals turning like a propeller, each tucked over the next all the way round (the last
      one tucks under the first, as on the real flower), a creased middle and a small throat; 1–5 flowers with long
      veined leaves and buds; bold, medium or fine ink, or colour (white to a golden heart).
   Natural drift, never jitter. Settings are the usual zero-centred sliders. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape || !window.ABD_obj) return;
  const { r2, P } = ABD_geo.lib;
  const { pickOf, poly } = window.ABD_obj;
  const TAU = Math.PI * 2, RAD = Math.PI / 180, cs = Math.cos, sn = Math.sin;
  const wave = (sd, i, amp) => amp * (0.65 * sn(i * 0.83 + sd * 1.7) + 0.35 * sn(i * 2.21 + sd * 0.9));
  const leafD = (x, y, a, L, W) => { const c = cs(a), s = sn(a), q = (u, v) => P(x + u * c - v * s, y + u * s + v * c);
    return `M${q(0, 0)}Q${q(L * 0.45, -W)} ${q(L, 0)}Q${q(L * 0.45, W)} ${q(0, 0)}Z`; };

  // ================================================================ 1. TREE BRANCH
  const BKIND = ['bare twigs', 'leafy', 'sparse leaves', 'willow', 'blossom', 'berries'];
  const BFORM = ['tree branch (from a corner)', 'sprig (from the side)', 'small tree'];
  function growBranch(o, rs) {
    const kind = pickOf(o.kind, BKIND.length, rs), form = pickOf(o.form, BFORM.length, rs), dens = o.dens / 100, gn = o.gnarl / 100, sd = 1 + rs() * 50;
    const limbs = [], leaves = [], dots = [], cuts = [], veins = [];
    const leafy = kind !== 1, lDepth = kind === 3 ? 2 : 1, maxD = form === 2 ? 4 : 5;
    function grow(x, y, a, len, w, d, side) {
      const n = Math.max(3, Math.round(len / 5)), J = [[x, y]], A = [a], bend = (rs() - 0.5) * 0.5 * (0.4 + gn), up = d === 0 ? 0.004 : 0.012, my = sd + d * 7 + rs() * 9;
      for (let i = 1; i <= n; i++) { let aa = A[i - 1] + bend / n * 3 + wave(my, i, 0.09 + gn * 0.16);
        if (kind === 4 && d > 0) aa += (Math.PI / 2 - aa) * 0.06 * (d / maxD);   // willow: the twigs droop
        else aa += (-Math.PI / 2 - aa) * up;
        A.push(aa); const p = J[i - 1]; J.push([p[0] + cs(aa) * len / n, p[1] + sn(aa) * len / n]); }
      const wd = (t) => Math.max(0.25, w * (1 - t * 0.62));
      const Lf = [], Rt = []; J.forEach((p, i) => { const t = i / n, nx = -sn(A[i]), ny = cs(A[i]), ww = wd(t); Lf.push([p[0] + nx * ww, p[1] + ny * ww]); Rt.push([p[0] - nx * ww, p[1] - ny * ww]); });
      const e = J[n], ea = A[n], ew = wd(1), tip = []; for (let k = 1; k < 6; k++) { const q = ea + Math.PI / 2 - Math.PI * k / 6; tip.push([e[0] + cs(q) * ew, e[1] + sn(q) * ew]); }
      limbs.push(Lf.concat(tip, Rt.slice().reverse()));
      if (w > 3.2) for (let gq = 0; gq < (w > 6 ? 2 : 1); gq++) { const off = (gq - (w > 6 ? 0.5 : 0)) * 0.5 + wave(my, gq + 4, 0.12), t0 = 0.08 + rs() * 0.2, t1 = Math.min(0.9, t0 + 0.35 + rs() * 0.3), G = [];
        for (let i = Math.round(t0 * n); i <= Math.round(t1 * n); i++) { const nx = -sn(A[i]), ny = cs(A[i]), ww = wd(i / n) * off; G.push([J[i][0] + nx * ww, J[i][1] + ny * ww]); }
        if (G.length > 2) cuts.push({ pts: G, w: Math.max(0.5, w * 0.1) }); }
      if (d >= maxD || len < 6) { if (leafy) leafAt(e[0], e[1], ea, 1, d); return; }
      const kids = Math.round((2 + dens * 4) * (d === 0 ? 1.6 : 1) * (form === 2 && d === 0 ? 1.4 : 1)); let sideK = side || (rs() < 0.5 ? 1 : -1);
      for (let k = 0; k < kids; k++) { const t = 0.22 + 0.74 * (k + 0.3 + rs() * 0.5) / kids, i = Math.min(n - 1, Math.round(t * n)), p = J[i]; sideK = -sideK;
        const ca = A[i] + sideK * (0.42 + rs() * 0.45) * (kind === 4 ? 0.8 : 1), cl = len * (0.42 + rs() * 0.3) * (1 - t * 0.35) * (d === 0 ? 1.05 : 1), cw = wd(t) * (0.48 + rs() * 0.18);
        grow(p[0], p[1], ca, cl, cw, d + 1, sideK); }
      if (leafy && d >= maxD - lDepth) for (let i = 2; i < n; i += kind === 3 ? 5 : 4) leafAt(J[i][0], J[i][1], A[i], i % 4 < 2 ? 1 : -1, d);
    }
    function leafAt(x, y, a, sg, d) {
      if (kind === 6) { if (rs() < 0.5) for (let b = 0; b < 3 + Math.floor(rs() * 4); b++) dots.push([x + cs(a + sg + b) * (2 + b * 1.1), y + sn(a + sg + b) * (2 + b * 1.1) + b * 1.2, 2 + rs() * 0.8, 'b']); return; }
      if (kind === 5) { if (rs() < 0.3) dots.push([x, y, 4.5 + rs() * 2.5, 'f']); return; }
      if (rs() < (kind === 3 ? 0.55 : 0.25)) return;
      const L = kind === 4 ? 13 + rs() * 6 : 11 + rs() * 5, W = kind === 4 ? 1.4 : L * (0.3 + rs() * 0.08), la = kind === 4 ? Math.PI / 2 + wave(x, y, 0.25) : a + sg * (0.55 + rs() * 0.3);
      leaves.push({ d: leafD(x, y, la, L, W), v: kind !== 4 && L > 12 ? `M${P(x + cs(la) * L * 0.14, y + sn(la) * L * 0.14)}L${P(x + cs(la) * L * 0.72, y + sn(la) * L * 0.72)}` : '' }); }
    if (form === 1) grow(10, 150, -14 * RAD, 170, 9 * o.thick / 60, 0, 0);
    else if (form === 2) grow(18, 120, -22 * RAD, 150, 4 * o.thick / 60, 1, 0);
    else { const tw = 8 * o.thick / 60; grow(100, 192, -90 * RAD, 70, tw, 0, 0); const fl = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = 192 - 18 * t, ww = tw * (1 + 1.4 * Math.pow(1 - t, 2.2)); fl.push([100 - ww, y]); } for (let i = 12; i >= 0; i--) { const t = i / 12, y = 192 - 18 * t, ww = tw * (1 + 1.4 * Math.pow(1 - t, 2.2)); fl.push([100 + ww, y]); } limbs.push(fl.reverse()); }
    // fit into the art box
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; limbs.forEach((L) => L.forEach(([a, b]) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); }));
    x0 -= 8; y0 -= 8; x1 += 8; const sc = 184 / Math.max(x1 - x0, y1 - y0), ox = 100 - (x0 + x1) / 2 * sc, oy = 192 - y1 * sc, M = ([a, b]) => [ox + a * sc, oy + b * sc];
    const mirror = o.lean > 0 ? (p) => [200 - p[0], p[1]] : (p) => p;
    return { kind, form, sc, ox, oy, mirror, cuts: cuts.map((c) => ({ pts: c.pts.map((p) => mirror(M(p))), w: c.w * sc })), veins: veins.map((v) => v.map((p) => mirror(M(p)))), limbs: limbs.map((L) => L.map((p) => mirror(M(p)))), leaves, dots: dots.map(([a, b, r, t]) => { const [u, v] = mirror(M([a, b])); return [u, v, r * sc, t]; }) };
  }
  const tfLeaves = (g) => `<g transform="${g.mirror([1, 0])[0] > 100 ? `translate(200 0) scale(-1 1) ` : ''}translate(${r2(g.ox)} ${r2(g.oy)}) scale(${r2(g.sc)})">`;
  ABD_geo.addShape('branch', { l: 'Tree branch (silhouette)', grp: 'Trees & branches', tip: 'A grown tree branch: bare twigs, leafy, sparse, willow, blossom or berries; from a corner, from the side or a small tree. One ink like a cut silhouette, or natural colours',
    mainPart: 'branch', noLight: () => true, pal: { branch: '#1d1a17', leaves: '#1d1a17', blossom: '#1d1a17' },
    s: [['kind', 'Kind', 0, 0, BKIND.length, '0 = by the seed; ' + BKIND.map((k, i) => `${i + 1} ${k}`).join(', '), 1],
      ['form', 'Form', 0, 0, BFORM.length, '0 = by the seed; ' + BFORM.map((k, i) => `${i + 1} ${k}`).join(', '), 1],
      ['dens', 'Branching', 0, 50, 100, 'How many side shoots'], ['gnarl', 'Gnarl', 0, 40, 100, 'How much the limbs bend and wander'],
      ['thick', 'Thickness', 20, 60, 100, 'How thick the main limb is'], ['natural', 'Colours', 0, 0, 1, '0 one ink (silhouette), 1 natural colours (bark, leaves, blossom)', 1],
      ['cuts', 'White cuts', 0, 1, 1, 'White cut lines: grooves in the bark, veins in the leaves, the hearts of the blossom (the bold black-and-white look)', 1],
      ['lean', 'Lean', -1, -1, 1, 'Which way it grows: − to the right, + to the left', 1]],
    base(o, x) { const g = growBranch(o, x.rs); x.note('kind', BKIND[g.kind - 1], o.kind ? 'slider' : 'by the seed'); x.note('form', BFORM[g.form - 1], o.form ? 'slider' : 'by the seed'); return g; },
    parts: [
      { id: 'branch', l: 'Branch', tip: 'The limb, side shoots and twigs', draw: (x, c) => `<path fill-rule="nonzero" d="${x.geo.limbs.map((L) => poly(L, true)).join('')}" fill="${x.o.natural ? (x.mode === 'colour' ? '#4a3527' : c) : c}"/>`
          + (x.o.cuts !== 0 ? x.geo.cuts.map((g) => `<path d="${poly(g.pts, false)}" fill="none" stroke="#ffffff" stroke-width="${r2(g.w)}" stroke-linecap="round"/>`).join('') : '') },
      { id: 'leaves', l: 'Leaves', tip: 'The leaves', draw: (x, c) => (x.geo.leaves.length ? `${tfLeaves(x.geo)}${x.geo.leaves.map((l) => `<path d="${l.d}" fill="${x.o.natural && x.mode === 'colour' ? (x.geo.kind === 4 ? '#7aa83a' : '#3f7d32') : c}"/>` + (x.o.cuts !== 0 && l.v ? `<path d="${l.v}" fill="none" stroke="#ffffff" stroke-width="0.75" stroke-linecap="round"/>` : '')).join('')}</g>` : '') },
      { id: 'blossom', l: 'Blossom & berries', tip: 'Blossom or berries on the twigs', draw: (x, c) => x.geo.dots.map(([u, v, r, t]) => { const col = x.o.natural && x.mode === 'colour' ? (t === 'b' ? '#b3122e' : '#f6b6c8') : c;
          if (t === 'b') return `<circle cx="${r2(u)}" cy="${r2(v)}" r="${r2(r)}" fill="${col}"/>`;
          let s = ''; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + u; s += `<ellipse cx="${r2(u + cs(a) * r * 0.62)}" cy="${r2(v + sn(a) * r * 0.62)}" rx="${r2(r * 0.55)}" ry="${r2(r * 0.42)}" transform="rotate(${r2(a / RAD)} ${r2(u + cs(a) * r * 0.62)} ${r2(v + sn(a) * r * 0.62)})" fill="${col}" stroke="#ffffff" stroke-width="${r2(r * 0.1)}"/>`; }
          return s + `<circle cx="${r2(u)}" cy="${r2(v)}" r="${r2(r * 0.24)}" fill="${x.o.cuts !== 0 ? '#ffffff' : col}"/>`; }).join('') },
    ] });

  // ================================================================ 2. PLUMERIA (line art)
  const INK = [['bold', 3], ['medium', 1.9], ['fine', 1.1]];
  function petalD(cx, cy, a, L, sq, rot, tw) {   // one petal along angle a, leading edge bulging (the pinwheel)
    const c = cs(rot), s = sn(rot), q = (u, v) => { const X = u * cs(a) - v * sn(a), Y = (u * sn(a) + v * cs(a)) * sq; return P(cx + X * c - Y * s, cy + X * s + Y * c); };
    return `M${q(0, 0)}C${q(L * 0.1, -L * 0.26)} ${q(L * 0.42, -L * (0.5 + tw))} ${q(L * 0.78, -L * (0.36 + tw * 0.6))}C${q(L * 1.02, -L * 0.27)} ${q(L * 1.08, L * 0.02)} ${q(L * 0.92, L * 0.17)}C${q(L * 0.72, L * 0.34)} ${q(L * 0.36, L * 0.3)} ${q(0, 0)}Z`; }
  function flower(x, f, col, ink, lw, uid) { const { cx, cy, L, rot, sq, tw, dir } = f, A = (i) => dir * i * TAU / 5 + rot * 0.3;
    const ds = [0, 1, 2, 3, 4].map((i) => petalD(cx, cy, A(i), L, sq, rot, tw));
    const fill = x.mode === 'colour' && col ? `url(#${uid}g)` : '#ffffff';
    let s = col && x.mode === 'colour' ? `<radialGradient id="${uid}g" gradientUnits="userSpaceOnUse" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(L)}"><stop offset="0" stop-color="#f2b705"/><stop offset="0.38" stop-color="${col[1]}"/><stop offset="1" stop-color="${col[0]}"/></radialGradient>` : '';
    const st = `stroke="${ink}" stroke-width="${r2(lw)}" stroke-linejoin="round" stroke-linecap="round"`;
    ds.forEach((d) => { s += `<path d="${d}" fill="${fill}" ${st}/>`; });
    // the first petal tucks over the last one, as on the real flower: redraw it inside the wedge between them
    const w0 = A(0), w1 = A(0) - dir * TAU / 5, R = L * 1.3, wp = (an) => { const X = R * cs(an), Y = R * sn(an) * sq; return P(cx + X * cs(rot) - Y * sn(rot), cy + X * sn(rot) + Y * cs(rot)); };
    s += `<clipPath id="${uid}c"><path d="M${P(cx, cy)}L${wp(w0 + dir * 0.35)}L${wp((w0 + w1) / 2)}L${wp(w1)}Z"/></clipPath><path d="${ds[0]}" fill="${fill}" ${st} clip-path="url(#${uid}c)"/>`;
    // creases and the throat
    const cr = [0, 1, 2, 3, 4].map((i) => { const a = A(i) - dir * 0.08, q = (u, v) => { const X = u * cs(a) - v * sn(a), Y = (u * sn(a) + v * cs(a)) * sq; return P(cx + X * cs(rot) - Y * sn(rot), cy + X * sn(rot) + Y * cs(rot)); };
      return `M${q(L * 0.12, 0)}Q${q(L * 0.35, -L * 0.06)} ${q(L * 0.56, -L * 0.02)}`; }).join('');
    s += `<path d="${cr}" fill="none" stroke="${ink}" stroke-width="${r2(lw * 0.5)}" stroke-linecap="round" opacity="0.8"/>`;
    s += `<ellipse cx="${r2(cx)}" cy="${r2(cy)}" rx="${r2(L * 0.07)}" ry="${r2(L * 0.07 * sq)}" fill="${x.mode === 'colour' && col ? '#e9a200' : '#ffffff'}" ${st}/>`;
    return s; }
  function leafLine(L0, ink, lw, fillC) { const { x0, y0, a, L, W } = L0, c = cs(a), s = sn(a), q = (u, v) => P(x0 + u * c - v * s, y0 + u * s + v * c);
    let d = `M${q(0, 0)}C${q(L * 0.25, -W)} ${q(L * 0.7, -W * 0.9)} ${q(L, 0)}C${q(L * 0.7, W * 0.9)} ${q(L * 0.25, W)} ${q(0, 0)}Z`, v = `M${q(0, 0)}L${q(L * 0.96, 0)}`;
    for (let i = 1; i < 7; i++) { const u = L * i / 7.5, h = W * 0.8 * sn(Math.PI * i / 7.5); v += `M${q(u, 0)}Q${q(u + L * 0.05, -h * 0.5)} ${q(u + L * 0.1, -h)}M${q(u, 0)}Q${q(u + L * 0.05, h * 0.5)} ${q(u + L * 0.1, h)}`; }
    return `<path d="${d}" fill="${fillC}" stroke="${ink}" stroke-width="${r2(lw)}" stroke-linejoin="round"/><path d="${v}" fill="none" stroke="${ink}" stroke-width="${r2(lw * 0.45)}" stroke-linecap="round"/>`; }
  const PCOL = [['white', '#ffffff', '#fffbe8'], ['pink', '#f48fb1', '#fde0ea'], ['sunset', '#ff9e80', '#ffe0b2'], ['red', '#d81b48', '#f8bbd0'], ['yellow', '#fff176', '#fffde7']];
  ABD_geo.addShape('plumeria', { l: 'Plumeria (line art)', grp: 'Flowers: line art', tip: 'Plumeria (frangipani) in line art: five pinwheel petals tucked over each other, creases and a throat; 1–5 flowers with long veined leaves and buds; bold, medium or fine ink, or colour',
    mainPart: 'flowers', noLight: () => true, pal: { leaves: '#ffffff', flowers: '#ffffff', ink: '#1d1a17' },
    s: [['count', 'Flowers', 0, 0, 5, '0 = by the seed; how many flowers', 1], ['leaves', 'Leaves', 0, 0, 4, '0 = by the seed; how many leaves behind', 1],
      ['buds', 'Buds', 0, 0, 3, 'Closed buds (spirals)', 1], ['ink', 'Ink', 0, 0, INK.length, '0 = by the seed; ' + INK.map((k, i) => `${i + 1} ${k[0]}`).join(', '), 1],
      ['colour', 'Colour', 0, 0, PCOL.length, '0 line art (white); ' + PCOL.map((k, i) => `${i + 1} ${k[0]}`).join(', ') + ' (with Colours: colour)', 1],
      ['turn', 'Turn', -1, 1, 1, 'Which way the petals turn', 1], ['size', 'Size', 50, 85, 100, 'How big']],
    base(o, x) { const rs = x.rs, n = o.count || [1, 1, 2, 3, 3, 5][Math.floor(rs() * 6)], nl = o.leaves == null || o.leaves === 0 ? Math.floor(rs() * 4) : o.leaves, ink = INK[o.ink ? pickOf(o.ink, INK.length, rs) - 1 : [0, 1, 1, 2][Math.floor(rs() * 4)]], k = o.size / 85, sd = rs() * 40;
      const spots = { 1: [[0, 0]], 2: [[-0.32, 0.12], [0.34, -0.14]], 3: [[-0.36, 0.16], [0.36, 0.12], [0, -0.3]], 4: [[-0.36, 0.2], [0.36, 0.2], [-0.2, -0.32], [0.28, -0.3]], 5: [[0, 0], [-0.46, 0.18], [0.46, 0.14], [-0.22, -0.42], [0.3, -0.4]] }[n];
      const L = (n === 1 ? 62 : n <= 3 ? 44 : 36) * k;
      const fl = spots.map(([u, v], i) => ({ cx: 100 + u * 120 * k + wave(sd, i, 5), cy: 104 + v * 120 * k + wave(sd + 3, i, 5), L: L * (1 + wave(sd + 6, i, 0.1)), rot: rs() * TAU, sq: 0.72 + rs() * 0.28, tw: 0.04 + rs() * 0.06, dir: o.turn < 0 ? -1 : 1 }));
      const lv = Array.from({ length: nl }, (_, i) => { const a = -Math.PI / 2 + (i - (nl - 1) / 2) * 0.95 + Math.PI + wave(sd, i + 9, 0.2); return { x0: 100, y0: 104, a: a + (i % 2 ? 0.5 : -0.5) * (nl === 1 ? 0 : 1) + (nl === 1 ? -0.6 : 0), L: 92 * k, W: 17 * k }; });
      const bd = Array.from({ length: o.buds || 0 }, (_, i) => ({ x: 100 + (i - 1) * 34 * k, y: 104 - 82 * k + Math.abs(i - 1) * 12 * k, a: -Math.PI / 2 + (i - 1) * 0.35 }));
      x.note('ink', ink[0], o.ink ? 'slider' : 'by the seed'); return { fl, lv, bd, lw: ink[1] * (o.size / 85), col: o.colour ? PCOL[o.colour - 1].slice(1) : null }; },
    parts: [
      { id: 'leaves', l: 'Leaves', tip: 'Long leaves with a midrib and veins', draw: (x, c) => { const g = x.geo, ink = x.mode === 'colour' && g.col ? '#2f5d2a' : x.colOf ? x.colOf('ink') : '#1d1a17', f = x.mode === 'colour' && g.col ? '#6aa84f' : c;
          return g.lv.map((L) => leafLine(L, ink, g.lw, f)).join('') + g.bd.map((b) => { const q = (u, v) => P(b.x + u * cs(b.a) - v * sn(b.a), b.y + u * sn(b.a) + v * cs(b.a)), s = 9 * g.lw / 1.9 + 6;
            return `<path d="M${q(-s * 2.4, 0)}L${q(0, 0)}" stroke="${ink}" stroke-width="${r2(g.lw)}" fill="none"/><path d="M${q(0, -s * 0.45)}C${q(s * 1.2, -s * 0.5)} ${q(s * 2.2, -s * 0.2)} ${q(s * 2.6, 0)}C${q(s * 2.2, s * 0.3)} ${q(s * 1.2, s * 0.5)} ${q(0, s * 0.45)}Z" fill="${x.mode === 'colour' && g.col ? g.col[0] : '#ffffff'}" stroke="${ink}" stroke-width="${r2(g.lw)}" stroke-linejoin="round"/><path d="M${q(s * 0.3, s * 0.4)}Q${q(s * 1.4, -s * 0.1)} ${q(s * 2.5, -s * 0.05)}" stroke="${ink}" stroke-width="${r2(g.lw * 0.5)}" fill="none"/>`; }).join(''); } },
      { id: 'flowers', l: 'Flowers', tip: 'The plumeria flowers', draw: (x) => { const g = x.geo, ink = x.colOf ? x.colOf('ink') : '#1d1a17', i2 = x.mode === 'colour' && g.col ? '#7a5a3a' : ink;
          return g.fl.map((f, i) => flower(x, f, g.col, i2, g.lw, x.uid + 'pl' + i)).join(''); } },
      { id: 'ink', l: 'Ink', tip: 'The line colour (used by the other layers)', colourOnly: true, draw: () => '' },
    ] });
})();

/* ABDCraft shape plugin: MASONRY WALLS — a wall as a line or segment across a page (added 2026-12-27; the older 'wall' in abd-shapes-rows.js stays).
   Mix-and-match parts, each a setting:
     material  modern brick (any colour), reclaimed brick, glazed brick, concrete block, sand-lime brick, ledgestone, polygonal masonry, river rock,
               broken rock, fieldstone, mud / adobe, cob with shards, gabion, glass blocks, bottle wall, can wall
     bond      running, stack, English, Flemish, common, monk, English garden wall, Flemish garden wall, header, herringbone, basketweave, random ashlar
     grout     white, light grey, dark grey, black, sand, none (dry laid), recessed
     condition complete, sparse (a brick screen with gaps), broken top, old and weathered, discovered (plaster broken away)
     colour    white to black and painted colours; mix = other bricks mixed in; plinth = a second material along the bottom; top = coping, soldier course, capstones
   Stones are cells of a seeded Voronoi map (the cell is the mortar, the stone is the cell drawn in), so every stone fits its neighbours.
   Everything comes from the seed with hand-like variation, never skew. Original drawing (reference pictures were style only).
   ABD_masonry.render(o, seed, W, H, uid, bw) draws one into a W × H box; also the Shape maker family 'masonry'. */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const rng = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hex = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h);
  const mix = (a, b, t) => { const q = (h) => [1, 3, 5].map((i) => parseInt(hex(h).slice(i, i + 2), 16)); const A = q(a), B = q(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const MATS = ['', 'modern brick', 'reclaimed brick', 'glazed brick', 'concrete block', 'sand-lime brick', 'ledgestone', 'polygonal masonry', 'river rock', 'broken rock', 'fieldstone', 'mud / adobe', 'cob with shards', 'gabion', 'glass blocks', 'bottle wall', 'can wall'];
  const BONDS = ['', 'running', 'stack', 'English', 'Flemish', 'common', 'monk', 'English garden wall', 'Flemish garden wall', 'header', 'herringbone', 'basketweave', 'random ashlar'];
  const GROUTS = ['', 'white', 'light grey', 'dark grey', 'black', 'sand', 'none (dry laid)', 'recessed'];
  const GC = [null, '#f2efe8', '#c9c6bf', '#6e6c68', '#2a2a2a', '#d2bc94', null, '#8a8780'];
  const CONDS = ['', 'complete', 'sparse', 'broken top', 'old and weathered', 'discovered'];
  const COLS = ['', 'white', 'cream', 'buff yellow', 'orange', 'classic red', 'dark red', 'brown', 'plum blue', 'charcoal', 'grey', 'painted blue', 'painted green', 'painted pink', 'black'];
  const CC = [null, '#ece8e0', '#e4d4ae', '#d6b268', '#d47e48', '#b4473a', '#7c2e26', '#7a4a32', '#4c3c4e', '#3a3a3c', '#9a9a96', '#5a7ea8', '#6a9a7a', '#d89aa0', '#1f1f21'];
  const CAPS = ['', 'coping stone', 'soldier course', 'capstones'];
  // what each material is made of: kind, its colours, the grout it usually has, how much each piece varies
  const MD = [null,
    { k: 'brick', P: ['#b4473a'], g: 2, v: 0.07 }, { k: 'brick', P: ['#9a4a36', '#7a3a2e', '#b06a4a', '#6a5a50', '#8a5040', '#c08a6a', '#5a4a44', '#a85a3a'], g: 2, v: 0.12, re: true },
    { k: 'brick', P: ['#2a6a7a'], g: 1, v: 0.05, glaze: true }, { k: 'block', P: ['#a8a8a2'], g: 2, v: 0.04 }, { k: 'brick', P: ['#e6e0d2'], g: 1, v: 0.03 },
    { k: 'ledge', P: ['#a89a84', '#8a7e6e', '#c0b49a', '#6e665c', '#b8a888', '#9c8a74'], g: 6, v: 0.06 }, { k: 'poly', P: ['#8e8a82', '#a8a296', '#76726c', '#b8b0a0', '#9a9284'], g: 5, v: 0.08, sp: 2.3 },
    { k: 'round', P: ['#9a948a', '#b8b0a2', '#7a7670', '#c8bfae', '#8a8070', '#a89c8a'], g: 2, v: 0.06, sp: 1.5 }, { k: 'poly', P: ['#7e7a74', '#94908a', '#686460', '#a49e94'], g: 6, v: 0.08, sp: 1.35, jag: true },
    { k: 'round', P: ['#a89880', '#8a7a68', '#c4b498', '#6a6458', '#b0a088'], g: 5, v: 0.07, sp: 2.1, soft: true }, { k: 'mud', P: ['#b88a5a', '#a87a4e', '#c4986a'], g: 0, v: 0.05 },
    { k: 'cob', P: ['#c4a070'], g: 0, v: 0 }, { k: 'round', P: ['#d8d0bc', '#c4bca8', '#e2dac8', '#b8ae98'], g: 6, v: 0.05, sp: 1.25, gab: true },
    { k: 'glass', P: ['#cfe6ea'], g: 1, v: 0.03 }, { k: 'bottle', P: ['#3a7a3a', '#8a5a1a', '#2a5a9a', '#cfe6e0', '#5a9a5a', '#a87a2a'], g: 0, v: 0 }, { k: 'can', P: ['#b8bcc0'], g: 2, v: 0 }];

  function render(o, seed, W, H, uid, bw) {
    const rs = rng(seed), R = (a, b) => a + (b - a) * rs(), pick = (A) => A[Math.floor(rs() * A.length)];
    const mat = Math.max(1, Math.min(16, Math.round(o.mat || 1))), bond = Math.round(o.bond || 0), cond = Math.max(1, Math.round(o.cond || 1)), col = Math.round(o.col || 0),
      mx = (o.mix == null ? 0 : o.mix) / 100, base = Math.round(o.base || 0), cap = Math.round(o.cap || 0), ht = (o.ht == null ? 80 : o.ht) / 100, sz = (o.sz == null ? 50 : o.sz) / 100, jt = (o.joint == null ? 40 : o.joint) / 100;
    const yB = H * 0.97, yT = yB - H * 0.92 * Math.max(0.2, Math.min(1, ht)), ch = H * (0.045 + sz * 0.05);   // course height
    const fill = (c) => (bw ? '#fff' : c), ink = '#111';
    let defs = `<linearGradient id="${uid}sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`
      + `<radialGradient id="${uid}bt" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>`;
    // colours: the material's own, or the colour setting (stones are tinted towards it); mix brings in other bricks
    const tone = (c, v) => { const t = R(-v, v); return t > 0 ? mix(c, '#fff', t) : mix(c, '#000', -t); };
    const palOf = (m) => { const d = MD[m]; if (!col || d.k === 'bottle' || d.k === 'can') return d.P; return d.k === 'brick' || d.k === 'block' || d.k === 'mud' || d.k === 'glass' ? [CC[col]] : d.P.map((c) => mix(c, CC[col], 0.55)); };
    const MIXP = ['#9a4a36', '#7a3a2e', '#c08a6a', '#5a4a44', '#d6b268', '#3a3a3c', '#e4d4ae', '#a85a3a'];
    const colour = (m) => { const d = MD[m]; let c = pick(palOf(m)); if (mx && (d.k === 'brick' || d.k === 'block') && rs() < mx * 0.6) c = pick(MIXP); return tone(c, d.v + (cond === 4 ? 0.05 : 0)); };
    const grout = (m) => { const g = o.grout ? Math.round(o.grout) : MD[m].g; return g; };
    // ── units: rectangles (bricks, blocks, ledgestone, glass, mud) or cells (stones); each knows its mortar shape
    const U = [];   // {t:'r', x,y,w,h, c, m, hd} | {t:'p', cell, stone, c, m} | {t:'c', cx,cy,rr, c, m}
    function rectRow(m, x0, x1, y, h, widths, off, L) { let x = x0 - off * L, i = 0; while (x < x1) { const w = widths[i % widths.length] * L; if (x + w > x0) U.push({ t: 'r', x, y, w, h, c: colour(m), m, hd: widths[i % widths.length] < 0.75 }); x += w; i++; } }
    function bricks(m, x0, x1, y0, y1) { const d = MD[m], k = d.k, h = k === 'block' ? ch * 1.6 : k === 'mud' ? ch * 1.7 : k === 'glass' ? ch * 2.3 : ch, L = k === 'block' ? h * 2 : k === 'mud' ? h * 2.2 : k === 'glass' ? h : h * 3;
      const b = k === 'glass' ? (bond === 1 ? 1 : 2) : k === 'mud' || k === 'block' ? (bond === 2 ? 2 : bond === 12 ? 12 : 1) : bond || 1;
      if (b === 10 || b === 11) return weave(m, x0, x1, y0, y1, h, b);
      if (b === 12) return ashlar(m, x0, x1, y0, y1, h);
      let row = 0; for (let y = y1 - h; y > y0 - h * 0.99; y -= h, row++) { const S = 1, Hh = 0.5, odd = row % 2;
        const P = { 1: [[S], odd * 0.5], 2: [[S], 0], 3: odd ? [[Hh], 0.25] : [[S], 0], 4: [[S, Hh], odd ? 0.75 : 0], 5: row % 6 === 5 ? [[Hh], 0.25] : [[S], odd * 0.5], 6: [[S, S, Hh], odd ? 1.25 : 0],
          7: row % 4 === 3 ? [[Hh], 0.25] : [[S], odd * 0.5], 8: [[S, S, S, Hh], odd ? 1.75 : 0], 9: [[Hh], odd * 0.25] }[b] || [[S], odd * 0.5];
        rectRow(m, x0, x1, Math.max(y, y0), y < y0 ? h - (y0 - y) : h, P[0], P[1] + (b === 1 || b === 5 || b === 7 ? 0.37 : 0), L); } }
    function weave(m, x0, x1, y0, y1, s, b) {   // herringbone (2 × 1 tiles in steps) or basketweave (pairs turning each square)
      if (b === 11) { const q = s * 2; for (let y = y1 - q, j = 0; y > y0 - q; y -= q, j++) for (let x = x0, i = 0; x < x1; x += q, i++) { if ((i + j) % 2) { U.push({ t: 'r', x, y, w: q, h: s, c: colour(m), m }); U.push({ t: 'r', x, y: y + s, w: q, h: s, c: colour(m), m }); } else { U.push({ t: 'r', x, y, w: s, h: q, c: colour(m), m }); U.push({ t: 'r', x: x + s, y, w: s, h: q, c: colour(m), m }); } } return; }
      const n = Math.ceil((x1 - x0 + y1 - y0) / s) + 4; for (let k = -n; k < n; k++) for (let mm = -n; mm < n; mm += 4) { const bx = x0 + (k + mm) * s, by = y1 - (k + 1) * s;
        [[bx, by, 2 * s, s], [bx + 2 * s, by, s, 2 * s]].forEach(([x, y, w, h]) => { if (x + w > x0 && x < x1 && y + h > y0 && y < y1) U.push({ t: 'r', x, y, w, h, c: colour(m), m }); }); } }
    function ashlar(m, x0, x1, y0, y1, h) { for (let y = y1; y > y0 + 0.5;) { const rh = Math.min(y - y0, h * pick([0.8, 1, 1.2, 1.6])); let x = x0 - R(0, h * 2); while (x < x1) { const w = h * R(1.4, 4); U.push({ t: 'r', x, y: y - rh, w, h: rh, c: colour(m), m }); x += w; } y -= rh; } }
    function ledge(m, x0, x1, y0, y1) { for (let y = y1; y > y0 + 0.3;) { const rh = Math.min(y - y0, ch * R(0.32, 0.62)); let x = x0 - R(0, ch * 3); while (x < x1) { const w = ch * R(1.8, 7); U.push({ t: 'r', x, y: y - rh, w, h: rh, c: colour(m), m, deep: R(0, 1) }); x += w; } y -= rh; } }
    function cells(m, x0, x1, y0, y1) { const d = MD[m], sp = ch * d.sp * (0.8 + sz * 0.4), sx = d.k === 'round' && !d.soft ? 1.35 : 1, pts = [];
      for (let y = y0 + sp * 0.5; y < y1 + sp * 0.4; y += sp * 0.86) for (let x = x0 + R(-sp * 0.5, 0); x < x1 + sp; x += sp * sx) pts.push([x + R(-0.3, 0.3) * sp * sx, Math.min(y1 - 0.5, y + R(-0.25, 0.25) * sp)]);
      const clip = (poly, nx, ny, c) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c; if (da <= 0) out.push(a); if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
      const lim = (sp * 2.6) ** 2;
      pts.forEach((p) => { let poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        for (const q of pts) { if (q === p) continue; const dx = q[0] - p[0], dy = q[1] - p[1]; if (dx * dx + dy * dy > lim) continue; poly = clip(poly, dx, dy, (dx * (p[0] + q[0]) + dy * (p[1] + q[1])) / 2); if (poly.length < 3) break; }
        if (poly.length < 3) return; let cx = 0, cy = 0; poly.forEach((v) => { cx += v[0]; cy += v[1]; }); cx /= poly.length; cy /= poly.length;
        const rad = Math.sqrt(poly.reduce((a, v) => a + (v[0] - cx) ** 2 + (v[1] - cy) ** 2, 0) / poly.length), g = grout(m) === 6 ? 0.5 : ch * (0.08 + jt * 0.3), k = Math.max(0.45, 1 - g / rad - (d.k === 'round' ? 0.08 : 0));
        const stone = poly.map((v) => [cx + (v[0] - cx) * k + (d.jag ? R(-0.5, 0.5) : 0), cy + (v[1] - cy) * k + (d.jag ? R(-0.5, 0.5) : 0)]);
        U.push({ t: 'p', cell: poly, stone, c: colour(m), m, round: d.k === 'round', cx, cy, rad }); }); }
    function circles(m, x0, x1, y0, y1) { const d = MD[m], rr0 = ch * (d.k === 'can' ? 0.62 : 0.7) * (0.8 + sz * 0.4);
      for (let y = y1 - rr0 * 1.1, j = 0; y > y0 + rr0 * 0.6; y -= rr0 * (d.k === 'can' ? 1.78 : 2.05), j++) for (let x = x0 + rr0 * (j % 2 ? 2.1 : 1.05); x < x1 - rr0 * 0.6; x += rr0 * (d.k === 'can' ? 2.06 : 2.15)) {
        const rr = rr0 * (d.k === 'can' ? 1 : R(0.78, 1.08)); U.push({ t: 'c', cx: x + (d.k === 'can' ? 0 : R(-0.6, 0.6)), cy: y + (d.k === 'can' ? 0 : R(-0.6, 0.6)), rr, c: d.k === 'can' ? (rs() < 0.06 + mx * 0.6 ? pick(['#b8413a', '#3a5aa8', '#c8a040', '#3a8a4a']) : '#b8bcc0') : pick(palOf(m)), m }); } }
    function region(m, x0, x1, y0, y1) { const k = MD[m].k; if (k === 'poly' || k === 'round') cells(m, x0, x1, y0, y1); else if (k === 'ledge') ledge(m, x0, x1, y0, y1); else if (k === 'bottle' || k === 'can') circles(m, x0, x1, y0, y1); else if (k !== 'cob') bricks(m, x0, x1, y0, y1); }
    const ySplit = base ? yB - (yB - yT) * 0.32 : yB;
    region(mat, 0, W, yT, ySplit); if (base) region(Math.min(16, base), 0, W, ySplit, yB);
    // ── condition: sparse (a screen with gaps), broken top (a ragged ruin with fallen pieces), old (missing, chipped), discovered (plaster over it)
    const prof = []; if (cond === 3 || cond === 5) { const dp = cond === 5 ? 0.12 : 0.65; let y = yT + (yB - yT) * R(0.03, cond === 5 ? 0.08 : 0.3); for (let i = 0; i <= 40; i++) { y += R(-1, 1) * (yB - yT) * (cond === 5 ? 0.03 : 0.09); y = Math.max(yT, Math.min(yT + (yB - yT) * dp, y)); prof.push(y); } }
    const topAt = (x) => (prof.length ? prof[Math.max(0, Math.min(40, Math.round(x / W * 40)))] : yT), cyOf = (u) => (u.t === 'r' ? u.y + u.h / 2 : u.t === 'p' ? u.cy : u.cy), cxOf = (u) => (u.t === 'r' ? u.x + u.w / 2 : u.cx);
    let keep = U.filter((u) => { const cy = cyOf(u), cx = cxOf(u);
      if (cond === 3 && cy < topAt(cx)) return false;
      if (cond === 2) { const t = (cy - yT) / (yB - yT); if (t > 0.18 && t < 0.78) { if (u.t === 'r' && Math.round((u.y - yT) / Math.max(1, u.h)) % 2 === 1 && Math.round(u.x / Math.max(1, u.w)) % 2 === 0) return false; if (rs() < 0.1) return false; } }
      if (cond === 4 && rs() < 0.04 && cy < yB - ch * 2) return false; return true; });
    const gr = grout(mat), j = gr === 6 ? 0.35 : ch * (0.06 + jt * 0.22), mc = (m) => { const g = grout(m); return g === 6 ? null : GC[g] || (MD[m].k === 'mud' || MD[m].k === 'bottle' || MD[m].k === 'cob' ? mix(MD[m].P[0], '#e8d8b8', 0.35) : '#c9c6bf'); };
    let mort = '', body = '', over = '';
    const isMud = MD[mat].k === 'cob' || MD[mat].k === 'bottle';
    // cob and bottle walls: one mud body with a soft top edge, the pieces sit in it
    if (isMud) { const mcol = MD[mat].k === 'cob' ? tone(palOf(mat)[0], 0.03) : mix('#c8a878', col ? CC[col] : '#c8a878', 0.4); let d = `M0 ${r(ySplit)}L0 ${r(topAt(0) + 1)}`; for (let i = 0; i <= 20; i++) { const x = W * i / 20; d += `L${r(x)} ${r(topAt(x) + R(-1, 1.2))}`; } d += `L${r(W)} ${r(ySplit)}Z`;
      body += `<path d="${d}" fill="${fill(mcol)}"${bw ? ` stroke="${ink}" stroke-width=".6"` : ''}/>`;
      if (MD[mat].k === 'cob') { for (let i = 0; i < W * (ySplit - yT) / (ch * ch * 3); i++) { const x = R(2, W - 2), y = R(Math.max(yT, topAt(x)) + 2, ySplit - 1.5), s = ch * R(0.25, 0.6), shard = rs() < 0.45;
          if (shard) { const a = R(0, 6.28), p = [0, 1, 2, 3].map((q) => [x + Math.cos(a + q * 1.57 + R(-0.4, 0.4)) * s * R(0.5, 1), y + Math.sin(a + q * 1.57 + R(-0.4, 0.4)) * s * R(0.4, 0.8)]); body += `<path d="M${p.map((v) => r(v[0]) + ' ' + r(v[1])).join('L')}Z" fill="${fill(pick(['#c0603a', '#a8502e', '#d88a5a', '#e8e0d0', '#4a7a9a']))}"${bw ? ` stroke="${ink}" stroke-width=".35"` : ''}/>`; }
          else body += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(s)}" ry="${r(s * 0.7)}" fill="${fill(pick(['#8a8478', '#a49c8e', '#6e6a62']))}"${bw ? ` stroke="${ink}" stroke-width=".35"` : ''}/>`; }
        if (!bw) for (let i = 0; i < W / 6; i++) { const x = R(0, W), y = R(yT + 2, ySplit - 1); body += `<path d="M${r(x)} ${r(y)}l${r(R(1, 2.5))} ${r(R(-0.6, 0.6))}" stroke="#e0c890" stroke-width=".25" opacity=".7"/>`; } } }
    for (const u of keep) { const m = u.m, d = MD[m], c = u.c, mcol = mc(m), gj = grout(m) === 6 ? 0.35 : j;
      if (u.t === 'r') { const x = u.x + gj / 2, y = u.y + gj / 2, w = Math.max(0.3, u.w - gj), h = Math.max(0.3, u.h - gj);
        if (mcol && !isMud) mort += `<rect x="${r(u.x - 0.15)}" y="${r(u.y - 0.15)}" width="${r(u.w + 0.3)}" height="${r(u.h + 0.3)}" fill="${bw ? '#fff' : mcol}"/>`;
        let rc = c; if (d.k === 'brick' && bond === 4 && u.hd && !bw && mat !== 3) rc = mix(c, '#2a1a1a', 0.35);   // Flemish: darker burnt headers
        if (d.k === 'glass') { body += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${r(w * 0.06)}" fill="${fill(rc)}"${bw ? ` stroke="${ink}" stroke-width=".5"` : ` stroke="${mix(rc, '#000', 0.25)}" stroke-width=".35"`}/>`
          + `<rect x="${r(x + w * 0.12)}" y="${r(y + h * 0.12)}" width="${r(w * 0.76)}" height="${r(h * 0.76)}" rx="${r(w * 0.05)}" fill="none" stroke="${bw ? ink : '#fff'}" stroke-width=".4" opacity=".8"/>`;
          for (let q = 1; q < 4; q++) { const yy = y + h * q / 4; body += `<path d="M${r(x + w * 0.15)} ${r(yy)}q${r(w * 0.12)} ${r(-h * 0.06)} ${r(w * 0.23)} 0t${r(w * 0.23)} 0t${r(w * 0.23)} 0" fill="none" stroke="${bw ? ink : mix(rc, '#2a6a8a', 0.4)}" stroke-width=".3" opacity=".7"/>`; }
          if (!bw) body += `<path d="M${r(x + w * 0.18)} ${r(y + h * 0.5)}V${r(y + h * 0.18)}H${r(x + w * 0.5)}" fill="none" stroke="#fff" stroke-width="${r(w * 0.05)}" opacity=".7"/>`; continue; }
        let path; if (cond === 4 || d.re || d.k === 'mud') { const cut = (q) => (rs() < (cond === 4 ? 0.35 : d.k === 'mud' ? 0.6 : 0.2) ? Math.min(w, h) * R(0.15, 0.4) * q : 0), a = cut(1), b = cut(1), e = cut(1), f = cut(1);
          path = `M${r(x + a)} ${r(y)}L${r(x + w - b)} ${r(y)}L${r(x + w)} ${r(y + b)}L${r(x + w)} ${r(y + h - e)}L${r(x + w - e)} ${r(y + h)}L${r(x + f)} ${r(y + h)}L${r(x)} ${r(y + h - f)}L${r(x)} ${r(y + a)}Z`; }
        else path = `M${r(x)} ${r(y)}h${r(w)}v${r(h)}h${r(-w)}Z`;
        body += `<path d="${path}" fill="${fill(rc)}"${bw ? ` stroke="${ink}" stroke-width=".45"` : grout(m) === 6 ? ` stroke="${mix(rc, '#000', 0.45)}" stroke-width=".35"` : ''}/>`;
        if (!bw) { if (d.k === 'ledge') body += `<path d="M${r(x)} ${r(y + h)}h${r(w)}" stroke="#000" stroke-width="${r(0.4 + u.deep * 0.9)}" opacity=".35"/><path d="M${r(x)} ${r(y + 0.25)}h${r(w)}" stroke="#fff" stroke-width=".35" opacity=".35"/>`;
          else if (d.glaze) body += `<path d="M${r(x + w * 0.08)} ${r(y + h * 0.28)}h${r(w * 0.6)}" stroke="#fff" stroke-width="${r(h * 0.18)}" opacity=".35" stroke-linecap="round"/>`;
          else body += `<path d="M${r(x)} ${r(y + h - 0.2)}h${r(w)}" stroke="#000" stroke-width=".35" opacity=".18"/>`;
          if (grout(m) === 7) body += `<path d="M${r(x)} ${r(y + 0.3)}h${r(w)}" stroke="#000" stroke-width=".55" opacity=".28"/>`;
          if (d.k === 'block' && rs() < 0.5) body += `<path d="M${r(x + w * R(0.2, 0.5))} ${r(y + h * 0.3)}l${r(w * 0.1)} ${r(h * 0.2)}" stroke="${mix(rc, '#000', 0.3)}" stroke-width=".3" opacity=".6"/>`;
          if (d.re && rs() < 0.3) body += `<rect x="${r(x + w * R(0, 0.6))}" y="${r(y + h * R(0, 0.5))}" width="${r(w * R(0.15, 0.35))}" height="${r(h * 0.35)}" fill="#d8d2c4" opacity=".55"/>`; } }
      else if (u.t === 'p') { const P = (A) => A.map((v) => r(v[0]) + ' ' + r(v[1])), cellD = `M${P(u.cell).join('L')}Z`;
        let sd; if (u.round) { const s = u.stone, n = s.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let m0 = mid(s[0], s[1]); sd = `M${r(m0[0])} ${r(m0[1])}`; for (let i = 1; i <= n; i++) { const v = s[i % n], m1 = mid(v, s[(i + 1) % n]); sd += `Q${r(v[0])} ${r(v[1])} ${r(m1[0])} ${r(m1[1])}`; } sd += 'Z'; }
        else sd = `M${P(u.stone).join('L')}Z`;
        if (mcol && !isMud) mort += `<path d="${cellD}" fill="${bw ? '#fff' : mcol}"/>`;
        body += `<path d="${sd}" fill="${fill(c)}"${bw ? ` stroke="${ink}" stroke-width=".45"` : !mcol ? ` stroke="${mix(c, '#000', 0.5)}" stroke-width=".35"` : ''}/>` + (bw ? '' : `<path d="${sd}" fill="url(#${uid}sg)"/>`); }
      else { const { cx, cy, rr } = u;   // bottle bottoms (glass glowing through) or can ends (rims and a tab)
        if (mcol && !isMud) mort += `<rect x="${r(cx - rr * 1.2)}" y="${r(cy - rr * 1.1)}" width="${r(rr * 2.4)}" height="${r(rr * 2.2)}" fill="${bw ? '#fff' : mcol}"/>`;
        if (d.k === 'bottle') body += `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr)}" fill="${fill(c)}" stroke="${bw ? ink : mix(c, '#000', 0.4)}" stroke-width="${r(rr * 0.16)}"/>` + (bw ? `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr * 0.4)}" fill="none" stroke="${ink}" stroke-width=".35"/>` : `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr * 0.92)}" fill="url(#${uid}bt)"/><circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr * 0.36)}" fill="${mix(c, '#fff', 0.35)}" opacity=".7"/>`);
        else body += `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr)}" fill="${fill(c)}" stroke="${bw ? ink : mix(c, '#000', 0.35)}" stroke-width=".4"/><circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rr * 0.8)}" fill="${fill(mix(c, '#fff', 0.35))}" stroke="${bw ? ink : mix(c, '#000', 0.2)}" stroke-width=".3"/>`
          + `<ellipse cx="${r(cx + rr * 0.18)}" cy="${r(cy - rr * 0.28)}" rx="${r(rr * 0.28)}" ry="${r(rr * 0.14)}" fill="${bw ? ink : '#3a3a3a'}"/><circle cx="${r(cx - rr * 0.1)}" cy="${r(cy + rr * 0.05)}" r="${r(rr * 0.09)}" fill="${bw ? '#fff' : '#9a9ea2'}"${bw ? ` stroke="${ink}" stroke-width=".25"` : ''}/>`; } }
    // gabion: the wire cages over the stones
    if (MD[mat].k === 'round' && MD[mat].gab) { const s = ch * 1.4, wc = bw ? ink : '#6a6e72'; let d = ''; for (let x = -((yB - yT)); x < W; x += s) d += `M${r(x)} ${r(yB)}L${r(x + (yB - yT))} ${r(yT)}M${r(x + (yB - yT))} ${r(yB)}L${r(x)} ${r(yT)}`;
      over += `<clipPath id="${uid}gc"><rect x="0" y="${r(yT)}" width="${r(W)}" height="${r(ySplit - yT)}"/></clipPath><path d="${d}" clip-path="url(#${uid}gc)" fill="none" stroke="${wc}" stroke-width=".35" opacity=".85"/>`;
      // no upright cage edges: they read as seams across the strip (2026-12-27); only the top and bottom wires frame it
      over += `<line x1="0" y1="${r(yT)}" x2="${r(W)}" y2="${r(yT)}" stroke="${wc}" stroke-width=".9"/><line x1="0" y1="${r(ySplit)}" x2="${r(W)}" y2="${r(ySplit)}" stroke="${wc}" stroke-width=".9"/>`; }
    // old and weathered: cracks, moss, a white salt bloom low down
    if (cond === 4) { for (let i = 0; i < Math.max(1, W / 140); i++) { let x = R(10, W - 10), y = yT + (yB - yT) * R(0, 0.3), d = `M${r(x)} ${r(y)}`; for (let k = 0; k < 7; k++) { x += R(-3, 3); y += (yB - yT) * R(0.04, 0.1); d += `L${r(x)} ${r(Math.min(yB, y))}`; } over += `<path d="${d}" fill="none" stroke="${bw ? ink : '#2a2420'}" stroke-width=".5" opacity=".75"/>`; }
      if (!bw) { over += `<rect x="0" y="${r(yB - (yB - yT) * 0.3)}" width="${r(W)}" height="${r((yB - yT) * 0.3)}" fill="url(#${uid}ef)"/>`; defs += `<linearGradient id="${uid}ef" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`; }
      for (let i = 0; i < W / 25; i++) { const x = R(0, W), y = rs() < 0.5 ? yB - R(0, ch * 1.5) : yT + R(0, ch * 1.2); over += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(R(1.2, 4))}" ry="${r(R(0.8, 2))}" fill="${bw ? 'none' : pick(['#6a8a3a', '#7a9a4a', '#5a7a34'])}"${bw ? ` stroke="${ink}" stroke-width=".3" stroke-dasharray=".6 .6"` : ' opacity=".8"'}/>`; } }
    // discovered: plaster over the wall with patches broken away (a mask cuts the holes; their edges get a shadow)
    if (cond === 5) { let holes = '', edges = ''; const pc = col && MD[mat].k !== 'brick' ? mix('#e8e0d0', CC[col], 0.3) : '#e8e0d0';
      for (let i = 0; i < Math.max(2, Math.round(W / 70)); i++) { const cx = R(W * 0.05, W * 0.95), cy = R(yT + (yB - yT) * 0.25, yB - (yB - yT) * 0.2), rx = R(14, 38) * (W / 400 + 0.5) / 1.5, ry = (yB - yT) * R(0.18, 0.4); let d = '';
        for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, q = R(0.6, 1.1); d += (k ? 'L' : 'M') + r(cx + Math.cos(a) * rx * q) + ' ' + r(cy + Math.sin(a) * ry * q); } holes += `<path d="${d}Z" fill="#000"/>`; edges += `<path d="${d}Z" fill="none" stroke="${bw ? ink : '#8a8070'}" stroke-width=".7"/>`; }
      let top = `M0 ${r(yB)}L0 ${r(topAt(0))}`; for (let i = 0; i <= 40; i++) top += `L${r(W * i / 40)} ${r(topAt(W * i / 40))}`; top += `L${r(W)} ${r(yB)}Z`;
      defs += `<mask id="${uid}pm"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${holes}</mask>`;
      over += `<path d="${top}" fill="${fill(pc)}" mask="url(#${uid}pm)"${bw ? ` stroke="${ink}" stroke-width=".5"` : ''}/>${edges}`; }
    // fallen pieces at the foot of a broken wall
    if (cond === 3 && MD[mat].k !== 'cob') for (let i = 0; i < Math.max(2, W / 60); i++) { const x = R(0, W), s = ch * R(0.5, 1.2), c = colour(mat); over += `<path d="M${r(x)} ${r(yB + 0.5)}l${r(s)} ${r(-s * 0.15)}l${r(s * 0.2)} ${r(-s * 0.6)}l${r(-s * 0.9)} ${r(s * 0.1)}Z" fill="${fill(c)}" transform="rotate(${r(R(-20, 20))} ${r(x)} ${r(yB)})"${bw ? ` stroke="${ink}" stroke-width=".4"` : ''}/>`; }
    // the top: coping stone, soldier course or capstones (on whole walls)
    if (cap && (cond === 1 || cond === 2 || cond === 4)) { const cc = bw ? '#fff' : col && MD[mat].k === 'brick' ? mix(CC[col], '#000', 0.12) : '#b8b2a6', st = bw ? ` stroke="${ink}" stroke-width=".5"` : ` stroke="${mix(cc, '#000', 0.3)}" stroke-width=".4"`;
      if (cap === 1) over += `<rect x="-1" y="${r(yT - ch * 0.75)}" width="${r(W + 2)}" height="${r(ch * 0.75)}" fill="${fill(cc)}"${st}/>` + (bw ? '' : `<rect x="-1" y="${r(yT - 0.2)}" width="${r(W + 2)}" height=".8" fill="#000" opacity=".2"/>`);
      else if (cap === 2) { const w = ch, h = ch * 2.6; for (let x = 0; x < W; x += w) over += `<rect x="${r(x + j / 2)}" y="${r(yT - h)}" width="${r(w - j)}" height="${r(h - j / 2)}" fill="${fill(MD[mat].k === 'brick' ? colour(mat) : cc)}"${st}/>`; }
      else { const w = ch * 4, h = ch * 1.1; for (let x = -R(0, w); x < W; x += w) over += `<rect x="${r(x + 0.4)}" y="${r(yT - h)}" width="${r(w - 0.8)}" height="${r(h)}" rx=".5" fill="${fill(tone(cc, 0.05))}"${st}/>`; } }
    const tx = Math.round(o.tex == null ? 50 : o.tex), T2 = window.ABD_rows && !bw && tx ? window.ABD_rows.texture(uid + 'tx', tx, seed, { warp: 1 + Math.max(-100, Math.min(100, +o.warp || 0)) / 100 }) : '';
    defs += `<clipPath id="${uid}wc"><rect x="-2" y="${r(yT - 0.05)}" width="${r(W + 4)}" height="${r(yB - yT + 1)}"/></clipPath>`;   // the wall body stays inside its outline (herringbone, stones at the edge)
    const all = `<g clip-path="url(#${uid}wc)">${mort}${body}</g>` + over;
    return `<defs>${defs}${T2}</defs>${T2 ? `<g filter="url(#${uid}tx)">${all}</g>` : all}`; }

  window.ABD_masonry = { render, MATS, BONDS, GROUTS, CONDS, COLS, CAPS };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const list = (A) => A.slice(1).map((n, i) => (i + 1) + ' ' + n).join(', ');
  ABD_geo.addShape('masonry', { l: 'Masonry wall', grp: 'Scenes & rows', tip: 'A wall as a line or segment: bricks in any colour and bond, stone, river rock, glass blocks, bottle and can walls; grout, condition, a second material along the bottom',
    mainPart: 'masonry', noLight: () => true, pal: { masonry: '#b4473a' },
    s: [['mat', 'Material', 1, 1, 16, list(MATS), 1], ['bond', 'Bond', 0, 0, 12, '0 = the material’s own; ' + list(BONDS), 1], ['grout', 'Grout', 0, 0, 7, '0 = the material’s own; ' + list(GROUTS), 1],
      ['cond', 'Condition', 1, 1, 5, list(CONDS), 1], ['col', 'Colour', 0, 0, 14, '0 = the material’s own; ' + list(COLS) + ' (stones are tinted towards it)', 1], ['mix', 'Mix', 0, 0, 100, 'Other bricks mixed in (reclaimed reds, browns, buff, charcoal); cans: coloured ends'],
      ['base', 'Plinth', 0, 0, 16, '0 none; a second material along the bottom third: ' + list(MATS), 1], ['cap', 'Top', 0, 0, 3, '0 none; ' + list(CAPS), 1], ['ht', 'Wall height', 20, 80, 100, 'How tall the wall stands in the strip'],
      ['sz', 'Piece size', 0, 50, 100, 'Small bricks and stones … big ones'], ['joint', 'Joint width', 0, 40, 100, 'How wide the mortar joints are'], ['tex', 'Texture', 0, 50, 100, 'Surface: 0 flat colour; more = a bump map lit from the upper left']],
    base(o, x) { return { sd: Math.floor(x.rs() * 1e6) }; },
    parts: [{ id: 'masonry', l: 'Wall', tip: 'The wall', draw: (x) => `<g transform="translate(0 45)">${render(x.o, x.geo.sd, 200, 110, x.uid + 'ms', x.mode === 'bw')}</g>` }] });
})();

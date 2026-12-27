/* ABDCraft shape plugin: SHELVES (books and things) — a line or segment across a page.
   An open shelf or a cabinet with a back wall, one row or a top with a row below; books of every height and width,
   leaning books, stacks, and things between them (potted plants, trailing plants, lamps, mugs, lavender, flowers, bottles).
   Everything is made from the seed (the same seed always makes the same shelf) with hand-like drift, never skew:
   heights wander, planks bow a little, spines carry bands and labels. Original drawing (reference pictures were style only).
   ABD_shelf.render(o, seed, W, H, uid, bw) draws one into a W × H box; also the Shape maker family 'shelf'. */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const rng = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const THEMES = [null,
    { n: 'rainbow', b: ['#7a3b4b', '#3d5a80', '#98c1d9', '#5b8e7d', '#e0a458', '#c96f53', '#6b4e71', '#8fb996', '#d17b88', '#2e4057', '#e8c468'], wall: '#5a4f6e', shade: '#e8c468' },
    { n: 'blues', b: ['#3b5a72', '#5f7f99', '#8fa9bf', '#2f4558', '#a9bccb', '#4d6b80', '#c9d5de', '#6d8ea3', '#d8cfc0'], wall: '#33476e', shade: '#6d8ea3' },
    { n: 'lavender', b: ['#8a6bb3', '#b39ddb', '#6d5a8a', '#c8b8d8', '#9c8fb0', '#7e9c6e', '#d8cbb8', '#a58aa0', '#b8a07a'], wall: '#7d6e94', shade: '#c8b8d8', lav: true },
    { n: 'earthy', b: ['#7a5a3c', '#9c6b4a', '#5e6b4a', '#b08a5a', '#3f4a3c', '#8a7a62', '#a85a3a', '#6b6b5e', '#c9b899', '#4e6a74'], wall: '#3a2e28', shade: '#b08a5a' },
    { n: 'pastel', b: ['#e8b4b8', '#a8d5ba', '#f6d6a8', '#a7c7e7', '#d4b8e0', '#f2c6a0', '#b8e0d2', '#e6e2a8', '#c9c0b8'], wall: '#8a8296', shade: '#f6d6a8' },
    { n: 'antique', b: ['#3b2a20', '#5a4030', '#2a2a2a', '#6b5040', '#4a3a2e', '#8a7058', '#1f1a17', '#c9b38a', '#4a4440'], wall: '#241c18', shade: '#c9b38a' }];
  const mix = (a, b, t) => { const p = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h), q = (h) => [1, 3, 5].map((i) => parseInt(p(h).slice(i, i + 2), 16)); const A = q(a), B = q(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  function render(o, seed, W, H, uid, bw) {
    const rs = rng(seed), R = (a, b) => a + (b - a) * rs(), pick = (A) => A[Math.floor(rs() * A.length)];
    const T = THEMES[Math.max(1, Math.min(6, Math.round(o.theme || 1)))], wood = o.wood || '#8a5a34', ink = bw ? '#111' : null;
    const tiers = Math.round(o.tiers || 1), cab = Math.round(o.cab || 0), dens = (o.dens == null ? 70 : o.dens) / 100, props = (o.props == null ? 50 : o.props) / 100, lean = (o.lean == null ? 40 : o.lean) / 100, ends = Math.round(o.ends == null ? 1 : o.ends);
    // slow hand drift (a few long sine waves with seeded phases): planks bow a little, never skew
    const ph = [R(0, 6.3), R(0, 6.3), R(0, 6.3)], drift = (x, a) => a * (Math.sin(x / W * 3.1 + ph[0]) * 0.6 + Math.sin(x / W * 7.3 + ph[1]) * 0.3 + Math.sin(x / W * 13 + ph[2]) * 0.1);
    let defs = `<linearGradient id="${uid}hl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>`
      + `<radialGradient id="${uid}gl"><stop offset="0" stop-color="#fff3c4" stop-opacity=".8"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>`;
    let back = '', out = '';
    const fill = (c) => (bw ? '#fff' : c), line = (c, w) => (bw ? ` stroke="#111" stroke-width="${r(w || 0.6)}"` : c ? ` stroke="${c}" stroke-width="${r(w || 0.5)}"` : '');
    const plankH = H * 0.055;
    function plank(x0, x1, y, h) { let d = `M${r(x0)} ${r(y + drift(x0, h * 0.25))}`; for (let x = x0; x <= x1; x += (x1 - x0) / 12) d += `L${r(x)} ${r(y + drift(x, h * 0.25))}`; d += `L${r(x1)} ${r(y + h)}L${r(x0)} ${r(y + h)}Z`;
      let g = ''; if (!bw) for (let i = 0; i < 2; i++) { const yy = y + h * (0.35 + i * 0.3); g += `<path d="M${r(x0 + 2)} ${r(yy)}Q${r((x0 + x1) / 2)} ${r(yy + R(-0.6, 0.6))} ${r(x1 - 2)} ${r(yy + R(-0.4, 0.4))}" fill="none" stroke="${mix(wood, '#fff', 0.25)}" stroke-width=".4" opacity=".7"/>`; }
      return `<path d="${d}" fill="${fill(wood)}"${line(bw ? null : mix(wood, '#000', 0.3), 0.5)}/>${g}<rect x="${r(x0)}" y="${r(y + h * 0.78)}" width="${r(x1 - x0)}" height="${r(h * 0.22)}" fill="${bw ? '#111' : mix(wood, '#000', 0.25)}" opacity="${bw ? 0.15 : 0.6}"/>`; }
    function book(x, floor, w, h, ang) { const c = pick(T.b), top = floor - h, cap = Math.min(w * 0.18, 1.2);
      let s = `<path d="M${r(x)} ${r(floor)}L${r(x)} ${r(top + cap)}Q${r(x)} ${r(top)} ${r(x + cap)} ${r(top)}L${r(x + w - cap)} ${r(top + R(-0.3, 0.3))}Q${r(x + w)} ${r(top)} ${r(x + w)} ${r(top + cap)}L${r(x + w)} ${r(floor)}Z" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.35), 0.35)}/>`;
      if (!bw) s += `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(h)}" fill="url(#${uid}hl)"/>`;
      const bc = bw ? '#111' : rs() < 0.4 ? '#d9b75a' : mix(c, '#fff', 0.45), nb = Math.floor(R(0, 3.4));
      for (let i = 0; i < nb; i++) { const yy = top + h * (i < 2 ? 0.1 + i * 0.05 : 0.86); s += `<line x1="${r(x + w * 0.12)}" y1="${r(yy)}" x2="${r(x + w * 0.88)}" y2="${r(yy)}" stroke="${bc}" stroke-width="${r(Math.max(0.3, w * 0.05))}"/>`; }
      if (rs() < 0.35 && w > 5) { const lh = h * R(0.1, 0.18), ly = top + h * R(0.25, 0.45); s += `<rect x="${r(x + w * 0.2)}" y="${r(ly)}" width="${r(w * 0.6)}" height="${r(lh)}" rx=".4" fill="${bw ? '#fff' : mix(c, '#000', 0.22)}"${bw ? line(null, 0.4) : ''} opacity=".7"/>`; }
      if (rs() < 0.22 && w > 6) { const cy = top + h * R(0.45, 0.6), fw = w * 0.32, fc = bw ? '#111' : '#e0c070'; s += `<path d="M${r(x + w / 2)} ${r(cy - fw * 1.6)}c${r(-fw)} ${r(fw * 0.5)} ${r(fw)} ${r(fw)} 0 ${r(fw * 1.6)}c${r(-fw)} ${r(fw * 0.6)} ${r(fw)} ${r(fw)} 0 ${r(fw * 1.6)}M${r(x + w * 0.2)} ${r(cy)}h${r(w * 0.6)}" fill="none" stroke="${fc}" stroke-width=".4" opacity=".9"/>`; }
      return ang ? `<g transform="rotate(${r(ang)} ${r(ang > 0 ? x : x + w)} ${r(floor)})">${s}</g>` : s; }
    function stack(x, floor, w, n, th) { let s = '', y = floor; for (let i = 0; i < n; i++) { const c = pick(T.b), ww = w * R(0.82, 1), xx = x + (w - ww) * R(0, 1);
        s += `<rect x="${r(xx)}" y="${r(y - th)}" width="${r(ww)}" height="${r(th)}" rx=".6" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.35), 0.35)}/>`;
        if (!bw) s += `<rect x="${r(xx + ww * 0.9)}" y="${r(y - th * 0.85)}" width="${r(ww * 0.08)}" height="${r(th * 0.7)}" fill="#f3ead8" opacity=".9"/>`; y -= th; }
      return { s, top: y }; }
    // things between the books (s = the room's height)
    const LEAF = ['#5f8a4a', '#7fa65a', '#4e7a44', '#8fb46a'];
    function pot(cx, floor, s, col) { const w = s * 0.3, h = s * 0.26; return `<path d="M${r(cx - w / 2)} ${r(floor - h)}L${r(cx + w / 2)} ${r(floor - h)}L${r(cx + w * 0.38)} ${r(floor)}L${r(cx - w * 0.38)} ${r(floor)}Z" fill="${fill(col)}"${line(bw ? null : mix(col, '#000', 0.3), 0.4)}/><rect x="${r(cx - w * 0.54)}" y="${r(floor - h - s * 0.04)}" width="${r(w * 1.08)}" height="${r(s * 0.05)}" rx=".5" fill="${fill(mix(col, '#000', 0.12))}"${line(null)}/>`; }
    const things = {
      plant(cx, floor, s) { const col = pick(['#c06a45', '#b0704f', '#e9e4da', '#9aa3a8']), top = floor - s * 0.28; let l = '';
        const n = 6 + Math.floor(R(0, 5)), kind = rs(); for (let i = 0; i < n; i++) { const a = -90 + (i / (n - 1) - 0.5) * R(90, 140), L = s * R(0.25, 0.5), ex = cx + Math.cos(a * Math.PI / 180) * L, ey = top + Math.sin(a * Math.PI / 180) * L, c = pick(LEAF);
          if (kind < 0.5) l += `<path d="M${r(cx)} ${r(top)}Q${r((cx + ex) / 2 + R(-2, 2))} ${r((top + ey) / 2)} ${r(ex)} ${r(ey)}" fill="none" stroke="${bw ? '#111' : c}" stroke-width="${r(s * 0.03)}" stroke-linecap="round"/>`;
          else l += `<line x1="${r(cx)}" y1="${r(top)}" x2="${r(ex)}" y2="${r(ey)}" stroke="${bw ? '#111' : '#6b7d4a'}" stroke-width=".4"/><ellipse cx="${r(ex)}" cy="${r(ey)}" rx="${r(s * 0.06)}" ry="${r(s * 0.04)}" transform="rotate(${r(a)} ${r(ex)} ${r(ey)})" fill="${fill(c)}"${line(null, 0.4)}/>`; }
        return l + pot(cx, floor, s, col); },
      trailing(cx, floor, s) { const col = pick(['#b0704f', '#9aa3a8', '#c06a45']), top = floor - s * 0.28; let l = '';
        for (let i = 0; i < 16; i++) { const a = R(0, Math.PI * 2), d = R(0, s * 0.22), x = cx + Math.cos(a) * d * 1.3, y = top - s * 0.08 + Math.sin(a) * d * 0.7; l += `<circle cx="${r(x)}" cy="${r(y)}" r="${r(s * R(0.035, 0.055))}" fill="${fill(pick(LEAF))}"${line(null, 0.3)}/>`; }
        const side = rs() < 0.5 ? -1 : 1; let d = `M${r(cx + side * s * 0.12)} ${r(top)}`; for (let i = 1; i <= 5; i++) d += `L${r(cx + side * (s * 0.14 + i * 0.6))} ${r(top + i * s * 0.09)}`;
        l += `<path d="${d}" fill="none" stroke="${bw ? '#111' : '#5f8a4a'}" stroke-width=".5"/>`; for (let i = 1; i <= 5; i++) l += `<circle cx="${r(cx + side * (s * 0.14 + i * 0.6) + side * 0.8)}" cy="${r(top + i * s * 0.09)}" r="${r(s * 0.03)}" fill="${fill(pick(LEAF))}"${line(null, 0.3)}/>`;
        return l + pot(cx, floor, s, col); },
      lamp(cx, floor, s) { const sh = bw ? '#fff' : T.shade, sy = floor - s * 0.95, sw = s * 0.42;
        return (bw ? '' : `<circle cx="${r(cx)}" cy="${r(sy + s * 0.18)}" r="${r(s * 0.3)}" fill="url(#${uid}gl)"/>`)
          + `<ellipse cx="${r(cx)}" cy="${r(floor - s * 0.02)}" rx="${r(s * 0.16)}" ry="${r(s * 0.035)}" fill="${fill(mix(sh, '#000', 0.25))}"${line(null)}/><line x1="${r(cx)}" y1="${r(floor - s * 0.03)}" x2="${r(cx)}" y2="${r(sy + s * 0.1)}" stroke="${bw ? '#111' : mix(sh, '#000', 0.35)}" stroke-width="${r(s * 0.025)}"/>`
          + `<path d="M${r(cx - sw * 0.32)} ${r(sy)}L${r(cx + sw * 0.32)} ${r(sy)}L${r(cx + sw / 2)} ${r(sy + s * 0.2)}L${r(cx - sw / 2)} ${r(sy + s * 0.2)}Z" fill="${fill(sh)}"${line(bw ? null : mix(sh, '#000', 0.3), 0.4)}/>`; },
      mug(cx, floor, s) { const c = pick(T.b), w = s * 0.16, h = s * 0.18; return `<path d="M${r(cx + w / 2)} ${r(floor - h * 0.75)}q${r(w * 0.4)} 0 ${r(w * 0.4)} ${r(h * 0.25)}t${r(-w * 0.4)} ${r(h * 0.25)}" fill="none" stroke="${bw ? '#111' : mix(c, '#000', 0.2)}" stroke-width="${r(s * 0.02)}"/><rect x="${r(cx - w / 2)}" y="${r(floor - h)}" width="${r(w)}" height="${r(h)}" rx=".8" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.3), 0.4)}/>`; },
      lavender(cx, floor, s) { const vc = pick(['#e9e4da', '#d8c8b0', '#c9b8d8']), top = floor - s * 0.24; let l = '';
        for (let i = 0; i < 9; i++) { const a = -90 + (i / 8 - 0.5) * 70, L = s * R(0.5, 0.75), ex = cx + Math.cos(a * Math.PI / 180) * L, ey = top + Math.sin(a * Math.PI / 180) * L;
          l += `<line x1="${r(cx)}" y1="${r(top)}" x2="${r(ex)}" y2="${r(ey)}" stroke="${bw ? '#111' : '#6b8a4a'}" stroke-width=".45"/>`;
          for (let k = 0; k < 6; k++) { const t = 0.55 + k * 0.08, px = cx + (ex - cx) * t, py = top + (ey - top) * t; l += `<ellipse cx="${r(px + R(-0.4, 0.4))}" cy="${r(py)}" rx="${r(s * 0.022)}" ry="${r(s * 0.032)}" fill="${fill(pick(['#8a6bb3', '#9c7cc8', '#7a5aa0']))}"${line(null, 0.25)}/>`; } }
        return l + `<path d="M${r(cx - s * 0.16)} ${r(top)}Q${r(cx - s * 0.2)} ${r(floor)} ${r(cx)} ${r(floor)}Q${r(cx + s * 0.2)} ${r(floor)} ${r(cx + s * 0.16)} ${r(top)}Z" fill="${fill(vc)}"${line(bw ? null : mix(vc, '#000', 0.25), 0.4)}/>`; },
      flowers(cx, floor, s) { const top = floor - s * 0.24; let l = ''; for (let i = 0; i < 5; i++) { const a = -90 + (i / 4 - 0.5) * 80, L = s * R(0.4, 0.62), ex = cx + Math.cos(a * Math.PI / 180) * L, ey = top + Math.sin(a * Math.PI / 180) * L, c = pick(['#d16a5a', '#e0a040', '#8a6bb3', '#d88aa8', '#e8c040']);
          l += `<line x1="${r(cx)}" y1="${r(top)}" x2="${r(ex)}" y2="${r(ey)}" stroke="${bw ? '#111' : '#6b8a4a'}" stroke-width=".45"/>`; for (let k = 0; k < 6; k++) { const aa = k / 6 * Math.PI * 2; l += `<circle cx="${r(ex + Math.cos(aa) * s * 0.04)}" cy="${r(ey + Math.sin(aa) * s * 0.04)}" r="${r(s * 0.035)}" fill="${fill(c)}"${line(null, 0.25)}/>`; } l += `<circle cx="${r(ex)}" cy="${r(ey)}" r="${r(s * 0.025)}" fill="${fill('#5a3a20')}"/>`; }
        const vc = pick(['#4e6a8a', '#c06a45', '#d8c8b0']); return l + `<path d="M${r(cx - s * 0.1)} ${r(top)}L${r(cx + s * 0.1)} ${r(top)}Q${r(cx + s * 0.16)} ${r(floor)} ${r(cx)} ${r(floor)}Q${r(cx - s * 0.16)} ${r(floor)} ${r(cx - s * 0.1)} ${r(top)}Z" fill="${fill(vc)}"${line(bw ? null : mix(vc, '#000', 0.3), 0.4)}/>`; },
      veg(cx, floor, s) { const k = rs(); if (k < 0.35) { const c = pick(['#e0582a', '#e8a030', '#c84a2a']), w = s * 0.2; return `<path d="${['M', cx - w / 2, floor - w * 0.45, 'C', cx - w * 0.6, floor + w * 0.05, cx + w * 0.6, floor + w * 0.05, cx + w / 2, floor - w * 0.45, 'C', cx + w * 0.5, floor - w, cx - w * 0.5, floor - w, cx - w / 2, floor - w * 0.45].map((v) => (typeof v === 'number' ? r(v) : v)).join(' ')}Z" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.3), 0.4)}/><path d="M${r(cx)} ${r(floor - w * 0.85)}q${r(w * 0.1)} ${r(-w * 0.2)} ${r(w * 0.2)} ${r(-w * 0.15)}" fill="none" stroke="${bw ? '#111' : '#4a7a30'}" stroke-width=".8"/>`; }
        if (k < 0.65) { let g = ''; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = Math.sqrt(i) * s * 0.035; g += `<circle cx="${r(cx + Math.cos(a) * d)}" cy="${r(floor - s * 0.07 - Math.sin(a) * d * 0.8 - i * s * 0.008)}" r="${r(s * 0.04)}" fill="${fill(pick(['#5a3a6a', '#6a4a7a', '#4a2a5a']))}"${line(null, 0.3)}/>`; } return g; }
        const c = pick(['#5a9a3a', '#e8c030', '#c83a2a']), w = s * 0.2; return `<ellipse cx="${r(cx)}" cy="${r(floor - w * 0.42)}" rx="${r(w * 0.5)}" ry="${r(w * 0.42)}" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.3), 0.4)}/><line x1="${r(cx)}" y1="${r(floor - w * 0.84)}" x2="${r(cx + 0.6)}" y2="${r(floor - w * 1.05)}" stroke="${bw ? '#111' : '#5a4a2a'}" stroke-width=".7"/>`; },
      frame(cx, floor, s) { const w = s * 0.32, h = s * 0.4, c = pick(['#d8b878', '#c8a070', '#e8e0d0']); return `<rect x="${r(cx - w / 2)}" y="${r(floor - h)}" width="${r(w)}" height="${r(h)}" fill="${fill(c)}"${line(bw ? null : mix(c, '#000', 0.3), 0.5)}/><rect x="${r(cx - w * 0.36)}" y="${r(floor - h * 0.88)}" width="${r(w * 0.72)}" height="${r(h * 0.72)}" fill="${fill('#dde6ee')}"${line(bw ? null : '#a8b8c8', 0.3)}/><path d="M${r(cx - w * 0.36)} ${r(floor - h * 0.3)}l${r(w * 0.25)} ${r(-h * 0.25)}l${r(w * 0.2)} ${r(h * 0.15)}l${r(w * 0.27)} ${r(-h * 0.2)}V${r(floor - h * 0.16)}H${r(cx - w * 0.36)}Z" fill="${fill('#a8bccb')}" opacity=".8"/>`; },
      bottle(cx, floor, s) { const c = pick(['#5aa0a0', '#7ab0c0', '#9ab88a']), w = s * 0.16, h = s * 0.36; return `<path d="M${r(cx - w * 0.2)} ${r(floor - h)}L${r(cx + w * 0.2)} ${r(floor - h)}L${r(cx + w * 0.2)} ${r(floor - h * 0.7)}Q${r(cx + w / 2)} ${r(floor - h * 0.62)} ${r(cx + w / 2)} ${r(floor - h * 0.45)}L${r(cx + w / 2)} ${r(floor)}L${r(cx - w / 2)} ${r(floor)}L${r(cx - w / 2)} ${r(floor - h * 0.45)}Q${r(cx - w / 2)} ${r(floor - h * 0.62)} ${r(cx - w * 0.2)} ${r(floor - h * 0.7)}Z" fill="${fill(c)}" fill-opacity="${bw ? 1 : 0.75}"${line(bw ? null : mix(c, '#000', 0.3), 0.4)}/>`; } };
    const kinds = T.lav ? ['lavender', 'lavender', 'plant', 'mug'] : o.veg ? ['veg', 'veg', 'plant', 'bottle', 'veg', 'flowers'] : ['plant', 'trailing', 'mug', 'flowers', 'bottle', 'plant', 'frame', 'veg'];
    // one row of books and things between x0 and x1, standing on floor, with room s above it
    function row(x0, x1, floor, s, sparse) { let x = x0, g = '';
      const endKind = ends === 2 && s > 0 && !sparse ? 'lamp' : T.lav ? 'lavender' : 'plant', endW = s * (endKind === 'lamp' ? 0.5 : 0.42);
      if (ends && props > 0) { g += things[endKind](x0 + endW / 2, floor, s); x += endW + s * 0.05; x1 -= endW + s * 0.05; g += things[endKind === 'lamp' ? 'lamp' : endKind](x1 + s * 0.05 + endW / 2, floor, s); }
      while (x < x1 - s * 0.1) { const room = x1 - x, roll = rs();
        if (roll < props * (sparse ? 0.35 : 0.18) && room > s * 0.4) { const k = pick(kinds), w = s * 0.38; g += things[k](x + w / 2, floor, s * (sparse ? 0.9 : 0.75)); x += w + s * 0.04; continue; }
        if (roll < props * 0.18 + lean * 0.12 && room > s * 0.5) { const w = s * R(0.35, 0.5), n = 2 + Math.floor(R(0, 3)), st = stack(x, floor, w, n, s * R(0.07, 0.11)); g += st.s;
          if (rs() < props && !sparse) { const k = pick(['mug', 'plant', 'bottle']); g += things[k](x + w / 2, st.top, s * 0.55); } x += w + s * 0.04; continue; }
        if (roll > 1 - (1 - dens) * 0.35 || (sparse && roll > 0.55)) { x += s * R(0.1, 0.4); continue; }   // a gap
        const n = 3 + Math.floor(R(0, 9 * dens)), base = s * R(0.62, 0.9);
        for (let i = 0; i < n && x < x1 - s * 0.08; i++) { const w = Math.min(x1 - x, s * R(0.08, 0.17)), h = Math.min(s * 0.98, base * R(0.85, 1.12));
          const leanIt = i === n - 1 && rs() < lean * 0.5 && x1 - x > s * 0.35; if (leanIt) { const a = R(8, 16); g += book(x + h * Math.sin(a * Math.PI / 180) * 0.9, floor, w, h, -a); x += w + h * Math.sin(a * Math.PI / 180); }
          else { g += book(x, floor, w, h, 0); x += w + R(0, s * 0.006); } } }
      return g; }
    const pad = W * 0.01;
    if (tiers === 1) { const y = H * 0.86, s = H * 0.62; out += row(pad + W * 0.01, W - pad - W * 0.01, y + drift(W / 2, plankH * 0.25), s, false) + plank(pad, W - pad, y, plankH); }
    else { const yT = H * 0.46, yB = H * 0.92, s2 = (yB - yT - plankH) * 0.92, s1 = yT * 0.95;
      if (cab) { const wall = bw ? '#fff' : T.wall; back = `<path d="M${r(pad + 2)} ${r(yT + plankH)}L${r(W - pad - 2)} ${r(yT + plankH)}L${r(W - pad - 2)} ${r(yB)}L${r(pad + 2)} ${r(yB)}Z" fill="${wall}" opacity="${bw ? 1 : 0.85}"${bw ? line(null) : ''}/>`;
        const nd = Math.round(o.div == null ? R(0, 2.6) : o.div); for (let i = 1; i <= nd; i++) { const xx = pad + (W - 2 * pad) * i / (nd + 1); back += `<rect x="${r(xx - plankH * 0.4)}" y="${r(yT + plankH)}" width="${r(plankH * 0.8)}" height="${r(yB - yT - plankH)}" fill="${fill(wood)}"${line(bw ? null : mix(wood, '#000', 0.3), 0.4)}/>`; }
        back += `<rect x="${r(pad)}" y="${r(yT)}" width="${r(plankH * 0.9)}" height="${r(yB - yT + plankH)}" fill="${fill(wood)}"${line(null)}/><rect x="${r(W - pad - plankH * 0.9)}" y="${r(yT)}" width="${r(plankH * 0.9)}" height="${r(yB - yT + plankH)}" fill="${fill(wood)}"${line(null)}/>`; }
      out += row(pad + plankH * 1.2, W - pad - plankH * 1.2, yB, s2, false) + row(pad + W * 0.02, W - pad - W * 0.02, yT + drift(W / 2, plankH * 0.25), s1, true) + plank(pad - 1, W - pad + 1, yT, plankH) + plank(pad - 1, W - pad + 1, yB, plankH); }
    const tx = Math.round(o.tex == null ? 50 : o.tex), T2 = window.ABD_rows && !bw && tx ? window.ABD_rows.texture(uid + 'tx', tx, seed) : '';
    return `<defs>${defs}${T2}</defs>${T2 ? `<g filter="url(#${uid}tx)">${back}${out}</g>` : back + out}`; }

  window.ABD_shelf = { render, THEMES };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  ABD_geo.addShape('shelf', { l: 'Shelf (books and things)', grp: 'Shelves & mantels', tip: 'A shelf of books and things as a line or segment: open shelf or a cabinet with a back wall, one row or a top with a row below; books, leaning books, stacks, plants, lamps, mugs, lavender, flowers',
    mainPart: 'shelf', noLight: () => true, pal: { shelf: '#8a5a34' },
    s: [['theme', 'Colours', 0, 0, 6, '0 = by the seed; 1 rainbow, 2 blues, 3 lavender, 4 earthy, 5 pastel, 6 antique leather', 1], ['tiers', 'Tiers', 1, 1, 2, '1 an open shelf; 2 a top with a row below', 1],
      ['cab', 'Cabinet', 0, 0, 1, 'With two tiers: 0 open, 1 a box with a back wall and dividers', 1], ['dens', 'Books', 20, 70, 100, 'How full the shelf is'], ['props', 'Things', 0, 50, 100, 'Plants, lamps, mugs, vases between the books'],
      ['lean', 'Leaning', 0, 40, 100, 'Books leaning and lying in stacks'], ['ends', 'Ends', 0, 1, 2, 'At the two ends: 0 books, 1 plants, 2 lamps', 1], ['veg', 'Kitchen', 0, 0, 1, '1 = a kitchen shelf (vegetables, bottles, herbs)', 1], ['tex', 'Texture', 0, 50, 100, 'Surface: 0 flat colour; more = a bump map lit from the upper left and a little watercolour bleed']],
    base(o, x) { const th = o.theme || 1 + Math.floor(x.rs() * 6); x.note('theme', `${th} (${THEMES[th].n})`, o.theme ? 'slider' : 'by the seed'); return { th, sd: Math.floor(x.rs() * 1e6) }; },
    parts: [{ id: 'shelf', l: 'Shelf', tip: 'The shelf, its books and things (the colour is the wood)', draw: (x, c) => {
      const o = Object.assign({}, x.o, { theme: x.geo.th, wood: x.mode === 'bw' ? '#111' : c });
      return `<g transform="translate(0 45)">${render(o, x.geo.sd, 200, 110, x.uid + 'sh', x.mode === 'bw')}</g>`; } }] });
})();

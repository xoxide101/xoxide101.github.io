/* ABDCraft shape plugin: ROWS — scenes as a line or segment across a page (originals; reference pictures were style only).
   wall    : brick wall (ruined top), dry stone wall, two rows of pebbles, rock pile, standing stones, slate wall
   street  : row houses, little village, old town with a dome, night skyline with lamps, western main street
   clouds  : soft clouds, rain clouds, storm clouds
   desert  : a cactus garden (saguaro, barrel, prickly pear with flowers, agave, rocks, sand)
   Each is made from the seed with hand-like drift (slow sine waves and wobbly watercolour edges), never skew.
   ABD_rows.render(kind, o, seed, W, H, uid, bw) draws one into a W × H box. */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100, TAU = Math.PI * 2, GA = Math.PI * (3 - Math.sqrt(5));
  const rng = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const mix = (a, b, t) => { const p = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h), q = (h) => [1, 3, 5].map((i) => parseInt(p(h).slice(i, i + 2), 16)); const A = q(a), B = q(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // a closed wobbly outline through points (smoothed through mid-points) — the watercolour edge
  const smooth = (P) => { let d = ''; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += (i ? 'Q' : `M${r((P[P.length - 1][0] + a[0]) / 2)} ${r((P[P.length - 1][1] + a[1]) / 2)}Q`) + `${r(a[0])} ${r(a[1])} ${r(m[0])} ${r(m[1])}`; } return d + 'Z'; };
  const rect = (x, y, w, h, R, j) => { const P = []; const n = 3; for (let i = 0; i < n; i++) P.push([x + w * i / n + R(-j, j), y + R(-j, j)]); for (let i = 0; i < n; i++) P.push([x + w + R(-j, j), y + h * i / n + R(-j, j)]); for (let i = 0; i < n; i++) P.push([x + w - w * i / n + R(-j, j), y + h + R(-j, j)]); for (let i = 0; i < n; i++) P.push([x + R(-j, j), y + h - h * i / n + R(-j, j)]); return P; };
  const blob = (cx, cy, rx, ry, R, k, n) => { const P = [], a0 = R(0, TAU); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, f = 1 + R(-k, k); P.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]); } return P; };
  const PAL = {
    brick: ['#b5543a', '#c8663f', '#a0452f', '#d08a6a', '#8e4a3a', '#c97a58', '#9a8a80', '#d9a07a', '#b96a50'],
    stone: ['#d8cfc0', '#bdb3a4', '#a39a8e', '#8c8a86', '#c9b79a', '#e3ddd2', '#9aa3a8', '#c4a27a', '#7a7470'],
    slate: ['#4a5058', '#5a6068', '#3e444c', '#6a7078', '#555b63', '#707880'],
    peb: ['#d9c8b4', '#a8a8ac', '#5e6470', '#ece6dc', '#7a6a62', '#c4ccd6', '#a65a3a', '#e8d8c8', '#8a8c94', '#d6a070'],
    house: ['#c0392b', '#e8b4b8', '#a9bccb', '#3d5a80', '#f2d06b', '#e0e4e8', '#b07a5a', '#7fa68a', '#e89a4a', '#5a6b8a', '#d9a6c8', '#9a5a4a'],
    roof: ['#3a3f4a', '#5a6070', '#8a3a2a', '#4a5a6a', '#6a4a3a', '#2a2e36'],
    town: ['#7fb8d8', '#e8a0b8', '#a0d0a0', '#f4c060', '#9a90d0', '#f09a70', '#70b0c0', '#e0d070', '#d07080', '#60a0e0'] };
  // five looks per material (Look slider 1–5; 0 = the style's own colours)
  const LOOKB = [null, ['#b5543a', '#c8663f', '#a0452f', '#9a3e2c', '#c25a3c'], ['#c8a46a', '#b8945a', '#d4b47a', '#a8844e', '#c09a62'], ['#ece6dc', '#e0d8cc', '#f4f0e8', '#d8cfc2', '#e8e2d6'], ['#4a3a34', '#5a4038', '#3a302c', '#6a4a3e', '#523c34'], ['#e0c8a0', '#d4b890', '#ead6b0', '#c8a880', '#dcc098']];
  const LOOKS = [null, ['#9aa0a6', '#b4b8bc', '#80868c', '#c4c6c8', '#8c9094'], ['#d8b888', '#c8a070', '#e4c89c', '#b88c5c', '#d0a878'], ['#7a8898', '#8c9aa8', '#6a7888', '#a0acb8', '#5c6a7a'], ['#8a9070', '#a0a488', '#76805e', '#b0b498', '#6a7456'], PAL.peb];
  const LOOKH = [null, ['#c0392b', '#f2d06b', '#3d5a80', '#7fa68a', '#e89a4a', '#e8b4b8'], ['#e8b4b8', '#a8d5ba', '#f6d6a8', '#a7c7e7', '#d4b8e0', '#f2c6a0'], ['#a0452f', '#b5543a', '#d8cfc0', '#c9b79a', '#8e4a3a', '#bdb3a4'], ['#8a7a62', '#a85a3a', '#6b6b5e', '#c9b899', '#5e6b4a', '#b08a5a'], ['#f4f4f0', '#e8eef2', '#7aa0c0', '#3d6a90', '#f0e8d8', '#a8c8d8']];
  // texture: amt 0–100 (0 = flat). Edge bleed = low-frequency noise displacing the edges; bump = fine noise lit as a height map, multiplied in
  // texture(id, amount, seed, { warp }) — grain and light; warp (a number; 0 or false = none, the default everywhere unless the user sets Edge warp) nudges edges like watercolour bleed. warp:false keeps every
  // edge exactly where it was drawn (books: a top stays level, never one corner higher than the other)
  function texture(id, amt, seed, opt) { if (!amt) return ''; const k = amt / 100, wm = opt && typeof opt.warp === 'number' ? opt.warp : 1, warp = !(opt && opt.warp === false) && wm > 0, D = warp ? 'd' : 'SourceGraphic';
    return `<filter id="${id}" x="-4%" y="-8%" width="108%" height="116%" color-interpolation-filters="sRGB">` + (warp ? `<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${seed % 997}" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${(k * 2.4 * wm).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="d"/>` : '')
      + `<feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="${(seed + 7) % 997}" result="n"/><feDiffuseLighting in="n" surfaceScale="${(k * 0.9).toFixed(2)}" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="64"/></feDiffuseLighting>`
      + `<feComposite in="l" in2="${D}" operator="in" result="lc"/><feBlend in="${D}" in2="lc" mode="multiply" result="m"/><feComponentTransfer in="m"><feFuncR type="linear" slope="1.16"/><feFuncG type="linear" slope="1.16"/><feFuncB type="linear" slope="1.16"/></feComponentTransfer></filter>`; }
  const pick = (R, A) => A[Math.floor(R(0, 1) * A.length) % A.length];

  function render(kind, o, seed, W, H, uid, bw) {
    const rs = rng(seed), R = (a, b) => a + (b - a) * rs();
    const ph = [R(0, 6.3), R(0, 6.3), R(0, 6.3)], drift = (x, a) => a * (Math.sin(x / W * 3.1 + ph[0]) * 0.6 + Math.sin(x / W * 7.3 + ph[1]) * 0.3 + Math.sin(x / W * 13 + ph[2]) * 0.1);
    const fill = (c) => (bw ? '#fff' : c), ink = (c, w) => ` stroke="${bw ? '#111' : c}" stroke-width="${r(w || 0.5)}" stroke-linejoin="round"`;
    const st = Math.round(o.style || 1), amt = (o.amt == null ? 60 : o.amt) / 100, age = Math.max(-1, Math.min(1, (o.age || 0) / 100)), look = Math.max(0, Math.min(5, Math.round(o.look || 0))),
      rough = Math.max(0, Math.min(1, (o.rough == null ? 50 : o.rough) / 100 + Math.max(0, -age) * 0.35 - Math.max(0, age) * 0.4));
    let defs = `<linearGradient id="${uid}hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`, s = '';
    const shaded = (P, c, w) => `<path d="${smooth(P)}" fill="${fill(c)}"${ink(bw ? '#111' : mix(c, '#000', 0.4), w || 0.45)}/>` + (bw ? '' : `<path d="${smooth(P)}" fill="url(#${uid}hl)"/>`);
    const crack = (cx, cy, L, c) => { let d = `M${r(cx)} ${r(cy)}`, x = cx, y = cy, a = R(0, TAU); for (let i = 0; i < 3; i++) { a += R(-0.8, 0.8); x += Math.cos(a) * L / 3; y += Math.sin(a) * L / 3; d += `L${r(x)} ${r(y)}`; } return `<path d="${d}" fill="none" stroke="${bw ? '#111' : mix(c, '#000', 0.35)}" stroke-width=".3" opacity=".8"/>`; };

    if (kind === 'wall') {
      const base = H * 0.88;
      if (st === 1 || st === 6) {   // brick or slate courses, ruined top edge
        const pal = st === 1 ? LOOKB[look] || PAL.brick : look ? LOOKS[look].map((c) => mix(c, '#000', 0.3)) : PAL.slate, bh = H * (st === 1 ? 0.085 : 0.1), rows = Math.max(3, Math.round(4 + amt * 4)), gap = bh * 0.16;
        for (let k = 0; k < rows; k++) { const y = base - (k + 1) * bh, off = k % 2 ? R(0.3, 0.6) : 0; let x = -off * bh * 2.2;
          while (x < W) { const w = bh * (st === 1 ? R(1.9, 2.5) : R(1.6, 3.6)); const top = k >= rows - 2 + Math.round(drift(x, 1.4)) && age < 0.4 && rs() < 0.5 + rough * 0.3;
            if (!top || k < rows - 3) { const c = pick(R, pal); s += shaded(rect(Math.max(0, x + gap / 2), y + gap / 2, Math.min(W, x + w - gap / 2) - Math.max(0, x + gap / 2), bh - gap, R, bh * 0.06 * (0.5 + rough)), c, 0.4);
              if (!bw && rs() < rough * 0.5) s += `<circle cx="${r(x + w * R(0.2, 0.8))}" cy="${r(y + bh * R(0.3, 0.7))}" r="${r(bh * 0.06)}" fill="${mix(c, '#000', 0.5)}" opacity=".6"/>`; }
            x += w; } }
        if (!bw) s = `<rect x="0" y="${r(base - rows * bh)}" width="${W}" height="${r(rows * bh)}" fill="#f2ece4"/>` + s;
        s += `<path d="M0 ${r(base)}${Array.from({ length: 13 }, (_, i) => `L${r(i * W / 12)} ${r(base + 1 + Math.abs(drift(i * W / 12, 2)))}`).join('')}L${W} ${r(base)}" fill="none"${ink('#6a5a50', 0.4)}/>`; }
      else if (st === 2 || st === 4) {   // dry stone wall (packed courses) or a rock pile (big rocks behind, small in front)
        const pal = LOOKS[look] || PAL.stone, n = st === 2 ? 3 + Math.round(amt * 2) : 2;
        if (st === 2 && !bw) s += `<path d="${smooth(rect(4, base - H * 0.5, W - 8, H * 0.5, R, 1.5))}" fill="#2a2622"/>`;
        for (let k = 0; k < n; k++) { const ry = st === 2 ? H * 0.06 : H * (0.18 - k * 0.07), y = base - (st === 2 ? (k + 0.5) * H * 0.5 / n : ry * (k ? 1 : 1.6)); let x = R(0, 6);
          while (x < W - 4) { const rx = ry * R(1.2, st === 2 ? 2.6 : 1.6), c = pick(R, pal), cy = y + R(-ry * 0.2, ry * 0.2) + (st === 4 ? drift(x, ry * 0.4) : 0);
            s += shaded(blob(x + rx, cy, rx, ry * R(0.75, 1), R, 0.12 + rough * 0.12, st === 4 ? 7 : 9), c); if (rs() < 0.7) s += crack(x + rx * R(0.6, 1.4), cy - ry * 0.2, ry * 1.2, c); x += rx * (st === 2 ? 1.95 : 1.6); } } }
      else if (st === 3) {   // two rows of pebbles
        for (let k = 0; k < 2; k++) { const ry = H * 0.09, y = base - ry * (k ? 3 : 1.1); let x = R(0, 4);
          while (x < W - 4) { const rx = ry * R(0.9, 1.6), c = pick(R, LOOKS[look] || PAL.peb); if (!bw) s += `<path d="${smooth(blob(x + rx + 1, y + 1.2, rx, ry * 0.9, R, 0.12, 8))}" fill="#000" opacity=".18"/>`;
            s += shaded(blob(x + rx, y + R(-2, 2), rx, ry * R(0.8, 1), R, 0.14, 8), c, 0.35); x += rx * 2.05; } } }
      else if (st === 5) {   // standing stones (tall slabs, leaning a little, banded)
        let x = W * 0.02; const n = Math.round(7 + amt * 6), w0 = W * 0.9 / n;
        for (let i = 0; i < n; i++) { const w = w0 * R(0.7, 0.95), h = H * R(0.3, 0.7) * (0.6 + 0.4 * Math.sin(i / n * Math.PI)), c = pick(R, LOOKS[look] || PAL.stone), P = rect(x, base - h, w, h, R, w * 0.08);
          P[1][1] -= R(0, h * 0.2); P[2][1] += R(0, h * 0.15); s += shaded(P, c);
          for (let b = 0; b < 3; b++) { const yy = base - h * R(0.15, 0.9); s += `<path d="M${r(x + 1)} ${r(yy)}Q${r(x + w / 2)} ${r(yy + R(-3, 3))} ${r(x + w - 1)} ${r(yy + R(-2, 2))}" fill="none" stroke="${bw ? '#111' : mix(c, '#000', 0.3)}" stroke-width="${r(R(0.3, 1.2))}" opacity=".6"/>`; }
          x += w0; } }
      else if (st === 7) {   // fieldstone wall: round stones set in mortar
        const pal = LOOKS[look] || PAL.stone, top = base - H * (0.35 + amt * 0.2), ry = H * 0.055;
        s += `<path d="${smooth(rect(2, top, W - 4, base - top, R, 1.2))}" fill="${bw ? '#fff' : '#cfc6b6'}"${bw ? ink('#111', 0.5) : ''}/>`;
        for (let y = base - ry * 1.1; y > top + ry * 0.6; y -= ry * 1.9) { let x = R(2, 6); while (x < W - 6) { const rx = ry * R(1, 1.9), c = pick(R, pal); s += shaded(blob(x + rx, y + R(-ry * 0.15, ry * 0.15), rx * 0.92, ry * R(0.78, 0.95), R, 0.1 + rough * 0.1, 9), c, 0.4); x += rx * 2.1; } } }
      else if (st === 8) {   // garden wall: brick courses, capstones, pillars with balls, ivy when old
        const pal = LOOKB[look] || PAL.brick, bh = H * 0.075, rows = 3 + Math.round(amt * 2), gap = bh * 0.16, cc = pick(R, LOOKS[look] || ['#d8cfc0', '#c9bfae', '#e3ddd2']);
        if (!bw) s += `<rect x="0" y="${r(base - rows * bh)}" width="${W}" height="${r(rows * bh)}" fill="#e8e0d4"/>`;
        for (let k = 0; k < rows; k++) { const y = base - (k + 1) * bh; let x = k % 2 ? -bh : 0; while (x < W) { const w = bh * R(2, 2.4), c = pick(R, pal); s += shaded(rect(Math.max(0, x + gap / 2), y + gap / 2, Math.min(W, x + w - gap / 2) - Math.max(0, x + gap / 2), bh - gap, R, bh * 0.05 * (0.4 + rough)), c, 0.4); x += w; } }
        const yc = base - rows * bh, ch = bh * 1.1; let x = -2; while (x < W) { const w = bh * R(4, 6); s += shaded(rect(x, yc - ch, w - 0.6, ch, R, 0.3), cc, 0.45); x += w; }
        for (let i = 1; i < 4; i++) { const px = W * i / 4 + R(-8, 8), pw = bh * 2.6, c = mix(pick(R, pal), '#000', 0.08);
          s += shaded(rect(px - pw / 2, yc - ch * 1.6, pw, base - yc + ch * 1.6, R, 0.3), c, 0.45) + shaded(rect(px - pw * 0.62, yc - ch * 2.5, pw * 1.24, ch * 0.9, R, 0.2), cc, 0.45) + `<circle cx="${r(px)}" cy="${r(yc - ch * 2.5 - pw * 0.3)}" r="${r(pw * 0.32)}" fill="${fill(cc)}"${ink(mix(cc, '#000', 0.35), 0.45)}/>`; }
        if (age < -0.15 || rs() < 0.3) for (let v = 0; v < 2 + Math.round(-Math.min(0, age) * 3); v++) { let vx = R(0, W), vy = base; let d = `M${r(vx)} ${r(vy)}`, lv = '';
          for (let j = 0; j < 14; j++) { vx += R(-5, 5); vy -= R(1.5, 3.5); if (vy < yc - ch) break; d += `L${r(vx)} ${r(vy)}`; for (const sd of [-1, 1]) if (rs() < 0.7) { const lx = vx + sd * R(1.5, 3), ly = vy + R(-1, 1); lv += `<path d="M${r(lx)} ${r(ly)}m-1.3 0a1.3 1.1 0 1 0 2.6 0a1.3 1.1 0 1 0 -2.6 0" fill="${fill(pick(R, ['#4e7a3a', '#5f8a44', '#3f6a30']))}"${bw ? ink('#111', 0.3) : ''}/>`; } }
          s += `<path d="${d}" fill="none" stroke="${bw ? '#111' : '#4a5a2a'}" stroke-width=".45"/>` + lv; } }
      else if (st === 9) {   // cairns: stacks of flat stones, big to small
        const n = Math.round(5 + amt * 6); for (let i = 0; i < n; i++) { const cx = W * (i + 0.5) / n + R(-W * 0.015, W * 0.015); let y = base, rx = W / n * R(0.28, 0.4); const k = 3 + Math.floor(R(0, 4));
          for (let j = 0; j < k; j++) { const ry = rx * R(0.32, 0.45), c = pick(R, LOOKS[look] || PAL.peb); s += shaded(blob(cx + R(-rx * 0.1, rx * 0.1), y - ry, rx, ry, R, 0.08 + rough * 0.08, 10), c, 0.4); y -= ry * 1.85; rx *= R(0.7, 0.85); } }
        s += `<path d="M0 ${r(base)}${Array.from({ length: 13 }, (_, i) => `L${r(i * W / 12)} ${r(base + 1 + Math.abs(drift(i * W / 12, 2)))}`).join('')}L${W} ${r(base)}" fill="none"${ink('#6a5a50', 0.4)}/>`; }
      else {   // concrete blocks: crisp courses, split faces now and then (the modern wall)
        const bh = H * 0.11, rows = 3 + Math.round(amt * 2), pal = look ? LOOKS[look].map((c) => mix(c, '#a8a8a4', 0.45)) : ['#b8b8b4', '#a8a8a4', '#c4c2bc', '#9c9c98'];
        for (let k = 0; k < rows; k++) { const y = base - (k + 1) * bh; let x = k % 2 ? -bh : 0; while (x < W) { const w = bh * 2, c = pick(R, pal), x0 = Math.max(0, x + 0.4), x1 = Math.min(W, x + w - 0.4);
            s += `<rect x="${r(x0)}" y="${r(y + 0.4)}" width="${r(x1 - x0)}" height="${r(bh - 0.8)}" fill="${fill(c)}"${ink(mix(c, '#000', 0.3), 0.35)}/>` + (bw ? '' : `<rect x="${r(x0)}" y="${r(y + 0.4)}" width="${r(x1 - x0)}" height="${r(bh - 0.8)}" fill="url(#${uid}hl)" opacity=".5"/>`);
            if (rs() < 0.35) for (let q = 1; q < 5; q++) s += `<line x1="${r(x0 + (x1 - x0) * q / 5 + R(-1, 1))}" y1="${r(y + 1)}" x2="${r(x0 + (x1 - x0) * q / 5 + R(-1, 1))}" y2="${r(y + bh - 1)}" stroke="${bw ? '#111' : mix(c, '#000', 0.2)}" stroke-width=".3"/>`;
            if (rough > 0.5 && rs() < rough * 0.3) s += crack(x0 + (x1 - x0) * R(0.2, 0.8), y + bh * 0.3, bh * 0.8, c); x += w; } } }
      if (age < 0 && !bw) for (let i = 0; i < Math.round(-age * 16); i++) { const mx = R(0, W), my = base - H * R(0.05, 0.42); s += `<path d="${smooth(blob(mx, my, R(2, 5), R(1, 2.2), R, 0.3, 7))}" fill="${pick(R, ['#6a8a3a', '#7a9a4a', '#5a7a30'])}" opacity=".75"/>`; } }

    else if (kind === 'street') {
      const base = H * 0.9; let x = W * 0.01;
      const night = st === 4;
      if (st === 4 || st === 8) {   // night skyline (4) or the modern city by day (8): towers, lit windows, a wash below, lamps along a rail
        if (!bw) defs += `<linearGradient id="${uid}sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3260"/><stop offset="1" stop-color="#4a7ab0" stop-opacity=".6"/></linearGradient>`;
        while (x < W * 0.99) { const w = W * R(0.03, 0.07), h = H * R(0.25, 0.7) * (0.7 + 0.3 * Math.abs(Math.sin(x / W * 5 + ph[0]))), top = base - h, c = bw ? '#111' : night ? pick(R, ['#1f2650', '#2a3468', '#34407a', '#3a5090']) : pick(R, LOOKH[look] ? LOOKH[look].map((q) => mix(q, '#8aa8c0', 0.5)) : ['#8aa8c0', '#a0b8cc', '#7890a8', '#b8c8d4', '#c8ccd0', '#6a8298']);
          s += `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(h)}" fill="${c}"/>`; const tp = rs();
          if (tp < 0.25) s += `<path d="M${r(x)} ${r(top)}L${r(x + w / 2)} ${r(top - w * 0.6)}L${r(x + w)} ${r(top)}Z" fill="${c}"/>`; else if (tp < 0.45) s += `<line x1="${r(x + w / 2)}" y1="${r(top)}" x2="${r(x + w / 2)}" y2="${r(top - h * 0.25)}" stroke="${c}" stroke-width=".7"/><rect x="${r(x + w * 0.3)}" y="${r(top - h * 0.08)}" width="${r(w * 0.4)}" height="${r(h * 0.08)}" fill="${c}"/>`;
          for (let wy = top + 2; wy < base - 3; wy += 2.6) for (let wx = x + 1; wx < x + w - 1; wx += 1.8) if (!night || rs() < 0.22 + amt * 0.3) s += `<rect x="${r(wx)}" y="${r(wy)}" width=".8" height="1.1" fill="${bw ? '#fff' : night ? '#fff6c8' : '#e6eff5'}" opacity="${night ? r(R(0.5, 1)) : 0.85}"/>`;
          x += w + R(0, W * 0.006); }
        if (!bw && night) s += `<path d="M0 ${r(base - H * 0.25)}${Array.from({ length: 25 }, (_, i) => `L${r(i * W / 24)} ${r(base - H * (0.2 + 0.12 * Math.abs(Math.sin(i * 1.7 + ph[1]))))}`).join('')}L${W} ${r(base + 4)}L0 ${r(base + 4)}Z" fill="url(#${uid}sk)" opacity=".85"/>`;
        s += `<line x1="0" y1="${r(base + 2)}" x2="${W}" y2="${r(base + 2)}"${ink('#1a1e3a', 0.8)}/>`; if (!night) for (let i = 0; i < 16; i++) { const tx = R(0, W), tr = R(2.2, 4); s += `<line x1="${r(tx)}" y1="${r(base - tr)}" x2="${r(tx)}" y2="${r(base + 1)}"${ink('#5a4a3a', 0.6)}/><circle cx="${r(tx)}" cy="${r(base - tr * 1.3)}" r="${r(tr)}" fill="${fill(pick(R, ['#5f8a4a', '#6f9a54', '#4e7a3e']))}"${ink(bw ? '#111' : '#3e6a30', 0.35)}/>`; }
        if (night) for (let i = 1; i < 8; i++) { const lx = i * W / 8 + R(-4, 4); s += (bw ? '' : `<circle cx="${r(lx)}" cy="${r(base - 9)}" r="3.5" fill="#ffe8a0" opacity=".35"/>`) + `<line x1="${r(lx)}" y1="${r(base - 9)}" x2="${r(lx)}" y2="${r(base + 5)}"${ink('#1a1e3a', 0.6)}/><circle cx="${r(lx)}" cy="${r(base - 9)}" r="1" fill="${bw ? '#111' : '#ffe080'}"/>`; } }
      else {
        const pal = LOOKH[look] || (st === 2 ? PAL.town : st === 5 ? ['#7aa0b0', '#c8c0b0', '#a03a30', '#c06a3a', '#8a8a90', '#a8c060', '#d8b860', '#e0d8c8'] : st === 7 ? ['#e8e0d0', '#d8cfc0', '#f0ebe0', '#c9bfae'] : st === 9 ? ['#f0e8d8', '#e8dcc0', '#f4efe4', '#d8c8a8'] : st === 10 ? ['#e8b4b8', '#a8d5ba', '#f6d6a8', '#a7c7e7', '#d4b8e0', '#7fa68a', '#e89a4a'] : PAL.house), dome = st === 3 || st === 7 ? Math.floor(R(2, 6)) : -1; let i = 0;
        while (x < W * 0.99) { const w = Math.min(W * 0.99 - x, W * (st === 2 ? R(0.05, 0.075) : st === 5 ? R(0.08, 0.12) : st === 7 ? R(0.08, 0.13) : st === 9 ? R(0.07, 0.1) : st === 10 ? R(0.04, 0.06) : R(0.05, 0.085))); if (w < W * 0.025) break;
          const fl = st === 5 ? (rs() < 0.5 ? 1 : 2) : st === 9 ? 1 : st === 10 ? 3 : st === 7 ? 2 + Math.floor(R(0, 2)) : 2 + Math.floor(R(0, st === 2 ? 3 : 4)), fh = H * (st === 2 ? 0.1 : st === 9 ? 0.17 : 0.11), body = fl * fh + H * 0.05, top = base - body, c = pick(R, pal), dk = mix(c, '#000', 0.35);
          // roof: gable, steep, flat with cornice, mansard (and once in the old town, a dome)
          const rt0 = st === 5 ? (rs() < 0.75 ? 2 : 0) : st === 2 || st === 6 ? (rs() < 0.8 ? 0 : 1) : st === 7 ? 4 : st === 9 ? 5 : st === 10 ? 1 : Math.floor(R(0, 4)), rt = st !== 7 && st !== 9 && age > 0 && rs() < age * 0.7 ? 2 : rt0;
          if (i === dome) { s += `<path d="M${r(x + w * 0.1)} ${r(top)}Q${r(x + w / 2)} ${r(top - w * 1.3)} ${r(x + w * 0.9)} ${r(top)}Z" fill="${fill('#8ab0b0')}"${ink('#4a6a6a', 0.45)}/><line x1="${r(x + w / 2)}" y1="${r(top - w * 0.66)}" x2="${r(x + w / 2)}" y2="${r(top - w * 0.95)}"${ink('#4a6a6a', 0.5)}/>`; }
          else if (rt === 0 || rt === 1) { const rh = w * (rt ? 1.1 : 0.55), rc = st === 2 ? mix(c, '#000', 0.25) : pick(R, PAL.roof); s += `<path d="M${r(x - 0.6)} ${r(top)}L${r(x + w / 2)} ${r(top - rh)}L${r(x + w + 0.6)} ${r(top)}Z" fill="${fill(rc)}"${ink(mix(rc, '#000', 0.3), 0.4)}/>`;
            if (rs() < 0.6) s += `<rect x="${r(x + w * 0.4)}" y="${r(top - rh * 0.55)}" width="${r(w * 0.2)}" height="${r(rh * 0.3)}" fill="${fill('#f0ece0')}"${ink(dk, 0.3)}/>`;
            if (st === 10) for (let z = 0; z < 6; z++) { const zx = x + w * z / 6; s += `<path d="M${r(zx)} ${r(top)}l${r(w / 12)} 1.2l${r(w / 12)} -1.2" fill="none"${ink(bw ? '#111' : '#fff', 0.35)}/>`; }
            if (st === 6) s += `<path d="M${r(x - 0.6)} ${r(top)}L${r(x + w / 2)} ${r(top - rh)}L${r(x + w + 0.6)} ${r(top)}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>` + `<path d="M${r(x + 0.8)} ${r(top - 1.3)}L${r(x + w / 2)} ${r(top - rh + 1.5)}L${r(x + w - 0.8)} ${r(top - 1.3)}" fill="none" stroke="${bw ? '#111' : '#b8cce0'}" stroke-width=".4"/>` + (bw ? '' : Array.from({ length: 3 }, (_, q) => `<path d="M${r(x + w * (0.2 + q * 0.25))} ${r(top + 0.4)}q.4 1.6 .8 0" fill="#fff" stroke="#b8cce0" stroke-width=".25"/>`).join('')); }
          else if (rt === 4) { const rh = w * 0.22; s += `<path d="M${r(x - 1)} ${r(top - 1.4)}L${r(x + w / 2)} ${r(top - 1.4 - rh)}L${r(x + w + 1)} ${r(top - 1.4)}Z" fill="${fill(mix(c, '#fff', 0.15))}"${ink(dk, 0.4)}/><rect x="${r(x - 1.2)}" y="${r(top - 1.6)}" width="${r(w + 2.4)}" height="1.8" fill="${fill(mix(c, '#000', 0.1))}"${ink(dk, 0.35)}/>`; }
          else if (rt === 5) { const rh = w * 0.36, th = '#c8a050'; s += `<path d="M${r(x - 2)} ${r(top + 1.2)}L${r(x + w * 0.2)} ${r(top - rh * 0.92)}Q${r(x + w / 2)} ${r(top - rh * 1.08)} ${r(x + w * 0.8)} ${r(top - rh * 0.92)}L${r(x + w + 2)} ${r(top + 1.2)}Q${r(x + w / 2)} ${r(top + 2.4)} ${r(x - 2)} ${r(top + 1.2)}Z" fill="${fill(th)}"${ink(mix(th, '#000', 0.35), 0.45)}/>`;
            for (let z = 1; z < 8; z++) { const zx = x - 1 + (w + 2) * z / 8; s += `<line x1="${r(zx)}" y1="${r(top)}" x2="${r(zx + (zx - x - w / 2) * 0.1)}" y2="${r(top - rh * 0.9 * Math.sin(z / 8 * Math.PI))}" stroke="${bw ? '#111' : mix(th, '#000', 0.25)}" stroke-width=".3"/>`; } }
          else if (rt === 2) s += `<rect x="${r(x - 0.8)}" y="${r(top - 2)}" width="${r(w + 1.6)}" height="2.2" fill="${fill(dk)}"${ink(dk, 0.3)}/>` + (st === 5 && rs() < 0.6 ? `<path d="M${r(x + w * 0.25)} ${r(top - 2)}Q${r(x + w / 2)} ${r(top - 7)} ${r(x + w * 0.75)} ${r(top - 2)}Z" fill="${fill(mix(c, '#fff', 0.3))}"${ink(dk, 0.35)}/>` : '');
          else s += `<path d="M${r(x - 0.5)} ${r(top)}L${r(x + w * 0.12)} ${r(top - fh * 0.8)}L${r(x + w * 0.88)} ${r(top - fh * 0.8)}L${r(x + w + 0.5)} ${r(top)}Z" fill="${fill(pick(R, PAL.roof))}"${ink('#222', 0.35)}/>`;
          if (rs() < (age < 0 ? 0.85 : age > 0 ? 0.6 - age * 0.5 : 0.6) && rt !== 2 && rt !== 4) s += `<rect x="${r(x + w * R(0.1, 0.75))}" y="${r(top - w * 0.7)}" width="${r(w * 0.1)}" height="${r(w * 0.5)}" fill="${fill('#a0553a')}"${ink('#5a2a1a', 0.3)}/>`;
          s += `<path d="${smooth(rect(x, top, w, body, R, 0.25))}" fill="${fill(c)}"${ink(dk, 0.4)}/>` + (bw ? '' : `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(body)}" fill="url(#${uid}hl)" opacity=".6"/>`);
          if (st !== 7 && st !== 8 && st !== 10 && age < 0 && rs() < -age * 0.8) { const nc = Math.max(1, Math.round(w / (st === 2 ? 5 : 6))); const bc = bw ? '#111' : '#4a3426'; s += `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(body)}" fill="${fill('#efe6d2')}"/>`; for (let f = 0; f <= fl; f++) s += `<line x1="${r(x)}" y1="${r(top + f * fh + (f ? H * 0.02 : 0))}" x2="${r(x + w)}" y2="${r(top + f * fh + (f ? H * 0.02 : 0))}" stroke="${bc}" stroke-width=".9"/>`;
            for (let k = 0; k <= nc; k++) s += `<line x1="${r(x + w * k / nc)}" y1="${r(top)}" x2="${r(x + w * k / nc)}" y2="${r(base)}" stroke="${bc}" stroke-width=".8"/>`; for (let f = 1; f < fl; f++) s += `<path d="M${r(x)} ${r(top + (f + 1) * fh)}L${r(x + w / nc)} ${r(top + f * fh + H * 0.02)}M${r(x + w)} ${r(top + (f + 1) * fh)}L${r(x + w - w / nc)} ${r(top + f * fh + H * 0.02)}" stroke="${bc}" stroke-width=".7"/>`; }
          // windows: a grid per floor, arched now and then; the door on the ground floor; a porch for the western street
          const nc = Math.max(1, Math.round(w / (st === 2 ? 5 : 6))), arch = st === 7 || rs() < 0.3, wc = bw ? '#fff' : st === 6 ? '#ffe9a8' : mix('#4a5a78', c, 0.15);
          for (let f = 0; f < fl; f++) for (let k = 0; k < nc; k++) { if (f === 0 && k === Math.floor(nc / 2)) continue; const ww = w / nc * 0.5, wx = x + w / nc * (k + 0.25), wy = top + H * 0.035 + f * fh, wh = fh * 0.55;
            s += arch ? `<path d="M${r(wx)} ${r(wy + wh)}L${r(wx)} ${r(wy + ww / 2)}A${r(ww / 2)} ${r(ww / 2)} 0 0 1 ${r(wx + ww)} ${r(wy + ww / 2)}L${r(wx + ww)} ${r(wy + wh)}Z" fill="${wc}"${ink('#fff', 0.35)}/>` : `<rect x="${r(wx)}" y="${r(wy)}" width="${r(ww)}" height="${r(wh)}" fill="${wc}"${ink(bw ? '#111' : '#f4f0e8', 0.35)}/>`; }
          const dw = w / nc * 0.5, dx = x + w / nc * (Math.floor(nc / 2) + 0.25); s += `<rect x="${r(dx)}" y="${r(base - fh * 0.75)}" width="${r(dw)}" height="${r(fh * 0.75)}" fill="${fill(pick(R, ['#8a2a20', '#3a4a6a', '#5a3a2a', '#2a5a4a']))}"${ink('#222', 0.35)}/>`;
          if (st === 5) { s += `<rect x="${r(x)}" y="${r(base - fh * 1.05)}" width="${r(w)}" height="1.4" fill="${fill(mix(c, '#000', 0.2))}"/>`; for (let p = 0; p <= 3; p++) s += `<line x1="${r(x + w * p / 3)}" y1="${r(base - fh * 1.05)}" x2="${r(x + w * p / 3)}" y2="${r(base)}"${ink('#4a3a2a', 0.45)}/>`; }
          const glass = st !== 7 && st !== 9 && age > 0.3 && rs() < age;
          if (glass) for (let f = 1; f < fl; f++) { const gy = top + H * 0.03 + f * fh; s += `<rect x="${r(x + w * 0.08)}" y="${r(gy)}" width="${r(w * 0.84)}" height="${r(fh * 0.62)}" fill="${bw ? '#fff' : '#bcd4e2'}"${ink(bw ? '#111' : '#f4f8fa', 0.4)}/>` + (bw ? '' : `<line x1="${r(x + w * 0.2)}" y1="${r(gy + fh * 0.55)}" x2="${r(x + w * 0.45)}" y2="${r(gy + 0.5)}" stroke="#fff" stroke-width=".5" opacity=".7"/>`); }
          if (st === 7) { const ncol = Math.max(3, Math.min(6, Math.round(w / 8))), cw = w * 0.055; for (let k = 0; k < ncol; k++) { const cx2 = x + w * (k + 0.5) / ncol; s += `<rect x="${r(cx2 - cw / 2)}" y="${r(top + 1)}" width="${r(cw)}" height="${r(body - 2.5)}" fill="${fill(mix(c, '#fff', 0.35))}"${ink(dk, 0.35)}/>`; }
            s += `<rect x="${r(x - 1)}" y="${r(base - 1.2)}" width="${r(w + 2)}" height="1.2" fill="${fill(mix(c, '#000', 0.12))}"${ink(dk, 0.3)}/><rect x="${r(x - 2)}" y="${r(base - 0.2)}" width="${r(w + 4)}" height="1" fill="${fill(mix(c, '#000', 0.18))}"${ink(dk, 0.3)}/>`; }
          if (st === 10) { const bx2 = x + w * 0.08, bw2 = w * 0.42, by = top + fh * 1 + H * 0.02; s += `<path d="M${r(bx2)} ${r(base - fh * 0.1)}L${r(bx2)} ${r(by)}L${r(bx2 + bw2)} ${r(by)}L${r(bx2 + bw2)} ${r(base - fh * 0.1)}Z" fill="${fill(mix(c, '#fff', 0.2))}"${ink(dk, 0.4)}/>`; for (let f = 0; f < 2; f++) s += `<rect x="${r(bx2 + bw2 * 0.15)}" y="${r(by + 1 + f * fh)}" width="${r(bw2 * 0.7)}" height="${r(fh * 0.5)}" fill="${bw ? '#fff' : '#4a5a78'}"${ink(bw ? '#111' : '#fff', 0.35)}/>`; }
          if (st === 9) { for (let q = 0; q < w; q += 1.6) s += `<line x1="${r(x + q)}" y1="${r(base - fh * 0.32)}" x2="${r(x + q)}" y2="${r(base)}" stroke="${bw ? '#111' : '#f4f0e6'}" stroke-width=".45"/>`; s += `<line x1="${r(x)}" y1="${r(base - fh * 0.22)}" x2="${r(x + w)}" y2="${r(base - fh * 0.22)}" stroke="${bw ? '#111' : '#f4f0e6'}" stroke-width=".4"/>`;
            if (rs() < 0.7) s += `<path d="${smooth(blob(x + w * R(0.15, 0.85), base - 2.5, R(2.5, 4), R(2, 3), R, 0.2, 8))}" fill="${fill(pick(R, ['#6f9a54', '#5f8a4a', '#7fa65a']))}"${ink(bw ? '#111' : '#4e7a3e', 0.35)}/>`; }
          if (st === 1 && rs() < 0.3) { const bx = x + R(0, w); s += `<circle cx="${r(bx)}" cy="${r(base - 3)}" r="${r(R(2, 3.5))}" fill="${fill('#7a9a5a')}"${ink('#4a6a3a', 0.3)}/>`; }
          x += w + (st === 5 ? 0.4 : 0); i++; }
        s += `<line x1="0" y1="${r(base)}" x2="${W}" y2="${r(base)}"${ink(st === 5 ? '#a08a60' : '#6a6a70', st === 5 ? 1.4 : 0.6)}/>`;
        if (st === 6) { s += `<path d="M0 ${r(base + 0.5)}${Array.from({ length: 25 }, (_, q) => `L${r(q * W / 24)} ${r(base - 1.2 - Math.abs(drift(q * W / 24, 2.2)))}`).join('')}L${W} ${r(base + 3)}L0 ${r(base + 3)}Z" fill="#fff"${ink(bw ? '#111' : '#c8d8e8', 0.4)}/>`;
          for (let q = 0; q < Math.round(20 + amt * 50); q++) s += `<circle cx="${r(R(0, W))}" cy="${r(R(2, base - 8))}" r="${r(R(0.4, 1))}" fill="#fff"${ink(bw ? '#111' : '#a8c0d8', 0.25)}/>`; }
        if (st === 3) for (let k = 0; k < W; k += 2) s += `<line x1="${r(k)}" y1="${r(base - 4)}" x2="${r(k)}" y2="${r(base)}"${ink('#333', 0.25)}/>`; } }

    else if (kind === 'clouds') {   // overlapping puffs; light from above; rain or storm below
      const n = Math.round(4 + amt * 4), cy = H * 0.5, rain = st >= 2, dark = st === 3;
      if (!bw) defs += `<radialGradient id="${uid}cl" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="${dark ? '#9aa8b8' : '#dbe8f4'}"/><stop offset="1" stop-color="${dark ? '#56657a' : '#8fb0d0'}"/></radialGradient>`;
      for (let i = 0; i < n; i++) { const cx = W * (i + 0.5) / n + R(-W * 0.03, W * 0.03), w = W / n * R(0.7, 1.05), h = H * R(0.22, 0.38), P = [];
        const puffs = 5 + Math.floor(R(0, 4)); let g = '';
        for (let k = 0; k < puffs; k++) { const t = k / (puffs - 1), px = cx - w / 2 + t * w, pr = h * (0.35 + 0.35 * Math.sin(t * Math.PI)) * R(0.8, 1.15), py = cy + drift(px, H * 0.06) - pr * 0.4;
          g += `<circle cx="${r(px)}" cy="${r(py)}" r="${r(pr)}" fill="${bw ? '#fff' : `url(#${uid}cl)`}"${bw ? ink('#111', 0.45) : ''} opacity="${bw ? 1 : r(R(0.8, 0.97))}"/>`; P.push(px); }
        g += `<rect x="${r(cx - w / 2)}" y="${r(cy + drift(cx, H * 0.06) - h * 0.05)}" width="${r(w)}" height="${r(h * 0.32)}" rx="${r(h * 0.16)}" fill="${bw ? '#fff' : dark ? '#6a7a8e' : '#b8cee4'}" opacity="${bw ? 1 : 0.9}"${bw ? ink('#111', 0.45) : ''}/>`;
        s += g;
        if (rain) for (let k = 0; k < 10 + amt * 14; k++) { const dx = cx + R(-w / 2, w / 2), dy = cy + h * 0.4 + R(0, H * 0.35); s += dark && k % 9 === 0 ? `<path d="M${r(dx)} ${r(dy - 4)}l-2 5h2.4l-2 5" fill="none"${ink('#e8c040', 0.7)}/>` : `<ellipse cx="${r(dx)}" cy="${r(dy)}" rx=".5" ry="1.1" fill="${bw ? '#111' : '#4a78a8'}" opacity="${r(R(0.5, 0.9))}"/>`; } } }

    else if (kind === 'desert') {   // a cactus garden: tall ones behind, low ones and rocks in front, sand along the bottom
      const base = H * 0.9, G = ['#6a9a7a', '#7aa68a', '#5a8a6a', '#8ab088', '#9aaa70', '#7a9a6a'], items = [];
      const n = Math.round(12 + amt * 14);
      for (let i = 0; i < n; i++) items.push({ x: W * (i + R(0.1, 0.9)) / n, k: rs(), back: rs() < 0.45 });
      items.sort((a, b) => (b.back - a.back));
      const sag = (x, h, c) => { const w = h * 0.12; let g = `<rect x="${r(x - w / 2)}" y="${r(base - h)}" width="${r(w)}" height="${r(h)}" rx="${r(w / 2)}" fill="${fill(c)}"${ink(mix(c, '#000', 0.35), 0.4)}/>`;
        for (const sd of [-1, 1]) if (rs() < 0.8) { const ay = base - h * R(0.35, 0.6), ah = h * R(0.25, 0.4), ax = x + sd * w * 1.3; g += `<path d="M${r(x)} ${r(ay)}L${r(ax)} ${r(ay)}L${r(ax)} ${r(ay - ah)}" fill="none" stroke="${bw ? '#111' : mix(c, '#000', 0.35)}" stroke-width="${r(w * 0.9 + 0.8)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${r(x)} ${r(ay)}L${r(ax)} ${r(ay)}L${r(ax)} ${r(ay - ah)}" fill="none" stroke="${fill(c)}" stroke-width="${r(w * 0.9)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
        for (let k = -1; k <= 1; k++) g += `<line x1="${r(x + k * w * 0.25)}" y1="${r(base - h + w * 0.4)}" x2="${r(x + k * w * 0.25)}" y2="${r(base)}" stroke="${bw ? '#111' : mix(c, '#000', 0.25)}" stroke-width=".3"/>`; return g; };
      const barrel = (x, h, c) => { let g = `<ellipse cx="${r(x)}" cy="${r(base - h / 2)}" rx="${r(h * 0.5)}" ry="${r(h / 2)}" fill="${fill(c)}"${ink(mix(c, '#000', 0.35), 0.4)}/>`;
        for (let k = -2; k <= 2; k++) g += `<path d="M${r(x)} ${r(base - h)}Q${r(x + k * h * 0.22)} ${r(base - h / 2)} ${r(x)} ${r(base)}" fill="none" stroke="${bw ? '#111' : mix(c, '#000', 0.3)}" stroke-width=".3"/>`;
        for (let k = 0; k < 8; k++) { const a = k * GA * 2, px = x + Math.sin(a) * h * 0.38, py = base - h / 2 + Math.cos(a) * h * 0.4; g += `<circle cx="${r(px)}" cy="${r(py)}" r=".45" fill="${bw ? '#111' : '#d8b060'}"/>`; } return g; };
      const pear = (x, h, c) => { let g = ''; const pads = [[x, base - h * 0.3, h * 0.22, h * 0.3]]; for (let k = 0; k < 4 + amt * 3; k++) { const p = pads[Math.floor(R(0, pads.length))], a = -Math.PI / 2 + R(-1, 1); pads.push([p[0] + Math.cos(a) * p[3] * 1.1, p[1] + Math.sin(a) * p[3] * 1.2, p[2] * 0.82, p[3] * 0.82]); }
        for (const p of pads) { g += `<path d="${smooth(blob(p[0], p[1], p[2], p[3], R, 0.06, 8))}" fill="${fill(c)}"${ink(mix(c, '#000', 0.35), 0.4)}/>`; for (let k = 0; k < 4; k++) g += `<circle cx="${r(p[0] + R(-p[2], p[2]) * 0.6)}" cy="${r(p[1] + R(-p[3], p[3]) * 0.6)}" r=".35" fill="${bw ? '#111' : mix(c, '#000', 0.4)}"/>`; }
        for (let k = 0; k < 3; k++) { const p = pads[pads.length - 1 - k]; if (p) g += `<circle cx="${r(p[0] + R(-1, 1))}" cy="${r(p[1] - p[3])}" r="${r(h * 0.05)}" fill="${fill(rs() < 0.5 ? '#c05060' : '#e0a040')}"${ink('#7a2a30', 0.3)}/>`; } return g; };
      const agave = (x, h, c) => { let g = ''; const n2 = 9; for (let k = 0; k < n2; k++) { const a = -Math.PI / 2 + (((k * GA) % TAU) / TAU - 0.5) * 2.6, L = h * R(0.6, 1), ex = x + Math.cos(a) * L, ey = base + Math.sin(a) * L, sx = x + Math.cos(a + 1.57) * h * 0.06, tx = x - Math.cos(a + 1.57) * h * 0.06;
          g += `<path d="M${r(sx)} ${r(base)}Q${r((sx + ex) / 2)} ${r((base + ey) / 2)} ${r(ex)} ${r(ey)}Q${r((tx + ex) / 2)} ${r((base + ey) / 2)} ${r(tx)} ${r(base)}Z" fill="${fill(mix(c, '#cfd8a0', R(0, 0.35)))}"${ink(mix(c, '#000', 0.35), 0.35)}/>`; } return g; };
      const rock = (x, h) => { const c = pick(R, ['#d8b8a8', '#c8a898', '#e0c8b8', '#b8a090']); return shaded(blob(x, base - h * 0.35, h * 0.7, h * 0.4, R, 0.15, 7), c, 0.35); };
      for (const it of items) { const c = pick(R, G), h = H * (it.back ? R(0.45, 0.8) : R(0.15, 0.35));
        s += it.back ? (it.k < 0.4 ? sag(it.x, h, c) : it.k < 0.7 ? pear(it.x, h * 0.9, c) : sag(it.x, h * 0.7, c))
          : it.k < 0.3 ? barrel(it.x, h, c) : it.k < 0.6 ? agave(it.x, h, c) : it.k < 0.8 ? rock(it.x, h) : pear(it.x, h, c); }
      s += `<path d="M0 ${r(base)}${Array.from({ length: 21 }, (_, i) => `L${r(i * W / 20)} ${r(base - 1 + drift(i * W / 20, 2))}`).join('')}L${W} ${r(base + 5)}L0 ${r(base + 5)}Z" fill="${fill('#e0cdb8')}"${ink('#b8a08a', 0.35)}/>`;
      if (!bw) for (let k = 0; k < 40; k++) s += `<circle cx="${r(R(0, W))}" cy="${r(base + R(0, 4))}" r="${r(R(0.2, 0.6))}" fill="#a08a70" opacity=".6"/>`; }
    else if (kind === 'mountains') {   // ranges back to front: 1/f ridges (midpoint displacement), farther = lighter and bluer
      const base = H * 0.92, ranges = 3 + Math.round(amt * 2), pal = st === 4 ? ['#e8c8a8', '#d8a078', '#c07850', '#a05a3a', '#804030'] : st === 3 ? ['#c8dcc0', '#a8c898', '#88b078', '#6a9a5a', '#4a7a40'] : ['#d8e2ee', '#b0c4da', '#8aa4c2', '#6a86a8', '#4a6688'];
      const ridge = (y0, amp, rgh) => { let P = [[0, y0], [W, y0 + R(-amp, amp) * 0.3]]; for (let lvl = 0, a = amp; lvl < 7; lvl++, a *= rgh) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; Q.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + R(-a, a)]); Q.push(q); } P = Q; } return P; };
      for (let k = 0; k < ranges; k++) { const t = k / Math.max(1, ranges - 1), y0 = H * (0.3 + t * 0.4), amp = H * (st === 3 ? 0.12 : st === 4 ? 0.05 : 0.3) * (1 - t * 0.4), c = pal[Math.min(pal.length - 1, Math.round(t * (pal.length - 1)))];
        let P = ridge(y0, amp, st === 3 ? 0.42 : 0.5 + rough * 0.12); if (st === 4) P = P.map(([x, y]) => [x, Math.round(y / (H * 0.07)) * H * 0.07]);   // mesas: flat tops in terraces
        s += `<path d="M0 ${r(base)}${P.map(([x, y]) => `L${r(x)} ${r(y)}`).join('')}L${W} ${r(base)}Z" fill="${fill(c)}"${bw ? ink('#111', 0.5) : ''} opacity="${bw ? 1 : r(0.75 + t * 0.25)}"/>`;
        if (st === 2 && k < 2) { const top = Math.min(...P.map((p) => p[1])), cut = top + amp * 0.42, id = `${uid}sn${k}`;   // snow: the same ridge, clipped above the snow line, with a ragged lower edge
          defs += `<clipPath id="${id}"><path d="M0 ${r(top - 2)}H${W}V${r(cut)}${Array.from({ length: 41 }, (_, q) => `L${r(W - q * W / 40)} ${r(cut + (q % 2 ? 1.5 : -1) * R(0.5, 2.5))}`).join('')}Z"/></clipPath>`;
          s += `<path d="M0 ${r(base)}${P.map(([x, y]) => `L${r(x)} ${r(y)}`).join('')}L${W} ${r(base)}Z" fill="#fff" clip-path="url(#${id})"${bw ? ink('#111', 0.4) : ' opacity=".92"'}/>`; }
        if (!bw && st !== 4 && k < ranges - 1) s += `<rect x="0" y="${r(y0 + amp * 0.2)}" width="${W}" height="${r(H * 0.1)}" fill="#fff" opacity=".22"/>`; }
      if (st !== 4) for (let i = 0; i < 10 + amt * 24; i++) { const x = R(0, W), h = H * R(0.06, 0.14), y = base - R(0, H * 0.03), c = bw ? '#111' : mix('#2a4a3a', '#4a6a4a', R(0, 1));   // pines in front
        s += `<path d="M${r(x)} ${r(y - h)}L${r(x + h * 0.22)} ${r(y - h * 0.45)}L${r(x + h * 0.12)} ${r(y - h * 0.45)}L${r(x + h * 0.3)} ${r(y)}L${r(x - h * 0.3)} ${r(y)}L${r(x - h * 0.12)} ${r(y - h * 0.45)}L${r(x - h * 0.22)} ${r(y - h * 0.45)}Z" fill="${c}"/>`; } }
    const tx = Math.round(o.tex == null ? 50 : o.tex);
    return `<defs>${defs}${bw ? '' : texture(uid + 'tx', tx, seed, { warp: Math.max(0, Math.min(100, +o.warp || 0)) / 50 })}</defs>${bw || !tx ? s : `<g filter="url(#${uid}tx)">${s}</g>`}`; }

  window.ABD_rows = { render, texture, LOOKB, LOOKS, LOOKH };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const KINDS = [
    ['wall', 'Wall (bricks and stones)', 'Brick wall, dry stone wall, pebbles, rock pile, standing stones, slate, fieldstone, a garden wall with caps, cairns or concrete blocks as a line across the page', '#b5543a', ['1 brick wall', '2 dry stone wall', '3 two rows of pebbles', '4 rock pile', '5 standing stones', '6 slate wall', '7 fieldstone wall', '8 garden wall with caps', '9 cairns', '10 concrete blocks']],
    ['street', 'Street (houses and skyline)', 'Row houses, a little village, an old town with a dome, a night skyline, a western street, a snowy village, classic buildings, a modern city, cottages or a Victorian row', '#c0392b', ['1 row houses', '2 little village', '3 old town', '4 night skyline', '5 western street', '6 snowy village', '7 classic buildings', '8 modern city', '9 cottages', '10 Victorian row']],
    ['clouds', 'Clouds (sky strip)', 'Soft clouds, rain clouds or storm clouds as a line across the top of a page', '#8fb0d0', ['1 soft clouds', '2 rain clouds', '3 storm clouds']],
    ['mountains', 'Mountains (ranges)', 'Ranges back to front (farther = lighter): misty ranges, snowy peaks, rolling hills or desert mesas, pines in front', '#6a86a8', ['1 misty ranges', '2 snowy peaks', '3 rolling hills', '4 desert mesas']],
    ['desert', 'Cactus garden', 'Saguaro, barrel cactus, prickly pear with flowers, agave and rocks on sand as a line across the page', '#6a9a7a', ['1 cactus garden']]];
  const LOOKAGE = [['look', 'Look', 0, 0, 5, '0 = the style’s own colours; five looks — walls: 1 red brick / grey granite, 2 yellow stock / sandstone, 3 whitewashed / blue-grey, 4 dark clinker / mossy, 5 sand / river stones; streets: 1 bright, 2 pastel, 3 brick and stone, 4 earthy, 5 coastal', 1],
    ['age', 'Age', -100, 0, 100, '0 in the middle = as drawn; left = old (worn, moss, ivy, timber frames, chimneys); right = new (crisp, flat roofs, big glass windows)']];
  for (const [id, l, tip, col, styles] of KINDS) ABD_geo.addShape(id, { l, grp: 'Scenes & rows', tip, mainPart: id, noLight: () => true, pal: { [id]: col },
    s: [['style', 'Style', 0, 0, styles.length, '0 = by the seed; ' + styles.join(', '), 1], ['amt', 'How many', 0, 60, 100, 'How many pieces (bricks, houses, clouds, plants)'], ['rough', 'Rough', 0, 50, 100, 'How worn and uneven'], ['warp', 'Edge warp', 0, 0, 100, 'Edge warp: 0 = none, edges stay exactly as drawn (the default); more = a hand-drawn watercolour wobble on the edges (50 ≈ the old soft bleed, 100 = the most)'], ['tex', 'Texture', 0, 50, 100, 'Surface: 0 flat colour; more = a bump map lit from the upper left and a little watercolour bleed at the edges']].concat(id === 'wall' || id === 'street' ? LOOKAGE : []),
    base(o, x) { const st = o.style || 1 + Math.floor(x.rs() * styles.length); x.note('style', styles[st - 1], o.style ? 'slider' : 'by the seed'); return { st, sd: Math.floor(x.rs() * 1e6) }; },
    parts: [{ id, l, tip, draw: (x) => `<g transform="translate(0 45)">${render(id, Object.assign({}, x.o, { style: x.geo.st }), x.geo.sd, 200, 110, x.uid + id, x.mode === 'bw')}</g>` }] });
})();

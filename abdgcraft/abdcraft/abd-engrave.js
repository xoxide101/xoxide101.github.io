/* ABDGCraft: ENGRAVE (2026-12-26). True vector engraving finishes for any picture: bold black and white with style.
   The picture’s tone is read straight from the SVG (no pixels): a hidden copy is hit-tested on a grid with
   elementsFromPoint and every stack of shapes is blended (fills, strokes, gradients as their average, opacity).
   That tone becomes vector marks:
     lines     engraved lines that swell where it is dark and bend a little with the form (like a banknote or old print)
     cross     cross-hatching: layers at four angles that build up in the shadows
     stipple   dots on a natural, irregular spacing (more where darker)
     halftone  a rotated grid of dots sized by the tone
     lino      linocut: solid black with white cuts that thin out into the shadows
     wave      wavy engraved lines
   Plus the bold parts: solid black where it is darkest and an ink outline traced round the silhouette.
   Everything comes out as paths (SVG master), so it scales and cuts cleanly. Results are cached. */
(function () {
  'use strict';
  const r2 = (v) => Math.round(v * 100) / 100, NS = 'http://www.w3.org/2000/svg';
  const cache = new Map();
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rnd = (i, j, k) => { let h = Math.imul(i * 374761393 + j * 668265263 + k * 2147483647, 1274126177) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1103515245) >>> 0; return (h & 0xffff) / 65536; };
  const lumOf = (c) => { const m = (c || '').match(/[\d.]+/g); if (!m || m.length < 3) return null; return { l: (0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2]) / 255, a: m.length > 3 ? +m[3] : 1 }; };

  // ---------------------------------------------------------------- tone: darkness and coverage on a grid
  function tone(body, vb, N) {
    const W = vb[2], H = vb[3], nx = W >= H ? N : Math.max(8, Math.round(N * W / H)), ny = W >= H ? Math.max(8, Math.round(N * H / W)) : N;
    const host = document.createElement('div'); host.style.cssText = `position:fixed;left:0;top:0;width:${nx}px;height:${ny}px;opacity:0;z-index:2147483647;pointer-events:none`;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', vb.join(' ')); svg.setAttribute('width', nx); svg.setAttribute('height', ny); svg.setAttribute('preserveAspectRatio', 'none'); svg.style.cssText = 'display:block;pointer-events:auto';
    svg.innerHTML = body; host.append(svg); document.body.append(host);
    const D = new Float32Array(nx * ny), C = new Float32Array(nx * ny), info = new Map();
    const grad = (id) => { const g = svg.querySelector('#' + CSS.escape(id)); if (!g) return { l: 0.5, a: 1 }; let L = 0, A = 0, n = 0; g.querySelectorAll('stop').forEach((s) => { const cs = getComputedStyle(s), v = lumOf(cs.stopColor); if (v) { L += v.l; A += v.a * (+cs.stopOpacity || 1); n++; } }); return n ? { l: L / n, a: A / n } : { l: 0.5, a: 1 }; };
    const paint = (p) => { if (!p || p === 'none') return null; const u = p.match(/url\(["']?#([^"')]+)/); return u ? grad(u[1]) : lumOf(p); };
    const meta = (el) => { let m = info.get(el); if (m) return m; const cs = getComputedStyle(el); let op = 1; for (let e = el; e && e !== svg; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      m = { f: paint(cs.fill), s: paint(cs.stroke), fo: +cs.fillOpacity, so: +cs.strokeOpacity, op, inv: null, img: el.tagName === 'image' }; try { m.inv = el.getScreenCTM().inverse(); } catch (e) { /* no matrix */ } info.set(el, m); return m; };
    const shapes = new Set(['path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'text', 'tspan', 'image', 'use']);
    try {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const hits = document.elementsFromPoint(i + 0.5, j + 0.5); let lum = 1, cov = 0;
        for (let h = hits.length - 1; h >= 0; h--) { const el = hits[h]; if (!svg.contains(el) || el === svg || !shapes.has(el.tagName)) continue; const m = meta(el); let L, a;
          if (m.img) { L = 0.5; a = m.op; }
          else { let inFill = !!m.f; if (m.f && m.s && m.inv && el.isPointInFill) { try { inFill = el.isPointInFill(new DOMPoint(i + 0.5, j + 0.5).matrixTransform(m.inv)); } catch (e) { inFill = true; } }
            const pnt = inFill ? m.f : m.s; if (!pnt) continue; L = pnt.l; a = pnt.a * (inFill ? m.fo : m.so) * m.op; }
          lum = lum * (1 - a) + L * a; cov = cov + a * (1 - cov); }
        D[j * nx + i] = cov > 0.02 ? 1 - lum : 0; C[j * nx + i] = cov; }
    } finally { host.remove(); }
    // contrast: stretch the picture's own tones (2nd–97th percentile inside it) to the full range, then sharpen the edges
    // (tone + 1.4 × (tone − its blur)) so forms separate, then a gentle S-curve: lights go to paper, darks to ink
    const ins = []; for (let k = 0; k < D.length; k++) if (C[k] > 0.5) ins.push(D[k]); ins.sort((a, b) => a - b);
    const lo = ins.length ? ins[Math.floor(ins.length * 0.02)] : 0, hi = ins.length ? ins[Math.floor(ins.length * 0.97)] : 1, sp = Math.max(0.12, hi - lo);
    const B = new Float32Array(D.length), R = 2; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let a = 0, n = 0; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const x = i + u, y = j + v; if (x >= 0 && y >= 0 && x < nx && y < ny) { a += D[y * nx + x]; n++; } } B[j * nx + i] = a / n; }
    for (let k = 0; k < D.length; k++) { if (C[k] < 0.02) { D[k] = 0; continue; } let t = (D[k] - lo) / sp; t += 1.4 * (D[k] - B[k]) / sp; t = Math.max(0, Math.min(1, t)); D[k] = t * t * (3 - 2 * t) * 0.92 + 0.05; }
    return { D, C, nx, ny, W, H, x0: vb[0], y0: vb[1] };
  }
  const sample = (T, A, x, y) => { const fx = (x - T.x0) / T.W * T.nx - 0.5, fy = (y - T.y0) / T.H * T.ny - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const g = (a, b) => (a < 0 || b < 0 || a >= T.nx || b >= T.ny ? 0 : A[b * T.nx + a]); return g(i, j) * (1 - u) * (1 - v) + g(i + 1, j) * u * (1 - v) + g(i, j + 1) * (1 - u) * v + g(i + 1, j + 1) * u * v; };

  // ---------------------------------------------------------------- marching squares: closed loops round the cells above a level
  function loops(T, A, lev) { const nx = T.nx + 2, ny = T.ny + 2, v = (i, j) => (i < 1 || j < 1 || i > T.nx || j > T.ny ? 0 : A[(j - 1) * T.nx + (i - 1)]);
    const X = (i) => T.x0 + (i - 0.5) / T.nx * T.W, Y = (j) => T.y0 + (j - 0.5) / T.ny * T.H, segs = [];
    const lerp = (a, b) => (lev - a) / (b - a || 1e-9);
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1), k = (a > lev) | ((b > lev) << 1) | ((c > lev) << 2) | ((d > lev) << 3); if (k === 0 || k === 15) continue;
      const T_ = [X(i + lerp(a, b)), Y(j)], R = [X(i + 1), Y(j + lerp(b, c))], B = [X(i + lerp(d, c)), Y(j + 1)], L = [X(i), Y(j + lerp(a, d))];
      const S = { 1: [[L, T_]], 2: [[T_, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T_], [R, B]], 6: [[T_, B]], 7: [[L, B]], 8: [[B, L]], 9: [[B, T_]], 10: [[T_, R], [B, L]], 11: [[B, R]], 12: [[R, L]], 13: [[R, T_]], 14: [[T_, L]] }[k];
      S.forEach((s) => segs.push(s)); }
    const key = (p) => Math.round(p[0] * 50) + ',' + Math.round(p[1] * 50), start = new Map(); segs.forEach((s, n) => start.set(key(s[0]), n));
    const used = new Uint8Array(segs.length), out = [];
    for (let n = 0; n < segs.length; n++) { if (used[n]) continue; const L = [segs[n][0]]; let m = n; while (m != null && !used[m]) { used[m] = 1; L.push(segs[m][1]); m = start.get(key(segs[m][1])); } if (L.length > 3) out.push(L); }
    return out; }
  const smoothD = (L) => { let d = `M${r2((L[0][0] + L[1][0]) / 2)} ${r2((L[0][1] + L[1][1]) / 2)}`; for (let i = 1; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; d += `Q${r2(p[0])} ${r2(p[1])} ${r2((p[0] + q[0]) / 2)} ${r2((p[1] + q[1]) / 2)}`; } return d + 'Z'; };

  // ---------------------------------------------------------------- the marks
  function ribbons(T, ang, sp, wMax, wave, bend, inv, wcut) {   // variable-width lines across the picture
    const c = Math.cos(ang), s = Math.sin(ang), cx = T.x0 + T.W / 2, cy = T.y0 + T.H / 2, R = Math.hypot(T.W, T.H) / 2, st = Math.max(T.W, T.H) / 260; let d = '';
    for (let off = -R; off <= R; off += sp) { let up = [], dn = [];
      const flush = () => { if (up.length > 1) d += 'M' + up.concat(dn.reverse()).map((p) => r2(p[0]) + ' ' + r2(p[1])).join('L') + 'Z'; up = []; dn = []; };
      for (let t = -R; t <= R; t += st) { let x = cx + c * t - s * off, y = cy + s * t + c * off; const dk = sample(T, T.D, x, y), cv = sample(T, T.C, x, y);
        const b = bend * (dk - 0.5) * sp + (wave ? Math.sin(t / sp * 0.7) * sp * 0.28 : 0); x -= s * b; y += c * b;
        let w = inv ? (cv > 0.5 ? wMax * Math.max(0, 1 - dk * 1.15) : 0) : wMax * Math.pow(Math.min(1, dk * 1.08), 0.85) * (cv > 0.3 ? 1 : 0);
        if (w < (wcut || wMax * 0.07)) { flush(); continue; } up.push([x - s * w / 2, y + c * w / 2]); dn.push([x + s * w / 2, y - c * w / 2]); }
      flush(); }
    return d; }
  function hatch(T, ang, sp, th) {   // thin lines wherever darker than th
    const c = Math.cos(ang), s = Math.sin(ang), cx = T.x0 + T.W / 2, cy = T.y0 + T.H / 2, R = Math.hypot(T.W, T.H) / 2, st = Math.max(T.W, T.H) / 200; let d = '';
    for (let off = -R; off <= R; off += sp) { let on = false; for (let t = -R; t <= R; t += st) { const x = cx + c * t - s * off, y = cy + s * t + c * off, k = sample(T, T.D, x, y) > th;
        if (k && !on) { d += `M${r2(x)} ${r2(y)}`; on = true; } else if (k) d += `L${r2(x)} ${r2(y)}`; else on = false; } }
    return d; }

  function render(body, vb, mode, amt, seed, ink) {
    if (typeof document === 'undefined' || !document.body || !document.elementsFromPoint) return body;
    const key = hash(body) + '|' + vb.join(',') + '|' + mode + '|' + Math.round(amt * 100) + '|' + (seed || 0) + '|' + ink; if (cache.has(key)) return cache.get(key);
    const T = tone(body, vb, 120), W = Math.max(T.W, T.H), sp = W / (30 + 50 * amt), col = ink || '#16120e'; let s = '';
    const solid = loops(T, T.D, 0.86).map(smoothD).join(''), edge = loops(T, T.C, 0.5).map(smoothD).join('');
    if (mode === 'lines' || mode === 'wave') s += `<path d="${ribbons(T, mode === 'wave' ? 0 : -0.42, sp, sp * 0.86, mode === 'wave', mode === 'lines' ? 0.7 : 0)}" fill="${col}"/>`;
    else if (mode === 'cross') { [[0.78, 0.2], [-0.78, 0.4], [0, 0.6], [1.57, 0.76]].forEach(([a, th]) => { s += `<path d="${hatch(T, a, sp * 0.95, th)}" fill="none" stroke="${col}" stroke-width="${r2(sp * 0.2)}" stroke-linecap="round"/>`; }); }
    else if (mode === 'stipple') { const c = sp * 0.62; let d = ''; for (let y = T.y0; y < T.y0 + T.H; y += c) for (let x = T.x0; x < T.x0 + T.W; x += c) { const i = Math.round(x / c), j = Math.round(y / c), px = x + (rnd(i, j, 1) - 0.5) * c * 0.9, py = y + (rnd(i, j, 2) - 0.5) * c * 0.9, k = sample(T, T.D, px, py);
        if (rnd(i, j, 3 + (seed || 0)) < Math.pow(k, 1.25) * 1.05) { const r = c * (0.26 + rnd(i, j, 4) * 0.14); d += `M${r2(px - r)} ${r2(py)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(r * 2)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-r * 2)} 0`; } } s += `<path d="${d}" fill="${col}"/>`; }
    else if (mode === 'halftone') { const c = sp * 1.15, a = Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), cx = T.x0 + T.W / 2, cy = T.y0 + T.H / 2, R = Math.hypot(T.W, T.H) / 2; let d = '';
      for (let v = -R; v <= R; v += c) for (let u = -R; u <= R; u += c) { const px = cx + ca * u - sa * v, py = cy + sa * u + ca * v; if (px < T.x0 || py < T.y0 || px > T.x0 + T.W || py > T.y0 + T.H) continue; const k = sample(T, T.D, px, py), r = c * 0.56 * Math.sqrt(k);
        if (r > c * 0.06) d += `M${r2(px - r)} ${r2(py)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(r * 2)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-r * 2)} 0`; } s += `<path d="${d}" fill="${col}"/>`; }
    else if (mode === 'lino') { s += `<path d="${edge}" fill="${col}" fill-rule="evenodd"/><path d="${ribbons(T, -0.3, sp * 1.1, sp * 0.8, false, 0.9, true, sp * 0.08)}" fill="#ffffff"/>`; }
    if (mode !== 'lino') s += `<path d="${solid}" fill="${col}" fill-rule="evenodd"/>`;
    s += `<path d="${edge}" fill="none" stroke="${col}" stroke-width="${r2(W * (mode === 'lino' ? 0.005 : 0.011))}" stroke-linejoin="round"/>`;
    if (cache.size > 60) cache.delete(cache.keys().next().value); cache.set(key, s); return s;
  }
  const MODES = [['englines', 'lines', 'Engraved lines', 'Bold black and white: engraved lines that swell where it is dark and bend with the form, solid blacks, an ink outline'],
    ['engcross', 'cross', 'Cross-hatch', 'Ink cross-hatching that builds up in four directions into the shadows, solid blacks, an ink outline'],
    ['engstipple', 'stipple', 'Stipple', 'Ink dots, more where darker, on a natural spacing, with an ink outline'],
    ['enghalftone', 'halftone', 'Halftone dots', 'A rotated grid of print dots sized by the tone, with an ink outline'],
    ['englino', 'lino', 'Linocut', 'Cut-block print: solid black with white cuts that thin out into the shadows'],
    ['engwave', 'wave', 'Wavy engraving', 'Wavy engraved lines like an old certificate, solid blacks, an ink outline']];
  window.ABD_engrave = { render, tone, MODES, modeOf: (id) => (MODES.find((m) => m[0] === id) || [])[1] };
})();

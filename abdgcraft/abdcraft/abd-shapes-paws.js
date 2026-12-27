/* ABDCraft shape plugins: PAW PRINTS & TRACKS (dog, cat, big cat, bear, rabbit, raccoon, mouse, bird, duck, deer,
   horse, human foot, elephant, dinosaur, frog; one print or a walking trail) and HANDS & GESTURES (open palm, wave,
   fist, thumbs up / down, point, peace, OK, rock on, call me, stop, high five, fist bump, praying, handshake), with a
   Curl slider that closes any hand towards a fist, skin tones and a sleeve.
   Every piece is built as points in its own little frame, then turned, mirrored, sized and placed: the same print or
   hand drawn again is exactly the same; choices left at 0 come from the seed stream (x.rs). */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2, poly, dk } = ABD_geo.lib;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  // ---- point builders (local units)
  const ell = (cx, cy, rx, ry, rot = 0, n = 36) => { const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD), o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, x = rx * Math.cos(t), y = ry * Math.sin(t); o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
  const pad = (cx, cy, R, sx, sy, lobe, n = 72) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, sn = Math.sin(t), r = R * (1 + lobe * Math.pow(Math.max(0, sn), 4) * Math.cos(8.6 * (t - Math.PI / 2)));
      o.push([cx + r * Math.cos(t) * sx, cy + r * sn * (sn < 0 ? sy * 0.85 : sy)]); } return o; };
  const drop = (cx, cy, len, w, ang, n = 40) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD), o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, x = Math.cos(t) * len / 2, y = Math.sin(t) * Math.pow(Math.sin(t / 2), 1.3) * w;
      o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
  const cap = (x0, y0, ang, len, r, n = 14) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD), x1 = x0 + c * len, y1 = y0 + s * len, o = [];
    for (let i = 0; i <= n; i++) { const a = (ang - 90 + 180 * i / n) * RAD; o.push([x1 + r * Math.cos(a), y1 + r * Math.sin(a)]); }
    for (let i = 0; i <= n; i++) { const a = (ang + 90 + 180 * i / n) * RAD; o.push([x0 + r * Math.cos(a), y0 + r * Math.sin(a)]); } return o; };
  const claw = (x, y, ang, l, w) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD); return [[x - s * w, y + c * w], [x + c * l, y + s * l], [x + s * w, y - c * w]]; };
  const sup = (cx, cy, hw, hh, p = 4, n = 48) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); o.push([cx + hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), cy + hh * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]); } return o; };
  const arcPts = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const deg = (dx, dy) => Math.atan2(dy, dx) / RAD;
  // a piece: { part, rings: [pts…] (filled; 2+ rings → holes) } or { part, line: pts, lw }
  const Fp = (part, ...rings) => ({ part, rings }), Lp = (part, line, lw) => ({ part, line, lw });
  const mapPieces = (P, M) => P.map((q) => q.line ? { ...q, line: q.line.map(M), lw: q.lw * M.k } : { ...q, rings: q.rings.map((R) => R.map(M)) });
  const placer = (x, y, k, rot, mirror) => { const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD), m = mirror ? -1 : 1, f = ([px, py]) => { const X = px * k * m, Y = py * k; return [x + X * c - Y * s, y + X * s + Y * c]; }; f.k = k; return f; };
  // ---- styles: 1 clip art (x.F) · 2 soft realistic · 3 pen sketch (old-master hatching) · 4 bold fluffy fur (paws) / bold ink (hands)
  const hx = (c) => { c = String(c || '#888').replace('#', ''); if (c.length === 3) c = c.split('').map((q) => q + q).join(''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) || 0); };
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const hsh = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const dens = (R, m) => { const o = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / m)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const ctr = (R) => R.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length], [0, 0]);
  const box = (R) => R.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  function fuzz(R, amp, sd) { const c0 = ctr(R), B = R.map(([x, y]) => [c0[0] + (x - c0[0]) * 1.14, c0[1] + (y - c0[1]) * 1.14]), D = dens(B, 2.1), c = ctr(D);   // chunkier, then tufts of fur round the edge
    return D.map((p, i) => { const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy) || 1, ph = (i + Math.floor(hsh(sd) * 3)) % 3, n = (ph === 0 ? 1 : ph === 1 ? 0.35 : -0.15) * (0.6 + 0.4 * hsh(i + sd)) * amp; return [p[0] + dx / l * n, p[1] + dy / l * n]; }); }
  const jit = (R, a, sd) => R.map((p, i) => [p[0] + (hsh(i * 3 + sd) - 0.5) * a, p[1] + (hsh(i * 7 + sd) - 0.5) * a]);
  function hatch(R, cid, ink, sp) { const [x0, y0, x1, y1] = box(R), c = ctr(R), S = Math.max(x1 - x0, y1 - y0); if (S < 3) return ''; let h = '';
    for (let s = -S; s <= S; s += sp) { const t = s / S; if (t < -0.15) continue; const ox = c[0] + s * 0.7071, oy = c[1] + s * 0.7071; h += `M${r2(ox - S)} ${r2(oy + S)}L${r2(ox + S)} ${r2(oy - S)}`;
      if (t > 0.35) h += `M${r2(ox - S * 0.2)} ${r2(oy - S)}L${r2(ox + S * 0.2)} ${r2(oy + S)}`; }
    return `<clipPath id="${cid}"><path d="${R.length ? poly(R, true) : ''}"/></clipPath><path d="${h}" clip-path="url(#${cid})" fill="none" stroke="${ink}" stroke-width="${r2(Math.max(0.35, sp * 0.16))}" stroke-linecap="round" opacity="0.8"/>`; }
  // ---- style 5, drawing: thick-thin pen strokes with small breaks, and contour shading lines that follow the form
  function nrm(R, i, closed) { const L = R.length, a = R[closed ? (i - 1 + L) % L : Math.max(0, i - 1)], b = R[closed ? (i + 1) % L : Math.min(L - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }
  function ribbon(R, w0, sd, closed, breaks = 2) { const D = dens(R, 0.8), N = D.length; if (N < 3) return ''; const cuts = [], out = [];
    for (let b = 0; b < breaks; b++) cuts.push(Math.floor((b + hsh(sd + b * 9) * 0.6 + 0.2) / breaks * N));
    const segs = []; let st = closed ? cuts[0] : 0; const order = closed ? cuts.concat([cuts[0] + N]) : cuts.concat([N - 1]);
    order.forEach((e, k) => { if (k === 0 && closed) return; const gap = Math.max(1, Math.round(N * 0.018)); segs.push([st, e - (k < order.length - 1 || closed ? gap : 0)]); st = e + 1; });
    if (!closed && cuts.length) segs.unshift([0, cuts[0] - 1]);
    segs.forEach(([a, b], si) => { if (!(b - a >= 3)) return; const L = [], Rr = []; for (let i = a; i <= b; i++) { const j = ((i % N) + N) % N, p = D[j], n = nrm(D, j, closed), t = (i - a) / (b - a), w = w0 * (0.18 + 0.82 * Math.pow(Math.sin(Math.PI * t), 0.6)) * (0.8 + 0.4 * hsh(sd + si * 31 + Math.floor(i / 9)));
        L.push([p[0] + n[0] * w / 2, p[1] + n[1] * w / 2]); Rr.push([p[0] - n[0] * w / 2, p[1] - n[1] * w / 2]); } out.push(poly(L.concat(Rr.reverse()), true)); });
    return out.join(''); }
  function contours(R, w0, sd) { const c = ctr(R), [x0, y0, x1, y1] = box(R), S = Math.max(x1 - x0, y1 - y0); if (S < 6) return ''; let d = '';
    [0.8, 0.62, 0.44].forEach((k, ki) => { const Q = dens(R, 1).map(([px, py]) => [c[0] + (px - c[0]) * k + S * 0.06 * (1 - k), c[1] + (py - c[1]) * k + S * 0.06 * (1 - k)]); let run = [];
      const flush = () => { if (run.length > 4) d += ribbon(run, w0 * (1 - ki * 0.2), sd + ki * 17, false, 1); run = []; };
      Q.forEach((p, i) => { const sh = ((p[0] - c[0]) + (p[1] - c[1])) / S; if (sh > 0.08 + ki * 0.06) run.push(p); else flush(); }); flush(); });
    return d; }
  // style 6, artist (photo): the Artist-drawings kit on every piece: a darker base, the piece's own colour shifted toward the light
  // (clipped to itself, so the shadow crescent follows the outline), a lit core and a shine on the bigger pieces; light from the top left
  function artistPiece(q, qi, c, holes, id) {
    const R = q.rings, d = R.map((r) => poly(r, true)).join(''), pts = R[0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) / 2, L = [-0.62, -0.78], cid = id();
    if (q.part === 'nails') return `<path d="${d}" fill="${mix(c, '#ffffff', 0.25)}" stroke="${mix(c, '#000000', 0.4)}" stroke-width="0.35" stroke-opacity="0.6"${holes}/><ellipse cx="${r2(cx + L[0] * 0.3 * r)}" cy="${r2(cy + L[1] * 0.3 * r)}" rx="${r2(0.35 * r)}" ry="${r2(0.2 * r)}" fill="#fff" opacity="0.55"/>`;
    let o = `<clipPath id="${cid}"><path d="${d}"${holes}/></clipPath><path d="${d}" fill="${mix(c, '#000000', 0.3)}"${holes}/><g clip-path="url(#${cid})">`
      + `<path d="${d}" fill="${c}" transform="translate(${r2(L[0] * 0.11 * r)} ${r2(L[1] * 0.11 * r)})"${holes}/>`;
    if (r > 4) o += `<ellipse cx="${r2(cx + L[0] * 0.35 * r)}" cy="${r2(cy + L[1] * 0.35 * r)}" rx="${r2(0.62 * r)}" ry="${r2(0.48 * r)}" fill="${mix(c, '#ffffff', 0.35)}" opacity="0.45"/>`;
    if (r > 8) o += `<ellipse cx="${r2(cx + L[0] * 0.5 * r)}" cy="${r2(cy + L[1] * 0.5 * r)}" rx="${r2(0.16 * r)}" ry="${r2(0.09 * r)}" fill="#fff" opacity="0.6" transform="rotate(-40 ${r2(cx + L[0] * 0.5 * r)} ${r2(cy + L[1] * 0.5 * r)})"/>`;
    return o + `</g><path d="${d}" fill="none" stroke="${mix(c, '#000000', 0.55)}" stroke-width="0.6" stroke-opacity="0.55" stroke-linejoin="round"${holes}/>`;
  }
  function drawStyled(x, P, part, style, kind) { if (style <= 1 || x.mode !== 'colour') return drawPieces(x, P, [part]); const c = x.colOf(part); let s = '', i = 0; const id = () => x.uid + part + (i++);
    P.filter((q) => q.part === part).forEach((q, qi) => {
      if (q.line && style === 5) { const ld = ribbon(q.line, Math.max(0.5, q.lw * 0.9), qi * 5, false, 0); if (ld) s += `<path d="${ld}" fill="${part === 'lines' ? c : '#2b2118'}" opacity="${part === 'creases' ? 0.75 : 1}"/>`; return; }
      if (q.line && style === 6) { const col = part === 'creases' ? mix(x.colOf('hand'), '#000000', 0.45) : c; s += `<path d="${poly(q.line, false)}" fill="none" stroke="${col}" stroke-width="${r2(q.lw * 0.75)}" stroke-linecap="round" opacity="${part === 'creases' ? 0.75 : 1}"/>`; return; }
      if (q.line) { const col = style === 3 ? '#4a2f17' : style === 4 && kind === 'hand' ? '#111' : c; s += `<path d="${poly(q.line, false)}" fill="none" stroke="${col}" stroke-width="${r2(q.lw * (style === 3 ? 0.6 : 1))}" stroke-linecap="round"/>`; return; }
      const R = q.rings, holes = R.length > 1 ? ' fill-rule="evenodd"' : '';
      if (style === 6) { s += artistPiece(q, qi, c, holes, id); return; }
      if (style === 5) { const ink = '#2b2118', fill = q.part === 'nails' ? mix(c, '#ffffff', 0.6) : mix(c, '#ffffff', q.part === 'sleeve' ? 0.7 : 0.82), wb = q.part === 'nails' ? 0.6 : 1.25;
        s += `<path d="${R.map((r) => poly(r, true)).join('')}" fill="${fill}"${holes}/>`;
        const cd = q.part !== 'nails' ? R.map((r, ri) => contours(r, 0.55, qi * 7 + ri)).join('') : '', rd = R.map((r, ri) => ribbon(r, wb, qi * 13 + ri, true, 2 + (qi % 2))).join('');   // empty when a piece is too small: leave it out
        if (cd) s += `<path d="${cd}" fill="${ink}" opacity="0.55"/>`;
        if (rd) s += `<path d="${rd}" fill="${ink}"/>`; return; }
      if (style === 2) { const g = id(); s += `<radialGradient id="${g}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${mix(c, '#ffffff', 0.35)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${dk(c)}"/></radialGradient>`
        + `<path d="${R.map((r) => poly(r, true)).join('')}" fill="url(#${g})" stroke="${dk(dk(c))}" stroke-width="0.5" stroke-opacity="0.45"${holes}/>`; }
      else if (style === 3) { const ink = '#4a2f17', d = R.map((r) => poly(r, true)).join(''); s += `<path d="${d}" fill="${mix(c, '#f5ecd9', 0.78)}"${holes}/>` + hatch(R[0], id(), ink, 2.4)
        + `<path d="${R.map((r) => poly(jit(dens(r, 3), 0.9, qi), true)).join('')}" fill="none" stroke="${ink}" stroke-width="0.9" stroke-linejoin="round"/>`
        + `<path d="${R.map((r) => poly(jit(dens(r, 3), 1.3, qi + 50), true)).join('')}" fill="none" stroke="${ink}" stroke-width="0.45" opacity="0.7"/>`; }
      else if (kind === 'paw') { const F = R.map((r) => fuzz(r, 6.5, qi * 13)); s += `<path d="${F.map((r) => poly(r, true)).join('')}" fill="${c}"${holes}/>`; }
      else s += `<path d="${R.map((r) => poly(r, true)).join('')}" fill="${c}" stroke="#111" stroke-width="2.4" stroke-linejoin="round"${holes}/>`; });
    if (style === 2 && s) { const f = id(); s = `<filter id="${f}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.2" dy="2" stdDeviation="1.6" flood-opacity="0.28"/></filter><g filter="url(#${f})">${s}</g>`; }
    return s; }
  function drawPieces(x, P, order) { let s = ''; order.forEach((part) => { const c = x.colOf(part); P.filter((q) => q.part === part).forEach((q) => {
      if (q.line) s += x.L(poly(q.line, false), c, q.lw); else s += x.F(q.rings.map((R) => poly(R, true)).join(''), c, q.rings.length > 1 ? ' fill-rule="evenodd"' : ''); }); }); return s; }

  // ================================================================ PAW PRINTS & TRACKS
  const ANIMALS = ['dog', 'cat', 'big cat (lion)', 'bear', 'rabbit', 'raccoon', 'mouse', 'bird', 'duck', 'deer', 'horse', 'human foot', 'elephant', 'dinosaur', 'frog'];
  function pawPieces(kind, claws) { const P = [], add = (q) => P.push(q), toe = (pts) => add(Fp('toes', pts)), cl = (x, y, a, l, w) => { if (claws) add(Fp('claws', claw(x, y, a, l, w))); };
    switch (kind) {
      case 1: add(Fp('pads', pad(0, 12, 16, 1.15, 1, 0.12))); [[-19, -6, -25], [-7, -18, -8], [7, -18, 8], [19, -6, 25]].forEach(([x, y, a]) => { toe(ell(x, y, 6.5, 9, a)); const t = (a - 90) * RAD; cl(x + Math.cos(t) * 8.5, y + Math.sin(t) * 8.5, a - 90, 6, 2.2); }); break;
      case 2: case 3: { const b = kind === 3 ? 1.15 : 1; add(Fp('pads', pad(0, 12, 17 * b, 1.25, 0.9, 0.14))); [[-20, -4], [-8, -16], [8, -16], [20, -4]].forEach(([x, y]) => toe(ell(x * b, y * b, 6 * b, 7.2 * b, x * 0.6))); break; }
      case 4: add(Fp('pads', ell(0, 12, 24, 13, 0, 48))); [-24, -12, 0, 12, 24].forEach((x, i) => { const y = -10 - 6 * Math.cos((i - 2) / 2 * 1.1); toe(ell(x, y, 5.5, 7, x * 0.7)); cl(x * 1.05, y - 7, -90 + x * 0.7, 9, 2); }); break;
      case 5: add(Fp('pads', ell(0, 14, 9, 18))); [[-12, -12, -20], [-4, -20, -6], [4, -20, 6], [12, -12, 20]].forEach(([x, y, a]) => toe(ell(x, y, 4.5, 9, a))); break;
      case 6: add(Fp('pads', pad(0, 14, 14, 1.2, 0.9, 0.08))); [-150, -118, -90, -62, -30].forEach((a, i) => { const x0 = Math.cos(a * RAD) * 10, y0 = 8 + Math.sin(a * RAD) * 10, L = i === 0 || i === 4 ? 13 : 17; toe(cap(x0, y0, a, L, 3.2)); toe(ell(x0 + Math.cos(a * RAD) * L, y0 + Math.sin(a * RAD) * L, 4.4, 4.4)); cl(x0 + Math.cos(a * RAD) * (L + 4), y0 + Math.sin(a * RAD) * (L + 4), a, 4, 1.5); }); break;
      case 7: add(Fp('pads', ell(0, 10, 9, 8))); [-145, -108, -72, -35].forEach((a) => { const x0 = Math.cos(a * RAD) * 6, y0 = 10 + Math.sin(a * RAD) * 6; toe(cap(x0, y0, a, 15, 2)); toe(ell(x0 + Math.cos(a * RAD) * 15, y0 + Math.sin(a * RAD) * 15, 3.2, 3.2)); }); break;
      case 8: [[-17, -20], [0, -27], [17, -20], [0, 32]].forEach(([x, y]) => add(Lp('toes', [[0, 8], [x, y]], 4.5))); if (claws) [[-17, -20], [0, -27], [17, -20]].forEach(([x, y]) => add(Fp('claws', claw(x, y, deg(x, y - 8), 5, 2.4)))); break;
      case 9: add(Fp('pads', [[0, 24], [-24, -12], [-13, -6], [0, -24], [13, -6], [24, -12]])); [[-24, -12], [0, -24], [24, -12]].forEach(([x, y]) => { add(Lp('toes', [[0, 24], [x, y]], 3.2)); cl(x, y, deg(x, y - 24), 5, 2); }); break;
      case 10: add(Fp('pads', drop(-8, 2, 36, 9, -96))); add(Fp('pads', drop(8, 2, 36, 9, -84))); toe(ell(-11, 30, 3.2, 3.2)); toe(ell(11, 30, 3.2, 3.2)); break;
      case 11: { const o = arcPts(0, 2, 26, 125, 415, 40), i = arcPts(0, 2, 16, 415, 125, 40); add(Fp('pads', o.concat(i))); toe([[0, -6], [-6, 16], [6, 16]]); break; }
      case 12: { const s = ell(1, 8, 13, 28, 0, 64).map(([x, y]) => [x < 1 ? 1 + (x - 1) * (1 - 0.35 * Math.exp(-Math.pow((y - 10) / 9, 2))) : x, y]); add(Fp('pads', s));
        [[-8, -28, 6.2], [1, -31, 4.4], [8, -29, 3.8], [13.5, -25, 3.3], [17, -19.5, 2.8]].forEach(([x, y, r]) => toe(ell(x, y, r, r * 1.15))); break; }
      case 13: add(Fp('pads', ell(0, 4, 26, 25, 0, 56))); [-140, -112, -84, -56].forEach((a) => toe(ell(Math.cos(a * RAD) * 27, 4 + Math.sin(a * RAD) * 27, 6, 4, a + 90))); break;
      case 14: add(Fp('pads', ell(0, 18, 8, 8))); [-125, -90, -55].forEach((a) => { add(Fp('pads', drop(Math.cos(a * RAD) * 19, 14 + Math.sin(a * RAD) * 19, 38, 7.5, a))); cl(Math.cos(a * RAD) * 38, 14 + Math.sin(a * RAD) * 38, a, 7, 2.6); }); break;
      case 15: add(Fp('pads', ell(0, 14, 5, 5))); [-150, -112, -68, -30].forEach((a) => { const x1 = Math.cos(a * RAD) * 26, y1 = 14 + Math.sin(a * RAD) * 26; add(Lp('toes', [[0, 14], [x1, y1]], 3)); toe(ell(x1, y1, 4, 4)); }); break;
    }
    return P; }
  ABD_geo.addShape('paw', { l: 'Paw prints & tracks', grp: 'Animals & tracks', tip: 'Paw prints and tracks of many animals (dog, cat, lion, bear, rabbit, raccoon, mouse, bird, duck, deer, horse, a human foot, elephant, dinosaur, frog): one print or a walking trail',
    noLight: (o) => o.style === 2 || o.style === 3 || o.style === 5, mainPart: 'pads', pal: { pads: '#3b2a20', toes: '#3b2a20', claws: '#1a120c' },
    s: [['animal', 'Animal', 0, 0, ANIMALS.length, '0 = by the seed; ' + ANIMALS.map((a, i) => `${i + 1} ${a}`).join(', '), 1],
      ['steps', 'Prints', 1, 1, 9, '1 = one print; more = a walking trail, left and right in turn', 1], ['claws', 'Claws', 0, 1, 1, 'Claw marks (on the animals that show them)', 1],
      ['size', 'Size', 40, 80, 100, 'How big'], ['tilt', 'Tilt', -60, 0, 60, 'Turn it'], ['spread', 'Trail width', 0, 18, 40, 'A trail: how far apart the left and right prints are'],
      ['style', 'Style', 1, 1, 5, '1 clip art, 2 soft realistic (shaded, soft shadow), 3 pen sketch (old-master ink and hatching), 4 bold fluffy (fur edges, puppy prints), 5 drawing (pen and ink: thick-thin lines, contour shading)', 1]],
    base(o, x) { const kind = o.animal || 1 + Math.floor(x.rs() * ANIMALS.length); x.note('animal', `${kind} (${ANIMALS[kind - 1]})`, o.animal ? 'slider' : 'by the seed');
      const pieces = pawPieces(kind, o.claws !== 0), n = Math.max(1, Math.round(o.steps || 1)), out = [];
      if (n === 1) out.push(...mapPieces(pieces, placer(100, 104, o.size / 38, o.tilt, false)));
      else { const k = Math.min(o.size / 40, 2.8 / Math.sqrt(n)), len = 150, a = (o.tilt - 90) * RAD, ux = Math.cos(a), uy = Math.sin(a);
        for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1) - 0.5, side = i % 2 ? 1 : -1, px = 100 + ux * t * len - uy * side * o.spread, py = 104 + uy * t * len + ux * side * o.spread;
          out.push(...mapPieces(pieces, placer(px, py, k, o.tilt, side < 0))); } }
      return { pieces: out, kind }; },
    parts: [
      { id: 'pads', l: 'Pads', tip: 'The big pad (or the sole, the hoof)', draw: (x) => drawStyled(x, x.geo.pieces, 'pads', x.o.style || 1, 'paw') },
      { id: 'toes', l: 'Toes', tip: 'The toes (or toe lines, a frog’s tips, a hoof’s frog)', draw: (x) => drawStyled(x, x.geo.pieces, 'toes', x.o.style || 1, 'paw') },
      { id: 'claws', l: 'Claws', tip: 'The claw marks', draw: (x) => drawStyled(x, x.geo.pieces, 'claws', x.o.style || 1, 'paw') },
    ] });

  // ================================================================ HANDS & GESTURES
  const GEST = ['open palm', 'wave', 'fist', 'thumbs up', 'thumbs down', 'point', 'peace', 'OK', 'rock on', 'call me', 'stop (fingers together)', 'high five', 'fist bump', 'praying hands', 'handshake', 'fist bump (two fists, side)'];
  const TONES = [['light', '#f6d3b8'], ['fair', '#eebf9a'], ['medium', '#d39b6f'], ['tan', '#b97c4f'], ['brown', '#8d5a36'], ['dark', '#5e3b24'], ['cartoon yellow', '#ffcc33']];
  // one hand, wrist at (0,0), fingers up (−y); f: finger states 'e' extended | 'f' folded | 'r' ring (OK); th: out | up | across | touch | side
  function handPieces(f, th, curl, splay, sleeve) { const W = 44, H = 48, P = [], fx = [-0.36, -0.12, 0.12, 0.36].map((v) => v * W), fw = W * 0.105, FL = [0.92, 1, 0.95, 0.75].map((v) => v * H * 0.95), sp = [-8, -2, 3, 10].map((v) => v * splay);
    const c = Math.max(0, Math.min(1, curl)); f = f.map((s) => (s === 'e' && c > 0.62 ? 'f' : s)); if (th === 'out' && c > 0.62) th = 'across';
    f.forEach((s, i) => { if (s === 'e') P.push(Fp('hand', cap(fx[i], -H * 0.9, -90 + sp[i], FL[i] * (1 - c * 0.55), fw))); });
    if (th === 'out') P.push(Fp('hand', cap(-W * 0.4, -H * 0.3, -140 + 10 * (1 - splay), H * 0.55 * (1 - c * 0.4), fw * 1.15)));
    if (th === 'side') P.push(Fp('hand', cap(-W * 0.44, -H * 0.3, -98, H * 0.5, fw * 1.1)));
    P.push(Fp('hand', sup(0, -H / 2, W / 2, H / 2, 3.2)));
    f.forEach((s, i) => { if (s === 'f') P.push(Fp('hand', cap(fx[i], -H * 0.98, 90, H * 0.36, fw * 1.12))); if (s === 'r') { const cx = fx[i] - W * 0.1, cy = -H * 1.08; P.push(Fp('hand', ell(cx, cy, W * 0.27, W * 0.25, 0, 36), ell(cx, cy, W * 0.13, W * 0.12, 0, 28))); } });
    if (th === 'across') P.push(Fp('hand', cap(-W * 0.5, -H * 0.52, -8, W * 0.58, fw * 1.2)));
    if (th === 'up') P.push(Fp('hand', cap(-W * 0.34, -H * 0.8, -84, H * 0.6, fw * 1.55)));
    if (th === 'touch') P.push(Fp('hand', cap(-W * 0.48, -H * 0.4, -64, H * 0.62, fw * 1.15)));
    if (sleeve) { P.unshift(Fp('sleeve', sup(0, H * 0.32, W * 0.58, H * 0.36, 6))); P.push(Lp('lines', [[-W * 0.58, H * 0.05], [W * 0.58, H * 0.05]], 1.4)); }
    return P; }

  // ---- the anatomical (drawn) hand, seen from the back: palm with the thumb’s ball, fingers in three joints that taper,
  // knuckles, nails and joint creases. f / th as in handPieces.
  const crs = (pts, closed, n = 6) => { const o = [], L = pts.length, g = (i) => pts[closed ? (i + L) % L : Math.max(0, Math.min(L - 1, i))];
    for (let i = 0; i < (closed ? L : L - 1); i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
    if (!closed) o.push(pts[L - 1]); return o; };
  function chain(x0, y0, angs, lens, hws) { const J = [[x0, y0]]; let a = 0; angs.forEach((d, i) => { a = d; const p = J[J.length - 1]; J.push([p[0] + Math.cos(a * RAD) * lens[i], p[1] + Math.sin(a * RAD) * lens[i]]); });
    const dirs = J.map((_, i) => { const a1 = angs[Math.max(0, i - 1)], a2 = angs[Math.min(angs.length - 1, i)]; return (a1 + a2) / 2 * RAD; });
    const Lf = [], Rt = []; J.forEach((p, i) => { const d = dirs[i], nx = -Math.sin(d), ny = Math.cos(d), w = hws[Math.min(i, hws.length - 1)] * (i > 0 && i < J.length - 1 ? 1.06 : 1); Lf.push([p[0] + nx * w, p[1] + ny * w]); Rt.push([p[0] - nx * w, p[1] - ny * w]); });
    const tip = J[J.length - 1], ta = angs[angs.length - 1], tw = hws[hws.length - 1], cap = []; for (let k = 1; k < 10; k++) { const a = (ta + 90 - 180 * k / 10) * RAD; cap.push([tip[0] + Math.cos(a) * tw, tip[1] + Math.sin(a) * tw]); }
    const outline = crs(Lf, false, 5).concat(cap, crs(Rt.slice().reverse(), false, 5));
    return { J, outline, ta, tw, dirs }; }
  function anatPieces(f, th, curl, splay, sleeve) { const P = [], cu = Math.max(0, Math.min(1, curl)); f = f.map((q) => (q === 'e' && cu > 0.62 ? 'f' : q)); if (th === 'out' && cu > 0.62) th = 'across';
    const B = [[-15, -46], [-5, -49], [5, -48], [14, -44]], FL = [40, 44, 41, 32], HW = [[4.4, 4.1, 3.7, 3.3], [4.6, 4.3, 3.9, 3.4], [4.3, 4, 3.6, 3.2], [3.7, 3.4, 3.1, 2.8]], SP = [-9, -3, 3, 10];
    const fing = [], front = [], creases = [], nails = [];
    const addCh = (C, list, nail) => { list.push(Fp('hand', C.outline)); C.J.slice(1, -1).forEach((p, i) => { const d = C.dirs[i + 1], nx = -Math.sin(d), ny = Math.cos(d), w = 2.6, bx = Math.cos(d) * 0.8, by = Math.sin(d) * 0.8;
        creases.push(Lp('creases', [[p[0] + nx * w, p[1] + ny * w], [p[0] + bx, p[1] + by], [p[0] - nx * w, p[1] - ny * w]], 0.7)); });
      if (nail) { const t = C.J[C.J.length - 1], a = C.ta * RAD, c = [t[0] - Math.cos(a) * C.tw * 0.55, t[1] - Math.sin(a) * C.tw * 0.55]; nails.push(Fp('nails', ell(c[0], c[1], C.tw * 1.05, C.tw * 0.66, C.ta, 24))); } };
    f.forEach((q, i) => { const L = FL[i] * (1 - cu * 0.5), a0 = -90 + SP[i] * splay;
      if (q === 'e') addCh(chain(B[i][0], B[i][1], [a0, a0 + 2, a0 + 3], [L * 0.46, L * 0.3, L * 0.24], HW[i]), fing, true);
      else if (q === 'f') { const C = chain(B[i][0], B[i][1] + 2, [a0, a0], [FL[i] * 0.16, FL[i] * 0.05], [HW[i][0] * 1.08, HW[i][0] * 1.0, HW[i][0] * 0.95]); fing.push(Fp('hand', C.outline)); creases.push(Lp('creases', arcPts(B[i][0], B[i][1] - 3, 3.4, 200, 340, 8), 0.8)); }
      else if (q === 'r') addCh(chain(B[i][0], B[i][1], [-100, -150, -205], [FL[i] * 0.42, FL[i] * 0.3, FL[i] * 0.22], HW[i]), front, true); });
    const TH = { out: [[-19, -16], [-150, -138], [17, 14]], across: [[-19, -18], [-110, -25], [15, 15]], up: [[-17, -30], [-95, -90], [19, 15]], touch: [[-19, -18], [-120, -78], [17, 16]], side: [[-20, -16], [-102, -96], [15, 12]] }[th] || [[-19, -16], [-150, -138], [17, 14]];
    const tc = chain(TH[0][0], TH[0][1], TH[1], TH[2], [6, 5.4, 4.6]), tBehind = th === 'out' || th === 'side';
    const palm = crs([[-17, 2], [-19, -10], [-24.5, -21], [-22, -31], [-19.5, -41], [-17, -47], [-9, -50.5], [0, -51.5], [9, -50.5], [17, -46], [20.5, -39], [21.5, -27], [20.5, -13], [17, 2]], true, 6);
    if (sleeve) P.push(Fp('sleeve', sup(0, 16, 23, 17, 6)));
    P.push(...fing); if (tBehind) addCh(tc, P, true);
    P.push(Fp('hand', palm));
    [-14, -4.5, 5, 13.5].forEach((x, i) => creases.push(Lp('creases', arcPts(x, -42 + (i === 3 ? 2.5 : 0), 3.2, 215, 325, 6), 0.75)));      // knuckles
    creases.push(Lp('creases', crs([[-12, -12], [-6, -22], [-1, -34]], false, 5), 0.5)); creases.push(Lp('creases', crs([[10, -10], [8, -22], [6, -34]], false, 5), 0.5));   // tendons, faint
    P.push(...front); if (!tBehind) addCh(tc, P, true);
    if (sleeve) P.push(Lp('lines', [[-23, 3], [23, 3]], 1.3));
    return P.concat(nails, creases); }
  const ST = { 1: [['e', 'e', 'e', 'e'], 'out'], 2: [['e', 'e', 'e', 'e'], 'out'], 3: [['f', 'f', 'f', 'f'], 'across'], 4: [['f', 'f', 'f', 'f'], 'up'], 5: [['f', 'f', 'f', 'f'], 'up'], 6: [['e', 'f', 'f', 'f'], 'across'],
    7: [['e', 'e', 'f', 'f'], 'across'], 8: [['r', 'e', 'e', 'e'], 'touch'], 9: [['e', 'f', 'f', 'e'], 'across'], 10: [['f', 'f', 'f', 'e'], 'out'], 11: [['e', 'e', 'e', 'e'], 'side'], 12: [['e', 'e', 'e', 'e'], 'out'] };
  function shakePieces(sleeve) { const P = [];
    if (sleeve) { P.push(Fp('sleeve', sup(-78, 8, 26, 18, 6))); P.push(Fp('sleeve', sup(78, 8, 26, 18, 6))); }
    P.push(Fp('hand', sup(-24, 8, 36, 20, 2.6)));                                            // the left hand’s back
    [-30, -18, -6, 6].forEach((xx, i) => P.push(Fp('hand', cap(30, -4 + i * 7, 180 + 6 - i * 4, 52 - i * 4 + xx * 0, 5.2))));   // the right hand’s fingers wrapping round
    P.push(Fp('hand', sup(34, 8, 24, 21, 2.6)));                                             // the right hand’s palm edge
    P.push(Fp('hand', cap(-40, -10, -10, 44, 7)));                                            // the left thumb on top
    return P.slice(0, sleeve ? 2 : 0).concat(P.slice(sleeve ? 2 : 0)); }
  // ---- drawn two-hand and face-on gestures (2026-12-26 review): the same jointed fingers as the drawn hands, nails, joint creases
  const nailOf = (C, k = 1) => { const t = C.J[C.J.length - 1], a = C.ta * RAD, c = [t[0] - Math.cos(a) * C.tw * 0.55, t[1] - Math.sin(a) * C.tw * 0.55]; return Fp('nails', ell(c[0], c[1], C.tw * 1.05 * k, C.tw * 0.66 * k, C.ta, 24)); };
  const jointsOf = (C) => C.J.slice(1, -1).map((p, i) => { const d = C.dirs[i + 1], nx = -Math.sin(d), ny = Math.cos(d), w = C.tw * 0.8, bx = Math.cos(d) * 0.8, by = Math.sin(d) * 0.8; return Lp('creases', [[p[0] + nx * w, p[1] + ny * w], [p[0] + bx, p[1] + by], [p[0] - nx * w, p[1] - ny * w]], 0.7); });
  const rb = (C) => { const O = C.outline, A = O[0], B = O[O.length - 1], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], w = Math.hypot(A[0] - B[0], A[1] - B[1]) / 2, aB = Math.atan2(B[1] - m[1], B[0] - m[0]), J1 = C.J[1];
    const away = (sg) => { const a = aB + sg * Math.PI / 2; return Math.hypot(m[0] + Math.cos(a) * w - J1[0], m[1] + Math.sin(a) * w - J1[1]); }, sg = away(1) > away(-1) ? 1 : -1, arc = [];
    for (let k = 1; k < 10; k++) { const a = aB + sg * Math.PI * k / 10; arc.push([m[0] + Math.cos(a) * w, m[1] + Math.sin(a) * w]); } return O.concat(arc); };
  const flipX = (q) => (q.line ? { ...q, line: q.line.map(([a, b]) => [-a, b]) } : { ...q, rings: q.rings.map((R) => R.map(([a, b]) => [-a, b])) });
  function fistFace(sleeve) { const P = [], F = [], Cr = [];   // knuckles to the viewer, the forearm going away behind
    if (sleeve) P.push(Fp('sleeve', crs([[-20, 24], [20, 24], [15, 64], [-15, 64]], true, 4)));
    P.push(Fp('hand', crs([[-18, 14], [18, 14], [15, 34], [-15, 34]], true, 4)));
    const X = [-38, -19, -0.5, 18, 35], top = [-29, -32, -31, -26];
    const out = [[-34, 24], [-40, 4], [-39, -16]]; top.forEach((t, i) => { const a = X[i], b = X[i + 1]; out.push([a + (b - a) * 0.18, t + 3], [(a + b) / 2, t], [a + (b - a) * 0.82, t + 3], [b, t + 6.5]); });
    out.pop(); out.push([37, -18], [38, 4], [33, 22], [0, 28]); F.push(Fp('hand', crs(out, true, 6)));
    X.slice(1, -1).forEach((x, i) => Cr.push(Lp('creases', [[x, top[i] + 7], [x + 0.6, -6], [x, 12]], 0.9)));
    top.forEach((t, i) => { const a = X[i] + 3, b = X[i + 1] - 3, m = (a + b) / 2; Cr.push(Lp('creases', [[a, -5], [m, -3.4], [b, -5]], 0.8)); Cr.push(Lp('creases', [[a + 1.5, t + 6], [m, t + 4.6], [b - 1.5, t + 6]], 0.6)); });
    const th = chain(-30, 12, [-8, 4], [22, 17], [8.4, 7.4, 6.5]); F.push(Fp('hand', rb(th))); Cr.push(...jointsOf(th));
    return P.concat(F, [nailOf(th, 1.05)], Cr); }
  function prayDrawn(sleeve) { const half = [], mids = [], idx = [], th = [], Cr = [], N = [];   // palm to palm, thumbs to the viewer
    if (sleeve) half.push(Fp('sleeve', crs([[3, 30], [22, 20], [38, 64], [14, 70]], true, 4)));
    half.push(Fp('hand', crs([[1, -30], [12, -36], [22, -18], [24, 4], [20, 26], [2, 32]], true, 5)));
    const m = chain(7, -32, [-92, -93, -95], [22, 15, 12], [4.7, 4.4, 4, 3.6]); mids.push(Fp('hand', m.outline));
    const i1 = chain(4.6, -29, [-93, -95, -97], [20, 14, 11], [4.5, 4.2, 3.8, 3.4]); idx.push(Fp('hand', i1.outline)); Cr.push(...jointsOf(i1)); N.push(nailOf(i1));
    const t = chain(15, 0, [-112, -101], [20, 16], [6.4, 5.6, 4.8]); th.push(Fp('hand', rb(t))); Cr.push(...jointsOf(t), Lp('creases', [[20, 18], [15, 6], [11, -4]], 0.7)); N.push(nailOf(t));
    const both = (L) => L.map(flipX).concat(L); return both(half).concat(both(mids), both(idx), both(th), both(N), both(Cr), [Lp('creases', [[0, -40], [0, 26]], 0.8)]); }
  function shakeDrawn(sleeve) { const P = [], Cr = [], N = [];   // two hands meeting: the left one’s fingers wrap over, the right one’s thumb on top
    if (sleeve) { P.push(Fp('sleeve', crs([[-104, -14], [-62, -19], [-57, 22], [-104, 27]], true, 4))); P.push(Fp('sleeve', crs([[104, -17], [64, -21], [59, 22], [104, 27]], true, 4))); }
    P.push(Fp('hand', crs([[-4, -16], [30, -19], [62, -14], [64, 12], [40, 22], [2, 20]], true, 5)));
    [0, 1, 2].forEach((i) => P.push(Fp('hand', chain(-8, 19 + i * 5.2, [179, 184], [15 - i, 9], [3.9, 3.6, 3.3]).outline)));
    [-6, 2, 10].forEach((y) => Cr.push(Lp('creases', [[56, y * 0.6], [42, y * 0.8 - 1], [30, y - 2]], 0.6)));
    P.push(Fp('hand', crs([[-62, -17], [-32, -21], [-6, -19], [3, -6], [0, 14], [-28, 18], [-60, 19]], true, 5)));
    [3, 2, 1, 0].forEach((i) => { const C = chain(-1, -15 + i * 8.2, [4, 40, 88], [20 - i * 1.2, 13, 9], [4.5, 4.2, 3.8, 3.4]); P.push(Fp('hand', C.outline)); Cr.push(...jointsOf(C)); if (i === 3) N.push(nailOf(C)); Cr.push(Lp('creases', arcPts(-1, -15 + i * 8, 3, 120, 240, 6), 0.7)); });
    const ta = chain(-20, -15, [-12, -2], [17, 14], [7, 6.2, 5.4]); P.push(Fp('hand', rb(ta))); Cr.push(...jointsOf(ta));
    const tb = chain(42, -13, [-171, -178], [22, 15], [6.8, 6, 5.2]); P.push(Fp('hand', rb(tb))); Cr.push(...jointsOf(tb)); N.push(nailOf(tb));
    return P.concat(N, Cr); }
  function fistSide(sleeve) { const W = 44 * 1.35, H = 48 * 1.35, P = [];   // a fist from the thumb side, knuckles up
    if (sleeve) P.push(Fp('sleeve', sup(0, H * 0.32, W * 0.5, H * 0.36, 6)));
    P.push(Fp('hand', sup(0, -H * 0.38, W * 0.42, H * 0.4, 3)));
    [0, 1, 2, 3].forEach((i) => P.push(Fp('hand', cap(-W * 0.3, -H * 0.66 + i * H * 0.17, 0, W * 0.5, H * 0.085))));
    const t = chain(-W * 0.38, -H * 0.16, [-28, -10], [W * 0.34, W * 0.26], [7.6, 6.8, 6]); P.push(Fp('hand', rb(t)), nailOf(t), ...jointsOf(t));
    if (sleeve) P.push(Lp('lines', [[-W * 0.5, H * 0.05], [W * 0.5, H * 0.05]], 1.4));
    return P; }
  ABD_geo.addShape('hand', { l: 'Hands & gestures', grp: 'Hands & gestures', tip: 'A hand in any gesture: open palm, wave, fist, thumbs up or down, point, peace, OK, rock on, call me, stop, high five, fist bump, praying, handshake; Curl closes it towards a fist',
    noLight: (o) => o.style === 2 || o.style === 3 || o.style === 5 || o.style === 6, mainPart: 'hand', pal: { hand: '#eebf9a', sleeve: '#3b6fd4', lines: '#f59e0b', nails: '#f6d6cf', creases: '#9a6646' },
    s: [['gesture', 'Gesture', 0, 0, GEST.length, '0 = by the seed; ' + GEST.map((g, i) => `${i + 1} ${g}`).join(', '), 1],
      ['tone', 'Skin tone', 0, 0, TONES.length, '0 = by the seed; ' + TONES.map((t, i) => `${i + 1} ${t[0]}`).join(', '), 1],
      ['curl', 'Curl', 0, 0, 100, 'Close the fingers towards a fist: 0 = as the gesture, 100 = closed'], ['splay', 'Spread', 0, 60, 100, 'How far the fingers fan out'],
      ['sleeve', 'Sleeve', 0, 1, 1, 'A sleeve and cuff at the wrist', 1], ['size', 'Size', 40, 78, 100, 'How big'], ['tilt', 'Tilt', -60, 0, 60, 'Turn it'], ['mirror', 'Left hand', 0, 0, 1, 'Mirror it (a left hand)', 1],
      ['style', 'Style', 1, 6, 6, '1 clip art, 2 soft realistic (shaded, soft shadow), 3 pen sketch (old-master ink and hatching), 4 bold ink (thick outline), 5 drawing (pen and ink: thick-thin lines, contour shading), 6 artist photo (real skin, every part shaded toward the light, nails and creases)', 1],
      ['build', 'Build', 0, 1, 1, '0 simple shapes; 1 drawn: anatomical, seen from the back (three joints that taper, knuckles, nails, creases)', 1]],
    base(o, x) { const g = o.gesture || 1 + Math.floor(x.rs() * GEST.length), tn = TONES[(o.tone || 1 + Math.floor(x.rs() * TONES.length)) - 1], k = o.size / 60, sl = o.sleeve !== 0, cu = (o.curl || 0) / 100, spl = (o.splay == null ? 60 : o.splay) / 60;
      x.note('gesture', `${g} (${GEST[g - 1]})`, o.gesture ? 'slider' : 'by the seed'); x.note('skin tone', tn[0], o.tone ? 'slider' : 'by the seed');
      let out = [];
      if (g === 13 && o.build) { out = mapPieces(fistFace(sl), placer(100, 96, k * 1.15, o.tilt, !!o.mirror));
        [-50, -20, 20, 50].forEach((a) => { const t = (a - 90) * RAD; out.push(Lp('lines', [[100 + Math.cos(t) * 56 * k, 96 + Math.sin(t) * 56 * k], [100 + Math.cos(t) * 70 * k, 96 + Math.sin(t) * 70 * k]], 2.4)); }); }
      else if (g === 13) { const P = [];   // face on: knuckles to the viewer, the forearm going away behind it
        if (sl) P.push(Fp('sleeve', [[-17, 30], [17, 30], [12, 74], [-12, 74]]));
        P.push(Fp('hand', [[-20, 10], [20, 10], [15, 46], [-15, 46]]));
        P.push(Fp('hand', sup(0, -2, 41, 33, 3.2)));
        [-30, -10, 10, 30].forEach((cx, i) => { const w = i === 3 ? 8.4 : 9.6; P.push(Fp('hand', sup(cx, -19 + (i === 0 || i === 3 ? 2 : 0), w, 11, 2.6))); });
        [-30, -10, 10, 30].forEach((cx, i) => { const w = i === 3 ? 8 : 9.2; P.push(Fp('hand', sup(cx, 3 + (i === 3 ? 1 : 0), w, 10, 2.6))); });
        P.push(Fp('hand', cap(-40, 20, 6, 50, 8.5)));
        [-30, -10, 10, 30].forEach((cx) => P.push(Lp('lines', arcPts(cx, -27, 5, 205, 335, 8), 1)));
        out = mapPieces(P, placer(100, 96, k * 1.15, o.tilt, !!o.mirror));
        [-50, -20, 20, 50].forEach((a) => { const t = (a - 90) * RAD; out.push(Lp('lines', [[100 + Math.cos(t) * 62 * k, 96 + Math.sin(t) * 62 * k], [100 + Math.cos(t) * 76 * k, 96 + Math.sin(t) * 76 * k]], 2.4)); }); }
      else if (g === 16 && o.build) { const f = fistSide(sl), sc = k * 0.86, d = 48 * 1.35 * 0.78 * sc; out = mapPieces(f, placer(100 - d, 104, sc, 90 + o.tilt, false)).concat(mapPieces(f, placer(100 + d, 104, sc, -90 - o.tilt, true)));
        [-34, 0, 34].forEach((a) => { const t = (a - 90) * RAD; out.push(Lp('lines', [[100 + Math.cos(t) * 30 * k, 100 + Math.sin(t) * 30 * k], [100 + Math.cos(t) * 44 * k, 100 + Math.sin(t) * 44 * k]], 2.2)); }); }
      else if (g === 16) { const fist = handPieces(['f', 'f', 'f', 'f'], 'across', 0, 1, sl); out = mapPieces(fist, placer(54, 104, k * 0.8, 90 + o.tilt, false)).concat(mapPieces(fist, placer(146, 104, k * 0.8, -90 + o.tilt, true)));
        [-30, 0, 30].forEach((a) => out.push(Lp('lines', [[100 + Math.sin(a * RAD) * 0, 104 - 44 - Math.abs(a) * 0.2], [100 + Math.sin(a * RAD) * 14, 104 - 60 - Math.abs(a) * 0.2]], 2.2))); }
      else if (g === 14 && o.build) out = mapPieces(prayDrawn(sl), placer(100, 120, k * 0.94, o.tilt, false));
      else if (g === 14) { const p = handPieces(['e', 'e', 'e', 'e'], 'side', 0, 0, sl); out = mapPieces(p, placer(88, 150, k * 0.95, 8 + o.tilt, false)).concat(mapPieces(p, placer(112, 150, k * 0.95, -8 + o.tilt, true))); }
      else if (g === 15 && o.build) out = mapPieces(shakeDrawn(sl), placer(100, 104, k * 0.95, o.tilt, !!o.mirror));
      else if (g === 15) out = mapPieces(shakePieces(sl), placer(100, 104, k * 1.2, o.tilt, !!o.mirror));
      else if (g === 4 || g === 5) { const W = 44 * 1.35, H = 48 * 1.35, P = [];   // 1.35: as big as the open hands (it was drawn too small)
        if (sl) P.push(Fp('sleeve', sup(0, H * 0.32, W * 0.5, H * 0.36, 6)));
        P.push(Fp('hand', cap(-W * 0.08, -H * 0.62, -90, H * 0.62, W * 0.17)));                       // the thumb, standing up
        P.push(Fp('hand', sup(0, -H * 0.38, W * 0.42, H * 0.4, 3)));                                  // the fist from the side
        [0, 1, 2, 3].forEach((i) => P.push(Fp('hand', cap(-W * 0.3, -H * 0.66 + i * H * 0.17, 0, W * 0.5, H * 0.085))));   // four folded fingers, stacked
        if (sl) P.push(Lp('lines', [[-W * 0.5, H * 0.05], [W * 0.5, H * 0.05]], 1.4));
        out = mapPieces(P, placer(100, g === 5 ? 74 : 128, k, o.tilt + (g === 5 ? 180 : 0), !!o.mirror)); }
      else { const [f, th] = ST[g]; let rot = o.tilt + (g === 2 ? -18 : 0) + (g === 5 ? 180 : 0); out = mapPieces(o.build ? anatPieces(f, th, cu, spl, sl) : handPieces(f, th, cu, spl, sl), placer(100, g === 5 ? 60 : 150, k * (o.build ? 1.25 : 1), rot, !!o.mirror));
        if (g === 2) [0, 1, 2].forEach((i) => out.push(Lp('lines', arcPts(100, 150, 70 + i * 9, -150, -120, 10).map(([px, py]) => [px - 6, py]), 2)));
        if (g === 12) [-60, -30, 0, 30, 60].forEach((a) => { const t = (a - 90) * RAD; out.push(Lp('lines', [[100 + Math.cos(t) * 74 * k / 1.3, 150 - 40 * k + Math.sin(t) * 74 * k / 1.3], [100 + Math.cos(t) * 90 * k / 1.3, 150 - 40 * k + Math.sin(t) * 90 * k / 1.3]], 2.4)); }); }
      return { pieces: out, pal: { hand: tn[1], nails: mix(tn[1], '#fff0ee', 0.45), creases: dk(dk(tn[1])) } }; },
    parts: [
      { id: 'sleeve', l: 'Sleeve', tip: 'The sleeve and cuff', draw: (x) => (x.o.sleeve !== 0 ? drawStyled(x, x.geo.pieces, 'sleeve', x.o.style || 1, 'hand') : '') },
      { id: 'hand', l: 'Hand', tip: 'The hand (palm, fingers, thumb)', draw: (x) => drawStyled(x, x.geo.pieces, 'hand', x.o.style || 1, 'hand') },
      { id: 'nails', l: 'Nails', tip: 'The fingernails (drawn build)', draw: (x) => drawStyled(x, x.geo.pieces, 'nails', x.o.style || 1, 'hand') },
      { id: 'creases', l: 'Creases', tip: 'Knuckles, joint creases and tendons (drawn build)', draw: (x) => drawStyled(x, x.geo.pieces, 'creases', x.o.style || 1, 'hand') },
      { id: 'lines', l: 'Lines', tip: 'Motion and spark lines, the cuff line', draw: (x) => drawStyled(x, x.geo.pieces, 'lines', x.o.style || 1, 'hand') },
    ] });
})();

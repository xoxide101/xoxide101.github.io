/* ABD strokes (2026-12-26): line art as STROKES, drawn by pens and brushes.
   A stroke is the route a hand travels (start → end). Walking along it, a brush works out pressure (lands, presses, lifts),
   speed (slower in tight curves: the two-thirds power law), the nib angle and the ink left, and draws a filled outline.
   1. separate(d): polylines → strokes, split where the line turns sharply (a hand pivots or lifts at a corner)
   2. orient: strokes run the way people draw (top → down, left → right)
   3. render(strokes, brush): every stroke through one brush model → SVG
   Pure JS for polylines (M/L line art); paths with curves are flattened through the browser when there is one. */
(function () {
  const r2 = (v) => Math.round(v * 100) / 100;
  // seeded smooth 1/f noise (octaves each twice as fast, half as strong)
  function noise(seed) {
    let sd = (seed * 9301 + 49297) % 2147483647 || 1; const T = Array.from({ length: 256 }, () => ((sd = (sd * 16807) % 2147483647) / 2147483647));
    const v = (t) => { const i = Math.floor(t), f = t - i, u = (1 - Math.cos(f * Math.PI)) / 2; return T[i & 255] * (1 - u) + T[(i + 1) & 255] * u; };
    return (t, o = 4) => { let s = 0, a = 1, n = 0; for (let k = 0; k < o; k++) { s += a * v(t * (1 << k) + k * 17); n += a; a /= 2; } return (s / n) * 2 - 1; };
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // path data → polylines (k = scale, e.g. 200/24 for the 24-grid line art)
  function parse(d, k = 1) {
    if (/[CQASTHVcqasthvlm]/.test(d.replace(/e-/g, '')) && typeof document !== 'undefined') return flatten(d, k);
    const out = [];   // M/L/Z line art: Z closes the outline back to its start
    d.split('M').filter((s) => s.trim()).forEach((seg) => { const parts = seg.split(/[Zz]/); let start = null;
      parts.forEach((part, pi) => { const n = part.replace(/L/g, ' ').trim().split(/[\s,]+/).filter(Boolean).map(Number), P = start && n.length ? [start.slice()] : [];
        for (let i = 0; i + 1 < n.length; i += 2) P.push([n[i] * k, n[i + 1] * k]); if (!P.length) return; if (!start) start = P[0];
        if (pi < parts.length - 1) P.push(start.slice()); if (P.length > 1) out.push(P); }); });
    return out;
  }
  function flatten(d, k) {   // curves: sample each subpath through a hidden svg path
    let s = document.getElementById('abdStrokeProbe'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'abdStrokeProbe'; s.setAttribute('style', 'position:absolute;left:-9999px;visibility:hidden'); s.innerHTML = '<path/>'; document.body.append(s); }
    const p = s.firstChild, subs = d.match(/[Mm][^Mm]*/g) || [], out = []; let last = [0, 0];
    for (const sub of subs) { const dd = /^m/.test(sub) ? 'M' + last.join(' ') + ' ' + sub : sub; p.setAttribute('d', dd); const L = p.getTotalLength(); if (!(L > 0)) continue; const n = Math.max(2, Math.ceil(L / 0.5)), P = [];
      for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((i / n) * L); P.push([q.x * k, q.y * k]); } last = [P[P.length - 1][0] / k, P[P.length - 1][1] / k]; out.push(P); }
    return out;
  }
  // pure-JS path flattener (2026-12-26): M L H V C S Q T A Z, absolute and relative → polylines; ~100× faster than getPointAtLength
  function flattenD(d, tol = 0.5) {
    const tk = String(d).match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [], out = []; let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, P = null, prev = '';
    const flag = () => { const t = tk[i]; if (t && t.length > 1 && /^[01]/.test(t)) { tk[i] = t.slice(1); return t[0] === '1' ? 1 : 0; } i++; return +t ? 1 : 0; };   // arc flags may be packed: “a3 3 0 006 0”
    const num = () => +tk[i++], has = () => i < tk.length && !/^[a-zA-Z]$/.test(tk[i]);
    const seg = (n, f) => { for (let k = 1; k <= n; k++) P.push(f(k / n)); };
    const steps = (len) => Math.max(2, Math.min(160, Math.ceil(len / (tol * 3))));
    while (i < tk.length) {
      if (/^[a-zA-Z]$/.test(tk[i])) cmd = tk[i++]; const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { if (P) { P.push([sx, sy]); out.push(P); P = null; } x = sx; y = sy; prev = 'Z'; continue; }
      if (!has()) { i++; continue; }
      if (C === 'M') { if (P && P.length > 1) out.push(P); x = (rel ? x : 0) + num(); y = (rel ? y : 0) + num(); sx = x; sy = y; P = [[x, y]]; cmd = rel ? 'l' : 'L'; prev = 'M'; continue; }
      if (!P) P = [[x, y]];
      if (C === 'L') { x = (rel ? x : 0) + num(); y = (rel ? y : 0) + num(); P.push([x, y]); }
      else if (C === 'H') { x = (rel ? x : 0) + num(); P.push([x, y]); }
      else if (C === 'V') { y = (rel ? y : 0) + num(); P.push([x, y]); }
      else if (C === 'C' || C === 'S') { let x1, y1; if (C === 'C') { x1 = (rel ? x : 0) + num(); y1 = (rel ? y : 0) + num(); } else { x1 = /[CS]/.test(prev) ? 2 * x - cx : x; y1 = /[CS]/.test(prev) ? 2 * y - cy : y; }
        const x2 = (rel ? x : 0) + num(), y2 = (rel ? y : 0) + num(), ex = (rel ? x : 0) + num(), ey = (rel ? y : 0) + num(), x0 = x, y0 = y;
        seg(steps(Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(ex - x2, ey - y2)), (t) => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey]; });
        cx = x2; cy = y2; x = ex; y = ey; }
      else if (C === 'Q' || C === 'T') { let x1, y1; if (C === 'Q') { x1 = (rel ? x : 0) + num(); y1 = (rel ? y : 0) + num(); } else { x1 = /[QT]/.test(prev) ? 2 * x - cx : x; y1 = /[QT]/.test(prev) ? 2 * y - cy : y; }
        const ex = (rel ? x : 0) + num(), ey = (rel ? y : 0) + num(), x0 = x, y0 = y;
        seg(steps(Math.hypot(x1 - x0, y1 - y0) + Math.hypot(ex - x1, ey - y1)), (t) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * x1 + t * t * ex, u * u * y0 + 2 * u * t * y1 + t * t * ey]; });
        cx = x1; cy = y1; x = ex; y = ey; }
      else if (C === 'A') { let rx = Math.abs(num()), ry = Math.abs(num()); const ph = (num() * Math.PI) / 180, fa = flag(), fs = flag(), ex = (rel ? x : 0) + num(), ey = (rel ? y : 0) + num();
        if (!rx || !ry) { P.push([ex, ey]); } else { const cp = Math.cos(ph), sp = Math.sin(ph), dx = (x - ex) / 2, dy = (y - ey) / 2, x1 = cp * dx + sp * dy, y1 = -sp * dx + cp * dy; let lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
          const sg = fa === fs ? -1 : 1, nu = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1, co = sg * Math.sqrt(Math.max(0, nu / (rx * rx * y1 * y1 + ry * ry * x1 * x1))), cxp = (co * rx * y1) / ry, cyp = (-co * ry * x1) / rx, ccx = cp * cxp - sp * cyp + (x + ex) / 2, ccy = sp * cxp + cp * cyp + (y + ey) / 2;
          const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; }, t1 = ang(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry); let dt = ang((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
          if (!fs && dt > 0) dt -= 2 * Math.PI; if (fs && dt < 0) dt += 2 * Math.PI;
          seg(steps(Math.abs(dt) * Math.max(rx, ry)), (t) => { const a = t1 + dt * t; return [ccx + rx * Math.cos(a) * cp - ry * Math.sin(a) * sp, ccy + rx * Math.cos(a) * sp + ry * Math.sin(a) * cp]; }); }
        x = ex; y = ey; }
      else { i++; continue; }
      prev = C;
    }
    if (P && P.length > 1) out.push(P); return out;
  }
  function shapePoly(el, tol = 0.5) {   // an element’s outline as polylines in its own units
    const t = el.tagName.toLowerCase(), A = (n) => +el.getAttribute(n) || 0;
    if (t === 'path') return flattenD(el.getAttribute('d') || '', tol);
    if (t === 'circle' || t === 'ellipse') { const cx = A('cx'), cy = A('cy'), rx = t === 'circle' ? A('r') : A('rx'), ry = t === 'circle' ? A('r') : A('ry'), n = Math.max(24, Math.min(240, Math.ceil((2 * Math.PI * Math.max(rx, ry)) / (tol * 3)))); const P = []; for (let k = 0; k <= n; k++) { const a = (k / n) * 2 * Math.PI; P.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return [P]; }
    if (t === 'rect') { const x = A('x'), y = A('y'), w = A('width'), h = A('height'), hx = el.hasAttribute('rx'), hy = el.hasAttribute('ry');
      let rx = hx ? A('rx') : hy ? A('ry') : 0, ry = hy ? A('ry') : rx; rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);   // rounded corners (a mouse, a phone) follow the curve, not a square corner
      if (rx > 0 && ry > 0) return flattenD(`M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`, tol);
      return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]]; }
    if (t === 'polygon' || t === 'polyline') { const n = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), P = []; for (let k = 0; k + 1 < n.length; k += 2) P.push([n[k], n[k + 1]]); if (t === 'polygon' && P.length) P.push(P[0].slice()); return [P]; }
    return [];
  }
  // densify a polyline so a brush can walk it (points every ~ds)
  const densify = (P, ds) => { const o = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / ds)); for (let j = 1; j <= n; j++) o.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); } return o; };
  const dedupe = (P, e = 0.35) => { const o = [P[0]]; for (const p of P) if (dist(p, o[o.length - 1]) > e) o.push(p); if (o.length === 1) o.push(P[P.length - 1]); return o; };
  const turn = (a, b, c) => { let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return (Math.abs(d) * 180) / Math.PI; };
  // split where the line turns sharply; looks a little ahead and behind so the tracing’s tiny zigzags don’t count
  function splitCorners(P, deg = 58, look = 3) {
    P = dedupe(P); const out = []; let cur = [P[0]];
    for (let i = 1; i < P.length - 1; i++) { cur.push(P[i]); let a = i - 1, c = i + 1, la = 0, lc = 0;
      while (a > 0 && la < look) { la += dist(P[a], P[a - 1]); a--; } while (c < P.length - 1 && lc < look) { lc += dist(P[c], P[c + 1]); c++; }
      if (turn(P[a], P[i], P[c]) > deg && turn(P[i - 1], P[i], P[i + 1]) > deg * 0.6) { if (cur.length > 1) out.push(cur); cur = [P[i]]; } }
    cur.push(P[P.length - 1]); if (cur.length > 1) out.push(cur);
    return out.filter((L) => L.reduce((s, p, j) => (j ? s + dist(p, L[j - 1]) : 0), 0) > 1.2);
  }
  const orient = (P) => { const a = P[0], b = P[P.length - 1], dx = b[0] - a[0], dy = b[1] - a[1]; return (Math.abs(dy) > Math.abs(dx) * 0.6 ? dy < 0 : dx < 0) ? P.slice().reverse() : P; };
  function separate(d, o = {}) { const pieces = parse(d, o.k || 1); return { pieces, strokes: pieces.flatMap((P) => splitCorners(P, o.corner || 58)).map((P) => (o.orient === false ? P : orient(P))) }; }
  // walk a stroke: evenly spaced samples with direction a, curvature k (smoothed) and distance s
  function walk(P, ds = 0.6) {
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i], P[i - 1])); const L = cum[cum.length - 1], n = Math.max(4, Math.ceil(L / ds)), S = []; let j = 0;
    for (let i = 0; i <= n; i++) { const s = (i / n) * L; while (j < P.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1); S.push({ x: P[j][0] + (P[j + 1][0] - P[j][0]) * f, y: P[j][1] + (P[j + 1][1] - P[j][1]) * f, s }); }
    for (let i = 0; i <= n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n, i + 1)]; S[i].a = Math.atan2(b.y - a.y, b.x - a.x); }
    const raw = S.map((q, i) => { let d = S[Math.min(n, i + 2)].a - S[Math.max(0, i - 2)].a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) / (4 * (L / n)); });
    S.forEach((q, i) => { let t = 0, c = 0; for (let m = -6; m <= 6; m++) if (raw[i + m] != null) { t += raw[i + m]; c++; } q.k = t / c; });
    return { S, L };
  }
  const env = (q, L, a = 7, r = 12) => Math.pow(Math.min(1, q.s / a), 0.55) * Math.pow(Math.min(1, (L - q.s) / r), 0.75);   // pen lands, presses, lifts
  const speed = (q) => Math.pow(q.k + 0.004, -1 / 3) / Math.pow(0.004, -1 / 3);   // 1 = fastest (straight), lower in tight curves
  function outline(S, W, dx = () => 0) {
    const Lf = [], Rt = []; S.forEach((q, i) => { const w = Math.max(0, W(q, i)) / 2, nx = -Math.sin(q.a), ny = Math.cos(q.a), o = dx(q, i); Lf.push([q.x + nx * (w + o), q.y + ny * (w + o)]); Rt.push([q.x - nx * (w - o), q.y - ny * (w - o)]); });
    return 'M' + Lf.map((p) => r2(p[0]) + ',' + r2(p[1])).join('L') + 'L' + Rt.reverse().map((p) => r2(p[0]) + ',' + r2(p[1])).join('L') + 'Z';
  }
  // ---- BRUSHES in four parts (2026-12-26, the user’s idea): TIP (brush shape) × STROKE (how the hand moves it) × MEDIUM (what the mark is made of); a TYPE is a named mix
  const TIPS = {
    fine: { l: 'Fine point', tip: 'Ballpoint or technical pen: the same width whichever way it moves', b: 1.3, w: () => 1 },
    round: { l: 'Round', tip: 'Round tip (pencil point, round marker): width follows pressure, not direction', b: 2.6, w: () => 1 },
    chisel: { l: 'Chisel / flat', tip: 'Flat edge held at an angle (pencil on its side, felt chisel, flat nib, flat brush): thick across the edge, thin along it', b: 5, w: (q, ang) => 0.14 + 0.86 * Math.abs(Math.sin(q.a - ang)) },
    pointed: { l: 'Pointed flexible', tip: 'Long flexible brush tip: hair-thin when light, swelling with pressure and where the hand slows', b: 5.6, w: () => 1, flex: true },
    bristle: { l: 'Bristles', tip: 'Separate hairs side by side; each runs dry at its own pace', b: 6, w: () => 1, hairs: 7 },
  };
  const MEDIA = {
    ink: { l: 'Ink', tip: 'Solid, even, dark' },
    graphite: { l: 'Graphite', tip: 'Pencil lead: lighter grey, a few passes, grain from the paper' },
    felt: { l: 'Felt marker', tip: 'See-through; overlaps go darker and it soaks in where the pen rests (start and end)' },
    water: { l: 'Watercolour', tip: 'Thin wash with a darker edge where the paint pools as it dries' },
    charcoal: { l: 'Charcoal', tip: 'Broken, grainy edge; dark and dusty' },
  };
  const TYPES = {
    uniform: { l: 'Plain SVG line', tip: 'One width from start to end (how most clip art is drawn)', plain: true },
    ballpoint: { l: 'Ballpoint', tip: 'Fine point, ink, light pressure taper', tipK: 'fine', medium: 'ink', taper: 0.45, speedFx: 0, wobble: 0.15 },
    tech: { l: 'Technical pen', tip: 'Fine point, ink, almost no taper', tipK: 'fine', medium: 'ink', taper: 0.05, speedFx: 0, wobble: 0 },
    pencil: { l: 'Pencil (point)', tip: 'Round point, graphite', tipK: 'round', medium: 'graphite', taper: 0.25, speedFx: 0, wobble: 0.35, size: 0.55 },
    pencilside: { l: 'Pencil at an angle', tip: 'Pencil tilted on its side: a broad chisel of graphite at 30°', tipK: 'chisel', medium: 'graphite', angle: 30, taper: 0.3, speedFx: 0, wobble: 0.3, size: 0.75 },
    felt: { l: 'Felt tip', tip: 'Round felt marker: even, see-through, soaks in at the ends', tipK: 'round', medium: 'felt', taper: 0.05, speedFx: 0, wobble: 0.1, size: 1.7 },
    feltchisel: { l: 'Felt chisel', tip: 'Highlighter / chisel marker held at 45°', tipK: 'chisel', medium: 'felt', angle: 45, taper: 0.05, speedFx: 0, wobble: 0.1, size: 1.1 },
    fountain: { l: 'Fountain pen', tip: 'Flat nib at 40°, ink: calligraphic thick and thin', tipK: 'chisel', medium: 'ink', angle: 40, taper: 0.35, speedFx: 0, wobble: 0.1, size: 0.85 },
    brushpen: { l: 'Brush pen', tip: 'Long flexible tip, ink: hair-thin to bold, long tapers', tipK: 'pointed', medium: 'ink', taper: 0.8, speedFx: 0.7, wobble: 0.2 },
    watercolour: { l: 'Watercolour brush', tip: 'Pointed round brush with a wash and a pooled edge', tipK: 'pointed', medium: 'water', taper: 0.7, speedFx: 0.6, wobble: 0.25, size: 1.3 },
    drybrush: { l: 'Dry bristle brush', tip: 'Bristles running dry, ink', tipK: 'bristle', medium: 'ink', taper: 0.5, speedFx: 0.4, wobble: 0.3 },
    charcoal: { l: 'Charcoal stick', tip: 'Charcoal on its side at 20°: broken and grainy', tipK: 'chisel', medium: 'charcoal', angle: 20, taper: 0.3, speedFx: 0, wobble: 0.35, size: 1.1 },
  };
  // one stroke → outline path(s) by tip and stroke; spec: { tipK, angle (°), follow (tip turns with the stroke), taper 0..1, speedFx −1..1, wobble 0..1, size }
  function shapeStroke(W, i, sp) {
    const T = TIPS[sp.tipK] || TIPS.round, ang = ((sp.angle == null ? 40 : sp.angle) * Math.PI) / 180, n = noise(sp.seed + i * 7 + 3), nw = noise(sp.seed + i * 11 + 5);
    const hd = Math.max(0, Math.min(1, sp.hold || 0)), tp = (sp.taper == null ? 0.4 : sp.taper) * (1 - 0.45 * hd), a = 1.5 + tp * 10, r = 2.5 + tp * 22, base = T.b * (sp.size || 1), fl = 0.38 * hd;
    const press = (q) => (fl + (1 - fl) * env(q, W.L, a, r)) * (0.82 + 0.18 * n(q.s / 16));   // hold: ends keep some weight, tapers shorter
    const width = (q) => { let p = press(q); if (T.flex) p = Math.pow(p, 1.6); const sf = sp.speedFx || 0; return base * T.w(q, sp.follow ? q.a + ang : ang) * p * (1 + sf * (0.55 - 0.75 * speed(q))); };
    const wob = (q) => (sp.wobble || 0) * 1.4 * nw(q.s / 14);
    if (!T.hairs) return [{ d: outline(W.S, width, wob), op: 1 }];
    const out = [], H = T.hairs; for (let b = 0; b < H; b++) { const nh = noise(sp.seed + i * 13 + b + 1), off = (b - (H - 1) / 2) / H, dry = 0.25 + (0.75 * ((b * 37) % H)) / H;
      out.push({ d: outline(W.S, (q) => (width(q) / H) * 1.3 * Math.max(0, Math.min(1, 1.25 - (q.s / W.L) * dry * 1.3 + 0.35 * nh(q.s / 9))), (q) => wob(q) + off * width(q) * 0.95), op: 0.85 }); }
    return out;
  }
  function paint(parts, W, i, sp, gid) {   // medium: how the outline turns into a mark
    const ink = sp.ink || '#2a1d14', m = sp.medium || 'ink';
    if (m === 'graphite') return `<g filter="url(#${gid}g)">${parts.map((p) => [0, 1, 2].map((k) => `<path d="${p.d}" transform="translate(${r2(0.45 * Math.sin(k * 2.3 + i))} ${r2(0.45 * Math.cos(k * 1.7 + i))})" fill="${sp.grey || '#3f3f3f'}" opacity="${r2((0.3 + 0.12 * k) * p.op)}"/>`).join('')).join('')}</g>`;   // three light passes
    if (m === 'felt') { const s0 = W.S[0], s1 = W.S[W.S.length - 1], wb = (TIPS[sp.tipK] || TIPS.round).b * (sp.size || 1) * 0.5;
      return `<g style="mix-blend-mode:multiply" opacity=".55">${parts.map((p) => `<path d="${p.d}" fill="${ink}"/>`).join('')}<circle cx="${r2(s0.x)}" cy="${r2(s0.y)}" r="${r2(wb * 0.75)}" fill="${ink}" opacity=".45"/><circle cx="${r2(s1.x)}" cy="${r2(s1.y)}" r="${r2(wb * 0.7)}" fill="${ink}" opacity=".45"/></g>`; }
    if (m === 'water') return parts.map((p) => `<path d="${p.d}" fill="${ink}" opacity="${r2((0.32 + 0.22 * (sp.hold || 0)) * p.op)}" filter="url(#${gid}w)"/><path d="${p.d}" fill="none" stroke="${ink}" stroke-width=".55" stroke-linejoin="round" opacity="${r2((0.4 + 0.25 * (sp.hold || 0)) * p.op)}"/>`).join('');
    if (m === 'charcoal') return `<g filter="url(#${gid}c)">${parts.map((p) => `<path d="${p.d}" fill="${ink}" opacity="${r2(0.9 * p.op)}"/>`).join('')}</g>`;
    return parts.map((p) => `<path d="${p.d}" fill="${ink}"${p.op < 1 ? ` opacity="${p.op}"` : ''}/>`).join('');
  }
  const mediaDefs = (gid, seed) => `<defs><filter id="${gid}g"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="${(seed % 50) + 1}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.3" result="g"/><feComposite in="SourceGraphic" in2="g" operator="in"/></filter>`
    + `<filter id="${gid}w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="3" seed="${(seed % 50) + 3}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="1.6"/><feGaussianBlur stdDeviation=".45"/></filter>`
    + `<filter id="${gid}c" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="${(seed % 50) + 5}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" result="d"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.75" result="g"/><feComposite in="d" in2="g" operator="in"/></filter></defs>`;
  let uidN = 0;
  // render(strokes, type name or spec, options): spec = { tipK, medium, angle, follow, taper, speedFx, wobble, size } — options { ink, size (× on top), seed, gid }
  function render(strokes, typeOrSpec, o = {}) {
    const T0 = typeof typeOrSpec === 'string' ? TYPES[typeOrSpec] || TYPES.brushpen : typeOrSpec, gid = o.gid || 'abdStk' + ++uidN, seed = o.seed || 1, ink = o.ink || '#2a1d14';
    if (T0.plain) return strokes.map((P) => `<path d="${polyD(P)}" fill="none" stroke="${ink}" stroke-width="${r2(2.4 * (o.size || 1))}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    const sp = Object.assign({}, T0, o.spec || {}, { ink, seed, size: (T0.size || 1) * (o.size || 1) }); if (o.hold != null) sp.hold = o.hold;
    // hold: each open stroke runs a little past its ends (about half its own landing and lifting taper), so the fade happens just beyond the drawn line
    const hd = sp.hold || 0, tp = (sp.taper == null ? 0.4 : sp.taper) * (1 - 0.45 * hd), e0 = hd * 0.55 * (1.5 + tp * 10), e1 = hd * 0.5 * (2.5 + tp * 22);
    // weight: an inker presses harder on the outside line (it holds the shape) and lighter on details inside; with hold on, worked out from the strokes themselves
    const ow = hd > 0 ? o.outer || outerness(strokes) : null;
    return mediaDefs(gid, seed) + strokes.map((P, i) => { const len = polyLen(P), mom = Math.min(1, Math.max(0.25, len / 55));   // momentum: a short flick carries on less than a long sweep
      if (hd > 0) P = dist(P[0], P[P.length - 1]) < 1 ? handLoop(P, hd, mom, o.keepStart) : extendEnds(P, e0 * mom, e1 * mom); const W = walk(P), s1 = ow ? Object.assign({}, sp, { size: sp.size * (0.8 + 0.45 * ow[i] * hd / 0.7) }) : sp; return paint(shapeStroke(W, i, s1), W, i, s1, gid); }).join('');
  }
  const polyLen = (P) => { let t = 0; for (let i = 1; i < P.length; i++) t += dist(P[i], P[i - 1]); return t; };
  // how much of each stroke lies on the picture’s outer silhouette (0 = all inside, 1 = all outside line): a coarse grid, flood-filled from the border
  function outerness(strokes) {
    const all = strokes.flat(); if (!all.length) return strokes.map(() => 1); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; all.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    const N = 72, sz = Math.max(x1 - x0, y1 - y0, 1) / (N - 4), gx = (x) => Math.round((x - x0) / sz) + 2, gy = (y) => Math.round((y - y0) / sz) + 2, ink = new Uint8Array(N * N), out = new Uint8Array(N * N);
    strokes.forEach((P) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(dist(a, b) / (sz * 0.5)) + 1; for (let k = 0; k <= n; k++) { const cx = gx(a[0] + ((b[0] - a[0]) * k) / n), cy = gy(a[1] + ((b[1] - a[1]) * k) / n);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) ink[Y * N + X] = 1; } } } });   // lines a little thick, so small gaps don’t leak
    const st = [0]; out[0] = 1; while (st.length) { const c = st.pop(), X = c % N, Y = (c / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = X + dx, B = Y + dy; if (A < 0 || B < 0 || A >= N || B >= N) continue; const j = B * N + A; if (!out[j] && !ink[j]) { out[j] = 1; st.push(j); } } }
    const near = (x, y) => { const X = gx(x), Y = gy(y); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const A = X + dx, B = Y + dy; if (A >= 0 && B >= 0 && A < N && B < N && out[B * N + A]) return 1; } return 0; };
    return strokes.map((P) => { let t = 0; P.forEach(([x, y]) => (t += near(x, y))); return P.length ? t / P.length : 0; });
  }
  // a closed shape (circle, ring, box) as a hand draws it: start near the upper left, go round once, run a little past the start
  function handLoop(P, hd, mom, keep) {
    const Q = P.slice(0, -1); if (Q.length < 4) return P; let b = 0, bv = Infinity; if (!keep) Q.forEach((p, i) => { const v = p[0] + p[1] * 1.2; if (v < bv) { bv = v; b = i; } });   // keep = a stroke map chose the start
    const R = Q.slice(b).concat(Q.slice(0, b)), L = polyLen(P), over = Math.min(L * 0.12, (4 + L * 0.05) * hd * Math.max(0.5, mom)), out = R.concat([R[0]]);
    let t = 0; for (let i = 1; i < R.length && t < over; i++) { t += dist(R[i], R[i - 1]); out.push(R[i]); } return out; }
  function extendEnds(P, e, e1 = e) { if (P.length < 2 || dist(P[0], P[P.length - 1]) < 1) return P;   // closed loops stay as they are
    const tip = (a, b, x) => { const L = dist(a, b) || 1; return [a[0] + ((a[0] - b[0]) / L) * x, a[1] + ((a[1] - b[1]) / L) * x]; }, k = Math.min(3, P.length - 1);
    return [tip(P[0], P[k], e), ...P, tip(P[P.length - 1], P[P.length - 1 - k], e1)]; }
  const BRUSHES = TYPES;   // older name
  function polyD(P) { return 'M' + P.map((p) => r2(p[0]) + ',' + r2(p[1])).join('L'); }
  // ---- BRUSH A COLOURED PICTURE (2026-12-26): keep every fill, redraw every drawn line (outline or coloured stroke) with a brush
  // svg = the inner SVG of a picture in vb units (e.g. the 24 × 24 LAB_ICONS); returns a body for a 0 0 200 200 view
  // CUSTOM DRAW PATHS (2026-12-26): almost every picture is stroked automatically; the few that need it get their own strokes here,
  // in the order, direction and pieces a person would draw them (picture units). DRAW[key] = [d, d, …] or [{ d, w, ink }, …] (w = line width as in the picture)
  const DRAW = Object.assign({}, (typeof window !== 'undefined' && window.ABD_STROKE_DRAW) || {});
  try { Object.assign(DRAW, JSON.parse(localStorage.getItem('abd-stroke-draw') || '{}')); } catch (e) {}   // maps edited in the Stroke lab (this browser) win over the file
  // a picture's own strokes (from its stroke map) in the 0…200 view, or null: [{ P, ink, sw }]
  function ownStrokes(key, K = 200 / 24) { const own = key && DRAW[key]; if (!own) return null;
    return own.flatMap((e) => { const it = typeof e === 'string' ? { d: e } : e; return flattenD(it.d, 0.4 / K).map((Q) => ({ P: densify(Q.map(([x, y]) => [x * K, y * K]), 1.2), ink: it.ink || '#2b2118', sw: it.w || 0.9 })).filter((x) => x.P.length > 1); }); }
  // simplify a polyline (Ramer–Douglas–Peucker) so a saved map stays small
  function simplify(P, tol = 0.25) { if (P.length < 3) return P; const a = P[0], b = P[P.length - 1]; let mi = 0, md = 0; const L = dist(a, b) || 1e-9;
    for (let i = 1; i < P.length - 1; i++) { const d = dist(a, b) < 1e-6 ? dist(P[i], a) : Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = i; } }
    return md > tol ? simplify(P.slice(0, mi + 1), tol).slice(0, -1).concat(simplify(P.slice(mi), tol)) : [a, b]; }
  // a stroke list (0…200 view) → a stroke-map entry in picture units
  function toMap(strokes, K = 200 / 24) { const r = (v) => Math.round((v / K) * 100) / 100;
    return strokes.map((x) => { const Q = simplify(x.P, 0.3); const o = { d: 'M' + Q.map((p) => r(p[0]) + ' ' + r(p[1])).join('L') }; if (x.sw && Math.abs(x.sw - 0.9) > 0.01) o.w = Math.round(x.sw * 100) / 100; if (x.ink && x.ink !== '#2b2118') o.ink = x.ink; return o; }); }
  let bpN = 0;
  function brushPicture(svg, typeOrSpec, o = {}) {
    if (typeof document === 'undefined' || !document.body) return '';
    const vb = o.vb || [0, 0, 24, 24], K = 200 / Math.max(vb[2], vb[3]), corner = o.corner || 58, id = 'abdBp' + ++bpN;
    let s = document.getElementById('abdOutlineProbe'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'abdOutlineProbe'; s.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:400px;height:400px;visibility:hidden;pointer-events:none'); document.body.appendChild(s); }
    s.setAttribute('viewBox', vb.join(' ')); s.innerHTML = svg; const groups = new Map(), inv = s.getScreenCTM().inverse();   // ink colour + width → strokes
    let nKeep = 0; const lum = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 : 1; };
    // (skipped for pictures of more than 400 shapes: it costs points × shapes) shapes painted later hide what is under them: a line point inside a later filled shape (not within 0.35 units of a 24-unit picture of its edge) is not drawn
    const ELS = [...s.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')].filter((e) => !e.closest('defs,mask,clipPath,pattern')), ORD = new Map(ELS.map((e, i) => [e, i])), OCC = [], saved = [];
    if (ELS.length <= 400) ELS.forEach((e, i) => { const c = getComputedStyle(e); if (e.tagName === 'line' || c.display === 'none' || !c.fill || c.fill === 'none' || +c.fillOpacity < 0.6 || +c.opacity < 0.6) return;
      const Me = inv.multiply(e.getScreenCTM()), sc = Math.sqrt(Math.abs(Me.a * Me.d - Me.b * Me.c)) || 1; saved.push([e, e.getAttribute('style')]);
      e.style.stroke = '#000'; e.style.strokeWidth = (2 * 0.35 * Math.max(vb[2], vb[3]) / 24 / sc) + 'px'; OCC.push({ e, i, R: Me.inverse() }); });
    const hidden = (x, y, i) => { const gx = x / K + vb[0], gy = y / K + vb[1]; for (const q of OCC) { if (q.i <= i) continue; const R = q.R, pt = new DOMPoint(R.a * gx + R.c * gy + R.e, R.b * gx + R.d * gy + R.f);
      try { if (q.e.isPointInFill(pt) && !q.e.isPointInStroke(pt)) return true; } catch (er) {} } return false; };
    const addEl = (el, key, ink, sw) => { const M = inv.multiply(el.getScreenCTM()), oi = ORD.has(el) ? ORD.get(el) : -1, polys = el.tagName === 'line' ? [[[+el.getAttribute('x1') || 0, +el.getAttribute('y1') || 0], [+el.getAttribute('x2') || 0, +el.getAttribute('y2') || 0]]] : shapePoly(el, 0.4 / K);
      if (!groups.has(key)) groups.set(key, { ink, sw, P: [] });
      polys.forEach((Q) => { if (Q.length < 2) return; const T = Q.map(([x, y]) => [((M.a * x + M.c * y + M.e) - vb[0]) * K, ((M.b * x + M.d * y + M.f) - vb[1]) * K]);
        const D = densify(T, 1.2), runs = []; let cur = []; D.forEach((p) => { if (hidden(p[0], p[1], oi)) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); }); if (cur.length > 1) runs.push(cur);
        runs.forEach((R) => splitCorners(R, corner).forEach((P) => { if (P.length > 1) groups.get(key).P.push(orient(P)); })); }); };
    for (const el of s.querySelectorAll('path,circle,ellipse,rect,polygon,polyline,line')) { if (el.closest('defs,mask,clipPath,pattern')) continue; const cs = getComputedStyle(el);
      if (cs.display === 'none') continue; const hasStroke = cs.stroke && cs.stroke !== 'none' && +cs.strokeOpacity >= 0.3 && parseFloat(cs.strokeWidth) > 0.05;
      if (o.noFill && cs.fill && cs.fill !== 'none' && +cs.fillOpacity >= 0.3 && el.tagName !== 'line') {   // colouring page: small dark details stay solid (dots, eyes, text); other shapes with no line get a thin brushed outline
        let bb = null; try { bb = el.getBBox(); } catch (e) {} const ar = bb ? bb.width * bb.height / (vb[2] * vb[3]) : 1, small = ar < 0.06, tiny = ar < 0.015;   // tiny = eyes, dots, buttons; small = wheels, feet, bases, toes
        if (tiny && lum(cs.fill) < 0.3) { el.setAttribute('data-bpk', '1'); nKeep++; } else if (!hasStroke) { if (small && lum(cs.fill) >= 0.3) { addEl(el, 'line|0.55', '#1a1a1a', 0.55); groups.get('line|0.55').detail = true; } else addEl(el, 'line|0.9', '#1a1a1a', 0.9); } }   // big unlined shapes (a black cat) get the full brush outline
      if (!hasStroke) continue; const sw = parseFloat(cs.strokeWidth); addEl(el, cs.stroke + '|' + Math.round(sw * 20) / 20, cs.stroke, sw); }
    saved.forEach(([e, st]) => { if (st == null) e.removeAttribute('style'); else e.setAttribute('style', st); });   // put the probe shapes back as they were
    const own = o.key && ownStrokes(o.key, K); if (own) { groups.clear(); own.forEach((x) => { const key = x.ink + '|' + x.sw; if (!groups.has(key)) groups.set(key, { ink: x.ink, sw: x.sw, P: [], own: true }); groups.get(key).P.push(x.P); }); }   // own strokes replace the automatic ones (no corner splitting: the author decided the pieces)
    if (o.noFill) s.querySelectorAll('text').forEach((t) => { t.setAttribute('data-bpk', '1'); nKeep++; });   // words (RIP, HELLO in text) stay readable on a colouring page
    const kept = o.noFill && nKeep ? s.innerHTML : ''; s.innerHTML = '';
    const hex = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((v) => (+v | 0).toString(16).padStart(2, '0')).join('') : c; };
    const base = o.size || 1, fills = o.noFill ? (kept ? `<g class="${id}" transform="translate(${-vb[0] * K} ${-vb[1] * K}) scale(${K})"><style>.${id} *{stroke:none!important;fill:none!important}.${id} [data-bpk]{fill:#1a1a1a!important}</style>${kept}</g>` : '') : `<g class="${id}" transform="translate(${-vb[0] * K} ${-vb[1] * K}) scale(${K})"><style>.${id} *{stroke:none!important}</style>${svg}</g>`;
    if (o.strokesOnly) return [...groups.values()].flatMap((g) => g.P.map((P) => ({ P, ink: hex(g.ink), sw: g.sw })));   // for the stroke-map editor
    const GG = [...groups.values()], OW = outerness(GG.flatMap((g) => g.P)); let off = 0; GG.forEach((g) => { g.ow = OW.slice(off, off + g.P.length); off += g.P.length; });
    // detail outlines (letters, buttons: shapes with no line of their own) get a fine, even detail pen with no overshoot; colouring pages cap heavy lines (a thick coloured stroke is not a black bar)
    let n = 0; const lines = GG.map((g) => { const fine = g.detail, sw = o.noFill ? Math.min(g.sw, 1.1) : g.sw;
      return render(g.P, fine ? 'tech' : typeOrSpec, { keepStart: !!g.own, outer: g.ow, ink: o.noFill ? o.ink || '#1a1a1a' : o.ink && /^#2|^#1|^#0|^#3/.test(hex(g.ink)) ? o.ink : hex(g.ink), size: fine ? base * 0.68 : base * Math.max(0.35, Math.min(2.2, sw / 0.9)), hold: fine ? 0.15 : o.hold == null ? 0.7 : o.hold, seed: (o.seed || 1) + n, gid: id + 'g' + n++ }); }).join('');
    return fills + lines;
  }
  // ---- LINES OVER COLOUR (2026-12-26): the outline of every coloured part becomes strokes, drawn back over the colour
  function colourOf(svg, fillCss) {   // a part’s colour; gradients → the mean of their stops (following href to shared stops)
    const hex = (c) => { const m = (String(c).match(/[\d.]+/g) || []).map(Number); return m.length >= 3 ? '#' + m.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') : null; };
    const h = hex(fillCss); if (h && !/url/.test(fillCss)) return h;
    const id = (String(fillCss).match(/url\("?#([^")]+)/) || [])[1]; let g = id && svg.querySelector('#' + CSS.escape(id)), guard = 0;
    while (g && !g.querySelector('stop') && guard++ < 5) { const r = (g.getAttribute('href') || g.getAttribute('xlink:href') || '').slice(1); g = r && svg.querySelector('#' + CSS.escape(r)); }
    const st = g ? [...g.querySelectorAll('stop')].map((x) => hex(getComputedStyle(x).stopColor)).filter(Boolean) : [];
    if (!st.length) return '#808080'; const m = [0, 0, 0]; st.forEach((c) => [1, 3, 5].forEach((i, k) => (m[k] += parseInt(c.slice(i, i + 2), 16) / st.length))); return '#' + m.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  }
  function outlinesOf(body, vb) {
    if (typeof document === 'undefined' || !document.body) return [];
    let s = document.getElementById('abdOutlineProbe'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'abdOutlineProbe'; s.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:400px;height:400px;visibility:hidden;pointer-events:none'); document.body.append(s); }
    s.setAttribute('viewBox', vb.join(' ')); s.innerHTML = body; const inv = s.getScreenCTM().inverse(), out = [];
    for (const el of s.querySelectorAll('path,circle,ellipse,rect,polygon,polyline')) { if (!el.getTotalLength || el.closest('defs,mask,clipPath,pattern')) continue; const cs = getComputedStyle(el);
      if (cs.display === 'none' || +cs.opacity < 0.5 || +cs.fillOpacity < 0.5 || cs.fill === 'none') continue; let L; try { L = el.getTotalLength(); } catch (e) { continue; } if (!(L > 8)) continue;
      const bb = el.getBBox(), M = inv.multiply(el.getScreenCTM()), sc = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)); if (bb.width * sc > vb[2] * 0.97 && bb.height * sc > vb[3] * 0.97) continue;
      const fill = colourOf(s, cs.fill), lum = parseInt(fill.slice(1, 3), 16) * 0.3 + parseInt(fill.slice(3, 5), 16) * 0.59 + parseInt(fill.slice(5, 7), 16) * 0.11; if ((lum > 246 && L * sc < 70) || L * sc < 20) continue;   // small white shines and specks
      out.push({ el, M, L, fill, len: L * sc }); }
    // limits for busy pictures (a plant with hundreds of leaves): the 300 longest outlines, at most ~20,000 points in all
    out.sort((x, y) => y.len - x.len); const keep = out.slice(0, 300), tot = keep.reduce((t, x) => t + x.len, 0), ds = Math.max(0.6, tot / 20000);
    const res = []; keep.forEach(({ el, M, fill, len }) => { const sc = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) || 1;
      shapePoly(el).forEach((Q) => { if (Q.length < 2) return; const T = Q.map(([qx, qy]) => [M.a * qx + M.c * qy + M.e, M.b * qx + M.d * qy + M.f]); res.push({ P: densify(T, ds), fill, L: len }); }); });
    s.innerHTML = ''; return res;
  }
  const dkHex = (h, k = 0.45) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const OVER = {
    ink: { l: 'Clip-art ink', tip: 'An even black line exactly on every edge (sticker, icon)' },
    brush: { l: 'Brush pen over', tip: 'A tapered ink line: thick in curves, thin at the ends (hand-inked cartoon)' },
    loose: { l: 'Loose colouring', tip: 'The colour slightly off the line, ink sitting into it (hand-coloured, printed comic)' },
    water: { l: 'Watercolour + pen', tip: 'Rich soft colour with a pooled, grainy edge and a fine sepia pen (sketchbook illustration)' },
    hold: { l: 'Colour-hold lines', tip: 'Each part outlined in a darker shade of its own colour, no black (soft modern illustration)' },
    marker: { l: 'Marker + pencil', tip: 'Streaky marker colour with graphite lines (concept sketch)' },
  };
  const OVER_DEFS = '<filter id="abdLoW" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="3" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.5" result="d"/><feGaussianBlur in="d" stdDeviation="1" result="b"/><feComposite in="d" in2="b" operator="arithmetic" k2="1.9" k3="-.9" result="e"/><feColorMatrix in="e" type="saturate" values="1.3" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.5 1.18" result="gm"/><feComposite in="s" in2="gm" operator="in"/></filter>'
    + '<filter id="abdLoM" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="saturate" values="1.25" result="c"/><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="6" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.55 1.32" result="s"/><feComposite in="c" in2="s" operator="in"/></filter>';
  // over(colour body, viewBox, style, { seed, size, corner }) → a new body: colour + lines
  function over(body, vb, style, o = {}) {
    if (!OVER[style]) return body; const parts = outlinesOf(body, vb);
    if (!parts.length) {   // line art (nothing filled to outline): brush its drawn lines instead, with the pen that matches the style
      const t = { ink: 'tech', brush: 'brushpen', loose: 'fountain', water: 'watercolour', hold: 'felt', marker: 'pencil' }[style], K = 200 / Math.max(vb[2], vb[3]);
      const b = brushPicture(body, t, { vb, seed: o.seed || 1, ink: style === 'water' ? '#3a2416' : style === 'marker' ? '#262626' : undefined, size: style === 'water' ? 1.5 : 1.25 });
      return b ? `<g transform="translate(${vb[0]} ${vb[1]}) scale(${1 / K})">${b}</g>` : body; }
    const seed = o.seed || 1, strokes = parts.flatMap((p) => splitCorners(p.P, o.corner || 62).map((P) => ({ P: orient(P), fill: p.fill }))), SP = strokes.map((x) => x.P), k = 'lo' + style + seed;
    const sz = (o.size || 1) * Math.max(0.4, Math.min(1, Math.sqrt(30 / Math.max(1, strokes.length))));   // busy pictures (many parts) get finer lines so the ink doesn’t bury them
    const cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, defs = `<defs>${OVER_DEFS}</defs>`, mul = (x) => `<g style="mix-blend-mode:multiply">${x}</g>`;
    if (style === 'ink') return body + SP.map((P) => `<path d="${polyD(P)}" fill="none" stroke="#1d1a17" stroke-width="${r2(2.4 * sz)}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
    if (style === 'brush') return body + render(SP, 'brushpen', { gid: k, size: 0.8 * sz, seed });
    if (style === 'loose') { const n = noise(seed + 77), dx = r2(2.6 + 0.8 * n(1)), dy = r2(-1.8 + 0.8 * n(5)); return `<g transform="translate(${r2(cx + dx)} ${r2(cy + dy)}) scale(.965) translate(${-cx} ${-cy})">${body}</g>` + mul(render(SP, 'brushpen', { gid: k, size: 0.8 * sz, seed })); }
    if (style === 'water') return defs + `<g filter="url(#abdLoW)">${body}</g>` + mul(render(SP, 'ballpoint', { gid: k, ink: '#3a2416', size: 0.9 * sz, seed }));
    if (style === 'hold') return body + strokes.map((x, i) => render([x.P], 'brushpen', { gid: k + 'h' + i, ink: dkHex(x.fill), size: 0.75 * sz, seed: seed + i })).join('');
    if (style === 'marker') return defs + `<g filter="url(#abdLoM)" style="mix-blend-mode:multiply">${body}</g>` + mul(render(SP, 'pencil', { gid: k, size: 1.55 * sz, seed, grey: '#262626' }));
    return body;
  }
  window.ABD_strokes = { DRAW, ownStrokes, toMap, simplify, flattenD, brushPicture, outlinesOf, over, OVER, noise, parse, separate, splitCorners, orient, walk, outline, render, polyD, TIPS, MEDIA, TYPES, BRUSHES };
})();

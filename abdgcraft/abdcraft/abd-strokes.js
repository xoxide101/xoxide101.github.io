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
    air: { l: 'Airbrush', tip: 'Soft spray: the mark fades out at its edges' },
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
    art_inktaper: { l: 'Brush stroke: ink taper', tip: 'Stroke-shape brush: one confident tapered ink stroke bent along each line', art: 'inktaper', medium: 'ink', b: 5 },
    art_engrave: { l: 'Brush stroke: engraver’s bundle', tip: 'Stroke-shape brush: five fine tapered parallel lines along each line, like an engraving', art: 'engrave', medium: 'ink', b: 7 },
    art_drybrush: { l: 'Brush stroke: dry brush', tip: 'Stroke-shape brush: solid at the start, splitting into ragged dry streaks', art: 'drybrush', medium: 'ink', b: 6.5 },
    art_gouge: { l: 'Brush stroke: lino gouge', tip: 'Stroke-shape brush: a linocut cut, chisel start, flicked end', art: 'gouge', medium: 'ink', b: 5 },
    art_hatch: { l: 'Brush stroke: hatch band', tip: 'Stroke-shape brush: short diagonal hatches side by side along the line', art: 'hatch', medium: 'ink', b: 7 },
    art_cross: { l: 'Brush stroke: cross-hatch band', tip: 'Stroke-shape brush: crossing hatch lines along the line', art: 'cross', medium: 'ink', b: 7 },
    art_stipple: { l: 'Brush stroke: stipple', tip: 'Stroke-shape brush: ink dots scattered along the line', art: 'stipple', medium: 'ink', b: 7 },
    art_chalk: { l: 'Brush stroke: chalk', tip: 'Stroke-shape brush: grainy broken chalk marks', art: 'chalk', medium: 'ink', b: 6 },
    art_splatter: { l: 'Brush stroke: ink with spatter', tip: 'Stroke-shape brush: a tapered stroke with drops flicked off the end', art: 'splatter', medium: 'ink', b: 6 },
    art_feather: { l: 'Brush stroke: feather', tip: 'Stroke-shape brush: a quill line with barbs', art: 'feather', medium: 'ink', b: 8 },
    art_twist: { l: 'Brush stroke: rope twist', tip: 'Stroke-shape brush: a twisted cord', art: 'twist', medium: 'ink', b: 6 },
    art_scallop: { l: 'Brush stroke: scallops', tip: 'Stroke-shape brush: a row of half-round scallops', art: 'scallop', medium: 'ink', b: 5 },
    art_fixed1: { l: 'Brush stroke: fixed line', tip: 'Stroke-shape brush: one even round-ended line', art: 'fixed1', medium: 'ink', b: 6 },
    art_fixed2: { l: 'Brush stroke: fixed double', tip: 'Stroke-shape brush: two even lines, thick and thin', art: 'fixed2', medium: 'ink', b: 8 },
    art_fixed3: { l: 'Brush stroke: fixed triple', tip: 'Stroke-shape brush: three even lines, thin–thick–thin', art: 'fixed3', medium: 'ink', b: 9 },
    art_fixed4: { l: 'Brush stroke: fixed four', tip: 'Stroke-shape brush: four even lines of mixed weights', art: 'fixed4', medium: 'ink', b: 10 },
    art_fixed5: { l: 'Brush stroke: fixed five', tip: 'Stroke-shape brush: five fine even lines', art: 'fixed5', medium: 'ink', b: 10 },
    art_gpen: { l: 'Brush stroke: G-pen', tip: 'Stroke-shape brush: manga G-pen, early swell, needle lift', art: 'gpen', medium: 'ink', b: 5 },
    art_mapping: { l: 'Brush stroke: mapping pen', tip: 'Stroke-shape brush: thin crisp mapping pen', art: 'mapping', medium: 'ink', b: 5 },
    art_softink: { l: 'Brush stroke: soft ink', tip: 'Stroke-shape brush: full soft swell', art: 'softink', medium: 'ink', b: 5 },
    art_texink: { l: 'Brush stroke: textured ink', tip: 'Stroke-shape brush: ink with a ragged dry edge', art: 'texink', medium: 'ink', b: 6 },
    art_sketchline: { l: 'Brush stroke: sketch line', tip: 'Stroke-shape brush: light overlapping searching lines', art: 'sketchline', medium: 'graphite', b: 6 },
    art_broad: { l: 'Brush stroke: broad marker', tip: 'Stroke-shape brush: flat chisel marker with blunt angled ends', art: 'broad', medium: 'felt', b: 9 },
    art_shader: { l: 'Brush stroke: marker shader', tip: 'Stroke-shape brush: overlapping marker passes building shade', art: 'shader', medium: 'ink', b: 10 },
    art_roundmarker: { l: 'Brush stroke: round marker', tip: 'Stroke-shape brush: bold round marker with soaked ends', art: 'roundmarker', medium: 'ink', b: 5 },
    art_watercolour: { l: 'Brush stroke: watercolour', tip: 'Stroke-shape brush: a soft swell in watercolour, pooled edge', art: 'softink', medium: 'water', b: 9 },
    art_gouache: { l: 'Brush stroke: dry gouache', tip: 'Stroke-shape brush: dry brush streaks in opaque grainy paint', art: 'drybrush', medium: 'charcoal', b: 9 },
    art_airbrush: { l: 'Brush stroke: airbrush', tip: 'Stroke-shape brush: a soft sprayed band that fades at its edges', art: 'softink', medium: 'air', b: 8 },
    art_leafy: { l: 'Brush stroke: leafy vine', tip: 'Stroke-shape brush: leaves alternating along a stem', art: 'leafy', medium: 'ink', b: 16 },
    art_fern: { l: 'Brush stroke: fern', tip: 'Stroke-shape brush: paired fern leaflets', art: 'fern', medium: 'ink', b: 16 },
    art_eucalyptus: { l: 'Brush stroke: eucalyptus', tip: 'Stroke-shape brush: round coin leaves on stalks', art: 'eucalyptus', medium: 'ink', b: 15 },
    art_ivy: { l: 'Brush stroke: ivy', tip: 'Stroke-shape brush: three-lobed ivy leaves', art: 'ivy', medium: 'ink', b: 17 },
    art_grass: { l: 'Brush stroke: grass', tip: 'Stroke-shape brush: blades of grass springing from the line', art: 'grass', medium: 'ink', b: 14 },
    art_grunge: { l: 'Brush stroke: grunge', tip: 'Stroke-shape brush: rough ink blots and specks', art: 'grunge', medium: 'ink', b: 11 },
    art_halftone: { l: 'Brush stroke: halftone', tip: 'Stroke-shape brush: comic halftone dots', art: 'halftone', medium: 'ink', b: 12 },
    charcoal: { l: 'Charcoal stick', tip: 'Charcoal on its side at 20°: broken and grainy', tipK: 'chisel', medium: 'charcoal', angle: 20, taper: 0.3, speedFx: 0, wobble: 0.35, size: 1.1 },
  };
  // ---- STROKE-SHAPE BRUSHES (2026-12-26, the user: “a brush should be a brush stroke shape”): like Illustrator art / pattern
  // brushes and Corel artistic media. A brush is a set of closed vector shapes in a unit space (u 0→1 along, v −½…½ across);
  // each stroke bends it along itself: u → arc length, v → across the stroke's normal × the width. 'stretch' fits one shape to
  // the whole stroke; 'repeat' tiles it (tile length = width × aspect). Each stroke gets its own seed: no two alike.
  const rng = (sd) => { let x = (sd * 9301 + 49297) % 233280 || 7; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };
  const lens = (u, a = 0.5, p = 1) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), p) * a;   // a swell: 0 at the ends, a at the middle
  const band = (f0, f1, n = 48) => { const top = [], bot = []; for (let k = 0; k <= n; k++) { const u = k / n; top.push([u, f0(u)]); bot.push([u, f1(u)]); } return top.concat(bot.reverse()); };
  const blob = (cu, cv, ru, rv, n = 10) => Array.from({ length: n }, (_, k) => [cu + Math.cos(k / n * 6.283) * ru, cv + Math.sin(k / n * 6.283) * rv]);
  // rounded ends in unit space: e = how far the cap reaches along (fraction of the stroke), from the stroke's length/width ratio
  const cap = (u, e) => { const a = Math.min(1, u / e, (1 - u) / e); return a >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - a) * (1 - a))); };
  const lines = (spec, ar, rag = 0, R = null) => spec.map(([v, w, a = 0, b = 1, op]) => { const e = Math.max(0.004, (w * 1.1) / Math.max(1, ar)) ; const P = band((u) => v - w * cap((u - a) / (b - a), e / (b - a)) * (1 + rag * (R ? R() - 0.5 : 0)), (u) => v + w * cap((u - a) / (b - a), e / (b - a)), 90).map(([u, vv]) => [a + u * (b - a), vv]); if (op) P.op = op; return P; });
  const leafP = (cu, cv, len, wid, ang, n = 10) => { const c = Math.cos(ang), s2 = Math.sin(ang), P = []; for (let k = 0; k <= n; k++) { const t = k / n; P.push([t, Math.sin(Math.PI * t) * wid * (1 - 0.35 * t)]); } for (let k = n; k >= 0; k--) { const t = k / n; P.push([t, -Math.sin(Math.PI * t) * wid * (1 - 0.35 * t)]); } return P.map(([a, b]) => [cu + (a * c - b * s2) * len, cv + (a * s2 + b * c) * len]); };
  const ARTS = {
    inktaper: { l: 'Ink taper', tip: 'One confident ink stroke: hair-thin start, a swell, a long lift', mode: 'stretch', make: (R) => { const sk = 0.35 + R() * 0.2; return [band((u) => -lens(Math.pow(u, sk / 0.45), 0.5, 0.8), (u) => lens(Math.pow(u, sk / 0.45), 0.42, 0.9))]; } },
    engrave: { l: 'Engraver’s bundle', tip: 'Five fine parallel lines that taper at both ends, each a little shorter or longer: the engraved hatch', mode: 'stretch', make: (R) => [0, 1, 2, 3, 4].map((k) => { const v = -0.4 + k * 0.2, a = R() * 0.12, b = 1 - R() * 0.14, w = 0.045 + R() * 0.02;
        return band((u) => v - lens((u - a) / (b - a), w, 0.7), (u) => v + lens((u - a) / (b - a), w, 0.7)).map(([u, vv]) => [a + u * (b - a), vv]); }) },
    drybrush: { l: 'Dry brush', tip: 'A loaded brush running dry: solid at the start, splitting into ragged streaks', mode: 'stretch', make: (R) => { const out = [], N = 7; for (let k = 0; k < N; k++) { const v = -0.42 + k * 0.84 / (N - 1), end = 0.55 + R() * 0.45, w = 0.075 + R() * 0.03;
        out.push(band((u) => v - w * Math.min(1, u * 18) * (u > end ? 0 : 1) * (0.7 + 0.3 * Math.sin(u * 40 + k)), (u) => v + w * Math.min(1, u * 18) * (u > end ? 0 : 1) * (0.7 + 0.3 * Math.cos(u * 33 + k)), 80)); } return out; } },
    gouge: { l: 'Lino gouge', tip: 'A linocut cut: a sharp chisel start, a straight body, a flicked-out end', mode: 'stretch', make: () => [band((u) => -0.45 * Math.min(1, u * 9) * Math.pow(1 - u, 0.35), (u) => 0.45 * Math.min(1, u * 5) * Math.pow(1 - u, 0.6))] },
    hatch: { l: 'Hatch band', tip: 'Short diagonal hatch strokes side by side along the line', mode: 'repeat', aspect: 0.5, make: (R) => [band((u) => -0.03 + (u - 0.5) * 0.9, (u) => 0.03 + (u - 0.5) * 0.9, 6).map(([u, v]) => [0.5 + (v - (u - 0.5) * 0.9) * 0 + (u - 0.5) * 0.35, v])].map((P) => { const a = 0.55 + R() * 0.1; return [[0.5 - 0.06, -0.48], [0.5 + 0.02, -0.48], [0.5 + 0.06 * a + 0.12, 0.48], [0.5 + 0.12 - 0.06, 0.48]]; }) },
    cross: { l: 'Cross-hatch band', tip: 'Crossing hatch lines along the line, like an engraving brush', mode: 'repeat', aspect: 0.6, make: () => [[[0.12, -0.48], [0.22, -0.48], [0.88, 0.48], [0.78, 0.48]], [[0.78, -0.48], [0.88, -0.48], [0.22, 0.48], [0.12, 0.48]]] },
    stipple: { l: 'Stipple band', tip: 'Ink dots scattered along the line, thicker in the middle', mode: 'repeat', aspect: 1.2, make: (R) => Array.from({ length: 9 }, () => { const v = (R() - 0.5) * 0.9 * Math.sqrt(R()), r = 0.035 + R() * 0.04; return blob(R(), v, r, r * 1.1, 8); }) },
    chalk: { l: 'Chalk', tip: 'Grainy chalk: many short broken marks filling the line', mode: 'repeat', aspect: 1.5, make: (R) => Array.from({ length: 14 }, () => { const u = R(), v = (R() - 0.5) * 0.85, l = 0.08 + R() * 0.12, w = 0.03 + R() * 0.04; return [[u, v - w], [u + l, v - w * 0.6], [u + l, v + w * 0.5], [u, v + w]]; }) },
    splatter: { l: 'Ink with spatter', tip: 'A tapered ink stroke with drops flicked off its end', mode: 'stretch', make: (R) => [band((u) => -lens(Math.pow(u, 0.8), 0.45, 0.8), (u) => lens(Math.pow(u, 0.8), 0.45, 0.9))].concat(Array.from({ length: 6 }, () => { const u = 0.75 + R() * 0.3, r = 0.04 + R() * 0.06; return blob(u, (R() - 0.5) * 1.3, r * 0.5, r, 8); })) },
    feather: { l: 'Feather', tip: 'A quill line with barbs combed off both sides', mode: 'repeat', aspect: 0.35, make: () => [[[0, -0.03], [1, -0.03], [1, 0.03], [0, 0.03]], [[0.3, -0.02], [0.75, -0.48], [0.82, -0.45], [0.42, 0]], [[0.3, 0.02], [0.75, 0.48], [0.82, 0.45], [0.42, 0]]] },
    twist: { l: 'Rope twist', tip: 'A twisted cord along the line', mode: 'repeat', aspect: 0.8, make: () => [band((u) => -0.5 + u * 0.9 - 0.12, (u) => -0.5 + u * 0.9 + 0.12, 10).map(([u, v]) => [u, Math.max(-0.5, Math.min(0.5, v))]), [[0, -0.5], [1, -0.5], [1, -0.42], [0, -0.42]], [[0, 0.42], [1, 0.42], [1, 0.5], [0, 0.5]]] },
    // ---- "Fixed" ribbons: even round-ended lines, one to five side by side (widths given across the brush, −½…½)
    fixed1: { l: 'Fixed line', tip: 'One even line with round ends, the same width all the way', mode: 'stretch', make: (R, k, ar) => lines([[0, 0.3]], ar) },
    fixed2: { l: 'Fixed double', tip: 'Two even lines, a thick and a thin', mode: 'stretch', make: (R, k, ar) => lines([[-0.2, 0.22], [0.33, 0.1]], ar) },
    fixed3: { l: 'Fixed triple', tip: 'Three even lines: thin, thick, thin', mode: 'stretch', make: (R, k, ar) => lines([[-0.36, 0.07], [0, 0.2], [0.36, 0.07]], ar) },
    fixed4: { l: 'Fixed four', tip: 'Four even lines of mixed weights', mode: 'stretch', make: (R, k, ar) => lines([[-0.39, 0.09], [-0.12, 0.13], [0.15, 0.06], [0.38, 0.11]], ar) },
    fixed5: { l: 'Fixed five', tip: 'Five fine even lines side by side, like a music stave', mode: 'stretch', make: (R, k, ar) => lines([-0.4, -0.2, 0, 0.2, 0.4].map((v) => [v, 0.055]), ar) },
    // ---- inking pens: one tapered mark, differing in where it swells and how sharp it ends
    gpen: { l: 'G-pen', tip: 'Manga G-pen: sharp start, a strong swell early, a long needle-thin lift', mode: 'stretch', make: () => [band((u) => -lens(Math.pow(u, 0.6), 0.5, 1.2), (u) => lens(Math.pow(u, 0.6), 0.5, 1.4))] },
    mapping: { l: 'Mapping pen', tip: 'Fine mapping pen: thin, crisp, pointed both ends', mode: 'stretch', make: () => [band((u) => -lens(u, 0.22, 1.1), (u) => lens(u, 0.22, 1.1))] },
    softink: { l: 'Soft ink', tip: 'A full soft swell in the middle, gentle ends', mode: 'stretch', make: () => [band((u) => -lens(u, 0.5, 0.6), (u) => lens(u, 0.5, 0.6))] },
    texink: { l: 'Textured ink', tip: 'Ink with a ragged, dry edge', mode: 'stretch', make: (R) => { const a = Array.from({ length: 97 }, () => R()), b = Array.from({ length: 97 }, () => R()); return [band((u) => -lens(u, 0.45, 0.8) * (0.7 + 0.3 * a[Math.round(u * 96)]), (u) => lens(u, 0.45, 0.8) * (0.7 + 0.3 * b[Math.round(u * 96)]), 96)]; } },
    sketchline: { l: 'Sketch line', tip: 'A few light, overlapping searching lines instead of one', mode: 'stretch', make: (R) => Array.from({ length: 5 }, (_, i) => { const v = (R() - 0.5) * 0.5, a = R() * 0.18, b = 1 - R() * 0.18, w = 0.04 + R() * 0.03, P = band((u) => v + (u - 0.5) * (R() - 0.5) * 0 - lens((u - a) / (b - a), w, 0.6), (u) => v + lens((u - a) / (b - a), w, 0.6), 40).map(([u, vv]) => [a + u * (b - a), vv]); P.op = 0.55; return P; }) },
    // ---- markers: flat body, blunt angled ends; the shader builds darker passes on top
    broad: { l: 'Broad marker', tip: 'A broad chisel marker: flat, angled blunt ends, a darker edge where it overlaps', mode: 'stretch', make: (R, k, ar) => { const e = 0.6 / Math.max(1, ar), body = [[e, -0.45], [1, -0.45], [1 - e, 0.45], [0, 0.45]]; body.op = 0.7; const edge = band((u) => 0.3 - 0.0, () => 0.45, 4).map(([u, v]) => [u * (1 - e), v]); edge.op = 0.35; return [body, edge]; } },
    shader: { l: 'Marker shader', tip: 'Overlapping marker passes, each a little darker: built-up shading', mode: 'stretch', make: (R, k, ar) => [0, 1, 2].map((i) => { const a = i * 0.12, b = 1 - i * 0.05, e = 0.5 / Math.max(1, ar), v0 = -0.45 + i * 0.1, v1 = 0.45 - i * 0.05, P = [[a + e, v0], [b, v0], [b - e, v1], [a, v1]]; P.op = 0.4; return P; }) },
    roundmarker: { l: 'Round marker', tip: 'A bold round marker: even, with soaked round ends', mode: 'stretch', make: (R, k, ar) => { const L1 = lines([[0, 0.42]], ar), L2 = lines([[0, 0.42, 0, 0.004 + 1.2 / Math.max(2, ar)], [0, 0.42, 1 - 1.2 / Math.max(2, ar), 1]], ar); L1[0].op = 0.8; L2.forEach((P) => (P.op = 0.4)); return L1.concat(L2); } },
    // ---- foliage brushes: leaves repeated along a stem (alternating sides by the tile number)
    leafy: { l: 'Leafy vine', tip: 'A thin stem with leaves alternating left and right', mode: 'repeat', aspect: 1.1, make: (R, k) => { const sd = k % 2 ? 1 : -1, a = sd * (0.75 + R() * 0.3); return [[[0, -0.025], [1, -0.025], [1, 0.025], [0, 0.025]], leafP(0.35, 0, 0.62, 0.22, a)]; } },
    fern: { l: 'Fern', tip: 'Paired fern leaflets combed forward along the rib', mode: 'repeat', aspect: 0.32, make: () => [[[0, -0.03], [1, -0.03], [1, 0.03], [0, 0.03]], leafP(0.2, 0, 0.5, 0.18, -1.05, 6), leafP(0.2, 0, 0.5, 0.18, 1.05, 6)] },
    eucalyptus: { l: 'Eucalyptus', tip: 'Round coin leaves on short stalks, alternating', mode: 'repeat', aspect: 1, make: (R, k) => { const sd = k % 2 ? 1 : -1, rr = 0.2 + R() * 0.06; return [[[0, -0.02], [1, -0.02], [1, 0.02], [0, 0.02]], [[0.48, 0], [0.52, 0], [0.52, sd * 0.2], [0.48, sd * 0.2]], blob(0.5, sd * (0.2 + rr), rr, rr * 0.95, 14)]; } },
    ivy: { l: 'Ivy', tip: 'Three-lobed ivy leaves along a trailing stem', mode: 'repeat', aspect: 1.2, make: (R, k) => { const sd = k % 2 ? 1 : -1, cu = 0.5, cv = sd * 0.22; return [[[0, -0.025], [1, -0.025], [1, 0.025], [0, 0.025]], leafP(cu, cv, 0.3, 0.32, sd * 1.57), leafP(cu, cv, 0.24, 0.3, sd * 1.57 - 0.9), leafP(cu, cv, 0.24, 0.3, sd * 1.57 + 0.9)]; } },
    grass: { l: 'Grass', tip: 'Blades of grass springing up from the line', mode: 'repeat', aspect: 0.6, make: (R) => Array.from({ length: 4 }, () => { const u = R(), h = 0.5 + R() * 0.5, lean = (R() - 0.5) * 0.5, w = 0.04 + R() * 0.03; return [[u - w, 0.5], [u + w, 0.5], [u + lean + 0.005, 0.5 - h], [u + lean - 0.005, 0.5 - h]]; }) },
    // ---- effects
    grunge: { l: 'Grunge', tip: 'Rough ink blots and specks', mode: 'repeat', aspect: 1.3, make: (R) => Array.from({ length: 7 }, () => { const r0 = 0.02 + Math.pow(R(), 2) * 0.16; return Array.from({ length: 9 }, (_, j) => { const a = j / 9 * 6.283, rr = r0 * (0.6 + R() * 0.7); return [0.5 + (R() - 0.5) * 0.9 + Math.cos(a) * rr, (R() - 0.5) * 0.8 * 0.3 + (R() - 0.5) * 0.6 + Math.sin(a) * rr]; }); }) },
    halftone: { l: 'Halftone', tip: 'Comic halftone dots, biggest in the middle of the band', mode: 'repeat', aspect: 0.5, make: (R, k) => [-0.38, -0.19, 0, 0.19, 0.38].map((v, i) => { const r0 = 0.11 * (1 - Math.abs(v) * 1.6) + 0.015; return blob(0.5 + (k % 2 ? 0 : 0), v, r0, r0, 10); }) },
    scallop: { l: 'Scallops', tip: 'A row of half-round scallops: a decorative trim', mode: 'repeat', aspect: 1, make: () => [band((u) => 0.5 - Math.sin(Math.PI * u) * 0.95, () => 0.5, 20)] },
  };
  function artStroke(W, i, sp) {
    const PR = (PRESSURE[sp.pressure] || PRESSURE.shape).f, A = ARTS[sp.art] || ARTS.inktaper, wid = (sp.b || 6) * (sp.size || 1), L = W.L, S = W.S, R = rng((sp.seed || 1) * 31 + i * 17 + 5), wob = noise((sp.seed || 1) + i * 9);
    const at = (s) => { const f = Math.max(0, Math.min(S.length - 1, s / L * (S.length - 1))), j = Math.floor(f), t = f - j, a = S[j], b = S[Math.min(S.length - 1, j + 1)]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: a.a + ((((b.a - a.a) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t }; };
    // flat nib (sp.nib = angle in degrees, sp.nibK 0…1 how strong): the mark is widest when the line runs across the nib, thin along it (calligraphy, a slanted pencil)
    const nb = sp.nib == null ? null : sp.nib * Math.PI / 180, nk = sp.nibK == null ? 0.75 : sp.nibK, nibF = (a) => (nb == null ? 1 : (1 - nk) + nk * Math.max(0.12, Math.abs(Math.sin(sp.nibFollow ? nb : a - nb))));   // nibFollow: the nib turns with the line (angle from the line: even width)
    const map = (P, u0, ul) => 'M' + P.map(([u, v]) => { const U = u0 + u * ul, q = at(U * L), w = wid * PR(U) * nibF(q.a) * (1 + 0.08 * wob(q.x * 0.05 + q.y * 0.05)); return r2(q.x - Math.sin(q.a) * v * w) + ',' + r2(q.y + Math.cos(q.a) * v * w); }).join('L') + 'Z';
    const parts = (list) => { const by = {}; list.forEach(([P, d]) => { const o = P.op || 1; (by[o] = by[o] || []).push(d); }); return Object.keys(by).sort((a, b) => a - b).map((o) => ({ d: by[o].join(''), op: +o })); };
    const dens = (P, per) => { const Q = P.flatMap((p, k) => { const q = P[(k + 1) % P.length], m = Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) * per)); return Array.from({ length: m }, (_, z) => [p[0] + (q[0] - p[0]) * z / m, p[1] + (q[1] - p[1]) * z / m]); }); Q.op = P.op; return Q; };
    if (A.mode !== 'repeat') return parts(A.make(R, 0, L / wid).map((P) => { const Q = dens(P, Math.max(40, L / 1.5)); return [Q, map(Q, 0, 1)]; }));
    const tl = wid * (A.aspect || 1), n = Math.max(1, Math.round(L / tl)), ul = 1 / n, fill = (P) => P.flatMap((p, k) => { const q = P[(k + 1) % P.length], m = Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) * 12)); return Array.from({ length: m }, (_, z) => [p[0] + (q[0] - p[0]) * z / m, p[1] + (q[1] - p[1]) * z / m]); });
    const all = []; for (let k = 0; k < n; k++) A.make(R, k, 1).forEach((P) => { const Q = fill(P); Q.op = P.op; all.push([Q, map(Q, k * ul, ul)]); }); return parts(all);
  }
  // ---- BRUSH PARTS (2026-12-26, the user): shape, texture, pressure & size, technique, medium / ink, deposition are separate;
  // a named brush (TYPES) is only a preset that fills some of them. spec keys: art|tipK (shape), texture, pressure, size, technique, medium, deposit.
  const PRESSURE = {   // width along the stroke, U = 0 start … 1 end
    shape: { l: 'As the shape draws it', f: () => 1 }, even: { l: 'Even', f: () => 1 },
    taper: { l: 'Taper both ends', f: (U) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, U))), 0.45) },
    press: { l: 'Press then lift', f: (U) => Math.min(1, U * 8) * (1 - 0.75 * U) + 0.1 },
    lift: { l: 'Light then press', f: (U) => 0.3 + 0.7 * Math.pow(U, 0.7) },
    swell: { l: 'Swell in the middle', f: (U) => 0.45 + 0.55 * Math.sin(Math.PI * U) },
    pulse: { l: 'Pulsing hand', f: (U) => 0.72 + 0.28 * Math.sin(U * 22) },
  };
  const TEXTURE = {   // grain inside the mark (a mask made of noise; same seed → same grain)
    none: { l: 'None (solid)' }, paper: { l: 'Paper grain', bf: '0.9', k: 1.6, o: 1 }, dry: { l: 'Dry streaks', bf: '0.04 0.9', k: 2.2, o: 2 },
    speckle: { l: 'Speckle', bf: '1.8', k: 3, o: 1 }, canvas: { l: 'Canvas weave', bf: '0.35 0.35', k: 1.4, o: 2 }, chalky: { l: 'Chalky', bf: '0.6', k: 2.6, o: 3 },
  };
  const TECHNIQUE = {   // how the hand moves along each line
    single: { l: 'One clean pass' }, passes: { l: 'Two passes' }, sketchy: { l: 'Sketchy (searching passes)' }, scribble: { l: 'Scribble along the line' },
    broken: { l: 'Broken (lifts now and then)' }, hatch: { l: 'Hatch across the line' },
  };
  const DEPOSIT = {   // how the material lands on the paper
    solid: { l: 'Solid, covers' }, glaze: { l: 'Glaze (see-through, builds darker)' }, pooled: { l: 'Pooled edge (dries darker at the rim)' },
    dryskip: { l: 'Dry skip (misses the paper’s low spots)' }, spray: { l: 'Spray (soft, fades at the edges)' },
  };
  function techniqueOf(P, t, R) {   // one polyline → the lines the hand actually makes
    if (!t || t === 'single' || P.length < 2) return [P];
    const L = polyLen(P), W = walk(P, 1).S, off = (q, d) => [q.x - Math.sin(q.a) * d, q.y + Math.cos(q.a) * d];
    if (t === 'passes') return [P, W.map((q, i) => off(q, 0.6 * Math.sin(i / 9 + 1)))];
    if (t === 'sketchy') return [0, 1, 2].map((k) => { const a = Math.floor(W.length * R() * 0.12), b = W.length - Math.floor(W.length * R() * 0.12), j = (R() - 0.5) * 1.6; return W.slice(a, b).map((q, i) => off(q, j + 0.5 * Math.sin(i / 13 + k * 2))); }).filter((Q) => Q.length > 1);
    if (t === 'scribble') { const amp = 2.2; return [W.map((q, i) => off(q, amp * Math.sin(i * 0.9)))]; }
    if (t === 'broken') { const out = []; let cur = []; W.forEach((q) => { cur.push([q.x, q.y]); if (cur.length > 8 && R() < 0.035) { out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out; }
    if (t === 'hatch') { const out = []; for (let i = 0; i < W.length; i += 7) { const q = W[i], h = 3.4 + R() * 1.6; out.push([off(q, -h), off(q, h)].map((p, k) => [p[0] + Math.cos(q.a) * (k ? 1.2 : -1.2), p[1] + Math.sin(q.a) * (k ? 1.2 : -1.2)])); } return out; }
    return [P];
  }
  const textureDefs = (gid, tex, seed) => { const T = TEXTURE[tex]; if (!T || !T.bf) return ''; return `<filter id="${gid}t" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="${T.bf}" numOctaves="${T.o}" seed="${(seed % 60) + 9}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${-T.k} ${r2(T.k * 0.62 + 0.3)}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>`; };
  function depositWrap(svg, dep, gid, ink) {
    if (!dep || dep === 'solid') return svg;
    if (dep === 'glaze') return `<g opacity=".6" style="mix-blend-mode:multiply">${svg}</g>`;
    if (dep === 'pooled') return `<g opacity=".55">${svg}</g><g fill="none" stroke="${ink}" stroke-width=".7" opacity=".7">${svg.replace(/fill="[^"]*"/g, 'fill="none"')}</g>`;
    if (dep === 'dryskip') return `<g filter="url(#${gid}k)">${svg}</g>`;
    if (dep === 'spray') return `<g filter="url(#${gid}b)" opacity=".85">${svg}</g>`;
    return svg;
  }
  // STAMP brushes (Procreate-style: a tip picture stamped along the stroke; here the tip is a traced VECTOR shape, sp.tipD in −½…½):
  // sp.stamp = { spacing (× dab size), jitter (across), scatter (size jitter), rot 'follow'|'fixed', angle, roundness, opacity }
  // colour per stamp: sp.palette (2+ colours: along the line, or at random with sp.paletteMode 'random'), or Procreate's colour jitter (sp.colour: hue, sat, light, dark, strokeHue 0…1) around the ink
  const hex2hsl = (h) => { const n = parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    const s2 = dd ? dd / (1 - Math.abs(2 * l - 1)) : 0, hh = !dd ? 0 : mx === r ? ((g - b) / dd + 6) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return [hh * 60, s2, l]; };
  const hsl2hex = (h, s2, l) => { h = ((h % 360) + 360) % 360; s2 = Math.max(0, Math.min(1, s2)); l = Math.max(0, Math.min(1, l)); const c = (1 - Math.abs(2 * l - 1)) * s2, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r, g, b].map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''); };
  const mixHex = (a, b, t) => { const A2 = parseInt(a.slice(1), 16), B2 = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map((sh) => Math.round(((A2 >> sh) & 255) * (1 - t) + ((B2 >> sh) & 255) * t).toString(16).padStart(2, '0')).join(''); };
  function stampColour(sp, f, R, strokeShift) {
    const pal = sp.palette; if (pal && pal.length > 1) { if (sp.paletteMode === 'random') return pal[Math.floor(R() * pal.length) % pal.length]; const t = f * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(t)); return mixHex(pal[i], pal[i + 1], t - i); }
    const cj = sp.colour; if (!cj) return null; let [h, s2, l] = hex2hsl(sp.ink || '#2a1d14');
    if (s2 < 0.08 && (cj.hue > 0.01 || cj.strokeHue > 0.01)) { s2 = 0.55; l = Math.max(0.3, Math.min(0.6, l)); }   // a grey/black ink has no hue to shift: give the jitter a colour to work on
    h += (strokeShift + (R() - 0.5) * 2 * (cj.hue || 0)) * 180; s2 += (R() - 0.5) * 2 * (cj.sat || 0) * 0.6; l += R() * (cj.light || 0) * 0.4 - R() * (cj.dark || 0) * 0.4; return hsl2hex(h, s2, l); }
  function stampMarks(strokes, sp, gid) { const st = sp.stamp, PR = (PRESSURE[sp.pressure] || PRESSURE.even).f, base = 6 * (sp.size || 1), R = rng((sp.seed || 1) * 13 + 7); let out = '';
    const RC = rng((sp.seed || 1) * 29 + 3), coloured = (sp.palette && sp.palette.length > 1) || sp.colour; let strokeShift = 0, k = 0;
    const nT = 1 + ((sp.tips && sp.tips.length) || 0), step = sp.step || '';   // step: '' one stamp, 'flip' mirror every other, 'turn' every other turned round, 'cycle' through sp.tips
    strokes.forEach((P) => { const W0 = walk(P, 0.5), S = W0.S, L = W0.L; if (!(L > 0)) return; let s0 = 0; if (sp.colour) strokeShift = (RC() - 0.5) * 2 * (sp.colour.strokeHue || 0);
      while (s0 <= L) { const f = s0 / L, q = S[Math.min(S.length - 1, Math.round(f * (S.length - 1)))], w = Math.max(0.3, base * PR(f) * (1 + (st.scatter || 0) * (R() - 0.5)));
        const j = (st.jitter || 0) * w * (R() - 0.5) * 2, x = q.x - Math.sin(q.a) * j, y = q.y + Math.cos(q.a) * j, a = (st.rot === 'follow' ? q.a * 180 / Math.PI : 0) + (st.angle || 0);
        const fc = coloured ? stampColour(sp, f, RC, strokeShift) : null;
        const odd = k % 2 === 1, ref = step === 'cycle' && nT > 1 && k % nT ? `${gid}tip${k % nT}` : `${gid}tip`, a2 = a + (step === 'turn' && odd ? 180 : 0), fx = step === 'flip' && odd ? -1 : 1; k++;
        out += `<use href="#${ref}"${fc ? ` fill="${fc}"` : ''} transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(a2)}) scale(${r2(w * fx)} ${r2(w * (st.roundness || 1))})"/>`;
        s0 += Math.max(0.35, w * (st.spacing || 0.1)); } });
    return `<g fill="${sp.ink || '#2a1d14'}"${(st.opacity || 1) < 1 ? ` opacity="${r2(st.opacity)}"` : ''}>${out}</g>`; }
  // one stroke → outline path(s) by tip and stroke; spec: { tipK, angle (°), follow (tip turns with the stroke), taper 0..1, speedFx −1..1, wobble 0..1, size }
  function shapeStroke(W, i, sp) {
    if (sp.art) return artStroke(W, i, sp);
    const T = TIPS[sp.tipK] || TIPS.round, ang = ((sp.angle == null ? 40 : sp.angle) * Math.PI) / 180, n = noise(sp.seed + i * 7 + 3), nw = noise(sp.seed + i * 11 + 5);
    const hd = Math.max(0, Math.min(1, sp.hold || 0)), tp = (sp.taper == null ? 0.4 : sp.taper) * (1 - 0.45 * hd), a = 1.5 + tp * 10, r = 2.5 + tp * 22, base = T.b * (sp.size || 1), fl = 0.38 * hd;
    const press = (q) => (fl + (1 - fl) * env(q, W.L, a, r)) * (0.82 + 0.18 * n(q.s / 16));   // hold: ends keep some weight, tapers shorter
    const PRf = (PRESSURE[sp.pressure] || PRESSURE.shape).f, width = (q) => { let p = press(q) * PRf(q.s / (W.L || 1)); if (T.flex) p = Math.pow(p, 1.6); const sf = sp.speedFx || 0; return base * T.w(q, sp.follow ? q.a + ang : ang) * p * (1 + sf * (0.55 - 0.75 * speed(q))); };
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
    if (m === 'air') return `<g filter="url(#${gid}b)" opacity=".8">${parts.map((p) => `<path d="${p.d}" fill="${ink}" opacity="${r2(0.85 * p.op)}"/>`).join('')}</g>`;
    if (m === 'charcoal') return `<g filter="url(#${gid}c)">${parts.map((p) => `<path d="${p.d}" fill="${ink}" opacity="${r2(0.9 * p.op)}"/>`).join('')}</g>`;
    return parts.map((p) => `<path d="${p.d}" fill="${ink}"${p.op < 1 ? ` opacity="${p.op}"` : ''}/>`).join('');
  }
  const mediaDefs = (gid, seed) => `<defs><filter id="${gid}g"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="${(seed % 50) + 1}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.3" result="g"/><feComposite in="SourceGraphic" in2="g" operator="in"/></filter>`
    + `<filter id="${gid}w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="3" seed="${(seed % 50) + 3}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="1.6"/><feGaussianBlur stdDeviation=".45"/></filter>`
    + `<filter id="${gid}b" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>`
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
    const RT = rng(seed * 7 + 3); if (sp.technique && sp.technique !== 'single') strokes = strokes.flatMap((P) => techniqueOf(P, sp.technique, RT));
    const defs = mediaDefs(gid, seed) + (sp.texture && sp.texture !== 'none' ? `<defs>${textureDefs(gid, sp.texture, seed)}</defs>` : '') + (sp.deposit === 'dryskip' ? `<defs>${textureDefs(gid + 'x', 'dry', seed).replace(gid + 'xt', gid + 'k')}</defs>` : '');
    // tip tones (sp.tipL = light, mid, solid outlines): stacked as layers, light ones faint, so a stamp keeps its shading; no fill on the paths, so each stamp's colour comes through
    const tipDef = sp.tipL && sp.tipL.length === 3 ? `<g id="${gid}tip" fill-rule="evenodd"><path d="${sp.tipL[0]}" opacity="0.3"/><path d="${sp.tipL[1] === 1 ? sp.tipD : sp.tipL[1]}" opacity="0.55"/><path d="${sp.tipL[2]}"/></g>` : `<path id="${gid}tip" fill-rule="evenodd" d="${sp.tipD}"/>`;
    // stepping through several tips (sp.tips = [{d, l}], used in turn along the line): one more definition each
    const seqDef = (sp.tips || []).map((t, k) => t.l && t.l.length === 3 && sp.tipL ? `<g id="${gid}tip${k + 1}" fill-rule="evenodd"><path d="${t.l[0]}" opacity="0.3"/><path d="${t.l[1] === 1 ? t.d : t.l[1]}" opacity="0.55"/><path d="${t.l[2]}"/></g>` : `<path id="${gid}tip${k + 1}" fill-rule="evenodd" d="${t.d}"/>`).join('');
    const marks = sp.stamp && (sp.tipD || sp.tipL) ? `<defs>${tipDef}${seqDef}</defs>` + stampMarks(strokes, sp, gid) : strokes.map((P, i) => { const len = polyLen(P), mom = Math.min(1, Math.max(0.25, len / 55));   // momentum: a short flick carries on less than a long sweep
      if (hd > 0) P = dist(P[0], P[P.length - 1]) < 1 ? handLoop(P, hd, mom, o.keepStart) : extendEnds(P, e0 * mom, e1 * mom); const W = walk(P), s1 = ow ? Object.assign({}, sp, { size: sp.size * (0.8 + 0.45 * ow[i] * hd / 0.7) }) : sp; return paint(shapeStroke(W, i, s1), W, i, s1, gid); }).join('');
    const tx = sp.texture && sp.texture !== 'none' ? `<g filter="url(#${gid}t)">${marks}</g>` : marks;
    return defs + depositWrap(tx, sp.deposit, gid, ink);
  }
  // the parts a brush is made of, for menus: [key, label] lists
  const PARTS = { shape: () => Object.entries(ARTS).map(([k, v]) => ['art:' + k, v.l]).concat(Object.entries(TIPS).map(([k, v]) => ['tip:' + k, v.l])),
    texture: () => Object.entries(TEXTURE).map(([k, v]) => [k, v.l]), pressure: () => Object.entries(PRESSURE).map(([k, v]) => [k, v.l]),
    technique: () => Object.entries(TECHNIQUE).map(([k, v]) => [k, v.l]), medium: () => Object.entries(MEDIA).map(([k, v]) => [k, v.l]), deposit: () => Object.entries(DEPOSIT).map(([k, v]) => [k, v.l]) };
  // mix({ shape: 'art:gpen' | 'tip:chisel', texture, pressure, size, technique, medium, deposit }) → a spec render() takes
  function mix(m) { const sh = String(m.shape || 'art:inktaper').split(':'), sp = sh[0] === 'tip' ? { tipK: sh[1], taper: 0.4 } : { art: sh[1], b: 6 };
    return Object.assign(sp, { texture: m.texture || 'none', pressure: m.pressure || 'shape', technique: m.technique || 'single', medium: m.medium || 'ink', deposit: m.deposit || 'solid', size: m.size || 1 }); }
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
    // a brush SPEC (an imported 'my_' brush in OVER, or a spec object passed straight in): its lines over the picture, o.ink / o.size for tone and weight
    const OV = style && typeof style === 'object' ? { spec: style } : OVER[style]; if (!OV) return body;
    if (OV.spec) { const parts0 = outlinesOf(body, vb), K = 200 / Math.max(vb[2], vb[3]), seed = o.seed || 1, gid = 'loS' + ++uidN;
      if (!parts0.length) { const b = brushPicture(body, OV.spec, { vb, seed, ink: o.ink, size: o.size || 1 }); return b ? `<g transform="translate(${vb[0]} ${vb[1]}) scale(${1 / K})">${b}</g>` : body; }
      const SP = parts0.flatMap((p) => splitCorners(p.P, o.corner || 62).map(orient)), sz = (o.size || 1) * Math.max(0.4, Math.min(1, Math.sqrt(30 / Math.max(1, SP.length))));
      return (o.bare ? '' : body) + `<g style="mix-blend-mode:multiply"${o.opacity ? ` opacity="${o.opacity}"` : ''}>${render(SP, OV.spec, { gid, size: sz, seed, ink: o.ink || '#1d1a17' })}</g>`; }
    const parts = outlinesOf(body, vb);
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
  window.ABD_strokes = { PARTS, mix, PRESSURE, TEXTURE, TECHNIQUE, DEPOSIT, ARTS, artStroke, DRAW, ownStrokes, toMap, simplify, flattenD, brushPicture, outlinesOf, over, OVER, noise, parse, separate, splitCorners, orient, walk, outline, render, polyD, TIPS, MEDIA, TYPES, BRUSHES };
})();

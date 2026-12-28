/* ABDGCraft COMPOSER engine: combine clip art, decorations and geometry into new art, in layers, all by recipe.
   GeoCraft's ideas as pure maths (no canvas needed), so every result is a component like the others:
   · shape    a maths outline: polygon, star, ellipse, superformula, heart, rounded square, gear, flower
   · art      any source: a decoration (459 kinds), a picture, a Kept item, an SVG file; its outline can drive the others
   · spiro    a shaped Spirograph: a gear (round, cross, football, pick, bar, polygon, or the shape of any art) rolls inside,
              outside or along ANY outline (a shape, a picture’s outline, a heart, a letter…), counted in teeth; pens anywhere
   · follow   stamps along any line (an outline or a Spirograph line): copies of an art, aligned or not, pushed off the line,
              scattered, sized by a wave, every other one mirrored: they follow the line but are not tied to it
   · fractal  an art grown on its own outline, generation after generation (smaller each time, on, outside or inside)
   · boolean  two layers joined, cut, crossed or overlapped: unite, minus, intersect, exclude (true outlines)
   · text     words and special characters (★ ✿ ❦ ∞ ♪ …) in the bundled fonts, straight or round any outline
   A recipe is { v: 1, layers: [...] } (bottom first). render(recipe) → { vb, css, body, lines }: the art is vector (SVG),
   each source drawn once (<defs>) and referred to (<use>); the recipe travels with it (art.gen = { kind: 'compose', recipe }),
   so it can be made again exactly, changed, kept, put on borders, in sheets, packs and ClipArtCraft.
   window.ABDG_compose = { render, idea, vary, LAYERS, SHAPES, GEARS, SPECIAL, srcArt, rid, svgFile, regionRings } */
'use strict';
(function () {
  const r2 = (n) => Math.round(n * 100) / 100, TAU = Math.PI * 2, C = 100, SZ = 200;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const rnd = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i += Math.max(1, t.length >> 12)) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length.toString(36); };
  const NS = 'http://www.w3.org/2000/svg';
  // the pictures: abd-data.js declares them with a top-level const (visible by name, not on window)
  const IC = () => (typeof ICONS !== 'undefined' ? ICONS : window.ICONS || null);

  // ------------------------------------------------------------------ sources: everything becomes art { name, vb, css, body }
  const ART = new Map();
  function srcArt(ref) {
    if (!ref) return null; const key = JSON.stringify(ref.kind === 'svg' ? { k: 'svg', h: hash(ref.art.body) } : ref); if (ART.has(key)) return ART.get(key);
    let a = null;
    try {
      if (ref.kind === 'deco' && window.ABD_geo && ABD_geo.shapes[ref.fam]) { const m = ABD_geo.make({ kind: 'deco', fam: ref.fam, v: ref.v || {}, seed: ref.seed || 1, mode: ref.mode || 'colour', look: ref.look });
        a = { name: (ABD_geo.shapes[ref.fam].l || ref.fam).replace(/ \(.*/, ''), vb: m.vb, css: m.css || '', body: m.body }; }
      else if (ref.kind === 'pic' && IC() && IC()[ref.id] && !/^<image/.test(IC()[ref.id][1])) a = { name: IC()[ref.id][0], vb: [0, 0, 24, 24], css: '', body: IC()[ref.id][1] };
      else if (ref.kind === 'shape') { const ring = shapeRing({ ...ref, size: 100, cx: 50, cy: 50 }); a = { name: SHAPES[ref.shape] || 'Shape', vb: [0, 0, 100, 100], css: '', body: `<path d="${lineD(ring, true)}" fill="${ref.col || '#b91c1c'}"${ref.line ? ` stroke="${ref.line}" stroke-width="${ref.lw || 3}"` : ''}/>` }; }   // any maths shape as a stamp (airmail stripes, confetti, tiles…)
      else if (ref.kind === 'svg' && ref.art) a = { name: ref.name || 'Art', vb: ref.art.vb, css: ref.art.css || '', body: ref.art.body };
    } catch (e) { a = null; }
    if (a) { a.id = 'cs' + hash(a.css + a.body); a.box = inkBox(a); a.outline = null; }
    ART.set(key, a); return a;
  }
  // the art's ink (not its empty canvas)
  let host = null;
  function inkBox(a) { if (!host) { host = document.createElementNS(NS, 'svg'); host.setAttribute('style', 'position:fixed;left:-30000px;top:0;width:400px;height:400px;visibility:hidden'); document.body.append(host); }
    host.setAttribute('viewBox', a.vb.join(' ')); host.innerHTML = (a.css ? `<style>${a.css}</style>` : '') + a.body;
    try { const b = host.getBBox(); if (b.width > 0.5 && b.height > 0.5) return [b.x, b.y, b.width, b.height]; } catch (e) { /* the canvas */ } return a.vb.slice(); }
  // <use> written out, so the editor's reader sees real shapes
  function flat(body) { if (body.indexOf('<use') < 0) return body;
    try { const doc = new DOMParser().parseFromString(`<svg xmlns="${NS}">${body}</svg>`, 'image/svg+xml'), root = doc.documentElement; if (root.querySelector('parsererror')) return body;
      root.querySelectorAll('use').forEach((u) => { const h = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').slice(1), s = h && root.querySelector(`[id="${h}"]`); if (!s) return;
        const g = doc.createElementNS(NS, 'g'), c = s.cloneNode(true); c.removeAttribute('id'); g.setAttribute('transform', u.getAttribute('transform') || ''); g.append(c); u.replaceWith(g); });
      root.querySelectorAll('defs').forEach((d) => { if ([...d.children].every((c) => /^(abs|cs)/.test(c.id))) d.remove(); });
      return root.innerHTML; } catch (e) { return body; } }
  // the art's outline as polygons (filters and masks change the look, not the shape: left out here), in its own coordinates (cached): what Spirograph tracks, stamps and booleans use
  function outlineOf(a) { if (a.outline) return a.outline; let R = [];
    try { const V = window.ABD_vector, doc = V.readArt({ vb: a.vb, css: a.css, body: flat(a.body).replace(/\s(filter|mask)="[^"]*"/g, '') }), tol = Math.max(a.box[2], a.box[3]) / 300;
      // line drawings: a stroke’s outline is a band as wide as the stroke round its line
      const band = (P, w) => { if (P.length < 2) return null; const L = [], Rr = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
        L.push([p[0] - ty / l * w, p[1] + tx / l * w]); Rr.push([p[0] + ty / l * w, p[1] - tx / l * w]); }); return L.concat(Rr.reverse()); };
      const walk = (it) => { if (it.t === 'g') (it.kids || []).forEach(walk); else if (it.t === 'path') { const filled = it.fill && it.fill !== 'none';
        if (filled || it.sub.some((s) => s.c)) R.push(...V.rings(it, tol));
        if (it.stroke && it.stroke !== 'none' && it.sw > 0) { const w = Math.max(it.sw / 2, tol * 2); it.sub.forEach((sp) => { if (sp.c && filled) return; V.rings({ t: 'path', sub: [sp] }, tol).forEach((P) => { const B = band(sp.c ? P.concat([P[0]]) : P, w); if (B) R.push(B); }); }); } } };
      doc.items.forEach(walk);
      // the big parts only (crumbs and hatching add nothing to an outline), then joined into one where that stays quick
      R = R.filter((r) => r.length > 2).map((r) => [r, Math.abs(area(r))]).sort((x, y) => y[1] - x[1]); const big = R.length ? R[0][1] : 0;
      R = R.filter((x, i) => i < 40 && x[1] >= big * 0.004).map((x) => x[0]);
      const thin = (r, m) => { if (r.length <= m) return r; const k = r.length / m; return Array.from({ length: m }, (_, i) => r[Math.floor(i * k)]); };   // an outline needs no more
      R = R.map((r) => thin(r, 160)); const tot = R.reduce((n, r) => n + r.length, 0); if (tot > 2500) R = R.map((r) => thin(r, Math.max(12, Math.floor(r.length * 2500 / tot))));
      if (R.length > 1) { try { const U = V.boolean('unite', R.map((r) => ({ R: [r], fr: 'nonzero' }))); if (U.length) R = U; } catch (e) { /* keep the parts */ } }
    } catch (e) { R = []; }
    if (!R.length) { const b = a.box; R = [[[b[0], b[1]], [b[0] + b[2], b[1]], [b[0] + b[2], b[1] + b[3]], [b[0], b[1] + b[3]]]]; }
    a.outline = R; return R; }

  // placing art: its ink centred at (x, y), its longest side = size, turned, mirrored
  function placeM(a, x, y, size, deg = 0, fx = false, fy = false) { const b = a.box, k = size / Math.max(b[2], b[3]), t = deg * Math.PI / 180, c = Math.cos(t) * k, s = Math.sin(t) * k;
    const A = c * (fx ? -1 : 1), B = s * (fx ? -1 : 1), Cc = -s * (fy ? -1 : 1), D = c * (fy ? -1 : 1), bx = b[0] + b[2] / 2, by = b[1] + b[3] / 2;
    return [A, B, Cc, D, x - (A * bx + Cc * by), y - (B * bx + D * by)]; }
  const ap = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
  const mStr = (M) => `matrix(${M.map((v) => r2(v * 1000) / 1000).join(' ')})`;

  // ------------------------------------------------------------------ maths outlines
  const SHAPES = { polygon: 'Polygon', star: 'Star', ellipse: 'Circle / ellipse', superformula: 'Superformula', heart: 'Heart', rounded: 'Rounded square', gear: 'Gear (teeth)', flower: 'Flower (lobes)', reuleaux: 'Reuleaux (curved polygon)', drop: 'Drop (teardrop)', capsule: 'Capsule (pill)', rect: 'Rectangle (rounded corners)', stamp: 'Postage stamp (perforated edge)', tag: 'Luggage tag', ticket: 'Ticket (notched sides)', canvas: 'Whole canvas (a background)' };
  function shapeRing(o) { const n = Math.max(3, Math.round(o.n || 6)), R = (o.size || 150) / 2, cx = o.cx == null ? C : o.cx, cy = o.cy == null ? C : o.cy, rot = ((o.turn || 0) - 90) * Math.PI / 180, P = [];
    const polar = (f, m = 360) => { const pts = []; let mx = 0; for (let i = 0; i < m; i++) { const t = i / m * TAU, r = f(t); mx = Math.max(mx, Math.abs(r)); pts.push([t, r]); } return pts.map(([t, r]) => [r / (mx || 1), t]); };
    if (o.shape === 'canvas') return [[0, 0], [SZ, 0], [SZ, SZ], [0, SZ]];
    let pts;
    switch (o.shape) {
      case 'star': pts = Array.from({ length: 2 * n }, (_, i) => [i % 2 ? (o.inner || 45) / 100 : 1, i * Math.PI / n]); break;
      case 'ellipse': pts = Array.from({ length: 180 }, (_, i) => { const t = i / 180 * TAU, a = 1, b = (o.aspect || 100) / 100; return [a * b / Math.hypot(b * Math.cos(t), a * Math.sin(t)), t]; }); { const mx = Math.max(...pts.map((p) => p[0])); pts = pts.map(([r, t]) => [r / mx, t]); } break;
      case 'superformula': { const m = o.m || n, n1 = o.n1 || 1, n2 = o.n2 || 1.7, n3 = o.n3 || 1.7; pts = polar((t) => Math.pow(Math.pow(Math.abs(Math.cos(m * t / 4)), n2) + Math.pow(Math.abs(Math.sin(m * t / 4)), n3), -1 / n1)); break; }
      case 'heart': { const H = []; for (let i = 0; i < 240; i++) { const t = i / 240 * TAU; H.push([16 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
        const k = R / 17; return H.map(([x, y]) => rotP([x * k, y * k + R * 0.08], (o.turn || 0) * Math.PI / 180, cx, cy)); }
      case 'drop': { const Q = []; for (let i = 0; i < 240; i++) { const t = i / 240 * TAU; Q.push([R * 0.85 * Math.sin(t) * Math.sin(t / 2), -R * Math.cos(t)]); } return Q.map((q) => rotP(q, (o.turn || 0) * Math.PI / 180, cx, cy)); }
      case 'capsule': { const a = R * (o.aspect || 50) / 100, h = Math.max(0, R - a), Q = []; for (let i = 0; i <= 60; i++) { const t = Math.PI + i / 60 * Math.PI; Q.push([a * Math.cos(t), -h + a * Math.sin(t)]); } for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI; Q.push([a * Math.cos(t), h + a * Math.sin(t)]); }
        return Q.map((q) => rotP(q, (o.turn || 0) * Math.PI / 180, cx, cy)); }
      case 'rect': { const w = R, h = R * (o.aspect || 100) / 100, rc = Math.min(w, h) * Math.max(0, Math.min(100, o.inner == null ? 0 : o.inner)) / 100, Q = [];   // Aspect = height in % of the width, Inner = corner rounding in %
        const arc = (cx2, cy2, a0) => { for (let j = 0; j <= 12; j++) { const t = a0 + j / 12 * Math.PI / 2; Q.push([cx2 + rc * Math.cos(t), cy2 + rc * Math.sin(t)]); } };
        if (!rc) Q.push([-w, -h], [w, -h], [w, h], [-w, h]); else { arc(w - rc, -h + rc, -Math.PI / 2); arc(w - rc, h - rc, 0); arc(-w + rc, h - rc, Math.PI / 2); arc(-w + rc, -h + rc, Math.PI); }
        return Q.map((q) => rotP(q, (o.turn || 0) * Math.PI / 180, cx, cy)); }
      case 'stamp': case 'tag': case 'ticket': {   // travel shapes: Aspect = height in % of the width, Sides = perforations per short side (stamp) / notch size (ticket)
        const w = R, h = R * (o.aspect || 80) / 100, Q = [];
        if (o.shape === 'stamp') { const k = Math.max(3, n), d = (2 * Math.min(w, h)) / k, r0 = d * 0.32;   // half-round bites spaced evenly along every side
          const side = (x0, y0, x1, y1) => { const L2 = Math.hypot(x1 - x0, y1 - y0), m = Math.max(2, Math.round(L2 / d)), ux = (x1 - x0) / L2, uy = (y1 - y0) / L2, nx = uy, ny = -ux;
            for (let i = 0; i < m; i++) { const s0 = (i + 0.5) / m * L2; Q.push([x0 + ux * (s0 - L2 / m / 2), y0 + uy * (s0 - L2 / m / 2)]); for (let j = 0; j <= 10; j++) { const t = Math.PI - j / 10 * Math.PI, bx2 = x0 + ux * s0, by2 = y0 + uy * s0; Q.push([bx2 + ux * r0 * Math.cos(t) - nx * r0 * Math.sin(t), by2 + uy * r0 * Math.cos(t) - ny * r0 * Math.sin(t)]); } } };
          side(-w, -h, w, -h); side(w, -h, w, h); side(w, h, -w, h); side(-w, h, -w, -h); }
        else if (o.shape === 'tag') { const c = h * 0.55; Q.push([-w + c, -h], [w, -h], [w, h], [-w + c, h], [-w, h - c], [-w, -h + c]); }
        else { const r1 = h * Math.max(0.08, Math.min(0.6, (o.inner || 30) / 100)); Q.push([-w, -h], [w, -h]); for (let j = 0; j <= 16; j++) { const t = -Math.PI / 2 + j / 16 * Math.PI; Q.push([w - r1 * Math.cos(t), r1 * Math.sin(t)]); } Q.push([w, h], [-w, h]); for (let j = 0; j <= 16; j++) { const t = Math.PI / 2 + j / 16 * Math.PI; Q.push([-w - r1 * Math.cos(t), r1 * Math.sin(t)]); } }
        return Q.map((q) => rotP(q, (o.turn || 0) * Math.PI / 180, cx, cy)); }
      case 'rounded': pts = polar((t) => Math.pow(Math.pow(Math.abs(Math.cos(t)), 4) + Math.pow(Math.abs(Math.sin(t)), 4), -1 / 4)); break;
      case 'gear': { const d = (o.inner || 80) / 100; pts = polar((t) => { const c = Math.cos(n * t); return d + (1 - d) * (c > 0.2 ? 1 : c < -0.2 ? 0 : (c + 0.2) / 0.4); }, Math.max(360, n * 24)); break; }
      case 'flower': { const d = (o.inner || 60) / 100; pts = polar((t) => d + (1 - d) * Math.abs(Math.cos(n * t / 2)), Math.max(360, n * 24)); break; }
      case 'reuleaux': { const V0 = Array.from({ length: n }, (_, i) => [Math.cos(i * TAU / n), Math.sin(i * TAU / n)]), Q = [], w = Math.hypot(V0[0][0] - V0[Math.floor(n / 2)][0], V0[0][1] - V0[Math.floor(n / 2)][1]);
        for (let i = 0; i < n; i++) { const c = V0[(i + Math.floor(n / 2) + 1) % n], a0 = V0[i], a1 = V0[(i + 1) % n]; let s0 = Math.atan2(a0[1] - c[1], a0[0] - c[0]), s1 = Math.atan2(a1[1] - c[1], a1[0] - c[0]); while (s1 < s0) s1 += TAU;
          for (let j = 0; j < 24; j++) { const t = s0 + (s1 - s0) * j / 24; Q.push([c[0] + w * Math.cos(t), c[1] + w * Math.sin(t)]); } }
        return Q.map(([x, y]) => rotP([x * R, y * R], rot, cx, cy)); }
      default: pts = Array.from({ length: n }, (_, i) => [1, i * TAU / n]);
    }
    pts.forEach(([r, t]) => P.push([cx + R * r * Math.cos(t + rot), cy + R * r * Math.sin(t + rot)])); return P; }
  const rotP = ([x, y], t, cx, cy) => [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)];

  // ------------------------------------------------------------------ walking a line: samples by arc length with normals
  const area = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  function walk(line, N, closed = true) { const P = line.slice(); if (closed && P.length > 2) P.push(P[0]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const total = L[L.length - 1] || 1, n = Math.max(2, Math.round(N)), out = [], sgn = closed && area(line) < 0 ? -1 : 1; let j = 0;
    for (let k = 0; k < (closed ? n : n + 1); k++) { const s = total * k / n; while (j < L.length - 2 && L[j + 1] < s) j++; const a = P[j], b = P[j + 1], f = (s - L[j]) / ((L[j + 1] - L[j]) || 1);
      out.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx: b[0] - a[0], ty: b[1] - a[1] }); }
    // smooth the directions (corners would make the normals jump), then the outward normal
    const m = out.length, W = Math.max(1, Math.round(m / 120));
    return { total, pts: out.map((p, i) => { let tx = 0, ty = 0; for (let d = -W; d <= W; d++) { const q = out[closed ? (i + d + m) % m : Math.max(0, Math.min(m - 1, i + d))], l = Math.hypot(q.tx, q.ty) || 1; tx += q.tx / l; ty += q.ty / l; }
      const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; return { x: p.x, y: p.y, tx, ty, nx: sgn * ty, ny: -sgn * tx }; }) }; }

  // round off a line: even points, then neighbours averaged (pass after pass); a picture’s outline becomes a smooth track
  function roundOff(P, closed, amt) { if (!amt || P.length < 4) return P; const W2 = walk(P, closed ? 360 : 240, closed); let Q = W2.pts.map((p) => [p.x, p.y]); const n = Q.length, passes = Math.round(amt / 100 * 80);
    for (let k = 0; k < passes; k++) Q = Q.map((p, i) => { if (!closed && (i === 0 || i === n - 1)) return p; const a = Q[(i - 1 + n) % n], b = Q[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    return Q; }
  // ------------------------------------------------------------------ the shaped Spirograph (from GeoCraft’s tactile Spirograph)
  const GEARS = { round: 'Round', cross: 'Cross', football: 'Football (eye)', pick: 'Pick (rounded triangle)', bar: 'Bar (oblong)', poly: 'Polygon', art: 'The shape of an art' };
  function gearProfile(o, art) { const n = Math.max(3, Math.round(o.gearN || 5));
    switch (o.gear) {
      case 'cross': return (t) => 0.72 + 0.34 * Math.pow(Math.abs(Math.cos(2 * t)), 1.6);
      case 'football': return (t) => 0.58 + 0.48 * Math.pow(Math.abs(Math.cos(t)), 1.2);
      case 'pick': return (t) => 0.86 + 0.16 * Math.cos(3 * t);
      case 'bar': return (t) => 0.52 + 0.54 * Math.pow(Math.abs(Math.cos(t)), 2.2);
      case 'poly': return (t) => Math.cos(Math.PI / n) / Math.cos((((t % (TAU / n)) + TAU / n) % (TAU / n)) - Math.PI / n);
      case 'art': { if (!art) return () => 1; const R = outlineOf(art).reduce((m, r) => (Math.abs(area(r)) > Math.abs(area(m)) ? r : m)), b = art.box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2, bins = 72, s = new Array(bins).fill(0), c = new Array(bins).fill(0); let mx = 1e-9;
        R.forEach(([x, y]) => { const r = Math.hypot(x - cx, y - cy), a = (Math.atan2(y - cy, x - cx) + TAU) % TAU, i = Math.floor(a / TAU * bins) % bins; s[i] += r; c[i]++; mx = Math.max(mx, r); });
        let P = s.map((v, i) => (c[i] ? v / c[i] / mx : 0)); for (let k = 0; k < bins; k++) if (!P[k]) { let a = 1; while (!P[(k + a) % bins] && a < bins) a++; P[k] = P[(k + a) % bins] || 0.7; }
        for (let pass = 0; pass < 3; pass++) P = P.map((v, i) => (P[(i + bins - 1) % bins] + 2 * v + P[(i + 1) % bins]) / 4);   // smoothed: a gear rolls, it does not step
        return (t) => { const f = (((t % TAU) + TAU) % TAU) / TAU * bins, i = Math.floor(f) % bins, w = f - Math.floor(f); return P[i] * (1 - w) + P[(i + 1) % bins] * w; }; }
      default: return () => 1;
    } }
  // track: a closed line; teeth: the track’s tooth count; gearT: the gear’s; side: inside | outside | on
  function spiro(track, o, art) { if (area(track) < 0) track = track.slice().reverse();   // one direction for every track, so the gear spins the right way
    const trackT = Math.max(12, Math.round(o.teeth || 96)), gearT = Math.max(4, Math.min(trackT * 3, Math.round(o.gearT || 40)));
    const W0 = walk(track, trackT * 8, true), step = W0.total / trackT, gR = gearT * step / TAU, prof = gearProfile(o, art), dir = o.side === 'outside' ? 1 : o.side === 'on' ? 0 : -1;
    const laps = o.laps > 0 ? o.laps : Math.min(40, gearT / gcd(trackT, gearT)), steps = Math.min(9000, Math.max(200, Math.round(laps * trackT * 6))), pens = [{ pct: o.pen == null ? 70 : o.pen, ang: o.penAng || 0 }, ...(o.pens || [])].slice(0, 6);
    const out = pens.map(() => []), m = W0.pts.length;
    for (let k = 0; k <= steps; k++) { const s = W0.total * laps * k / steps, f = ((s / W0.total) % 1) * m, i = Math.floor(f) % m, w = f - Math.floor(f), a = W0.pts[i], b = W0.pts[(i + 1) % m];
      const px = a.x + (b.x - a.x) * w, py = a.y + (b.y - a.y) * w, nx0 = a.nx + (b.nx - a.nx) * w, ny0 = a.ny + (b.ny - a.ny) * w, nl = Math.hypot(nx0, ny0) || 1, nx = nx0 / nl, ny = ny0 / nl;
      const d = dir || 1, contact = Math.atan2(-d * ny, -d * nx), spin = contact + d * (s / gR), eff = dir ? gR * prof(contact - spin) : 0, gx = px + nx * dir * eff, gy = py + ny * dir * eff;
      pens.forEach((p, j) => { const t = spin + (p.ang || 0) * Math.PI / 180, r = gR * (p.pct || 0) / 100; out[j].push([gx + Math.cos(t) * r, gy + Math.sin(t) * r]); }); }
    return { lines: out, laps, trackT, gearT }; }

  // ------------------------------------------------------------------ follow a line: stamps that follow it, free of it
  function follow(line, closed, o, seed) { if (line.length === 1) { const R1 = rnd(seed * 31 + 7), sz = (o.size || 24) * (1 + (o.sizeJ || 0) / 100 * (R1() - 0.5) * 2);   // one point (a bead of a Bead fill): one stamp on it — piles of flowers, hearts…
      return [{ x: line[0][0] + (o.scatter || 0) * (R1() - 0.5), y: line[0][1] + (o.scatter || 0) * (R1() - 0.5), ang: (o.turn || 0) + (o.rotJ || 0) * (R1() - 0.5) * 2, k: sz, op: 1 - (o.opJ || 0) / 100 * R1(), fx: o.alt === 1 && R1() < 0.5, fy: false }]; }
    const span = Math.max(1, Math.min(100, o.span == null ? 100 : o.span)) / 100; let from = ((o.from || 0) % 100 + 100) % 100 / 100;
    if (closed && from > 0 && line.length > 2) { const Wl = walk(line, 720, true).pts.map((q) => [q.x, q.y]), k = Math.round(from * Wl.length) % Wl.length; line = Wl.slice(k).concat(Wl.slice(0, k)); from = 0; }
    if (o.sizeTo > 0) {   // Grow: the stamps change size along the line (1.5 at the start up to 120 at the end…), spaced by their own size so they never bunch or gape
      const D = walk(line, 1500, closed), tot = D.total, R = rnd(seed), a0 = o.size || 24, a1 = o.sizeTo, cv = Math.pow(2, (o.growCurve || 0) / 50), room = (o.gap > 0 ? o.gap : 110) / 100, out = [], end = tot * span; let d = 0, i = 0;
      const at = (dd) => D.pts[Math.min(D.pts.length - 1, Math.max(0, Math.round(((from * tot + dd) % tot + tot) % tot / tot * (D.pts.length - (closed ? 0 : 1)))))], szAt = (dd) => a0 + (a1 - a0) * Math.pow(Math.min(1, dd / Math.max(1e-6, end)), cv);
      while (d <= end && i < 3000) { const s0 = szAt(d); d += s0 * room / 2; if (d > end + 1e-6 && i) break; const p = at(Math.min(d, end)), k = szAt(Math.min(d, end)) * (1 + (o.sizeJ || 0) / 100 * (R() - 0.5) * 2), off = (o.offset || 0) + (o.scatter || 0) * (R() - 0.5) * 2;
        out.push({ x: p.x + p.nx * off, y: p.y + p.ny * off, ang: (o.align === false ? 0 : Math.atan2(p.ty, p.tx) * 180 / Math.PI) + (o.turn || 0) + (o.rotJ || 0) * (R() - 0.5) * 2, k, op: 1 - (o.opJ || 0) / 100 * R(), fx: o.alt === 1 && i % 2 === 1, fy: o.alt === 2 && i % 2 === 1 });
        d += k * room / 2; i++; }
      return out; }
    const len = walk(line, 8, closed).total,
      n = Math.max(1, Math.min(800, Math.round(o.gap > 0 ? len / ((o.size || 24) * o.gap / 100) : (o.n || 12) / span))), W1 = walk(line, n, closed), R = rnd(seed), size = o.size || 24, out = [], tp = (o.taper || 0) / 100;
    W1.pts.forEach((p, i) => { let u = 0; if (span < 1) { const t = i / n; u = closed ? ((t - from) % 1 + 1) % 1 : t - from; if (u < 0 || u >= span) return; u /= span; } else u = n > 1 ? i / (n - (closed ? 0 : 1)) : 0.5; const sc = (o.scatter || 0) * (R() - 0.5) * 2, dr = (o.drift || 0) * (R() - 0.5) * W1.total / n, off = (o.offset || 0) + sc + (o.alt === 4 && i % 2 ? (o.altOff || size) : 0);
      const wave = 1 + (o.wave || 0) / 100 * Math.sin(TAU * i * (o.waveN || 3) / n), k = size * wave * (1 + (o.sizeJ || 0) / 100 * (R() - 0.5) * 2) * (o.alt === 3 && i % 2 ? (o.altSize || 60) / 100 : 1);
      const ang = (o.align === false ? 0 : Math.atan2(p.ty, p.tx) * 180 / Math.PI) + (o.turn || 0) + (o.rotJ || 0) * (R() - 0.5) * 2;
      const kt = k * (1 - tp * (1 - Math.sin(Math.PI * Math.min(1, Math.max(0, span < 1 || !closed ? u : 0.5))))), op = 1 - (o.opJ || 0) / 100 * R();
      out.push({ x: p.x + p.nx * off + p.tx * dr, y: p.y + p.ny * off + p.ty * dr, ang, k: kt, op, fx: o.alt === 1 && i % 2 === 1, fy: o.alt === 2 && i % 2 === 1 }); });
    if (o.twin === 'mirror' || o.twin === 'turn' || o.twin === 'four') { const m = out.map((q) => ({ ...q, x: 2 * C - q.x, ang: 180 - q.ang, fx: !q.fx })), t = out.map((q) => ({ ...q, x: 2 * C - q.x, y: 2 * C - q.y, ang: q.ang + 180 }));
      if (o.twin === 'mirror') out.push(...m); else if (o.twin === 'turn') out.push(...t); else out.push(...m, ...t, ...m.map((q) => ({ ...q, x: 2 * C - q.x, y: 2 * C - q.y, ang: q.ang + 180 }))); }
    return out; }

  // ------------------------------------------------------------------ the layers
  // each: [key, label, kind, min, max, step / choices, tip]   (kind: range, select, color, check, text, src, layer)
  const STYLE = [['col', 'Colour', 'color', 0, 0, 0, 'The layer’s colour (lines and fills)'], ['w', 'Line', 'range', 0, 12, 0.1, 'Line weight (0 = no line)'], ['fill', 'Filled', 'check', 0, 0, 0, 'Fill the shapes (not only their lines)'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']];
  const PLACE = [['size', 'Size', 'range', 1, 255, 0.5, 'How big, on the 200 × 200 canvas: from 1 (a tiny detail) to 255 (bigger than the canvas, cut by the frame)'], ['cx', 'Across', 'range', 0, 200, 1, 'Where across (100 = the middle)'], ['cy', 'Down', 'range', 0, 200, 1, 'Where down (100 = the middle)'], ['turn', 'Turn', 'range', -180, 180, 1, 'Turned, in degrees']];
  // ---- the colour system: schemes from one colour, and ready sets (our own names)
  const h2hsl = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return [0, 0, 50]; const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s2 = 0;
    if (mx !== mn) { const d = mx - mn; s2 = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s2 * 100, l * 100]; };
  const hsl2h = (h, s2, l) => { h = ((h % 360) + 360) % 360; s2 /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s2 * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  const SETS = { neon: ['#ff2bd6', '#22d3ee', '#a3e635', '#facc15'], pastel: ['#fbcfe8', '#bae6fd', '#bbf7d0', '#fef08a'], sunset: ['#4c1d95', '#db2777', '#f97316', '#fde047'], ocean: ['#082f49', '#0369a1', '#22d3ee', '#ccfbf1'],
    fire: ['#450a0a', '#dc2626', '#f97316', '#fde68a'], ice: ['#e0f2fe', '#7dd3fc', '#3b82f6', '#1e3a8a'], forest: ['#14532d', '#15803d', '#84cc16', '#fef9c3'], earth: ['#422006', '#92400e', '#d97706', '#fde68a'],
    candy: ['#f472b6', '#c084fc', '#60a5fa', '#5eead4'], gold: ['#713f12', '#ca8a04', '#fef08a', '#a16207'], silver: ['#334155', '#94a3b8', '#f8fafc', '#64748b'], rosegold: ['#7f1d1d', '#e8a3a3', '#fde2e2', '#b76e79'],
    autumn: ['#7c2d12', '#c2410c', '#eab308', '#65a30d'], winter: ['#f8fafc', '#93c5fd', '#6366f1', '#1e1b4b'], spring: ['#fda4af', '#fde047', '#86efac', '#a5f3fc'], summer: ['#0ea5e9', '#facc15', '#f97316', '#ef4444'],
    halloween: ['#1c1917', '#ea580c', '#a855f7', '#84cc16'], christmas: ['#991b1b', '#dc2626', '#f8fafc', '#15803d'], vintage: ['#3f3f46', '#b45309', '#d6d3d1', '#65a30d'], mono: ['#0a0a0a', '#525252', '#a3a3a3', '#fafafa'] };
  const SCHEMES = { custom: 'My colours (Colour 1–3)', mono: 'One colour, light to dark', analogous: 'Neighbours (analogous)', complementary: 'Opposites (complementary)', split: 'Split opposites', triad: 'Three-way (triad)', square: 'Four-way (square)' };
  const SETNAMES = { neon: 'Neon', pastel: 'Pastel', sunset: 'Sunset', ocean: 'Ocean', fire: 'Fire', ice: 'Ice', forest: 'Forest', earth: 'Earth', candy: 'Candy', gold: 'Gold (metal)', silver: 'Silver (metal)', rosegold: 'Rose gold', autumn: 'Autumn', winter: 'Winter', spring: 'Spring', summer: 'Summer', halloween: 'Halloween', christmas: 'Christmas', vintage: 'Vintage', mono: 'Black and white' };
  function schemeColours(L) { const k = L.scheme || 'custom'; if (SETS[k]) return SETS[k]; const [h, s2, l] = h2hsl(L.pc1 || L.col || '#2453c7'), S = Math.max(45, s2), Lm = Math.min(62, Math.max(38, l));
    switch (k) { case 'mono': return [hsl2h(h, S, 22), hsl2h(h, S, 45), hsl2h(h, S, 70), hsl2h(h, S, 88)]; case 'analogous': return [-40, -20, 0, 20, 40].map((d) => hsl2h(h + d, S, Lm)); case 'complementary': return [hsl2h(h, S, Lm - 15), hsl2h(h, S, Lm + 15), hsl2h(h + 180, S, Lm + 15), hsl2h(h + 180, S, Lm - 15)];
      case 'split': return [hsl2h(h, S, Lm), hsl2h(h + 150, S, Lm), hsl2h(h + 210, S, Lm)]; case 'triad': return [0, 120, 240].map((d) => hsl2h(h + d, S, Lm)); case 'square': return [0, 90, 180, 270].map((d) => hsl2h(h + d, S, Lm));
      default: return Array.isArray(L.stops) && L.stops.length ? L.stops.slice(0, 200) : [L.pc1 || L.col || '#2453c7', L.pc2 || '#f97316', L.pc3 || '', L.pc4 || ''].filter(Boolean); } }
  const FADES = { none: 'No fade', clear: 'See-through', white: 'White', black: 'Black' };
  const paintStops = (L) => { const C = schemeColours(L).map((c) => ({ c, a: 1 })), f = L.pFade || 'none'; if (f === 'clear') C.push({ c: C[C.length - 1].c, a: 0 }); else if (f === 'white') C.push({ c: '#ffffff', a: 1 }); else if (f === 'black') C.push({ c: '#000000', a: 1 }); return C; };
  const palAt = (C, t) => { if (C.length < 2) return C[0]; t = ((t % 1) + 1) % 1; const x = t * (C.length - 1), i = Math.min(C.length - 2, Math.floor(x)); return mixHex(C[i], C[i + 1], x - i); };
  const TCURVE = { multiply: 'slope="0.9" intercept="0.45"', overlay: 'slope="1.8" intercept="-0.4"', screen: 'slope="0.9" intercept="-0.35"' };
  const TEX = { grain: ['fractalNoise', '0.9', 3], paper: ['fractalNoise', '0.35', 5], canvas: ['turbulence', '0.6 0.06', 2], linen: ['turbulence', '0.05 0.9', 2], marble: ['turbulence', '0.04', 4], wood: ['fractalNoise', '0.012 0.25', 3], clouds: ['fractalNoise', '0.025', 5], stripes: ['turbulence', '0 0.18', 1], speckle: ['fractalNoise', '1.6', 1] };
  // ---- line looks: solid, beads (dots) or dashes; one colour, a rainbow along the line, or a rainbow colour per line; glow
  const LOOK = [['look', 'Line look', 'select', 0, 0, { solid: 'Solid', dots: 'Beads (dots)', dashes: 'Dashes' }, 'How the lines are drawn'],
    ['hue', 'Line colours', 'select', 0, 0, { one: 'One colour', along: 'Rainbow along each line', each: 'A rainbow colour per line', palAlong: 'Paint colours along each line', palEach: 'A paint colour per line' }, 'Colour the lines with the layer colour, or with a rainbow'],
    ['cycles', 'Rainbow turns', 'range', 0.2, 12, 0.1, 'How many times the rainbow goes round along a line (or across the lines)'], ['hue0', 'Rainbow start', 'range', 0, 359, 1, 'Where the rainbow starts (0 = red, 120 = green, 240 = blue)'],
    ['glow', 'Glow', 'check', 0, 0, 0, 'A soft neon glow round the lines (best on a dark background)']];
  const LOOKD = { look: 'solid', hue: 'one', cycles: 1, hue0: 0, glow: false };
  const hsl = (h) => `hsl(${Math.round(((h % 360) + 360) % 360)},95%,58%)`;
  const lenOf = (P, c) => { let t = 0; for (let i = 1; i < P.length; i++) t += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (c && P.length > 2) t += Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]); return t; };
  function strokeLines(lines, L, gid) {   // lines: [{ p, c }] → svg for the line look
    const PC = schemeColours(L), w = Math.max(0.15, L.w || 1), look = L.look || 'solid', hue = L.hue || 'one', cyc = L.cycles || 1, h0 = L.hue0 || 0, n = lines.length, out = [];
    let budget = 9000;
    lines.forEach((ln, li) => { const P = ln.p; if (P.length === 1) { const t = ln.t == null ? li / Math.max(1, n) : ln.t, c = hue === 'one' ? L.col : hue === 'palEach' ? PC[li % PC.length] : hue === 'palAlong' ? palAt(PC, t * cyc + h0 / 360) : hsl(h0 + t * 360 * cyc); out.push(`<circle cx="${r2(P[0][0])}" cy="${r2(P[0][1])}" r="${r2(w * (ln.r || 1))}" fill="${c}"/>`); return; } if (P.length < 2) return; const tot = lenOf(P, ln.c), colOf = (t) => hue === 'along' ? hsl(h0 + t * 360 * cyc) : hue === 'each' ? hsl(h0 + (li / Math.max(1, n)) * 360 * cyc) : hue === 'palAlong' ? palAt(PC, t * cyc + h0 / 360) : hue === 'palEach' ? PC[li % PC.length] : L.col;
      if (ln.fill) { const c = hue === 'palAlong' && ln.t != null ? palAt(PC, ln.t * cyc + h0 / 360) : hue === 'along' && ln.t != null ? hsl(h0 + ln.t * 360 * cyc) : colOf(0); out.push(`<path d="${lineD(P, true)}" stroke="${c}" fill="${c}"${ln.o != null ? ` opacity="${r2(ln.o)}"` : ''}/>`); return; }
      if (look === 'dots') { const step = w * 2.3, m = Math.max(2, Math.min(budget, Math.round(tot / step))); budget -= m; if (m < 2) return;
        walk(P, m, ln.c).pts.forEach((q, k) => out.push(`<circle cx="${r2(q.x)}" cy="${r2(q.y)}" r="${r2(w)}" fill="${colOf(k / m)}"/>`)); return; }
      const dash = look === 'dashes' ? ` stroke-dasharray="${r2(w * 3)} ${r2(w * 2.2)}"` : '';
      if (hue === 'along' || hue === 'palAlong') { const Q = P.slice(); if (ln.c) Q.push(Q[0]); const runs = Math.max(6, Math.min(360, Math.round(tot / (w * 3)))), per = Math.max(1, Math.ceil((Q.length - 1) / runs));   // the real points in coloured runs (curves kept)
        for (let a = 0; a < Q.length - 1; a += per) { const seg = Q.slice(a, Math.min(Q.length, a + per + 1)); out.push(`<path d="${lineD(seg, false)}" stroke="${colOf(a / (Q.length - 1))}"${dash}/>`); } return; }
      out.push(`<path d="${lineD(P, ln.c)}" stroke="${colOf(0)}"${ln.fill ? ` fill="${colOf(0)}"` : ''}${dash}/>`); });
    const g = `<g fill="none" stroke-width="${r2(w)}" stroke-linecap="round" stroke-linejoin="round"${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${out.join('')}</g>`;
    return L.glow ? `<filter id="${gid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${r2(w * 1.6)}"/></filter><g filter="url(#${gid})" opacity="0.85">${g}</g>${g}` : g; }
  const plain = (L) => (L.look || 'solid') === 'solid' && (L.hue || 'one') === 'one' && !L.glow && L.kind !== 'tiles';

  // ---- pattern lines that fill a shape: rings, spiral, labyrinth, maze, Hilbert, Koch, sunburst
  const pip = (x, y, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[i], b = R[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) || 1e-9) + a[0]) c = !c; } return c; };
  const inAny = (x, y, rings) => rings.reduce((k, R) => k ^ pip(x, y, R), false);
  // a line cut by areas: the pieces inside (or outside) the rings, ending exactly on their edges
  function cutLine(P, closed, rings, keepIn) {
    const pts = closed ? P.concat([P[0]]) : P, out = []; let cur = null;
    const hits = (a, b) => { const T = []; rings.forEach((R) => { for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const c = R[j], d = R[i], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) continue;
      const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den; if (t > 1e-9 && t < 1 - 1e-9 && u >= 0 && u <= 1) T.push(t); } }); return T.sort((x, y) => x - y); };
    for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], ts = [0, ...hits(a, b), 1];
      for (let m = 0; m + 1 < ts.length; m++) { const t0 = ts[m], t1 = ts[m + 1], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], mid = at((t0 + t1) / 2);
        if (!!inAny(mid[0], mid[1], rings) === keepIn) { const p0 = at(t0), p1 = at(t1); if (!cur) { cur = [p0]; out.push(cur); } cur.push(p1); } else cur = null; } }
    return out.filter((q) => q.length > 1);
  }
  // Fill with stamps: copies of an art spread through a space (rings, evenodd), fitted to its edge
  function fillStamps(a, rings, L) {
    const r = rnd((L.seed || 1) * 7919 + 13), size = Math.max(1, L.size || 22), step = size * (1 + (L.gap == null ? 40 : L.gap) / 100), max = Math.max(1, L.max || 300), out = [];
    const xs = rings.flat(), bx = [Math.min(...xs.map((p) => p[0])), Math.min(...xs.map((p) => p[1])), Math.max(...xs.map((p) => p[0])), Math.max(...xs.map((p) => p[1]))];
    const inside = (x, y) => !!inAny(x, y, rings);
    const segD = (x, y) => { let d = 1e9; rings.forEach((R) => { for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const A = R[j], Bp = R[i], vx = Bp[0] - A[0], vy = Bp[1] - A[1], l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * vx + (y - A[1]) * vy) / l2)); d = Math.min(d, Math.hypot(x - A[0] - t * vx, y - A[1] - t * vy)); } }); return d; };
    const BIG = rings.slice().sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0] || [[0, 0]], gx = BIG.reduce((t, p) => t + p[0], 0) / BIG.length, gy = BIG.reduce((t, p) => t + p[1], 0) / BIG.length, gR = Math.max(1, ...BIG.map((p) => Math.hypot(p[0] - gx, p[1] - gy)));
    const shadeK = (x, y) => { const sh = L.shade || 'none'; if (sh === 'none' || L.fit === 'rings') return 1; const lo = Math.max(0, Math.min(100, L.shadeMin == null ? 15 : L.shadeMin)) / 100, dx = (x - gx) / gR, dy = (y - gy) / gR, rr = Math.min(1, Math.hypot(dx, dy)); let f = 1;   // Size by light: big copies read as light (or near), small as shadow (or far): a 3D look from one shape and its size
      if (sh === 'dome') f = Math.sqrt(1 - rr * rr); else if (sh === 'bowl') f = rr; else if (sh === 'pillow') f = Math.min(1, segD(x, y) / (gR * 0.45)); else if (sh === 'ball') { const z = Math.sqrt(Math.max(0, 1 - rr * rr)); f = Math.max(0, -0.5 * dx - 0.6 * dy + 0.62 * z) / 0.95; }
      else if (sh === 'ripple') f = 0.5 + 0.5 * Math.cos(rr * Math.PI * 2 * (L.shadeN || 3)); else if (sh === 'wave') f = 0.5 + 0.5 * Math.sin((x + y * 0.3) / 200 * Math.PI * 2 * (L.shadeN || 3)); else if (sh === 'slope') f = Math.min(1, Math.max(0, (y - (gy - gR)) / (2 * gR)));
      f = L.shadeFlip ? 1 - f : f; return lo + (1 - lo) * Math.min(1, Math.max(0, f)); };
    const place = (x, y, deg, k, n) => { const sk = shadeK(x, y), sz = size * sk * (1 + ((L.sizeJ || 0) / 100) * (r() * 2 - 1)), alt = +L.alt || 0, odd = n % 2 === 1, ang = deg + (L.turn || 0) + (L.rotJ || 0) * (r() * 2 - 1) + (alt === 2 && odd ? 180 : 0);
      const M = placeM(a, x, y, sz * (k || 1), ang, alt === 1 && odd, false); return { M, x, y, sz: sz * (k || 1), sk }; };
    const fits = (q) => { const O = outlineOf(a).map((ring) => ring.map((p) => ap(q.M, p))); for (const ring of O) for (let i = 0; i < ring.length; i += Math.max(1, ring.length >> 5)) if (!inside(ring[i][0], ring[i][1])) return false;
      const ob = O.flat(); if (!ob.length) return inside(q.x, q.y); const x0 = Math.min(...ob.map((p) => p[0])), y0 = Math.min(...ob.map((p) => p[1])), x1 = Math.max(...ob.map((p) => p[0])), y1 = Math.max(...ob.map((p) => p[1]));
      return !rings.some((R) => R.some((p) => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 && inAny(p[0], p[1], O.length ? [O.sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0]] : []))); };
    const fit = L.fit || 'whole';
    const cell = Math.max(1, step), H = new Map(), hk = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);   // nearby copies only (thousands of tiny stamps stay fast)
    const near = (x, y, rad) => { const n = Math.ceil(rad / cell), cx0 = Math.floor(x / cell), cy0 = Math.floor(y / cell), res = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const b = H.get((cx0 + i) + ',' + (cy0 + j)); if (b) res.push(...b); } return res; };
    const put = (q) => { const k = hk(q.x, q.y); if (!H.has(k)) H.set(k, []); H.get(k).push(q); out.push(q); };
    const tiny = size < 6, quickFit = (q) => { const h = q.sz * 0.5; return [[0, 0], [h, h], [-h, h], [h, -h], [-h, -h]].every(([dx, dy]) => inside(q.x + dx, q.y + dy)) && segD(q.x, q.y) > h * 0.95; };   // tiny copies: their box inside, clear of the edge
    if (fit === 'rings') {   // Rings: the space's own outline shrunk ring by ring to the middle, stamps on every ring, sized from the edge in (a heart made of nothing but hearts)
      const O = rings.slice().sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0]; let cx = 0, cy = 0, A2 = 0;
      for (let i = 0, j = O.length - 1; i < O.length; j = i++) { const f = O[j][0] * O[i][1] - O[i][0] * O[j][1]; A2 += f; cx += (O[j][0] + O[i][0]) * f; cy += (O[j][1] + O[i][1]) * f; } cx /= 3 * A2 || 1; cy /= 3 * A2 || 1;
      const Rr = O.reduce((t, p) => t + Math.hypot(p[0] - cx, p[1] - cy), 0) / O.length, s1 = L.sizeTo > 0 ? L.sizeTo : size, room = 1 + (L.gap == null ? 40 : L.gap) / 100, ramp = L.ramp || 'in';
      const szAt = (u) => ramp === 'tunnel' ? Math.max(L.sizeTo > 0 ? L.sizeTo : 0.6, size * (1 - Math.min(1, u))) : ramp === 'wave' ? size + (s1 - size) * Math.sin(Math.PI * Math.min(1, u)) : ramp === 'out' ? s1 + (size - s1) * Math.min(1, u) : size + (s1 - size) * Math.min(1, u);   // u: 0 = the edge, 1 = the middle
      let d = size * 0.75, k = 0;
      while (out.length < max && k < 400) { const u = d / Rr, sz = szAt(u), sc = (Rr - d) / Rr; if (sc <= 0) break;
        if (sc * Rr < sz * 0.6) { const q = place(cx, cy, 0, sz / size, out.length); if (!near(q.x, q.y, q.sz * 2).some((o2) => Math.hypot(o2.x - q.x, o2.y - q.y) < (o2.sz + q.sz) * 0.42)) put(q); break; }   // the middle: one copy
        const R2 = O.map((p) => [cx + (p[0] - cx) * sc, cy + (p[1] - cy) * sc]), per = walk(R2, 8, true).total, N = Math.max(3, Math.round(per / (sz * room)));
        walk(R2, N, true).pts.forEach((p, i) => { if (out.length >= max) return; const q = place(p.x, p.y, L.align === false ? 0 : Math.atan2(p.ty, p.tx) * 180 / Math.PI, sz / size, i + k); if (near(q.x, q.y, q.sz * 2).some((o2) => Math.hypot(o2.x - q.x, o2.y - q.y) < (o2.sz + q.sz) * 0.42)) return; put(q); });   // where rings crowd (a heart’s notch) the extra copies are left
        const nx = szAt((d + sz * room) / Rr); d += (sz + nx) / 2 * room; k++; }
      return out; }
    if (fit === 'border' || fit === 'both') {   // a row along the edges
      let src = rings; if (L.which === 'outer') src = [rings.slice().sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0]];
      const off = L.edge === 'outside' ? size * 0.75 : L.edge === 'on' ? 0 : -size * 0.75; let n = 0;   // 0.75: a copy turned any way (its box corner reaches 0.71 of its size) still clears the edge
      src.forEach((ring) => { const len = ring.reduce((t, p, i) => t + Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]), 0), N = Math.max(1, Math.floor(len / step));
        walk(ring, N, true).pts.forEach((p) => { if (out.length >= max) return; let nx = p.nx, ny = p.ny; const tx = p.x + nx * 2, ty = p.y + ny * 2; if (inside(tx, ty)) { nx = -nx; ny = -ny; }   // the normal pointing out of the space
          const X = p.x + nx * off, Y = p.y + ny * off;   // − = into the space, + = out of it
          const q = place(X, Y, L.align === false ? 0 : Math.atan2(p.ty, p.tx) * 180 / Math.PI, 1, n); if (L.edge !== 'on' && L.edge !== 'outside' && !(tiny ? quickFit(q) : fits(q))) return;   // just inside: a copy that would poke out (a sharp corner) is left out
          if (near(q.x, q.y, q.sz * 1.5).some((o) => Math.hypot(o.x - q.x, o.y - q.y) < (o.sz + q.sz) * 0.42)) return; put(q); n++; }); });
      if (fit === 'border') return out; }
    const keep = (q) => { if (fit === 'inlay') return inside(q.x, q.y) || outlineOf(a).some((ring) => ring.some((p) => { const w = ap(q.M, p); return inside(w[0], w[1]); }));
      if (!(tiny ? quickFit(q) : fits(q))) return false; if (fit === 'both' && segD(q.x, q.y) < size * 1.4) return false; return true; };
    const lay = L.layout || 'scatter', cand = [];
    if (lay === 'grid' || lay === 'brick') { let row = 0; for (let y = bx[1] - step; y <= bx[3] + step; y += step * (lay === 'brick' ? 0.87 : 1), row++) for (let x = bx[0] - step + (lay === 'brick' && row % 2 ? step / 2 : 0); x <= bx[2] + step; x += step) cand.push([x, y]); }
    else if (lay === 'golden') { const cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2, Rm = Math.hypot(bx[2] - bx[0], bx[3] - bx[1]) / 2 + step, c = step * 0.56; for (let i = 0; ; i++) { const rr = c * Math.sqrt(i); if (rr > Rm || i > 20000) break; const t = i * 2.39996323; cand.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); } }
    else { const tries = Math.min(400000, 60 * max), md = step * 0.92, G = new Map(), gk = (x, y) => Math.floor(x / md) + ',' + Math.floor(y / md), got = [];   // dart throwing with a grid: even, never touching
      for (let i = 0; i < tries && got.length < max * 3; i++) { const x = bx[0] + r() * (bx[2] - bx[0]), y = bx[1] + r() * (bx[3] - bx[1]), cx0 = Math.floor(x / md), cy0 = Math.floor(y / md); let ok = true;
        for (let a2 = -1; a2 <= 1 && ok; a2++) for (let b2 = -1; b2 <= 1 && ok; b2++) { const bk = G.get((cx0 + a2) + ',' + (cy0 + b2)); if (bk && bk.some((g) => Math.hypot(g[0] - x, g[1] - y) < md)) ok = false; }
        if (ok) { const k = gk(x, y); if (!G.has(k)) G.set(k, []); G.get(k).push([x, y]); got.push([x, y]); } } cand.push(...got); }
    const sh = L.shade && L.shade !== 'none';
    if (sh && L.shadePack !== false) {   // Size by light, packed: the spacing follows each copy's size, so small copies in the shadow sit close and the shape still reads
      const lo = Math.max(0.12, (L.shadeMin == null ? 15 : L.shadeMin) / 100), room = 1 + (L.gap == null ? 40 : L.gap) / 100, fs = Math.max(0.4, size * lo * room * 0.9), C2 = [];
      let row = 0; for (let y = bx[1] - fs; y <= bx[3] + fs; y += fs * (lay === 'grid' ? 1 : 0.87), row++) for (let x = bx[0] - fs + (lay !== 'grid' && row % 2 ? fs / 2 : 0); x <= bx[2] + fs; x += fs) { const jx = lay === 'scatter' ? (r() - 0.5) * fs * 0.8 : 0, jy = lay === 'scatter' ? (r() - 0.5) * fs * 0.8 : 0; if (fit !== 'inlay' && !inside(x + jx, y + jy)) continue; C2.push([x + jx, y + jy, shadeK(x + jx, y + jy)]); }
      C2.sort((m, n2) => n2[2] - m[2]); let n = 0;   // biggest first, then the smaller ones fill the gaps
      for (const [x, y] of C2) { if (out.length >= max) break; const q = place(x, y, 0, 1, n); if (near(q.x, q.y, size * room).some((o) => Math.hypot(o.x - q.x, o.y - q.y) < (o.sz + q.sz) / 2 * room * 0.95)) continue; if (keep(q)) { put(q); n++; } }
      return out; }
    let n = out.length; for (const [x, y] of cand) { if (out.length >= max) break; if (fit !== 'inlay' && !inside(x, y)) continue; const q = place(x, y, 0, 1, n);
      if (near(q.x, q.y, q.sz * 1.5).some((o) => Math.hypot(o.x - q.x, o.y - q.y) < (o.sz + q.sz) * 0.5 * (1 + Math.min(0, L.gap || 0) / 100) * 0.9)) continue; if (keep(q)) { put(q); n++; } }
    return out;
  }
  // the magic wand's maths: a filled mask (W × H, 1 = in) → outline rings on the 200 × 200 canvas (holes included), simplified
  function regionRings(mask, W, H, tol = 0.9) {
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x], out = new Map(), key = (x, y) => x * 100003 + y;
    const add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!out.has(k)) out.set(k, []); out.get(k).push([x1, y1]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)) {   // pixel sides facing outside, as directed edges (the region on one side)
      if (!at(x, y - 1)) add(x, y, x + 1, y); if (!at(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!at(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!at(x - 1, y)) add(x, y + 1, x, y); }
    const rings = [];
    for (const [k0, list] of out) while (list.length) { let cur = [Math.floor(k0 / 100003), k0 % 100003]; const ring = [cur]; let nx = list.pop();
      for (let guard = 0; guard < W * H * 4; guard++) { if (nx[0] === ring[0][0] && nx[1] === ring[0][1]) break; ring.push(nx); const L2 = out.get(key(nx[0], nx[1])); if (!L2 || !L2.length) break; nx = L2.pop(); }
      if (ring.length > 3) rings.push(ring); }
    const dp = (P) => { if (P.length < 3) return P; let md = 0, mi = 0; const [a, b] = [P[0], P[P.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], ll = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < P.length - 1; i++) { const d = Math.abs(dy * P[i][0] - dx * P[i][1] + b[0] * a[1] - b[1] * a[0]) / ll; if (d > md) { md = d; mi = i; } }
      return md > tol ? dp(P.slice(0, mi + 1)).slice(0, -1).concat(dp(P.slice(mi))) : [a, b]; };
    const sc = 200 / W;
    return rings.map((r) => { let far = 0, fd = -1; r.forEach((p, i) => { const d = (p[0] - r[0][0]) ** 2 + (p[1] - r[0][1]) ** 2; if (d > fd) { fd = d; far = i; } });
      const A = dp(r.slice(0, far + 1)), B = dp(r.slice(far).concat([r[0]])); return A.slice(0, -1).concat(B.slice(0, -1)).map(([x, y]) => [r2(x * sc), r2(y * sc)]); }).filter((r) => r.length > 2 && Math.abs(area(r)) > 1);
  }
  // the magic wand (browser): draw the recipe (minus the layers in opt.leave and every area), flood from the point, trace the space
  // → Promise<{ rings, cover } | { error }>; opt.close: gaps closed (1/400ths), opt.grow: − short of the lines / + under them
  async function wand(recipe, at, opt = {}) {
    if (typeof document === 'undefined') return { error: 'The magic wand needs a browser (it reads the drawn picture)' };
    const N = 400, sc = N / 200, close = Math.max(0, Math.round(opt.close == null ? 1 : opt.close)), grow = Math.round(opt.grow || 0), leave = new Set(opt.leave || []);
    const a = render({ ...recipe, layers: (recipe.layers || []).filter((M) => !leave.has(M.id) && M.type !== 'area') }, { final: true, room: 0 });   // the wand measures on the plain 200 frame
    const svg = `<svg xmlns="${NS}" viewBox="${a.vb.join(' ')}" width="${N}" height="${N}">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
    const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try { await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); } catch (e) { return { error: 'Could not read the design to pick from' }; } finally { URL.revokeObjectURL(url); }
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.drawImage(img, 0, 0, N, N); const px = g.getImageData(0, 0, N, N).data;
    const vx = a.vb[0], vy = a.vb[1], vs = a.vb[2] / 200;
    let wall = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) wall[i] = px[i * 4 + 3] > 40 ? 1 : 0;
    const spread = (m, by, on) => { let cur = m; for (let k = 0; k < by; k++) { const nx = cur.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (cur[i] === on) continue;
      if ((x > 0 && cur[i - 1] === on) || (x < N - 1 && cur[i + 1] === on) || (y > 0 && cur[i - N] === on) || (y < N - 1 && cur[i + N] === on)) nx[i] = on; } cur = nx; } return cur; };
    if (close) wall = spread(wall, close, 1);
    const sx = Math.round((at[0] - vx) / vs * sc), sy = Math.round((at[1] - vy) / vs * sc);
    if (sx < 0 || sy < 0 || sx >= N || sy >= N) return { error: 'Click inside the canvas' };
    if (wall[sy * N + sx]) return { error: 'That spot is on a line: click in an open space between the lines' };
    let fill = new Uint8Array(N * N); const st = [sy * N + sx]; fill[st[0]] = 1;
    while (st.length) { const i = st.pop(), x = i % N, y = (i / N) | 0; for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1]) if (j >= 0 && !fill[j] && !wall[j]) { fill[j] = 1; st.push(j); } }
    const back = close + grow; if (back > 0) fill = spread(fill, back, 1); else if (back < 0) fill = spread(fill, -back, 0);
    const rings = regionRings(fill, N, N).map((r) => r.map(([x, y]) => [r2(vx + x * vs), r2(vy + y * vs)]));
    return rings.length ? { rings, cover: Math.round(fill.reduce((t, v) => t + v, 0) / (N * N) * 100) } : { error: 'Nothing to pick there' };
  }
  // an Area layer's outline(s): band, corner, wedge, picked region, or the ring between two earlier layers
  function areaRings(L, byId) {
    const k = L.akind || 'band';
    if (k === 'band') { const a = (L.turn || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, h = Math.max(1, L.gap || 60) / 2, Lg = 600, cx = L.cx == null ? C : L.cx, cy = L.cy == null ? C : L.cy;
      return [[[cx - ux * Lg + nx * h, cy - uy * Lg + ny * h], [cx + ux * Lg + nx * h, cy + uy * Lg + ny * h], [cx + ux * Lg - nx * h, cy + uy * Lg - ny * h], [cx - ux * Lg - nx * h, cy - uy * Lg - ny * h]]]; }
    if (k === 'corner') { const i = L.inset || 0, A = Math.max(4, L.arm || 90), T = Math.min(A, Math.max(2, L.thick || 34)), c = L.corner || 'tl', fx = c[1] === 'r' ? -1 : 1, fy = c[0] === 'b' ? -1 : 1, ox = fx > 0 ? i : SZ - i, oy = fy > 0 ? i : SZ - i;
      const P = (L.solid ? [[0, 0], [A, 0], [A, A], [0, A]] : [[0, 0], [A, 0], [A, T], [T, T], [T, A], [0, A]]).map(([x, y]) => [ox + fx * x, oy + fy * y]); return [fy * fx < 0 ? P.reverse() : P]; }
    if (k === 'wedge') { const cx = L.cx == null ? C : L.cx, cy = L.cy == null ? C : L.cy, R = Math.max(2, L.rad || 95), r = Math.min(R - 1, Math.max(0, L.rin || 0)); let a1 = (L.a1 || 0) * Math.PI / 180, a2 = (L.a2 == null ? 60 : L.a2) * Math.PI / 180; if (a2 <= a1) a2 += TAU;
      const n = Math.max(8, Math.round((a2 - a1) / TAU * 96)), arc = (rr, from, to) => Array.from({ length: n + 1 }, (_, j) => { const t = from + (to - from) * j / n; return [cx + rr * Math.cos(t), cy + rr * Math.sin(t)]; });
      return [r > 0 ? arc(R, a1, a2).concat(arc(r, a2, a1)) : [[cx, cy]].concat(arc(R, a1, a2))]; }
    if (k === 'region') return Array.isArray(L.rings) ? L.rings.filter((r) => Array.isArray(r) && r.length > 2) : [];
    if (k === 'between') { const big = (id) => { const B = byId[id]; if (!B) return null; const rs = (B.parts || B.lines).filter((q) => q.c && q.p.length > 2); return rs.length ? rs.reduce((m, q) => Math.abs(area(q.p)) > Math.abs(area(m.p)) ? q : m).p : null; };
      const o = big(L.outer), n = big(L.inner); return o && n ? [o, n] : []; }
    return [];
  }
  const centroid = (R) => { let x = 0, y = 0; R.forEach((p) => { x += p[0]; y += p[1]; }); return [x / R.length, y / R.length]; };
  const boxOf = (rings) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; rings.forEach((R) => R.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); return [a, b, c, d]; };
  const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / ((dx * dx + dy * dy) || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const nearRing = (x, y, R, g) => { for (let i = 0; i < R.length; i++) if (distSeg(x, y, R[i], R[(i + 1) % R.length]) < g) return true; return false; };
  function patternLines(L, rings, avoid = []) {
    const out = [], [x0, y0, x1, y1] = boxOf(rings), outer = rings.slice().sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0], [cx, cy] = centroid(outer), r = rnd(L.seed || 1), N = Math.round(L.n || 8);
    const scaled = (s, m) => walk(outer, m, true).pts.map((q) => [cx + (q.x - cx) * s, cy + (q.y - cy) * s]);
    switch (L.kind) {
      case 'rings': for (let i = 0; i < N; i++) out.push({ p: scaled(1 - i / N, 240), c: true }); break;
      case 'tiles': { const g = L.gap || 9, sz = g * 0.8, lv = (L.level == null ? 60 : L.level) / 100, W = x1 - x0, H = y1 - y0;
        for (let y = y0 + g / 2; y < y1; y += g) for (let x = x0 + g / 2; x < x1; x += g) { if (!inAny(x, y, rings)) continue; const t = ((x1 - x) / W + (y - y0) / H) / 2, pk = Math.max(0, Math.min(1, (lv - t) / 0.3 + 0.5)); if (r() > pk) continue;
          const h = sz / 2; out.push({ p: [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]], c: true, fill: true, t: (x - x0) / W * 0.7 + (y - y0) / H * 0.3, o: 0.35 + 0.65 * pk * (0.6 + 0.4 * r()) }); } break; }
      case 'jigsaw': { const cols = Math.max(2, N), cw = (x1 - x0) / cols, rows = Math.max(2, Math.round((y1 - y0) / cw)), rh = (y1 - y0) / rows,
          K = [[0, 0], [0.35, 0], [0.4, 0.05], [0.38, 0.12], [0.34, 0.2], [0.36, 0.28], [0.44, 0.33], [0.5, 0.34], [0.56, 0.33], [0.64, 0.28], [0.66, 0.2], [0.62, 0.12], [0.6, 0.05], [0.65, 0]];
        const cut = (ax, ay, len, along, across, n) => { const P = []; for (let i = 0; i < n; i++) { const sg = r() < 0.5 ? 1 : -1, j = (r() - 0.5) * 0.12; K.forEach(([u, v]) => { const uu = i + (u === 0 ? 0 : u + j); P.push([ax + along[0] * uu * len + across[0] * v * len * sg, ay + along[1] * uu * len + across[1] * v * len * sg]); }); } P.push([ax + along[0] * n * len, ay + along[1] * n * len]); return P; };
        const keepIn = (P) => { let run = []; P.forEach((q) => { if (inAny(q[0], q[1], rings)) run.push(q); else { if (run.length > 1) out.push({ p: run, c: false }); run = []; } }); if (run.length > 1) out.push({ p: run, c: false }); };
        for (let j = 1; j < rows; j++) keepIn(roundOff(cut(x0, y0 + j * rh, cw, [1, 0], [0, 1], cols), false, 30));
        for (let i = 1; i < cols; i++) keepIn(roundOff(cut(x0 + i * cw, y0, rh, [0, 1], [1, 0], rows), false, 30));
        out.push(...rings.map((R) => ({ p: R, c: true }))); break; }
      case 'waves': case 'waves2': { const bands = L.kind === 'waves2' ? [y0 + (y1 - y0) * 0.16, y0 + (y1 - y0) * 0.84] : [(y0 + y1) / 2], g = L.gap || 6, A = L.amp == null ? 8 : L.amp, W = L.waves == null ? 1.5 : L.waves;
        bands.forEach((yc, bi) => { for (let i = 0; i < N; i++) { const P = [], yo = yc + (i - (N - 1) / 2) * g; for (let k = 0; k <= 160; k++) { const t = k / 160; P.push([x0 + (x1 - x0) * t, yo + A * Math.sin(TAU * W * t + (bi ? Math.PI : 0) + i * (L.twist || 0) / 100)]); } out.push({ p: P, c: false }); } }); break; }
      case 'spiral': { const m = 160, R = walk(outer, m, true).pts, P = []; for (let k = 0; k <= N * m; k++) { const q = R[k % m], s = 1 - k / (N * m) * 0.97; P.push([cx + (q.x - cx) * s, cy + (q.y - cy) * s]); } out.push({ p: P, c: false }); break; }
      case 'labyrinth': { const m = 240; for (let i = 0; i < N; i++) { const s = 1 - i / N, ring = scaled(s, m), g0 = Math.floor(r() * m), gl = Math.max(4, Math.round(m * 0.06)), P = [];
          for (let k = gl; k < m; k++) P.push(ring[(g0 + k) % m]); out.push({ p: P, c: false });
          if (i < N - 1) { const k = (g0 + Math.floor(m / 2) + Math.floor((r() - 0.5) * m * 0.3)) % m, s2 = 1 - (i + 1) / N, a = ring[k], q = walk(outer, m, true).pts[k]; out.push({ p: [a, [cx + (q.x - cx) * s2, cy + (q.y - cy) * s2]], c: false }); } } break; }
      case 'maze': case 'hilbert': {
        let ord = Math.max(2, Math.min(7, N)), cells = L.kind === 'hilbert' ? 1 << ord : Math.max(6, Math.min(70, N * 4)), sz = Math.max(x1 - x0, y1 - y0) / cells, ox = (x0 + x1) / 2 - sz * cells / 2, oy = (y0 + y1) / 2 - sz * cells / 2;
        const cen = (i, j) => [ox + (i + 0.5) * sz, oy + (j + 0.5) * sz], inside = (i, j) => { const [x, y] = cen(i, j); if (!inAny(x, y, rings)) return false; const g = (L.avoidGap == null ? 3 : L.avoidGap) + sz * 0.5; return !avoid.some((R) => pip(x, y, R) || (g > 0 && nearRing(x, y, R, g))); };
        if (L.kind === 'hilbert') { const d2xy = (d) => { let x = 0, y = 0, t = d; for (let s2 = 1; s2 < cells; s2 *= 2) { const rx = 1 & (t / 2), ry = 1 & (t ^ rx); if (ry === 0) { if (rx === 1) { x = s2 - 1 - x; y = s2 - 1 - y; } [x, y] = [y, x]; } x += s2 * rx; y += s2 * ry; t = Math.floor(t / 4); } return [x, y]; };
          let cur = []; for (let d = 0; d < cells * cells; d++) { const [i, j] = d2xy(d); if (inside(i, j)) cur.push(cen(i, j)); else { if (cur.length > 1) out.push({ p: cur, c: false }); cur = []; } } if (cur.length > 1) out.push({ p: cur, c: false }); }
        else { const seen = new Set(), K = (i, j) => i * 1000 + j, cand = []; for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) if (inside(i, j)) cand.push([i, j]);
          cand.forEach(([si, sj]) => { if (seen.has(K(si, sj))) return; seen.add(K(si, sj)); const st = [[si, sj]], path = [cen(si, sj)];   // a winding corridor tree (depth first), drawn as runs
            while (st.length) { const [i, j] = st[st.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cells && b < cells && !seen.has(K(a, b)) && inside(a, b));
              if (!nb.length) { st.pop(); if (path.length > 1) out.push({ p: path.splice(0), c: false }); if (st.length) { const t2 = st[st.length - 1]; path.push(cen(t2[0], t2[1])); } continue; }
              const [a, b] = nb[Math.floor(r() * nb.length)]; seen.add(K(a, b)); st.push([a, b]); path.push(cen(a, b)); } if (path.length > 1) out.push({ p: path, c: false }); }); }
        break; }
      case 'koch': { const ord = Math.max(0, Math.min(5, N - 1)), R0 = Math.min(x1 - x0, y1 - y0) / 2 * 0.95; let P = [0, 1, 2].map((k) => [cx + R0 * Math.cos(-Math.PI / 2 + k * TAU / 3), cy + R0 * Math.sin(-Math.PI / 2 + k * TAU / 3)]);
        for (let o = 0; o < ord; o++) { const Q = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = (b[0] - a[0]) / 3, dy = (b[1] - a[1]) / 3, p1 = [a[0] + dx, a[1] + dy], p2 = [a[0] + 2 * dx, a[1] + 2 * dy], pk = [p1[0] + dx * 0.5 + dy * 0.866, p1[1] + dy * 0.5 - dx * 0.866]; Q.push(a, p1, pk, p2); }); P = Q; }
        out.push({ p: P, c: true }); break; }
      case 'dotfill': {   // sunflower packing (golden angle): beads fill the shape; colour runs from the middle out
        const R0 = Math.hypot(x1 - x0, y1 - y0) / 2, step = Math.max(0.5, (L.w || 1) * 2.3), m = Math.min(6000, Math.round(Math.PI * R0 * R0 / (step * step * 0.866))), ga = Math.PI * (3 - Math.sqrt(5));
        for (let k = 0; k < m; k++) { const rr = step * 0.95 * Math.sqrt(k), a = k * ga, x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a); if (rr > R0) break; if (y < y1 - (y1 - y0) * (L.level == null ? 100 : L.level) / 100) continue; if (inAny(x, y, rings)) out.push({ p: [[x, y]], t: L.level < 100 ? (y1 - y) / ((y1 - y0) || 1) : rr / R0 }); }
        break; }
      case 'sunburst': { const m = Math.max(6, N * 3), gap = (L.gap || 10); walk(outer, m, true).pts.forEach((q) => { const l = Math.hypot(q.tx, q.ty) || 1, nx = q.ty / l, ny = -q.tx / l, sg = area(outer) < 0 ? -1 : 1; out.push({ p: [[q.x + nx * sg * gap * 0.3, q.y + ny * sg * gap * 0.3], [q.x + nx * sg * gap * 1.6, q.y + ny * sg * gap * 1.6]], c: false }); }); break; }
    }
    return out; }

  const LAYERS = {
    shape: { l: 'Maths shape', tip: 'A maths outline: polygon, star, ellipse, superformula, heart, rounded square, gear, flower or Reuleaux. Also a track and a line for the others',
      s: [['shape', 'Shape', 'select', 0, 0, SHAPES, 'Which outline'], ['n', 'Sides / points', 'range', 3, 24, 1, 'Sides, points, teeth or lobes'], ['inner', 'Inner', 'range', 5, 100, 1, 'Star and gear depth, flower inner size, in %'], ['aspect', 'Aspect', 'range', 20, 100, 1, 'Ellipse: height in % of the width'],
        ['n1', 'n1', 'range', 0.2, 8, 0.1, 'Superformula n1 (roundness)'], ['n2', 'n2', 'range', 0.2, 8, 0.1, 'Superformula n2'], ['n3', 'n3', 'range', 0.2, 8, 0.1, 'Superformula n3'], ...PLACE, ...STYLE, ...LOOK],
      d: { shape: 'polygon', n: 6, inner: 45, aspect: 70, n1: 1, n2: 1.7, n3: 1.7, size: 160, cx: 100, cy: 100, turn: 0, col: '#2453c7', w: 2, fill: false, op: 100, ...LOOKD } },
    art: { l: 'Art (clip art, decoration…)', tip: 'Any art: a decoration (every section), a picture, something Kept or an SVG file. Its outline can be a Spirograph track, a line to follow or a boolean side',
      s: [['src', 'Art', 'src', 0, 0, 0, 'The art: pick a decoration, picture, Kept item or SVG file'], ...PLACE, ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %'], ['show', 'Show it', 'check', 0, 0, 0, 'Draw the art itself (off: only its outline is used by other layers)']],
      d: { src: { kind: 'deco', fam: 'georose', seed: 3 }, size: 120, cx: 100, cy: 100, turn: 0, op: 100, show: true } },
    spiro: { l: 'Spirograph (shaped)', tip: 'A gear rolls inside, outside or along the outline of another layer (any shape, a picture’s outline, a heart, a letter…), counted in teeth; its pens draw the line',
      s: [['base', 'Track', 'layer', 0, 0, 0, 'The layer whose outline is the track the gear rolls on'], ['smooth', 'Round off', 'range', 0, 100, 1, 'Smooth the line first (a picture’s outline, sharp corners): 0 = exactly as it is'], ['side', 'Side', 'select', 0, 0, { inside: 'Inside the track', outside: 'Outside the track', on: 'Along the track (centre on it)' }, 'Where the gear rolls'],
        ['teeth', 'Track teeth', 'range', 12, 240, 1, 'Teeth round the track'], ['gearT', 'Gear teeth', 'range', 4, 200, 1, 'Teeth round the gear: track and gear teeth decide how many laps before the line closes'],
        ['gear', 'Gear shape', 'select', 0, 0, GEARS, 'The rolling gear’s shape'], ['gearN', 'Gear sides', 'range', 3, 12, 1, 'Polygon gear: sides'], ['gsrc', 'Gear art', 'src', 0, 0, 0, '“The shape of an art”: which art the gear is shaped like'],
        ['pen', 'Pen hole', 'range', 0, 150, 1, 'How far from the gear’s centre the pen is, in % of its radius (over 100: outside the gear)'], ['penAng', 'Pen angle', 'range', -180, 180, 1, 'Where round the gear the pen starts'],
        ['pens', 'More pens', 'range', 0, 5, 1, 'Extra pens, spread round the gear at the same hole'], ['laps', 'Laps', 'range', 0, 40, 1, 'Laps round the track (0 = until the line closes)'], ...STYLE],
      d: { base: '', smooth: 0, side: 'inside', teeth: 96, gearT: 42, gear: 'round', gearN: 5, gsrc: null, pen: 75, penAng: 0, pens: 0, laps: 0, col: '#8e4ec6', w: 0.8, fill: false, op: 100, ...LOOKD } },
    follow: { l: 'Follow a line (stamps)', tip: 'Copies of an art (or a maths shape) along the lines of another layer: aligned to it or not, pushed off it, scattered, sized by a wave, every other one mirrored',
      s: [['base', 'Line', 'layer', 0, 0, 0, 'The layer whose lines the stamps follow (an outline, a Spirograph line…)'], ['src', 'Stamp', 'src', 0, 0, 0, 'The art stamped along the line'], ['smooth', 'Round off', 'range', 0, 100, 1, 'Smooth the line first (a picture’s outline, sharp corners): 0 = exactly as it is'], ['n', 'Copies', 'range', 1, 200, 1, 'How many along each line (when Gap is 0)'], ['gap', 'Gap', 'range', 0, 400, 5, 'Space the copies by their own size instead of a count: 100 = touching, 200 = one copy’s room between (0 = use Copies)'], ['size', 'Size', 'range', 1, 255, 0.5, 'How big each copy is: from 1 (tiny detail) to 255'],
        ['offset', 'Off the line', 'range', -60, 60, 1, 'Pushed out (+) or in (−) from the line'], ['scatter', 'Scatter', 'range', 0, 60, 1, 'Random push off the line'], ['drift', 'Drift', 'range', 0, 100, 1, 'Random slide along the line, in % of the gap'],
        ['align', 'Follow the turn', 'check', 0, 0, 0, 'Each copy turns with the line (off: all upright)'], ['turn', 'Turn', 'range', -180, 180, 1, 'Each copy turned, in degrees'], ['rotJ', 'Turn jitter', 'range', 0, 180, 1, 'Random turn'], ['sizeJ', 'Size jitter', 'range', 0, 90, 1, 'Random size, in %'],
        ['wave', 'Size wave', 'range', 0, 90, 1, 'Sizes rise and fall along the line, in %'], ['waveN', 'Waves', 'range', 1, 12, 1, 'Rises along the line'], ['alt', 'Every other', 'select', 0, 0, { 0: 'The same', 1: 'Mirrored', 2: 'Upside down', 3: 'Smaller', 4: 'Pushed out' }, 'What every other copy does'],
        ['from', 'Start at', 'range', 0, 100, 1, 'Where along the line the stamps start, in % (0 = the line’s start; on a ring: at the right, going round)'], ['span', 'Part of the line', 'range', 1, 100, 1, 'How much of the line gets stamps, in %: 100 = all of it, 25 = a cluster (a corner bunch, a bouquet at the bottom)'],
        ['sizeTo', 'Grow to', 'range', 0, 255, 0.5, 'Grow along the line: the copies start at Size and end at this size (e.g. 1.5 → 60: a heart drawn in stamps that swell as it goes). 0 = off'], ['growCurve', 'Grow curve', 'range', -100, 100, 1, '0 = steady growth; − = grows fast at first; + = stays small, then swells at the end'],
        ['taper', 'Taper', 'range', 0, 100, 1, 'Smaller towards the ends of the part (a spray that thins out), in %'], ['opJ', 'Fade jitter', 'range', 0, 80, 1, 'Some copies paler than others (a watercolour depth), in %'],
        ['twin', 'Twin', 'select', 0, 0, { none: 'Just this', mirror: 'Mirrored copy (left ↔ right)', turn: 'Turned copy (opposite corner)', four: 'All four ways' }, 'A copy of the stamps across the middle: matching corner bunches without a second layer'],
        ['which', 'Lines', 'select', 0, 0, { outer: 'The outer line', all: 'Every line' }, 'Which of the layer’s lines'], ['seed', 'Seed', 'range', 1, 999, 1, 'The random numbers (the same seed: the same result)'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']],
      d: { base: '', smooth: 0, src: { kind: 'deco', fam: 'pstar', seed: 1 }, from: 0, span: 100, taper: 0, opJ: 0, twin: 'none', n: 16, gap: 0, size: 20, offset: 0, scatter: 0, drift: 0, align: true, turn: 0, rotJ: 0, sizeJ: 0, wave: 0, waveN: 3, alt: 0, which: 'outer', seed: 1, op: 100 } },
    fill: { l: 'Fill with stamps (paw prints, books…)', tip: 'Copies of any art (paw prints, books, flowers, a picture…) filling a space: an Area (a picked region, band, corner, frame) or any shape. Whole copies only, cut at the edge like an inlay, along the border, or a border row plus the middle',
      s: [['base', 'Space', 'layer', 0, 0, 0, 'The layer whose space gets filled: an Area (a magic-wand pick, band, corner, frame) or a shape; holes stay empty'], ['src', 'Stamp', 'src', 0, 0, 0, 'The art copied into the space'],
        ['fit', 'Fit', 'select', 0, 0, { whole: 'Whole only (no copy cut by the edge)', inlay: 'Inlay (cut at the edge, like tiles behind a frame)', border: 'Follow the border (a row along the edge)', both: 'Border row plus whole copies in the middle', rings: 'Rings: the outline shrunk ring by ring to the middle (a heart made of hearts)' }, 'How the copies meet the edge'], ['sizeTo', 'Middle size', 'range', 0, 255, 0.5, 'Rings: the copies’ size at the middle (Size is at the edge), so the rings go small to large or large to small. 0 = the same size'], ['shade', 'Size by light', 'select', 0, 0, { none: 'Off (all the same size)', dome: 'Dome (big in the middle, a bulge)', bowl: 'Bowl (big at the edge, a dip)', pillow: 'Pillow (small at the edges)', ball: 'Lit ball (light from the top left)', ripple: 'Ripples (rings in the water)', wave: 'Waves (folds across)', slope: 'Slope (small at the top, big at the bottom)' }, 'A 3D look from size alone: big copies read as light or near, small ones as shadow or far (like halftone dots). Works best with a tight Grid or Brick'], ['shadeMin', 'Smallest', 'range', 0, 100, 1, 'Size by light: the smallest copies, in % of Size (0 = they vanish)'], ['shadeN', 'Ripples / folds', 'range', 1, 12, 1, 'Size by light: how many ripples or folds'], ['shadeFlip', 'Turn light round', 'check', 0, 0, 0, 'Size by light: swap big and small (a dome becomes a dent)'], ['shadePack', 'Pack small ones close', 'check', 0, 0, 0, 'Size by light: the spacing follows each copy’s size, so the small ones in the shadow sit close and the shape still reads (off: one even grid)'], ['shadeTone', 'Shadow tone', 'range', 0, 100, 1, 'Size by light: copies in the shadow also get darker (0 = size only)'], ['shadeFade', 'Fade, not darken', 'check', 0, 0, 0, 'Size by light: shadow copies turn see-through instead of darker'], ['colMode', 'Colour by light', 'select', 0, 0, { off: 'Off (the art’s own colours)', tint: 'Tint (the art’s shading kept, recoloured)', solid: 'Solid (flat colour shapes)' }, 'Size by light: the copies take a colour from the shadow colour to the light colour, so colour shades with size'], ['colLo', 'Shadow colour', 'color', 0, 0, 0, 'Colour by light: the colour in the deepest shadow'], ['colHi', 'Light colour', 'color', 0, 0, 0, 'Colour by light: the colour in full light'],
        ['hideBase', 'Only the stamps', 'check', 0, 0, 0, 'Hide the shape it fills: only the copies show (a heart made of nothing but hearts)'], ['ramp', 'Ring sizes', 'select', 0, 0, { in: 'Edge → middle (Size to Middle size)', out: 'Middle → edge (swapped)', wave: 'Edge and middle at Size, Middle size half-way', tunnel: 'Tunnel (each ring shrinks with its size: true perspective, rings crowd to the middle)' }, 'Rings: how the size changes from ring to ring'],
        ['layout', 'Spacing', 'select', 0, 0, { scatter: 'Natural scatter (even, never touching)', grid: 'Grid', brick: 'Brick rows (every other row shifted)', golden: 'Golden spiral (sunflower seeds)' }, 'How the copies are spread through the space'],
        ['size', 'Size', 'range', 1, 255, 0.5, 'How big each copy is, on the 200 × 200 canvas: 1 = a tiny detail (thousands of copies), 255 = one giant copy cut by the edge'], ['gap', 'Room', 'range', -40, 200, 1, 'Space between copies, in % of their size (0 = just touching, − = overlapping)'],
        ['edge', 'Border side', 'select', 0, 0, { inside: 'Just inside the edge', on: 'On the edge', outside: 'Just outside the edge' }, 'Follow the border: where the row sits'], ['align', 'Turn with the edge', 'check', 0, 0, 0, 'Border copies turn to follow the edge (paw prints walking it); off: all upright (books on a line)'],
        ['which', 'Edges', 'select', 0, 0, { all: 'Every edge (round holes too)', outer: 'The outer edge only' }, 'Follow the border: which edges get a row'],
        ['turn', 'Turn', 'range', -180, 180, 1, 'Every copy turned, in degrees'], ['rotJ', 'Turn jitter', 'range', 0, 180, 1, 'Random turn per copy (a natural scatter of prints)'], ['sizeJ', 'Size jitter', 'range', 0, 60, 1, 'Random size per copy, in %'],
        ['alt', 'Every other', 'select', 0, 0, { 0: 'The same', 1: 'Mirrored (left and right prints)', 2: 'Upside down' }, 'What every other copy does'], ['max', 'At most', 'range', 1, 5000, 1, 'Most copies (tiny stamps can make thousands)'],
        ['seed', 'Seed', 'range', 1, 999, 1, 'The random numbers (the same seed: the same result)'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']],
      d: { base: '', src: { kind: 'deco', fam: 'paw', seed: 3 }, fit: 'whole', layout: 'scatter', size: 22, gap: 40, edge: 'inside', align: true, which: 'all', turn: 0, rotJ: 0, sizeJ: 0, alt: 0, max: 300, seed: 1, op: 100, sizeTo: 0, ramp: 'in', shade: 'none', shadeMin: 15, shadeN: 3, shadeFlip: false, shadePack: true, shadeTone: 0, shadeFade: false, colMode: 'off', colLo: '#1e3a8a', colHi: '#f59e0b', hideBase: false } },
    fractal: { l: 'Fractal (grow on itself)', tip: 'An art grown on its own outline: copies round it, then copies round those, smaller each generation',
      s: [['src', 'Art', 'src', 0, 0, 0, 'The art that grows'], ['gens', 'Generations', 'range', 1, 4, 1, 'How many generations'], ['n', 'Copies', 'range', 2, 16, 1, 'Copies round each one'], ['decay', 'Smaller by', 'range', 15, 80, 1, 'Each generation’s size, in % of the one before'],
        ['place', 'Where', 'select', 0, 0, { on: 'On the outline', outside: 'Outside it', inside: 'Inside it' }, 'Where the copies sit on the outline'], ['spin', 'Spin', 'range', -90, 90, 1, 'Each generation turned a bit more'], ...PLACE.slice(0, 3), ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']],
      d: { src: { kind: 'deco', fam: 'georose', seed: 5 }, gens: 2, n: 6, decay: 40, place: 'on', spin: 0, size: 80, cx: 100, cy: 100, op: 100 } },
    area: { l: 'Area (between lines, corner, frame)', tip: 'An area to draw in: a band between two lines, a corner where two lines meet, a wedge between two lines from a point, or the ring between two shapes (a frame). Other layers keep to it (Keep it to) or use it as a track',
      s: [['akind', 'Area', 'select', 0, 0, { band: 'Band between two lines', corner: 'Corner (two lines meeting)', wedge: 'Wedge (two lines from a point)', between: 'Between two shapes (a ring, a frame)', region: 'Picked region (magic wand: click inside the design)' }, 'What kind of area'],
        ['pick', 'Region', 'pick', 0, 0, 0, 'Picked region: click inside any closed space of the design (between a corner’s lines and its decoration, inside a shape, round a picture…) and that exact space becomes the area'],
        ['close', 'Close gaps', 'range', 0, 8, 1, 'Picked region: lines that almost meet count as closed (in 1/400ths of the canvas); pick again after changing it'],
        ['grow', 'Edge', 'range', -6, 6, 1, 'Picked region: 0 = up to the lines; − = stop short of them, + = run under them a little; pick again after changing it'],
        ['gap', 'Band width', 'range', 4, 200, 1, 'Band: how far apart the two lines are'], ['cx', 'Across', 'range', 0, 200, 1, 'Band and wedge: where across (100 = the middle)'], ['cy', 'Down', 'range', 0, 200, 1, 'Band and wedge: where down (100 = the middle)'],
        ['turn', 'Angle', 'range', -180, 180, 1, 'Band: the lines’ angle (0 = across, 90 = up and down)'],
        ['corner', 'Corner', 'select', 0, 0, { tl: 'Top left', tr: 'Top right', bl: 'Bottom left', br: 'Bottom right' }, 'Corner: which corner of the canvas'], ['arm', 'Arm length', 'range', 10, 200, 1, 'Corner: how far each line runs from the corner'],
        ['thick', 'Arm width', 'range', 4, 120, 1, 'Corner: how wide each arm of the corner is'], ['inset', 'In from the edge', 'range', 0, 80, 1, 'Corner: how far in from the canvas edge'], ['solid', 'Filled corner', 'check', 0, 0, 0, 'Corner: the whole square between the two lines (off: just the L of the two arms)'],
        ['a1', 'From angle', 'range', -180, 180, 1, 'Wedge: the first line’s angle (0 = right, 90 = down)'], ['a2', 'To angle', 'range', -180, 180, 1, 'Wedge: the second line’s angle'], ['rad', 'Reach', 'range', 10, 200, 1, 'Wedge: how far the lines reach'], ['rin', 'Inner reach', 'range', 0, 190, 1, 'Wedge: leave the middle empty this far out (0 = from the point)'],
        ['outer', 'Outer shape', 'layer', 0, 0, 0, 'Between: the outer shape'], ['inner', 'Inner shape', 'layer', 0, 0, 0, 'Between: the inner shape (the area is between the two)'],
        ['show', 'Show the guide', 'check', 0, 0, 0, 'Draw the area as a faint dashed guide while you work (never saved: finished art leaves it out)'], ['col', 'Guide colour', 'color', 0, 0, 0, 'The guide’s colour']],
      d: { akind: 'band', gap: 60, cx: 100, cy: 100, turn: 0, corner: 'tl', arm: 90, thick: 34, inset: 8, solid: false, close: 1, grow: 0, rings: null, at: null, a1: -60, a2: 60, rad: 95, rin: 0, outer: '', inner: '', show: true, col: '#94a3b8' } },
    finish: { l: 'Paper & finish (grain, foil, letterpress, watercolour…)', tip: 'A finish for one layer (foil, letterpress, emboss, watercolour, chalk, risograph) or the whole picture (paper, aged paper, grain, kraft, canvas, halftone dots): made with SVG filters, so it stays sharp at any size',
      s: [['look', 'Finish', 'select', 0, 0, { paper: 'Paper (under everything)', aged: 'Aged paper (stains and dark edges)', kraft: 'Kraft card', canvas: 'Canvas weave', grain: 'Film grain (over everything)', dots: 'Halftone dots (over everything)', foil: 'Foil (metal shine on a layer)', letterpress: 'Letterpress (pressed into the paper)', emboss: 'Emboss (raised)', watercolour: 'Watercolour (soft bleed, dark rims)', chalk: 'Chalk (broken, dusty)', riso: 'Risograph (grainy ink, slightly off)' }, 'What kind of finish'],
        ['base', 'On layer', 'layer', 0, 0, 0, 'The layer the finish is applied to (foil, letterpress, emboss, watercolour, chalk, risograph); paper and grain use the whole picture'],
        ['amt', 'Strength', 'range', 0, 100, 1, 'How strong the finish is'], ['col', 'Colour', 'color', 0, 0, 0, 'Paper colour, or the foil metal'], ['scale', 'Fine ↔ coarse', 'range', -100, 100, 1, 'Grain / fibre / weave size: 0 = normal, − finer, + coarser'], ['wob', 'Edge wobble', 'range', 0, 100, 1, 'Watercolour, chalk, risograph: wavy, uneven edges (0 = none)'], ['seed', 'Seed', 'range', 1, 999, 1, 'Another random texture']],
      d: { look: 'paper', base: '', amt: 50, col: '#f4ead5', scale: 0, wob: 0, seed: 1 } },
    boolean: { l: 'Boolean (join, cut, cross)', tip: 'Two layers’ outlines joined (unite), cut (minus), crossed (intersect) or overlapped (exclude): true outlines, ready to cut or fill',
      s: [['a', 'First', 'layer', 0, 0, 0, 'The first layer'], ['b', 'Second', 'layer', 0, 0, 0, 'The second layer'], ['bop', 'How', 'select', 0, 0, { unite: 'Unite (join)', minus: 'Minus (first without the second)', intersect: 'Intersect (only where both are)', exclude: 'Exclude (where only one is)' }, 'The operation'],
        ['hide', 'Hide the two', 'check', 0, 0, 0, 'Hide the two layers it is made from (they are still used)'], ...STYLE],
      d: { a: '', b: '', bop: 'minus', hide: true, col: '#0f766e', w: 1.2, fill: true, op: 100 } },
    brush: { l: 'Brush style (paint any line)', tip: 'Re-stroke the lines of another layer with a natural-media brush (sumi-e, calligraphy, copperplate, sable, dry bristle, charcoal, chalk, reed pen, watercolour, palette knife, dip pen, pencil, freehand): traced on top, or replacing them',
      s: [['base', 'Lines of', 'layer', 0, 0, 0, 'The layer whose lines get the brush (a shape, a Spirograph, an art’s outline, stamps…)'], ['brush', 'Brush', 'brushes', 0, 0, 0, 'Which brush'],
        ['bw', 'Width', 'range', 0.3, 30, 0.1, 'The brush’s widest part, on the 200 × 200 canvas'], ['col', 'Paint', 'color', 0, 0, 0, 'The paint colour'],
        ['char', 'Character', 'range', 0, 100, 1, 'How much hand: 0 = a calm, even painted line; 100 = every flick, whip, splatter and ink run-out'], ['pieces', 'Strokes', 'range', 0, 60, 1, 'Paint each line as this many overlapping strokes, like a hand would (0 = one stroke per line)'],
        ['bmode', 'How', 'select', 0, 0, { trace: 'Trace (on top of the lines)', replace: 'Replace (the lines become brush strokes)' }, 'Keep the lines under the brush strokes, or swap them'],
        ['which', 'Lines', 'select', 0, 0, { all: 'Every line', outer: 'The outer line' }, 'Which of the layer’s lines'], ['seed', 'Hand', 'range', 1, 999, 1, 'The hand’s variation (the same number: the same strokes)'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']],
      d: { base: '', brush: 'sumie', bw: 4, col: '#0f172a', char: 30, pieces: 0, bmode: 'trace', which: 'all', seed: 1, op: 100 } },
    knock: { l: 'Knockout (font-style holes)', tip: 'Every outline of one or two layers in ONE shape, the way a font letter is made: where they overlap it turns see-through, then solid again, then see-through (the hole in an o or an 8). Stamps, fractal copies, Spirograph loops, shapes, art outlines, text…',
      s: [['base', 'Layer', 'layer', 0, 0, 0, 'The layer whose outlines make the shape'], ['base2', 'And layer', 'layer', 0, 0, 0, 'Optional second layer, mixed into the same shape'],
        ['rule', 'Holes', 'select', 0, 0, { evenodd: 'Alternate (odd overlaps solid, even see-through, like fonts)', xor: 'True outlines (exclude: cut-ready, every overlap a hole)', nonzero: 'None (overlaps stay solid: one silhouette)' }, 'How overlaps are filled'],
        ['hide', 'Hide the source', 'check', 0, 0, 0, 'Hide the layers it is made from (they are still used)'], ...STYLE],
      d: { base: '', base2: '', rule: 'evenodd', hide: true, col: '#1e293b', w: 0, fill: true, op: 100 } },
    pattern: { l: 'Pattern lines (rings, maze, labyrinth…)', tip: 'Lines that fill a shape (or the whole canvas): rings shrinking to the centre, a spiral, a round labyrinth, a winding maze, a Hilbert curve, a Koch snowflake or a sunburst. With beads and rainbow colours they make neon line art',
      s: [['base', 'Fill', 'layer', 0, 0, 0, 'The layer whose outline is filled; (none) = the whole canvas'], ['kind', 'Pattern', 'select', 0, 0, { rings: 'Rings (shrinking copies)', spiral: 'Spiral (the outline winding in)', labyrinth: 'Labyrinth (rings with gaps)', maze: 'Maze / circuit (winding paths)', hilbert: 'Hilbert curve (space filling)', koch: 'Koch snowflake', sunburst: 'Sunburst (rays round the outline)', dotfill: 'Bead fill (sunflower packing)', waves: 'Wavy lines (a staff: a path for notes, hearts…)', tiles: 'Tile mosaic (fading out across)', jigsaw: 'Jigsaw puzzle', waves2: 'Wavy lines top and bottom (two staffs)' }, 'Which pattern'], ['amp', 'Wave height', 'range', 0, 40, 1, 'Wavy lines: how high the waves rise and fall'], ['waves', 'Waves across', 'range', 0, 6, 0.25, 'Wavy lines: how many waves from side to side'], ['twist', 'Fan out', 'range', -100, 100, 1, 'Wavy lines: each line’s wave a little later than the one above (0 = all parallel)'],
        ['n', 'Count / order', 'range', 1, 24, 1, 'Rings, spiral turns, labyrinth rings, maze size, Hilbert order (2–7), Koch order or ray groups'], ['gap', 'Ray length', 'range', 2, 40, 0.5, 'Sunburst: how long the rays are'], ['seed', 'Seed', 'range', 1, 999, 1, 'The maze and labyrinth gaps (the same number: the same pattern)'], ['avoid', 'Go round', 'layers', 0, 0, 0, 'Maze and Hilbert: the paths go round the shapes of the ticked layers (no beads cut off), leaving a gap'], ['avoidGap', 'Gap round them', 'range', 0, 20, 0.5, 'How much room the paths leave round those shapes'], ['level', 'Fill level', 'range', 0, 100, 1, 'Bead fill: how full, from the bottom up, in % (a pile of beads in a drop or a glass)'],
        ['col', 'Colour', 'color', 0, 0, 0, 'The lines’ colour (when not rainbow)'], ['w', 'Line', 'range', 0.2, 6, 0.05, 'Line weight (bead size)'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %'], ...LOOK],
      d: { base: '', kind: 'maze', n: 8, gap: 10, seed: 1, avoid: [], avoidGap: 3, level: 100, col: '#22d3ee', w: 0.9, op: 100, ...LOOKD, look: 'dots', hue: 'each' } },
    text: { l: 'Text and special characters', tip: 'Words and special characters (★ ✿ ❦ ∞ ♪ …) in the bundled fonts: straight, or round the outline of another layer',
      s: [['text', 'Text', 'text', 0, 0, 0, 'The words (add special characters from the list)'], ['font', 'Font', 'font', 0, 0, 0, 'One of the bundled fonts'], ['fsize', 'Size', 'range', 4, 120, 1, 'Letter size'], ['bold', 'Bold', 'check', 0, 0, 0, 'Bold letters'],
        ['base', 'Round', 'layer', 0, 0, 0, 'Set it round this layer’s outline (none: straight)'], ['start', 'Start', 'range', -50, 50, 1, 'Where round the outline the text is centred: 0 = the top, ±50 = the bottom, in % of the way round'], ['repeat', 'Repeat', 'range', 1, 30, 1, 'Say it this many times round the outline'],
        ['spacing', 'Spacing', 'range', -5, 30, 0.5, 'Room between letters'], ['side', 'Side', 'select', 0, 0, { out: 'Outside the line', in: 'Inside the line' }, 'Letters stand on the line or hang inside it'], ...PLACE.slice(1), ['col', 'Colour', 'color', 0, 0, 0, 'The letters’ colour'], ['op', 'Opacity', 'range', 5, 100, 1, 'How see-through, in %']],
      d: { text: '★ ABDG ★', font: 'Cinzel', fsize: 22, bold: true, base: '', start: 0, repeat: 1, spacing: 2, side: 'out', cx: 100, cy: 100, turn: 0, col: '#1d2330', op: 100 } },
  };
  LAYERS.spiro.s.push(...LOOK);
  // every layer: Subtle ↔ Bold (0 = as designed), carried to the layers built on it unless turned off
  Object.values(LAYERS).forEach((def) => { def.s.push(['emph', 'Subtle ↔ Bold', 'range', -100, 100, 1, 'How strong this layer is: 0 = as designed; left = subtler (lighter colour, thinner lines, more see-through); right = bolder (deeper colour, heavier lines, solid)'],
    ['emphCarry', 'Also on what’s built on it', 'check', 0, 0, 0, 'The layers made from this one (stamps on its line, a Spirograph in it, its brush strokes, knockouts…) get the same Subtle ↔ Bold']); def.d.emph = 0; def.d.emphCarry = true;
    def.s.push(['clipTo', 'Keep it to', 'layers', 0, 0, 0, 'Keep this layer’s art inside (or outside) the outlines of the ticked layers; none ticked = free to go anywhere'],
      ['clipMode', 'Where', 'select', 0, 0, { inside: 'Inside that shape only', outside: 'Outside that shape only' }, 'Inside: cut off at the shape’s edge, like a picture in a frame. Outside: the shapes are left empty, the art only round them']);
    def.s.push(['clipCut', 'Cut for real', 'check', 0, 0, 0, 'Cut the lines at the edge: true outlines, nothing hidden (clean files, cutting machines, laser). Off: the overflow is only hidden. Works on maths shapes, Spirographs and booleans with plain lines']);
    def.d.clipTo = []; def.d.clipMode = 'inside'; def.d.clipCut = false;
    def.s.push(['blend', 'Blend', 'select', 0, 0, { normal: 'Normal (covers what is below)', multiply: 'Multiply (darkens, like ink)', screen: 'Screen (lightens, like light)', overlay: 'Overlay (contrast)', 'soft-light': 'Soft light (a gentle tint)', darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Colour dodge (glowing)', difference: 'Difference (inverts)', hue: 'Hue (only its colour)', color: 'Colour (tints what is below)', luminosity: 'Luminosity (only its light)' }, 'How this layer mixes with the layers below it'],
      ['fade', 'Fade', 'select', 0, 0, { none: 'No fade', centre: 'Fade out from the centre', edges: 'Fade towards the edges', top: 'Fade towards the top', bottom: 'Fade towards the bottom', left: 'Fade towards the left', right: 'Fade towards the right' }, 'Let the layer melt away in one direction, to blend into the others'],
      ['fadeAmt', 'Fade amount', 'range', 0, 100, 1, 'How much of it fades (0 = none, 100 = all the way)']);
    def.s.push(['cmap', 'Colour map', 'cmap', 0, 0, 0, 'This layer’s light and dark become the colours of a ramp (dark → light): make it in greys, then map it. Different layers can take different ramps'], ['cmapAmt', 'Map amount', 'range', 0, 100, 1, '100 = only the ramp’s colours; less mixes the layer’s own colours back in']);
    def.s.push(['paint', 'Paint', 'select', 0, 0, { none: 'Its own colours', linear: 'Gradient (straight)', radial: 'Gradient (round, from the middle)', rainbow: 'Rainbow', shine: 'Metal shine (bands)', flat: 'One colour (the first)' }, 'Recolour the whole layer (shapes, clip art, beads, text) with a gradient or a colour'],
      ['paintHow', 'Paint how', 'select', 0, 0, { replace: 'Replace its colours', tint: 'Tint (keeps its light and shade)', multiply: 'Multiply (like ink over it)', overlay: 'Overlay (rich, keeps contrast)' }, 'How the paint goes on'],
      ['scheme', 'Colours from', 'select', 0, 0, { ...SCHEMES, ...SETNAMES }, 'Where the paint colours come from: a scheme worked out from Colour 1 (the colour wheel), or a ready set'],
      ['stops', 'Colours', 'stops', 0, 0, 0, 'The paint colours as a gradient: one colour or as many as you like; pick a ready gradient or a scheme below'], ['pFade', 'Fade to', 'select', 0, 0, FADES, 'Let the gradient end in see-through, white or black (one colour + see-through = a colour fading away)'],
      ['pc1', 'Colour 1', 'color', 0, 0, 0, 'The first paint colour (and the base for the schemes)'], ['pc2', 'Colour 2', 'color', 0, 0, 0, 'The second paint colour'], ['pc3', 'Colour 3', 'color', 0, 0, 0, 'A third paint colour (optional)'], ['pc4', 'Colour 4', 'color', 0, 0, 0, 'A fourth paint colour (optional)'],
      ['pAngle', 'Gradient angle', 'range', 0, 359, 1, 'Which way a straight gradient or the shine runs, in degrees'], ['pAmt', 'Paint amount', 'range', 0, 100, 1, 'How strongly the paint shows, in %'],
      ['tex', 'Texture', 'select', 0, 0, { none: 'No texture', grain: 'Film grain', paper: 'Paper', canvas: 'Canvas', linen: 'Linen', marble: 'Marble', wood: 'Wood grain', clouds: 'Clouds', stripes: 'Brushed stripes', speckle: 'Speckle' }, 'Lay a texture over this layer (only where the layer is)'],
      ['texAmt', 'Texture strength', 'range', 0, 100, 1, 'How much the texture shows, in %'], ['texScale', 'Texture size', 'range', -100, 100, 1, '0 = normal; − finer, + bigger'],
      ['relief', 'Relief', 'select', 0, 0, { none: 'Flat', shadow: 'Drop shadow (a sticker)', glow: 'Outer glow', inner: 'Inner glow (light at the edge)', bevel: 'Raised (bevel, like a coin)', emboss: 'Pressed in (emboss, rich)', pressed: 'Pressed in (soft, safe for mirrored corners)' }, 'Give the layer depth: a shadow under it, a glow, or a raised / pressed look'],
      ['reliefAmt', 'Relief amount', 'range', 0, 100, 1, 'How strong the shadow, glow or bevel is'], ['reliefCol', 'Relief colour', 'color', 0, 0, 0, 'The shadow or glow colour'], ['reliefAng', 'Light from', 'range', 0, 359, 1, 'Where the light comes from, in degrees (the shadow falls the other way)'],
      ['texHow', 'Texture how', 'select', 0, 0, { multiply: 'Darken (multiply)', overlay: 'Overlay (light and dark)', screen: 'Lighten (screen)' }, 'How the texture mixes with the colours'], ['texSeed', 'Texture seed', 'range', 1, 999, 1, 'Another number gives another texture of the same kind']);
    def.d.blend = 'normal'; def.d.fade = 'none'; def.d.fadeAmt = 70; Object.assign(def.d, { paint: 'none', paintHow: 'replace', scheme: 'custom', pc1: '#ff2bd6', pc2: '#22d3ee', pc3: '', pc4: '', stops: null, pFade: 'none', pAngle: 90, pAmt: 100, relief: 'none', reliefAmt: 50, reliefCol: '#000000', reliefAng: 225, tex: 'none', texAmt: 45, texScale: 0, texHow: 'multiply', texSeed: 7, cmap: null, cmapAmt: 100 }); });
  const PARENTS = (L) => [L.base, L.base2, L.a, L.b].filter(Boolean);
  const mixHex = (c, to, t) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c; const a = parseInt(m[1], 16), b = parseInt(to.slice(1), 16), ch = (v, sh) => (v >> sh) & 255;
    return '#' + [16, 8, 0].map((sh) => Math.round(ch(a, sh) + (ch(b, sh) - ch(a, sh)) * t).toString(16).padStart(2, '0')).join(''); };
  function emphasise(L, e) { if (!e) return; const f = Math.pow(2, e / 50);   // ×¼ … ×4 line weight
    if (L.w > 0) L.w = L.w * f; if (L.bw > 0) L.bw = L.bw * Math.pow(2, e / 100);
    const op = L.op == null ? 100 : L.op; L.op = e < 0 ? Math.max(15, op * (1 + e / 100 * 0.7)) : op + (100 - op) * e / 100;
    if (L.col) L.col = e < 0 ? mixHex(L.col, '#ffffff', -e / 100 * 0.55) : mixHex(L.col, '#000000', e / 100 * 0.3);
    if (L.type === 'brush' && L.char != null) L.char = Math.max(0, Math.min(100, L.char + e * 0.3)); }
  const SPECIAL = { Stars: '★☆✦✧✩✪✫✬✭✮✯✰⋆✵✶✷✸✹✺', Flowers: '✿❀❁✾❃❋✽✼❊❉❦❧☘⚘', Hearts: '♥♡❤❥❣💕', Arrows: '➤➢➣➳➵➸➺➻➼➽⇒⇨↣', Shapes: '●○◆◇■□▲△▼▽◉◎⬟⬢⬡', Crosses: '✚✛✜✝✞✠☩✙', Music: '♩♪♫♬♭♮♯', Signs: '☀☁☂☃☄☾☽⚡❄✺☼', Cards: '♠♣♥♦♤♧♡♢', Maths: '∞∑∏√∫≈≠≤≥π∆∇∂', Ornaments: '❖✥✤✣✢❈❇❅❆✱✲✳⁂※', Brackets: '❨❩❪❫❬❭❮❯❰❱⟨⟩«»' };

  // ------------------------------------------------------------------ render a recipe
  const lineD = (P, closed) => P.length ? 'M' + P.map((p) => r2(p[0]) + ' ' + r2(p[1])).join('L') + (closed ? 'Z' : '') : '';
  const styleOf = (L) => ` fill="${L.fill ? L.col : 'none'}"${L.w > 0 ? ` stroke="${L.col}" stroke-width="${r2(L.w)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}`;
  function render(recipe, opt = {}) {
    const U = '_' + hash(JSON.stringify(recipe.layers || [])).slice(0, 6);   // ids unique per design, so many designs on one page never share a gradient, mask or filter
    // COLOUR MAP (gradient map): a design made in greys gets its colours from a ramp: black → the first colour … white → the last.
    // The grey levels carry the light and depth, so every ramp gives a true colour variation of the same picture. amt < 100 mixes with the greys
    function cmapDef(stops, amt) { const C = stops.map((c) => { let h = String(c).replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => +(v / 255).toFixed(4)); });
      const a = Math.max(0, Math.min(100, amt == null ? 100 : +amt)) / 100, id = 'cm' + U + hash(JSON.stringify([stops, a])).slice(0, 6), ch = (i) => C.map((c) => c[i]).join(' ');
      defs.set(id, `<filter id="${id}" filterUnits="userSpaceOnUse" x="${-SZ}" y="${-SZ}" width="${SZ * 3}" height="${SZ * 3}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" result="g"/><feComponentTransfer in="g" result="m"><feFuncR type="table" tableValues="${ch(0)}"/><feFuncG type="table" tableValues="${ch(1)}"/><feFuncB type="table" tableValues="${ch(2)}"/></feComponentTransfer>${a < 1 ? `<feComposite in="m" in2="SourceGraphic" operator="arithmetic" k1="0" k2="${a}" k3="${+(1 - a).toFixed(3)}" k4="0"/>` : ''}</filter>`); return id; }
    const layers = (recipe.layers || []).map((L) => ({ ...(LAYERS[L.type] || { d: {} }).d, ...L })), byId = {}, defs = new Map(), css = new Set(), hidden = new Set(), fonts = new Set(), notes = [];
    layers.forEach((L) => { if (L.type === 'boolean' && L.hide) { hidden.add(L.a); hidden.add(L.b); } if (L.type === 'brush' && L.bmode === 'replace') hidden.add(L.base); if ((L.type === 'fill' || L.type === 'follow') && L.hideBase) hidden.add(L.base); if (L.type === 'knock' && L.hide) { hidden.add(L.base); if (L.base2) hidden.add(L.base2); } });
    const useArt = (a) => { if (!defs.has(a.id)) defs.set(a.id, `<g id="${a.id}">${a.body}</g>`); if (a.css) css.add(a.css); };
    const outlineAt = (a, M) => outlineOf(a).map((r) => r.map((p) => ap(M, p)));
    const svgOut = [];
    const eff = {}; layers.forEach((L) => { let e = L.emph || 0; PARENTS(L).forEach((pid) => { const P = layers.find((x) => x.id === pid); if (P && P.emphCarry !== false && eff[pid]) e += eff[pid]; }); eff[L.id] = Math.max(-100, Math.min(100, e)); });
    layers.forEach((L, li) => { let svg = '', lines = [], parts = []; emphasise(L, eff[L.id]);   // lines: [{ p: [[x, y]…], c: closed }]
      try {
        switch (L.type) {
          case 'shape': { const P = shapeRing(L); lines = [{ p: P, c: true }]; svg = plain(L) ? `<path d="${lineD(P, true)}"${styleOf(L)}/>` : (L.fill ? `<path d="${lineD(P, true)}" fill="${L.col}"${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}/>` : '') + (L.w > 0 ? strokeLines(lines, L, `gl${li}${U}`) : ''); break; }
          case 'finish': {   // Paper & finish: SVG filters, so they stay sharp (and real texture, not a picture) at any size
            const amt = Math.max(0, Math.min(100, L.amt == null ? 50 : L.amt)) / 100, k2 = Math.pow(2, (L.scale || 0) / 50), sd = L.seed || 1, wob = (L.wob || 0) / 100, look = L.look || 'paper', id2 = `fx_${esc(L.id)}${U}`;
            const tl = !!recipe.tile && !opt.noTile, st = tl ? ' stitchTiles="stitch"' : '', VB = tl ? [0, 0, SZ, SZ] : [-40, -40, SZ + 80, SZ + 80], box = `x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}"`, fu = `filterUnits="userSpaceOnUse" ${box}`, mul = ' style="mix-blend-mode:multiply"';
            const noise = (bf, oct, a1, b1) => `<feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="${oct}" seed="${sd}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${a1} 0 0 0 ${b1}"/>`;
            const paperCol = look === 'kraft' && (!L.col || L.col === '#f4ead5') ? '#c49a6c' : (L.col || '#f4ead5');
            if (look === 'paper' || look === 'aged' || look === 'kraft' || look === 'canvas') {   // under everything
              const fib = look === 'canvas' ? `<feTurbulence type="fractalNoise" baseFrequency="${r2(0.9 / k2)} ${r2(0.06 / k2)}" numOctaves="2" seed="${sd}"${st} result="a"/><feTurbulence type="fractalNoise" baseFrequency="${r2(0.06 / k2)} ${r2(0.9 / k2)}" numOctaves="2" seed="${sd + 1}"${st} result="b"/><feBlend in="a" in2="b" mode="multiply"/><feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.15  ${r2(-2.4 * amt)} 0 0 0 ${r2(1.3 * amt)}"/>`
                : `<feTurbulence type="fractalNoise" baseFrequency="${r2((look === 'kraft' ? 0.5 : 0.75) / k2)}" numOctaves="4" seed="${sd}"${st}/><feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.16  ${r2(-1.8 * amt)} 0 0 0 ${r2(1.05 * amt)}"/>`;
              defs.set(id2, `<filter id="${id2}" ${fu} color-interpolation-filters="sRGB">${fib}</filter>`);
              let under = `<rect ${box} fill="${paperCol}"/><rect ${box} fill="#fff" filter="url(#${id2})"/>`;
              if (look === 'aged') { const stn = id2 + 's', vg = id2 + 'v'; defs.set(stn, `<filter id="${stn}" ${fu} color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${r2(0.02 / k2)}" numOctaves="3" seed="${sd + 7}"${st}/><feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.1  ${r2(5 * amt)} 0 0 0 ${r2(-2.6 * amt)}"/></filter>`);
                defs.set(vg, `<radialGradient id="${vg}" cx="50%" cy="50%" r="72%"><stop offset="55%" stop-color="#6b4a1f" stop-opacity="0"/><stop offset="100%" stop-color="#5a3a12" stop-opacity="${r2(0.75 * amt)}"/></radialGradient>`);
                under += `<rect ${box} fill="#fff" filter="url(#${stn})"${mul}/>` + (tl ? '' : `<rect x="0" y="0" width="${SZ}" height="${SZ}" fill="url(#${vg})"/>`); }   // a tile has no dark edges (they would show as seams)
              if (L.on !== false) svgOut.unshift(`<g data-layer="${esc(L.id)}">${under}</g>`); L._info = { paper: 'paper', aged: 'aged paper', kraft: 'kraft card', canvas: 'canvas weave' }[look]; svg = ''; break; }
            if (look === 'grain' || look === 'dots') {   // over everything
              if (look === 'grain') { defs.set(id2, `<filter id="${id2}" ${fu}>${noise(r2(1.1 / k2), 2, r2(-3 * amt), r2(1.6 * amt))}</filter>`); svg = `<rect ${box} fill="#fff" filter="url(#${id2})"${mul}/>`; }
              else { const st = r2(3 * k2), rr = r2(st * 0.5 * Math.sqrt(amt)); defs.set(id2, `<pattern id="${id2}" width="${st}" height="${st}" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="${r2(st / 2)}" cy="${r2(st / 2)}" r="${rr}" fill="#000" opacity="0.35"/></pattern>`); svg = `<rect ${box} fill="url(#${id2})"${mul}/>`; }
              L._info = look === 'grain' ? 'film grain' : 'halftone dots'; break; }
            // on one layer
            const ix = svgOut.findIndex((g) => g.startsWith(`<g data-layer="${esc(L.base)}">`)); if (ix < 0) { notes.push(`Layer ${li + 1}: pick the layer to finish (it must be below this one, and shown)`); break; }
            const metal = !L.col || L.col === '#f4ead5' ? '#d4a72c' : L.col, dsp = wob ? `<feTurbulence type="fractalNoise" baseFrequency="${r2(0.08 / k2)}" numOctaves="2" seed="${sd}" result="tw"/><feDisplacementMap in="SourceGraphic" in2="tw" scale="${r2(wob * 6)}" xChannelSelector="R" yChannelSelector="G" result="src"/>` : `<feOffset in="SourceGraphic" result="src"/>`;
            const F = {
              foil: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(0.9 * k2)}" result="b"/><feSpecularLighting in="b" surfaceScale="${r2(2 + 4 * amt)}" specularConstant="1.3" specularExponent="22" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feFlood flood-color="${metal}"/><feComposite in2="SourceAlpha" operator="in" result="m"/><feTurbulence type="fractalNoise" baseFrequency="${r2(0.6 / k2)} ${r2(0.02 / k2)}" numOctaves="2" seed="${sd}" result="br"/><feColorMatrix in="br" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.5 0 0 0 -0.15" result="br2"/><feComposite in="br2" in2="SourceAlpha" operator="in" result="br3"/><feComposite in="s2" in2="m" operator="arithmetic" k2="${r2(0.4 + 0.6 * amt)}" k3="1" result="mt"/><feBlend in="br3" in2="mt" mode="screen"/>`,
              letterpress: `<feOffset in="SourceAlpha" dx="${r2(0.5 + amt)}" dy="${r2(0.7 + amt)}"/><feGaussianBlur stdDeviation="${r2(0.4 + 0.6 * amt)}" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="in"/><feFlood flood-color="#000" flood-opacity="${r2(0.75 * amt + 0.1)}"/><feComposite in2="in" operator="in" result="sh"/><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="${sd}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${r2(-1.5 * amt)} 0 0 0 ${r2(0.7 * amt)}"/><feComposite in2="SourceAlpha" operator="in" result="sp"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sp"/><feMergeNode in="sh"/></feMerge>`,
              emboss: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(1 * k2)}" result="b"/><feSpecularLighting in="b" surfaceScale="${r2(2 + 5 * amt)}" specularConstant="0.9" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="45"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3="${r2(0.8 * amt)}" result="lit"/><feOffset in="SourceAlpha" dx="1" dy="1.4"/><feGaussianBlur stdDeviation="1.2"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${r2(0.45 * amt)} 0" result="ds"/><feMerge><feMergeNode in="ds"/><feMergeNode in="lit"/></feMerge>`,
              watercolour: `${dsp}<feGaussianBlur in="src" stdDeviation="${r2(0.25 + 0.5 * amt)}" result="sb"/><feMorphology in="SourceAlpha" operator="erode" radius="${r2(0.5 + amt)}" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="rim"/><feGaussianBlur in="rim" stdDeviation="0.4" result="rim2"/><feFlood flood-color="#000" flood-opacity="${r2(0.3 * amt + 0.08)}"/><feComposite in2="rim2" operator="in" result="rd"/><feTurbulence type="fractalNoise" baseFrequency="${r2(0.05 / k2)}" numOctaves="3" seed="${sd + 3}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${r2(1.2 * amt)} 0 0 0 ${r2(0.95 - 0.6 * amt)}" result="bl"/><feComposite in="sb" in2="bl" operator="in" result="wash"/><feMerge><feMergeNode in="wash"/><feMergeNode in="rd"/></feMerge>`,
              chalk: `${dsp}<feTurbulence type="fractalNoise" baseFrequency="${r2(0.9 / k2)}" numOctaves="2" seed="${sd}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${r2(-4 * amt - 1)} 0 0 0 ${r2(2.2 + amt)}" result="nm"/><feComposite in="src" in2="nm" operator="in"/>`,
              riso: `${dsp}<feOffset in="src" dx="${r2(0.4 + amt)}" dy="${r2(-0.3 - 0.5 * amt)}" result="mv"/><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="${sd}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${r2(-2.5 * amt - 0.5)} 0 0 0 ${r2(1.7 + 0.3 * amt)}" result="nm"/><feComposite in="mv" in2="nm" operator="in"/>`
            }[look];
            if (F) { defs.set(id2, `<filter id="${id2}" color-interpolation-filters="sRGB" x="-15%" y="-15%" width="130%" height="130%">${F}</filter>`); svgOut[ix] = svgOut[ix].replace(/^<g data-layer="([^"]*)">/, `<g data-layer="$1" filter="url(#${id2})">`); L._info = look + ' on #' + (layers.findIndex((M) => M.id === L.base) + 1); }
            svg = ''; break; }
          case 'area': { const rings = areaRings(L, byId); lines = rings.map((p) => ({ p, c: true }));
            if (!rings.length) notes.push(`Layer ${li + 1}: the area needs ${L.akind === 'between' ? 'an outer and an inner shape (layers drawn before it)' : L.akind === 'region' ? 'a region: press “Click the picture” and click inside the design' : 'a size'}`);
            if (L.show !== false && rings.length && !opt.final) svg = `<path class="abdg-guide" d="${rings.map((p) => lineD(p, true)).join('')}" fill="none" stroke="${L.col || '#94a3b8'}" stroke-width="0.6" stroke-dasharray="3 2" opacity="0.7"/>`; break; }
          case 'art': { const a = srcArt(L.src); if (!a) { notes.push(`Layer ${li + 1}: the art is missing`); break; } const M = placeM(a, L.cx, L.cy, L.size, L.turn); useArt(a);
            lines = outlineAt(a, M).map((p) => ({ p, c: true })); if (L.show !== false) svg = `<use href="#${a.id}" transform="${mStr(M)}"${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}/>`; break; }
          case 'spiro': { const B = byId[L.base]; const tr = B && B.lines.length ? B.lines.filter((x) => x.c).sort((x, y) => Math.abs(area(y.p)) - Math.abs(area(x.p)))[0] : null;
            const track = roundOff(tr ? tr.p : shapeRing({ shape: 'ellipse', size: 170 }), true, L.smooth || 0); if (!tr) notes.push(`Layer ${li + 1}: no track picked: a circle is used`);
            const pens = Array.from({ length: L.pens || 0 }, (_, i) => ({ pct: L.pen, ang: (L.penAng || 0) + (i + 1) * 360 / ((L.pens || 0) + 1) }));
            const R = spiro(track, { ...L, pens }, L.gear === 'art' ? srcArt(L.gsrc) : null); lines = R.lines.map((p) => ({ p, c: false })); L._info = `${R.laps} lap${R.laps === 1 ? '' : 's'} · track ${R.trackT} teeth, gear ${R.gearT}`;
            svg = plain(L) ? R.lines.map((p) => `<path d="${lineD(p)}"${styleOf({ ...L, fill: false })}/>`).join('') : strokeLines(lines, L, `gl${li}${U}`); break; }
          case 'follow': { const a = srcArt(L.src), B = byId[L.base]; if (!a) { notes.push(`Layer ${li + 1}: the stamp art is missing`); break; } if (!B || !B.lines.length) { notes.push(`Layer ${li + 1}: pick a line to follow`); break; } useArt(a);
            let src = B.lines; if (L.which !== 'all') src = [src.slice().sort((x, y) => (y.c ? Math.abs(area(y.p)) : y.p.length) - (x.c ? Math.abs(area(x.p)) : x.p.length))[0]];
            const g = []; src.forEach((ln, k) => follow(roundOff(ln.p, ln.c, L.smooth || 0), ln.c, L, (L.seed || 1) + k * 101).forEach((q) => { const M = placeM(a, q.x, q.y, q.k, q.ang, q.fx, q.fy); g.push(`<use href="#${a.id}" transform="${mStr(M)}"${q.op < 0.995 ? ` opacity="${r2(q.op)}"` : ''}/>`); lines.push(...outlineAt(a, M).slice(0, 1).map((p) => ({ p, c: true }))); }));
            svg = `<g${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${g.join('')}</g>`; break; }
          case 'fill': { const a = srcArt(L.src); if (!a) { notes.push(`Layer ${li + 1}: the stamp art is missing`); break; } useArt(a);
            const B = byId[L.base], rings = B ? (B.parts || B.lines).filter((q) => q.c && q.p.length > 2).map((q) => q.p) : [];
            const R0 = rings.length ? rings : [[[0, 0], [SZ, 0], [SZ, SZ], [0, SZ]]]; if (!rings.length) notes.push(`Layer ${li + 1}: no space picked: the whole canvas is filled`);
            const R = fillStamps(a, R0, L), lit = L.shade && L.shade !== 'none', tone = lit ? (L.shadeTone || 0) / 100 : 0, cm = lit && L.colMode && L.colMode !== 'off' ? L.colMode : '';   // Tone + Colour by light: copies in the shadow darken / take the shadow colour
            const NB = 8, lv = (q) => { const lo = (L.shadeMin == null ? 15 : L.shadeMin) / 100, f = lo < 1 ? Math.max(0, Math.min(1, ((q.sk || 1) - lo) / (1 - lo))) : 1; return Math.round(f * (NB - 1)); };   // 0 = deepest shadow … 7 = full light
            const mix = (c1, c2, t) => { const h = (c) => { c = String(c || '#000').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); return [0, 2, 4].map((k) => parseInt(c.slice(k, k + 2), 16) || 0); }; const A = h(c1), B = h(c2); return '#' + A.map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, '0')).join(''); };
            const fid = (k) => `ft_${esc(L.id)}_${k}${U}`;
            if (tone || cm) for (let k = 0; k < NB; k++) { const t = k / (NB - 1), sl = r2(1 - tone * (1 - t) * 0.85), c = mix(L.colLo || '#1e3a8a', L.colHi || '#f59e0b', t);
              const col = cm === 'solid' ? `<feFlood flood-color="${c}"/><feComposite in2="SourceAlpha" operator="in" result="cc"/>` : cm === 'tint' ? `<feColorMatrix in="SourceGraphic" type="saturate" values="0" result="gg"/><feFlood flood-color="${c}"/><feComposite in2="SourceAlpha" operator="in" result="fl"/><feBlend in="fl" in2="gg" mode="multiply" result="cc"/>` : `<feOffset in="SourceGraphic" result="cc"/>`;
              const tn = tone ? (L.shadeFade ? `<feComponentTransfer><feFuncA type="linear" slope="${sl}"/></feComponentTransfer>` : `<feComponentTransfer><feFuncR type="linear" slope="${sl}"/><feFuncG type="linear" slope="${sl}"/><feFuncB type="linear" slope="${sl}"/></feComponentTransfer>`) : '';
              defs.set(fid(k), `<filter id="${fid(k)}" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="120%" height="120%">${col}${tn}</filter>`); }
            const g = R.map((q) => { const k = lv(q), use = (tone || cm) && (cm || k < NB - 1); return `<use href="#${a.id}" transform="${mStr(q.M)}"${use ? ` filter="url(#${fid(k)})"` : ''}/>`; });
            if (L.fit === 'inlay' && g.length) { const cid = `fc_${esc(L.id)}${U}`; defs.set(cid, `<clipPath id="${cid}" clipPathUnits="userSpaceOnUse"><path d="${R0.map((p) => lineD(p, true)).join('')}" clip-rule="evenodd"/></clipPath>`);
              svg = `<g clip-path="url(#${cid})"${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${g.join('')}</g>`; }
            else svg = `<g${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${g.join('')}</g>`;
            R.slice(0, 400).forEach((q) => { const o = outlineAt(a, q.M).sort((m, n) => Math.abs(area(n)) - Math.abs(area(m)))[0]; if (o) parts.push({ p: o, c: true }); });   // each copy’s outline: other layers can follow or keep to them lines = R0.map((p) => ({ p, c: true }));
            L._info = `${R.length} cop${R.length === 1 ? 'y' : 'ies'}`; break; }
          case 'fractal': { const a = srcArt(L.src); if (!a) { notes.push(`Layer ${li + 1}: the art is missing`); break; } useArt(a);
            const g = [], M0 = placeM(a, L.cx, L.cy, L.size, 0); g.push(`<use href="#${a.id}" transform="${mStr(M0)}"/>`); let hosts = [{ M: M0, size: L.size, ang: 0 }], count = 1;
            const outer = (M) => outlineAt(a, M).sort((x, y) => Math.abs(area(y)) - Math.abs(area(x)))[0];
            for (let gn = 1; gn <= L.gens && count < 1500; gn++) { const next = [];
              hosts.forEach((h) => { const ring = outer(h.M), sz = h.size * L.decay / 100, off = L.place === 'outside' ? sz * 0.5 : L.place === 'inside' ? -sz * 0.5 : 0;
                walk(ring, L.n, true).pts.forEach((p) => { if (count >= 1500) return; const ang = Math.atan2(p.ty, p.tx) * 180 / Math.PI + (L.spin || 0) * gn, M = placeM(a, p.x + p.nx * off, p.y + p.ny * off, sz, ang);
                  g.push(`<use href="#${a.id}" transform="${mStr(M)}"/>`); next.push({ M, size: sz }); count++; if (parts.length < 400) parts.push({ p: outer(M), c: true }); }); });
              hosts = next; }
            lines = [{ p: outer(M0), c: true }]; parts.unshift(lines[0]); L._info = `${count} copies`; svg = `<g${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${g.join('')}</g>`; break; }
          case 'boolean': { const A = byId[L.a], B = byId[L.b]; if (!A || !B) { notes.push(`Layer ${li + 1}: pick two layers`); break; }
            const ra = A.lines.filter((x) => x.c).map((x) => x.p), rb = B.lines.filter((x) => x.c).map((x) => x.p); if (!ra.length || !rb.length) { notes.push(`Layer ${li + 1}: both layers need closed outlines`); break; }
            const R = window.ABD_vector.boolean(L.bop, [{ R: ra, fr: 'nonzero' }, { R: rb, fr: 'nonzero' }]); lines = R.map((p) => ({ p, c: true }));
            { const d = R.map((p) => lineD(p, true)).join(''); svg = d ? `<path fill-rule="evenodd" d="${d}"${styleOf(L)}/>` : ''; L._info = d ? `${R.length} outline${R.length === 1 ? '' : 's'}` : 'nothing left (the two outlines do not overlap that way)'; } break; }
          case 'brush': { const B = byId[L.base]; if (!B || !B.lines.length) { notes.push(`Layer ${li + 1}: pick a layer whose lines get the brush`); break; }
            if (!window.GeoBrush || !GeoBrush.styleItem) { notes.push(`Layer ${li + 1}: the brushes are not loaded on this page`); break; }
            let src = B.lines; if (L.which === 'outer') src = [src.slice().sort((x, y) => (y.c ? Math.abs(area(y.p)) : y.p.length) - (x.c ? Math.abs(area(x.p)) : x.p.length))[0]];
            const ch = (L.char == null ? 30 : L.char) / 100, hand = { flick: 62 * ch, wristTwist: 32 * ch, tailWhip: 36 * ch * ch, trailSplatter: 36 * ch * ch, leadSplatter: 20 * ch * ch, inkFlow: 42 * ch, drySplit: 45 * ch, hookSize: 55 * ch };
            const cfg = L.brush === 'freehand' ? { engine: 'pf', color: L.col, ...hand } : { preset: L.brush, color: L.col, ...hand }, out = []; let budget = 1.5e6;   // bytes of SVG one layer may add
            // each line → evenly spaced points; with Strokes > 0, cut into that many overlapping pieces (each its own stroke)
            const pieceOf = (ln) => { const tot = walk(ln.p, 8, ln.c).total, n = Math.max(8, Math.min(400, Math.round(tot / Math.max(0.6, L.bw / 3)))), P = walk(ln.p, n, ln.c).pts.map((q) => [q.x, q.y]);
              if (ln.c) P.push(P[0]); const k = Math.max(0, Math.round(L.pieces || 0)); if (!k) return [{ c: ln.c && !k, P }];
              const m = P.length, len = Math.max(4, Math.ceil(m / k)), ov = Math.max(1, Math.round(len * 0.18)), R = []; for (let i = 0; i < m - 2; i += len) R.push({ c: false, P: P.slice(Math.max(0, i - ov), Math.min(m, i + len + ov)) }); return R; };
            src.slice(0, 40).some((ln, k) => pieceOf(ln).some((pc, j) => { if (pc.P.length < 2) return false; if (budget < 0) return true;
              const S2 = (pc.c ? pc.P.slice(0, -1) : pc.P).map(([x, y]) => ({ x, y, ix: x, iy: y, ox: x, oy: y }));
              const it = GeoBrush.styleItem({ t: 'path', sub: [{ c: pc.c, s: S2 }] }, { ...cfg, seed: (L.seed || 1) + k * 7 + j * 13, gid: `bg${li}_${k}_${j}_` }, L.bw); if (it) { const one = window.ABD_vector.docSvg({ items: [it] }); budget -= one.length; out.push(one); } return false; }));
            if (!out.length) { notes.push(`Layer ${li + 1}: no strokes came out`); break; }
            svg = `<g${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}>${out.join('')}</g>`; lines = B.lines; L._info = `${out.length} stroke${out.length === 1 ? '' : 's'}${budget < 0 ? ' (size cap reached: the first part is painted; fewer Strokes or a thinner base paints it all)' : ''}`; break; }
          case 'knock': { const A = byId[L.base], B2 = L.base2 ? byId[L.base2] : null; if (!A) { notes.push(`Layer ${li + 1}: pick a layer`); break; }
            let rings = [...A.parts, ...(B2 ? B2.parts : [])].filter((x) => x.p && x.p.length > 2).slice(0, 600).map((x) => x.p);
            if (!rings.length) { notes.push(`Layer ${li + 1}: that layer has no outlines`); break; }
            if (L.rule === 'xor') { const thin = rings.slice(0, 160).map((r) => r.length > 160 ? r.filter((_, i) => i % Math.ceil(r.length / 160) === 0) : r);
              rings = thin.reduce((acc, r) => acc ? window.ABD_vector.boolean('xor', [{ R: acc, fr: 'nonzero' }, { R: [r], fr: 'nonzero' }]) : [r], null) || []; }
            lines = rings.map((p) => ({ p, c: true }));
            svg = `<path fill-rule="${L.rule === 'nonzero' ? 'nonzero' : 'evenodd'}" d="${rings.map((p) => lineD(p, true)).join('')}"${styleOf(L)}/>`; L._info = `${rings.length} outline${rings.length === 1 ? '' : 's'}`; break; }
          case 'pattern': { const B = L.base ? byId[L.base] : null, rings = B ? (B.parts || B.lines).filter((x) => x.c && x.p.length > 2).map((x) => x.p) : [[[4, 4], [196, 4], [196, 196], [4, 196]]];
            if (!rings.length) { notes.push(`Layer ${li + 1}: the layer to fill has no closed outline`); break; }
            const avoid = (L.avoid || []).filter((x) => byId[x]).flatMap((x) => (byId[x].parts || byId[x].lines).filter((q) => q.c && q.p.length > 2).map((q) => q.p)); lines = patternLines(L, rings, avoid); if (!lines.length) { notes.push(`Layer ${li + 1}: the pattern came out empty (try a bigger count)`); break; }
            svg = strokeLines(lines, L, `gl${li}${U}`); L._info = `${lines.length} line${lines.length === 1 ? '' : 's'}`; break; }
          case 'text': { const fam = L.font || 'Inter'; fonts.add(fam); const t = esc(Array.from({ length: Math.max(1, L.repeat || 1) }, () => L.text || '').join('   ')), B = L.base && byId[L.base];
            const st = `font-family="${esc(fam)}, sans-serif" font-size="${r2(L.fsize)}"${L.bold ? ' font-weight="700"' : ''} letter-spacing="${r2(L.spacing || 0)}" fill="${L.col}"${L.op < 100 ? ` opacity="${r2(L.op / 100)}"` : ''}`;
            const ring = B && B.lines.length ? B.lines.slice().sort((x, y) => (y.c ? Math.abs(area(y.p)) : 0) - (x.c ? Math.abs(area(x.p)) : 0))[0] : null;
            if (ring) { let P = ring.p.slice(); if (ring.c && area(P) < 0) P.reverse(); if (L.side === 'in') P = P.reverse();
              // Start: where the text is centred, 0 = the top of the outline, going round
              const n = P.length; let top = 0; P.forEach((p, i) => { if (p[1] < P[top][1]) top = i; });
              if (ring.c) { const s0 = ((top + Math.round((L.start || 0) / 100 * n) - Math.floor(n / 2)) % n + n) % n; P = P.slice(s0).concat(P.slice(0, s0 + 1)); }
              const id = 'tp' + li + hash(lineD(P)); defs.set(id, `<path id="${id}" d="${lineD(P)}" fill="none"/>`);
              svg = `<text ${st} text-anchor="middle"><textPath href="#${id}" startOffset="50%">${t}</textPath></text>`; }
            else svg = `<text ${st} text-anchor="middle" dominant-baseline="central" transform="translate(${r2(L.cx)} ${r2(L.cy)}) rotate(${r2(L.turn || 0)})">${t}</text>`;
            break; }
        }
      } catch (e) { notes.push(`Layer ${li + 1} (${(LAYERS[L.type] || {}).l || L.type}): ${e.message}`); }
      if (L.clipCut && lines.length && (L.type === 'shape' || L.type === 'spiro' || L.type === 'boolean') && plain(L)) {   // cut for real: the lines end at the edge (nothing hidden)
        const ids = (Array.isArray(L.clipTo) ? L.clipTo : L.clipTo ? [L.clipTo] : []).filter((x) => byId[x]), rings = ids.flatMap((x) => (byId[x].parts || byId[x].lines).filter((q) => q.c && q.p.length > 2).map((q) => q.p));
        if (rings.length) { const keepIn = L.clipMode !== 'outside'; lines = lines.flatMap((q) => cutLine(q.p, q.c, rings, keepIn).map((p) => ({ p, c: false })));
          svg = lines.map((q) => `<path d="${lineD(q.p)}"${styleOf({ ...L, fill: false })}/>`).join(''); parts = []; L._cut = true; } }
      byId[L.id] = { lines, parts: parts.length ? parts : lines }; L._lines = lines.length;
      const clipIds = (Array.isArray(L.clipTo) ? L.clipTo : L.clipTo ? [L.clipTo] : []).filter((x) => byId[x]);
      if (svg && L.paint && L.paint !== 'none' && L.pAmt > 0) { const pid = `pt_${esc(L.id)}${U}`, C = schemeColours(L), a = r2(L.pAmt / 100), ang = (L.pAngle || 0) * Math.PI / 180;
        let stops; if (L.paint === 'rainbow') stops = Array.from({ length: 7 }, (_, k) => `<stop offset="${r2(k / 6)}" stop-color="${hsl(k * 60)}"/>`).join('');
        else if (L.paint === 'shine') { const sh = [C[0], C[2] || C[1] || '#fff', C[1] || C[0], C[2] || '#fff', C[0]]; stops = sh.map((c, k) => `<stop offset="${r2(k / 4)}" stop-color="${c}"/>`).join(''); }
        else if (L.paint === 'flat') stops = `<stop offset="0" stop-color="${C[0]}"/>`; else { const PS = paintStops(L); stops = (PS.length < 2 ? PS.concat(PS) : PS).map((q, k, A) => `<stop offset="${r2(k / Math.max(1, A.length - 1))}" stop-color="${q.c}"${q.a < 1 ? ` stop-opacity="${q.a}"` : ''}/>`).join(''); }
        const x1 = r2(0.5 - Math.cos(ang) / 2), y1 = r2(0.5 - Math.sin(ang) / 2), x2 = r2(0.5 + Math.cos(ang) / 2), y2 = r2(0.5 + Math.sin(ang) / 2);
        const gr = L.paint === 'radial' ? `<radialGradient id="${pid}g" cx="0.5" cy="0.5" r="0.6">${stops}</radialGradient>` : `<linearGradient id="${pid}g" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops}</linearGradient>`;
        defs.set(pid, `${gr}<filter id="${pid}w" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter><mask id="${pid}" maskUnits="userSpaceOnUse" x="${-SZ}" y="${-SZ}" width="${3 * SZ}" height="${3 * SZ}"><g filter="url(#${pid}w)">${svg}</g></mask>`);
        const how = L.paintHow || 'replace', rect = `<rect x="0" y="0" width="${SZ}" height="${SZ}" fill="url(#${pid}g)" mask="url(#${pid})"`;
        svg = how === 'replace' ? (a < 1 ? `${svg}<g opacity="${a}">${rect}/></g>` : `${rect}/>`) : `<g style="isolation:isolate">${svg}${rect} opacity="${a}" style="mix-blend-mode:${how === 'tint' ? 'color' : how}"/></g>`; }
      if (svg && L.tex && L.tex !== 'none' && L.texAmt > 0 && TEX[L.tex]) { const tid = `tx_${esc(L.id)}${U}`, [ty, bf, oc] = TEX[L.tex], sc = Math.pow(2, -(L.texScale || 0) / 50), f = bf.split(' ').map((v) => r2(+v * sc)).join(' '), k = r2(L.texAmt / 100);
        defs.set(tid, `<filter id="${tid}" filterUnits="userSpaceOnUse" x="${-SZ}" y="${-SZ}" width="${3 * SZ}" height="${3 * SZ}" color-interpolation-filters="sRGB"><feTurbulence type="${ty}" baseFrequency="${f}" numOctaves="${oc}" seed="${L.texSeed || 7}" result="n"/>`
          + `<feColorMatrix in="n" type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="g"/><feComponentTransfer in="g" result="g2">${['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" ${TCURVE[L.texHow] || TCURVE.multiply}/>`).join('')}</feComponentTransfer>`
          + `<feBlend in="g2" in2="SourceGraphic" mode="${L.texHow || 'multiply'}" result="b"/><feComposite in="b" in2="SourceGraphic" operator="arithmetic" k1="0" k2="${k}" k3="${r2(1 - k)}" k4="0" result="m"/><feComposite in="m" in2="SourceGraphic" operator="in"/></filter>`);
        svg = `<g filter="url(#${tid})">${svg}</g>`; }
      if (svg && L.relief && L.relief !== 'none' && L.reliefAmt > 0) { const rid = `rl_${esc(L.id)}${U}`, k = L.reliefAmt / 100, a = (L.reliefAng == null ? 225 : L.reliefAng) * Math.PI / 180, dx = r2(-Math.cos(a) * 3 * k), dy = r2(-Math.sin(a) * 3 * k), col = L.reliefCol || '#000';
        const box = `filterUnits="userSpaceOnUse" x="${-SZ}" y="${-SZ}" width="${3 * SZ}" height="${3 * SZ}" color-interpolation-filters="sRGB"`, el = r2(45 * k + 20), az = r2((L.reliefAng == null ? 225 : L.reliefAng));
        const F = { shadow: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(1 + 2.5 * k)}"/><feOffset dx="${dx}" dy="${dy}" result="o"/><feFlood flood-color="${col}" flood-opacity="${r2(0.25 + 0.5 * k)}"/><feComposite in2="o" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>`,
          glow: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(1 + 4 * k)}" result="b"/><feFlood flood-color="${col}" flood-opacity="${r2(0.4 + 0.6 * k)}"/><feComposite in2="b" operator="in"/><feMerge><feMergeNode/><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>`,
          inner: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(0.8 + 3 * k)}" result="b"/><feComposite in="SourceAlpha" in2="b" operator="arithmetic" k2="1" k3="-1" result="e"/><feFlood flood-color="${col}" flood-opacity="${r2(0.5 + 0.5 * k)}"/><feComposite in2="e" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>`,
          bevel: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(0.6 + 1.6 * k)}" result="b"/><feSpecularLighting in="b" surfaceScale="${r2(2 + 4 * k)}" specularConstant="${r2(0.6 + 0.6 * k)}" specularExponent="18" lighting-color="#fff" result="s"><feDistantLight azimuth="${az}" elevation="${el}"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3="1"/>`,
          pressed: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(1 + 2.2 * k)}" result="b"/><feOffset in="b" dx="${r2(dx * 1.8)}" dy="${r2(dy * 1.8)}" result="o1"/><feComposite in="SourceAlpha" in2="o1" operator="out" result="sh"/><feFlood flood-color="#000" flood-opacity="${r2(0.6 + 0.4 * k)}"/><feComposite in2="sh" operator="in" result="dk"/>`
            + `<feOffset in="b" dx="${r2(-dx * 1.2)}" dy="${r2(-dy * 1.2)}" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="hl"/><feFlood flood-color="#fff" flood-opacity="${r2(0.35 + 0.35 * k)}"/><feComposite in2="hl" operator="in" result="lt"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dk"/><feMergeNode in="lt"/></feMerge><feComposite in2="SourceAlpha" operator="in"/>`,
          emboss: `<feGaussianBlur in="SourceAlpha" stdDeviation="${r2(0.6 + 1.6 * k)}" result="b"/><feDiffuseLighting in="b" surfaceScale="${r2(-(2 + 4 * k))}" diffuseConstant="1" lighting-color="#fff" result="d"><feDistantLight azimuth="${az}" elevation="${el}"/></feDiffuseLighting><feComposite in="d" in2="SourceAlpha" operator="in" result="d2"/><feBlend in="SourceGraphic" in2="d2" mode="multiply"/>` }[L.relief];
        if (F) { defs.set(rid, `<filter id="${rid}" ${box}>${F}</filter>`); svg = `<g filter="url(#${rid})">${svg}</g>`; } }
      if (svg && !L._cut && (Array.isArray(L.clipTo) ? L.clipTo.length : L.clipTo)) { const rings = clipIds.flatMap((cid0) => (byId[cid0].parts || byId[cid0].lines).filter((x) => x.c && x.p.length > 2));
        if (!rings.length) notes.push(`Layer ${li + 1}: “Keep it to” needs layers with closed outlines, drawn before it`);
        else { const d = rings.map((x) => lineD(x.p, true)).join(''), cid = `clip_${esc(L.id)}${U}`;
          if (L.clipMode === 'outside') { defs.set(cid, `<mask id="${cid}" maskUnits="userSpaceOnUse" x="${-SZ}" y="${-SZ}" width="${3 * SZ}" height="${3 * SZ}"><rect x="${-SZ}" y="${-SZ}" width="${3 * SZ}" height="${3 * SZ}" fill="#fff"/><path d="${d}" fill="#000" fill-rule="${clipIds.length > 1 ? 'nonzero' : 'evenodd'}"/></mask>`); svg = `<g mask="url(#${cid})">${svg}</g>`; }
          else { defs.set(cid, `<clipPath id="${cid}" clipPathUnits="userSpaceOnUse"><path d="${d}" clip-rule="${clipIds.length > 1 ? 'nonzero' : 'evenodd'}"/></clipPath>`); svg = `<g clip-path="url(#${cid})">${svg}</g>`; } } }
      if (svg && L.fade && L.fade !== 'none' && L.fadeAmt > 0) { const fid = `fade_${esc(L.id)}${U}`, a = 1 - L.fadeAmt / 100, rad = L.fade === 'centre' || L.fade === 'edges';
        const st = L.fade === 'centre' ? `<stop offset="0" stop-color="#fff" stop-opacity="${r2(a)}"/><stop offset="1" stop-color="#fff"/>` : `<stop offset="${rad ? 0.35 : 0}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${r2(a)}"/>`;
        const dir = { top: 'x1="0" y1="1" x2="0" y2="0"', bottom: 'x1="0" y1="0" x2="0" y2="1"', left: 'x1="1" y1="0" x2="0" y2="0"', right: 'x1="0" y1="0" x2="1" y2="0"' }[L.fade] || '';
        const gr = rad ? `<radialGradient id="${fid}g" cx="0.5" cy="0.5" r="0.62">${st}</radialGradient>` : `<linearGradient id="${fid}g" ${dir}>${st}</linearGradient>`;
        defs.set(fid, `${gr}<mask id="${fid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${SZ}" height="${SZ}"><rect width="${SZ}" height="${SZ}" fill="url(#${fid}g)"/></mask>`); svg = `<g mask="url(#${fid})">${svg}</g>`; }
      if (svg && Array.isArray(L.cmap) && L.cmap.length > 1) svg = `<g filter="url(#${cmapDef(L.cmap, L.cmapAmt)})">${svg}</g>`;   // this layer's greys → colours
      if (svg && L.blend && L.blend !== 'normal') svg = `<g style="mix-blend-mode:${L.blend}">${svg}</g>`;
      if (L.on !== false && !hidden.has(L.id) && svg) svgOut.push(`<g data-layer="${esc(L.id)}"${Array.isArray(L.cmap) && L.cmap.length > 1 ? ' data-ownmap="1"' : ''}>${svg}</g>`); });   // data-ownmap: the flag travels with the layer, even when a finish reorders the list
    if (Array.isArray(recipe.cmap) && recipe.cmap.length > 1) { const fid = cmapDef(recipe.cmap, recipe.cmapAmt);   // the whole design's greys → colours
      const ownMap = svgOut.map((g) => /^<g data-layer="[^"]*" data-ownmap="1"/.test(g));
      if (!ownMap.some(Boolean)) svgOut.splice(0, svgOut.length, `<g filter="url(#${fid})">${svgOut.join('')}</g>`);
      else { const out = []; let run = []; const flush = () => { if (run.length) out.push(`<g filter="url(#${fid})">${run.join('')}</g>`); run = []; };   // a layer with its own map keeps it: the design's map colours the runs of layers between
        svgOut.forEach((g, i) => { if (ownMap[i]) { flush(); out.push(g); } else run.push(g); }); flush(); svgOut.splice(0, svgOut.length, ...out); } }
    const tile = !!recipe.tile && !opt.noTile;   // Seamless tile: whatever leaves one edge comes back in at the other, so the square repeats with no seam (digital paper)
    if (tile) { const tid = 'tile' + U; defs.set('tc' + U, `<clipPath id="tc${U}" clipPathUnits="userSpaceOnUse"><rect x="0" y="0" width="${SZ}" height="${SZ}"/></clipPath>`);
      const uses = []; for (const dx of [-SZ, 0, SZ]) for (const dy of [-SZ, 0, SZ]) if (dx || dy) uses.push(`<use href="#${tid}" transform="translate(${dx} ${dy})"/>`);
      svgOut.splice(0, svgOut.length, `<g clip-path="url(#tc${U})"><g id="${tid}">${svgOut.join('')}</g>${uses.join('')}</g>`); }
    const body = (defs.size ? `<defs>${[...defs.values()].join('')}</defs>` : '') + svgOut.join('');
    const room = recipe.tile && !opt.noTile ? 0 : Math.max(0, Math.min(100, opt.room != null ? opt.room : (recipe.room || 0))), m = SZ * room / 200;   // Canvas room: 20 = the canvas 20 % larger (10 % more each side), so big stamps show past the frame
    return { vb: m ? [-m, -m, SZ + 2 * m, SZ + 2 * m] : [0, 0, SZ, SZ], room, tile, css: [...css].join('\n'), body, fonts: [...fonts], notes, info: layers.map((L) => L._info || ''), lines: byId };
  }

  // ------------------------------------------------------------------ ideas: clip art × geometry, made at random from a seed
  const PAL = [['#2453c7', '#8e4ec6', '#f59e0b'], ['#0f766e', '#84cc16', '#1d2330'], ['#be123c', '#f472b6', '#7c2d12'], ['#1e3a8a', '#38bdf8', '#facc15'], ['#4c1d95', '#c084fc', '#14b8a6'], ['#7c2d12', '#ea580c', '#fde68a'], ['#111827', '#6b7280', '#ef4444']];
  function pools() { const decos = window.ABD_geo ? Object.keys(ABD_geo.shapes) : [], I = IC(), pics = I ? Object.keys(I).filter((id) => /^<(path|g|circle|rect|ellipse|polygon)/.test(I[id][1] || '')) : [];
    return { decos, geo: decos.filter((f) => /^geo/.test(f)), pics }; }
  function randSrc(r, P, prefer) { const pick = (L) => L[Math.floor(r() * L.length)];
    if ((prefer === 'pic' || r() < 0.4) && P.pics.length) return { kind: 'pic', id: pick(P.pics) };
    if (prefer === 'geo' && P.geo.length) return { kind: 'deco', fam: pick(P.geo), seed: 1 + Math.floor(r() * 999) };
    return P.decos.length ? { kind: 'deco', fam: pick(P.decos), seed: 1 + Math.floor(r() * 999) } : null; }
  function idea(seed, opt = {}) { const r = rnd(seed * 7919 + 13), P = pools(), PL = opt.pals && opt.pals.length ? opt.pals.map((c) => c.concat(c, c).slice(0, 3)) : PAL, pal = PL[Math.floor(r() * PL.length)], L = [], id = () => 'L' + (L.length + 1), pickOf = (o) => { const k = Object.keys(o); return k[Math.floor(r() * k.length)]; };
    // the base: a maths shape or an art (clip art / decoration)
    const baseArt = opt.base || (r() < 0.5 ? randSrc(r, P) : null);
    if (baseArt) L.push({ id: id(), type: 'art', src: baseArt, size: 70 + Math.floor(r() * 70), cx: 100, cy: 100, turn: 0, show: r() < 0.7 });
    else L.push({ id: id(), type: 'shape', shape: pickOf(SHAPES), n: 3 + Math.floor(r() * 9), inner: 30 + Math.floor(r() * 50), size: 120 + Math.floor(r() * 60), col: pal[0], w: 1.5, fill: false, op: 100, n1: 0.4 + r() * 3, n2: 0.5 + r() * 3, n3: 0.5 + r() * 3, cx: 100, cy: 100, turn: 0 });
    const base = L[0].id, ops = ['spiro', 'follow', 'fractal', 'boolean', 'text', 'brush', 'knock', 'pattern', 'accent', 'staff'].filter((o) => o !== 'brush' || window.GeoBrush), n = 1 + Math.floor(r() * 3), used = new Set();
    for (let k = 0; k < n; k++) { let t = ops[Math.floor(r() * ops.length)]; if (used.has(t) && t !== 'follow') t = 'follow';
      if (t === 'knock' && !L.some((x) => x.type === 'follow' || x.type === 'fractal' || x.type === 'spiro')) t = 'follow';
      if (t === 'brush' && !L.some((x) => x.type === 'spiro' || x.type === 'shape')) t = 'follow'; used.add(t);
      if (t === 'spiro') { const teeth = [72, 84, 96, 105, 120, 144][Math.floor(r() * 6)]; L.push({ id: id(), type: 'spiro', base, smooth: L[0].type === 'art' ? 40 : 0, side: r() < 0.7 ? 'inside' : 'outside', teeth, gearT: Math.max(8, Math.floor(teeth * (0.2 + r() * 0.5))), gear: r() < 0.6 ? 'round' : pickOf(GEARS) === 'art' ? 'poly' : pickOf(GEARS), gearN: 3 + Math.floor(r() * 5), pen: 40 + Math.floor(r() * 70), penAng: 0, pens: r() < 0.3 ? 1 + Math.floor(r() * 2) : 0, laps: 0, col: pal[1], w: 0.6, fill: false, op: 100 }); }
      if (t === 'follow') { const on = L[L.length - 1].type === 'spiro' && r() < 0.4 ? L[L.length - 1].id : base; L.push({ id: id(), type: 'follow', base: on, smooth: L[0].type === 'art' && on === base ? 20 : 0, src: randSrc(r, P, r() < 0.5 ? 'pic' : 'geo'), n: 12, gap: 110 + Math.floor(r() * 90), size: 10 + Math.floor(r() * 16), offset: Math.round((r() - 0.5) * 30), scatter: r() < 0.3 ? Math.floor(r() * 12) : 0, drift: 0, align: r() < 0.6, turn: 0, rotJ: r() < 0.3 ? 30 : 0, sizeJ: 0, wave: r() < 0.4 ? 40 : 0, waveN: 2 + Math.floor(r() * 4), alt: Math.floor(r() * 5), which: 'outer', seed: 1 + Math.floor(r() * 999), op: 100 });
        if (r() < 0.35) Object.assign(L[L.length - 1], { gap: 0, n: 3 + Math.floor(r() * 6), from: Math.floor(r() * 100), span: 12 + Math.floor(r() * 30), taper: 30 + Math.floor(r() * 60), opJ: r() < 0.5 ? 20 + Math.floor(r() * 30) : 0, twin: ['turn', 'mirror', 'four', 'none'][Math.floor(r() * 4)] }); }
      if (t === 'accent') { const rid = id(), sq = r() < 0.35; L.push({ id: rid, type: 'shape', shape: sq ? 'polygon' : 'ellipse', n: 4, aspect: 100, size: 150 + Math.floor(r() * 30), cx: 100, cy: 100, turn: sq ? 45 : 0, col: pal[0], w: 0.8 + r() * 1.4, fill: false, op: 100, paint: r() < 0.4 ? 'shine' : 'none', scheme: 'custom', stops: ['#8a6a12', '#f5d76e', '#b8860b'] });
        const tw = ['turn', 'mirror', 'four', 'none'][Math.floor(r() * 4)], from = sq ? [0, 25, 50, 75][Math.floor(r() * 4)] - 6 : Math.floor(r() * 100), src = randSrc(r, P, r() < 0.5 ? 'pic' : 'geo');
        if (r() < 0.5) L.push({ id: id(), type: 'follow', base: rid, src, n: 5 + Math.floor(r() * 4), size: 26 + Math.floor(r() * 14), from: from - 2, span: 18 + Math.floor(r() * 16), taper: 60, opJ: 40, offset: -3, scatter: 8, rotJ: 30, align: true, turn: 0, twin: tw, seed: 1 + Math.floor(r() * 999), which: 'outer', op: 35 });
        L.push({ id: id(), type: 'follow', base: rid, src, n: 3 + Math.floor(r() * 5), size: 22 + Math.floor(r() * 18), from, span: 10 + Math.floor(r() * 20), taper: 40 + Math.floor(r() * 50), opJ: Math.floor(r() * 35), offset: Math.round((r() - 0.5) * 10), scatter: Math.floor(r() * 10), rotJ: Math.floor(r() * 40), align: r() < 0.6, turn: 0, twin: tw, seed: 1 + Math.floor(r() * 999), which: 'outer', op: 100 }); }
      if (t === 'staff') { const wid = id(); L.push({ id: wid, type: 'pattern', base: '', kind: r() < 0.5 ? 'waves2' : 'waves', n: 3 + Math.floor(r() * 3), gap: 4 + r() * 3, amp: 6 + Math.floor(r() * 14), waves: 0.75 + Math.floor(r() * 4) * 0.25, twist: Math.floor((r() - 0.3) * 60), seed: 1, col: pal[1], w: 0.4 + r() * 0.5, op: 100, look: 'solid', hue: r() < 0.25 ? 'palEach' : 'one', cycles: 1 });
        L.push({ id: id(), type: 'follow', base: wid, src: randSrc(r, P, r() < 0.6 ? 'pic' : 'geo'), n: 12, gap: 200 + Math.floor(r() * 250), size: 7 + Math.floor(r() * 8), offset: 0, scatter: 3 + Math.floor(r() * 8), drift: 30, align: false, turn: 0, rotJ: 20, sizeJ: 35, wave: 0, waveN: 3, alt: 0, which: 'all', seed: 1 + Math.floor(r() * 999), op: 100 }); }
      if (t === 'fractal') L.push({ id: id(), type: 'fractal', src: randSrc(r, P, 'geo'), gens: 1 + Math.floor(r() * 2), n: 4 + Math.floor(r() * 6), decay: 30 + Math.floor(r() * 25), place: pickOf({ on: 1, outside: 1 }), spin: 0, size: 60 + Math.floor(r() * 30), cx: 100, cy: 100, op: 100 });
      if (t === 'boolean') { const sid = id(); L.push({ id: sid, type: 'shape', shape: pickOf(SHAPES), n: 3 + Math.floor(r() * 8), inner: 40, size: 90 + Math.floor(r() * 60), cx: 100, cy: 100, turn: Math.floor(r() * 60), col: pal[2], w: 1, fill: false, op: 100, n1: 1, n2: 1.7, n3: 1.7 });
        L.push({ id: id(), type: 'boolean', a: base, b: sid, bop: pickOf({ minus: 1, exclude: 1, intersect: 1 }), hide: true, col: pal[2], w: 1, fill: true, op: 85 }); }
      if (t === 'brush' && window.GeoBrush) { const on = L.slice().reverse().find((x) => x.type === 'spiro' || x.type === 'shape') || L[0], bs = ['sumie', 'callig', 'copperplate', 'sable', 'reed', 'dippen', 'watercolor', 'chalk', 'freehand'];
        L.push({ id: id(), type: 'brush', base: on.id, brush: bs[Math.floor(r() * bs.length)], bw: on.type === 'spiro' ? 0.8 + r() * 1.4 : 2 + r() * 5, col: pal[Math.floor(r() * 3)], char: Math.floor(r() * 50), pieces: r() < 0.5 ? 0 : 4 + Math.floor(r() * 16), bmode: r() < 0.6 ? 'replace' : 'trace', which: 'all', seed: 1 + Math.floor(r() * 999), op: 100 }); }
      if (t === 'pattern') { const on = L.find((x) => x.type === 'shape' || x.type === 'art' || x.type === 'boolean') || L[0], ks = ['rings', 'spiral', 'labyrinth', 'maze', 'hilbert', 'koch', 'sunburst', 'dotfill', 'tiles', 'jigsaw'], k = ks[Math.floor(r() * ks.length)];
        L.push({ id: id(), type: 'pattern', base: on.id, kind: k, n: k === 'hilbert' ? 4 + Math.floor(r() * 2) : k === 'koch' ? 3 + Math.floor(r() * 2) : 5 + Math.floor(r() * 7), gap: 8, seed: 1 + Math.floor(r() * 999), col: pal[Math.floor(r() * 3)], w: 0.6 + r() * 0.8, op: 100,
          look: r() < 0.6 ? 'dots' : 'solid', hue: ['one', 'along', 'each'][Math.floor(r() * 3)], cycles: 0.5 + r() * 2, hue0: Math.floor(r() * 360), glow: false }); }
      if (t === 'knock') { const on = L.slice().reverse().find((x) => x.type === 'follow' || x.type === 'fractal' || x.type === 'spiro') || L[L.length - 1];
        L.push({ id: id(), type: 'knock', base: on.id, base2: r() < 0.4 && L[0] !== on ? L[0].id : '', rule: 'evenodd', hide: true, col: pal[Math.floor(r() * 3)], w: 0, fill: true, op: 100 }); }
      if (t === 'text') { const set = Object.values(SPECIAL)[Math.floor(r() * Object.keys(SPECIAL).length)], ch = Array.from(set)[Math.floor(r() * Array.from(set).length)];
        L.push({ id: id(), type: 'text', text: ch, font: 'Inter', fsize: 10 + Math.floor(r() * 10), bold: false, base, start: 0, repeat: 8 + Math.floor(r() * 16), spacing: 2, side: 'out', cx: 100, cy: 100, turn: 0, col: pal[Math.floor(r() * 3)], op: 100 }); } }
    const SK = Object.keys(SETS).concat(['analogous', 'complementary', 'triad', 'split', 'mono']);   // now and then: paint and texture
    if (opt.pals && opt.pals.length) L.forEach((x) => { if (r() < 0.35) Object.assign(x, { paint: ['linear', 'radial'][Math.floor(r() * 2)], scheme: 'custom', pc1: pal[0], pc2: pal[1], pc3: pal[2], pc4: '', pAngle: Math.floor(r() * 360) }); });
    else L.forEach((x) => { if (r() < 0.18) Object.assign(x, { paint: ['linear', 'radial', 'shine', 'rainbow'][Math.floor(r() * 4)], scheme: SK[Math.floor(r() * SK.length)], pc1: pal[0], pAngle: Math.floor(r() * 360), paintHow: r() < 0.7 ? 'replace' : 'tint' });
      if (r() < 0.1) Object.assign(x, { tex: ['grain', 'paper', 'canvas', 'linen', 'marble', 'wood', 'clouds', 'stripes', 'speckle'][Math.floor(r() * 9)], texAmt: 25 + Math.floor(r() * 40), texSeed: 1 + Math.floor(r() * 999), texHow: r() < 0.6 ? 'multiply' : 'overlay' }); });
    return { v: 1, name: 'Idea ' + seed, seed, layers: L }; }
  // a variation: every number nudged (the same layers and sources)
  function vary(recipe, seed, amt = 0.25) { const r = rnd(seed * 31 + 7), R = JSON.parse(JSON.stringify(recipe));
    R.layers.forEach((L) => { const S = (LAYERS[L.type] || { s: [] }).s; S.forEach(([k, , kind, lo, hi, st]) => { if (kind !== 'range' || L[k] == null || k === 'cx' || k === 'cy') return; const span = (hi - lo) * amt, v = L[k] + (r() - 0.5) * 2 * span; L[k] = Math.max(lo, Math.min(hi, st >= 1 ? Math.round(v) : Math.round(v * 10) / 10)); });
      if (L.src && L.src.kind === 'deco' && r() < 0.5) L.src = { ...L.src, seed: 1 + Math.floor(r() * 999) }; });
    R.name = (recipe.name || 'Design') + ' · variation'; return R; }

  // ------------------------------------------------------------------ IDs and files
  const canon = (o) => JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((m, x) => { m[x] = v[x]; return m; }, {}) : v));
  const sha = (t) => (window.ABD_gen && ABD_gen.sha256 ? ABD_gen.sha256(t) : hash(t));
  const rid = (recipe) => sha(canon({ app: 'ABDGCraft', kind: 'compose', recipe }));
  // a whole SVG file: the art, its fonts (as data, so it shows anywhere) and the recipe (to open again and change)
  function svgFile(art, recipe, fontCss = '') { const id = rid(recipe);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${art.vb.join(' ')}" width="2400" height="2400"><metadata><abdg-recipe xmlns="https://abdgcraft/recipe" rid="${id}">${esc(canon(recipe))}</abdg-recipe></metadata>${art.css || fontCss ? `<style>${fontCss}${art.css || ''}</style>` : ''}${art.body}</svg>`; }
  function recipeFromSvg(text) { const m = text.match(/<abdg-recipe[^>]*>([\s\S]*?)<\/abdg-recipe>/); if (!m) return null; const t = m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); try { return JSON.parse(t); } catch (e) { return null; } }

  window.ABDG_compose = { schemeColours: (L) => schemeColours(L), paintStops: (L) => paintStops(L), palAt: (C, t) => palAt(C, t), SETS, SETNAMES, SCHEMES, FADES, render, regionRings, wand, idea, vary, LAYERS, SHAPES, GEARS, SPECIAL, srcArt, rid, canon, svgFile, recipeFromSvg, shapeRing, spiro, follow, walk, outlineOf };
})();

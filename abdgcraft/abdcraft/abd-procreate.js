/* ABD Procreate brushes (2026-12-26): read .brushset / .brush files in the browser (no server) and turn every brush into our
   brush PARTS (abd-strokes.js): Shape.png → a vector stamp tip (traced), Grain.png → texture, the ~240 Brush.archive settings →
   pressure & size, technique (spacing, jitter, scatter, rotation), medium and deposition (blend, glazed flow, wet mix).
   Pieces: unzip (DecompressionStream), a binary-plist reader, NSKeyedArchiver unarchiving, a marching-squares tracer.
   ABD_procreate.read(file or ArrayBuffer) → [{ id, set, name, settings, shapePng, grainPng, thumbPng, tip: {d}, spec }]
   The brush art stays the user's: it is read on their machine and kept in their browser, never in our code. */
(function () {
  'use strict';
  const r2 = (v) => Math.round(v * 100) / 100;
  // ---- zip: central directory → entries; stored (0) or deflated (8)
  async function unzip(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf); let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip (no end record)');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) { if (dv.getUint32(p, true) !== 0x02014b50) break;
      const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (name.endsWith('/')) continue;
      const lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), st = lo + 30 + lnl + lxl, raw = u8.subarray(st, st + csz);
      out[name] = { meth, raw }; }
    out.get = async (name) => { const f = out[name]; if (!f) return null; if (f.meth === 0) return f.raw;
      const ds = new DecompressionStream('deflate-raw'), s = new Blob([f.raw]).stream().pipeThrough(ds); return new Uint8Array(await new Response(s).arrayBuffer()); };
    return out;
  }
  // ---- binary plist (bplist00)
  function bplist(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder();
    if (td.decode(u8.subarray(0, 6)) !== 'bplist') { return xmlPlist(td.decode(u8)); }
    const T = u8.length - 32, osz = u8[T + 6], rsz = u8[T + 7], num = Number(dv.getBigUint64(T + 8)), top = Number(dv.getBigUint64(T + 16)), ot = Number(dv.getBigUint64(T + 24));
    const uint = (at, sz) => { let v = 0; for (let i = 0; i < sz; i++) v = v * 256 + u8[at + i]; return v; };
    const off = (i) => uint(ot + i * osz, osz), cache = new Map();
    const lenAt = (at, low) => { if (low !== 15) return [low, at + 1]; const m = u8[at + 1], sz = 1 << (m & 15); return [uint(at + 2, sz), at + 2 + sz]; };
    function obj(i) { if (cache.has(i)) return cache.get(i); const at = off(i), b = u8[at], hi = b >> 4, lo = b & 15; let v;
      switch (hi) {
        case 0: v = lo === 8 ? false : lo === 9 ? true : null; break;
        case 1: { const sz = 1 << lo; v = sz === 8 ? Number(dv.getBigInt64(at + 1)) : uint(at + 1, sz); break; }
        case 2: v = lo === 2 ? dv.getFloat32(at + 1) : dv.getFloat64(at + 1); break;
        case 3: v = new Date(978307200000 + dv.getFloat64(at + 1) * 1000); break;
        case 4: { const [n, s] = lenAt(at, lo); v = u8.subarray(s, s + n); break; }
        case 5: { const [n, s] = lenAt(at, lo); v = td.decode(u8.subarray(s, s + n)); break; }
        case 6: { const [n, s] = lenAt(at, lo); let t = ''; for (let k = 0; k < n; k++) t += String.fromCharCode(dv.getUint16(s + k * 2)); v = t; break; }
        case 8: v = { UID: uint(at + 1, lo + 1) }; break;
        case 10: { const [n, s] = lenAt(at, lo); v = []; cache.set(i, v); for (let k = 0; k < n; k++) v.push(obj(uint(s + k * rsz, rsz))); return v; }
        case 13: { const [n, s] = lenAt(at, lo); v = {}; cache.set(i, v); for (let k = 0; k < n; k++) v[obj(uint(s + k * rsz, rsz))] = obj(uint(s + (n + k) * rsz, rsz)); return v; }
        default: v = null; }
      cache.set(i, v); return v; }
    return num ? obj(top) : null;
  }
  function xmlPlist(txt) {   // small XML plists (brushset.plist is sometimes XML)
    const doc = new DOMParser().parseFromString(txt, 'text/xml'), conv = (el) => { if (!el) return null; switch (el.tagName) {
      case 'dict': { const o = {}, ch = [...el.children]; for (let i = 0; i < ch.length; i += 2) o[ch[i].textContent] = conv(ch[i + 1]); return o; }
      case 'array': return [...el.children].map(conv); case 'string': return el.textContent; case 'integer': return parseInt(el.textContent, 10);
      case 'real': return parseFloat(el.textContent); case 'true': return true; case 'false': return false; default: return el.textContent; } };
    return conv(doc.querySelector('plist > *'));
  }
  // ---- NSKeyedArchiver → plain object (UIDs resolved, NSArray / NSDictionary / NSString unwrapped)
  function unarchive(p) {
    const O = p.$objects || [], seen = new Map();
    const res = (v, d = 0) => { if (d > 12) return null; if (v && typeof v === 'object' && 'UID' in v) { const t = O[v.UID]; if (t === '$null') return null; if (seen.has(v.UID)) return seen.get(v.UID); const r = res(t, d + 1); seen.set(v.UID, r); return r; }
      if (Array.isArray(v)) return v.map((x) => res(x, d + 1));
      if (v && typeof v === 'object' && !(v instanceof Uint8Array) && !(v instanceof Date)) {
        if (v['NS.objects'] && v['NS.keys']) { const o = {}; v['NS.keys'].forEach((k, i) => (o[res(k, d + 1)] = res(v['NS.objects'][i], d + 1))); return o; }
        if (v['NS.objects']) return v['NS.objects'].map((x) => res(x, d + 1));
        if ('NS.string' in v) return v['NS.string'];
        const o = {}; for (const k in v) if (k !== '$class') o[k] = res(v[k], d + 1); return o; }
      return v; };
    const root = p.$top && (p.$top.root || Object.values(p.$top)[0]); return res(root);
  }
  // ---- tip picture → vector outline (white = paint, as Procreate's Shape.png; a black-on-white picture is inverted)
  async function trace(png, N = 256) {
    const bmp = await createImageBitmap(new Blob([png], { type: 'image/png' })), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
    // which part is paint: a see-through picture paints with its alpha; otherwise the BORDER tells the background (Procreate: white paint on black,
    // but some tips are black on white, and a big tip can cover most of the square, so overall brightness can’t decide)
    g.clearRect(0, 0, N, N); g.drawImage(bmp, 0, 0, N, N); const px = g.getImageData(0, 0, N, N).data, A = new Float32Array(N * N);
    let aMin = 255, aMax = 0; for (let i = 3; i < px.length; i += 4) { if (px[i] < aMin) aMin = px[i]; if (px[i] > aMax) aMax = px[i]; }
    const useAlpha = aMin < 128 && aMax > 128;
    for (let i = 0; i < N * N; i++) { const al = px[i * 4 + 3] / 255, lum = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255; A[i] = useAlpha ? al : lum; }
    let edge = 0, ne = 0; for (let k = 0; k < N; k++) { edge += A[k] + A[(N - 1) * N + k] + A[k * N] + A[k * N + N - 1]; ne += 4; } edge /= ne;
    if (!useAlpha && edge > 0.5) for (let i = 0; i < N * N; i++) A[i] = 1 - A[i];   // light border → the paint is the dark part
    let mean = 0; for (let i = 0; i < N * N; i++) mean += A[i]; mean /= N * N;
    const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : A[y * N + x]);
    // one outline at cut-off th (marching squares, linear edges), pieces joined by either end so every outline closes
    function contour(th, coarse) { const segs = [];
      for (let y = -1; y < N; y++) for (let x = -1; x < N; x++) {
        const a = at(x, y), b = at(x + 1, y), cc = at(x + 1, y + 1), d = at(x, y + 1), k = (a > th) | ((b > th) << 1) | ((cc > th) << 2) | ((d > th) << 3); if (!k || k === 15) continue;
        const L = (p, q, u, v) => p + (q - p) * ((th - u) / ((v - u) || 1e-9)), T = [L(x, x + 1, a, b), y], R = [x + 1, L(y, y + 1, b, cc)], B = [L(x, x + 1, d, cc), y + 1], Lf = [x, L(y, y + 1, a, d)];
        const E = { 1: [[Lf, T]], 2: [[T, R]], 3: [[Lf, R]], 4: [[R, B]], 5: [[Lf, T], [R, B]], 6: [[T, B]], 7: [[Lf, B]], 8: [[B, Lf]], 9: [[B, T]], 10: [[T, R], [B, Lf]], 11: [[B, R]], 12: [[R, Lf]], 13: [[R, T]], 14: [[T, Lf]] }[k];
        E.forEach((sg) => segs.push(sg)); }
      const key = (p) => Math.round(p[0] * 64) + ',' + Math.round(p[1] * 64), ends = new Map();
      segs.forEach((sg, i) => [0, 1].forEach((e) => { const k = key(sg[e]); (ends.get(k) || ends.set(k, []).get(k)).push(i); }));
      const used = new Uint8Array(segs.length), loops = [];
      for (let i = 0; i < segs.length; i++) { if (used[i]) continue; used[i] = 1; const loop = [segs[i][0], segs[i][1]]; let tail = segs[i][1];
        for (let guard = 0; guard < segs.length; guard++) { const cand = (ends.get(key(tail)) || []).find((j) => !used[j]); if (cand == null) break; used[cand] = 1; const sg = segs[cand]; tail = key(sg[0]) === key(tail) ? sg[1] : sg[0]; loop.push(tail); }
        if (loop.length > 3) loops.push(loop); }
      const step = (N > 200 ? 3 : 2) + (coarse ? 1 : 0), simp = (P) => P.filter((p, i) => i % step === 0 || i === P.length - 1);
      return loops.map((P) => 'M' + simp(P).map((p) => Math.round((p[0] / N - 0.5) * 1000) / 1000 + ' ' + Math.round((p[1] / N - 0.5) * 1000) / 1000).join('L') + 'Z').join(''); }

    // tones: a Procreate tip is greyscale (solid parts, mid-grey shading, light soft edges). When it really has shading, keep 3 tone layers
    // (light ≥ 0.15, mid ≥ 0.45, solid ≥ 0.78) to stack light→solid; a plain black-and-white tip keeps the one outline
    let paint = 0, grey = 0; for (let i = 0; i < N * N; i++) { if (A[i] > 0.12) { paint++; if (A[i] < 0.85) grey++; } }
    // with tones, the mid layer is also the main outline (stored once: l[1] = 1 means "same as d"); light and solid layers keep fewer points
    const toned = paint && grey / paint > 0.12, d = contour(toned ? 0.45 : 0.35), l = toned ? [contour(0.15, true), 1, contour(0.78, true)] : null;
    return { d, l, cover: mean };
  }
  // ---- settings → our parts
  const num = (v, dflt) => (typeof v === 'number' && isFinite(v) ? v : dflt);
  // Procreate's built-in tips (bundledShapePath / bundledGrainPath name them) → our closest parts
  const TIPMAP = [[/hard|round|solid|inker|technical/i, { art: 'fixed1' }], [/soft|airbrush|blur|glow|bleed/i, { art: 'softink', medium: 'air' }], [/chinese|ink|brush-pen|sumi/i, { art: 'texink' }],
    [/crayon|chalk|pastel|pencil|graphite/i, { art: 'chalk' }], [/blotch|splat|spatter|grunge|noise|spray/i, { art: 'grunge' }], [/dry|bristle|oil|acrylic|gouache/i, { art: 'drybrush' }],
    [/water|wet|wash/i, { art: 'softink', medium: 'water' }], [/flat|chisel|marker/i, { art: 'broad' }], [/dot|stipple|halftone/i, { art: 'stipple' }]];
  const GRAINMAP = [[/charcoal|pastel|coarse|chalk/i, 'chalky'], [/canvas|weave|linen/i, 'canvas'], [/paper|stained|board/i, 'paper'], [/noise|speck|grit|sand/i, 'speckle'], [/streak|bristle|dry/i, 'dry']];
  function toSpec(S, hasTip) {
    const spacing = num(S.plotSpacing, 0.1), jit = Math.min(1, num(S.plotJitter, 0) / 15), sizeMax = num(S.maxSize, 0.3);
    const tStart = Math.max(num(S.taperStartLength, 0), num(S.pencilTaperStartLength, 0)), tEnd = Math.max(num(S.taperEndLength, 0), num(S.pencilTaperEndLength, 0));
    const pressure = tStart > 0.05 && tEnd > 0.05 ? 'taper' : tEnd > 0.05 ? 'press' : tStart > 0.05 ? 'lift' : num(S.dynamicsPressureSize, 0) > 0.6 ? 'swell' : 'even';
    const shapeName = String(S.bundledShapePath || ''), grainName = String(S.bundledGrainPath || '');
    let base = (TIPMAP.find(([re]) => re.test(shapeName)) || [0, { art: 'fixed1' }])[1];
    // a grainy built-in tip packed tight (spacing near 0) draws a solid line in Procreate: keep it solid unless the grain itself is dry
    if (spacing < 0.03 && /^(chalk|grunge|stipple)$/.test(base.art) && !/charcoal|pastel|coarse|chalk/i.test(grainName)) base.art === 'chalk' || base.art === 'grunge' || base.art === 'stipple' ? (base = { art: 'fixed1' }) : 0;
    const mix = num(S.dynamicsMix, 0), load = num(S.dynamicsLoad, 0), wetEdges = num(S.dynamicsWetEdges, 0), pOp = num(S.dynamicsPressureOpacity, 0);
    const grain = (GRAINMAP.find(([re]) => re.test(grainName)) || [0, 'none'])[1], dryish = /charcoal|pastel|coarse|chalk/i.test(grainName + shapeName);
    const deposit = num(S.dynamicsBlur, 0) > 0.3 || base.medium === 'air' ? 'spray' : wetEdges > 0.3 ? 'pooled' : mix > 0.6 && load < 0.5 ? 'glaze' : dryish && pOp > 0.5 ? 'dryskip' : 'solid';
    const texture = deposit === 'solid' && !dryish ? 'none' : grain;   // a smooth inking brush stays clean even when it carries a paper grain
    const spec = { pressure, deposit, technique: jit > 0.4 ? 'sketchy' : 'single', texture, medium: base.medium || 'ink', size: Math.max(0.5, Math.min(3, sizeMax * 1.6)),
      stamp: { spacing: Math.max(0.05, Math.min(1.2, spacing * 4 + 0.05)), jitter: jit, scatter: num(S.dynamicsJitterSize, 0), rot: S.shapeOrientation === 1 || num(S.shapeRotation, 0) > 0.5 ? 'follow' : 'fixed', angle: num(S.shapeRotation, 0) * 360, roundness: Math.max(0.15, num(S.shapeRoundness, 1)), opacity: num(S.paintOpacity, 1) },
      builtIn: shapeName || null, grainName: grainName || null };
    // colour: Procreate shifts each stamp's hue, saturation, lightness or darkness at random (and once per stroke): kept as 0…1
    const cj = { hue: num(S.dynamicsJitterHue, 0), sat: num(S.dynamicsJitterSaturation, 0), light: num(S.dynamicsJitterLightness, 0), dark: num(S.dynamicsJitterDarkness, 0), strokeHue: num(S.dynamicsJitterStrokeHue, 0) };
    if (Object.values(cj).some((v) => v > 0.01)) spec.colour = cj;
    if (hasTip && spec.stamp.spacing > 0.6) spec.size = Math.max(2.5, spec.size * 2);   // picture stamps: each one should read as a picture
    if (!hasTip) { Object.assign(spec, { art: base.art, b: 5 }); delete spec.stamp; }   // no picture tip: a stroke shape drawn along the line
    return spec;
  }
  async function read(src, opt = {}) {
    const buf = src instanceof Blob ? await src.arrayBuffer() : src, z = await unzip(buf), names = Object.keys(z).filter((n) => typeof z[n] === 'object' && z[n].raw);
    let order = null, setName = opt.name || (src && src.name ? src.name.replace(/\.brush(set)?$/i, '') : 'Brushes');
    const sp = names.find((n) => /(^|\/)brushset\.plist$/.test(n)); if (sp) { try { const pl = bplist(await z.get(sp)); order = pl.brushes || null; if (pl.name) setName = pl.name; } catch (e) { /* keep defaults */ } }
    const dirs = [...new Set(names.filter((n) => /Brush\.archive$/.test(n)).map((n) => n.replace(/Brush\.archive$/, '')))];
    if (order) dirs.sort((a, b) => order.indexOf(a.replace(/\/$/, '')) - order.indexOf(b.replace(/\/$/, '')));
    const out = [], seenB = new Set();   // some sets store the same brush many times: keep one
    for (const dir of dirs.slice(0, opt.max || 400)) {
      let S = {}; try { S = unarchive(bplist(await z.get(dir + 'Brush.archive'))) || {}; } catch (e) { S = { error: e.message }; }
      const shapeN = names.find((n) => n === dir + 'Shape.png') || (S.bundledShapePath ? null : null), grainN = names.find((n) => n === dir + 'Grain.png'), thN = names.find((n) => n === dir + 'QuickLook/Thumbnail.png');
      const shapePng = shapeN ? await z.get(shapeN) : null, grainPng = grainN ? await z.get(grainN) : null, thumbPng = thN ? await z.get(thN) : null;
      const sig = (S.name || '') + '|' + (shapePng ? shapePng.length : 0) + '|' + (thumbPng ? thumbPng.length : 0); if (opt.dupes !== true && seenB.has(sig)) continue; seenB.add(sig);
      let tip = null; if (shapePng && opt.trace !== false) { try { tip = await trace(shapePng, opt.N || 256); } catch (e) { tip = null; } }
      out.push({ id: dir.replace(/\/$/, ''), set: setName, name: S.name || dir.replace(/\/$/, '').slice(0, 8), settings: S, shapePng, grainPng, thumbPng, tip, spec: toSpec(S, !!(tip && tip.d)) }); }
    return out;
  }
  window.ABD_procreate = { read, unzip, bplist, unarchive, trace, toSpec };
})();

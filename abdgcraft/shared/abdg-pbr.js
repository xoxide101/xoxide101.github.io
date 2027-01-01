/* ABDGCraft PBR (2027-01-01): ONE material standard for every texture and 3D object in the Craft apps: "craft-pbr/1".
   It is the glTF 2.0 metallic–roughness model (what Blender, three.js, Babylon, Unity, Unreal, Godot and 3DCraft/FormaCraft read):
     <name>_basecolor.png   colour, sRGB, no lighting baked in        (old name kept too: _albedo.png)
     <name>_normal.png      tangent-space normal, OpenGL style (green = up: Blender, glTF, three.js, Godot, Unity)
     <name>_normal-dx.png   the same, DirectX style (green = down: Unreal, 3ds Max, Substance DX presets)
     <name>_roughness.png   white = rough (matte), black = smooth (shiny)
     <name>_metallic.png    white = metal, black = not metal
     <name>_ao.png          ambient occlusion: white = open, dark = crevices
     <name>_height.png      height / displacement: white = high (bump apps take it as the bump map)
     <name>_orm.png         packed: R = AO, G = roughness, B = metallic (glTF, Unreal, Godot ORM)
     <name>.gltf            a 1 × 1 tile with the material on it, ready to open (check it, or copy the material)
     material.json          { standard: 'craft-pbr/1', maps, factors, tiling, recipe }  (Craft apps read this first)
   All maps are linear except basecolor. Sizes match (square, power of two when the source is). Seamless when the source is.
     ABDG_pbr.set({ base, height, rough | gloss, metal (0–1 or a canvas), normal?, ao?, strength? }) → { basecolor, normal, normalDX, roughness, metallic, ao, height, orm }
     ABDG_pbr.files(name, set, { png, extra }) → [{ name, data }]   (png(canvas) → Promise<Uint8Array>)
     ABDG_pbr.json(name, set, more) / ABDG_pbr.gltf(name) */
(function () {
  'use strict';
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h || w });
  const px = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const put = (c, d) => { c.getContext('2d').putImageData(d, 0, 0); return c; };
  const grey = (d) => { const n = d.width * d.height, g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = (0.2126 * d.data[i * 4] + 0.7152 * d.data[i * 4 + 1] + 0.0722 * d.data[i * 4 + 2]) / 255; return g; };
  const fromGrey = (g, w, h) => { const c = mk(w, h), d = new ImageData(w, h); for (let i = 0; i < g.length; i++) { const v = Math.round(Math.max(0, Math.min(1, g[i])) * 255); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } return put(c, d); };
  // height → normal (Sobel, wrapping at the edges so a seamless tile stays seamless)
  function normal(hc, strength = 2, dx = false) { const w = hc.width, h = hc.height, H = grey(px(hc)), c = mk(w, h), d = new ImageData(w, h), at = (x, y) => H[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -gx * strength, ny = gy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; if (dx) ny = -ny;
      const o = (y * w + x) * 4; d.data[o] = (nx * 0.5 + 0.5) * 255; d.data[o + 1] = (ny * 0.5 + 0.5) * 255; d.data[o + 2] = (nz * 0.5 + 0.5) * 255; d.data[o + 3] = 255; }
    return put(c, d); }
  const flipG = (nc) => { const c = mk(nc.width, nc.height), d = px(nc); for (let i = 1; i < d.data.length; i += 4) d.data[i] = 255 - d.data[i]; return put(c, d); };
  // height → ambient occlusion: how far each point sits below its (wrapped) surroundings, at two sizes
  function ao(hc, amount = 1) { const w = hc.width, h = hc.height, H = grey(px(hc)), out = new Float32Array(w * h);
    const blur = (src, r) => { const t = new Float32Array(w * h), o = new Float32Array(w * h);
      for (let y = 0; y < h; y++) { let s = 0; for (let k = -r; k <= r; k++) s += src[y * w + ((k + w) % w)]; for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += src[y * w + ((x + r + 1) % w)] - src[y * w + ((x - r + w) % w)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let k = -r; k <= r; k++) s += t[((k + h) % h) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[((y + r + 1) % h) * w + x] - t[((y - r + h) % h) * w + x]; } } return o; };
    const a = blur(H, Math.max(1, Math.round(w / 128))), b = blur(H, Math.max(2, Math.round(w / 32)));
    for (let i = 0; i < out.length; i++) out[i] = 1 - amount * (Math.max(0, a[i] - H[i]) * 2.2 + Math.max(0, b[i] - H[i]) * 1.4);
    return fromGrey(out, w, h); }
  const invert = (c) => { const o = mk(c.width, c.height), d = px(c); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 255 - d.data[i]; d.data[i + 1] = 255 - d.data[i + 1]; d.data[i + 2] = 255 - d.data[i + 2]; } return put(o, d); };
  const flat = (w, h, v) => { const c = mk(w, h), g = c.getContext('2d'), k = Math.round(Math.max(0, Math.min(1, v)) * 255); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(0, 0, w, h); return c; };
  const fit = (c, w, h) => { if (c.width === w && c.height === h) return c; const o = mk(w, h); o.getContext('2d').drawImage(c, 0, 0, w, h); return o; };
  function orm(a, r, m) { const w = a.width, h = a.height, A = px(a), R = px(r), M = px(m), c = mk(w, h), d = new ImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = A.data[i]; d.data[i + 1] = R.data[i]; d.data[i + 2] = M.data[i]; d.data[i + 3] = 255; } return put(c, d); }
  function set(o) { const base = o.base, w = base.width, h = base.height, height = fit(o.height || flat(w, h, 0.5), w, h);
    const roughness = fit(o.rough || (o.gloss ? invert(o.gloss) : flat(w, h, 0.6)), w, h), metallic = o.metal && o.metal.getContext ? fit(o.metal, w, h) : flat(w, h, +o.metal || 0);
    const nrm = o.normal ? fit(o.normal, w, h) : normal(height, o.strength ?? 2), occl = o.ao ? fit(o.ao, w, h) : ao(height);
    return { basecolor: base, normal: nrm, normalDX: flipG(nrm), roughness, metallic, ao: occl, height, orm: orm(occl, roughness, metallic), size: [w, h], metal: o.metal && o.metal.getContext ? null : +o.metal || 0 }; }
  const MAPS = (b) => ({ basecolor: `${b}_basecolor.png`, normal: `${b}_normal.png`, normalDX: `${b}_normal-dx.png`, roughness: `${b}_roughness.png`, metallic: `${b}_metallic.png`, ao: `${b}_ao.png`, height: `${b}_height.png`, orm: `${b}_orm.png` });
  function json(b, S, more = {}) { return { standard: 'craft-pbr/1', workflow: 'metallic-roughness (glTF 2.0)', size: S.size, maps: MAPS(b), colorSpace: { basecolor: 'sRGB', others: 'linear' }, normalStyle: { normal: 'OpenGL (+Y, green up)', normalDX: 'DirectX (−Y, green down)' },
    packed: { orm: 'R = ambient occlusion, G = roughness, B = metallic' }, factors: { metallic: S.metal ?? 1, roughness: 1, normalScale: 1, occlusionStrength: 1, displacement: 0.02 }, tiling: [1, 1], seamless: true, gltf: `${b}.gltf`, ...more }; }
  // a 1 × 1 tile (two triangles, UVs) with the material on it, the geometry inline as a data URI
  function gltf(b) { const pos = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5], nor = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], uv = [0, 0, 1, 0, 1, 1, 0, 1], tan = [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1], idx = [0, 2, 1, 0, 3, 2];
    const f = new Float32Array([...pos, ...nor, ...uv, ...tan]), i16 = new Uint16Array(idx), buf = new Uint8Array(f.byteLength + i16.byteLength); buf.set(new Uint8Array(f.buffer), 0); buf.set(new Uint8Array(i16.buffer), f.byteLength);
    let bin = ''; buf.forEach((x) => { bin += String.fromCharCode(x); }); const M = MAPS(b);
    return { asset: { version: '2.0', generator: 'ABDGCraft craft-pbr/1' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: b }],
      meshes: [{ name: b, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, TANGENT: 3 }, indices: 4, material: 0 }] }],
      materials: [{ name: b, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 }, metallicFactor: 1, roughnessFactor: 1 }, normalTexture: { index: 2 }, occlusionTexture: { index: 1 } }],
      textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }, { source: 2, sampler: 0 }], samplers: [{ wrapS: 10497, wrapT: 10497, magFilter: 9729, minFilter: 9987 }],
      images: [{ uri: M.basecolor }, { uri: M.orm }, { uri: M.normal }],
      buffers: [{ byteLength: buf.byteLength, uri: 'data:application/octet-stream;base64,' + btoa(bin) }],
      bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 48, target: 34962 }, { buffer: 0, byteOffset: 48, byteLength: 48, target: 34962 }, { buffer: 0, byteOffset: 96, byteLength: 32, target: 34962 }, { buffer: 0, byteOffset: 128, byteLength: 64, target: 34962 }, { buffer: 0, byteOffset: 192, byteLength: 12, target: 34963 }],
      accessors: [{ bufferView: 0, componentType: 5126, count: 4, type: 'VEC3', min: [-0.5, 0, -0.5], max: [0.5, 0, 0.5] }, { bufferView: 1, componentType: 5126, count: 4, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: 4, type: 'VEC2' }, { bufferView: 3, componentType: 5126, count: 4, type: 'VEC4' }, { bufferView: 4, componentType: 5123, count: 6, type: 'SCALAR' }] }; }
  async function files(b, S, { png, dir = '' } = {}) { const M = MAPS(b), out = []; for (const k of Object.keys(M)) out.push({ name: dir + M[k], data: await png(S[k]) });
    out.push({ name: dir + b + '.gltf', data: JSON.stringify(gltf(b), null, 1) }); return out; }
  // ---- standard materials (craft-pbr/1): one table for every 3D object in every Craft app. base colour comes from the object; these are the surface.
  // rough 0 = mirror, 1 = chalk; metal 0 or 1 (in between only for dust or wear); alpha < 1 = see-through (glass); ior for glass/glaze notes.
  const MATERIALS = {
    'terracotta': { rough: 0.88, metal: 0 }, 'glazed ceramic': { rough: 0.12, metal: 0, clearcoat: 1 }, 'speckled stoneware': { rough: 0.62, metal: 0 }, 'porcelain': { rough: 0.2, metal: 0, clearcoat: 0.6 },
    'concrete': { rough: 0.92, metal: 0 }, 'brass': { rough: 0.32, metal: 1 }, 'copper': { rough: 0.36, metal: 1 }, 'glass': { rough: 0.04, metal: 0, alpha: 0.32, ior: 1.5 },
    'wicker': { rough: 0.9, metal: 0 }, 'wood staves': { rough: 0.7, metal: 0 }, 'plastic': { rough: 0.45, metal: 0 }, 'matte ceramic': { rough: 0.72, metal: 0 }, 'enamel': { rough: 0.18, metal: 0, clearcoat: 0.8 },
    'fibreglass': { rough: 0.5, metal: 0 }, 'stone': { rough: 0.82, metal: 0 }, 'paper': { rough: 0.95, metal: 0 }, 'cloth': { rough: 0.98, metal: 0 }, 'leather': { rough: 0.6, metal: 0 }, 'gold leaf': { rough: 0.25, metal: 1 },
    'silver': { rough: 0.2, metal: 1 }, 'iron': { rough: 0.55, metal: 1 }, 'rubber': { rough: 0.85, metal: 0 } };
  const lin = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };   // glTF baseColorFactor is linear
  const rgba = (hex, a = 1) => { const h = String(hex || '#cccccc').replace('#', ''), v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0); return [lin(v[0]), lin(v[1]), lin(v[2]), a]; };
  function material(name, colour, maps = {}) { const M = MATERIALS[name] || { rough: 0.6, metal: 0 }, a = M.alpha ?? 1, m = { name: name || 'material', pbrMetallicRoughness: { baseColorFactor: rgba(colour, a), metallicFactor: M.metal, roughnessFactor: M.rough }, doubleSided: true };
    if (a < 1) m.alphaMode = 'BLEND'; if (M.clearcoat) { m.extensions = { KHR_materials_clearcoat: { clearcoatFactor: M.clearcoat, clearcoatRoughnessFactor: 0.05 } }; }
    if (M.ior) { m.extensions = Object.assign(m.extensions || {}, { KHR_materials_ior: { ior: M.ior } }); } return m; }

  // ---- lathe: a solid of revolution from a side profile. pts = [[y, r], ...] in mm, bottom to top (outer wall).
  // o.wall mm thick walls + floor (0 = a thin open surface), o.seg around (default 96). Returns { pos, nor, uv, idx, box } (metres, glTF: Y up).
  function lathe(pts, o = {}) { const seg = o.seg || 96, wall = Math.max(0, o.wall ?? 3), k = 0.001, P = [], N = [], U = [], I = [], WR = o.uv === 'wrap', y0 = pts[0][0], yH = pts[pts.length - 1][0] - y0 || 1;   /* uv 'wrap': the outer wall maps by height onto the top 90 % of a wrap-round picture (rim at the top), all else onto the plain strip below */
    const ring = (prof, flip) => { const L = [0]; for (let i = 1; i < prof.length; i++) L.push(L[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); const tot = L[L.length - 1] || 1, s0 = P.length / 3;
      prof.forEach(([y, r], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dy = b[0] - a[0], dr = b[1] - a[1], ln = Math.hypot(dy, dr) || 1;
        for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), f = 1; P.push(r * c * k, y * k, r * s * k); N.push(f * dy / ln * c, -f * dr / ln, f * dy / ln * s); U.push(j / seg, WR ? (flip ? 0.95 : 0.9 * (1 - (y - y0) / yH)) : (flip ? 1 - L[i] / tot : L[i] / tot) * 0.5 + (flip ? 0.5 : 0)); } });
      for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) { const a = s0 + i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); /* the reversed inner profile already turns its faces and normals inward */ } };
    const disc = (y, r, up) => { const c0 = P.length / 3; P.push(0, y * k, 0); N.push(0, up ? 1 : -1, 0); U.push(0.5, WR ? 0.95 : 0.5);
      for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2; P.push(r * Math.cos(t) * k, y * k, r * Math.sin(t) * k); N.push(0, up ? 1 : -1, 0); U.push(WR ? 0.5 : 0.5 + 0.5 * Math.cos(t), WR ? 0.95 : 0.5 + 0.5 * Math.sin(t)); }
      for (let j = 0; j < seg; j++) if (up) I.push(c0, c0 + 2 + j, c0 + 1 + j); else I.push(c0, c0 + 1 + j, c0 + 2 + j); };
    const annulus = (y, r0, r1) => { const s0 = P.length / 3; for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(r0 * c * k, y * k, r0 * s * k, r1 * c * k, y * k, r1 * s * k); N.push(0, 1, 0, 0, 1, 0); U.push(j / seg, WR ? 0.95 : 0, j / seg, WR ? 0.95 : 1); }
      for (let j = 0; j < seg; j++) { const a = s0 + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
    const out = pts.map(([y, r]) => [y, Math.max(0, r)]); ring(out, false); disc(out[0][0], out[0][1], false);
    if (wall > 0) { const H = out[out.length - 1][0], inn = out.filter(([y]) => y >= out[0][0] + wall).map(([y, r]) => [y, Math.max(0.2, r - wall)]);
      if (inn.length > 1) { ring(inn.slice().reverse(), true); disc(inn[0][0], inn[0][1], true); annulus(H, inn[inn.length - 1][1], out[out.length - 1][1]); } }
    return withBox({ pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U), idx: new Uint32Array(I) }); }

  // ---- tube: a round bar along a path (handles, spouts, rails). path = [[x, y, z], ...] mm; r = mm or [start, end] (tapers); closed ends.
  // Frames by parallel transport, so the bar never twists. Returns the same mesh shape as lathe().
  function tube(path, r, o = {}) { const seg = o.seg || 18, k = 0.001, n = path.length, P = [], N = [], U = [], I = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const T = path.map((p, i) => nrm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]))), rr = (i) => (Array.isArray(r) ? r[0] + (r[1] - r[0]) * i / (n - 1) : r);
    let Nv = nrm(crs(T[0], Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); const F = [];
    for (let i = 0; i < n; i++) { if (i) { const d = dot(Nv, T[i]); Nv = nrm([Nv[0] - T[i][0] * d, Nv[1] - T[i][1] * d, Nv[2] - T[i][2] * d]); } F.push([Nv, crs(Nv, T[i])]); }
    for (let i = 0; i < n; i++) { const [a, b] = F[i], q = path[i], R = rr(i); for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), v = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s];
      P.push((q[0] + v[0] * R) * k, (q[1] + v[1] * R) * k, (q[2] + v[2] * R) * k); N.push(v[0], v[1], v[2]); U.push(j / seg, i / (n - 1)); } }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    [[0, -1], [n - 1, 1]].forEach(([i, f]) => { const [a, b] = F[i], q = path[i], R = rr(i), c0 = P.length / 3, t = T[i]; P.push(q[0] * k, q[1] * k, q[2] * k); N.push(t[0] * f, t[1] * f, t[2] * f); U.push(0.5, 0.5);
      for (let j = 0; j <= seg; j++) { const th = j / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); P.push((q[0] + (a[0] * c + b[0] * s) * R) * k, (q[1] + (a[1] * c + b[1] * s) * R) * k, (q[2] + (a[2] * c + b[2] * s) * R) * k); N.push(t[0] * f, t[1] * f, t[2] * f); U.push(0.5 + 0.5 * c, 0.5 + 0.5 * s); }
      for (let j = 0; j < seg; j++) if (f < 0) I.push(c0, c0 + 1 + j, c0 + 2 + j); else I.push(c0, c0 + 2 + j, c0 + 1 + j); });
    return withBox({ pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U), idx: new Uint32Array(I) }); }
  function withBox(m) { const P = m.pos, mx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { mx[a] = Math.min(mx[a], P[i + a]); mx[a + 3] = Math.max(mx[a + 3], P[i + a]); } m.box = mx; return m; }
  // move a mesh by [dx, dy, dz] mm; merge meshes into one (one material); stand(): lift so it rests on y = 0
  function move(m, d) { const P = m.pos; for (let i = 0; i < P.length; i += 3) { P[i] += d[0] * 0.001; P[i + 1] += d[1] * 0.001; P[i + 2] += d[2] * 0.001; } return withBox(m); }
  function merge(list) { list = list.filter(Boolean); let nv = 0, ni = 0; list.forEach((m) => { nv += m.pos.length / 3; ni += m.idx.length; }); const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let v = 0, q = 0;
    list.forEach((m) => { pos.set(m.pos, v * 3); nor.set(m.nor, v * 3); uv.set(m.uv, v * 2); for (let i = 0; i < m.idx.length; i++) idx[q + i] = m.idx[i] + v; v += m.pos.length / 3; q += m.idx.length; }); return withBox({ pos, nor, uv, idx }); }
  function stand(m) { return move(m, [0, -m.box[1] * 1000, 0]); }
  // build a whole object from a parts list: { lathe: [[y, r]...], wall, at: [x, y, z] } | { tube: [[x, y, z]...], r } (all mm)
  // a leaf or grass blade: a strip along path [[x,y,z]…] (mm), half-width per point (number or list); the flat side faces up-ish (side = tangent × up). Double-sided via the material.
  function blade(path, hw) { const k = 0.001, n = path.length, P = [], N = [], U = [], I = [], W = (i) => (Array.isArray(hw) ? hw[i] : hw);
    for (let i = 0; i < n; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(t[0], t[1], t[2]) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl;
      let sd = [t[2], 0, -t[0]], sl = Math.hypot(sd[0], sd[2]); if (sl < 1e-4) { sd = [1, 0, 0]; sl = 1; } sd = [sd[0] / sl, 0, sd[2] / sl]; const nm = [sd[1] * t[2] - sd[2] * t[1], sd[2] * t[0] - sd[0] * t[2], sd[0] * t[1] - sd[1] * t[0]], w = W(i), q = path[i];
      [-1, 0, 1].forEach((f, j) => { const lift = j === 1 ? w * 0.18 : 0; P.push((q[0] + sd[0] * w * f + nm[0] * lift) * k, (q[1] + sd[1] * w * f + nm[1] * lift) * k, (q[2] + sd[2] * w * f + nm[2] * lift) * k); N.push(nm[0], nm[1], nm[2]); U.push(j / 2, i / (n - 1)); }); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1); }
    return withBox({ pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U), idx: new Uint32Array(I) }); }
  // a box from x0..x1, y0..y1, z0..z1 (mm). uvf(face) → a function (x, y, z) → [u, v] to show part of a picture on that face, or null = the plain strip at v = plain (default 0.95). faces: 'px','nx','py','ny','pz','nz'
  function box(x0, x1, y0, y1, z0, z1, uvf, plain = 0.95) { const k = 0.001, P = [], N = [], U = [], I = [];
    const F = { px: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]], nx: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], py: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
      ny: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]], pz: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], nz: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]] };
    Object.keys(F).forEach((f) => { const c = F[f], n = c[4], s0 = P.length / 3, g = uvf ? uvf(f) : null; for (let i = 0; i < 4; i++) { const q = c[i]; P.push(q[0] * k, q[1] * k, q[2] * k); N.push(n[0], n[1], n[2]); const uv = g ? g(q[0], q[1], q[2]) : [0.5, plain]; U.push(uv[0], uv[1]); } I.push(s0, s0 + 1, s0 + 2, s0, s0 + 2, s0 + 3); });
    return withBox({ pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U), idx: new Uint32Array(I) }); }
  function build(parts, o = {}) { const wr = parts.some((p) => p.uv === 'wrap'), fin = o.noStand ? (m) => m : stand;   /* o.noStand: keep the parts' own frame (to line up other meshes with it) */
    return fin(merge(parts.map((p) => { const m = p.lathe ? move(lathe(p.lathe, { wall: p.wall ?? 0, seg: o.seg || 96, uv: p.uv }), p.at || [0, 0, 0]) : p.tube ? tube(p.tube, p.r, { seg: o.tseg || 18 }) : null;
      if (m && wr && p.uv !== 'wrap') for (let i = 0; i < m.uv.length; i += 2) { m.uv[i] = 0.5; m.uv[i + 1] = 0.95; } return m; }))); }

  // ---- GLB (binary glTF 2.0): one mesh, one craft-pbr material, optional PNG maps { base, orm, normal } (Uint8Array). Returns an ArrayBuffer.
  // a .glb of one object, or of a scene: glbScene([{ mesh, mat, maps: { base, orm, normal } (PNG bytes), name }]) → one node, mesh and material per object (each its own pictures)
  function glb(m, mat, maps = {}, name = 'craft object') { return glbScene([{ mesh: m, mat, maps, name }]); }
  function glbScene(items, sceneName = 'craft scene') { const parts = [], views = [], pad4 = (n) => (n + 3) & ~3; let off = 0;
    const add = (arr, target) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); views.push(Object.assign({ buffer: 0, byteOffset: off, byteLength: b.byteLength }, target ? { target } : {})); parts.push(b); const p = pad4(b.byteLength) - b.byteLength; if (p) parts.push(new Uint8Array(p)); off += pad4(b.byteLength); return views.length - 1; };
    const J = { asset: { version: '2.0', generator: 'Craft apps · craft-pbr/1' }, scene: 0, scenes: [{ name: sceneName, nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: views, buffers: [] }, ext = new Set();
    const tex = (png) => { const v = add(png); J.images = J.images || []; J.textures = J.textures || []; J.images.push({ bufferView: v, mimeType: png[0] === 0xff && png[1] === 0xd8 ? 'image/jpeg' : 'image/png' });   /* PNG or JPEG bytes, told apart by their first bytes */ J.textures.push({ source: J.images.length - 1, sampler: 0 }); J.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }]; return { index: J.textures.length - 1 }; };
    items.forEach((it, k) => { const m = it.mesh, n = m.pos.length / 3, a0 = J.accessors.length, maps = it.maps || {};
      const vP = add(m.pos, 34962), vN = add(m.nor, 34962), vU = add(m.uv, 34962), vI = add(m.idx, 34963);
      J.accessors.push({ bufferView: vP, componentType: 5126, count: n, type: 'VEC3', min: m.box.slice(0, 3), max: m.box.slice(3) }, { bufferView: vN, componentType: 5126, count: n, type: 'VEC3' }, { bufferView: vU, componentType: 5126, count: n, type: 'VEC2' }, { bufferView: vI, componentType: 5125, count: m.idx.length, type: 'SCALAR' });
      const M0 = JSON.parse(JSON.stringify(it.mat)), pr = M0.pbrMetallicRoughness; if (maps.base) pr.baseColorTexture = tex(maps.base); if (maps.orm) { pr.metallicRoughnessTexture = tex(maps.orm); M0.occlusionTexture = tex(maps.orm); } if (maps.normal) M0.normalTexture = tex(maps.normal);
      if (M0.extensions) Object.keys(M0.extensions).forEach((e) => ext.add(e)); J.materials.push(M0);
      J.meshes.push({ name: it.name || 'object ' + (k + 1), primitives: [{ attributes: { POSITION: a0, NORMAL: a0 + 1, TEXCOORD_0: a0 + 2 }, indices: a0 + 3, material: k }] }); J.nodes.push({ mesh: k, name: it.name || 'object ' + (k + 1) }); J.scenes[0].nodes.push(k); });
    if (ext.size) J.extensionsUsed = [...ext];
    J.buffers = [{ byteLength: off }]; const js = new TextEncoder().encode(JSON.stringify(J)), jl = pad4(js.length), out = new Uint8Array(12 + 8 + jl + 8 + off), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true); out.set(js, 20); for (let i = 20 + js.length; i < 20 + jl; i++) out[i] = 0x20;
    dv.setUint32(20 + jl, off, true); dv.setUint32(24 + jl, 0x004e4942, true); let p = 28 + jl; for (const b of parts) { out.set(b, p); p += b.byteLength; } return out.buffer; }
  // turn a mesh round an axis ('x' | 'y' | 'z') by deg (positions and normals), e.g. a book spine-out: turn(m, 'y', 90)
  function turn(m, axis, deg) { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), P = Float32Array.from(m.pos), N = Float32Array.from(m.nor);
    const rot = (A, i) => { const x = A[i], y = A[i + 1], z = A[i + 2]; if (axis === 'y') { A[i] = x * c + z * s; A[i + 2] = -x * s + z * c; } else if (axis === 'z') { A[i] = x * c - y * s; A[i + 1] = x * s + y * c; } else { A[i + 1] = y * c - z * s; A[i + 2] = y * s + z * c; } };
    for (let i = 0; i < P.length; i += 3) { rot(P, i); rot(N, i); } return withBox({ pos: P, nor: N, uv: m.uv, idx: m.idx }); }

  // ---- a three.js mesh of the same data (for previews: what you see is what the .glb holds)
  function threeMesh(TH, m, mat, base) { const g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new TH.BufferAttribute(m.nor, 3)); g.setAttribute('uv', new TH.BufferAttribute(m.uv, 2)); g.setIndex(new TH.BufferAttribute(m.idx, 1));
    const pr = mat.pbrMetallicRoughness, c = pr.baseColorFactor, M = new (TH.MeshPhysicalMaterial || TH.MeshStandardMaterial)({ color: new TH.Color(c[0], c[1], c[2]), metalness: pr.metallicFactor, roughness: pr.roughnessFactor, side: TH.DoubleSide, transparent: c[3] < 1, opacity: c[3] });
    const cc = mat.extensions && mat.extensions.KHR_materials_clearcoat; if (cc && 'clearcoat' in M) { M.clearcoat = cc.clearcoatFactor; M.clearcoatRoughness = cc.clearcoatRoughnessFactor; }
    if (base) { const t = new TH.CanvasTexture(base); t.flipY = false; if ('colorSpace' in t) t.colorSpace = TH.SRGBColorSpace; t.wrapS = TH.RepeatWrapping; t.anisotropy = 8; M.map = t; } return new TH.Mesh(g, M); }

  window.ABDG_pbr = { standard: 'craft-pbr/1', set, files, json, gltf, maps: MAPS, normal, ao, orm, MATERIALS, material, lathe, tube, box, blade, move, turn, merge, stand, build, glb, glbScene, threeMesh };
})();

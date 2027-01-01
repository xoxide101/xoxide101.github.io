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
  window.ABDG_pbr = { standard: 'craft-pbr/1', set, files, json, gltf, maps: MAPS, normal, ao, orm };
})();

/* ABDGCraft 3D OBJECTS (2027-01-01): the generated things as craft-pbr/1 solids with their art as a picture.
   ABDG_obj3d.book({ kind, seed, pages }, { px })  → { mesh, mat, tex (canvas), G (the book math), r (the wrap render), mn (material name) }
   ABDG_obj3d.pot(o, seed, { wall, px, pattern, plant })  → { mesh, mat, tex, r, extras: [{ name, mesh, mat }] (soil and plant, in the same frame) }
   ABDG_obj3d.png(canvas) / .jpg(canvas) → picture bytes for ABDG_pbr.glb / glbScene (either works).   Needs abdg-pbr.js, and abd-bookskin.js / abd-potskin.js for books / pots.
   Picture layout (both): the art on the top 90 %, then plain strips (board edge or body colour 0.90–0.95, page edges 0.95–1). Sizes in mm, Y up. */
(function () {
  'use strict';
  const PB = () => window.ABDG_pbr;
  const image = (svg) => new Promise((ok, no) => { const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image(); im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('the picture did not draw')); }; im.src = u; });
  const png = async (c) => new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer());
  const jpg = async (c, q = 0.88) => new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q))).arrayBuffer());   /* for scenes: many pictures, much smaller files */

  // —— books (engine: abd-bookskin.js, read as is): the wrap back | spine | front with no turn-ins or bleed is exactly the three outer faces
  const pbrOf = (m) => /leather|calf|morocco/i.test(m) ? 'leather' : /cloth|buckram/i.test(m) ? 'cloth' : /vinyl/i.test(m) ? 'plastic' : 'paper';
  const bookOpts = (it) => Object.assign({ kind: it.kind || 'book' }, it.pages ? { pages: it.pages } : {}, it.o || {});
  async function bookTex(it, px = 2048) { const BK = window.ABD_bookskin; if (!BK) throw new Error('the book engine (abd-bookskin.js) is not loaded');
    const r = BK.render(Object.assign(bookOpts(it), { view: 'wrap', turnIn: 0, bleed: 0 }), it.seed, 'bw' + it.seed), G = r.geom, W = px, hA = Math.max(128, Math.min(4096, Math.round(W * G.outer.h / G.outer.w))), H = Math.round(hA / 0.9);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(await image(r.svg), 0, 0, W, hA);
    const p = g.getImageData(W - 4, Math.round(hA / 2), 1, 1).data; g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; g.fillRect(0, hA, W, Math.round(H * 0.95) - hA);
    const y0 = Math.round(H * 0.95), leaves = Math.min(Math.round(px / 4), Math.max(8, Math.round(G.pages.count / 2))); g.fillStyle = '#efe7d3'; g.fillRect(0, y0, W, H - y0); g.fillStyle = 'rgba(110,92,64,.28)';
    for (let i = 0; i < leaves; i++) g.fillRect(Math.round((i + 0.5) / leaves * W), y0, 1, H - y0);
    return { c, r, G }; }
  // the solid: front and back boards, the spine, the page block set in by the squares (spine on −x, front cover facing +z)
  function bookMesh(G) { const B = PB(), cw = G.cover.w, ch = G.cover.h, sw = Math.max(0.8, G.spine.w), bd = Math.max(0.15, Math.min(4, G.board || 0.3)), W = 2 * cw + G.spine.w, sq = G.board >= 1.5 ? 3 : 0.6;
    const v = (y) => 0.9 * (ch / 2 - y) / ch, f0 = (cw + G.spine.w) / W;
    const front = (f) => f === 'pz' ? (x, y) => [f0 + (x + cw / 2) / W, v(y)] : null, back = (f) => f === 'nz' ? (x, y) => [(cw / 2 - x) / W, v(y)] : null, spine = (f) => f === 'nx' ? (x, y, z) => [(cw + (z + sw / 2) / sw * G.spine.w) / W, v(y)] : null;
    const pg = (f) => f === 'px' || f === 'py' || f === 'ny' ? (x, y, z) => [(z + sw / 2 - bd) / Math.max(0.01, sw - 2 * bd), 0.975] : null;
    const parts = [B.box(-cw / 2, cw / 2, -ch / 2, ch / 2, sw / 2 - bd, sw / 2, front, 0.925), B.box(-cw / 2, cw / 2, -ch / 2, ch / 2, -sw / 2, -sw / 2 + bd, back, 0.925), B.box(-cw / 2 - bd, -cw / 2, -ch / 2, ch / 2, -sw / 2, sw / 2, spine, 0.925)];
    if (sw - 2 * bd > 0.3) parts.push(B.box(-cw / 2, cw / 2 - sq, -ch / 2 + sq, ch / 2 - sq, -sw / 2 + bd, sw / 2 - bd, pg, 0.975));
    return B.stand(B.merge(parts)); }
  async function book(it, o = {}) { const t = await bookTex(it, o.px || 2048), mn = t.r.mat || 'paper'; return { mesh: bookMesh(t.G), mat: PB().material(pbrOf(mn), '#ffffff'), tex: t.c, G: t.G, r: t.r, mn }; }

  // —— pots (engine: abd-potskin.js): the front half laid flat (o.unwrap), two copies round the pot, the body colour below for inside, lid and handles
  async function potTex(o, seed, px = 2048) { const K = window.ABD_potskin, u = K.render(Object.assign({}, o, { unwrap: 1 }), seed, 'u3' + seed); if (!u || !u.tex) return null;
    const W = px, hArt = Math.max(128, Math.min(px, Math.round(W * u.height / u.circ))), H = Math.round(hArt / 0.9), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = await image(u.tex);
    g.fillStyle = u.colour; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W / 2, hArt); g.drawImage(im, W / 2, 0, W / 2, hArt); return c; }
  async function pot(o, seed, opt = {}) { const K = window.ABD_potskin; if (!K) throw new Error('the pot engine (abd-potskin.js) is not loaded');
    const r = opt.r || K.render(o, seed, 'g3' + seed), tex = opt.pattern === false ? null : await potTex(o, seed, opt.px || 2048).catch(() => null), mat = PB().material(r.mat, r.colour);
    if (tex) { const f = mat.pbrMetallicRoughness.baseColorFactor; mat.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, f[3]]; }   /* glTF multiplies the picture by the factor: white keeps its colours */
    const B = PB(), parts = [{ lathe: r.lathe, wall: opt.wall == null ? 3 : opt.wall, uv: tex ? 'wrap' : undefined }].concat(opt.bodyOnly ? [] : r.parts3d || []);
    const raw = B.build(parts, { seg: opt.seg || 128, noStand: true }), dy = -raw.box[1] * 1000, mesh = B.stand(raw);   // the plant is grown in the pot's own frame, then lifted the same amount
    const extras = opt.plant === false || !r.plant3d ? [] : plant(r.plant3d, opt.wall == null ? 3 : opt.wall).map((e) => Object.assign(e, { mesh: B.move(e.mesh, [0, dy, 0]) }));
    return { mesh, mat, tex, r, extras }; }

  // —— plants (2027-01-01): grown from the engine's plant3d { kind 2 leafy, 3 rosette, 4 grass, 5 trailing vine, h (mm), top (rim y), r (opening radius), seed }
  // leaves are blades along a rising, arching path (width swells then tapers: sin^0.8); the soil is a flat disc just below the rim
  function plant(P3, wall) { const B = PB(), rnd = ((sd) => { let s = (Math.abs(Math.round(sd * 7 + 13)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(P3.seed), R = rnd;
    const h = P3.h, rIn = Math.max(2, P3.r - wall), sy = P3.top - Math.max(3, P3.top * 0.05), GR = ['#3f7a3a', '#4f8f45', '#2e5e2e', '#5f9f4c', '#6b8f3a'], green = GR[Math.floor(R() * GR.length)];
    const leaf = (bx, bz, yaw, pitch, len, droop, wid, n = 9, by = sy) => { const path = [], hw = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), d = len * u * Math.cos(pitch), y = len * u * Math.sin(pitch) - droop * len * u * u;
        path.push([bx + Math.cos(yaw) * d, by + y, bz + Math.sin(yaw) * d]); hw.push(Math.max(0.25, wid * Math.pow(Math.sin(Math.PI * Math.min(0.98, u * 0.92 + 0.04)), 0.8))); } return B.blade(path, hw); };
    const L = [], stems = [];
    if (P3.kind === 2 || P3.kind === 5) { const n = P3.kind === 5 ? 4 : 7 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { const yaw = i / n * Math.PI * 2 + (R() - 0.5) * 0.5, len = h * (P3.kind === 5 ? 0.6 : 0.8 + 0.35 * R());   /* tip height ≈ len × (sin pitch − droop): upright, arching at the end */
        L.push(leaf(Math.cos(yaw) * rIn * 0.12, Math.sin(yaw) * rIn * 0.12, yaw, 1.1 + R() * 0.3, len, 0.2 + R() * 0.25, len * 0.19, 11)); } }
    if (P3.kind === 3) for (let j = 0; j < 3; j++) { const n = 9 - j * 2; for (let i = 0; i < n; i++) { const yaw = (i + j * 0.5) / n * Math.PI * 2, len = Math.min(rIn * 1.1, h * 0.5) * (1 - j * 0.22);
        L.push(leaf(0, 0, yaw, 0.3 + j * 0.38, len, 0.12, len * 0.34, 7)); } }
    if (P3.kind === 4) { const n = 22 + Math.floor(R() * 10); for (let i = 0; i < n; i++) { const yaw = R() * Math.PI * 2, rr = Math.sqrt(R()) * rIn * 0.6, len = h * (0.55 + 0.5 * R());
        L.push(leaf(Math.cos(yaw) * rr, Math.sin(yaw) * rr, yaw + (R() - 0.5), 1.2 + R() * 0.3, len, 0.25 + R() * 0.2, 1 + len * 0.02, 8)); } }
    if (P3.kind === 5) [0.4, 1.9, 3.5, 5.0].forEach((yaw) => { const drop = P3.top * (0.35 + 0.35 * R()), rim = P3.r + 3, out = Math.max(rim, (P3.rMax || P3.r) * 1.05 + 3), path = [];   // trailing stems: up over the rim, out past the widest part of the pot, then down
        for (let i = 0; i <= 16; i++) { const u = i / 16; let rr, y;
          if (u < 0.25) { rr = rIn * 0.5 + (rim - rIn * 0.5) * (u / 0.25); y = sy + 6 * Math.sin(u / 0.25 * Math.PI / 2); }
          else if (u < 0.5) { const v = (u - 0.25) / 0.25; rr = rim + (out - rim) * Math.sin(v * Math.PI / 2); y = sy + 6 - drop * 0.35 * v * v; }
          else { const v = (u - 0.5) / 0.5; rr = out + v * 4; y = sy + 6 - drop * (0.35 + 0.65 * v); }
          path.push([Math.cos(yaw) * rr, y, Math.sin(yaw) * rr]); }
        stems.push(B.tube(path, 1.1, { seg: 6 })); path.forEach((q, i) => { if (i > 2 && i % 2 === 0) L.push(leaf(q[0], q[2], yaw + (i % 4 ? 0.6 : -0.6), -0.2, h * 0.14, 0.1, h * 0.05, 6, q[1])); }); });
    const out = [{ name: 'soil', mesh: B.lathe([[sy, 0.2], [sy, rIn]], { wall: 0, seg: 48 }), mat: B.material('soil', '#4a3222') }];
    if (L.length || stems.length) out.push({ name: 'plant', mesh: B.merge(L.concat(stems)), mat: B.material('plant', green) }); return out; }


  window.ABDG_obj3d = { book, bookTex, bookMesh, pot, potTex, plant, png, jpg, image, pbrOf };
})();

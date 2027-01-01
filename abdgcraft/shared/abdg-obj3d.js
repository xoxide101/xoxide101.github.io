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
    const wl = opt.wall == null ? 3 : opt.wall, C = opt.contents, M = r.mouth3d;
    const got = C == null ? (opt.plant === false || !r.plant3d ? [] : plant(r.plant3d, wl)) : !M || C === 'none' ? [] : /^plant/.test(C) ? plant(Object.assign({ kind: +C.slice(5) || 2, h: Math.min(M.R * 1.45, M.top * 1.1) }, M), wl) : contents(C, Object.assign({ maxH: opt.maxH }, M), wl, opt.seedC || seed);
    const extras = got.map((e) => Object.assign(e, { mesh: B.move(e.mesh, [0, dy, 0]) }));
    return { mesh, mat, tex, r, extras }; }

  // —— contents (2027-01-01): pencils and pens, paint brushes, flowers standing in an open pot; each thing built along +y, leaned out from the middle, resting so about half shows above the rim
  const CONTENTS = { pencils: 'Pencils and pens', brushes: 'Paint brushes', flowers: 'Flowers', 'plant2': 'Plant: leafy', 'plant3': 'Plant: succulent rosette', 'plant4': 'Plant: grass', 'plant5': 'Plant: trailing vine', none: 'Empty' };
  function contents(kind, M, wall, sd) { const B = PB(), R = ((x) => { let s = (Math.abs(Math.round(x * 11 + 5)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(sd);
    const rIn = Math.max(3, M.r - wall - 2), bins = new Map(), add = (key, colour, matName, mesh) => { if (!bins.has(key)) bins.set(key, { name: key, mat: B.material(matName, colour), L: [] }); bins.get(key).L.push(mesh); };
    const L0 = (prof, seg) => B.lathe(prof, { wall: 0, seg });
    const fl = Math.max(M.floor || 0, M.top * 0.06) + 2;   /* the inside floor: above a stem or foot */
    const place = (parts, len, i, n) => { const a = (i / n) * Math.PI * 2 + R() * 0.6, rr = n > 1 ? rIn * 0.3 * R() : 0, spin = R() * 360, by = Math.max(fl, Math.min(M.top - len * (0.55 + R() * 0.12), M.maxH ? M.maxH - len - 4 : 1e9)),   /* sink deeper to stay under a shelf when it can */
        atRim = n > 1 ? rIn * (0.5 + 0.38 * R()) : 0, tilt = Math.min(24, Math.atan2(Math.max(0, atRim - rr), Math.max(15, M.top - by)) * 180 / Math.PI);   /* foot near the middle, leaning out to rest inside the rim */
      parts.forEach((p) => { let m = B.turn(p.mesh, 'y', spin); m = B.turn(m, 'z', -tilt); m = B.turn(m, 'y', -a * 180 / Math.PI); add(p.key, p.colour, p.mat, B.move(m, [Math.cos(a) * rr, by, Math.sin(a) * rr])); }); };
    const PENC = ['#f2c230', '#2f6fb5', '#c0392b', '#2e8b57', '#1f1f1f', '#e67e22', '#8e44ad'], INK = ['#1f3f8f', '#111111', '#b22222', '#1d6b3a'];
    if (kind === 'pencils') { const n = Math.max(5, Math.min(14, Math.round(rIn * rIn / 40))); for (let i = 0; i < n; i++) { const pen = R() < 0.35;
      if (!pen) { const L = 150 + R() * 30, c = PENC[Math.floor(R() * PENC.length)], up = R() < 0.5;   /* pencil: hexagonal painted body, bare-wood cone, graphite point, ferrule + eraser at the other end (points up or down) */
        let parts = [{ key: 'pencil ' + c, colour: c, mat: 'plastic', mesh: L0([[0, 0.01], [0, 3.6], [L - 17, 3.6], [L - 17, 0.01]], 6) }, { key: 'pencil wood', colour: '#e3c08d', mat: 'wood staves', mesh: L0([[L - 17, 3.3], [L - 4, 1.1], [L - 4, 0.01]], 12) },
          { key: 'graphite', colour: '#3a3a3a', mat: 'iron', mesh: L0([[L - 4, 1.1], [L, 0.15], [L, 0.01]], 10) }, { key: 'ferrule', colour: '#c9c9c9', mat: 'silver', mesh: L0([[-7, 0.01], [-7, 3.8], [0.5, 3.8], [0.5, 0.01]], 16) }, { key: 'eraser', colour: '#e88f9a', mat: 'rubber', mesh: L0([[-13, 0.01], [-13, 3.4], [-7, 3.5], [-7, 0.01]], 16) }];
        if (!up) parts = parts.map((p) => ({ ...p, mesh: B.move(B.turn(p.mesh, 'x', 180), [0, L - 13, 0]) })); else parts = parts.map((p) => ({ ...p, mesh: B.move(p.mesh, [0, 13, 0]) }));
        place(parts, L, i, n); }
      else { const L = 140, c = INK[Math.floor(R() * INK.length)], body = R() < 0.5 ? '#f4f4f4' : c;   /* pen: round body, cap with a clip at the top, ink tip hidden in the pot */
        place([{ key: 'pen ' + body, colour: body, mat: 'plastic', mesh: L0([[0, 0.01], [0, 2.2], [8, 4.5], [L - 50, 4.5], [L - 50, 0.01]], 20) }, { key: 'cap ' + c, colour: c, mat: 'plastic', mesh: L0([[L - 52, 0.01], [L - 52, 5], [L - 3, 5], [L, 3.5], [L, 0.01]], 20) },
          { key: 'clip', colour: '#d0d0d0', mat: 'silver', mesh: B.box(4.6, 6.2, L - 45, L - 6, -1.2, 1.2) }], L, i, n); } } }
    if (kind === 'brushes') { const n = Math.max(4, Math.min(11, Math.round(rIn * rIn / 55))), HAND = ['#c0392b', '#1f1f1f', '#d9b27c', '#2f6fb5', '#f2c230', '#2e8b57'];
      for (let i = 0; i < n; i++) { const L = 180 + R() * 60, c = HAND[Math.floor(R() * HAND.length)], w = 2.4 + R() * 2.2, flat = R() < 0.4, tip = R() < 0.6 ? '#7a4a25' : '#f1ece0', dab = R() < 0.5 ? ['#c0392b', '#2f6fb5', '#f2c230', '#2e8b57', '#8e44ad'][Math.floor(R() * 5)] : null;
        const hl = L - 42, parts = [{ key: 'handle ' + c, colour: c, mat: 'enamel', mesh: L0([[0, 0.01], [0, w * 0.55], [hl * 0.2, w * 0.8], [hl * 0.62, w], [hl, w * 0.82], [hl, 0.01]], 14) },   /* handle swells then thins to the ferrule, as real ones do */
          { key: 'ferrule', colour: '#c9c9c9', mat: 'silver', mesh: L0([[hl - 1, 0.01], [hl - 1, w * 0.85], [hl + 22, w * (flat ? 1.05 : 0.95)], [hl + 22, 0.01]], 16) }];
        let br = L0([[hl + 21, 0.01], [hl + 21, w * (flat ? 1.1 : 0.95)], [hl + 30, w * (flat ? 1.15 : 0.9)], [L - 3, w * (flat ? 1 : 0.35)], [L, 0.01]], 14);
        parts.push({ key: 'bristles ' + tip, colour: tip, mat: 'cloth', mesh: br }); if (dab) parts.push({ key: 'paint ' + dab, colour: dab, mat: 'enamel', mesh: L0([[L - 14, 0.01], [L - 14, w * (flat ? 1.12 : 0.62)], [L - 2, w * (flat ? 1.02 : 0.3)], [L + 0.3, 0.01]], 14) });
        if (flat) parts.slice(2).forEach((p) => { const P = p.mesh.pos; for (let q = 0; q < P.length; q += 3) P[q + 2] *= 0.36; });   // a flat brush: bristles and paint squashed thin
        place(parts, L, i, n); } }
    if (kind === 'flowers') { const n = Math.max(3, Math.min(9, Math.round(rIn / 6))), PET = ['#e84a5f', '#f7d046', '#ffffff', '#f49ac1', '#9b59b6', '#ff8c42'];
      for (let i = 0; i < n; i++) { const L = Math.max(120, M.top * 0.5 + 100) + R() * 50, c = PET[Math.floor(R() * PET.length)], np = 5 + Math.floor(R() * 4), pl = 14 + R() * 10, parts = [{ key: 'stem', colour: '#3f7a3a', mat: 'plant', mesh: L0([[0, 0.01], [0, 1.6], [L, 1.3], [L, 0.01]], 8) }];
        for (let k = 0; k < np; k++) { const a = k / np * Math.PI * 2, path = [], hw = []; for (let j = 0; j < 7; j++) { const u = j / 6; path.push([Math.cos(a) * pl * u, L + 2 + 6 * u - 7 * u * u, Math.sin(a) * pl * u]); hw.push(Math.max(0.4, pl * 0.32 * Math.sin(Math.PI * Math.min(0.97, u * 0.9 + 0.05)))); }
          parts.push({ key: 'petals ' + c, colour: c, mat: 'paper', mesh: B.blade(path, hw) }); }
        parts.push({ key: 'flower middle', colour: '#c98a1a', mat: 'cloth', mesh: L0([[L - 1, 0.01], [L - 1, 4.5], [L + 4, 4], [L + 5.5, 0.01]], 14) });
        const lf = []; for (let j = 0; j < 7; j++) { const u = j / 6; lf.push([7 + 28 * u, L * 0.45 + 18 * u - 10 * u * u, 0]); } parts.push({ key: 'stem', colour: '#3f7a3a', mat: 'plant', mesh: B.blade(lf, lf.map((q, j) => Math.max(0.4, 6 * Math.sin(Math.PI * Math.min(0.97, j / 6 * 0.9 + 0.05))))) });
        place(parts, L + 12, i, n); } }   /* the whole length (stem + head) so the shelf check holds */
    return [...bins.values()].map((b) => ({ name: b.name, mesh: B.merge(b.L), mat: b.mat })); }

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


  window.ABDG_obj3d = { book, bookTex, bookMesh, pot, potTex, plant, contents, CONTENTS, png, jpg, image, pbrOf };
})();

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
  // paperbacks (2027-01-01): one printed card cover (back, spine, front in one piece, no hinge), perfect bound, trimmed flush with the pages (no squares); pocket 108 × 175 or trade 152 × 229 mm
  const isPaperback = (it) => !!(it && it.pb);
  /* common paperback trims (mm): pocket and trade novels, then the usual computer-book sizes (7 × 9.19 in, 7 × 9.25 in, 7.38 × 9.25 in, 7.5 × 9.25 in, 7 × 10 in, 8 × 10 in) */
  const PB_SIZES = { pocket: [108, 175, 'Pocket 108 × 175'], trade: [152, 229, 'Trade 152 × 229'], it178: [178, 233, 'Computer book 178 × 233'], it178b: [178, 235, 'Computer book 178 × 235'], it187: [187, 235, 'Computer book 187 × 235'],
    it191: [191, 235, 'Computer book 191 × 235'], it254: [178, 254, 'Computer book 178 × 254'], it203: [203, 254, 'Workbook 203 × 254'] };
  const PB_MIX = ['pocket', 'trade', 'it191', 'it191', 'it178', 'it187', 'it178b', 'it254', 'it203'];
  const paperback = (seed, pages, size) => { const k = PB_SIZES[size] ? size : PB_MIX[seed % PB_MIX.length], z = PB_SIZES[k], tech = /^it/.test(k);
    return { kind: 'mag', pb: true, pbSize: k, seed, pages: pages || (tech ? 280 + (seed % 560) : 180 + (seed % 420)), o: { bind: 'perfect', hinge: 0, w: z[0], h: z[1] } }; };
  const label = (it) => (isPaperback(it) ? 'Paperback' : ((window.ABD_bookskin && ABD_bookskin.KINDS[it.kind]) || { l: 'Book' }).l);
  const bookOpts = (it) => Object.assign({ kind: it.kind || 'book' }, it.pages ? { pages: it.pages } : {}, it.o || {});
  async function bookTex(it, px = 2048) { const BK = window.ABD_bookskin; if (!BK) throw new Error('the book engine (abd-bookskin.js) is not loaded');
    const r = BK.render(Object.assign(bookOpts(it), { view: 'wrap', turnIn: 0, bleed: 0 }), it.seed, 'bw' + it.seed), G = r.geom, W = px, hA = Math.max(128, Math.min(4096, Math.round(W * G.outer.h / G.outer.w))), H = Math.round(hA / 0.9);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(await image(r.svg), 0, 0, W, hA);
    const p = g.getImageData(W - 4, Math.round(hA / 2), 1, 1).data; g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; g.fillRect(0, hA, W, Math.round(H * 0.95) - hA);
    const y0 = Math.round(H * 0.95), leaves = Math.min(Math.round(px / 4), Math.max(8, Math.round(G.pages.count / 2))); g.fillStyle = '#efe7d3'; g.fillRect(0, y0, W, H - y0); g.fillStyle = 'rgba(110,92,64,.28)';
    for (let i = 0; i < leaves; i++) g.fillRect(Math.round((i + 0.5) / leaves * W), y0, 1, H - y0);
    return { c, r, G }; }
  // the solid: front and back boards, the spine, the page block set in by the squares (spine on −x, front cover facing +z)
  function bookMesh(G) { const B = PB(), cw = G.cover.w, ch = G.cover.h, sw = Math.max(0.8, G.spine.w), bd = G.binding === 'perfect' ? Math.max(0.3, G.board || 0) : Math.max(0.15, Math.min(4, G.board || 0.3)),   /* a paperback cover is ~0.3 mm card */ W = 2 * cw + G.spine.w, sq = G.binding === 'case' || G.binding === 'ring' ? 3 : 0;   /* hardcovers: boards stand out past the pages by the squares; paperbacks, magazines, notebooks: trimmed flush, square all round */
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
    const isPlant = C == null || /^plant\d$/.test(C) || !!GROW[C];
    let got = C == null ? (opt.plant === false || !r.plant3d ? [] : plant(r.plant3d, wl)) : !M || C === 'none' ? [] : /^plant\d$/.test(C) ? plant(Object.assign({ kind: +C.slice(5) || 2, h: Math.min(M.R * 1.45, M.top * 1.1) }, M), wl) : GROW[C] ? grow(C, M, wl, opt.seedC || seed) : contents(C, Object.assign({ maxH: opt.maxH }, M), wl, opt.seedC || seed);
    if (isPlant && M && opt.maxH) got = fitUnder(got, M.top - Math.max(3, M.top * 0.05), opt.maxH);   // plants can’t sink into the pot: they shrink to fit under a shelf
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

  // —— more plants (2027-01-01, round 2): houseplants (some tall), cacti and flowers growing in soil; each part is built up +y, leaned and set in place; same-colour parts merge into one object
  const GROW = { spider: 'Spider plant', fern: 'Fern', snake: 'Snake plant (tall)', palm: 'Parlour palm (tall)', monstera: 'Big-leaf plant (tall)', cactus: 'Cactus with arms (tall)', organ: 'Organ-pipe cactus (tall)', barrel: 'Barrel cactus', globes: 'Pincushion cactus cluster', prickly: 'Prickly pear', aloe: 'Aloe (succulent)', tulips: 'Tulips', daisies: 'Daisies', roses: 'Roses', lavender: 'Lavender' };
  const CACTI = { cactus: 1, organ: 1, barrel: 1, globes: 1, prickly: 1, aloe: 1 };
  function grow(kind, M, wall, sd) { const B = PB(), R = ((x) => { let s = (Math.abs(Math.round(x * 13 + 7)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(sd);
    const rIn = Math.max(4, M.r - wall), sy = M.top - Math.max(3, M.top * 0.05), bins = new Map(), add = (key, colour, mat, mesh) => { if (!bins.has(key)) bins.set(key, { name: key, mat: B.material(mat, colour), L: [] }); bins.get(key).L.push(mesh); };
    const L0 = (prof, seg = 24) => B.lathe(prof, { wall: 0, seg }), D = 180 / Math.PI;
    const arc = (x, z, by, yaw, pitch, len, droop, n = 9) => { const P = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), d = len * u * Math.cos(pitch), y = len * u * Math.sin(pitch) - droop * len * u * u; P.push([x + Math.cos(yaw) * d, by + y, z + Math.sin(yaw) * d]); } return P; };
    const taper = (n, w, p = 0.8, b = 0.04) => Array.from({ length: n }, (_, i) => Math.max(0.3, w * Math.pow(Math.sin(Math.PI * Math.min(0.98, (i / (n - 1)) * (1 - b) + b)), p)));
    const aim = (m, tip, tilt, yaw) => B.move(B.turn(B.turn(m, 'z', -tilt), 'y', -yaw * D), tip);   // leaned out toward yaw by tilt degrees, set at tip
    const stem = (x, z, yaw, tilt, len, r = 1.4) => { const t = tilt / D, P = []; for (let i = 0; i <= 5; i++) { const u = i / 5; P.push([x + Math.cos(yaw) * Math.sin(t) * len * u, sy + Math.cos(t) * len * u, z + Math.sin(yaw) * Math.sin(t) * len * u]); } return { mesh: B.tube(P, r, { seg: 6 }), tip: P[5] }; };
    const ribs = (m, n, a) => { const P = m.pos; for (let i = 0; i < P.length; i += 3) { const th = Math.atan2(P[i + 2], P[i]), f = 1 + a * Math.cos(n * th); P[i] *= f; P[i + 2] *= f; } return m; };   // cactus ribs: the round body pushed in and out round its axis
    const spine = L0([[0, 0.01], [0, 0.7], [3.2, 0.01]], 4), tuft = L0([[0, 0.01], [0, 1.3], [0.9, 0.01]], 6);   // a spine (tiny cone) and its woolly areole
    const spines = (x, y0, z, h, r, n, a, step = 9) => { const S = [], T = []; for (let k = 0; k < n; k++) { const th = k / n * Math.PI * 2, rr = r * (1 + a);   /* along each rib ridge, pointing out */
        for (let y = step * 0.6 + (k % 2) * step / 2; y < h - r * 0.4; y += step) { const rad = y > h - r ? rr * Math.sqrt(Math.max(0.05, 1 - Math.pow((y - (h - r)) / r, 2))) : rr, px = x + Math.cos(th) * rad, pz = z + Math.sin(th) * rad;
          T.push(B.move(B.turn(B.turn(tuft, 'z', -90), 'y', -th * D), [px, y0 + y, pz])); [-25, 0, 25].forEach((sp) => S.push(B.move(B.turn(B.turn(B.turn(spine, 'z', -90 + sp * 0.6), 'y', -th * D + sp), 'y', 0), [px, y0 + y, pz]))); } }
      add('spines', '#f3ead2', 'plastic', B.merge(S)); add('areoles', '#e9e2cc', 'cloth', B.merge(T)); };
    const frond = (x, z, by, yaw, pitch, len, droop, lw, key, col) => { const P = arc(x, z, by, yaw, pitch, len, droop, 14), sx = -Math.sin(yaw), sz = Math.cos(yaw), cx = Math.cos(yaw), cz = Math.sin(yaw); add(key, col, 'plant', B.tube(P, 0.8, { seg: 4 }));
      for (let j = 2; j < P.length; j++) { const u = j / (P.length - 1), w = lw * Math.pow(1 - u * 0.85, 0.9), q = P[j];
        [-1, 1].forEach((f) => add(key, col, 'plant', B.blade([q, [q[0] + sx * w * f * 0.5 + cx * w * 0.15, q[1] - w * 0.1, q[2] + sz * w * f * 0.5 + cz * w * 0.15], [q[0] + sx * w * f + cx * w * 0.3, q[1] - w * 0.32, q[2] + sz * w * f + cz * w * 0.3]], [w * 0.11, w * 0.15, 0.3]))); } };
    const inner = () => { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * rIn * 0.45; return [Math.cos(a) * rr, Math.sin(a) * rr, a]; };
    if (kind === 'snake') { const Ht = Math.max(240, rIn * 5) + R() * 140, n = 6 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { const [x, z, yaw] = inner(), w = Math.min(26, 8 + rIn * 0.22) * (0.8 + 0.4 * R());
        add(i % 3 ? 'snake leaves' : 'snake leaves (light)', i % 3 ? '#2f5d34' : '#5d8a3e', 'plant', B.blade(arc(x, z, sy - 2, yaw, 1.36 + R() * 0.16, Ht * (0.55 + 0.45 * R()), 0.06, 10), taper(10, w, 0.55, 0.15))); } }
    if (kind === 'fern') { const n = 14 + Math.floor(R() * 8), Lf = Math.max(110, rIn * 2.6); for (let i = 0; i < n; i++) { const yaw = i / n * Math.PI * 2 + R() * 0.4; frond(Math.cos(yaw) * rIn * 0.1, Math.sin(yaw) * rIn * 0.1, sy, yaw, 0.75 + R() * 0.55, Lf * (0.7 + 0.35 * R()), 0.55 + R() * 0.25, Lf * 0.16, 'fern', '#4f8f3a'); } }
    if (kind === 'palm') { const k = 3 + Math.floor(R() * 3); for (let s = 0; s < k; s++) { const [x, z, yaw] = inner(), Hp = (Math.max(260, rIn * 5.5) + R() * 160) * (s ? 0.65 + 0.3 * R() : 1), st = stem(x * 0.6, z * 0.6, yaw, 4 + R() * 10, Hp, 2.2); add('palm stems', '#6b7a3a', 'plant', st.mesh);
        const nf = 6 + Math.floor(R() * 4); for (let f = 0; f < nf; f++) frond(st.tip[0], st.tip[2], st.tip[1], f / nf * Math.PI * 2 + R() * 0.5, 0.35 + R() * 0.5, Hp * 0.42, 0.7, Hp * 0.09, 'palm fronds', '#3f7a3a'); } }
    if (kind === 'spider') { const n = 26 + Math.floor(R() * 14), Ls = Math.max(120, rIn * 2.8); for (let i = 0; i < n; i++) { const [x, z, yaw] = inner();
        add(i % 3 ? 'spider leaves' : 'spider leaves (striped)', i % 3 ? '#6fa84e' : '#c9dfa0', 'plant', B.blade(arc(x * 0.6, z * 0.6, sy, yaw, 0.8 + R() * 0.5, Ls * (0.6 + 0.5 * R()), 0.75 + R() * 0.3, 10), taper(10, 4 + R() * 2, 0.6))); } }
    if (kind === 'monstera') { const Ht = Math.max(260, rIn * 5) + R() * 120, n = 5 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const yaw = i / n * Math.PI * 2 + R() * 0.6, tilt = 12 + R() * 28, st = stem(0, 0, yaw, tilt, Ht * (0.5 + 0.4 * R()), 1.8), Lm = Ht * (0.3 + 0.12 * R()); add('stems', '#4f7f3a', 'plant', st.mesh);
        add('big leaves', '#2f6b34', 'plant', B.blade(arc(st.tip[0], st.tip[2], st.tip[1], yaw + (R() - 0.5) * 0.5, 0.15, Lm, 0.55, 12), taper(12, Lm * 0.38, 0.5, 0.2))); } }
    const dome = (h, r) => { const P = [[0, 0.01], [0, r * 0.92], [r * 0.3, r]]; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; P.push([h - r + Math.sin(t) * r, Math.max(0.01, Math.cos(t) * r)]); } return P; };   /* a column with a round top */
    if (kind === 'cactus') { const Hc = Math.max(200, rIn * 4.5) + R() * 160, rc = Math.max(8, Math.min(rIn * 0.5, 34)), col = '#4d7f4a', NR = 12, up = (h, r) => ribs(L0(dome(h, r), 48), NR, 0.1);
      add('cactus', col, 'plant', B.move(up(Hc, rc), [0, sy - 4, 0])); spines(0, sy - 4, 0, Hc, rc, NR, 0.1); const na = Math.floor(R() * 4);
      for (let a = 0; a < na; a++) { const yaw = a / Math.max(1, na) * Math.PI * 2 + R() * 0.8, ra = rc * (0.55 + 0.15 * R()), h = sy + Hc * (0.3 + 0.3 * R()), out = rc + ra * 1.5, c = Math.cos(yaw), s = Math.sin(yaw);   /* an arm: out from the trunk, bending up */
        add('cactus', col, 'plant', B.tube([[c * rc * 0.5, h, s * rc * 0.5], [c * rc, h + ra * 0.2, s * rc], [c * out * 0.85, h + ra * 0.6, s * out * 0.85], [c * out, h + ra * 1.6, s * out], [c * out, h + ra * 2.4, s * out]], ra, { seg: 16 }));
        const ha = Hc * (0.2 + 0.2 * R()); add('cactus', col, 'plant', B.move(up(ha, ra), [c * out, h + ra * 2.2, s * out])); spines(c * out, h + ra * 2.2, s * out, ha, ra, NR, 0.1, 10); }
      if (R() < 0.5) add('cactus flower', '#e85a8a', 'paper', B.move(L0([[0, 0.01], [0, 3], [6, 8], [9, 9], [9, 0.01]], 10), [0, sy - 6 + Hc, 0])); }
    if (kind === 'barrel') { const rb = Math.max(14, Math.min(rIn * 0.85, 70)), hb = rb * (1.5 + 0.5 * R()), pr = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; pr.push([hb * (1 - Math.cos(t)) / 2, Math.max(0.01, rb * Math.sin(t))]); }
      add('cactus', '#5a8a48', 'plant', B.move(ribs(L0(pr, 48), 16, 0.12), [0, sy - 3, 0])); { const Sp = []; for (let k = 0; k < 16; k++) { const th = k / 16 * Math.PI * 2; for (let i = 2; i <= 12; i += 2) { const t = i / 14 * Math.PI, rad = rb * Math.sin(t) * 1.12, y = sy - 3 + hb * (1 - Math.cos(t)) / 2; [-30, 30].forEach((sp) => Sp.push(B.move(B.turn(B.turn(spine, 'z', -90 - (t - Math.PI / 2) * D), 'y', -th * D + sp), [Math.cos(th) * rad, y, Math.sin(th) * rad]))); } } add('spines', '#e8c65a', 'plastic', B.merge(Sp)); } const col = ['#f2c230', '#e84a5f', '#ff8c42'][Math.floor(R() * 3)], nf = 3 + Math.floor(R() * 4);
      for (let f = 0; f < nf; f++) { const a = f / nf * Math.PI * 2, d = rb * 0.25; add('cactus flowers', col, 'paper', B.move(L0([[0, 0.01], [0, 2], [4, 5], [6, 6], [6, 0.01]], 8), [Math.cos(a) * d, sy - 4 + hb, Math.sin(a) * d])); } }
    if (kind === 'prickly') { const pad = (w) => { const pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; pr.push([w * 1.25 * (1 - Math.cos(t)) / 2, Math.max(0.01, w / 2 * Math.sin(t))]); } const m = L0(pr, 24), P = m.pos; for (let q = 0; q < P.length; q += 3) P[q + 2] *= 0.22; return m; };   /* a pad: an oval squashed flat */
      const w0 = Math.max(30, Math.min(rIn * 1.3, 80)), h0 = w0 * 1.25, cl = [pad(w0)], fr = [], k = 2 + Math.floor(R() * 2), spin = (R() - 0.5) * 70;   /* pads mostly face the front */
      for (let i = 0; i < k; i++) { const side = i % 2 ? 1 : -1, w = w0 * (0.6 + 0.2 * R()), ang = side * (15 + R() * 25), x = side * w0 * (0.12 + 0.15 * R()); cl.push(B.move(B.turn(pad(w), 'z', -ang), [x, h0 * 0.85, (R() - 0.5) * 4]));
        if (R() < 0.6) fr.push(B.move(B.turn(L0([[0, 0.01], [0, 4], [7, 5], [11, 0.01]], 8), 'z', -ang), [x + Math.sin(ang / D) * w * 1.25 * 0.95 + side * 2, h0 * 0.85 + Math.cos(ang / D) * w * 1.2, 0])); }
      add('cactus pads', '#6a9a4a', 'plant', B.move(B.turn(B.merge(cl), 'y', spin), [0, sy - 4, 0])); if (fr.length) add('cactus fruit', '#c2185b', 'plastic', B.move(B.turn(B.merge(fr), 'y', spin), [0, sy - 4, 0])); }
    if (kind === 'organ') { const k = 3 + Math.floor(R() * 4), Hc = Math.max(180, rIn * 4) + R() * 120, col = '#557f48'; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + R() * 0.5, rr = i ? rIn * (0.35 + 0.2 * R()) : 0, r = Math.max(7, Math.min(rIn * 0.28, 20)) * (0.8 + 0.3 * R()), h = Hc * (i ? 0.45 + 0.45 * R() : 1), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        add('cactus', col, 'plant', B.move(ribs(L0(dome(h, r), 36), 9, 0.12), [x, sy - 4, z])); spines(x, sy - 4, z, h, r, 9, 0.12, 8); } }
    if (kind === 'globes') { const k = 4 + Math.floor(R() * 5), col = '#6c9a5a', fl = ['#e85a8a', '#f7f2e8', '#f2c230'][Math.floor(R() * 3)]; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2 + R() * 0.6, rr = i ? rIn * (0.35 + 0.25 * R()) : 0, r = Math.max(9, rIn * (i ? 0.3 : 0.42)) * (0.8 + 0.25 * R()), x = Math.cos(a) * rr, z = Math.sin(a) * rr, pr = [];
        for (let j = 0; j <= 10; j++) { const t = j / 10 * Math.PI; pr.push([r * 1.1 * (1 - Math.cos(t)) / 2, Math.max(0.01, r * Math.sin(t))]); } add('cactus', col, 'plant', B.move(ribs(L0(pr, 36), 13, 0.08), [x, sy - 2, z]));
        const W = []; for (let q = 0; q < 60; q++) { const u = Math.acos(1 - R() * 1.6), th = R() * Math.PI * 2; W.push(B.move(B.turn(B.turn(tuft, 'z', -u * D), 'y', -th * D), [x + Math.sin(u) * Math.cos(th) * r, sy - 4 + r * 0.55 + Math.cos(u) * r * 0.55, z + Math.sin(u) * Math.sin(th) * r])); } add('areoles', '#f4efe4', 'cloth', B.merge(W));   /* white wool dots all over */
        for (let f = 0; f < 6; f++) { const th = f / 6 * Math.PI * 2; add('cactus flowers', fl, 'paper', B.move(L0([[0, 0.01], [0, 1.5], [3, 3.5], [4, 4], [4, 0.01]], 8), [x + Math.cos(th) * r * 0.55, sy - 4 + r * 1.02, z + Math.sin(th) * r * 0.55])); } } }
    if (kind === 'aloe') { const n = 12 + Math.floor(R() * 8), L = Math.max(90, rIn * 2.2) * (0.9 + 0.3 * R()); for (let i = 0; i < n; i++) { const yaw = i * 2.4, j = i / n, len = L * (1 - j * 0.45);   /* thick pointed leaves round a centre, the young ones upright inside */
        add('aloe', '#6f9a6a', 'plant', B.blade(arc(0, 0, sy - 1, yaw, 0.45 + j * 0.9, len, 0.25 - j * 0.15, 9), taper(9, len * 0.13, 0.5, 0.0).map((w, q) => w * (1 - q / 9 * 0.6)))); } }
    if (kind === 'tulips') { const n = 5 + Math.floor(R() * 5), Ht = Math.max(170, rIn * 3.2), col = ['#e0323c', '#f7c72b', '#f49ac1', '#ffffff', '#7d4aa8', '#ff7a2f'][Math.floor(R() * 6)];
      for (let i = 0; i < n; i++) { const [x, z, yaw] = inner(), tilt = 3 + R() * 12, st = stem(x, z, yaw, tilt, Ht * (0.8 + 0.3 * R()), 1.6); add('stems', '#4f8f45', 'plant', st.mesh);
        add('tulips', col, 'paper', aim(ribs(L0([[0, 0.01], [0, 5], [8, 11], [24, 13], [36, 9], [38, 0.01]], 24), 6, 0.08), st.tip, tilt, yaw));
        if (i % 2 === 0) [0.3, Math.PI + 0.3].forEach((o) => add('leaves', '#5f9a4c', 'plant', B.blade(arc(x, z, sy, yaw + o, 1.2, Ht * 0.5, 0.6, 9), taper(9, 11, 0.6)))); } }
    if (kind === 'daisies') { const n = 7 + Math.floor(R() * 6), Ht = Math.max(120, rIn * 2.1); for (let i = 0; i < n; i++) { const [x, z, yaw] = inner(), tilt = 5 + R() * 22, st = stem(x, z, yaw, tilt, Ht * (0.7 + 0.4 * R()), 1.1); add('stems', '#4f8f45', 'plant', st.mesh);
        const pl = 17 + R() * 7, pet = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; pet.push(B.blade([[0, 1, 0], [Math.cos(a) * pl * 0.5, 2, Math.sin(a) * pl * 0.5], [Math.cos(a) * pl, 0.5, Math.sin(a) * pl]], [2.2, 3.4, 1.4])); }
        add('daisy petals', '#ffffff', 'paper', aim(B.merge(pet), st.tip, tilt, yaw)); add('daisy middles', '#e6b422', 'cloth', aim(L0([[-1, 0.01], [-1, 6.5], [2, 6], [4, 0.01]], 16), st.tip, tilt, yaw)); }
      for (let j = 0; j < 8; j++) add('leaves', '#5f9a4c', 'plant', B.blade(arc(0, 0, sy, j / 8 * Math.PI * 2, 0.5, rIn * 0.9, 0.3, 7), taper(7, 5))); }
    if (kind === 'roses') { const n = 3 + Math.floor(R() * 4), Ht = Math.max(150, rIn * 2.6), col = ['#b5122b', '#e85d8a', '#fff3e6', '#f7c948', '#f4a582'][Math.floor(R() * 5)];
      for (let i = 0; i < n; i++) { const [x, z, yaw] = inner(), tilt = 3 + R() * 15, st = stem(x, z, yaw, tilt, Ht * (0.75 + 0.3 * R()), 1.5); add('stems', '#3f6f35', 'plant', st.mesh);
        const head = [[15, 9, 0], [11, 12, 2], [7, 14, 4], [3.5, 15, 6]].map((q) => q.map((v) => v * 1.5)).map(([r, h, y0]) => B.turn(ribs(L0([[y0, 0.01], [y0, r * 0.5], [y0 + h * 0.5, r], [y0 + h, r * 0.85], [y0 + h, 0.01]], 20), 5, 0.12), 'y', R() * 72));   /* nested cups, each turned a little: a rose */
        add('roses', col, 'paper', aim(B.merge(head), st.tip, tilt, yaw));
        for (let k = 0; k < 3; k++) { const u = 0.35 + k * 0.18, q = [x + (st.tip[0] - x) * u, sy + (st.tip[1] - sy) * u, z + (st.tip[2] - z) * u]; add('leaves', '#3f6f35', 'plant', B.blade(arc(q[0], q[2], q[1], yaw + (k % 2 ? 2 : -1.2), 0.3, 22, 0.4, 6), taper(6, 7, 0.6))); } } }
    if (kind === 'lavender') { const n = 14 + Math.floor(R() * 10), Ht = Math.max(170, rIn * 3.2); for (let i = 0; i < n; i++) { const [x, z, yaw] = inner(), tilt = 4 + R() * 20, len = Ht * (0.7 + 0.4 * R()), st = stem(x * 0.7, z * 0.7, yaw, tilt, len, 0.9), sp = len * 0.28, t = tilt / D; add('stems', '#7a9a6a', 'plant', st.mesh);
        const pr = [[0, 0.01]]; for (let y = 0; y <= sp; y += 3) pr.push([y, (y / 3) % 2 ? 2.2 : 3.4]); pr.push([sp + 2, 0.01]);
        add('lavender', '#8a6bbf', 'cloth', aim(L0(pr, 10), [st.tip[0] - Math.cos(yaw) * Math.sin(t) * sp, st.tip[1] - Math.cos(t) * sp, st.tip[2] - Math.sin(yaw) * Math.sin(t) * sp], tilt, yaw)); }
      for (let j = 0; j < 14; j++) add('leaves', '#8fa88a', 'plant', B.blade(arc(0, 0, sy, R() * 6.28, 1.0 + R() * 0.3, rIn * 1.2, 0.2, 6), taper(6, 2))); }
    const soil = { name: CACTI[kind] ? 'gravel' : 'soil', mesh: B.lathe([[sy, 0.2], [sy, rIn]], { wall: 0, seg: 48 }), mat: B.material('soil', CACTI[kind] ? '#b39b74' : '#4a3222') };
    return [soil].concat([...bins.values()].map((b) => ({ name: b.name, mesh: B.merge(b.L), mat: b.mat }))); }
  // shrink a plant (round its soil centre) so it stays under a shelf: maxH in mm from the pot's foot
  function fitUnder(list, sy, maxH) { if (!maxH || !list.length) return list; const top = Math.max(...list.map((e) => e.mesh.box[4] * 1000)); if (top <= maxH) return list; const f = Math.max(0.2, (maxH - sy) / (top - sy)), k = sy * 0.001;
    list.forEach((e) => { if (e.name === 'soil' || e.name === 'gravel') return; const P = e.mesh.pos; for (let i = 0; i < P.length; i += 3) { P[i] *= f; P[i + 1] = k + (P[i + 1] - k) * f; P[i + 2] *= f; } e.mesh = PB().move(e.mesh, [0, 0, 0]); }); return list; }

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


  Object.assign(CONTENTS, GROW);
  window.ABDG_obj3d = { book, bookTex, bookMesh, paperback, isPaperback, label, PB_SIZES, pot, potTex, plant, grow, contents, CONTENTS, GROW, png, jpg, image, pbrOf };
})();

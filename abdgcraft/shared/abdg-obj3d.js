/* ABDGCraft 3D OBJECTS (2027-01-01): the generated things as craft-pbr/1 solids with their art as a picture.
   ABDG_obj3d.book({ kind, seed, pages }, { px })  → { mesh, mat, tex (canvas), G (the book math), r (the wrap render), mn (material name) }
   ABDG_obj3d.pot(o, seed, { wall, px, pattern })  → { mesh, mat, tex, r }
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
    const parts = [{ lathe: r.lathe, wall: opt.wall == null ? 3 : opt.wall, uv: tex ? 'wrap' : undefined }].concat(opt.bodyOnly ? [] : r.parts3d || []);
    return { mesh: PB().build(parts, { seg: opt.seg || 128 }), mat, tex, r }; }

  window.ABDG_obj3d = { book, bookTex, bookMesh, pot, potTex, png, jpg, image, pbrOf };
})();

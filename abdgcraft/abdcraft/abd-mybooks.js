/* ABDGCraft MY BOOKS (2026-12-27): your own books, photographed or scanned, kept as data in this browser (IndexedDB) and used
   by the shelf engine (the "My books" slider puts them in place of drawn spines) and by Book skins.
   Each item: { id, kind: 'spine' | 'cover', src: a JPEG data URL (made smaller: spines ≤ 200 × 1000 px, covers ≤ 900 px),
   w, h (pixels), mm: [width, height] if known, title, added }.
   ABD_mybooks.ready (a promise) → then .spines / .covers are filled for engines that draw at once (they cannot wait).
   ABD_mybooks.add(canvasOrImage, { kind, title, mm }) → item     .remove(id)     .all()     .onchange(fn)
   Books (back | spine | front + layers): .addBook({ wrap, cuts } or { parts }) .setCuts .setPart .setMap .setInfo .litSVG; .books; a book’s spine and front also join .spines / .covers */
(function () {
  'use strict';
  const DB = 'abdg-mybooks', ST = 'items'; let db = null; const subs = [];
  const open = () => new Promise((ok, no) => { if (db) return ok(db); const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST, { keyPath: 'id' }); q.onsuccess = () => ok(db = q.result); q.onerror = () => no(q.error); });
  const tx = (mode, fn) => open().then((d) => new Promise((ok, no) => { const t = d.transaction(ST, mode), s = t.objectStore(ST), r = fn(s); t.oncomplete = () => ok(r && r.result !== undefined ? r.result : r); t.onerror = () => no(t.error); }));
  const M = { spines: [], covers: [], items: [] };
  function refresh() { return tx('readonly', (s) => s.getAll()).then((all) => { M.items = (all || []).sort((a, b) => a.added - b.added); M.books = M.items.filter((i) => i.kind === 'book'); const bp = (b, k) => b.parts && b.parts[k] ? [Object.assign({ id: b.id + '-' + k, kind: k === 'front' ? 'cover' : 'spine', book: b.id, title: b.title, mm: b.mm ? (k === 'spine' ? [b.mm[2], b.mm[1]] : [b.mm[0], b.mm[1]]) : null }, b.parts[k])] : []; M.spines = M.items.filter((i) => i.kind === 'spine').concat(...M.books.map((b) => bp(b, 'spine'))); M.covers = M.items.filter((i) => i.kind === 'cover').concat(...M.books.map((b) => bp(b, 'front'))); subs.forEach((f) => { try { f(M); } catch (e) { /* a listener's own trouble */ } }); return M; }); }
  // shrink to the limits and make a JPEG (pictures are stored as data, not loose files)
  function shrink(src, kind) { const w0 = src.naturalWidth || src.width, h0 = src.height && !src.naturalHeight ? src.height : src.naturalHeight || src.height, lim = kind === 'spine' ? [200, 1000] : [900, 900];
    const k = Math.min(1, lim[0] / w0, lim[1] / h0), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return { src: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height }; }
  M.add = (img, meta) => { meta = meta || {}; const kind = meta.kind === 'cover' ? 'cover' : 'spine', s = shrink(img, kind);
    const it = { id: 'mb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, src: s.src, w: s.w, h: s.h, mm: meta.mm || null, title: String(meta.title || '').slice(0, 80), added: Date.now() };
    return tx('readwrite', (st) => st.put(it)).then(refresh).then(() => it); };
  M.remove = (id) => tx('readwrite', (st) => st.delete(id)).then(refresh);
  M.all = () => M.items.slice();
  M.onchange = (fn) => { subs.push(fn); };
  M.ready = (window.indexedDB ? refresh() : Promise.resolve(M)).catch(() => M);
  // ——— BOOKS (2026-12-27): one book = the whole wrap laid flat (back | spine | front) + layers that line up with it
  // { id, kind:'book', title, mm:[w,h,thick]|null, wrap:{src,w,h}, cuts:[a,b] (0–1 across the wrap: back|spine, spine|front),
  //   parts:{ back, spine, front: {src,w,h} } (cut out of the wrap, for engines that want one part), maps:{ bump, texture, gloss, foil: {src,w,h,auto} } }
  // One scan is enough (cuts + ✨ layers made from the photo); an AI or an import can bring its own parts and layer maps.
  const MAPS = { bump: 'Bump (height: light = raised)', texture: 'Texture (fine grain of the cover material)', gloss: 'Gloss (where it shines)', foil: 'Foil (gilding and stamping: gold, silver)' };
  const can = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  const fit = (img, lim, type, q) => { const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, k = Math.min(1, lim[0] / w0, lim[1] / h0), c = can(w0 * k, h0 * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return { src: c.toDataURL(type || 'image/jpeg', q || 0.88), w: c.width, h: c.height }; };
  async function partsOf(wrap, cuts) { const im = await load(wrap.src), xs = [0, cuts[0], cuts[1], 1].map((f) => Math.round(f * wrap.w)), P = {};
    ['back', 'spine', 'front'].forEach((k, i) => { const w = xs[i + 1] - xs[i]; if (w < 3) return; const c = can(w, wrap.h); c.getContext('2d').drawImage(im, xs[i], 0, w, wrap.h, 0, 0, w, wrap.h); P[k] = { src: c.toDataURL('image/jpeg', 0.88), w: c.width, h: c.height }; }); return P; }
  // separate pictures → one wrap: each part scaled to the same height, side by side
  async function compose(P) { const ims = {}; for (const k of ['back', 'spine', 'front']) if (P[k]) ims[k] = P[k] instanceof HTMLCanvasElement || P[k] instanceof HTMLImageElement ? P[k] : await load(P[k].src || P[k]);
    const H = Math.min(1400, Math.max(...Object.values(ims).map((m) => m.naturalHeight || m.height))), W = {}; let x = 0; ['back', 'spine', 'front'].forEach((k) => { const m = ims[k]; W[k] = m ? (m.naturalWidth || m.width) * H / (m.naturalHeight || m.height) : 0; });
    const c = can(W.back + W.spine + W.front, H), g = c.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, c.width, H); ['back', 'spine', 'front'].forEach((k) => { if (ims[k]) g.drawImage(ims[k], x, 0, W[k], H); x += W[k]; });
    return { canvas: c, cuts: [W.back / c.width, (W.back + W.spine) / c.width] }; }
  // ✨ layers from the photo itself: bump = the big shapes of light and dark (embossing, cloth weave), texture = the fine grain,
  // gloss = bright and colourless (where light reflects), foil = gold- and silver-coloured bright parts
  async function autoMap(wrap, name) { const im = await load(wrap.src), w = Math.min(1000, wrap.w), h = Math.round(wrap.h * w / wrap.w), c = can(w, h), g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
    const D = g.getImageData(0, 0, w, h), d = D.data, L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const blur = (r) => { const b = can(w, h), bg = b.getContext('2d'); bg.filter = `blur(${r}px)`; bg.drawImage(c, 0, 0); const B = bg.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let i = 0; i < w * h; i++) o[i] = 0.299 * B[i * 4] + 0.587 * B[i * 4 + 1] + 0.114 * B[i * 4 + 2]; return o; };
    const out = g.createImageData(w, h), o = out.data, set = (i, v) => { v = Math.max(0, Math.min(255, v)); o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; };
    if (name === 'bump') { const B = blur(Math.max(4, w / 120)); for (let i = 0; i < w * h; i++) set(i, 128 + (L[i] - B[i]) * 2.2); }
    else if (name === 'texture') { const B = blur(1.6); for (let i = 0; i < w * h; i++) set(i, 128 + (L[i] - B[i]) * 3.5); }
    else for (let i = 0; i < w * h; i++) { const r = d[i * 4] / 255, gg = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), s = mx ? (mx - mn) / mx : 0;
      let hue = 0; if (mx > mn) { hue = mx === r ? ((gg - b) / (mx - mn)) % 6 : mx === gg ? (b - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4; hue *= 60; if (hue < 0) hue += 360; }
      if (name === 'gloss') set(i, (mx - 0.62) / 0.3 * 255 * (1 - s * 1.4));
      else set(i, (hue > 30 && hue < 62 && s > 0.3 && mx > 0.42 ? (mx - 0.42) / 0.4 * 255 : 0) + (s < 0.12 && mx > 0.8 ? (mx - 0.8) / 0.2 * 200 : 0)); }
    g.putImageData(out, 0, 0); if (name === 'gloss' || name === 'foil') { const b = can(w, h), bg = b.getContext('2d'); bg.filter = 'blur(1px)'; bg.drawImage(c, 0, 0); return { src: b.toDataURL('image/png'), w, h, auto: true }; }
    return { src: c.toDataURL('image/png'), w, h, auto: true }; }
  const put = (it) => tx('readwrite', (st) => st.put(it)).then(refresh).then(() => it);
  const get = (id) => tx('readonly', (st) => st.get(id));
  M.MAPS = MAPS;
  // a whole wrap (canvas/image) with its two cut lines (pixels or 0–1), or parts: { back, spine, front } (canvases/images; any may be missing)
  M.addBook = async (o) => { o = o || {}; let wrapC = o.wrap, cuts = o.cuts; if (!wrapC && o.parts) { const r = await compose(o.parts); wrapC = r.canvas; cuts = r.cuts; }
    const ww = wrapC.naturalWidth || wrapC.width; cuts = (cuts || [0.45, 0.55]).map((v) => (v > 1 ? v / ww : v)).sort((a, b) => a - b);
    const wrap = fit(wrapC, [2400, 1400]), it = { id: 'bk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: 'book', title: String(o.title || '').slice(0, 80), mm: o.mm || null, wrap, cuts, parts: await partsOf(wrap, cuts), maps: {}, src: null, w: wrap.w, h: wrap.h, added: Date.now() };
    it.src = wrap.src; if (o.auto !== false) for (const k of ['bump', 'texture', 'gloss', 'foil']) it.maps[k] = await autoMap(wrap, k);
    for (const k in o.maps || {}) if (o.maps[k]) it.maps[k] = Object.assign(fit(o.maps[k], [2400, 1400], 'image/png'), { auto: false }); return put(it); };
  M.setCuts = async (id, cuts) => { const it = await get(id); it.cuts = cuts.slice().sort((a, b) => a - b); it.parts = await partsOf(it.wrap, it.cuts); return put(it); };
  M.setPart = async (id, which, img) => { const it = await get(id), P = Object.assign({}, it.parts); P[which] = img; const r = await compose(P); it.wrap = fit(r.canvas, [2400, 1400]); it.src = it.wrap.src; it.w = it.wrap.w; it.h = it.wrap.h; it.cuts = r.cuts; it.parts = await partsOf(it.wrap, it.cuts); return put(it); };
  // a layer map from a file (an AI's or a scanner's bump / normal-as-height / texture / gloss / foil picture), ✨ from the photo (img = 'auto'), or none (null)
  M.setMap = async (id, name, img) => { const it = await get(id); if (img === 'auto') it.maps[name] = await autoMap(it.wrap, name); else if (img) it.maps[name] = Object.assign(fit(img, [2400, 1400], 'image/png'), { auto: false }); else delete it.maps[name]; return put(it); };
  M.setInfo = async (id, info) => { const it = await get(id); Object.assign(it, info); return put(it); };
  // the book drawn flat with its layers lit (SVG filters: the bump map as a lit surface, gloss and foil as shine); o: { light (deg), depth 0–100, shine 0–100 }
  M.litSVG = (it, o) => { o = o || {}; const W = it.wrap.w, H = it.wrap.h, u = 'mbl' + it.id, a = (o.light == null ? 135 : o.light), dp = (o.depth == null ? 50 : o.depth) / 100, sh = (o.shine == null ? 50 : o.shine) / 100, m = it.maps || {}, fe = (k, r) => `<feImage href="${m[k].src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="${r}"/>`;
    const layers = [m.bump ? `${fe('bump', 'b')}<feColorMatrix in="b" type="luminanceToAlpha" result="ba"/><feDiffuseLighting in="ba" surfaceScale="${(dp * 6).toFixed(2)}" diffuseConstant="1.15" lighting-color="#fff" result="lit"><feDistantLight azimuth="${a}" elevation="52"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="s1"/>` : '<feOffset in="SourceGraphic" result="s1"/>',
      m.texture ? `${fe('texture', 't')}<feColorMatrix in="t" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .6 .6 .6 0 -.6" result="t2"/><feBlend in="s1" in2="t2" mode="overlay" result="s2"/>` : '<feOffset in="s1" result="s2"/>',
      m.gloss || m.foil ? `${fe(m.gloss ? 'gloss' : 'foil', 'g')}${m.foil ? fe('foil', 'f') + '<feComposite in="g" in2="f" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="g"/>' : ''}<feColorMatrix in="g" type="luminanceToAlpha" result="ga"/><feSpecularLighting in="${m.bump ? 'ba' : 'ga'}" surfaceScale="${(1 + dp * 4).toFixed(2)}" specularConstant="${(0.4 + sh * 1.4).toFixed(2)}" specularExponent="18" lighting-color="#fff8e8" result="sp"><feDistantLight azimuth="${a}" elevation="40"/></feSpecularLighting><feComposite in="sp" in2="ga" operator="in" result="sp2"/><feComposite in="s2" in2="sp2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>` : ''].join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><filter id="${u}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">${layers}</filter></defs><g id="book" filter="url(#${u})"><image href="${it.wrap.src}" width="${W}" height="${H}" preserveAspectRatio="none"/></g>${o.cuts ? it.cuts.map((c) => `<line x1="${c * W}" x2="${c * W}" y1="0" y2="${H}" stroke="#38e0ff" stroke-width="${Math.max(1, W / 500)}" stroke-dasharray="${W / 100}"/>`).join('') : ''}</svg>`; };
  window.ABD_mybooks = M;
})();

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
  function refresh() { return tx('readonly', (s) => s.getAll()).then((all) => { M.items = (all || []).sort((a, b) => a.added - b.added); M.books = M.items.filter((i) => i.kind === 'book'); const bp = (b, k) => b.parts && b.parts[k] ? [Object.assign({ id: b.id + '-' + k, kind: k === 'front' ? 'cover' : 'spine', book: b.id, fp: b.fp ? b.fp + '-' + k : '', title: b.title, mm: b.mm ? (k === 'spine' ? [b.mm[2], b.mm[1]] : [b.mm[0], b.mm[1]]) : null }, b.parts[k])] : []; M.spines = M.items.filter((i) => i.kind === 'spine').concat(...M.books.map((b) => bp(b, 'spine'))); M.covers = M.items.filter((i) => i.kind === 'cover').concat(...M.books.map((b) => bp(b, 'front'))); tone(); backfill(); subs.forEach((f) => { try { f(M); } catch (e) { /* a listener's own trouble */ } }); return M; }); }
  // each spine's average colour (hue 0–360, lightness 0–1), worked out once in the background: shelves can then put your books in colour order
  let filling = false;   // books kept before fingerprints existed get theirs once, quietly (first come keeps its size)
  async function backfill() { if (filling) return; filling = true;
    try { M.items.forEach((it) => { if (it.fp && !FPMM.has(it.fp)) FPMM.set(it.fp, { id: it.id, mm: it.mm ? it.mm.slice() : null }); });
      const todo = M.items.filter((it) => !it.fp); if (!todo.length) return;
      for (const it of todo) { await stamp(it); await tx('readwrite', (st) => st.put(it)); }
      await refresh(); } finally { filling = false; } }
  const TONE = new Map(); let toning = false;
  async function tone() { M.spines.forEach((sp) => { const t = TONE.get(sp.id); if (t) Object.assign(sp, t); }); if (toning) return; toning = true;
    try { for (const sp of M.spines) { if (TONE.has(sp.id)) continue; const t = await new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 4; c.height = 24; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 4, 24);
        const d = g.getImageData(0, 0, 4, 24).data; let R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; } const n = d.length / 4; R /= n * 255; G /= n * 255; B /= n * 255;
        const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, dd = mx - mn; let h = 0; if (dd > 1e-6) h = mx === R ? ((G - B) / dd) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4;
        ok({ hue: Math.round((h * 60 + 360) % 360), lum: Math.round(l * 100) / 100, sat: Math.round((l > 0 && l < 1 ? dd / (1 - Math.abs(2 * l - 1)) : 0) * 100) / 100 }); }; im.onerror = () => ok({ hue: 0, lum: 0.5, sat: 0 }); im.src = sp.src; });
      TONE.set(sp.id, t); Object.assign(sp, t); } } finally { toning = false; } }
  // shrink to the limits and make a JPEG (pictures are stored as data, not loose files)
  function shrink(src, kind) { const w0 = src.naturalWidth || src.width, h0 = src.height && !src.naturalHeight ? src.height : src.naturalHeight || src.height, lim = kind === 'spine' ? [200, 1000] : [900, 900];
    const k = Math.min(1, lim[0] / w0, lim[1] / h0), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return { src: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height }; }
  M.add = (img, meta) => { meta = meta || {}; const kind = meta.kind === 'cover' ? 'cover' : 'spine', s = shrink(img, kind);
    const it = { id: 'mb' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, src: s.src, w: s.w, h: s.h, mm: meta.mm || null, title: String(meta.title || '').slice(0, 80), added: Date.now() };
    return stamp(it).then(() => tx('readwrite', (st) => st.put(it))).then(refresh).then(() => it); };
  M.remove = (id) => tx('readwrite', (st) => st.delete(id)).then(refresh);
  M.removeMany = (ids) => tx('readwrite', (st) => { ids.forEach((id) => st.delete(id)); }).then(refresh);   // one step for many (select and delete)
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
  // FINGERPRINT (full SHA-256 hex like ClipArtCraft’s hash field; made on save, kept with the book, made again after every edit): SHA-256 of what the book looks like (its spine and
  // front pictures; a loose spine or cover: its picture). Books with the same fingerprint are the same book: the first one's size
  // (mm) is the size, so a matching copy stays the same size after, and shelves draw every match exactly alike.
  const FPMM = new Map();   // fingerprint → mm of the first book that had it
  async function fpOf(it) { const look = it.kind === 'book' ? [it.parts && it.parts.spine && it.parts.spine.src, it.parts && it.parts.front && it.parts.front.src].join('|') : it.src || '';
    if (!look || look === '|') return ''; const b = new TextEncoder().encode(look);
    if (window.crypto && crypto.subtle) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', b)); return Array.from(d, (x) => x.toString(16).padStart(2, '0')).join(''); }
    let h = 0x811c9dc5; for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16); }
  function sameSize(it) { if (!it.fp) return; const m = FPMM.get(it.fp); if (m && m.id !== it.id) { if (m.mm) it.mm = m.mm.slice(); } else if (!m) FPMM.set(it.fp, { id: it.id, mm: it.mm ? it.mm.slice() : null }); else m.mm = it.mm ? it.mm.slice() : m.mm; }
  async function stamp(it) { try { it.fp = await fpOf(it); it.fpAt = Date.now(); sameSize(it); } catch (e) { /* no fingerprint: the book still saves */ } return it; }
  M.fingerprint = fpOf;
  let QUIET = 0; const later = () => (QUIET ? null : refresh());   // while many books come in, the list is read again once at the end, not after every book
  const put = (it) => stamp(it).then(() => tx('readwrite', (st) => st.put(it))).then(later).then(() => it);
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
  // ——— MATERIAL AND GILDING for a scanned book (the classic book’s own layers): the material makes the texture layer (and adds
  // its grain to bump); the foil map is just the SHAPE of the artwork, and the gilding colours and lights it (gold, silver, copper, blind)
  M.MATERIALS = ['as photographed', 'calf leather', 'morocco (pebbled)', 'cloth (buckram)', 'paper', 'vellum', 'gloss paper', 'vinyl', 'card stock', 'kraft'];
  M.GILDINGS = { photo: 'as photographed', gold: 'gold foil', silver: 'silver foil', copper: 'copper foil', blind: 'blind (pressed, no colour)' };
  function matTex(w, h, mat, seed) { let s = seed || 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647); const c = can(w, h), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    const dots = (n, r0, r1, a) => { for (let i = 0; i < n; i++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.beginPath(); g.arc(R() * w, R() * h, r0 + R() * (r1 - r0), 0, 7); g.fill(); } };
    const fib = (n, len, a, lw) => { g.lineWidth = lw; for (let i = 0; i < n; i++) { const v = R() < 0.5 ? 40 : 220, x = R() * w, y = R() * h, t = R() * Math.PI; g.strokeStyle = `rgba(${v},${v},${v},${a})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t) * len * 0.6 + (R() - 0.5) * len * 0.4, y + Math.sin(t) * len * 0.6, x + Math.cos(t) * len, y + Math.sin(t) * len); g.stroke(); } };
    const A = w * h / 1e5;
    if (mat === 1) { g.filter = 'blur(6px)'; dots(260 * A, 8, 30, 0.12); g.filter = 'none'; dots(9000 * A, 0.4, 1, 0.25); }
    else if (mat === 2) { for (let i = 0; i < 2600 * A; i++) { const x = R() * w, y = R() * h, r = 2 + R() * 3.5, gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.7, 'rgba(128,128,128,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
    else if (mat === 3) { const p = 3; for (let y = 0; y < h; y += p) for (let x = 0; x < w; x += p * 2) { const o = ((y / p) & 1) * p; g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + o, y, p, p - 0.6); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + o + p, y, p - 0.6, p); } dots(2000 * A, 0.5, 1.2, 0.12); }
    else if (mat === 4 || mat === 9) { dots(6000 * A, 0.3, 0.9, 0.18); fib((mat === 9 ? 1500 : 700) * A, 10, mat === 9 ? 0.28 : 0.16, 0.6); }
    else if (mat === 5) { g.filter = 'blur(10px)'; dots(180 * A, 14, 50, 0.16); g.filter = 'none'; fib(200 * A, 14, 0.08, 0.5); }
    else if (mat === 6) { dots(1500 * A, 0.3, 0.6, 0.06); }
    else if (mat === 7) { g.filter = 'blur(1px)'; dots(9000 * A, 0.6, 1.6, 0.18); g.filter = 'none'; }
    else if (mat === 8) { dots(14000 * A, 0.3, 0.8, 0.22); }
    return c; }
  const matMap = (it) => { const w = Math.min(1200, it.wrap.w), h = Math.round(it.wrap.h * w / it.wrap.w), c = matTex(w, h, it.mat, 11 + (it.added % 997)); return { src: c.toDataURL('image/png'), w, h, auto: 'material' }; };
  M.setMaterial = async (id, mat) => { const it = await get(id); it.mat = +mat || 0; if (!it.maps.texture || it.maps.texture.auto) it.maps.texture = it.mat ? matMap(it) : await autoMap(it.wrap, 'texture'); return put(it); };
  M.setGilding = async (id, gild) => { const it = await get(id); it.gild = M.GILDINGS[gild] ? gild : 'photo'; return put(it); };
  // a layer or part from a URL, data URL, Blob or File (for agents and other programs)
  const imgFrom = (x) => (x instanceof HTMLImageElement || x instanceof HTMLCanvasElement ? Promise.resolve(x) : load(x instanceof Blob ? URL.createObjectURL(x) : String(x)));
  M.setMapFrom = async (id, name, x) => M.setMap(id, name, await imgFrom(x));
  M.setPartFrom = async (id, which, x) => M.setPart(id, which, await imgFrom(x));
  // a book as files (in and out): name.jpg (the wrap) or name.back / name.spine / name.front .jpg, name.bump / .texture / .gloss / .foil .png,
  // name.json { title, mm, cuts, mat, gild } — so a person or an agent can bring a book, or add its maps later, and load it again
  M.importBook = async (files) => { const F = [...files], role = (f) => (f.name.toLowerCase().match(/\.(back|spine|front|bump|texture|gloss|foil|normal|height)\.[a-z0-9]+$/) || [])[1] || (/\.json$/i.test(f.name) ? 'json' : 'wrap');
    const by = {}; F.filter((f) => !/\.(svg|txt|md)$/i.test(f.name)).forEach((f) => { by[role(f)] = f; }); const info = by.json ? JSON.parse(await by.json.text()) : {}, ims = {}; for (const k of Object.keys(by)) if (k !== 'json') ims[k] = await imgFrom(by[k]);
    const maps = {}; ['bump', 'texture', 'gloss', 'foil'].forEach((k) => { if (ims[k]) maps[k] = ims[k]; }); if (!maps.bump && (ims.height || ims.normal)) maps.bump = ims.height || ims.normal;
    const o = { title: info.title || (F[0] ? F[0].name.replace(/\..*$/, '') : ''), mm: info.mm || null, maps }; if (ims.wrap) { o.wrap = ims.wrap; o.cuts = info.cuts; } else o.parts = { back: ims.back, spine: ims.spine, front: ims.front };
    let it = await M.addBook(o); if (info.mat) it = await M.setMaterial(it.id, info.mat); if (info.gild) it = await M.setGilding(it.id, info.gild); return it; };
  // MANY books at once: loose files, a book ZIP, or a pack ZIP of book ZIPs (ZIPs inside ZIPs are opened); files are grouped by book name
  // (name.jpg, name.front.jpg, name.bump.png, name.json …); catalog.json, contact sheets and SVG previews are skipped. onStep(done, total, title)
  M.importMany = async (input, onStep) => { QUIET++; try { return await importAll(input, onStep); } finally { QUIET--; await refresh(); } };
  const importAll = async (input, onStep) => { const unzip = window.ABDG_packin && ABDG_packin.unzip; let F = []; const SV = [], INFO = {};
    const take = async (name, blob) => { const base = name.split('/').pop(); if (/\.zip$/i.test(base)) { if (!unzip) throw new Error('ZIP reading needs shared/abdg-packin.js'); for (const z of await unzip(blob)) await take(z.name, new Blob([z.data])); return; }
      if (/^(recipes|catalog)\.json$/i.test(base)) { try { const j = JSON.parse(await blob.text()); (j.items || j.books || []).forEach((x) => { const k = String(x.file || x.slug || '').replace(/\.svg$/i, '').toLowerCase(); if (k) INFO[k] = x; }); } catch (e) { /* not a list */ } return; }
      if (/\.svg$/i.test(base) && !/\.lit\.svg$/i.test(base)) { SV.push({ name: base, text: await blob.text() }); return; }
      if (/\.(jpe?g|png|webp|json)$/i.test(base) && !/contact-sheet/i.test(base)) F.push(new File([blob], base)); };
    for (const f of input) await take(f.name, f);
    const key = (n) => n.replace(/\.(back|spine|front|bump|texture|gloss|foil|normal|height)\.[a-z0-9]+$/i, '').replace(/\.[a-z0-9]+$/i, '').toLowerCase();
    const G = new Map(); F.forEach((f) => { const k = key(f.name); if (!G.has(k)) G.set(k, []); G.get(k).push(f); });
    const groups = [...G.values()].filter((g) => g.some((f) => !/\.json$/i.test(f.name))), out = [], total = groups.length + SV.length;
    for (let i = 0; i < SV.length; i++) { try { const it = await M.importSVG(SV[i].text, INFO[SV[i].name.replace(/\.svg$/i, '').toLowerCase()]); if (it) out.push(it); onStep && onStep(i + 1, total, it ? it.title : 'skipped: ' + SV[i].name); } catch (e) { onStep && onStep(i + 1, total, 'skipped: ' + SV[i].name); } }
    for (let i = 0; i < groups.length; i++) { try { const it = await M.importBook(groups[i]); out.push(it); onStep && onStep(SV.length + i + 1, total, it.title); } catch (e) { onStep && onStep(SV.length + i + 1, total, 'skipped: ' + groups[i][0].name); } }
    return out; };
  // OUR LAYERED BOOK SVG: <svg data-abdg-book data-title> with groups back / spine / front (the parts) and, if there, bump / texture /
  // gloss / foil (the maps, over the whole wrap) — each an embedded <image>. info (from recipes.json): title, author, year, category, mm, mat, gild
  M.importSVG = async (text, info) => { info = info || {}; const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), sv = doc.documentElement; if (!sv || sv.nodeName !== 'svg') return null;
    const img = async (id) => { const g = doc.getElementById(id), im = g && (g.nodeName === 'image' ? g : g.querySelector('image')); const h = im && (im.getAttribute('href') || im.getAttribute('xlink:href')); return h ? load(h) : null; };
    const parts = {}; for (const k of ['back', 'spine', 'front']) { const m = await img(k); if (m) parts[k] = m; } if (!Object.keys(parts).length) return null;
    const maps = {}; for (const k of ['bump', 'texture', 'gloss', 'foil']) { const m = await img(k); if (m) maps[k] = m; }
    const md = sv.querySelector('metadata'); let meta = {}; if (md) { try { meta = JSON.parse(md.textContent); } catch (e) { /* not ours */ } } info = Object.assign({}, meta, info);
    let it = await M.addBook({ parts, maps, title: info.title || sv.getAttribute('data-title') || '', mm: info.mm || null });
    if (info.mat) it = await M.setMaterial(it.id, info.mat); if (info.gild) it = await M.setGilding(it.id, info.gild);
    const extra = {}; ['author', 'year', 'category', 'source'].forEach((k) => { if (info[k] != null) extra[k] = info[k]; }); if (Object.keys(extra).length) it = await M.setInfo(it.id, extra); return it; };
  M.bookSVG = (it) => { const W = it.wrap.w, H = it.wrap.h, xs = [0, it.cuts[0] * W, it.cuts[1] * W, W], P = ['back', 'spine', 'front'], r = (v) => Math.round(v * 10) / 10, e = (t) => String(t || '').replace(/[&<"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '"': '&quot;' })[c]);
    const parts = P.map((k, i) => (it.parts[k] ? `<g id="${k}"><image href="${it.parts[k].src}" x="${r(xs[i])}" y="0" width="${r(xs[i + 1] - xs[i])}" height="${H}" preserveAspectRatio="none"/></g>` : '')).join('');
    const maps = ['bump', 'texture', 'gloss', 'foil'].map((k) => (it.maps[k] ? `<g id="${k}" display="none"><image href="${it.maps[k].src}" width="${W}" height="${H}" preserveAspectRatio="none"/></g>` : '')).join('');
    const mm = it.mm || [], info = { format: 'abdg-book', version: 1, title: it.title, author: it.author, year: it.year, category: it.category, mm: it.mm, cuts: it.cuts, mat: it.mat || 0, gild: it.gild || 'photo' };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${mm[0] ? ` width="${mm[0] * 2 + mm[2]}mm" height="${mm[1]}mm"` : ''} data-abdg-book="${e(it.id)}" data-title="${e(it.title)}"><title>${e(it.title)}</title>${parts}${maps}<metadata>${JSON.stringify(info).replace(/</g, '\\u003c')}</metadata></svg>`; };
  M.exportBook = async (id) => { const it = await get(id), b64 = (u) => Uint8Array.from(atob(u.split(',')[1]), (c) => c.charCodeAt(0)), nm = (it.title || 'book').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'book';
    const files = [{ name: nm + '.jpg', data: b64(it.wrap.src) }, { name: nm + '.json', data: JSON.stringify({ format: 'abdg-book', version: 1, title: it.title, mm: it.mm, cuts: it.cuts, mat: it.mat || 0, gild: it.gild || 'photo' }, null, 1) }];
    for (const k of ['bump', 'texture', 'gloss', 'foil']) if (it.maps[k]) files.push({ name: `${nm}.${k}.png`, data: b64(it.maps[k].src) }); files.push({ name: nm + '.svg', data: M.bookSVG(it) }); files.push({ name: nm + '.lit.svg', data: M.litSVG(it) }); return { name: nm, files }; };
  // the book drawn flat with its layers lit (SVG filters: the bump map as a lit surface, gloss and foil as shine); o: { light (deg), depth 0–100, shine 0–100 }
  M.litSVG = (it, o) => { o = o || {}; const W = it.wrap.w, H = it.wrap.h, u = 'mbl' + it.id, a = (o.light == null ? 135 : o.light), dp = (o.depth == null ? 50 : o.depth) / 100, sh = (o.shine == null ? 50 : o.shine) / 100, m = it.maps || {}, fe = (k, r) => `<feImage href="${m[k].src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="${r}"/>`;
    const layers = [m.bump ? `${fe('bump', 'b')}<feColorMatrix in="b" type="luminanceToAlpha" result="ba"/><feDiffuseLighting in="ba" surfaceScale="${(dp * 6).toFixed(2)}" diffuseConstant="1.15" lighting-color="#fff" result="lit"><feDistantLight azimuth="${a}" elevation="52"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="s1"/>` : '<feOffset in="SourceGraphic" result="s1"/>',
      m.texture ? `${fe('texture', 't')}<feComponentTransfer in="t" result="t2"><feFuncA type="linear" slope="${(0.45 + dp * 0.5).toFixed(2)}"/></feComponentTransfer><feBlend in="t2" in2="s1" mode="overlay" result="tb"/><feComposite in="tb" in2="SourceGraphic" operator="in" result="s2"/>` : '<feOffset in="s1" result="s2"/>',
      (m.foil && it.gild && it.gild !== 'photo' ? (it.gild === 'blind' ? `${fe('foil', 'fb')}<feColorMatrix in="fb" type="luminanceToAlpha" result="fba"/><feFlood flood-color="#000" flood-opacity=".32"/><feComposite in2="fba" operator="in" result="fbd"/><feComposite in="fbd" in2="s2" operator="over" result="s2"/>` : (() => { const C = { gold: ['#f6d47a', '#a8761e'], silver: ['#f4f4f2', '#8e949c'], copper: ['#f0a878', '#8a4a26'] }[it.gild]; return `${fe('foil', 'fg')}<feColorMatrix in="fg" type="luminanceToAlpha" result="fga"/><feFlood flood-color="${C[1]}" result="fc1"/><feFlood flood-color="${C[0]}" result="fc0"/><feDiffuseLighting in="fga" surfaceScale="3" diffuseConstant="1.2" lighting-color="#fff" result="fl"><feDistantLight azimuth="${a}" elevation="45"/></feDiffuseLighting><feComposite in="fc0" in2="fl" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="fcl"/><feComposite in="fcl" in2="fc1" operator="arithmetic" k1="0" k2=".75" k3=".35" k4="0" result="fcm"/><feComposite in="fcm" in2="fga" operator="in" result="fcin"/><feComposite in="fcin" in2="s2" operator="over" result="s2"/>`; })()) : '') + (m.gloss || m.foil ? `${fe(m.gloss ? 'gloss' : 'foil', 'g')}${m.foil ? fe('foil', 'f') + '<feComposite in="g" in2="f" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="g"/>' : ''}<feColorMatrix in="g" type="luminanceToAlpha" result="ga"/><feSpecularLighting in="${m.bump ? 'ba' : 'ga'}" surfaceScale="${(1 + dp * 4).toFixed(2)}" specularConstant="${(0.4 + sh * 1.4).toFixed(2)}" specularExponent="18" lighting-color="#fff8e8" result="sp"><feDistantLight azimuth="${a}" elevation="40"/></feSpecularLighting><feComposite in="sp" in2="ga" operator="in" result="sp2"/><feComposite in="s2" in2="sp2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>` : '')].join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><filter id="${u}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">${layers}</filter></defs><g id="book" filter="url(#${u})"><image href="${it.wrap.src}" width="${W}" height="${H}" preserveAspectRatio="none"/></g>${o.cuts ? it.cuts.map((c) => `<line x1="${c * W}" x2="${c * W}" y1="0" y2="${H}" stroke="#38e0ff" stroke-width="${Math.max(1, W / 500)}" stroke-dasharray="${W / 100}"/>`).join('') : ''}</svg>`; };
  // the book standing, turned a little and seen from just above (like Book skins’ Preview): the lit spine to the left, the lit front,
  // the top of the page block and a soft shadow; both faces are cut from the one lit wrap, so every layer shows on them
  M.mockSVG = (it, o) => { o = o || {}; const W = it.wrap.w, H = it.wrap.h, c0 = it.cuts[0] * W, c1 = it.cuts[1] * W, sw = Math.max(1, c1 - c0), cw = Math.max(1, W - c1), ch = H, u = 'mk' + it.id + (o.k || '');
    const lit = (k) => M.litSVG(it, o).replace(/id="mbl/g, `id="${k}mbl`).replace(/url\(#mbl/g, `url(#${k}mbl`).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    const face = (k, x, w) => `<svg width="${w}" height="${ch}" viewBox="${x} 0 ${w} ${ch}" preserveAspectRatio="none" overflow="hidden">${lit(u + k)}</svg>`;
    const r = (v) => Math.round(v * 100) / 100, a = Math.max(cw * 0.03, Math.min(sw * 0.85, cw * 0.32)), f = cw * 0.93, e = a * 0.42, g = f * 0.07, x0 = 4, top = e + g + 3;
    const lines = Array.from({ length: 7 }, (_, i) => { const t = (i + 1) / 8; return `<path d="M${r(x0 + a - a * t)} ${r(top - e * t)}L${r(x0 + a - a * t + f)} ${r(top - e * t - g)}" stroke="#c9bb9a" stroke-width="${r(cw / 900)}" fill="none"/>`; }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(x0 + a + f + ch * 0.16)} ${r(top + ch + ch * 0.07)}"><defs><filter id="${u}bl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${r(ch * 0.02)}"/></filter><linearGradient id="${u}gl" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".35" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".05"/></linearGradient></defs>`
      + `<path d="M${r(x0 + a * 0.2)} ${r(top + ch)}L${r(x0 + a + f)} ${r(top + ch - g)}L${r(x0 + a + f + ch * 0.12)} ${r(top + ch - g + ch * 0.035)}L${r(x0 + a * 0.2 + ch * 0.1)} ${r(top + ch + ch * 0.045)}Z" fill="#000" opacity=".35" filter="url(#${u}bl)"/>`
      + `<path d="M${r(x0)} ${r(top - e)}L${r(x0 + a)} ${r(top)}L${r(x0 + a + f)} ${r(top - g)}L${r(x0 + f)} ${r(top - g - e)}Z" fill="#f1e8d2" stroke="#8a7a5a" stroke-width="${r(cw / 700)}"/>${lines}`
      + `<g transform="matrix(${r(a / sw)} ${r(e / sw)} 0 1 ${r(x0)} ${r(top - e)})">${face('s', c0, sw)}</g><path d="M${r(x0)} ${r(top - e)}l${r(a)} ${r(e)}v${r(ch)}l${r(-a)} ${r(-e)}Z" fill="#000" opacity=".22"/>`
      + `<g transform="matrix(${r(f / cw)} ${r(-g / cw)} 0 1 ${r(x0 + a)} ${r(top)})">${face('f', c1, cw)}</g><path d="M${r(x0 + a)} ${r(top)}l${r(f)} ${r(-g)}v${r(ch)}l${r(-f)} ${r(g)}Z" fill="url(#${u}gl)" opacity=".5"/>`
      + `<metadata>${JSON.stringify({ engine: 'abd-mybooks', book: it.id, title: it.title, mat: it.mat || 0, gild: it.gild || 'photo' }).replace(/</g, '\\u003c')}</metadata></svg>`;
    return svg; };
  window.ABD_mybooks = M;
})();

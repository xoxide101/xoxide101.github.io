/* ABDGCraft MY BOOKS (2026-12-27): your own books, photographed or scanned, kept as data in this browser (IndexedDB) and used
   by the shelf engine (the "My books" slider puts them in place of drawn spines) and by Book skins.
   Each item: { id, kind: 'spine' | 'cover', src: a JPEG data URL (made smaller: spines ≤ 200 × 1000 px, covers ≤ 900 px),
   w, h (pixels), mm: [width, height] if known, title, added }.
   ABD_mybooks.ready (a promise) → then .spines / .covers are filled for engines that draw at once (they cannot wait).
   ABD_mybooks.add(canvasOrImage, { kind, title, mm }) → item     .remove(id)     .all()     .onchange(fn) */
(function () {
  'use strict';
  const DB = 'abdg-mybooks', ST = 'items'; let db = null; const subs = [];
  const open = () => new Promise((ok, no) => { if (db) return ok(db); const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST, { keyPath: 'id' }); q.onsuccess = () => ok(db = q.result); q.onerror = () => no(q.error); });
  const tx = (mode, fn) => open().then((d) => new Promise((ok, no) => { const t = d.transaction(ST, mode), s = t.objectStore(ST), r = fn(s); t.oncomplete = () => ok(r && r.result !== undefined ? r.result : r); t.onerror = () => no(t.error); }));
  const M = { spines: [], covers: [], items: [] };
  function refresh() { return tx('readonly', (s) => s.getAll()).then((all) => { M.items = (all || []).sort((a, b) => a.added - b.added); M.spines = M.items.filter((i) => i.kind === 'spine'); M.covers = M.items.filter((i) => i.kind === 'cover'); subs.forEach((f) => { try { f(M); } catch (e) { /* a listener's own trouble */ } }); return M; }); }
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
  window.ABD_mybooks = M;
})();

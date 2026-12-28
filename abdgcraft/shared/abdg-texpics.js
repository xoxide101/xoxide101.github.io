// ABDGCraft: the picture store for textures. Pictures used as layers (photos, scans, shader frames, gap-filled Form maps) are kept
// once in this browser's IndexedDB and named by their content; a recipe holds only 'pic:<id>', so recipes stay small and hundreds of
// picture textures can be kept. ABDG_textures reads window.ABDG_texpicCache (id → data URL) when it draws.
//   await ABDG_texpics.put(dataURL) → id      await ABDG_texpics.need(rec or [recs]) → loads every pic: the recipes use into the cache
//   ABDG_texpics.ready(rec) → true when everything is in the cache       ABDG_texpics.refs(rec) → the ids a recipe uses
(() => {
  'use strict';
  const DB = 'abdg-texpics', ST = 'pics', cache = (window.ABDG_texpicCache = window.ABDG_texpicCache || {});
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(ST, mode), s = t.objectStore(ST), out = fn(s); t.oncomplete = () => ok(out && out.result !== undefined ? out.result : out); t.onerror = () => no(t.error); }); };
  // a content name (two FNV-1a passes: no crypto.subtle, so it works on plain http servers too)
  function idOf(s) { let a = 0x811c9dc5, b = 0x01000193 ^ s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 13); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); }
  // persist = false: only in memory for now (while editing); ★ Keep stores it for good
  async function put(url, persist = true) { const id = idOf(url); cache[id] = url; if (persist) await tx('readwrite', (s) => s.put(url, id)); return id; }
  function refs(recs) { const out = new Set(), walk = (o) => { if (!o || typeof o !== 'object') return; for (const v of Object.values(o)) { if (typeof v === 'string' && v.startsWith('pic:')) out.add(v.slice(4)); else if (typeof v === 'object') walk(v); } };
    (Array.isArray(recs) ? recs : [recs]).forEach(walk); return [...out]; }
  const ready = (recs) => refs(recs).every((id) => cache[id]);
  async function need(recs) { const miss = refs(recs).filter((id) => !cache[id]); if (!miss.length) return 0; const d = await db();
    await new Promise((ok) => { const t = d.transaction(ST, 'readonly'), s = t.objectStore(ST); for (const id of miss) { const q = s.get(id); q.onsuccess = () => { if (q.result) cache[id] = q.result; }; } t.oncomplete = t.onerror = () => ok(); });
    return miss.length; }
  const get = async (id) => cache[id] || (await need({ x: 'pic:' + id }), cache[id]);
  const all = () => tx('readonly', (s) => s.getAllKeys());
  window.ABDG_texpics = { put, get, need, ready, refs, idOf, all, cache };
})();

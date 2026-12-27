/* ABD My brushes (2026-12-26): brushes the user imports (Procreate .brushset / .brush via abd-procreate.js) kept in THIS browser
   (IndexedDB 'abd-brushlib'), never in our code or on a server. Each one is added to ABD_strokes.OVER as 'my_<id>', so every
   "Lines over" list (editor, generator) offers it. ABD_brushlib.ready → loaded; add(list) / remove(id) / list() / get(id);
   window event 'abd-brushlib' after any change. */
(function () {
  'use strict';
  const DB = 'abd-brushlib', ST = 'brushes', mem = new Map();
  const open = () => new Promise((res, rej) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST, { keyPath: 'id' }); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, mode), s = t.objectStore(ST), out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const specOf = (b) => Object.assign({}, b.spec, b.tipD ? { tipD: b.tipD } : {});
  function hook(b) { if (!window.ABD_strokes) return; ABD_strokes.OVER['my_' + b.id] = { l: '🖌 ' + b.name, tip: 'My brush: ' + b.name + ' (' + b.set + '), imported from Procreate', spec: specOf(b), mine: true }; }
  function unhook(id) { if (window.ABD_strokes) delete ABD_strokes.OVER['my_' + id]; }
  const fire = () => window.dispatchEvent(new CustomEvent('abd-brushlib'));
  async function add(list) {   // list = ABD_procreate.read() results; keeps a small record (no settings, no pictures but the preview)
    const recs = [];
    for (const b of list) { const tipD = b.tip && b.tip.d || null, id = hash(b.set + '|' + b.name + '|' + (tipD || '').length + '|' + JSON.stringify(b.spec));
      let thumb = b.thumb || null; if (!thumb && b.thumbPng) thumb = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(new Blob([b.thumbPng], { type: 'image/png' })); });
      recs.push({ id, name: b.name, set: b.set, spec: b.spec, tipD, thumb, added: Date.now() }); }
    await tx('readwrite', (s) => recs.forEach((r) => s.put(r))); recs.forEach((r) => { mem.set(r.id, r); hook(r); }); fire(); return recs.length;
  }
  async function remove(id) { await tx('readwrite', (s) => s.delete(id)); mem.delete(id); unhook(id); fire(); }
  async function clear() { await tx('readwrite', (s) => s.clear()); [...mem.keys()].forEach(unhook); mem.clear(); fire(); }
  const ready = (async () => { try { const all = await tx('readonly', (s) => s.getAll()); (all || []).forEach((r) => { mem.set(r.id, r); hook(r); }); if (mem.size) fire(); } catch (e) { /* no IndexedDB (private window): the list just stays empty */ } return mem.size; })();
  window.ABD_brushlib = { ready, add, remove, clear, list: () => [...mem.values()], get: (id) => mem.get(id), specOf };
})();

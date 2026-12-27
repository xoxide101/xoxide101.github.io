/* ABDGCraft kept strips: the strips you make in the Strip composer and keep, stored in this browser (IndexedDB 'abdg-strips').
   Each keeps its recipe (engine, family, settings, seed), a frozen copy of the picture (so it never changes when the engines do),
   and how it is placed: a role (separator, top or bottom section), a width (full, ¾, ½, ⅓ = a mini shelf) and an alignment (left, centre, right).
   A narrower strip is made at that width (fewer books, fewer houses), never squashed. Also used by the Art library ('My strips (kept)'). */
(function () {
  'use strict';
  const DB = 'abdg-strips', ST = 'kept';
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, no) => { if (!window.indexedDB) { no(new Error('no IndexedDB')); return; }
    const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(ST, { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  const tx = (mode, f) => open().then((db) => new Promise((ok, no) => { const t = db.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  const all = () => tx('readonly', (s) => s.getAll()).then((a) => (a || []).sort((x, y) => (x.made < y.made ? 1 : -1))).catch(() => []);
  const put = (rec) => tx('readwrite', (s) => s.put(rec));
  const del = (id) => tx('readwrite', (s) => s.delete(id));
  const WID = { full: 1, '3/4': 0.75, '1/2': 0.5, '1/3': 0.34, '1/4': 0.25 };
  const WIDL = { full: 'full width', '3/4': '¾ width', '1/2': '½ width', '1/3': '⅓ width (mini)', '1/4': '¼ width (edge piece)' };
  const ROLES = { sep: 'separator', top: 'top section', bottom: 'bottom section', border: 'full border (all four edges)' };
  // turn: which way the shelf (the ground line) faces. down = as drawn; up = turned over (for a top edge, shelf to the outside); left / right = standing up along a side
  const TURN = { down: 0, up: 180, left: 90, right: 270 }, TURNL = { down: 'shelf down', up: 'shelf up', left: 'shelf left', right: 'shelf right' };
  const box = (p) => { const W = (p && p.len) || 400, t = TURN[(p || {}).turn] || 0; return t % 180 ? [110, W] : [W, 110]; };
  const ALIGN = { left: 'left', centre: 'centre', right: 'right' };
  // draw a recipe placed in the 400 × 110 strip box
  function draw(rc, place, uid, bw) { const p = place || {}, L = p.len || 400, f = p.len ? 1 : WID[p.width] || 1, W = Math.round(L * f), al = p.align || 'centre', dx = al === 'left' ? 0 : al === 'right' ? L - W : (L - W) / 2;
    const inner = rc.eng === 'collect' ? window.ABD_collect.render(Object.assign({}, rc.o), rc.seed, W, 110, uid, bw) : rc.eng === 'town' ? window.ABD_town.render(Object.assign({}, rc.o), rc.seed, W, 110, uid, bw) : rc.eng === 'land' ? window.ABD_land.render(Object.assign({}, rc.o), rc.seed, W, 110, uid, bw) : rc.eng === 'masonry' ? window.ABD_masonry.render(Object.assign({}, rc.o), rc.seed, W, 110, uid, bw) : rc.eng === 'shelf' ? window.ABD_shelf.render(Object.assign({}, rc.o, bw ? { wood: '#111' } : {}), rc.seed, W, 110, uid, bw) : window.ABD_rows.render(rc.fam, Object.assign({}, rc.o), rc.seed, W, 110, uid, bw);
    const g = dx ? `<g transform="translate(${dx} 0)">${inner}</g>` : inner, t = TURN[p.turn] || 0;
    return t === 180 ? `<g transform="rotate(180 ${L / 2} 55)">${g}</g>` : t === 90 ? `<g transform="translate(110 0) rotate(90)">${g}</g>` : t === 270 ? `<g transform="translate(0 ${L}) rotate(-90)">${g}</g>` : g; }
  const placeText = (p) => `${ROLES[(p || {}).role] || ROLES.sep} · ${WIDL[(p || {}).width] || WIDL.full} · ${ALIGN[(p || {}).align] || ALIGN.centre}${(p || {}).turn && p.turn !== 'down' ? ' · ' + TURNL[p.turn] : ''}${(p || {}).role === 'border' ? ' · shelf ' + ((p.face || 'out') === 'out' ? 'outside' : 'inside') : ''}`;
  window.ABD_strips = { all, put, del, draw, placeText, box, WID, WIDL, ROLES, ALIGN, TURN, TURNL };
})();

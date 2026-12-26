/* GeoCraft Symbols panel (js/geom-symbols.js): Illustrator’s Symbols for the one editor.
 *   ＋ New from picked   the picked shapes become a symbol (kept in this browser, with a thumbnail)
 *   click a symbol       places a copy (a group that remembers its symbol) in the middle of the artboard, picked
 *   ⟳ Redefine           the picked shapes replace the symbol; EVERY copy in the drawing is redrawn to fit its own box
 *   ▣ Pick copies        picks every copy of the chosen symbol (to move, colour or delete them together)
 *   ⇲ Break link         the picked copies become plain groups (no longer follow the symbol)
 *   double-click renames, right-click deletes (the copies already placed stay, as plain groups)
 * Copies keep their link through Save (data-abd-sym on the group). Good for border corners, repeats and stamps. */
(function () {
  'use strict';
  const KEY = 'geocraft-symbols';
  let el = null, list = null, chosen = null, msg = null;
  const st = () => window.ABD_vector && ABD_vector.state;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const save = (L) => { try { localStorage.setItem(KEY, JSON.stringify(L)); return true; } catch (e) { say('Could not save: the browser’s storage is full'); return false; } };
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); Object.entries(a).forEach(([n, v]) => { if (v == null) return; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v); }); k.forEach((c) => c != null && e.append(c)); return e; };
  const say = (t) => { if (msg) msg.textContent = t; };
  const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const picked = () => { const W = st(); return W ? W.doc.items.filter((x) => W.sel.has(x)) : []; };
  function copies(id, items, out = []) { (items || []).forEach((it) => { if (it.t === 'g') { if (it.sym === id) out.push(it); else copies(id, it.kids, out); } }); return out; }
  // the symbol’s shapes, fitted (aspect kept, centred) into box b
  function itemsFor(sym, b) { const W = st(), A = ABD_vector.readArt({ vb: sym.vb, body: sym.body }), items = A.items; if (!items.length) return [];
    const s = Math.min(b.w / sym.vb[2], b.h / sym.vb[3]), ox = b.x + (b.w - sym.vb[2] * s) / 2, oy = b.y + (b.h - sym.vb[3] * s) / 2;
    const M = [s, 0, 0, s, ox - sym.vb[0] * s, oy - sym.vb[1] * s]; items.forEach((it) => W.api.xform(it, M)); return items; }

  function fromPicked() { const W = st(), P = picked(); if (!P.length) { say('Pick the shapes first (V tool), then ＋ New from picked'); return null; }
    const b = W.api.bbOf(P); if (!b || !b.w || !b.h) return null;
    return { vb: [b.x, b.y, b.w, b.h], body: inner(ABD_vector.docSvg({ defs: W.doc.defs, items: P.map((x) => JSON.parse(JSON.stringify(x))) })) }; }
  function add() { const d = fromPicked(); if (!d) return; const L = load(), nm = prompt('Name for the new symbol', 'Symbol ' + (L.length + 1)); if (nm == null) return;
    const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: nm || 'Symbol ' + (L.length + 1), ...d };
    L.push(s); if (!save(L)) return; chosen = s.id;
    // the picked shapes themselves become the first copy, so Redefine reaches them too
    const W = st(), P = picked(); W.api.push(); const at = W.doc.items.indexOf(P[P.length - 1]); const g = { t: 'g', kids: P, name: s.name, sym: s.id }; W.doc.items.splice(at + 1, 0, g); W.doc.items = W.doc.items.filter((x) => !P.includes(x)); W.api.pick([g]);
    say(`“${s.name}” saved; the picked shapes are now its first copy`); render(); }
  function place(s) { const W = st(); if (!W) return; const VB = W.VB, big = Math.max(s.vb[2], s.vb[3]), k = Math.min(1, (Math.min(VB[2], VB[3]) * 0.35) / big), w = s.vb[2] * k, h = s.vb[3] * k;
    const kids = itemsFor(s, { x: VB[0] + VB[2] / 2 - w / 2, y: VB[1] + VB[3] / 2 - h / 2, w, h }); if (!kids.length) return;
    W.api.push(); const g = { t: 'g', kids, name: s.name, sym: s.id }; W.doc.items.push(g); W.api.pick([g]); chosen = s.id; say(`Placed a copy of “${s.name}” (move it with V; Ctrl+D makes more)`); render(); }
  function redefine() { const L = load(), s = L.find((x) => x.id === chosen); if (!s) { say('Choose a symbol in the list first'); return; } const d = fromPicked(); if (!d) return;
    const W = st(), P = picked(); Object.assign(s, d); if (!save(L)) return; W.api.push();
    const C = copies(s.id, W.doc.items).filter((g) => !P.includes(g) && !P.some((p) => p === g)); let n = 0;
    C.forEach((g) => { const b = W.api.bbOf([g]); if (!b) return; const kids = itemsFor(s, b); if (kids.length) { g.kids = kids; n++; } });
    W.api.draw(); say(`“${s.name}” redefined: ${n} cop${n === 1 ? 'y' : 'ies'} redrawn to fit ${n === 1 ? 'its' : 'their'} own box`); render(); }
  function pickCopies() { const W = st(); if (!W || !chosen) { say('Choose a symbol in the list first'); return; } const C = copies(chosen, W.doc.items).filter((g) => W.doc.items.includes(g)); W.api.pick(C); say(`${C.length} cop${C.length === 1 ? 'y' : 'ies'} picked`); }
  function breakLink() { const W = st(), P = picked().filter((g) => g.t === 'g' && g.sym); if (!P.length) { say('Pick one or more symbol copies first'); return; } W.api.push(); P.forEach((g) => { delete g.sym; }); W.api.draw(); say(`${P.length} cop${P.length === 1 ? 'y' : 'ies'} unlinked (now plain groups)`); render(); }

  function render() {
    if (!list) return; const W = st(), L = load(); list.innerHTML = '';
    if (!L.length) list.append(E('div', { class: 'gc-sy-empty' }, 'No symbols yet. Pick some shapes and press ＋ New from picked.'));
    L.forEach((s) => { const n = W ? copies(s.id, W.doc.items).length : 0;
      const th = E('div', { class: 'gc-sy-th' }); th.innerHTML = `<svg viewBox="${s.vb.join(' ')}" preserveAspectRatio="xMidYMid meet">${s.body}</svg>`;
      const card = E('button', { type: 'button', class: 'gc-sy-card' + (s.id === chosen ? ' on' : ''), title: `${s.name}: click places a copy · double-click renames · right-click deletes (${n} in this drawing)` }, th, E('span', { class: 'gc-sy-nm' }, s.name), E('span', { class: 'gc-sy-n', title: 'Copies in this drawing' }, String(n)));
      let t = 0; card.onclick = () => { clearTimeout(t); t = setTimeout(() => place(s), 230); };
      card.ondblclick = () => { clearTimeout(t); const nm = prompt('Rename the symbol', s.name); if (!nm) return; const L2 = load(), x = L2.find((y) => y.id === s.id); if (x) { x.name = nm; save(L2); } render(); };
      card.oncontextmenu = (e) => { e.preventDefault(); chosen = s.id; render(); if (!confirm(`Delete the symbol “${s.name}”? Copies already in the drawing stay, as plain groups.`)) return; save(load().filter((y) => y.id !== s.id)); if (W) copies(s.id, W.doc.items).forEach((g) => delete g.sym); chosen = null; render(); };
      list.append(card); });
  }
  function build() {
    if (el) return;
    document.head.append(E('style', {}, `#gc-sy-panel{user-select:none;position:fixed;right:30px;top:180px;width:270px;max-height:calc(100vh - 230px);overflow:auto;background:#fff;border:1px solid #c7ced8;border-radius:8px;box-shadow:0 10px 28px rgba(15,23,42,.22);z-index:600;font:12px system-ui;color:#1d2330}
      #gc-sy-panel .hd{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #e3e7ee;font-weight:700;color:#0f766e;position:sticky;top:0;background:#fff;z-index:1}
      #gc-sy-panel .x{margin-left:auto;border:0;background:none;cursor:pointer;font-size:14px;color:#64748b}
      #gc-sy-panel .bar{display:flex;flex-wrap:wrap;gap:4px;padding:8px 10px}
      #gc-sy-panel .bar button{border:1px solid #cbd2dc;background:#f8fafc;border-radius:5px;padding:3px 7px;cursor:pointer;font:12px system-ui}
      #gc-sy-panel .bar button:hover{background:#e6f6f4;border-color:#0d9488}
      .gc-sy-list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 10px 10px}
      .gc-sy-card{position:relative;border:1px solid #dde2ea;border-radius:6px;background:#fff;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px}
      .gc-sy-card:hover,.gc-sy-card.on{border-color:#0d9488;box-shadow:0 0 0 2px #99f6e4}
      .gc-sy-th{width:100%;aspect-ratio:1;display:flex}.gc-sy-th svg{width:100%;height:100%}
      .gc-sy-nm{font-size:10.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .gc-sy-n{position:absolute;top:2px;right:3px;font-size:9.5px;background:#0d9488;color:#fff;border-radius:7px;padding:0 4px}
      .gc-sy-empty{grid-column:1/-1;color:#64748b;padding:6px 0}
      .gc-sy-msg{padding:0 10px 8px;color:#475569;min-height:14px}`));
    const x = E('button', { type: 'button', class: 'x', title: 'Close Symbols' }, '✕'); x.onclick = () => { if (window.GeoDock && document.body.classList.contains('gc-ws-ess')) GeoDock.minimizeToWallTab(el); else el.style.display = 'none'; };
    const B = (t, tip, fn) => { const b = E('button', { type: 'button', title: tip }, t); b.onclick = fn; return b; };
    list = E('div', { class: 'gc-sy-list' }); msg = E('div', { class: 'gc-sy-msg' });
    el = E('aside', { id: 'gc-sy-panel', style: 'display:none', 'aria-label': 'Symbols' }, E('div', { class: 'hd' }, E('span', {}, '❖ Symbols'), x),
      E('div', { class: 'bar' }, B('＋ New from picked', 'Make the picked shapes a symbol (they become its first copy)', add), B('⟳ Redefine', 'Replace the chosen symbol with the picked shapes: every copy is redrawn to fit its own box', redefine),
        B('▣ Pick copies', 'Pick every copy of the chosen symbol in the drawing', pickCopies), B('⇲ Break link', 'The picked copies stop following their symbol (plain groups)', breakLink)), msg, list);
    document.body.appendChild(el);
    setInterval(() => { if (el.offsetWidth) { const W = st(), P = picked(); if (P.length === 1 && P[0].sym && P[0].sym !== chosen) { chosen = P[0].sym; el.dataset.k = ''; } const k = W ? load().map((s) => copies(s.id, W.doc.items).length).join(',') : ''; if (k !== el.dataset.k) { el.dataset.k = k; render(); } } }, 900);
  }
  function show() { build(); if (el.dataset.gcWallTabbed === '1' && window.GeoDock) GeoDock.expandFromWallTab(el); el.style.display = ''; render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.GeoSymbols = { show, render, place: (id) => { const s = load().find((x) => x.id === id); if (s) place(s); } };
})();

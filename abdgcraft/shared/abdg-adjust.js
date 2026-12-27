/* ABDGCraft ADJUST AGAIN AND TOUCH UP (2026-12-27): every design made from a recipe can be loaded, adjusted, kept, loaded again.
   ✎ Adjust: the card’s recipe goes back into the page’s settings with every choice the seed made PINNED (so changing one thing
   changes only that thing: the engines draw every pick every time and a setting only overrides it). While adjusting, every
   setting you touch redraws that one design only. ✓ Keep (in its place) · ⧉ Keep as a new card · ↺ Back to how it was · ✕ Cancel.
   🖌 Touch up: opens the design in the one editor (GeoCraft, full screen, every tool); what you save comes back as that card,
   marked touched (its recipe is kept with it as “made from”, the drawing is now your edited SVG and is what gets saved).
   A page calls ABDG_adjust.setup({ list, set, card, grid, opts, render, pin, label, after }) and routes its draw() through
   ABDG_adjust.active() → ABDG_adjust.update(). For agents: ABDG_adjust.adjust(i), .update(), .keep(asNew), .cancel(), .touch(i). */
(function () {
  'use strict';
  let P = null, A = null; // A = { i, seed, was }
  const $ = (id) => document.getElementById(id);
  function bar() { let b = $('abdgAdj'); if (b) return b; b = document.createElement('div'); b.id = 'abdgAdj';
    b.style.cssText = 'display:none;width:100%;box-sizing:border-box;grid-column:1/-1;flex:0 0 100%;position:sticky;top:0;z-index:20;margin:0 0 6px;padding:5px 8px;border-radius:6px;background:linear-gradient(#fff3c4,#ffd86b);border:1px solid #e0a800;font:12px system-ui,Segoe UI,sans-serif;gap:6px;align-items:center;flex-wrap:wrap';
    b.innerHTML = '<b id="abdgAdjT" style="flex:1 1 260px"></b><button data-a="keep" title="Keep the changes, in its place">✓ Keep</button><button data-a="new" title="Keep the changed one as a new card at the end; the first stays as it was">⧉ Keep as new</button><button data-a="back" title="Put every setting back to how this design was when you started">↺ Back</button><button data-a="touch" title="Touch it up by hand in the one editor (GeoCraft, every tool)">🖌 Touch up</button><button data-a="cancel" title="Stop adjusting and forget the changes">✕ Cancel</button>';
    b.querySelectorAll('button').forEach((x) => { x.style.cssText = 'font:inherit;font-size:12px;padding:2px 8px;border:1px solid #b08a00;background:#fffbe8;border-radius:4px;cursor:pointer'; });
    b.addEventListener('click', (e) => { const x = e.target.closest('button'); if (!x) return; const a = x.dataset.a; if (a === 'keep') keep(false); if (a === 'new') keep(true); if (a === 'cancel') cancel(); if (a === 'touch') touch(A.i); if (a === 'back') { P.pin(A.was); update(); } });
    const g = P.grid(); g.parentNode.insertBefore(b, g); return b; }
  function mark(on) { const g = P.grid(); [...g.children].forEach((c, k) => { c.style.opacity = on && k !== A.i ? '0.35' : ''; c.style.outline = on && k === A.i ? '3px solid #ffb000' : ''; }); }
  // the panel as it was before adjusting (every input, select and on/off button in the page’s side panel, plus the page’s own state)
  function snap() { const root = document.querySelector('aside') || document.body; return { v: [...root.querySelectorAll('input,select,textarea')].map((e) => [e, e.type === 'checkbox' ? e.checked : e.value]), on: [...root.querySelectorAll('.seg button')].map((b) => [b, b.classList.contains('on')]), S: P.state ? JSON.stringify(P.state()) : null }; }
  function unsnap(z) { if (!z) return; z.v.forEach(([e, v]) => { if (e.type === 'checkbox') e.checked = v; else e.value = v; const o = e.id && document.getElementById(e.id + 'O'); if (o && e.type === 'range') o.textContent = e.value; }); z.on.forEach(([b, v]) => b.classList.toggle('on', v)); if (z.S && P.state) Object.assign(P.state(), JSON.parse(z.S)); }
  function adjust(i) { const L = P.list(), it = L[i]; if (!it) return false; if (A) keep(false); A = { i, seed: it.seed, was: JSON.parse(JSON.stringify({ o: it.o, seed: it.seed, res: { ...it.res, svg: undefined, body: undefined } })) };
    A.orig = it; A.panel = snap(); P.pin(it); const b = bar(); b.style.display = 'flex'; $('abdgAdjT').textContent = `✎ Adjusting ${P.label(it)} (seed ${it.seed}): every setting you change now changes this one only`; update(); P.grid().children[i]?.scrollIntoView({ block: 'nearest' }); return true; }
  function update() { if (!A) return; const o = P.opts(), it = { o, seed: A.seed, res: P.render(o, A.seed, 'adj' + Date.now().toString(36)) }; P.set(A.i, it); const g = P.grid(), c = g.children[A.i];
    if (c) { const t = document.createElement('div'); t.innerHTML = P.card(it, A.i); c.replaceWith(t.firstElementChild); } mark(true); if (P.after) P.after(A.i); return it; }
  function keep(asNew) { if (!A) return; const L = P.list(); if (asNew) { L.push(L[A.i]); P.set(A.i, A.orig); } end(); P.redraw(); }
  function cancel() { if (!A) return; P.set(A.i, A.orig); end(); P.redraw(); }
  function end() { const z = A && A.panel; A = null; unsnap(z); const b = $('abdgAdj'); if (b) b.style.display = 'none'; mark(false); }
  // 🖌 touch up in the one editor
  let edLoad = null; const ROOT = (() => { const s = document.currentScript && document.currentScript.src; return s ? s.replace(/shared\/abdg-adjust\.js.*$/, '') : '../'; })();
  function loadEditor() { if (window.ABDG_editor) return Promise.resolve(); if (edLoad) return edLoad;
    const add = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
    return (edLoad = ['abdcraft/craft-colors.js', 'abdcraft/abd-styles.js', 'abdcraft/abd-vector.js', 'shared/abdg-editor.js?v=20261226-e9'].reduce((p, f) => p.then(() => add(ROOT + f)), Promise.resolve())); }
  async function touch(i) { const L = P.list(), it = L[i]; if (!it) return; const svg = it.res.svg, vb = (svg.match(/viewBox="([^"]+)"/) || [0, '0 0 100 100'])[1].split(/[ ,]+/).map(Number), body = svg.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
    try { await loadEditor(); } catch (e) { alert('The editor could not be loaded here.'); return; }
    ABDG_editor.open({ name: P.label(it), kind: 'design', art: { vb, body } }, (a) => { if (!a) return; const v = a.vb || vb, b = a.body || '', meta = JSON.stringify({ engine: P.engine, v: 3, seed: it.seed, o: it.o, touched: new Date().toISOString() }).replace(/</g, '\\u003c');
      const nsvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}" width="${v[2]}mm" height="${v[3]}mm"><g id="touched">${a.css ? `<style>${a.css}</style>` : ''}${b}</g><metadata>${meta}</metadata></svg>`;
      const t = Object.assign({}, it, { touched: true, res: Object.assign({}, it.res, { svg: nsvg, body: b }) }); P.set(i, t); if (A && A.i === i) { A.orig = t; end(); } P.redraw(); }); }
  window.ABDG_adjust = { setup: (p) => { P = p; }, adjust, update, keep, cancel, touch, active: () => !!A, current: () => A && A.i };
})();

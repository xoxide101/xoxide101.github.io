/* ABDGCraft · ◧ Source: the full-page editor (Drafting / GeoCraft) working from our own art.
   · Open any picture or shape onto the canvas as a LIVE PIECE: a group that keeps its recipe (family, settings, seed, look, colours, finish).
   · 📐 Form ⇄ 🖼 Drawing: Form shows the original it comes from and every setting (zero-centred: the middle is the original), look,
     colour mode and finish; a change redraws the piece where it now stands (moved or sized). Drawing shows what was made, part by part,
     to pick and edit as paths; "Ghost of the form" lays the original over the canvas as a tracing guide.
     If the drawing was edited by hand, going back to the form keeps a hidden copy of the edited drawing first.
   · 🧪 Overlay test: an image (from this computer) under or over the art: blend mode, opacity, image filters, the art’s finish;
     "Place in the drawing" puts the result on the canvas (the image kept inside as data).
   · Other parts hand a piece over with ABDG_source.handOff(gen) (Shape maker, kept pieces, Originals): it opens here.
   Our engine (pictures, shapes, finishes) is loaded the first time the panel opens, so GeoCraft stays quick without it. */
'use strict';
(function () {
  const me = document.currentScript && document.currentScript.src, ROOT = me ? me.replace(/shared\/abdg-source\.js.*$/, '') : '../';
  const KEY = 'abdg-editor-open';
  const ENGINE = ['border_icons.js', 'border_icons2.js', 'border_icons_safety.js', 'border_icons_lineart.js', 'border_icons_lineart2.js', 'border_icons_artist.js', 'abd-data.js', 'abd-artist.js', 'abd-geo.js', 'abd-engrave.js',
    'abd-shapes-nature.js', 'abd-shapes-plants.js', 'abd-shapes-xmas.js', 'abd-shapes-sweets.js', 'abd-shapes-occasions.js', 'abd-shapes-paws.js', 'abd-shapes-compass.js', 'abd-shapes-dividers.js',
    'abd-shapes-fills.js', 'abd-shapes-office.js', 'abd-shapes-harvest.js', 'abd-objkit.js', 'abd-shapes-turned.js', 'abd-shapes-orbs.js', 'abd-shapes-gems.js', 'abd-shapes-wings.js', 'abd-shapes-sea.js',
    'abd-shapes-bakery.js', 'abd-shapes-party.js', 'abd-shapes-festive.js', 'abd-shapes-sketch.js', 'abd-shapes-buildings.js', 'abd-shapes-space.js', 'paintings/index.js', 'abd-shapes-painting.js', 'abd-shapes-leaves.js', 'abd-shapes-geometry.js', 'abd-presets.js', 'abd-picvary.js'];
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); for (const n in a) { const v = a[n]; if (v == null || v === false) continue; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v); } e.append(...k.filter((c) => c != null)); return e; };
  const r2 = (v) => Math.round(v * 100) / 100;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const W = () => window.ABD_vector && ABD_vector.state;

  // ---------------------------------------------------------------- our engine, on demand
  let engine = null;
  function loadEngine(say) {
    if (window.ABD_geo && window.ABD_picvary) return Promise.resolve();
    if (engine) return engine;
    engine = (async () => { let n = 0;
      for (const f of ENGINE) { n++; if (say) say(`Loading the art engine… ${n} of ${ENGINE.length}`);
        await new Promise((ok) => { const s = document.createElement('script'); s.src = ROOT + 'abdcraft/' + f; s.onload = ok; s.onerror = () => { console.warn('ABDG source: missing ' + f); ok(); }; document.head.append(s); }); }
      if (say) say(''); })();
    return engine;
  }

  // ---------------------------------------------------------------- recipes and drawings
  const spec = (fam, key) => ABD_geo.settingsOf('deco', fam).find((s) => s[0] === key);
  const vFor = (fam, key, real) => { const s = spec(fam, key); if (!s) return 0; for (let k = 0; k <= 100; k++) for (const v of k ? [k, -k] : [0]) if (Math.abs(ABD_geo.valOf(s, v) - real) < 1e-6) return v; return 0; };   // nearest to 0 that gives exactly that value
  const isPicFam = (fam) => !!(ABD_geo.shapes[fam] || {}).pic;
  function labelOf(fam) { const sp = ABD_geo.shapes[fam] || {}; return sp.l || fam; }
  // a fresh recipe: the original (pictures in their own colours, shapes at their normal settings), randomness 0, seed 1
  // pictures: the seed still picks a variant in "own colours", so take the seed whose drawing keeps closest to the master's colours
  function nearestSeed(fam, v) { const sp = ABD_geo.shapes[fam] || {}; if (!sp.pic || typeof ICONS === 'undefined' || !ICONS[sp.pic]) return;
    const hex = (t) => new Set((t.match(/#[0-9a-f]{6}/gi) || []).map((c) => c.toLowerCase())), O = hex(ICONS[sp.pic][1]); let best = null;
    for (const sd of [-100, -90, -80, -70, 100, 90, 80, 70]) { let n = 1e9; try { n = [...hex(ABD_geo.make({ kind: 'deco', fam, v: { ...v, seed: sd }, seed: 1, look: 'flat', mode: 'colour', trace: [] }).body)].filter((c) => !O.has(c)).length; } catch (e) { /* skip */ }
      if (!best || n < best[1]) best = [sd, n]; if (n <= 1) break; }
    if (best) v.seed = best[0]; }
  function fresh(fam) { const v = { wild: -100 }; if (isPicFam(fam)) { v.scheme = vFor(fam, 'scheme', 1); nearestSeed(fam, v); } return { kind: 'deco', fam, v, seed: 1, look: isPicFam(fam) ? 'flat' : 'shaded', mode: 'colour', fx: null }; }
  function art(rec) { const g = { kind: 'deco', fam: rec.fam, v: { ...(rec.v || {}) }, seed: rec.seed || 1, look: rec.look || 'shaded', mode: rec.mode || 'colour', ink: rec.ink || '#1d2330', trace: [] }; if (rec.fx && rec.fx.art && rec.fx.art !== 'none') g.fx = { ...rec.fx }; return ABD_geo.make(g); }
  function original(rec) { const sp = ABD_geo.shapes[rec.fam] || {};
    if (sp.pic && typeof ICONS !== 'undefined' && ICONS[sp.pic]) return { vb: [0, 0, 24, 24], body: ICONS[sp.pic][1], css: '' };
    return art(fresh(rec.fam)); }
  const svgText = (a, w) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${[].concat(a.vb).join(' ')}"${w ? ` width="${w}" height="${w}"` : ''}>${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
  const dataUrl = (a) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText(a));
  // the frame F = [x, y, w, h] on the canvas where the piece's drawing area sits
  const wrapT = (a, F) => { const vb = [].concat(a.vb).map(Number), s = Math.min(F[2] / vb[2], F[3] / vb[3]); return `translate(${r2(F[0] + (F[2] - vb[2] * s) / 2)} ${r2(F[1] + (F[3] - vb[3] * s) / 2)}) scale(${r2(s * 1e4) / 1e4}) translate(${-vb[0]} ${-vb[1]})`; };
  const wrap = (a, F) => `<g transform="${wrapT(a, F)}">${a.body}</g>`;
  // for the editor: its reader bakes every transform into the points, so a gradient or pattern drawn in an element's own units
  // (userSpaceOnUse) is copied per element with that element's measured transform built in; box-relative ones follow by themselves
  let bakeN = 0;
  function wrapEdit(a, F) {
    const NS = 'http://www.w3.org/2000/svg', VB = W().VB, host = document.createElementNS(NS, 'svg');
    host.setAttribute('viewBox', VB.join(' ')); host.setAttribute('width', 800); host.setAttribute('height', 800);
    host.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none';
    host.innerHTML = (a.css ? `<style>${a.css}</style>` : '') + `<g transform="${wrapT(a, F)}">${a.body}</g>`; document.body.append(host);
    try {
      const inv = host.getScreenCTM().inverse(), made = new Map();
      host.querySelectorAll('[fill^="url("],[stroke^="url("]').forEach((el) => ['fill', 'stroke'].forEach((at) => {
        const m = (el.getAttribute(at) || '').match(/^url\(\s*#([^)\s]+)\s*\)/); if (!m) return;
        const gr = host.querySelector('#' + CSS.escape(m[1])); if (!gr || !/Gradient$|^pattern$/.test(gr.localName)) return;
        if (gr.getAttribute(gr.localName === 'pattern' ? 'patternUnits' : 'gradientUnits') !== 'userSpaceOnUse') return;
        const c = el.getScreenCTM(); if (!c) return; const M = inv.multiply(c), key = m[1] + '|' + [M.a, M.b, M.c, M.d, M.e, M.f].map((v) => v.toFixed(4)).join(',');
        let id = made.get(key);
        if (!id) { const cl = gr.cloneNode(true), tk = gr.localName === 'pattern' ? 'patternTransform' : 'gradientTransform';
          id = `${m[1]}_e${(bakeN++).toString(36)}`; cl.id = id; cl.setAttribute(tk, `matrix(${[M.a, M.b, M.c, M.d, M.e, M.f].map((v) => +v.toFixed(5)).join(' ')}) ${gr.getAttribute(tk) || ''}`.trim());
          gr.parentNode.insertBefore(cl, gr.nextSibling); made.set(key, id); }
        el.setAttribute(at, `url(#${id})`); }));
      return host.innerHTML.replace(/^<style>[\s\S]*?<\/style>/, '');
    } finally { host.remove(); }
  }

  // bounding box of a group's paths (anchor points)
  function bbox(items) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const walk = (L) => L.forEach((it) => { if (it.t === 'path') it.sub.forEach((sp) => sp.s.forEach((n) => { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y); })); else if (it.t === 'g') walk(it.kids); });
    walk(items); return x1 > x0 ? [x0, y0, x1 - x0, y1 - y0] : null; }
  // the drawing's shape with moving and sizing taken out: changes only when points were edited by hand
  function shapeSig(items) { const b = bbox(items); if (!b) return ''; const p = [];
    const walk = (L) => L.forEach((it) => { if (it.t === 'path') it.sub.forEach((sp) => sp.s.forEach((n) => p.push(Math.round((n.x - b[0]) / b[2] * 400), Math.round((n.y - b[1]) / b[3] * 400)))); else if (it.t === 'g') walk(it.kids); });
    walk(items); return hash(p.join(',')); }

  // ---------------------------------------------------------------- live pieces in the editor's document
  const pieces = () => { const w = W(); return w ? w.doc.items.filter((it) => it.t === 'g' && it.abdg) : []; };
  // edit = true: soft-shadow filters are lifted off the groups so every shape inside comes in as an editable path (clips and masks stay whole)
  function build(rec, F, edit) { const a = art(rec), body = edit ? a.body.replace(/\sfilter="[^"]*"/g, '') : a.body, got = ABD_vector.readArt({ vb: W().VB, css: a.css || '', body: wrapEdit({ ...a, body }, F) });
    return { kids: got.items, defs: got.defs || '' }; }
  function place(rec, label) {
    const w = W(); if (!w) return null; const VB = w.VB, side = Math.min(VB[2], VB[3]) * 0.5, F = [VB[0] + (VB[2] - side) / 2, VB[1] + (VB[3] - side) / 2, side, side];
    const b = build(rec, F), d = w.doc; w.api.push();
    const g = { t: 'g', kids: b.kids, name: '◧ ' + (label || labelOf(rec.fam)), abdg: { rec, F, gb: null, sig: shapeSig(b.kids), id: 'p' + Date.now().toString(36) } };
    d.items.push(g); d.defs = (d.defs || '') + b.defs; w.doc = d; g.abdg.gb = boxOf(g) || F.slice(); return g;
  }
  // redraw a piece from its recipe where it stands now (moved / sized since it was made)
  function regen(g, keepEdited) {
    const w = W(), A = g.abdg, cb = boxOf(g) || A.gb, gb = A.gb || cb, d = w.doc;
    const sx = cb[2] / gb[2], sy = cb[3] / gb[3], F = [cb[0] + (A.F[0] - gb[0]) * sx, cb[1] + (A.F[1] - gb[1]) * sy, A.F[2] * sx, A.F[3] * sy];
    w.api.push();
    if (keepEdited) { const copy = JSON.parse(JSON.stringify(g)); delete copy.abdg; copy.name = g.name.replace(/^◧ /, '') + ' (hand-edited copy)'; copy.hide = true; d.items.splice(d.items.indexOf(g), 0, copy); }
    const b = build(A.rec, F, A.edit); g.kids = b.kids; A.F = F; A.sig = shapeSig(b.kids); d.defs = (d.defs || '') + b.defs; w.doc = d; A.gb = boxOf(g) || F.slice();
  }
  function boxOf(g) { const w = W(), i = w.doc.items.indexOf(g), el = i < 0 ? null : w.sv.querySelector(`#vdoc > [data-i="${i}"]`);
    if (el) { try { const b = el.getBBox(); if (b.width > 0) return [b.x, b.y, b.width, b.height]; } catch (e) { /* not drawn */ } } return bbox(g.kids); }
  function curFrame(g) { const A = g.abdg, cb = boxOf(g) || A.gb, gb = A.gb || cb, sx = cb[2] / gb[2], sy = cb[3] / gb[3]; return [cb[0] + (A.F[0] - gb[0]) * sx, cb[1] + (A.F[1] - gb[1]) * sy, A.F[2] * sx, A.F[3] * sy]; }
  const edited = (g) => g.abdg.sig && shapeSig(g.kids) !== g.abdg.sig;

  // ---------------------------------------------------------------- the panel
  let P = null, cur = null, view = 'form';
  const S = { q: '', img: null, imgName: '', order: 'over', blend: 'multiply', op: 100, imf: 'none', br: 0, ct: 0, sa: 0 };
  const css = `.abdg-src{position:fixed;right:44px;top:178px;width:350px;max-height:calc(100vh - 220px);z-index:640;background:#fff;color:#1d2330;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 34px rgba(0,0,0,.25);display:flex;flex-direction:column;font:12px system-ui}
.abdg-src header{display:flex;align-items:center;gap:6px;padding:7px 9px;background:#0f766e;color:#fff;border-radius:9px 9px 0 0;cursor:move;user-select:none}.abdg-src header b{font-size:13px;flex:1}
.abdg-src .tg{display:flex;gap:0;border:1px solid #99f6e4;border-radius:6px;overflow:hidden}.abdg-src .tg button{border:0;background:transparent;color:#ccfbf1;padding:3px 8px;cursor:pointer;font:12px system-ui}.abdg-src .tg button.on{background:#fff;color:#0f766e;font-weight:600}
.abdg-src .x{border:0;background:transparent;color:#fff;font-size:15px;cursor:pointer}.abdg-src .bd{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:7px}
.abdg-src h4{margin:4px 0 0;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#0f766e}.abdg-src .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.abdg-src button.b{height:24px;padding:0 8px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;font:12px system-ui;color:#1d2330}.abdg-src button.b:hover{background:#f0fdfa;border-color:#5eead4}.abdg-src button.b.pri{background:#0f766e;color:#fff;border-color:#0f766e}
.abdg-src .res{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-height:190px;overflow:auto}.abdg-src .res button{border:1px solid #e2e8f0;border-radius:5px;background:#fff;padding:2px;cursor:pointer;font:10px system-ui;overflow:hidden}.abdg-src .res img{width:100%;aspect-ratio:1;object-fit:contain;display:block}
.abdg-src .pv{display:grid;grid-template-columns:1fr 1fr;gap:6px}.abdg-src figure{margin:0;border:1px solid #e2e8f0;border-radius:6px;padding:4px;text-align:center;background:repeating-conic-gradient(#f1f5f9 0 25%,#fff 0 50%) 0 0/14px 14px}.abdg-src figure img{width:100%;aspect-ratio:1;object-fit:contain}.abdg-src figcaption{font-size:10px;color:#475569}
.abdg-src .sl{display:grid;grid-template-columns:96px 1fr 48px;gap:5px;align-items:center}.abdg-src .sl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.abdg-src .sl input[type=number]{width:46px}.abdg-src select{max-width:100%}
.abdg-src .stage{position:relative;width:100%;aspect-ratio:1;isolation:isolate;border:1px solid #e2e8f0;border-radius:6px;background:repeating-conic-gradient(#f1f5f9 0 25%,#fff 0 50%) 0 0/14px 14px;overflow:hidden}.abdg-src .stage img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.abdg-src .note{color:#64748b;font-size:11px}.abdg-src .warn{color:#b45309;font-size:11px}`;
  function ensureCss() { if (!document.getElementById('abdg-src-css')) document.head.append(E('style', { id: 'abdg-src-css' }, css)); }
  function drag(h, box) { h.onpointerdown = (e) => { if (e.target.closest('button,select,input')) return; const r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = (ev) => { box.style.left = Math.max(0, ev.clientX - dx) + 'px'; box.style.top = Math.max(0, ev.clientY - dy) + 'px'; box.style.right = 'auto'; }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); }; }

  async function open(rec) {
    ensureCss(); if (!P) {
      P = E('div', { class: 'abdg-src', role: 'dialog', 'aria-label': 'Source' });
      const head = E('header', {}, E('b', { title: 'Work from our own pictures and shapes: their form (recipe and settings) and the drawing made from it' }, '◧ Source'),
        E('div', { class: 'tg', role: 'tablist' }, ...[['form', '📐 Form', 'The form you work from: the original and every setting (a change redraws the piece)'], ['drawing', '🖼 Drawing', 'The drawing made from the form: its parts, to pick and edit as paths'], ['test', '🧪 Overlay', 'Test the art over or under an image: blend, opacity, filters, finish']].map(([v, l, t]) => E('button', { type: 'button', 'data-v': v, title: t, onclick: () => { view = v; render(); } }, l))),
        E('button', { class: 'x', type: 'button', title: 'Close (the pieces stay on the canvas)', onclick: () => { P.remove(); P = null; } }, '✕'));
      P.append(head, E('div', { class: 'bd' })); drag(head, P); document.body.append(P);
    }
    const bd = P.querySelector('.bd'); if (!(window.ABD_geo && window.ABD_picvary)) { bd.replaceChildren(E('div', { class: 'note' }, 'Loading the art engine…')); await loadEngine((t) => { if (t) bd.firstChild.textContent = t; }); }
    if (!window.ABD_geo) { bd.replaceChildren(E('div', { class: 'warn' }, 'The art engine could not be loaded (abdcraft/abd-geo.js). Check that the abdcraft folder is on the server next to geocraft.')); return; }
    if (rec && !rec.v) rec = { ...fresh(rec.fam), label: rec.label };
    if (rec) { const g = place(rec, rec.label); if (g) { cur = g.abdg.id; view = 'form'; } }
    render();
  }
  const current = () => pieces().find((g) => g.abdg.id === cur) || null;

  function render() {
    if (!P) return; P.querySelectorAll('.tg button').forEach((b) => b.classList.toggle('on', b.dataset.v === view));
    const bd = P.querySelector('.bd'); bd.replaceChildren(); const L = pieces(); let g = current(); if (!g && L.length) { g = L[L.length - 1]; cur = g.abdg.id; }
    // open a piece: search pictures and shapes
    bd.append(E('h4', {}, 'Open a picture or shape'));
    const res = E('div', { class: 'res' }), q = E('input', { type: 'search', placeholder: 'Search: groundhog, compass, heart…', value: S.q, style: 'width:100%', title: 'Find a picture or shape to put on the canvas as a live piece' });
    const fill = () => { S.q = q.value; res.replaceChildren(); const t = S.q.trim().toLowerCase(); if (t.length < 2) { res.append(E('div', { class: 'note', style: 'grid-column:1/-1' }, 'Type two letters or more.')); return; }
      const hits = ABD_geo.fams('deco').filter((f) => !/^painting/.test(f)).map((f) => [f, labelOf(f)]).filter(([f, l]) => (l + ' ' + f).toLowerCase().includes(t)).slice(0, 40);
      if (!hits.length) res.append(E('div', { class: 'note', style: 'grid-column:1/-1' }, 'Nothing by that name.'));
      hits.forEach(([f, l]) => { let src = ''; try { src = dataUrl(original({ fam: f })); } catch (e) { /* a shape that cannot draw alone */ }
        res.append(E('button', { type: 'button', title: `${l}: put it on the canvas as a live piece (its form stays editable)`, onclick: () => { const p = place(fresh(f), l); if (p) { cur = p.abdg.id; view = 'form'; render(); } } }, E('img', { src, alt: '' }), l.slice(0, 18))); }); };
    q.oninput = fill; bd.append(q, res); fill();
    if (L.length > 1) bd.append(E('div', { class: 'row' }, E('span', {}, 'Live piece'), E('select', { title: 'Which live piece the panel works on', onchange: (e) => { cur = e.target.value; render(); } }, ...L.map((p) => E('option', { value: p.abdg.id, selected: p === g || null }, p.name.replace(/^◧ /, ''))))));
    if (!g) { bd.append(E('div', { class: 'note' }, 'No live piece yet: pick one above. It goes in the middle of the artboard; move and size it there as you like.')); return; }
    const A = g.abdg, rec = A.rec;
    if (view === 'form') formView(bd, g, A, rec); else if (view === 'drawing') drawingView(bd, g, A, rec); else testView(bd, g, A, rec);
  }

  // ---- 📐 Form
  // every change looks the piece up by its id when it runs (undo and the canvas tools rebuild items, so held objects go stale)
  let tmr = 0;
  function live(f, full) { const p = current(); if (!p) return; f(p.abdg.rec); clearTimeout(tmr);
    tmr = setTimeout(() => { const q = current(); if (!q) return; regen(q, edited(q)); if (full) render(); else refresh(); }, 140); }
  function refresh() { const q = current(); if (!P || !q) return; let a = null; try { a = art(q.abdg.rec); } catch (e) { /* missing */ }
    const im = P.querySelector('img[data-made]'); if (im && a) im.src = dataUrl(a); const wn = P.querySelector('[data-ed]'); if (wn) wn.remove(); if (view === 'test') drawStage(); }
  const LOOKS = [['flat', 'Flat'], ['inked', 'Inked'], ['shaded', 'Shaded'], ['realistic', 'Realistic'], ['photo', 'Photo'], ['drawing', 'Drawing']];
  const setFinish = (v) => (r) => { r.fx = v === 'none' ? null : { ...(r.fx || {}), art: v, artAmt: (r.fx && r.fx.artAmt) || 50 }; };
  function formView(bd, g, A, rec) {
    let a = null; try { a = art(rec); } catch (e) { /* drawn below as missing */ }
    bd.append(E('div', { class: 'pv' }, E('figure', { title: 'The original: the master drawing (pictures) or the shape at its normal settings' }, E('img', { src: dataUrl(original(rec)), alt: '' }), E('figcaption', {}, 'Original form')),
      E('figure', { title: 'What your settings make now (this is what is on the canvas)' }, E('img', { src: a ? dataUrl(a) : '', alt: '', 'data-made': 1 }), E('figcaption', {}, 'Made from your settings'))));
    if (edited(g)) bd.append(E('div', { class: 'warn', 'data-ed': 1 }, '✎ This piece was edited by hand on the canvas. A change here redraws it from the form; your edited drawing is kept first as a hidden copy just below it.'));
    const sel = (l, t, val, opts, on) => E('label', { class: 'row', title: t }, E('span', { style: 'width:96px' }, l), E('select', { onchange: (e) => on(e.target.value) }, ...opts.map(([v, n]) => E('option', { value: v, selected: String(v) === String(val) || null }, n))));
    bd.append(E('h4', {}, 'Look'),
      sel('Look', 'How it is drawn', rec.look, LOOKS, (v) => live((r) => { r.look = v; })),
      sel('Colours', 'Colour mode', rec.mode, [['colour', 'Colour'], ['bw', 'Black and white'], ['grey', 'Black and white with grey'], ['one', 'One ink']], (v) => live((r) => { r.mode = v; })),
      sel('Finish', 'An art finish over it (the artist finishes work part by part)', (rec.fx && rec.fx.art) || 'none', ABD_geo.finishes().map(([v, l]) => [v, l]), (v) => live(setFinish(v), true)));
    if (rec.fx && rec.fx.art) bd.append(slider('Finish amount', 'How strong the finish is (0–100)', rec.fx.artAmt == null ? 50 : rec.fx.artAmt, 0, 100, (v) => live((r) => { if (r.fx) r.fx.artAmt = v; }), 50));
    bd.append(E('h4', {}, 'Settings (0 = the original)'));
    ABD_geo.settingsOf('deco', rec.fam).forEach((s) => { const [k, l, mn, nm, mx, tip] = s, v = rec.v[k] == null ? 0 : rec.v[k];
      bd.append(slider(l, `${tip || l} (min ${mn}, normal ${nm}, max ${mx}); 0 = normal, double-click: back to 0`, v, -100, 100, (nv) => live((r) => { r.v[k] = nv; }), 0, (x) => r2(ABD_geo.valOf(s, x)))); });
    bd.append(E('div', { class: 'row' },
      E('button', { class: 'b', type: 'button', title: 'Every setting back to the original form', onclick: () => live((r) => { Object.assign(r, fresh(r.fam)); }, true) }, '↺ Original')));
  }
  function slider(l, t, v, mn, mx, on, zero, real) { const n = E('input', { type: 'number', min: mn, max: mx, value: v }), r = E('input', { type: 'range', min: mn, max: mx, value: v, title: t }), q = E('span', {}, l);
    const say = (x) => { if (real) q.title = q.textContent = `${l} (${real(x)})`; }; say(v);
    const go = (x) => { say(x); on(x); };
    r.oninput = () => { n.value = r.value; go(+r.value); }; n.onchange = () => { const x = Math.max(mn, Math.min(mx, +n.value || 0)); n.value = r.value = x; go(x); }; r.ondblclick = () => { r.value = n.value = zero; go(zero); };
    return E('label', { class: 'sl', title: t }, q, r, n); }

  // ---- 🖼 Drawing
  function drawingView(bd, g, A, rec) {
    const w = W(), parts = [];
    const walk = (L, depth) => L.forEach((it) => { parts.push([it, depth]); if (it.t === 'g' && depth < 1) walk(it.kids, depth + 1); }); walk(g.kids, 0);
    bd.append(E('div', { class: 'note' }, `${labelOf(rec.fam)} · ${parts.length} parts · ${edited(g) ? 'edited by hand' : 'as made from the form'}`));
    const whole = parts.filter(([it]) => it.t === 'raw').length;
    bd.append(E('div', { class: 'row', title: 'How the parts come onto the canvas' },
      E('label', { title: 'Every shape is a path you can edit point by point; soft shadows are off while it is like this' }, E('input', { type: 'radio', name: 'abdg-parts', checked: A.edit || null, onchange: () => { const q = current(); if (q) { q.abdg.edit = true; regen(q, edited(q)); render(); } } }), ' ✎ Editable parts'),
      E('label', { title: 'Parts with soft shadows, clips or masks stay whole (they move, size and turn, but their points are not editable)' }, E('input', { type: 'radio', name: 'abdg-parts', checked: !A.edit || null, onchange: () => { const q = current(); if (q) { q.abdg.edit = false; regen(q, edited(q)); render(); } } }), ' Kept whole, with shadows')));
    if (whole) bd.append(E('div', { class: 'warn' }, `${whole} part${whole > 1 ? 's are' : ' is'} kept whole${A.edit ? ' (clips or masks)' : ' (soft shadows): pick ✎ Editable parts to edit their points'}.`));
    bd.append(E('div', { class: 'row' },
      E('button', { class: 'b pri', type: 'button', title: 'Pick the whole piece on the canvas (Selection tool)', onclick: () => pick([current()], 'v') }, 'Pick the piece'),
      E('button', { class: 'b', type: 'button', title: 'Edit its points and handles (Direct Selection, A)', onclick: () => pick([current()], 'a') }, '✎ Edit points'),
      E('button', { class: 'b', type: 'button', title: 'Lay the original form over the canvas, faint and locked, as a tracing guide (again: take it away)', onclick: () => ghost(current()) }, hasGhost(g) ? '◌ Hide ghost' : '◌ Ghost of the form'),
      E('button', { class: 'b', type: 'button', title: 'Make it plain shapes: no form any more (it can no longer be redrawn from settings)', onclick: () => { if (!confirm('Make this piece plain shapes? Its form and settings are dropped (Undo brings them back).')) return; const p = current(); if (!p) return; w.api.push(); const q = current(); delete q.abdg; q.name = q.name.replace(/^◧ /, ''); w.doc = w.doc; render(); } }, 'Detach')));
    const list = E('div', { style: 'display:flex;flex-direction:column;gap:2px;max-height:300px;overflow:auto' });
    parts.forEach(([it, dp], i) => { const col = it.fill && it.fill !== 'none' ? it.fill : it.stroke || '#999';
      list.append(E('button', { class: 'b', type: 'button', style: `justify-content:flex-start;display:flex;gap:6px;align-items:center;margin-left:${dp * 14}px;text-align:left`, title: 'Pick this part on the canvas', onclick: () => pick([it], 'v') },
        E('span', { style: `width:12px;height:12px;border-radius:3px;border:1px solid #94a3b8;background:${/^#|^rgb/.test(col) ? col : '#ddd'}` }), (it.name || (it.t === 'g' ? 'Group' : it.t === 'raw' ? 'Kept whole' : 'Path' + (it.sub ? ` · ${it.sub.reduce((n, sp) => n + sp.s.length, 0)} points` : ''))) + (it.t === 'g' ? ` (${it.kids.length})` : ''))); });
    bd.append(list, E('div', { class: 'note' }, 'Edit on the canvas with every tool. 📐 Form redraws it from the settings at any time.'));
  }
  function pick(items, tool) { const w = W(); if (tool && w.api && w.api.setTool) w.api.setTool(tool); w.sel.clear(); items.filter(Boolean).forEach((it) => w.sel.add(it)); w.VB = w.VB; }
  const hasGhost = (g) => W().doc.items.some((it) => it.abdgGhost === g.abdg.id);
  function ghost(g) { const w = W(), d = w.doc, i = d.items.findIndex((it) => it.abdgGhost === g.abdg.id); w.api.push();
    if (i >= 0) d.items.splice(i, 1);
    else { const o = original(g.abdg.rec), cb = boxOf(g) || g.abdg.gb, gb = g.abdg.gb || cb, sx = cb[2] / gb[2], sy = cb[3] / gb[3], A = g.abdg, F = [cb[0] + (A.F[0] - gb[0]) * sx, cb[1] + (A.F[1] - gb[1]) * sy, A.F[2] * sx, A.F[3] * sy];
      d.items.push({ t: 'raw', svg: `<g opacity="0.32">${o.css ? `<style>${o.css}</style>` : ''}${wrap(o, F)}</g>`, m: [1, 0, 0, 1, 0, 0], name: 'Ghost of the form (tracing guide)', lock: true, abdgGhost: g.abdg.id }); }
    w.doc = d; render(); }

  // ---- 🧪 Overlay test
  const FILTERS = [['none', 'No image filter', ''], ['gray', 'Black and white', 'grayscale(1)'], ['sepia', 'Sepia', 'sepia(.85)'], ['warm', 'Warm', 'sepia(.35) saturate(1.3) hue-rotate(-10deg)'], ['cool', 'Cool', 'saturate(1.1) hue-rotate(18deg) brightness(1.03)'],
    ['punch', 'High contrast', 'contrast(1.45) saturate(1.2)'], ['soft', 'Soft focus', 'blur(1.5px) brightness(1.05)'], ['faded', 'Faded', 'contrast(.75) brightness(1.12) saturate(.7)'], ['invert', 'Negative', 'invert(1)']];
  const imgFilter = () => { const f = (FILTERS.find((x) => x[0] === S.imf) || FILTERS[0])[2]; return `${f} brightness(${r2(1 + S.br / 100)}) contrast(${r2(1 + S.ct / 100)}) saturate(${r2(1 + S.sa / 100)})`.trim(); };
  let stageEl = null;
  function drawStage() { const g = current(); if (!stageEl || !g) return; let a = null; try { a = art(g.abdg.rec); } catch (e) { /* missing */ }
    const imI = S.img ? E('img', { src: S.img, alt: '', style: `filter:${imgFilter()}` }) : null, arI = a ? E('img', { src: dataUrl(a), alt: '' }) : null, top = S.order === 'over' ? arI : imI;
    if (top) top.style.cssText += `;mix-blend-mode:${S.blend};opacity:${S.op / 100}`;
    stageEl.replaceChildren(...(S.order === 'over' ? [imI, arI] : [arI, imI]).filter(Boolean)); const pb = P && P.querySelector('[data-place]'); if (pb) pb.disabled = !(S.img && a); }
  function testView(bd, g, A, rec) {
    stageEl = E('div', { class: 'stage', title: 'The test: your image and the art, as they will look together' });
    const file = E('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { S.img = r.result; S.imgName = f.name; render(); }; r.readAsDataURL(f); } });
    bd.append(stageEl, file, E('div', { class: 'row' }, E('button', { class: 'b pri', type: 'button', title: 'An image from this computer to test the art on (it stays in this page until you place it)', onclick: () => file.click() }, S.img ? '🖼 Another image…' : '🖼 Pick an image…'),
      E('button', { class: 'b', type: 'button', title: 'A plain test picture (sky, ground and sun) when you have no image at hand', onclick: () => { S.img = testPic(); S.imgName = 'test picture'; render(); } }, 'Test picture'),
      E('span', { class: 'note' }, S.imgName || 'no image yet')));
    const sel = (l, t, val, opts, on) => E('label', { class: 'row', title: t }, E('span', { style: 'width:96px' }, l), E('select', { onchange: (e) => on(e.target.value) }, ...opts.map(([v, n]) => E('option', { value: v, selected: v === val || null }, n))));
    const st = (f) => (v) => { f(v); drawStage(); };
    bd.append(E('h4', {}, 'Together'),
      sel('Order', 'Which is on top', S.order, [['over', 'Art over the image'], ['under', 'Image over the art']], st((v) => { S.order = v; })),
      sel('Blend', 'How the top one mixes with the one below', S.blend, ['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'hard-light', 'color-burn', 'color-dodge', 'darken', 'lighten', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'].map((b) => [b, b[0].toUpperCase() + b.slice(1).replace('-', ' ')]), st((v) => { S.blend = v; })),
      slider('Opacity', 'How strong the top one is (%)', S.op, 0, 100, st((v) => { S.op = v; }), 100),
      E('h4', {}, 'The image'),
      sel('Filter', 'A filter on the image', S.imf, FILTERS.map(([v, l]) => [v, l]), st((v) => { S.imf = v; })),
      slider('Brightness', '0 = as it is', S.br, -100, 100, st((v) => { S.br = v; }), 0), slider('Contrast', '0 = as it is', S.ct, -100, 100, st((v) => { S.ct = v; }), 0), slider('Saturation', '0 = as it is', S.sa, -100, 100, st((v) => { S.sa = v; }), 0),
      E('h4', {}, 'The art'),
      sel('Finish', 'The art’s finish (the same as in Form)', (rec.fx && rec.fx.art) || 'none', ABD_geo.finishes().map(([v, l]) => [v, l]), (v) => live(setFinish(v))),
      sel('Look', 'How the art is drawn', rec.look, LOOKS, (v) => live((r) => { r.look = v; })),
      E('div', { class: 'row' }, E('button', { class: 'b pri', type: 'button', 'data-place': 1, title: 'Put this test on the canvas as one object (image and art together, in this order and blend), over the live piece’s place', onclick: () => { const q = current(); if (q && S.img) placeTest(q, art(q.abdg.rec)); } }, '⤓ Place in the drawing')));
    drawStage();
  }
  function placeTest(g, a) { const w = W(), d = w.doc, F = curFrame(g); w.api.push();
    const img = `<image href="${S.img}" x="${r2(F[0])}" y="${r2(F[1])}" width="${r2(F[2])}" height="${r2(F[3])}" preserveAspectRatio="xMidYMid meet" style="filter:${imgFilter()}"/>`;
    const ar = `<g>${a.css ? `<style>${a.css}</style>` : ''}${wrap(a, F)}</g>`, top = (s) => `<g style="mix-blend-mode:${S.blend}" opacity="${S.op / 100}">${s}</g>`;
    d.items.push({ t: 'raw', svg: `<g style="isolation:isolate">${S.order === 'over' ? img + top(ar) : ar + top(img)}</g>`, m: [1, 0, 0, 1, 0, 0], name: `Overlay test: ${S.imgName} + ${labelOf(g.abdg.rec.fam)}` });
    w.doc = d; }
  function testPic() { const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4f2"/><stop offset=".62" stop-color="#e9f5fb"/><stop offset=".62" stop-color="#7cae4e"/><stop offset="1" stop-color="#4c7a2c"/></linearGradient></defs><rect width="400" height="400" fill="url(#k)"/><circle cx="300" cy="90" r="42" fill="#ffd24a"/><path d="M0 250Q100 200 200 245T400 235V250H0z" fill="#5d8f3a"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }

  // ---------------------------------------------------------------- the button and hand-over
  function addButton() { const bar = document.getElementById('gc-menubar'); if (!bar || document.getElementById('abdg-src-btn')) return;
    const b = E('button', { type: 'button', class: 'gc-btn sm', id: 'abdg-src-btn', title: '◧ Source: work from our pictures and shapes: the form (recipe, settings) ⇄ the drawing made from it, and an overlay test on images', style: 'height:21px;padding:0 8px;margin-left:6px;background:#0f766e;color:#fff;border-color:#0f766e', onclick: () => (P ? (P.remove(), (P = null)) : open()) }, '◧ Source');
    const undo = document.getElementById('gc-top-undo'); if (undo) undo.before(b); else bar.append(b); }
  function handOff(gen) { try { localStorage.setItem(KEY, JSON.stringify(gen)); } catch (e) { /* quota */ } window.open(new URL('geocraft/index.html#abdg-open', ROOT).href, '_blank'); }
  function boot() { addButton(); if (!/abdg-open/.test(location.hash)) return; let gen = null; try { gen = JSON.parse(localStorage.getItem(KEY) || 'null'); localStorage.removeItem(KEY); } catch (e) { /* none */ }
    if (!gen || !gen.fam) return; let n = 0; const go = () => { if (W()) { open({ kind: 'deco', fam: gen.fam, v: { ...(gen.v || {}) }, seed: (gen.v && gen.v.seed) || gen.seed || 1, look: gen.look || 'shaded', mode: gen.mode || 'colour', fx: gen.fx || null, label: gen.label }); history.replaceState(null, '', location.pathname); } else if (n++ < 80) setTimeout(go, 150); }; go(); }
  // paintings load their shapes when first used: redraw the pieces that were waiting (and the panel's previews)
  addEventListener('abd-data-loaded', () => { if (!W()) return; let n = 0;
    pieces().forEach((p) => { if (/^painting/.test(p.abdg.rec.fam) && /loading/i.test(JSON.stringify(p.kids).slice(0, 20000))) { regen(p, false); n++; } }); if (n || P) render(); });
  // a live piece's parts as editable paths (soft shadows off) or kept whole (soft shadows on): from the Layers dialog too
  function editable(g, on) { if (!g || !g.abdg) return; g.abdg.edit = !!on; regen(g, edited(g)); render(); }
  // any picture (kept piece, art library, clip art) into the middle of the canvas as editable layers (one group, picked)
  function addArt(a, label) { const w = W(); if (!w || !a || !a.body) return null; const VB = w.VB, side = Math.min(VB[2], VB[3]) * 0.5, F = [VB[0] + (VB[2] - side) / 2, VB[1] + (VB[3] - side) / 2, side, side];
    const got = ABD_vector.readArt({ vb: VB, css: a.css || '', body: wrapEdit({ vb: a.vb, body: a.body, css: a.css || '' }, F) }), d = w.doc; w.api.push();
    const g = { t: 'g', kids: got.items, name: '🖼 ' + (label || 'Picture') }; d.items.push(g); d.defs = (d.defs || '') + (got.defs || ''); w.doc = d; try { w.api.pick([g]); } catch (e) { /* none */ } return g; }
  window.ABDG_source = { open, handOff, loadEngine, pieces, regen, place, fresh, editable, addArt, labelOf };
  if (/geocraft\//.test(location.pathname)) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0); }
})();

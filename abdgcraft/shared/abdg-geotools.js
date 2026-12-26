/* ABDGCraft: GeoCraft’s drawing tools inside the shared art editor (abd-vector.js), for every part that opens it.
   The editor has a 🧰 Tools dock; each entry of window.ABD_vectorAddons gets a tab there. This file adds:
   · 🖌 Brushes   GeoCraft’s natural-media strokes (sumi-e, calligraphy, copperplate, sable, dry bristle, charcoal, chalk,
                  reed pen, watercolour, palette knife, dip pen, pencil…): draw by hand or turn picked lines into brush strokes
   · ✳ Stamps     GeoCraft’s drafting stencils: stamp them, along picked lines, inside shapes, as Spirograph tracks or gears
   · ❋ Fractal    an object grown on another, generation after generation
   · ◐ Symmetry   mirror what you draw (2–12 ways)
   · ⧉ Compose    send picked art to Compose as a layer, or bring the Compose design in as editable shapes
   GeoCraft’s own modules are used as they are (geocraft/js/…), loaded the first time the dock opens; a small stand-in for
   GeoCraft’s host object (toast, renderLab, openLabTab) points them at the dock. Everything they make is vector, with its recipe. */
'use strict';
(function () {
  const me = document.currentScript && document.currentScript.src, ROOT = me ? me.replace(/shared\/abdg-geotools\.js.*$/, '') : '../';
  const GEO = ROOT + 'geocraft/js/';
  if (!document.querySelector('link[data-abdg-gt]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'shared/abdg-geotools.css'; l.dataset.abdgGt = '1'; document.head.append(l); }

  // ---- load GeoCraft’s modules once, in order
  const LOADED = {};
  const HAS = { 'perfect-freehand.js': 'PerfectFreehand', 'geom-recipe.js': 'GeoRecipe', 'geom-symmetry.js': 'GeoSymmetry', 'geom-brush.js': 'GeoBrush', 'geom-stencils.js': 'GeoStencils', 'geom-fractal.js': 'GeoFractal', 'geom-tools.js': 'GeomVirtualTools', 'abdg-compose.js': 'ABDG_compose' };
  const load = (src) => { const g = HAS[src.split('/').pop()]; if (g && window[g]) return (LOADED[src] = Promise.resolve()); return LOADED[src] || (LOADED[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('missing ' + src.replace(ROOT, ''))); document.head.append(s); })); };
  const chain = (list) => list.reduce((p, f) => p.then(() => load(f.startsWith('http') || f.startsWith('/') || f.startsWith('.') ? f : GEO + f)), Promise.resolve());
  const NEEDS = {
    brush: ['vendor/perfect-freehand.js', 'geom-recipe.js', 'geom-symmetry.js', 'geom-brush.js'],
    stamps: ['geom-recipe.js', 'geom-stencils.js'],
    fractal: ['geom-recipe.js', 'geom-stencils.js', 'geom-fractal.js'],
    symmetry: ['geom-recipe.js', 'geom-symmetry.js'],
    drafting: ['geom-tools.js'],
  };

  // ---- a stand-in for GeoCraft’s host (only where GeoCraft itself is not the page)
  const W = () => window.ABD_vector && ABD_vector.state;
  const TABMAP = { strokes: 'brush', brush: 'brush', stencils: 'stamps', fractal: 'fractal', symmetry: 'symmetry' };
  if (!window.GeoCraft) window.GeoCraft = {
    abdgShim: true,
    toast: (t) => { const w = W(); if (w && w.api.say) w.api.say(String(t)); },
    renderLab: () => { const w = W(); if (w && w.api.redock) w.api.redock(); },
    openLabTab: (k) => { const w = W(); if (w && w.api.dock) w.api.dock(TABMAP[k] || k); },
    renderRibbon: () => {},
    isRatioLocked: () => false,
  };

  // ---- a tab: load what it needs, then draw GeoCraft’s panel inside a scoped box
  function geoTab(id, label, tip, draw) {
    return { id, label, tip, render(body) {
      body.classList.add('abdg-gt'); const box = document.createElement('div'); box.className = 'abdg-gt'; body.append(box);
      if (!NEEDS[id].every((f) => LOADED[GEO + f])) box.textContent = 'Loading…';
      chain(NEEDS[id]).then(() => { box.textContent = ''; draw(box); }).catch((e) => { box.textContent = '⚠ ' + e.message + ': the GeoCraft tools are not on this server (geocraft/js).'; });
    } };
  }
  const note = (box, html) => { const d = document.createElement('div'); d.style.cssText = 'font-size:11.5px;color:#4a5266;margin:0 0 8px;line-height:1.4'; d.innerHTML = html; box.append(d); };

  const TABS = [
    geoTab('brush', '🖌 Brushes', 'Natural-media brush strokes (GeoCraft): draw by hand, or turn the picked lines into brush strokes', (box) => {
      note(box, 'Pick a brush, then <b>draw on the art</b> (Draw) or pick lines and <b>apply</b>. Slow = swell, fast = taper. Strokes are vector shapes with their recipe.');
      GeoBrush.renderTab(box); }),
    geoTab('stamps', '✳ Stamps', 'Drafting stencils (GeoCraft): stamp them, along picked lines, inside shapes, or use them as Spirograph tracks and gears', (box) => {
      note(box, 'Pick a stencil, then stamp it, or pick a line and stamp <b>along</b> it. Picked art can be saved as a stencil of its own.');
      GeoStencils.renderTab(box); }),
    geoTab('fractal', '❋ Fractal', 'Grow an object on another, generation after generation (GeoCraft)', (box) => {
      note(box, 'Pick the follower (or a stencil), pick the host shape, and grow. Each generation is smaller and can turn.');
      GeoFractal.renderTab(box); }),
    geoTab('symmetry', '◐ Symmetry', 'Mirror and repeat round the centre of the art: left–right, top–bottom, 4 ways, or a 6, 8 or 12-way kaleidoscope', (box) => {
      const S = GeoSymmetry.state, w = W(), centre = () => { const V = w.VB; S.cx = V[0] + V[2] / 2; S.cy = V[1] + V[3] / 2; }; centre();
      note(box, 'Pick objects and <b>mirror</b> them, or turn on <b>Live</b> so everything new is mirrored as you draw. The centre is the middle of the art.');
      const sel = document.createElement('select'); sel.title = 'How to mirror'; [['h', 'Left ⇄ right'], ['v', 'Top ⇅ bottom'], ['quad', '4 ways (both)'], ['k6', 'Kaleidoscope 6'], ['k8', 'Kaleidoscope 8'], ['k12', 'Kaleidoscope 12']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); });
      sel.value = S.mode; sel.onchange = () => { S.mode = sel.value; };
      const alt = document.createElement('input'); alt.type = 'checkbox'; alt.checked = !!S.reflectAlt; alt.title = 'Kaleidoscope: every other slice mirrored (like a real kaleidoscope); off = only turned'; alt.onchange = () => { S.reflectAlt = alt.checked; };
      const live = document.createElement('input'); live.type = 'checkbox'; live.checked = !!(S.active && S.autoMirror); live.title = 'Live: everything you draw from now on is mirrored at once'; live.onchange = () => { centre(); S.autoMirror = live.checked; GeoSymmetry.setActive(live.checked); };
      const row = (...k) => { const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:6px;align-items:center;margin:4px 0'; d.append(...k); return d; };
      const lab = (t, tip) => { const l = document.createElement('span'); l.textContent = t; l.title = tip; return l; };
      box.append(row(lab('Mirror', 'How to mirror'), sel), row(alt, lab('Mirror every other slice', alt.title)), row(live, lab('Live while drawing', live.title)));
      const mb = btn('◐ Mirror the picked ones now', 'Copies the picked objects round the centre of the art', () => { if (!w.sel.size) { w.api.say('Pick something first'); return; } centre(); try { GeoSymmetry.mirrorItems([...w.sel]); w.api.draw(); w.api.say('✓ Mirrored'); } catch (e) { w.api.say('Mirror: ' + e.message); } });
      mb.style.marginTop = '6px'; box.append(mb); }),
    geoTab('drafting', '📐 Drafting', 'Drafting instruments on the art: compass, protractor, ruler, set square, offset anchors; and how to move points and handles', (box) => draftingTab(box)),
    { id: 'compose', label: '⧉ Compose', tip: 'Send the picked art to Compose as a layer, or bring the Compose design in as editable shapes', render(body) { composeTab(body); } },
  ];

  // ---- Drafting: GeoCraft’s instruments, sized to this art, plus a short how-to for each and for points
  const DRAFT = [
    ['compass', '⌖ Compass', 'Circles and arcs round a centre',
      'A <b>compass</b> keeps one distance. Drag the <b>pin</b> (centre) to where the circle goes round, drag the <b>pencil leg</b> to set the radius and where the arc starts, drag the <b>sweep</b> dot to set how far it goes. Then <b>✓ Draw arc</b> or <b>✓ Full circle</b> in the bar below. Use it for: circles of the same size, arcs that meet at the same distance (copying a length), rings, petals (arcs from several centres).'],
    ['protractor', '⌒ Protractor', 'Angles: rays at exact degrees, turning and fanning copies round a pivot',
      'A <b>protractor</b> measures <b>angles</b>, not distances. Drag its middle to move the pivot, drag the round handle to turn it (Shift = steps of 15°). Click on the scale to draw a <b>ray</b> at that angle. With something picked: <b>↻ Rotate</b> turns it round the pivot by Step°, <b>+ Copy step</b> adds one turned copy, <b>◎ Sweep fan</b> makes Copies of it all the way round (a wheel, a flower, a clock face).'],
    ['ruler', '📏 Ruler', 'Straight lines along an edge',
      'A <b>ruler</b> gives straight lines and lengths. Drag it to move, drag its end to turn it (Shift = 15° steps), drag along its edge to draw a line, or <b>Trace full edge</b>.'],
    ['setsquare', '⊿ Set square', '30°/60°/90° or 45° triangle: trace its edges',
      'A <b>set square</b> gives the fixed drafting angles (90°, 60°, 45°, 30°). Move and turn it, then click one of its green edges to trace that edge.'],
    ['anchors', '⊞ Offset anchors', 'A ring of evenly spaced anchors round a shape, pushed in or out (a border offset), with or without teeth',
      '<b>Offset anchors</b> put evenly spaced points round a square, circle, triangle, oval or the picked shape, moved out (+) or in (−) by the offset. Bake it as a plain offset outline or as a toothed track (for a Spirograph).'],
  ];
  function fitDrafting() { const T = GeomVirtualTools.state, w = W(), V = w.VB, key = V.join(','); if (T.__abdgFit === key) return; const prev = T.__abdgV || [0, 0, 1600, 1600];
    const k = V[2] / prev[2], X = (x) => V[0] + (x - prev[0]) * k, Y = (y) => V[1] + (y - prev[1]) * k, L = (v) => v * k;
    const P = { protractor: { cx: X, cy: Y, r: L, rayLen: L }, compass: { cx: X, cy: Y, r: L }, ruler: { x: X, y: Y, len: L, h: L }, setsquare: { x: X, y: Y, size: L }, anchors: { cx: X, cy: Y, rx: L, ry: L, offsetPx: L, anchorPitchPx: L, toothDepthPx: L } };
    Object.entries(P).forEach(([t, m]) => Object.entries(m).forEach(([f, fn]) => { if (T[t] && typeof T[t][f] === 'number') T[t][f] = Math.round(fn(T[t][f]) * 100) / 100; }));
    T.__abdgFit = key; T.__abdgV = V.slice(); }
  // the instrument’s own bar (GeoCraft puts it at z-index 630) must sit above the editor window
  const raise = () => document.querySelectorAll('body > div').forEach((d) => { if (d.style.zIndex === '630') d.style.zIndex = '9700'; });
  function draftingTab(box) {
    const VT = GeomVirtualTools, w = W(), T = VT.state;
    note(box, 'Real drafting instruments on the art. What you draw with them becomes normal paths (colour and line from the editor’s paint). Click a tool again, or ✕ Put away, to take it off.');
    const how = document.createElement('div'); how.style.cssText = 'font-size:11.5px;line-height:1.45;background:#f6f8fc;border:1px solid #dfe4ee;border-radius:6px;padding:7px 8px;margin:6px 0;color:#2b3242';
    const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:5px';
    const show = () => { const d = DRAFT.find((x) => x[0] === T.active); how.innerHTML = d ? d[3] : 'Pick an instrument. <b>Compass or protractor?</b> A compass keeps a <b>distance</b> (circles, arcs, equal lengths); a protractor keeps an <b>angle</b> (rays, turning, copies round a point). A ruler keeps a <b>straight line</b>; a set square the fixed angles 90° 60° 45° 30°.';
      grid.querySelectorAll('button').forEach((b) => b.classList.toggle('pri', b.dataset.t === T.active)); };
    DRAFT.forEach(([id, lab, tip]) => { const b = btn(lab, tip, () => { fitDrafting(); VT.setTool(id); raise(); show(); }); b.dataset.t = id; grid.append(b); });
    const off = btn('✕ Put away', 'Take the instrument off the art', () => { if (T.active) VT.setTool(T.active); show(); }); grid.append(off);
    box.append(grid, how);
    const pts = document.createElement('div'); pts.style.cssText = 'font-size:11.5px;line-height:1.45;margin-top:8px;color:#2b3242';
    pts.innerHTML = '<b>Points and handles</b> (every path): <br>• <b>A</b> (Direct Selection) shows the anchor points. Drag a point to move it; Shift+click picks more points, and they move together.<br>• A curved point has two <b>handles</b>. Dragging one turns the other with it (a smooth curve). Hold <b>Alt</b> while dragging, or press <b>Break</b>, to move <b>one handle on its own</b>: the point becomes a sharp turn with curves either side. Handles that are no longer in line stay independent, even after saving.<br>• With points picked: <b>Corner</b> (no handles), <b>Smooth</b> (handles in line again), <b>Break</b>, delete, cut and join are in the right-hand panel.<br>• With the Pen (P) on a picked path: click the line to add a point, click a point to delete it.';
    box.append(pts, btn('↖ Points tool (A)', 'Switch the editor to Direct Selection: pick and drag single points and handles', () => { if (T.active) VT.setTool(T.active); w.api.tool('a'); show(); w.api.say('Points tool: drag a point, or a handle; Alt+drag moves one handle on its own'); }));
    if (!window.__abdgDraftWatch) window.__abdgDraftWatch = setInterval(() => { if (T.active && !W()) VT.setTool(T.active); raise(); }, 300);   // editor closed: put the instrument away (and its bar)
    show(); }

  // ---- Compose ⇄ editor
  const KEY = 'abdg-compose-current';
  function composeTab(body) {
    const w = W(); const box = document.createElement('div'); box.className = 'abdg-gt'; body.append(box);
    note(box, 'Compose mixes clip art and geometry in layers (Spirograph on any outline, stamps, fractals, booleans, text). This art and Compose share the same shapes.');
    const b1 = btn('➜ Send the picked art to Compose', 'Adds the picked objects (or the whole art when nothing is picked) to the Compose design as an art layer: use its outline as a Spirograph track, stamp it along lines, grow it…', () => {
      const items = w.sel.size ? [...w.sel] : w.doc.items.filter((it) => !it.hide); if (!items.length) { w.api.say('Nothing to send'); return; }
      const b = w.api.bbOf(items) || { x: w.VB[0], y: w.VB[1], w: w.VB[2], h: w.VB[3] }, pad = Math.max(b.w, b.h) * 0.02;
      const art = { vb: [b.x - pad, b.y - pad, b.w + 2 * pad, b.h + 2 * pad], css: '', body: ABD_vector.docSvg({ defs: w.doc.defs, items }) };
      let R = null; try { R = JSON.parse(localStorage.getItem(KEY)); } catch (e) { R = null; } if (!R || !Array.isArray(R.layers)) R = { v: 1, name: 'From the editor', layers: [] };
      let n = 1; while (R.layers.some((L) => L.id === 'L' + n)) n++;
      R.layers.push({ id: 'L' + n, type: 'art', src: { kind: 'svg', name: (items.length === 1 && items[0].name) || 'From the editor', art }, size: 150, cx: 100, cy: 100, turn: 0, op: 100, show: true });
      localStorage.setItem(KEY, JSON.stringify(R)); w.api.say(`✓ Sent to Compose as layer ${R.layers.length}: open Compose to build on it`); });
    const b2 = btn('⬅ Bring the Compose design in', 'Puts the current Compose design into this art as editable shapes (every point can be changed by hand)', async () => {
      let R = null; try { R = JSON.parse(localStorage.getItem(KEY)); } catch (e) { R = null; } if (!R || !R.layers || !R.layers.length) { w.api.say('No Compose design yet: make one in Compose first'); return; }
      if (!window.ABDG_compose) { try { await load(ROOT + 'shared/abdg-compose.js'); } catch (e) { w.api.say('Compose is not on this server'); return; } }
      const a = ABDG_compose.render(R); let body = a.body; if (window.ABD_tx && ABD_tx.flat) body = ABD_tx.flat(body);
      const got = ABD_vector.readArt({ vb: a.vb, css: a.css, body }); if (!got.items.length) { w.api.say('Nothing came in'); return; }
      w.api.push(); const VB = w.VB, k = Math.min(VB[2], VB[3]) / 200 * 0.8, M = [k, 0, 0, k, VB[0] + VB[2] / 2 - 100 * k, VB[1] + VB[3] / 2 - 100 * k];
      if (got.defs) w.doc.defs = (w.doc.defs || '') + got.defs;
      got.items.forEach((it) => { w.api.xform(it, M); w.doc.items.push(it); }); w.api.pick(got.items); w.api.say(`✓ “${R.name || 'Compose design'}” is in, as ${got.items.length} objects (picked: move, size or change them)`); });
    const link = document.createElement('a'); link.href = ROOT + 'compose/index.html'; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open Compose ↗'; link.title = 'Compose in a new tab'; link.style.cssText = 'font-size:12px;color:#2453c7';
    [b1, b2].forEach((b) => { b.style.cssText += ';display:flex;width:100%;justify-content:center;margin-bottom:6px'; box.append(b); }); box.append(link);
  }
  function btn(t, tip, fn) { const b = document.createElement('button'); b.className = 'gc-btn'; b.type = 'button'; b.textContent = t; b.title = tip; b.onclick = fn; return b; }

  window.ABD_vectorAddons = (window.ABD_vectorAddons || []).filter((a) => !TABS.some((t) => t.id === a.id)).concat(TABS);
  window.ABDG_geotools = { TABS, load, chain };
})();

/* 🎨 Art generator page: lays out the generator’s own controls (Sections and subjects, How many, Style, Pictures, Make,
   Kept, Shape maker, Maths) as a toolbar, shows what you kept as a big gallery, and offers window.ARTGEN for other apps:
     ARTGEN.make({ section, subject, fam, n, seed, look, mode }) → [{ name, fam, seed, code, svg }]   (nothing is kept)
     ARTGEN.sections() → [{ id, name, subjects: [...] }]
   Packs (SVG + PNG + JPG + the .md with the maths), sheets and sending to ClipArtCraft are in the Kept window. */
(function () {
  'use strict';
  const H = window.ABD && ABD.artgen; if (!H) return;
  const E = (t, a, ...k) => { const e = document.createElement(t); Object.entries(a || {}).forEach(([n, v]) => { if (v == null || v === false) return; if (n.startsWith('on')) e[n] = v; else if (n === 'style' && typeof v === 'object') Object.assign(e.style, v); else e.setAttribute(n, v === true ? '' : v); }); k.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
  const bar = document.getElementById('ag-bar'), secBar = document.getElementById('ag-sec'), gal = document.getElementById('ag-gal'), info = document.getElementById('ag-info');
  // the ribbon, from the generator’s own groups: band 1 = Make (picture buttons) · Looks · Art style · Overlay · Options · Saving + Maths; band 2 = Sections (3 rows)
  const SKIP = ['Border pieces', 'Kept'];   // border pieces belong to the border designer; the kept strip is the big gallery here
  const ICON = { 'gen.maker': ['🧩', 'Shape maker'], 'gen.surprise': ['🎲', 'Surprise me'], 'gen.kept': ['🗂', 'All kept'], 'gen.originals': ['🖼', 'Originals'], 'gen.maths': ['🔬', 'Maths'] };
  const runCmd = (id) => { const c = H.CMD[id]; if (c && c.run) Promise.resolve(c.run()).then(() => paint(), () => paint()); };
  const ctlEl = (it) => { const f = H.CTL[it] || H.CTL[it.slice(1)]; if (!f) return null; try { return f(); } catch (e) { return E('span', { class: 'ag-err' }, '(' + it + ': ' + e.message + ')'); } };
  const cmdEl = (it) => { const [id] = it.split(':'), c = H.CMD[id]; if (!c) return null; const ic = ICON[id];
    return E('button', { class: ic ? 'ag-big' : 'ag-btn', type: 'button', title: c.tip || c.l, onclick: () => runCmd(id) }, ...(ic ? [E('span', { class: 'ic' }, ic[0]), E('span', { class: 'lb' }, ic[1])] : [c.l])); };
  const GRP = {}; const tab = H.TABS.find((t) => t.key === 'gen');
  if (tab) tab.groups.forEach(([name, items]) => { if (SKIP.includes(name)) return; const body = E('div', { class: 'ag-items' });
    items.forEach((it) => { const el = it[0] === '@' ? ctlEl(it) : cmdEl(it); if (!el) return; if (it === '@gen.kinds') el.classList.add('ag-kinds'); body.append(el); });
    GRP[name] = E('div', { class: 'ag-grp', 'data-g': name }, body, E('div', { class: 'ag-gl' }, name)); });
  if (GRP.Make) GRP.Make.classList.add('ag-make');
  ['Make', 'Looks', 'Art style & shape', 'Overlay effects'].forEach((n) => GRP[n] && bar.append(GRP[n]));
  if (GRP.Sections) GRP.Sections.classList.add('ag-secs');
  ['Sections', 'Options', 'Lines over colour', 'Saving', 'Maths'].forEach((n) => GRP[n] && secBar.append(GRP[n]));   // band 2: Sections in 3 rows, then Options between it and Saving · Maths

  // the gallery: everything kept (newest first); click one for its menu (open, again, the maths, remove…)
  // pick mode (?pick=1, inside an app's Clip art › ✨ Generate): a click on a piece sends it to the app instead of the menu
  const PICK = /[?&]pick=1/.test(location.search) && window.parent !== window;
  const sized = (k) => { const v = String([].concat(k.vb).join(' ')).trim().split(/[\s,]+/).map(Number), w = v[2] || 200, h = v[3] || 200, sc = 1200 / Math.max(w, h);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}" width="${Math.round(w * sc)}" height="${Math.round(h * sc)}">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg>`; };
  if (PICK) { document.body.classList.add('ag-pick');
    // the Kept window’s cards too: a click on a card’s picture or name (not its tick box or buttons) sends it
    document.addEventListener('click', (e) => { if (e.target.closest('input,select,.x,[data-a],a')) return; let el = e.target.closest('div');
      while (el && !(el.querySelector(':scope > .kid'))) el = el.parentElement; if (!el) return; const id = el.querySelector(':scope > .kid').textContent.trim();
      const k = id && (ABD_gen.kept || []).find((q) => [q.rid, q.aid, q.id].some((v) => v && String(v).startsWith(id))); if (!k) return;
      e.preventDefault(); e.stopPropagation(); window.parent.postMessage({ type: 'artgen-pick', name: k.n, code: k.rid || k.id || '', svg: sized(k) }, location.origin); }, true); }
  // the ribbon over the pictures (Edit · Modify · View) works on the selected piece; the status bar at the bottom says what is where
  const rib = document.getElementById('ag-rib'), stat = document.getElementById('ag-status'); let SEL = null, PX = 128;
  const selK = () => SEL && (ABD_gen.kept || []).find((k) => k.id === SEL);
  const rb = (t, tip, run) => E('button', { type: 'button', title: tip, onclick: () => { const k = selK(); if (k) run(k); } }, t);
  const rgrp = (name, ...items) => E('div', { class: 'rg' }, E('div', { class: 'ri' }, ...items), E('div', { class: 'rl' }, name));
  const selBox = E('div', { class: 'sel', title: 'The selected piece: click a picture to select it, double-click to edit it, right-click for its menu' });
  const editBtns = [rb('✎ Edit', 'Edit it in the Shape maker: every layer, colour and slider still changeable (or double-click the picture)', (k) => ABD_gen.edit(k)),
    rb('✏ Points', 'Change its points and shapes by hand in the full-screen editor (pathfinder, nodes, layers)', async (k) => { ABD_gen.edit(k); setTimeout(() => { const b = [...document.querySelectorAll('.geo button')].find((x) => x.title.startsWith('Change it by hand')); if (b) b.click(); }, 400); }),
    rb('ℹ Recipe', 'How it was made: its recipe, Recipe ID and Art ID', (k) => ABD_gen.recipes([k], 'Recipe: ' + k.n)),
    rb('🔬 Maths', 'The maths of it, step by step', (k) => { if (window.ABD_maths) ABD_maths.open(k.gen); })];
  const modBtns = [rb('✦ More like it', 'Make more of this one with a new seed (opens the Shape maker on it)', (k) => { const g = { ...k.gen, v: { ...(k.gen.v || {}), seed: Math.round(Math.random() * 200 - 100) } }; ABD_gen.edit({ ...k, gen: g }); }),
    rb('⬇ Save', 'Save this one: SVG (the master) and the formats ticked in Save as', async (k) => { if (ABD_gen.savePiece) { const d = await ABD_gen.savePiece({ vb: k.vb, css: k.css, body: k.body }, k.n); status('Saved: ' + d.join(', ')); } }),
    rb('🗑 Remove', 'Remove it from Kept (no asking)', async (k) => { await ABD_gen.unkeep(k.id); SEL = null; paint(); })];
  // zoom (in the status bar): − slider + · Fit (as big as lets every shown piece fit the window) · 1:1 (128 px); Ctrl + wheel over the pictures
  let FITN = 0; const zl = E('span', { class: 'zv', title: 'How big each picture shows' });
  const setZoom = (v) => { PX = Math.max(48, Math.min(640, Math.round(v))); zr.value = PX; zl.textContent = PX + ' px'; try { localStorage.setItem('abd-zoom-gallery', PX); } catch (e) { /* private */ }
    gal.style.gridTemplateColumns = `repeat(auto-fill,minmax(${PX}px,1fr))`; gal.querySelectorAll('.ag-tile').forEach((t) => { t.style.height = PX + 22 + 'px'; }); status(); };
  const zr = E('input', { type: 'range', min: 48, max: 640, step: 4, title: 'Zoom: how big each picture shows (Ctrl + mouse wheel over the pictures does it too)', oninput: (e) => setZoom(+e.target.value) });
  const fitZoom = () => { const n = Math.max(1, FITN), w = gal.clientWidth - 28, h = innerHeight - gal.getBoundingClientRect().top - 30; let best = 48;
    for (let px = 640; px >= 48; px -= 4) { const cols = Math.max(1, Math.floor((w + 8) / (px + 8))), rows = Math.ceil(n / cols); if (rows * (px + 30) <= Math.max(h, px + 30)) { best = px; break; } } setZoom(best); };
  const zb = (t, tip, f) => E('button', { type: 'button', title: tip, onclick: f }, t);
  const zoomEl = E('span', { class: 'ag-zoom' }, zb('−', 'Smaller pictures', () => setZoom(PX * 0.8)), zr, zb('＋', 'Bigger pictures', () => setZoom(PX * 1.25)), zb('Fit', 'Fit: as big as lets every piece shown fit in the window', fitZoom), zb('1:1', 'Normal size (128 px)', () => setZoom(128)), zl);
  gal.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(PX * (e.deltaY < 0 ? 1.15 : 0.87)); }, { passive: false });
  // search: only the kept pieces whose name (or the shape it came from) has all the words
  let FQ = ''; const hit = (k) => { const ws = FQ.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return true; const f = (k.gen && k.gen.fam) || '', h = ((k.n || '') + ' ' + f + ' ' + ((window.ABD_geo && ABD_geo.shapes[f] && ABD_geo.shapes[f].l) || '')).toLowerCase(); return ws.every((w) => h.includes(w)); };
  const findEl = E('input', { type: 'search', placeholder: 'Search kept (saturn, rose…)', 'aria-label': 'Search the kept pieces', title: 'Show only the kept pieces whose name has these words (Esc clears)', style: 'width:170px;font:12px system-ui;padding:3px 6px', oninput: (e) => { FQ = e.target.value; paint(); }, onkeydown: (e) => { if (e.key === 'Escape') { e.target.value = ''; FQ = ''; paint(); } } });
  // 🖼 Originals only: one tile per subject in Kept, exactly as made (normal settings, seed 1, no finish or effects); ⤓ saves them unmodified
  let ORIG = false; const origList = () => { const seenF = new Set(), L = []; for (const k of (ABD_gen.kept || []).filter(hit)) { const f = k.gen && k.gen.fam; if (!f || seenF.has(f) || !(window.ABD_geo && ABD_geo.shapes[f])) continue; seenF.add(f);
      L.push({ kind: 'shape', id: f, label: (ABD_geo.shapes[f].l || f), cat: /^painting/.test(f) ? 'Paintings' : 'Shapes: ' + (ABD_geo.shapes[f].grp || 'Other') }); } return L; };
  const origTick = E('label', { title: 'Originals only: every subject in Kept once, exactly as made (normal settings, seed 1, no art style, finish or overlay effects)', style: 'display:inline-flex;gap:4px;align-items:center;font:12px system-ui;white-space:nowrap' },
    E('input', { type: 'checkbox', onchange: (e) => { ORIG = e.target.checked; if (ORIG && typeof pvTick !== 'undefined') { pvTick.querySelector('input').checked = false; PREV = false; } paint(); } }), '🖼 Originals only');
  const origSave = E('button', { type: 'button', title: 'Save the originals of what is shown, unmodified, in one go: SVG master (2400 px), PNG and JPG made from it, a preview sheet and a manifest with SHA-256 (ZIPs of 200)', onclick: async (e) => {
      if (!window.ABD_originals) return; const L = origList(); if (!L.length) { status('Nothing to save'); return; } e.target.disabled = true; try { if (window.ABD_paintings) await Promise.all(L.filter((it) => /^painting/.test(it.id)).map((it) => ABD_paintings.ensureFor(it.id, { wild: -100 }, 1))).catch(() => {}); await ABD_originals.files(L, (t) => status(t)); } finally { e.target.disabled = false; } } }, '⤓ Save originals');
  // 👁 Preview: the grid shows what ✨ Make would make from the picks, with the settings as they are now (nothing kept); it redraws by itself when picks or settings change
  let PREV = false, PVL = [], PVS = '', PVSEED = 1 + Math.floor(Math.random() * 99999), PVBUSY = false;
  const pvN = () => Math.max(12, Math.min(60, (window.ABD_gen && ABD_gen.picked().length) || 12));
  async function pvMake(force) { if (!PREV || !window.ABD_gen || !ABD_gen.preview || PVBUSY) return; const sg = ABD_gen.pvSig(); if (!force && sg === PVS) return; PVS = sg; PVBUSY = true; info.textContent = '👁 Preview: drawing…';
    try { PVL = await ABD_gen.preview(pvN(), PVSEED); } finally { PVBUSY = false; } paint(); if (ABD_gen.pvSig() !== PVS) pvMake(); }
  const pvTick = E('label', { title: 'Preview: show what ✨ Make would make from what is picked in Sections, with the looks, art styles and options as they are now. Nothing is kept; it redraws when you change the picks or settings. Double-click a preview to keep it', style: 'display:inline-flex;gap:4px;align-items:center;font:12px system-ui;white-space:nowrap' },
    E('input', { type: 'checkbox', onchange: (e) => { PREV = e.target.checked; if (PREV) { origTick.querySelector('input').checked = false; ORIG = false; pvMake(true); } else paint(); } }), '👁 Preview picked');
  const pvNew = E('button', { type: 'button', title: 'Refresh: new seeds, so a fresh set of variations of the picks', onclick: () => { PVSEED = 1 + Math.floor(Math.random() * 99999); if (!PREV) pvTick.querySelector('input').click(); else pvMake(true); } }, '⟳ Refresh');
  const pvKeep = E('button', { type: 'button', title: 'Keep every preview shown (into Kept)', onclick: async () => { if (!PVL.length) return; for (const k of PVL) await ABD_gen.keepPiece(k); status(`✓ ${PVL.length} previews kept`); paint(); } }, '＋ Keep all');
  if (!PICK) rib.append(rgrp('Edit', ...editBtns), rgrp('Modify', ...modBtns), rgrp('Find', findEl), rgrp('Preview', pvTick, pvNew, pvKeep), rgrp('Originals', origTick, origSave), selBox); else { rib.remove(); bar.append(findEl); }
  const statL = E('div', { class: 'sl' }); stat.append(statL, zoomEl);
  let msg = ''; function status(m) { if (m != null) msg = m; const K = ABD_gen.kept || [], k = selK();
    statL.replaceChildren(E('span', { title: 'Pieces kept in this browser' }, `${K.length.toLocaleString()} kept`), E('span', { title: FQ ? 'Kept pieces that match the search (up to 400 shown)' : 'Up to 400 shown' }, `showing ${Math.min(400, K.filter(hit).length)}${FQ ? ' found' : ''}`), E('span', { title: 'The selected piece' }, k ? `selected: ${k.n}` : 'nothing selected'),
      E('span', { style: 'flex:1;text-align:right' }, msg));
    [...editBtns, ...modBtns].forEach((b) => { b.disabled = !k; });
    selBox.innerHTML = k ? `<svg viewBox="${[].concat(k.vb).join(' ')}">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg><span><b>${k.n.replace(/</g, '&lt;')}</b><br>${k.rid ? 'Recipe ' + String(k.rid).slice(0, 10) : ''}</span>` : '<span style="color:#9ca3af">Click a picture to select it · double-click to edit · right-click for more</span>'; }
  let seen = -1;
  function paint() { const K = (window.ABD_gen && ABD_gen.kept) || [];
    if (PREV) { seen = K.length; const n = window.ABD_gen ? ABD_gen.picked().length : 0; FITN = PVL.length;
      info.textContent = n ? `👁 Preview: ${PVL.length} of what ✨ Make would make from your ${n} picks, as set now (nothing kept) · ⟳ Refresh for new variations · double-click one to keep it` : '👁 Preview: pick a section, subject or item in Sections first';
      gal.replaceChildren(...(n ? PVL : []).map((k) => { const b = E('button', { class: 'ag-tile', type: 'button', title: `${k.n}\npreview · double-click to keep it`, ondblclick: async () => { await ABD_gen.keepPiece(k); status(`✓ Kept: ${k.n}`); paint(); } });
        b.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[].concat(k.vb).join(' ')}" width="100%" height="100%">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg>`; b.append(E('span', {}, k.n)); b.style.height = PX + 22 + 'px'; return b; }));
      statL.replaceChildren(E('span', {}, `${K.length.toLocaleString()} kept`), E('span', { title: 'Previews shown (not kept)' }, `${PVL.length} previews`), E('span', { style: 'flex:1;text-align:right' }, msg)); return; }
    if (ORIG && window.ABD_originals) { const L = origList();
      const tried = paint.tried || (paint.tried = new Set()), need = window.ABD_paintings ? L.filter((it) => /^painting/.test(it.id) && !tried.has(it.id)).map((it) => { tried.add(it.id); return ABD_paintings.ensureFor(it.id, { wild: -100 }, 1); }).filter((p) => p && p.then) : [];   // each painting's data is asked for once
      if (need.length && !paint.waiting) { paint.waiting = true; Promise.all(need).catch(() => {}).then(() => { paint.waiting = false; if (ORIG) paint(); }); } seen = K.length; FITN = Math.min(400, L.length); info.textContent = `🖼 Originals only: ${L.length} subjects from Kept, exactly as made (no style, finish or effects) · ⤓ Save originals saves them unmodified`;
      gal.replaceChildren(...L.slice(0, 400).map((it) => { const b = E('button', { class: 'ag-tile', type: 'button', title: `${it.label}\n${it.id} · as made` });
        b.innerHTML = ABD_originals.svgOf(it).svg.replace(/ width="\d+" height="\d+">/, ' width="100%" height="100%">'); b.append(E('span', {}, it.label)); b.style.height = PX + 22 + 'px'; return b; }));
      statL.replaceChildren(E('span', {}, `${K.length.toLocaleString()} kept`), E('span', { title: 'Subjects shown as originals' }, `${L.length} originals`), E('span', { style: 'flex:1;text-align:right' }, msg)); return; } info.textContent = K.length ? PICK ? `Click a picture to put it in your app · ${K.length} kept (✨ Make adds more; close the Kept window to see them here)` : `${K.length} kept in this browser · click one to select it, double-click to edit, right-click for more · Kept… for packs (SVG, PNG, JPG and the .md), sheets and ClipArtCraft` : 'Nothing kept yet: pick a section and subject, then ✨ Make.';
    seen = K.length; FITN = Math.min(400, K.filter(hit).length); gal.replaceChildren(...K.filter(hit).slice(0, 400).map((k) => { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[].concat(k.vb).join(' ')}" width="100%" height="100%">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg>`;
      const b = E('button', { class: 'ag-tile', type: 'button', title: k.n, onclick: (e) => { if (PICK) { window.parent.postMessage({ type: 'artgen-pick', name: k.n, code: k.rid || k.id || '', svg: sized(k) }, location.origin); return; } SEL = k.id; gal.querySelectorAll('.ag-tile.on').forEach((t) => t.classList.remove('on')); b.classList.add('on'); status(); },
        ondblclick: () => { if (!PICK) ABD_gen.edit(k); },
        oncontextmenu: (e) => { if (PICK || !ABD_gen.keptMenu) return; e.preventDefault(); ABD_gen.keptMenu(k, e.clientX, e.clientY); } });   // right-click (or click): ✎ Edit, recipe, maths, more like it, remove
      b.innerHTML = svg; b.append(E('span', {}, k.n)); b.style.height = PX + 22 + 'px'; if (k.id === SEL) b.classList.add('on');
      // the standard square: marks upper left (what it is), icons lower right (what you can do)
      if (!PICK && window.ABDG_tile && ABD_gen.keptTree) { b.dataset.tile = k.id; b.insertAdjacentHTML('afterbegin', ABD_gen.keptMarks(k)); b.insertAdjacentHTML('beforeend', ABDG_tile.acts(['view', 'edit', 'save', 'del'], '', 'span')); }
      return b; })); status(); }
  // icons on the squares: the same actions as the right-click tree
  if (window.ABDG_tile) { ABD_marks && ABD_marks.css(); ABDG_tile.css();
    ABDG_tile.bind(gal, (t) => { if (!t || !t.dataset.tile || !ABD_gen.keptTree) return null; const k = ((ABD_gen.kept) || []).find((x) => x.id === t.dataset.tile); if (!k) return null; const tree = ABD_gen.keptTree(k);
      return { title: k.n, tree, run: (a) => { const n = tree.find((x) => x.act === a); if (n && n.run) n.run(); } }; }); }
  setInterval(() => { if (PREV) { pvMake(); return; } const K = (window.ABD_gen && ABD_gen.kept) || []; if (K.length !== seen) paint(); }, 800);
  setZoom(+(localStorage.getItem('abd-zoom-gallery') || 128)); paint();

  // ---------------------------------------------------------------- the menu bar: File · Edit · View · Make · Help (Office-style)
  const mbar = document.getElementById('ag-menus');
  if (mbar && !PICK) { const pickBtn = (txt) => [...secBar.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(txt));
    const withSel = (f) => () => { const k = selK(); if (k) f(k); else status('Select a picture first (click it)'); };
    const MENUS = {
      File: [['✨ Make from what is picked', 'Make variations of everything picked in Sections (How many)', () => { const b = pickBtn('✨'); if (b) b.click(); }],
        ['🗂 All kept… (packs, sheets, ClipArtCraft)', 'The Kept window: save packs of SVG, PNG, JPG and the .md, sheets, send to ClipArtCraft', () => runCmd('gen.kept')],
        ['🖼 Originals… (every picture as made)', 'Every picture and shape exactly as made: a preview sheet and the files', () => runCmd('gen.originals')], '-',
        ['⬇ Save the selected piece', 'SVG (the master) and the formats ticked under Saving', withSel((k) => modBtns[1].click())]],
      Edit: [['✎ Edit in the Shape maker', 'Every layer, colour and slider (or double-click the picture)', withSel((k) => ABD_gen.edit(k))], ['✏ Edit points…', 'Points and shapes by hand in the full-screen editor', withSel(() => editBtns[1].click())],
        ['ℹ Recipe', 'How it was made', withSel(() => editBtns[2].click())], ['✦ More like it', 'More of this one with a new seed', withSel(() => modBtns[0].click())], '-',
        ['🗑 Remove from Kept', 'Remove the selected piece (no asking)', withSel(() => modBtns[2].click())], ['Select none', 'Clear the selection', () => { SEL = null; gal.querySelectorAll('.ag-tile.on').forEach((t) => t.classList.remove('on')); status(); }],
        ['🔍 Find…', 'Search the kept pieces by name (Ctrl+F)', () => findEl.focus()]],
      View: [['＋ Zoom in', 'Bigger pictures', () => setZoom(PX * 1.25)], ['− Zoom out', 'Smaller pictures', () => setZoom(PX * 0.8)], ['Fit', 'Every piece shown fits the window', fitZoom], ['1:1 Normal size', '128 px', () => setZoom(128)], '-',
        ['☰ Ribbon on / off', 'Hide the ribbon for more room for the pictures (the menus keep everything)', () => document.body.classList.toggle('ag-noribbon')], ['🔬 Maths…', 'The maths of a piece, step by step', () => runCmd('gen.maths')]],
      Make: [['🧩 Shape maker', 'Every decoration and picture with all its settings', () => runCmd('gen.maker')], ['🎲 Surprise me', 'Random ideas from every section (or the subject chosen)', () => runCmd('gen.surprise')],
        ['🌳 Pick in a tree…', 'Pick sections, subjects and items', () => { const b = pickBtn('🌳'); if (b) b.click(); }], ['✎ Sections…', 'See, make, change or hide sections', () => { const b = pickBtn('✎'); if (b) b.click(); }]],
      Help: [['Tips', 'Mouse and keys', () => alert('Art generator\n\n• Click a picture: select it · double-click: edit · right-click: its menu\n• Ctrl + mouse wheel over the pictures: zoom · Fit in the status bar\n• Looks, Art styles, Overlay effects and Lines over colour: tick several, each piece takes one\n• Lines (Options): − thinner lines for finer detail, 0 = as drawn\n• View › Ribbon on / off for more room')]],
    };
    let open = null; const close = () => { document.querySelectorAll('.ag-drop').forEach((d) => d.remove()); mbar.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); open = null; };
    const show = (btn, name) => { close(); open = name; btn.classList.add('on'); const r = btn.getBoundingClientRect(), d = E('div', { class: 'ag-drop', role: 'menu' });
      MENUS[name].forEach((it) => d.append(it === '-' ? E('hr') : E('button', { type: 'button', role: 'menuitem', title: it[1], onclick: () => { close(); it[2](); } }, it[0])));
      d.style.left = r.left + 'px'; d.style.top = r.bottom + 'px'; document.body.append(d); };
    Object.keys(MENUS).forEach((name) => { const b = E('button', { type: 'button', 'aria-haspopup': 'menu', onclick: (e) => (open === name ? close() : show(e.currentTarget, name)), onmouseenter: (e) => { if (open && open !== name) show(e.currentTarget, name); } }, name); mbar.append(b); });
    addEventListener('pointerdown', (e) => { if (open && !e.target.closest('.ag-drop,#ag-menus')) close(); }, true);
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); if (e.ctrlKey && e.key.toLowerCase() === 'f' && !e.target.closest('input,textarea')) { e.preventDefault(); findEl.focus(); } }); }

  // ---------------------------------------------------------------- for other apps (the plugin’s run(), ImageCraft, ClipArtCraft…)
  const svgOf = (a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[].concat(a.vb).join(' ')}">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
  window.ARTGEN = {
    sections: () => ABD_gen.sections().map((s) => ({ id: s.id, name: s.name, subjects: Object.keys(s.subjects) })),
    make(o = {}) { const n = Math.max(1, Math.min(200, +o.n || 1)), seed0 = +o.seed || 1 + Math.floor(Math.random() * 99999); let list = o.fam ? [].concat(o.fam) : null;
      if (!list) { const S = ABD_gen.sections(), sec = S.find((s) => s.id === o.section || s.name === o.section) || S[0]; list = ABD_gen.famsOf(sec, o.subject && sec.subjects[o.subject] ? o.subject : ''); }
      const out = []; for (let i = 0; i < n; i++) { const fam = list[(seed0 + i) % list.length], g = { kind: 'deco', fam, seed: seed0 + i, v: { wild: 30 }, mode: o.mode || 'colour', look: o.look || 'shaded' };
        try { const a = ABD_geo.make(g); out.push({ name: `${ABD_gen.label(fam)} ${i + 1}`, fam, seed: seed0 + i, code: ABD_gen.codeOf ? ABD_gen.codeOf(g) : '', svg: svgOf(a) }); } catch (e) { /* skip one that fails */ } }
      return out; },
  };
})();

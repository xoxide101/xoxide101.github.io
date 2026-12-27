/* ABDGCraft · ONE EDITOR FOR EVERYTHING.
   Every “Edit” in every part (ABDCraft pieces and pictures, imports, Transmute, the Shape maker’s editor button, the Art generator,
   Compose) calls ABD_vector.open(def, done, opt). On every page but GeoCraft that call now opens GeoCraft ITSELF, full screen
   over the page, with all its tool sets (drafting tools, compass, protractor, rulers, Shape Lab, brushes, stencils, cut/trim,
   filters, styles, symmetry, fractal, waves, anchors, transform, maths inspector…). Save hands the art back to the part that
   asked, exactly as the old small editor did, so nothing else had to change. The small editor stays as ABD_vector.openInline
   (and the overlay’s “Quick editor” button) for a fast fix.
   ⧉ Group preview (right side): the piece LIVE as you edit, beside what it has to work with:
     · a segment repeated in a row (do the ends meet?), a corner set at all four corners (mirrored as the border places them)
     · in ABDCraft: the whole current border, with the edited piece in it
     · any other art the caller passes (opt.group: [{label, vb, body, css}]) or a page adds (ABDG_editor.groups.push(fn(def)))
   In GeoCraft this file is the other end: window.ABDG_editHost = { ready(), load(art, name), read() }. */
'use strict';
(function () {
  const me = document.currentScript && document.currentScript.src, ROOT = me ? me.replace(/shared\/abdg-editor\.js.*$/, '') : '../';
  const inGeo = /\/geocraft\//.test(location.pathname);
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); for (const n in a) { if (a[n] == null) continue; if (n === 'style') e.style.cssText = a[n]; else if (n.startsWith('on')) e[n] = a[n]; else e.setAttribute(n, a[n]); } k.flat().forEach((c) => c != null && e.append(c)); return e; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // ───────────── GeoCraft end: load art into the running editor and read it back
  if (inGeo) {
    let css = '';
    const st = () => window.ABD_vector && ABD_vector.state;
    window.ABDG_editHost = {
      ready: () => !!(st() && st().api),
      load(art, name) { const W = st(); css = art.css || ''; W.doc = ABD_vector.readArt({ vb: art.vb, css: art.css || '', body: art.src || art.body || '' }); W.api.setViewBox(art.vb);
        if (name) document.title = '✎ ' + name + ' – GeoCraft';
        // editing for another part: no suite bar (its links would leave the editor), the Shape Lab folded so the art shows (its tab opens it)
        if (!document.getElementById('abdg-edit-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-edit-css', textContent: '.abdg-suite{display:none!important}' }));
        const lab = document.getElementById('gc-lab'); if (lab) lab.classList.add('minimized'); setTimeout(() => W.api.fitView(), 60); return true; },
      // a live piece (recipe: family, settings, seed, look, finish) on an empty canvas, through the Source panel (Form ⇄ Drawing)
      async piece(gen) { const W = st(); css = ''; W.doc = ABD_vector.readArt({ vb: [0, 0, 1600, 1600], css: '', body: '' }); W.api.setViewBox([0, 0, 1600, 1600]);
        const S = window.ABDG_source; if (!S) return false; await S.loadEngine();
        await S.open({ kind: 'deco', fam: gen.fam, v: { ...(gen.v || {}) }, seed: (gen.v && gen.v.seed) || gen.seed || 1, look: gen.look || 'shaded', mode: gen.mode || 'colour', fx: gen.fx || null, label: gen.label });
        const lab = document.getElementById('gc-lab'); if (lab) lab.classList.add('minimized');
        if (!document.getElementById('abdg-edit-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-edit-css', textContent: '.abdg-suite{display:none!important}' })); return true; },
      read() { const W = st(); return { vb: W.VB.slice(), css, body: ABD_vector.docSvg(W.doc), src: null }; },
    };
    return;
  }

  // ───────────── every other page: the overlay
  const groups = [];
  let cur = null;
  function piece(vb, body, css, extra = '') { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" ${extra}>${css ? `<style>${css}</style>` : ''}${body}</svg>`; }
  // a segment in a row of four, by its repeat unit (u) when it has one
  function row(a) { const u = a.u || a.vb, w = u[2]; let g = ''; for (let i = 0; i < 4; i++) g += `<g transform="translate(${i * w} 0)">${a.body}</g>`; return piece([u[0], a.vb[1], w * 4, a.vb[3]], g, a.css); }
  // a corner at all four corners, mirrored the way a frame places it (drawn for the top left)
  function four(a) { const [x, y, w, h] = a.vb, W2 = w * 3, H2 = h * 3, at = (sx, sy, tx, ty) => `<g transform="translate(${tx} ${ty}) scale(${sx} ${sy}) translate(${-x} ${-y})">${a.body}</g>`;
    return piece([0, 0, W2, H2], at(1, 1, 0, 0) + at(-1, 1, W2, 0) + at(1, -1, 0, H2) + at(-1, -1, W2, H2) + `<rect x="${w}" y="${h}" width="${w}" height="${h}" fill="none" stroke="#cfd5e1" stroke-dasharray="${w / 40}" stroke-width="${w / 200}"/>`, a.css); }
  // ABDCraft: the whole current border with the edited piece in it (put in for the drawing only, then put back)
  groups.push((def, art) => { const S = window.ABD_styles; if (!S || !S.svg || !def.id || !(def.kind === 'seg' || def.kind === 'corner')) return [];
    let out = '';
    try { S.register({ ...def, art: { ...def.art, ...art } }); out = S.svg(600, 420); } catch (e) { out = ''; } finally { try { S.register(def); } catch (e) { /* as it was */ } }
    return out ? [{ label: 'In this border', vb: [0, 0, 600, 420], body: out, wide: true }] : []; });

  const tile = (lab, svg, wide) => E('div', { style: `background:#fff;border:1px solid #d9dde4;border-radius:6px;padding:4px` },
    E('div', { style: 'font:600 11px system-ui;color:#4b5363;margin:0 0 3px' }, lab), (() => { const d = E('div', { style: 'width:100%;aspect-ratio:' + (wide ? '600/420' : '1') + ';display:flex' }); d.innerHTML = svg.replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet" '); return d; })());

  // the drawn art’s own box (a live piece sits somewhere on a big canvas): measured in a hidden SVG, with a small margin
  function trim(a) { const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', a.vb.join(' ')); sv.style.cssText = 'position:fixed;left:-9999px;top:0;width:400px;height:400px';
    sv.innerHTML = (a.css ? `<style>${a.css}</style>` : '') + `<g>${a.body}</g>`; document.body.append(sv); let b = null; try { b = sv.lastChild.getBBox(); } catch (e) { /* none */ } sv.remove();
    if (!b || !b.width || !b.height) return a; const m = Math.max(b.width, b.height) * 0.03; return { ...a, vb: [b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m].map((v) => Math.round(v * 100) / 100) }; }
  // “Open in GeoCraft” from the viewer, the Shape maker and kept pieces: the same editor, with the live piece; Save keeps the result as a new piece
  function openGen(gen, more) { const nm = (gen.label || (window.ABD_gen && ABD_gen.label ? ABD_gen.label(gen.fam) : gen.fam)) + ' (edited)';
    return open({ name: nm, kind: 'design', art: { vb: [0, 0, 1600, 1600], body: '' }, gen }, (a) => { const k = window.ABD_gen && ABD_gen.keepArt ? ABD_gen.keepArt(trim(a), nm, gen) : null;
      const t = document.createElement('div'); t.textContent = k ? '✓ Kept as “' + k.n + '” (All kept)' : 'Saved (no Kept list on this page)'; t.style.cssText = 'position:fixed;left:50%;bottom:40px;transform:translateX(-50%);z-index:9900;background:#1d2330;color:#fff;padding:8px 14px;border-radius:6px;font:13px system-ui';
      document.body.append(t); setTimeout(() => t.remove(), 3500); if (k && window.ABD_gen.kept) try { dispatchEvent(new Event('abd-kept-changed')); } catch (e) { /* none */ } }, { genMode: true, ...(more || {}) }); }

  // the editor's dialogs: drag by the title to float, drop at the left or right edge to dock (stacked in a column there),
  // fold (title only), hide (header button brings it back); places kept in this browser. Over the GeoCraft frame while dragging.
  function dialogs() {
    const KEY = 'abdg-editor-dialogs', ST = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })(), save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
    const col = (side) => E('div', { 'data-col': side, style: `width:290px;flex:none;display:none;flex-direction:column;gap:6px;overflow:auto;background:#e4e8ee;padding:6px;border-${side === 'left' ? 'right' : 'left'}:1px solid #cfd5e1` });
    const L = col('left'), R = col('right'), hint = E('div', { style: 'position:absolute;top:0;bottom:0;width:60px;background:rgba(13,148,136,.25);border:2px dashed #0d9488;display:none;pointer-events:none;z-index:5' });
    let mid = null, ifr = null; const all = {}, defs = {};
    const tidy = () => { [L, R].forEach((c) => { c.style.display = [...c.children].some((d) => d.style.display !== 'none') ? 'flex' : 'none'; }); };
    const place = (id) => { const d = all[id], s = ST[id]; if (!d || !mid) return; d.style.display = s.hide ? 'none' : 'flex'; d.body.style.display = s.fold ? 'none' : '';
      if (s.mode === 'float') { if (d.parentNode !== mid) mid.append(d); const r = mid.getBoundingClientRect(), w = s.w || 290; const x = Math.max(0, Math.min(r.width - 80, s.x ?? r.width - w - 20)), y = Math.max(0, Math.min(r.height - 30, s.y ?? 20));
        Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: s.fold ? 'auto' : (s.h ? s.h + 'px' : 'auto'), maxHeight: (r.height - y - 6) + 'px', resize: s.fold ? 'none' : 'both', boxShadow: '0 12px 30px rgba(0,0,0,.35)', zIndex: 4 }); }
      else { const c = s.mode === 'left' ? L : R; if (d.parentNode !== c) c.append(d); Object.assign(d.style, { position: '', left: '', top: '', width: '', height: '', maxHeight: '', resize: 'none', boxShadow: '0 1px 3px rgba(0,0,0,.12)', zIndex: '' }); }
      d.btns.forEach(([m, b]) => { b.style.background = s.mode === m ? '#0d9488' : 'transparent'; b.style.color = s.mode === m ? '#fff' : '#334'; }); tidy(); };
    const set = (id, o) => { Object.assign(ST[id], o); save(); place(id); };
    function add(id, title, tip, def) { defs[id] = def; ST[id] = { ...def, ...(ST[id] || {}) };
      const body = E('div', { style: 'padding:8px;overflow:auto;flex:1;min-height:0;font:12px system-ui;color:#1d2330' });
      const hb = (t, tp, f) => { const x = E('button', { type: 'button', title: tp, style: 'border:0;background:transparent;cursor:pointer;font:13px system-ui;width:22px;height:20px;border-radius:4px;color:#334;padding:0' }, t); x.onclick = (e) => { e.stopPropagation(); f(); }; return x; };
      const bl = hb('◧', 'Dock on the left', () => set(id, { mode: 'left' })), bf = hb('❐', 'Float it (then drag it anywhere; resize from the corner)', () => set(id, { mode: 'float' })), br = hb('◨', 'Dock on the right', () => set(id, { mode: 'right' }));
      const head = E('div', { title: tip + ' · drag to move, drop at an edge to dock · double-click folds', style: 'display:flex;align-items:center;gap:2px;padding:4px 6px 4px 9px;background:#f3f5f8;border-bottom:1px solid #dde2ea;cursor:grab;user-select:none;touch-action:none;border-radius:7px 7px 0 0' },
        E('b', { style: 'flex:1;font:600 12px system-ui;color:#0f766e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, title), bl, bf, br,
        hb('▁', 'Fold to the title (or double-click the title)', () => set(id, { fold: !ST[id].fold })), hb('✕', 'Hide (the button at the top brings it back)', () => set(id, { hide: true })));
      const d = E('section', { role: 'dialog', 'aria-label': title, style: 'display:flex;flex-direction:column;background:#fff;border:1px solid #c7ced8;border-radius:8px;min-height:0;overflow:hidden;flex:none' }, head, body);
      d.body = body; d.btns = [['left', bl], ['float', bf], ['right', br]]; all[id] = d;
      head.ondblclick = () => set(id, { fold: !ST[id].fold });
      head.onpointerdown = (e) => { if (e.button || e.target.closest('button')) return; e.preventDefault(); head.setPointerCapture(e.pointerId); head.style.cursor = 'grabbing'; if (ifr) ifr.style.pointerEvents = 'none';
        const r0 = d.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top, sx = e.clientX, sy = e.clientY; let moved = false, edge = '';
        const mv = (ev) => { const M = mid.getBoundingClientRect(); if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
          if (!moved) { moved = true; if (ST[id].mode !== 'float') { ST[id].w = Math.round(r0.width); ST[id].mode = 'float'; place(id); } }
          ST[id].x = Math.round(ev.clientX - M.left - dx); ST[id].y = Math.round(ev.clientY - M.top - dy); place(id);
          edge = ev.clientX < M.left + 60 ? 'left' : ev.clientX > M.right - 60 ? 'right' : ''; hint.style.display = edge ? 'block' : 'none'; hint.style.left = edge === 'left' ? '0' : ''; hint.style.right = edge === 'right' ? '0' : ''; };
        const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); head.style.cursor = 'grab'; if (ifr) ifr.style.pointerEvents = ''; hint.style.display = 'none';
          if (moved) { if (edge) ST[id].mode = edge; else if (ST[id].mode === 'float') { ST[id].w = Math.round(d.offsetWidth); } save(); place(id); } };
        head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up); };
      // a resized floating dialog keeps its size
      new ResizeObserver(() => { const s = ST[id]; if (s.mode === 'float' && !s.fold && d.style.display !== 'none' && d.offsetWidth) { const w = Math.round(d.offsetWidth), h = Math.round(d.offsetHeight); if (Math.abs((s.w || 0) - w) > 2 || Math.abs((s.h || 0) - h) > 2) { if (d.style.height !== 'auto' || Math.abs((s.w || 0) - w) > 2) { s.w = w; if (d.style.height !== 'auto') s.h = h; save(); } } } }).observe(d);
      return body; }
    return { add,
      mid(frame) { ifr = frame; mid = E('div', { style: 'flex:1;display:flex;min-height:0;position:relative' }, L, frame, R, hint); setTimeout(() => Object.keys(all).forEach(place), 0); return mid; },
      toggle(id) { set(id, { hide: !ST[id].hide, fold: false }); }, shown(id) { const s = ST[id]; return s && !s.hide && !s.fold; },
      reset() { Object.keys(all).forEach((id) => { ST[id] = { ...defs[id], hide: false }; }); save(); Object.keys(all).forEach(place); } };
  }
  function open(def, after, opt = {}) {
    if (opt.standalone || opt.inline || !def || !def.art || !window.ABD_vector.openInline) return ABD_vector.openInline(def, after, opt);
    close(true);
    const name = def.name || 'art', kind = def.kind || 'design';
    const ifr = E('iframe', { src: ROOT + 'geocraft/index.html#abdg-edit', title: 'GeoCraft: the editor', style: 'flex:1;border:0;min-width:0;background:#fff' });
    const D = dialogs(), side = D.add('preview', '⧉ Group preview', 'The piece live, and beside the art it goes with', { mode: 'right', hide: innerWidth < 1100 }), lib = D.add('library', '📚 Library', 'Parts, your kept pieces, the art library and clip art: click one to put it in the art', { mode: 'left', hide: innerWidth < 1300 }), lay = D.add('layers', '☰ Layers', 'Every part of the art as layers: open groups, show or hide, lock, pick, rename', { mode: 'right' }), info = D.add('details', 'ⓘ Details', 'What you are working on: the art, the picked ones, colours', { mode: 'right' });
    side.style.cssText += ';display:flex;flex-direction:column;gap:8px';
    const say = E('span', { style: 'color:#b9c2d3;font-size:12px;margin-left:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0' }, 'Opening GeoCraft…');
    const b = (lab, tip, f, st = '') => E('button', { type: 'button', title: tip, onclick: f, style: 'height:26px;padding:0 10px;white-space:nowrap;flex:none;border:1px solid #59627a;border-radius:5px;background:#3a4252;color:#fff;cursor:pointer;font:12px system-ui;' + st }, lab);
    let first = '';
    const read = () => { try { return ifr.contentWindow.ABDG_editHost.read(); } catch (e) { return null; } };
    const save = (margins) => { const a = read(); if (!a) return; close(true); if (after) after(a, margins); };
    const cancel = () => { const a = read(); if (a && first && hash(a.body) !== first && !confirm('Close without saving the changes?')) return; close(true); };
    const grpBtn = b('⧉ Group preview', 'Show or hide the piece live beside the art it goes with (a segment in a row, a corner at four corners, the border it is in, the rest of its group)', () => D.toggle('preview'));
    const libBtn = b('📚 Library', 'Show or hide the Library: parts (segments, corners, decorations…), your kept pieces, the art library and clip art', () => { D.toggle('library'); if (D.shown('library')) library(); });
    libBtn.style.cssText += ';background:#facc15;color:#1d2330;border:2px solid #ea580c;font:800 13.5px system-ui;height:34px;padding:0 14px;border-radius:9px';
    const layBtn = b('☰ Layers', 'Show or hide the Layers dialog: every part of the art as layers (open groups, show or hide, lock, pick)', () => D.toggle('layers'));
    const infBtn = b('ⓘ Details', 'Show or hide the Details dialog (size, objects, lines, points, picked, colours)', () => D.toggle('details'));
    // the two ways of working, always in sight: 🔍 View & adjust (settings, finish, before | after) ⇄ ✎ Full editor (every drawing and geometry tool)
    const toView = (opt.back || (def.gen && window.ABD_gen && ABD_gen.viewKept)) ? () => { const a = read(), changed = a && first && hash(a.body) !== first;
        if (changed && confirm('Keep your drawing changes as a new piece before switching? (OK = keep them, Cancel = leave them)')) save(false); else close(true);
        if (opt.back) opt.back(); else { try { const m = ABD_geo.make(def.gen); ABD_gen.viewKept({ id: 'tmp', n: name.replace(/ \(edited\)$/, ''), gen: def.gen, vb: m.vb, body: m.body, css: m.css || '' }); } catch (e) { /* no viewer here */ } } }
      : (!def.gen ? () => { close(true); ABD_vector.openInline(def, after, opt); } : null);
    const seg = (lab, tip, on, f) => E('button', { type: 'button', title: tip, 'aria-pressed': String(on), onclick: on ? null : f, style: `height:34px;padding:0 14px;border:0;font:800 13.5px system-ui;cursor:${on ? 'default' : 'pointer'};background:${on ? '#f97316' : '#facc15'};color:${on ? '#fff' : '#1d2330'}` }, lab);
    const modes = toView ? E('div', { role: 'group', 'aria-label': 'How to work on it', style: 'display:flex;border:2px solid #ea580c;border-radius:9px;overflow:hidden;flex:none;margin-right:8px;box-shadow:0 0 0 2px rgba(250,204,21,.35)' },
      seg(def.gen || opt.back ? '🔍 View & adjust' : '◫ Quick editor', def.gen || opt.back ? 'Switch to View & adjust: its settings, look, colours, finish and before | after (big view, zoom)' : 'Switch to the small quick editor (the art as it was when you opened it here)', false, toView),
      seg('✎ Full editor', 'You are here: every drawing tool, the GEO tools (protractor, compass, ruler, spirograph…) and layers', true)) : null;
    const head = E('div', { style: 'display:flex;align-items:center;gap:6px;height:48px;padding:0 10px;background:#2b313b;color:#fff;font:13px system-ui;flex:none' }, modes,
      E('b', { style: 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:30vw' }, '✎ ' + name), E('span', { style: 'color:#8fd3c7;font-size:12px' }, `${kind === 'seg' ? 'segment' : kind} · GeoCraft`), say,
      E('span', { style: 'flex:1' }), libBtn, layBtn, grpBtn, infBtn, b('⟲ Panels', 'Put the editor’s dialogs back where they started (docked right)', () => D.reset()),
      b('Cancel', 'Close without saving', cancel),
      b(def.gen ? 'Keep it' : 'Save', def.gen ? 'Keep what you made as a new piece (All kept) and go back' : 'Save the art and go back', () => save(false), 'background:#077568;border-color:#077568'),
      kind === 'seg' || kind === 'corner' ? b('Save + margins…', 'Save, then set the art’s margins and repeat unit (the fitter)', () => save(true), 'background:#e6f4f1;color:#1d2330;border-color:#99d5cc') : null);
    const root = E('div', { id: 'abdg-editor', role: 'dialog', 'aria-label': 'Editor: ' + name, style: 'position:fixed;inset:0;z-index:9800;display:flex;flex-direction:column;background:#2b313b' }, head, D.mid(ifr));
    document.body.append(root);
    let last = 0;
    // 📚 Library: everything to put in the art, always one click away (parts, kept, art library, clip art)
    let libTab = 'parts', libBuilt = false; const LIBS = { sec: 0, sub: '', q: '', grp: '', aq: '' };
    const svgUrl = (a) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${[].concat(a.vb).join(' ')}">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`);
    const parseSvg = (txt) => { try { const doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), sv = doc.documentElement; if (!sv || sv.localName !== 'svg') return null;
        let vb = (sv.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); if (vb.length !== 4 || vb.some(isNaN)) vb = [0, 0, parseFloat(sv.getAttribute('width')) || 100, parseFloat(sv.getAttribute('height')) || 100];
        let css = ''; sv.querySelectorAll('style').forEach((st) => { css += st.textContent; st.remove(); }); return { vb, body: sv.innerHTML, css }; } catch (e) { return null; } };
    const gw = () => { try { return ifr.contentWindow; } catch (e) { return null; } };
    const tileBox = () => E('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin-top:6px' });
    const tile = (name, url, onAdd, tip) => { const t = E('button', { type: 'button', title: (tip || name) + ' · click: put it in the art', style: 'display:grid;grid-template-rows:62px auto;gap:2px;padding:4px;border:1px solid #d5dbe5;border-radius:7px;background:#fff;cursor:pointer;font:10.5px system-ui;color:#1d2330;min-width:0', onclick: onAdd },
        E('div', { style: 'background:repeating-conic-gradient(#eef1f6 0 25%,#fff 0 50%) 0 0/10px 10px;border-radius:4px;display:grid;place-items:center;overflow:hidden' }, url ? E('img', { src: url, alt: '', style: 'max-width:100%;max-height:60px', loading: 'lazy' }) : E('span', { style: 'color:#9aa1b2' }, '…')),
        E('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, name)); return t; };
    const added = (n) => { say.textContent = `✓ “${n}” is in the art (picked: move or size it)`; };
    const sel = (opts, val, on, tip) => { const x = E('select', { title: tip, style: 'width:100%;font:12px system-ui;padding:3px;border:1px solid #cfd5e1;border-radius:5px', onchange: () => on(x.value) }); opts.forEach(([v, l]) => x.append(E('option', { value: v, selected: String(v) === String(val) || null }, l))); return x; };
    const inp = (ph, val, on) => { const x = E('input', { type: 'search', placeholder: ph, value: val, style: 'width:100%;box-sizing:border-box;font:12px system-ui;padding:4px 6px;border:1px solid #cfd5e1;border-radius:5px;margin-top:4px' }); let t = 0; x.oninput = () => { clearTimeout(t); t = setTimeout(() => on(x.value), 300); }; return x; };
    async function library() { if (!D.shown('library')) return; const w = gw(); const ready = w && w.ABDG_source && w.ABD_vector && w.ABD_vector.state;
      const tabs = E('div', { role: 'tablist', style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:6px' }, ...[['parts', '🧩 Parts', 'Segments, corners, centres, decorations and every shape from the generator, as live pieces'], ['kept', '⭐ Kept', 'Your kept pieces (All kept)'], ['art', '🖼 Art', 'The art library: the drawings database (line art, colour, artist drawings)'], ['clip', '✂ Clip art', 'Clip art from ClipArtCraft and your pictures']].map(([id, l, tip]) =>
        E('button', { type: 'button', role: 'tab', 'aria-selected': String(libTab === id), title: tip, style: `padding:5px 2px;border-radius:6px;border:1px solid ${libTab === id ? '#ea580c' : '#cfd5e1'};background:${libTab === id ? '#f97316' : '#fff'};color:${libTab === id ? '#fff' : '#1d2330'};font:700 11.5px system-ui;cursor:pointer`, onclick: () => { libTab = id; library(); } }, l)));
      const body = E('div'); lib.replaceChildren(tabs, body);
      if (!ready) { body.append(E('div', { style: 'color:#6b7385' }, 'Waiting for GeoCraft…')); setTimeout(library, 800); return; }
      const S = w.ABDG_source;
      if ((libTab === 'parts' || libTab === 'kept') && !w.ABD_geo) { body.append(E('div', { style: 'color:#6b7385' }, 'Loading the shapes…')); try { await S.loadEngine(); } catch (e) { /* shown below */ } if (!w.ABD_geo) { body.replaceChildren(E('div', { style: 'color:#b42318' }, 'The shapes could not load in the editor.')); return; } body.replaceChildren(); }
      if (libTab === 'parts') {
        let secs = []; try { secs = window.ABD_gen ? [].concat((typeof ABD_gen.sections === 'function' ? ABD_gen.sections() : ABD_gen.sections) || []) : []; } catch (e) { secs = []; } const G = w.ABD_geo;
        const put = (fam) => { const g = S.place(S.fresh(fam), S.labelOf(fam)); if (g) { try { w.ABD_vector.state.api.pick([g]); } catch (e) { /* none */ } added(S.labelOf(fam)); } };
        let fams = [];
        if (LIBS.q.trim()) { const q = LIBS.q.trim().toLowerCase(); fams = Object.keys(G.shapes).filter((f) => (G.shapes[f].l || f).toLowerCase().includes(q) || f.includes(q)).slice(0, 60); }
        else if (secs.length) { const sc = secs[LIBS.sec] || secs[0]; fams = ABD_gen.famsOf(sc, LIBS.sub || '').filter((f) => G.shapes[f]).slice(0, 60); }
        if (secs.length) { const sc = secs[LIBS.sec] || secs[0];
          body.append(sel(secs.map((x, i) => [i, x.name]), LIBS.sec, (v) => { LIBS.sec = +v; LIBS.sub = ''; LIBS.q = ''; library(); }, 'Section'),
            sel([['', 'Every subject']].concat(Object.keys(sc.subjects).map((k) => [k, k])), LIBS.sub, (v) => { LIBS.sub = v; LIBS.q = ''; library(); }, 'Subject')); }
        body.append(inp('Search every shape: rose, corner, line, egg…', LIBS.q, (v) => { LIBS.q = v; library(); }));
        const box = tileBox(); body.append(E('div', { style: 'color:#6b7385;font-size:11px;margin-top:4px' }, fams.length ? `${fams.length}${fams.length === 60 ? '+' : ''} parts · each comes in live (its settings stay editable in Source)` : 'Nothing here: try another word.'), box);
        const tiles = fams.map((f) => { const t = tile(S.labelOf(f), '', () => put(f), G.shapes[f].tip ? `${S.labelOf(f)}: ${G.shapes[f].tip.slice(0, 120)}` : ''); box.append(t); return [f, t]; });
        let i = 0; const next = () => { if (!lib.isConnected || i >= tiles.length || libTab !== 'parts') return; const [f, t] = tiles[i++]; try { const a = G.make({ ...S.fresh(f), trace: [] }); t.querySelector('div').replaceChildren(E('img', { src: svgUrl(a), alt: '', style: 'max-width:100%;max-height:60px' })); } catch (e) { /* leave … */ } setTimeout(next, 0); }; next();
      } else if (libTab === 'kept') {
        const K = (window.ABD_gen && Array.isArray(ABD_gen.kept) ? ABD_gen.kept : []).slice().reverse(); const box = tileBox();
        body.append(E('div', { style: 'color:#6b7385;font-size:11px' }, K.length ? `${K.length} kept pieces · made from settings ones come in live` : 'Nothing kept yet (Keep in the generator or the viewer).'), box);
        K.forEach((k) => box.append(tile(k.n, svgUrl(k), () => { const live = k.gen && k.gen.kind === 'deco' && w.ABD_geo.shapes[k.gen.fam]; const g = live ? S.place(k.gen, k.n) : S.addArt(k, k.n); if (live && g) try { w.ABD_vector.state.api.pick([g]); } catch (e) { /* none */ } if (g) added(k.n); })));
      } else if (libTab === 'art') {
        body.append(E('div', { style: 'color:#6b7385;font-size:11px' }, 'Opening the art library…'));
        if (!window.ABD_artdb) await new Promise((ok) => { const sc = document.createElement('script'); sc.src = ROOT + 'abdcraft/abd-artdb.js?v=20261226-a2'; sc.onload = ok; sc.onerror = ok; document.head.append(sc); });
        let db = null; try { db = await ABD_artdb.open(); } catch (e) { body.replaceChildren(E('div', { style: 'color:#b42318' }, 'The art library could not open here: ' + (e.message || e))); return; }
        if (libTab !== 'art') return;
        const groups = db.groups(), list = LIBS.aq.trim() ? db.search(LIBS.aq, { grp: LIBS.grp, limit: 80 }) : (LIBS.grp ? db.inGroup(LIBS.grp, { limit: 80 }) : db.search('', { limit: 80 }));
        const box = tileBox();
        body.replaceChildren(sel([['', `Every group (${db.info.drawings})`]].concat(groups.map((g) => [g.grp, `${g.grp} (${g.items})`])), LIBS.grp, (v) => { LIBS.grp = v; library(); }, 'Group'),
          inp('Search the art library: basket, owl, rose…', LIBS.aq, (v) => { LIBS.aq = v; library(); }),
          E('div', { style: 'color:#6b7385;font-size:11px;margin-top:4px' }, `${list.length}${list.length === 80 ? '+' : ''} drawings · `, E('a', { href: ROOT + 'abdcraft/artdb.html', target: '_blank', title: 'The whole art library in its own tab: tags, favourites, ClipArtCraft', style: 'color:#0f766e' }, 'open the full library ↗')), box);
        list.forEach((r) => { const a = parseSvg(/^\s*<svg/i.test(r.svg24 || '') ? r.svg24 : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${r.svg24 || ''}</svg>`); if (!a) return; box.append(tile(r.label, svgUrl(a), () => { if (S.addArt(a, r.label)) added(r.label); }, `${r.label} · ${r.grp} · ${r.kind}`)); });
      } else {
        const can = window.CraftClipartPicker && CraftClipartPicker.open;
        body.append(E('div', { style: 'font-size:12px;color:#334;line-height:1.45' }, 'Clip art from the ClipArtCraft library (the server and this browser) and your pictures. The one you choose comes into the art as editable layers.'),
          E('button', { type: 'button', disabled: can ? null : true, title: can ? 'Open the clip-art window' : 'The clip-art window is not on this page', style: 'margin-top:8px;width:100%;padding:9px;border-radius:7px;border:1px solid #ea580c;background:#f97316;color:#fff;font:700 13px system-ui;cursor:pointer', onclick: () => CraftClipartPicker.open({ app: 'ABDGCraft', svg: true, onPick: async (pic) => {
            let a = pic.svg ? parseSvg(pic.svg) : null;
            if (!a && pic.png) { const url = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(pic.png); }); const im = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; }); const W0 = (im && im.naturalWidth) || 100, H0 = (im && im.naturalHeight) || 100; a = { vb: [0, 0, W0, H0], body: `<image href="${url}" width="${W0}" height="${H0}"/>`, css: '' }; }
            if (a && S.addArt(a, pic.name || 'Clip art')) added(pic.name || 'Clip art'); } }) }, '✂ Choose clip art…'));
      } }
    // ☰ Layers: the art's parts as a tree, read from GeoCraft every tick (every SVG is layers)
    let lastL = ''; const LOPEN = new WeakSet(), SEEN = new WeakSet();
    const layers = () => { if (!D.shown('layers')) return; let w = null, W = null; try { w = ifr.contentWindow; W = w.ABD_vector.state; } catch (e) {} if (!W || !W.doc) return;
      W.doc.items.forEach((it) => { if (it.t === 'g' && it.kids && !SEEN.has(it)) { SEEN.add(it); if (W.doc.items.length <= 3) LOPEN.add(it); } });   // a piece that just came in opens: its parts show as layers
      const sig = (L) => L.map((it) => [it.t, it.abdg ? (it.abdg.edit ? 'e' : 'w') : '', it.name || '', it.hide ? 1 : 0, it.lock ? 1 : 0, W.sel.has(it) ? 1 : 0, LOPEN.has(it) ? 1 : 0, it.t === 'g' && it.kids ? sig(it.kids) : 0]);
      const key = JSON.stringify(sig(W.doc.items)); if (key === lastL) return; lastL = key;
      const redraw = () => { lastL = ''; W.VB = W.VB; layers(); };
      const rows = []; const nameOf = (it) => it.name || (it.t === 'g' ? (it.abdg ? 'Live piece' : 'Group') + ` (${it.kids.length})` : it.t === 'path' ? (it.sub && it.sub.length > 1 ? 'Compound path' : 'Path') : it.t === 'text' ? 'Text' : 'Part (kept whole)');
      const ib = (t, tip, on, f) => E('button', { type: 'button', title: tip, style: `border:0;background:none;cursor:pointer;padding:0 1px;font-size:12px;opacity:${on ? 1 : 0.3}`, onclick: (e) => { e.stopPropagation(); f(); } }, t);
      const walk = (L, depth) => [...L].reverse().forEach((it) => { const isG = it.t === 'g' && it.kids && it.kids.length, open = isG && LOPEN.has(it), on = W.sel.has(it);
        const col = it.t === 'path' ? (/^#|^rgb/.test(it.fill || '') ? it.fill : /^#|^rgb/.test(it.stroke || '') ? it.stroke : '#fff') : it.t === 'g' ? '#e2e8f0' : '#fff';
        rows.push(E('div', { title: 'Click: pick it on the art (Shift: add) · double-click the name: rename', style: `display:flex;align-items:center;gap:3px;padding:2px 4px 2px ${3 + depth * 13}px;border-radius:4px;cursor:pointer;background:${on ? '#d7f3ee' : 'none'}`,
            onclick: (e) => { if (!e.shiftKey) W.sel.clear(); on ? W.sel.delete(it) : W.sel.add(it); redraw(); } },
          E('button', { type: 'button', title: isG ? (open ? 'Fold' : 'Open: its parts as layers') : '', style: 'border:0;background:none;width:13px;padding:0;cursor:pointer;color:#4b5363;font-size:10px', onclick: (e) => { e.stopPropagation(); if (isG) { open ? LOPEN.delete(it) : LOPEN.add(it); lastL = ''; layers(); } } }, isG ? (open ? '▾' : '▸') : ''),
          ib('👁', it.hide ? 'Show' : 'Hide', !it.hide, () => { W.api.push && W.api.push(); it.hide = !it.hide || undefined; W.sel.delete(it); redraw(); }),
          ib('🔒', it.lock ? 'Unlock' : 'Lock (can’t be picked on the art)', !!it.lock, () => { it.lock = !it.lock || undefined; W.sel.delete(it); redraw(); }),
          E('span', { style: `width:11px;height:11px;flex:none;border-radius:2px;border:1px solid #b9c0cc;background:${col}` }),
          E('span', { style: 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', ondblclick: (e) => { e.stopPropagation(); const n = prompt('Name', nameOf(it)); if (n != null) { it.name = n || undefined; redraw(); } } }, nameOf(it))));
        if (open) walk(it.kids, depth + 1); });
      walk(W.doc.items, 0);
      const all = (L, f) => L.forEach((x) => { if (x.t === 'g' && x.kids) { f(x); all(x.kids, f); } });
      const livePieces = W.doc.items.filter((it) => it.t === 'g' && it.abdg), whole = (L) => L.reduce((n, x) => n + (x.t === 'raw' ? 1 : x.t === 'g' && x.kids ? whole(x.kids) : 0), 0), nWhole = whole(livePieces), anyEdit = livePieces.some((g) => g.abdg.edit);
      const editRow = livePieces.length && w.ABDG_source && w.ABDG_source.editable ? E('div', { style: 'margin:0 0 6px;padding:5px 6px;border-radius:5px;background:' + (nWhole ? '#fff7e6' : '#eefaf7') + ';font-size:11.5px' },
        nWhole ? `${nWhole} part${nWhole > 1 ? 's are' : ' is'} kept whole (soft shadows): they move and size, but their points can’t be edited. ` : 'Every part is a path you can edit point by point. ',
        E('button', { type: 'button', title: nWhole ? 'Make every part a path you can edit point by point (soft shadows are off while it is like this; the form can bring them back)' : 'Put the soft shadows back (parts with them are kept whole again)', style: 'font:600 11px system-ui;padding:2px 8px;border:1px solid #0d9488;border-radius:4px;background:#0d9488;color:#fff;cursor:pointer', onclick: () => { livePieces.forEach((g) => w.ABDG_source.editable(g, !!nWhole)); lastL = ''; setTimeout(layers, 200); } }, nWhole ? '✎ Make the parts editable' : '◐ Soft shadows back')) : null;
      lay.replaceChildren(E('div', { style: 'display:flex;gap:4px;margin:0 0 5px' },
          E('button', { type: 'button', title: 'Open every group: all the parts as layers', style: 'font:11px system-ui;padding:2px 7px;border:1px solid #cfd5e1;border-radius:4px;background:#fff;cursor:pointer', onclick: () => { all(W.doc.items, (x) => LOPEN.add(x)); lastL = ''; layers(); } }, '▾ Open all'),
          E('button', { type: 'button', title: 'Fold every group', style: 'font:11px system-ui;padding:2px 7px;border:1px solid #cfd5e1;border-radius:4px;background:#fff;cursor:pointer', onclick: () => { all(W.doc.items, (x) => LOPEN.delete(x)); lastL = ''; layers(); } }, '▸ Fold all')),
        ...[editRow].filter(Boolean), ...(rows.length ? rows : [E('div', { style: 'color:#6b7385' }, 'Nothing on the canvas yet.')])); };
    if (!libBuilt) { libBuilt = true; setTimeout(library, 1200); }
    const live = () => { layers(); details(); if (!D.shown('preview')) return; const a0 = read(); if (!a0) return; const a = def.gen ? trim(a0) : a0; const h = hash(a.body + a.vb.join(',')); if (h === last) return; last = h;
      const full = { ...def.art, ...a }, L = [tile('This piece (live)', piece(a.vb, a.body, a.css))];
      if (kind === 'seg') L.push(tile('In a row: do the ends meet?', row(full), true)); if (kind === 'corner') L.push(tile('At all four corners', four(full)));
      const extra = [...(opt.group || []), ...groups.flatMap((f) => { try { return f(def, a) || []; } catch (e) { return []; } })];
      extra.forEach((g) => L.push(tile(g.label || 'Group', piece(g.vb, g.body, g.css), g.wide)));
      side.replaceChildren(...L); };
    // Details: what is in the art and what is picked, read from GeoCraft every tick
    let lastD = '';
    const details = () => { if (!D.shown('details')) return; let W = null; try { W = ifr.contentWindow.ABD_vector.state; } catch (e) {} if (!W || !W.doc) return;
      const P = [], walk = (it) => { if (it.t === 'path') P.push(it); else if (it.t === 'g') it.kids.forEach(walk); }; W.doc.items.forEach(walk);
      const pk = W.doc.items.filter((x) => W.sel.has(x)), PP = []; pk.forEach(function f(it) { if (it.t === 'path') PP.push(it); else if (it.t === 'g') it.kids.forEach(f); });
      const lines = (L) => L.reduce((n, p) => n + p.sub.length, 0), pts = (L) => L.reduce((n, p) => n + p.sub.reduce((m, sp) => m + sp.s.length, 0), 0);
      const cols = [...new Set(P.flatMap((p) => [p.fill, p.stroke]).filter((c) => c && c !== 'none' && !/^url/.test(c)))].slice(0, 24);
      const vb = W.VB || [0, 0, 0, 0], bb = pk.length && W.api.bbOf ? W.api.bbOf(pk) : null, a = read(), changed = a && first && hash(a.body) !== first;
      const key = JSON.stringify([W.doc.items.length, P.length, lines(P), pts(P), pk.length, bb, cols, changed]); if (key === lastD) return; lastD = key;
      const r = (k, v, tip) => E('div', { style: 'display:flex;gap:6px;padding:1px 0', title: tip || '' }, E('span', { style: 'color:#6b7385;width:84px;flex:none' }, k), E('b', { style: 'font-weight:600' }, String(v)));
      const many = P.filter((p) => p.sub.length > 1).length;
      info.replaceChildren(...[r('Art', name), r('Kind', kind === 'seg' ? 'segment' : kind), r('Size', Math.round(vb[2]) + ' × ' + Math.round(vb[3]) + ' px', 'The art box (view box)'),
        r('Objects', W.doc.items.length, 'Top-level objects (a group counts once)'), r('Shapes', P.length, 'Paths, counting the ones inside groups'), r('Lines', lines(P), 'Separate lines and rings inside the shapes'), r('Points', pts(P)),
        many ? E('div', { style: 'color:#9a5b00;margin:3px 0' }, `${many} shape${many === 1 ? ' holds' : 's hold'} more than one line: pick and press Break apart (Ctrl+Shift+B) to edit each alone`) : null,
        E('div', { style: 'border-top:1px solid #dde2ea;margin:5px 0 3px' }),
        pk.length ? r('Picked', pk.length + (pk.length === 1 && pk[0].name ? ' (' + pk[0].name + ')' : '')) : r('Picked', 'nothing'), bb ? r('Box', `${Math.round(bb.x)}, ${Math.round(bb.y)} · ${Math.round(bb.w)} × ${Math.round(bb.h)}`, 'Left, top · width × height of the picked ones') : null,
        pk.length ? r('Lines', lines(PP) + ' in ' + PP.length + ' shape' + (PP.length === 1 ? '' : 's')) : null,
        E('div', { style: 'border-top:1px solid #dde2ea;margin:5px 0 3px' }), E('div', { style: 'color:#6b7385' }, 'Colours'),
        E('div', { style: 'display:flex;flex-wrap:wrap;gap:3px;margin-top:3px' }, ...cols.map((c) => E('span', { title: c, style: `width:16px;height:16px;border-radius:3px;border:1px solid #b9c0cc;background:${c}` }))),
        E('div', { style: 'margin-top:6px;color:' + (changed ? '#9a5b00' : '#0f766e') }, changed ? '● Changed since you opened it' : '✓ No changes yet')].filter(Boolean)); };
    let n = 0; const boot = () => { const w = ifr.contentWindow, H = w && w.ABDG_editHost;
      if (H && H.ready()) { if (def.gen) H.piece(def.gen).then(() => { first = hash(H.read().body); live(); }); else H.load(def.art, name); first = hash(H.read().body); say.textContent = 'all tools · Save brings it back'; live(); cur.timer = setInterval(live, 1200); return; }
      if (n++ < 120) cur.wait = setTimeout(boot, 150); else say.textContent = 'GeoCraft did not start: use Quick editor'; };
    ifr.addEventListener('load', boot);
    const key = (e) => { if (e.key === 'Escape' && document.activeElement !== ifr) cancel(); };
    addEventListener('keydown', key);
    cur = { root, key, timer: 0, wait: 0 };
    return { get doc() { return read(); } };
  }
  function close() { if (!cur) return; clearInterval(cur.timer); clearTimeout(cur.wait); removeEventListener('keydown', cur.key); cur.root.remove(); cur = null; }

  function wrap() { const V = window.ABD_vector; if (!V || V.openInline) return !!V; V.openInline = V.open; V.open = open; return true; }
  function wrapSrc() { const S = window.ABDG_source; if (!S || S.handOffTab) return; S.handOffTab = S.handOff; S.handOff = openGen; }
  wrap(); addEventListener('DOMContentLoaded', () => { wrap(); wrapSrc(); });
  window.ABDG_editor = { open, openGen, close, groups, row, four, trim };
})();

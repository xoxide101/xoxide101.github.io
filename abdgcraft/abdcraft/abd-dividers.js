/* ABDCraft: DIVIDERS. Decorative lines across the page anywhere (top, middle, bottom, the sides, across the centre) that
   do not run into the corners: each one tapers (its pieces shrink towards the ends) and fades into the blank space.
   S.div = [{ st, dir: 'h'|'v', pos: % across the page, len: % of the side, off: shift along (−50..50, 0 = centred),
              sz: size %, taper 0..100, fade 0..100, col, pic (a picture id for the picture style), twin: also the mirror side }]
   ABD_dividers.svg(W, H) draws them (abd-engine.js puts them on the page); Border › Dividers opens the window. */
(function () {
  'use strict';
  if (typeof S === 'undefined' || !window.ABD) return;
  const r = (v) => Math.round(v * 100) / 100;
  const STYLES0 = [
    ['swell', 'Swell rule (thick in the middle)'], ['diamond', 'Double rule, diamond centre'], ['beads', 'Beads that shrink'], ['wave', 'Wave scroll with curls'],
    ['vine', 'Vine with leaves'], ['deco', 'Art deco steps'], ['fleuron', 'Centre fleuron with flourishes'], ['dashes', 'Dashes'], ['hearts', 'Hearts'], ['dots3', 'Dot, dash, dot (Morse-like)'],
    ['pic', 'A picture along the line']];
  const STYLES = window.ABD_divart ? ABD_divart.STYLES : STYLES0;
  const PLACES = { top: ['h', 8], middle: ['h', 50], bottom: ['h', 92], left: ['v', 8], centre: ['v', 50], right: ['v', 92] };
  const DEF = { st: 'swell', dir: 'h', pos: 92, len: 60, off: 0, sz: 100, taper: 80, fade: 60, col: '#2b2118', pic: '', fl: 1, twin: false };

  const body = (d, L, h) => (window.ABD_divart ? ABD_divart.body(d, L, h) : '');   // the drawing is shared (abd-shapes-dividers.js)
  function one(d, i, W, H) { const vert = d.dir === 'v', side = vert ? H : W, L = side * Math.min(96, Math.max(5, d.len)) / 100, h = (typeof IN !== 'undefined' ? IN : 96) * 0.2 * d.sz / 100;
    const along = side / 2 + side * (d.off || 0) / 100, across = (vert ? W : H) * d.pos / 100, cx = vert ? across : along, cy = vert ? along : across, id = 'abdDv' + i;
    const fd = Math.max(0.001, d.fade / 100) * 0.5, g = `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${r(-L / 2)}" y1="0" x2="${r(L / 2)}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${r(fd)}" stop-color="#fff"/><stop offset="${r(1 - fd)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    const m = `<mask id="${id}m" maskUnits="userSpaceOnUse" x="${r(-L / 2 - h * 2)}" y="${r(-h * 3)}" width="${r(L + h * 4)}" height="${r(h * 6)}"><rect x="${r(-L / 2 - h * 2)}" y="${r(-h * 3)}" width="${r(L + h * 4)}" height="${r(h * 6)}" fill="url(#${id}g)"/></mask>`;
    return `<g transform="translate(${r(cx)} ${r(cy)})${vert ? ' rotate(90)' : ''}"><defs>${g}${m}</defs><g mask="url(#${id}m)">${body(d, L, h)}</g></g>`; }
  function svg(W, H) { const L = Array.isArray(S.div) ? S.div : []; let s = ''; L.forEach((d0, i) => { const d = Object.assign({}, DEF, d0); s += one(d, i, W, H); if (d.twin) s += one(Object.assign({}, d, { pos: 100 - d.pos }), i + '_t', W, H); }); return s ? `<g class="abd-dividers">${s}</g>` : ''; }

  // ---- ready sets
  const SETS = {
    'Title and footer rules': [{ st: 'fleuron', dir: 'h', pos: 10, len: 55 }, { st: 'swell', dir: 'h', pos: 90, len: 45 }],
    'Chapter break (middle)': [{ st: 'fleuron', dir: 'h', pos: 50, len: 50, sz: 120 }],
    'Letterhead': [{ st: 'diamond', dir: 'h', pos: 12, len: 70 }, { st: 'dots3', dir: 'h', pos: 92, len: 50, sz: 80 }],
    'Vines up the sides': [{ st: 'vine', dir: 'v', pos: 13, len: 60, twin: true, col: '#3f6b2a' }],
    'Hearts top and bottom': [{ st: 'hearts', dir: 'h', pos: 7, len: 50, twin: true, col: '#b4233c', sz: 80 }],
    'Art deco frame (no corners)': [{ st: 'deco', dir: 'h', pos: 8, len: 50, twin: true, col: '#8a6a1a' }, { st: 'deco', dir: 'v', pos: 12, len: 40, twin: true, col: '#8a6a1a' }],
    'Beads all round (no corners)': [{ st: 'beads', dir: 'h', pos: 10, len: 60, twin: true, sz: 70 }, { st: 'beads', dir: 'v', pos: 12, len: 55, twin: true, sz: 70 }],
    'Wave scrolls': [{ st: 'wave', dir: 'h', pos: 9, len: 55, twin: true, col: '#1e3a8a' }],
  };

  // ---- the window
  const E = (t, a, ...k) => { const e = document.createElement(t); Object.entries(a || {}).forEach(([n, v]) => { if (v == null || v === false) return; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v === true ? '' : v); }); e.append(...k.flat().filter((x) => x != null)); return e; };
  const redraw = () => { if (typeof refresh === 'function') refresh(); };
  const change = (fn) => { if (typeof snap === 'function') snap(); fn(); redraw(); };
  let win = null, sel = 0;
  function open() { if (win) { win.remove(); win = null; } S.div = Array.isArray(S.div) ? S.div : [];
    win = E('div', { class: 'abd-dv', role: 'dialog', 'aria-label': 'Dividers', style: 'position:fixed;right:16px;top:90px;width:340px;max-height:80vh;overflow:auto;background:#fff;border:1px solid #c9cfdc;border-radius:10px;box-shadow:0 8px 30px #0003;z-index:9000;padding:10px;font:12px system-ui' });
    document.body.append(win); paint(); }
  const sl = (label, tip, min, max, val, on, zero) => { const out = E('span', { style: 'width:34px;text-align:right' }, String(val)), inp = E('input', { type: 'range', min, max, value: val, title: tip, 'aria-label': label, style: 'flex:1', oninput: () => { out.textContent = inp.value; on(+inp.value, false); }, onchange: () => on(+inp.value, true) });
    return E('label', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0', title: tip + (zero ? ' (0 = centred)' : '') }, E('span', { style: 'width:64px' }, label), inp, out); };
  function paint() { if (!win) return; const L = S.div; sel = Math.min(sel, Math.max(0, L.length - 1)); const d = L[sel] ? Object.assign({}, DEF, L[sel]) : null;
    const set = (k, v, keep) => { if (!L[sel]) return; if (keep) { if (typeof snap === 'function') snap(); } L[sel][k] = v; redraw(); if (keep) paint(); };
    const live = (k) => (v, keep) => { if (!L[sel]) return; if (keep && typeof snap === 'function') snap(); L[sel][k] = v; redraw(); };
    win.replaceChildren(
      E('div', { style: 'display:flex;align-items:center;gap:6px;margin-bottom:6px' }, E('b', { style: 'flex:1;font-size:13px' }, 'Dividers'), E('button', { class: 'btn', type: 'button', title: 'Close the Dividers window', onclick: () => { win.remove(); win = null; } }, '✕')),
      E('div', { style: 'color:#555;margin-bottom:6px' }, 'Decorative lines across the page that stop short of the corners, tapering and fading into the space.'),
      E('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px' },
        E('button', { class: 'btn', type: 'button', title: 'Add a divider at the bottom', onclick: () => change(() => { L.push({ ...DEF }); sel = L.length - 1; }) || paint() }, '＋ Add'),
        E('select', { title: 'Add a ready set of dividers', 'aria-label': 'Ready sets', onchange: (e) => { const k = e.target.value; e.target.value = ''; if (!SETS[k]) return; change(() => { SETS[k].forEach((x) => L.push({ ...DEF, ...x })); sel = L.length - 1; }); paint(); } },
          E('option', { value: '' }, 'Ready sets…'), Object.keys(SETS).map((k) => E('option', { value: k }, k))),
        L.length ? E('button', { class: 'btn', type: 'button', title: 'Take every divider away', onclick: () => change(() => { L.splice(0); }) || paint() }, 'Clear all') : null),
      L.length ? E('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px' }, L.map((x, i) => E('button', { class: 'btn', type: 'button', title: 'Pick this divider to change it', style: i === sel ? 'background:#ede9fe;border-color:#7c3aed' : '', onclick: () => { sel = i; paint(); } }, `${i + 1} ${(STYLES.find((s) => s[0] === (x.st || 'swell')) || STYLES[0])[1].split(' ')[0]}`))) : E('div', { style: 'color:#888' }, 'No dividers yet: press ＋ Add or pick a ready set.'),
      d ? E('div', {},
        E('label', { style: 'display:flex;gap:6px;align-items:center;margin:3px 0' }, E('span', { style: 'width:64px' }, 'Style'), E('select', { 'aria-label': 'Divider style', style: 'flex:1', onchange: (e) => set('st', e.target.value, true) }, STYLES.map(([v, l]) => E('option', { value: v, selected: d.st === v }, l)))),
        E('div', { style: 'display:flex;gap:3px;flex-wrap:wrap;margin:4px 0' }, E('span', { style: 'width:64px' }, 'Place'), Object.entries(PLACES).map(([k, [dir, pos]]) => E('button', { class: 'btn', type: 'button', title: `Put it ${k === 'centre' ? 'down the centre (up and down)' : k === 'middle' ? 'across the middle' : 'at the ' + k}`, style: d.dir === dir && d.pos === pos ? 'background:#ede9fe' : '', onclick: () => { change(() => { L[sel].dir = dir; L[sel].pos = pos; }); paint(); } }, k))),
        sl('Where', 'How far across the page (%): 0 the edge, 50 the middle', 0, 100, d.pos, live('pos')),
        sl('Length', 'How long, as % of the side (it never reaches the corners)', 5, 96, d.len, live('len')),
        sl('Shift', 'Move it along its line', -50, 50, d.off, live('off'), true),
        sl('Size', 'How thick and how big its pieces are (%)', 30, 250, d.sz, live('sz')),
        sl('Taper', 'How much it narrows (and its pieces shrink) towards the ends', 0, 100, d.taper, live('taper')),
        sl('Fade', 'How far in from each end it fades into the page', 0, 100, d.fade, live('fade')),
        E('label', { style: 'display:flex;gap:6px;align-items:center;margin:3px 0' }, E('span', { style: 'width:64px' }, 'Colour'), E('input', { type: 'color', value: d.col, 'aria-label': 'Divider colour', onchange: (e) => set('col', e.target.value, true) }),
          E('label', { title: 'Also draw it on the opposite side (top ↔ bottom, left ↔ right)', style: 'margin-left:auto' }, E('input', { type: 'checkbox', checked: d.twin || null, onchange: (e) => set('twin', e.target.checked, true) }), ' and the other side')),
        d.st === 'floral' ? (window.ABD_FLORAL ? sl('Border', 'Which of your floral borders (1 to ' + ABD_FLORAL.length + ')', 1, ABD_FLORAL.length, d.fl || 1, live('fl'))
          : E('div', { style: 'color:#b45309;font-size:11px;margin:3px 0' }, 'The floral border pack is not on this copy (abdcraft/packs/floral-borders.js, server only): a plain rule is drawn instead.')) : null,
        d.st === 'pic' ? E('label', { style: 'display:flex;gap:6px;align-items:center;margin:3px 0' }, E('span', { style: 'width:64px' }, 'Picture'), E('select', { 'aria-label': 'Picture along the line', style: 'flex:1', onchange: (e) => set('pic', e.target.value, true) },
          E('option', { value: '' }, 'The first flowing picture'), Object.keys(ICONS).slice(0, 600).map((k) => E('option', { value: k, selected: d.pic === k }, (ICONS[k][0] || k).slice(0, 60))))) : null,
        E('div', { style: 'display:flex;gap:4px;margin-top:6px' },
          E('button', { class: 'btn', type: 'button', title: 'A copy of this divider', onclick: () => { change(() => { L.splice(sel + 1, 0, { ...L[sel] }); sel++; }); paint(); } }, 'Copy'),
          E('button', { class: 'btn', type: 'button', title: 'Take this divider away', onclick: () => { change(() => { L.splice(sel, 1); }); paint(); } }, 'Remove'))) : null); }

  window.ABD_dividers = { svg, open, STYLES, SETS, DEF };
  if (ABD.addCmd) ABD.addCmd('b.dividers', { l: 'Dividers', i: 'lines', tip: 'Decorative lines across the page anywhere (top, middle, bottom, sides) that stop short of the corners, tapering and fading', run: open });
  setTimeout(() => { try { if (ABD.repaint) ABD.repaint(); } catch (e) { /* the ribbon shows it on the next tab change */ } }, 0);   // the Border tab may already be drawn
})();

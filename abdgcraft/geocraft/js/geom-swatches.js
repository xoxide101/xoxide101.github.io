/* GeoCraft Swatches panel (js/geom-swatches.js): Illustrator’s Swatches panel for the one editor.
 *   Fill / Stroke chips pick what a swatch click colours (Shift+click always does the other one, X swaps them, like Illustrator).
 *   Sections: In this drawing (every colour the art already uses, so a pack stays in its own colours), Basics (greys + a hue
 *   ring in three strengths), Gradients (two-colour fades, linear or radial), the art-media sets from craft-colors.js, and
 *   My swatches (＋ adds the current colour; right-click one to remove it; kept in this browser).
 * A click colours the picked shapes and also becomes the colour for the next shapes drawn. Works in both workspaces:
 * docked in the right column in Essentials, a floating panel in Classic. */
(function () {
  'use strict';
  const MINE = 'geocraft-my-swatches';
  const GREYS = ['#000000', '#1d2330', '#3a4150', '#5b6473', '#7f8796', '#a6adb9', '#c9ced6', '#e4e7ec', '#f4f5f8', '#ffffff'];
  const hsl = (h, s, l) => { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
  const HUES = [0, 25, 45, 60, 90, 130, 165, 190, 215, 245, 280, 320];   // 12 a row: fits the panel width
  const RING = [[90, 30], [80, 48], [70, 70]].map(([s, l]) => HUES.map((h) => hsl(h, s, l)));
  const GRADS = [['Sunset', '#f43f5e', '#fde047'], ['Gold', '#8a5a12', '#ffe58a'], ['Ocean', '#0b3d91', '#5eead4'], ['Forest', '#14532d', '#a3e635'], ['Dusk', '#311042', '#fb923c'],
    ['Silver', '#5b6473', '#f4f5f8'], ['Rose', '#9d174d', '#fbcfe8'], ['Sky', '#2563eb', '#e0f2fe'], ['Ember', '#7f1d1d', '#fbbf24'], ['Mint', '#065f46', '#d1fae5'], ['Fade to clear', '#1d2330', '#ffffff00']];
  let target = 'fill', el = null, body = null, docKey = '', usedRow = null;
  const st = () => window.ABD_vector && ABD_vector.state;
  const mine = () => { try { return JSON.parse(localStorage.getItem(MINE) || '[]'); } catch (e) { return []; } };
  const paths = (it, out = []) => { if (!it) return out; if (it.t === 'path') out.push(it); else if (it.t === 'g') it.kids.forEach((k) => paths(k, out)); return out; };
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); Object.entries(a).forEach(([n, v]) => { if (v == null) return; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v); }); k.forEach((c) => c != null && e.append(c)); return e; };

  function apply(col, which, grad) {
    const W = st(); if (!W) return; const w = which || target, picked = [...W.sel];
    if (w === 'fill') { W.paint.fill = grad ? grad[0] : col; } else W.paint.stroke = col;
    if (picked.length) { W.api.push(); picked.forEach((it) => paths(it).forEach((p) => {
      if (w === 'fill') { if (grad) { p.fill = grad[0]; p.grad = { t: grad[2] || 'l', a: 0, c1: grad[0], c2: grad[1], id: (p.grad && p.grad.id) || 'sw' + Math.random().toString(36).slice(2, 9) }; } else { p.fill = col; delete p.grad; } }
      else { p.stroke = col; if (col !== 'none' && !p.sw) p.sw = 1; } })); W.api.draw(); }
    chips(); }

  function sw(col, tip, onclick, extra) {
    const none = col === 'none', b = E('button', { type: 'button', title: tip, class: 'gc-sw' + (none ? ' none' : ''), style: none ? '' : `background:${col}` });
    b.onclick = (e) => onclick(e); if (extra) extra(b); return b; }
  const solid = (c, name) => sw(c, `${name ? name + ' · ' : ''}${c}: click colours the ${target}, Shift+click the ${target === 'fill' ? 'stroke' : 'fill'}`, (e) => apply(c, e.shiftKey ? (target === 'fill' ? 'stroke' : 'fill') : target));

  function used() { const W = st(); if (!W) return []; const set = new Map(); const walk = (it) => { if (!it) return; if (it.t === 'g') it.kids.forEach(walk); else if (it.t === 'path') { [it.fill, it.stroke].forEach((c) => { if (c && c !== 'none' && /^#|^rgb/.test(c)) set.set(c.toLowerCase(), (set.get(c.toLowerCase()) || 0) + 1); }); } }; W.doc.items.forEach(walk); return [...set.entries()].sort((a, b) => b[1] - a[1]).slice(0, 48).map((x) => x[0]); }

  // only this row follows the drawing (rebuilding the whole panel under the pointer would swallow a click)
  function fillUsed() { if (!usedRow) return; const u = used(); docKey = u.join(','); usedRow.replaceChildren(...u.map((c) => solid(c, 'In this drawing')), ...(u.length ? [] : [E('span', { class: 'gc-sw-note' }, 'No colours yet')])); }
  let fc = null, sc = null;
  function chips() { const W = st(); if (!fc || !W) return; const f = W.paint.fill, s = W.paint.stroke;
    fc.style.background = f && f !== 'none' ? f : ''; fc.classList.toggle('none', !f || f === 'none'); sc.style.borderColor = s && s !== 'none' ? s : '#c3c9d3'; sc.classList.toggle('none', !s || s === 'none');
    fc.classList.toggle('on', target === 'fill'); sc.classList.toggle('on', target === 'stroke'); }

  function render() {
    if (!body) return; body.innerHTML = '';
    const sec = (title, tip, ...kids) => { body.append(E('div', { class: 'gc-sw-h', title: tip }, title), E('div', { class: 'gc-sw-row' }, ...kids)); };
    sec('In this drawing', 'Every colour the drawing already uses, most used first: keeps a pack in its own colours'); usedRow = body.lastChild; fillUsed();
    sec('Basics', 'Greys, then a hue ring dark, mid and light', sw('none', 'None: no fill (or no stroke)', () => apply('none')), ...GREYS.map((c) => solid(c)));
    RING.forEach((r) => body.lastChild.after(E('div', { class: 'gc-sw-row' }, ...r.map((c) => solid(c)))));
    sec('Gradients', 'Two-colour fades for the fill (click = straight, Shift+click = round from the middle)', ...GRADS.map(([n, a, b]) => sw(`linear-gradient(90deg,${a},${b})`, `${n}: ${a} → ${b} (Shift+click: radial)`, (e) => apply(null, 'fill', [a, b, e.shiftKey ? 'r' : 'l']))));
    (window.CraftMedia ? CraftMedia.sets : []).forEach((set) => sec(`${set.icon || ''} ${set.name}`, set.about || set.name, ...set.colours.map(([n, c]) => solid(c, `${set.name} ${n}`))));
    const add = E('button', { type: 'button', class: 'gc-sw add', title: 'Add the current fill (or stroke) colour to My swatches' }, '＋');
    add.onclick = () => { const W = st(); const c = W && (target === 'fill' ? W.paint.fill : W.paint.stroke); if (!c || c === 'none') return; const m = mine(); if (!m.includes(c)) { m.push(c); localStorage.setItem(MINE, JSON.stringify(m)); } render(); };
    sec('My swatches', 'Your own colours, kept in this browser. Right-click one to remove it', ...mine().map((c) => sw(c, `${c}: click to use · right-click to remove`, (e) => apply(c, e.shiftKey ? (target === 'fill' ? 'stroke' : 'fill') : target), (b) => { b.oncontextmenu = (e) => { e.preventDefault(); localStorage.setItem(MINE, JSON.stringify(mine().filter((x) => x !== c))); render(); }; })), add);
    chips(); }

  function build() {
    if (el) return;
    const css = E('style', {}, `#gc-sw-panel{user-select:none;position:fixed;right:30px;top:180px;width:270px;max-height:calc(100vh - 230px);overflow:auto;background:#fff;border:1px solid #c7ced8;border-radius:8px;box-shadow:0 10px 28px rgba(15,23,42,.22);z-index:600;font:12px system-ui;color:#1d2330}
      #gc-sw-panel .gc-sw-hd{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid #e3e7ee;font-weight:700;color:#0f766e;position:sticky;top:0;background:#fff;z-index:1}
      #gc-sw-panel .gc-sw-x{margin-left:auto;border:0;background:none;cursor:pointer;font-size:14px;color:#64748b}
      .gc-sw-chips{position:relative;width:38px;height:34px;flex:none}
      .gc-sw-chips button{position:absolute;width:22px;height:22px;border-radius:3px;cursor:pointer;padding:0}
      .gc-sw-fc{left:0;top:0;border:1px solid #64748b;z-index:2}.gc-sw-sc{left:12px;top:10px;border:5px solid #1d2330;background:#fff!important;z-index:1}
      .gc-sw-chips button.on{outline:2px solid #0d9488;outline-offset:1px;z-index:3}
      .gc-sw-h{padding:8px 10px 3px;font-weight:600;color:#4a5266}
      .gc-sw-row{display:flex;flex-wrap:wrap;gap:3px;padding:0 10px 2px}
      .gc-sw{width:19px;height:19px;border:1px solid rgba(15,23,42,.22);border-radius:3px;cursor:pointer;padding:0;flex:none}
      .gc-sw:hover{transform:scale(1.25);box-shadow:0 2px 6px rgba(0,0,0,.25);position:relative;z-index:2}
      .gc-sw.none,.gc-sw-chips button.none{background:linear-gradient(135deg,#fff 45%,#e11d48 45%,#e11d48 55%,#fff 55%)!important}
      .gc-sw.add{background:#f1f5f9;color:#0f766e;font:700 13px/1 system-ui}
      .gc-sw-note{color:#94a3b8;font-size:11px}`);
    document.head.appendChild(css);
    fc = E('button', { type: 'button', class: 'gc-sw-fc', title: 'Fill: swatch clicks colour the inside (X swaps fill and stroke)' }); fc.onclick = () => { target = 'fill'; render(); };
    sc = E('button', { type: 'button', class: 'gc-sw-sc', title: 'Stroke: swatch clicks colour the outline (X swaps fill and stroke)' }); sc.onclick = () => { target = 'stroke'; render(); };
    const x = E('button', { type: 'button', class: 'gc-sw-x', title: 'Close Swatches' }, '✕'); x.onclick = () => { if (window.GeoDock && document.body.classList.contains('gc-ws-ess')) GeoDock.minimizeToWallTab(el); else el.style.display = 'none'; };
    body = E('div', { style: 'padding-bottom:10px' });
    el = E('aside', { id: 'gc-sw-panel', style: 'display:none', 'aria-label': 'Swatches' }, E('div', { class: 'gc-sw-hd' }, E('div', { class: 'gc-sw-chips' }, sc, fc), E('span', {}, '▦ Swatches'), x), body);
    document.body.appendChild(el);
    addEventListener('keydown', (e) => { if (e.key.toLowerCase() !== 'x' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !el || el.style.display === 'none') return; target = target === 'fill' ? 'stroke' : 'fill'; chips(); }, true);
    setInterval(() => { if (!el || el.offsetWidth === 0) return; if (used().join(',') !== docKey) fillUsed(); chips(); }, 700);
  }
  function show() { build(); if (el.dataset.gcWallTabbed === '1' && window.GeoDock) GeoDock.expandFromWallTab(el); el.style.display = ''; render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.GeoSwatches = { show, render, apply };
})();

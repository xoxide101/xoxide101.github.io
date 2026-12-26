/* GeoCraft workspaces (js/geom-workspace.js): the Illustrator / VectorCraft way of laying out the same tools.
 *   Essentials: a slim top (menus + the Control bar for what is picked), the tool column on the left, the drawing in the
 *               middle with nothing floating over it, and ONE panel column on the right chosen from an icon strip
 *               (Properties & Layers, Line weight, Transform, Shape Lab, Strokes, Filters, Export, Math…), like Illustrator’s
 *               docked panels. The big ribbon is one click away (▤ Ribbon) and pushes the drawing down while it is open.
 *   Classic:    GeoCraft as it was: the 4-row ribbon, floating panels and the coloured wall tabs.
 * Nothing is swapped: every panel is the same panel; this file only places them. The choice is kept per browser. */
(function () {
  'use strict';
  const KEY = 'geocraft-workspace', RKEY = 'geocraft-ws-ribbon';
  const MENU_H = 26, SUB_H = 28, RIB_H = 174, STATUS_H = 28, STRIP_W = 38, PANEL_W = 300;
  const MANAGED = ['gc-props-panel', 'gc-sw-panel', 'gc-sy-panel', 'gc-lw-dlg', 'gc-xform-dlg', 'gc-lab', 'gc-export-dlg', 'gc-math-dlg', 'gc-canvas-dlg', 'gc-vtool-hud', 'gc-ext-hud', 'gc-trim-hud', 'gc-pin-hud', 'gc-sym-hud', 'gc-vpro-hud', 'gc-wave-hud'];
  // the icon strip, top to bottom: the panels used most first (Illustrator order: Properties, Layers, Stroke, Transform…)
  const ICONS = [
    { act: 'ribbon', i: '▤', t: 'Show or hide the big ribbon (Draw & Media, Gears, Drafting, Cut/Trim, Shape Lab); the drawing moves down while it is open' },
    { sep: 1 },
    { k: 'gc-props-panel', i: '◈', t: 'Properties & Layers: fill, stroke, appearance, arrange and the layer list' },
    { lay: 1, i: '☰', t: 'Layers: the layer list (show/hide, lock, rename, pick); opens Properties at its Layers part' },
    { k: 'gc-sw-panel', fn: () => window.GeoSwatches && GeoSwatches.show(), i: '◐', t: 'Swatches: colours in this drawing, basics, gradients, art media and your own (X swaps fill and stroke)' },
    { k: 'gc-sy-panel', fn: () => window.GeoSymbols && GeoSymbols.show(), i: '❖', t: 'Symbols: save picked shapes once, place copies, redefine to update every copy (corners, repeats, stamps)' },
    { k: 'gc-lw-dlg', i: '≡', t: 'Line weight: from .05 hairline to bold' },
    { k: 'gc-xform-dlg', open: 'gc-sub-xform', i: '⤢', t: 'Transform: position, size, turn and shear by numbers' },
    { k: 'gc-canvas-dlg', open: 'gc-sub-canvas', i: '▭', t: 'Artboard: size, paper and grid' },
    { sep: 1 },
    { k: 'gc-lab', i: '⬡', t: 'Shape Lab: formula shapes, strokes, fractals, text, parts, stencils, Spirograph, symmetry, layers, library, recipes' },
    { tab: 'pt-spiro', k: 'gc-vtool-hud', i: '⚙', t: 'Spirograph and gears' },
    { tab: 'pt-fractal', i: '❄', t: 'Fractal Lab' },
    { tab: 'pt-wave', k: 'gc-wave-hud', i: '∿', t: 'Wave physics: waveforms that follow a path' },
    { tab: 'pt-fill', k: 'gc-vpro-hud', i: '▦', t: 'Fill space: Live Paint between shapes' },
    { tab: 'pt-draft', i: '📐', t: 'Drafting: compass, protractor, rulers, set squares and stencils' },
    { sep: 1 },
    { tab: 'pt-strokes', i: '✒', t: 'Strokes: calligraphy and natural media' },
    { tab: 'pt-filters', i: '✦', t: 'Filters: non-destructive looks and gradients' },
    { k: 'gc-math-dlg', i: '∑', t: 'Math inspector: page, object and segment numbers' },
    { k: 'gc-export-dlg', i: '⇪', t: 'Export studio: SVG + math, PNG, JPG and more' },
    { sep: 1 },
    { act: 'classic', i: '⇄', t: 'Switch to the GeoCraft classic workspace (floating panels and wall tabs); come back from View › Workspace' },
  ];
  let mode = localStorage.getItem(KEY) || 'essentials', ribbon = localStorage.getItem(RKEY) === '1', strip = null, sel = null, ribBtn = null, shown = [];
  const $ = (id) => document.getElementById(id);
  const vis = (el) => !!el && el.isConnected && el.dataset.gcWallTabbed !== '1' && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.offsetWidth > 0;
  const top = () => (mode === 'essentials' && !ribbon ? MENU_H + SUB_H : RIB_H);

  function css() {
    if ($('gc-ws-css')) return;
    const s = document.createElement('style'); s.id = 'gc-ws-css';
    const dock = MANAGED.map((id) => `body.gc-ws-ess #${id}:not([data-gc-wall-tabbed="1"])`).join(',\n');
    s.textContent = `
      body.gc-ws-ess:not(.gc-ws-rib) #gc-tab-strip, body.gc-ws-ess:not(.gc-ws-rib) #gc-rib-shell { display: none !important; }
      body.gc-ws-ess:not(.gc-ws-rib) #gc-ribbon-wrap { height: ${MENU_H + SUB_H}px !important; }
      body.gc-ws-ess .gc-wall-rail { visibility: hidden !important; pointer-events: none !important; }
      ${dock} {
        position: fixed !important; left: auto !important; right: 0 !important; top: var(--gc-ws-top) !important; bottom: ${STATUS_H}px !important;
        width: ${PANEL_W}px !important; height: auto !important; max-height: none !important; transform: none !important;
        border-radius: 0 !important; margin: 0 !important; z-index: 610 !important; overflow: auto !important; box-shadow: none !important;
        border-top: 0 !important; border-right: 0 !important; border-bottom: 0 !important; }
      #gc-ws-strip { position: fixed; right: ${PANEL_W}px; top: var(--gc-ws-top); bottom: ${STATUS_H}px; width: ${STRIP_W}px; z-index: 612;
        background: #2b313b; border-left: 1px solid #434e5e; border-right: 1px solid #434e5e; display: none; flex-direction: column; align-items: center; gap: 3px; padding: 6px 0; overflow-y: auto; scrollbar-width: none; }
      body.gc-ws-ess #gc-ws-strip { display: flex; }
      #gc-ws-strip button { width: 30px; height: 30px; border: 0; border-radius: 6px; background: transparent; color: #cfd8e3; font: 16px/1 system-ui; cursor: pointer; flex: none; }
      #gc-ws-strip button:hover { background: #3d4757; color: #fff; }
      #gc-ws-strip button.on { background: #0d9488; color: #fff; box-shadow: inset 3px 0 0 #5eead4; }
      #gc-ws-strip hr { width: 22px; border: 0; border-top: 1px solid #4b5566; margin: 3px 0; flex: none; }
      #gc-ws-empty { position: fixed; right: 0; top: var(--gc-ws-top); bottom: ${STATUS_H}px; width: ${PANEL_W}px; z-index: 605; background: #f4f5f8; border-left: 1px solid #c7ced8;
        display: none; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #64748b; font: 12px system-ui; text-align: center; padding: 20px; }
      body.gc-ws-ess #gc-ws-empty { display: flex; }
      #gc-ws-pick { margin-left: auto; height: 20px; border-radius: 4px; border: 1px solid #556275; background: #353e4b; color: #e2e8f0; font: 600 11px system-ui; padding: 0 4px; cursor: pointer; }
      #gc-ws-rib { height: 20px; margin-left: 6px; border-radius: 4px; border: 1px solid #556275; background: #353e4b; color: #e2e8f0; font: 600 11px system-ui; padding: 0 8px; cursor: pointer; display: none; }
      body.gc-ws-ess #gc-ws-rib { display: inline-block; }
      body.gc-ws-ess.gc-ws-rib #gc-ws-rib { background: #0d9488; border-color: #5eead4; }`;
    document.head.appendChild(s);
  }

  function build() {
    if (strip) return;
    strip = document.createElement('div'); strip.id = 'gc-ws-strip'; strip.setAttribute('role', 'toolbar'); strip.setAttribute('aria-label', 'Panels');
    ICONS.forEach((c) => {
      if (c.sep) { strip.appendChild(document.createElement('hr')); return; }
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c.i; b.title = c.t; b.setAttribute('aria-label', c.t); b.dataset.k = c.k || ''; b.dataset.tab = c.tab || '';
      b.onclick = () => (c.act === 'ribbon' ? toggleRibbon() : c.act === 'classic' ? setMode('classic') : c.lay ? layers() : openPanel(c)); strip.appendChild(b); c.btn = b; });
    const empty = document.createElement('div'); empty.id = 'gc-ws-empty';
    empty.innerHTML = '<div style="font-size:28px;opacity:.5">◈</div><b style="color:#334155">No panel open</b><div>Pick one from the icon strip on the left of this column. Every panel opens here, one at a time, so nothing covers the drawing.</div>';
    document.body.append(empty, strip);
    const mb = $('gc-menubar');
    if (mb) {
      sel = document.createElement('select'); sel.id = 'gc-ws-pick'; sel.title = 'Workspace: how the panels are laid out (the tools are the same in both)';
      sel.innerHTML = '<option value="essentials">Workspace: Essentials (Illustrator-style)</option><option value="classic">Workspace: GeoCraft classic</option>';
      sel.onchange = () => setMode(sel.value);
      ribBtn = document.createElement('button'); ribBtn.type = 'button'; ribBtn.id = 'gc-ws-rib'; ribBtn.textContent = '▤ Ribbon'; ribBtn.title = 'Show or hide the big ribbon (Draw & Media, Gears, Drafting, Cut/Trim, Shape Lab); the drawing moves down while it is open';
      ribBtn.onclick = toggleRibbon;
      mb.append(sel, ribBtn);
    }
  }

  function wallTab(id) { return document.querySelector(`.gc-wall-tab[data-gc-tab-for="${id}"]`); }
  function minimize(id) { const el = $(id); if (el && vis(el) && window.GeoDock) GeoDock.minimizeToWallTab(el); }
  function openPanel(c) {
    if (mode !== 'essentials') return;
    const el = c.k && $(c.k);
    if (el && vis(el)) { minimize(c.k); tick(); return; }            // a second click closes it, like Illustrator’s icon panels
    MANAGED.forEach((id) => { if (id !== c.k) minimize(id); });
    if (c.fn) c.fn();
    else if (el && el.dataset.gcWallTabbed === '1' && window.GeoDock) GeoDock.expandFromWallTab(el);
    else if (c.tab) { const t = wallTab(c.tab); if (t) t.click(); }
    else if (c.open && $(c.open)) $(c.open).click();
    else if (el) { const t = wallTab(c.k); if (t) t.click(); else { el.style.display = ''; el.hidden = false; } }
    else { const t = wallTab(c.k); if (t) t.click(); }
    shown = MANAGED.filter((id) => vis($(id))); tick();
  }

  // Layers: Properties opened (or kept open) and scrolled so its Layers part is at the top
  function layers() { const el = $('gc-props-panel'); if (!el || !vis(el)) openPanel(ICONS.find((x) => x.k === 'gc-props-panel'));
    setTimeout(() => { const p = $('gc-props-panel'); if (!p) return; const h = [...p.querySelectorAll('div,span,b')].find((e) => /^Layers \(\d+\)/.test(e.textContent.trim()) && e.children.length < 3); if (h) { const box = p.getBoundingClientRect(), r = h.getBoundingClientRect(); let sc = h.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; if (sc && sc !== document.body) sc.scrollTop += r.top - Math.max(box.top, sc.getBoundingClientRect().top) - 6; } }, 120); }
  function place() {
    const W = window.ABD_vector && ABD_vector.state, t = top();
    document.documentElement.style.setProperty('--gc-ws-top', t + 'px');
    if (W && W.root && W.root.style.position === 'fixed') {
      const want = mode === 'essentials' ? { top: t + 'px', right: (PANEL_W + STRIP_W) + 'px' } : { top: RIB_H + 'px', right: '0px' };
      if (W.root.style.top !== want.top) W.root.style.top = want.top;
      if (W.root.style.right !== want.right) W.root.style.right = want.right;
    }
  }

  // one panel at a time: whichever opened last (from a menu, a ribbon button or the strip) stays, the others fold away
  function tick() {
    place();
    if (mode !== 'essentials') return;
    const now = MANAGED.filter((id) => vis($(id)));
    if (now.length > 1) { const fresh = now.filter((id) => !shown.includes(id)), keep = fresh.length ? fresh[fresh.length - 1] : now[now.length - 1]; now.forEach((id) => { if (id !== keep) minimize(id); }); shown = [keep]; }
    else shown = now;
    ICONS.forEach((c) => { if (!c.btn) return; let on = c.k ? shown.includes(c.k) : false; if (!on && c.tab) { const t = wallTab(c.tab); on = !!(t && t.classList.contains('is-open')); } if (c.act === 'ribbon') on = ribbon; c.btn.classList.toggle('on', on); });
  }

  function apply() {
    document.body.classList.toggle('gc-ws-ess', mode === 'essentials');
    document.body.classList.toggle('gc-ws-rib', mode === 'essentials' && ribbon);
    if (sel) sel.value = mode;
    if (mode === 'essentials') { const now = MANAGED.filter((id) => vis($(id))); if (now.length > 1) now.slice(1).forEach(minimize); shown = MANAGED.filter((id) => vis($(id))); }
    tick();
    if (window.ABD_vector && ABD_vector.state && ABD_vector.state.api) { try { ABD_vector.state.api.draw(); } catch (e) { /* not open yet */ } }
    window.dispatchEvent(new Event('resize'));
  }
  function toggleRibbon() { ribbon = !ribbon; localStorage.setItem(RKEY, ribbon ? '1' : '0'); apply(); }
  function setMode(m) { mode = m === 'classic' ? 'classic' : 'essentials'; localStorage.setItem(KEY, mode); apply(); }

  function start() { css(); build(); apply(); setInterval(tick, 400); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 300)); else setTimeout(start, 300);
  window.GeoWorkspace = { setMode, toggleRibbon, get mode() { return mode; }, get ribbon() { return ribbon; }, openPanel: (k) => { const c = ICONS.find((x) => x.k === k || x.tab === k); if (c) openPanel(c); }, ICONS };
})();

/* ABDGCraft dialogs (shared/abdg-dialogs.js): every big window (View, Kept, Sheet, Originals, Shape maker, Recipes, Maths, Placement…)
 * becomes movable and dockable, without changing the code that builds it.
 *   the grip at the top centre (or any empty spot in the top strip): drag to move; drop at the left / right screen edge = dock to that half,
 *   at the top edge = full screen.  Buttons on the grip: ◧ dock left · ❐ centre (as it opened) · ◨ dock right · ⛶ full screen.
 *   Once moved or docked the dimmed backdrop clears and lets clicks through, so the page behind stays usable beside the window.
 *   Resize from the bottom-right corner. Each window’s place is kept per kind (its name’s first word) in this browser.
 * The one editor (#abdg-editor) has its own dialogs and is left alone; small pop-ups (under 320 × 200) too, and windows that already fill the whole screen (their own bar stays clear). */
(function () {
  'use strict';
  const KEY = 'abdg-dialog-places', TOP = 0;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const keep = (k, v) => { const all = load(); if (v) all[k] = v; else delete all[k]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };
  const kindOf = (d) => ((d.getAttribute('aria-label') || 'Window').trim().split(/\s+/)[0] || 'Window').replace(/[^\w-]/g, '');
  const css = `.abdg-dg-grip{position:absolute;top:3px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:1px;padding:1px 4px;border-radius:9px;background:rgba(100,116,139,.16);z-index:50;opacity:.55;transition:opacity .15s;user-select:none;touch-action:none}
    [data-abdg-dg]:hover>.abdg-dg-grip,.abdg-dg-grip:hover{opacity:1;background:rgba(13,148,136,.16)}
    .abdg-dg-grip .h{cursor:grab;padding:0 5px;color:#64748b;font:12px/16px system-ui;letter-spacing:-1px}
    .abdg-dg-grip button{border:0;background:transparent;width:20px;height:17px;padding:0;border-radius:5px;cursor:pointer;font:12px/16px system-ui;color:#475569}
    .abdg-dg-grip button:hover,.abdg-dg-grip button.on{background:#0d9488;color:#fff}
    .abdg-dg-hint{position:fixed;z-index:2147483000;background:rgba(13,148,136,.18);border:2px dashed #0d9488;pointer-events:none;display:none;border-radius:6px}`;
  let hint = null;
  const isField = (t) => t.closest('button,input,select,textarea,a,label,summary,[contenteditable],[draggable="true"],svg,canvas,img,.stage,.abd-kw-grid');

  function freeBackdrop(d) { const bg = d.parentElement; if (!bg || bg === document.body) return; const cs = getComputedStyle(bg); if (cs.position !== 'fixed') return;
    if (!bg.dataset.abdgDgBg) { bg.dataset.abdgDgBg = '1'; bg.dataset.abdgDgOld = bg.style.background || ''; }
    bg.style.background = 'transparent'; bg.style.pointerEvents = 'none'; d.style.pointerEvents = 'auto'; }
  function restoreBackdrop(d) { const bg = d.parentElement; if (!bg || !bg.dataset.abdgDgBg) return; bg.style.background = bg.dataset.abdgDgOld; bg.style.pointerEvents = ''; }

  function apply(d, p) {
    const g = d.querySelector(':scope>.abdg-dg-grip'); if (g) g.querySelectorAll('button[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === p.mode));
    if (!p || p.mode === 'centre') { ['position', 'left', 'top', 'width', 'height', 'maxWidth', 'maxHeight', 'margin', 'right', 'bottom'].forEach((k) => { d.style[k] = d.dataset['abdgDg' + k] ?? ''; }); restoreBackdrop(d); return; }
    const W = innerWidth, H = innerHeight;
    let r = p.mode === 'left' ? { x: 0, y: TOP, w: Math.round(W / 2), h: H - TOP } : p.mode === 'right' ? { x: Math.round(W / 2), y: TOP, w: W - Math.round(W / 2), h: H - TOP } : p.mode === 'full' ? { x: 0, y: TOP, w: W, h: H - TOP } : { x: p.x, y: p.y, w: p.w, h: p.h };
    r.w = Math.max(320, Math.min(W, r.w)); r.h = Math.max(160, Math.min(H, r.h)); r.x = Math.max(-r.w + 120, Math.min(W - 120, r.x)); r.y = Math.max(0, Math.min(H - 40, r.y));
    Object.assign(d.style, { position: 'fixed', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', maxWidth: 'none', maxHeight: 'none', margin: '0', right: 'auto', bottom: 'auto' });
    freeBackdrop(d);
  }
  function set(d, p) { apply(d, p); keep(kindOf(d), p && p.mode !== 'centre' ? p : null); }

  function enhance(d) {
    if (d.dataset.abdgDg || d.closest('#abdg-editor')) return; const r = d.getBoundingClientRect(); if (r.width < 320 || r.height < 200) return;
    if (d.hasAttribute('data-abdg-nodock') || (r.width >= document.documentElement.clientWidth - 8 && r.height >= document.documentElement.clientHeight - 8)) return;   // already the whole window (a viewer with its own bar): nothing to move or dock, and the grip would cover its buttons
    d.dataset.abdgDg = '1';
    ['position', 'left', 'top', 'width', 'height', 'maxWidth', 'maxHeight', 'margin', 'right', 'bottom'].forEach((k) => { d.dataset['abdgDg' + k] = d.style[k] || ''; });
    if (getComputedStyle(d).position === 'static') d.style.position = 'relative';
    if (getComputedStyle(d).overflow === 'visible') d.style.overflow = 'hidden';
    d.style.resize = 'both';
    const B = (m, t, tip) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m; b.textContent = t; b.title = tip; b.onclick = (e) => { e.stopPropagation(); set(d, m === 'centre' ? { mode: 'centre' } : { mode: m }); }; return b; };
    const h = document.createElement('span'); h.className = 'h'; h.textContent = '⠿⠿'; h.title = 'Drag to move this window · drop at the left or right edge to dock it there, at the top for full screen';
    const grip = document.createElement('div'); grip.className = 'abdg-dg-grip';
    grip.append(B('left', '◧', 'Dock on the left half (the page stays usable beside it)'), h, B('centre', '❐', 'Back to the middle, as it opened'), B('right', '◨', 'Dock on the right half'), B('full', '⛶', 'Full screen'));
    d.prepend(grip);
    // the grip must never sit on the window's own controls: if it would, give it a thin strip of its own above them
    const clear = () => { if (d.dataset.abdgStrip) return; const G = grip.getBoundingClientRect(), hit = [...d.querySelectorAll('button,input,select,textarea,a,[role=button],[tabindex]')].some((el) => { if (grip.contains(el)) return false; const r = el.getBoundingClientRect(); return r.width && r.right > G.left && r.left < G.right && r.bottom > G.top && r.top < G.bottom + 2; });
      if (hit) { const cs = getComputedStyle(d); d.dataset.abdgStrip = '1'; d.style.boxSizing = 'border-box'; d.style.paddingTop = (parseFloat(cs.paddingTop) || 0) + 22 + 'px'; } };
    [0, 120, 500, 1500].forEach((t) => setTimeout(clear, t));   // again once the window has its contents and size
    const start = (e) => { if (e.button) return; const R = d.getBoundingClientRect(), fromGrip = e.target === h;
      if (!fromGrip && (e.clientY - R.top > 34 || isField(e.target) || e.target.closest('.abdg-dg-grip'))) return;
      e.preventDefault(); const dx = e.clientX - R.left, dy = e.clientY - R.top, sx = e.clientX, sy = e.clientY; let moved = false, edge = '';
      const mv = (ev) => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; moved = true; h.style.cursor = 'grabbing';
        apply(d, { mode: 'free', x: ev.clientX - dx, y: ev.clientY - dy, w: R.width, h: R.height });
        edge = ev.clientX < 24 ? 'left' : ev.clientX > innerWidth - 24 ? 'right' : ev.clientY < 12 ? 'full' : '';
        if (!hint) { hint = document.createElement('div'); hint.className = 'abdg-dg-hint'; document.body.append(hint); }
        hint.style.display = edge ? 'block' : 'none'; if (edge) Object.assign(hint.style, edge === 'left' ? { left: '0', top: '0', width: '50vw', height: '100vh' } : edge === 'right' ? { left: '50vw', top: '0', width: '50vw', height: '100vh' } : { left: '0', top: '0', width: '100vw', height: '100vh' }); };
      const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); h.style.cursor = ''; if (hint) hint.style.display = 'none'; if (!moved) return;
        if (edge) set(d, { mode: edge }); else { const Q = d.getBoundingClientRect(); set(d, { mode: 'free', x: Math.round(Q.left), y: Math.round(Q.top), w: Math.round(Q.width), h: Math.round(Q.height) }); } };
      addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); };
    d.addEventListener('pointerdown', start);
    // resized by its corner: keep the new size (and leave the backdrop free)
    let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { const p = load()[kindOf(d)]; if (!p || p.mode !== 'free') { if (d.style.position !== 'fixed') return; } const Q = d.getBoundingClientRect(); if (!Q.width) return;
      if (d.style.position === 'fixed' && (!p || Math.abs(p.w - Q.width) > 3 || Math.abs(p.h - Q.height) > 3)) { const np = { mode: 'free', x: Math.round(Q.left), y: Math.round(Q.top), w: Math.round(Q.width), h: Math.round(Q.height) }; if (!p || p.mode === 'free') keep(kindOf(d), np); } }, 250); }).observe(d);
    const saved = load()[kindOf(d)]; if (saved) apply(d, saved);
  }
  function scan(root) { (root.matches && root.matches('[role="dialog"]') ? [root] : []).concat([...(root.querySelectorAll ? root.querySelectorAll('[role="dialog"]') : [])]).forEach((d) => requestAnimationFrame(() => enhance(d))); }
  function boot() { document.head.append(Object.assign(document.createElement('style'), { textContent: css })); scan(document.body);
    new MutationObserver((M) => M.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n)))).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', () => document.querySelectorAll('[data-abdg-dg]').forEach((d) => { const p = load()[kindOf(d)]; if (p && p.mode !== 'free') apply(d, p); })); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.ABDG_dialogs = { reset: () => { try { localStorage.removeItem(KEY); } catch (e) {} document.querySelectorAll('[data-abdg-dg]').forEach((d) => apply(d, { mode: 'centre' })); } };
})();

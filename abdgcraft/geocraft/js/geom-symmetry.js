/* GeoCraft Live Multi-Axis Symmetry & Kaleidoscope Mirror Studio (js/geom-symmetry.js)
 *  - Freely movable Symmetry Center Hub (drag anywhere — snaps to object centers or works outside artboard!)
 *  - 6 Symmetry Modes: Mirror H (2-way), Mirror V (2-way), 4-Way Quad, 6-Fold, 8-Fold, 12-Fold Kaleidoscope
 *  - Optional Reflect Alternating (true mirror kaleidoscope) + Live Auto-Mirror on every newly drawn stroke/shape!
 *  - Every mirrored copy is a real, individually selectable, snippable, morphable vector path.
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  const state = {
    active: false,
    mode: 'k6',         // 'h' | 'v' | 'quad' | 'k6' | 'k8' | 'k12'
    cx: 400, cy: 400,
    reflectAlt: true,   // true mirror kaleidoscope on odd sectors
    autoMirror: false,  // auto-mirror every newly drawn item live!
  };

  let overlayG = null, boundSv = null, hudEl = null, hudMin = false;
  let draggingHub = false, lastDocCount = 0;

  function svgPt(e) {
    const W = getW();
    if (!W || !W.sv) return { x: 0, y: 0 };
    const r = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
  }

  function mirrorItems(targets) {
    const W = getW();
    if (!W || !targets || !targets.length) return toast('Select 1+ shapes or lines first.');
    W.api.push();
    const created = [];
    const { cx, cy, mode, reflectAlt } = state;

    const addCopy = (orig, fn) => {
      const cp = clone(orig);
      fn(cp);
      cp._symGen = true;
      W.doc.items.push(cp);
      created.push(cp);
    };

    targets.forEach((orig) => {
      if (mode === 'h') {
        addCopy(orig, (c) => W.api.xform(c, W.api.sc(-1, 1, cx, cy)));
      } else if (mode === 'v') {
        addCopy(orig, (c) => W.api.xform(c, W.api.sc(1, -1, cx, cy)));
      } else if (mode === 'quad') {
        addCopy(orig, (c) => W.api.xform(c, W.api.sc(-1, 1, cx, cy)));
        addCopy(orig, (c) => W.api.xform(c, W.api.sc(1, -1, cx, cy)));
        addCopy(orig, (c) => W.api.xform(c, W.api.sc(-1, -1, cx, cy)));
      } else {
        const folds = mode === 'k12' ? 12 : mode === 'k8' ? 8 : 6;
        for (let k = 1; k < folds; k++) {
          const ang = (k / folds) * Math.PI * 2;
          addCopy(orig, (c) => {
            if (reflectAlt && k % 2 === 1) W.api.xform(c, W.api.sc(-1, 1, cx, cy));
            W.api.xform(c, W.api.rot(ang, cx, cy));
          });
        }
      }
    });
    lastDocCount = W.doc.items.length;
    W.api.pick([...targets, ...created]);
    toast(`Mirrored ${targets.length} item(s) across ${mode.toUpperCase()} symmetry (${created.length} new editable paths)!`);
  }

  function ensureOverlay() {
    const W = getW(); if (!W || !W.sv) return null;
    if (overlayG && overlayG.isConnected) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-sym-layer';
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  function renderOverlay() {
    const g = ensureOverlay(); if (!g) return;
    const W = getW(); if (!W) return;
    if (!state.active) { g.innerHTML = ''; return; }
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    const { cx, cy, mode } = state;
    const span = 1200;
    let html = '';

    // Calm Blue/Purple Symmetry Axes
    const drawAxis = (deg) => {
      const rad = (deg * Math.PI) / 180;
      const dx = Math.cos(rad) * span, dy = Math.sin(rad) * span;
      html += `<line x1="${r2(cx - dx)}" y1="${r2(cy - dy)}" x2="${r2(cx + dx)}" y2="${r2(cy + dy)}" stroke="#818cf8" stroke-opacity="0.52" stroke-width="${1.1 * u}" stroke-dasharray="${6 * u} ${4 * u}" pointer-events="none"/>`;
    };
    if (mode === 'h') drawAxis(90);
    else if (mode === 'v') drawAxis(0);
    else if (mode === 'quad') { drawAxis(0); drawAxis(90); }
    else {
      const folds = mode === 'k12' ? 12 : mode === 'k8' ? 8 : 6;
      for (let k = 0; k < folds / 2; k++) drawAxis((k * 180) / (folds / 2) - 90);
    }
    // Movable Symmetry Center Hub (Cyan/Lime)
    html += `<circle data-sym-hub="1" cx="${r2(cx)}" cy="${r2(cy)}" r="${7.5 * u}" fill="#2e3744" stroke="#4ade80" stroke-width="${2.2 * u}" style="cursor:move"><title>Symmetry Hub (${Math.round(cx)}, ${Math.round(cy)}) — drag anywhere!</title></circle>`;
    html += `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${2.4 * u}" fill="#22d3ee" pointer-events="none"/>`;
    html += `<text x="${r2(cx + 11 * u)}" y="${r2(cy - 8 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#818cf8" pointer-events="none">✳ ${mode.toUpperCase()} Hub (${Math.round(cx)}, ${Math.round(cy)})</text>`;
    g.innerHTML = html;
  }

  function bindEvents() {
    const W = getW(); if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;
    W.sv.addEventListener('pointerdown', (e) => {
      if (!state.active || e.button !== 0) return;
      if (!e.target.closest('[data-sym-hub]')) return;
      e.stopPropagation(); e.preventDefault();
      draggingHub = true;
      W.sv.setPointerCapture(e.pointerId);
    }, true);
    W.sv.addEventListener('pointermove', (e) => {
      if (!state.active || !draggingHub) return;
      e.stopPropagation();
      const p = svgPt(e);
      state.cx = Math.round(p.x);
      state.cy = Math.round(p.y);
      renderOverlay();
    }, true);
    W.sv.addEventListener('pointerup', () => {
      if (draggingHub) { draggingHub = false; renderHud(); }
    }, true);
  }

  function renderHud() {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-sym-hud';
      hudEl.style.cssText = 'position:fixed;bottom:34px;left:50%;transform:translateX(-50%);z-index:637;background:#2f3743;color:#eef2f7;border:1px solid #4ade80;border-radius:9px;display:none;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.46);font:11.5px system-ui;max-width:95vw;overflow:hidden';
      document.body.appendChild(hudEl);
    }
    if (!state.active) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = '';

    const hd = document.createElement('div');
    hd.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 10px;background:#262d37;border-bottom:1px solid #475569;user-select:none;';
    hd.innerHTML = `<strong style="color:#4ade80">✳ Live Multi-Axis Symmetry &amp; Kaleidoscope</strong>`;
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:4px;';
    const minB = document.createElement('button'); minB.type = 'button'; minB.className = 'gc-btn sm'; minB.textContent = hudMin ? '▢' : '—';
    minB.onclick = () => { hudMin = !hudMin; renderHud(); };
    const xB = document.createElement('button'); xB.type = 'button'; xB.className = 'gc-btn sm'; xB.textContent = '✕';
    xB.onclick = () => setActive(false);
    acts.append(minB, xB); hd.appendChild(acts); hudEl.appendChild(hd);
    if (hudMin) return;

    const body = document.createElement('div');
    body.style.cssText = 'padding:8px 11px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;';
    const mkSel = (lbl, opts, val, on) => {
      const l = document.createElement('label'); l.className = 'gc-in-lbl'; l.append(document.createTextNode(lbl));
      const s = document.createElement('select'); s.className = 'gc-sel'; s.style.height = '24px';
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === val) o.selected = true; s.appendChild(o); });
      s.onchange = () => { on(s.value); renderOverlay(); };
      l.appendChild(s); return l;
    };
    const mkB = (txt, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn' + (pri ? ' pri' : ''); b.textContent = txt; b.onclick = fn; return b; };

    body.append(
      mkSel('Mode:', [
        ['h', 'Mirror Horizontal (2×)'],
        ['v', 'Mirror Vertical (2×)'],
        ['quad', '4-Way Quad'],
        ['k6', '6-Fold Kaleidoscope'],
        ['k8', '8-Fold Kaleidoscope'],
        ['k12', '12-Fold Kaleidoscope'],
      ], state.mode, (v) => { state.mode = v; }),
      mkB(state.reflectAlt ? 'Reflect Alt ON' : 'Rotate Only', () => { state.reflectAlt = !state.reflectAlt; renderHud(); }, state.reflectAlt),
      mkB(state.autoMirror ? '⚡ Auto-Mirror ON' : '⚡ Auto-Mirror OFF', () => {
        state.autoMirror = !state.autoMirror;
        const W = getW(); if (W) lastDocCount = W.doc.items.length;
        renderHud();
        toast(state.autoMirror ? 'Auto-Mirror Live ON — every new stroke/shape mirrors automatically!' : 'Auto-Mirror OFF.');
      }, state.autoMirror),
      mkB('⊕ Center Hub', () => { const W = getW(); const VB = W ? W.VB : [0, 0, 800, 800]; state.cx = VB[0] + VB[2] / 2; state.cy = VB[1] + VB[3] / 2; renderOverlay(); }),
      mkB('✳ Mirror Selected Now', () => { const W = getW(); mirrorItems(W && W.sel.size ? [...W.sel] : []); }, true)
    );
    hudEl.appendChild(body);
  }

  function setActive(on) {
    const want = (on == null) ? !state.active : !!on;
    state.active = want;
    const W = getW();
    if (want) {
      if (W) lastDocCount = W.doc.items.length;
      bindEvents();
      toast('✳ Live Symmetry Studio ON — drag hub anywhere, click Mirror Selected or enable Auto-Mirror!');
    }
    renderOverlay();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
  }

  // Watch for newly drawn items when Auto-Mirror Live is enabled!
  setInterval(() => {
    if (!state.active) return;
    bindEvents();
    const W = getW();
    if (W && W.sv && (!overlayG || !overlayG.isConnected || W.sv.lastChild !== overlayG)) renderOverlay();
    if (state.autoMirror && W && W.doc && W.doc.items.length > lastDocCount) {
      const added = W.doc.items.slice(lastDocCount).filter((x) => !x._symGen);
      lastDocCount = W.doc.items.length;
      if (added.length) mirrorItems(added);
    } else if (W && W.doc) {
      lastDocCount = W.doc.items.length;
    }
  }, 240);

  window.GeoSymmetry = {
    state,
    setActive,
    mirrorItems,
    isActive: () => state.active,
  };
})();

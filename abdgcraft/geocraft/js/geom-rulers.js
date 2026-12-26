/* GeoCraft Always-On Precision Rulers, Movable 0,0 Origin & Selection Margin Highlights (js/geom-rulers.js)
 * Modeled after PressCraft & ABDCraft:
 *  - Top horizontal & Left vertical rulers docked to the canvas viewport
 *  - Draggable 0,0 Origin corner box (drag onto canvas to relocate 0,0; double-click to toggle corner/center)
 *  - Right-click either ruler to switch units: px, in, mm, cm, pt
 *  - Live cursor ticks + amber/teal selection margin highlights on both rulers
 *  - Subtle 0,0 axis lines & 1-2-3-4 page margin indicators on the canvas */
(function () {
  'use strict';

  const r2 = (v) => Math.round(v * 100) / 100;
  const UNITS = {
    px: { label: 'px', perPx: 1,         major: 100, minor: 20,  dec: 0 },
    in: { label: 'in', perPx: 1 / 96,    major: 1,   minor: 0.25, dec: 2 },
    mm: { label: 'mm', perPx: 25.4 / 96, major: 20,  minor: 5,   dec: 1 },
    cm: { label: 'cm', perPx: 2.54 / 96, major: 2,   minor: 0.5, dec: 2 },
    pt: { label: 'pt', perPx: 72 / 96,   major: 72,  minor: 18,  dec: 1 },
  };

  const state = {
    visible: true,
    unit: 'px',
    originX: 0,      // movable 0,0 origin in artboard px
    originY: 0,
    marginPx: 80,    // artboard margin guide inset (px) — 5% of 1600×1600 baseline
    cursorX: null,   // live cursor in artboard px
    cursorY: null,
    draggingOrigin: false,
  };

  let wrapEl = null, cornerEl = null, topCvs = null, leftCvs = null, ctxMenu = null;
  let boundSv = null;

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function fmtUnit(pxVal) {
    const u = UNITS[state.unit] || UNITS.px;
    return (pxVal * u.perPx).toFixed(u.dec);
  }

  function ensureDom() {
    if (wrapEl) return;
    wrapEl = document.createElement('div');
    wrapEl.id = 'gc-rulers-wrap';
    wrapEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:220;';

    cornerEl = document.createElement('button');
    cornerEl.type = 'button';
    cornerEl.id = 'gc-origin-box';
    cornerEl.title = 'Drag onto canvas to move (0,0) zero-origin · Double-click to toggle Top-Left / Center · Right-click for units';
    cornerEl.textContent = '⊕0,0';
    cornerEl.style.cssText = 'position:fixed;width:30px;height:30px;padding:0;border:0;border-right:2px solid #475569;border-bottom:2px solid #475569;background:linear-gradient(180deg,#c5cdd8,#aeb7c4);color:#0f172a;font:800 10px/1 ui-monospace,Consolas,system-ui;cursor:crosshair;pointer-events:auto;z-index:225;display:flex;align-items:center;justify-content:center;';

    topCvs = document.createElement('canvas');
    topCvs.id = 'gc-ruler-top';
    topCvs.title = 'Horizontal Ruler — right-click to change units (px, in, mm, cm, pt)';
    topCvs.style.cssText = 'position:fixed;height:30px;background:#b8c0cc;border-bottom:2px solid #475569;pointer-events:auto;cursor:context-menu;z-index:222;';

    leftCvs = document.createElement('canvas');
    leftCvs.id = 'gc-ruler-left';
    leftCvs.title = 'Vertical Ruler — right-click to change units (px, in, mm, cm, pt)';
    leftCvs.style.cssText = 'position:fixed;width:30px;background:#b8c0cc;border-right:2px solid #475569;pointer-events:auto;cursor:context-menu;z-index:222;';

    wrapEl.append(cornerEl, topCvs, leftCvs);
    document.body.appendChild(wrapEl);

    // Drag 0,0 origin from corner box onto canvas
    cornerEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      state.draggingOrigin = true;
      cornerEl.setPointerCapture(e.pointerId);
    });
    cornerEl.addEventListener('pointermove', (e) => {
      if (!state.draggingOrigin) return;
      const p = clientToArt(e.clientX, e.clientY);
      if (p) {
        state.originX = Math.round(p.x);
        state.originY = Math.round(p.y);
        const W = getW(); if (W && W.api) W.api.draw();
        drawRulers();
        updateReadout();
      }
    });
    cornerEl.addEventListener('pointerup', () => {
      if (!state.draggingOrigin) return;
      state.draggingOrigin = false;
      if (window.GeoCraft && window.GeoCraft.toast) {
        window.GeoCraft.toast(`Zero-origin (0,0) moved to (${state.originX}, ${state.originY}) px`);
      }
    });
    cornerEl.addEventListener('dblclick', () => {
      const W = getW();
      const VB = W ? W.VB : [0, 0, 800, 800];
      if (state.originX === 0 && state.originY === 0) {
        state.originX = Math.round(VB[0] + VB[2] / 2);
        state.originY = Math.round(VB[1] + VB[3] / 2);
      } else {
        state.originX = 0; state.originY = 0;
      }
      if (W && W.api) W.api.draw();
      drawRulers();
      updateReadout();
      if (window.GeoCraft && window.GeoCraft.toast) {
        window.GeoCraft.toast(`Zero-origin (0,0) → (${state.originX}, ${state.originY}) px`);
      }
    });

    // Right-click unit context menu on rulers or corner box
    const openUnitMenu = (e) => {
      e.preventDefault();
      showUnitMenu(e.clientX, e.clientY);
    };
    topCvs.addEventListener('contextmenu', openUnitMenu);
    leftCvs.addEventListener('contextmenu', openUnitMenu);
    cornerEl.addEventListener('contextmenu', openUnitMenu);
  }

  function showUnitMenu(x, y) {
    if (!ctxMenu) {
      ctxMenu = document.createElement('div');
      ctxMenu.id = 'gc-unit-menu';
      ctxMenu.style.cssText = 'position:fixed;z-index:950;background:#1a2028;border:1px solid #0d9488;border-radius:7px;padding:4px;min-width:165px;box-shadow:0 12px 30px rgba(0,0,0,.45);display:none;color:#f1f5f9;font:12px system-ui;';
      document.body.appendChild(ctxMenu);
      document.addEventListener('pointerdown', (e) => {
        if (ctxMenu && !ctxMenu.contains(e.target)) ctxMenu.style.display = 'none';
      });
    }
    ctxMenu.innerHTML = '';
    const mkItem = (txt, active, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = (active ? '✓ ' : '   ') + txt;
      b.style.cssText = 'display:block;width:100%;text-align:left;padding:5px 10px;border:0;border-radius:4px;background:transparent;color:#f1f5f9;cursor:pointer;font:600 11.5px system-ui;';
      b.onmouseenter = () => { b.style.background = '#077568'; };
      b.onmouseleave = () => { b.style.background = 'transparent'; };
      b.onclick = () => { ctxMenu.style.display = 'none'; fn(); };
      return b;
    };
    Object.entries(UNITS).forEach(([k, u]) => {
      ctxMenu.appendChild(mkItem(`Units: ${u.label}`, state.unit === k, () => setUnit(k)));
    });
    const sep = document.createElement('div');
    sep.style.cssText = 'height:1px;background:#33404f;margin:4px 0;';
    ctxMenu.appendChild(sep);
    ctxMenu.appendChild(mkItem('Reset (0,0) to Top-Left', false, () => setOrigin(0, 0)));
    ctxMenu.appendChild(mkItem('Move (0,0) to Center', false, () => {
      const W = getW(), VB = W ? W.VB : [0, 0, 800, 800];
      setOrigin(Math.round(VB[0] + VB[2] / 2), Math.round(VB[1] + VB[3] / 2));
    }));
    ctxMenu.style.left = Math.min(window.innerWidth - 180, x) + 'px';
    ctxMenu.style.top = Math.min(window.innerHeight - 220, y) + 'px';
    ctxMenu.style.display = 'block';
  }

  function setUnit(u) {
    if (!UNITS[u]) return;
    state.unit = u;
    drawRulers();
    updateReadout();
    const W = getW(); if (W && W.api) W.api.draw();
    if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(`Ruler units switched to ${u}.`);
  }

  function setOrigin(x, y) {
    state.originX = Math.round(x);
    state.originY = Math.round(y);
    drawRulers();
    updateReadout();
    const W = getW(); if (W && W.api) W.api.draw();
  }

  function clientToArt(cx, cy) {
    const W = getW();
    if (!W || !W.sv) return null;
    const rect = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    if (!rect.width || !rect.height || !vb.width) return null;
    return {
      x: vb.x + ((cx - rect.left) / rect.width) * vb.width,
      y: vb.y + ((cy - rect.top) / rect.height) * vb.height,
    };
  }

  function bindCanvasCursor() {
    const W = getW();
    if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;
    W.sv.addEventListener('pointermove', (e) => {
      const p = clientToArt(e.clientX, e.clientY);
      if (p) {
        state.cursorX = p.x;
        state.cursorY = p.y;
        drawRulers();
        updateReadout();
      }
    });
  }

  function getActiveHighlightBox(W) {
    // Prefer selected canvas objects; if none selected and Spirograph is active, highlight outer track bounds!
    if (W && W.sel && W.sel.size > 0 && W.api && W.api.bbOf) {
      const b = W.api.bbOf([...W.sel]);
      if (b) return b;
    }
    const VT = window.GeomVirtualTools;
    if (VT && VT.state && VT.state.active === 'spiro') {
      const sp = VT.state.spiro;
      return { x: sp.cx - sp.rx, y: sp.cy - sp.ry, w: sp.rx * 2, h: sp.ry * 2 };
    }
    return null;
  }

  function updateReadout() {
    const el = document.getElementById('gc-ruler-readout');
    if (!el) return;
    const u = UNITS[state.unit] || UNITS.px;
    const cx = state.cursorX != null ? fmtUnit(state.cursorX - state.originX) : '—';
    const cy = state.cursorY != null ? fmtUnit(state.cursorY - state.originY) : '—';
    const ox = fmtUnit(state.originX), oy = fmtUnit(state.originY);
    el.textContent = `0,0:(${ox},${oy}) · X:${cx} Y:${cy} ${u.label}`;
  }

  function drawRulers() {
    ensureDom();
    if (!state.visible) { wrapEl.style.display = 'none'; return; }
    const W = getW();
    if (!W || !W.sv) return;
    const rect = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    if (!rect.width || !rect.height || !vb.width) return;

    wrapEl.style.display = 'block';
    const R = 30;
    const dpr = window.devicePixelRatio || 1;
    const topW = Math.max(40, Math.round(rect.width - R));
    const leftH = Math.max(40, Math.round(rect.height - R));

    cornerEl.style.left = Math.round(rect.left) + 'px';
    cornerEl.style.top = Math.round(rect.top) + 'px';

    topCvs.style.left = Math.round(rect.left + R) + 'px';
    topCvs.style.top = Math.round(rect.top) + 'px';
    topCvs.style.width = topW + 'px';
    if (topCvs.width !== Math.round(topW * dpr) || topCvs.height !== Math.round(R * dpr)) {
      topCvs.width = Math.round(topW * dpr);
      topCvs.height = Math.round(R * dpr);
    }

    leftCvs.style.left = Math.round(rect.left) + 'px';
    leftCvs.style.top = Math.round(rect.top + R) + 'px';
    leftCvs.style.height = leftH + 'px';
    if (leftCvs.width !== Math.round(R * dpr) || leftCvs.height !== Math.round(leftH * dpr)) {
      leftCvs.width = Math.round(R * dpr);
      leftCvs.height = Math.round(leftH * dpr);
    }

    const u = UNITS[state.unit] || UNITS.px;
    const scaleX = rect.width / vb.width;
    const scaleY = rect.height / vb.height;
    const artToTopPx = (ax) => (ax - vb.x) * scaleX - R;
    const artToLeftPx = (ay) => (ay - vb.y) * scaleY - R;
    const hi = getActiveHighlightBox(W);

    // ---- Draw Top Horizontal Ruler (High-Contrast Middle-Grey Silver + Thicker Ticks + Larger Bold Numbers!) ----
    const tc = topCvs.getContext('2d');
    tc.save();
    tc.scale(dpr, dpr);
    const tg = tc.createLinearGradient(0, 0, 0, R);
    tg.addColorStop(0, '#c6ced8');
    tg.addColorStop(1, '#adb6c4');
    tc.fillStyle = tg;
    tc.fillRect(0, 0, topW, R);

    // Selection / Active Outer Shape Margin Highlight on Top Ruler
    if (hi) {
      const hx0 = artToTopPx(hi.x), hx1 = artToTopPx(hi.x + hi.w), hxc = artToTopPx(hi.x + hi.w / 2);
      tc.fillStyle = 'rgba(37, 99, 235, 0.22)';
      tc.fillRect(hx0, 0, Math.max(2, hx1 - hx0), R);
      tc.fillStyle = '#0284c7';
      tc.fillRect(hx0 - 1.5, 0, 3, R);
      tc.fillStyle = '#d97706';
      tc.fillRect(hx1 - 1.5, 0, 3, R);
      tc.fillStyle = '#059669';
      tc.beginPath(); tc.moveTo(hxc, R); tc.lineTo(hxc - 5, R - 8); tc.lineTo(hxc + 5, R - 8); tc.closePath(); tc.fill();
    }

    // Choose readable major step based on zoom
    let majorU = u.major;
    while (majorU / u.perPx * scaleX < 58) majorU *= 2;
    while (majorU / u.perPx * scaleX > 170 && majorU > u.minor) majorU /= 2;
    const minorU = majorU / 5;

    const minU = (vb.x - state.originX) * u.perPx;
    const maxU = (vb.x + vb.width - state.originX) * u.perPx;
    const startU = Math.floor(minU / minorU) * minorU;

    tc.font = '800 11.5px ui-monospace, Consolas, system-ui, sans-serif';
    for (let v = startU; v <= maxU + minorU; v += minorU) {
      const artX = state.originX + v / u.perPx;
      const sx = Math.round(artToTopPx(artX)) + 0.5;
      if (sx < -24 || sx > topW + 24) continue;
      const isZero = Math.abs(v) < minorU * 0.1;
      const isMaj = Math.abs(Math.round(v / majorU) * majorU - v) < minorU * 0.15;
      tc.beginPath();
      tc.lineWidth = isZero ? 2.6 : isMaj ? 2.0 : 1.25;
      tc.strokeStyle = isZero ? '#0369a1' : isMaj ? '#0f172a' : '#334155';
      tc.moveTo(sx, R);
      tc.lineTo(sx, isZero ? 2 : isMaj ? 9 : 19);
      tc.stroke();
      if (isMaj || isZero) {
        tc.fillStyle = isZero ? '#0369a1' : '#0f172a';
        tc.fillText(Number(v.toFixed(u.dec)).toString(), sx + 3, 13);
      }
    }
    // Live cursor tick on top ruler (Thick High-Contrast Crimson)
    if (state.cursorX != null) {
      const csx = artToTopPx(state.cursorX);
      if (csx >= 0 && csx <= topW) {
        tc.strokeStyle = '#e11d48';
        tc.lineWidth = 2.6;
        tc.beginPath(); tc.moveTo(csx, 0); tc.lineTo(csx, R); tc.stroke();
      }
    }
    tc.restore();

    // ---- Draw Left Vertical Ruler (High-Contrast Middle-Grey Silver) ----
    const lc = leftCvs.getContext('2d');
    lc.save();
    lc.scale(dpr, dpr);
    const lg = lc.createLinearGradient(0, 0, R, 0);
    lg.addColorStop(0, '#c6ced8');
    lg.addColorStop(1, '#adb6c4');
    lc.fillStyle = lg;
    lc.fillRect(0, 0, R, leftH);

    if (hi) {
      const hy0 = artToLeftPx(hi.y), hy1 = artToLeftPx(hi.y + hi.h), hyc = artToLeftPx(hi.y + hi.h / 2);
      lc.fillStyle = 'rgba(37, 99, 235, 0.22)';
      lc.fillRect(0, hy0, R, Math.max(2, hy1 - hy0));
      lc.fillStyle = '#0284c7';
      lc.fillRect(0, hy0 - 1.5, R, 3);
      lc.fillStyle = '#d97706';
      lc.fillRect(0, hy1 - 1.5, R, 3);
      lc.fillStyle = '#059669';
      lc.beginPath(); lc.moveTo(R, hyc); lc.lineTo(R - 8, hyc - 5); lc.lineTo(R - 8, hyc + 5); lc.closePath(); lc.fill();
    }

    const minUy = (vb.y - state.originY) * u.perPx;
    const maxUy = (vb.y + vb.height - state.originY) * u.perPx;
    const startUy = Math.floor(minUy / minorU) * minorU;

    lc.font = '800 11.5px ui-monospace, Consolas, system-ui, sans-serif';
    for (let v = startUy; v <= maxUy + minorU; v += minorU) {
      const artY = state.originY + v / u.perPx;
      const sy = Math.round(artToLeftPx(artY)) + 0.5;
      if (sy < -24 || sy > leftH + 24) continue;
      const isZero = Math.abs(v) < minorU * 0.1;
      const isMaj = Math.abs(Math.round(v / majorU) * majorU - v) < minorU * 0.15;
      lc.beginPath();
      lc.lineWidth = isZero ? 2.6 : isMaj ? 2.0 : 1.25;
      lc.strokeStyle = isZero ? '#0369a1' : isMaj ? '#0f172a' : '#334155';
      lc.moveTo(R, sy);
      lc.lineTo(isZero ? 2 : isMaj ? 9 : 19, sy);
      lc.stroke();
      if (isMaj || isZero) {
        lc.save();
        lc.translate(13, sy - 3);
        lc.rotate(-Math.PI / 2);
        lc.fillStyle = isZero ? '#0369a1' : '#0f172a';
        lc.fillText(Number(v.toFixed(u.dec)).toString(), 0, 0);
        lc.restore();
      }
    }
    if (state.cursorY != null) {
      const csy = artToLeftPx(state.cursorY);
      if (csy >= 0 && csy <= leftH) {
        lc.strokeStyle = '#e11d48';
        lc.lineWidth = 2.6;
        lc.beginPath(); lc.moveTo(0, csy); lc.lineTo(R, csy); lc.stroke();
      }
    }
    lc.restore();
  }

  // SVG Guides injected into ABD_vector's canvas: Movable (0,0) axes + 1-2-3-4 Page Margin Frame
  function extraOriginGuides(VB, V, u) {
    if (!state.visible) return '';
    const [bx, by, bw, bh] = VB;
    const m = state.marginPx;
    let out = '<g pointer-events="none">';
    // Page Margin Box + 1 (Top), 2 (Right), 3 (Bottom), 4 (Left) Larger Crisp Margin Badges
    if (m > 0 && bw > m * 2 && bh > m * 2) {
      out += `<rect x="${r2(bx + m)}" y="${r2(by + m)}" width="${r2(bw - m * 2)}" height="${r2(bh - m * 2)}" fill="none" stroke="#4f46e5" stroke-opacity="0.62" stroke-width="${1.5 * u}" stroke-dasharray="${5 * u} ${3 * u}"/>`;
      const badges = [
        [bx + bw / 2, by + m, '1'],
        [bx + bw - m, by + bh / 2, '2'],
        [bx + bw / 2, by + bh - m, '3'],
        [bx + m, by + bh / 2, '4'],
      ];
      badges.forEach(([mx, my, num]) => {
        out += `<circle cx="${r2(mx)}" cy="${r2(my)}" r="${10 * u}" fill="#475569" stroke="#e2e8f0" stroke-width="${1.8 * u}"/>`;
        out += `<text x="${r2(mx)}" y="${r2(my + 4 * u)}" font-size="${12 * u}" font-weight="800" fill="#ffffff" text-anchor="middle">${num}</text>`;
      });
    }
    // Movable (0,0) Zero-Origin Axis Lines + High-Contrast Silver Pill Tag
    const ox = state.originX, oy = state.originY;
    out += `<line x1="${r2(ox)}" y1="${r2(V[1])}" x2="${r2(ox)}" y2="${r2(V[1] + V[3])}" stroke="#6366f1" stroke-opacity="0.6" stroke-width="${1.5 * u}" stroke-dasharray="${6 * u} ${3 * u}"/>`;
    out += `<line x1="${r2(V[0])}" y1="${r2(oy)}" x2="${r2(V[0] + V[2])}" y2="${r2(oy)}" stroke="#6366f1" stroke-opacity="0.6" stroke-width="${1.5 * u}" stroke-dasharray="${6 * u} ${3 * u}"/>`;
    out += `<circle cx="${r2(ox)}" cy="${r2(oy)}" r="${6.5 * u}" fill="#cbd5e1" stroke="#0369a1" stroke-width="${2.2 * u}"/>`;
    out += `<rect x="${r2(ox + 9 * u)}" y="${r2(oy - 19 * u)}" width="${r2(64 * u)}" height="${r2(17 * u)}" rx="${4 * u}" fill="#cbd5e1" fill-opacity="0.95" stroke="#475569" stroke-width="${1.3 * u}"/>`;
    out += `<text x="${r2(ox + 41 * u)}" y="${r2(oy - 6.5 * u)}" font-size="${11 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">0,0 (${state.unit})</text>`;
    out += '</g>';
    return out;
  }

  // Keep rulers synced with canvas pan/zoom/resize
  setInterval(() => {
    bindCanvasCursor();
    drawRulers();
  }, 180);
  window.addEventListener('resize', drawRulers);

  window.GeoRulers = {
    state,
    setUnit,
    setOrigin,
    setVisible(v) { state.visible = !!v; drawRulers(); const W = getW(); if (W && W.api) W.api.draw(); },
    drawRulers,
    extraOriginGuides,
    fmtUnit,
  };
})();

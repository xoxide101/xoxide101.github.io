/* GeoCraft External Center-Inline Anchor Point Studio (js/geom-anchors.js)
 *  - Place measured External Anchor Points OUTSIDE any shape (and even outside artboard boundaries!)
 *  - Every anchor stays mathematically inline with the target object's Center (cx, cy):
 *      exact polar distance R (px), clearance outside edge (+px), and angle θ° (Shift = 15° snap)
 *  - Universal snapping: Pen, Line, Shapes, Protractor, Compass, and Spirograph snap onto every external anchor
 *  - Creative unconfined actions: Mirror Through Center, Orbit Copies around External Anchor,
 *    Tangent/Ray Construction Beams, Arc Bridge between Anchors, and Satellite Stamp at All Anchors!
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
    anchors: [], // [{ id, r, deg, color }] measured inline from target object's center (cx, cy)
    selectedIdx: 0,
    orbitCopies: 6,
    orbitStepDeg: 30,
    satScalePct: 45,
    lockInlineAxis: false, // when true, dragging moves strictly along the current center-inline ray (changes R only!)
  };

  const COLORS = ['#22d3ee', '#fbbf24', '#fb7185', '#4ade80', '#a78bfa', '#38bdf8'];
  let overlayG = null, boundSv = null, hudEl = null, hudMin = false;
  let dragIdx = -1;

  function getTargetInfo() {
    const W = getW();
    if (!W) return { cx: 400, cy: 400, rx: 150, ry: 150, items: [] };
    const sel = W.sel && W.sel.size ? [...W.sel] : (W.doc && W.doc.items.length ? [W.doc.items[0]] : []);
    const b = sel.length && W.api && W.api.bbOf ? W.api.bbOf(sel) : null;
    if (b) return { cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2, ry: b.h / 2, items: sel };
    return { cx: W.VB[0] + W.VB[2] / 2, cy: W.VB[1] + W.VB[3] / 2, rx: 150, ry: 150, items: sel };
  }

  function anchorWorldPt(a, tgt) {
    const rad = (a.deg * Math.PI) / 180;
    return [tgt.cx + Math.cos(rad) * a.r, tgt.cy + Math.sin(rad) * a.r];
  }

  function svgPt(e) {
    const W = getW();
    if (!W || !W.sv) return { x: 0, y: 0 };
    const r = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
  }

  function addAnchor(rPx, deg) {
    const tgt = getTargetInfo();
    const baseR = Math.max(tgt.rx, tgt.ry) + 95;
    const defaultAngles = [0, 180, -90, 90, -45, 45, 135, -135];
    const idx = state.anchors.length;
    const a = {
      id: idx + 1,
      r: Math.round(rPx != null ? rPx : baseR),
      deg: deg != null ? deg : defaultAngles[idx % defaultAngles.length],
      color: COLORS[idx % COLORS.length],
    };
    state.anchors.push(a);
    state.selectedIdx = state.anchors.length - 1;
    renderOverlay();
    renderHud();
    toast(`Added External Anchor A${a.id} inline with center (R=${a.r}px @ ${a.deg}°).`);
  }

  function mirrorSelectedThroughCenter() {
    const cur = state.anchors[state.selectedIdx];
    if (!cur) return addAnchor();
    let opp = cur.deg + 180;
    while (opp > 180) opp -= 360;
    addAnchor(cur.r, Math.round(opp));
  }

  function commitPath(d, name, strokeCol, sw) {
    const W = getW(); if (!W || !d) return null;
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return null;
    const useSw = sw != null ? sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05);
    const it = { t: 'path', sub, fill: 'none', stroke: strokeCol || '#077568', sw: useSw, cap: 'round', join: 'round', name };
    W.doc.items.push(it);
    return it;
  }

  // Orbit selected shape around the active External Anchor (unconfined beyond artboard!)
  function orbitAroundAnchor() {
    const W = getW();
    const a = state.anchors[state.selectedIdx];
    const tgt = getTargetInfo();
    if (!W || !a || !tgt.items.length) return toast('Select a shape and place an External Anchor first.');
    const [ax, ay] = anchorWorldPt(a, tgt);
    const n = Math.max(2, Math.min(36, Math.round(state.orbitCopies || 6)));
    const stepRad = ((state.orbitStepDeg || 30) * Math.PI) / 180;
    W.api.push();
    const created = [];
    for (let k = 1; k < n; k++) {
      tgt.items.forEach((orig) => {
        const cp = clone(orig);
        W.api.xform(cp, W.api.rot(stepRad * k, ax, ay));
        W.doc.items.push(cp);
        created.push(cp);
      });
    }
    W.api.pick([...tgt.items, ...created]);
    renderOverlay();
    toast(`Orbited ${n} unconfined copies around External Anchor A${a.id} (${Math.round(ax)}, ${Math.round(ay)})!`);
  }

  // Draw tangent/ray construction beams from External Anchor to shape silhouette & center
  function drawTangentBeams() {
    const W = getW();
    const a = state.anchors[state.selectedIdx];
    const tgt = getTargetInfo();
    if (!W || !a) return toast('Place an External Anchor first.');
    const [ax, ay] = anchorWorldPt(a, tgt);
    const R = Math.max(12, (tgt.rx + tgt.ry) / 2);
    const dist = Math.hypot(tgt.cx - ax, tgt.cy - ay);
    const baseAng = Math.atan2(tgt.cy - ay, tgt.cx - ax);
    W.api.push();
    const added = [];
    // Center inline ray
    const cRay = commitPath(`M${r2(ax)} ${r2(ay)}L${r2(tgt.cx)} ${r2(tgt.cy)}`, `Inline Center Ray A${a.id}`, '#6366f1', 1.5);
    if (cRay) added.push(cRay);
    if (dist > R + 2) {
      const spread = Math.asin(Math.min(0.99, R / dist));
      const tLen = Math.sqrt(Math.max(1, dist * dist - R * R));
      [-1, 1].forEach((sgn, i) => {
        const ang = baseAng + sgn * spread;
        const tx = ax + Math.cos(ang) * tLen, ty = ay + Math.sin(ang) * tLen;
        const tRay = commitPath(`M${r2(ax)} ${r2(ay)}L${r2(tx)} ${r2(ty)}`, `Tangent Beam ${i + 1} (A${a.id})`, '#077568', 2);
        if (tRay) added.push(tRay);
      });
    }
    W.api.pick(added);
    toast(`Drafted ${added.length} tangent & inline rays from External Anchor A${a.id}!`);
  }

  // Connect consecutive External Anchors with sweeping curved Arc Bridges around the shape
  function bridgeAnchorsWithArcs() {
    const W = getW();
    const tgt = getTargetInfo();
    if (!W || state.anchors.length < 2) return toast('Add at least 2 External Anchors to build Arc Bridges.');
    W.api.push();
    const added = [];
    for (let i = 0; i < state.anchors.length; i++) {
      const a = state.anchors[i], b = state.anchors[(i + 1) % state.anchors.length];
      if (state.anchors.length === 2 && i === 1) break;
      const [x1, y1] = anchorWorldPt(a, tgt), [x2, y2] = anchorWorldPt(b, tgt);
      const midR = (a.r + b.r) * 0.65;
      const mAng = Math.atan2((y1 + y2) / 2 - tgt.cy, (x1 + x2) / 2 - tgt.cx);
      const cx = tgt.cx + Math.cos(mAng) * midR, cy = tgt.cy + Math.sin(mAng) * midR;
      const it = commitPath(`M${r2(x1)} ${r2(y1)}Q${r2(cx)} ${r2(cy)} ${r2(x2)} ${r2(y2)}`, `Anchor Arc Bridge A${a.id}→A${b.id}`, '#0d9488', 2.2);
      if (it) added.push(it);
    }
    W.api.pick(added);
    toast(`Created ${added.length} sweeping Arc Bridge(s) between External Anchors!`);
  }

  // Stamp scaled satellite copies of the selected shape at every External Anchor!
  function stampSatellitesAtAnchors() {
    const W = getW();
    const tgt = getTargetInfo();
    if (!W || !tgt.items.length || !state.anchors.length) return toast('Select a shape and place External Anchors first.');
    const sc = Math.max(0.1, (state.satScalePct || 45) / 100);
    W.api.push();
    const created = [];
    state.anchors.forEach((a) => {
      const [ax, ay] = anchorWorldPt(a, tgt);
      tgt.items.forEach((orig) => {
        const cp = clone(orig);
        W.api.xform(cp, W.api.sc(sc, sc, tgt.cx, tgt.cy));
        W.api.xform(cp, W.api.tr(ax - tgt.cx, ay - tgt.cy));
        W.api.xform(cp, W.api.rot((a.deg * Math.PI) / 180, ax, ay));
        cp.name = `Satellite @ A${a.id} (${a.r}px)`;
        W.doc.items.push(cp);
        created.push(cp);
      });
    });
    W.api.pick(created);
    toast(`Stamped ${created.length} satellite shape(s) inline at all External Anchors!`);
  }

  // ------------------------------------------------------------------ Live Overlay & Draggable External Anchors
  function ensureOverlay() {
    const W = getW(); if (!W || !W.sv) return null;
    if (overlayG && overlayG.isConnected) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-ext-anchors-layer';
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  function renderOverlay() {
    const g = ensureOverlay(); if (!g) return;
    const W = getW(); if (!W) return;
    if (!state.active || !state.anchors.length) { g.innerHTML = ''; return; }
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    const tgt = getTargetInfo();
    const edgeR = (tgt.rx + tgt.ry) / 2;
    let html = '';

    // Object center hub
    html += `<circle cx="${r2(tgt.cx)}" cy="${r2(tgt.cy)}" r="${5 * u}" fill="#2e3744" stroke="#4ade80" stroke-width="${1.8 * u}" pointer-events="none"/>`;

    state.anchors.forEach((a, idx) => {
      const [ax, ay] = anchorWorldPt(a, tgt);
      const isSel = idx === state.selectedIdx;
      const clearance = Math.round(a.r - edgeR);
      // Center-inline measurement ray (calm blue/purple dashed)
      html += `<line x1="${r2(tgt.cx)}" y1="${r2(tgt.cy)}" x2="${r2(ax)}" y2="${r2(ay)}" stroke="${isSel ? '#60a5fa' : '#818cf8'}" stroke-width="${(isSel ? 1.6 : 1.1) * u}" stroke-dasharray="${5 * u} ${3 * u}" pointer-events="none"/>`;
      // Subtle unconfined orbit circle through active external anchor
      if (isSel) {
        html += `<circle cx="${r2(ax)}" cy="${r2(ay)}" r="${r2(a.r)}" fill="none" stroke="#a78bfa" stroke-opacity="0.35" stroke-width="${1 * u}" stroke-dasharray="${4 * u} ${4 * u}" pointer-events="none"/>`;
      }
      // Bright draggable External Anchor target
      html += `<circle data-ea="${idx}" cx="${r2(ax)}" cy="${r2(ay)}" r="${(isSel ? 7.5 : 6) * u}" fill="#2e3744" stroke="${a.color}" stroke-width="${2.2 * u}" style="cursor:move"><title>External Anchor A${a.id} (R=${a.r}px @ ${a.deg}°) — drag anywhere (Shift=15° snap)</title></circle>`;
      html += `<circle cx="${r2(ax)}" cy="${r2(ay)}" r="${2.2 * u}" fill="${a.color}" pointer-events="none"/>`;
      // Measurement callout pill inline with center
      const lbl = `A${a.id}: ${Math.round(a.r)}px @ ${Math.round(a.deg)}° (${clearance >= 0 ? '+' : ''}${clearance}px out)`;
      const pw = Math.max(135, lbl.length * 5.4) * u;
      html += `<rect x="${r2(ax + 10 * u)}" y="${r2(ay - 12 * u)}" width="${r2(pw)}" height="${r2(14 * u)}" rx="${3 * u}" fill="#2e3744" fill-opacity="0.92" stroke="${a.color}" stroke-width="${0.9 * u}" pointer-events="none"/>`;
      html += `<text x="${r2(ax + 15 * u)}" y="${r2(ay - 2 * u)}" font-size="${9 * u}" font-weight="700" fill="#eef2f7" pointer-events="none">${lbl}</text>`;
    });
    g.innerHTML = html;
  }

  function bindEvents() {
    const W = getW(); if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;
    W.sv.addEventListener('pointerdown', (e) => {
      if (!state.active || e.button !== 0) return;
      const el = e.target.closest('[data-ea]');
      if (!el) return;
      e.stopPropagation(); e.preventDefault();
      dragIdx = +el.getAttribute('data-ea');
      state.selectedIdx = dragIdx;
      W.sv.setPointerCapture(e.pointerId);
      renderHud();
    }, true);
    W.sv.addEventListener('pointermove', (e) => {
      if (!state.active || dragIdx < 0) return;
      e.stopPropagation();
      const p = svgPt(e), tgt = getTargetInfo(), a = state.anchors[dragIdx];
      if (!a) return;
      const dx = p.x - tgt.cx, dy = p.y - tgt.cy;
      a.r = Math.max(10, Math.round(Math.hypot(dx, dy)));
      if (!state.lockInlineAxis) {
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        a.deg = Math.round(deg);
      }
      renderOverlay();
    }, true);
    W.sv.addEventListener('pointerup', () => {
      if (dragIdx >= 0) { dragIdx = -1; renderHud(); }
    }, true);
  }

  function renderHud() {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-ext-hud';
      hudEl.style.cssText = 'position:fixed;bottom:34px;left:50%;transform:translateX(-50%);z-index:636;background:#2f3743;color:#eef2f7;border:1px solid #22d3ee;border-radius:9px;display:none;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.46);font:11.5px system-ui;max-width:95vw;overflow:hidden';
      document.body.appendChild(hudEl);
    }
    if (!state.active) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = '';

    const hd = document.createElement('div');
    hd.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 10px;background:#262d37;border-bottom:1px solid #475569;user-select:none;';
    hd.innerHTML = `<strong style="color:#22d3ee">⊕ External Center-Inline Anchors (${state.anchors.length})</strong>`;
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:4px;';
    const minB = document.createElement('button'); minB.type = 'button'; minB.className = 'gc-btn sm'; minB.textContent = hudMin ? '▢' : '—';
    minB.onclick = () => { hudMin = !hudMin; renderHud(); };
    const xB = document.createElement('button'); xB.type = 'button'; xB.className = 'gc-btn sm'; xB.textContent = '✕';
    xB.onclick = () => setActive(false);
    acts.append(minB, xB); hd.appendChild(acts); hudEl.appendChild(hd);
    if (hudMin) return;

    const body = document.createElement('div');
    body.style.cssText = 'padding:8px 11px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;';
    const cur = state.anchors[state.selectedIdx];
    const mkNum = (lbl, val, min, max, step, on) => {
      const l = document.createElement('label'); l.className = 'gc-in-lbl'; l.append(document.createTextNode(lbl));
      const i = document.createElement('input'); i.type = 'number'; i.className = 'gc-num'; i.style.height = '24px';
      i.value = val; i.min = min; i.max = max; i.step = step;
      i.oninput = () => { on(+i.value); renderOverlay(); };
      l.appendChild(i); return l;
    };
    const mkB = (txt, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn' + (pri ? ' pri' : ''); b.textContent = txt; b.onclick = fn; return b; };

    body.append(
      mkB('+ Add Anchor', () => addAnchor(), true),
      mkB('⇄ Mirror Inline', mirrorSelectedThroughCenter),
      cur ? mkNum(`A${cur.id} Dist(px):`, cur.r, 10, 1200, 5, (v) => { cur.r = Math.max(10, v); }) : null,
      cur ? mkNum('Angle°:', cur.deg, -180, 180, 5, (v) => { cur.deg = v; }) : null,
      mkB(state.lockInlineAxis ? '🔒 Axis Locked' : '🔓 Lock Ray', () => { state.lockInlineAxis = !state.lockInlineAxis; renderHud(); }, state.lockInlineAxis),
      mkNum('Orbit×:', state.orbitCopies, 2, 36, 1, (v) => { state.orbitCopies = v; }),
      mkNum('Step°:', state.orbitStepDeg, -180, 180, 5, (v) => { state.orbitStepDeg = v; }),
      mkB('◎ Orbit Unconfined', orbitAroundAnchor, true),
      mkB('╱ Tangent Beams', drawTangentBeams),
      mkB('⌒ Arc Bridges', bridgeAnchorsWithArcs),
      mkB('✦ Stamp Satellites', stampSatellitesAtAnchors),
      mkB('Clear All', () => { state.anchors = []; renderOverlay(); renderHud(); })
    );
    [...body.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent === 'null') n.remove(); });
    hudEl.appendChild(body);
  }

  function setActive(on) {
    const want = (on == null) ? !state.active : !!on;
    state.active = want;
    if (want) {
      if (window.GeomVirtualTools && window.GeomVirtualTools.state.active) window.GeomVirtualTools.setTool(null);
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
      if (window.GeoWave && window.GeoWave.isActive()) window.GeoWave.setActive(false);
      bindEvents();
      if (!state.anchors.length) addAnchor();
    }
    renderOverlay();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
  }

  function getSnapPoints() {
    if (!state.active || !state.anchors.length) return [];
    const tgt = getTargetInfo();
    return state.anchors.map((a) => anchorWorldPt(a, tgt));
  }

  setInterval(() => {
    if (state.active) {
      bindEvents();
      const W = getW();
      if (W && W.sv && (!overlayG || !overlayG.isConnected || W.sv.lastChild !== overlayG)) renderOverlay();
    }
  }, 220);

  window.GeoExtAnchors = {
    state,
    setActive,
    addAnchor,
    mirrorSelectedThroughCenter,
    orbitAroundAnchor,
    drawTangentBeams,
    bridgeAnchorsWithArcs,
    stampSatellitesAtAnchors,
    getSnapPoints,
    isActive: () => state.active,
  };
})();

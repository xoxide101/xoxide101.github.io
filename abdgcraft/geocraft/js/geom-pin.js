/* GeoCraft Primary Anchor Pin & Smooth Swing Engine (js/geom-pin.js)
 * Stick a virtual brass drafting pin into ANY anchor point along an object (center, any vertex,
 * or any edge midpoint). Once pinned, that anchor stays nailed in place while dragging ANY other
 * point or handle on the object smoothly swings/rotates (or Alt+scales) the entire object around
 * the pin like physical vellum pinned to a drafting board. */
(function () {
  'use strict';

  const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const getW = () => window.ABD_vector && window.ABD_vector.state;
  const toast = (m) => { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(m); };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const state = {
    active: false,
    item: null,
    x: 400,
    y: 400,
    label: 'Center',
    anchorIdx: 0,
    drag: null, // { mode: 'swing'|'pin', startAng, lastAng, totalDeg, startDist, lastScale, sx, sy }
  };

  let hudEl = null, boundSv = null;

  function toArt(W, e) {
    const ctm = W.sv.getScreenCTM && W.sv.getScreenCTM();
    if (ctm) {
      const pt = W.sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(ctm.inverse());
      return { x: p.x, y: p.y };
    }
    const rect = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    if (!rect.width || !rect.height) return null;
    return { x: vb.x + ((e.clientX - rect.left) / rect.width) * vb.width, y: vb.y + ((e.clientY - rect.top) / rect.height) * vb.height };
  }

  // Collect all anchor points along an object: Center + all vertices + edge midpoints
  function getObjectAnchors(W, it) {
    const out = [];
    if (!W || !it) return out;
    const b = W.api.bbOf([it]);
    if (b) out.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, label: 'Center', kind: 'center' });
    if (it.t === 'path' && Array.isArray(it.sub)) {
      let vc = 0;
      it.sub.forEach((sp) => {
        if (!Array.isArray(sp.s) || !sp.s.length) return;
        const step = sp.s.length > 32 ? Math.ceil(sp.s.length / 24) : 1;
        for (let i = 0; i < sp.s.length; i += step) {
          const n = sp.s[i];
          vc++;
          out.push({ x: n.x, y: n.y, label: `Vertex #${vc}`, kind: 'vertex' });
          // Edge midpoint to next vertex (for polygons/lines with <= 16 nodes)
          if (sp.s.length <= 16) {
            const nxt = sp.s[(i + 1) % sp.s.length];
            if (nxt && (sp.c || i + 1 < sp.s.length)) {
              out.push({ x: (n.x + nxt.x) / 2, y: (n.y + nxt.y) / 2, label: `Mid #${vc}`, kind: 'mid' });
            }
          }
        }
      });
    } else if (b) {
      out.push(
        { x: b.x, y: b.y, label: 'Top-Left', kind: 'vertex' },
        { x: b.x + b.w, y: b.y, label: 'Top-Right', kind: 'vertex' },
        { x: b.x + b.w, y: b.y + b.h, label: 'Bottom-Right', kind: 'vertex' },
        { x: b.x, y: b.y + b.h, label: 'Bottom-Left', kind: 'vertex' }
      );
    }
    return out;
  }

  // Pick a visible swing/connection handle point farthest from the current pin
  function getSwingHandlePoint(W, it) {
    const anchors = getObjectAnchors(W, it);
    let best = { x: state.x + 120, y: state.y }, bestD = 0;
    anchors.forEach((a) => {
      const d = Math.hypot(a.x - state.x, a.y - state.y);
      if (d > bestD) { bestD = d; best = a; }
    });
    if (bestD < 24) return { x: state.x + 110, y: state.y };
    return best;
  }

  function syncTargetItem(W) {
    if (!W) return null;
    if (W.sel && W.sel.size > 0) {
      const first = [...W.sel][0];
      if (first !== state.item) {
        state.item = first;
        const anchors = getObjectAnchors(W, first);
        if (anchors.length) {
          state.x = anchors[0].x;
          state.y = anchors[0].y;
          state.label = anchors[0].label;
          state.anchorIdx = 0;
        }
      }
      return state.item;
    }
    if (state.item && W.doc.items.includes(state.item)) return state.item;
    if (W.doc.items.length) {
      state.item = W.doc.items[W.doc.items.length - 1];
      W.api.pick([state.item]);
      const anchors = getObjectAnchors(W, state.item);
      if (anchors.length) {
        state.x = anchors[0].x; state.y = anchors[0].y; state.label = anchors[0].label; state.anchorIdx = 0;
      }
      return state.item;
    }
    return null;
  }

  function rotateByDeg(deg) {
    const W = getW();
    const it = syncTargetItem(W);
    if (!W || !it) return;
    const targets = (W.sel && W.sel.size) ? [...W.sel] : [it];
    W.api.push();
    const rad = (deg * Math.PI) / 180;
    targets.forEach((t) => W.api.xform(t, W.api.rot(rad, state.x, state.y)));
    W.api.draw();
    renderHud();
    toast(`Swung ${targets.length} object(s) ${deg > 0 ? '+' : ''}${deg}° around pin (${Math.round(state.x)}, ${Math.round(state.y)}).`);
  }

  function stampCopyAtPin(stepDeg) {
    const W = getW();
    const it = syncTargetItem(W);
    if (!W || !it) return;
    const targets = (W.sel && W.sel.size) ? [...W.sel] : [it];
    W.api.push();
    const rad = ((stepDeg || 0) * Math.PI) / 180;
    const copies = targets.map((t) => {
      const c = clone(t);
      if (rad) W.api.xform(c, W.api.rot(rad, state.x, state.y));
      W.doc.items.push(c);
      return c;
    });
    W.api.pick(copies);
    state.item = copies[0];
    W.api.draw();
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    renderHud();
    toast(`Stamped ${copies.length} copy${copies.length > 1 ? 'ies' : ''} around pin${stepDeg ? ` (+${stepDeg}°)` : ''}!`);
  }

  function cyclePinAnchor() {
    const W = getW();
    const it = syncTargetItem(W);
    if (!W || !it) return;
    const anchors = getObjectAnchors(W, it);
    if (!anchors.length) return;
    state.anchorIdx = (state.anchorIdx + 1) % anchors.length;
    const a = anchors[state.anchorIdx];
    state.x = a.x; state.y = a.y; state.label = a.label;
    W.api.draw();
    renderHud();
    toast(`Pinned at ${a.label} (${Math.round(a.x)}, ${Math.round(a.y)}).`);
  }

  function extraGuides(W, u) {
    if (!state.active || !W) return '';
    const it = syncTargetItem(W);
    if (!it) return '';
    const anchors = getObjectAnchors(W, it);
    const swing = getSwingHandlePoint(W, it);
    let s = '<g id="gc-pin-overlay">';

    // Clickable anchor sockets along the object (click any socket to stick the brass pin there!)
    anchors.forEach((a, i) => {
      const isPin = Math.hypot(a.x - state.x, a.y - state.y) < 3;
      if (isPin) return;
      s += `<circle data-pin-anc="${i}" cx="${r2(a.x)}" cy="${r2(a.y)}" r="${10 * u}" fill="transparent" style="cursor:pointer;pointer-events:all"/>`;
      s += `<circle data-pin-anc="${i}" cx="${r2(a.x)}" cy="${r2(a.y)}" r="${(a.kind === 'mid' ? 3.5 : 4.5) * u}" fill="#ffffff" stroke="#0284c7" stroke-width="${1.6 * u}" style="cursor:pointer;pointer-events:all"/>`;
    });

    // Smooth Swing Arm from Brass Pin -> Connection/Swing Handle
    s += `<line x1="${r2(state.x)}" y1="${r2(state.y)}" x2="${r2(swing.x)}" y2="${r2(swing.y)}" stroke="#f59e0b" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${3 * u}" pointer-events="none"/>`;
    // Orbit guide circle around the pin through the swing handle
    const armR = Math.hypot(swing.x - state.x, swing.y - state.y);
    if (armR > 8) {
      s += `<circle cx="${r2(state.x)}" cy="${r2(state.y)}" r="${r2(armR)}" fill="none" stroke="#0284c7" stroke-opacity="0.35" stroke-width="${1.2 * u}" stroke-dasharray="${5 * u} ${4 * u}" pointer-events="none"/>`;
    }

    // Swing / Connection Handle (grab & drag smoothly around the pin!)
    s += `<circle data-pin-act="swing" cx="${r2(swing.x)}" cy="${r2(swing.y)}" r="${16 * u}" fill="transparent" style="cursor:grab;pointer-events:all"/>`;
    s += `<circle data-pin-act="swing" cx="${r2(swing.x)}" cy="${r2(swing.y)}" r="${8 * u}" fill="#0d9488" stroke="#ffffff" stroke-width="${2.4 * u}" style="cursor:grab;pointer-events:all"/>`;

    // Brass Drafting Pin at Primary Anchor (nailed in place; drag pin itself to relocate)
    s += `<line x1="${r2(state.x - 16 * u)}" y1="${r2(state.y)}" x2="${r2(state.x + 16 * u)}" y2="${r2(state.y)}" stroke="#d97706" stroke-width="${2 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(state.x)}" y1="${r2(state.y - 16 * u)}" x2="${r2(state.x)}" y2="${r2(state.y + 16 * u)}" stroke="#d97706" stroke-width="${2 * u}" pointer-events="none"/>`;
    s += `<circle data-pin-act="move" cx="${r2(state.x)}" cy="${r2(state.y)}" r="${15 * u}" fill="transparent" style="cursor:move;pointer-events:all"/>`;
    s += `<circle data-pin-act="move" cx="${r2(state.x)}" cy="${r2(state.y)}" r="${9.5 * u}" fill="#fbbf24" fill-opacity="0.35" stroke="#d97706" stroke-width="${2.4 * u}" style="cursor:move;pointer-events:all"/>`;
    s += `<circle data-pin-act="move" cx="${r2(state.x)}" cy="${r2(state.y)}" r="${4.2 * u}" fill="#e11d48" stroke="#ffffff" stroke-width="${1.6 * u}" style="cursor:move;pointer-events:all"/>`;

    // High-Contrast Silver Pin Readout Pill
    const degTxt = state.drag && state.drag.mode === 'swing' ? ` · Δθ ${state.drag.totalDeg >= 0 ? '+' : ''}${state.drag.totalDeg.toFixed(1)}°` : '';
    const txt = `📌 Pin: ${state.label} (${Math.round(state.x)}, ${Math.round(state.y)})${degTxt}`;
    const pw = Math.max(180, txt.length * 6.8) * u;
    s += `<rect x="${r2(state.x + 13 * u)}" y="${r2(state.y - 26 * u)}" width="${r2(pw)}" height="${r2(20 * u)}" rx="${4.5 * u}" fill="#cbd5e1" fill-opacity="0.96" stroke="#d97706" stroke-width="${1.5 * u}" pointer-events="none"/>`;
    s += `<text x="${r2(state.x + 13 * u + pw / 2)}" y="${r2(state.y - 12.5 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle" pointer-events="none">${txt}</text>`;
    s += '</g>';
    return s;
  }

  function bindEvents() {
    const W = getW();
    if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;

    W.sv.addEventListener('pointerdown', (e) => {
      if (!state.active || e.button !== 0) return;
      const it = syncTargetItem(W);
      if (!it) return;
      const p = toArt(W, e);
      if (!p) return;
      const rect = W.sv.getBoundingClientRect();
      const vb = W.sv.viewBox.baseVal;
      const u = rect.width ? (vb.width / rect.width) : 1;

      // 1. Check if clicking the Brass Pin itself (drag to relocate pin)
      if (Math.hypot(p.x - state.x, p.y - state.y) <= 16 * u) {
        e.preventDefault(); e.stopPropagation();
        state.drag = { mode: 'pin' };
        return;
      }

      // 2. Check if clicking the Swing Handle (drag to smoothly rotate around pin!)
      const swing = getSwingHandlePoint(W, it);
      if (Math.hypot(p.x - swing.x, p.y - swing.y) <= 18 * u) {
        e.preventDefault(); e.stopPropagation();
        W.api.push();
        const a0 = Math.atan2(p.y - state.y, p.x - state.x);
        const d0 = Math.max(10, Math.hypot(p.x - state.x, p.y - state.y));
        state.drag = { mode: 'swing', startAng: a0, lastAng: a0, totalDeg: 0, startDist: d0, lastDist: d0 };
        W.api.draw();
        return;
      }

      // 3. Check if clicking any Anchor Socket along the object -> stick the Pin right there!
      const anchors = getObjectAnchors(W, it);
      for (let i = 0; i < anchors.length; i++) {
        if (Math.hypot(p.x - anchors[i].x, p.y - anchors[i].y) <= 13 * u) {
          e.preventDefault(); e.stopPropagation();
          state.x = anchors[i].x;
          state.y = anchors[i].y;
          state.label = anchors[i].label;
          state.anchorIdx = i;
          W.api.draw();
          renderHud();
          toast(`Pinned at ${anchors[i].label} (${Math.round(anchors[i].x)}, ${Math.round(anchors[i].y)}) — drag any point to swing smoothly!`);
          return;
        }
      }

      // 4. Dragging anywhere else on the selected object smoothly swings it around the pinned anchor!
      const b = W.api.bbOf([it]);
      if (b && p.x >= b.x - 10 * u && p.x <= b.x + b.w + 10 * u && p.y >= b.y - 10 * u && p.y <= b.y + b.h + 10 * u) {
        e.preventDefault(); e.stopPropagation();
        W.api.push();
        const a0 = Math.atan2(p.y - state.y, p.x - state.x);
        const d0 = Math.max(10, Math.hypot(p.x - state.x, p.y - state.y));
        state.drag = { mode: 'swing', startAng: a0, lastAng: a0, totalDeg: 0, startDist: d0, lastDist: d0 };
        W.api.draw();
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!state.active || !state.drag) return;
      const W2 = getW();
      const it = syncTargetItem(W2);
      if (!W2 || !it) return;
      const p = toArt(W2, e);
      if (!p) return;

      if (state.drag.mode === 'pin') {
        let tx = p.x, ty = p.y, lbl = 'Custom Pin';
        if (!e.ctrlKey) {
          // Snap to any anchor along the object first
          const anchors = getObjectAnchors(W2, it);
          let best = null, bd = 14;
          for (let i = 0; i < anchors.length; i++) {
            const d = Math.hypot(tx - anchors[i].x, ty - anchors[i].y);
            if (d < bd) { bd = d; best = anchors[i]; }
          }
          if (best) { tx = best.x; ty = best.y; lbl = best.label; }
          else if (window.GeoCraft && window.GeoCraft.getAllSnapPoints) {
            const spts = window.GeoCraft.getAllSnapPoints();
            let bs = null, bsd = 12;
            for (let i = 0; i < spts.length; i++) {
              const d = Math.hypot(tx - spts[i][0], ty - spts[i][1]);
              if (d < bsd) { bsd = d; bs = spts[i]; }
            }
            if (bs) { tx = bs[0]; ty = bs[1]; lbl = 'Snapped Anchor'; }
          }
        }
        state.x = tx; state.y = ty; state.label = lbl;
        W2.api.draw();
        renderHud();
        return;
      }

      if (state.drag.mode === 'swing') {
        const curAng = Math.atan2(p.y - state.y, p.x - state.x);
        let rawTotal = ((curAng - state.drag.startAng) * 180) / Math.PI;
        // Normalize wrap-around
        while (rawTotal > 180) rawTotal -= 360;
        while (rawTotal < -180) rawTotal += 360;
        const targetDeg = e.shiftKey ? Math.round(rawTotal / 15) * 15 : rawTotal;
        const stepDeg = targetDeg - state.drag.totalDeg;
        const targets = (W2.sel && W2.sel.size) ? [...W2.sel] : [it];
        if (Math.abs(stepDeg) > 0.001) {
          const stepRad = (stepDeg * Math.PI) / 180;
          targets.forEach((t) => W2.api.xform(t, W2.api.rot(stepRad, state.x, state.y)));
          state.drag.totalDeg = targetDeg;
        }
        // Hold Alt while swinging to smoothly scale from the pinned anchor!
        if (e.altKey) {
          const curDist = Math.max(12, Math.hypot(p.x - state.x, p.y - state.y));
          const sf = curDist / Math.max(12, state.drag.lastDist);
          if (Math.abs(sf - 1) > 0.002) {
            targets.forEach((t) => W2.api.xform(t, W2.api.sc(sf, sf, state.x, state.y)));
            state.drag.lastDist = curDist;
          }
        }
        W2.api.draw();
        renderHud();
      }
    });

    window.addEventListener('pointerup', () => {
      if (!state.drag) return;
      const d = state.drag;
      state.drag = null;
      const W2 = getW();
      if (W2 && W2.api) W2.api.draw();
      if (d.mode === 'swing' && Math.abs(d.totalDeg) > 0.2) {
        toast(`Swung ${d.totalDeg >= 0 ? '+' : ''}${d.totalDeg.toFixed(1)}° around pinned ${state.label}.`);
      } else if (d.mode === 'pin') {
        toast(`Pin set at ${state.label} (${Math.round(state.x)}, ${Math.round(state.y)}).`);
      }
      renderHud();
    });
  }

  function renderHud() {
    if (!state.active) {
      if (hudEl) hudEl.style.display = 'none';
      return;
    }
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-pin-hud';
      hudEl.style.cssText = 'position:fixed;bottom:36px;left:50%;transform:translateX(-50%);z-index:750;background:#2b333f;color:#eef2f7;border:1.5px solid #f59e0b;border-radius:9px;padding:6px 10px;box-shadow:0 12px 30px rgba(0,0,0,0.45);display:flex;align-items:center;gap:6px;flex-wrap:wrap;font:11.5px system-ui,sans-serif;';
      document.body.appendChild(hudEl);
    }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = `
      <span style="background:#d97706;color:#fff;font-weight:800;padding:2px 7px;border-radius:4px">📌 Pin Pivot</span>
      <span style="font:700 11px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:2px 7px;border-radius:4px">${state.label} (${Math.round(state.x)}, ${Math.round(state.y)})</span>
      <button type="button" class="gc-btn sm" id="gcp-next" title="Move pin to next anchor point along the object">◈ Next Anchor</button>
      <button type="button" class="gc-btn sm" id="gcp-r15" title="Rotate +15° around pin">↻ +15°</button>
      <button type="button" class="gc-btn sm" id="gcp-r30" title="Rotate +30° around pin">↻ +30°</button>
      <button type="button" class="gc-btn sm pri" id="gcp-stamp" title="Stamp a rotated copy (+30°) around this pinned anchor">+ Stamp +30°</button>
      <button type="button" class="gc-btn sm" id="gcp-done" title="Exit Pin Pivot mode">✕ Done</button>
    `;
    hudEl.querySelector('#gcp-next').onclick = cyclePinAnchor;
    hudEl.querySelector('#gcp-r15').onclick = () => rotateByDeg(15);
    hudEl.querySelector('#gcp-r30').onclick = () => rotateByDeg(30);
    hudEl.querySelector('#gcp-stamp').onclick = () => stampCopyAtPin(30);
    hudEl.querySelector('#gcp-done').onclick = () => setActive(false);
  }

  function setActive(on) {
    const next = on == null ? !state.active : !!on;
    state.active = next;
    const btn = document.getElementById('gc-sub-pin');
    if (btn) btn.classList.toggle('pri', next);
    const W = getW();
    if (next) {
      bindEvents();
      syncTargetItem(W);
      toast('Pin Pivot ON — click any blue anchor point on the shape to stick the pin, then drag any other point to swing smoothly!');
    } else {
      state.drag = null;
    }
    renderHud();
    if (W && W.api) W.api.draw();
  }

  window.GeoPin = {
    state,
    isActive: () => state.active,
    setActive,
    extraGuides,
    cyclePinAnchor,
    rotateByDeg,
    stampCopyAtPin,
  };
})();

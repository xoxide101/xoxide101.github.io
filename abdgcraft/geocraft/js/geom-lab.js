/* GeoCraft — Geometric Construction Grids, Parametric Shape Generators & Live Experimental Modifiers
 * Built directly on ABDCraft's cubic-Bézier vector editor (js/abd-vector.js). 100% offline. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const r2 = (v) => Math.round(v * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);

  let gridMode = 'square';
  let gridStep = 40;
  let paperTone = '#ffffff';
  let showCenters = true;
  let showObjPoints = true;   // ◆ Object↔Object crossing & touch connection points
  let showBgPoints = false;   // ⊞ Object↔Background grid/axis/margin connection points
  let lockRatio = true;       // 🔗 Keep aspect ratio proportional on W/H & resize handles (Ctrl/Shift also locks!)
  let cleanView = false;
  let cleanSaved = { grid: 'square', tool: null };
  let toastT = 0;

  function toast(msg) {
    const el = $('gc-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // ------------------------------------------------------------------ Geometric Construction Grids & Snapping
  function extraGuides(VB, V, u) {
    if (gridMode === 'none') return '';
    const [bx, by, bw, bh] = VB;
    const cx = bx + bw / 2, cy = by + bh / 2;
    const s = Math.max(8, gridStep);
    let out = `<g pointer-events="none">`;

    if (gridMode === 'square') {
      for (let x = bx; x <= bx + bw + 0.1; x += s) {
        const major = Math.abs(x - cx) < 0.5 || Math.round((x - bx) / s) % 4 === 0;
        out += `<line x1="${r2(x)}" y1="${by}" x2="${r2(x)}" y2="${by + bh}" stroke="${major ? '#0d9488' : '#94a3b8'}" stroke-opacity="${major ? 0.34 : 0.22}" stroke-width="${(major ? 0.9 : 0.55) * u}"/>`;
      }
      for (let y = by; y <= by + bh + 0.1; y += s) {
        const major = Math.abs(y - cy) < 0.5 || Math.round((y - by) / s) % 4 === 0;
        out += `<line x1="${bx}" y1="${r2(y)}" x2="${bx + bw}" y2="${r2(y)}" stroke="${major ? '#0d9488' : '#94a3b8'}" stroke-opacity="${major ? 0.34 : 0.22}" stroke-width="${(major ? 0.9 : 0.55) * u}"/>`;
      }
    } else if (gridMode === 'iso') {
      const dx = s * Math.cos(Math.PI / 6);
      const tan30 = Math.tan(Math.PI / 6);
      out += `<clipPath id="gc-iso-clip"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath><g clip-path="url(#gc-iso-clip)">`;
      for (let x = bx; x <= bx + bw + dx; x += dx) {
        out += `<line x1="${r2(x)}" y1="${by}" x2="${r2(x)}" y2="${by + bh}" stroke="#94a3b8" stroke-opacity="0.24" stroke-width="${0.6 * u}"/>`;
      }
      const span = bw + bh;
      for (let k = -span; k <= span; k += s) {
        const y0 = by + k;
        out += `<line x1="${bx}" y1="${r2(y0)}" x2="${bx + bw}" y2="${r2(y0 + bw * tan30)}" stroke="#0d9488" stroke-opacity="0.25" stroke-width="${0.65 * u}"/>`;
        out += `<line x1="${bx}" y1="${r2(y0)}" x2="${bx + bw}" y2="${r2(y0 - bw * tan30)}" stroke="#0d9488" stroke-opacity="0.25" stroke-width="${0.65 * u}"/>`;
      }
      out += `</g>`;
    } else if (gridMode === 'polar') {
      const maxR = Math.hypot(bw, bh) / 2;
      for (let r = s; r <= maxR; r += s) {
        const major = Math.round(r / s) % 2 === 0;
        out += `<circle cx="${cx}" cy="${cy}" r="${r2(r)}" fill="none" stroke="${major ? '#0d9488' : '#94a3b8'}" stroke-opacity="${major ? 0.35 : 0.22}" stroke-width="${(major ? 0.9 : 0.55) * u}"/>`;
      }
      for (let deg = 0; deg < 360; deg += 15) {
        const a = deg * Math.PI / 180;
        const major = deg % 45 === 0;
        out += `<line x1="${cx}" y1="${cy}" x2="${r2(cx + Math.cos(a) * maxR)}" y2="${r2(cy + Math.sin(a) * maxR)}" stroke="${major ? '#0d9488' : '#94a3b8'}" stroke-opacity="${major ? 0.35 : 0.18}" stroke-width="${(major ? 0.85 : 0.5) * u}"/>`;
      }
      out += `<circle cx="${cx}" cy="${cy}" r="${3 * u}" fill="#077568"/>`;
    } else if (gridMode === 'golden') {
      const phi = 0.6180339887;
      const xs = [bx + bw * (1 - phi), bx + bw * phi];
      const ys = [by + bh * (1 - phi), by + bh * phi];
      xs.forEach((x) => { out += `<line x1="${r2(x)}" y1="${by}" x2="${r2(x)}" y2="${by + bh}" stroke="#d97706" stroke-opacity="0.45" stroke-width="${0.9 * u}" stroke-dasharray="${4 * u} ${3 * u}"/>`; });
      ys.forEach((y) => { out += `<line x1="${bx}" y1="${r2(y)}" x2="${bx + bw}" y2="${r2(y)}" stroke="#d97706" stroke-opacity="0.45" stroke-width="${0.9 * u}" stroke-dasharray="${4 * u} ${3 * u}"/>`; });
      out += `<circle cx="${cx}" cy="${cy}" r="${r2(Math.min(bw, bh) * 0.5 * phi)}" fill="none" stroke="#0d9488" stroke-opacity="0.32" stroke-width="${0.85 * u}"/>`;
      out += `<circle cx="${cx}" cy="${cy}" r="${r2(Math.min(bw, bh) * 0.5 * phi * phi)}" fill="none" stroke="#0d9488" stroke-opacity="0.32" stroke-width="${0.85 * u}"/>`;
    }
    out += `</g>`;
    // Always-on Movable (0,0) Origin Axes & 1-2-3-4 Artboard Margin Guides (auto-hidden in Clean Art View)
    if (!cleanView && window.GeoRulers && window.GeoRulers.extraOriginGuides) {
      out += window.GeoRulers.extraOriginGuides(VB, V, u) || '';
    }
    // Live Object Center Anchors (every object's center is a visible & snappable connection anchor!)
    if (!cleanView && showCenters && window.ABD_vector && window.ABD_vector.state) {
      const W = window.ABD_vector.state;
      if (W.doc && W.doc.items && W.api && W.api.bbOf) {
        out += `<g pointer-events="none">`;
        W.doc.items.forEach((it) => {
          if (it.hide) return;
          const b = W.api.bbOf([it]);
          if (!b || (b.w < 2 && b.h < 2)) return;
          const ox = b.x + b.w / 2, oy = b.y + b.h / 2;
          const isSel = W.sel && W.sel.has(it);
          const col = isSel ? '#4ade80' : '#22d3ee';
          out += `<line x1="${r2(ox - 5 * u)}" y1="${r2(oy)}" x2="${r2(ox + 5 * u)}" y2="${r2(oy)}" stroke="${col}" stroke-width="${1.2 * u}"/>`;
          out += `<line x1="${r2(ox)}" y1="${r2(oy - 5 * u)}" x2="${r2(ox)}" y2="${r2(oy + 5 * u)}" stroke="${col}" stroke-width="${1.2 * u}"/>`;
          out += `<circle cx="${r2(ox)}" cy="${r2(oy)}" r="${2.6 * u}" fill="#2e3744" stroke="${col}" stroke-width="${1.2 * u}"/>`;
        });
        out += `</g>`;
      }
    }
    // Live Object↔Object Connection & Touch Points (Amber-Gold Diamonds ◆)
    if (!cleanView && showObjPoints && window.ABD_vector && window.ABD_vector.state && window.GeoCut && window.GeoCut.getContactPoints) {
      const W = window.ABD_vector.state;
      const pts = (W.doc && W.doc.items) ? window.GeoCut.getContactPoints(W.doc.items) : [];
      if (pts.length) {
        const dr = 4.5 * u;
        out += `<g id="gc-pts-obj" pointer-events="none">`;
        pts.forEach(([px, py]) => {
          out += `<polygon points="${r2(px)},${r2(py - dr)} ${r2(px + dr)},${r2(py)} ${r2(px)},${r2(py + dr)} ${r2(px - dr)},${r2(py)}" fill="#fbbf24" stroke="#0f172a" stroke-width="${1.2 * u}"/>`;
        });
        out += `</g>`;
      }
    }
    // Live Object↔Background Grid / Axis / Margin Connection Points (Electric Cyan Dots ●)
    if (!cleanView && showBgPoints && window.ABD_vector && window.ABD_vector.state && window.GeoCut && window.GeoCut.getGridContactPoints) {
      const W = window.ABD_vector.state;
      const gpts = (W.doc && W.doc.items) ? window.GeoCut.getGridContactPoints(W.doc.items) : [];
      if (gpts.length) {
        out += `<g id="gc-pts-bg" pointer-events="none">`;
        gpts.forEach(([px, py]) => {
          out += `<circle cx="${r2(px)}" cy="${r2(py)}" r="${3.4 * u}" fill="#38bdf8" stroke="#0f172a" stroke-width="${1.0 * u}"/>`;
        });
        out += `</g>`;
      }
    }
    // Live Selection Pixel Dimension Badge (auto-hidden in Clean Art View)
    if (!cleanView && window.ABD_vector && window.ABD_vector.state) {
      const W = window.ABD_vector.state;
      if (W.sel && W.sel.size > 0 && W.api && W.api.bbOf) {
        let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
        W.sel.forEach((it) => {
          const b = W.api.bbOf(it);
          if (b) { sx0 = Math.min(sx0, b.x); sy0 = Math.min(sy0, b.y); sx1 = Math.max(sx1, b.x + b.w); sy1 = Math.max(sy1, b.y + b.h); }
        });
        if (isFinite(sx0)) {
          const sw = Math.round(sx1 - sx0), sh = Math.round(sy1 - sy0);
          const scx = Math.round((sx0 + sx1) / 2), scy = Math.round((sy0 + sy1) / 2);
          const txt = `${sw} × ${sh} px (${(sw / 96).toFixed(2)}" · ${(sw * 25.4 / 96).toFixed(1)}mm) · (${scx}, ${scy})`;
          const pw = Math.max(210, txt.length * 7.0) * u;
          out += `<g pointer-events="none">`;
          out += `<rect x="${r2(scx - pw / 2)}" y="${r2(sy0 - 27 * u)}" width="${r2(pw)}" height="${r2(21 * u)}" rx="${5 * u}" fill="#cbd5e1" fill-opacity="0.96" stroke="#334155" stroke-width="${1.5 * u}"/>`;
          out += `<text x="${r2(scx)}" y="${r2(sy0 - 12.5 * u)}" font-size="${11.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">${txt}</text>`;
          out += `</g>`;
        }
      }
      // Live On-Canvas Shape Lab Ghost Preview anchored to active/moved anchor point!
      out += renderLabCanvasPreview(W, u);
      // Primary Anchor Brass Pin & Smooth Swing Overlay
      if (window.GeoPin && window.GeoPin.isActive()) out += window.GeoPin.extraGuides(W, u) || '';
      // Live Math Inspector Single-Segment Highlight (Ctrl+Click or Ctrl tap)
      if (window.GeoMathInspector && window.GeoMathInspector.extraGuides) out += window.GeoMathInspector.extraGuides(W, u) || '';
      // Direct Draggable Vertex Points on any selected path(s) (drag any point right in Select mode!)
      if (!window.GeoPin || !window.GeoPin.isActive()) out += renderDirectDraggablePoints(W, u);
    }
    return out;
  }

  function getObjectCenterAnchors() {
    const W = window.ABD_vector && window.ABD_vector.state;
    if (!W || !W.doc || !W.doc.items || !W.api || !W.api.bbOf) return [];
    const pts = [];
    W.doc.items.forEach((it) => {
      if (it.hide) return;
      const b = W.api.bbOf([it]);
      if (b && (b.w >= 2 || b.h >= 2)) pts.push([b.x + b.w / 2, b.y + b.h / 2]);
    });
    return pts;
  }

  function getAllShapeVertexAnchors(excludeItem) {
    const W = window.ABD_vector && window.ABD_vector.state;
    if (!W || !W.doc || !W.doc.items) return [];
    const pts = [];
    W.doc.items.forEach((it) => {
      if (it.hide || it === excludeItem || it.t !== 'path' || !Array.isArray(it.sub)) return;
      it.sub.forEach((sp) => {
        if (!Array.isArray(sp.s) || sp.s.length > 96) return;
        sp.s.forEach((n) => pts.push([n.x, n.y]));
      });
    });
    return pts;
  }

  function getRelativeDrawingAnchors(excludeItem) {
    const W = window.ABD_vector && window.ABD_vector.state;
    const out = [];
    const seen = [];
    const add = (x, y, kind, label) => {
      if (!isFinite(x) || !isFinite(y)) return;
      if (seen.some((q) => Math.hypot(q[0] - x, q[1] - y) < 2.5)) return;
      seen.push([x, y]);
      out.push({ x, y, kind, label });
    };
    // 1. Every Intersection & Tangent-Touch Point between shapes (e.g. all 6 Hex-Circle touch points!)
    if (W && W.doc && W.doc.items && window.GeoCut && window.GeoCut.getContactPoints) {
      window.GeoCut.getContactPoints(W.doc.items).forEach(([x, y]) => add(x, y, 'touch', 'Touch Point'));
    }
    // 2. External Center-Inline Anchors
    if (window.GeoExtAnchors && window.GeoExtAnchors.getSnapPoints) {
      window.GeoExtAnchors.getSnapPoints().forEach(([x, y]) => add(x, y, 'ext', 'Ext Anchor'));
    }
    // 3. Object Primary Center Anchors
    if (showCenters) {
      getObjectCenterAnchors().forEach(([x, y]) => add(x, y, 'center', 'Center'));
    }
    // 4. Shape Vertices
    getAllShapeVertexAnchors(excludeItem).forEach(([x, y]) => add(x, y, 'vertex', 'Vertex'));
    // 5. Movable (0,0) Origin
    if (window.GeoRulers && window.GeoRulers.state) {
      add(window.GeoRulers.state.originX, window.GeoRulers.state.originY, 'origin', '0,0 Origin');
    }
    return out;
  }

  // Free movement + strong snap to Touch/Vertex/Center anchors + soft magnetic snap to even Grid markers!
  function snapToRelativeAnchor(x, y, opts) {
    const o = opts || {};
    if (o.free) return { x, y, snapped: false, kind: 'free', label: 'Free' };
    const anchors = getRelativeDrawingAnchors(o.excludeItem);
    // Priority 1: Touch / Intersection points (14px)
    let best = null, bestD = 14;
    for (let i = 0; i < anchors.length; i++) {
      if (anchors[i].kind !== 'touch') continue;
      const d = Math.hypot(x - anchors[i].x, y - anchors[i].y);
      if (d < bestD) { bestD = d; best = anchors[i]; }
    }
    if (best) return { x: best.x, y: best.y, snapped: true, kind: best.kind, label: best.label };
    // Priority 2: Center, Ext Anchor, Vertex, Origin (12px)
    best = null; bestD = 12;
    for (let i = 0; i < anchors.length; i++) {
      if (anchors[i].kind === 'touch') continue;
      const d = Math.hypot(x - anchors[i].x, y - anchors[i].y);
      if (d < bestD) { bestD = d; best = anchors[i]; }
    }
    if (best) return { x: best.x, y: best.y, snapped: true, kind: best.kind, label: best.label };
    // Priority 3: Soft magnetic snap to even Grid markers (7px — stays completely smooth/free between lines!)
    if (gridMode !== 'none' && gridStep >= 8) {
      const gx = Math.round(x / gridStep) * gridStep;
      const gy = Math.round(y / gridStep) * gridStep;
      if (Math.hypot(x - gx, y - gy) <= 7) {
        return { x: gx, y: gy, snapped: true, kind: 'grid', label: `Grid ${gridStep}px` };
      }
    }
    return { x, y, snapped: false, kind: 'free', label: 'Free' };
  }

  function getAllSnapPoints(excludeItem) {
    return getRelativeDrawingAnchors(excludeItem).map((a) => [a.x, a.y]);
  }

  let ptDrag = null;
  function renderDirectDraggablePoints(W, u) {
    if (!W || !W.sel || !W.sel.size || W.tool === 'node') return '';
    let s = '<g id="gc-direct-pts">';
    let total = 0;
    W.sel.forEach((it) => {
      if (it.hide || it.lock || it.t !== 'path' || !Array.isArray(it.sub)) return;
      const itemIdx = W.doc.items.indexOf(it);
      if (itemIdx < 0) return;
      it.sub.forEach((sp, si) => {
        if (!Array.isArray(sp.s) || sp.s.length > 48) return;
        sp.s.forEach((n, ni) => {
          if (total++ > 120) return;
          const isActive = ptDrag && ptDrag.item === it && ptDrag.si === si && ptDrag.ni === ni;
          // Generous invisible grab halo + crisp high-contrast draggable vertex dot
          s += `<circle data-gc-pt="${itemIdx}:${si}:${ni}" cx="${r2(n.x)}" cy="${r2(n.y)}" r="${11 * u}" fill="transparent" style="cursor:grab;pointer-events:all"/>`;
          s += `<circle data-gc-pt="${itemIdx}:${si}:${ni}" cx="${r2(n.x)}" cy="${r2(n.y)}" r="${(isActive ? 5.8 : 4.2) * u}" fill="${isActive ? '#f59e0b' : '#ffffff'}" stroke="${isActive ? '#0f172a' : '#0284c7'}" stroke-width="${1.8 * u}" style="cursor:grab;pointer-events:all"/>`;
        });
      });
    });
    if (ptDrag && ptDrag.node) {
      const n = ptDrag.node;
      const txt = `Pt (${Math.round(n.x)}, ${Math.round(n.y)})`;
      const pw = Math.max(94, txt.length * 7.2) * u;
      s += `<g pointer-events="none"><rect x="${r2(n.x + 10 * u)}" y="${r2(n.y - 24 * u)}" width="${r2(pw)}" height="${r2(19 * u)}" rx="${4 * u}" fill="#cbd5e1" fill-opacity="0.96" stroke="#0f172a" stroke-width="${1.4 * u}"/><text x="${r2(n.x + 10 * u + pw / 2)}" y="${r2(n.y - 11 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">${txt}</text></g>`;
    }
    s += '</g>';
    return s;
  }

  let directPtBoundSv = null;
  function bindDirectPointDrag() {
    const W = getState();
    if (!W || !W.sv || directPtBoundSv === W.sv) return;
    directPtBoundSv = W.sv;
    const toArt = (e) => {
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
    };
    W.sv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || W.tool === 'node') return;
      if (window.GeoPin && window.GeoPin.isActive()) return;
      if (window.GeoCut && window.GeoCut.isTrimActive && window.GeoCut.isTrimActive()) return;
      // Don't steal clicks from virtual drafting tool handles
      if (e.target && e.target.closest && (e.target.closest('[data-vt]') || e.target.closest('#gc-lab-anchor-handle'))) return;
      let hit = null;
      const el = e.target && e.target.closest && e.target.closest('[data-gc-pt]');
      if (el) {
        const [ii, si, ni] = el.getAttribute('data-gc-pt').split(':').map(Number);
        const it = W.doc.items[ii];
        const node = it && it.sub && it.sub[si] && it.sub[si].s && it.sub[si].s[ni];
        if (node && !it.lock) hit = { item: it, si, ni, node };
      }
      // Mathematical proximity hit-test in artboard coords (bypasses SVG path occlusion!)
      if (!hit && W.sel && W.sel.size) {
        const p = toArt(e);
        const rect = W.sv.getBoundingClientRect();
        const vb = W.sv.viewBox.baseVal;
        if (p && rect.width && vb.width) {
          const tol = 13 * (vb.width / rect.width);
          let bestD = tol;
          W.sel.forEach((it) => {
            if (it.hide || it.lock || it.t !== 'path' || !Array.isArray(it.sub)) return;
            it.sub.forEach((sp, si) => {
              if (!Array.isArray(sp.s) || sp.s.length > 48) return;
              sp.s.forEach((n, ni) => {
                const d = Math.hypot(p.x - n.x, p.y - n.y);
                if (d < bestD) { bestD = d; hit = { item: it, si, ni, node: n }; }
              });
            });
          });
        }
      }
      if (!hit) return;
      e.preventDefault(); e.stopPropagation();
      W.api.push();
      ptDrag = hit;
      W.api.draw();
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (!ptDrag) return;
      const p = toArt(e);
      if (!p) return;
      let tx = p.x, ty = p.y;
      if (!e.ctrlKey) {
        const spts = getAllSnapPoints(ptDrag.item);
        let best = null, bd = 12;
        for (let i = 0; i < spts.length; i++) {
          const d = Math.hypot(tx - spts[i][0], ty - spts[i][1]);
          if (d < bd) { bd = d; best = spts[i]; }
        }
        if (best) { tx = best[0]; ty = best[1]; }
        else {
          const sp = snapPoint({ x: tx, y: ty }, 1);
          if (sp) { tx = sp.x; ty = sp.y; }
        }
      }
      const n = ptDrag.node;
      const dx = tx - n.x, dy = ty - n.y;
      n.x = tx; n.y = ty;
      n.ix += dx; n.iy += dy;
      n.ox += dx; n.oy += dy;
      W.api.draw();
    });
    window.addEventListener('pointerup', () => {
      if (!ptDrag) return;
      const n = ptDrag.node;
      toast(`Moved point to (${Math.round(n.x)}, ${Math.round(n.y)}) px`);
      ptDrag = null;
      W.api.draw();
    });
  }

  // ------------------------------------------------------------------ Center-Anchor & Interior Click-Hold Move (works on unfilled wireframe shapes!)
  let bodyMoveBoundSv = null, bodyMove = null;
  function bindCenterAndBodyMove() {
    const W = getState();
    if (!W || !W.sv || bodyMoveBoundSv === W.sv) return;
    bodyMoveBoundSv = W.sv;
    const toArt = (e) => {
      const ctm = W.sv.getScreenCTM && W.sv.getScreenCTM();
      if (ctm) {
        const pt = W.sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(ctm.inverse());
        return { x: p.x, y: p.y };
      }
      return null;
    };

    W.sv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.altKey) return;
      if (W.tool && W.tool !== 'v') return;
      if (window.GeomVirtualTools && window.GeomVirtualTools.state && window.GeomVirtualTools.state.active) return;
      if (window.GeoCut && window.GeoCut.isTrimActive && window.GeoCut.isTrimActive()) return;
      if (window.GeoPin && window.GeoPin.isActive && window.GeoPin.isActive()) return;
      if (e.target && e.target.closest && (e.target.closest('[data-vt]') || e.target.closest('[data-gc-pt]') || e.target.closest('#gc-lab-anchor-handle'))) return;
      const p = toArt(e);
      if (!p) return;
      const rect = W.sv.getBoundingClientRect();
      const vb = W.sv.viewBox.baseVal;
      const u = rect.width ? (vb.width / rect.width) : 1;

      // Skip if clicking directly on any selected shape's vertex point (so Direct Point Drag wins!) or bbox corner resize handle
      if (W.sel && W.sel.size) {
        const sb = W.api.bbOf([...W.sel]);
        if (sb) {
          const corners = [[sb.x, sb.y], [sb.x + sb.w, sb.y], [sb.x + sb.w, sb.y + sb.h], [sb.x, sb.y + sb.h], [sb.x + sb.w / 2, sb.y - 18 * u]];
          if (corners.some(([cx, cy]) => Math.hypot(p.x - cx, p.y - cy) <= 11 * u)) return;
        }
        let nearVertex = false;
        const direct = W.api.getTool && W.api.getTool() === 'a';   // Direct Selection: points (also inside groups) always win
        const look = (it) => {
          if (nearVertex || !it) return;
          if (it.t === 'g' && Array.isArray(it.kids)) { it.kids.forEach(look); return; }
          if (it.t !== 'path' || !Array.isArray(it.sub)) return;
          it.sub.forEach((sp) => {
            if (!Array.isArray(sp.s) || (!direct && sp.s.length > 48)) return;
            if (sp.s.some((n) => Math.hypot(p.x - n.x, p.y - n.y) <= 13 * u)) nearVertex = true;
          });
        };
        W.sel.forEach(look);
        if (nearVertex) return;
      }

      // 1. Click-hold on ANY object's Center Anchor point (⊕) -> select & prepare to move from its center!
      let hitTargets = null, fromCenter = false;
      if (showCenters) {
        const items = (W.doc.items || []).slice().reverse();
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.hide || it.lock) continue;
          const b = W.api.bbOf([it]);
          if (!b) continue;
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          if (Math.hypot(p.x - cx, p.y - cy) <= 14 * u) {
            hitTargets = (W.sel && W.sel.has(it)) ? [...W.sel].filter((x) => !x.lock) : [it];
            fromCenter = true;
            break;
          }
        }
      }

      // 2. Click-hold anywhere inside a selected object's interior (even unfilled wireframe!) -> move selected!
      //    (not in Direct Selection: there a drag inside edits points or draws a marquee round them)
      if (!hitTargets && W.sel && W.sel.size && !(W.api.getTool && W.api.getTool() === 'a')) {
        const selList = [...W.sel].filter((x) => !x.lock);
        const sb = selList.length ? W.api.bbOf(selList) : null;
        if (sb && p.x >= sb.x + 6 * u && p.x <= sb.x + sb.w - 6 * u && p.y >= sb.y + 6 * u && p.y <= sb.y + sb.h - 6 * u) {
          hitTargets = selList;
        }
      }

      if (!hitTargets || !hitTargets.length) return;
      const b0 = W.api.bbOf(hitTargets);
      if (!b0) return;
      bodyMove = {
        targets: hitTargets,
        fromCenter,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startP: p,
        lastX: p.x,
        lastY: p.y,
        origCx: b0.x + b0.w / 2,
        origCy: b0.y + b0.h / 2,
        moved: false,
      };
      // If grabbing directly on a Center Anchor, take ownership immediately so ABD_vector doesn't start a marquee!
      if (fromCenter) {
        e.preventDefault(); e.stopPropagation();
        W.api.pick(hitTargets);
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!bodyMove) return;
      const W2 = getState();
      if (!W2) return;
      const p = toArt(e);
      if (!p) return;
      if (!bodyMove.moved) {
        if (Math.hypot(e.clientX - bodyMove.startClientX, e.clientY - bodyMove.startClientY) < 4) return;
        bodyMove.moved = true;
        W2.api.push();
        W2.api.pick(bodyMove.targets);
      }
      e.preventDefault();
      let desiredCx = bodyMove.origCx + (p.x - bodyMove.startP.x);
      let desiredCy = bodyMove.origCy + (p.y - bodyMove.startP.y);
      if (!e.ctrlKey && bodyMove.fromCenter) {
        const exclude = bodyMove.targets.length === 1 ? bodyMove.targets[0] : null;
        const sn = snapToRelativeAnchor(desiredCx, desiredCy, { excludeItem: exclude });
        if (sn && sn.snapped) { desiredCx = sn.x; desiredCy = sn.y; }
      }
      const curB = W2.api.bbOf(bodyMove.targets);
      if (!curB) return;
      const curCx = curB.x + curB.w / 2, curCy = curB.y + curB.h / 2;
      const dx = desiredCx - curCx, dy = desiredCy - curCy;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        bodyMove.targets.forEach((it) => W2.api.xform(it, W2.api.tr(dx, dy)));
        W2.api.draw();
      }
    });

    window.addEventListener('pointerup', () => {
      if (!bodyMove) return;
      const bm = bodyMove;
      bodyMove = null;
      if (bm.moved) {
        const W2 = getState();
        const b = W2 && W2.api.bbOf(bm.targets);
        if (b) toast(`Moved ${bm.targets.length} object(s) to center (${Math.round(b.x + b.w / 2)}, ${Math.round(b.y + b.h / 2)}).`);
      }
    });
  }

  // ------------------------------------------------------------------ Stacked-Object Click/Double-Click Cycling + Mini-Image Preview HUD
  let stackBoundSv = null, stackPopEl = null, stackState = { x: 0, y: 0, items: [], idx: 0 };

  function hideStackPop() {
    if (stackPopEl) stackPopEl.style.display = 'none';
  }

  function miniThumbSvg(W, it, size) {
    if (!W || !it || !window.ABD_vector) return '';
    const b = W.api.bbOf([it]);
    if (!b || (b.w < 0.5 && b.h < 0.5)) return '';
    const pad = Math.max(8, Math.max(b.w, b.h) * 0.14);
    const vx = r2(b.x - pad), vy = r2(b.y - pad), vw = r2(b.w + pad * 2), vh = r2(b.h + pad * 2);
    const body = window.ABD_vector.docSvg({ defs: W.doc.defs || '', items: [it] });
    return `<svg viewBox="${vx} ${vy} ${vw} ${vh}" width="${size}" height="${size}" style="display:block;background:#ffffff;border-radius:5px">${body}</svg>`;
  }

  function showStackPop(W, items, idx) {
    if (!stackPopEl) {
      stackPopEl = document.createElement('div');
      stackPopEl.id = 'gc-stack-pop';
      stackPopEl.style.cssText = 'position:fixed;bottom:36px;left:50%;transform:translateX(-50%);z-index:760;background:#2b333f;color:#eef2f7;border:1.5px solid #38bdf8;border-radius:10px;padding:8px 10px;box-shadow:0 12px 32px rgba(0,0,0,0.48);display:none;align-items:center;gap:10px;max-width:92vw;';
      document.body.appendChild(stackPopEl);
    }
    const active = items[idx];
    if (!active) { hideStackPop(); return; }
    const b = W.api.bbOf([active]) || { w: 0, h: 0 };
    const name = active.name || `Shape ${W.doc.items.indexOf(active) + 1}`;
    const thumbsHtml = items.map((it, i) => {
      const on = i === idx;
      const nm = it.name || `Shape ${W.doc.items.indexOf(it) + 1}`;
      return `<button type="button" data-stk-i="${i}" title="${i + 1}/${items.length}: ${nm}" style="padding:2px;border-radius:6px;border:2px solid ${on ? '#38bdf8' : '#526175'};background:${on ? '#0c4a6e' : '#1e252f'};cursor:pointer;position:relative;flex:none">`
        + miniThumbSvg(W, it, 34)
        + `<span style="position:absolute;bottom:1px;right:2px;background:#0f172a;color:#e2e8f0;font:800 9px/1.1 ui-monospace,Consolas,monospace;padding:1px 3px;border-radius:3px">${i + 1}</span>`
        + `</button>`;
    }).join('');

    stackPopEl.innerHTML = `
      <div style="flex:none;border:2px solid #38bdf8;border-radius:7px;padding:2px;background:#fff">${miniThumbSvg(W, active, 56)}</div>
      <div style="display:grid;gap:4px;min-width:155px">
        <div style="display:flex;align-items:center;gap:6px">
          <span style="background:#0284c7;color:#fff;font:800 10.5px ui-monospace,Consolas,monospace;padding:1px 6px;border-radius:4px">${idx + 1} / ${items.length}</span>
          <strong style="font-size:12px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px">${name}</strong>
        </div>
        <div style="font:700 10.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border-radius:4px;padding:1px 6px;width:fit-content">${Math.round(b.w)} × ${Math.round(b.h)} px · Click again to cycle</div>
        <div style="display:flex;align-items:center;gap:5px;overflow-x:auto;max-width:340px;padding-top:2px">${thumbsHtml}</div>
      </div>
      <button type="button" id="gc-stk-x" class="gc-btn sm" title="Close Stack Picker" style="align-self:flex-start">✕</button>
    `;
    stackPopEl.style.display = 'flex';
    stackPopEl.querySelector('#gc-stk-x').onclick = hideStackPop;
    stackPopEl.querySelectorAll('[data-stk-i]').forEach((btn) => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const i = Number(btn.getAttribute('data-stk-i'));
        if (items[i]) {
          stackState.idx = i;
          W.api.pick([items[i]]);
          renderLab();
          showStackPop(W, items, i);
        }
      };
    });
  }

  function bindStackedObjectCycle() {
    const W = getState();
    if (!W || !W.sv || stackBoundSv === W.sv) return;
    stackBoundSv = W.sv;
    let downInfo = null;
    const toArt = (e) => {
      const ctm = W.sv.getScreenCTM && W.sv.getScreenCTM();
      if (ctm) {
        const pt = W.sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(ctm.inverse());
        return { x: p.x, y: p.y };
      }
      return null;
    };
    W.sv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.shiftKey) { downInfo = null; return; }
      if (W.tool && W.tool !== 'v') { downInfo = null; return; }
      if (window.GeomVirtualTools && window.GeomVirtualTools.state && window.GeomVirtualTools.state.active) { downInfo = null; return; }
      if (window.GeoCut && window.GeoCut.isTrimActive && window.GeoCut.isTrimActive()) { downInfo = null; return; }
      if (window.GeoPin && window.GeoPin.isActive()) { downInfo = null; return; }
      if (e.target && e.target.closest && (e.target.closest('[data-vt]') || e.target.closest('[data-gc-pt]') || e.target.closest('#gc-lab-anchor-handle'))) { downInfo = null; return; }
      const p = toArt(e);
      if (!p) { downInfo = null; return; }
      const curSel = (W.sel && W.sel.size === 1) ? [...W.sel][0] : null;
      downInfo = { cx: e.clientX, cy: e.clientY, p, prevSel: curSel };
    }, true);

    W.sv.addEventListener('pointerup', (e) => {
      if (!downInfo) return;
      const d = downInfo; downInfo = null;
      if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) > 5) return; // was a drag, not a click
      if (ptDrag) return;
      const p = d.p;
      const stack = (W.doc.items || []).slice().reverse().filter((it) => {
        if (it.hide || it.lock) return false;
        const b = W.api.bbOf([it]);
        if (!b) return false;
        return p.x >= b.x - 8 && p.x <= b.x + b.w + 8 && p.y >= b.y - 8 && p.y <= b.y + b.h + 8;
      });
      if (stack.length < 2) { hideStackPop(); return; }
      const sameSpot = Math.hypot(p.x - stackState.x, p.y - stackState.y) <= 22 && stackState.items.length === stack.length;
      let nextIdx = 0;
      if (sameSpot) {
        nextIdx = (stackState.idx + 1) % stack.length;
      } else if (d.prevSel && stack.includes(d.prevSel)) {
        nextIdx = (stack.indexOf(d.prevSel) + 1) % stack.length;
      }
      stackState = { x: p.x, y: p.y, items: stack, idx: nextIdx };
      // Defer 1 microtask so ABD_vector's own click handler finishes first, then lock in the cycled target cleanly
      setTimeout(() => {
        W.api.pick([stack[nextIdx]]);
        renderLab();
        showStackPop(W, stack, nextIdx);
      }, 0);
    }, false);
  }

  function snapPoint(p, u) {
    // 0a. Snap to Intersection & Tangent-Touch Points (e.g. Hex-Circle contact points) for ANY shape start point!
    const W = window.ABD_vector && window.ABD_vector.state;
    if (W && W.doc && W.doc.items && window.GeoCut && window.GeoCut.getContactPoints) {
      const tpts = window.GeoCut.getContactPoints(W.doc.items);
      const ttol = Math.max(12 * u, 11);
      let bestT = null, bdT = ttol;
      for (let i = 0; i < tpts.length; i++) {
        const d = Math.hypot(p.x - tpts[i][0], p.y - tpts[i][1]);
        if (d < bdT) { bdT = d; bestT = { x: tpts[i][0], y: tpts[i][1] }; }
      }
      if (bestT) return bestT;
    }
    // 0. Snap to External Center-Inline Anchor Points (even outside artboard!)
    if (window.GeoExtAnchors && window.GeoExtAnchors.getSnapPoints) {
      const epts = window.GeoExtAnchors.getSnapPoints();
      const etol = Math.max(12 * u, 10);
      let bestE = null, bdE = etol;
      for (let i = 0; i < epts.length; i++) {
        const d = Math.hypot(p.x - epts[i][0], p.y - epts[i][1]);
        if (d < bdE) { bdE = d; bestE = { x: epts[i][0], y: epts[i][1] }; }
      }
      if (bestE) return bestE;
    }
    // 1. Snap to every Object's Center Anchor point first (for connecting lines, shapes & drafting tools!)
    if (showCenters) {
      const cpts = getObjectCenterAnchors();
      const ctol = Math.max(10 * u, 8);
      let bestC = null, bdC = ctol;
      for (let i = 0; i < cpts.length; i++) {
        const d = Math.hypot(p.x - cpts[i][0], p.y - cpts[i][1]);
        if (d < bdC) { bdC = d; bestC = { x: cpts[i][0], y: cpts[i][1] }; }
      }
      if (bestC) return bestC;
    }
    // 2. Snap to active Pixel Anchors (border offset perimeter points)!
    if (window.GeomVirtualTools && window.GeomVirtualTools.getAnchorPoints) {
      const aps = window.GeomVirtualTools.getAnchorPoints();
      const atol = Math.max(8 * u, 6);
      let best = null, bd = atol;
      for (let i = 0; i < aps.length; i++) {
        const d = Math.hypot(p.x - aps[i][0], p.y - aps[i][1]);
        if (d < bd) { bd = d; best = { x: aps[i][0], y: aps[i][1] }; }
      }
      if (best) return best;
    }
    if (gridMode === 'none' || !window.ABD_vector || !window.ABD_vector.state) return null;
    const VB = window.ABD_vector.state.VB;
    const [bx, by, bw, bh] = VB;
    const s = Math.max(8, gridStep);
    const tol = Math.max(6 * u, s * 0.28);

    if (gridMode === 'square') {
      const sx = bx + Math.round((p.x - bx) / s) * s;
      const sy = by + Math.round((p.y - by) / s) * s;
      if (Math.hypot(p.x - sx, p.y - sy) <= tol) return { x: sx, y: sy };
    } else if (gridMode === 'iso') {
      const dx = s * Math.cos(Math.PI / 6);
      const col = Math.round((p.x - bx) / dx);
      const sx = bx + col * dx;
      const yOff = (Math.abs(col) % 2) * (s / 2);
      const sy = by + yOff + Math.round((p.y - by - yOff) / s) * s;
      if (Math.hypot(p.x - sx, p.y - sy) <= tol) return { x: sx, y: sy };
    } else if (gridMode === 'polar') {
      const cx = bx + bw / 2, cy = by + bh / 2;
      const r = Math.hypot(p.x - cx, p.y - cy);
      const ang = Math.atan2(p.y - cy, p.x - cx);
      const sr = Math.round(r / s) * s;
      const stepA = Math.PI / 12; // 15 deg
      const sa = Math.round(ang / stepA) * stepA;
      const sx = cx + Math.cos(sa) * sr, sy = cy + Math.sin(sa) * sr;
      if (Math.hypot(p.x - sx, p.y - sy) <= tol) return { x: sx, y: sy };
    }
    return null;
  }

  // ------------------------------------------------------------------ Smooth Path Builders (Catmull-Rom -> Cubic Bézier)
  function smoothClosedD(pts) {
    const n = pts.length;
    if (n < 3) return '';
    const q = (i) => pts[(i + n) % n];
    let d = `M${r2(q(0)[0])} ${r2(q(0)[1])}`;
    for (let i = 0; i < n; i++) {
      const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2);
      d += `C${r2(b[0] + (c[0] - a[0]) / 6)} ${r2(b[1] + (c[1] - a[1]) / 6)} ${r2(c[0] - (e[0] - b[0]) / 6)} ${r2(c[1] - (e[1] - b[1]) / 6)} ${r2(c[0])} ${r2(c[1])}`;
    }
    return d + 'Z';
  }
  function smoothOpenD(pts) {
    const n = pts.length;
    if (n < 2) return '';
    const q = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2);
      d += `C${r2(b[0] + (c[0] - a[0]) / 6)} ${r2(b[1] + (c[1] - a[1]) / 6)} ${r2(c[0] - (e[0] - b[0]) / 6)} ${r2(c[1] - (e[1] - b[1]) / 6)} ${r2(c[0])} ${r2(c[1])}`;
    }
    return d;
  }
  const polyD = (pts, closed = true) => (pts.length ? 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + (closed ? 'Z' : '') : '');

  // ------------------------------------------------------------------ Parametric Geometric Primitives (with exact formulas & SHA-256 recipes!)
  const GENERATORS = {
    superformula: {
      name: 'Gielis Superformula',
      formula: 'r(θ) = (|cos(mθ/4)/a|^n2 + |sin(mθ/4)/b|^n3)^(-1/n1)',
      params: [
        ['m', 'Symmetry m (Lobes/Sides)', 1, 24, 1, 6],
        ['n1', 'Shape Exponent n1', 0.2, 12, 0.1, 1.0],
        ['n2', 'Cosine Exponent n2', 0.2, 12, 0.1, 1.8],
        ['n3', 'Sine Exponent n3', 0.2, 12, 0.1, 1.8],
        ['a', 'Scale a', 0.2, 3, 0.1, 1.0],
        ['b', 'Scale b', 0.2, 3, 0.1, 1.0],
        ['R', 'Radius (px)', 40, 320, 5, 165],
        ['rot', 'Rotation (°)', -180, 180, 5, 0],
      ],
      build(p, cx, cy) {
        const pts = [], steps = 180, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        let maxR = 1e-6;
        const raw = [];
        for (let i = 0; i < steps; i++) {
          const th = (i / steps) * Math.PI * 2;
          const t1 = Math.pow(Math.abs(Math.cos((p.m * th) / 4) / Math.max(0.05, p.a)), p.n2);
          const t2 = Math.pow(Math.abs(Math.sin((p.m * th) / 4) / Math.max(0.05, p.b)), p.n3);
          const rr = Math.pow(t1 + t2, -1 / Math.max(0.05, p.n1));
          const safeR = isFinite(rr) ? Math.min(20, rr) : 0;
          if (safeR > maxR) maxR = safeR;
          raw.push([th, safeR]);
        }
        raw.forEach(([th, rr]) => {
          const rad = (rr / maxR) * p.R;
          const x = Math.cos(th) * rad, y = Math.sin(th) * rad;
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        });
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    polarwave: {
      name: 'Polar Wave Loop (Sine/Sq/Tri/Saw)',
      formula: 'r(θ) = R + A·wave(kθ + φ) · (0=Sin 1=Sq 2=Tri 3=Saw)',
      params: [
        ['wave', 'Wave (0=Sin 1=Sq 2=Tri 3=Saw)', 0, 3, 1, 0],
        ['a', 'Radius X (a)', 40, 300, 5, 160],
        ['b', 'Radius Y (b)', 40, 300, 5, 160],
        ['freq', 'Wave Cycles (k)', 1, 32, 1, 8],
        ['amp', 'Wave Amplitude (px)', 0, 80, 2, 24],
        ['phase', 'Phase (°)', -180, 180, 5, 0],
        ['rot', 'Rotation (°)', -180, 180, 5, 0],
      ],
      build(p, cx, cy) {
        const wNames = ['sine', 'square', 'triangle', 'sawtooth'];
        const wType = wNames[Math.round(p.wave) % 4] || 'sine';
        const evalW = window.GeoRecipe ? window.GeoRecipe.evalWave : (_, x) => Math.sin(x);
        const pts = [], steps = 180, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        const ph = ((p.phase || 0) * Math.PI) / 180;
        for (let i = 0; i < steps; i++) {
          const th = (i / steps) * Math.PI * 2;
          const wv = evalW(wType, p.freq * th + ph) * p.amp;
          const x = (p.a + wv) * Math.cos(th), y = (p.b + wv) * Math.sin(th);
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: wType === 'sine' ? smoothClosedD(pts) : polyD(pts, true), closed: true }];
      },
    },
    astroid: {
      name: 'Astroid (4-Cusp Star)',
      formula: 'x = a·cos³(t),  y = a·sin³(t)',
      params: [['a', 'Radius (px)', 40, 300, 5, 165], ['rot', 'Rotation (°)', -180, 180, 5, 0]],
      build(p, cx, cy) {
        const pts = [], steps = 120, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const x = p.a * Math.pow(Math.cos(t), 3), y = p.a * Math.pow(Math.sin(t), 3);
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    heart: {
      name: 'Heart Curve (Parametric)',
      formula: 'x = 16sin³(t),  y = 13cos(t)−5cos(2t)−2cos(3t)−cos(4t)',
      params: [['scale', 'Scale (px)', 3, 22, 0.5, 9.5], ['rot', 'Rotation (°)', -180, 180, 5, 0]],
      build(p, cx, cy) {
        const pts = [], steps = 140, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const x = p.scale * 16 * Math.pow(Math.sin(t), 3);
          const y = -p.scale * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    lemniscate: {
      name: 'Lemniscate (Infinity ∞)',
      formula: 'x = a·cos(t)/(1+sin²t),  y = a·sin(t)cos(t)/(1+sin²t)',
      params: [['a', 'Half-Width a (px)', 50, 320, 5, 190], ['rot', 'Rotation (°)', -180, 180, 5, 0]],
      build(p, cx, cy) {
        const pts = [], steps = 140, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t), den = 1 + s * s;
          const x = (p.a * c) / den, y = (p.a * s * c) / den;
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    butterfly: {
      name: 'Butterfly Curve (Temple Fay)',
      formula: 'r = e^cos(t) − 2cos(4t) + sin⁵(t/12)',
      params: [['scale', 'Scale (px)', 16, 80, 2, 42], ['rot', 'Rotation (°)', -180, 180, 5, 0]],
      build(p, cx, cy) {
        const pts = [], steps = 240, rot = (p.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const r = (Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin(t / 12), 5)) * p.scale;
          const x = Math.sin(t) * r, y = -Math.cos(t) * r;
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    fourier: {
      name: 'Fourier Epicycle Wave (N Harmonics)',
      formula: 'f_N(t) = (4/π)·Σ[k=0..N−1] sin((2k+1)t)/(2k+1)',
      params: [['N', 'Harmonics N (1=Sine → 30=Square)', 1, 30, 1, 5], ['cycles', 'Cycles', 1, 6, 1, 3], ['amp', 'Amplitude (px)', 20, 160, 5, 80], ['len', 'Length (px)', 160, 680, 10, 480]],
      build(p, cx, cy) {
        const pts = [], steps = 240, x0 = cx - p.len / 2, N = Math.max(1, Math.round(p.N));
        for (let i = 0; i <= steps; i++) {
          const f = i / steps, t = f * p.cycles * Math.PI * 2;
          let sum = 0;
          for (let k = 0; k < N; k++) sum += Math.sin((2 * k + 1) * t) / (2 * k + 1);
          pts.push([x0 + f * p.len, cy - (4 / Math.PI) * sum * p.amp]);
        }
        return [{ d: smoothOpenD(pts), closed: false, strokeOnly: true }];
      },
    },
    superellipse: {
      name: 'Superellipse / Squircle',
      formula: '|x/a|^n + |y/b|^n = 1',
      params: [
        ['n', 'Exponent n (0.4=Star · 2=Circle · 5=Squircle)', 0.35, 8, 0.05, 3.2],
        ['rx', 'Width Radius', 40, 320, 5, 160],
        ['ry', 'Height Radius', 40, 320, 5, 160],
        ['rot', 'Rotation (°)', -180, 180, 5, 0],
      ],
      build(p, cx, cy) {
        const pts = [], steps = 96, rot = p.rot * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const ct = Math.cos(t), st = Math.sin(t);
          const x = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / p.n) * p.rx;
          const y = Math.sign(st) * Math.pow(Math.abs(st), 2 / p.n) * p.ry;
          pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
        }
        return [{ d: smoothClosedD(pts), closed: true }];
      },
    },
    ngon: {
      name: 'Regular N-Gon / Star',
      params: [
        ['sides', 'Points / Sides', 3, 36, 1, 8],
        ['inner', 'Inner Radius % (100 = Polygon)', 15, 100, 1, 52],
        ['rad', 'Outer Radius', 60, 640, 5, 320],
        ['round', 'Smoothness (0=Sharp · 1=Curved)', 0, 1, 1, 0],
      ],
      build(p, cx, cy) {
        const isPoly = p.inner >= 99.5;
        const count = isPoly ? Math.round(p.sides) : Math.round(p.sides) * 2;
        const pts = [];
        for (let i = 0; i < count; i++) {
          const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
          const rr = (!isPoly && i % 2 === 1) ? p.rad * (p.inner / 100) : p.rad;
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        return [{ d: p.round ? smoothClosedD(pts) : polyD(pts, true), closed: true }];
      },
    },
    reuleaux: {
      name: 'Reuleaux Polygon (Constant Width)',
      params: [
        ['sides', 'Odd Sides (3, 5, 7, 9)', 3, 9, 2, 3],
        ['rad', 'Radius', 60, 600, 5, 300],
        ['rot', 'Rotation (°)', -180, 180, 5, 0],
      ],
      build(p, cx, cy) {
        const n = Math.max(3, Math.round(p.sides) | 1);
        const verts = [];
        const rot = (p.rot - 90) * Math.PI / 180;
        for (let i = 0; i < n; i++) {
          const a = rot + (i / n) * Math.PI * 2;
          verts.push([cx + Math.cos(a) * p.rad, cy + Math.sin(a) * p.rad]);
        }
        const chord = Math.hypot(verts[0][0] - verts[(n - 1) / 2][0], verts[0][1] - verts[(n - 1) / 2][1]);
        let d = `M${r2(verts[0][0])} ${r2(verts[0][1])}`;
        for (let i = 0; i < n; i++) {
          const nxt = verts[(i + 1) % n];
          d += `A${r2(chord)} ${r2(chord)} 0 0 1 ${r2(nxt[0])} ${r2(nxt[1])}`;
        }
        return [{ d: d + 'Z', closed: true }];
      },
    },
    spirograph: {
      name: 'Spirograph (Hypotrochoid / Epitrochoid)',
      params: [
        ['R', 'Outer Ring R', 20, 120, 1, 72],
        ['r', 'Rolling Wheel r', 5, 72, 1, 21],
        ['d', 'Pen Offset d', 5, 100, 1, 48],
        ['epi', 'Mode (0=Inside · 1=Outside)', 0, 1, 1, 0],
      ],
      build(p, cx, cy) {
        const R = Math.round(p.R), r = Math.max(2, Math.round(p.r)), d = p.d;
        const turns = r / gcd(R, r);
        const steps = Math.min(600, Math.max(120, Math.round(turns * 48)));
        const raw = [];
        let maxR = 1;
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2 * turns;
          let x, y;
          if (p.epi) {
            x = (R + r) * Math.cos(t) - d * Math.cos(((R + r) / r) * t);
            y = (R + r) * Math.sin(t) - d * Math.sin(((R + r) / r) * t);
          } else {
            x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
            y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
          }
          maxR = Math.max(maxR, Math.hypot(x, y));
          raw.push([x, y]);
        }
        const sc = 160 / maxR;
        return [{ d: smoothClosedD(raw.map(([x, y]) => [cx + x * sc, cy + y * sc])), closed: true, strokeOnly: true }];
      },
    },
    rose: {
      name: 'Rose Curve  r = cos(n/d · θ)',
      params: [
        ['n', 'Numerator n', 1, 12, 1, 5],
        ['d', 'Denominator d', 1, 9, 1, 3],
        ['rad', 'Radius', 60, 600, 5, 320],
      ],
      build(p, cx, cy) {
        const n = Math.round(p.n), d = Math.round(p.d);
        const k = n / d;
        const period = ((n * d) % 2 === 0 ? 2 : 1) * d * Math.PI;
        const steps = Math.min(480, Math.max(96, Math.round(period * 28)));
        const pts = [];
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * period;
          const r = p.rad * Math.cos(k * t);
          pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
        }
        return [{ d: smoothClosedD(pts), closed: true, strokeOnly: true }];
      },
    },
    lissajous: {
      name: 'Lissajous Harmonic Figure',
      params: [
        ['a', 'Freq X (a)', 1, 9, 1, 3],
        ['b', 'Freq Y (b)', 1, 9, 1, 4],
        ['phase', 'Phase Shift (°)', 0, 180, 5, 90],
        ['rad', 'Radius', 60, 600, 5, 310],
      ],
      build(p, cx, cy) {
        const pts = [], steps = 180, ph = p.phase * Math.PI / 180;
        for (let i = 0; i < steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          pts.push([cx + p.rad * Math.sin(p.a * t + ph), cy + p.rad * Math.sin(p.b * t)]);
        }
        return [{ d: smoothClosedD(pts), closed: true, strokeOnly: true }];
      },
    },
    spiral: {
      name: 'Archimedean / Golden Spiral',
      params: [
        ['turns', 'Turns', 1, 10, 0.5, 4],
        ['rad', 'Outer Radius', 60, 600, 5, 330],
        ['log', 'Growth (0=Linear · 1=Log/Golden)', 0, 1, 0.05, 0.25],
      ],
      build(p, cx, cy) {
        const pts = [], steps = Math.round(p.turns * 36);
        for (let i = 0; i <= steps; i++) {
          const f = i / steps;
          const t = f * p.turns * Math.PI * 2;
          const lin = f, exp = (Math.exp(2.4 * f) - 1) / (Math.exp(2.4) - 1);
          const r = p.rad * (lin * (1 - p.log) + exp * p.log);
          pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
        }
        return [{ d: smoothOpenD(pts), closed: false, strokeOnly: true }];
      },
    },
    wedge: {
      name: 'Arc / Sector / Donut Wedge',
      params: [
        ['start', 'Start Angle (°)', -180, 180, 5, -90],
        ['sweep', 'Sweep Angle (°)', 15, 355, 5, 120],
        ['rad', 'Outer Radius', 60, 600, 5, 320],
        ['inner', 'Inner Donut % (0=Pie)', 0, 85, 5, 40],
      ],
      build(p, cx, cy) {
        const a0 = p.start * Math.PI / 180, a1 = (p.start + p.sweep) * Math.PI / 180;
        const R = p.rad, r = p.rad * (p.inner / 100);
        const large = p.sweep > 180 ? 1 : 0;
        const x0 = cx + Math.cos(a0) * R, y0 = cy + Math.sin(a0) * R;
        const x1 = cx + Math.cos(a1) * R, y1 = cy + Math.sin(a1) * R;
        let d;
        if (r < 1) {
          d = `M${r2(cx)} ${r2(cy)}L${r2(x0)} ${r2(y0)}A${r2(R)} ${r2(R)} 0 ${large} 1 ${r2(x1)} ${r2(y1)}Z`;
        } else {
          const ix1 = cx + Math.cos(a1) * r, iy1 = cy + Math.sin(a1) * r;
          const ix0 = cx + Math.cos(a0) * r, iy0 = cy + Math.sin(a0) * r;
          d = `M${r2(x0)} ${r2(y0)}A${r2(R)} ${r2(R)} 0 ${large} 1 ${r2(x1)} ${r2(y1)}L${r2(ix1)} ${r2(iy1)}A${r2(r)} ${r2(r)} 0 ${large} 0 ${r2(ix0)} ${r2(iy0)}Z`;
        }
        return [{ d, closed: true }];
      },
    },
    guilloche: {
      name: 'Guilloché Braided Ribbon',
      params: [
        ['waves', 'Waves', 1, 8, 1, 3],
        ['strands', 'Braided Strands', 1, 6, 1, 3],
        ['amp', 'Wave Height', 10, 120, 5, 45],
        ['len', 'Length', 160, 1280, 10, 760],
      ],
      build(p, cx, cy) {
        const out = [], x0 = cx - p.len / 2, steps = Math.round(p.waves * 16);
        for (let s = 0; s < Math.round(p.strands); s++) {
          const ph = (s / p.strands) * Math.PI * 2;
          const pts = [];
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            pts.push([x0 + f * p.len, cy + Math.sin(f * p.waves * Math.PI * 2 + ph) * p.amp]);
          }
          out.push({ d: smoothOpenD(pts), closed: false, strokeOnly: true });
        }
        return out;
      },
    },
    diatom: {
      name: 'Diatom / Radiolarian Cell',
      formula: 'r(θ) = R(1 + 0.14cos(mθ)) + concentric pore rings + radial cilia',
      params: [
        ['lobes', 'Symmetry Lobes (m)', 3, 24, 1, 8],
        ['rings', 'Membrane Rings', 1, 5, 1, 3],
        ['cilia', 'Outer Cilia Spikes', 0, 48, 2, 16],
        ['rad', 'Outer Radius (px)', 60, 620, 10, 300],
      ],
      build(p, cx, cy) {
        const out = [];
        const m = Math.round(p.lobes), rings = Math.round(p.rings), cilia = Math.round(p.cilia), R = p.rad;
        const mkC = (x, y, r) => ({ d: `M${r2(x - r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x + r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x - r)} ${r2(y)}Z`, closed: true, strokeOnly: true });
        // Outer & inner undulating cell membranes
        for (let rg = 0; rg < rings; rg++) {
          const frac = 1 - rg * (0.68 / Math.max(1, rings));
          const rr = R * frac;
          const amp = (rg === 0 ? 0.12 : 0.06) * rr;
          const pts = [], steps = Math.max(72, m * 12);
          for (let i = 0; i < steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const r = rr + Math.cos(m * t + (rg % 2 ? Math.PI / m : 0)) * amp;
            pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
          }
          out.push({ d: smoothClosedD(pts), closed: true, strokeOnly: true });
        }
        // Central nucleus + organelle pores
        out.push(mkC(cx, cy, R * 0.14));
        const poreR = Math.max(4, R * 0.055);
        for (let i = 0; i < m; i++) {
          const a = (i / m) * Math.PI * 2;
          out.push(mkC(cx + Math.cos(a) * R * 0.48, cy + Math.sin(a) * R * 0.48, poreR));
          out.push({ d: `M${r2(cx + Math.cos(a) * R * 0.16)} ${r2(cy + Math.sin(a) * R * 0.16)}L${r2(cx + Math.cos(a) * R * 0.88)} ${r2(cy + Math.sin(a) * R * 0.88)}`, strokeOnly: true });
        }
        // Outer radial cilia / spines
        for (let i = 0; i < cilia; i++) {
          const a = (i / cilia) * Math.PI * 2;
          const r0 = R * (1 + 0.12 * Math.cos(m * a));
          const r1 = r0 + R * (i % 2 === 0 ? 0.24 : 0.13);
          out.push({ d: `M${r2(cx + Math.cos(a) * r0)} ${r2(cy + Math.sin(a) * r0)}L${r2(cx + Math.cos(a) * r1)} ${r2(cy + Math.sin(a) * r1)}`, strokeOnly: true });
        }
        return out;
      },
    },
    phyllotaxis: {
      name: 'Phyllotaxis Golden Lattice',
      formula: 'θ_i = i · 137.508° (golden angle),  r_i = R · √(i / N)',
      params: [
        ['count', 'Cells / Seeds (N)', 12, 160, 4, 64],
        ['cellR', 'Cell Radius (px)', 4, 48, 1, 14],
        ['rad', 'Colony Radius (px)', 80, 640, 10, 310],
        ['grow', 'Outward Growth %', 0, 120, 10, 50],
      ],
      build(p, cx, cy) {
        const out = [], N = Math.round(p.count), ga = Math.PI * (3 - Math.sqrt(5));
        const mkC = (x, y, r) => ({ d: `M${r2(x - r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x + r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x - r)} ${r2(y)}Z`, closed: true, strokeOnly: true });
        for (let i = 1; i <= N; i++) {
          const f = Math.sqrt(i / N);
          const a = i * ga;
          const rr = f * p.rad;
          const cr = Math.max(2, p.cellR * (1 - (p.grow / 200) + (p.grow / 100) * f));
          out.push(mkC(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, cr));
        }
        return out;
      },
    },
    guilloche_rosette: {
      name: 'Currency Guilloché Rosette',
      formula: 'r_k(θ) = R_k + A·sin(mθ + φ_k) + B·cos(2mθ − φ_k)  (k = 1..L interlaced engraving rings)',
      params: [
        ['lobes', 'Wave Lobes (m)', 4, 36, 1, 12],
        ['strands', 'Interlaced Rings (L)', 4, 28, 1, 12],
        ['amp', 'Wave Amplitude (px)', 8, 140, 2, 46],
        ['rad', 'Outer Radius (px)', 100, 640, 10, 340],
      ],
      build(p, cx, cy) {
        const out = [];
        const m = Math.round(p.lobes), L = Math.round(p.strands), A = p.amp, R = p.rad;
        const steps = Math.max(96, m * 12);
        for (let k = 0; k < L; k++) {
          const f = L === 1 ? 0.5 : k / (L - 1);
          const rk = R * (0.48 + f * 0.48);
          const ph = (k / L) * Math.PI * 2;
          const pts = [];
          for (let i = 0; i < steps; i++) {
            const t = (i / steps) * Math.PI * 2;
            const r = rk + A * Math.sin(m * t + ph) + (A * 0.32) * Math.cos(2 * m * t - ph * 1.5);
            pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
          }
          out.push({ d: smoothClosedD(pts), closed: true, strokeOnly: true });
        }
        return out;
      },
    },
  };

  // ------------------------------------------------------------------ Helpers to work with ABD_vector items
  function getState() { return window.ABD_vector && window.ABD_vector.state; }
  function selectedList() { const W = getState(); return W ? [...W.sel] : []; }
  function itemCenter(it) {
    const W = getState();
    const b = W && W.api.bbOf([it]);
    if (b) return [b.x + b.w / 2, b.y + b.h / 2, b.w, b.h];
    const VB = W ? W.VB : [0, 0, 1600, 1600];
    return [VB[0] + VB[2] / 2, VB[1] + VB[3] / 2, 200, 200];
  }
  function insertPathDefs(paths, label, recipeMeta) {
    const W = getState();
    if (!W) return;
    W.api.push();
    const pnt = W.paint || { fill: 'none', stroke: '#1d2330', sw: 0.05 };
    const created = [];
    const allD = paths.map((pd) => pd.d).join(' ');
    const rec = (recipeMeta && window.GeoRecipe)
      ? window.GeoRecipe.makeRecipe(recipeMeta.kind, recipeMeta.formula, recipeMeta.params, allD)
      : null;
    paths.forEach((pd) => {
      const sub = window.ABD_vector.parseD(pd.d);
      if (!sub.length) return;
      const strokeOnly = !!pd.strokeOnly;
      const it = {
        t: 'path',
        sub,
        fill: strokeOnly ? 'none' : (pnt.fill && pnt.fill !== 'none' ? pnt.fill : 'none'),
        stroke: (pnt.stroke && pnt.stroke !== 'none') ? pnt.stroke : '#1d2330',
        sw: pnt.sw != null ? pnt.sw : 0.1,
        cap: 'round',
        join: 'round',
        name: (label || 'Geometric Shape') + (rec ? ` #${rec.shortRid.slice(0, 6)}` : ''),
        recipe: rec || undefined,
        rid: rec ? rec.rid : undefined,
        aid: rec ? rec.aid : undefined,
      };
      if (!it.sw) delete it.sw;
      W.doc.items.push(it);
      created.push(it);
    });
    if (created.length) {
      W.api.pick(created);
      toast(`Inserted ${label}${rec ? ` [Recipe #${rec.shortRid}]` : ''} (${created.length} editable path${created.length === 1 ? '' : 's'}).`);
    }
  }

  // Sample a path's first subpath into N evenly distributed points (for Morph / Mutate)
  function sampleSubpath(sp, count) {
    const s = sp.s, n = s.length;
    if (n < 2) return [];
    const segs = sp.c ? n : n - 1;
    const dense = [];
    const perSeg = 16;
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % n];
      for (let j = 0; j < perSeg; j++) {
        const t = j / perSeg, u = 1 - t;
        const x = u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x;
        const y = u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y;
        dense.push([x, y]);
      }
    }
    if (!sp.c) dense.push([s[n - 1].x, s[n - 1].y]);
    // Compute arc lengths
    const cum = [0];
    for (let i = 1; i < dense.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    }
    const total = cum[cum.length - 1] || 1;
    const out = [];
    let k = 0;
    for (let i = 0; i < count; i++) {
      const target = (i / (sp.c ? count : Math.max(1, count - 1))) * total;
      while (k < cum.length - 2 && cum[k + 1] < target) k++;
      const span = (cum[k + 1] - cum[k]) || 1;
      const f = (target - cum[k]) / span;
      out.push([dense[k][0] + (dense[k + 1][0] - dense[k][0]) * f, dense[k][1] + (dense[k + 1][1] - dense[k][1]) * f]);
    }
    return out;
  }

  function mutateSelected(mode, amount, freq) {
    const W = getState();
    const sel = selectedList().filter((it) => it.t === 'path');
    if (!sel.length) return toast('Select at least one path or shape first.');
    W.api.push();
    let seed = 1337;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };

    sel.forEach((it) => {
      const [cx, cy, bw, bh] = itemCenter(it);
      const scaleRef = Math.max(20, Math.min(bw, bh));
      it.sub.forEach((sp) => {
        const N = Math.max(24, Math.min(180, Math.round(freq * 6)));
        const pts = sampleSubpath(sp, N);
        if (pts.length < 2) return;
        const next = pts.map(([x, y], i) => {
          const prev = pts[(i - 1 + pts.length) % pts.length];
          const nxt = pts[(i + 1) % pts.length];
          let nx = -(nxt[1] - prev[1]), ny = nxt[0] - prev[0];
          const nl = Math.hypot(nx, ny) || 1;
          nx /= nl; ny /= nl;
          if (mode === 'pucker') {
            const dx = x - cx, dy = y - cy;
            const k = (amount / 100) * Math.sin((i / pts.length) * Math.PI * 2 * Math.max(2, Math.round(freq / 2)));
            return [x + dx * k * 0.65, y + dy * k * 0.65];
          }
          if (mode === 'wave') {
            const amp = (amount / 100) * scaleRef * 0.22;
            const w = Math.sin((i / pts.length) * Math.PI * 2 * freq) * amp;
            return [x + nx * w, y + ny * w];
          }
          if (mode === 'facet') {
            const amp = (amount / 100) * scaleRef * 0.16;
            const sgn = i % 2 === 0 ? 1 : -1;
            return [x + nx * amp * sgn, y + ny * amp * sgn];
          }
          if (mode === 'offset') {
            const d = (amount / 100) * scaleRef * 0.35;
            return [x + nx * d, y + ny * d];
          }
          if (mode === 'chaos') {
            const amp = (amount / 100) * scaleRef * 0.18;
            return [x + rnd() * amp, y + rnd() * amp];
          }
          return [x, y];
        });
        const dStr = (mode === 'facet') ? polyD(next, sp.c) : (sp.c ? smoothClosedD(next) : smoothOpenD(next));
        const parsed = window.ABD_vector.parseD(dStr);
        if (parsed[0]) sp.s = parsed[0].s;
      });
    });
    W.api.draw();
    toast(`Applied ${mode} mutation to ${sel.length} shape(s).`);
  }

  function morphTwoSelected(steps) {
    const W = getState();
    const sel = selectedList().filter((it) => it.t === 'path');
    if (sel.length < 2) return toast('Select two shapes (Shift+click) to morph between them.');
    const A = sel[0], B = sel[1];
    if (!A.sub[0] || !B.sub[0]) return;
    const N = 72;
    const pA = sampleSubpath(A.sub[0], N);
    const pB = sampleSubpath(B.sub[0], N);
    if (pA.length < 2 || pB.length < 2) return;
    W.api.push();
    const created = [];
    const closed = A.sub[0].c && B.sub[0].c;
    for (let k = 1; k <= steps; k++) {
      const t = k / (steps + 1);
      const pts = pA.map(([ax, ay], i) => [ax + (pB[i][0] - ax) * t, ay + (pB[i][1] - ay) * t]);
      const sub = window.ABD_vector.parseD(closed ? smoothClosedD(pts) : smoothOpenD(pts));
      const it = {
        t: 'path',
        sub,
        fill: A.fill || 'none',
        stroke: A.stroke || '#077568',
        sw: A.sw || 2,
        op: 0.85,
        cap: 'round',
        join: 'round',
        name: `Morph ${k}/${steps}`,
      };
      W.doc.items.push(it);
      created.push(it);
    }
    W.api.pick([A, ...created, B]);
    toast(`Generated ${steps} morphed blend steps.`);
  }

  function applyRadialArray(copies, orbit, mirrorAlt, twistDeg, scaleStep) {
    const W = getState();
    const sel = selectedList();
    if (!sel.length) return toast('Select a shape or line first.');
    W.api.push();
    const VB = W.VB;
    const cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2;
    const created = [];
    sel.forEach((orig) => {
      const [ox, oy] = itemCenter(orig);
      const baseCx = orbit > 0 ? cx : ox, baseCy = orbit > 0 ? cy : oy;
      for (let i = 1; i < copies; i++) {
        const c = clone(orig);
        const ang = (i / copies) * Math.PI * 2;
        if (orbit > 0) W.api.xform(c, W.api.tr(baseCx - ox, baseCy - oy - orbit));
        if (mirrorAlt && i % 2 === 1) W.api.xform(c, W.api.sc(-1, 1, baseCx, baseCy));
        const scF = Math.pow(1 + scaleStep / 100, i);
        if (Math.abs(scF - 1) > 0.001) W.api.xform(c, W.api.sc(scF, scF, baseCx, baseCy));
        W.api.xform(c, W.api.rot(ang + (twistDeg * i * Math.PI) / 180, baseCx, baseCy));
        W.doc.items.push(c);
        created.push(c);
      }
      if (orbit > 0) W.api.xform(orig, W.api.tr(baseCx - ox, baseCy - oy - orbit));
    });
    W.api.pick([...sel, ...created]);
    toast(`Created ${copies}-way Radial Symmetry array.`);
  }

  function applyGridArray(cols, rows, dx, dy, hexStagger, stepRot) {
    const W = getState();
    const sel = selectedList();
    if (!sel.length) return toast('Select a shape first.');
    W.api.push();
    const created = [];
    sel.forEach((orig) => {
      const [ox, oy] = itemCenter(orig);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 && c === 0) continue;
          const cp = clone(orig);
          const stagger = hexStagger && (r % 2 === 1) ? dx / 2 : 0;
          const tx = c * dx + stagger, ty = r * dy;
          if (stepRot) W.api.xform(cp, W.api.rot(((r * cols + c) * stepRot * Math.PI) / 180, ox, oy));
          W.api.xform(cp, W.api.tr(tx, ty));
          W.doc.items.push(cp);
          created.push(cp);
        }
      }
    });
    W.api.pick([...sel, ...created]);
    toast(`Created ${cols}×${rows} ${hexStagger ? 'Hex-Staggered ' : ''}Grid array.`);
  }

  function applyConcentricEcho(count, scalePct, twistDeg) {
    const W = getState();
    const sel = selectedList();
    if (!sel.length) return toast('Select a shape first.');
    W.api.push();
    const created = [];
    sel.forEach((orig) => {
      const [ox, oy] = itemCenter(orig);
      for (let i = 1; i <= count; i++) {
        const cp = clone(orig);
        const f = Math.pow(scalePct / 100, i);
        W.api.xform(cp, W.api.sc(f, f, ox, oy));
        if (twistDeg) W.api.xform(cp, W.api.rot((twistDeg * i * Math.PI) / 180, ox, oy));
        W.doc.items.push(cp);
        created.push(cp);
      }
    });
    W.api.pick([...sel, ...created]);
    toast(`Created ${count} concentric echo copies.`);
  }

  function applyMirror(mode) {
    const W = getState();
    const sel = selectedList();
    if (!sel.length) return toast('Select a shape first.');
    W.api.push();
    const VB = W.VB, cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2;
    const created = [];
    const addM = (orig, sx, sy) => { const cp = clone(orig); W.api.xform(cp, W.api.sc(sx, sy, cx, cy)); W.doc.items.push(cp); created.push(cp); };
    sel.forEach((o) => {
      if (mode === 'h' || mode === 'quad') addM(o, -1, 1);
      if (mode === 'v' || mode === 'quad') addM(o, 1, -1);
      if (mode === 'quad') addM(o, -1, -1);
    });
    W.api.pick([...sel, ...created]);
    toast(`Mirrored ${sel.length} item(s).`);
  }

  // ------------------------------------------------------------------ Shape Lab Drawer UI + Live On-Canvas Preview Anchor
  let activeTab = 'gen';
  let activeGen = 'superformula';
  const genVals = {};
  Object.entries(GENERATORS).forEach(([k, g]) => {
    genVals[k] = {};
    g.params.forEach(([pk, , , , , def]) => { genVals[k][pk] = def; });
  });

  const labPreview = {
    enabled: true,
    mode: 'auto', // 'auto' | 'custom' | 'origin' | 'center'
    x: 400,
    y: 400,
    placing: false,
    dragging: false,
    rotAngle: 0,         // universal Shape Lab rotation angle (deg)
    wheelMode: '100pt',  // '100pt' (3.6° clicks) | '15deg' | 'free'
    snapBg: true,        // ⊞ snap to background grid/axis directions (0°, 45°, 90°...)
    snapIx: true,        // ◆ snap to Object↔Object intersection/touch point rays
    snapRad: true,       // ◎ snap to radial wheel clicks
    ixRayIdx: 0,
  };

  function getIntersectionRayAngles(W, ax, ay) {
    const rays = [];
    if (!W || !W.doc || !W.doc.items || !window.GeoCut || !window.GeoCut.getContactPoints) return rays;
    const pts = window.GeoCut.getContactPoints(W.doc.items);
    pts.forEach(([px, py]) => {
      if (Math.hypot(px - ax, py - ay) < 6) return;
      let deg = ((Math.atan2(py - ay, px - ax) * 180) / Math.PI + 360) % 360;
      if (!rays.some((r) => Math.abs(r.deg - deg) < 1.5)) rays.push({ deg, px, py });
    });
    return rays.sort((a, b) => a.deg - b.deg);
  }

  function snapLabAngle(rawDeg) {
    let deg = ((rawDeg % 360) + 360) % 360;
    const W = getState();
    const [ax, ay] = getLabPreviewAnchor(W);
    if (labPreview.wheelMode === 'free' && !labPreview.snapIx && !labPreview.snapBg) {
      return { deg: Math.round(deg * 10) / 10, label: 'Free' };
    }
    const angDiff = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
    // Priority 1: Snap to Object↔Object Intersection / Touch Point Ray (≤ 6°)
    if (labPreview.snapIx) {
      const rays = getIntersectionRayAngles(W, ax, ay);
      let best = null, bd = 6;
      rays.forEach((r) => { const d = angDiff(deg, r.deg); if (d < bd) { bd = d; best = r; } });
      if (best) return { deg: Math.round(best.deg * 10) / 10, label: `◆ Touch Ray` };
    }
    // Priority 2: Snap to Background Grid / Axis Directions (0°, 45°, 90°... ≤ 5°)
    if (labPreview.snapBg) {
      const nearest45 = (Math.round(deg / 45) * 45) % 360;
      if (angDiff(deg, nearest45) <= 5) return { deg: nearest45, label: '⊞ Grid Axis' };
    }
    // Priority 3: Radial Wheel Clicks (100-Pt = 3.6° or 15° clicks)
    if (labPreview.snapRad && labPreview.wheelMode !== 'free') {
      const step = labPreview.wheelMode === '15deg' ? 15 : 3.6;
      const snapped = Math.round(deg / step) * step;
      return { deg: Math.round((snapped % 360) * 10) / 10, label: labPreview.wheelMode === '15deg' ? '◎ 15°' : '◎ 100-Pt' };
    }
    return { deg: Math.round(deg * 10) / 10, label: 'Free' };
  }

  function setLabRotationAngle(deg) {
    const clean = Math.round((((deg % 360) + 360) % 360) * 10) / 10;
    labPreview.rotAngle = clean;
    if (genVals[activeGen] && Object.prototype.hasOwnProperty.call(genVals[activeGen], 'rot')) {
      genVals[activeGen].rot = clean;
    }
  }

  function getLabPreviewAnchor(W) {
    const VB = W ? W.VB : [0, 0, 800, 800];
    const cx0 = VB[0] + VB[2] / 2, cy0 = VB[1] + VB[3] / 2;
    if (labPreview.mode === 'custom') return [labPreview.x, labPreview.y, 'Moved Anchor'];
    if (labPreview.mode === 'origin' && window.GeoRulers && window.GeoRulers.state) {
      return [window.GeoRulers.state.originX, window.GeoRulers.state.originY, '0,0 Origin'];
    }
    if (labPreview.mode === 'center') return [cx0, cy0, 'Canvas Center'];
    // 'auto': follow active External Anchor -> Selected Object Center -> Relocated (0,0) Origin -> Canvas Center
    if (window.GeoAnchors && window.GeoAnchors.getSnapAnchors) {
      const ext = window.GeoAnchors.getSnapAnchors();
      if (ext && ext.length) {
        const last = ext[ext.length - 1];
        return [last[0], last[1], 'Ext Anchor'];
      }
    }
    if (W && W.sel && W.sel.size > 0 && W.api && W.api.bbOf) {
      const b = W.api.bbOf([...W.sel]);
      if (b) return [b.x + b.w / 2, b.y + b.h / 2, 'Selected Center'];
    }
    if (window.GeoRulers && window.GeoRulers.state && (window.GeoRulers.state.originX !== 0 || window.GeoRulers.state.originY !== 0)) {
      return [window.GeoRulers.state.originX, window.GeoRulers.state.originY, '0,0 Origin'];
    }
    return [cx0, cy0, 'Canvas Center'];
  }

  function renderLabCanvasPreview(W, u) {
    if (!labPreview.enabled || activeTab !== 'gen') return '';
    const labEl = $('gc-lab');
    if (labEl && (labEl.classList.contains('hidden') || labEl.classList.contains('minimized'))) return '';
    const g = GENERATORS[activeGen];
    if (!g) return '';
    const [ax, ay, srcLabel] = getLabPreviewAnchor(W);
    const paths = g.build(genVals[activeGen], ax, ay);
    if (!paths || !paths.length) return '';
    const hasOwnRot = genVals[activeGen] && Object.prototype.hasOwnProperty.call(genVals[activeGen], 'rot');
    const extraRot = hasOwnRot ? 0 : (labPreview.rotAngle || 0);
    let s = `<g id="gc-lab-canvas-preview" pointer-events="none">`;
    s += extraRot ? `<g transform="rotate(${r2(extraRot)} ${r2(ax)} ${r2(ay)})">` : '<g>';
    paths.forEach((pd) => {
      s += `<path d="${pd.d}" fill="${pd.strokeOnly ? 'none' : '#0ea5e9'}" fill-opacity="0.10" stroke="#0284c7" stroke-width="${2.2 * u}" stroke-dasharray="${7 * u} ${4 * u}" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    s += '</g>';
    // Crosshair lines from anchor + live rotation ray indicator
    const curDeg = hasOwnRot ? (genVals[activeGen].rot || 0) : (labPreview.rotAngle || 0);
    const rayRad = ((curDeg - 90) * Math.PI) / 180;
    s += `<line x1="${r2(ax)}" y1="${r2(ay)}" x2="${r2(ax + Math.cos(rayRad) * 62 * u)}" y2="${r2(ay + Math.sin(rayRad) * 62 * u)}" stroke="#f59e0b" stroke-width="${2 * u}" stroke-dasharray="${4 * u} ${2 * u}"/>`;
    s += `<line x1="${r2(ax - 16 * u)}" y1="${r2(ay)}" x2="${r2(ax + 16 * u)}" y2="${r2(ay)}" stroke="#f59e0b" stroke-width="${1.8 * u}"/>`;
    s += `<line x1="${r2(ax)}" y1="${r2(ay - 16 * u)}" x2="${r2(ax)}" y2="${r2(ay + 16 * u)}" stroke="#f59e0b" stroke-width="${1.8 * u}"/>`;
    // Silver measurement pill showing anchor location, rotation angle & source
    const pillTxt = `⊕ ${g.name.split(' ')[0]} @ (${Math.round(ax)}, ${Math.round(ay)}) · ${r2(curDeg)}° · ${srcLabel}`;
    const pw = Math.max(175, pillTxt.length * 6.8) * u;
    s += `<rect x="${r2(ax + 12 * u)}" y="${r2(ay + 10 * u)}" width="${r2(pw)}" height="${r2(19 * u)}" rx="${4.5 * u}" fill="#cbd5e1" fill-opacity="0.95" stroke="#0284c7" stroke-width="${1.4 * u}"/>`;
    s += `<text x="${r2(ax + 12 * u + pw / 2)}" y="${r2(ay + 23 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">${pillTxt}</text>`;
    s += `</g>`;
    // Interactive draggable bullseye anchor handle right on the canvas
    s += `<g id="gc-lab-anchor-handle" style="cursor:move;pointer-events:all">`;
    s += `<circle cx="${r2(ax)}" cy="${r2(ay)}" r="${11 * u}" fill="#f59e0b" fill-opacity="0.22" stroke="#f59e0b" stroke-width="${2.2 * u}"/>`;
    s += `<circle cx="${r2(ax)}" cy="${r2(ay)}" r="${4.2 * u}" fill="#0284c7" stroke="#ffffff" stroke-width="${1.5 * u}"/>`;
    s += `</g>`;
    return s;
  }

  let labAnchorBoundSv = null;
  function bindLabPreviewAnchorDrag() {
    const W = getState();
    if (!W || !W.sv || labAnchorBoundSv === W.sv) return;
    labAnchorBoundSv = W.sv;
    const toArt = (e) => {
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
    };
    W.sv.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !labPreview.enabled || activeTab !== 'gen') return;
      const hitHandle = e.target && e.target.closest && e.target.closest('#gc-lab-anchor-handle');
      if (!hitHandle && !labPreview.placing) return;
      e.preventDefault(); e.stopPropagation();
      const p = toArt(e);
      if (p) {
        const sp = snapPoint(p, 1) || p;
        labPreview.mode = 'custom';
        labPreview.x = Math.round(sp.x);
        labPreview.y = Math.round(sp.y);
        labPreview.placing = false;
        labPreview.dragging = true;
        W.api.draw();
        updateLabAnchorBadge();
      }
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (!labPreview.dragging) return;
      const p = toArt(e);
      if (!p) return;
      const sp = snapPoint(p, 1) || p;
      labPreview.x = Math.round(sp.x);
      labPreview.y = Math.round(sp.y);
      W.api.draw();
      updateLabAnchorBadge();
    });
    window.addEventListener('pointerup', () => {
      if (!labPreview.dragging) return;
      labPreview.dragging = false;
      toast(`Preview anchor moved to (${labPreview.x}, ${labPreview.y}) px`);
    });
  }
  function updateLabAnchorBadge() {
    const el = $('gc-lab-anchor-info');
    if (!el) return;
    const W = getState();
    const [ax, ay, srcLabel] = getLabPreviewAnchor(W);
    el.textContent = `Anchor: (${Math.round(ax)}, ${Math.round(ay)}) · ${srcLabel}`;
  }

  function mkSlider(label, min, max, step, val, onChange) {
    const w = document.createElement('label');
    w.className = 'gc-field';
    const top = document.createElement('div');
    top.className = 'row';
    const sp = document.createElement('span'); sp.textContent = label;
    const vl = document.createElement('span'); vl.className = 'val'; vl.textContent = val;
    top.append(sp, vl);
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
    inp.oninput = () => { vl.textContent = inp.value; onChange(+inp.value); };
    w.append(top, inp);
    return { w, inp, vl };
  }

  // ------------------------------------------------------------------ Text & Design Components Helpers
  function getAnchorXY(W) {
    const anc = getLabPreviewAnchor(W);
    if (Array.isArray(anc) && Number.isFinite(anc[0]) && Number.isFinite(anc[1])) return [anc[0], anc[1]];
    if (anc && Number.isFinite(anc.x) && Number.isFinite(anc.y)) return [anc.x, anc.y];
    return [W.VB[0] + W.VB[2] / 2, W.VB[1] + W.VB[3] / 2];
  }

  function insertLiveText(cfg) {
    const W = getState();
    if (!W) return;
    const [cx, cy] = getAnchorXY(W);
    const txt = (cfg && cfg.txt && cfg.txt.trim()) ? cfg.txt : 'GEOCRAFT';
    W.api.push();
    const it = {
      t: 'text',
      txt,
      fs: (cfg && cfg.fs) || 72,
      ff: (cfg && cfg.ff) || 'Georgia',
      fw: !!(cfg && cfg.fw),
      fi: !!(cfg && cfg.fi),
      ta: 'middle',
      fill: (cfg && cfg.col) || '#1d2330',
      m: [1, 0, 0, 1, r2(cx), r2(cy + ((cfg && cfg.fs) || 72) * 0.34)],
      name: `Text: ${txt.slice(0, 18)}`,
    };
    W.doc.items.push(it);
    W.api.pick([it]);
    toast(`Inserted live text "${txt}" at (${Math.round(cx)}, ${Math.round(cy)}).`);
  }

  function insertArcText(cfg) {
    const W = getState();
    if (!W) return;
    const [cx, cy] = getAnchorXY(W);
    const txt = (cfg && cfg.txt && cfg.txt.trim()) ? cfg.txt : 'GEOCRAFT';
    const chars = [...txt];
    if (!chars.length) return;
    const R = Math.max(60, (cfg && cfg.arcR) || 340);
    const spreadRad = (Math.max(20, (cfg && cfg.arcSpread) || 110) * Math.PI) / 180;
    const isBottom = cfg && cfg.arcSide === 'bottom';
    const centerAng = isBottom ? Math.PI / 2 : -Math.PI / 2;
    const n = chars.length;
    W.api.push();
    const kids = [];
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : (i / (n - 1)) - 0.5;
      const ang = isBottom ? (centerAng - f * spreadRad) : (centerAng + f * spreadRad);
      const px = cx + Math.cos(ang) * R;
      const py = cy + Math.sin(ang) * R;
      const rotRad = isBottom ? (ang - Math.PI / 2) : (ang + Math.PI / 2);
      const c = Math.cos(rotRad), s = Math.sin(rotRad);
      kids.push({
        t: 'text',
        txt: chars[i],
        fs: (cfg && cfg.fs) || 72,
        ff: (cfg && cfg.ff) || 'Georgia',
        fw: !!(cfg && cfg.fw),
        fi: !!(cfg && cfg.fi),
        ta: 'middle',
        fill: (cfg && cfg.col) || '#1d2330',
        m: [r2(c), r2(s), r2(-s), r2(c), r2(px), r2(py)],
        name: `Char: ${chars[i]}`,
      });
    }
    const grp = { t: 'g', kids, name: `Arc Text (${isBottom ? 'Bottom' : 'Top'}): ${txt.slice(0, 14)}` };
    W.doc.items.push(grp);
    W.api.pick([grp]);
    toast(`Inserted ${isBottom ? 'Bottom' : 'Top'} Arc Text "${txt}" (R=${R}px).`);
  }

  function insertDesignComponent(kind, pc) {
    const W = getState();
    if (!W) return;
    const [cx, cy] = getAnchorXY(W);
    const w = (pc && pc.w) || 1200, h = (pc && pc.h) || 900, ins = (pc && pc.inset) || 28;
    const x0 = cx - w / 2, y0 = cy - h / 2, x1 = cx + w / 2, y1 = cy + h / 2;
    const rectD = (ax, ay, bx, by) => `M${r2(ax)} ${r2(ay)}L${r2(bx)} ${r2(ay)}L${r2(bx)} ${r2(by)}L${r2(ax)} ${r2(by)}Z`;
    const mkC = (x, y, r) => ({ d: `M${r2(x - r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x + r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x - r)} ${r2(y)}Z`, closed: true });
    const paths = [];
    let label = 'Design Component';

    if (kind === 'frame-single') {
      label = `Border Frame (${w}×${h})`;
      paths.push({ d: rectD(x0, y0, x1, y1), closed: true, strokeOnly: true });
    } else if (kind === 'frame-double') {
      label = `Double Hairline Frame (${w}×${h})`;
      paths.push({ d: rectD(x0, y0, x1, y1), closed: true, strokeOnly: true });
      paths.push({ d: rectD(x0 + ins, y0 + ins, x1 - ins, y1 - ins), closed: true, strokeOnly: true });
    } else if (kind === 'frame-notch') {
      label = `Corner-Notched Frame (${w}×${h})`;
      const k = Math.max(18, ins * 1.4);
      const notch = (ax, ay, bx, by, n) => `M${r2(ax + n)} ${r2(ay)}L${r2(bx - n)} ${r2(ay)}L${r2(bx - n)} ${r2(ay + n)}L${r2(bx)} ${r2(ay + n)}L${r2(bx)} ${r2(by - n)}L${r2(bx - n)} ${r2(by - n)}L${r2(bx - n)} ${r2(by)}L${r2(ax + n)} ${r2(by)}L${r2(ax + n)} ${r2(by - n)}L${r2(ax)} ${r2(by - n)}L${r2(ax)} ${r2(ay + n)}L${r2(ax + n)} ${r2(ay + n)}Z`;
      paths.push({ d: notch(x0, y0, x1, y1, k), closed: true, strokeOnly: true });
      paths.push({ d: rectD(x0 + k * 0.45, y0 + k * 0.45, x1 - k * 0.45, y1 - k * 0.45), closed: true, strokeOnly: true });
    } else if (kind === 'frame-rosette') {
      label = `Corner-Rosette Frame (${w}×${h})`;
      paths.push({ d: rectD(x0, y0, x1, y1), closed: true, strokeOnly: true });
      paths.push({ d: rectD(x0 + ins, y0 + ins, x1 - ins, y1 - ins), closed: true, strokeOnly: true });
      const cr = Math.max(14, ins * 0.9);
      [[x0 + ins, y0 + ins], [x1 - ins, y0 + ins], [x1 - ins, y1 - ins], [x0 + ins, y1 - ins]].forEach(([rx, ry]) => {
        paths.push(mkC(rx, ry, cr));
        paths.push({ d: `M${r2(rx)} ${r2(ry - cr)}L${r2(rx + cr)} ${r2(ry)}L${r2(rx)} ${r2(ry + cr)}L${r2(rx - cr)} ${r2(ry)}Z`, closed: true, strokeOnly: true });
      });
    } else if (kind === 'rule-diamond') {
      label = 'Center Diamond Divider';
      const half = w * 0.45, dr = Math.max(14, ins * 0.8);
      paths.push({ d: `M${r2(cx - half)} ${r2(cy)}L${r2(cx - dr * 1.4)} ${r2(cy)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx + dr * 1.4)} ${r2(cy)}L${r2(cx + half)} ${r2(cy)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx)} ${r2(cy - dr)}L${r2(cx + dr * 1.4)} ${r2(cy)}L${r2(cx)} ${r2(cy + dr)}L${r2(cx - dr * 1.4)} ${r2(cy)}Z`, closed: true, strokeOnly: true });
      paths.push(mkC(cx - dr * 2.4, cy, dr * 0.28));
      paths.push(mkC(cx + dr * 2.4, cy, dr * 0.28));
    } else if (kind === 'rule-triple') {
      label = 'Triple Taper Rule';
      const half = w * 0.46, g = Math.max(8, ins * 0.4);
      paths.push({ d: `M${r2(cx - half)} ${r2(cy)}L${r2(cx + half)} ${r2(cy)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx - half * 0.78)} ${r2(cy - g)}L${r2(cx + half * 0.78)} ${r2(cy - g)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx - half * 0.78)} ${r2(cy + g)}L${r2(cx + half * 0.78)} ${r2(cy + g)}`, strokeOnly: true });
    } else if (kind === 'rule-wave') {
      label = 'Wave-Bead Ornamental Rule';
      const half = w * 0.44, amp = Math.max(12, ins * 0.55), pts = [];
      for (let i = 0; i <= 72; i++) {
        const f = i / 72;
        pts.push([cx - half + f * half * 2, cy + Math.sin(f * Math.PI * 10) * amp]);
      }
      paths.push({ d: smoothOpenD(pts), strokeOnly: true });
      paths.push({ d: `M${r2(cx - half)} ${r2(cy - amp * 1.5)}L${r2(cx + half)} ${r2(cy - amp * 1.5)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx - half)} ${r2(cy + amp * 1.5)}L${r2(cx + half)} ${r2(cy + amp * 1.5)}`, strokeOnly: true });
    } else if (kind === 'rule-bracket') {
      label = 'Drafting Bracket Rule';
      const half = w * 0.45, bh = Math.max(18, ins * 0.9);
      paths.push({ d: `M${r2(cx - half)} ${r2(cy - bh)}L${r2(cx - half + bh)} ${r2(cy)}L${r2(cx - half)} ${r2(cy + bh)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx + half)} ${r2(cy - bh)}L${r2(cx + half - bh)} ${r2(cy)}L${r2(cx + half)} ${r2(cy + bh)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx - half + bh)} ${r2(cy)}L${r2(cx + half - bh)} ${r2(cy)}`, strokeOnly: true });
    } else if (kind === 'table-grid') {
      const rows = (pc && pc.rows) || 4, cols = (pc && pc.cols) || 4;
      label = `Precision Table Grid (${rows}×${cols})`;
      paths.push({ d: rectD(x0, y0, x1, y1), closed: true, strokeOnly: true });
      paths.push({ d: rectD(x0 + 10, y0 + 10, x1 - 10, y1 - 10), closed: true, strokeOnly: true });
      for (let r = 1; r < rows; r++) {
        const yy = y0 + 10 + ((h - 20) * r) / rows;
        paths.push({ d: `M${r2(x0 + 10)} ${r2(yy)}L${r2(x1 - 10)} ${r2(yy)}`, strokeOnly: true });
      }
      for (let c = 1; c < cols; c++) {
        const xx = x0 + 10 + ((w - 20) * c) / cols;
        paths.push({ d: `M${r2(xx)} ${r2(y0 + 10)}L${r2(xx)} ${r2(y1 - 10)}`, strokeOnly: true });
      }
    } else if (kind === 'table-header') {
      label = 'Table Header Banner Box';
      const bh = Math.max(90, h * 0.18), k = bh * 0.28;
      paths.push({ d: `M${r2(x0 + k)} ${r2(cy - bh / 2)}L${r2(x1 - k)} ${r2(cy - bh / 2)}L${r2(x1)} ${r2(cy)}L${r2(x1 - k)} ${r2(cy + bh / 2)}L${r2(x0 + k)} ${r2(cy + bh / 2)}L${r2(x0)} ${r2(cy)}Z`, closed: true, strokeOnly: true });
      paths.push({ d: rectD(x0 + k * 1.3, cy - bh * 0.36, x1 - k * 1.3, cy + bh * 0.36), closed: true, strokeOnly: true });
    } else if (kind === 'emblem-shield') {
      label = 'Heraldic Shield Crest';
      const R = Math.min(w, h) * 0.36;
      const sh = (s) => `M${r2(cx - R * 0.85 * s)} ${r2(cy - R * s)}L${r2(cx + R * 0.85 * s)} ${r2(cy - R * s)}L${r2(cx + R * 0.85 * s)} ${r2(cy + R * 0.05 * s)}Q${r2(cx + R * 0.82 * s)} ${r2(cy + R * 0.78 * s)} ${r2(cx)} ${r2(cy + R * 1.1 * s)}Q${r2(cx - R * 0.82 * s)} ${r2(cy + R * 0.78 * s)} ${r2(cx - R * 0.85 * s)} ${r2(cy + R * 0.05 * s)}Z`;
      paths.push({ d: sh(1), closed: true, strokeOnly: true });
      paths.push({ d: sh(0.86), closed: true, strokeOnly: true });
    } else if (kind === 'emblem-reticle') {
      label = 'Geometric Target Reticle';
      const R = Math.min(w, h) * 0.35;
      paths.push(mkC(cx, cy, R));
      paths.push(mkC(cx, cy, R * 0.68));
      paths.push(mkC(cx, cy, R * 0.25));
      paths.push({ d: `M${r2(cx - R * 1.18)} ${r2(cy)}L${r2(cx + R * 1.18)} ${r2(cy)}`, strokeOnly: true });
      paths.push({ d: `M${r2(cx)} ${r2(cy - R * 1.18)}L${r2(cx)} ${r2(cy + R * 1.18)}`, strokeOnly: true });
    }

    if (paths.length) {
      insertPathDefs(paths, label, { kind: `part-${kind}`, formula: `${label} (${paths.length} paths)`, params: { w, h, inset: ins } });
    }
  }

  function tileSelectedMotif(cfg) {
    const W = getState();
    if (!W) return;
    const sel = (W.sel && W.sel.size) ? [...W.sel].filter((it) => !it.hide) : [];
    const src = sel.length ? sel : (W.doc.items.length ? [W.doc.items[W.doc.items.length - 1]] : []);
    if (!src.length) return toast('Select or draw a motif shape first to tile.');
    const b = W.api.bbOf(src);
    if (!b || b.w < 1 || b.h < 1) return toast('Could not measure selected motif.');
    const mcx = b.x + b.w / 2, mcy = b.y + b.h / 2;
    const mode = cfg.mode || 'square';
    const cols = Math.max(1, Math.min(14, Number(cfg.cols) || 4));
    const rows = Math.max(1, Math.min(14, Number(cfg.rows) || 4));
    const gap = Number(cfg.gap) || 0;
    const altRot = Number(cfg.altRot) || 0;
    const stepX = b.w + gap, stepY = b.h + gap;
    const [bx, by, bw, bh] = W.VB;
    const acx = bx + bw / 2, acy = by + bh / 2;
    const placements = [];

    if (mode === 'strip-h') {
      const startX = acx - ((cols - 1) * stepX) / 2;
      for (let c = 0; c < cols; c++) placements.push({ x: startX + c * stepX, y: acy, rot: (c % 2) * altRot });
    } else if (mode === 'border-4') {
      const startX = acx - ((cols - 1) * stepX) / 2;
      const startY = acy - ((rows - 1) * stepY) / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
            placements.push({ x: startX + c * stepX, y: startY + r * stepY, rot: ((r + c) % 2) * altRot });
          }
        }
      }
    } else {
      const yFactor = mode === 'hex' ? 0.866 : 1;
      const startX = acx - ((cols - 1) * stepX) / 2;
      const startY = acy - ((rows - 1) * stepY * yFactor) / 2;
      for (let r = 0; r < rows; r++) {
        const xOff = (mode === 'brick' || mode === 'hex') && (r % 2 === 1) ? stepX * 0.5 : 0;
        for (let c = 0; c < cols; c++) {
          placements.push({ x: startX + c * stepX + xOff, y: startY + r * stepY * yFactor, rot: ((r + c) % 2) * altRot });
        }
      }
    }

    const capped = placements.slice(0, 160);
    W.api.push();
    const created = [];
    capped.forEach((pl, idx) => {
      src.forEach((orig) => {
        const cp = clone(orig);
        delete cp.isMaster; delete cp.masterId;
        if (pl.rot) W.api.xform(cp, W.api.rot((pl.rot * Math.PI) / 180, mcx, mcy));
        W.api.xform(cp, W.api.tr(pl.x - mcx, pl.y - mcy));
        cp.name = `${orig.name || 'Motif'} [Tile ${idx + 1}]`;
        created.push(cp);
      });
    });
    W.doc.items.push(...created);
    W.api.pick(created);
    toast(`Tiled ${created.length} editable object(s) in ${mode.toUpperCase()} layout!`);
  }

  function handoffToABDCraft(copyOnly) {
    const W = getState();
    if (!W) return;
    const targets = (W.sel && W.sel.size) ? [...W.sel] : (W.doc.items || []);
    if (!targets.length) return toast('No artwork to package for ABDCraft.');
    const b = W.api.bbOf(targets);
    const pad = 12;
    const vb = b ? [r2(b.x - pad), r2(b.y - pad), r2(Math.max(10, b.w + pad * 2)), r2(Math.max(10, b.h + pad * 2))] : W.VB.slice();
    const prevCrisp = window._gcCrispHairline;
    window._gcCrispHairline = false;
    const bodySvg = window.ABD_vector.docSvg({ defs: W.doc.defs || '', items: targets });
    window._gcCrispHairline = prevCrisp;
    const recipes = targets.filter((it) => it.recipe).map((it) => it.recipe);
    const meta = recipes.length ? `<metadata id="geocraft-recipes">${JSON.stringify(recipes).replace(/</g, '&lt;')}</metadata>` : '';
    const svgText = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${vb[2]}" height="${vb[3]}">${meta}${bodySvg}</svg>`;
    try { localStorage.setItem('geocraft_handoff_svg', svgText); } catch (e) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(svgText).catch(() => {});
    }
    if (copyOnly) {
      toast(`Copied clean vector SVG (${targets.length} object(s), ${Math.round(vb[2])}×${Math.round(vb[3])}) to clipboard!`);
    } else {
      const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `geocraft-abd-component-${Math.round(vb[2])}x${Math.round(vb[3])}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast(`Packaged ${targets.length} object(s) as ABDCraft/PressCraft SVG + saved to clipboard & handoff buffer!`);
    }
  }

  function hatchSelectedShape(cfg) {
    const W = getState();
    if (!W) return;
    const sel = (W.sel && W.sel.size) ? [...W.sel].filter((it) => it.t === 'path' && !it.hide) : [];
    const target = sel[0] || (W.doc.items || []).slice().reverse().find((it) => it.t === 'path' && !it.hide);
    if (!target || !target.sub || !target.sub.length) return toast('Select a closed vector shape first to hatch.');

    const mode = (cfg && cfg.mode) || 'parallel';
    const baseAng = Number(cfg && cfg.angle) || 45;
    const spacing = Math.max(6, Math.min(200, Number(cfg && cfg.spacing) || 24));
    const rings = Math.max(2, Math.min(24, Number(cfg && cfg.rings) || 6));

    // Flatten target path into dense polygon rings
    const polys = [];
    target.sub.forEach((sp) => {
      const s = sp.s || [];
      if (s.length < 3) return;
      const pts = [];
      const n = s.length;
      const segs = sp.c ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const a = s[i], b = s[(i + 1) % n];
        const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
        const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
        for (let k = 0; k < 10; k++) {
          const t = k / 10, mt = 1 - t;
          pts.push([
            mt * mt * mt * a.x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * b.x,
            mt * mt * mt * a.y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * b.y,
          ]);
        }
      }
      if (pts.length >= 3) polys.push(pts);
    });
    if (!polys.length) return toast('Selected shape has no hatchable outline.');

    const pnt = W.paint || { stroke: '#1d2330', sw: 0.05 };
    const strokeCol = (pnt.stroke && pnt.stroke !== 'none') ? pnt.stroke : (target.stroke || '#1d2330');
    const swVal = pnt.sw != null ? pnt.sw : 0.1;

    if (mode === 'contour') {
      const b = W.api.bbOf([target]);
      if (!b) return;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      W.api.push();
      const created = [];
      for (let k = 1; k <= rings; k++) {
        const sc = 1 - k / (rings + 1);
        const cp = clone(target);
        delete cp.isMaster; delete cp.masterId;
        cp.fill = 'none'; cp.stroke = strokeCol; cp.sw = swVal;
        W.api.xform(cp, W.api.sc(sc, sc, cx, cy));
        cp.sw = swVal;
        cp.name = `${target.name || 'Shape'} [Contour ${k}/${rings}]`;
        created.push(cp);
      }
      W.doc.items.push(...created);
      W.api.pick(created);
      toast(`Generated ${created.length} concentric contour rings (sw=${swVal}px)!`);
      return;
    }

    const angles = mode === 'cross' ? [baseAng, baseAng + 90] : mode === 'iso' ? [baseAng, baseAng + 60, baseAng + 120] : [baseAng];
    const linePaths = [];

    angles.forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      const cs = Math.cos(-rad), sn = Math.sin(-rad);
      const csB = Math.cos(rad), snB = Math.sin(rad);
      const rotPolys = polys.map((pts) => pts.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]));
      let minY = Infinity, maxY = -Infinity;
      rotPolys.forEach((pts) => pts.forEach(([, y]) => { if (y < minY) minY = y; if (y > maxY) maxY = y; }));
      for (let y = minY + spacing * 0.5; y < maxY; y += spacing) {
        const xs = [];
        rotPolys.forEach((pts) => {
          const m = pts.length;
          for (let i = 0; i < m; i++) {
            const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % m];
            if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
              const t = (y - y1) / (y2 - y1);
              xs.push(x1 + t * (x2 - x1));
            }
          }
        });
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const ax = xs[i], bx = xs[i + 1];
          if (bx - ax < 1.5) continue;
          const x0 = ax * csB - y * snB, y0 = ax * snB + y * csB;
          const x1 = bx * csB - y * snB, y1 = bx * snB + y * csB;
          linePaths.push(`M${r2(x0)} ${r2(y0)}L${r2(x1)} ${r2(y1)}`);
        }
      }
    });

    if (!linePaths.length) return toast('No hatch lines fit inside selected shape — try smaller spacing.');
    const combinedD = linePaths.join('');
    const sub = window.ABD_vector.parseD(combinedD);
    if (!sub.length) return;
    W.api.push();
    const rec = window.GeoRecipe ? window.GeoRecipe.makeRecipe('vector-hatch', `${mode} hatch @ ${baseAng}° (step ${spacing}px, ${linePaths.length} lines)`, { mode, angle: baseAng, spacing }, combinedD) : null;
    const it = {
      t: 'path',
      sub,
      fill: 'none',
      stroke: strokeCol,
      sw: swVal,
      cap: 'round',
      join: 'round',
      name: `Vector Hatch (${mode} ${baseAng}° · ${linePaths.length} lines)`,
      recipe: rec || undefined,
      rid: rec ? rec.rid : undefined,
      aid: rec ? rec.aid : undefined,
    };
    W.doc.items.push(it);
    W.api.pick([it]);
    toast(`Generated ${linePaths.length} clipped vector hatch lines (${mode}, ${baseAng}°, step ${spacing}px)!`);
  }

  // ------------------------------------------------------------------ Start -> End Shape Blend Along Path
  function sampleNormalizedRing(itemOrKind, N = 48) {
    // Built-in unit geometric rings (radius = 1, centered at 0,0)
    const fromPoly = (verts) => {
      const m = verts.length, cum = [0];
      for (let i = 0; i < m; i++) {
        const a = verts[i], b = verts[(i + 1) % m];
        cum.push(cum[cum.length - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
      }
      const total = cum[m] || 1, out = [];
      for (let k = 0; k < N; k++) {
        const target = (k / N) * total;
        let seg = 0;
        while (seg < m - 1 && cum[seg + 1] < target) seg++;
        const len = (cum[seg + 1] - cum[seg]) || 1;
        const f = (target - cum[seg]) / len;
        const a = verts[seg], b = verts[(seg + 1) % m];
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
      return out;
    };
    if (typeof itemOrKind === 'string') {
      if (itemOrKind === 'circle') {
        return Array.from({ length: N }, (_, i) => { const a = -Math.PI / 2 + (i / N) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
      }
      if (itemOrKind === 'triangle') {
        return fromPoly(Array.from({ length: 3 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; return [Math.cos(a), Math.sin(a)]; }));
      }
      if (itemOrKind === 'square') {
        return fromPoly([[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]]);
      }
      if (itemOrKind === 'diamond') {
        return fromPoly([[0, -1], [0.72, 0], [0, 1], [-0.72, 0]]);
      }
      if (itemOrKind === 'hexagon') {
        return fromPoly(Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [Math.cos(a), Math.sin(a)]; }));
      }
      if (itemOrKind === 'star5') {
        return fromPoly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 === 0 ? 1 : 0.42; return [Math.cos(a) * r, Math.sin(a) * r]; }));
      }
      if (itemOrKind === 'teardrop') {
        return Array.from({ length: N }, (_, i) => {
          const t = (i / N) * Math.PI * 2;
          return [0.72 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.0), -Math.cos(t)];
        });
      }
    }
    // Custom captured ABD_vector path item -> uniform N-point centered unit ring
    if (itemOrKind && itemOrKind.t === 'path' && itemOrKind.sub && itemOrKind.sub[0]) {
      const sp = itemOrKind.sub[0], s = sp.s || [], n = s.length;
      if (n < 2) return sampleNormalizedRing('circle', N);
      const raw = [], segs = sp.c ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const a = s[i], b = s[(i + 1) % n];
        const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
        const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
        for (let k = 0; k < 10; k++) {
          const t = k / 10, u = 1 - t;
          raw.push([
            u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x,
            u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y,
          ]);
        }
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      raw.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      const sc = Math.max(maxX - minX, maxY - minY, 1) / 2;
      return fromPoly(raw.map(([x, y]) => [(x - cx) / sc, (y - cy) / sc]));
    }
    return sampleNormalizedRing('circle', N);
  }

  function blendShapesAlongPath(cfg) {
    const W = getState();
    if (!W) return;
    const sel = (W.sel && W.sel.size) ? [...W.sel].filter((it) => it.t === 'path' && !it.hide) : [];
    // If 3 paths selected: Obj 1 = Start A, Obj 2 = End B, Obj 3 = Spine Path! Otherwise selected path = Spine Path.
    let spine = sel.length >= 3 ? sel[2] : (sel[0] || (W.doc.items || []).slice().reverse().find((it) => it.t === 'path' && !it.hide));
    if (!spine || !spine.sub || !spine.sub[0] || spine.sub[0].s.length < 2) {
      return toast('Select a spine path (line, arc, wave, or shape) to blend along!');
    }
    const startSrc = sel.length >= 3 ? sel[0] : (cfg.startKind === 'captured' && cfg.startItem ? cfg.startItem : cfg.startKind);
    const endSrc = sel.length >= 3 ? sel[1] : (cfg.endKind === 'captured' && cfg.endItem ? cfg.endItem : cfg.endKind);
    const N = 48;
    const ringA = sampleNormalizedRing(startSrc, N);
    const ringB = sampleNormalizedRing(endSrc, N);

    // Sample spine path uniformly by arc length
    const sp = spine.sub[0], s = sp.s, m = s.length, segs = sp.c ? m : m - 1;
    const dense = [];
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % m];
      const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
      const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
      for (let k = 0; k < 14; k++) {
        const t = k / 14, u = 1 - t;
        dense.push([
          u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x,
          u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y,
        ]);
      }
    }
    if (!sp.c) dense.push([s[m - 1].x, s[m - 1].y]);
    const cum = [0];
    for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const totalLen = cum[cum.length - 1] || 1;

    const steps = Math.max(2, Math.min(64, Number(cfg.steps) || 12));
    const rStart = Math.max(4, Number(cfg.rStart) || 75);
    const rEnd = Math.max(4, Number(cfg.rEnd) || 26);
    const twistRad = ((Number(cfg.twistDeg) || 0) * Math.PI) / 180;
    const followTan = cfg.followTan !== false;
    const hexRgb = (h) => [parseInt(h.slice(1, 3), 16) || 0, parseInt(h.slice(3, 5), 16) || 0, parseInt(h.slice(5, 7), 16) || 0];
    const cA = hexRgb(cfg.colA || '#077568'), cB = hexRgb(cfg.colB || '#7c3aed');
    const lerpCol = (t) => '#' + [0, 1, 2].map((i) => Math.round(cA[i] + (cB[i] - cA[i]) * t).toString(16).padStart(2, '0')).join('');
    const swVal = (W.paint && W.paint.sw != null) ? W.paint.sw : 0.1;

    W.api.push();
    const created = [];
    for (let k = 0; k < steps; k++) {
      const f = sp.c ? (k / steps) : (steps === 1 ? 0.5 : k / (steps - 1));
      const targetD = f * totalLen;
      let idx = 0;
      while (idx < cum.length - 2 && cum[idx + 1] < targetD) idx++;
      const segL = (cum[idx + 1] - cum[idx]) || 1;
      const lf = (targetD - cum[idx]) / segL;
      const px = dense[idx][0] + (dense[idx + 1][0] - dense[idx][0]) * lf;
      const py = dense[idx][1] + (dense[idx + 1][1] - dense[idx][1]) * lf;
      const tanAng = Math.atan2(dense[idx + 1][1] - dense[idx][1], dense[idx + 1][0] - dense[idx][0]);
      const rot = (followTan ? tanAng : 0) + f * twistRad;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const rad = rStart + (rEnd - rStart) * f;
      const pts = [];
      for (let i = 0; i < N; i++) {
        const mx = (ringA[i][0] + (ringB[i][0] - ringA[i][0]) * f) * rad;
        const my = (ringA[i][1] + (ringB[i][1] - ringA[i][1]) * f) * rad;
        pts.push([px + mx * cs - my * sn, py + mx * sn + my * cs]);
      }
      const d = smoothClosedD(pts);
      const sub = window.ABD_vector.parseD(d);
      if (!sub.length) continue;
      const it = {
        t: 'path',
        sub,
        fill: 'none',
        stroke: lerpCol(f),
        sw: swVal,
        cap: 'round',
        join: 'round',
        name: `Path Blend ${k + 1}/${steps}`,
      };
      if (k === 0 && window.GeoRecipe) {
        const rec = window.GeoRecipe.makeRecipe('path-blend', `Blend(${cfg.startKind} → ${cfg.endKind}) along spine (${steps} steps, R=${rStart}→${rEnd}, twist=${cfg.twistDeg}°)`, { ...cfg, startItem: undefined, endItem: undefined }, d);
        it.recipe = rec; it.rid = rec.rid; it.aid = rec.aid;
      }
      created.push(it);
    }
    if (!created.length) return;
    W.doc.items.push(...created);
    W.api.pick(created);
    toast(`Blended ${created.length} morphing shapes (${cfg.startKind} → ${cfg.endKind}) along path!`);
  }

  function renderLab() {
    const body = $('gc-lab-body');
    if (!body) return;
    body.innerHTML = '';

    if (window._gcLabViewMode) {
      const W = getState();
      const GF = window.GeoFilters;
      const GB = window.GeoBrush;
      const VT = window.GeomVirtualTools;
      const GS = window.GeoSymmetry;
      const GW = window.GeoWave;
      const GE = window.GeoExtAnchors;
      const GR = window.GeoRulers;

      const mkGroup = (title, items) => {
        const sec = document.createElement('div'); sec.className = 'gc-sec';
        sec.innerHTML = `<div class="gc-sec-t">${title}</div>`;
        const grid = document.createElement('div'); grid.className = 'gc-grid2';
        items.forEach(([lbl, isOn, tip, onToggle]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'gc-btn sm' + (isOn ? ' pri' : '');
          b.style.cssText = 'justify-content:space-between;padding:0 7px;height:26px;font-size:10.5px;';
          b.title = tip;
          b.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${lbl}</span><span style="font:700 9px ui-monospace,Consolas,monospace;opacity:.9">${isOn ? 'ON' : 'OFF'}</span>`;
          b.onclick = () => { onToggle(); renderLab(); };
          grid.appendChild(b);
        });
        sec.appendChild(grid);
        return sec;
      };

      const hd = document.createElement('div'); hd.className = 'gc-sec';
      hd.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>👁 Explore &amp; View Switchboard</span><button type="button" class="gc-btn sm" id="gcv-exit" style="height:20px;font-size:9.5px">← Back to Lab</button></div>`
        + `<div style="font-size:10px;color:#9fb0c6;line-height:1.3">Flip any filter, live studio tool, or drafting guide ON / OFF to explore directions without touching your vector lines.</div>`
        + `<div class="gc-grid2">`
        + `<button type="button" class="gc-btn sm pri" id="gcv-rand-look" style="justify-content:center" title="Try a random WLED palette + pattern filter combination">🎲 Explore Look</button>`
        + `<button type="button" class="gc-btn sm" id="gcv-all-off" style="justify-content:center" title="Turn OFF all filters &amp; live overlays to inspect raw vector lines">✕ Clear Overlays</button>`
        + `</div>`;
      hd.querySelector('#gcv-exit').onclick = () => { window._gcLabViewMode = false; if ($('gc-lab-view')) $('gc-lab-view').classList.remove('on'); renderLab(); };
      hd.querySelector('#gcv-rand-look').onclick = () => {
        if (!GF) return;
        const pKeys = Object.keys(GF.WLED_PALETTES);
        const pk = pKeys[Math.floor(Math.random() * pKeys.length)];
        const pats = ['halftone', 'lines', 'grid', 'hex', 'ripples', 'grain'];
        const masks = ['none', 'circle', 'hex', 'diamond', 'oval'];
        GF.applyWledPalette(pk);
        GF.state.patOn = true;
        GF.state.patKind = pats[Math.floor(Math.random() * pats.length)];
        GF.state.frameMask = masks[Math.floor(Math.random() * masks.length)];
        GF.state.phase = Math.floor(Math.random() * 100);
        GF.renderOverlay();
        renderLab();
        toast(`Explore Look: WLED ${GF.WLED_PALETTES[pk].name} + ${GF.state.patKind} (${GF.state.frameMask})!`);
      };
      hd.querySelector('#gcv-all-off').onclick = () => {
        if (GF) { GF.state.colorOn = false; GF.state.patOn = false; GF.renderOverlay(); }
        if (GB) { GB.state.active = false; GB.state.drawMode = false; GB.renderOverlay(); }
        if (VT && VT.state.active) VT.setTool(null);
        if (GS && GS.isActive()) GS.setActive(false);
        if (GW && GW.isActive()) GW.setActive(false);
        if (GE && GE.isActive()) GE.setActive(false);
        renderLab();
        toast('All live overlays & filters turned OFF — pure vector art visible.');
      };

      const gFilters = mkGroup('1. Non-Destructive Filter Layers', [
        ['🎨 WLED Color', !!(GF && GF.state.colorOn), 'Toggle WLED Color/Gradient Filter Layer', () => { if (GF) { GF.state.colorOn = !GF.state.colorOn; GF.renderOverlay(); } }],
        ['▦ Pattern/Grain', !!(GF && GF.state.patOn), 'Toggle Shape/Pattern/Texture Filter Layer', () => { if (GF) { GF.state.patOn = !GF.state.patOn; GF.renderOverlay(); } }],
        ['◎ Shape Mask', !!(GF && GF.state.patOn && GF.state.frameMask !== 'none'), 'Toggle Medallion/Crest Shape Window Mask', () => {
          if (!GF) return;
          if (GF.state.frameMask === 'none') { GF.state.patOn = true; GF.state.frameMask = 'circle'; }
          else { GF.state.frameMask = 'none'; }
          GF.renderOverlay();
        }],
        ['👁 Clean View', cleanView, 'Hide all grids, rulers & tools to preview pure art', () => toggleCleanView()],
      ]);

      const gStudio = mkGroup('2. Live Creative Tools', [
        ['🖌 Hand Paint', !!(GB && GB.state.drawMode), 'Toggle Live Hand Brush painting on canvas', () => { if (GB) GB.setDrawMode(); }],
        ['✒ Stroke Prev', !!(GB && GB.state.active), 'Toggle Live Brush Stroke Preview over selection', () => { if (GB) { GB.state.active = !GB.state.active; GB.renderOverlay(); } }],
        ['◎ Spirograph', !!(VT && VT.state.active === 'spiro'), 'Toggle Tactile Spirograph overlay', () => { if (VT) VT.setTool(VT.state.active === 'spiro' ? null : 'spiro'); }],
        ['✳ Symmetry', !!(GS && GS.isActive()), 'Toggle Live Multi-Axis Symmetry Mirror', () => { if (GS) GS.setActive(); }],
        ['∿ Wave Follow', !!(GW && GW.isActive()), 'Toggle Waveform Path-Follow overlay', () => { if (GW) GW.setActive(); }],
        ['⊕ Ext Anchors', !!(GE && GE.isActive()), 'Toggle External Anchors overlay', () => { if (GE) GE.setActive(); }],
      ]);

      const gGuides = mkGroup('3. Drafting Guides & Line View', [
        ['⊞ Grid', gridMode !== 'none', 'Toggle Construction Grid ON/OFF', () => { gridMode = gridMode === 'none' ? 'square' : 'none'; if (W) W.api.draw(); }],
        ['📏 Rulers', !!(GR && GR.state.visible), 'Toggle Precision Rulers & 0,0 Origin', () => { if (GR) GR.setVisible(!GR.state.visible); }],
        ['◇ Wireframe', document.body.classList.contains('gc-wireframe'), 'Toggle pure Wireframe Construction View', () => { document.body.classList.toggle('gc-wireframe'); }],
        ['✦ Crisp .05/.1', window._gcCrispHairline !== false, 'Toggle Crisp Hairline rendering for ultra-fine pencil lines', () => { if ($('gc-lw-crisp')) $('gc-lw-crisp').click(); }],
        ['⊕ Centers', showCenters, 'Show/Hide Object Center Anchors', () => { showCenters = !showCenters; if (W) W.api.draw(); }],
        ['◆ Obj↔Obj', showObjPoints, 'Show/Hide Object↔Object Intersection Points', () => { showObjPoints = !showObjPoints; if (W) W.api.draw(); }],
        ['⊞ Obj↔Grid', showBgPoints, 'Show/Hide Object↔Grid Connection Points', () => { showBgPoints = !showBgPoints; if (W) W.api.draw(); }],
        ['✎ Line Weight', !($('gc-lw-dlg') && $('gc-lw-dlg').classList.contains('minimized')), 'Expand/Minimize lower-right Line Weight dialog', () => { if ($('gc-lw-min')) $('gc-lw-min').click(); }],
      ]);

      body.append(hd, gFilters, gStudio, gGuides);
      return;
    }

    if (activeTab === 'gen') {
      const selF = document.createElement('label'); selF.className = 'gc-field';
      selF.innerHTML = '<span>Geometric Formula</span>';
      const s = document.createElement('select');
      Object.entries(GENERATORS).forEach(([k, g]) => {
        const o = document.createElement('option'); o.value = k; o.textContent = g.name;
        if (k === activeGen) o.selected = true;
        s.appendChild(o);
      });
      s.onchange = () => { activeGen = s.value; renderLab(); };
      selF.appendChild(s);

      const prev = document.createElement('div'); prev.className = 'gc-prev';
      const metaCard = document.createElement('div');
      metaCard.style.cssText = 'padding:6px 8px;background:#232a34;border:1px solid #4b5768;border-radius:6px;font:10.5px/1.4 ui-monospace,Consolas,monospace;color:#cbd5e1;display:grid;gap:3px;';
      let lastHashEntry = null;
      const updatePrev = () => {
        const g = GENERATORS[activeGen];
        const paths = g.build(genVals[activeGen], 200, 200);
        prev.innerHTML = `<svg viewBox="0 0 400 400">${paths.map((pd) => `<path d="${pd.d}" fill="${pd.strokeOnly ? 'none' : '#0d9488'}" fill-opacity="0.16" stroke="#077568" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
        if (window.GeoRecipe) {
          const allD = paths.map((p) => p.d).join(' ');
          const eq = g.formula || `parametric(${activeGen})`;
          const rid = window.GeoRecipe.sha256(window.GeoRecipe.canon({ app: 'GeoCraft', kind: activeGen, formula: eq, params: genVals[activeGen] }));
          const aid = window.GeoRecipe.sha256(allD);
          lastHashEntry = { eq, rid, aid };
          metaCard.innerHTML = `<div style="color:#93c5fd;font-weight:700">${eq}</div>`
            + `<div style="display:flex;justify-content:space-between;color:#c4b5fd"><span>Recipe #${rid.slice(0, 12)}</span><span>Art #${aid.slice(0, 8)}</span></div>`;
        }
        const W = getState();
        if (W && W.api) { bindLabPreviewAnchorDrag(); bindDirectPointDrag(); W.api.draw(); }
        updateLabAnchorBadge();
      };

      const ancSec = document.createElement('div'); ancSec.className = 'gc-sec';
      ancSec.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>On-Canvas Anchor Preview</span><button type="button" class="gc-btn sm${labPreview.enabled ? ' pri' : ''}" id="gc-lab-prev-tog">${labPreview.enabled ? '👁 Live ON' : '👁 Live OFF'}</button></div>`
        + `<div id="gc-lab-anchor-info" style="font:700 10.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border:1px solid #64748b;border-radius:4px;padding:3px 7px;">Anchor: (400, 400) · Auto</div>`;
      const ancBtns = document.createElement('div'); ancBtns.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;';
      [
        ['Auto', 'auto', 'Follow active External Anchor, Selected Center, or (0,0) Origin'],
        ['⊕ Place', 'place', 'Click anywhere on the main canvas to move the preview anchor'],
        ['0,0', 'origin', 'Snap preview to movable (0,0) origin'],
        ['Center', 'center', 'Snap preview to artboard center'],
      ].forEach(([lbl, m, tip]) => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 'gc-btn sm' + ((m === 'place' ? labPreview.placing : labPreview.mode === m) ? ' pri' : '');
        b.style.justifyContent = 'center'; b.textContent = lbl; b.title = tip;
        b.onclick = () => {
          if (m === 'place') {
            labPreview.enabled = true; labPreview.placing = true;
            toast('Click anywhere on the canvas (or drag the amber ⊕ handle) to move the Shape Lab preview anchor.');
          } else {
            labPreview.placing = false; labPreview.mode = m;
          }
          renderLab();
        };
        ancBtns.appendChild(b);
      });
      ancSec.appendChild(ancBtns);
      ancSec.querySelector('#gc-lab-prev-tog').onclick = () => {
        labPreview.enabled = !labPreview.enabled;
        const W = getState(); if (W && W.api) W.api.draw();
        renderLab();
      };

      // Interactive 100-Point Rotary Wheel & Background / Intersection / Radial Snap Controls
      const rotSec = document.createElement('div'); rotSec.className = 'gc-sec'; rotSec.id = 'gc-lab-rot-sec';
      const hasOwnRot = Object.prototype.hasOwnProperty.call(genVals[activeGen], 'rot');
      if (hasOwnRot) labPreview.rotAngle = Number(genVals[activeGen].rot) || 0;
      const curAngle = labPreview.rotAngle || 0;
      const wheelPt = Math.round((curAngle / 360) * 100) % 100;
      rotSec.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Rotate Wheel (100-Pt / Snap)</span><span id="gc-rot-val" style="font:800 11px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">${r2(curAngle)}° · ${wheelPt}/100</span></div>`;

      const rotTop = document.createElement('div');
      rotTop.style.cssText = 'display:grid;grid-template-columns:102px 1fr;gap:8px;align-items:center;';
      const wheelSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      wheelSvg.id = 'gc-lab-rot-wheel';
      wheelSvg.setAttribute('viewBox', '-54 -54 108 108');
      wheelSvg.setAttribute('width', '98');
      wheelSvg.setAttribute('height', '98');
      wheelSvg.style.cssText = 'cursor:grab;user-select:none;touch-action:none;';

      const drawWheel = () => {
        const W0 = getState();
        const [ax0, ay0] = getLabPreviewAnchor(W0);
        const rays = labPreview.snapIx ? getIntersectionRayAngles(W0, ax0, ay0) : [];
        let wh = `<circle cx="0" cy="0" r="50" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>`;
        wh += `<circle cx="0" cy="0" r="34" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/>`;
        // 100-point perimeter ticks
        for (let i = 0; i < 100; i++) {
          const a = ((i * 3.6 - 90) * Math.PI) / 180;
          const is25 = i % 25 === 0, is10 = i % 10 === 0;
          const rIn = is25 ? 36 : is10 ? 40 : 44;
          wh += `<line x1="${r2(Math.cos(a) * rIn)}" y1="${r2(Math.sin(a) * rIn)}" x2="${r2(Math.cos(a) * 49)}" y2="${r2(Math.sin(a) * 49)}" stroke="${is25 ? '#0369a1' : is10 ? '#0f172a' : '#64748b'}" stroke-width="${is25 ? 2.2 : is10 ? 1.4 : 0.8}"/>`;
        }
        // Amber markers for live Intersection/Touch Point rays
        rays.forEach((r) => {
          const a = ((r.deg - 90) * Math.PI) / 180;
          wh += `<circle cx="${r2(Math.cos(a) * 42)}" cy="${r2(Math.sin(a) * 42)}" r="2.8" fill="#f59e0b" stroke="#0f172a" stroke-width="0.8"/>`;
        });
        // Active angle pointer needle
        const na = (((labPreview.rotAngle || 0) - 90) * Math.PI) / 180;
        wh += `<line x1="0" y1="0" x2="${r2(Math.cos(na) * 45)}" y2="${r2(Math.sin(na) * 45)}" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>`;
        wh += `<circle cx="${r2(Math.cos(na) * 45)}" cy="${r2(Math.sin(na) * 45)}" r="4.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>`;
        wh += `<circle cx="0" cy="0" r="14" fill="#2f3743" stroke="#0284c7" stroke-width="1.5"/>`;
        wh += `<text x="0" y="3.5" font-size="9.5" font-weight="800" fill="#eef2f7" text-anchor="middle">${Math.round(labPreview.rotAngle || 0)}°</text>`;
        wheelSvg.innerHTML = wh;
        const rv = rotSec.querySelector('#gc-rot-val');
        if (rv) rv.textContent = `${r2(labPreview.rotAngle || 0)}° · ${Math.round(((labPreview.rotAngle || 0) / 360) * 100) % 100}/100`;
      };
      drawWheel();

      const applyWheelEvent = (ev) => {
        const rect = wheelSvg.getBoundingClientRect();
        const cxw = rect.left + rect.width / 2, cyw = rect.top + rect.height / 2;
        const raw = ((Math.atan2(ev.clientY - cyw, ev.clientX - cxw) * 180) / Math.PI + 90 + 360) % 360;
        const res = snapLabAngle(raw);
        setLabRotationAngle(res.deg);
        drawWheel();
        updatePrev();
      };
      let wheelDrag = false;
      wheelSvg.onpointerdown = (ev) => { ev.preventDefault(); wheelDrag = true; applyWheelEvent(ev); };
      window.addEventListener('pointermove', (ev) => { if (wheelDrag) applyWheelEvent(ev); });
      window.addEventListener('pointerup', () => { wheelDrag = false; });

      const snapCol = document.createElement('div');
      snapCol.style.cssText = 'display:grid;gap:4px;';
      const togGrid = document.createElement('div');
      togGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;';
      const mkRotBtn = (id, lbl, on, tip, fn) => {
        const b = document.createElement('button'); b.type = 'button'; b.id = id;
        b.className = 'gc-btn sm' + (on ? ' pri' : ''); b.style.justifyContent = 'center';
        b.textContent = lbl; b.title = tip; b.onclick = fn; return b;
      };
      togGrid.append(
        mkRotBtn('gc-rot-bg', '⊞ Grid', labPreview.snapBg, 'Snap rotation to background grid/axis angles (0°, 45°, 90°...)', () => { labPreview.snapBg = !labPreview.snapBg; renderLab(); }),
        mkRotBtn('gc-rot-ix', '◆ Intersect', labPreview.snapIx, 'Snap rotation ray to Object↔Object intersection/touch points', () => { labPreview.snapIx = !labPreview.snapIx; renderLab(); }),
        mkRotBtn('gc-rot-rad', labPreview.wheelMode === '100pt' ? '◎ 100-Pt' : labPreview.wheelMode === '15deg' ? '◎ 15°' : '◎ Free', labPreview.wheelMode !== 'free', 'Cycle Rotary Click Wheel: 100-Point Wheel (3.6°) → 15° Clicks → Free-form', () => {
          labPreview.wheelMode = labPreview.wheelMode === '100pt' ? '15deg' : labPreview.wheelMode === '15deg' ? 'free' : '100pt';
          renderLab();
        }),
        mkRotBtn('gc-rot-snap-pt', '🎯 Snap Pt', false, 'Rotate preview directly onto the next Intersection/Touch Point ray from anchor', () => {
          const W0 = getState();
          const [ax0, ay0] = getLabPreviewAnchor(W0);
          const rays = getIntersectionRayAngles(W0, ax0, ay0);
          if (!rays.length) {
            setLabRotationAngle((labPreview.rotAngle || 0) + 45);
            toast('No intersection rays — stepped +45° to grid axis.');
          } else {
            labPreview.ixRayIdx = (labPreview.ixRayIdx + 1) % rays.length;
            const r = rays[labPreview.ixRayIdx];
            setLabRotationAngle(r.deg);
            toast(`Snapped rotation to Touch Point ray ${labPreview.ixRayIdx + 1}/${rays.length} (${r2(r.deg)}°).`);
          }
          renderLab();
        })
      );
      const stepRow = document.createElement('div');
      stepRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:3px;';
      [['−15°', -15], ['0°', null], ['+15°', 15], ['+45°', 45]].forEach(([lbl, delta]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm'; b.style.cssText = 'justify-content:center;padding:0 2px;font-size:10px;';
        b.textContent = lbl;
        b.onclick = () => {
          setLabRotationAngle(delta === null ? 0 : (labPreview.rotAngle || 0) + delta);
          renderLab();
        };
        stepRow.appendChild(b);
      });
      snapCol.append(togGrid, stepRow);
      rotTop.append(wheelSvg, snapCol);
      rotSec.appendChild(rotTop);

      const sliders = document.createElement('div'); sliders.className = 'gc-sec';
      GENERATORS[activeGen].params.forEach(([pk, lbl, mn, mx, st]) => {
        const sl = mkSlider(lbl, mn, mx, st, genVals[activeGen][pk], (v) => {
          genVals[activeGen][pk] = v;
          if (pk === 'rot') { labPreview.rotAngle = v; drawWheel(); }
          updatePrev();
        });
        sliders.appendChild(sl.w);
      });

      const act = document.createElement('div'); act.className = 'gc-grid2';
      const bIns = document.createElement('button'); bIns.type = 'button'; bIns.className = 'gc-btn pri'; bIns.style.justifyContent = 'center'; bIns.textContent = '+ Insert Shape';
      bIns.onclick = () => {
        const W = getState();
        const [cx, cy] = getLabPreviewAnchor(W);
        const g = GENERATORS[activeGen];
        const prevCount = W ? W.doc.items.length : 0;
        insertPathDefs(g.build(genVals[activeGen], cx, cy), g.name, { kind: activeGen, formula: g.formula || activeGen, params: clone(genVals[activeGen]) });
        if (W && !hasOwnRot && labPreview.rotAngle) {
          const added = W.doc.items.slice(prevCount);
          const rad = (labPreview.rotAngle * Math.PI) / 180;
          added.forEach((it) => W.api.xform(it, W.api.rot(rad, cx, cy)));
          W.api.draw();
        }
      };
      const bRnd = document.createElement('button'); bRnd.type = 'button'; bRnd.className = 'gc-btn'; bRnd.style.justifyContent = 'center'; bRnd.textContent = '↻ Randomize';
      bRnd.onclick = () => {
        GENERATORS[activeGen].params.forEach(([pk, , mn, mx, st]) => {
          const steps = Math.max(1, Math.round((mx - mn) / st));
          genVals[activeGen][pk] = +(mn + Math.floor(Math.random() * (steps + 1)) * st).toFixed(2);
        });
        renderLab();
      };
      act.append(bIns, bRnd);

      const bCopy = document.createElement('button'); bCopy.type = 'button'; bCopy.className = 'gc-btn sm'; bCopy.style.justifyContent = 'center'; bCopy.textContent = '📋 Copy Math Formula & SHA-256 Hash';
      bCopy.onclick = () => {
        if (!lastHashEntry) return;
        const txt = JSON.stringify({ app: 'GeoCraft', kind: activeGen, formula: lastHashEntry.eq, params: genVals[activeGen], recipeId: lastHashEntry.rid, artId: lastHashEntry.aid }, null, 2);
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        toast(`Copied Recipe #${lastHashEntry.rid.slice(0, 12)} JSON!`);
      };

      body.append(selF, ancSec, rotSec, prev, metaCard, sliders, act, bCopy);
      updatePrev();
      return;
    }

    if (activeTab === 'stencils') {
      if (window.GeoStencils && window.GeoStencils.renderTab) window.GeoStencils.renderTab(body);
      return;
    }

    if (activeTab === 'spiro') {
      const VT = window.GeomVirtualTools;
      if (!VT || !VT.state) {
        body.innerHTML = '<div class="gc-sec">Tactile Spirograph module unavailable.</div>';
        return;
      }
      const sp = VT.state.spiro;
      const isAct = VT.state.active === 'spiro';
      const ensureSpiro = () => { if (VT.state.active !== 'spiro') VT.setTool('spiro'); else { VT.renderVirtualTool && VT.renderVirtualTool(); VT.renderHud && VT.renderHud(); } };

      const secTop = document.createElement('div'); secTop.className = 'gc-sec';
      secTop.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Spirograph Track &amp; Shape</span><button type="button" class="gc-btn sm${isAct ? ' pri' : ''}" id="gcsp-tog">${isAct ? '✓ Active' : '◎ Activate'}</button></div>`;
      const rShape = document.createElement('div'); rShape.className = 'gc-grid2';
      rShape.innerHTML = `
        <label class="gc-field">Track Shape
          <select id="gcsp-shape">
            ${[['round', 'Round'], ['square', 'Square'], ['triangle', 'Triangle'], ['oval', 'Oval'], ['hex', 'Hexagon'], ['oct', 'Octagon'], ['star5', '5-Pt Star'], ['rack', 'Straight Rack'], ['custom', 'Selected Shape']].map(([k, l]) => `<option value="${k}"${sp.shape === k ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
        <label class="gc-field">Teeth / Roll Path
          <select id="gcsp-side">
            ${[['inside', 'Inside'], ['center', 'Center Path'], ['outside', 'Outside'], ['both', 'Both Sides']].map(([k, l]) => `<option value="${k}"${sp.side === k ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
      `;
      const useSelBtn = document.createElement('button'); useSelBtn.type = 'button'; useSelBtn.className = 'gc-btn sm'; useSelBtn.style.justifyContent = 'center';
      useSelBtn.textContent = '◈ Use Selected Canvas Shape as Track';
      useSelBtn.onclick = () => { if (VT.loadCustomOuterPaths) VT.loadCustomOuterPaths(); ensureSpiro(); renderLab(); };
      secTop.append(rShape, useSelBtn);
      secTop.querySelector('#gcsp-tog').onclick = () => { VT.setTool(isAct ? null : 'spiro'); renderLab(); };
      rShape.querySelector('#gcsp-shape').onchange = (e) => { sp.shape = e.target.value; sp.trail = []; ensureSpiro(); renderLab(); };
      rShape.querySelector('#gcsp-side').onchange = (e) => { sp.side = e.target.value; sp.trail = []; ensureSpiro(); renderLab(); };

      const secPos = document.createElement('div'); secPos.className = 'gc-sec';
      secPos.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Position &amp; Size</span><button type="button" class="gc-btn sm" id="gcsp-ctr" title="Center Spirograph on Artboard">⊕ Center</button></div>`;
      const posGrid = document.createElement('div'); posGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;';
      posGrid.innerHTML = `
        <label class="gc-field">Pos X<input type="number" id="gcsp-cx" step="5" value="${Math.round(sp.cx)}"></label>
        <label class="gc-field">Pos Y<input type="number" id="gcsp-cy" step="5" value="${Math.round(sp.cy)}"></label>
        <label class="gc-field">Rot (°)<input type="number" id="gcsp-rot" step="5" value="${Math.round(sp.outerRot || 0)}"></label>
      `;
      const slRx = mkSlider('Width Radius (Rx px)', 40, 740, 2, Math.round(sp.rx), (v) => { sp.rx = v; if (sp.shape === 'round') sp.ry = v; sp.trail = []; ensureSpiro(); });
      const slRy = mkSlider('Height Radius (Ry px)', 40, 740, 2, Math.round(sp.ry), (v) => { sp.ry = v; if (sp.shape === 'round') sp.rx = v; sp.trail = []; ensureSpiro(); });
      secPos.append(posGrid, slRx.w, slRy.w);
      secPos.querySelector('#gcsp-ctr').onclick = () => {
        const W = getState(); const vb = W ? W.VB : [0, 0, 1600, 1600];
        sp.cx = Math.round(vb[0] + vb[2] / 2); sp.cy = Math.round(vb[1] + vb[3] / 2); sp.trail = [];
        ensureSpiro(); renderLab();
      };
      posGrid.querySelector('#gcsp-cx').onchange = (e) => { sp.cx = Number(e.target.value) || 800; sp.trail = []; ensureSpiro(); };
      posGrid.querySelector('#gcsp-cy').onchange = (e) => { sp.cy = Number(e.target.value) || 800; sp.trail = []; ensureSpiro(); };
      posGrid.querySelector('#gcsp-rot').onchange = (e) => { sp.outerRot = Number(e.target.value) || 0; sp.trail = []; ensureSpiro(); };

      const secGear = document.createElement('div'); secGear.className = 'gc-sec';
      secGear.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Inner Shape &amp; Teeth</span><span id="gcsp-in-ref" style="font:700 10.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">Ø ${Math.round(sp.gearR * 2)}×${Math.round(sp.gearR * 2)} px</span></div>`;
      const gRow = document.createElement('div'); gRow.className = 'gc-grid2';
      gRow.innerHTML = `
        <label class="gc-field">Inner Shape
          <select id="gcsp-gshape">
            ${[['round', 'Round Gear'], ['cross', 'Cross (+)'], ['football', 'Eye / Oval'], ['pick', 'Tri-Pick'], ['bar', 'Oblong Bar'], ['custom', 'Custom Selected']].map(([k, l]) => `<option value="${k}"${sp.gearShape === k ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
        <label class="gc-field">Inner Total Ø (px)
          <input type="number" id="gcsp-in-dia" min="24" max="720" step="2" value="${Math.round(sp.gearR * 2)}" title="Total diameter / size of the inner rolling shape (px)">
        </label>
      `;
      const gRow2 = document.createElement('div'); gRow2.className = 'gc-grid2';
      gRow2.innerHTML = `
        <label class="gc-field">Groove Side
          <select id="gcsp-gside">
            ${[['all', 'All Sides'], ['top', 'Top Only'], ['right', 'Right Only'], ['bottom', 'Bottom Only'], ['left', 'Left Only']].map(([k, l]) => `<option value="${k}"${(sp.grooveSide || 'all') === k ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="gc-btn sm" id="gcsp-use-inner" style="align-self:end;height:27px;justify-content:center" title="Use currently selected canvas shape as the Inner Gear">◈ Use Selected Inner</button>
      `;
      const slGr = mkSlider('Inner Radius (R px)', 12, 360, 2, Math.round(sp.gearR), (v) => {
        sp.gearR = v; sp.trail = [];
        const dIn = secGear.querySelector('#gcsp-in-dia'); if (dIn) dIn.value = Math.round(v * 2);
        const ref = secGear.querySelector('#gcsp-in-ref'); if (ref) ref.textContent = `Ø ${Math.round(v * 2)}×${Math.round(v * 2)} px`;
        ensureSpiro();
      });
      const slPen = mkSlider('Pen Hole (%)', 5, 130, 1, Math.round(sp.penPct), (v) => { sp.penPct = v; sp.trail = []; ensureSpiro(); });
      const slPitch = mkSlider('Tooth Pitch (px)', 2, 48, 1, Math.round(sp.toothPitchPx), (v) => { sp.toothPitchPx = v; sp.trail = []; ensureSpiro(); });
      secGear.append(gRow, gRow2, slGr.w, slPen.w, slPitch.w);
      gRow.querySelector('#gcsp-gshape').onchange = (e) => { sp.gearShape = e.target.value; sp.trail = []; ensureSpiro(); renderRibbon(); };
      gRow.querySelector('#gcsp-in-dia').onchange = (e) => {
        const dia = Math.max(24, Math.min(360, Number(e.target.value) || 108));
        sp.gearR = dia / 2; sp.trail = [];
        ensureSpiro(); renderLab(); renderRibbon();
      };
      gRow2.querySelector('#gcsp-gside').onchange = (e) => { sp.grooveSide = e.target.value; sp.trail = []; ensureSpiro(); };
      gRow2.querySelector('#gcsp-use-inner').onclick = () => {
        const W = getState(); const sel = W ? [...W.sel].find((x) => x.t === 'path') : null;
        if (!sel) return toast('Select a shape on the canvas first.');
        sp.gearCustomPath = VT.buildCustomGearPolar(sel);
        sp.gearShape = 'custom'; sp.trail = [];
        ensureSpiro(); renderLab(); renderRibbon();
        toast(`Loaded "${sel.name || 'Selected Shape'}" as Inner Gear (Ø ${Math.round(sp.gearR * 2)}px)!`);
      };

      const act = document.createElement('div'); act.className = 'gc-grid2';
      [
        ['✓ Commit Curve', () => { ensureSpiro(); if (VT.commitMappedPaths) VT.commitMappedPaths(); }, true],
        ['▶ Play / Pause', () => { ensureSpiro(); if (sp.animId) { VT.stopSpiroAnim && VT.stopSpiroAnim(); } else { VT.rollSpiroCycle && VT.rollSpiroCycle(sp.mapTurns || 2); } }, false],
        ['▢ Bake Frame', () => { ensureSpiro(); if (VT.bakeOuterFrame) VT.bakeOuterFrame(false); }, false],
        ['⚙ Bake Teeth', () => { ensureSpiro(); if (VT.bakeOuterFrame) VT.bakeOuterFrame(true); }, false],
      ].forEach(([lbl, fn, pri]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm' + (pri ? ' pri' : '');
        b.style.justifyContent = 'center'; b.textContent = lbl; b.onclick = fn; act.appendChild(b);
      });

      body.append(secTop, secPos, secGear, act);
      return;
    }

    if (activeTab === 'strokes') {
      if (window.GeoBrush && window.GeoBrush.renderTab) {
        window.GeoBrush.renderTab(body);
      } else {
        body.innerHTML = '<div class="gc-sec">Hand &amp; Art Strokes module unavailable.</div>';
      }
      return;
    }

    if (activeTab === 'fractal') {
      if (window.GeoFractal && window.GeoFractal.renderTab) {
        window.GeoFractal.renderTab(body);
      } else {
        body.innerHTML = '<div class="gc-sec">Geometric Fractal module unavailable.</div>';
      }
      return;
    }

    if (activeTab === 'text') {
      if (!window._gcTextCfg) {
        window._gcTextCfg = { txt: 'GEOCRAFT', ff: 'Georgia', fs: 72, fw: true, fi: false, arcR: 340, arcSpread: 110, arcSide: 'top', col: '#1d2330' };
      }
      const cfg = window._gcTextCfg;
      const secT = document.createElement('div'); secT.className = 'gc-sec';
      secT.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Typography &amp; Geometric Text</span><button type="button" class="gc-btn sm" id="gct-tool" title="Switch to interactive canvas Text Tool (T)">T Text Tool</button></div>`
        + `<label class="gc-field"><span>Text Content</span><input type="text" id="gct-txt" value="${cfg.txt.replace(/"/g, '&quot;')}" style="height:26px;border-radius:5px;border:1px solid #3c4858;background:#14191f;color:#f8fafc;padding:0 7px;font:600 12px/1 inherit"></label>`
        + `<div class="gc-grid2">`
        + `<label class="gc-field">Font<select id="gct-ff">${['Georgia', 'Times New Roman', 'Garamond', 'Palatino Linotype', 'Arial', 'Verdana', 'Trebuchet MS', 'Copperplate', 'monospace'].map((f) => `<option value="${f}"${cfg.ff === f ? ' selected' : ''}>${f}</option>`).join('')}</select></label>`
        + `<label class="gc-field">Size (px)<input type="number" id="gct-fs" min="12" max="400" step="2" value="${cfg.fs}"></label>`
        + `</div>`
        + `<div style="display:flex;gap:5px;align-items:center">`
        + `<button type="button" class="gc-btn sm${cfg.fw ? ' pri' : ''}" id="gct-bold" style="flex:1;justify-content:center"><b>B</b> Bold</button>`
        + `<button type="button" class="gc-btn sm${cfg.fi ? ' pri' : ''}" id="gct-ital" style="flex:1;justify-content:center"><i>I</i> Italic</button>`
        + `<label class="gc-in-lbl">Color:<input type="color" id="gct-col" class="gc-sub-col" value="${cfg.col}"></label>`
        + `</div>`
        + `<button type="button" class="gc-btn pri" id="gct-add-live" style="justify-content:center">+ Insert Live Text at Anchor</button>`;
      secT.querySelector('#gct-txt').oninput = (e) => { cfg.txt = e.target.value; };
      secT.querySelector('#gct-ff').onchange = (e) => { cfg.ff = e.target.value; };
      secT.querySelector('#gct-fs').onchange = (e) => { cfg.fs = Math.max(12, Math.min(400, Number(e.target.value) || 72)); };
      secT.querySelector('#gct-col').oninput = (e) => { cfg.col = e.target.value; };
      secT.querySelector('#gct-bold').onclick = () => { cfg.fw = !cfg.fw; renderLab(); };
      secT.querySelector('#gct-ital').onclick = () => { cfg.fi = !cfg.fi; renderLab(); };
      secT.querySelector('#gct-tool').onclick = () => { const W = getState(); if (W && W.api.setTool) { W.api.setTool('t'); toast('Text Tool (T) active — click anywhere on the artboard to place text.'); } };
      secT.querySelector('#gct-add-live').onclick = () => insertLiveText(cfg);

      const secArc = document.createElement('div'); secArc.className = 'gc-sec';
      secArc.innerHTML = `<div class="gc-sec-t">Circular Crest / Arc Text</div>`
        + `<div class="gc-grid2">`
        + `<label class="gc-field">Arc Radius (px)<input type="number" id="gct-arcr" min="60" max="750" step="10" value="${cfg.arcR}"></label>`
        + `<label class="gc-field">Spread (°)<input type="number" id="gct-arcs" min="20" max="340" step="5" value="${cfg.arcSpread}"></label>`
        + `</div>`
        + `<div class="gc-grid2">`
        + `<button type="button" class="gc-btn sm pri" id="gct-arc-top" style="justify-content:center">◠ Top Arc Text</button>`
        + `<button type="button" class="gc-btn sm" id="gct-arc-bot" style="justify-content:center">◡ Bottom Arc Text</button>`
        + `</div>`;
      secArc.querySelector('#gct-arcr').onchange = (e) => { cfg.arcR = Math.max(60, Math.min(750, Number(e.target.value) || 340)); };
      secArc.querySelector('#gct-arcs').onchange = (e) => { cfg.arcSpread = Math.max(20, Math.min(340, Number(e.target.value) || 110)); };
      secArc.querySelector('#gct-arc-top').onclick = () => { cfg.arcSide = 'top'; insertArcText(cfg); };
      secArc.querySelector('#gct-arc-bot').onclick = () => { cfg.arcSide = 'bottom'; insertArcText(cfg); };

      body.append(secT, secArc);
      return;
    }

    if (activeTab === 'parts') {
      if (!window._gcPartCfg) {
        window._gcPartCfg = { w: 1200, h: 900, inset: 28, rows: 4, cols: 4, ruleLen: 900 };
      }
      const pc = window._gcPartCfg;
      const secDim = document.createElement('div'); secDim.className = 'gc-sec';
      secDim.innerHTML = `<div class="gc-sec-t">Component Dimensions (px)</div>`
        + `<div class="gc-grid3">`
        + `<label class="gc-field">W<input type="number" id="gcp-w" min="120" max="1560" step="20" value="${pc.w}"></label>`
        + `<label class="gc-field">H<input type="number" id="gcp-h" min="120" max="1560" step="20" value="${pc.h}"></label>`
        + `<label class="gc-field">Inset<input type="number" id="gcp-in" min="6" max="140" step="2" value="${pc.inset}"></label>`
        + `</div>`;
      secDim.querySelector('#gcp-w').onchange = (e) => { pc.w = Math.max(120, Math.min(1560, Number(e.target.value) || 1200)); };
      secDim.querySelector('#gcp-h').onchange = (e) => { pc.h = Math.max(120, Math.min(1560, Number(e.target.value) || 900)); };
      secDim.querySelector('#gcp-in').onchange = (e) => { pc.inset = Math.max(6, Math.min(140, Number(e.target.value) || 28)); };

      const secBorders = document.createElement('div'); secBorders.className = 'gc-sec';
      secBorders.innerHTML = `<div class="gc-sec-t">Borders &amp; Page Frames (ABD / Press Ready)</div>`;
      const bGrid = document.createElement('div'); bGrid.className = 'gc-grid2';
      [
        ['▭ Single Frame', 'frame-single'],
        ['⧈ Double Hairline', 'frame-double'],
        ['⌜ Notched Corner', 'frame-notch'],
        ['✦ Rosette Corner', 'frame-rosette'],
      ].forEach(([lbl, kind]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm';
        b.style.justifyContent = 'center'; b.textContent = lbl; b.onclick = () => insertDesignComponent(kind, pc);
        bGrid.appendChild(b);
      });
      secBorders.appendChild(bGrid);

      const secLines = document.createElement('div'); secLines.className = 'gc-sec';
      secLines.innerHTML = `<div class="gc-sec-t">Ornamental Lines &amp; Dividers</div>`;
      const lGrid = document.createElement('div'); lGrid.className = 'gc-grid2';
      [
        ['─◇─ Diamond Rule', 'rule-diamond'],
        ['═══ Triple Taper', 'rule-triple'],
        ['∿ Wave-Bead Rule', 'rule-wave'],
        ['〔─〕 Bracket Rule', 'rule-bracket'],
      ].forEach(([lbl, kind]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm';
        b.style.justifyContent = 'center'; b.textContent = lbl; b.onclick = () => insertDesignComponent(kind, pc);
        lGrid.appendChild(b);
      });
      secLines.appendChild(lGrid);

      const secTable = document.createElement('div'); secTable.className = 'gc-sec';
      secTable.innerHTML = `<div class="gc-sec-t">Table Art &amp; Logo Emblem Parts</div>`
        + `<div class="gc-grid2">`
        + `<label class="gc-field">Table Rows<input type="number" id="gcp-rows" min="2" max="16" step="1" value="${pc.rows}"></label>`
        + `<label class="gc-field">Table Cols<input type="number" id="gcp-cols" min="2" max="12" step="1" value="${pc.cols}"></label>`
        + `</div>`;
      secTable.querySelector('#gcp-rows').onchange = (e) => { pc.rows = Math.max(2, Math.min(16, Number(e.target.value) || 4)); };
      secTable.querySelector('#gcp-cols').onchange = (e) => { pc.cols = Math.max(2, Math.min(12, Number(e.target.value) || 4)); };
      const tGrid = document.createElement('div'); tGrid.className = 'gc-grid2';
      [
        ['⊞ Precision Table', 'table-grid'],
        ['▭ Header Banner', 'table-header'],
        ['🛡 Shield Crest', 'emblem-shield'],
        ['◎ Target Reticle', 'emblem-reticle'],
      ].forEach(([lbl, kind]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm';
        b.style.justifyContent = 'center'; b.textContent = lbl; b.onclick = () => insertDesignComponent(kind, pc);
        tGrid.appendChild(b);
      });
      secTable.appendChild(tGrid);

      const secAbd = document.createElement('div'); secAbd.className = 'gc-sec';
      secAbd.innerHTML = `<div class="gc-sec-t">ABDCraft / PressCraft Handoff</div>`
        + `<div class="gc-grid2">`
        + `<button type="button" class="gc-btn sm" id="gcp-copy-svg" style="justify-content:center">📋 Copy Clean SVG</button>`
        + `<button type="button" class="gc-btn sm pri" id="gcp-send-abd" style="justify-content:center">↗ Export ABD Part</button>`
        + `</div>`;
      secAbd.querySelector('#gcp-copy-svg').onclick = () => handoffToABDCraft(true);
      secAbd.querySelector('#gcp-send-abd').onclick = () => handoffToABDCraft(false);

      body.append(secDim, secBorders, secLines, secTable, secAbd);
      return;
    }

    if (activeTab === 'hatch') {
      if (!window._gcHatchCfg) window._gcHatchCfg = { mode: 'cross', angle: 45, spacing: 26, rings: 6 };
      const hc = window._gcHatchCfg;
      const secH = document.createElement('div'); secH.className = 'gc-sec';
      secH.innerHTML = `<div class="gc-sec-t">Precision Vector Hatching &amp; Engraved Contours</div>`
        + `<label class="gc-field">Hatch Pattern<select id="gch-mode">`
        + [['parallel', 'Parallel Technical Hatch'], ['cross', 'Cross-Hatch (90° Engraving)'], ['iso', 'Triple Isometric Hatch (60°)'], ['contour', 'Concentric Contour Rings']].map(([k, l]) => `<option value="${k}"${hc.mode === k ? ' selected' : ''}>${l}</option>`).join('')
        + `</select></label>`
        + `<div class="gc-grid3">`
        + `<label class="gc-field">Angle (°)<input type="number" id="gch-ang" min="-180" max="180" step="5" value="${hc.angle}"></label>`
        + `<label class="gc-field">Step (px)<input type="number" id="gch-sp" min="6" max="200" step="2" value="${hc.spacing}"></label>`
        + `<label class="gc-field">Rings<input type="number" id="gch-rg" min="2" max="24" step="1" value="${hc.rings}"></label>`
        + `</div>`
        + `<button type="button" class="gc-btn pri" id="gch-go" style="justify-content:center">▤ Hatch Selected Shape</button>`;
      secH.querySelector('#gch-mode').onchange = (e) => { hc.mode = e.target.value; };
      secH.querySelector('#gch-ang').onchange = (e) => { hc.angle = Number(e.target.value) || 0; };
      secH.querySelector('#gch-sp').onchange = (e) => { hc.spacing = Number(e.target.value) || 26; };
      secH.querySelector('#gch-rg').onchange = (e) => { hc.rings = Number(e.target.value) || 6; };
      secH.querySelector('#gch-go').onclick = () => hatchSelectedShape(hc);

      if (!window._gcTileCfg) window._gcTileCfg = { mode: 'brick', cols: 4, rows: 4, gap: 20, altRot: 0 };
      const tc = window._gcTileCfg;
      const secTile = document.createElement('div'); secTile.className = 'gc-sec';
      secTile.innerHTML = `<div class="gc-sec-t">Seamless Pattern &amp; Border Strip Tiler</div>`
        + `<label class="gc-field">Layout<select id="gcp-tmode">`
        + [['square', 'Square Background Grid'], ['brick', 'Brick / Half-Drop Tile'], ['hex', 'Hex / Honeycomb Tile'], ['strip-h', 'Horizontal Border Strip (ABD)'], ['border-4', '4-Sided Page Border']].map(([k, l]) => `<option value="${k}"${tc.mode === k ? ' selected' : ''}>${l}</option>`).join('')
        + `</select></label>`
        + `<div class="gc-grid2">`
        + `<label class="gc-field">Cols / Count<input type="number" id="gcp-tcols" min="1" max="14" value="${tc.cols}"></label>`
        + `<label class="gc-field">Rows<input type="number" id="gcp-trows" min="1" max="14" value="${tc.rows}"></label>`
        + `<label class="gc-field">Gap (px)<input type="number" id="gcp-tgap" min="-200" max="400" step="10" value="${tc.gap}"></label>`
        + `<label class="gc-field">Alt Rot (°)<input type="number" id="gcp-trot" min="-180" max="180" step="15" value="${tc.altRot}"></label>`
        + `</div>`
        + `<button type="button" class="gc-btn pri" id="gcp-tile-go" style="justify-content:center">⊞ Tile Selected Motif</button>`;
      secTile.querySelector('#gcp-tmode').onchange = (e) => { tc.mode = e.target.value; };
      secTile.querySelector('#gcp-tcols').onchange = (e) => { tc.cols = Number(e.target.value) || 4; };
      secTile.querySelector('#gcp-trows').onchange = (e) => { tc.rows = Number(e.target.value) || 4; };
      secTile.querySelector('#gcp-tgap').onchange = (e) => { tc.gap = Number(e.target.value) || 0; };
      secTile.querySelector('#gcp-trot').onchange = (e) => { tc.altRot = Number(e.target.value) || 0; };
      secTile.querySelector('#gcp-tile-go').onclick = () => tileSelectedMotif(tc);

      body.append(secH, secTile);
      return;
    }

    if (activeTab === 'library') {
      if (window.GeoShapes && window.GeoShapes.renderVault) window.GeoShapes.renderVault(body);
      const PLATE_KEY = 'geocraft_saved_plates_v1';
      const loadPlates = () => { try { const a = JSON.parse(localStorage.getItem(PLATE_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
      const savePlates = (a) => { try { localStorage.setItem(PLATE_KEY, JSON.stringify(a)); } catch (_) {} };
      const GB = window.GeoBrush;
      const savedBrushes = (GB && GB.loadSavedBrushes) ? GB.loadSavedBrushes() : [];
      const savedPlates = loadPlates();

      // 1. Saved Stroke & Brush Templates
      const secBr = document.createElement('div'); secBr.className = 'gc-sec';
      secBr.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Stroke &amp; Brush Templates (${savedBrushes.length})</span><button type="button" class="gc-btn sm pri" id="gcl-save-br" style="height:20px;font-size:9.5px">+ Save Brush</button></div>`;
      secBr.querySelector('#gcl-save-br').onclick = () => {
        if (!GB || !GB.saveCurrentBrush) return;
        const nm = prompt('Name for this Stroke / Brush Template:', `Brush #${savedBrushes.length + 1}`);
        if (nm === null) return;
        GB.saveCurrentBrush(nm);
        renderLab();
      };
      if (!savedBrushes.length) {
        const em = document.createElement('div'); em.style.cssText = 'font-size:10px;color:#94a3b8;line-height:1.3';
        em.textContent = 'No custom brush templates saved yet. Tune any brush in Strokes and click + Save Brush!';
        secBr.appendChild(em);
      } else {
        const bg = document.createElement('div'); bg.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;max-height:150px;overflow-y:auto;';
        savedBrushes.forEach((entry, idx) => {
          const card = document.createElement('div');
          card.style.cssText = 'background:#1e2631;border:1px solid #475569;border-radius:5px;padding:4px;display:grid;gap:3px;cursor:pointer;';
          const prev = (GB && GB.makeStrokePreviewSvg) ? GB.makeStrokePreviewSvg(entry.cfg, 120, 22) : '';
          card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:2px"><span style="font:700 9.5px system-ui;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${entry.name}</span><button type="button" class="gc-btn sm" data-db="${idx}" style="height:16px;padding:0 4px;font-size:9px">✕</button></div>${prev}`;
          card.onclick = (e) => {
            if (e.target.closest('[data-db]')) { GB.deleteSavedBrush(idx); renderLab(); return; }
            GB.applySavedBrush(idx); openLabTab('strokes');
          };
          bg.appendChild(card);
        });
        secBr.appendChild(bg);
      }

      // 2. Saved Vector Plates, Components & Recipe Templates
      const secPl = document.createElement('div'); secPl.className = 'gc-sec';
      secPl.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Vector Plates &amp; Recipes (${savedPlates.length})</span><button type="button" class="gc-btn sm pri" id="gcl-save-pl" style="height:20px;font-size:9.5px">+ Save Selection</button></div>`;
      secPl.querySelector('#gcl-save-pl').onclick = () => {
        const W = getState();
        if (!W) return;
        const items = (W.sel && W.sel.size) ? [...W.sel] : (W.doc.items || []);
        if (!items.length) return toast('No objects on canvas to save as a template.');
        const nm = prompt('Name for this reusable Vector Plate / Template:', `GeoPlate #${savedPlates.length + 1}`);
        if (nm === null) return;
        const list = loadPlates();
        list.unshift({ name: nm.trim() || `GeoPlate #${list.length + 1}`, count: items.length, savedAt: new Date().toISOString().slice(0, 10), items: clone(items) });
        savePlates(list.slice(0, 30));
        toast(`Saved "${nm}" (${items.length} vector object(s) + recipes) to Library!`);
        renderLab();
      };
      if (!savedPlates.length) {
        const em = document.createElement('div'); em.style.cssText = 'font-size:10px;color:#94a3b8;line-height:1.3';
        em.textContent = 'Save any selected border, emblem, fractal, or cellular plate here with all its math recipes preserved.';
        secPl.appendChild(em);
      } else {
        const plList = document.createElement('div'); plList.style.cssText = 'display:grid;gap:4px;max-height:165px;overflow-y:auto;';
        savedPlates.forEach((pl, idx) => {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px 7px;background:#1e2631;border:1px solid #475569;border-radius:5px;';
          row.innerHTML = `<div style="min-width:0"><div style="font:700 10.5px system-ui;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${pl.name}</div><div style="font:9.5px ui-monospace,Consolas,monospace;color:#94a3b8">${pl.count} obj · ${pl.savedAt}</div></div>`
            + `<div style="display:flex;gap:3px;flex:none"><button type="button" class="gc-btn sm pri" data-ins="${idx}">+ Insert</button><button type="button" class="gc-btn sm" data-dp="${idx}">✕</button></div>`;
          row.querySelector('[data-ins]').onclick = () => {
            const W = getState(); if (!W || !pl.items || !pl.items.length) return;
            W.api.push();
            const copies = clone(pl.items);
            W.doc.items.push(...copies);
            W.api.pick(copies);
            toast(`Inserted "${pl.name}" (${copies.length} object(s)) onto canvas!`);
          };
          row.querySelector('[data-dp]').onclick = () => {
            const list = loadPlates(); list.splice(idx, 1); savePlates(list); renderLab();
          };
          plList.appendChild(row);
        });
        secPl.appendChild(plList);
      }

      // 3. Offline JSON Backup (Export / Import All Brushes & Plates)
      const secIO = document.createElement('div'); secIO.className = 'gc-sec';
      secIO.innerHTML = `<div class="gc-sec-t">Offline Library Backup (.json)</div>`
        + `<div class="gc-grid2">`
        + `<button type="button" class="gc-btn sm" id="gcl-exp" style="justify-content:center">⬇ Export Library</button>`
        + `<button type="button" class="gc-btn sm" id="gcl-imp" style="justify-content:center">⬆ Import Library</button>`
        + `</div>`;
      secIO.querySelector('#gcl-exp').onclick = () => {
        const pack = { app: 'GeoCraft-Library', version: 1, brushes: (GB && GB.loadSavedBrushes) ? GB.loadSavedBrushes() : [], plates: loadPlates() };
        downloadBlob(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }), 'geocraft-library.json');
        toast(`Exported ${pack.brushes.length} brush(es) + ${pack.plates.length} plate(s)!`);
      };
      secIO.querySelector('#gcl-imp').onclick = () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = async () => {
          const f = inp.files[0]; if (!f) return;
          try {
            const data = JSON.parse(await f.text());
            if (Array.isArray(data.brushes)) localStorage.setItem('geocraft_custom_brushes_v1', JSON.stringify(data.brushes));
            if (Array.isArray(data.plates)) savePlates(data.plates);
            renderLab();
            toast(`Imported library from ${f.name}!`);
          } catch (e) { toast('Library import failed: ' + e.message); }
        };
        inp.click();
      };

      body.append(secBr, secPl, secIO);
      return;
    }

    if (activeTab === 'gearmap') {
      const VT = window.GeomVirtualTools;
      if (!VT || !VT.state) {
        body.innerHTML = '<div class="gc-sec">Tactile Spirograph module unavailable.</div>';
        return;
      }
      const sp = VT.state.spiro;
      const ensureSpiro = () => {
        if (VT.state.active !== 'spiro') VT.setTool('spiro');
        else { VT.renderVirtualTool && VT.renderVirtualTool(); VT.renderHud && VT.renderHud(); }
      };
      if (!window._gcGmMulti) window._gcGmMulti = false;
      if (!window._gcGmSub) window._gcGmSub = 'inner'; // 'inner' | 'outer'
      const PEN_COLS = ['#077568', '#e11d48', '#2563eb', '#d97706', '#7c3aed', '#059669'];

      // Compact 2-Sub-Tab Switcher: [⚙ Inner Gear Map] | [▢ Outer Frame Map]
      const subBar = document.createElement('div');
      subBar.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#1c232d;padding:3px;border-radius:6px;border:1px solid #475569;';
      subBar.innerHTML = `
        <button type="button" class="gc-btn sm${window._gcGmSub === 'inner' ? ' pri' : ''}" id="gcgm-sub-in" style="justify-content:center">⚙ Inner Gear Map</button>
        <button type="button" class="gc-btn sm${window._gcGmSub === 'outer' ? ' pri' : ''}" id="gcgm-sub-out" style="justify-content:center">▢ Outer Frame Map</button>
      `;
      subBar.querySelector('#gcgm-sub-in').onclick = () => { window._gcGmSub = 'inner'; renderLab(); };
      subBar.querySelector('#gcgm-sub-out').onclick = () => { window._gcGmSub = 'outer'; renderLab(); };

      const secMap = document.createElement('div'); secMap.className = 'gc-sec';
      secMap.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Gear Pen Mini-Map (${1 + (sp.extraPens ? sp.extraPens.length : 0)} pen${(sp.extraPens && sp.extraPens.length) ? 's' : ''})</span><button type="button" class="gc-btn sm${VT.state.active === 'spiro' ? ' pri' : ''}" id="gcgm-act">${VT.state.active === 'spiro' ? '✓ Spiro ON' : '◎ Start Spiro'}</button></div>`;

      // Inner Gear Shape selector + Next Shape ▶ + Use Stencil bridge
      const activeSt = (window.GeoStencils && window.GeoStencils.getActiveStencil) ? window.GeoStencils.getActiveStencil() : null;
      const stLabel = activeSt ? activeSt.name : 'Stencil';
      const innerRow = document.createElement('div');
      innerRow.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;';
      innerRow.innerHTML = `
        <select id="gcgm-in-shape" class="gc-sel" style="height:24px;font-size:10.5px" title="Choose Inner Rolling Gear Shape">
          ${[['round', 'Inner: Round'], ['cross', 'Inner: Cross (+)'], ['football', 'Inner: Eye / Oval'], ['pick', 'Inner: Tri-Pick'], ['bar', 'Inner: Oblong Bar'], ['custom', 'Inner: Custom / Stencil']].map(([k, l]) => `<option value="${k}"${sp.gearShape === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
        <button type="button" class="gc-btn sm pri" id="gcgm-next-inner" title="Cycle to the next Inner Gear shape">Next Shape ▶</button>
      `;
      const inStRow = document.createElement('div');
      inStRow.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;';
      inStRow.innerHTML = `
        <button type="button" class="gc-btn sm pri" id="gcgm-use-st-in" style="justify-content:center" title="Load active Stencil (${stLabel}) + its custom pen points as the Inner Rolling Gear">✦ Use Stencil (${stLabel})</button>
        <button type="button" class="gc-btn sm" id="gcgm-open-st-in" title="Open Stencils tab to pick or build a custom stencil shape">✎ Stencils</button>
      `;
      secMap.append(innerRow, inStRow);

      // Mode toggle: Single Pen Move vs Multi-Pen Add
      const modeRow = document.createElement('div');
      modeRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr auto;gap:4px;';
      modeRow.innerHTML = `
        <button type="button" class="gc-btn sm${!window._gcGmMulti ? ' pri' : ''}" id="gcgm-m-single" style="justify-content:center" title="Click any hole or drag #1 to move the single active pen">● Single Pen</button>
        <button type="button" class="gc-btn sm${window._gcGmMulti ? ' pri' : ''}" id="gcgm-m-multi" style="justify-content:center" title="Click any hole to add simultaneous multi-pen drawing points">+ Multi-Pen</button>
        <button type="button" class="gc-btn sm" id="gcgm-clr" title="Remove extra simultaneous pens">Clr</button>
      `;
      secMap.appendChild(modeRow);

      // Compute active inner gear contour in normalized -76..76 space
      const gearContourD = () => {
        const pts = [];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          let rf = 1;
          if (sp.gearShape === 'cross') rf = 0.72 + 0.34 * Math.pow(Math.abs(Math.cos(2 * a)), 1.6);
          else if (sp.gearShape === 'football') rf = 0.58 + 0.48 * Math.pow(Math.abs(Math.cos(a)), 1.2);
          else if (sp.gearShape === 'pick') rf = 0.86 + 0.16 * Math.cos(3 * a);
          else if (sp.gearShape === 'bar') rf = 0.52 + 0.54 * Math.pow(Math.abs(Math.cos(a)), 2.2);
          else if (sp.gearShape === 'custom' && sp.gearCustomPath && sp.gearCustomPath._polar) {
            const arr = sp.gearCustomPath._polar;
            rf = arr[Math.floor((i / 72) * arr.length) % arr.length] || 0.85;
          }
          pts.push([Math.cos(a) * 76 * rf, Math.sin(a) * 76 * rf]);
        }
        return pts.map((p, i) => `${i ? 'L' : 'M'}${r2(p[0])} ${r2(p[1])}`).join('') + 'Z';
      };

      // Preset hole snap points (12 spokes x 4 rings + center)
      const holes = [[0, 0]];
      [0.25, 0.50, 0.75, 1.0].forEach((rr) => {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          holes.push([r2(Math.cos(a) * rr), r2(Math.sin(a) * rr)]);
        }
      });

      const padWrap = document.createElement('div');
      padWrap.style.cssText = 'display:flex;justify-content:center;background:#1a2029;border:1px solid #4b5768;border-radius:6px;padding:6px;';
      const mmSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      mmSvg.id = 'gcsp-minimap';
      mmSvg.setAttribute('viewBox', '-105 -105 210 210');
      mmSvg.setAttribute('width', '186');
      mmSvg.setAttribute('height', '186');
      mmSvg.style.cssText = 'cursor:crosshair;background:#cbd5e1;border-radius:7px;border:1.5px solid #475569;touch-action:none;';

      const getAllPens = () => {
        const list = [{ idx: 0, pct: sp.penPct || 50, angOff: sp.penAngleOff || 0, color: sp.penColor || '#077568' }];
        (sp.extraPens || []).forEach((ep, i) => {
          list.push({ idx: i + 1, pct: ep.pct || 50, angOff: ep.angOff || 0, color: ep.color || PEN_COLS[(i + 1) % PEN_COLS.length] });
        });
        return list;
      };

      const drawMiniMap = (dragIdx, snapHit) => {
        let h = '';
        // Subtle background grid
        for (let g = -4; g <= 4; g++) {
          if (g === 0) continue;
          const p = r2(g * 19);
          h += `<line x1="${p}" y1="-105" x2="${p}" y2="105" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="0.6" pointer-events="none"/>`;
          h += `<line x1="-105" y1="${p}" x2="105" y2="${p}" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="0.6" pointer-events="none"/>`;
        }
        h += `<line x1="-105" y1="0" x2="105" y2="0" stroke="#334155" stroke-width="1" stroke-dasharray="4 3" pointer-events="none"/>`;
        h += `<line x1="0" y1="-105" x2="0" y2="105" stroke="#334155" stroke-width="1" stroke-dasharray="4 3" pointer-events="none"/>`;
        h += `<path d="${gearContourD()}" fill="#0d9488" fill-opacity="0.18" stroke="#077568" stroke-width="2.6" pointer-events="none"/>`;
        holes.forEach(([hx, hy]) => {
          h += `<circle cx="${r2(hx * 76)}" cy="${r2(hy * 76)}" r="2.6" fill="#0369a1" fill-opacity="0.55" pointer-events="none"/>`;
        });
        if (snapHit) {
          h += `<circle cx="${r2(snapHit[0] * 76)}" cy="${r2(snapHit[1] * 76)}" r="11" fill="none" stroke="#10b981" stroke-width="2.2" pointer-events="none"/>`;
        }
        getAllPens().forEach((pn) => {
          const rad = (pn.angOff * Math.PI) / 180;
          const rPx = (pn.pct / 100) * 76;
          const px = r2(Math.cos(rad) * rPx), py = r2(Math.sin(rad) * rPx);
          const isD = dragIdx === pn.idx;
          h += `<line x1="0" y1="0" x2="${px}" y2="${py}" stroke="${pn.color}" stroke-opacity="0.55" stroke-width="1.3" stroke-dasharray="3 2" pointer-events="none"/>`;
          h += `<g data-mm-pen="${pn.idx}" style="cursor:grab"><circle cx="${px}" cy="${py}" r="${isD ? 10 : 8.5}" fill="${pn.color}" stroke="${isD ? '#fde047' : '#ffffff'}" stroke-width="${isD ? 2.6 : 2}"/><text x="${px}" y="${py + 3.2}" font-size="9" font-weight="800" fill="#fff" text-anchor="middle" pointer-events="none">${pn.idx + 1}</text></g>`;
        });
        mmSvg.innerHTML = h;
      };
      drawMiniMap(-1, null);

      const mmCoords = (e) => {
        const rect = mmSvg.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 210 - 105;
        const y = ((e.clientY - rect.top) / rect.height) * 210 - 105;
        return [Math.max(-1.3, Math.min(1.3, x / 76)), Math.max(-1.3, Math.min(1.3, y / 76))];
      };
      const snapHole = (nx, ny, free) => {
        if (free) return { nx, ny, hit: null };
        let best = null, bd = 0.11;
        holes.forEach(([hx, hy]) => {
          const d = Math.hypot(hx - nx, hy - ny);
          if (d < bd) { bd = d; best = [hx, hy]; }
        });
        return best ? { nx: best[0], ny: best[1], hit: best } : { nx, ny, hit: null };
      };
      const setPenFromNorm = (penIdx, nx, ny) => {
        const pct = Math.max(5, Math.min(130, Math.round(Math.hypot(nx, ny) * 100)));
        const deg = Math.round((Math.atan2(ny, nx) * 180) / Math.PI);
        if (penIdx === 0) {
          sp.penPct = pct; sp.penAngleOff = deg; sp.trail = [];
        } else if (sp.extraPens && sp.extraPens[penIdx - 1]) {
          sp.extraPens[penIdx - 1].pct = pct;
          sp.extraPens[penIdx - 1].angOff = deg;
          sp.extraPens[penIdx - 1].trail = [];
        }
        ensureSpiro();
      };

      let mmDrag = null;
      mmSvg.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const [nx, ny] = mmCoords(e);
        // Check if grabbing an existing active pen point
        const pens = getAllPens();
        let hitPen = -1;
        for (let i = pens.length - 1; i >= 0; i--) {
          const rad = (pens[i].angOff * Math.PI) / 180;
          const rN = pens[i].pct / 100;
          if (Math.hypot(nx - Math.cos(rad) * rN, ny - Math.sin(rad) * rN) < 0.16) { hitPen = pens[i].idx; break; }
        }
        if (hitPen >= 0) {
          mmDrag = { penIdx: hitPen };
          if (mmSvg.setPointerCapture) mmSvg.setPointerCapture(e.pointerId);
          drawMiniMap(hitPen, null);
        } else {
          const sn = snapHole(nx, ny, e.ctrlKey);
          if (window._gcGmMulti) {
            if (!Array.isArray(sp.extraPens)) sp.extraPens = [];
            const col = PEN_COLS[(sp.extraPens.length + 1) % PEN_COLS.length];
            sp.extraPens.push({ pct: Math.max(5, Math.min(130, Math.round(Math.hypot(sn.nx, sn.ny) * 100))), angOff: Math.round((Math.atan2(sn.ny, sn.nx) * 180) / Math.PI), color: col, trail: [] });
            ensureSpiro();
            renderLab();
          } else {
            setPenFromNorm(0, sn.nx, sn.ny);
            mmDrag = { penIdx: 0 };
            if (mmSvg.setPointerCapture) mmSvg.setPointerCapture(e.pointerId);
            drawMiniMap(0, sn.hit);
          }
        }
      };
      mmSvg.onpointermove = (e) => {
        if (!mmDrag) return;
        const [nx, ny] = mmCoords(e);
        const sn = snapHole(nx, ny, e.ctrlKey);
        setPenFromNorm(mmDrag.penIdx, sn.nx, sn.ny);
        drawMiniMap(mmDrag.penIdx, sn.hit);
      };
      mmSvg.onpointerup = () => {
        if (!mmDrag) return;
        mmDrag = null;
        renderLab();
      };
      mmSvg.oncontextmenu = (e) => {
        e.preventDefault();
        const [nx, ny] = mmCoords(e);
        const pens = getAllPens();
        for (let i = pens.length - 1; i >= 1; i--) {
          const rad = (pens[i].angOff * Math.PI) / 180, rN = pens[i].pct / 100;
          if (Math.hypot(nx - Math.cos(rad) * rN, ny - Math.sin(rad) * rN) < 0.16) {
            sp.extraPens.splice(i - 1, 1);
            ensureSpiro(); renderLab(); return;
          }
        }
      };
      padWrap.appendChild(mmSvg);
      secMap.appendChild(padWrap);

      // Active Pen List with per-pen color picker & readout
      const penList = document.createElement('div');
      penList.id = 'gcgm-pen-list';
      penList.style.cssText = 'display:grid;gap:4px;';
      getAllPens().forEach((pn) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:5px;background:#232a34;border:1px solid #475569;border-radius:5px;padding:3px 6px;font:700 10.5px ui-monospace,Consolas,monospace;';
        row.innerHTML = `<input type="color" value="${pn.color}" style="width:18px;height:16px;border:0;padding:0;background:none;cursor:pointer">`
          + `<span style="flex:1;color:#e2e8f0">#${pn.idx + 1} · ${pn.pct}% @ ${pn.angOff}°</span>`
          + (pn.idx > 0 ? `<button type="button" class="gc-btn sm" style="height:18px;padding:0 5px">✕</button>` : `<span style="color:#7dd3fc;font-size:9.5px">Primary</span>`);
        row.querySelector('input').oninput = (ev) => {
          if (pn.idx === 0) { sp.penColor = ev.target.value; const W = getState(); if (W && W.paint) W.paint.stroke = ev.target.value; }
          else if (sp.extraPens[pn.idx - 1]) sp.extraPens[pn.idx - 1].color = ev.target.value;
          ensureSpiro(); drawMiniMap(-1, null);
        };
        if (pn.idx > 0) {
          row.querySelector('button').onclick = () => { sp.extraPens.splice(pn.idx - 1, 1); ensureSpiro(); renderLab(); };
        }
        penList.appendChild(row);
      });
      secMap.appendChild(penList);

      secMap.querySelector('#gcgm-act').onclick = () => { VT.setTool(VT.state.active === 'spiro' ? null : 'spiro'); renderLab(); };
      secMap.querySelector('#gcgm-in-shape').onchange = (e) => { sp.gearShape = e.target.value; sp.trail = []; ensureSpiro(); renderLab(); };
      secMap.querySelector('#gcgm-next-inner').onclick = () => {
        const order = ['round', 'cross', 'football', 'pick', 'bar'];
        const cur = order.indexOf(sp.gearShape);
        sp.gearShape = order[(cur + 1) % order.length];
        sp.trail = [];
        ensureSpiro(); renderLab();
        toast(`Inner Gear Shape → ${sp.gearShape.toUpperCase()}`);
      };
      secMap.querySelector('#gcgm-use-st-in').onclick = () => {
        if (window.GeoStencils && window.GeoStencils.useAsRollingGear) {
          window.GeoStencils.useAsRollingGear();
          renderLab();
        }
      };
      secMap.querySelector('#gcgm-open-st-in').onclick = () => openLabTab('stencils');
      secMap.querySelector('#gcgm-m-single').onclick = () => { window._gcGmMulti = false; renderLab(); };
      secMap.querySelector('#gcgm-m-multi').onclick = () => { window._gcGmMulti = true; renderLab(); };
      secMap.querySelector('#gcgm-clr').onclick = () => { sp.extraPens = []; ensureSpiro(); renderLab(); toast('Cleared extra simultaneous pens.'); };

      // 2nd Dedicated Size / Radius Controls right inside Gear Map!
      const secSz = document.createElement('div'); secSz.className = 'gc-sec';
      secSz.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Gear &amp; Track Size (Radius)</span><span id="gcgm-sz-badge" style="font:700 10.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">Gear Ø ${Math.round(sp.gearR * 2)}px</span></div>`;
      const slGearR = mkSlider('Inner Gear Radius (R px)', 12, 360, 2, Math.round(sp.gearR), (v) => {
        sp.gearR = v; sp.trail = [];
        const bd = secSz.querySelector('#gcgm-sz-badge'); if (bd) bd.textContent = `Gear Ø ${Math.round(v * 2)}px`;
        ensureSpiro();
      });
      const slTrackRx = mkSlider('Outer Track Width (Rx px)', 40, 740, 2, Math.round(sp.rx), (v) => {
        sp.rx = v; if (sp.shape === 'round') sp.ry = v; sp.trail = []; ensureSpiro();
      });
      const slTrackRy = mkSlider('Outer Track Height (Ry px)', 40, 740, 2, Math.round(sp.ry), (v) => {
        sp.ry = v; if (sp.shape === 'round') sp.rx = v; sp.trail = []; ensureSpiro();
      });
      const actRow = document.createElement('div'); actRow.className = 'gc-grid2';
      [
        ['✓ Commit Curve', () => { ensureSpiro(); if (VT.commitMappedPaths) VT.commitMappedPaths(); }, true],
        ['▶ Play / Pause', () => { ensureSpiro(); if (sp.animId) { VT.stopSpiroAnim && VT.stopSpiroAnim(); } else { VT.rollSpiroCycle && VT.rollSpiroCycle(sp.mapTurns || 2); } }, false],
      ].forEach(([lbl, fn, pri]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm' + (pri ? ' pri' : '');
        b.style.justifyContent = 'center'; b.textContent = lbl; b.onclick = fn; actRow.appendChild(b);
      });
      secSz.append(slGearR.w, slTrackRx.w, slTrackRy.w, actRow);

      // ---- External Frame Placement Mini-Map (shows live canvas artwork underneath + interactive draggable/resizable Outer Frame!) ----
      const secFrame = document.createElement('div'); secFrame.className = 'gc-sec';
      secFrame.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>External Frame Map (Over Artwork)</span><span id="gcgm-fr-badge" style="font:700 10px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 5px;border-radius:4px">${Math.round(sp.rx * 2)}×${Math.round(sp.ry * 2)}</span></div>`;

      const frSelRow = document.createElement('div');
      frSelRow.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;';
      const FRAME_ORDER = ['round', 'square', 'triangle', 'oval', 'hex', 'oct', 'star5', 'rack'];
      frSelRow.innerHTML = `
        <select id="gcgm-fr-shape" class="gc-sel" style="height:24px;font-size:10.5px" title="Choose External Spirograph Frame Shape">
          ${[['round', 'Frame: Round'], ['square', 'Frame: Square'], ['triangle', 'Frame: Triangle'], ['oval', 'Frame: Oval'], ['hex', 'Frame: Hexagon'], ['oct', 'Frame: Octagon'], ['star5', 'Frame: 5-Pt Star'], ['rack', 'Frame: Straight Rack'], ['custom', 'Frame: Selected Shape']].map(([k, l]) => `<option value="${k}"${sp.shape === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
        <button type="button" class="gc-btn sm pri" id="gcgm-next-frame" title="Cycle to the next External Frame shape">Next Frame ▶</button>
      `;
      secFrame.appendChild(frSelRow);

      const outStRow = document.createElement('div');
      outStRow.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;';
      outStRow.innerHTML = `
        <button type="button" class="gc-btn sm pri" id="gcgm-use-st-out" style="justify-content:center" title="Load active Stencil (${stLabel}) as the Outer Spirograph Frame over your artwork">✦ Use Stencil (${stLabel}) as Frame</button>
        <button type="button" class="gc-btn sm" id="gcgm-open-st-out" title="Open Stencils tab to pick or build a custom stencil shape">✎ Stencils</button>
      `;
      secFrame.appendChild(outStRow);

      const frQuickRow = document.createElement('div');
      frQuickRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;';
      frQuickRow.innerHTML = `
        <button type="button" class="gc-btn sm" id="gcgm-fit-art" style="justify-content:center" title="Fit &amp; center Frame smoothly around all artwork on canvas">⛶ Fit Over Art</button>
        <button type="button" class="gc-btn sm" id="gcgm-ctr-art" style="justify-content:center" title="Center Frame over selected artwork or canvas center">⊕ Center</button>
        <select id="gcgm-fr-side" class="gc-sel" style="height:22px;font-size:10px" title="Teeth / Roll Path">
          ${[['inside', 'Inside'], ['center', 'Center'], ['outside', 'Outside'], ['both', 'Both']].map(([k, l]) => `<option value="${k}"${sp.side === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      `;
      secFrame.appendChild(frQuickRow);

      const fmWrap = document.createElement('div');
      fmWrap.style.cssText = 'display:flex;justify-content:center;background:#1a2029;border:1px solid #4b5768;border-radius:6px;padding:6px;';
      const fmSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      fmSvg.id = 'gcsp-framemap';
      fmSvg.setAttribute('width', '196');
      fmSvg.setAttribute('height', '196');
      fmSvg.style.cssText = 'cursor:move;background:#ffffff;border-radius:7px;border:1.5px solid #475569;touch-action:none;';

      const frameShapeD = () => {
        const cx = sp.cx, cy = sp.cy, rx = sp.rx, ry = sp.ry, rot = ((sp.outerRot || 0) * Math.PI) / 180;
        const rotPt = (px, py) => {
          const dx = px - cx, dy = py - cy;
          return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)];
        };
        const poly = (pts) => pts.map((p, i) => { const q = rotPt(p[0], p[1]); return `${i ? 'L' : 'M'}${r2(q[0])} ${r2(q[1])}`; }).join('') + 'Z';
        if (sp.shape === 'square') return poly([[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]]);
        if (sp.shape === 'rack') return poly([[cx - rx, cy - 22], [cx + rx, cy - 22], [cx + rx, cy + 22], [cx - rx, cy + 22]]);
        if (sp.shape === 'triangle') {
          const pts = []; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return poly(pts);
        }
        if (sp.shape === 'hex' || sp.shape === 'oct') {
          const n = sp.shape === 'hex' ? 6 : 8, pts = [];
          for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / n; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
          return poly(pts);
        }
        if (sp.shape === 'star5') {
          const pts = [];
          for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, f = i % 2 === 0 ? 1 : 0.45; pts.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]); }
          return poly(pts);
        }
        // Round / Oval / Custom fallback ellipse
        const pts = [];
        for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
        return poly(pts);
      };

      const drawFrameMap = () => {
        const W = getState();
        const vb = W ? W.VB : [0, 0, 800, 800];
        const pad = Math.max(vb[2], vb[3]) * 0.12;
        const vx = vb[0] - pad, vy = vb[1] - pad, vw = vb[2] + pad * 2, vh = vb[3] + pad * 2;
        fmSvg.setAttribute('viewBox', `${r2(vx)} ${r2(vy)} ${r2(vw)} ${r2(vh)}`);
        const u = vw / 196;
        const artSvg = (W && window.ABD_vector) ? window.ABD_vector.docSvg(W.doc) : '';
        // Compute gear rough preview position inside/on/outside frame right edge
        const gShift = sp.side === 'center' ? 0 : (sp.side === 'outside' ? sp.gearR : -sp.gearR);
        const gx = sp.cx + sp.rx + gShift, gy = sp.cy;
        fmSvg.innerHTML =
          // Artboard page outline
          `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#f8fafc" stroke="#94a3b8" stroke-width="${1.4 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`
          // Live general artwork underneath!
          + `<g opacity="0.82" pointer-events="none">${artSvg}</g>`
          // Larger External Spirograph Frame overlay fitting over/around the artwork
          + `<path d="${frameShapeD()}" fill="#0d9488" fill-opacity="0.12" stroke="#0284c7" stroke-width="${2.6 * u}" stroke-dasharray="${6 * u} ${3 * u}" pointer-events="none"/>`
          // Inner gear indicator relative to frame
          + `<circle cx="${r2(gx)}" cy="${r2(gy)}" r="${r2(sp.gearR)}" fill="#f59e0b" fill-opacity="0.16" stroke="#d97706" stroke-width="${1.8 * u}" pointer-events="none"/>`
          // Draggable Center Handle (move frame over artwork)
          + `<circle data-fm="move" cx="${r2(sp.cx)}" cy="${r2(sp.cy)}" r="${7 * u}" fill="#f59e0b" stroke="#0f172a" stroke-width="${1.8 * u}" style="cursor:move"/>`
          // Draggable East (Width) & South (Height) Resize Handles
          + `<rect data-fm="rx" x="${r2(sp.cx + sp.rx - 5.5 * u)}" y="${r2(sp.cy - 5.5 * u)}" width="${r2(11 * u)}" height="${r2(11 * u)}" rx="${2 * u}" fill="#0284c7" stroke="#ffffff" stroke-width="${1.6 * u}" style="cursor:ew-resize"/>`
          + `<rect data-fm="ry" x="${r2(sp.cx - 5.5 * u)}" y="${r2(sp.cy + sp.ry - 5.5 * u)}" width="${r2(11 * u)}" height="${r2(11 * u)}" rx="${2 * u}" fill="#0284c7" stroke="#ffffff" stroke-width="${1.6 * u}" style="cursor:ns-resize"/>`;
        const bEl = secFrame.querySelector('#gcgm-fr-badge');
        if (bEl) bEl.textContent = `${Math.round(sp.rx * 2)}×${Math.round(sp.ry * 2)} @ (${Math.round(sp.cx)},${Math.round(sp.cy)})`;
      };
      drawFrameMap();

      const fmArtPt = (e) => {
        const rect = fmSvg.getBoundingClientRect();
        const vb = fmSvg.viewBox.baseVal;
        if (!rect.width || !rect.height) return [sp.cx, sp.cy];
        return [vb.x + ((e.clientX - rect.left) / rect.width) * vb.width, vb.y + ((e.clientY - rect.top) / rect.height) * vb.height];
      };
      let fmDrag = null;
      fmSvg.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const [ax, ay] = fmArtPt(e);
        const vb = fmSvg.viewBox.baseVal;
        const tol = (vb.width / 196) * 14;
        if (Math.hypot(ax - (sp.cx + sp.rx), ay - sp.cy) <= tol) fmDrag = { kind: 'rx' };
        else if (Math.hypot(ax - sp.cx, ay - (sp.cy + sp.ry)) <= tol) fmDrag = { kind: 'ry' };
        else fmDrag = { kind: 'move', ox: ax - sp.cx, oy: ay - sp.cy };
        if (fmSvg.setPointerCapture) fmSvg.setPointerCapture(e.pointerId);
      };
      fmSvg.onpointermove = (e) => {
        if (!fmDrag) return;
        const [ax, ay] = fmArtPt(e);
        if (fmDrag.kind === 'rx') {
          const prevRx = Math.max(1, sp.rx), nextRx = Math.max(40, Math.min(480, Math.round(Math.abs(ax - sp.cx))));
          const ratio = sp.ry / prevRx;
          sp.rx = nextRx;
          if (sp.shape === 'round' || e.ctrlKey || e.shiftKey || lockRatio) sp.ry = Math.max(40, Math.min(480, Math.round(nextRx * (sp.shape === 'round' ? 1 : ratio))));
        } else if (fmDrag.kind === 'ry') {
          const prevRy = Math.max(1, sp.ry), nextRy = Math.max(40, Math.min(480, Math.round(Math.abs(ay - sp.cy))));
          const ratio = sp.rx / prevRy;
          sp.ry = nextRy;
          if (sp.shape === 'round' || e.ctrlKey || e.shiftKey || lockRatio) sp.rx = Math.max(40, Math.min(480, Math.round(nextRy * (sp.shape === 'round' ? 1 : ratio))));
        } else {
          sp.cx = Math.round(ax - fmDrag.ox);
          sp.cy = Math.round(ay - fmDrag.oy);
        }
        sp.trail = [];
        ensureSpiro();
        drawFrameMap();
      };
      fmSvg.onpointerup = () => {
        if (!fmDrag) return;
        fmDrag = null;
        renderLab();
      };
      fmWrap.appendChild(fmSvg);
      secFrame.appendChild(fmWrap);

      secFrame.querySelector('#gcgm-fr-shape').onchange = (e) => { sp.shape = e.target.value; sp.trail = []; ensureSpiro(); renderLab(); };
      secFrame.querySelector('#gcgm-next-frame').onclick = () => {
        const cur = FRAME_ORDER.indexOf(sp.shape);
        sp.shape = FRAME_ORDER[(cur + 1) % FRAME_ORDER.length];
        sp.trail = [];
        ensureSpiro(); renderLab();
        toast(`External Frame Shape → ${sp.shape.toUpperCase()}`);
      };
      secFrame.querySelector('#gcgm-use-st-out').onclick = () => {
        if (window.GeoStencils && window.GeoStencils.useAsSpiralTrack) {
          window.GeoStencils.useAsSpiralTrack();
          renderLab();
        }
      };
      secFrame.querySelector('#gcgm-open-st-out').onclick = () => openLabTab('stencils');
      secFrame.querySelector('#gcgm-fr-side').onchange = (e) => { sp.side = e.target.value; sp.trail = []; ensureSpiro(); drawFrameMap(); };
      secFrame.querySelector('#gcgm-fit-art').onclick = () => {
        const W = getState();
        const items = (W && W.sel && W.sel.size) ? [...W.sel] : ((W && W.doc && W.doc.items) || []);
        const b = (W && items.length) ? W.api.bbOf(items) : null;
        if (!b) return toast('No artwork on canvas to fit around.');
        sp.cx = Math.round(b.x + b.w / 2);
        sp.cy = Math.round(b.y + b.h / 2);
        sp.rx = Math.max(50, Math.round(b.w / 2 + 28));
        sp.ry = Math.max(50, Math.round(b.h / 2 + 28));
        if (sp.shape === 'round') sp.rx = sp.ry = Math.max(sp.rx, sp.ry);
        sp.trail = [];
        ensureSpiro(); renderLab();
        toast(`Fitted ${sp.shape.toUpperCase()} Frame (${sp.rx * 2}×${sp.ry * 2}px) around artwork!`);
      };
      secFrame.querySelector('#gcgm-ctr-art').onclick = () => {
        const W = getState();
        const items = (W && W.sel && W.sel.size) ? [...W.sel] : ((W && W.doc && W.doc.items) || []);
        const b = (W && items.length) ? W.api.bbOf(items) : null;
        const vb = W ? W.VB : [0, 0, 800, 800];
        sp.cx = Math.round(b ? (b.x + b.w / 2) : (vb[0] + vb[2] / 2));
        sp.cy = Math.round(b ? (b.y + b.h / 2) : (vb[1] + vb[3] / 2));
        sp.trail = [];
        ensureSpiro(); renderLab();
        toast(`Centered Frame at (${sp.cx}, ${sp.cy}).`);
      };

      // Outer-vs-Inner Size, Shape & Ratio Relationship Info Card
      const outerW = Math.round(sp.rx * 2), outerH = Math.round(sp.ry * 2);
      const innerD = Math.round(sp.gearR * 2);
      const avgOuter = (outerW + outerH) / 2;
      const ratio = innerD > 0 ? r2(avgOuter / innerD) : 0;
      const clearance = Math.round(Math.min(sp.rx, sp.ry) - sp.gearR);
      const relCard = document.createElement('div');
      relCard.id = 'gcgm-rel-card';
      relCard.style.cssText = 'font:700 10.5px/1.5 ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border:1.5px solid #475569;border-radius:6px;padding:6px 8px;display:grid;gap:2px;';
      relCard.innerHTML = `
        <div>Outer: <strong>${String(sp.shape).toUpperCase()}</strong> · ${outerW}×${outerH}px @ (${Math.round(sp.cx)},${Math.round(sp.cy)}) · ${Math.round(sp.outerRot || 0)}°</div>
        <div>Inner: <strong>${String(sp.gearShape).toUpperCase()}</strong> · Ø ${innerD}px (R=${Math.round(sp.gearR)}px) · Side: ${sp.side}</div>
        <div>Ratio (Outer:Inner): <strong>${ratio} : 1</strong> · Margin: <strong>${clearance >= 0 ? '+' : ''}${clearance}px</strong></div>
      `;
      secFrame.appendChild(relCard);

      if (window._gcGmSub === 'outer') {
        body.append(subBar, secFrame, secSz);
      } else {
        body.append(subBar, secMap, secSz);
      }
      return;
    }

    if (activeTab === 'cut') {
      const GC = window.GeoCut;
      // 1. Interactive Trim & Intersection Split
      const secT = document.createElement('div'); secT.className = 'gc-sec';
      secT.innerHTML = '<div class="gc-sec-t">Intersection Cut &amp; Arch Isolation</div>';
      const rT = document.createElement('div'); rT.className = 'gc-grid2';
      const bTrim = document.createElement('button'); bTrim.type = 'button'; bTrim.className = 'gc-btn pri'; bTrim.style.justifyContent = 'center'; bTrim.textContent = '✂ Interactive Trim';
      bTrim.onclick = () => GC && GC.setTrimMode();
      const bSplit = document.createElement('button'); bSplit.type = 'button'; bSplit.className = 'gc-btn'; bSplit.style.justifyContent = 'center'; bSplit.textContent = 'Split Intersections';
      bSplit.onclick = () => GC && GC.splitSelectedAtIntersections();
      rT.append(bTrim, bSplit);
      const hintT = document.createElement('div'); hintT.style.cssText = 'font-size:10.5px;color:#94a3b8;line-height:1.35';
      hintT.textContent = 'In Trim mode: Click any segment between intersections to snip it, or Shift+Click to keep ONLY that single arch.';
      secT.append(rT, hintT);

      // 2. Exact Pixel Trim (Start px -> End px)
      const secPx = document.createElement('div'); secPx.className = 'gc-sec';
      const curLen = (GC && GC.getSelectedPathLength()) || 400;
      secPx.innerHTML = `<div class="gc-sec-t">Exact Pixel Arch Trim (Len: ${curLen} px)</div>`;
      let trimStart = 0, trimEnd = Math.max(10, Math.round(curLen * 0.45));
      const slS = mkSlider('Start Trim (px)', 0, Math.max(20, Math.round(curLen)), 1, trimStart, (v) => { trimStart = v; });
      const slE = mkSlider('End Trim (px)', 1, Math.max(20, Math.round(curLen)), 1, trimEnd, (v) => { trimEnd = v; });
      const rPx = document.createElement('div'); rPx.className = 'gc-grid2';
      const bKeep = document.createElement('button'); bKeep.type = 'button'; bKeep.className = 'gc-btn pri'; bKeep.style.justifyContent = 'center'; bKeep.textContent = 'Trim In Place';
      bKeep.onclick = () => GC && GC.exactPixelTrim(trimStart, trimEnd, false);
      const bExt = document.createElement('button'); bExt.type = 'button'; bExt.className = 'gc-btn'; bExt.style.justifyContent = 'center'; bExt.textContent = '+ Extract Arch Copy';
      bExt.onclick = () => GC && GC.exactPixelTrim(trimStart, trimEnd, true);
      rPx.append(bKeep, bExt);
      const bMeas = document.createElement('button'); bMeas.type = 'button'; bMeas.className = 'gc-btn'; bMeas.style.justifyContent = 'center'; bMeas.textContent = '↻ Read Selected Length';
      bMeas.onclick = () => renderLab();
      secPx.append(slS.w, slE.w, rPx, bMeas);

      // 3. Weld Endpoints & Expand Stroke
      const secW = document.createElement('div'); secW.className = 'gc-sec';
      secW.innerHTML = '<div class="gc-sec-t">Weld Segments &amp; Expand Strokes</div>';
      const rW = document.createElement('div'); rW.className = 'gc-grid2';
      const bJoin = document.createElement('button'); bJoin.type = 'button'; bJoin.className = 'gc-btn pri'; bJoin.style.justifyContent = 'center'; bJoin.textContent = '⬡ Weld / Join';
      bJoin.onclick = () => GC && GC.joinSelectedPaths(false);
      const bClose = document.createElement('button'); bClose.type = 'button'; bClose.className = 'gc-btn'; bClose.style.justifyContent = 'center'; bClose.textContent = '⬡ Weld & Close';
      bClose.onclick = () => GC && GC.joinSelectedPaths(true);
      rW.append(bJoin, bClose);
      let expW = 8;
      const slExp = mkSlider('Expand Stroke Width (px)', 2, 40, 1, expW, (v) => { expW = v; });
      const bExp = document.createElement('button'); bExp.type = 'button'; bExp.className = 'gc-btn'; bExp.style.justifyContent = 'center'; bExp.textContent = '▢ Expand Stroke → Vector Outline';
      bExp.onclick = () => GC && GC.expandSelectedStroke(expW);
      secW.append(rW, slExp.w, bExp);

      // 4. Quick Arch Flip & Copy-Rotate
      const secF = document.createElement('div'); secF.className = 'gc-sec';
      secF.innerHTML = '<div class="gc-sec-t">Flip, Copy &amp; Re-Angle Kept Arch</div>';
      const rF1 = document.createElement('div'); rF1.className = 'gc-grid2';
      [['fliph', 'Flip H'], ['flipv', 'Flip V'], ['copyfliph', 'Copy + Flip H'], ['copyflipv', 'Copy + Flip V']].forEach(([m, l]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn'; b.style.justifyContent = 'center'; b.textContent = l;
        b.onclick = () => GC && GC.quickTransform(m);
        rF1.appendChild(b);
      });
      let rotDeg = 45;
      const slRot = mkSlider('Copy + Rotate Angle (°)', -180, 180, 5, rotDeg, (v) => { rotDeg = v; });
      const rF2 = document.createElement('div'); rF2.className = 'gc-grid3';
      [15, 30, 45, 60, 90].forEach((ang) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn'; b.style.justifyContent = 'center'; b.textContent = `+${ang}°`;
        b.onclick = () => GC && GC.quickTransform('copyrot', ang);
        rF2.appendChild(b);
      });
      const bRotGo = document.createElement('button'); bRotGo.type = 'button'; bRotGo.className = 'gc-btn pri'; bRotGo.style.justifyContent = 'center'; bRotGo.textContent = 'Copy + Rot';
      bRotGo.onclick = () => GC && GC.quickTransform('copyrot', rotDeg);
      rF2.appendChild(bRotGo);
      secF.append(rF1, slRot.w, rF2);

      body.append(secT, secPx, secW, secF);
      return;
    }

    if (activeTab === 'sym') {
      // 1. Radial Kaleidoscope
      const secR = document.createElement('div'); secR.className = 'gc-sec';
      secR.innerHTML = '<div class="gc-sec-t">Radial Kaleidoscope Array</div>';
      let rCopies = 8, rOrbit = 0, rTwist = 0, rScale = 0, rMirror = false;
      secR.append(
        mkSlider('Copies (N)', 2, 36, 1, rCopies, (v) => { rCopies = v; }).w,
        mkSlider('Orbit Radius (0 = in place)', 0, 260, 5, rOrbit, (v) => { rOrbit = v; }).w,
        mkSlider('Progressive Twist (°)', -30, 30, 1, rTwist, (v) => { rTwist = v; }).w,
        mkSlider('Progressive Scale (%)', -12, 12, 1, rScale, (v) => { rScale = v; }).w
      );
      const mLbl = document.createElement('label'); mLbl.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer';
      const mChk = document.createElement('input'); mChk.type = 'checkbox'; mChk.onchange = () => { rMirror = mChk.checked; };
      mLbl.append(mChk, document.createTextNode('Mirror alternate copies'));
      const bRad = document.createElement('button'); bRad.type = 'button'; bRad.className = 'gc-btn pri'; bRad.style.justifyContent = 'center'; bRad.textContent = 'Apply Radial Array';
      bRad.onclick = () => applyRadialArray(rCopies, rOrbit, rMirror, rTwist, rScale);
      secR.append(mLbl, bRad);

      // 2. Concentric Echo
      const secE = document.createElement('div'); secE.className = 'gc-sec';
      secE.innerHTML = '<div class="gc-sec-t">Concentric Echo / Spiral Ripple</div>';
      let eCnt = 5, eSc = 82, eTw = 8;
      secE.append(
        mkSlider('Echo Copies', 1, 16, 1, eCnt, (v) => { eCnt = v; }).w,
        mkSlider('Scale Per Step (%)', 55, 125, 1, eSc, (v) => { eSc = v; }).w,
        mkSlider('Twist Per Step (°)', -45, 45, 1, eTw, (v) => { eTw = v; }).w
      );
      const bEcho = document.createElement('button'); bEcho.type = 'button'; bEcho.className = 'gc-btn pri'; bEcho.style.justifyContent = 'center'; bEcho.textContent = 'Apply Concentric Echo';
      bEcho.onclick = () => applyConcentricEcho(eCnt, eSc, eTw);
      secE.append(bEcho);

      // 3. Grid / Hex Tessellation
      const secG = document.createElement('div'); secG.className = 'gc-sec';
      secG.innerHTML = '<div class="gc-sec-t">Grid / Hex Tessellation</div>';
      let gCols = 4, gRows = 3, gDx = 120, gDy = 120, gRot = 0, gHex = true;
      secG.append(
        mkSlider('Columns', 1, 10, 1, gCols, (v) => { gCols = v; }).w,
        mkSlider('Rows', 1, 10, 1, gRows, (v) => { gRows = v; }).w,
        mkSlider('Spacing X / Y', 30, 260, 5, gDx, (v) => { gDx = v; gDy = v; }).w,
        mkSlider('Step Rotation (°)', -45, 45, 5, gRot, (v) => { gRot = v; }).w
      );
      const hLbl = document.createElement('label'); hLbl.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:11px;cursor:pointer';
      const hChk = document.createElement('input'); hChk.type = 'checkbox'; hChk.checked = true; hChk.onchange = () => { gHex = hChk.checked; };
      hLbl.append(hChk, document.createTextNode('Hex / Brick row stagger'));
      const bGrd = document.createElement('button'); bGrd.type = 'button'; bGrd.className = 'gc-btn'; bGrd.style.justifyContent = 'center'; bGrd.textContent = 'Apply Tessellation Grid';
      bGrd.onclick = () => applyGridArray(gCols, gRows, gDx, gDy, gHex, gRot);
      secG.append(hLbl, bGrd);

      // 4. Quick Mirror
      const secM = document.createElement('div'); secM.className = 'gc-sec';
      secM.innerHTML = '<div class="gc-sec-t">Canvas Symmetry Mirror</div>';
      const mRow = document.createElement('div'); mRow.className = 'gc-grid3';
      [['h', 'Mirror H'], ['v', 'Mirror V'], ['quad', '4-Way']].forEach(([k, l]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn'; b.style.justifyContent = 'center'; b.textContent = l;
        b.onclick = () => applyMirror(k); mRow.appendChild(b);
      });
      secM.appendChild(mRow);

      body.append(secR, secE, secG, secM);
      return;
    }

    if (activeTab === 'layers') {
      if (!window._gcLayersSub) window._gcLayersSub = 'vector'; // 'vector' | 'filters'
      const subRow = document.createElement('div');
      subRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#1c232d;padding:3px;border-radius:6px;border:1px solid #475569;';
      const fltAct = window.GeoFilters && window.GeoFilters.isActive();
      subRow.innerHTML = `<button type="button" class="gc-btn sm${window._gcLayersSub === 'vector' ? ' pri' : ''}" id="gcl-sub-vec" style="justify-content:center">📚 Vector Layers</button>`
        + `<button type="button" class="gc-btn sm${window._gcLayersSub === 'filters' ? ' pri' : ''}" id="gcl-sub-flt" style="justify-content:center">✦ Filter Layers${fltAct ? ' ●' : ''}</button>`;
      subRow.querySelector('#gcl-sub-vec').onclick = () => { window._gcLayersSub = 'vector'; renderLab(); };
      subRow.querySelector('#gcl-sub-flt').onclick = () => { window._gcLayersSub = 'filters'; renderLab(); };
      body.appendChild(subRow);
      if (window._gcLayersSub === 'filters') {
        if (window.GeoFilters && window.GeoFilters.renderPanel) window.GeoFilters.renderPanel(body);
        else body.innerHTML += '<div class="gc-sec">Filter Layers module unavailable.</div>';
        return;
      }

      const W = getState();
      const VP = window.GeoVectorPro;
      const items = (W && W.doc && W.doc.items) || [];
      const secA = document.createElement('div'); secA.className = 'gc-sec';
      const hiddenCnt = items.filter((it) => it.hide).length;
      const lockedCnt = items.filter((it) => it.lock).length;
      const isFlat = !!(W && W.doc && W.doc.flattened && items.length <= 1);
      secA.innerHTML = `<div class="gc-sec-t">Master Shape &amp; Layer Actions</div>`
        + `<div style="font:600 10.5px ui-monospace,Consolas,monospace;padding:4px 7px;border-radius:5px;border:1px solid ${isFlat ? '#f59e0b' : '#10b981'};background:${isFlat ? '#3b2f1d' : '#1b3532'};color:${isFlat ? '#fbbf24' : '#6ee7b7'}">${isFlat ? '⚠ Flattened Layer (Ctrl+Z to restore)' : `✓ Unflattened · 100% Retained (${items.length} layers${hiddenCnt ? ` · ${hiddenCnt} hidden` : ''}${lockedCnt ? ` · ${lockedCnt} locked` : ''})`}</div>`;
      const aGrid = document.createElement('div'); aGrid.className = 'gc-grid2';
      [
        ['★ Set Master', () => VP && VP.setMasterShape(), true],
        ['⚓ Anchor to Master', () => VP && VP.anchorSelectedToMaster(), false],
        ['⬇ Merge to Below', () => VP && VP.mergeSelectedBelow(), true],
        ['⊕ XOR → New Layer', () => VP && VP.booleanToNewLayer('xor-fill', true), true],
        ['Split Components', () => VP && VP.separateSubpathsAndUngroup(), false],
        ['Release Anchor', () => VP && VP.releaseFromMaster(), false],
      ].forEach(([txt, fn, pri]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn' + (pri ? ' pri' : '');
        b.style.justifyContent = 'center'; b.textContent = txt; b.onclick = fn; aGrid.appendChild(b);
      });
      const flatBtn = document.createElement('button'); flatBtn.type = 'button'; flatBtn.className = 'gc-btn';
      flatBtn.id = 'gc-flatten-layers';
      flatBtn.style.cssText = 'justify-content:center;border-color:#f59e0b;color:#fde68a;background:#3a2f1e;';
      flatBtn.textContent = '⊞ Flatten All Layers (Intentional)…';
      flatBtn.title = 'Intentionally flatten all visible layers into one merged vector path (Undo-safe via Ctrl+Z)';
      flatBtn.onclick = () => { if (window.GeoExport && window.GeoExport.flattenCanvasLayers()) renderLab(); };
      secA.append(aGrid, flatBtn);

      const secL = document.createElement('div'); secL.className = 'gc-sec';
      secL.innerHTML = `<div class="gc-sec-t">Anchored Layer Tree (${items.length})</div>`;
      const master = items.find((x) => x.isMaster);
      const mkRowItem = (it, idx, isChild) => {
        const row = document.createElement('div');
        const isSel = W && W.sel && W.sel.has(it);
        row.style.cssText = `display:flex;align-items:center;gap:4px;padding:4px 6px;border-radius:5px;border:1px solid ${isSel ? '#22d3ee' : '#3d4859'};background:${isSel ? '#253a46' : '#262e39'};margin-left:${isChild ? '14px' : '0'};cursor:pointer;font-size:11px;`;
        const eye = document.createElement('button'); eye.type = 'button'; eye.className = 'gc-btn sm'; eye.textContent = it.hide ? '○' : '👁';
        eye.title = it.hide ? 'Show layer' : 'Hide layer';
        eye.onclick = (e) => { e.stopPropagation(); it.hide = !it.hide; W.api.draw(); renderLab(); };
        const lck = document.createElement('button'); lck.type = 'button'; lck.className = 'gc-btn sm'; lck.textContent = it.lock ? '🔒' : '🔓';
        lck.title = it.lock ? 'Unlock layer' : 'Lock layer';
        lck.onclick = (e) => { e.stopPropagation(); it.lock = !it.lock; W.api.draw(); renderLab(); };
        const lbl = document.createElement('span');
        lbl.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        lbl.textContent = (it.isMaster ? '★ ' : isChild ? '↳ ' : '') + (it.name || `Shape ${idx + 1}`);
        row.onclick = (e) => {
          if (e.shiftKey) { if (W.sel.has(it)) W.sel.delete(it); else W.sel.add(it); W.api.draw(); }
          else W.api.pick([it]);
          renderLab();
        };
        row.append(eye, lck, lbl);
        return row;
      };
      if (master) {
        secL.appendChild(mkRowItem(master, items.indexOf(master), false));
        items.forEach((it, idx) => { if (it.masterId && it.masterId === master._uid) secL.appendChild(mkRowItem(it, idx, true)); });
      }
      items.slice().reverse().forEach((it) => {
        if (it === master || (master && it.masterId === master._uid)) return;
        secL.appendChild(mkRowItem(it, items.indexOf(it), false));
      });
      body.append(secA, secL);
      return;
    }

    if (activeTab === 'recipes') {
      const GR = window.GeoRecipe;
      const list = (GR && GR.listBook()) || [];
      const secH = document.createElement('div'); secH.className = 'gc-sec';
      secH.innerHTML = `<div class="gc-sec-t">SHA-256 Math Recipe Book (${list.length})</div>`;
      const hint = document.createElement('div'); hint.style.cssText = 'font-size:10.5px;color:#b0bccb;line-height:1.35';
      hint.textContent = 'Every generated shape & wave is hashed by its exact math recipe. Reload parameters or Mutate ±15% to explore variations.';
      secH.appendChild(hint);

      const secList = document.createElement('div'); secList.className = 'gc-sec';
      if (!list.length) {
        const emp = document.createElement('div'); emp.style.cssText = 'font-size:11px;color:#94a3b8;text-align:center;padding:12px 4px;';
        emp.textContent = 'Generate any shape or wave to record its SHA-256 math recipe here.';
        secList.appendChild(emp);
      } else {
        list.slice(0, 24).forEach((rec) => {
          const card = document.createElement('div');
          card.style.cssText = 'padding:6px 7px;background:#262e39;border:1px solid #455162;border-radius:6px;display:grid;gap:4px;font-size:10.5px;';
          card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><strong style="color:#93c5fd">${rec.kind}</strong><span style="font-family:ui-monospace,Consolas,monospace;color:#c4b5fd">#${rec.shortRid || String(rec.rid || '').slice(0, 12)}</span></div>`
            + `<div style="font-family:ui-monospace,Consolas,monospace;color:#cbd5e1;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${rec.formula || ''}">${rec.formula || ''}</div>`;
          const btns = document.createElement('div'); btns.className = 'gc-grid2';
          const canLoad = !!GENERATORS[rec.kind];
          if (canLoad) {
            const bLoad = document.createElement('button'); bLoad.type = 'button'; bLoad.className = 'gc-btn sm pri'; bLoad.style.justifyContent = 'center'; bLoad.textContent = '↺ Reload';
            bLoad.onclick = () => {
              activeGen = rec.kind;
              Object.assign(genVals[rec.kind], rec.params || {});
              activeTab = 'gen';
              document.querySelectorAll('.gc-tab').forEach((x) => x.classList.toggle('on', x.dataset.tab === 'gen'));
              renderLab();
              toast(`Reloaded Recipe #${rec.shortRid}!`);
            };
            const bMut = document.createElement('button'); bMut.type = 'button'; bMut.className = 'gc-btn sm'; bMut.style.justifyContent = 'center'; bMut.textContent = '🎲 Mutate ±15%';
            bMut.onclick = () => {
              const g = GENERATORS[rec.kind];
              const p = clone(rec.params || genVals[rec.kind]);
              g.params.forEach(([pk, , mn, mx, st]) => {
                if (typeof p[pk] === 'number') {
                  const span = (mx - mn) * 0.15;
                  const nv = Math.max(mn, Math.min(mx, p[pk] + (Math.random() * 2 - 1) * span));
                  p[pk] = +(Math.round(nv / st) * st).toFixed(2);
                }
              });
              const W = getState(), VB = W ? W.VB : [0, 0, 800, 800];
              insertPathDefs(g.build(p, VB[0] + VB[2] / 2, VB[1] + VB[3] / 2), g.name + ' Var', { kind: rec.kind, formula: g.formula || rec.kind, params: p });
              renderLab();
            };
            btns.append(bLoad, bMut);
          } else {
            const bCp = document.createElement('button'); bCp.type = 'button'; bCp.className = 'gc-btn sm'; bCp.style.justifyContent = 'center'; bCp.textContent = '📋 Copy JSON';
            bCp.onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(rec, null, 2)).catch(() => {}); toast(`Copied Recipe #${rec.shortRid}`); };
            btns.append(bCp);
          }
          card.appendChild(btns);
          secList.appendChild(card);
        });
      }
      body.append(secH, secList);
      return;
    }

    // Tab 3: Morph & Mutate
    if (!window._gcPathBlend) {
      window._gcPathBlend = { startKind: 'hexagon', endKind: 'star5', startItem: null, endItem: null, startLabel: 'Hexagon', endLabel: '5-Pt Star', steps: 14, rStart: 84, rEnd: 26, twistDeg: 90, followTan: true, colA: '#077568', colB: '#7c3aed' };
    }
    const pb = window._gcPathBlend;
    const SHAPE_OPTS = [['circle', 'Circle'], ['hexagon', 'Hexagon'], ['square', 'Square'], ['triangle', 'Triangle'], ['star5', '5-Pt Star'], ['diamond', 'Diamond'], ['teardrop', 'Teardrop']];
    const secPB = document.createElement('div'); secPB.className = 'gc-sec';
    secPB.innerHTML = `<div class="gc-sec-t">Start → End Shape Blend Along Path</div>`
      + `<div style="font-size:10px;color:#9fb0c6;line-height:1.3">Select any Spine Path (or 3 objects: Start + End + Spine) to morph Start Shape A into End Shape B along it!</div>`
      + `<div class="gc-grid2">`
      + `<label class="gc-field">Start Shape A<select id="gcpb-a">${SHAPE_OPTS.map(([k, l]) => `<option value="${k}"${pb.startKind === k ? ' selected' : ''}>${l}</option>`).join('')}${pb.startItem ? `<option value="captured"${pb.startKind === 'captured' ? ' selected' : ''}>★ ${pb.startLabel}</option>` : ''}</select></label>`
      + `<label class="gc-field">End Shape B<select id="gcpb-b">${SHAPE_OPTS.map(([k, l]) => `<option value="${k}"${pb.endKind === k ? ' selected' : ''}>${l}</option>`).join('')}${pb.endItem ? `<option value="captured"${pb.endKind === 'captured' ? ' selected' : ''}>★ ${pb.endLabel}</option>` : ''}</select></label>`
      + `</div>`
      + `<div class="gc-grid2">`
      + `<button type="button" class="gc-btn sm" id="gcpb-cap-a" style="justify-content:center" title="Capture selected canvas shape as Start Shape A">⊕ Pick Start A</button>`
      + `<button type="button" class="gc-btn sm" id="gcpb-cap-b" style="justify-content:center" title="Capture selected canvas shape as End Shape B">⊕ Pick End B</button>`
      + `</div>`
      + `<div class="gc-grid3">`
      + `<label class="gc-field">Steps<input type="number" id="gcpb-steps" min="2" max="64" value="${pb.steps}"></label>`
      + `<label class="gc-field">Start R<input type="number" id="gcpb-ra" min="6" max="360" step="2" value="${pb.rStart}"></label>`
      + `<label class="gc-field">End R<input type="number" id="gcpb-rb" min="6" max="360" step="2" value="${pb.rEnd}"></label>`
      + `</div>`
      + `<div style="display:flex;align-items:center;gap:5px">`
      + `<label class="gc-field" style="flex:1">Twist (°)<input type="number" id="gcpb-tw" min="-720" max="720" step="15" value="${pb.twistDeg}"></label>`
      + `<label class="gc-in-lbl">A:<input type="color" id="gcpb-ca" class="gc-sub-col" value="${pb.colA}"></label>`
      + `<label class="gc-in-lbl">B:<input type="color" id="gcpb-cb" class="gc-sub-col" value="${pb.colB}"></label>`
      + `<button type="button" class="gc-btn sm${pb.followTan ? ' pri' : ''}" id="gcpb-tan" style="align-self:end;height:26px" title="Align each morphed shape along the path tangent">∠ Tan</button>`
      + `</div>`
      + `<button type="button" class="gc-btn pri" id="gcpb-go" style="justify-content:center">✦ Blend A → B Along Path</button>`;
    secPB.querySelector('#gcpb-a').onchange = (e) => { pb.startKind = e.target.value; };
    secPB.querySelector('#gcpb-b').onchange = (e) => { pb.endKind = e.target.value; };
    secPB.querySelector('#gcpb-cap-a').onclick = () => {
      const W = getState(), s = W && [...W.sel].find((x) => x.t === 'path');
      if (!s) return toast('Select a shape on canvas first to capture as Start Shape A.');
      pb.startItem = clone(s); pb.startKind = 'captured'; pb.startLabel = s.name || 'Custom A';
      renderLab(); toast(`Captured "${pb.startLabel}" as Start Shape A!`);
    };
    secPB.querySelector('#gcpb-cap-b').onclick = () => {
      const W = getState(), s = W && [...W.sel].find((x) => x.t === 'path');
      if (!s) return toast('Select a shape on canvas first to capture as End Shape B.');
      pb.endItem = clone(s); pb.endKind = 'captured'; pb.endLabel = s.name || 'Custom B';
      renderLab(); toast(`Captured "${pb.endLabel}" as End Shape B!`);
    };
    secPB.querySelector('#gcpb-steps').onchange = (e) => { pb.steps = Number(e.target.value) || 14; };
    secPB.querySelector('#gcpb-ra').onchange = (e) => { pb.rStart = Number(e.target.value) || 84; };
    secPB.querySelector('#gcpb-rb').onchange = (e) => { pb.rEnd = Number(e.target.value) || 26; };
    secPB.querySelector('#gcpb-tw').onchange = (e) => { pb.twistDeg = Number(e.target.value) || 0; };
    secPB.querySelector('#gcpb-ca').oninput = (e) => { pb.colA = e.target.value; };
    secPB.querySelector('#gcpb-cb').oninput = (e) => { pb.colB = e.target.value; };
    secPB.querySelector('#gcpb-tan').onclick = () => { pb.followTan = !pb.followTan; renderLab(); };
    secPB.querySelector('#gcpb-go').onclick = () => blendShapesAlongPath(pb);

    const secB = document.createElement('div'); secB.className = 'gc-sec';
    secB.innerHTML = '<div class="gc-sec-t">Shape Morph / Blend (Select 2 Shapes)</div>';
    let mSteps = 6;
    secB.append(mkSlider('Intermediate Morph Steps', 2, 20, 1, mSteps, (v) => { mSteps = v; }).w);
    const bMrph = document.createElement('button'); bMrph.type = 'button'; bMrph.className = 'gc-btn pri'; bMrph.style.justifyContent = 'center'; bMrph.textContent = 'Generate Shape Morph';
    bMrph.onclick = () => morphTwoSelected(mSteps);
    secB.appendChild(bMrph);

    const secMu = document.createElement('div'); secMu.className = 'gc-sec';
    secMu.innerHTML = '<div class="gc-sec-t">Experimental Edge &amp; Vertex Mutators</div>';
    let muAmt = 30, muFreq = 10;
    secMu.append(
      mkSlider('Intensity / Offset (%)', -80, 80, 2, muAmt, (v) => { muAmt = v; }).w,
      mkSlider('Detail / Frequency', 3, 28, 1, muFreq, (v) => { muFreq = v; }).w
    );
    const mBtns = document.createElement('div'); mBtns.className = 'gc-grid2';
    [
      ['pucker', 'Pucker / Bloat'],
      ['wave', 'Wave Edge'],
      ['facet', 'Facet / Zigzag'],
      ['offset', 'Parallel Offset'],
      ['chaos', 'Organic Chaos'],
    ].forEach(([mode, lbl]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn'; b.style.justifyContent = 'center'; b.textContent = lbl;
      b.onclick = () => mutateSelected(mode, muAmt, muFreq);
      mBtns.appendChild(b);
    });
    secMu.appendChild(mBtns);

    const secP = document.createElement('div'); secP.className = 'gc-sec';
    secP.innerHTML = '<div class="gc-sec-t">Boolean Pathfinder (Select 2+ Shapes)</div>';
    const pRow = document.createElement('div'); pRow.className = 'gc-grid2';
    [['unite', 'Unite'], ['subtract', 'Subtract'], ['intersect', 'Intersect'], ['exclude', 'Exclude']].forEach(([op, lbl]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn'; b.style.justifyContent = 'center'; b.textContent = lbl;
      b.onclick = () => { const W = getState(); if (W && W.api.pathfind) W.api.pathfind(op); };
      pRow.appendChild(b);
    });
    secP.appendChild(pRow);

    body.append(secPB, secB, secMu, secP);
  }

  // ------------------------------------------------------------------ File I/O (New, Import SVG, Export SVG/PNG, Save/Load JSON)
  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function fullSvgString() {
    const W = getState();
    if (!W) return '';
    const [x, y, w, h] = W.VB;
    const recipes = (W.doc.items || []).filter((it) => it.recipe).map((it) => ({ name: it.name, rid: it.rid, aid: it.aid, recipe: it.recipe }));
    const metaTag = recipes.length
      ? `<metadata id="geocraft-recipes"><![CDATA[${JSON.stringify({ format: 'geocraft-recipes', v: 1, made: new Date().toISOString(), items: recipes }).replace(/]]>/g, ']]]]><![CDATA[>')}]]></metadata>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${metaTag}${window.ABD_vector.docSvg(W.doc)}</svg>`;
  }

  function startCanvas(w = 1600, h = 1600, initialBody = '') {
    const r0 = Math.round(Math.min(w, h) * 0.1875);
    const starter = initialBody || [
      `<circle cx="${w / 2}" cy="${h / 2}" r="${r0}" fill="none" stroke="#077568" stroke-width="0.05"/>`,
      `<polygon points="${Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 3; return `${r2(w / 2 + Math.cos(a) * r0)},${r2(h / 2 + Math.sin(a) * r0)}`; }).join(' ')}" fill="none" stroke="#1d2330" stroke-width="0.05"/>`,
    ].join('');

    window.ABD_vector.open(
      { name: `Artboard (${w}×${h})`, kind: 'design', art: { vb: [0, 0, w, h], css: '', body: starter } },
      null,
      { standalone: true, topOffset: 174, bottomOffset: 28, hideHead: true, hideStatus: true, extraGuides, snapPoint, getPaperColor: () => paperTone }
    );
    bindLabPreviewAnchorDrag();
    bindDirectPointDrag();
    bindCenterAndBodyMove();
    bindStackedObjectCycle();
    if (window.GeoMathInspector && window.GeoMathInspector.bindEvents) window.GeoMathInspector.bindEvents();
  }

  // Draggable & Left/Right Anchorable floating Shape Lab drawer
  function setLabDock(mode) {
    const lab = $('gc-lab');
    if (!lab) return;
    lab.classList.remove('dock-left', 'dock-right');
    if (mode === 'left') {
      lab.classList.add('dock-left');
      lab.style.left = ''; lab.style.right = ''; lab.style.top = '';
    } else if (mode === 'right') {
      lab.classList.add('dock-right');
      lab.style.left = ''; lab.style.right = ''; lab.style.top = '';
    }
    if ($('gc-lab-dock-l')) $('gc-lab-dock-l').classList.toggle('on', mode === 'left');
    if ($('gc-lab-dock-r')) $('gc-lab-dock-r').classList.toggle('on', mode === 'right');
    try { localStorage.setItem('geocraft_lab_dock', mode); } catch (e) {}
  }
  (function makeDraggable() {
    const lab = $('gc-lab'), hd = $('gc-lab-drag');
    if (!lab || !hd) return;
    try {
      const saved = localStorage.getItem('geocraft_lab_dock');
      if (saved === 'left' || saved === 'right' || saved === 'float') setLabDock(saved);
    } catch (e) {}
    if ($('gc-lab-dock-l')) $('gc-lab-dock-l').onclick = () => { setLabDock('left'); toast('Shape Lab anchored to Left edge.'); };
    if ($('gc-lab-dock-r')) $('gc-lab-dock-r').onclick = () => { setLabDock('right'); toast('Shape Lab anchored to Right edge.'); };
    let dx = 0, dy = 0, dragging = false;
    hd.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const r = lab.getBoundingClientRect();
      setLabDock('float');
      lab.style.left = r.left + 'px'; lab.style.top = r.top + 'px';
      dx = e.clientX - r.left; dy = e.clientY - r.top;
      hd.setPointerCapture(e.pointerId);
    });
    hd.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      lab.style.left = Math.max(4, Math.min(window.innerWidth - 120, e.clientX - dx)) + 'px';
      lab.style.top = Math.max(138, Math.min(window.innerHeight - 60, e.clientY - dy)) + 'px';
    });
    hd.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      const r = lab.getBoundingClientRect();
      if (r.left <= 64) { setLabDock('left'); toast('Snapped Shape Lab to Left edge.'); }
      else if (window.innerWidth - r.right <= 44) { setLabDock('right'); toast('Snapped Shape Lab to Right edge.'); }
    });
  })();

  // ------------------------------------------------------------------ 5-Tab Studio Ribbon + Manual Art Drawing Media
  const MEDIA_PRESETS = {
    fine005: { name: 'Standard .05 Hairline', tool: 'p', stroke: '#1d2330', fill: 'none', sw: 0.05, op: 1 },
    fine010: { name: 'Fine .10 Pencil',       tool: 'n', stroke: '#1d2330', fill: 'none', sw: 0.10, op: 1 },
    tech05:  { name: 'Tech Pen 0.5',  tool: 'p', stroke: '#0f172a', fill: 'none', sw: 0.5, op: 1 },
    tech15:  { name: 'Tech Pen 1.5',  tool: 'p', stroke: '#0f172a', fill: 'none', sw: 1.5, op: 1 },
    p2h:     { name: '2H Pencil',     tool: 'n', stroke: '#64748b', fill: 'none', sw: 1.4, op: 0.72 },
    p2b:     { name: '2B Pencil',     tool: 'n', stroke: '#334155', fill: 'none', sw: 2.8, op: 0.88 },
    char6b:  { name: '6B Charcoal',   tool: 'n', stroke: '#1e293b', fill: 'none', sw: 5.5, op: 0.78 },
    callig:  { name: 'Calligraphy',   tool: 'p', stroke: '#077568', fill: 'none', sw: 4,   op: 1 },
    gelw:    { name: 'White Gel',     tool: 'n', stroke: '#ffffff', fill: 'none', sw: 2.6, op: 0.96 },
    marker:  { name: 'Highlighter',   tool: 'n', stroke: '#f59e0b', fill: 'none', sw: 12,  op: 0.35 },
  };
  const LOGO_PALETTES = {
    teal:       { name: 'Publisher Teal', colors: ['#077568', '#0d9488', '#14b8a6', '#0f172a', '#d97706'] },
    inkgold:    { name: 'Ink & Gold',     colors: ['#0f172a', '#1e293b', '#b45309', '#d97706', '#f59e0b'] },
    neon:       { name: 'Cyber Neon',     colors: ['#06b6d4', '#ec4899', '#8b5cf6', '#22c55e', '#facc15'] },
    blueprint:  { name: 'Blueprint',      colors: ['#ffffff', '#38bdf8', '#93c5fd', '#5eead4', '#fbbf24'] },
    terracotta: { name: 'Terracotta',     colors: ['#9a3412', '#ea580c', '#d97706', '#0f766e', '#292524'] },
    mono:       { name: 'Mono Print',     colors: ['#000000', '#334155', '#64748b', '#94a3b8', '#ffffff'] },
  };
  let activePalette = 'teal';
  let activeRibbonTab = 'draw';

  function applySwatchColor(col, asFill) {
    const W = getState(); if (!W) return;
    if (asFill) W.paint.fill = col;
    else W.paint.stroke = col;
    if (W.sel && W.sel.size) {
      W.api.push();
      W.sel.forEach((it) => { if (asFill) it.fill = col; else it.stroke = col; });
      W.api.draw();
    }
    toast(`${asFill ? 'Fill' : 'Stroke'} → ${col}`);
  }

  function applyPaletteToSelection() {
    const W = getState(); if (!W) return;
    const cols = LOGO_PALETTES[activePalette].colors;
    const targets = selectedList().length ? selectedList() : W.doc.items;
    if (!targets.length) return toast('Draw or select paths first.');
    W.api.push();
    targets.forEach((it, idx) => { it.stroke = cols[idx % cols.length]; });
    W.api.draw();
    toast(`Applied "${LOGO_PALETTES[activePalette].name}" palette to ${targets.length} item(s).`);
  }

  function applyMediaPreset(id) {
    const m = MEDIA_PRESETS[id];
    const W = getState();
    if (!m || !W) return;
    W.paint.stroke = m.stroke;
    W.paint.fill = m.fill;
    W.paint.sw = m.sw;
    syncLineWeightUI(m.sw);
    if (W.api && W.api.setTool) W.api.setTool(m.tool);
    if (W.sel && W.sel.size) {
      W.api.push();
      W.sel.forEach((it) => { if (it.t === 'path') { it.stroke = m.stroke; it.sw = m.sw; it.op = m.op < 1 ? m.op : undefined; } });
      W.api.draw();
    }
    toast(`Media: ${m.name} (${m.sw} px)`);
  }

  function renderRibbon() {
    const pane = $('gc-rib-pane');
    if (!pane) return;
    pane.innerHTML = '';

    const mkGrp = (cap, buildRows) => {
      const g = document.createElement('div'); g.className = 'gc-grp';
      const rows = buildRows();
      rows.forEach((r) => g.appendChild(r));
      const c = document.createElement('div'); c.className = 'gc-grp-cap'; c.textContent = cap;
      g.appendChild(c);
      pane.appendChild(g);
    };
    const mkRow = (...els) => { const r = document.createElement('div'); r.className = 'gc-grp-row'; els.filter(Boolean).forEach((e) => r.appendChild(e)); return r; };
    const SVG_ICONS = {
      select: '<path d="M5 3l12 8-5 1.5L9.5 18z" fill="#60a5fa" fill-opacity="0.25" stroke="#93c5fd" stroke-width="1.7" stroke-linejoin="round"/>',
      nodes:  '<path d="M4 18L12 6l8 12" fill="none" stroke="#a78bfa" stroke-width="1.7"/><rect x="10" y="4" width="4" height="4" fill="#fbbf24" stroke="#0f172a" stroke-width="1"/><circle cx="4" cy="18" r="2.2" fill="#22d3ee" stroke="none"/><circle cx="20" cy="18" r="2.2" fill="#22d3ee" stroke="none"/>',
      pen:    '<path d="M12 3l6 7-3 9H9l-3-9z" fill="#22d3ee" fill-opacity="0.22" stroke="#5eead4" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="11" r="1.8" fill="#fbbf24" stroke="none"/>',
      pencil: '<path d="M4 20l3.5-1L19 7.5 16.5 5 5 16.5z" fill="#fbbf24" fill-opacity="0.28" stroke="#fde68a" stroke-width="1.6" stroke-linejoin="round"/>',
      line:   '<line x1="4" y1="20" x2="20" y2="4" stroke="#60a5fa" stroke-width="2"/><circle cx="4" cy="20" r="2.2" fill="#22d3ee" stroke="none"/><circle cx="20" cy="4" r="2.2" fill="#fbbf24" stroke="none"/>',
      type:   '<path d="M5 6h14M12 6v13M9 19h6" fill="none" stroke="#c4b5fd" stroke-width="2" stroke-linecap="round"/>',
      drop:   '<path d="M14.5 4.5l5 5-8.5 8.5-4.5 1 1-4.5z" fill="#38bdf8" fill-opacity="0.25" stroke="#7dd3fc" stroke-width="1.6" stroke-linejoin="round"/>',
      hand:   '<path d="M8 12V6a1.2 1.2 0 0 1 2.4 0v4M10.4 10V5a1.2 1.2 0 0 1 2.4 0v5M12.8 10V6a1.2 1.2 0 0 1 2.4 0v5M15.2 11V8a1.2 1.2 0 0 1 2.4 0v6a5 5 0 0 1-5 5H10a4 4 0 0 1-3.5-2.2L5 14" fill="none" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round"/>',
      rect:   '<rect x="4" y="5" width="16" height="14" rx="1.5" fill="#60a5fa" fill-opacity="0.22" stroke="#93c5fd" stroke-width="1.8"/>',
      circle: '<circle cx="12" cy="12" r="8" fill="#a78bfa" fill-opacity="0.22" stroke="#c4b5fd" stroke-width="1.8"/>',
      poly:   '<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#14b8a6" fill-opacity="0.22" stroke="#5eead4" stroke-width="1.7"/>',
      star:   '<polygon points="12,3 14.8,9 21,9.5 16.2,13.8 17.6,20 12,16.6 6.4,20 7.8,13.8 3,9.5 9.2,9" fill="#fbbf24" fill-opacity="0.25" stroke="#fde68a" stroke-width="1.6" stroke-linejoin="round"/>',
      spiro:  '<rect x="3" y="3" width="18" height="18" rx="1.5" fill="none" stroke-width="1.5" stroke-dasharray="2.5 1.5"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#5eead4" stroke-width="1.6"/><circle cx="14.5" cy="10" r="1.6" fill="#f59e0b" stroke="none"/>',
      sheet:  '<rect x="3" y="3" width="8" height="8" fill="none" stroke-width="1.5"/><rect x="13" y="3" width="8" height="8" fill="none" stroke-width="1.5"/><rect x="3" y="13" width="8" height="8" fill="none" stroke-width="1.5"/><rect x="13" y="13" width="8" height="8" fill="none" stroke-width="1.5"/>',
      prot:   '<path d="M3 18a9 9 0 0 1 18 0z" fill="none" stroke-width="1.7"/><line x1="12" y1="18" x2="17" y2="11" stroke="#5eead4" stroke-width="1.6"/>',
      comp:   '<path d="M12 4L6 20M12 4l6 16" stroke-width="1.7" stroke-linecap="round"/><path d="M7 14a7 7 0 0 0 10 0" fill="none" stroke="#5eead4" stroke-width="1.4"/>',
      div:    '<path d="M12 3L7 20M12 3l5 17" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="5" r="2" fill="#5eead4"/>',
      ruler:  '<rect x="3" y="8" width="18" height="8" rx="1" fill="none" stroke-width="1.6"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4" stroke-width="1.3"/>',
      sq:     '<polygon points="4,20 20,20 4,4" fill="none" stroke-width="1.7" stroke-linejoin="round"/><polygon points="7,17 13,17 7,11" fill="none" stroke-width="1.1"/>',
      wheel:  '<circle cx="12" cy="12" r="6" fill="none" stroke-width="1.7" stroke-dasharray="2.5 2"/><circle cx="12" cy="12" r="2" fill="#5eead4" stroke="none"/>',
      exlic:  '<circle cx="12" cy="12" r="9" fill="none" stroke-width="1.6"/><path d="M6 12a6 6 0 0 1 6-6" fill="none" stroke="#5eead4" stroke-width="1.5"/><circle cx="16" cy="14" r="2" fill="none" stroke-width="1.3"/>',
      stard:  '<polygon points="12,3 20.5,9.2 17.2,19.5 6.8,19.5 3.5,9.2" fill="none" stroke-width="1.6"/><circle cx="12" cy="12" r="1.8" fill="#5eead4" stroke="none"/>',
      math:   '<rect x="3" y="4" width="18" height="16" rx="1.5" fill="none" stroke-width="1.4"/><path d="M5 15q3.5-8 7 0t7 0" fill="none" stroke="#5eead4" stroke-width="1.6"/>',
      stenc:  '<rect x="4" y="3" width="16" height="18" rx="2" fill="none" stroke-width="1.5"/><circle cx="9" cy="9" r="2.2" fill="none" stroke-width="1.3"/><rect x="13" y="7" width="4" height="4" fill="none" stroke-width="1.3"/><polygon points="12,13 15,18 9,18" fill="none" stroke-width="1.3"/>',
      anch:   '<rect x="5" y="5" width="14" height="14" fill="none" stroke-width="1.4" stroke-dasharray="2 2"/><circle cx="5" cy="5" r="2" fill="#f59e0b" stroke="none"/><circle cx="19" cy="5" r="2" fill="#f59e0b" stroke="none"/><circle cx="19" cy="19" r="2" fill="#f59e0b" stroke="none"/><circle cx="5" cy="19" r="2" fill="#f59e0b" stroke="none"/>',
      trim:   '<circle cx="7" cy="17" r="2.6" fill="none" stroke-width="1.5"/><circle cx="17" cy="17" r="2.6" fill="none" stroke-width="1.5"/><path d="M8.8 15L18 5M15.2 15L6 5" stroke-width="1.6" stroke-linecap="round"/>',
      paint:  '<path d="M5 13l7-7 7 7-7 7z" fill="#22d3ee" fill-opacity="0.28" stroke="#5eead4" stroke-width="1.6" stroke-linejoin="round"/><path d="M19 15c1.5 2 2 3.2 0 4.5s-3-.5-1.5-2.5z" fill="#fbbf24" stroke="none"/>',
      wand:   '<line x1="4" y1="20" x2="15" y2="9" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/><path d="M16 3v4M14 5h4M19 9v3M17.5 10.5h3M11 4v2M10 5h2" stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round"/>',
      wave:   '<path d="M2 12q3.5-8 7 0t7 0 6 0" fill="none" stroke="#5eead4" stroke-width="1.9" stroke-linecap="round"/><circle cx="2" cy="12" r="2" fill="#22d3ee" stroke="none"/><circle cx="12" cy="12" r="2" fill="#fbbf24" stroke="none"/><circle cx="22" cy="12" r="2" fill="#fbbf24" stroke="none"/>',
      knife:  '<path d="M4 20L18 4l2 2-9 10z" fill="#fb7185" fill-opacity="0.3" stroke="#fda4af" stroke-width="1.6" stroke-linejoin="round"/><line x1="3" y1="14" x2="21" y2="14" stroke="#fbbf24" stroke-width="1.2" stroke-dasharray="2.5 2"/>',
      subdiv: '<path d="M4 16Q12 4 20 16" fill="none" stroke="#a78bfa" stroke-width="1.7"/><circle cx="4" cy="16" r="2" fill="#93c5fd" stroke="none"/><circle cx="12" cy="10" r="2.4" fill="#fbbf24" stroke="none"/><circle cx="20" cy="16" r="2" fill="#93c5fd" stroke="none"/>',
      weld:   '<path d="M4 16q4-9 8-4t8-4" fill="none" stroke-width="1.8"/><circle cx="12" cy="12" r="2.5" fill="#5eead4" stroke="none"/>',
      badge:  '<circle cx="12" cy="12" r="9" fill="none" stroke-width="1.7"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#5eead4" stroke-width="1.3"/>',
      center: '<rect x="6" y="6" width="12" height="12" fill="none" stroke-width="1.5"/><line x1="12" y1="2" x2="12" y2="22" stroke="#5eead4" stroke-width="1.2"/><line x1="2" y1="12" x2="22" y2="12" stroke="#5eead4" stroke-width="1.2"/>',
      eye:    '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z" fill="none" stroke-width="1.6"/><circle cx="12" cy="12" r="2.5" fill="#5eead4" stroke="none"/>',
      dl:     '<path d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    };
    const mkB = (txt, title, fn, pri, iconKey, bigTile) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'gc-btn' + (pri ? ' pri' : '') + (bigTile ? ' tile' : '');
      b.title = title || txt; b.onclick = fn;
      if (iconKey && SVG_ICONS[iconKey]) {
        b.innerHTML = `<svg class="gc-ic" viewBox="0 0 24 24">${SVG_ICONS[iconKey]}</svg><span>${txt}</span>`;
      } else {
        b.textContent = txt;
      }
      return b;
    };
    const mkMediaB = (id, label) => {
      const m = MEDIA_PRESETS[id];
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn media-tile';
      b.title = `${m.name} (${m.sw} px)`; b.onclick = () => applyMediaPreset(id);
      const bg = id === 'gelw' ? '#1e293b' : '#f8fafc';
      const sw = Math.min(7, Math.max(0.9, m.sw * 0.85));
      b.innerHTML = `<svg class="gc-swatch-svg" viewBox="0 0 36 16" style="background:${bg}"><path d="M3 11 Q11 3 18 8 T33 6" fill="none" stroke="${m.stroke}" stroke-width="${sw}" stroke-opacity="${m.op}" stroke-linecap="round"/></svg><span>${label}</span>`;
      return b;
    };
    const mkSel = (lbl, opts, val, on) => {
      const w = document.createElement('label'); w.className = 'gc-in-lbl';
      if (lbl) w.append(document.createTextNode(lbl));
      const s = document.createElement('select'); s.className = 'gc-sel';
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val)) o.selected = true; s.appendChild(o); });
      s.onchange = () => on(s.value, s);
      w.appendChild(s); return w;
    };
    const mkNum = (lbl, val, min, max, step, on) => {
      const w = document.createElement('label'); w.className = 'gc-in-lbl';
      w.append(document.createTextNode(lbl));
      const i = document.createElement('input'); i.type = 'number'; i.className = 'gc-num';
      i.value = val; i.min = min; i.max = max; i.step = step;
      i.oninput = () => on(+i.value);
      w.appendChild(i); return w;
    };

    const setVTool = (id) => {
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
      if (window.GeomVirtualTools) window.GeomVirtualTools.setTool(id);
      renderRibbon();
    };
    const setDrawTool = (k) => {
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
      if (window.GeomVirtualTools && window.GeomVirtualTools.state.active) window.GeomVirtualTools.setTool(null);
      const W = getState();
      if (W && W.api && W.api.setTool) W.api.setTool(k);
    };

    if (activeRibbonTab === 'draw') {
      const vAct = window.GeomVirtualTools && window.GeomVirtualTools.state.active;
      mkGrp('Manual Art Tools', () => [
        mkRow(
          mkB('Select', 'Selection tool (V)', () => setDrawTool('v'), false, 'select'),
          mkB('Nodes', 'Direct Node & Bézier Handle editor (A)', () => setDrawTool('a'), false, 'nodes'),
          mkB('Pen', 'Precision Bézier Pen (P)', () => setDrawTool('p'), false, 'pen'),
          mkB('Pencil', 'Freehand Sketch Pencil (N)', () => setDrawTool('n'), false, 'pencil'),
          mkB('Line', 'Straight Line (\\)', () => setDrawTool('\\'), false, 'line'),
          mkB('Compass', 'Virtual Drafting Compass — pivot, radius & arc/circle sweep', () => setVTool('compass'), vAct === 'compass', 'compass'),
          mkB('Type', 'Place Text (T)', () => setDrawTool('t'), false, 'type')
        ),
        mkRow(
          mkB('Rect', 'Rectangle / Square (M)', () => setDrawTool('m'), false, 'rect'),
          mkB('Ellipse', 'Ellipse / Circle (L)', () => setDrawTool('l'), false, 'circle'),
          mkB('Polygon', '6-Sided Polygon', () => setDrawTool('g'), false, 'poly'),
          mkB('Star', '5-Point Star', () => setDrawTool('s'), false, 'star'),
          mkB('Protractor', 'Virtual Drafting Protractor & External Pivot', () => setVTool('protractor'), vAct === 'protractor', 'protractor'),
          mkB('Dropper', 'Eyedropper (I)', () => setDrawTool('i'), false, 'drop'),
          mkB('Hand', 'Pan canvas (H)', () => setDrawTool('h'), false, 'hand')
        ),
      ]);
      const mkBrushTipB = (presetKey, label, engineOverride) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn media-tile';
        const isOn = !!(window.GeoBrush && window.GeoBrush.state && window.GeoBrush.state.drawMode && (engineOverride ? window.GeoBrush.state.engine === engineOverride : window.GeoBrush.state.preset === presetKey));
        if (isOn) b.classList.add('pri');
        b.dataset.brushtip = engineOverride || presetKey;
        b.title = engineOverride === 'byob'
          ? 'Shape-Blend Brush Tip: draw Start Shape → End Shape morphing strokes directly on canvas'
          : `Activate "${label}" artistic brush tip for live Freehand / Shodō drawing`;
        b.onclick = () => {
          if (!window.GeoBrush) return;
          if (engineOverride === 'byob') {
            window.GeoBrush.state.engine = 'byob';
            window.GeoBrush.setDrawMode(true);
            toast('Tip: Shape-Blend Brush (Start → End) — drag on canvas to draw!');
          } else {
            window.GeoBrush.applyPreset(presetKey);
            window.GeoBrush.setDrawMode(true);
          }
          renderRibbon();
        };
        let prevSvg = `<svg class="gc-swatch-svg" viewBox="0 0 36 16" style="background:#f8fafc"><path d="M3 11 Q12 2 20 8 T33 5" fill="none" stroke="#077568" stroke-width="2.4" stroke-linecap="round"/></svg>`;
        if (engineOverride === 'byob') {
          prevSvg = `<svg class="gc-swatch-svg" viewBox="0 0 36 16" style="background:#f8fafc"><polygon points="6,4 10,6 10,10 6,12 2,10 2,6" fill="#077568" opacity=".85"/><circle cx="18" cy="8" r="3.2" fill="#0d9488" opacity=".85"/><polygon points="30,3 31.5,6.5 35,7 32.3,9.2 33,13 30,11 27,13 27.7,9.2 25,7 28.5,6.5" fill="#d97706"/></svg>`;
        } else if (window.GeoBrush && window.GeoBrush.makeStrokePreviewSvg && window.GeoBrush.BRUSH_PRESETS[presetKey]) {
          prevSvg = `<div class="gc-swatch-svg" style="background:#f8fafc;overflow:hidden;display:flex;align-items:center">${window.GeoBrush.makeStrokePreviewSvg(window.GeoBrush.BRUSH_PRESETS[presetKey])}</div>`;
        }
        b.innerHTML = `${prevSvg}<span>${label}</span>`;
        return b;
      };
      mkGrp('Artist Sketch Media (0.05 Default)', () => [
        mkRow(
          mkMediaB('fine005', '.05 Hairline'),
          mkMediaB('fine010', '.10 Fine'),
          mkMediaB('tech05', 'Tech 0.5'),
          mkMediaB('p2h', '2H Pencil'),
          mkMediaB('p2b', '2B Pencil')
        ),
        mkRow(
          mkMediaB('char6b', '6B Charcoal'),
          mkMediaB('callig', 'Calligraphy'),
          mkMediaB('gelw', 'White Gel'),
          mkMediaB('marker', 'Highlighter'),
          mkB(window.GeoSymmetry && window.GeoSymmetry.isActive() ? 'Symmetry ON' : '✳ Symmetry', 'Live Multi-Axis Symmetry & Kaleidoscope Mirror', () => window.GeoSymmetry && window.GeoSymmetry.setActive(), window.GeoSymmetry && window.GeoSymmetry.isActive())
        ),
      ]);
      mkGrp('New Brush & Shodō Tips (Live Freehand)', () => [
        mkRow(
          mkBrushTipB('sumie', 'Sumi-e Shodō'),
          mkBrushTipB('tiltpencil', 'Side-Tilt'),
          mkBrushTipB('copperplate', 'Copperplate'),
          mkBrushTipB('sable', 'Sable Taper')
        ),
        mkRow(
          mkBrushTipB('drybristle', 'Dry Bristle'),
          mkBrushTipB('splay', 'Fanned Splay'),
          mkBrushTipB('watercolor', 'Watercolor'),
          mkBrushTipB('byob', 'Shape Blend', 'byob')
        ),
      ]);
      const W = getState();
      mkGrp('Stroke & Paper Surface', () => [
        mkRow(
          mkNum('Width:', (W && W.paint && W.paint.sw != null) ? W.paint.sw : 0.05, 0.05, 40, 0.05, (v) => {
            applyLineWeight(v);
          }),
          mkSel('Paper:', [['#ffffff', 'White Paper'], ['#dcc39c', 'Tan Kraft'], ['#14171c', 'Black Sketch'], ['#0f2a4a', 'Blueprint']], paperTone, (v, sel) => {
            paperTone = v;
            const st = getState();
            if (st) {
              if (v === '#14171c' || v === '#0f2a4a') { st.paint.stroke = '#ffffff'; st.paint.fill = '#5eead4'; }
              st.api.draw();
            }
            toast(`Paper: ${sel.options[sel.selectedIndex].text}`);
          })
        ),
        mkRow(
          mkSel('Grid:', [['square', 'Square'], ['iso', 'Isometric 30°'], ['polar', 'Polar Compass'], ['golden', 'Golden φ'], ['none', 'Off']], gridMode, (v) => {
            gridMode = v; const st = getState(); if (st) st.api.draw();
          }),
          mkSel('Step:', [['20', '20px'], ['25', '25px'], ['40', '40px'], ['50', '50px'], ['80', '80px']], String(gridStep), (v) => {
            gridStep = +v || 40; const st = getState(); if (st) st.api.draw();
          })
        ),
      ]);
      mkGrp('Logo Color Palette', () => {
        const pal = LOGO_PALETTES[activePalette];
        const swatches = pal.colors.map((col) => {
          const sw = document.createElement('button'); sw.type = 'button';
          sw.title = `${col} (Click = Stroke · Shift+Click = Fill)`;
          sw.style.cssText = `width:18px;height:18px;border-radius:4px;border:1.5px solid #475569;background:${col};cursor:pointer;padding:0`;
          sw.onclick = (e) => applySwatchColor(col, e.shiftKey);
          return sw;
        });
        return [
          mkRow(
            mkSel('', Object.entries(LOGO_PALETTES).map(([k, v]) => [k, v.name]), activePalette, (v) => { activePalette = v; renderRibbon(); }),
            mkB('Apply All', 'Apply palette colors across selected (or all) paths', applyPaletteToSelection, true)
          ),
          mkRow(...swatches, mkB('No Fill', 'Clear fill on selected', () => applySwatchColor('none', true))),
        ];
      });
      return;
    }

    if (activeRibbonTab === 'gears') {
      const VT = window.GeomVirtualTools;
      const sp = VT && VT.state.spiro;
      const isOn = VT && VT.state.active === 'spiro';
      const ensureSpiro = () => { if (VT && VT.state.active !== 'spiro') VT.setTool('spiro'); };
      mkGrp('Outer Track & Inner Gear', () => [
        mkRow(
          mkB(isOn ? 'Spiro ON' : 'Activate Spiro', 'Toggle Virtual Tactile Spirograph on canvas', () => setVTool('spiro'), isOn, 'spiro'),
          mkSel('Track:', [['square', 'Square'], ['round', 'Round Ring'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon'], ['triangle', 'Triangle'], ['star5', '5-Pt Star'], ['oval', 'Oval'], ['rack', 'Straight Rack'], ['custom', 'Selected Shape(s)']], sp ? sp.shape : 'square', (v) => {
            ensureSpiro();
            if (v === 'custom') {
              const W = getState(); const sels = W ? [...W.sel].filter((x) => x.t === 'path') : [];
              if (!sels.length) return toast('Select 1+ paths first.');
              VT.loadCustomOuterPaths(sp, sels);
            }
            sp.shape = v; sp.trail = []; if (v === 'rack') sp.side = 'outside';
            VT.renderVirtualTool(); VT.renderHud();
          }),
          mkNum('W:', sp ? Math.round(sp.rx * 2) : 340, 60, 720, 4, (v) => { ensureSpiro(); sp.rx = Math.max(30, v / 2); sp.trail = []; VT.renderVirtualTool(); }),
          mkNum('H:', sp ? Math.round(sp.ry * 2) : 340, 60, 720, 4, (v) => { ensureSpiro(); sp.ry = Math.max(30, v / 2); sp.trail = []; VT.renderVirtualTool(); })
        ),
        mkRow(
          mkSel('Inner:', [['round', 'Round'], ['cross', 'Cross (+)'], ['football', 'Football/Eye'], ['pick', 'Pick (3-Lobe)'], ['bar', 'Oblong Bar'], ['custom', 'Selected Inner']], sp ? sp.gearShape : 'round', (v) => {
            ensureSpiro();
            if (v === 'custom') {
              const W = getState(); const sel = W ? [...W.sel].find((x) => x.t === 'path') : null;
              if (!sel) return toast('Select a shape first.');
              sp.gearCustomPath = VT.buildCustomGearPolar(sel);
            }
            sp.gearShape = v; sp.trail = []; VT.renderVirtualTool(); VT.renderHud();
          }),
          mkNum('Inner Ø:', sp ? Math.round(sp.gearR * 2) : 108, 24, 360, 2, (v) => { ensureSpiro(); sp.gearR = Math.max(12, v / 2); sp.trail = []; VT.renderVirtualTool(); VT.renderHud(); if (activeTab === 'spiro') renderLab(); }),
          mkB('⚙ Inner Lab', 'Open Spiro tab to edit Inner Shape size, type & teeth', () => { ensureSpiro(); activeTab = 'spiro'; const lab = $('gc-lab'); if (lab) { lab.classList.remove('hidden', 'minimized'); } document.querySelectorAll('.gc-tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === 'spiro')); renderLab(); }),
          mkSel('Side:', [['inside', 'Inside'], ['center', 'Center Path'], ['outside', 'Outside'], ['both', 'Both Sides']], sp ? sp.side : 'inside', (v) => { ensureSpiro(); sp.side = v; sp.trail = []; VT.renderVirtualTool(); VT.renderHud(); }),
          mkB('Next Inside ▶', 'Step to the next inner gear shape inside the current outer track', () => { ensureSpiro(); VT.cycleInnerGear(); }),
          mkB('Overlay 4×', 'Demo a 340×340 px Square outer track overlaid with 4 different inside gears', () => { VT.runSquareProgression(); }, true, 'spiro'),
          mkB('4-Stage Sheet', 'Create a 2×2 side-by-side Square progression sheet (Round, Cross, Football, Pick)', () => { VT.runSquareProgressionSheet(); }, false, 'sheet')
        ),
      ]);
      mkGrp('Gear Size & Tooth Geometry', () => [
        mkRow(
          mkNum('Gear R:', sp ? sp.gearR : 54, 14, 160, 2, (v) => { ensureSpiro(); sp.gearR = Math.max(14, v); VT.renderVirtualTool(); }),
          mkNum('Pitch:', sp ? sp.toothPitchPx : 14, 2, 60, 1, (v) => { ensureSpiro(); sp.toothPitchPx = Math.max(2, v); VT.renderVirtualTool(); }),
          mkNum('Depth:', sp ? sp.toothDepthPx : 6, 2, 16, 1, (v) => { ensureSpiro(); sp.toothDepthPx = Math.max(2, v); VT.renderVirtualTool(); }),
          mkNum('Width%:', sp ? (sp.toothWidthPct || 70) : 70, 20, 95, 5, (v) => { ensureSpiro(); sp.toothWidthPct = Math.max(20, Math.min(95, v)); VT.renderVirtualTool(); })
        ),
        mkRow(
          mkNum('Offset:', sp ? sp.offsetPx : 12, -80, 80, 1, (v) => { ensureSpiro(); sp.offsetPx = v; VT.renderVirtualTool(); }),
          mkSel('Profile:', [['tri', 'Triangle'], ['trap', 'Involute'], ['square', 'Square'], ['round', 'Scallop'], ['saw', 'Sawtooth']], sp ? sp.toothStyle : 'tri', (v) => { ensureSpiro(); sp.toothStyle = v; VT.renderVirtualTool(); }),
          mkSel('Pattern:', [['all', 'All Teeth'], ['every2', 'Every 2nd'], ['every3', 'Every 3rd'], ['2on1off', '2-On 1-Off'], ['alt', 'Alt Depth']], sp ? (sp.toothPattern || 'all') : 'all', (v) => { ensureSpiro(); sp.toothPattern = v; VT.renderVirtualTool(); }),
          mkSel('Groove Side:', [['all', 'All Sides'], ['top', 'Top Only'], ['right', 'Right Only'], ['bottom', 'Bottom Only'], ['left', 'Left Only']], sp ? (sp.grooveSide || 'all') : 'all', (v) => { ensureSpiro(); sp.grooveSide = v; sp.trail = []; VT.renderVirtualTool(); }),
          mkSel('Lobes:', [['', 'Snap Lobes…'], ['3', '3-Lobe'], ['4', '4-Lobe'], ['5', '5-Lobe'], ['6', '6-Lobe'], ['8', '8-Lobe'], ['12', '12-Lobe']], '', (v, sel) => { if (v) { ensureSpiro(); VT.snapGearToLobes(+v); sel.value = ''; } }),
          mkB('▢ Bake Frame', 'Stamp outer shape border onto canvas as editable vector', () => { ensureSpiro(); VT.bakeOuterFrame(false); }),
          mkB('⚙ Bake Teeth', 'Stamp toothed outer track onto canvas as editable vector', () => { ensureSpiro(); VT.bakeOuterFrame(true); })
        ),
      ]);
      mkGrp('Contact Points & Live Map', () => [
        mkRow(
          mkNum('Tooth #:', (sp ? sp.activeTooth : 0) + 1, 1, 200, 1, (v) => { ensureSpiro(); VT.snapToTooth(Math.max(0, v - 1)); }),
          mkNum('Pen R%:', sp ? sp.penPct : 72, 5, 140, 2, (v) => { ensureSpiro(); sp.penPct = v; sp.trail = []; VT.renderVirtualTool(); }),
          mkNum('Angle°:', sp ? sp.penAngleOff : 0, -180, 180, 5, (v) => { ensureSpiro(); sp.penAngleOff = v; sp.trail = []; VT.renderVirtualTool(); }),
          mkNum('Map×:', sp ? sp.mapTurns : 2, 1, 8, 1, (v) => { ensureSpiro(); sp.mapTurns = Math.max(1, Math.min(8, v)); VT.renderVirtualTool(); })
        ),
        mkRow(
          mkB('+ Add Contact Pt', 'Add another simultaneous drawing contact point on the inner gear', () => { ensureSpiro(); VT.addExtraContactPoint(); }, true),
          mkB(sp && sp.liveMap ? '◎ Live Map ON' : '◎ Live Map OFF', 'Toggle live ghost preview of mapped curves before committing', () => { ensureSpiro(); sp.liveMap = !sp.liveMap; VT.renderVirtualTool(); VT.renderHud(); renderRibbon(); }, sp && sp.liveMap),
          mkB(sp && sp.mapDir === -1 ? '↺ CCW' : '↻ CW', 'Flip projected path direction (CW / CCW) from starting point', () => { ensureSpiro(); sp.mapDir = sp.mapDir === -1 ? 1 : -1; VT.renderVirtualTool(); VT.renderHud(); renderRibbon(); }),
          mkB('✓ Commit Mapped', 'Commit all live-mapped contact-point curves directly to editable Bézier paths', () => { ensureSpiro(); VT.commitMappedPaths(); }, true),
          mkB('Reset Pts', 'Reset to single primary contact point', () => { ensureSpiro(); VT.clearExtraContactPoints(); })
        ),
      ]);
      mkGrp('Tactile Walk & Bake', () => [
        mkRow(
          mkB('◀◀ −5T', 'Step 5 teeth left', () => { ensureSpiro(); VT.stepSpiroTeeth(-5); }),
          mkB('◀ Left', 'Step 1 tooth left', () => { ensureSpiro(); VT.stepSpiroTeeth(-1); }),
          mkB('Right ▶', 'Step 1 tooth right', () => { ensureSpiro(); VT.stepSpiroTeeth(1); }),
          mkB('+5T ▶▶', 'Step 5 teeth right', () => { ensureSpiro(); VT.stepSpiroTeeth(5); })
        ),
        mkRow(
          mkB(sp && sp.playing ? '⏸ Pause' : '▶ Play 1×', 'Physically roll the gear 1 full turn with live pen animation', () => {
            ensureSpiro();
            if (sp.playing) { VT.stopSpiroAnim(); VT.renderHud(); renderRibbon(); }
            else { VT.rollSpiroCycle(1, false); renderRibbon(); }
          }, sp && sp.playing),
          mkB('▶ Play 3×', 'Physically roll 3 continuous turns', () => { ensureSpiro(); VT.rollSpiroCycle(3, false); renderRibbon(); }),
          mkSel('Speed:', [['4', 'Slow'], ['12', 'Normal'], ['26', 'Fast']], String(sp ? (sp.rollSpeed || 12) : 12), (v) => { ensureSpiro(); sp.rollSpeed = +v || 12; }),
          mkB('✓ Bake Path', 'Commit all contact-point trails to editable Bézier paths', () => { ensureSpiro(); VT.bakeSpiroTrail(); }, true)
        ),
      ]);
      return;
    }

    if (activeRibbonTab === 'draft') {
      const act = window.GeomVirtualTools && window.GeomVirtualTools.state.active;
      mkGrp('Physical Drafting Instruments', () => [
        mkRow(
          mkB('Protractor', '180° / 360° Protractor', () => setVTool('protractor'), act === 'protractor', 'prot', true),
          mkB('Compass', 'Pivot & Radius Compass', () => setVTool('compass'), act === 'compass', 'comp', true),
          mkB('Dividers', 'Step-Off Dividers', () => setVTool('dividers'), act === 'dividers', 'div', true),
          mkB('Ruler', 'Graduated Straightedge', () => setVTool('ruler'), act === 'ruler', 'ruler', true),
          mkB('Set Square', '30°/60° & 45°/45° Triangle', () => setVTool('setsquare'), act === 'setsquare', 'sq', true),
          mkB('Wheel Pen', 'Mechanical Pattern Wheel Pen', () => setVTool('wheelpen'), act === 'wheelpen', 'wheel', true)
        ),
      ]);
      mkGrp('Precision Discs & Stencil Templates', () => [
        mkRow(
          mkB('Exlicon Disc', 'Stainless Multi-Tool Arc & Hole Disc', () => setVTool('exlicon'), act === 'exlicon', 'exlic', true),
          mkB('Star Disc', 'Golden-Ratio Pentagon Pinhole Lattice', () => setVTool('stardisc'), act === 'stardisc', 'stard', true),
          mkB('Math Ruler', 'CX-068 Parabola, Sine, 1/x, Log & Iso Ellipses', () => setVTool('mathruler'), act === 'mathruler', 'math', true),
          mkB('Stencil Card', 'Kokuyo-Style Translucent Gridded Stencil & Custom Stencils', () => setVTool('stencil'), act === 'stencil', 'stenc', true),
          mkB('Save Stencil', 'Save selected shapes/holes into your reusable Stencil Maker library', () => window.GeomVirtualTools && window.GeomVirtualTools.saveSelectionAsCustomStencil(), false, 'stenc', true),
          mkB('Ext Anchors', 'Place measured External Anchor Points inline with object center (even outside artboard)', () => window.GeoExtAnchors && window.GeoExtAnchors.setActive(), window.GeoExtAnchors && window.GeoExtAnchors.isActive(), 'anch', true),
          mkB('Pixel Anchors', 'Border Offset & Tooth Anchor Inspector', () => setVTool('anchors'), act === 'anchors', 'anch', true)
        ),
      ]);
      return;
    }

    if (activeRibbonTab === 'cut') {
      const GC = window.GeoCut;
      const VP = window.GeoVectorPro;
      const isTrim = GC && GC.isTrimActive();
      const vpMode = VP && VP.getMode();
      const GW = window.GeoWave;
      const isWave = GW && GW.isActive();
      mkGrp('Split, Knife & Fill Spaces', () => [
        mkRow(
          mkB(isWave ? 'Wave ON' : 'Wave Follow', 'Wrap live Sine/Zigzag/Square/Scallop/Guilloché waves along any selected line or shape with draggable chain points', () => GW && GW.setActive(), isWave, 'wave'),
          mkB(vpMode === 'wand' ? 'Wand ON' : 'Magic Wand', 'Illustrator Magic Wand: click any object to select all matching shapes/lines', () => VP && VP.setMode('wand'), vpMode === 'wand', 'wand'),
          mkB(vpMode === 'paint' ? 'Fill Space ON' : 'Fill Spaces', 'Live Paint Bucket: click inside ANY enclosed space between lines/objects to fill as editable vector shape', () => VP && VP.setMode('paint'), vpMode === 'paint', 'paint'),
          mkB(vpMode === 'knife' ? 'Knife ON' : 'Knife Slice', 'Drag a knife cut line across any objects or lines to slice into selectable pieces', () => VP && VP.setMode('knife'), vpMode === 'knife', 'knife'),
          mkB(isTrim ? 'Trim ON' : 'Interactive Trim', 'Click segment to snip · Shift+Click to keep ONLY that arch', () => { GC && GC.setTrimMode(); renderRibbon(); }, isTrim, 'trim'),
          mkB('Split Intersections', 'Explode crossing shapes into individual arcs', () => GC && GC.splitSelectedAtIntersections())
        ),
        mkRow(
          mkB('Weld / Join', 'Stitch selected open arcs into one path', () => GC && GC.joinSelectedPaths(false), false, 'weld'),
          mkB('Weld & Close', 'Stitch & close into a fillable shape', () => GC && GC.joinSelectedPaths(true), false, 'weld'),
          mkB('Subdivide Nodes', 'Add editable midpoint Bézier nodes for morphing', () => VP && VP.subdivideSelected(), false, 'subdiv'),
          mkB('Simplify', 'Smooth & simplify dense path nodes', () => VP && VP.simplifySelected()),
          mkB('Separate All', 'Ungroup & split compound SVG subpaths into individual selectable objects', () => VP && VP.separateSubpathsAndUngroup()),
          mkB('Expand Stroke', 'Convert stroke to closed cuttable vector outline', () => GC && GC.expandSelectedStroke(8))
        ),
      ]);
      const groups = (VP && VP.getGroups()) || [];
      mkGrp('Select Groups & Filters', () => [
        mkRow(
          mkSel('Select:', [
            ['', 'Select By…'],
            ['all', 'Select All'],
            ['invert', 'Invert Selection'],
            ['every2', 'Every 2nd (Alternating)'],
            ['every3', 'Every 3rd'],
            ['stroke', 'Same Stroke Color'],
            ['fill', 'Same Fill Color'],
            ['weight', 'Same Stroke Weight'],
            ['open', 'All Open Lines'],
            ['closed', 'All Closed Shapes'],
          ], '', (v, sel) => { if (v && VP) { VP.selectBy(v); sel.value = ''; } }),
          mkB('+ Save Group', 'Save current selection as a 1-click Selection Group', () => VP && VP.saveSelectionGroup(), true),
          mkB('Del Every 2nd', 'Delete every other selected shape/segment', () => VP && VP.deleteEveryOther(2))
        ),
        mkRow(
          ...(groups.length
            ? groups.slice(-4).map((g, i) => mkB(g.name, `Re-select ${g.name}`, () => VP && VP.recallSelectionGroup(groups.length > 4 ? groups.length - 4 + i : i)))
            : [mkB('Open Lines', 'Select all open lines/arcs', () => VP && VP.selectBy('open')), mkB('Closed Shapes', 'Select all closed shapes', () => VP && VP.selectBy('closed')), mkB('Invert', 'Invert current selection', () => VP && VP.selectBy('invert'))])
        ),
      ]);
      mkGrp('Flip, Align & Radial Stamp', () => [
        mkRow(
          mkB('Flip H', 'Flip selected horizontally', () => GC && GC.quickTransform('fliph')),
          mkB('Flip V', 'Flip selected vertically', () => GC && GC.quickTransform('flipv')),
          mkB('Copy+Flip H', 'Mirror copy horizontally', () => GC && GC.quickTransform('copyfliph')),
          mkB('Align Center', 'Stack selected items on shared center', () => GC && GC.alignSelected('center'))
        ),
        mkRow(
          mkB('+30°', 'Copy & rotate +30°', () => GC && GC.quickTransform('copyrot', 30)),
          mkB('+45°', 'Copy & rotate +45°', () => GC && GC.quickTransform('copyrot', 45)),
          mkB('3× Radial', 'Stamp selected arch 3× around center', () => applyRadialArray(3, 0, false, 0, 0)),
          mkB('4× Radial', 'Stamp selected arch 4× around center', () => applyRadialArray(4, 0, false, 0, 0)),
          mkB('6× Radial', 'Stamp selected arch 6× around center', () => applyRadialArray(6, 0, false, 0, 0)),
          mkB('8× Radial', 'Stamp selected arch 8× around center', () => applyRadialArray(8, 0, false, 0, 0))
        ),
      ]);
      mkGrp('Boolean Layer → New Layer', () => [
        mkRow(
          mkB('⊕ XOR Fill Layer', 'Non-destructive EvenOdd XOR Fill on a brand-new Vector Layer (keeps originals!)', () => VP && VP.booleanToNewLayer('xor-fill', true), true),
          mkB('⊕ Exclude → Layer', 'Exact Boolean Exclude/XOR to a new Vector Layer (keeps originals!)', () => VP && VP.booleanToNewLayer('exclude', true)),
          mkB('∪ Unite → Layer', 'Boolean Union to a new Vector Layer (keeps originals!)', () => VP && VP.booleanToNewLayer('unite', true))
        ),
        mkRow(
          mkB('∩ Intersect → Layer', 'Boolean Intersect to a new Vector Layer (keeps originals!)', () => VP && VP.booleanToNewLayer('intersect', true)),
          mkB('⊖ Subtract → Layer', 'Boolean Subtract to a new Vector Layer (keeps originals!)', () => VP && VP.booleanToNewLayer('minus', true)),
          mkB('⇄ XOR / Solid Rule', 'Toggle fill-rule between XOR (evenodd) and Solid (nonzero)', () => VP && VP.toggleXorFillRule())
        ),
      ]);
      mkGrp('Logo Framing & Finish', () => [
        mkRow(
          mkB('Badge Ring', 'Wrap artwork in concentric logo badge ring', () => GC && GC.addBadgeRing(false), false, 'badge'),
          mkB('Double Ring', 'Wrap artwork in double crest emblem ring', () => GC && GC.addBadgeRing(true), false, 'badge'),
          mkB('Offset +8px', 'Create parallel twin contour +8px outward', () => GC && GC.parallelOffsetSelected(8))
        ),
        mkRow(
          mkB('Center Art', 'Center selected items (or entire artwork) on artboard', centerArtOnBoard, false, 'center'),
          mkB(cleanView ? 'Clean ON' : 'Clean View', 'Hide grids, rulers & virtual drafting tools to preview pure logo/art', toggleCleanView, cleanView, 'eye'),
          mkB('Logo PNG', 'Export 2× PNG with transparent background (no paper fill)', exportTransparentPng, true, 'dl')
        ),
      ]);
      return;
    }

    // Shape Lab tab — Organized by Fractals, Text & Components, Logo Starters, Parametric Shapes & Drawer Navigation
    const insertLogoStarter = (kind) => {
      const W = getState(); if (!W) return;
      const cx = W.VB[0] + W.VB[2] / 2, cy = W.VB[1] + W.VB[3] / 2;
      const scF = Math.min(W.VB[2], W.VB[3]) / 800;
      const mkC = (x, y, r) => ({ d: `M${r2(x - r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x + r)} ${r2(y)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(x - r)} ${r2(y)}Z`, closed: true });
      if (kind === 'flower') {
        const R = Math.round(110 * scF), paths = [mkC(cx, cy, R)];
        for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; paths.push(mkC(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R)); }
        insertPathDefs(paths, 'Flower of Life (7-Circle)', { kind: 'starter-flower', formula: `7 circles at R=${R}, 60° steps`, params: { R } });
      } else if (kind === 'isocube') {
        const R = Math.round(155 * scF), pts = [];
        for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 3; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
        const paths = [
          { d: polyD(pts, true), closed: true },
          { d: `M${r2(cx)} ${r2(cy)}L${r2(pts[0][0])} ${r2(pts[0][1])}`, strokeOnly: true },
          { d: `M${r2(cx)} ${r2(cy)}L${r2(pts[2][0])} ${r2(pts[2][1])}`, strokeOnly: true },
          { d: `M${r2(cx)} ${r2(cy)}L${r2(pts[4][0])} ${r2(pts[4][1])}`, strokeOnly: true },
          { d: polyD(pts.map(([x, y]) => [cx + (x - cx) * 0.55, cy + (y - cy) * 0.55]), true), closed: true },
        ];
        insertPathDefs(paths, 'Isometric Cube Lattice', { kind: 'starter-isocube', formula: 'Hexagon + 3 isometric Y-axes + 0.55 inner hex', params: { R } });
      } else if (kind === 'compassrose') {
        const rOut = Math.round(175 * scF), rIn = Math.round(58 * scF), star = [];
        for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 8; const r = i % 2 === 0 ? rOut : rIn; star.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
        insertPathDefs([{ d: polyD(star, true), closed: true }, mkC(cx, cy, Math.round(130 * scF)), mkC(cx, cy, rOut)], '8-Pt Compass Rose Crest', { kind: 'starter-compassrose', formula: `8-pt star (${rOut}/${rIn}) + concentric rings`, params: { rOut, rIn } });
      } else if (kind === 'medallion') {
        const g1 = GENERATORS.superformula, g2 = GENERATORS.polarwave;
        insertPathDefs([
          ...g1.build({ m: 8, n1: 1.2, n2: 2.2, n3: 2.2, a: 1, b: 1, R: Math.round(165 * scF), rot: 0 }, cx, cy),
          ...g2.build({ wave: 0, a: Math.round(120 * scF), b: Math.round(120 * scF), freq: 8, amp: Math.round(18 * scF), phase: 0, rot: 0 }, cx, cy),
          mkC(cx, cy, Math.round(195 * scF)),
        ], 'Harmonic Wave Medallion', { kind: 'starter-medallion', formula: 'Superformula(m=8) + PolarWave(k=8) + Crest Ring', params: { m: 8, k: 8 } });
      }
    };
    mkGrp('Recursive Fractals', () => [
      mkRow(
        mkB('❄ Fractal Lab', 'Open the Recursive Fractal Lab tab', () => openLabTab('fractal'), true),
        mkB('+ Next Gen ↻', 'Run 1 recursive fractal generation on selected object(s)', () => window.GeoFractal && window.GeoFractal.runFractal(1)),
        mkB('❄ Self-Fractal', '2-Gen self-similar geometric fractal on selected shape', () => window.GeoFractal && window.GeoFractal.applyPreset('self'))
      ),
      mkRow(
        mkB('✿ Mandala', '2-Gen Stencil Mandala fractal', () => window.GeoFractal && window.GeoFractal.applyPreset('mandala')),
        mkB('◈ Inner Nest', '2-Gen Inside-nested geometric fractal', () => window.GeoFractal && window.GeoFractal.applyPreset('inside')),
        mkB('◎ Chain Ring', '2-Gen Tangent Chain Ring fractal', () => window.GeoFractal && window.GeoFractal.applyPreset('chain'))
      ),
    ]);
    mkGrp('Text & Design Components', () => [
      mkRow(
        mkB('T Text Lab', 'Open Typography & Curved Arc Text tab', () => openLabTab('text'), true),
        mkB('+ Live Text', 'Insert editable text at active anchor', () => insertLiveText(window._gcTextCfg || { txt: 'GEOCRAFT', ff: 'Georgia', fs: 72, fw: true, fi: false, col: '#1d2330' })),
        mkB('◠ Arc Text', 'Insert circular crest arc text', () => insertArcText(window._gcTextCfg || { txt: 'GEOCRAFT', ff: 'Georgia', fs: 72, fw: true, fi: false, arcR: 340, arcSpread: 110, arcSide: 'top', col: '#1d2330' }))
      ),
      mkRow(
        mkB('▭ Parts Lab', 'Open Borders, Dividers, Table Art & Badges tab', () => openLabTab('parts')),
        mkB('⧈ Double Frame', 'Insert double-hairline border frame', () => insertDesignComponent('frame-double', window._gcPartCfg || { w: 1200, h: 900, inset: 28 })),
        mkB('─◇─ Ornate Rule', 'Insert ornamental center-diamond divider line', () => insertDesignComponent('rule-diamond', window._gcPartCfg || { w: 1200, h: 900, inset: 28 })),
        mkB('⊞ Table Grid', 'Insert precision framed table art grid', () => insertDesignComponent('table-grid', window._gcPartCfg || { w: 1200, h: 900, inset: 28, rows: 4, cols: 4 }))
      ),
    ]);
    mkGrp('Geometric Logo Starters', () => [
      mkRow(
        mkB('◎ Flower of Life', '7-circle sacred geometry wireframe ready for Snip & Fill Space', () => insertLogoStarter('flower')),
        mkB('⬡ Iso Cube Lattice', 'Classic 80s/90s isometric cube wireframe logo starter', () => insertLogoStarter('isocube'))
      ),
      mkRow(
        mkB('✦ Compass Rose', '8-point star + concentric crest rings', () => insertLogoStarter('compassrose')),
        mkB('∿ Wave Medallion', 'Superformula + Polar Wave + Crest Ring (SHA-256 hashed)', () => insertLogoStarter('medallion'))
      ),
    ]);
    mkGrp('Quick Parametric Shapes', () => [
      mkRow(
        ...['superformula', 'polarwave', 'superellipse', 'ngon', 'reuleaux', 'spirograph', 'rose'].map((k) => mkB(GENERATORS[k].name.split(' ')[0], GENERATORS[k].name, () => {
          const W = getState(); const VB = W ? W.VB : [0, 0, 1600, 1600];
          const g = GENERATORS[k];
          insertPathDefs(g.build(genVals[k], VB[0] + VB[2] / 2, VB[1] + VB[3] / 2), g.name, { kind: k, formula: g.formula || k, params: clone(genVals[k]) });
        }))
      ),
      mkRow(
        ...['lissajous', 'spiral', 'wedge', 'guilloche'].map((k) => mkB(GENERATORS[k].name.split(' ')[0], GENERATORS[k].name, () => {
          const W = getState(); const VB = W ? W.VB : [0, 0, 1600, 1600];
          insertPathDefs(GENERATORS[k].build(genVals[k], VB[0] + VB[2] / 2, VB[1] + VB[3] / 2), GENERATORS[k].name);
        }))
      ),
    ]);
    mkGrp('Lab Navigation', () => [
      mkRow(
        mkB('◈ Generate', 'Open Parametric Formula Lab', () => openLabTab('gen')),
        mkB('🖌 Strokes', 'Open Hand & Art Strokes Studio (12 Corel-style brushes)', () => openLabTab('strokes'), true),
        mkB('◎ Stencils', 'Open Drafting Stencils Lab', () => openLabTab('stencils')),
        mkB('⚙ Gear Map', 'Open Inner Gear & Outer Frame Maps', () => openLabTab('gearmap'))
      ),
      mkRow(
        mkB('✳ Symmetry', 'Open Symmetry & Radial Arrays', () => openLabTab('sym')),
        mkB('◈ Morph', 'Open Shape Morph & Vector Hatching', () => openLabTab('mut')),
        mkB('📚 Layers', 'Open Unflattened Layers Manager', () => openLabTab('layers')),
        mkB('∑ Recipes', 'Open Math Formulas & SHA-256 Recipes', () => openLabTab('recipes'))
      ),
    ]);
  }

  // Wire Microsoft-style < > Ribbon Scroll buttons
  if ($('gc-rib-prev')) $('gc-rib-prev').onclick = () => { const p = $('gc-rib-pane'); if (p) p.scrollBy({ left: -260, behavior: 'smooth' }); };
  if ($('gc-rib-next')) $('gc-rib-next').onclick = () => { const p = $('gc-rib-pane'); if (p) p.scrollBy({ left: 260, behavior: 'smooth' }); };

  // Wire ribbon tabs & drawer tabs
  document.querySelectorAll('.gc-rtab').forEach((b) => {
    b.onclick = () => {
      activeRibbonTab = b.dataset.rtab;
      document.querySelectorAll('.gc-rtab').forEach((x) => x.classList.toggle('on', x === b));
      renderRibbon();
    };
  });
  document.querySelectorAll('.gc-tab').forEach((b) => {
    b.onclick = () => {
      window._gcLabViewMode = false;
      if ($('gc-lab-view')) $('gc-lab-view').classList.remove('on');
      activeTab = b.dataset.tab;
      document.querySelectorAll('.gc-tab').forEach((x) => x.classList.toggle('on', x === b));
      renderLab();
    };
  });
  $('gc-lab-toggle').onclick = () => {
    const lab = $('gc-lab');
    if (lab.classList.contains('minimized')) { lab.classList.remove('minimized'); $('gc-lab-min').textContent = '—'; }
    else lab.classList.toggle('hidden');
  };
  if ($('gc-lab-min')) {
    $('gc-lab-min').onclick = () => {
      const lab = $('gc-lab');
      const isMin = lab.classList.toggle('minimized');
      $('gc-lab-min').textContent = isMin ? '▢' : '—';
    };
  }
  $('gc-lab-x').onclick = () => $('gc-lab').classList.add('hidden');

  // Classic File / Edit / View / Arrange Menu Bar
  (function wireMenuBar() {
    const pop = $('gc-menu-pop');
    let openMenu = null;
    const closeMenu = () => {
      openMenu = null;
      if (pop) pop.style.display = 'none';
      document.querySelectorAll('.gc-mbtn').forEach((b) => b.classList.remove('on'));
    };
    const menus = {
      file: () => [
        ['New 1600×1600 Artboard', () => $('gc-new').click()],
        ['Canvas Size & Add More Space…', openCanvasDialog],
        ['Open Project (.geo.json)…', () => $('gc-load-json').click()],
        ['Save Project (.geo.json)', () => $('gc-save-json').click()],
        'sep',
        ['Import SVG…', () => $('gc-imp-svg').click()],
        ['Export Art & Clipart Studio (SVG · PNG · JPG · MD)…', () => window.GeoExport && window.GeoExport.openExportDialog(paperTone)],
        'sep',
        ['Export Vector SVG (+ Companion .md)', () => $('gc-exp-svg').click()],
        ['Export PNG (2× Paper)', () => $('gc-exp-png').click()],
        ['Export Transparent Logo/Clipart PNG (2×)', exportTransparentPng],
        ['Export High-Res JPG (2×)', () => $('gc-exp-jpg') && $('gc-exp-jpg').click()],
        ['Export Math & Geometry Spec (.md)', () => $('gc-exp-md') && $('gc-exp-md').click()],
        ['Export Full Clipart Pack (SVG + PNG + JPG + MD)', () => window.GeoExport && window.GeoExport.exportFullPack({ bgColor: paperTone })],
      ],
      edit: () => [
        ['Undo (Ctrl+Z)', () => { const W = getState(); W && W.api.undo(); }],
        ['Redo (Ctrl+Y)', () => { const W = getState(); W && W.api.redo(); }],
        'sep',
        ['Copy (Ctrl+C)', () => window.GeoTransform && window.GeoTransform.copySelected()],
        ['Cut (Ctrl+X)', () => window.GeoTransform && window.GeoTransform.cutSelected()],
        ['Paste (Ctrl+V)', () => window.GeoTransform && window.GeoTransform.pasteClipboard(false)],
        ['Paste in Place (Ctrl+Shift+V)', () => window.GeoTransform && window.GeoTransform.pasteClipboard(true)],
        ['Duplicate (Ctrl+D)', () => window.GeoTransform && window.GeoTransform.duplicateSelected()],
        'sep',
        ['⤢ Transform, Scale, Skew & Distort…', () => window.GeoTransform && window.GeoTransform.openTransformDialog()],
        ['Select All', () => { const W = getState(); if (W) W.api.pick(W.doc.items.slice()); }],
        ['Duplicate & Rotate +45°', () => window.GeoCut && window.GeoCut.quickTransform('copyrot', 45)],
        ['Copy + Flip Horizontal', () => window.GeoCut && window.GeoCut.quickTransform('copyfliph')],
        ['Copy + Flip Vertical', () => window.GeoCut && window.GeoCut.quickTransform('copyflipv')],
        'sep',
        ['Delete Selected', () => {
          const W = getState(); if (!W || !W.sel.size) return;
          W.api.push();
          W.sel.forEach((it) => { const i = W.doc.items.indexOf(it); if (i >= 0) W.doc.items.splice(i, 1); });
          W.api.pick([]);
        }],
      ],
      select: () => [
        ['Select All (Ctrl+A)', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('all')],
        ['Invert Selection', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('invert')],
        ['Select Every 2nd (Alternating)', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('every2')],
        ['Select Every 3rd', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('every3')],
        ['Delete Every Other Selected', () => window.GeoVectorPro && window.GeoVectorPro.deleteEveryOther(2)],
        'sep',
        ['Select Same Stroke Color', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('stroke')],
        ['Select Same Fill Color', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('fill')],
        ['Select Same Stroke Weight', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('weight')],
        'sep',
        ['Select All Open Lines / Arcs', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('open')],
        ['Select All Closed Shapes', () => window.GeoVectorPro && window.GeoVectorPro.selectBy('closed')],
        'sep',
        ['Save Current Selection Group', () => window.GeoVectorPro && window.GeoVectorPro.saveSelectionGroup()],
        ['Separate Compound / Ungroup All', () => window.GeoVectorPro && window.GeoVectorPro.separateSubpathsAndUngroup()],
      ],
      view: () => [
        ...(window.GeoWorkspace ? [[`${window.GeoWorkspace.mode === 'essentials' ? '✓ ' : ''}Workspace: Essentials (Illustrator-style)`, () => window.GeoWorkspace.setMode('essentials')], [`${window.GeoWorkspace.mode === 'classic' ? '✓ ' : ''}Workspace: GeoCraft classic`, () => window.GeoWorkspace.setMode('classic')], ...(window.GeoWorkspace.mode === 'essentials' ? [[`${window.GeoWorkspace.ribbon ? '✓ ' : ''}Show the ribbon`, () => window.GeoWorkspace.toggleRibbon()]] : []), 'sep'] : []),
        ...(window.GeoSymbols ? [['Symbols panel', () => (window.GeoWorkspace && window.GeoWorkspace.mode === 'essentials' ? window.GeoWorkspace.openPanel('gc-sy-panel') : window.GeoSymbols.show())]] : []),
        ...(window.GeoSwatches ? [['Swatches panel', () => (window.GeoWorkspace && window.GeoWorkspace.mode === 'essentials' ? window.GeoWorkspace.openPanel('gc-sw-panel') : window.GeoSwatches.show())]] : []),
        ['Fit Canvas to Window', () => { const W = getState(); W && W.api.fitView(); }],
        [cleanView ? '✓ Clean Art View' : 'Clean Art View (Hide Guides)', toggleCleanView],
        'sep',
        ['Toggle Screen Rulers & 0,0', () => { if (window.GeoRulers) window.GeoRulers.setVisible(!window.GeoRulers.state.visible); }],
        ['Reset (0,0) Origin to Top-Left', () => { if (window.GeoRulers) window.GeoRulers.setOrigin(0, 0); }],
        ['Center (0,0) Origin on Artboard', () => { const W = getState(); const VB = W ? W.VB : [0, 0, 800, 800]; if (window.GeoRulers) window.GeoRulers.setOrigin(VB[0] + VB[2] / 2, VB[1] + VB[3] / 2); }],
        'sep',
        ...['px', 'in', 'mm', 'cm', 'pt'].map((u) => [`${window.GeoRulers && window.GeoRulers.state.unit === u ? '✓ ' : ''}Units: ${u}`, () => window.GeoRulers && window.GeoRulers.setUnit(u)]),
      ],
      arrange: () => [
        ['Center Art on Artboard', centerArtOnBoard],
        ['Align Selected to Shared Center', () => window.GeoCut && window.GeoCut.alignSelected('center')],
        ['Align Selected Horizontal', () => window.GeoCut && window.GeoCut.alignSelected('h')],
        ['Align Selected Vertical', () => window.GeoCut && window.GeoCut.alignSelected('v')],
        'sep',
        ['Add Logo Badge Ring', () => window.GeoCut && window.GeoCut.addBadgeRing(false)],
        ['Add Double Crest Ring', () => window.GeoCut && window.GeoCut.addBadgeRing(true)],
        ['4-Stage Square Progression Sheet', () => window.GeomVirtualTools && window.GeomVirtualTools.runSquareProgressionSheet()],
      ],
    };
    document.querySelectorAll('.gc-mbtn').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const k = btn.dataset.menu;
        if (openMenu === k) return closeMenu();
        openMenu = k;
        document.querySelectorAll('.gc-mbtn').forEach((b) => b.classList.toggle('on', b === btn));
        pop.innerHTML = '';
        (menus[k] ? menus[k]() : []).forEach((item) => {
          if (item === 'sep') { const d = document.createElement('div'); d.className = 'gc-msep'; pop.appendChild(d); return; }
          const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-mitem'; b.textContent = item[0];
          b.onclick = () => { closeMenu(); item[1](); };
          pop.appendChild(b);
        });
        const r = btn.getBoundingClientRect();
        pop.style.left = r.left + 'px'; pop.style.top = (r.bottom + 2) + 'px';
        pop.style.display = 'block';
      };
    });
    document.addEventListener('pointerdown', (e) => {
      if (openMenu && !pop.contains(e.target) && !e.target.closest('.gc-mbtn')) closeMenu();
    });
    if ($('gc-ruler-readout')) {
      const order = ['px', 'in', 'mm', 'cm', 'pt'];
      $('gc-ruler-readout').onclick = () => {
        if (!window.GeoRulers) return;
        const next = order[(order.indexOf(window.GeoRulers.state.unit) + 1) % order.length];
        window.GeoRulers.setUnit(next);
      };
    }
  })();

  $('gc-new').onclick = () => {
    if (!confirm('Clear the canvas and start a fresh 1600×1600 baseline geometric artboard?')) return;
    startCanvas(1600, 1600, '');
    toast('Started fresh 1600×1600 canvas (0.10 fine pencil).');
  };
  $('gc-imp-svg').onclick = () => $('gc-svg-in').click();
  $('gc-svg-in').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const txt = await f.text();
      const docXml = new DOMParser().parseFromString(txt, 'image/svg+xml');
      const svgEl = docXml.querySelector('svg');
      if (!svgEl) return toast('Not a valid SVG file.');
      const vbAttr = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      const vb = vbAttr.length === 4 && vbAttr[2] > 0 ? vbAttr : [0, 0, parseFloat(svgEl.getAttribute('width')) || 800, parseFloat(svgEl.getAttribute('height')) || 800];
      const W = getState();
      // 100% Lossless round-trip restore if SVG contains <metadata id="geocraft-layers">
      const lossless = W && window.GeoExport && window.GeoExport.restoreLosslessSvg(svgEl, W);
      if (lossless) {
        toast(`Restored ${lossless.count} lossless layer(s) from ${f.name}${lossless.hidden ? ` (${lossless.hidden} hidden retained)` : ''}${lossless.recipes ? ` + ${lossless.recipes} math recipe(s)` : ''}!`);
        return;
      }
      const imported = window.ABD_vector.readArt({ vb, css: '', body: svgEl.innerHTML });
      if (W && imported.items.length) {
        const restored = window.GeoExport ? window.GeoExport.restoreRecipesFromSvg(svgEl, imported.items) : 0;
        W.api.push();
        W.doc.defs = (W.doc.defs || '') + (imported.defs || '');
        W.doc.items.push(...imported.items);
        W.api.pick(imported.items);
        toast(`Imported ${imported.items.length} editable object(s) from ${f.name}${restored ? ` (+${restored} math recipe${restored > 1 ? 's' : ''} restored!)` : '.'}`);
      }
    } catch (err) { toast('Import failed: ' + err.message); }
  };
  function centerArtOnBoard() {
    const W = getState();
    if (!W || !W.doc || !W.doc.items.length) return toast('No artwork on canvas to center.');
    const targets = selectedList().length ? selectedList() : W.doc.items;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    targets.forEach((it) => {
      const b = W.api.bbOf(it);
      if (b) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    });
    if (!isFinite(x0)) return;
    const cx = W.VB[0] + W.VB[2] / 2, cy = W.VB[1] + W.VB[3] / 2;
    const dx = cx - (x0 + x1) / 2, dy = cy - (y0 + y1) / 2;
    W.api.push();
    targets.forEach((it) => W.api.xform(it, W.api.tr(dx, dy)));
    W.api.draw();
    toast(`Centered ${targets.length} item(s) on artboard.`);
  }

  function toggleCleanView() {
    const W = getState();
    const VT = window.GeomVirtualTools;
    if (!cleanView) {
      cleanSaved = { grid: gridMode, tool: VT && VT.state.active ? VT.state.active : null };
      cleanView = true;
      gridMode = 'none';
      if (window.GeoRulers) window.GeoRulers.setVisible(false);
      if (VT && VT.state.active) VT.setTool(null);
      if (W) { W.api.pick([]); W.api.draw(); }
      toast('Clean Art View ON — grids, rulers & drafting tools hidden.');
    } else {
      cleanView = false;
      gridMode = cleanSaved.grid || 'square';
      if (window.GeoRulers) window.GeoRulers.setVisible(true);
      if (W) W.api.draw();
      if (VT && cleanSaved.tool) VT.setTool(cleanSaved.tool);
      toast('Clean Art View OFF — drafting guides restored.');
    }
    const btn = $('gc-clean-view');
    if (btn) btn.classList.toggle('pri', cleanView);
    renderRibbon();
  }

  function exportTransparentPng() {
    const W = getState(); if (!W) return;
    const [, , w, h] = W.VB;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (b) downloadBlob(b, 'geocraft-logo-transparent.png'); toast('Exported geocraft-logo-transparent.png (2× transparent)'); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fullSvgString());
  }

  if ($('gc-clean-view')) $('gc-clean-view').onclick = toggleCleanView;
  if ($('gc-exp-logo')) $('gc-exp-logo').onclick = exportTransparentPng;
  if ($('gc-math-toggle')) $('gc-math-toggle').onclick = () => window.GeoMathInspector && window.GeoMathInspector.toggleDialog();

  $('gc-exp-svg').onclick = () => {
    if (window.GeoExport) return window.GeoExport.exportSvgWithOptionalMd({ bgColor: paperTone, withMd: true });
    downloadBlob(new Blob([fullSvgString()], { type: 'image/svg+xml' }), 'geocraft-drawing.svg');
    toast('Exported geocraft-drawing.svg');
  };
  $('gc-exp-png').onclick = () => {
    if (window.GeoExport) return window.GeoExport.exportPng({ transparent: false, bgColor: paperTone || '#ffffff', scale: 2 });
    const W = getState(); if (!W) return;
    const [, , w, h] = W.VB;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
      const ctx = c.getContext('2d'); ctx.fillStyle = paperTone || '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (b) downloadBlob(b, 'geocraft-drawing.png'); toast('Exported geocraft-drawing.png (2×)'); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fullSvgString());
  };
  if ($('gc-exp-jpg')) $('gc-exp-jpg').onclick = () => window.GeoExport && window.GeoExport.exportJpg({ bgColor: paperTone || '#ffffff', scale: 2 });
  if ($('gc-exp-md')) $('gc-exp-md').onclick = () => window.GeoExport && window.GeoExport.exportMdOnly({});
  if ($('gc-exp-pack')) $('gc-exp-pack').onclick = () => window.GeoExport && window.GeoExport.openExportDialog(paperTone);
  $('gc-save-json').onclick = () => {
    const W = getState(); if (!W) return;
    const payload = { app: 'GeoCraft', version: 1, vb: W.VB, gridMode, gridStep, paperTone, doc: W.doc };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'geocraft-project.geo.json');
    toast('Saved geocraft-project.geo.json');
  };
  $('gc-load-json').onclick = () => $('gc-json-in').click();
  $('gc-json-in').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || !data.doc || !Array.isArray(data.doc.items)) return toast('Not a valid GeoCraft project file.');
      const W = getState();
      if (W) { W.api.push(); W.doc = data.doc; W.api.fitView(); toast('Loaded ' + f.name); }
    } catch (err) { toast('Load failed: ' + err.message); }
  };

  // Non-Destructive Canvas Size & Directional Workspace Expander (#gc-canvas-dlg)
  let canvasDlg = null;
  function expandCanvas(dl, dt, dr, db) {
    const W = getState(); if (!W || !W.api.setViewBox) return;
    const [x, y, w, h] = W.VB;
    const nw = Math.max(200, Math.round(w + dl + dr));
    const nh = Math.max(200, Math.round(h + dt + db));
    // Keep existing artwork cleanly shifted if expanding Left or Top so canvas origin stays tidy at (0,0)
    if (dl || dt) {
      W.api.push();
      W.doc.items.forEach((it) => W.api.xform(it, W.api.tr(dl, dt)));
    }
    W.api.setViewBox([x, y, nw, nh]);
    if (window.GeoRulers) window.GeoRulers.drawRulers();
    toast(`Canvas expanded to ${nw} × ${nh} px (all artwork preserved!).`);
    if (canvasDlg && canvasDlg.style.display !== 'none') renderCanvasDlg();
  }
  function setCanvasSize(nw, nh, centerArt) {
    const W = getState(); if (!W || !W.api.setViewBox) return;
    const [, , ow, oh] = W.VB;
    const w = Math.max(200, Math.round(nw)), h = Math.max(200, Math.round(nh));
    if (centerArt && (w !== ow || h !== oh)) {
      W.api.push();
      W.doc.items.forEach((it) => W.api.xform(it, W.api.tr((w - ow) / 2, (h - oh) / 2)));
    }
    W.api.setViewBox([0, 0, w, h]);
    if (window.GeoRulers) window.GeoRulers.drawRulers();
    toast(`Canvas resized to ${w} × ${h} px.`);
    if (canvasDlg && canvasDlg.style.display !== 'none') renderCanvasDlg();
  }
  function fitCanvasToAllArt(pad = 60) {
    const W = getState(); if (!W || !W.doc.items.length || !W.api.setViewBox) return toast('No artwork to fit.');
    const b = W.api.bbOf(W.doc.items);
    if (!b) return;
    const nw = Math.max(400, Math.round(b.w + pad * 2));
    const nh = Math.max(400, Math.round(b.h + pad * 2));
    const dx = Math.round(pad - b.x), dy = Math.round(pad - b.y);
    W.api.push();
    W.doc.items.forEach((it) => W.api.xform(it, W.api.tr(dx, dy)));
    W.api.setViewBox([0, 0, nw, nh]);
    if (window.GeoRulers) window.GeoRulers.drawRulers();
    toast(`Expanded canvas to fit all artwork (${nw} × ${nh} px)!`);
    if (canvasDlg && canvasDlg.style.display !== 'none') renderCanvasDlg();
  }
  function renderCanvasDlg() {
    if (!canvasDlg) {
      canvasDlg = document.createElement('div');
      canvasDlg.id = 'gc-canvas-dlg';
      canvasDlg.style.cssText = 'position:fixed;top:186px;left:50%;transform:translateX(-50%);z-index:660;width:360px;background:#2f3743;color:#eef2f7;border:1px solid #60a5fa;border-radius:10px;box-shadow:0 16px 44px rgba(0,0,0,.5);display:none;flex-direction:column;overflow:hidden;font:11.5px system-ui';
      document.body.appendChild(canvasDlg);
    }
    const W = getState();
    const cw = W ? Math.round(W.VB[2]) : 800, ch = W ? Math.round(W.VB[3]) : 800;
    canvasDlg.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 11px;background:#262d37;border-bottom:1px solid #475569"><strong style="color:#93c5fd">⊞ Add More Canvas &amp; Artboard Size (${cw}×${ch} px)</strong><button type="button" class="gc-btn sm" id="gc-cv-x">✕</button></div>`
      + `<div style="padding:10px;display:grid;gap:9px">`
      + `<div class="gc-sec"><div class="gc-sec-t">Quick Expand (Keep Artwork Intact)</div>`
      + `<div class="gc-grid2"><button type="button" class="gc-btn pri" id="gc-cv-all200">+200px All Sides</button><button type="button" class="gc-btn pri" id="gc-cv-all400">+400px All Sides</button></div>`
      + `<div class="gc-grid2"><button type="button" class="gc-btn" id="gc-cv-l">← +200px Left</button><button type="button" class="gc-btn" id="gc-cv-r">+200px Right →</button><button type="button" class="gc-btn" id="gc-cv-t">↑ +200px Top</button><button type="button" class="gc-btn" id="gc-cv-b">↓ +200px Bottom</button></div>`
      + `<button type="button" class="gc-btn" id="gc-cv-fitart" style="justify-content:center">⛶ Expand Canvas to Fit All Artwork (+60px)</button></div>`
      + `<div class="gc-sec"><div class="gc-sec-t">Studio Presets &amp; Custom Size (px)</div>`
      + `<div class="gc-grid3"><button type="button" class="gc-btn sm pri" data-cvp="1600,1600">1600×1600</button><button type="button" class="gc-btn sm" data-cvp="2400,2400">2400×2400</button><button type="button" class="gc-btn sm" data-cvp="3200,3200">3200×3200</button><button type="button" class="gc-btn sm" data-cvp="1920,1080">1920×1080</button><button type="button" class="gc-btn sm" data-cvp="800,800">800×800</button><button type="button" class="gc-btn sm" data-cvp="2550,3300">Letter 300</button></div>`
      + `<div style="display:flex;align-items:center;gap:6px"><label class="gc-in-lbl">W:<input type="number" class="gc-num" id="gc-cv-w" value="${cw}" min="200" max="8000" step="50" style="width:68px"></label><label class="gc-in-lbl">H:<input type="number" class="gc-num" id="gc-cv-h" value="${ch}" min="200" max="8000" step="50" style="width:68px"></label><button type="button" class="gc-btn pri" id="gc-cv-apply" style="flex:1;justify-content:center">Apply Size</button></div></div>`
      + `</div>`;
    canvasDlg.querySelector('#gc-cv-x').onclick = () => { canvasDlg.style.display = 'none'; };
    canvasDlg.querySelector('#gc-cv-all200').onclick = () => expandCanvas(200, 200, 200, 200);
    canvasDlg.querySelector('#gc-cv-all400').onclick = () => expandCanvas(400, 400, 400, 400);
    canvasDlg.querySelector('#gc-cv-l').onclick = () => expandCanvas(200, 0, 0, 0);
    canvasDlg.querySelector('#gc-cv-r').onclick = () => expandCanvas(0, 0, 200, 0);
    canvasDlg.querySelector('#gc-cv-t').onclick = () => expandCanvas(0, 200, 0, 0);
    canvasDlg.querySelector('#gc-cv-b').onclick = () => expandCanvas(0, 0, 0, 200);
    canvasDlg.querySelector('#gc-cv-fitart').onclick = () => fitCanvasToAllArt(60);
    canvasDlg.querySelectorAll('[data-cvp]').forEach((b) => {
      b.onclick = () => { const [pw, ph] = b.dataset.cvp.split(',').map(Number); setCanvasSize(pw, ph, true); };
    });
    canvasDlg.querySelector('#gc-cv-apply').onclick = () => {
      setCanvasSize(+canvasDlg.querySelector('#gc-cv-w').value, +canvasDlg.querySelector('#gc-cv-h').value, true);
    };
  }
  function openCanvasDialog() {
    renderCanvasDlg();
    canvasDlg.style.display = canvasDlg.style.display === 'flex' ? 'none' : 'flex';
  }
  if ($('gc-sub-canvas')) $('gc-sub-canvas').onclick = openCanvasDialog;
  if ($('gc-sel-info')) { $('gc-sel-info').style.cursor = 'pointer'; $('gc-sel-info').onclick = openCanvasDialog; }

  // Wire Contextual Selection Sub-Bar (#gc-subbar) & PressCraft/ABDCraft Bottom Status Bar (#gc-statusbar)
  (function wireSubbarAndStatus() {
    const applySubTransform = (field, val) => {
      const W = getState();
      if (!W || !W.sel.size || !isFinite(val)) return;
      const sel = [...W.sel];
      const b = W.api.bbOf(sel);
      if (!b) return;
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      W.api.push();
      if (field === 'x') sel.forEach((it) => W.api.xform(it, W.api.tr(val - b.x, 0)));
      else if (field === 'y') sel.forEach((it) => W.api.xform(it, W.api.tr(0, val - b.y)));
      else if (field === 'w' && val > 2 && b.w > 0.5) {
        const f = val / b.w;
        sel.forEach((it) => W.api.xform(it, W.api.sc(f, lockRatio ? f : 1, cx, cy)));
      }
      else if (field === 'h' && val > 2 && b.h > 0.5) {
        const f = val / b.h;
        sel.forEach((it) => W.api.xform(it, W.api.sc(lockRatio ? f : 1, f, cx, cy)));
      }
      else if (field === 'scale' && val >= 5 && val <= 500) {
        const f = val / 100;
        sel.forEach((it) => W.api.xform(it, W.api.sc(f, f, cx, cy)));
        toast(`Scaled ${sel.length} object(s) to ${r2(val)}% from center (${Math.round(cx)}, ${Math.round(cy)}).`);
      }
      W.api.draw();
    };
    if ($('gc-sub-x')) $('gc-sub-x').onchange = (e) => applySubTransform('x', +e.target.value);
    if ($('gc-sub-y')) $('gc-sub-y').onchange = (e) => applySubTransform('y', +e.target.value);
    if ($('gc-sub-w')) $('gc-sub-w').onchange = (e) => applySubTransform('w', +e.target.value);
    if ($('gc-sub-h')) $('gc-sub-h').onchange = (e) => applySubTransform('h', +e.target.value);
    if ($('gc-sub-ratio')) $('gc-sub-ratio').onclick = () => {
      lockRatio = !lockRatio;
      $('gc-sub-ratio').classList.toggle('pri', lockRatio);
      $('gc-sub-ratio').textContent = lockRatio ? '🔗' : '⛓‍💥';
      toast(lockRatio ? 'Aspect Ratio LOCKED (proportional resize on W/H & handles).' : 'Aspect Ratio UNLOCKED (hold Ctrl or Shift to keep proportional).');
    };
    if ($('gc-sub-scale')) $('gc-sub-scale').onchange = (e) => {
      const v = +e.target.value;
      if (isFinite(v) && v >= 5 && v <= 500 && v !== 100) applySubTransform('scale', v);
      e.target.value = '100';
    };
    if ($('gc-sub-sc-dn')) $('gc-sub-sc-dn').onclick = () => applySubTransform('scale', 90);
    if ($('gc-sub-sc-up')) $('gc-sub-sc-up').onclick = () => applySubTransform('scale', 110);
    if ($('gc-sub-stroke')) $('gc-sub-stroke').oninput = (e) => applySwatchColor(e.target.value, false);
    if ($('gc-sub-fill')) $('gc-sub-fill').oninput = (e) => applySwatchColor(e.target.value, true);
    if ($('gc-sub-nofill')) $('gc-sub-nofill').onclick = () => applySwatchColor('none', true);
    if ($('gc-sub-wire')) $('gc-sub-wire').onclick = () => {
      const on = document.body.classList.toggle('gc-wireframe');
      $('gc-sub-wire').classList.toggle('pri', on);
      toast(on ? 'Wireframe Draft View ON (pure construction lines).' : 'Wireframe Draft View OFF.');
    };
    const syncAnchorBtns = () => {
      const allOn = showCenters && showObjPoints && showBgPoints;
      if ($('gc-sub-centers')) {
        $('gc-sub-centers').textContent = showCenters ? '⊕ Centers ✓' : '⊕ Centers';
        $('gc-sub-centers').classList.toggle('pri', showCenters);
      }
      if ($('gc-st-pts-all')) $('gc-st-pts-all').classList.toggle('pri', allOn);
      if ($('gc-st-pts-center')) $('gc-st-pts-center').classList.toggle('pri', showCenters);
      if ($('gc-st-pts-obj')) $('gc-st-pts-obj').classList.toggle('pri', showObjPoints);
      if ($('gc-st-pts-bg')) $('gc-st-pts-bg').classList.toggle('pri', showBgPoints);
      const W = getState(); if (W && W.api) W.api.draw();
    };
    if ($('gc-sub-centers')) $('gc-sub-centers').onclick = () => {
      showCenters = !showCenters; syncAnchorBtns();
      toast(showCenters ? 'Central Anchor Points ON.' : 'Central Anchor Points OFF.');
    };
    if ($('gc-st-pts-center')) $('gc-st-pts-center').onclick = () => {
      showCenters = !showCenters; syncAnchorBtns();
      toast(showCenters ? 'Central Anchor Points ON.' : 'Central Anchor Points OFF.');
    };
    if ($('gc-st-pts-obj')) $('gc-st-pts-obj').onclick = () => {
      showObjPoints = !showObjPoints; syncAnchorBtns();
      toast(showObjPoints ? 'Object↔Object Connection Points ON (amber ◆).' : 'Object↔Object Connection Points OFF.');
    };
    if ($('gc-st-pts-bg')) $('gc-st-pts-bg').onclick = () => {
      showBgPoints = !showBgPoints; syncAnchorBtns();
      toast(showBgPoints ? 'Object↔Background Grid/Guide Connection Points ON (cyan ●).' : 'Object↔Background Grid/Guide Connection Points OFF.');
    };
    if ($('gc-st-pts-all')) $('gc-st-pts-all').onclick = () => {
      const next = !(showCenters && showObjPoints && showBgPoints);
      showCenters = next; showObjPoints = next; showBgPoints = next;
      syncAnchorBtns();
      toast(next ? 'ALL Anchor & Connection Points ON (Centers + Obj↔Obj + Obj↔Grid)!' : 'All Anchor & Connection Point overlays OFF.');
    };
    if ($('gc-sub-pin')) $('gc-sub-pin').onclick = () => window.GeoPin && window.GeoPin.setActive();
    if ($('gc-sub-xform')) $('gc-sub-xform').onclick = () => window.GeoTransform && window.GeoTransform.openTransformDialog();
    if ($('gc-sub-snip')) $('gc-sub-snip').onclick = () => {
      if (window.GeoCut) {
        window.GeoCut.setTrimMode();
        $('gc-sub-snip').classList.toggle('pri', window.GeoCut.isTrimActive());
        renderRibbon();
      }
    };
    if ($('gc-sub-paint')) $('gc-sub-paint').onclick = () => {
      if (window.GeoVectorPro) {
        window.GeoVectorPro.setMode('paint');
        $('gc-sub-paint').classList.toggle('pri', window.GeoVectorPro.getMode() === 'paint');
      }
    };
    if ($('gc-sub-wave')) $('gc-sub-wave').onclick = () => {
      if (window.GeoWave) {
        window.GeoWave.setActive();
        $('gc-sub-wave').classList.toggle('pri', window.GeoWave.isActive());
      }
    };
    if ($('gc-sub-ext')) $('gc-sub-ext').onclick = () => {
      if (window.GeoExtAnchors) {
        window.GeoExtAnchors.setActive();
        $('gc-sub-ext').classList.toggle('pri', window.GeoExtAnchors.isActive());
      }
    };
    if ($('gc-sub-brush')) $('gc-sub-brush').onclick = () => {
      openLabTab('strokes');
      if (window.GeoBrush) {
        $('gc-sub-brush').classList.toggle('pri', window.GeoBrush.isActive());
      }
    };
    if ($('gc-sub-sym')) $('gc-sub-sym').onclick = () => {
      if (window.GeoSymmetry) {
        window.GeoSymmetry.setActive();
        $('gc-sub-sym').classList.toggle('pri', window.GeoSymmetry.isActive());
      }
    };
    if ($('gc-sub-fractal')) $('gc-sub-fractal').onclick = () => {
      openLabTab('fractal');
    };
    if ($('gc-sub-filters')) $('gc-sub-filters').onclick = () => {
      window._gcLayersSub = 'filters';
      openLabTab('layers');
    };
    if ($('gc-sub-nodes')) $('gc-sub-nodes').onclick = () => {
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
      if (window.GeomVirtualTools && window.GeomVirtualTools.state.active) window.GeomVirtualTools.setTool(null);
      const W = getState(); if (W && W.api.setTool) { W.api.setTool('a'); toast('Direct Node & Segment Editor (A) — drag any node or curve handle to modify segments.'); }
    };
    if ($('gc-sub-snap')) $('gc-sub-snap').onclick = () => {
      const W = getState(); if (!W || !W.api.toggleSnap) return;
      const on = W.api.toggleSnap();
      $('gc-sub-snap').textContent = on ? 'Snap ✓' : 'Snap';
      $('gc-sub-snap').classList.toggle('pri', on);
    };
    if ($('gc-sub-mz')) $('gc-sub-mz').onclick = () => {
      const W = getState(); if (!W || !W.api.toggleMergeZones) return;
      const on = W.api.toggleMergeZones();
      $('gc-sub-mz').classList.toggle('pri', on);
    };
    const doUndo = () => { const W = getState(); if (W && W.api) { W.api.undo(); renderLab(); } };
    const doRedo = () => { const W = getState(); if (W && W.api) { W.api.redo(); renderLab(); } };
    if ($('gc-sub-undo')) $('gc-sub-undo').onclick = doUndo;
    if ($('gc-sub-redo')) $('gc-sub-redo').onclick = doRedo;
    if ($('gc-top-undo')) $('gc-top-undo').onclick = doUndo;
    if ($('gc-top-redo')) $('gc-top-redo').onclick = doRedo;
    if ($('gc-sub-units')) $('gc-sub-units').onchange = (e) => { if (window.GeoRulers) window.GeoRulers.setUnit(e.target.value); };
    if ($('gc-sub-origin')) $('gc-sub-origin').onclick = () => {
      const W = getState(), VB = W ? W.VB : [0, 0, 800, 800];
      if (!window.GeoRulers) return;
      if (window.GeoRulers.state.originX === 0 && window.GeoRulers.state.originY === 0) window.GeoRulers.setOrigin(VB[0] + VB[2] / 2, VB[1] + VB[3] / 2);
      else window.GeoRulers.setOrigin(0, 0);
    };
    if ($('gc-sub-fit')) $('gc-sub-fit').onclick = () => { const W = getState(); W && W.api.fitView(); };
    if ($('gc-st-fit')) $('gc-st-fit').onclick = () => { const W = getState(); W && W.api.fitView(); };
    if ($('gc-st-zout')) $('gc-st-zout').onclick = () => { const W = getState(); if (W && W.api.getZoomPct) W.api.setZoomPct(Math.max(20, W.api.getZoomPct() - 15)); };
    if ($('gc-st-zin')) $('gc-st-zin').onclick = () => { const W = getState(); if (W && W.api.getZoomPct) W.api.setZoomPct(Math.min(300, W.api.getZoomPct() + 15)); };
    if ($('gc-st-zoom-sl')) $('gc-st-zoom-sl').oninput = (e) => { const W = getState(); if (W && W.api.setZoomPct) W.api.setZoomPct(+e.target.value); };

    const paperNames = { '#ffffff': 'White Paper', '#dcc39c': 'Tan Kraft', '#14171c': 'Black Sketch', '#0f2a4a': 'Blueprint' };
    setInterval(() => {
      const W = getState(); if (!W) return;
      const sel = [...W.sel];
      const b = sel.length ? W.api.bbOf(sel) : null;
      if ($('gc-sel-info')) {
        $('gc-sel-info').textContent = sel.length
          ? `${sel.length} selected (${b ? `${Math.round(b.w)}×${Math.round(b.h)} px` : '—'})`
          : `Artboard ${W.VB[2]}×${W.VB[3]} px`;
      }
      const activeEl = document.activeElement;
      if (b) {
        if ($('gc-sub-x') && activeEl !== $('gc-sub-x')) $('gc-sub-x').value = Math.round(b.x);
        if ($('gc-sub-y') && activeEl !== $('gc-sub-y')) $('gc-sub-y').value = Math.round(b.y);
        if ($('gc-sub-w') && activeEl !== $('gc-sub-w')) $('gc-sub-w').value = Math.round(b.w);
        if ($('gc-sub-h') && activeEl !== $('gc-sub-h')) $('gc-sub-h').value = Math.round(b.h);
      }
      if ($('gc-sub-units') && window.GeoRulers && activeEl !== $('gc-sub-units')) $('gc-sub-units').value = window.GeoRulers.state.unit;

      // Status Bar Telemetry
      const VT = window.GeomVirtualTools;
      const GC = window.GeoCut;
      const VP = window.GeoVectorPro;
      const GW = window.GeoWave;
      const GE = window.GeoExtAnchors;
      const GB = window.GeoBrush;
      const GS = window.GeoSymmetry;
      const modeEl = $('gc-st-mode'), hintEl = $('gc-st-hint');
      if (modeEl && hintEl) {
        if (GS && GS.isActive()) {
          modeEl.textContent = `✳ Symmetry (${GS.state.mode.toUpperCase()}${GS.state.autoMirror ? ' LIVE' : ''})`;
          hintEl.textContent = 'Drag green Symmetry Hub anywhere · Click Mirror Selected Now or toggle Auto-Mirror LIVE for real-time kaleidoscope drawing';
        } else if (GB && GB.isActive()) {
          const bp = (GB.BRUSH_PRESETS && GB.BRUSH_PRESETS[GB.state.preset]) ? GB.BRUSH_PRESETS[GB.state.preset].name : GB.state.preset;
          modeEl.textContent = GB.state.drawMode ? `🖌 Hand Stroke (${bp} LIVE)` : `✒ Art Stroke (${bp})`;
          hintEl.textContent = GB.state.drawMode
            ? 'Draw directly on canvas with mouse/stylus (slow = swell, fast = taper) — commits immediately as editable SVG vector!'
            : 'Adjust Brush Library, Size/Bristles/Texture & Pressure Curve live · Click Apply to Selected or Draw Hand Stroke';
        } else if (GE && GE.isActive()) {
          modeEl.textContent = `⊕ External Anchors (${GE.state.anchors.length})`;
          hintEl.textContent = 'Drag external anchors anywhere (Shift=15° snap) · Mirror Inline · Orbit Unconfined · Tangent Beams · Arc Bridges · Stamp Satellites';
        } else if (GW && GW.isActive()) {
          modeEl.textContent = `∿ Waveform Follow (${GW.state.waveType})`;
          hintEl.textContent = 'Drag gold/cyan spine chain points to bend waveform live · Click Commit Wave or Commit as Arch Chain';
        } else if (VP && VP.getMode() === 'paint') {
          modeEl.textContent = '🖌 Live Paint — Fill Spaces';
          hintEl.textContent = 'Click inside ANY enclosed space between lines or shapes to turn it into an editable filled vector shape';
        } else if (VP && VP.getMode() === 'knife') {
          modeEl.textContent = '🔪 Knife Slice';
          hintEl.textContent = 'Drag a cut line across ANY objects or lines to slice them into separate selectable, morphable pieces';
        } else if (GC && GC.isTrimActive()) {
          modeEl.textContent = '✂ Precision Trim';
          hintEl.textContent = 'Click any segment to snip · Shift+Click to isolate ONLY that arch · Esc when done';
        } else if (VT && VT.state.active === 'spiro') {
          const sp = VT.state.spiro;
          modeEl.textContent = `◎ Spirograph (${sp.shape} / ${sp.gearShape})`;
          hintEl.textContent = 'Drag outer shape to move · Drag blue handles to resize/rotate · Drag amber dot to offset teeth · ←/→ step teeth';
        } else if (VT && VT.state.active) {
          modeEl.textContent = `◈ Virtual ${VT.state.active}`;
          hintEl.textContent = 'Drag tool body to move · Drag handles to rotate/size · Click green/blue edges or holes to ink vector paths';
        } else {
          modeEl.textContent = cleanView ? '👁 Clean Art View' : 'GeoCraft Studio';
          hintEl.textContent = 'Click to select · Drag ⊕0,0 corner to relocate zero-origin · Right-click rulers for units (px/in/mm/cm/pt)';
        }
      }
      if ($('gc-st-counts')) $('gc-st-counts').textContent = `Objects: ${W.doc.items.length} · Selected: ${sel.length}`;
      if ($('gc-st-env')) $('gc-st-env').textContent = `${paperNames[paperTone] || 'Custom Paper'} · Grid: ${gridMode} ${gridStep}px`;
      if ($('gc-st-coords') && $('gc-ruler-readout')) $('gc-st-coords').textContent = $('gc-ruler-readout').textContent;
      if (W.api.getZoomPct) {
        const z = W.api.getZoomPct();
        if ($('gc-st-zoom')) $('gc-st-zoom').textContent = z + '%';
        if ($('gc-st-zoom-sl') && activeEl !== $('gc-st-zoom-sl')) $('gc-st-zoom-sl').value = Math.max(20, Math.min(300, z));
      }
    }, 200);
  })();

  function getGridInfo() {
    const gr = window.GeoRulers && window.GeoRulers.state;
    return {
      gridMode,
      gridStep,
      originX: gr ? gr.originX : 0,
      originY: gr ? gr.originY : 0,
      marginPx: gr ? gr.marginPx : 40,
    };
  }

  function openLabTab(tabName) {
    window._gcLabViewMode = false;
    if ($('gc-lab-view')) $('gc-lab-view').classList.remove('on');
    activeTab = tabName;
    const lab = $('gc-lab');
    if (lab) lab.classList.remove('hidden', 'minimized');
    document.querySelectorAll('.gc-tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === tabName));
    renderLab();
  }
  if ($('gc-lab-view')) {
    $('gc-lab-view').onclick = () => {
      window._gcLabViewMode = !window._gcLabViewMode;
      $('gc-lab-view').classList.toggle('on', window._gcLabViewMode);
      const lab = $('gc-lab');
      if (lab) lab.classList.remove('hidden', 'minimized');
      renderLab();
    };
  }

  // ------------------------------------------------------------------ Lower-Right Line Weight Dialog (0.05 / 0.10 Fine Pencil Default)
  window._gcCrispHairline = true;
  function lineWeightLabel(v) {
    if (v <= 0.06) return 'Hairline .05';
    if (v <= 0.15) return 'Fine Pencil';
    if (v <= 0.35) return 'Tech Pen';
    if (v <= 0.65) return 'Draft Ink';
    if (v <= 1.5) return 'Medium';
    if (v <= 3.0) return 'Bold';
    return 'Heavy';
  }
  function syncLineWeightUI(v) {
    const val = Math.max(0.05, Math.min(40, Math.round(Number(v) * 100) / 100 || 0.05));
    if ($('gc-lw-badge')) $('gc-lw-badge').textContent = `${val.toFixed(val < 1 ? 2 : 1)} px`;
    if ($('gc-lw-mode')) $('gc-lw-mode').textContent = lineWeightLabel(val);
    if ($('gc-lw-sl') && document.activeElement !== $('gc-lw-sl')) $('gc-lw-sl').value = Math.min(8, val);
    if ($('gc-lw-num') && document.activeElement !== $('gc-lw-num')) $('gc-lw-num').value = val;
    document.querySelectorAll('#gc-lw-presets .gc-lw-pre').forEach((b) => {
      b.classList.toggle('on', Math.abs(parseFloat(b.dataset.sw) - val) < 0.015);
    });
  }
  function applyLineWeight(v, silent) {
    const val = Math.max(0.05, Math.min(40, Math.round(Number(v) * 100) / 100 || 0.05));
    const st = getState();
    if (st) {
      if (st.paint) st.paint.sw = val;
      if (st.sel && st.sel.size) {
        st.api.push();
        const applyItem = (it) => {
          if (it.t === 'path') it.sw = val;
          else if (it.t === 'g' && it.kids) it.kids.forEach(applyItem);
        };
        st.sel.forEach(applyItem);
        st.api.draw();
      }
    }
    syncLineWeightUI(val);
    if (!silent) toast(`Line Weight: ${val.toFixed(val < 1 ? 2 : 1)} px (${lineWeightLabel(val)})`);
  }
  (function bindLineWeightDialog() {
    const dlg = $('gc-lw-dlg'), hd = $('gc-lw-drag');
    if (!dlg) return;
    document.querySelectorAll('#gc-lw-presets .gc-lw-pre').forEach((b) => {
      b.onclick = () => applyLineWeight(parseFloat(b.dataset.sw));
    });
    if ($('gc-lw-sl')) $('gc-lw-sl').oninput = (e) => applyLineWeight(parseFloat(e.target.value), true);
    if ($('gc-lw-num')) $('gc-lw-num').onchange = (e) => applyLineWeight(parseFloat(e.target.value));
    if ($('gc-lw-min')) $('gc-lw-min').onclick = () => {
      const m = dlg.classList.toggle('minimized');
      $('gc-lw-min').textContent = m ? '+' : '—';
    };
    if ($('gc-lw-crisp')) $('gc-lw-crisp').onclick = () => {
      window._gcCrispHairline = !window._gcCrispHairline;
      $('gc-lw-crisp').classList.toggle('pri', window._gcCrispHairline);
      $('gc-lw-crisp').textContent = window._gcCrispHairline ? '✦ Crisp Hairline ✓' : 'True Scale';
      const st = getState(); if (st) st.api.draw();
      toast(window._gcCrispHairline ? 'Crisp Hairline ON — .05/.10 pencil lines stay razor-sharp at any zoom.' : 'True Scale ON — stroke widths scale 1:1 with zoom.');
    };
    if (hd) {
      let dragging = false, dx = 0, dy = 0;
      hd.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        dragging = true;
        const r = dlg.getBoundingClientRect();
        dlg.style.right = 'auto'; dlg.style.bottom = 'auto';
        dlg.style.left = r.left + 'px'; dlg.style.top = r.top + 'px';
        dx = e.clientX - r.left; dy = e.clientY - r.top;
        hd.setPointerCapture(e.pointerId);
      });
      hd.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        dlg.style.left = Math.max(4, Math.min(window.innerWidth - 100, e.clientX - dx)) + 'px';
        dlg.style.top = Math.max(138, Math.min(window.innerHeight - 60, e.clientY - dy)) + 'px';
      });
      hd.addEventListener('pointerup', () => { dragging = false; });
    }
    syncLineWeightUI(0.05);
    if ($('gc-plugins-btn')) $('gc-plugins-btn').onclick = () => {
      if (window.GeoStyles && window.GeoStyles.openPluginsMenu) window.GeoStyles.openPluginsMenu($('gc-plugins-btn'));
    };
    if ($('gc-sub-cpick')) $('gc-sub-cpick').onclick = async (e) => {
      const st = getState();
      if (!st || !window.GeoStyles) return;
      const asFill = !!e.shiftKey;
      const cur = asFill ? (st.paint.fill && st.paint.fill !== 'none' ? st.paint.fill : '#0d9488') : (st.paint.stroke || '#077568');
      const hex = await window.GeoStyles.pickColor(cur, asFill ? 'Craft Colour Picker → Fill' : 'Craft Colour Picker → Stroke');
      if (!hex) return;
      if (asFill) { st.paint.fill = hex; if ($('gc-sub-fill')) $('gc-sub-fill').value = hex; }
      else { st.paint.stroke = hex; if ($('gc-sub-stroke')) $('gc-sub-stroke').value = hex; }
      if (st.sel && st.sel.size) {
        st.api.push();
        st.sel.forEach((it) => { if (it.t === 'path') { if (asFill) it.fill = hex; else it.stroke = hex; } });
        st.api.draw();
      }
      toast(`${asFill ? 'Fill' : 'Stroke'} → ${hex} (Craft Colour Picker)`);
    };
  })();

  window.GeoCraft = { toast, renderRibbon, renderLab, openLabTab, applyLineWeight, getGridInfo, isRatioLocked: () => lockRatio, getObjectCenterAnchors, getAllShapeVertexAnchors, getRelativeDrawingAnchors, snapToRelativeAnchor, getAllSnapPoints, snapPoint };
  window.GeomCraft = window.GeoCraft;

  // Boot — Doubled 1600×1600 baseline resolution (exact 1:1 ratio) + ultra-fine 0.10 pencil default
  renderLab();
  startCanvas(1600, 1600);
  renderRibbon();
})();

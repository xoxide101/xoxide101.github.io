/* GeoCraft Live Math Inspector & Ctrl-Segment Cycler (js/geom-math-inspector.js)
 * Floating, draggable, dockable & minimizable dialog showing complete mathematical details for:
 *   1. PAGE     — artboard viewBox, tight artwork bounds, total perimeter/nodes/objects, SHA-256 IDs & all recipes
 *   2. OBJECT   — selected object's bounds, center, perimeter, area, formula, SHA-256 Recipe/Art IDs & variables
 *   3. SEGMENT  — exact single segment endpoints, cubic Bézier handles, parametric B(t) equation, arc length,
 *                 tangent angle, midpoint, curvature κ & radius of curvature R
 * Segment Selection & Rotation:
 *   - Ctrl+Click any path on canvas to select the exact segment under the cursor
 *   - Tap Ctrl by itself (standalone Ctrl key press) while an object is selected to rotate through its segments (1/N -> 2/N -> ...) */
(function () {
  'use strict';

  const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const r3 = (v) => Math.round((Number(v) || 0) * 1000) / 1000;
  const getW = () => window.ABD_vector && window.ABD_vector.state;
  const toast = (m) => { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(m); };

  const state = {
    open: false,
    minimized: false,
    dock: 'right', // 'float' | 'left' | 'right'
    tab: 'page',   // 'page' | 'object' | 'segment'
    seg: null,     // { item, si, ni } — currently highlighted single segment
  };

  let dlg = null, boundSv = null;

  // ---- Cubic Bézier & Line Math Utilities ----
  function evalBez(a, b, t) {
    const u = 1 - t;
    return [
      u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
      u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
    ];
  }
  function evalBezDeriv(a, b, t) {
    const u = 1 - t;
    return [
      3 * u * u * (a.ox - a.x) + 6 * u * t * (b.ix - a.ox) + 3 * t * t * (b.x - b.ix),
      3 * u * u * (a.oy - a.y) + 6 * u * t * (b.iy - a.oy) + 3 * t * t * (b.y - b.iy),
    ];
  }
  function evalBezDeriv2(a, b, t) {
    const u = 1 - t;
    return [
      6 * u * (b.ix - 2 * a.ox + a.x) + 6 * t * (b.x - 2 * b.ix + a.ox),
      6 * u * (b.iy - 2 * a.oy + a.y) + 6 * t * (b.y - 2 * b.iy + a.oy),
    ];
  }
  function isLineSeg(a, b) {
    return Math.hypot(a.ox - a.x, a.oy - a.y) < 0.05 && Math.hypot(b.ix - b.x, b.iy - b.y) < 0.05;
  }
  function segArcLen(a, b, steps = 24) {
    if (isLineSeg(a, b)) return Math.hypot(b.x - a.x, b.y - a.y);
    let len = 0, prev = [a.x, a.y];
    for (let i = 1; i <= steps; i++) {
      const p = evalBez(a, b, i / steps);
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
    return len;
  }
  function getItemSegments(it) {
    const segs = [];
    if (!it || it.t !== 'path' || !Array.isArray(it.sub)) return segs;
    it.sub.forEach((sp, si) => {
      const s = sp.s;
      if (!Array.isArray(s) || s.length < 2) return;
      const count = sp.c ? s.length : s.length - 1;
      for (let ni = 0; ni < count; ni++) {
        segs.push({ item: it, si, ni, a: s[ni], b: s[(ni + 1) % s.length], closed: !!sp.c });
      }
    });
    return segs;
  }
  function pathMetrics(it) {
    const segs = getItemSegments(it);
    let perim = 0, area2 = 0;
    segs.forEach((sg) => {
      perim += segArcLen(sg.a, sg.b, 16);
      if (sg.closed) {
        const steps = isLineSeg(sg.a, sg.b) ? 1 : 12;
        let prev = [sg.a.x, sg.a.y];
        for (let i = 1; i <= steps; i++) {
          const p = evalBez(sg.a, sg.b, i / steps);
          area2 += prev[0] * p[1] - p[0] * prev[1];
          prev = p;
        }
      }
    });
    return { segCount: segs.length, perim, area: Math.abs(area2) / 2 };
  }
  function analyzeSegment(sg) {
    const { a, b } = sg;
    const linear = isLineSeg(a, b);
    const chord = Math.hypot(b.x - a.x, b.y - a.y);
    const arcLen = segArcLen(a, b, 32);
    const mid = evalBez(a, b, 0.5);
    const d0 = evalBezDeriv(a, b, 0);
    const d5 = evalBezDeriv(a, b, 0.5);
    const d1 = evalBezDeriv(a, b, 1);
    const dd5 = evalBezDeriv2(a, b, 0.5);
    const dx = b.x - a.x, dy = b.y - a.y;
    const angDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const t5Deg = (Math.atan2(d5[1], d5[0]) * 180) / Math.PI;
    const speed5 = Math.hypot(d5[0], d5[1]);
    const cross5 = d5[0] * dd5[1] - d5[1] * dd5[0];
    const kappa = speed5 > 1e-6 ? cross5 / (speed5 * speed5 * speed5) : 0;
    const radiusCurv = Math.abs(kappa) > 1e-6 ? Math.abs(1 / kappa) : Infinity;
    const slope = Math.abs(dx) > 1e-5 ? (dy / dx) : Infinity;
    return { linear, chord, arcLen, mid, dx, dy, angDeg, t5Deg, d0, d1, kappa, radiusCurv, slope };
  }

  function toArt(W, e) {
    const ctm = W.sv.getScreenCTM && W.sv.getScreenCTM();
    if (ctm) {
      const pt = W.sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(ctm.inverse());
      return { x: p.x, y: p.y };
    }
    return null;
  }

  function distToSeg(p, a, b) {
    const steps = isLineSeg(a, b) ? 1 : 20;
    let best = Infinity;
    let prev = [a.x, a.y];
    for (let i = 1; i <= steps; i++) {
      const q = evalBez(a, b, i / steps);
      const vx = q[0] - prev[0], vy = q[1] - prev[1];
      const l2 = vx * vx + vy * vy;
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((p.x - prev[0]) * vx + (p.y - prev[1]) * vy) / l2)) : 0;
      const d = Math.hypot(p.x - (prev[0] + vx * t), p.y - (prev[1] + vy * t));
      if (d < best) best = d;
      prev = q;
    }
    return best;
  }

  function getActiveSegObject() {
    if (!state.seg) return null;
    const W = getW();
    if (!W || !W.doc.items.includes(state.seg.item)) { state.seg = null; return null; }
    const segs = getItemSegments(state.seg.item);
    const idx = segs.findIndex((s) => s.si === state.seg.si && s.ni === state.seg.ni);
    if (idx < 0) { state.seg = null; return null; }
    return { seg: segs[idx], idx, total: segs.length, all: segs };
  }

  function rotateSegment(dir = 1) {
    const W = getW();
    if (!W) return false;
    let target = (state.seg && W.doc.items.includes(state.seg.item)) ? state.seg.item : null;
    if (!target && W.sel && W.sel.size) target = [...W.sel].find((it) => it.t === 'path');
    if (!target) target = (W.doc.items || []).slice().reverse().find((it) => !it.hide && it.t === 'path');
    if (!target) { toast('Select a vector path to inspect its segments.'); return false; }
    const segs = getItemSegments(target);
    if (!segs.length) return false;
    let cur = state.seg && state.seg.item === target
      ? segs.findIndex((s) => s.si === state.seg.si && s.ni === state.seg.ni)
      : -1;
    const nextIdx = cur < 0 ? 0 : (cur + dir + segs.length) % segs.length;
    const chosen = segs[nextIdx];
    state.seg = { item: target, si: chosen.si, ni: chosen.ni };
    if (!W.sel || !W.sel.has(target)) W.api.pick([target]);
    state.tab = 'segment';
    W.api.draw();
    if (state.open) renderDialog();
    const info = analyzeSegment(chosen);
    toast(`Segment ${nextIdx + 1}/${segs.length} (${info.linear ? 'Line' : 'Bézier'}) · L = ${r2(info.arcLen)} px · θ = ${r2(info.angDeg)}°`);
    return true;
  }

  function clearSegment() {
    state.seg = null;
    const W = getW(); if (W && W.api) W.api.draw();
    if (state.open) renderDialog();
  }

  // ---- On-Canvas Highlight Overlay for Selected Single Segment ----
  function extraGuides(W, u) {
    const cur = getActiveSegObject();
    if (!cur) return '';
    const { seg, idx, total } = cur;
    const { a, b } = seg;
    const info = analyzeSegment(seg);
    const dStr = info.linear
      ? `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`
      : `M${r2(a.x)} ${r2(a.y)}C${r2(a.ox)} ${r2(a.oy)} ${r2(b.ix)} ${r2(b.iy)} ${r2(b.x)} ${r2(b.y)}`;
    let s = '<g id="gc-seg-highlight" pointer-events="none">';
    // Bright glow under-stroke + crisp amber/cyan segment highlight
    s += `<path d="${dStr}" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="${9 * u}" stroke-linecap="round"/>`;
    s += `<path d="${dStr}" fill="none" stroke="#0284c7" stroke-width="${3.4 * u}" stroke-linecap="round"/>`;
    // Bézier control arms if curved
    if (!info.linear) {
      s += `<line x1="${r2(a.x)}" y1="${r2(a.y)}" x2="${r2(a.ox)}" y2="${r2(a.oy)}" stroke="#8b5cf6" stroke-width="${1.4 * u}" stroke-dasharray="${4 * u} ${2 * u}"/>`;
      s += `<line x1="${r2(b.x)}" y1="${r2(b.y)}" x2="${r2(b.ix)}" y2="${r2(b.iy)}" stroke="#8b5cf6" stroke-width="${1.4 * u}" stroke-dasharray="${4 * u} ${2 * u}"/>`;
      s += `<circle cx="${r2(a.ox)}" cy="${r2(a.oy)}" r="${4 * u}" fill="#a78bfa" stroke="#fff" stroke-width="${1.2 * u}"/>`;
      s += `<circle cx="${r2(b.ix)}" cy="${r2(b.iy)}" r="${4 * u}" fill="#a78bfa" stroke="#fff" stroke-width="${1.2 * u}"/>`;
    }
    // Start P0 (Emerald) & End P3 (Crimson) markers
    s += `<circle cx="${r2(a.x)}" cy="${r2(a.y)}" r="${6 * u}" fill="#10b981" stroke="#fff" stroke-width="${2 * u}"/>`;
    s += `<circle cx="${r2(b.x)}" cy="${r2(b.y)}" r="${6 * u}" fill="#e11d48" stroke="#fff" stroke-width="${2 * u}"/>`;
    // Silver math pill at segment midpoint
    const txt = `Seg ${idx + 1}/${total} · L=${r2(info.arcLen)}px · θ=${r2(info.angDeg)}°`;
    const pw = Math.max(168, txt.length * 6.8) * u;
    s += `<rect x="${r2(info.mid[0] - pw / 2)}" y="${r2(info.mid[1] - 25 * u)}" width="${r2(pw)}" height="${r2(19 * u)}" rx="${4.5 * u}" fill="#cbd5e1" fill-opacity="0.96" stroke="#0284c7" stroke-width="${1.5 * u}"/>`;
    s += `<text x="${r2(info.mid[0])}" y="${r2(info.mid[1] - 12 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">${txt}</text>`;
    s += '</g>';
    return s;
  }

  // ---- Ctrl+Click Segment Pick & Standalone Ctrl Tap to Rotate Segments ----
  function bindEvents() {
    const W = getW();
    if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;

    // 1. Ctrl+Click on canvas selects the exact single segment under cursor!
    W.sv.addEventListener('pointerdown', (e) => {
      if (!e.ctrlKey || e.button !== 0) return;
      if (window.GeoCut && window.GeoCut.isTrimActive && window.GeoCut.isTrimActive()) return;
      const p = toArt(W, e);
      if (!p) return;
      const rect = W.sv.getBoundingClientRect();
      const vb = W.sv.viewBox.baseVal;
      const tol = Math.max(14, 16 * (rect.width ? vb.width / rect.width : 1));
      // Prefer currently selected path(s), fallback to any visible path
      const pool = (W.sel && W.sel.size) ? [...W.sel].filter((it) => it.t === 'path' && !it.hide) : [];
      const candidates = pool.length ? pool : (W.doc.items || []).slice().reverse().filter((it) => it.t === 'path' && !it.hide);
      let best = null, bestD = tol;
      candidates.forEach((it) => {
        getItemSegments(it).forEach((sg, idx) => {
          const d = distToSeg(p, sg.a, sg.b);
          if (d < bestD) { bestD = d; best = { sg, idx, total: getItemSegments(it).length }; }
        });
      });
      if (!best) return;
      e.preventDefault(); e.stopPropagation();
      state.seg = { item: best.sg.item, si: best.sg.si, ni: best.sg.ni };
      if (!W.sel || !W.sel.has(best.sg.item)) W.api.pick([best.sg.item]);
      state.tab = 'segment';
      if (!state.open) openDialog('segment');
      else renderDialog();
      W.api.draw();
      const info = analyzeSegment(best.sg);
      toast(`Selected Segment ${best.idx + 1}/${best.total} · L = ${r2(info.arcLen)} px · θ = ${r2(info.angDeg)}°`);
    }, true);

    // 2. Standalone Ctrl tap (press & release Control by itself with no combo key or mouse drag)
    //    rotates smoothly through the selected shape's segments!
    let ctrlSolo = false;
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Control' && !e.repeat && !e.shiftKey && !e.altKey && !e.metaKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (!/INPUT|TEXTAREA|SELECT/.test(tag)) ctrlSolo = true;
      } else {
        ctrlSolo = false;
      }
      if (e.key === 'Escape' && state.seg) clearSegment();
    });
    window.addEventListener('pointerdown', () => { ctrlSolo = false; }, true);
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Control' && ctrlSolo) {
        ctrlSolo = false;
        const W2 = getW();
        if (W2 && ((W2.sel && W2.sel.size > 0) || state.seg)) {
          rotateSegment(1);
          if (!state.open) openDialog('segment');
        }
      }
    });
  }

  // ---- Build Math Report Text (for Copy / Export) ----
  function buildCurrentMathMarkdown() {
    const W = getW();
    if (!W) return '';
    if (state.tab === 'page' && window.GeoExport && window.GeoExport.buildMathMarkdown) {
      return window.GeoExport.buildMathMarkdown({ baseName: 'geocraft-page-math' });
    }
    if (state.tab === 'segment') {
      const cur = getActiveSegObject();
      if (!cur) return '# Segment Math\n\nNo segment selected.';
      const { seg, idx, total } = cur;
      const info = analyzeSegment(seg);
      return [
        `# Segment ${idx + 1} / ${total} — ${seg.item.name || 'Path'}`,
        `- **Type:** ${info.linear ? 'Straight Line Segment' : 'Cubic Bézier Curve'}`,
        `- **Start P₀:** (${r2(seg.a.x)}, ${r2(seg.a.y)})`,
        `- **End P₃:** (${r2(seg.b.x)}, ${r2(seg.b.y)})`,
        info.linear
          ? `- **Equation:** P(t) = (1−t)·(${r2(seg.a.x)}, ${r2(seg.a.y)}) + t·(${r2(seg.b.x)}, ${r2(seg.b.y)})`
          : `- **Control Handles:** C₁(${r2(seg.a.ox)}, ${r2(seg.a.oy)}), C₂(${r2(seg.b.ix)}, ${r2(seg.b.iy)})\n- **Equation:** B(t) = (1−t)³P₀ + 3(1−t)²tC₁ + 3(1−t)t²C₂ + t³P₃`,
        `- **Arc Length:** ${r2(info.arcLen)} px (${r3(info.arcLen / 96)} in · ${r2(info.arcLen * 25.4 / 96)} mm)`,
        `- **Chord / Δ:** Δx = ${r2(info.dx)}, Δy = ${r2(info.dy)}, Chord = ${r2(info.chord)} px`,
        `- **Angle θ:** ${r2(info.angDeg)}° · Midpoint Tangent: ${r2(info.t5Deg)}°`,
        `- **Curvature κ(0.5):** ${r3(info.kappa)} · Radius of Curvature R: ${isFinite(info.radiusCurv) ? r2(info.radiusCurv) + ' px' : '∞ (straight)'}`,
      ].join('\n');
    }
    const sel = (W.sel && W.sel.size) ? [...W.sel][0] : null;
    if (!sel) return '# Object Math\n\nNo object selected.';
    const b = W.api.bbOf([sel]) || { x: 0, y: 0, w: 0, h: 0 };
    const m = pathMetrics(sel);
    return [
      `# Object Math — ${sel.name || 'Shape'}`,
      `- **Bounds:** X=${r2(b.x)}, Y=${r2(b.y)}, W=${r2(b.w)} px, H=${r2(b.h)} px`,
      `- **Center:** (${r2(b.x + b.w / 2)}, ${r2(b.y + b.h / 2)})`,
      `- **Segments:** ${m.segCount} · **Perimeter:** ${r2(m.perim)} px · **Area:** ${r2(m.area)} px²`,
      sel.recipe ? `- **Formula:** ${sel.recipe.formula}\n- **Recipe ID:** ${sel.rid}\n- **Variables:** \`${JSON.stringify(sel.recipe.params)}\`` : '',
    ].filter(Boolean).join('\n');
  }

  // ---- Floating, Draggable, Dockable & Minimizable Math Inspector Dialog ----
  function ensureDialog() {
    if (dlg) return;
    dlg = document.createElement('aside');
    dlg.id = 'gc-math-dlg';
    dlg.style.cssText = 'position:fixed;top:204px;right:12px;width:360px;max-width:94vw;max-height:calc(100vh - 244px);min-height:40px;z-index:650;background:#2f3743;color:#eef2f7;border:1.5px solid #60a5fa;border-radius:9px;box-shadow:0 16px 42px rgba(0,0,0,0.46);display:none;flex-direction:column;overflow:hidden;resize:vertical;font:12px/1.35 system-ui,sans-serif;';
    document.body.appendChild(dlg);
  }

  function applyDock(mode) {
    state.dock = mode;
    if (!dlg) return;
    if (mode === 'left') {
      dlg.style.left = '52px'; dlg.style.right = 'auto'; dlg.style.top = '204px';
    } else if (mode === 'right') {
      dlg.style.right = '8px'; dlg.style.left = 'auto'; dlg.style.top = '204px';
    }
    renderDialog();
  }

  function renderDialog() {
    ensureDialog();
    if (!state.open) { dlg.style.display = 'none'; return; }
    dlg.style.display = 'flex';
    const W = getW();
    const ox = (window.GeoRulers && window.GeoRulers.state.originX) || 0;
    const oy = (window.GeoRulers && window.GeoRulers.state.originY) || 0;
    const items = (W && W.doc && W.doc.items) || [];
    const sel = (W && W.sel && W.sel.size) ? [...W.sel][0] : null;
    const curSeg = getActiveSegObject();

    let bodyHtml = '';
    if (!state.minimized) {
      if (state.tab === 'page') {
        const vb = W ? W.VB : [0, 0, 800, 800];
        let totSegs = 0, totPerim = 0, totNodes = 0;
        items.forEach((it) => {
          if (it.t === 'path') {
            const m = pathMetrics(it);
            totSegs += m.segCount; totPerim += m.perim;
            if (Array.isArray(it.sub)) it.sub.forEach((sp) => { totNodes += (sp.s ? sp.s.length : 0); });
          }
        });
        const bundle = window.GeoExport && window.GeoExport.collectMathBundle ? window.GeoExport.collectMathBundle(W, {}) : null;
        bodyHtml = `
          <div class="gc-sec">
            <div class="gc-sec-t">Page Geometry &amp; Measurements</div>
            <div style="font:700 11px/1.55 ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border-radius:6px;padding:7px 9px;display:grid;gap:2px">
              <div>Artboard: <strong>${vb[2]} × ${vb[3]} px</strong> (${r2(vb[2] / 96)}" × ${r2(vb[3] / 96)}" · ${r2(vb[2] * 25.4 / 96)}×${r2(vb[3] * 25.4 / 96)} mm)</div>
              <div>Origin (0,0): (${ox}, ${oy}) · Objects: ${items.length} · Segments: ${totSegs} · Nodes: ${totNodes}</div>
              <div>Total Vector Length: <strong>${r2(totPerim)} px</strong> (${r2(totPerim * 25.4 / 96)} mm)</div>
              ${bundle ? `<div>Art ID: <code>${bundle.masterArtId.slice(0, 14)}</code> · Bundle: <code>${bundle.bundleRecipeId.slice(0, 14)}</code></div>` : ''}
            </div>
          </div>
          <div class="gc-sec">
            <div class="gc-sec-t">Page Parametric Formulas (${items.filter((i) => i.recipe).length})</div>
            ${items.filter((i) => i.recipe).length
              ? items.filter((i) => i.recipe).map((it) => `
                  <div style="background:#232a34;border:1px solid #475569;border-radius:5px;padding:5px 7px;font:10.5px/1.4 ui-monospace,Consolas,monospace">
                    <div style="color:#7dd3fc;font-weight:700">${it.name || it.recipe.kind}</div>
                    <div style="color:#fde68a">${it.recipe.formula || ''}</div>
                    <div style="color:#c4b5fd">Recipe #${String(it.rid || '').slice(0, 12)} · ${Object.entries(it.recipe.params || {}).slice(0, 6).map(([k, v]) => `${k}=${v}`).join(', ')}</div>
                  </div>`).join('')
              : '<div style="font-size:11px;color:#b0bccb">No parametric generator formulas on page yet (basic vector primitives present).</div>'}
          </div>
        `;
      } else if (state.tab === 'object') {
        if (!sel) {
          bodyHtml = '<div class="gc-sec" style="text-align:center;color:#cbd5e1;padding:18px 10px">Click any shape on the canvas to inspect its complete object math.</div>';
        } else {
          const b = W.api.bbOf([sel]) || { x: 0, y: 0, w: 0, h: 0 };
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          const m = pathMetrics(sel);
          bodyHtml = `
            <div class="gc-sec">
              <div class="gc-sec-t">Selected Object: ${sel.name || 'Vector Path'}</div>
              <div style="font:700 11px/1.55 ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border-radius:6px;padding:7px 9px;display:grid;gap:2px">
                <div>Bounds: X=${r2(b.x - ox)}, Y=${r2(b.y - oy)}, W=${r2(b.w)}, H=${r2(b.h)} px</div>
                <div>Physical: ${r2(b.w / 96)}" × ${r2(b.h / 96)}" (${r2(b.w * 25.4 / 96)} × ${r2(b.h * 25.4 / 96)} mm)</div>
                <div>Center Anchor: (${r2(cx - ox)}, ${r2(cy - oy)}) · Segments: ${m.segCount}</div>
                <div>Perimeter: <strong>${r2(m.perim)} px</strong> · Area: <strong>${r2(m.area)} px²</strong></div>
                <div>Stroke: ${sel.stroke || 'none'} (${r2(sel.sw || 0)}px) · Fill: ${sel.fill || 'none'} (${sel.fr || 'nonzero'})</div>
              </div>
              <button type="button" class="gc-btn sm pri" id="gcm-go-seg" style="justify-content:center">◈ Inspect / Rotate Segments (${m.segCount}) — or tap Ctrl</button>
            </div>
            ${sel.recipe ? `
              <div class="gc-sec">
                <div class="gc-sec-t">Parametric Math Recipe</div>
                <div style="font:11px/1.45 ui-monospace,Consolas,monospace;color:#fde68a;background:#1e242d;padding:6px 8px;border-radius:5px;border:1px solid #475569">${sel.recipe.formula || sel.recipe.kind}</div>
                <div style="font:10.5px ui-monospace,Consolas,monospace;color:#c4b5fd">Recipe ID: ${String(sel.rid || '').slice(0, 16)} · Art ID: ${String(sel.aid || '').slice(0, 16)}</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font:10.5px ui-monospace,Consolas,monospace">
                  ${Object.entries(sel.recipe.params || {}).map(([k, v]) => `<div style="background:#232a34;padding:3px 6px;border-radius:4px;border:1px solid #3c4858"><span style="color:#93c5fd">${k}:</span> <strong>${v}</strong></div>`).join('')}
                </div>
              </div>` : ''}
          `;
        }
      } else {
        // Segment tab
        if (!curSeg) {
          bodyHtml = `
            <div class="gc-sec" style="display:grid;gap:8px;text-align:center;padding:12px">
              <div style="color:#cbd5e1;font-size:11.5px"><strong>Ctrl + Click</strong> any edge/curve on the canvas — or <strong>tap Ctrl by itself</strong> — to select &amp; rotate through individual segments!</div>
              <button type="button" class="gc-btn pri" id="gcm-pick-first" style="justify-content:center">◈ Select First Segment</button>
            </div>
          `;
        } else {
          const { seg, idx, total } = curSeg;
          const info = analyzeSegment(seg);
          bodyHtml = `
            <div class="gc-sec">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:5px">
                <button type="button" class="gc-btn sm" id="gcm-prev">◀ Prev</button>
                <strong style="color:#7dd3fc;font-size:11.5px">Segment ${idx + 1} / ${total} (${info.linear ? 'Line' : 'Cubic Bézier'})</strong>
                <button type="button" class="gc-btn sm pri" id="gcm-next">Next ▶</button>
              </div>
              <div style="font:700 11px/1.55 ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;border-radius:6px;padding:7px 9px;display:grid;gap:2px">
                <div>Start P₀: (${r2(seg.a.x - ox)}, ${r2(seg.a.y - oy)}) → End P₃: (${r2(seg.b.x - ox)}, ${r2(seg.b.y - oy)})</div>
                ${info.linear ? '' : `<div>Handles: C₁(${r2(seg.a.ox - ox)}, ${r2(seg.a.oy - oy)}) · C₂(${r2(seg.b.ix - ox)}, ${r2(seg.b.iy - oy)})</div>`}
                <div>Arc Length: <strong>${r2(info.arcLen)} px</strong> (${r2(info.arcLen * 25.4 / 96)} mm · ${r3(info.arcLen / 96)}")</div>
                <div>Δx = ${r2(info.dx)}, Δy = ${r2(info.dy)} · Chord = ${r2(info.chord)} px</div>
                <div>Angle θ: <strong>${r2(info.angDeg)}°</strong> · Mid Tangent: ${r2(info.t5Deg)}°</div>
                <div>Midpoint B(0.5): (${r2(info.mid[0] - ox)}, ${r2(info.mid[1] - oy)})</div>
                <div>Curvature κ: ${r3(info.kappa)} · Radius R: ${isFinite(info.radiusCurv) ? r2(info.radiusCurv) + ' px' : '∞ (straight)'}</div>
              </div>
              <div style="font:10.5px/1.4 ui-monospace,Consolas,monospace;color:#fde68a;background:#1e242d;padding:6px 8px;border-radius:5px;border:1px solid #475569">
                ${info.linear
                  ? `P(t) = (1−t)·(${r2(seg.a.x)}, ${r2(seg.a.y)}) + t·(${r2(seg.b.x)}, ${r2(seg.b.y)}) · m = ${isFinite(info.slope) ? r3(info.slope) : '∞'}`
                  : `B(t) = (1−t)³P₀ + 3(1−t)²tC₁ + 3(1−t)t²C₂ + t³P₃`}
              </div>
              <div style="font-size:10.5px;color:#9fb0c6;display:flex;justify-content:space-between;align-items:center">
                <span>Tip: Tap <strong>Ctrl</strong> alone to rotate segments</span>
                <button type="button" class="gc-btn sm" id="gcm-clear-seg">Clear Highlight</button>
              </div>
            </div>
          `;
        }
      }
    }

    dlg.innerHTML = `
      <div class="gc-lab-hd" id="gcm-drag" style="cursor:move">
        <strong style="color:#93c5fd">∑ Math Inspector</strong>
        <div class="gc-hd-acts">
          <button type="button" class="gc-btn sm${state.dock === 'left' ? ' on' : ''}" id="gcm-dock-l" title="Dock Left">◧</button>
          <button type="button" class="gc-btn sm${state.dock === 'right' ? ' on' : ''}" id="gcm-dock-r" title="Dock Right">◨</button>
          <button type="button" class="gc-btn sm" id="gcm-min" title="${state.minimized ? 'Expand' : 'Minimize'}">${state.minimized ? '▢' : '—'}</button>
          <button type="button" class="gc-btn sm" id="gcm-x" title="Close Math Inspector">✕</button>
        </div>
      </div>
      ${state.minimized ? '' : `
        <div class="gc-tabs">
          <button type="button" class="gc-tab${state.tab === 'page' ? ' on' : ''}" data-mtab="page">Page</button>
          <button type="button" class="gc-tab${state.tab === 'object' ? ' on' : ''}" data-mtab="object">Object</button>
          <button type="button" class="gc-tab${state.tab === 'segment' ? ' on' : ''}" data-mtab="segment">Segment${curSeg ? ` (${curSeg.idx + 1}/${curSeg.total})` : ''}</button>
        </div>
        <div class="gc-lab-body" style="max-height:420px;overflow:auto">${bodyHtml}</div>
        <div style="display:flex;gap:6px;padding:6px 10px;background:#262e39;border-top:1px solid #475569">
          <button type="button" class="gc-btn sm" id="gcm-copy" style="flex:1;justify-content:center">📋 Copy Math (.md)</button>
          <button type="button" class="gc-btn sm pri" id="gcm-rotate" style="flex:1;justify-content:center" title="Rotate through segments of selected object (or tap Ctrl)">↻ Next Segment</button>
        </div>
      `}
    `;

    // Wire header actions + drag
    dlg.querySelector('#gcm-dock-l').onclick = () => applyDock('left');
    dlg.querySelector('#gcm-dock-r').onclick = () => applyDock('right');
    dlg.querySelector('#gcm-min').onclick = () => { state.minimized = !state.minimized; renderDialog(); };
    dlg.querySelector('#gcm-x').onclick = () => closeDialog();

    const dragHd = dlg.querySelector('#gcm-drag');
    dragHd.onpointerdown = (e) => {
      if (e.target.closest('button')) return;
      const r = dlg.getBoundingClientRect();
      const ox0 = e.clientX - r.left, oy0 = e.clientY - r.top;
      state.dock = 'float';
      const mv = (ev) => {
        dlg.style.left = Math.max(4, Math.min(window.innerWidth - 120, ev.clientX - ox0)) + 'px';
        dlg.style.top = Math.max(28, Math.min(window.innerHeight - 60, ev.clientY - oy0)) + 'px';
        dlg.style.right = 'auto';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        const rr = dlg.getBoundingClientRect();
        if (rr.left < 40) applyDock('left');
        else if (window.innerWidth - rr.right < 40) applyDock('right');
      };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
    };

    if (!state.minimized) {
      dlg.querySelectorAll('[data-mtab]').forEach((b) => {
        b.onclick = () => { state.tab = b.getAttribute('data-mtab'); renderDialog(); };
      });
      if (dlg.querySelector('#gcm-go-seg')) dlg.querySelector('#gcm-go-seg').onclick = () => rotateSegment(1);
      if (dlg.querySelector('#gcm-pick-first')) dlg.querySelector('#gcm-pick-first').onclick = () => rotateSegment(1);
      if (dlg.querySelector('#gcm-prev')) dlg.querySelector('#gcm-prev').onclick = () => rotateSegment(-1);
      if (dlg.querySelector('#gcm-next')) dlg.querySelector('#gcm-next').onclick = () => rotateSegment(1);
      if (dlg.querySelector('#gcm-clear-seg')) dlg.querySelector('#gcm-clear-seg').onclick = clearSegment;
      if (dlg.querySelector('#gcm-rotate')) dlg.querySelector('#gcm-rotate').onclick = () => rotateSegment(1);
      if (dlg.querySelector('#gcm-copy')) dlg.querySelector('#gcm-copy').onclick = () => {
        const md = buildCurrentMathMarkdown();
        if (navigator.clipboard) navigator.clipboard.writeText(md).catch(() => {});
        toast(`Copied ${state.tab.toUpperCase()} math details (.md) to clipboard!`);
      };
    }
  }

  function openDialog(tab) {
    state.open = true;
    state.minimized = false;
    if (tab) state.tab = tab;
    bindEvents();
    const btn = document.getElementById('gc-math-toggle');
    if (btn) btn.classList.add('pri');
    renderDialog();
  }

  function closeDialog() {
    state.open = false;
    const btn = document.getElementById('gc-math-toggle');
    if (btn) btn.classList.remove('pri');
    renderDialog();
  }

  function toggleDialog() {
    if (state.open) closeDialog(); else openDialog();
  }

  // Keep open Math Inspector synced with live canvas edits & selection changes
  setInterval(() => {
    bindEvents();
    if (state.open && !state.minimized) renderDialog();
  }, 450);

  window.GeoMathInspector = {
    state,
    openDialog,
    closeDialog,
    toggleDialog,
    rotateSegment,
    clearSegment,
    extraGuides,
    bindEvents,
  };
})();

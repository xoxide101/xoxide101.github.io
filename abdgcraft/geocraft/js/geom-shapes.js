/* GeoCraft Universal User Shape Library (js/geom-shapes.js)
 * - Captures ANY selected vector path/group as a normalized [-1..1] reusable User Shape
 * - Categorized by role: Shape | Stencil | Border Unit | Corner | Tile / Pattern | Brush Tip
 * - Saved internally in localStorage ('craft-geocraft-shapes') with JSON pack export/import
 * - Automatically usable everywhere: Stencils, Visual Filters (Layer Geo), Shape-Blend Strokes,
 *   Fractal followers, and Library! */
(function () {
  'use strict';

  const KEY = 'craft-geocraft-shapes';
  const ROLES = ['Shape', 'Stencil', 'Border Unit', 'Corner', 'Tile / Pattern', 'Brush Tip'];
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const r3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  const getW = () => window.ABD_vector && (window.ABD_vector.state || window.ABD_vector._state);
  const toast = (m) => {
    const t = document.getElementById('gc-toast');
    if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2800);
  };
  const lsGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };

  function loadShapes() {
    const arr = lsGet(KEY, []);
    return Array.isArray(arr) ? arr.filter((s) => s && s.id && Array.isArray(s.normPts) && s.normPts.length >= 3) : [];
  }

  function flattenItemPts(it) {
    const pts = [];
    const walk = (node) => {
      if (!node || node.hide) return;
      if (node.t === 'path' && node.sub) {
        node.sub.forEach((sp) => {
          const s = sp.s || [];
          for (let i = 0; i < s.length; i++) {
            const a = s[i], b = s[(i + 1) % s.length];
            if (!b || (i === s.length - 1 && !sp.c)) { pts.push([a.x, a.y]); continue; }
            const curvy = !(a.ox === a.x && a.oy === a.y && b.ix === b.x && b.iy === b.y);
            const steps = curvy ? 6 : 1;
            for (let k = 0; k < steps; k++) {
              const t = k / steps, u = 1 - t;
              const x = u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x;
              const y = u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y;
              pts.push([x, y]);
            }
          }
        });
      } else if (node.t === 'g' && node.kids) {
        node.kids.forEach(walk);
      }
    };
    walk(it);
    return pts;
  }

  function captureSelected(nameOpt, roleOpt) {
    const W = getW();
    if (!W) return null;
    const raw = (W.sel && W.sel.size) ? [...W.sel] : (W.doc.items.length ? [W.doc.items[W.doc.items.length - 1]] : []);
    if (!raw.length) { toast('Select or draw a shape first to save it.'); return null; }
    let pts = [];
    raw.forEach((it) => { pts = pts.concat(flattenItemPts(it)); });
    if (pts.length < 3) { toast('Selected item needs at least 3 points.'); return null; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(([x, y]) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const half = Math.max(1, Math.max(x1 - x0, y1 - y0) / 2);
    // Decimate to <= 96 clean normalized points for fast rendering in Filters/Stencils/Strokes
    const stride = Math.max(1, Math.ceil(pts.length / 96));
    const normPts = [];
    for (let i = 0; i < pts.length; i += stride) {
      normPts.push([r3((pts[i][0] - cx) / half), r3((pts[i][1] - cy) / half)]);
    }
    const cleanName = String(nameOpt || (raw[0].name && !/^Path$/i.test(raw[0].name) ? raw[0].name : '')).trim() || ('User Shape ' + (loadShapes().length + 1));
    const role = ROLES.includes(roleOpt) ? roleOpt : 'Shape';
    const item = {
      id: 'ush_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: cleanName,
      role,
      normPts,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    const list = loadShapes().filter((s) => s.name.toLowerCase() !== cleanName.toLowerCase());
    list.unshift(item);
    lsSet(KEY, list.slice(0, 80));
    toast(`Saved "${cleanName}" [${role}] to Universal Shape Library!`);
    return item;
  }

  function buildPathD(shapeOrId, cx, cy, R, rotDeg) {
    const sh = typeof shapeOrId === 'string' ? loadShapes().find((s) => s.id === shapeOrId) : shapeOrId;
    if (!sh || !sh.normPts || sh.normPts.length < 3) return '';
    const rad = ((Number(rotDeg) || 0) * Math.PI) / 180;
    const cs = Math.cos(rad), sn = Math.sin(rad);
    const pts = sh.normPts.map(([nx, ny]) => {
      const rx = nx * cs - ny * sn;
      const ry = nx * sn + ny * cs;
      return `${r2(cx + rx * R)} ${r2(cy + ry * R)}`;
    });
    return 'M' + pts.join('L') + 'Z';
  }

  function insertShapeOnCanvas(id, R) {
    const W = getW();
    if (!W) return;
    const sh = loadShapes().find((s) => s.id === id);
    if (!sh) return;
    const [vx, vy, vw, vh] = W.VB || [0, 0, 1600, 1600];
    const d = buildPathD(sh, vx + vw / 2, vy + vh / 2, R || 220, 0);
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return;
    const pnt = W.paint || { stroke: '#077568', fill: 'none', sw: 0.05 };
    W.api.push();
    const it = {
      t: 'path', sub,
      fill: pnt.fill || 'none',
      stroke: (pnt.stroke && pnt.stroke !== 'none') ? pnt.stroke : '#077568',
      sw: pnt.sw != null ? pnt.sw : 0.05,
      cap: 'round', join: 'round',
      name: `★ ${sh.name} (${sh.role})`,
    };
    W.doc.items.push(it);
    W.api.pick([it]);
    toast(`Inserted saved shape "★ ${sh.name}" (${it.sw}px)!`);
  }

  function useInFilter(id) {
    const sh = loadShapes().find((s) => s.id === id);
    if (!sh || !window.GeoFilters || !window.GeoFilters.stack) return;
    const idx = window.GeoFilters.getActiveIdx ? window.GeoFilters.getActiveIdx() : 0;
    const L = window.GeoFilters.stack[idx] || window.GeoFilters.stack[0];
    L.tileShape = 'user:' + sh.id;
    L.scope = L.scope === 'full' ? 'follow' : L.scope;
    L.on = true; L.patOn = true; L.colorOn = true;
    window.GeoFilters.renderOverlay();
    if (window.GeoCraft && window.GeoCraft.openLabTab) window.GeoCraft.openLabTab('layers');
    toast(`Filter Layer now tiling with your saved shape "★ ${sh.name}"!`);
  }

  function useInStrokeBlend(id) {
    const sh = loadShapes().find((s) => s.id === id);
    if (!sh || !window.GeoBrush) return;
    const d = buildPathD(sh, 0, 0, 100, 0);
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return;
    window.GeoBrush.state.byobItem = { t: 'path', sub, fill: '#077568', stroke: '#077568', sw: 1, name: sh.name };
    window.GeoBrush.state.byobName = sh.name;
    window.GeoBrush.state.byobStartKind = 'captured';
    window.GeoBrush.state.engine = 'byob';
    window.GeoBrush.setDrawMode(true);
    if (window.GeoCraft && window.GeoCraft.openLabTab) window.GeoCraft.openLabTab('strokes');
    toast(`Shape-Blend Stroke armed with "★ ${sh.name}" — drag on canvas to draw!`);
  }

  function deleteShape(id) {
    lsSet(KEY, loadShapes().filter((s) => s.id !== id));
    toast('Removed saved shape.');
  }

  function exportShapesJson() {
    const list = loadShapes();
    const blob = new Blob([JSON.stringify({ format: 'geocraft-user-shapes', v: 1, shapes: list }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'geocraft-user-shapes.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(`Exported ${list.length} saved user shape(s)!`);
  }

  function renderVault(host) {
    const list = loadShapes();
    const sec = document.createElement('div');
    sec.className = 'gc-sec';
    sec.id = 'gc-user-shapes-vault';
    sec.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>★ My Saved User Shapes (${list.length})</span><button type="button" class="gc-btn sm" id="gcsh-exp" style="height:19px;font-size:9px">⬇ JSON</button></div>`
      + `<div style="display:flex;gap:4px;align-items:center;margin-bottom:4px">`
      + `<input type="text" id="gcsh-name" placeholder="Shape name..." style="flex:1;height:23px;border-radius:4px;border:1px solid #526175;background:#1a2028;color:#eef2f7;padding:0 6px;font-size:10.5px">`
      + `<select id="gcsh-role" class="gc-sel" style="height:23px;font-size:9.5px">${ROLES.map((r) => `<option value="${r}">${r}</option>`).join('')}</select>`
      + `<button type="button" class="gc-btn sm pri" id="gcsh-save" style="height:23px;font-size:9.5px">+ Save</button>`
      + `</div>`
      + (list.length ? `<div style="display:grid;gap:4px;max-height:190px;overflow-y:auto" id="gcsh-list">`
        + list.map((sh) => {
          const thumbD = buildPathD(sh, 14, 14, 11, 0);
          return `<div style="display:flex;align-items:center;gap:5px;padding:3px 5px;border-radius:5px;border:1px solid #3e4a5b;background:#1b222c">`
            + `<svg width="28" height="28" viewBox="0 0 28 28" style="flex:none;background:#f8fafc;border-radius:4px"><path d="${thumbD}" fill="#0d9488" fill-opacity=".22" stroke="#077568" stroke-width="1.3"/></svg>`
            + `<div style="flex:1;min-width:0"><div style="font:700 10.5px system-ui;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sh.name}</div><div style="font-size:9px;color:#93c5fd">${sh.role}</div></div>`
            + `<button type="button" class="gc-btn sm pri" data-sh-ins="${sh.id}" style="height:20px;padding:0 5px;font-size:9px" title="Insert onto canvas">+</button>`
            + `<button type="button" class="gc-btn sm" data-sh-flt="${sh.id}" style="height:20px;padding:0 5px;font-size:9px" title="Use as Visual Filter tile">✦</button>`
            + `<button type="button" class="gc-btn sm" data-sh-stk="${sh.id}" style="height:20px;padding:0 5px;font-size:9px" title="Use in Shape-Blend Brush Stroke">🖌</button>`
            + `<button type="button" class="gc-btn sm" data-sh-del="${sh.id}" style="height:20px;padding:0 4px;font-size:9px" title="Delete">✕</button>`
            + `</div>`;
        }).join('')
        + `</div>` : `<div style="font-size:10px;color:#94a3b8">Select any drawn shape, formula, or stencil and click <b>+ Save</b>. Saved shapes work everywhere: Canvas, Visual Filters, and Shape-Blend Strokes!</div>`);

    sec.querySelector('#gcsh-save').onclick = () => {
      const nm = sec.querySelector('#gcsh-name').value;
      const rl = sec.querySelector('#gcsh-role').value;
      if (captureSelected(nm, rl) && window.GeoCraft) window.GeoCraft.renderLab();
    };
    sec.querySelector('#gcsh-exp').onclick = exportShapesJson;
    sec.querySelectorAll('[data-sh-ins]').forEach((b) => { b.onclick = () => insertShapeOnCanvas(b.dataset.shIns); });
    sec.querySelectorAll('[data-sh-flt]').forEach((b) => { b.onclick = () => useInFilter(b.dataset.shFlt); });
    sec.querySelectorAll('[data-sh-stk]').forEach((b) => { b.onclick = () => useInStrokeBlend(b.dataset.shStk); });
    sec.querySelectorAll('[data-sh-del]').forEach((b) => { b.onclick = () => { deleteShape(b.dataset.shDel); if (window.GeoCraft) window.GeoCraft.renderLab(); }; });
    host.appendChild(sec);
  }

  window.GeoShapes = {
    ROLES,
    loadShapes,
    captureSelected,
    buildPathD,
    insertShapeOnCanvas,
    useInFilter,
    useInStrokeBlend,
    deleteShape,
    exportShapesJson,
    renderVault,
  };
})();

/* GeoCraft Drafting Stencil Studio & Grooved Spiral Shape Builder (js/geom-stencils.js)
 * - 14 Classic Drafting Stencils + User-Created Custom Stencils (persisted in localStorage['geocraft_custom_stencils'])
 * - Interactive Pen-Point / Hole Builder inside any stencil (click inside preview to place custom drawing points!)
 * - Direct angled stamping at active anchor
 * - Stamp along ANY selected curve, proposed shape, or specific side of a line/shape (All/Top/Right/Bottom/Left) with tangent alignment + angle offset
 * - 1-click send any stencil + its custom pen points into Tactile Spirograph as a Grooved Outer Spiral Track OR Inner Rolling Gear! */
(function () {
  'use strict';

  const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const getW = () => window.ABD_vector && window.ABD_vector.state;
  const toast = (m) => { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(m); };
  const STORAGE_KEY = 'geocraft_custom_stencils';
  const PEN_COLORS = ['#077568', '#e11d48', '#2563eb', '#d97706', '#7c3aed', '#059669'];

  function polyD(pts, closed = true) {
    if (!pts.length) return '';
    return pts.map((p, i) => `${i ? 'L' : 'M'}${r2(p[0])} ${r2(p[1])}`).join('') + (closed ? 'Z' : '');
  }
  function regPoly(n, rx, ry, rotDeg = -90) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (rotDeg * Math.PI) / 180 + (i / n) * Math.PI * 2;
      pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    return polyD(pts, true);
  }
  function starD(n, rOut, rIn) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i / (n * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return polyD(pts, true);
  }

  // 14 Built-in Classic Translucent Drafting Stencils (centered at 0,0 with radius R)
  const BUILTIN_STENCILS = [
    { id: 'circle',   name: 'Circle',       build: (R) => { const k = R * 0.55228; return `M0 ${-R}C${k} ${-R} ${R} ${-k} ${R} 0C${R} ${k} ${k} ${R} 0 ${R}C${-k} ${R} ${-R} ${k} ${-R} 0C${-R} ${-k} ${-k} ${-R} 0 ${-R}Z`; } },
    { id: 'hex',      name: 'Hexagon',      build: (R) => regPoly(6, R, R, -90) },
    { id: 'oct',      name: 'Octagon',      build: (R) => regPoly(8, R, R, -67.5) },
    { id: 'star5',    name: '5-Pt Star',    build: (R) => starD(5, R, R * 0.42) },
    { id: 'tri',      name: 'Triangle',     build: (R) => regPoly(3, R, R, -90) },
    { id: 'diamond',  name: 'Diamond',      build: (R) => regPoly(4, R * 0.78, R, -90) },
    { id: 'iso',      name: 'Iso Ellipse',  build: (R) => { const rx = R, ry = R * 0.577, kx = rx * 0.55228, ky = ry * 0.55228; return `M0 ${-ry}C${kx} ${-ry} ${rx} ${-ky} ${rx} 0C${rx} ${ky} ${kx} ${ry} 0 ${ry}C${-kx} ${ry} ${-rx} ${ky} ${-rx} 0C${-rx} ${-ky} ${-kx} ${-ry} 0 ${-ry}Z`; } },
    { id: 'pill',     name: 'Rounded Pill', build: (R) => { const w = R * 0.95, h = R * 0.52, r = h; return `M${-w + r} ${-h}L${w - r} ${-h}A${r} ${r} 0 0 1 ${w - r} ${h}L${-w + r} ${h}A${r} ${r} 0 0 1 ${-w + r} ${-h}Z`; } },
    { id: 'petal',    name: 'Teardrop',     build: (R) => `M0 ${-R}C${R * 0.82} ${-R * 0.15} ${R * 0.72} ${R} 0 ${R}C${-R * 0.72} ${R} ${-R * 0.82} ${-R * 0.15} 0 ${-R}Z` },
    { id: 'shield',   name: 'Logo Shield',  build: (R) => `M0 ${-R}L${R * 0.82} ${-R * 0.65}L${R * 0.75} ${R * 0.15}C${R * 0.65} ${R * 0.68} ${R * 0.25} ${R * 0.92} 0 ${R}C${-R * 0.25} ${R * 0.92} ${-R * 0.65} ${R * 0.68} ${-R * 0.75} ${R * 0.15}L${-R * 0.82} ${-R * 0.65}Z` },
    { id: 'arch',     name: 'French Arch',  build: (R) => `M${-R * 0.85} ${R * 0.6}C${-R * 0.85} ${-R * 0.9} ${R * 0.85} ${-R * 0.9} ${R * 0.85} ${R * 0.6}C${R * 0.45} ${R * 0.1} ${-R * 0.45} ${R * 0.1} ${-R * 0.85} ${R * 0.6}Z` },
    { id: 'cross',    name: 'Draft Cross',  build: (R) => { const a = R * 0.34, b = R * 0.96; return polyD([[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a]], true); } },
    { id: 'crescent', name: 'Crescent',     build: (R) => `M${R * 0.28} ${-R * 0.92}A${R} ${R} 0 1 0 ${R * 0.28} ${R * 0.92}A${R * 0.72} ${R * 0.72} 0 1 1 ${R * 0.28} ${-R * 0.92}Z` },
    { id: 'gear',     name: 'Gear Wheel',   build: (R) => { const pts = [], n = 12; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2; const rad = (i % 4 === 0 || i % 4 === 1) ? R : R * 0.78; pts.push([Math.cos(a) * rad, Math.sin(a) * rad]); } return polyD(pts, true); } },
  ];

  function loadCustomStencils() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveCustomStencils(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  const state = {
    activeId: 'petal',
    size: 36,
    angle: 0,
    count: 12,
    side: 'all',           // 'all' | 'top' | 'right' | 'bottom' | 'left'
    placement: 'outside',  // 'outside' | 'on' | 'inside'
    attach: 'base',        // 'base' | 'tip' | 'center' | 'pt1'
    orient: 'outward',     // 'outward' | 'inward' | 'tangent' | 'upright'
    lean: 0,               // -75..+75° lean forward/backward around the curve
    spacingMode: 'no-overlap', // 'no-overlap' | 'overlap' | 'fixed'
    overlapPct: 30,        // 10..75% overlap when spacingMode === 'overlap'
    normalOff: 0,
    grooveSide: 'all',
    ringColor: '#077568',  // choosable color for newly placed points / rings
    ringScale: 62,         // % radius for ring presets & proportional point scaling (15..125%)
    padGrid: true,         // show & snap to background square grid inside #gcs-point-pad
    connectMode: 'arc',    // 'off' | 'arc' (smooth Bezier arc/curve) | 'poly' (closed polygon)
    points: [              // User-placed drawing/pen points inside the stencil (normalized -1..1) with per-point color!
      { nx: 0.62, ny: 0, color: '#077568' },
    ],
  };

  // Build smooth Catmull-Rom -> Cubic Bezier SVG path through an array of [x, y] points
  function smoothCurveD(pts, closed) {
    if (pts.length < 2) return '';
    if (pts.length === 2) return `M${r2(pts[0][0])} ${r2(pts[0][1])}L${r2(pts[1][0])} ${r2(pts[1][1])}`;
    const n = pts.length;
    const at = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += `C${r2(c1x)} ${r2(c1y)} ${r2(c2x)} ${r2(c2y)} ${r2(p2[0])} ${r2(p2[1])}`;
    }
    return closed ? d + 'Z' : d;
  }

  function buildInnerPointsD(R) {
    if (state.points.length < 2 || state.connectMode === 'off') return '';
    const pts = state.points.map((pt) => [pt.nx * R, pt.ny * R]);
    if (state.connectMode === 'poly') return polyD(pts, pts.length >= 3);
    return smoothCurveD(pts, false);
  }

  function stampInnerPointsShape() {
    const W = getW();
    if (!W) return;
    if (state.points.length < 2) return toast('Place at least 2 points inside the stencil pad first.');
    const mode = state.connectMode === 'off' ? 'arc' : state.connectMode;
    const pts = state.points.map((pt) => [pt.nx * state.size, pt.ny * state.size]);
    const d = mode === 'poly' ? polyD(pts, pts.length >= 3) : smoothCurveD(pts, false);
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return;
    let cx = W.VB[0] + W.VB[2] / 2, cy = W.VB[1] + W.VB[3] / 2;
    if (W.sel && W.sel.size) {
      const b = W.api.bbOf([...W.sel]);
      if (b) { cx = b.x + b.w / 2; cy = b.y + b.h / 2; }
    }
    W.api.push();
    const it = {
      t: 'path',
      sub,
      fill: 'none',
      stroke: state.ringColor || (state.points[0] && state.points[0].color) || '#077568',
      sw: (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05,
      cap: 'round',
      join: 'round',
      name: `Stencil Inner ${mode === 'poly' ? 'Shape' : 'Arc'} (${state.points.length} pts)`,
    };
    if (state.angle) W.api.xform(it, W.api.rot((state.angle * Math.PI) / 180, 0, 0));
    W.api.xform(it, W.api.tr(cx, cy));
    W.doc.items.push(it);
    W.api.pick([it]);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Stamped Inner ${mode === 'poly' ? 'Polygon' : 'Smooth Arc'} (${state.points.length} pts, R=${state.size}px) onto canvas!`);
  }

  function getAllStencils() {
    const customs = loadCustomStencils().map((c, i) => ({
      id: 'custom-' + i,
      name: c.name || `User Stencil ${i + 1}`,
      isCustom: true,
      customIdx: i,
      rawD: c.d || '',
      savedPoints: Array.isArray(c.points) ? c.points : null,
      build: (R) => {
        if (!c.d || !window.ABD_vector) return regPoly(6, R, R);
        const sub = window.ABD_vector.parseD(c.d);
        if (!sub.length) return regPoly(6, R, R);
        const tmp = { t: 'path', sub };
        const W = getW();
        const b = W && W.api.bbOf([tmp]);
        if (!b || (!b.w && !b.h)) return c.d;
        const sc = (R * 2) / Math.max(b.w, b.h, 1);
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        if (W && W.api.xform) {
          W.api.xform(tmp, W.api.tr(-cx, -cy));
          W.api.xform(tmp, W.api.sc(sc, sc, 0, 0));
        }
        return window.ABD_vector.docSvg({ defs: '', items: [tmp] }).match(/d="([^"]+)"/)?.[1] || c.d;
      },
    }));
    return [...BUILTIN_STENCILS, ...customs];
  }

  function getActiveStencil() {
    const all = getAllStencils();
    return all.find((s) => s.id === state.activeId) || all[0];
  }

  function makeTransformedPathItem(st, cx, cy, R, angleDeg, name, attachOffset) {
    const W = getW();
    if (!W || !window.ABD_vector) return null;
    const d = st.build(R);
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return null;
    const it = {
      t: 'path',
      sub,
      fill: (W.paint && W.paint.fill && W.paint.fill !== 'none') ? W.paint.fill : 'none',
      stroke: (W.paint && W.paint.stroke && W.paint.stroke !== 'none') ? W.paint.stroke : '#1d2330',
      sw: (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05,
      cap: 'round',
      join: 'round',
      name: name || `Stencil: ${st.name}`,
    };
    // Shift stencil so the chosen Attach Point (Tip, Base, Center, or Custom Point #1) sits at local (0,0) before rotating!
    if (attachOffset && (attachOffset[0] || attachOffset[1])) {
      W.api.xform(it, W.api.tr(-attachOffset[0], -attachOffset[1]));
    }
    if (angleDeg) W.api.xform(it, W.api.rot((angleDeg * Math.PI) / 180, 0, 0));
    W.api.xform(it, W.api.tr(cx, cy));
    if (window.GeoRecipe) {
      const rec = window.GeoRecipe.makeRecipe('stencil-' + st.id, `stencil(${st.name}, R=${R}, θ=${r2(angleDeg)}°)`, { stencil: st.name, R, angle: r2(angleDeg), placement: state.placement, attach: state.attach, orient: state.orient, lean: state.lean, spacingMode: state.spacingMode, points: state.points }, d);
      it.recipe = rec; it.rid = rec.rid; it.aid = rec.aid;
    }
    return it;
  }

  function getAttachLocalOffset(R) {
    if (state.attach === 'tip') return [0, -R];
    if (state.attach === 'base') return [0, R];
    if (state.attach === 'pt1' && state.points.length) return [state.points[0].nx * R, state.points[0].ny * R];
    return [0, 0];
  }

  // ---- Action A: Direct Stamp at Active Anchor ----
  function stampDirect() {
    const W = getW();
    if (!W) return;
    const st = getActiveStencil();
    let cx = W.VB[0] + W.VB[2] / 2, cy = W.VB[1] + W.VB[3] / 2;
    if (W.sel && W.sel.size) {
      const b = W.api.bbOf([...W.sel]);
      if (b) { cx = b.x + b.w / 2; cy = b.y + b.h / 2; }
    }
    W.api.push();
    const it = makeTransformedPathItem(st, cx, cy, state.size, state.angle, `Stencil: ${st.name}`);
    if (!it) return;
    W.doc.items.push(it);
    W.api.pick([it]);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Stamped ${st.name} stencil (R=${state.size}px, θ=${state.angle}°) at (${Math.round(cx)}, ${Math.round(cy)}).`);
  }

  // ---- Action B: Stamp Stencil Along Any Selected Curve / Line / Specific Side ----
  function samplePathAlong(it, count) {
    if (!it || it.t !== 'path' || !Array.isArray(it.sub) || !it.sub.length) return [];
    const dense = [];
    const evalBez = (a, b, t) => {
      const u = 1 - t;
      return [
        u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
        u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
      ];
    };
    const sp = it.sub[0], s = sp.s;
    const segs = sp.c ? s.length : s.length - 1;
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % s.length];
      for (let k = 0; k < 18; k++) dense.push(evalBez(a, b, k / 18));
    }
    if (!sp.c && s.length) dense.push([s[s.length - 1].x, s[s.length - 1].y]);
    if (dense.length < 2) return [];
    const cum = [0];
    for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const total = cum[cum.length - 1] || 1;
    const samples = [];
    const n = Math.max(2, count);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const target = sp.c ? (i / n) * total : (i / Math.max(1, n - 1)) * total;
      while (k < cum.length - 2 && cum[k + 1] < target) k++;
      const span = (cum[k + 1] - cum[k]) || 1;
      const f = (target - cum[k]) / span;
      const x = dense[k][0] + (dense[k + 1][0] - dense[k][0]) * f;
      const y = dense[k][1] + (dense[k + 1][1] - dense[k][1]) * f;
      const prev = dense[Math.max(0, k - 1)], next = dense[Math.min(dense.length - 1, k + 1)];
      const tx = next[0] - prev[0], ty = next[1] - prev[1];
      const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
      const L = Math.hypot(tx, ty) || 1;
      const nx = -ty / L, ny = tx / L;
      samples.push({ x, y, ang, nx, ny, totalLen: total });
    }
    return samples;
  }

  function stampAlongSelected() {
    const W = getW();
    if (!W) return;
    let host = (W.sel && W.sel.size) ? [...W.sel].find((it) => it.t === 'path') : null;
    if (!host) host = (W.doc.items || []).slice().reverse().find((it) => !it.hide && it.t === 'path');
    if (!host) return toast('Draw or select any curve, line, or shape first.');

    const b = W.api.bbOf([host]);
    const cx = b ? b.x + b.w / 2 : 400, cy = b ? b.y + b.h / 2 : 400;
    // Measure host perimeter first so No-Overlap / Overlap % compute exact geometric count!
    const probe = samplePathAlong(host, 4);
    const totalLen = (probe[0] && probe[0].totalLen) || 400;
    const shapeSpan = Math.max(12, state.size * 1.65);
    let useCount = state.count;
    if (state.spacingMode === 'no-overlap') {
      useCount = Math.max(3, Math.min(72, Math.floor(totalLen / (shapeSpan + 4))));
    } else if (state.spacingMode === 'overlap') {
      const ov = Math.max(0.05, Math.min(0.8, (state.overlapPct || 30) / 100));
      const stride = Math.max(6, shapeSpan * (1 - ov));
      useCount = Math.max(3, Math.min(84, Math.round(totalLen / stride)));
    }

    const samples = samplePathAlong(host, useCount).filter((pt) => {
      if (state.side === 'all') return true;
      const dx = pt.x - cx, dy = pt.y - cy;
      if (state.side === 'top') return dy <= 0 && Math.abs(dy) >= Math.abs(dx) * 0.45;
      if (state.side === 'bottom') return dy >= 0 && Math.abs(dy) >= Math.abs(dx) * 0.45;
      if (state.side === 'right') return dx >= 0 && Math.abs(dx) >= Math.abs(dy) * 0.45;
      if (state.side === 'left') return dx <= 0 && Math.abs(dx) >= Math.abs(dy) * 0.45;
      return true;
    });
    if (!samples.length) return toast(`No sample points matched side "${state.side}" — try "All Sides".`);

    const st = getActiveStencil();
    const attachOff = getAttachLocalOffset(state.size);
    W.api.push();
    const created = [];
    samples.forEach((pt, i) => {
      // Ensure normal points genuinely OUTWARD away from host center (cx, cy)!
      let ox = pt.nx, oy = pt.ny;
      if ((pt.x - cx) * ox + (pt.y - cy) * oy < 0) { ox = -ox; oy = -oy; }
      const outDeg = (Math.atan2(oy, ox) * 180) / Math.PI; // direction pointing straight outward from curve

      // Placement offset: Outside (+), On Line (0), Inside (-)
      let shift = state.normalOff || 0;
      if (state.placement === 'outside') shift += (state.attach === 'center' ? state.size : 2);
      else if (state.placement === 'inside') shift -= (state.attach === 'center' ? state.size : 2);
      const px = pt.x + ox * shift;
      const py = pt.y + oy * shift;

      // Orientation: local stencil tip is at -Y (-90°), so +90° aligns -Y along outDeg!
      let deg = 0;
      if (state.orient === 'outward') deg = outDeg + 90;
      else if (state.orient === 'inward') deg = outDeg - 90;
      else if (state.orient === 'tangent') deg = pt.ang + 90;
      else deg = 0; // upright fixed
      deg += (state.lean || 0) + (state.angle || 0);

      const it = makeTransformedPathItem(st, px, py, state.size, deg, `${st.name} #${i + 1}`, attachOff);
      if (it) { W.doc.items.push(it); created.push(it); }
    });
    if (created.length) {
      W.api.pick(created);
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      toast(`Stamped ${created.length} ${st.name} stencil(s) on ${state.placement} (${state.orient}, lean ${state.lean}°, ${state.spacingMode})!`);
    }
  }

  // ---- Action C: Send Stencil + Custom Pen Points (with their exact chosen colors!) into Grooved Spiral Movements ----
  function applyPenPointsToSpiro(sp) {
    const W = getW();
    const pts = state.points.length ? state.points : [{ nx: 0.55, ny: 0, color: state.ringColor || '#077568' }];
    const p0 = pts[0];
    const c0 = p0.color || state.ringColor || PEN_COLORS[0];
    sp.penPct = Math.max(8, Math.min(130, Math.round(Math.hypot(p0.nx, p0.ny) * 100)));
    sp.penAngleOff = Math.round((Math.atan2(p0.ny, p0.nx) * 180) / Math.PI);
    sp.penColor = c0;
    if (W && W.paint) W.paint.stroke = c0;
    sp.extraPens = pts.slice(1).map((pt, i) => ({
      pct: Math.max(8, Math.min(130, Math.round(Math.hypot(pt.nx, pt.ny) * 100))),
      angOff: Math.round((Math.atan2(pt.ny, pt.nx) * 180) / Math.PI),
      color: pt.color || state.ringColor || PEN_COLORS[(i + 1) % PEN_COLORS.length],
      trail: [],
    }));
    sp.trail = [];
  }

  function useAsSpiralTrack() {
    const W = getW();
    const VT = window.GeomVirtualTools;
    if (!W || !VT || !VT.state) return toast('Spirograph engine unavailable.');
    const st = getActiveStencil();
    const cx = W.VB[0] + W.VB[2] / 2, cy = W.VB[1] + W.VB[3] / 2;
    const trackItem = makeTransformedPathItem(st, cx, cy, 175, state.angle, `Spiral Track: ${st.name}`);
    if (!trackItem) return;
    const sp = VT.state.spiro;
    sp.shape = 'custom';
    sp.customPath = trackItem;
    sp.customPaths = [trackItem];
    sp.customOrig = { cx, cy, rx: 175, ry: 175 };
    sp.cx = cx; sp.cy = cy; sp.rx = 175; sp.ry = 175;
    sp.grooveSide = state.grooveSide || 'all';
    applyPenPointsToSpiro(sp);
    if (VT.state.active !== 'spiro') VT.setTool('spiro');
    else { VT.renderVirtualTool && VT.renderVirtualTool(); VT.renderHud && VT.renderHud(); }
    toast(`Loaded "${st.name}" as Grooved Spiral Track (${sp.grooveSide}) with ${Math.max(1, state.points.length)} pen point(s)!`);
  }

  function useAsRollingGear() {
    const W = getW();
    const VT = window.GeomVirtualTools;
    if (!W || !VT || !VT.state) return toast('Spirograph engine unavailable.');
    const st = getActiveStencil();
    const d = st.build(60);
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return;
    // Build 72-bin polar gear profile directly from stencil contour
    const gearItem = { t: 'path', sub };
    const samples = samplePathAlong(gearItem, 144);
    const bins = 72, sums = new Array(bins).fill(0), cnts = new Array(bins).fill(0);
    let maxR = 1;
    samples.forEach((pt) => {
      const rad = Math.hypot(pt.x, pt.y);
      if (rad > maxR) maxR = rad;
      const a = ((Math.atan2(pt.y, pt.x) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const b = Math.floor((a / (Math.PI * 2)) * bins) % bins;
      sums[b] += rad; cnts[b]++;
    });
    const polar = sums.map((s, i) => (cnts[i] ? (s / cnts[i]) / maxR : 0.78));
    const sp = VT.state.spiro;
    sp.gearShape = 'custom';
    sp.gearCustomPath = { _polar: polar };
    sp.grooveSide = state.grooveSide || 'all';
    applyPenPointsToSpiro(sp);
    if (VT.state.active !== 'spiro') VT.setTool('spiro');
    else { VT.renderVirtualTool && VT.renderVirtualTool(); VT.renderHud && VT.renderHud(); }
    toast(`Loaded "${st.name}" as Rolling Spiral Gear with ${Math.max(1, state.points.length)} custom pen hole(s)!`);
  }

  function saveCurrentAsCustomStencil() {
    const W = getW();
    const sel = (W && W.sel && W.sel.size) ? [...W.sel].find((it) => it.t === 'path') : null;
    const st = getActiveStencil();
    const d = sel ? (window.ABD_vector.docSvg({ defs: '', items: [sel] }).match(/d="([^"]+)"/)?.[1] || st.build(60)) : st.build(60);
    const defName = sel ? (sel.name || 'My Shape Stencil') : `${st.name} (${state.points.length} pts)`;
    const name = window.prompt('Save Custom Stencil name (includes your custom pen points!):', defName);
    if (!name) return;
    const list = loadCustomStencils();
    list.push({ name: name.trim(), d, points: JSON.parse(JSON.stringify(state.points)), ts: Date.now() });
    saveCustomStencils(list);
    state.activeId = 'custom-' + (list.length - 1);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Saved Custom Stencil "${name.trim()}" with ${state.points.length} pen point(s)!`);
  }

  // ---- Render Stencils Tab inside Shape Lab (#gc-lab-body) ----
  function renderTab(body) {
    const all = getAllStencils();
    const active = getActiveStencil();

    // 1. Visual Stencil Picker Gallery
    const secG = document.createElement('div'); secG.className = 'gc-sec';
    secG.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Drafting Stencils (${all.length})</span><button type="button" class="gc-btn sm" id="gcs-save-usr" title="Save selected shape or current stencil + pen points as a reusable Custom Stencil">+ Save Custom</button></div>`;
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-height:142px;overflow:auto;padding-right:2px;';
    all.forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-stencil-id', st.id);
      const on = st.id === active.id;
      b.title = st.name;
      b.style.cssText = `display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px;border-radius:5px;border:1.5px solid ${on ? '#38bdf8' : '#475569'};background:${on ? '#1e3a52' : '#1c232d'};color:#eef2f7;cursor:pointer;font-size:9.5px;`;
      b.innerHTML = `<svg viewBox="-50 -50 100 100" width="32" height="32"><path d="${st.build(38)}" fill="${on ? '#fbbf24' : '#f59e0b'}" fill-opacity="0.22" stroke="${on ? '#fde68a' : '#f59e0b'}" stroke-width="3.2"/></svg><span style="max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${st.name}</span>`;
      b.onclick = () => {
        state.activeId = st.id;
        if (st.savedPoints && st.savedPoints.length) state.points = JSON.parse(JSON.stringify(st.savedPoints));
        if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      };
      grid.appendChild(b);
    });
    secG.appendChild(grid);
    secG.querySelector('#gcs-save-usr').onclick = saveCurrentAsCustomStencil;

    // 2. Interactive Geometric + Background-Grid Snap Pad & Total Ring/Point Scaling
    const secP = document.createElement('div'); secP.className = 'gc-sec';
    secP.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center;gap:4px"><span>Stencil Points (${state.points.length})</span><div style="display:inline-flex;align-items:center;gap:4px"><button type="button" class="gc-btn sm${state.padGrid ? ' pri' : ''}" id="gcs-pad-grid" title="Toggle Background Grid &amp; Grid Snapping inside Stencil Pad" style="height:19px;padding:0 5px;font-size:9.5px">⊞ Grid</button><label style="display:inline-flex;align-items:center;gap:3px;font-size:10px;text-transform:none;color:#dbe4ef" title="Choose color for new rings &amp; points">Ring:<input type="color" id="gcs-ring-col" value="${state.ringColor}" style="width:19px;height:17px;border:1px solid #64748b;border-radius:3px;padding:0;background:none;cursor:pointer"></label></div></div>`;

    // Quick Axis & Symmetry Ring Presets (use current state.ringScale!)
    const symRow = document.createElement('div');
    symRow.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:3px;';
    const addSymRing = (n, startDeg, replace) => {
      const col = state.ringColor || '#077568';
      const rNorm = (state.ringScale || 62) / 100;
      const created = [];
      for (let i = 0; i < n; i++) {
        const a = ((startDeg + (i / n) * 360) * Math.PI) / 180;
        created.push({ nx: r2(Math.cos(a) * rNorm), ny: r2(Math.sin(a) * rNorm), color: col });
      }
      if (replace) state.points = created;
      else state.points.push(...created);
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    };
    [
      ['+X', 'gcs-sym-x', 'Add 2 horizontal X-axis symmetry points', () => addSymRing(2, 0, false)],
      ['+Y', 'gcs-sym-y', 'Add 2 vertical Y-axis symmetry points', () => addSymRing(2, -90, false)],
      ['4×', 'gcs-ring4', 'Set 4-point cardinal axis ring at current Ring Scale %', () => addSymRing(4, 0, true)],
      ['6×', 'gcs-ring6', 'Set 6-point hex symmetry ring at current Ring Scale %', () => addSymRing(6, -90, true)],
      ['8×', 'gcs-ring8', 'Set 8-point axis + diagonal ring at current Ring Scale %', () => addSymRing(8, 0, true)],
      ['Clr', 'gcs-clr-pts', 'Clear all stencil pen points', () => { state.points = []; if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab(); }],
    ].forEach(([lbl, id, tip, fn]) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'gc-btn sm';
      b.style.cssText = 'justify-content:center;padding:0 2px;font-size:10px;'; b.textContent = lbl; b.title = tip; b.onclick = fn;
      symRow.appendChild(b);
    });
    secP.appendChild(symRow);

    // Rich Geometric Snap Points: 12-spoke (30°/60°/90°) + 8-spoke (45°) × 4 concentric rings (25%, 50%, 75%, 100%) + Background Grid!
    const geoHelpers = [[0, 0]];
    const angles = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
    [0.25, 0.50, 0.75, 1.0].forEach((rad) => {
      angles.forEach((deg) => {
        const a = (deg * Math.PI) / 180;
        geoHelpers.push([r2(Math.cos(a) * rad), r2(Math.sin(a) * rad)]);
      });
    });
    // Background Grid Snap Points (every 0.25 normalized step = 9×9 grid intersections!)
    const gridHelpers = [];
    if (state.padGrid) {
      for (let gx = -1.0; gx <= 1.001; gx += 0.25) {
        for (let gy = -1.0; gy <= 1.001; gy += 0.25) {
          gridHelpers.push([r2(gx), r2(gy)]);
        }
      }
    }

    const prevWrap = document.createElement('div');
    prevWrap.style.cssText = 'display:flex;justify-content:center;background:#1a2029;border:1px solid #4b5768;border-radius:6px;padding:6px;';
    const svgPrev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgPrev.id = 'gcs-point-pad';
    svgPrev.setAttribute('viewBox', '-100 -100 200 200');
    svgPrev.setAttribute('width', '156');
    svgPrev.setAttribute('height', '156');
    svgPrev.style.cssText = 'cursor:crosshair;background:#cbd5e1;border-radius:6px;border:1.5px solid #475569;';

    // Background square grid lines (every 0.25 * 78 = 19.5 units)
    let bgGridSvg = '';
    if (state.padGrid) {
      for (let g = -4; g <= 4; g++) {
        const pos = r2(g * 0.25 * 78);
        if (g === 0) continue;
        bgGridSvg += `<line x1="${pos}" y1="-100" x2="${pos}" y2="100" stroke="#94a3b8" stroke-opacity="0.65" stroke-width="0.7" pointer-events="none"/>`;
        bgGridSvg += `<line x1="-100" y1="${pos}" x2="100" y2="${pos}" stroke="#94a3b8" stroke-opacity="0.65" stroke-width="0.7" pointer-events="none"/>`;
      }
      gridHelpers.forEach(([gx, gy]) => {
        bgGridSvg += `<circle cx="${r2(gx * 78)}" cy="${r2(gy * 78)}" r="1.4" fill="#64748b" fill-opacity="0.6" pointer-events="none"/>`;
      });
    }
    const helpersSvg = geoHelpers.map(([hx, hy]) => {
      const x = r2(hx * 78), y = r2(hy * 78);
      return `<circle cx="${x}" cy="${y}" r="2.2" fill="#0369a1" fill-opacity="0.52" pointer-events="none"/>`;
    }).join('');
    const renderPadContents = (activeDragIdx, snapHighlight) => {
      const innerD = buildInnerPointsD(78);
      const innerSvg = innerD
        ? `<path d="${innerD}" fill="${state.connectMode === 'poly' ? (state.ringColor || '#077568') : 'none'}" fill-opacity="0.14" stroke="${state.ringColor || '#077568'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`
        : '';
      const snapRingSvg = snapHighlight
        ? `<circle cx="${r2(snapHighlight[0] * 78)}" cy="${r2(snapHighlight[1] * 78)}" r="11" fill="none" stroke="#10b981" stroke-width="2.2" pointer-events="none"/>`
        : '';
      const ptsSvg = state.points.map((pt, i) => {
        const px = r2(pt.nx * 78), py = r2(pt.ny * 78), col = pt.color || state.ringColor || PEN_COLORS[i % PEN_COLORS.length];
        const isD = activeDragIdx === i;
        return `<g data-pad-pt="${i}" style="cursor:grab"><circle cx="${px}" cy="${py}" r="${isD ? 9.5 : 8}" fill="${col}" stroke="${isD ? '#fde047' : '#ffffff'}" stroke-width="${isD ? 2.6 : 2}"/><text x="${px}" y="${py + 3.2}" font-size="9" font-weight="800" fill="#fff" text-anchor="middle" pointer-events="none">${i + 1}</text></g>`;
      }).join('');
      svgPrev.innerHTML = bgGridSvg
        + `<line x1="-100" y1="0" x2="100" y2="0" stroke="#334155" stroke-width="1.1" stroke-dasharray="4 3" pointer-events="none"/>`
        + `<line x1="0" y1="-100" x2="0" y2="100" stroke="#334155" stroke-width="1.1" stroke-dasharray="4 3" pointer-events="none"/>`
        + `<line x1="-90" y1="-90" x2="90" y2="90" stroke="#475569" stroke-opacity="0.5" stroke-width="0.8" stroke-dasharray="3 3" pointer-events="none"/>`
        + `<line x1="90" y1="-90" x2="-90" y2="90" stroke="#475569" stroke-opacity="0.5" stroke-width="0.8" stroke-dasharray="3 3" pointer-events="none"/>`
        + `<circle cx="0" cy="0" r="${r2((state.ringScale / 100) * 78)}" fill="none" stroke="#0284c7" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 3" pointer-events="none"/>`
        + `<g transform="rotate(${state.angle})" pointer-events="none"><path d="${active.build(78)}" fill="#f59e0b" fill-opacity="0.24" stroke="#b45309" stroke-width="3"/></g>`
        + helpersSvg
        + innerSvg
        + snapRingSvg
        + ptsSvg;
    };
    renderPadContents(-1, null);

    // Click-Hold Drag on any point 1,2,3,4 to snap points! Click empty to add; Double-click / Right-click point to remove.
    const padCoords = (e) => {
      const rect = svgPrev.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 200 - 100;
      const y = ((e.clientY - rect.top) / rect.height) * 200 - 100;
      return [Math.max(-1.18, Math.min(1.18, x / 78)), Math.max(-1.18, Math.min(1.18, y / 78))];
    };
    const snapPadPt = (nx, ny, free) => {
      if (free) return { nx: r2(nx), ny: r2(ny), hit: null };
      const allSnaps = state.padGrid ? geoHelpers.concat(gridHelpers) : geoHelpers;
      let bestH = null, bd = 0.10;
      allSnaps.forEach(([hx, hy]) => {
        const d = Math.hypot(hx - nx, hy - ny);
        if (d < bd) { bd = d; bestH = [hx, hy]; }
      });
      return bestH ? { nx: bestH[0], ny: bestH[1], hit: bestH } : { nx: r2(nx), ny: r2(ny), hit: null };
    };

    let padDrag = null;
    svgPrev.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const [nx, ny] = padCoords(e);
      const hitIdx = state.points.findIndex((pt) => Math.hypot(pt.nx - nx, pt.ny - ny) < 0.15);
      if (hitIdx >= 0) {
        padDrag = { idx: hitIdx, startX: e.clientX, startY: e.clientY, moved: false };
        if (svgPrev.setPointerCapture) svgPrev.setPointerCapture(e.pointerId);
        renderPadContents(hitIdx, null);
      } else {
        const sn = snapPadPt(nx, ny, e.ctrlKey);
        state.points.push({ nx: sn.nx, ny: sn.ny, color: state.ringColor || PEN_COLORS[state.points.length % PEN_COLORS.length] });
        if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      }
    };
    svgPrev.onpointermove = (e) => {
      if (!padDrag) return;
      if (!padDrag.moved && Math.hypot(e.clientX - padDrag.startX, e.clientY - padDrag.startY) < 3) return;
      padDrag.moved = true;
      const [nx, ny] = padCoords(e);
      const sn = snapPadPt(nx, ny, e.ctrlKey);
      const pt = state.points[padDrag.idx];
      if (pt) {
        pt.nx = sn.nx; pt.ny = sn.ny;
        renderPadContents(padDrag.idx, sn.hit);
      }
    };
    svgPrev.onpointerup = () => {
      if (!padDrag) return;
      const d = padDrag; padDrag = null;
      if (d.moved) {
        const pt = state.points[d.idx];
        toast(`Moved Point #${d.idx + 1} to (${Math.round(pt.nx * 100)}%, ${Math.round(pt.ny * 100)}%).`);
      }
      renderPadContents(-1, null);
    };
    svgPrev.ondblclick = (e) => {
      const [nx, ny] = padCoords(e);
      const hitIdx = state.points.findIndex((pt) => Math.hypot(pt.nx - nx, pt.ny - ny) < 0.15);
      if (hitIdx >= 0) {
        state.points.splice(hitIdx, 1);
        if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      }
    };
    svgPrev.oncontextmenu = (e) => {
      e.preventDefault();
      const [nx, ny] = padCoords(e);
      const hitIdx = state.points.findIndex((pt) => Math.hypot(pt.nx - nx, pt.ny - ny) < 0.15);
      if (hitIdx >= 0) {
        state.points.splice(hitIdx, 1);
        if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      }
    };
    prevWrap.appendChild(svgPrev);
    secP.appendChild(prevWrap);

    // Connect Points Mode (Off / Smooth Arc / Polygon) + Stamp Inner Arc/Shape button
    const connRow = document.createElement('div');
    connRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:5px;align-items:center;';
    connRow.innerHTML = `
      <select id="gcs-conn-mode" class="gc-sel" style="height:24px;font-size:10.5px" title="Connect points 1-2-3-4 inside the stencil as a Smooth Arc or Polygon">
        ${[['arc', 'Connect: Smooth Arc'], ['poly', 'Connect: Polygon'], ['off', 'Connect: Dots Only']].map(([k, l]) => `<option value="${k}"${state.connectMode === k ? ' selected' : ''}>${l}</option>`).join('')}
      </select>
      <button type="button" class="gc-btn sm pri" id="gcs-stamp-inner" style="justify-content:center" title="Stamp the inner arc/shape drawn through points 1-2-3-4 onto the canvas">+ Stamp Inner Arc</button>
    `;
    connRow.querySelector('#gcs-conn-mode').onchange = (e) => { state.connectMode = e.target.value; renderPadContents(-1, null); };
    connRow.querySelector('#gcs-stamp-inner').onclick = stampInnerPointsShape;
    secP.appendChild(connRow);

    // Total Ring / Point-Set Scale & Total Stencil Size Sliders
    const scaleRow = document.createElement('div');
    scaleRow.style.cssText = 'display:grid;gap:5px;';
    scaleRow.innerHTML = `
      <label class="gc-field"><div class="row"><span>Ring / Points Scale</span><span class="val" id="gcs-rscale-v">${state.ringScale}%</span></div>
        <input type="range" id="gcs-pt-scale" min="15" max="120" step="1" value="${state.ringScale}">
      </label>
      <label class="gc-field"><div class="row"><span>Total Stencil Size (R px)</span><span class="val" id="gcs-tsize-v">${state.size} px</span></div>
        <input type="range" id="gcs-total-size" min="12" max="260" step="2" value="${state.size}">
      </label>
    `;
    const ptSl = scaleRow.querySelector('#gcs-pt-scale');
    ptSl.oninput = (e) => {
      const prev = Math.max(10, state.ringScale || 62);
      const next = Math.max(15, Math.min(120, Number(e.target.value) || 62));
      const ratio = next / prev;
      state.ringScale = next;
      state.points.forEach((pt) => {
        pt.nx = r2(Math.max(-1.2, Math.min(1.2, pt.nx * ratio)));
        pt.ny = r2(Math.max(-1.2, Math.min(1.2, pt.ny * ratio)));
      });
      scaleRow.querySelector('#gcs-rscale-v').textContent = next + '%';
    };
    ptSl.onchange = () => { if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab(); };
    const tsSl = scaleRow.querySelector('#gcs-total-size');
    tsSl.oninput = (e) => {
      state.size = Math.max(12, Number(e.target.value) || 36);
      scaleRow.querySelector('#gcs-tsize-v').textContent = state.size + ' px';
      const numSz = secC && secC.querySelector('#gcs-size');
      if (numSz) numSz.value = state.size;
    };
    secP.appendChild(scaleRow);

    // Per-Point Color Swatch Strip (customize the exact color of any individual point on the ring!)
    if (state.points.length) {
      const swRow = document.createElement('div');
      swRow.id = 'gcs-pt-colors';
      swRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;align-items:center;';
      state.points.forEach((pt, i) => {
        const col = pt.color || state.ringColor || PEN_COLORS[i % PEN_COLORS.length];
        const chip = document.createElement('label');
        chip.style.cssText = 'display:inline-flex;align-items:center;gap:3px;background:#232a34;border:1px solid #475569;border-radius:4px;padding:2px 4px;font:700 10px ui-monospace,Consolas,monospace;color:#e2e8f0;cursor:pointer;';
        chip.title = `Choose color for Pen Point #${i + 1}`;
        chip.innerHTML = `<span>#${i + 1}</span><input type="color" data-pt-col="${i}" value="${col}" style="width:16px;height:14px;border:0;padding:0;background:none;cursor:pointer">`;
        chip.querySelector('input').oninput = (ev) => {
          pt.color = ev.target.value;
          if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
        };
        swRow.appendChild(chip);
      });
      secP.appendChild(swRow);
    }

    secP.querySelector('#gcs-pad-grid').onclick = () => {
      state.padGrid = !state.padGrid;
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    };
    secP.querySelector('#gcs-ring-col').oninput = (e) => {
      state.ringColor = e.target.value;
      state.points.forEach((pt) => { pt.color = state.ringColor; });
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    };

    // 3. Placement (Outside/On/Inside), Attach Point, Orientation + Lean & Overlap Controls
    const secC = document.createElement('div'); secC.className = 'gc-sec';
    secC.innerHTML = `<div class="gc-sec-t">Outside / Orientation / Lean &amp; Overlap</div>`;
    const mkRowIn = (html) => { const d = document.createElement('div'); d.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;'; d.innerHTML = html; return d; };
    const r0 = mkRowIn(`
      <label class="gc-field">Placement Side
        <select id="gcs-place">
          ${[['outside', 'Outside Line'], ['on', 'On Line'], ['inside', 'Inside Line']].map(([k, l]) => `<option value="${k}"${state.placement === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
      <label class="gc-field">Attach Point
        <select id="gcs-attach">
          ${[['base', 'Bottom Base'], ['tip', 'Top Tip / Point'], ['center', 'Shape Center'], ['pt1', 'Custom Point #1']].map(([k, l]) => `<option value="${k}"${state.attach === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
    `);
    const r1 = mkRowIn(`
      <label class="gc-field">Orientation
        <select id="gcs-orient">
          ${[['outward', 'Straight Outward ⊥'], ['inward', 'Straight Inward ⊥'], ['tangent', 'Along Curve'], ['upright', 'Fixed Upright']].map(([k, l]) => `<option value="${k}"${state.orient === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
      <label class="gc-field">Lean (±°)<input type="number" id="gcs-lean" min="-85" max="85" step="5" value="${state.lean}" title="Lean forward (+°) or backward (-°) around the curve"></label>
    `);
    const r2Row = mkRowIn(`
      <label class="gc-field">Spacing / Overlap
        <select id="gcs-space">
          ${[['no-overlap', 'No Overlap (Auto)'], ['overlap', 'Overlap %'], ['fixed', 'Fixed Count']].map(([k, l]) => `<option value="${k}"${state.spacingMode === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
      ${state.spacingMode === 'overlap'
        ? `<label class="gc-field">Overlap %<input type="number" id="gcs-ovpct" min="5" max="80" step="5" value="${state.overlapPct}"></label>`
        : `<label class="gc-field">Size R (px)<input type="number" id="gcs-size" min="8" max="240" step="2" value="${state.size}"></label>`}
    `);
    const r3 = mkRowIn(`
      <label class="gc-field">${state.spacingMode === 'fixed' ? 'Fixed Count' : 'Line / Curve Side'}
        ${state.spacingMode === 'fixed'
          ? `<input type="number" id="gcs-cnt" min="2" max="72" step="1" value="${state.count}">`
          : `<select id="gcs-side">${[['all', 'All Sides'], ['top', 'Top Only'], ['right', 'Right Only'], ['bottom', 'Bottom Only'], ['left', 'Left Only']].map(([k, l]) => `<option value="${k}"${state.side === k ? ' selected' : ''}>${l}</option>`).join('')}</select>`}
      </label>
      <label class="gc-field">${state.spacingMode === 'overlap' ? 'Size R (px)' : 'Extra Gap (±px)'}
        ${state.spacingMode === 'overlap'
          ? `<input type="number" id="gcs-size" min="8" max="240" step="2" value="${state.size}">`
          : `<input type="number" id="gcs-off" min="-120" max="120" step="4" value="${state.normalOff}">`}
      </label>
    `);
    secC.append(r0, r1, r2Row, r3);
    r0.querySelector('#gcs-place').onchange = (e) => { state.placement = e.target.value; };
    r0.querySelector('#gcs-attach').onchange = (e) => { state.attach = e.target.value; };
    r1.querySelector('#gcs-orient').onchange = (e) => { state.orient = e.target.value; };
    r1.querySelector('#gcs-lean').onchange = (e) => { state.lean = Number(e.target.value) || 0; };
    r2Row.querySelector('#gcs-space').onchange = (e) => { state.spacingMode = e.target.value; if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab(); };
    if (secC.querySelector('#gcs-ovpct')) secC.querySelector('#gcs-ovpct').onchange = (e) => { state.overlapPct = Math.max(5, Math.min(80, Number(e.target.value) || 30)); };
    if (secC.querySelector('#gcs-size')) secC.querySelector('#gcs-size').onchange = (e) => { state.size = Math.max(8, Number(e.target.value) || 36); };
    if (secC.querySelector('#gcs-cnt')) secC.querySelector('#gcs-cnt').onchange = (e) => { state.count = Math.max(2, Number(e.target.value) || 12); };
    if (secC.querySelector('#gcs-side')) secC.querySelector('#gcs-side').onchange = (e) => { state.side = e.target.value; state.grooveSide = e.target.value; };
    if (secC.querySelector('#gcs-off')) secC.querySelector('#gcs-off').onchange = (e) => { state.normalOff = Number(e.target.value) || 0; };

    const act1 = document.createElement('div'); act1.className = 'gc-grid2';
    const bDir = document.createElement('button'); bDir.type = 'button'; bDir.id = 'gcs-stamp-dir'; bDir.className = 'gc-btn pri'; bDir.style.justifyContent = 'center'; bDir.textContent = '+ Stamp Direct';
    bDir.onclick = stampDirect;
    const bAln = document.createElement('button'); bAln.type = 'button'; bAln.id = 'gcs-stamp-along'; bAln.className = 'gc-btn pri'; bAln.style.justifyContent = 'center'; bAln.textContent = '∿ Along Curve';
    bAln.onclick = stampAlongSelected;
    act1.append(bDir, bAln);

    const secSp = document.createElement('div'); secSp.className = 'gc-sec';
    secSp.innerHTML = `<div class="gc-sec-t">Use Stencil in Spirograph Frame &amp; Gear Map</div>`
      + `<div style="font-size:10.5px;color:#b0bccb;line-height:1.35">Send <strong>${active.name}</strong> + its ${state.points.length} colored point(s) directly into the Spirograph Frame or Inner Gear, then fine-tune in <strong>Gear Map</strong>.</div>`;
    const act2 = document.createElement('div'); act2.className = 'gc-grid2';
    const bTrk = document.createElement('button'); bTrk.type = 'button'; bTrk.id = 'gcs-spiral-track'; bTrk.className = 'gc-btn pri'; bTrk.style.justifyContent = 'center'; bTrk.textContent = '✦ Use as Outer Frame';
    bTrk.title = 'Use this stencil as the Outer Spirograph Frame & open Outer Frame Map';
    bTrk.onclick = () => { useAsSpiralTrack(); window._gcGmSub = 'outer'; if (window.GeoCraft && window.GeoCraft.openLabTab) window.GeoCraft.openLabTab('gearmap'); };
    const bGr = document.createElement('button'); bGr.type = 'button'; bGr.id = 'gcs-spiral-gear'; bGr.className = 'gc-btn pri'; bGr.style.justifyContent = 'center'; bGr.textContent = '✦ Use as Inner Gear';
    bGr.title = 'Use this stencil + its points as the Inner Rolling Gear & open Inner Gear Map';
    bGr.onclick = () => { useAsRollingGear(); window._gcGmSub = 'inner'; if (window.GeoCraft && window.GeoCraft.openLabTab) window.GeoCraft.openLabTab('gearmap'); };
    act2.append(bTrk, bGr);
    secSp.appendChild(act2);

    body.append(secG, secP, secC, act1, secSp);
  }

  window.GeoStencils = {
    state,
    getAllStencils,
    getActiveStencil,
    renderTab,
    stampDirect,
    stampAlongSelected,
    useAsSpiralTrack,
    useAsRollingGear,
    stampInnerPointsShape,
    saveCurrentAsCustomStencil,
  };
})();

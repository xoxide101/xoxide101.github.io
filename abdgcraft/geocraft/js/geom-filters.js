/* GeoCraft Multi-Layer Stackable WLED Color, Contact-Shape & Line-Follow Filter Engine (js/geom-filters.js)
 *  - Leaves ALL underlying SVG vector lines 100% untouched & editable!
 *  - 18 Iconic WLED Multi-Stop Color Palettes (Aurora, Sakura, Fire, Ocean, Sunset, Cyberpunk, ...)
 *  - 12 Complex Complete Tile Shapes:
 *      Triangle · Hexagon · Diamond · Square · Circle · 5-Pt Star · 8-Pt Star (Octagram) ·
 *      Isometric Cube · 6-Petal Rosette · Pentagon · Teardrop / Leaf · Greek Cross
 *  - 5 Filter Scope Modes:
 *      1. 'contact'  — Complete Shapes Touching Line (Tessellation Grid)
 *      2. 'follow'   — Follow Line Flow (shapes rotate & flow directly along every tangent of your lines!)
 *      3. 'inverse'  — Inverse Negative Space (omits shapes touching your lines!)
 *      4. 'linemask' — Line-Art Band Mask
 *      5. 'full'     — Full Artboard Overlay
 *  - Stackable Multi-Layer Filter Passes: combine multiple independent Filter Layers (e.g. Large Aurora Triangles +
 *    Medium Gold 8-Pt Stars Following Line + Fine Sakura Dots) with independent palettes, shapes, sizes & stroke weights!
 *  - 1-click "✦ Bake Filter Layers to Editable Vector" converts the entire active stack into real SVG vector groups!
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  const WLED_PALETTES = {
    aurora:     { name: 'Aurora',      blend: 'normal', stops: ['#041b2d', '#004e9a', '#00c9a7', '#63f5aa', '#a855f7'] },
    sakura:     { name: 'Sakura',      blend: 'normal', stops: ['#fff1f2', '#fbcfe8', '#f472b6', '#be185d', '#4c0519'] },
    fire:       { name: 'Fire',        blend: 'normal', stops: ['#1a0000', '#991b1b', '#ea580c', '#facc15', '#fef9c3'] },
    ocean:      { name: 'Ocean',       blend: 'normal', stops: ['#020617', '#1e3a8a', '#0284c7', '#22d3ee', '#cffafe'] },
    sunset:     { name: 'Sunset',      blend: 'normal', stops: ['#311042', '#9d174d', '#f43f5e', '#fb923c', '#fde047'] },
    cyberpunk:  { name: 'Cyberpunk',   blend: 'normal', stops: ['#090422', '#6d28d9', '#ec4899', '#06b6d4', '#a5f3fc'] },
    atlantica:  { name: 'Atlantica',   blend: 'normal', stops: ['#042f2e', '#0f766e', '#14b8a6', '#38bdf8', '#1d4ed8'] },
    lava:       { name: 'Lava',        blend: 'normal', stops: ['#0c0a09', '#7f1d1d', '#dc2626', '#f97316', '#fde047'] },
    forest:     { name: 'Forest',      blend: 'normal', stops: ['#052e16', '#166534', '#22c55e', '#a3e635', '#ecfccb'] },
    rivendell:  { name: 'Rivendell',   blend: 'normal', stops: ['#1e3a34', '#2f6f5e', '#6ee7b7', '#d1fae5', '#fef3c7'] },
    breeze:     { name: 'Breeze',      blend: 'normal', stops: ['#0f172a', '#0ea5e9', '#38bdf8', '#a7f3d0', '#f0fdfa'] },
    party:      { name: 'Party',       blend: 'normal', stops: ['#4f46e5', '#a855f7', '#ec4899', '#f97316', '#eab308'] },
    icefire:    { name: 'Icefire',     blend: 'normal', stops: ['#1e3a8a', '#38bdf8', '#f8fafc', '#f97316', '#991b1b'] },
    tiamat:     { name: 'Tiamat',      blend: 'normal', stops: ['#1e1b4b', '#7c3aed', '#06b6d4', '#10b981', '#fde047'] },
    aprilnight: { name: 'April Night', blend: 'normal', stops: ['#020617', '#1e1b4b', '#312e81', '#0ea5e9', '#34d399'] },
    hult:       { name: 'Hult',        blend: 'normal', stops: ['#0f766e', '#2dd4bf', '#fde047', '#fb7185', '#9333ea'] },
    goldleaf:   { name: 'Gold Leaf',   blend: 'normal', stops: ['#451a03', '#b45309', '#f59e0b', '#fde047', '#fefce8'] },
    rainbow:    { name: 'Rainbow',     blend: 'normal', stops: ['#ef4444', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6'] },
  };

  const SHAPE_LIST = [
    ['triangle', '▲ Triangles'],
    ['hex',      '⬡ Hexagons'],
    ['diamond',  '◆ Diamonds'],
    ['square',   '■ Squares'],
    ['circle',   '● Circles'],
    ['star',     '★ 5-Pt Stars'],
    ['star8',    '✦ 8-Pt Star (Octagram)'],
    ['isocube',  '❖ Isometric Cube'],
    ['rosette',  '✿ 6-Petal Rosette'],
    ['pentagon', '⬠ Pentagons'],
    ['teardrop', '💧 Teardrop / Leaf'],
    ['cross',    '⊕ Greek Cross'],
    ['glyph',    'Aa Letters / Glyphs'],
  ];

  function makeDefaultLayer(overrides) {
    return Object.assign({
      name: 'Filter Layer 1',
      on: true,
      scope: 'contact',      // 'contact' | 'follow' | 'inverse' | 'linemask' | 'full'
      colorOn: true,
      paletteKey: 'aurora',
      colorType: 'linear',   // 'linear' | 'radial' | 'solid'
      stops: WLED_PALETTES.aurora.stops.slice(),
      angle: 45,
      phase: 0,
      repeat: 1,
      colorBlend: 'normal',
      colorOpacity: 92,
      patOn: true,
      tileShape: 'triangle',
      tileFill: 'filled',    // 'filled' | 'outline' | 'both' | 'lead'
      tileSize: 48,
      tileStrokeW: 1.2,      // Independent shape outline thickness (0.1..14 px)
      tileGap: 2,
      touchBand: 24,         // Contact reach OR Line-Follow spacing/offset
      followRows: 1,         // Parallel echo rows when scope === 'follow' (1..3)
      sizePulse: 0,          // Rhythmic breathing size variation along the line (0..75%)
      orientMode: 'rotate',  // 'rotate' (follow tangent) | 'horiz' (0°) | 'vert' (90°) | 'hv' (alt H+V) | 'chaos'
      chaos: 0,              // Controlled organic chaos / jitter (0..100%)
      glyphText: 'GEOCRAFT', // Custom letters / symbols when tileShape === 'glyph'
      glyphFont: 'Georgia',  // Font family for Letter/Glyph shading
      targetFilter: 'all',   // Which base lines this filter layer follows: 'all'|'path1'|'path2'|'odd'|'even'|'selected'
      patKind: 'halftone',
      patColor: '#0f172a',
      patScale: 28,
      patAngle: 30,
      patBlend: 'multiply',
      patOpacity: 88,
      frameMask: 'none',
      frameColor: '#1e293b',
      frameOpacity: 22,
    }, overrides || {});
  }

  // Primary state (active layer properties mirrored for backward compatibility + stack array!)
  const stack = [makeDefaultLayer({ on: false, colorOn: false, patOn: false, name: 'Layer 1 · Aurora ▲' })];
  let activeIdx = 0;
  let hideBase = true;
  let uiSub = 'stack'; // 'stack' | 'geo' | 'color'
  let overlayG = null;
  let lastBakedTiles = [];

  function cur() { return stack[activeIdx] || stack[0]; }

  // Proxy state getter so existing callers (GeoCraft View Switchboard) keep working seamlessly!
  const state = new Proxy({}, {
    get(_, prop) {
      if (prop === 'hideBase') return hideBase;
      if (prop === 'stack') return stack;
      if (prop === 'activeIdx') return activeIdx;
      return cur()[prop];
    },
    set(_, prop, val) {
      if (prop === 'hideBase') { hideBase = !!val; return true; }
      if (prop === 'activeIdx') { activeIdx = Math.max(0, Math.min(stack.length - 1, Number(val) || 0)); return true; }
      cur()[prop] = val;
      if ((prop === 'colorOn' || prop === 'patOn') && val) cur().on = true;
      return true;
    },
  });

  function hexToRgb(h) {
    const s = (h || '#000000').replace('#', '');
    return [parseInt(s.slice(0, 2), 16) || 0, parseInt(s.slice(2, 4), 16) || 0, parseInt(s.slice(4, 6), 16) || 0];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function samplePalette(t, stops, phasePct) {
    const arr = (stops && stops.length) ? stops : cur().stops;
    const n = arr.length;
    if (n === 1) return arr[0];
    let u = (t + (phasePct || 0) / 100) % 1;
    if (u < 0) u += 1;
    const pos = u * (n - 1);
    const i0 = Math.floor(pos) % n;
    const i1 = Math.min(n - 1, i0 + 1);
    const f = pos - Math.floor(pos);
    const a = hexToRgb(arr[i0]), b = hexToRgb(arr[i1]);
    return rgbToHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  }

  // Generate SVG path `d` for any of our 12 complete geometric shapes (or saved User Shapes!) centered at (cx, cy) with radius R & rotation angRad
  function shapePathD(shape, cx, cy, R, angRad = 0) {
    if (typeof shape === 'string' && shape.startsWith('user:') && window.GeoShapes) {
      const ud = window.GeoShapes.buildPathD(shape.slice(5), cx, cy, R, (angRad * 180) / Math.PI);
      if (ud) return ud;
    }
    const cs = Math.cos(angRad), sn = Math.sin(angRad);
    const rot = (lx, ly) => [cx + lx * cs - ly * sn, cy + lx * sn + ly * cs];
    const poly = (pts) => 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';

    if (shape === 'circle') {
      return `M${r2(cx - R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx + R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx - R)} ${r2(cy)}Z`;
    }
    if (shape === 'triangle') {
      return poly(Array.from({ length: 3 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; return rot(Math.cos(a) * R, Math.sin(a) * R); }));
    }
    if (shape === 'square') {
      const s = R * 0.84;
      return poly([rot(-s, -s), rot(s, -s), rot(s, s), rot(-s, s)]);
    }
    if (shape === 'diamond') {
      return poly([rot(0, -R), rot(R * 0.72, 0), rot(0, R), rot(-R * 0.72, 0)]);
    }
    if (shape === 'pentagon') {
      return poly(Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; return rot(Math.cos(a) * R, Math.sin(a) * R); }));
    }
    if (shape === 'hex') {
      return poly(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return rot(Math.cos(a) * R, Math.sin(a) * R); }));
    }
    if (shape === 'star') {
      return poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 === 0 ? R : R * 0.44; return rot(Math.cos(a) * r, Math.sin(a) * r); }));
    }
    if (shape === 'star8') {
      return poly(Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 8; const r = i % 2 === 0 ? R : R * 0.48; return rot(Math.cos(a) * r, Math.sin(a) * r); }));
    }
    if (shape === 'isocube') {
      // Hexagon outline + 3 internal isometric Y-edges for Escher 3D cube look!
      const v = Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return rot(Math.cos(a) * R, Math.sin(a) * R); });
      return poly(v) + `M${r2(cx)} ${r2(cy)}L${r2(v[1][0])} ${r2(v[1][1])}M${r2(cx)} ${r2(cy)}L${r2(v[3][0])} ${r2(v[3][1])}M${r2(cx)} ${r2(cy)}L${r2(v[5][0])} ${r2(v[5][1])}`;
    }
    if (shape === 'rosette') {
      // 6-petal sinusoidal floral rosette
      const pts = [];
      for (let i = 0; i < 36; i++) {
        const t = (i / 36) * Math.PI * 2;
        const r = R * (0.58 + 0.42 * Math.cos(6 * t));
        pts.push(rot(Math.cos(t) * r, Math.sin(t) * r));
      }
      return poly(pts);
    }
    if (shape === 'teardrop') {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const t = (i / 20) * Math.PI * 2;
        pts.push(rot(0.72 * R * Math.sin(t) * Math.sin(t / 2), -R * Math.cos(t)));
      }
      return poly(pts);
    }
    if (shape === 'cross') {
      const a = R * 0.34, b = R * 0.96;
      return poly([
        rot(-a, -b), rot(a, -b), rot(a, -a), rot(b, -a), rot(b, a), rot(a, a),
        rot(a, b), rot(-a, b), rot(-a, a), rot(-b, a), rot(-b, -a), rot(-a, -a),
      ]);
    }
    return poly(Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return rot(Math.cos(a) * R, Math.sin(a) * R); }));
  }

  function ensureOverlay() {
    const W = getW();
    if (!W || !W.sv) return null;
    if (overlayG && overlayG.ownerDocument === document && W.sv.contains(overlayG)) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-filter-layers';
    overlayG.setAttribute('pointer-events', 'none');
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  // Extract sampled line polylines (with item index & selection flag so each filter layer can target specific lines!)
  function extractVectorPolylines(W, stepPx) {
    const polylines = [];
    const selSet = (W && W.sel) ? W.sel : new Set();
    let pathIdx = 0;
    const walk = (it, isSel, topIdx) => {
      if (!it || it.hide) return;
      const selHere = isSel || selSet.has(it);
      if (it.t === 'g' && it.kids) { it.kids.forEach((k) => walk(k, selHere, topIdx)); return; }
      if (it.t !== 'path' || !it.sub) return;
      const myIdx = pathIdx++;
      it.sub.forEach((sp) => {
        const s = sp.s || [], n = s.length;
        if (n < 2) return;
        const pts = [];
        const segs = sp.c ? n : n - 1;
        for (let i = 0; i < segs; i++) {
          const a = s[i], b = s[(i + 1) % n];
          const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
          const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
          const len = Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(p1x - a.x, p1y - a.y) + Math.hypot(p2x - b.x, p2y - b.y);
          const steps = Math.max(3, Math.min(60, Math.ceil(len / stepPx)));
          for (let j = 0; j < steps; j++) {
            const t = j / steps, u = 1 - t;
            pts.push([
              u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x,
              u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y,
            ]);
          }
        }
        if (!sp.c) pts.push([s[n - 1].x, s[n - 1].y]);
        if (pts.length >= 2) polylines.push({ pts, closed: !!sp.c, pathIdx: myIdx, topIdx, selected: selHere });
      });
    };
    ((W && W.doc && W.doc.items) || []).forEach((it, ti) => walk(it, false, ti));
    return polylines;
  }

  function filterPolylinesForLayer(polylines, L) {
    const tf = L.targetFilter || 'all';
    if (tf === 'all') return polylines;
    if (tf.startsWith('layer:')) {
      const want = Number(tf.slice(6));
      return polylines.filter((p) => p.topIdx === want);
    }
    if (tf === 'path1') return polylines.filter((p) => p.pathIdx === 0);
    if (tf === 'path2') return polylines.filter((p) => p.pathIdx === 1);
    if (tf === 'odd') return polylines.filter((p) => p.pathIdx % 2 === 0);
    if (tf === 'even') return polylines.filter((p) => p.pathIdx % 2 === 1);
    if (tf === 'selected') {
      const s = polylines.filter((p) => p.selected);
      return s.length ? s : polylines;
    }
    return polylines;
  }

  function buildLineContactGrid(polylines, cellSz) {
    const grid = new Map();
    polylines.forEach(({ pts }) => {
      for (let i = 0; i < pts.length; i++) {
        const gx = Math.floor(pts[i][0] / cellSz), gy = Math.floor(pts[i][1] / cellSz);
        const k = gx + ',' + gy;
        let b = grid.get(k);
        if (!b) { b = []; grid.set(k, b); }
        b.push(pts[i]);
      }
    });
    return grid;
  }

  function pointTouchesLines(grid, cellSz, x, y, radius) {
    const r2Lim = radius * radius;
    const gx0 = Math.floor((x - radius) / cellSz), gx1 = Math.floor((x + radius) / cellSz);
    const gy0 = Math.floor((y - radius) / cellSz), gy1 = Math.floor((y + radius) / cellSz);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        const bucket = grid.get(gx + ',' + gy);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const dx = bucket[i][0] - x, dy = bucket[i][1] - y;
          if (dx * dx + dy * dy <= r2Lim) return true;
        }
      }
    }
    return false;
  }

  function colorAtPoint(L, x, y, VB) {
    if (!L.colorOn) return L.patColor || '#0f172a';
    const [bx, by, bw, bh] = VB;
    const cx = bx + bw / 2, cy = by + bh / 2;
    let t = 0.5;
    if (L.colorType === 'radial') {
      t = Math.min(1, Math.hypot(x - cx, y - cy) / (Math.max(bw, bh) * 0.55));
    } else if (L.colorType === 'linear') {
      const rad = ((L.angle || 45) * Math.PI) / 180;
      const proj = (x - cx) * Math.cos(rad) + (y - cy) * Math.sin(rad);
      const span = Math.hypot(bw, bh) * 0.5;
      t = Math.max(0, Math.min(1, (proj + span) / (2 * span)));
    }
    const reps = Math.max(1, Math.min(6, Math.round(L.repeat || 1)));
    return samplePalette((t * reps) % 1, L.stops, L.phase);
  }

  // Deterministic hash (0..1) for reproducible controlled chaos/jitter
  function hash01(i, seed) {
    const x = Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  function resolveTileAngle(L, tanAng, idx) {
    const mode = L.orientMode || 'rotate';
    const chF = Math.max(0, Math.min(1, (Number(L.chaos) || 0) / 100));
    const chJitter = chF > 0.01 ? ((hash01(idx * 3 + 1, 19) - 0.5) * Math.PI * 1.6 * chF) : 0;
    if (mode === 'horiz') return chJitter;
    if (mode === 'vert') return Math.PI / 2 + chJitter;
    if (mode === 'hv') return ((idx & 1) ? Math.PI / 2 : 0) + chJitter;
    if (mode === 'chaos') return (hash01(idx * 5 + 3, 37) * Math.PI * 2);
    return (tanAng + Math.PI / 2) + chJitter;
  }

  // Build tiles for a single filter layer ('contact' | 'inverse' | 'follow')
  function buildTilesForLayer(W, L, allPolylines) {
    const polylines = filterPolylinesForLayer(allPolylines, L);
    if (!polylines.length) return [];
    const VB = W.VB || [0, 0, 1600, 1600];
    const [bx, by, bw, bh] = VB;
    const S = Math.max(14, Math.min(140, Number(L.tileSize) || 48));
    const gap = Math.max(0, Math.min(S * 0.35, Number(L.tileGap) || 2));
    const R = Math.max(4, S * 0.5 - gap * 0.5);
    const shape = L.tileShape || 'triangle';
    const isGlyph = shape === 'glyph';
    const glyphs = [...((L.glyphText && L.glyphText.trim()) ? L.glyphText : 'GEOCRAFT')];
    const pulseF = Math.max(0, Math.min(0.75, (Number(L.sizePulse) || 0) / 100));
    const chF = Math.max(0, Math.min(1, (Number(L.chaos) || 0) / 100));
    const tiles = [];

    const pushTile = (tx, ty, rad, angRad, idx) => {
      const jx = chF > 0.01 ? (hash01(idx * 7 + 2, 11) - 0.5) * S * 0.75 * chF : 0;
      const jy = chF > 0.01 ? (hash01(idx * 7 + 4, 23) - 0.5) * S * 0.75 * chF : 0;
      const jSc = chF > 0.01 ? (1 + (hash01(idx * 7 + 6, 31) - 0.5) * 0.65 * chF) : 1;
      const px = tx + jx, py = ty + jy, rFinal = Math.max(3, rad * jSc);
      const col = colorAtPoint(L, px, py, VB);
      const lightShade = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(idx * 0.65));
      if (isGlyph) {
        const ch = glyphs[idx % glyphs.length];
        tiles.push({ cx: px, cy: py, isGlyph: true, ch, fs: r2(rFinal * 1.9), rotDeg: r2((angRad * 180) / Math.PI), bold: lightShade > 0.68, col, L });
      } else {
        const d = shapePathD(shape, px, py, rFinal, angRad);
        tiles.push({ cx: px, cy: py, d, col, L });
      }
    };

    // ---- 'follow' — Complete Shapes OR Letters/Glyphs Following Every Line Tangent! ----
    if (L.scope === 'follow') {
      const stepDist = Math.max(10, S + gap);
      const rows = Math.max(1, Math.min(3, Math.round(L.followRows || 1)));
      const rowOffset = Math.max(6, Number(L.touchBand) || S * 0.85);
      let gIdx = 0;
      polylines.forEach(({ pts, closed }) => {
        const n = pts.length;
        let acc = stepDist, stepIdx = 0;
        for (let i = 0; i < n; i++) {
          if (i > 0) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (acc < stepDist) continue;
          acc = 0;
          const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
          const p1 = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
          const tanAng = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
          const nx = -Math.sin(tanAng), ny = Math.cos(tanAng);
          const pulseMul = pulseF > 0.01 ? (1 + Math.sin(stepIdx * 0.85) * pulseF) : 1;
          stepIdx++;
          for (let rw = 0; rw < rows; rw++) {
            const offsets = rw === 0 ? [0] : [-rw * rowOffset, rw * rowOffset];
            const rScale = (rw === 0 ? 1 : Math.max(0.42, 1 - rw * 0.28)) * pulseMul;
            offsets.forEach((off) => {
              const tx = pts[i][0] + nx * off, ty = pts[i][1] + ny * off;
              const ang = isGlyph && (L.orientMode || 'rotate') === 'rotate' ? tanAng : resolveTileAngle(L, tanAng, gIdx);
              pushTile(tx, ty, R * rScale, ang, gIdx++);
            });
          }
        }
      });
      return tiles;
    }

    // ---- 'contact' & 'inverse' Tessellation Grid ----
    const touchR = Math.max(6, Number(L.touchBand) || (S * 0.55));
    const cellSz = Math.max(24, S);
    const grid = buildLineContactGrid(polylines, cellSz);
    const isInverse = L.scope === 'inverse';
    let tIdx = 0;

    const testAndPush = (cx, cy, d, rBase) => {
      const hit = pointTouchesLines(grid, cellSz, cx, cy, touchR);
      if (isInverse ? !hit : hit) {
        if (isGlyph || chF > 0.01 || (L.orientMode && L.orientMode !== 'rotate')) {
          pushTile(cx, cy, rBase || R, resolveTileAngle(L, -Math.PI / 2, tIdx), tIdx++);
        } else {
          tiles.push({ cx, cy, d, col: colorAtPoint(L, cx, cy, VB), L });
          tIdx++;
        }
      }
    };

    if (shape === 'triangle') {
      const h = S * 0.8660254, half = S / 2, sc = Math.max(0.45, (S - gap) / S);
      for (let row = 0, y = by; y < by + bh + h; row++, y += h) {
        for (let col = -1, x = bx - half; x < bx + bw + S; col++, x += half) {
          const up = ((row + col) & 1) === 0;
          const v0 = up ? [x, y + h] : [x, y], v1 = up ? [x + S, y + h] : [x + S, y], v2 = up ? [x + half, y] : [x + half, y + h];
          const cx = (v0[0] + v1[0] + v2[0]) / 3, cy = (v0[1] + v1[1] + v2[1]) / 3;
          const pts = [v0, v1, v2].map(([px, py]) => [cx + (px - cx) * sc, cy + (py - cy) * sc]);
          testAndPush(cx, cy, `M${r2(pts[0][0])} ${r2(pts[0][1])}L${r2(pts[1][0])} ${r2(pts[1][1])}L${r2(pts[2][0])} ${r2(pts[2][1])}Z`);
        }
      }
    } else if (shape === 'hex' || shape === 'isocube' || shape === 'rosette') {
      const r = S * 0.58, dx = r * 1.5, dy = r * 1.73205, rDraw = Math.max(4, r - gap * 0.6);
      for (let col = 0, x = bx; x < bx + bw + dx; col++, x += dx) {
        const yOff = (col & 1) ? dy / 2 : 0;
        for (let y = by + yOff; y < by + bh + dy; y += dy) {
          testAndPush(x, y, shapePathD(shape, x, y, rDraw, 0));
        }
      }
    } else if (shape === 'diamond' || shape === 'star8') {
      const step = S * 0.96, rDraw = Math.max(4, S * 0.52 - gap * 0.5);
      for (let row = 0, y = by; y < by + bh + step; row++, y += step * 0.85) {
        const xOff = (row & 1) ? step / 2 : 0;
        for (let x = bx + xOff; x < bx + bw + step; x += step) {
          testAndPush(x, y, shapePathD(shape, x, y, rDraw, 0));
        }
      }
    } else {
      const step = S, rDraw = Math.max(4, S * 0.48 - gap * 0.5);
      for (let row = 0, y = by + step / 2; y < by + bh + step; row++, y += step * (shape === 'square' || shape === 'cross' ? 1 : 0.92)) {
        const xOff = (shape === 'square' || shape === 'cross') ? 0 : ((row & 1) ? step / 2 : 0);
        for (let x = bx + step / 2 + xOff; x < bx + bw + step; x += step) {
          testAndPush(x, y, shapePathD(shape, x, y, rDraw, 0));
        }
      }
    }
    return tiles;
  }

  function buildGradientStopsSvg(L) {
    const reps = Math.max(1, Math.min(6, Math.round(L.repeat || 1)));
    const totalSamples = Math.max(5, reps * 8);
    let out = '';
    for (let i = 0; i <= totalSamples; i++) {
      const f = i / totalSamples;
      const waveT = (f * reps) % 1;
      const col = samplePalette(i === totalSamples && reps === 1 ? 1 : waveT, L.stops, L.phase);
      out += `<stop offset="${r2(f * 100)}%" stop-color="${col}"/>`;
    }
    return out;
  }

  function setBaseArtHidden(W, hidden) {
    if (!W || !W.sv) return;
    const vdoc = W.sv.querySelector('#vdoc');
    if (vdoc) vdoc.style.opacity = hidden ? '0' : '';
  }

  function renderOverlay() {
    const g = ensureOverlay();
    if (!g) return;
    const W = getW();
    const activeLayers = stack.filter((L) => L.on && (L.colorOn || L.patOn));
    if (!W || !activeLayers.length) {
      g.innerHTML = '';
      lastBakedTiles = [];
      setBaseArtHidden(W, false);
      syncSubBtn();
      return;
    }

    const [bx, by, bw, bh] = W.VB || [0, 0, 1600, 1600];
    const cx = bx + bw / 2, cy = by + bh / 2;
    const needsHideBase = activeLayers.some((L) => L.scope === 'contact' || L.scope === 'inverse' || L.scope === 'follow' || L.scope === 'linemask');
    setBaseArtHidden(W, needsHideBase && !!hideBase);

    const needsLines = activeLayers.some((L) => L.scope === 'contact' || L.scope === 'inverse' || L.scope === 'follow');
    const polylines = needsLines ? extractVectorPolylines(W, 12) : [];

    let defs = `<clipPath id="gc-flt-clip"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath>`;
    let bodyHtml = '';
    const allTiles = [];

    activeLayers.forEach((L, li) => {
      if ((L.scope === 'contact' || L.scope === 'inverse' || L.scope === 'follow') && L.patOn) {
        const tiles = buildTilesForLayer(W, L, polylines);
        allTiles.push(...tiles);
        const op = Math.max(0.05, Math.min(1, (L.patOpacity || 88) / 100));
        const mode = L.tileFill || 'filled';
        const sw = Math.max(0.1, Number(L.tileStrokeW != null ? L.tileStrokeW : 1.2));
        bodyHtml += `<g data-flt-layer="${li}" clip-path="url(#gc-flt-clip)" opacity="${r2(op)}" style="mix-blend-mode:${L.colorBlend || 'normal'}">`;
        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          const fill = mode === 'outline' ? 'none' : t.col;
          const stroke = mode === 'filled' ? 'none' : (mode === 'lead' ? '#0f172a' : (mode === 'both' ? '#1e293b' : t.col));
          const effSw = mode === 'lead' ? Math.max(2.2, sw * 2) : sw;
          if (t.isGlyph) {
            const esc = String(t.ch).replace(/&/g, '&amp;').replace(/</g, '&lt;');
            bodyHtml += `<text x="${r2(t.cx)}" y="${r2(t.cy)}" transform="rotate(${t.rotDeg} ${r2(t.cx)} ${r2(t.cy)})" font-family="${(L.glyphFont || 'Georgia').replace(/"/g, "'")}" font-size="${t.fs}"${t.bold ? ' font-weight="700"' : ''} text-anchor="middle" dominant-baseline="central" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${r2(effSw)}"` : ''}>${esc}</text>`;
          } else {
            bodyHtml += `<path d="${t.d}" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${r2(effSw)}" stroke-linejoin="round"` : ''}/>`;
          }
        }
        bodyHtml += `</g>`;
        return;
      }

      // LineMask or Full Artboard layer
      const isLineMask = L.scope === 'linemask';
      let maskAttr = '';
      if (isLineMask) {
        const bandW = Math.max(4, Number(L.touchBand) || 24);
        const rawSvg = window.ABD_vector.docSvg({ defs: '', items: W.doc.items || [] });
        const maskPaths = rawSvg.replace(/stroke="[^"]*"/g, 'stroke="#ffffff"').replace(/fill="[^"]*"/g, 'fill="none"').replace(/stroke-width="[^"]*"/g, `stroke-width="${r2(bandW)}"`);
        defs += `<mask id="gc-flt-lmask-${li}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#000"/><g stroke="#ffffff" stroke-width="${r2(bandW)}" stroke-linecap="round" stroke-linejoin="round" fill="none">${maskPaths}</g></mask>`;
        maskAttr = ` mask="url(#gc-flt-lmask-${li})"`;
      }
      if (L.colorOn) {
        const op = Math.max(0.02, Math.min(1, (L.colorOpacity || 85) / 100));
        let fill = samplePalette(0.5, L.stops, L.phase);
        if (L.colorType === 'linear') {
          defs += `<linearGradient id="gc-flt-cgrad-${li}" gradientTransform="rotate(${L.angle || 0} 0.5 0.5)">${buildGradientStopsSvg(L)}</linearGradient>`;
          fill = `url(#gc-flt-cgrad-${li})`;
        } else if (L.colorType === 'radial') {
          defs += `<radialGradient id="gc-flt-cgrad-${li}" cx="50%" cy="50%" r="55%">${buildGradientStopsSvg(L)}</radialGradient>`;
          fill = `url(#gc-flt-cgrad-${li})`;
        }
        bodyHtml += `<rect id="gc-flt-color-rect" x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${fill}" fill-opacity="${r2(op)}"${maskAttr} style="mix-blend-mode:${isLineMask ? 'normal' : (L.colorBlend || 'screen')}"/>`;
      }
      if (L.patOn) {
        const s = Math.max(8, Math.min(180, Number(L.patScale) || 28));
        const pop = Math.max(0.02, Math.min(1, (L.patOpacity || 35) / 100));
        const pc = L.patColor || '#0f172a', ang = Number(L.patAngle) || 0;
        if (L.patKind === 'grain') {
          defs += `<filter id="gc-flt-grain-${li}"><feTurbulence type="fractalNoise" baseFrequency="${r2(1.4 / Math.max(6, s * 0.12))}" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>`;
          bodyHtml += `<rect id="gc-flt-pat-rect" x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${pc}" filter="url(#gc-flt-grain-${li})" opacity="${r2(pop)}"${maskAttr} style="mix-blend-mode:${L.patBlend || 'multiply'}"/>`;
        } else {
          let patBody = '';
          if (L.patKind === 'halftone') patBody = `<circle cx="${r2(s / 2)}" cy="${r2(s / 2)}" r="${r2(s * 0.22)}" fill="${pc}"/>`;
          else if (L.patKind === 'lines') patBody = `<line x1="0" y1="${r2(s / 2)}" x2="${s}" y2="${r2(s / 2)}" stroke="${pc}" stroke-width="${r2(Math.max(1, s * 0.14))}"/>`;
          else if (L.patKind === 'grid') patBody = `<path d="M${s} 0L0 0 0 ${s}" fill="none" stroke="${pc}" stroke-width="${r2(Math.max(0.8, s * 0.09))}"/>`;
          else if (L.patKind === 'hex') { const r = s * 0.48; patBody = `<path d="${shapePathD('hex', s / 2, s / 2, r, 0)}" fill="none" stroke="${pc}" stroke-width="${r2(Math.max(0.8, s * 0.08))}"/>`; }
          else if (L.patKind === 'ripples') patBody = `<circle cx="${r2(s / 2)}" cy="${r2(s / 2)}" r="${r2(s * 0.44)}" fill="none" stroke="${pc}" stroke-width="${r2(Math.max(0.8, s * 0.08))}"/><circle cx="${r2(s / 2)}" cy="${r2(s / 2)}" r="${r2(s * 0.22)}" fill="none" stroke="${pc}" stroke-width="${r2(Math.max(0.7, s * 0.06))}"/>`;
          defs += `<pattern id="gc-flt-pat-${li}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(${ang})">${patBody}</pattern>`;
          bodyHtml += `<rect id="gc-flt-pat-rect" x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="url(#gc-flt-pat-${li})" fill-opacity="${r2(pop)}"${maskAttr} style="mix-blend-mode:${L.patBlend || 'multiply'}"/>`;
        }
        if (!isLineMask && L.frameMask && L.frameMask !== 'none') {
          const outerD = `M${bx} ${by}H${bx + bw}V${by + bh}H${bx}Z`, R = Math.min(bw, bh) * 0.42;
          const innerD = L.frameMask === 'oval'
            ? `M${r2(cx - bw * 0.44)} ${r2(cy)}A${r2(bw * 0.44)} ${r2(bh * 0.34)} 0 1 0 ${r2(cx + bw * 0.44)} ${r2(cy)}A${r2(bw * 0.44)} ${r2(bh * 0.34)} 0 1 0 ${r2(cx - bw * 0.44)} ${r2(cy)}Z`
            : shapePathD(L.frameMask, cx, cy, R, 0);
          bodyHtml += `<path id="gc-flt-frame-mask" d="${outerD} ${innerD}" fill="${L.frameColor || '#1e293b'}" fill-opacity="${r2(Math.max(0.05, (L.frameOpacity || 22) / 100))}" fill-rule="evenodd"/>`;
        }
      }
    });

    lastBakedTiles = allTiles;
    g.innerHTML = `<defs>${defs}</defs>` + bodyHtml;
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    syncSubBtn();
  }

  function bakeFilterToVector() {
    const W = getW();
    if (!W || !lastBakedTiles.length) return toast('Enable Contact, Follow Line, or Inverse mode first to bake shapes to vector.');
    const kids = [];
    lastBakedTiles.slice(0, 750).forEach((t, idx) => {
      const L = t.L || cur();
      const mode = L.tileFill || 'filled';
      const sw = Math.max(0.1, Number(L.tileStrokeW != null ? L.tileStrokeW : 1.2));
      if (t.isGlyph) {
        const rad = (t.rotDeg * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
        kids.push({
          t: 'text',
          txt: t.ch,
          fs: t.fs,
          ff: L.glyphFont || 'Georgia',
          fw: !!t.bold,
          ta: 'middle',
          fill: mode === 'outline' ? 'none' : t.col,
          stroke: mode === 'filled' ? 'none' : (mode === 'lead' ? '#0f172a' : t.col),
          sw: mode === 'filled' ? 0 : sw,
          m: [r2(c), r2(s), r2(-s), r2(c), r2(t.cx), r2(t.cy)],
          name: `Glyph ${t.ch}`,
        });
        return;
      }
      const sub = window.ABD_vector.parseD(t.d);
      if (!sub.length) return;
      kids.push({
        t: 'path',
        sub,
        fill: mode === 'outline' ? 'none' : t.col,
        stroke: mode === 'filled' ? 'none' : (mode === 'lead' ? '#0f172a' : (mode === 'both' ? '#1e293b' : t.col)),
        sw: mode === 'filled' ? 0 : (mode === 'lead' ? Math.max(2.2, sw * 2) : sw),
        name: `${L.tileShape} Tile ${idx + 1}`,
      });
    });
    if (!kids.length) return;
    W.api.push();
    const grp = { t: 'g', kids, name: `WLED Multi-Filter (${kids.length} tiles)` };
    W.doc.items.push(grp);
    stack.forEach((L) => { L.on = false; L.colorOn = false; L.patOn = false; });
    renderOverlay();
    W.api.pick([grp]);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Baked ${kids.length} complete vector tiles across ${stack.length} filter layer(s)!`);
  }

  function applyStackPreset(kind) {
    stack.length = 0;
    if (kind === 'circles2') {
      // Bold thick-lined Circles on Line #1 + Interlocking 8-Pt Stars/Diamonds on Line #2 + Fine Concentric Pulse Rings!
      stack.push(
        makeDefaultLayer({ name: '1 · Line1 Bold Circles', scope: 'follow', targetFilter: 'path1', paletteKey: 'aurora', stops: WLED_PALETTES.aurora.stops.slice(), tileShape: 'circle', tileFill: 'outline', tileSize: 58, tileStrokeW: 5.5, tileGap: 4, touchBand: 44, followRows: 2, sizePulse: 35, patOpacity: 96 }),
        makeDefaultLayer({ name: '2 · Line2 Bold Stars', scope: 'follow', targetFilter: 'path2', paletteKey: 'fire', stops: WLED_PALETTES.fire.stops.slice(), tileShape: 'star8', tileFill: 'outline', tileSize: 44, tileStrokeW: 4.2, tileGap: 6, touchBand: 32, followRows: 1, sizePulse: 25, patOpacity: 96 }),
        makeDefaultLayer({ name: '3 · Dual Pulse Rings', scope: 'follow', targetFilter: 'all', paletteKey: 'cyberpunk', stops: WLED_PALETTES.cyberpunk.stops.slice(), tileShape: 'circle', tileFill: 'outline', tileSize: 22, tileStrokeW: 2.6, tileGap: 10, touchBand: 24, followRows: 1, sizePulse: 40, patOpacity: 92 })
      );
    } else if (kind === 'stained') {
      stack.push(
        makeDefaultLayer({ name: '1 · Aurora Hexes', scope: 'contact', paletteKey: 'aurora', stops: WLED_PALETTES.aurora.stops.slice(), tileShape: 'hex', tileFill: 'lead', tileSize: 58, tileStrokeW: 2.2, touchBand: 34, tileGap: 2, patOpacity: 92 }),
        makeDefaultLayer({ name: '2 · Gold 8-Pt Stars', scope: 'follow', paletteKey: 'goldleaf', stops: WLED_PALETTES.goldleaf.stops.slice(), tileShape: 'star8', tileFill: 'outline', tileSize: 36, tileStrokeW: 1.4, tileGap: 10, followRows: 1, patOpacity: 95 })
      );
    } else if (kind === 'cosmic') {
      stack.push(
        makeDefaultLayer({ name: '1 · Cyberpunk Triangles', scope: 'contact', paletteKey: 'cyberpunk', stops: WLED_PALETTES.cyberpunk.stops.slice(), tileShape: 'triangle', tileFill: 'filled', tileSize: 54, touchBand: 36, tileGap: 2, patOpacity: 85 }),
        makeDefaultLayer({ name: '2 · Fire Rosettes', scope: 'follow', paletteKey: 'fire', stops: WLED_PALETTES.fire.stops.slice(), tileShape: 'rosette', tileFill: 'outline', tileSize: 32, tileStrokeW: 1.2, tileGap: 8, followRows: 2, touchBand: 38, patOpacity: 95 }),
        makeDefaultLayer({ name: '3 · Breeze Dots', scope: 'follow', paletteKey: 'breeze', stops: WLED_PALETTES.breeze.stops.slice(), tileShape: 'circle', tileFill: 'filled', tileSize: 14, tileGap: 14, followRows: 1, patOpacity: 95 })
      );
    } else {
      stack.push(
        makeDefaultLayer({ name: '1 · Ocean Iso Cubes', scope: 'contact', paletteKey: 'ocean', stops: WLED_PALETTES.ocean.stops.slice(), tileShape: 'isocube', tileFill: 'both', tileSize: 56, tileStrokeW: 1.0, touchBand: 32, tileGap: 2, patOpacity: 90 }),
        makeDefaultLayer({ name: '2 · Sakura Leaves', scope: 'follow', paletteKey: 'sakura', stops: WLED_PALETTES.sakura.stops.slice(), tileShape: 'teardrop', tileFill: 'filled', tileSize: 28, tileGap: 10, followRows: 2, touchBand: 34, patOpacity: 88 })
      );
    }
    activeIdx = 0;
    hideBase = true;
    renderOverlay();
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Loaded Multi-Layer Filter Stack (${stack.length} stacked layers)!`);
  }

  function syncSubBtn() {
    const b = document.getElementById('gc-sub-filters');
    if (b) b.classList.toggle('pri', stack.some((L) => L.on && (L.colorOn || L.patOn)));
  }

  function applyWledPalette(key) {
    const p = WLED_PALETTES[key];
    if (!p) return;
    const L = cur();
    L.paletteKey = key; L.stops = p.stops.slice(); L.colorOn = true; L.on = true;
    renderOverlay();
    toast(`WLED Palette (${L.name}): ${p.name}`);
  }

  function applyPaletteToSelected(asFill) {
    const W = getW();
    if (!W) return;
    const L = cur();
    const raw = (W.sel && W.sel.size) ? [...W.sel] : (W.doc.items || []);
    const paths = [];
    const walk = (it) => { if (!it || it.hide) return; if (it.t === 'path') paths.push(it); else if (it.t === 'g' && it.kids) it.kids.forEach(walk); };
    raw.forEach(walk);
    if (!paths.length) return toast('Select lines, shapes, a fractal, or a Guilloché rosette first.');
    const pName = (WLED_PALETTES[L.paletteKey] && WLED_PALETTES[L.paletteKey].name) || 'WLED';
    W.api.push();
    if (paths.length === 1) {
      const it = paths[0], c1 = samplePalette(0, L.stops, L.phase), c2 = samplePalette(1, L.stops, L.phase);
      if (asFill) { it.fill = c1; it.grad = { t: L.colorType === 'radial' ? 'r' : 'l', a: L.angle || 45, c1, c2, id: 'wl' + Math.random().toString(36).slice(2, 9) }; }
      else { it.stroke = samplePalette(0.5, L.stops, L.phase); }
    } else {
      paths.forEach((it, idx) => {
        const f = idx / Math.max(1, paths.length - 1);
        const col = samplePalette((f * (L.repeat || 1)) % 1, L.stops, L.phase);
        if (asFill) { it.fill = col; delete it.grad; } else { it.stroke = col; }
      });
    }
    W.api.draw();
    toast(`Applied WLED "${pName}" across ${paths.length} vector object(s) (${asFill ? 'Fill' : 'Stroke'})!`);
  }

  function renderPanel(body) {
    const L = cur();
    const mkSl = (lbl, min, max, step, val, onCh) => {
      const w = document.createElement('label'); w.className = 'gc-field';
      w.innerHTML = `<div class="row"><span>${lbl}</span><span class="val">${val}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${val}">`;
      const inp = w.querySelector('input'), vl = w.querySelector('.val');
      inp.oninput = () => { vl.textContent = inp.value; onCh(+inp.value); renderOverlay(); };
      return w;
    };

    // Visual Filters 3-Sub-Tab Bar: [🗂 Stack] | [◈ Layer Geo] | [🎨 Layer Colors]
    const vfNav = document.createElement('div');
    vfNav.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px;background:#18202a;padding:3px;border-radius:6px;border:1px solid #475569;';
    vfNav.innerHTML = `<button type="button" class="gc-btn sm${uiSub === 'stack' ? ' pri' : ''}" id="gcfl-tab-stack" style="justify-content:center;font-size:9.5px;padding:0 3px">🗂 Stack (${stack.length})</button>`
      + `<button type="button" class="gc-btn sm${uiSub === 'geo' ? ' pri' : ''}" id="gcfl-tab-geo" style="justify-content:center;font-size:9.5px;padding:0 3px">◈ Layer Geo</button>`
      + `<button type="button" class="gc-btn sm${uiSub === 'color' ? ' pri' : ''}" id="gcfl-tab-color" style="justify-content:center;font-size:9.5px;padding:0 3px">🎨 Layer Colors</button>`;
    vfNav.querySelector('#gcfl-tab-stack').onclick = () => { uiSub = 'stack'; if (window.GeoCraft) window.GeoCraft.renderLab(); };
    vfNav.querySelector('#gcfl-tab-geo').onclick = () => { uiSub = 'geo'; if (window.GeoCraft) window.GeoCraft.renderLab(); };
    vfNav.querySelector('#gcfl-tab-color').onclick = () => { uiSub = 'color'; if (window.GeoCraft) window.GeoCraft.renderLab(); };
    body.appendChild(vfNav);

    // Compact Active-Layer Picker Bar (shown on Layer Geo & Layer Colors tabs so you can jump between stacked layers!)
    if (uiSub !== 'stack') {
      const layPick = document.createElement('div');
      layPick.style.cssText = 'display:flex;align-items:center;gap:5px;padding:4px 7px;background:#1e2631;border:1px solid #475569;border-radius:6px;';
      layPick.innerHTML = `<span style="font:700 9.5px system-ui;color:#93c5fd;white-space:nowrap">Editing:</span>`
        + `<select id="gcfl-lay-sel" class="gc-sel" style="flex:1;height:22px;font-size:10px">${stack.map((lay, i) => `<option value="${i}"${i === activeIdx ? ' selected' : ''}>${lay.name} (${lay.on && (lay.colorOn || lay.patOn) ? 'ON' : 'OFF'})</option>`).join('')}</select>`
        + `<button type="button" class="gc-btn sm${L.on && (L.colorOn || L.patOn) ? ' pri' : ''}" id="gcfl-cur-tog" style="height:22px;font-size:9.5px">${L.on && (L.colorOn || L.patOn) ? '● ON' : '○ OFF'}</button>`;
      layPick.querySelector('#gcfl-lay-sel').onchange = (e) => { activeIdx = Number(e.target.value) || 0; if (window.GeoCraft) window.GeoCraft.renderLab(); };
      layPick.querySelector('#gcfl-cur-tog').onclick = () => {
        L.on = !(L.on && (L.colorOn || L.patOn));
        if (L.on) { L.colorOn = true; L.patOn = true; }
        renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab();
      };
      body.appendChild(layPick);
    }

    // ---- Section 0: Multi-Layer Filter Stack ----
    const secStack = document.createElement('div'); secStack.className = 'gc-sec';
    secStack.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Filter Layer Stack (${stack.length}/4)</span><div style="display:flex;gap:3px"><button type="button" class="gc-btn sm${hideBase ? ' pri' : ''}" id="gcfl-hidebase" style="height:20px;font-size:9px">Hide Base ${hideBase ? '✓' : 'OFF'}</button><button type="button" class="gc-btn sm pri" id="gcfl-add-layer" style="height:20px;font-size:9.5px">+ Layer</button></div></div>`
      + `<div class="gc-grid2" style="margin-bottom:2px">`
      + `<button type="button" class="gc-btn sm pri" id="gcfl-sp-circles2" style="justify-content:center;font-size:9.5px;padding:0 3px" title="Bold thick-lined Circles on Line 1 + 8-Pt Stars on Line 2 + Pulsing Echo Rings!">◎ 2-Line Circles</button>`
      + `<button type="button" class="gc-btn sm" id="gcfl-sp-cosmic" style="justify-content:center;font-size:9.5px;padding:0 3px">✦ 3-Layer Echo</button>`
      + `<button type="button" class="gc-btn sm" id="gcfl-sp-stained" style="justify-content:center;font-size:9.5px;padding:0 3px">❖ Stained</button>`
      + `<button type="button" class="gc-btn sm" id="gcfl-sp-botan" style="justify-content:center;font-size:9.5px;padding:0 3px">💧 Iso+Leaf</button>`
      + `</div>`;
    const stList = document.createElement('div'); stList.style.cssText = 'display:grid;gap:3px;';
    stack.forEach((lay, idx) => {
      const row = document.createElement('div');
      row.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:4px;padding:3px 6px;border-radius:5px;border:1px solid ${idx === activeIdx ? '#60a5fa' : '#3e4a5b'};background:${idx === activeIdx ? '#1e2b3c' : '#1b222c'};cursor:pointer;`;
      row.innerHTML = `<div style="display:flex;align-items:center;gap:5px;min-width:0"><span style="width:12px;height:12px;border-radius:3px;flex:none;background:linear-gradient(135deg,${lay.stops[0]},${lay.stops[2] || lay.stops[1]},${lay.stops[lay.stops.length - 1]})"></span><span style="font:700 10px system-ui;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${lay.name} (${lay.scope})</span></div>`
        + `<div style="display:flex;gap:3px;flex:none"><button type="button" class="gc-btn sm${lay.on && (lay.colorOn || lay.patOn) ? ' pri' : ''}" data-tog="${idx}" style="height:18px;padding:0 5px;font-size:9px">${lay.on && (lay.colorOn || lay.patOn) ? 'ON' : 'OFF'}</button>${stack.length > 1 ? `<button type="button" class="gc-btn sm" data-rm="${idx}" style="height:18px;padding:0 4px;font-size:9px">✕</button>` : ''}</div>`;
      row.onclick = (e) => {
        if (e.target.closest('[data-tog]')) {
          lay.on = !(lay.on && (lay.colorOn || lay.patOn));
          if (lay.on) { lay.colorOn = true; lay.patOn = true; }
          renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab(); return;
        }
        if (e.target.closest('[data-rm]')) {
          stack.splice(idx, 1); activeIdx = Math.min(activeIdx, stack.length - 1);
          renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab(); return;
        }
        activeIdx = idx; if (window.GeoCraft) window.GeoCraft.renderLab();
      };
      stList.appendChild(row);
    });
    secStack.appendChild(stList);
    secStack.querySelector('#gcfl-hidebase').onclick = () => { hideBase = !hideBase; renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab(); };
    secStack.querySelector('#gcfl-add-layer').onclick = () => {
      if (stack.length >= 4) return toast('Max 4 stacked filter layers for crisp 60fps performance.');
      const nextPals = ['goldleaf', 'sakura', 'cyberpunk', 'fire'];
      const nextShapes = ['star8', 'rosette', 'circle', 'diamond'];
      const pk = nextPals[stack.length % nextPals.length];
      const sh = nextShapes[stack.length % nextShapes.length];
      stack.push(makeDefaultLayer({
        name: `Layer ${stack.length + 1} · ${WLED_PALETTES[pk].name}`,
        scope: 'follow',
        paletteKey: pk,
        stops: WLED_PALETTES[pk].stops.slice(),
        tileShape: sh,
        tileFill: 'outline',
        tileSize: Math.max(20, (L.tileSize || 48) - 14),
        tileStrokeW: 1.2,
      }));
      activeIdx = stack.length - 1;
      renderOverlay();
      if (window.GeoCraft) window.GeoCraft.renderLab();
      toast(`Added Filter Layer ${stack.length} (${WLED_PALETTES[pk].name} · Follow Line)!`);
    };
    secStack.querySelector('#gcfl-sp-circles2').onclick = () => applyStackPreset('circles2');
    secStack.querySelector('#gcfl-sp-stained').onclick = () => applyStackPreset('stained');
    secStack.querySelector('#gcfl-sp-cosmic').onclick = () => applyStackPreset('cosmic');
    secStack.querySelector('#gcfl-sp-botan').onclick = () => applyStackPreset('botan');

    // ---- Section 1: Active Layer Scope & 12-Shape Geometry ----
    const secScope = document.createElement('div'); secScope.className = 'gc-sec';
    secScope.innerHTML = `<div class="gc-sec-t">Active Layer Scope &amp; Shape Geometry</div>`
      + `<div class="gc-grid3">`
      + `<button type="button" class="gc-btn sm${L.scope === 'contact' ? ' pri' : ''}" data-sc="contact" style="justify-content:center;font-size:9.5px;padding:0 2px">▲ Contact</button>`
      + `<button type="button" class="gc-btn sm${L.scope === 'follow' ? ' pri' : ''}" data-sc="follow" style="justify-content:center;font-size:9.5px;padding:0 2px">∿ Follow Line</button>`
      + `<button type="button" class="gc-btn sm${L.scope === 'inverse' ? ' pri' : ''}" data-sc="inverse" style="justify-content:center;font-size:9.5px;padding:0 2px">◩ Inverse</button>`
      + `</div>`
      + `<div class="gc-grid2">`
      + `<button type="button" class="gc-btn sm${L.scope === 'linemask' ? ' pri' : ''}" data-sc="linemask" style="justify-content:center;font-size:9.5px">∿ Line Band</button>`
      + `<button type="button" class="gc-btn sm${L.scope === 'full' ? ' pri' : ''}" data-sc="full" style="justify-content:center;font-size:9.5px">▭ Full Artboard</button>`
      + `</div>`;
    secScope.querySelectorAll('[data-sc]').forEach((b) => {
      b.onclick = () => {
        L.scope = b.dataset.sc; L.on = true; L.patOn = true; L.colorOn = true;
        renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab();
      };
    });

    const isTess = L.scope === 'contact' || L.scope === 'inverse' || L.scope === 'follow';
    if (isTess) {
      const userShapes = (window.GeoShapes && window.GeoShapes.loadShapes) ? window.GeoShapes.loadShapes() : [];
      const shapeOpts = SHAPE_LIST.concat(userShapes.map((u) => ['user:' + u.id, '★ ' + u.name]));
      const Wdoc = getW();
      const docItems = (Wdoc && Wdoc.doc && Wdoc.doc.items) || [];
      const layerOpts = [
        ['all', 'All Base Lines'],
        ...docItems.map((it, i) => [`layer:${i}`, `Layer #${i + 1}: ${(it.name || 'Shape ' + (i + 1)).slice(0, 20)}`]),
        ['odd', 'Odd Lines (1, 3, 5…)'],
        ['even', 'Even Lines (2, 4, 6…)'],
        ['selected', 'Selected Line(s) Only'],
      ];
      const shRow = document.createElement('div'); shRow.className = 'gc-grid2';
      shRow.innerHTML = `<label class="gc-field">Shape (${shapeOpts.length})<select id="gcfl-tshape">${shapeOpts.map(([k, l]) => `<option value="${k}"${L.tileShape === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
        + `<label class="gc-field">Line vs Fill<select id="gcfl-tfill">${[['filled', 'Solid WLED'], ['outline', 'Line Outline Only'], ['both', 'WLED + Fine Edge'], ['lead', 'Stained-Glass Lead']].map(([k, l]) => `<option value="${k}"${L.tileFill === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
      const orientRow = document.createElement('div'); orientRow.className = 'gc-grid2';
      orientRow.innerHTML = `<label class="gc-field">Target Layer / Line<select id="gcfl-tgt">${layerOpts.map(([k, l]) => `<option value="${k}"${(L.targetFilter || 'all') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
        + `<label class="gc-field">Orientation<select id="gcfl-orient">${[['rotate', '↻ Rotate w/ Line'], ['horiz', '↔ Horizontal Only'], ['vert', '↕ Vertical Only'], ['hv', '✛ H + V Alternate'], ['chaos', '✕ Random Chaos']].map(([k, l]) => `<option value="${k}"${(L.orientMode || 'rotate') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
      orientRow.querySelector('#gcfl-tgt').onchange = (e) => { L.targetFilter = e.target.value; L.on = true; L.patOn = true; renderOverlay(); };
      orientRow.querySelector('#gcfl-orient').onchange = (e) => { L.orientMode = e.target.value; L.on = true; L.patOn = true; renderOverlay(); };
      shRow.querySelector('#gcfl-tshape').onchange = (e) => { L.tileShape = e.target.value; L.on = true; L.patOn = true; renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab(); };
      shRow.querySelector('#gcfl-tfill').onchange = (e) => { L.tileFill = e.target.value; L.on = true; L.patOn = true; renderOverlay(); };

      secScope.append(orientRow, shRow);
      if (L.tileShape === 'glyph') {
        const glRow = document.createElement('div'); glRow.className = 'gc-grid2';
        glRow.innerHTML = `<label class="gc-field">Letters / Symbols<input type="text" id="gcfl-gtxt" value="${(L.glyphText || 'GEOCRAFT').replace(/"/g, '&quot;')}" style="height:26px;border-radius:5px;border:1px solid #3c4858;background:#14191f;color:#f8fafc;padding:0 6px;font:700 11px/1 inherit"></label>`
          + `<label class="gc-field">Font<select id="gcfl-gfont">${['Georgia', 'Times New Roman', 'Copperplate', 'Arial', 'Verdana', 'monospace'].map((f) => `<option value="${f}"${(L.glyphFont || 'Georgia') === f ? ' selected' : ''}>${f}</option>`).join('')}</select></label>`;
        glRow.querySelector('#gcfl-gtxt').oninput = (e) => { L.glyphText = e.target.value; L.on = true; L.patOn = true; renderOverlay(); };
        glRow.querySelector('#gcfl-gfont').onchange = (e) => { L.glyphFont = e.target.value; L.on = true; L.patOn = true; renderOverlay(); };
        secScope.appendChild(glRow);
      }
      secScope.append(
        mkSl('Shape / Letter Size (px)', 14, 140, 2, L.tileSize, (v) => { L.tileSize = v; L.on = true; L.patOn = true; }),
        mkSl('Line Thickness (px)', 0.1, 14, 0.2, L.tileStrokeW, (v) => { L.tileStrokeW = v; L.on = true; L.patOn = true; }),
        mkSl('Controlled Chaos / Jitter (%)', 0, 100, 2, L.chaos || 0, (v) => { L.chaos = v; L.on = true; L.patOn = true; }),
        mkSl(L.scope === 'follow' ? 'Echo Row Offset (px)' : 'Line Contact Reach (px)', 6, 120, 2, L.touchBand, (v) => { L.touchBand = v; L.on = true; L.patOn = true; }),
        L.scope === 'follow'
          ? mkSl('Parallel Echo Rows (1–3)', 1, 3, 1, L.followRows || 1, (v) => { L.followRows = v; L.on = true; L.patOn = true; })
          : mkSl('Shape Gap (px)', 0, 16, 1, L.tileGap, (v) => { L.tileGap = v; L.on = true; L.patOn = true; }),
        L.scope === 'follow'
          ? mkSl('Size Pulse / Breathing (%)', 0, 75, 5, L.sizePulse || 0, (v) => { L.sizePulse = v; L.on = true; L.patOn = true; })
          : document.createElement('span'),
        mkSl('Layer Opacity (%)', 10, 100, 2, L.patOpacity, (v) => { L.patOpacity = v; L.on = true; L.patOn = true; })
      );
    }

    // ---- Section 2: WLED 18-Palette Color Control for Active Layer ----
    const secC = document.createElement('div'); secC.className = 'gc-sec';
    secC.innerHTML = `<div class="gc-sec-t">WLED Layer Colors (${WLED_PALETTES[L.paletteKey]?.name || 'Aurora'})</div>`
      + `<div class="gc-grid3" id="gcfl-wled-grid" style="max-height:132px;overflow-y:auto;padding-right:2px">${Object.entries(WLED_PALETTES).map(([k, p]) => `<button type="button" class="gc-btn sm${L.paletteKey === k ? ' pri' : ''}" data-wp="${k}" style="justify-content:center;font-size:9.5px;padding:0 3px;background:linear-gradient(90deg,${p.stops.join(',')});color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.9);border-color:${L.paletteKey === k ? '#fff' : '#475569'}">${p.name}</button>`).join('')}</div>`
      + `<div class="gc-grid2">`
      + `<label class="gc-field">Flow Type<select id="gcfl-ctype">${[['linear', 'Linear Wave'], ['radial', 'Radial Glow'], ['solid', 'Solid Tint']].map(([k, l]) => `<option value="${k}"${L.colorType === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `<label class="gc-field">Blend Mode<select id="gcfl-cblend">${[['normal', 'Normal'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay'], ['difference', 'Difference']].map(([k, l]) => `<option value="${k}"${L.colorBlend === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `</div>`
      + `<div class="gc-grid2">`
      + `<button type="button" class="gc-btn sm" id="gcfl-map-st" style="justify-content:center;font-size:10px" title="Map active WLED palette directly onto selected vector strokes">⚡ WLED → Strokes</button>`
      + `<button type="button" class="gc-btn sm" id="gcfl-map-fl" style="justify-content:center;font-size:10px" title="Map active WLED palette directly onto selected vector fills">⚡ WLED → Fills</button>`
      + `</div>`;
    secC.querySelectorAll('[data-wp]').forEach((b) => { b.onclick = () => { applyWledPalette(b.dataset.wp); if (window.GeoCraft) window.GeoCraft.renderLab(); }; });
    secC.querySelector('#gcfl-ctype').onchange = (e) => { L.colorType = e.target.value; L.on = true; L.colorOn = true; renderOverlay(); };
    secC.querySelector('#gcfl-cblend').onchange = (e) => { L.colorBlend = e.target.value; L.on = true; L.colorOn = true; renderOverlay(); };
    secC.querySelector('#gcfl-map-st').onclick = () => applyPaletteToSelected(false);
    secC.querySelector('#gcfl-map-fl').onclick = () => applyPaletteToSelected(true);
    secC.append(
      mkSl('WLED Phase Shift (%)', 0, 100, 2, L.phase, (v) => { L.phase = v; L.on = true; L.colorOn = true; }),
      mkSl('Wave Repeats (1×–6×)', 1, 6, 1, L.repeat, (v) => { L.repeat = v; L.on = true; L.colorOn = true; }),
      mkSl('Gradient Angle (°)', 0, 360, 5, L.angle, (v) => { L.angle = v; L.on = true; L.colorOn = true; }),
      mkSl('Color Opacity (%)', 10, 100, 2, L.colorOpacity, (v) => { L.colorOpacity = v; L.on = true; L.colorOn = true; })
    );

    const actRow = document.createElement('div'); actRow.className = 'gc-grid2';
    actRow.innerHTML = `<button type="button" class="gc-btn sm pri" id="gcfl-bake" style="justify-content:center">✦ Bake Stack to Vector</button>`
      + `<button type="button" class="gc-btn sm" id="gcfl-off-all" style="justify-content:center">✕ All Filters OFF</button>`;
    actRow.querySelector('#gcfl-bake').onclick = bakeFilterToVector;
    actRow.querySelector('#gcfl-off-all').onclick = () => { stack.forEach((x) => { x.on = false; x.colorOn = false; x.patOn = false; }); renderOverlay(); if (window.GeoCraft) window.GeoCraft.renderLab(); toast('All Filter Layers disabled — raw vector lines restored.'); };

    if (uiSub === 'stack') body.append(secStack, actRow);
    else if (uiSub === 'geo') body.append(secScope, actRow);
    else {
      body.append(secC);
      if (window.GeoStyles && window.GeoStyles.renderGradientBuilder) window.GeoStyles.renderGradientBuilder(body);
      body.append(actRow);
    }
  }

  let syncBoundSv = null, liveRaf = 0;
  function bindInstantSync() {
    const W = getW();
    if (!W || !W.sv || syncBoundSv === W.sv) return;
    syncBoundSv = W.sv;
    const kick = () => {
      if (!stack.some((L) => L.on && (L.colorOn || L.patOn))) return;
      if (liveRaf) return;
      liveRaf = requestAnimationFrame(() => { liveRaf = 0; renderOverlay(); });
    };
    W.sv.addEventListener('pointerup', () => { setTimeout(kick, 16); });
    W.sv.addEventListener('pointermove', (e) => { if (e.buttons) kick(); });
    window.addEventListener('keyup', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Delete', 'Backspace', 'z', 'y'].includes(e.key)) setTimeout(kick, 25);
    });
  }

  function getExportSvg() {
    if (!stack.some((L) => L.on && (L.colorOn || L.patOn))) return '';
    renderOverlay();
    const W = getW();
    if (!W || !W.sv) return '';
    const g = W.sv.querySelector('#gc-filter-layers');
    if (!g || !g.innerHTML.trim()) return '';
    return `<g id="gc-visual-filters" data-geocraft-filters="true">${g.innerHTML}</g>`;
  }

  setInterval(() => {
    bindInstantSync();
    if (stack.some((L) => L.on && (L.colorOn || L.patOn))) renderOverlay();
  }, 450);

  window.GeoFilters = {
    state,
    stack,
    WLED_PALETTES,
    SHAPE_LIST,
    samplePalette,
    applyWledPalette,
    applyStackPreset,
    applyPaletteToSelected,
    bakeFilterToVector,
    renderOverlay,
    renderPanel,
    getActiveIdx: () => activeIdx,
    getExportSvg,
    shouldHideBase: () => !!(hideBase && stack.some((L) => L.on && (L.colorOn || L.patOn))),
    isActive: () => stack.some((L) => L.on && (L.colorOn || L.patOn)),
  };
})();

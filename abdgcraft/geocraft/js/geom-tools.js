/* GeoCraft Virtual Physical Drafting Tools & Pixel-Offset Anchor/Tooth System (js/geom-tools.js)
 * Interactive on-canvas instruments:
 *   1. Virtual Spirograph (real meshing toothed gear on Round, Square, Triangle, Oval, OR any custom selected shape + border pixel offset!)
 *   2. Virtual Protractor (360° / 180° draggable, rotatable, click/drag to draw exact angle rays)
 *   3. Virtual Compass (draggable pivot pin + radius leg + interactive arc/circle sweep)
 *   4. Virtual Ruler / Straightedge (graduated px ruler, rotate & trace flush along edge)
 *   5. Virtual Set Square (30°/60°/90° & 45°/45°/90° drafting triangle, trace any edge)
 *   6. Pixel Anchor & Border Offset System (perimeter px anchors + tooth pitch + ±px border offset on all sides of Square, Round, Triangle, Oval or ANY shape)
 * 100% offline. Commits every drawn curve/line as real editable Bézier paths in ABD_vector. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function getState() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeomCraft && window.GeomCraft.toast) window.GeomCraft.toast(msg); }

  // ------------------------------------------------------------------ Perimeter Sampler & Pixel-Offset Normal Engine
  // Builds a closed polygon ring for Square, Round, Triangle, Oval, or ANY selected ABD_vector path,
  // computes uniform arc-length samples, outward normals, and exact ±borderOffsetPx shifted perimeter!
  function buildBaseRing(shapeKind, cx, cy, rx, ry, customPath, rotDeg = 0, customOffset = null) {
    let pts = [];
    if (shapeKind === 'custom' && customPath && customPath.t === 'path' && customPath.sub && customPath.sub[0]) {
      const sp = customPath.sub[0];
      const s = sp.s, n = s.length;
      const segs = sp.c ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const a = s[i], b = s[(i + 1) % n];
        for (let j = 0; j < 18; j++) {
          const t = j / 18, u = 1 - t;
          pts.push([
            u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
            u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
          ]);
        }
      }
      if (pts.length >= 3) {
        if (customOffset) {
          const { dx = 0, dy = 0, sx = 1, sy = 1, ocx = cx, ocy = cy } = customOffset;
          pts = pts.map(([x, y]) => [ocx + (x - ocx) * sx + dx, ocy + (y - ocy) * sy + dy]);
        }
      }
    }
    if (!pts.length && shapeKind === 'rack') {
      // Straight toothed stadium/pill rack (two parallel straight edges + semicircular caps)
      const straight = Math.max(40, rx * 1.4), capR = Math.max(18, ry * 0.28);
      const halfL = straight / 2;
      for (let j = 0; j < 40; j++) { const t = j / 40; pts.push([cx - halfL + t * straight, cy - capR]); }
      for (let j = 0; j < 30; j++) { const a = -Math.PI / 2 + (j / 30) * Math.PI; pts.push([cx + halfL + Math.cos(a) * capR, cy + Math.sin(a) * capR]); }
      for (let j = 0; j < 40; j++) { const t = j / 40; pts.push([cx + halfL - t * straight, cy + capR]); }
      for (let j = 0; j < 30; j++) { const a = Math.PI / 2 + (j / 30) * Math.PI; pts.push([cx - halfL + Math.cos(a) * capR, cy + Math.sin(a) * capR]); }
    } else if (!pts.length && shapeKind === 'square') {
      const corners = [[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]];
      for (let i = 0; i < 4; i++) {
        const a = corners[i], b = corners[(i + 1) % 4];
        for (let j = 0; j < 40; j++) { const t = j / 40; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
    } else if (!pts.length && shapeKind === 'triangle') {
      const corners = [];
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
        corners.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
      for (let i = 0; i < 3; i++) {
        const a = corners[i], b = corners[(i + 1) % 3];
        for (let j = 0; j < 50; j++) { const t = j / 50; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
    } else if (!pts.length && (shapeKind === 'hexagon' || shapeKind === 'octagon')) {
      const sides = shapeKind === 'hexagon' ? 6 : 8;
      const corners = [];
      for (let i = 0; i < sides; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
        corners.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
      const perEdge = Math.round(180 / sides);
      for (let i = 0; i < sides; i++) {
        const a = corners[i], b = corners[(i + 1) % sides];
        for (let j = 0; j < perEdge; j++) { const t = j / perEdge; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
    } else if (!pts.length && shapeKind === 'star5') {
      const corners = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const f = i % 2 === 0 ? 1 : 0.46;
        corners.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]);
      }
      for (let i = 0; i < 10; i++) {
        const a = corners[i], b = corners[(i + 1) % 10];
        for (let j = 0; j < 18; j++) { const t = j / 18; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      }
    } else if (!pts.length) {
      // Round or Oval
      const useRy = shapeKind === 'round' ? rx : ry;
      const steps = 180;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * useRy]);
      }
    }
    if (rotDeg && pts.length) {
      const rad = (rotDeg * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
      pts = pts.map(([x, y]) => [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs]);
    }
    return pts;
  }

  // Ensure clockwise orientation in SVG screen space (so outward normal is (dy, -dx))
  function ensureCW(pts) {
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      area += (b[0] - a[0]) * (b[1] + a[1]);
    }
    return area > 0 ? pts.slice().reverse() : pts;
  }

  function resampleRingByPitch(rawPts, pitchPx, offsetPx) {
    const pts = ensureCW(rawPts);
    const n = pts.length;
    if (n < 3) return { pts: [], normals: [], totalLen: 0 };
    const cum = [0];
    for (let i = 1; i <= n; i++) {
      const a = pts[i - 1], b = pts[i % n];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const totalLen = cum[n] || 1;
    const count = Math.max(8, Math.min(960, Math.round(totalLen / Math.max(2, pitchPx))));
    const outPts = [], outNorm = [];
    let k = 0;
    for (let i = 0; i < count; i++) {
      const target = (i / count) * totalLen;
      while (k < n - 1 && cum[k + 1] < target) k++;
      const a = pts[k], b = pts[(k + 1) % n];
      const segL = (cum[k + 1] - cum[k]) || 1;
      const f = (target - cum[k]) / segL;
      const x = a[0] + (b[0] - a[0]) * f;
      const y = a[1] + (b[1] - a[1]) * f;
      // Tangent using neighbor window for smooth corners
      const prev = pts[(k - 1 + n) % n], nxt = pts[(k + 2) % n];
      let tx = nxt[0] - prev[0], ty = nxt[1] - prev[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      // Outward normal for CW screen polygon is (ty, -tx)
      const nx = ty, ny = -tx;
      outPts.push([x + nx * offsetPx, y + ny * offsetPx]);
      outNorm.push([nx, ny]);
    }
    return { pts: outPts, normals: outNorm, totalLen, count };
  }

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

  function commitPathToCanvas(d, label, opts = {}) {
    const W = getState();
    if (!W || !d) return null;
    const sub = window.ABD_vector.parseD(d);
    if (!sub.length) return null;
    W.api.push();
    const pnt = W.paint || { fill: '#077568', stroke: '#1d2330', sw: 0.05 };
    const strokeCol = opts.stroke || (pnt.stroke && pnt.stroke !== 'none' ? pnt.stroke : '#077568');
    const it = {
      t: 'path',
      sub,
      fill: opts.fill != null ? opts.fill : 'none',
      stroke: strokeCol,
      sw: opts.sw != null ? opts.sw : (pnt.sw != null ? pnt.sw : 0.05),
      cap: 'round',
      join: 'round',
      name: label || 'Drafted Path',
    };
    W.doc.items.push(it);
    W.api.pick([it]);
    return it;
  }

  // ------------------------------------------------------------------ Active Virtual Tool State
  // Protractor readings snap to whole degrees; Shift snaps to the 5° ticks; Alt leaves them free (the exact pointer angle)
  function protSnap(deg, e) { if (e && e.altKey) return Math.round(deg * 100) / 100; const st = e && e.shiftKey ? 5 : 1; return ((Math.round(deg / st) * st) % 360 + 360) % 360; }
  const TOOLS = {
    active: null, // 'spiro' | 'protractor' | 'compass' | 'ruler' | 'setsquare' | 'anchors' | null
    spiro: {
      cx: 800, cy: 800, rx: 340, ry: 340,
      outerRot: 0,    // outer shape rotation (deg)
      customOrig: null, // { cx, cy, rx, ry } of loaded custom shape for live moving & resizing
      shape: 'square', // 'square' | 'round' | 'rack' | 'triangle' | 'oval' | 'custom'
      gearShape: 'round', // 'round' | 'cross' | 'football' | 'pick' | 'bar' | 'custom'
      customPath: null,
      customPaths: [], // supports multiple selected shapes/arcs as one track assembly
      activeTrackIdx: 0,
      gearCustomPath: null,
      side: 'inside', // 'inside' | 'outside' | 'both'
      toothStyle: 'tri', // 'tri' | 'trap' | 'square' | 'round' | 'saw'
      toothWidthPct: 70, // 20..95% tooth crest/base width
      toothPattern: 'all', // 'all' | 'every2' | 'every3' | '2on1off' | 'alt'
      grooveSide: 'all', // 'all' | 'top' | 'right' | 'bottom' | 'left' (attach grooves to ONLY one side!)
      offsetPx: 24,   // border pixel offset so teeth/anchors clear adjacent objects
      toothPitchPx: 28,
      toothDepthPx: 12,
      gearR: 108,
      penPct: 72,     // pen hole position (% of gear radius)
      penAngleOff: 0, // spiral hole angle offset (deg)
      penColor: '#077568',
      extraPens: [],  // additional simultaneous drawing contact points: [{ pct, angOff, color, trail: [] }]
      liveMap: true,  // real-time ghost trajectory preview of all contact points before committing!
      mapTurns: 2,    // how many turns to preview/map (1..8)
      mapDir: 1,      // 1 = forward (CW / Right), -1 = reverse (CCW / Left)
      rollSpeed: 18,  // physical animation speed (px per frame)
      playing: false,
      targetDist: 0,
      arcDist: 0,     // distance rolled along track (px)
      activeTooth: 0,
      trail: [],
      animId: 0,
    },
    protractor: { cx: 800, cy: 840, r: 330, rot: 0, full360: false, rayLen: 380, armAng: -45, stepDeg: 30, sweepCount: 6 },
    compass: { cx: 800, cy: 800, r: 260, startAng: -45, sweepAng: 180, animId: 0 },
    ruler: { x: 400, y: 800, len: 840, rot: 0, h: 64 },
    setsquare: { x: 520, y: 960, size: 440, rot: 0, kind: '30-60' }, // '30-60' | '45-45'
    anchors: {
      shape: 'square', // 'square' | 'round' | 'triangle' | 'oval' | 'selected'
      cx: 800, cy: 800, rx: 300, ry: 220,
      offsetPx: 20,
      anchorPitchPx: 40,
      toothDepthPx: 10,
      showTeeth: true,
      points: [], // live snap-ready pixel anchors
    },
    exlicon: { cx: 800, cy: 800, r: 390, rot: 0, arcSweep: 160 },
    stardisc: { cx: 800, cy: 800, r: 290, rot: 0, sides: 5, chain: [] },
    stencil: { x: 480, y: 360, w: 600, h: 880, rot: 0, customIdx: -1, builtinKind: 'kokuyo' },
    wheelpen: { wheel: 'fine', pitchPx: 16, dotR: 3.5, trail: [], curPt: null, spinDeg: 0 }, // 'fine' | 'coarse' | 'dashdot' | 'scallop'
    mathruler: { x: 420, y: 340, w: 680, h: 900, rot: 0 },
    dividers: { ax: 640, ay: 800, bx: 880, by: 800, steps: 6 },
  };

  // Polar radius of non-circular Spirograph rolling gears (Round, Cross, Football/Eye, Reuleaux Pick, Oblong Bar, or Custom Shape)
  function gearProfileR(gearShape, baseR, theta, customGear) {
    if (gearShape === 'custom' && customGear && customGear._polar) {
      const arr = customGear._polar, n = arr.length;
      const idx = ((((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2)) * n;
      const i0 = Math.floor(idx) % n, i1 = (i0 + 1) % n, f = idx - Math.floor(idx);
      return baseR * (arr[i0] * (1 - f) + arr[i1] * f);
    }
    if (gearShape === 'cross') return baseR * (0.72 + 0.34 * Math.pow(Math.abs(Math.cos(2 * theta)), 1.6));
    if (gearShape === 'football') return baseR * (0.58 + 0.48 * Math.pow(Math.abs(Math.cos(theta)), 1.2));
    if (gearShape === 'pick') return baseR * (0.86 + 0.16 * Math.cos(3 * theta));
    if (gearShape === 'bar') return baseR * (0.52 + 0.54 * Math.pow(Math.abs(Math.cos(theta)), 2.2));
    return baseR;
  }

  function buildCustomGearPolar(pathItem) {
    const pts = buildBaseRing('custom', 0, 0, 50, 50, pathItem);
    if (pts.length < 3) return null;
    let cx = 0, cy = 0;
    pts.forEach(([x, y]) => { cx += x; cy += y; });
    cx /= pts.length; cy /= pts.length;
    const bins = 72, radii = new Array(bins).fill(0), counts = new Array(bins).fill(0);
    let maxR = 1;
    pts.forEach(([x, y]) => {
      const r = Math.hypot(x - cx, y - cy);
      if (r > maxR) maxR = r;
      const a = ((Math.atan2(y - cy, x - cx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const b = Math.floor((a / (Math.PI * 2)) * bins) % bins;
      radii[b] += r; counts[b]++;
    });
    const norm = radii.map((sum, i) => (counts[i] ? (sum / counts[i]) / maxR : 0.75));
    return { _polar: norm };
  }

  function spiroCustomXform(sp) {
    if (sp.shape !== 'custom' || !sp.customOrig) return null;
    const o = sp.customOrig;
    return {
      ocx: o.cx, ocy: o.cy,
      dx: sp.cx - o.cx, dy: sp.cy - o.cy,
      sx: sp.rx / Math.max(10, o.rx), sy: sp.ry / Math.max(10, o.ry),
    };
  }

  function loadCustomOuterPaths(sp, sels) {
    if (!sels || !sels.length) return false;
    sp.customPaths = sels;
    sp.customPath = sels[0];
    sp.activeTrackIdx = 0;
    const raw = buildBaseRing('custom', sp.cx, sp.cy, sp.rx, sp.ry, sels[0]);
    if (raw.length >= 3) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      raw.forEach(([x, y]) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; });
      const ocx = (x0 + x1) / 2, ocy = (y0 + y1) / 2;
      const orx = Math.max(20, (x1 - x0) / 2), ory = Math.max(20, (y1 - y0) / 2);
      sp.customOrig = { cx: ocx, cy: ocy, rx: orx, ry: ory };
      sp.cx = ocx; sp.cy = ocy; sp.rx = orx; sp.ry = ory; sp.outerRot = 0;
    }
    return true;
  }

  // Compute current Spirograph track + gear center + pen point for a given rolled distance `s`
  function evalSpiroState(sp, dist) {
    const activeCustom = (sp.customPaths && sp.customPaths.length) ? sp.customPaths[sp.activeTrackIdx % sp.customPaths.length] : sp.customPath;
    const base = buildBaseRing(sp.shape, sp.cx, sp.cy, sp.rx, sp.ry, activeCustom, sp.outerRot || 0, spiroCustomXform(sp));
    const isCenter = sp.side === 'center';
    const useOutside = sp.side === 'outside';
    const signedOffset = isCenter ? 0 : (useOutside ? sp.offsetPx : -sp.offsetPx);
    const track = resampleRingByPitch(base, sp.toothPitchPx, signedOffset);
    if (!track.pts.length) return null;
    const total = track.totalLen || 1;
    const dMod = ((dist % total) + total) % total;
    const idxF = (dMod / total) * track.pts.length;
    const i0 = Math.floor(idxF) % track.pts.length;
    const i1 = (i0 + 1) % track.pts.length;
    const frac = idxF - Math.floor(idxF);
    const px = track.pts[i0][0] + (track.pts[i1][0] - track.pts[i0][0]) * frac;
    const py = track.pts[i0][1] + (track.pts[i1][1] - track.pts[i0][1]) * frac;
    const nx = track.normals[i0][0] + (track.normals[i1][0] - track.normals[i0][0]) * frac;
    const ny = track.normals[i0][1] + (track.normals[i1][1] - track.normals[i0][1]) * frac;
    const nl = Math.hypot(nx, ny) || 1;
    const unx = nx / nl, uny = ny / nl;

    const dir = useOutside ? 1 : -1;
    const contactAng = Math.atan2(-dir * uny, -dir * unx);
    const spinAng = contactAng - dir * (dist / Math.max(8, sp.gearR));
    const localContactTheta = contactAng - spinAng;
    const effR = gearProfileR(sp.gearShape || 'round', sp.gearR, localContactTheta, sp.gearCustomPath);
    const radialShift = isCenter ? 0 : (dir * effR);
    const gx = px + unx * radialShift;
    const gy = py + uny * radialShift;
    const penDist = sp.gearR * (sp.penPct / 100);
    const penAng = spinAng + ((sp.penAngleOff || 0) * Math.PI) / 180;
    const penX = gx + Math.cos(penAng) * penDist;
    const penY = gy + Math.sin(penAng) * penDist;
    const extraPenPts = (sp.extraPens || []).map((ep) => {
      const ea = spinAng + ((ep.angOff || 0) * Math.PI) / 180;
      const ed = sp.gearR * ((ep.pct || 50) / 100);
      return [gx + Math.cos(ea) * ed, gy + Math.sin(ea) * ed];
    });
    sp.activeTooth = i0;
    return { track, base, contact: [px, py], normal: [unx, uny], gear: [gx, gy], spinAng, pen: [penX, penY], extraPenPts, toothIdx: i0 };
  }

  // Compute real-time ghost mapped trajectories for primary + all extra contact points (without mutating live trail!)
  function computeMappedTrails(sp, turns) {
    const activeCustom = (sp.customPaths && sp.customPaths.length) ? sp.customPaths[sp.activeTrackIdx % sp.customPaths.length] : sp.customPath;
    const base = buildBaseRing(sp.shape, sp.cx, sp.cy, sp.rx, sp.ry, activeCustom, sp.outerRot || 0, spiroCustomXform(sp));
    const isCenter = sp.side === 'center';
    const useOutside = sp.side === 'outside';
    const signedOffset = isCenter ? 0 : (useOutside ? sp.offsetPx : -sp.offsetPx);
    const track = resampleRingByPitch(base, sp.toothPitchPx, signedOffset);
    if (!track.pts.length) return null;
    const total = track.totalLen || 1;
    const dir = useOutside ? 1 : -1;
    const count = track.pts.length;
    const steps = Math.min(720, Math.max(96, Math.round(turns * 140)));
    const totalDist = total * turns * (sp.mapDir === -1 ? -1 : 1);
    const primary = [];
    const extras = (sp.extraPens || []).map(() => []);

    for (let s = 0; s <= steps; s++) {
      const dist = sp.arcDist + (s / steps) * totalDist;
      const dMod = ((dist % total) + total) % total;
      const idxF = (dMod / total) * count;
      const i0 = Math.floor(idxF) % count, i1 = (i0 + 1) % count, frac = idxF - Math.floor(idxF);
      const px = track.pts[i0][0] + (track.pts[i1][0] - track.pts[i0][0]) * frac;
      const py = track.pts[i0][1] + (track.pts[i1][1] - track.pts[i0][1]) * frac;
      const nx = track.normals[i0][0] + (track.normals[i1][0] - track.normals[i0][0]) * frac;
      const ny = track.normals[i0][1] + (track.normals[i1][1] - track.normals[i0][1]) * frac;
      const nl = Math.hypot(nx, ny) || 1, unx = nx / nl, uny = ny / nl;
      const contactAng = Math.atan2(-dir * uny, -dir * unx);
      const spinAng = contactAng - dir * (dist / Math.max(8, sp.gearR));
      const effR = gearProfileR(sp.gearShape || 'round', sp.gearR, contactAng - spinAng, sp.gearCustomPath);
      const radialShift = isCenter ? 0 : (dir * effR);
      const gx = px + unx * radialShift, gy = py + uny * radialShift;
      const pa = spinAng + ((sp.penAngleOff || 0) * Math.PI) / 180;
      const pd = sp.gearR * (sp.penPct / 100);
      primary.push([gx + Math.cos(pa) * pd, gy + Math.sin(pa) * pd]);
      (sp.extraPens || []).forEach((ep, ei) => {
        const ea = spinAng + ((ep.angOff || 0) * Math.PI) / 180;
        const ed = sp.gearR * ((ep.pct || 50) / 100);
        extras[ei].push([gx + Math.cos(ea) * ed, gy + Math.sin(ea) * ed]);
      });
    }
    return { primary, extras };
  }

  function commitMappedPaths() {
    const sp = TOOLS.spiro;
    const mapped = computeMappedTrails(sp, sp.mapTurns || 2);
    if (!mapped || mapped.primary.length < 3) return toast('Nothing to commit yet.');
    let n = 0;
    commitPathToCanvas(smoothOpenD(mapped.primary), `Mapped #1 (${sp.shape}/${sp.gearShape}, ${sp.mapTurns}×)`, { stroke: sp.penColor || '#077568' });
    n++;
    (sp.extraPens || []).forEach((ep, ei) => {
      if (mapped.extras[ei] && mapped.extras[ei].length >= 3) {
        commitPathToCanvas(smoothOpenD(mapped.extras[ei]), `Mapped #${ei + 2} (${sp.shape}/${sp.gearShape}, ${sp.mapTurns}×)`, { stroke: ep.color || '#e11d48' });
        n++;
      }
    });
    renderVirtualTool();
    toast(`Committed ${n} mapped contact-point path${n === 1 ? '' : 's'} as editable Bézier geometry!`);
  }

  // Helper: Draw a physical angled Technical Drafting Pen / Stylus Nib touching (x, y)
  function drawStylusNibSvg(x, y, col, u) {
    const tipX = r2(x), tipY = r2(y);
    return `<g pointer-events="none" transform="translate(${tipX} ${tipY}) rotate(-38)">`
      + `<polygon points="0,0 ${r2(4 * u)},${r2(-12 * u)} ${r2(-4 * u)},${r2(-12 * u)}" fill="#e2e8f0" stroke="#0f172a" stroke-width="${0.9 * u}"/>`
      + `<rect x="${r2(-4.5 * u)}" y="${r2(-44 * u)}" width="${r2(9 * u)}" height="${r2(32 * u)}" rx="${r2(2 * u)}" fill="#1e293b" stroke="#0f172a" stroke-width="${0.9 * u}"/>`
      + `<rect x="${r2(-4.5 * u)}" y="${r2(-20 * u)}" width="${r2(9 * u)}" height="${r2(5 * u)}" fill="${col || '#077568'}"/>`
      + `<circle cx="0" cy="0" r="${r2(2.4 * u)}" fill="${col || '#e11d48'}"/>`
      + `</g>`;
  }

  // Check if tooth index i/n falls on the chosen single side (top, right, bottom, left) or all sides
  function isIndexOnGrooveSide(i, n, grooveSide) {
    if (!grooveSide || grooveSide === 'all') return true;
    const f = i / Math.max(1, n);
    // In CW screen polygon starting top-left (square/rect/round/etc.): 0..0.25=top, 0.25..0.5=right, 0.5..0.75=bottom, 0.75..1=left
    if (grooveSide === 'top') return f >= 0 && f < 0.25;
    if (grooveSide === 'right') return f >= 0.25 && f < 0.5;
    if (grooveSide === 'bottom') return f >= 0.5 && f < 0.75;
    if (grooveSide === 'left') return f >= 0.75 && f <= 1;
    return true;
  }

  // Build SVG toothed ring string supporting 5 profiles + variable Tooth Width % (20..95%) + Skip Patterns + Single-Side Groove Attachment!
  function toothedRingPath(track, depth, sideDir, style = 'tri', widthPct = 70, pattern = 'all', grooveSide = 'all') {
    const pts = track.pts, norms = track.normals, n = pts.length;
    if (n < 4) return '';
    const wFrac = clamp((widthPct || 70) / 100, 0.15, 0.96);
    const pad = (1 - wFrac) / 2;
    let d = '';
    for (let i = 0; i < n; i++) {
      const p = pts[i], nm = norms[i];
      const nxt = pts[(i + 1) % n], nnm = norms[(i + 1) % n];
      const lerp = (t, lift) => [
        p[0] + (nxt[0] - p[0]) * t + (nm[0] + (nnm[0] - nm[0]) * t) * lift * sideDir,
        p[1] + (nxt[1] - p[1]) * t + (nm[1] + (nnm[1] - nm[1]) * t) * lift * sideDir,
      ];
      if (i === 0) d += `M${r2(p[0])} ${r2(p[1])}`;
      else d += `L${r2(p[0])} ${r2(p[1])}`;
      if (!isIndexOnGrooveSide(i, n, grooveSide)) continue;
      const skip = (pattern === 'every2' && i % 2 === 1)
        || (pattern === 'every3' && i % 3 !== 0)
        || (pattern === '2on1off' && i % 3 === 2);
      if (skip) continue;
      const effDepth = (pattern === 'alt' && i % 2 === 1) ? depth * 0.48 : depth;
      if (style === 'trap') {
        const a0 = lerp(pad, 0), a = lerp(pad + wFrac * 0.25, effDepth), b = lerp(1 - pad - wFrac * 0.25, effDepth), b0 = lerp(1 - pad, 0);
        d += `L${r2(a0[0])} ${r2(a0[1])}L${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}L${r2(b0[0])} ${r2(b0[1])}`;
      } else if (style === 'square') {
        const a = lerp(pad, 0), b = lerp(pad, effDepth), c = lerp(1 - pad, effDepth), e = lerp(1 - pad, 0);
        d += `L${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}L${r2(c[0])} ${r2(c[1])}L${r2(e[0])} ${r2(e[1])}`;
      } else if (style === 'round') {
        const a0 = lerp(pad, 0), m = lerp(0.5, effDepth * 1.45), b0 = lerp(1 - pad, 0);
        d += `L${r2(a0[0])} ${r2(a0[1])}Q${r2(m[0])} ${r2(m[1])} ${r2(b0[0])} ${r2(b0[1])}`;
      } else if (style === 'saw') {
        const a0 = lerp(pad, 0), tip = lerp(1 - pad, effDepth), b0 = lerp(1 - pad, 0);
        d += `L${r2(a0[0])} ${r2(a0[1])}L${r2(tip[0])} ${r2(tip[1])}L${r2(b0[0])} ${r2(b0[1])}`;
      } else {
        const a0 = lerp(pad, 0), m = lerp(0.5, effDepth), b0 = lerp(1 - pad, 0);
        d += `L${r2(a0[0])} ${r2(a0[1])}L${r2(m[0])} ${r2(m[1])}L${r2(b0[0])} ${r2(b0[1])}`;
      }
    }
    return d + 'Z';
  }

  // ------------------------------------------------------------------ Render Virtual Instrument Overlay onto SVG
  let overlayG = null;
  function ensureOverlay() {
    const W = getState();
    if (!W || !W.sv) return null;
    if (overlayG && overlayG.isConnected) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-vtool-layer';
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  // Helper: Draw full pixel size guides, ruler ticks, resize/rotate/move handles, and tooth-offset indicator on ANY outer shape
  function drawOuterGuidesSvg(st, sp, u) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    st.base.forEach(([x, y]) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; });
    if (!isFinite(x0)) return '';
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const wIn = (w / 96).toFixed(2), wMm = (w * 25.4 / 96).toFixed(1);
    const hMm = (h * 25.4 / 96).toFixed(1);
    let s = '';

    // Outer bounding frame (calm blue-purple guide box)
    s += `<rect x="${r2(x0)}" y="${r2(y0)}" width="${r2(w)}" height="${r2(h)}" fill="none" stroke="#818cf8" stroke-opacity="0.45" stroke-width="${0.9 * u}" stroke-dasharray="${3 * u} ${3 * u}" pointer-events="none"/>`;
    // Center crosshair guides (soft purple)
    s += `<line x1="${r2(x0)}" y1="${r2(cy)}" x2="${r2(x1)}" y2="${r2(cy)}" stroke="#a78bfa" stroke-opacity="0.32" stroke-width="${0.75 * u}" stroke-dasharray="${4 * u} ${4 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(cx)}" y1="${r2(y0)}" x2="${r2(cx)}" y2="${r2(y1)}" stroke="#a78bfa" stroke-opacity="0.32" stroke-width="${0.75 * u}" stroke-dasharray="${4 * u} ${4 * u}" pointer-events="none"/>`;

    // Top Horizontal Pixel Dimension Line + Ruler Ticks (calm Slate Blue)
    const topY = y0 - 22 * u;
    s += `<line x1="${r2(x0)}" y1="${r2(y0)}" x2="${r2(x0)}" y2="${r2(topY - 4 * u)}" stroke="#60a5fa" stroke-opacity="0.6" stroke-width="${0.8 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(x1)}" y1="${r2(y0)}" x2="${r2(x1)}" y2="${r2(topY - 4 * u)}" stroke="#60a5fa" stroke-opacity="0.6" stroke-width="${0.8 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(x0)}" y1="${r2(topY)}" x2="${r2(x1)}" y2="${r2(topY)}" stroke="#60a5fa" stroke-width="${1.2 * u}" pointer-events="none"/>`;
    for (let t = 0; t <= w + 0.5; t += 20) {
      const maj = t % 100 === 0;
      s += `<line x1="${r2(x0 + t)}" y1="${r2(topY)}" x2="${r2(x0 + t)}" y2="${r2(topY + (maj ? 7 : 4) * u)}" stroke="${maj ? '#60a5fa' : '#a78bfa'}" stroke-width="${(maj ? 1.1 : 0.65) * u}" pointer-events="none"/>`;
    }
    const wLbl = `W: ${Math.round(w)} px (${wIn}" · ${wMm}mm)`;
    const wPillW = Math.max(120, wLbl.length * 5.8) * u;
    s += `<rect x="${r2(cx - wPillW / 2)}" y="${r2(topY - 15 * u)}" width="${r2(wPillW)}" height="${r2(14 * u)}" rx="${3 * u}" fill="#2e3744" fill-opacity="0.92" stroke="#818cf8" stroke-width="${0.85 * u}" pointer-events="none"/>`;
    s += `<text x="${r2(cx)}" y="${r2(topY - 4.5 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#dbeafe" text-anchor="middle" pointer-events="none">${wLbl}</text>`;

    // Left Vertical Pixel Dimension Line + Ruler Ticks (calm Slate Blue & Soft Purple)
    const leftX = x0 - 22 * u;
    s += `<line x1="${r2(x0)}" y1="${r2(y0)}" x2="${r2(leftX - 4 * u)}" y2="${r2(y0)}" stroke="#60a5fa" stroke-opacity="0.6" stroke-width="${0.8 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(x0)}" y1="${r2(y1)}" x2="${r2(leftX - 4 * u)}" y2="${r2(y1)}" stroke="#60a5fa" stroke-opacity="0.6" stroke-width="${0.8 * u}" pointer-events="none"/>`;
    s += `<line x1="${r2(leftX)}" y1="${r2(y0)}" x2="${r2(leftX)}" y2="${r2(y1)}" stroke="#60a5fa" stroke-width="${1.2 * u}" pointer-events="none"/>`;
    for (let t = 0; t <= h + 0.5; t += 20) {
      const maj = t % 100 === 0;
      s += `<line x1="${r2(leftX)}" y1="${r2(y0 + t)}" x2="${r2(leftX + (maj ? 7 : 4) * u)}" y2="${r2(y0 + t)}" stroke="${maj ? '#60a5fa' : '#a78bfa'}" stroke-width="${(maj ? 1.1 : 0.65) * u}" pointer-events="none"/>`;
    }
    const hLbl = `H: ${Math.round(h)} px (${hMm}mm)`;
    const hPillW = Math.max(92, hLbl.length * 5.8) * u;
    s += `<g transform="translate(${r2(leftX - 10 * u)} ${r2(cy)}) rotate(-90)" pointer-events="none">`;
    s += `<rect x="${r2(-hPillW / 2)}" y="${r2(-7 * u)}" width="${r2(hPillW)}" height="${r2(14 * u)}" rx="${3 * u}" fill="#2e3744" fill-opacity="0.92" stroke="#818cf8" stroke-width="${0.85 * u}"/>`;
    s += `<text x="0" y="${r2(3.5 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#dbeafe" text-anchor="middle">${hLbl}</text>`;
    s += `</g>`;

    // Interactive Outer Shape Resize Handles (East, South, SE Corner) & Top Rotate Handle
    const hs = 5.5 * u;
    s += `<rect data-vt="spiro-resize-e" x="${r2(x1 - hs)}" y="${r2(cy - hs)}" width="${r2(hs * 2)}" height="${r2(hs * 2)}" rx="${2 * u}" fill="#fff" stroke="#0284c7" stroke-width="${1.6 * u}" style="cursor:ew-resize"><title>Drag to resize Outer Width (px)</title></rect>`;
    s += `<rect data-vt="spiro-resize-s" x="${r2(cx - hs)}" y="${r2(y1 - hs)}" width="${r2(hs * 2)}" height="${r2(hs * 2)}" rx="${2 * u}" fill="#fff" stroke="#0284c7" stroke-width="${1.6 * u}" style="cursor:ns-resize"><title>Drag to resize Outer Height (px)</title></rect>`;
    s += `<rect data-vt="spiro-resize-se" x="${r2(x1 - hs)}" y="${r2(y1 - hs)}" width="${r2(hs * 2)}" height="${r2(hs * 2)}" rx="${2 * u}" fill="#0284c7" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:nwse-resize"><title>Drag to resize Outer Shape (Shift = keep square)</title></rect>`;
    // Rotate stalk & knob above top dimension bar
    const rotY = topY - 30 * u;
    s += `<line x1="${r2(cx)}" y1="${r2(topY - 15 * u)}" x2="${r2(cx)}" y2="${r2(rotY)}" stroke="#0284c7" stroke-width="${1.2 * u}" pointer-events="none"/>`;
    s += `<circle data-vt="spiro-rot" cx="${r2(cx)}" cy="${r2(rotY)}" r="${6 * u}" fill="#0284c7" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"><title>Drag to rotate Outer Shape (${r2(sp.outerRot || 0)}°, Shift = 15° snap)</title></circle>`;

    // Draggable Tooth Offset Handle + High-Contrast Offset & Gear-Ratio Telemetry Pill
    const b0 = st.base[0], t0 = st.track.pts[0];
    if (b0 && t0) {
      const gTeeth = Math.max(8, Math.round((2 * Math.PI * sp.gearR) / Math.max(5, sp.toothPitchPx)));
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const lobes = Math.round(st.track.count / Math.max(1, gcd(st.track.count, gTeeth)));
      s += `<line x1="${r2(b0[0])}" y1="${r2(b0[1])}" x2="${r2(t0[0])}" y2="${r2(t0[1])}" stroke="#f59e0b" stroke-width="${2.2 * u}" pointer-events="none"/>`;
      s += `<circle data-vt="spiro-offset-drag" cx="${r2(t0[0])}" cy="${r2(t0[1])}" r="${5.8 * u}" fill="#f59e0b" stroke="#0f172a" stroke-width="${1.5 * u}" style="cursor:ns-resize"><title>Drag to adjust Tooth Offset (${sp.offsetPx >= 0 ? '+' : ''}${sp.offsetPx} px)</title></circle>`;
      const offLbl = `Offset: ${sp.offsetPx >= 0 ? '+' : ''}${sp.offsetPx}px · ${st.track.count}T : ${gTeeth}T (${lobes} lobes) · ${sp.shape.toUpperCase()} / ${(sp.gearShape || 'round').toUpperCase()}`;
      const offW = Math.max(210, offLbl.length * 5.6) * u;
      s += `<rect x="${r2(x0)}" y="${r2(y1 + 10 * u)}" width="${r2(offW)}" height="${r2(16 * u)}" rx="${4 * u}" fill="#1e293b" fill-opacity="0.92" stroke="#f59e0b" stroke-width="${1 * u}" pointer-events="none"/>`;
      s += `<text x="${r2(x0 + 8 * u)}" y="${r2(y1 + 21 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#fde68a" pointer-events="none">${offLbl}</text>`;
    }

    // Center Coordinate Readout + Prominent Move Handle
    s += `<text x="${r2(cx + 11 * u)}" y="${r2(cy + 4 * u)}" font-size="${9 * u}" font-weight="700" fill="#0369a1" pointer-events="none">(${Math.round(sp.cx)}, ${Math.round(sp.cy)})${sp.outerRot ? ` · ${r2(sp.outerRot)}°` : ''}</text>`;
    return s;
  }

  function renderVirtualTool() {
    const g = ensureOverlay();
    if (!g) return;
    const W = getState();
    if (!W || !TOOLS.active) { g.innerHTML = ''; return; }
    // Keep on top of abd-vector's redrawn DOM
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    let html = '';

    // ---- 1. VIRTUAL SPIROGRAPH ----
    if (TOOLS.active === 'spiro') {
      const sp = TOOLS.spiro;
      const st = evalSpiroState(sp, sp.arcDist);
      if (st) {
        const dir = sp.side === 'outside' ? 1 : -1;
        // Render any secondary tracks in a multi-shape custom assembly
        if (sp.shape === 'custom' && sp.customPaths && sp.customPaths.length > 1) {
          sp.customPaths.forEach((cp, ci) => {
            if (ci === (sp.activeTrackIdx % sp.customPaths.length)) return;
            const b2 = buildBaseRing('custom', sp.cx, sp.cy, sp.rx, sp.ry, cp);
            const t2 = resampleRingByPitch(b2, sp.toothPitchPx, dir * Math.abs(sp.offsetPx));
            html += `<path data-vt="spiro-track-${ci}" d="${toothedRingPath(t2, sp.toothDepthPx, dir, sp.toothStyle)}" fill="rgba(148,163,184,0.08)" stroke="#64748b" stroke-width="${1.3 * u}" style="cursor:pointer"><title>Click to move gear onto Track #${ci + 1}</title></path>`;
          });
        }
        // Original base shape reference outline (clearly visible solid/dashed slate)
        const baseD = 'M' + st.base.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
        const toothD = toothedRingPath(st.track, sp.toothDepthPx, dir, sp.toothStyle || 'tri', sp.toothWidthPct || 70, sp.toothPattern || 'all', sp.grooveSide || 'all');
        html += `<path data-vt="spiro-move" d="${baseD}" fill="rgba(148,163,184,0.06)" stroke="#334155" stroke-width="${1.5 * u}" stroke-dasharray="${5 * u} ${3 * u}" style="cursor:move"><title>Outer ${sp.shape} Shape — drag anywhere to move</title></path>`;
        // Offset toothed ring (draggable body!)
        html += `<path data-vt="spiro-move" d="${toothD}" fill="rgba(13,148,136,0.08)" stroke="#077568" stroke-width="${1.7 * u}" style="cursor:move"/>`;
        // Optional dual-sided teeth preview when side === 'both'
        if (sp.side === 'both') {
          const outTrack = resampleRingByPitch(st.base, sp.toothPitchPx, Math.abs(sp.offsetPx));
          html += `<path d="${toothedRingPath(outTrack, sp.toothDepthPx, 1, sp.toothStyle || 'tri')}" fill="none" stroke="#0d9488" stroke-width="${1.2 * u}" stroke-opacity="0.65" pointer-events="none"/>`;
        }
        // Clickable tooth-anchor nodes around the perimeter (click any tooth to snap gear right onto it!)
        st.track.pts.forEach(([x, y], idx) => {
          const isActive = idx === st.toothIdx;
          if (isActive || idx % 2 === 0) {
            html += `<circle data-vt="spiro-tooth-${idx}" cx="${r2(x)}" cy="${r2(y)}" r="${(isActive ? 4.5 : 2.3) * u}" fill="${isActive ? '#f59e0b' : '#0d9488'}" stroke="${isActive ? '#0f172a' : 'none'}" stroke-width="${1 * u}" style="cursor:pointer"><title>Tooth #${idx + 1} / ${st.track.count} — click to snap gear here</title></circle>`;
          }
        });
        // Full Outer Shape Pixel Size Guides, Ruler Ticks, Resize/Rotate Handles & Tooth Offset Callout!
        html += drawOuterGuidesSvg(st, sp, u);

        // Live Ghost Mapped Trajectory Preview with Start Origin Ring, Launch Direction Arrow & Milestone Ticks!
        if (sp.liveMap) {
          const mapped = computeMappedTrails(sp, sp.mapTurns || 2);
          const renderProj = (pts, col, label) => {
            if (!pts || pts.length < 3) return '';
            let s = `<path d="${smoothOpenD(pts)}" fill="none" stroke="${col}" stroke-opacity="0.52" stroke-width="${1.8 * u}" stroke-dasharray="${5 * u} ${3 * u}" pointer-events="none"/>`;
            // Start ring + directional launch vector arrow
            const p0 = pts[0], p1 = pts[Math.min(4, pts.length - 1)], pEnd = pts[pts.length - 1];
            const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
            const aLen = 18 * u;
            const ax = p0[0] + Math.cos(ang) * aLen, ay = p0[1] + Math.sin(ang) * aLen;
            const wingL = [ax - Math.cos(ang - 0.5) * 6 * u, ay - Math.sin(ang - 0.5) * 6 * u];
            const wingR = [ax - Math.cos(ang + 0.5) * 6 * u, ay - Math.sin(ang + 0.5) * 6 * u];
            s += `<circle cx="${r2(p0[0])}" cy="${r2(p0[1])}" r="${9 * u}" fill="none" stroke="${col}" stroke-width="${1.5 * u}" stroke-dasharray="${2.5 * u} ${2 * u}" pointer-events="none"/>`;
            s += `<line x1="${r2(p0[0])}" y1="${r2(p0[1])}" x2="${r2(ax)}" y2="${r2(ay)}" stroke="${col}" stroke-width="${2 * u}" pointer-events="none"/>`;
            s += `<path d="M${r2(wingL[0])} ${r2(wingL[1])}L${r2(ax)} ${r2(ay)}L${r2(wingR[0])} ${r2(wingR[1])}" fill="none" stroke="${col}" stroke-width="${1.8 * u}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
            // Milestone progress dots along projected path
            const step = Math.max(8, Math.floor(pts.length / 18));
            for (let k = step; k < pts.length - 1; k += step) {
              s += `<circle cx="${r2(pts[k][0])}" cy="${r2(pts[k][1])}" r="${2.1 * u}" fill="${col}" fill-opacity="0.7" pointer-events="none"/>`;
            }
            // End anchor square
            s += `<rect x="${r2(pEnd[0] - 3.5 * u)}" y="${r2(pEnd[1] - 3.5 * u)}" width="${7 * u}" height="${7 * u}" fill="#fff" stroke="${col}" stroke-width="${1.5 * u}" pointer-events="none"/>`;
            if (label) s += `<text x="${r2(p0[0] + 10 * u)}" y="${r2(p0[1] - 9 * u)}" font-size="${9 * u}" font-weight="700" fill="${col}" pointer-events="none">${label}</text>`;
            return s;
          };
          if (mapped) {
            html += renderProj(mapped.primary, sp.penColor || '#077568', `START #1 (${sp.mapDir === -1 ? 'CCW ↺' : 'CW ↻'})`);
            (sp.extraPens || []).forEach((ep, ei) => {
              html += renderProj(mapped.extras[ei], ep.color || '#e11d48', `START #${ei + 2}`);
            });
          }
        }

        // Live drawn pen trail (primary + all extra simultaneous contact points!)
        if (sp.trail.length > 1) {
          html += `<path d="${smoothOpenD(sp.trail)}" fill="none" stroke="${sp.penColor || '#077568'}" stroke-width="${2.2 * u}" stroke-linecap="round" pointer-events="none"/>`;
        }
        (sp.extraPens || []).forEach((ep) => {
          if (ep.trail && ep.trail.length > 1) {
            html += `<path d="${smoothOpenD(ep.trail)}" fill="none" stroke="${ep.color || '#e11d48'}" stroke-width="${2 * u}" stroke-linecap="round" pointer-events="none"/>`;
          }
        });

        // Meshing Rolling Gear Wheel (Round, Cross, Football, Pick, Bar, or Custom — draggable to roll!)
        const [gx, gy] = st.gear;
        const gTeeth = Math.max(12, Math.round((2 * Math.PI * sp.gearR) / Math.max(5, sp.toothPitchPx)));
        const gPts = [];
        for (let i = 0; i < gTeeth * 2; i++) {
          const localA = (i / (gTeeth * 2)) * Math.PI * 2;
          const a = st.spinAng + localA;
          const profR = gearProfileR(sp.gearShape || 'round', sp.gearR, localA, sp.gearCustomPath);
          const rr = i % 2 === 0 ? profR + sp.toothDepthPx * 0.42 : profR - sp.toothDepthPx * 0.42;
          gPts.push([gx + Math.cos(a) * rr, gy + Math.sin(a) * rr]);
        }
        const gD = 'M' + gPts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
        html += `<path data-vt="spiro-roll" d="${gD}" fill="rgba(94,234,212,0.26)" stroke="#0f766e" stroke-width="${1.5 * u}" style="cursor:grab"/>`;
        // Clickable numbered spiral pen holes (#1..#7) right on the gear face!
        for (let h = 1; h <= 7; h++) {
          const pct = 18 + h * 11;
          const angOff = (h - 1) * 42;
          const ha = st.spinAng + (angOff * Math.PI) / 180;
          const hr = sp.gearR * (pct / 100);
          const hx = gx + Math.cos(ha) * hr, hy = gy + Math.sin(ha) * hr;
          const isCur = Math.abs(sp.penPct - pct) < 4 && Math.abs((sp.penAngleOff || 0) - angOff) < 4;
          html += `<circle data-vt="spiro-hole-${h}" cx="${r2(hx)}" cy="${r2(hy)}" r="${(isCur ? 5.2 : 3.4) * u}" fill="${isCur ? (sp.penColor || '#e11d48') : '#ffffff'}" stroke="#0f172a" stroke-width="${1.1 * u}" style="cursor:pointer"><title>Pen Hole #${h} (${pct}%) — click to snap pen here</title></circle>`;
        }
        html += `<circle cx="${r2(gx)}" cy="${r2(gy)}" r="${3.5 * u}" fill="#0f766e" pointer-events="none"/>`;
        // Glowing tooth-mesh engagement indicator right where outer track & inner gear interlock!
        html += `<circle cx="${r2(st.contact[0])}" cy="${r2(st.contact[1])}" r="${6.5 * u}" fill="rgba(245,158,11,0.38)" stroke="#f59e0b" stroke-width="${1.6 * u}" pointer-events="none"/>`;
        html += `<line x1="${r2(st.contact[0])}" y1="${r2(st.contact[1])}" x2="${r2(gx)}" y2="${r2(gy)}" stroke="#f59e0b" stroke-width="${1.1 * u}" stroke-dasharray="${2.5 * u} ${2 * u}" pointer-events="none"/>`;
        // Tactile DRAGGABLE active pen point + physical angled Drafting Pen Nib + extra contact points!
        html += `<circle data-vt="spiro-pen-drag" cx="${r2(st.pen[0])}" cy="${r2(st.pen[1])}" r="${6 * u}" fill="${sp.penColor || '#e11d48'}" stroke="#fff" stroke-width="${1.8 * u}" style="cursor:move"><title>Primary Contact Point (${sp.penPct}%, ${sp.penAngleOff}°) — drag anywhere on inner gear!</title></circle>`;
        html += drawStylusNibSvg(st.pen[0], st.pen[1], sp.penColor || '#077568', u);
        (sp.extraPens || []).forEach((ep, ei) => {
          const pt = st.extraPenPts && st.extraPenPts[ei];
          if (pt) {
            html += `<circle data-vt="spiro-epen-${ei}" cx="${r2(pt[0])}" cy="${r2(pt[1])}" r="${5.2 * u}" fill="${ep.color}" stroke="#fff" stroke-width="${1.5 * u}" style="cursor:move"><title>Contact Point #${ei + 2} (${ep.pct}%, ${ep.angOff}°) — drag to reposition</title></circle>`;
            html += drawStylusNibSvg(pt[0], pt[1], ep.color, u * 0.8);
          }
        });
        // Center move grip
        html += `<circle data-vt="spiro-move" cx="${r2(sp.cx)}" cy="${r2(sp.cy)}" r="${6 * u}" fill="#fff" stroke="#077568" stroke-width="${2 * u}" style="cursor:move"/>`;
      }
    }

    // ---- 2. VIRTUAL PROTRACTOR ----
    else if (TOOLS.active === 'protractor') {
      const pr = TOOLS.protractor;
      const maxDeg = pr.full360 ? 360 : 180;
      const bodyD = pr.full360
        ? `M${r2(pr.cx - pr.r)} ${r2(pr.cy)}A${r2(pr.r)} ${r2(pr.r)} 0 1 0 ${r2(pr.cx + pr.r)} ${r2(pr.cy)}A${r2(pr.r)} ${r2(pr.r)} 0 1 0 ${r2(pr.cx - pr.r)} ${r2(pr.cy)}Z`
        : `M${r2(pr.cx - pr.r)} ${r2(pr.cy)}A${r2(pr.r)} ${r2(pr.r)} 0 0 1 ${r2(pr.cx + pr.r)} ${r2(pr.cy)}Z`;
      html += `<g transform="rotate(${r2(pr.rot)} ${r2(pr.cx)} ${r2(pr.cy)})">`;
      html += `<path data-vt="prot-move" d="${bodyD}" fill="rgba(224,242,254,0.38)" stroke="#0284c7" stroke-width="${1.6 * u}" style="cursor:move"/>`;
      for (let d = 0; d <= maxDeg; d += 5) {
        if (pr.full360 && d === 360) continue;
        const a = (-d * Math.PI) / 180;
        const is10 = d % 10 === 0, is30 = d % 30 === 0;
        const rIn = pr.r - (is30 ? 18 : is10 ? 12 : 7);
        html += `<line x1="${r2(pr.cx + Math.cos(a) * rIn)}" y1="${r2(pr.cy + Math.sin(a) * rIn)}" x2="${r2(pr.cx + Math.cos(a) * pr.r)}" y2="${r2(pr.cy + Math.sin(a) * pr.r)}" stroke="#0369a1" stroke-width="${(is10 ? 1.1 : 0.6) * u}" pointer-events="none"/>`;
        if (is30) {
          const rt = pr.r - 28;
          html += `<text x="${r2(pr.cx + Math.cos(a) * rt)}" y="${r2(pr.cy + Math.sin(a) * rt + 3 * u)}" font-size="${9 * u}" font-weight="700" text-anchor="middle" fill="#0369a1" pointer-events="none">${d}°</text>`;
        }
      }
      // Clickable outer rim to shoot exact angle ray
      html += `<path data-vt="prot-ray" d="${bodyD}" fill="none" stroke="rgba(14,165,233,0.45)" stroke-width="${14 * u}" style="cursor:crosshair"/>`;
      // Physical translucent Swing-Arm Straightedge (pivots from origin to follow cursor angle!)
      const armRad = ((pr.armAng || -45) * Math.PI) / 180;
      const armX = pr.cx + Math.cos(armRad) * pr.rayLen, armY = pr.cy + Math.sin(armRad) * pr.rayLen;
      const dispDeg = (((-(pr.armAng || -45)) % 360) + 360) % 360;
      html += `<line x1="${r2(pr.cx)}" y1="${r2(pr.cy)}" x2="${r2(armX)}" y2="${r2(armY)}" stroke="rgba(14,165,233,0.34)" stroke-width="${10 * u}" stroke-linecap="round" pointer-events="none"/>`;
      html += `<line x1="${r2(pr.cx)}" y1="${r2(pr.cy)}" x2="${r2(armX)}" y2="${r2(armY)}" stroke="#0284c7" stroke-width="${1.4 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
      html += `<text x="${r2(armX + 8 * u)}" y="${r2(armY - 6 * u)}" font-size="${10 * u}" font-weight="700" fill="#0369a1" pointer-events="none">${r2(dispDeg)}°</text>`;
      // Rotate handle on right edge
      html += `<circle data-vt="prot-rot" cx="${r2(pr.cx + pr.r + 14 * u)}" cy="${r2(pr.cy)}" r="${6.5 * u}" fill="#0284c7" stroke="#fff" stroke-width="${1.5 * u}" style="cursor:grab"/>`;
      // Origin crosshair (draggable ANYWHERE — inside shape, outside shape, or outside artboard boundaries!)
      html += `<line x1="${r2(pr.cx - 12 * u)}" y1="${r2(pr.cy)}" x2="${r2(pr.cx + 12 * u)}" y2="${r2(pr.cy)}" stroke="#fb7185" stroke-width="${1.6 * u}" pointer-events="none"/>`;
      html += `<line x1="${r2(pr.cx)}" y1="${r2(pr.cy - 12 * u)}" x2="${r2(pr.cx)}" y2="${r2(pr.cy + 12 * u)}" stroke="#fb7185" stroke-width="${1.6 * u}" pointer-events="none"/>`;
      html += `<circle data-vt="prot-move" cx="${r2(pr.cx)}" cy="${r2(pr.cy)}" r="${6.5 * u}" fill="#2e3744" stroke="#22d3ee" stroke-width="${2 * u}" style="cursor:move"><title>External Pivot Anchor (${Math.round(pr.cx)}, ${Math.round(pr.cy)}) — drag ANYWHERE even outside artboard!</title></circle>`;
      html += `</g>`;

      // External Pivot Orbital Link to Selected Shape(s) — shows orbit circle & radius arm from pivot to shape!
      if (W.sel && W.sel.size > 0 && W.api && W.api.bbOf) {
        const sb = W.api.bbOf([...W.sel]);
        if (sb) {
          const scx = sb.x + sb.w / 2, scy = sb.y + sb.h / 2;
          const orbR = Math.hypot(scx - pr.cx, scy - pr.cy);
          if (orbR > 4) {
            html += `<circle cx="${r2(pr.cx)}" cy="${r2(pr.cy)}" r="${r2(orbR)}" fill="none" stroke="#a78bfa" stroke-opacity="0.48" stroke-width="${1.1 * u}" stroke-dasharray="${5 * u} ${4 * u}" pointer-events="none"/>`;
            html += `<line x1="${r2(pr.cx)}" y1="${r2(pr.cy)}" x2="${r2(scx)}" y2="${r2(scy)}" stroke="#fbbf24" stroke-width="${1.5 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
            html += `<circle cx="${r2(scx)}" cy="${r2(scy)}" r="${4 * u}" fill="#4ade80" stroke="#0f172a" stroke-width="${1 * u}" pointer-events="none"/>`;
            const mx = (pr.cx + scx) / 2, my = (pr.cy + scy) / 2;
            const lbl = `Pivot (${Math.round(pr.cx)}, ${Math.round(pr.cy)}) · Orbit R = ${Math.round(orbR)} px`;
            const pw = Math.max(155, lbl.length * 5.5) * u;
            html += `<rect x="${r2(mx - pw / 2)}" y="${r2(my - 14 * u)}" width="${r2(pw)}" height="${r2(14 * u)}" rx="${3 * u}" fill="#2e3744" fill-opacity="0.92" stroke="#fbbf24" stroke-width="${0.85 * u}" pointer-events="none"/>`;
            html += `<text x="${r2(mx)}" y="${r2(my - 4 * u)}" font-size="${9 * u}" font-weight="700" fill="#fde68a" text-anchor="middle" pointer-events="none">${lbl}</text>`;
          }
        }
      }
    }

    // ---- 3. VIRTUAL COMPASS ----
    else if (TOOLS.active === 'compass') {
      const cp = TOOLS.compass;
      const a0 = (cp.startAng * Math.PI) / 180;
      const a1 = ((cp.startAng + cp.sweepAng) * Math.PI) / 180;
      const x0 = cp.cx + Math.cos(a0) * cp.r, y0 = cp.cy + Math.sin(a0) * cp.r;
      const x1 = cp.cx + Math.cos(a1) * cp.r, y1 = cp.cy + Math.sin(a1) * cp.r;
      const large = Math.abs(cp.sweepAng) > 180 ? 1 : 0;
      const sweepF = cp.sweepAng >= 0 ? 1 : 0;
      // Ghost full circle + active arc preview
      html += `<circle cx="${r2(cp.cx)}" cy="${r2(cp.cy)}" r="${r2(cp.r)}" fill="none" stroke="#94a3b8" stroke-width="${1 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
      if (Math.abs(cp.sweepAng) >= 359.5) {
        html += `<circle cx="${r2(cp.cx)}" cy="${r2(cp.cy)}" r="${r2(cp.r)}" fill="none" stroke="#077568" stroke-width="${2.4 * u}" pointer-events="none"/>`;
      } else {
        html += `<path d="M${r2(x0)} ${r2(y0)}A${r2(cp.r)} ${r2(cp.r)} 0 ${large} ${sweepF} ${r2(x1)} ${r2(y1)}" fill="none" stroke="#077568" stroke-width="${2.4 * u}" pointer-events="none"/>`;
      }
      // Compass legs (hinge above midpoint — also draggable to move whole compass!)
      const hx = (cp.cx + x0) / 2, hy = Math.min(cp.cy, y0) - Math.max(45, cp.r * 0.55);
      html += `<line x1="${r2(cp.cx)}" y1="${r2(cp.cy)}" x2="${r2(hx)}" y2="${r2(hy)}" stroke="#334155" stroke-width="${3.2 * u}" stroke-linecap="round" pointer-events="none"/>`;
      html += `<line x1="${r2(x0)}" y1="${r2(y0)}" x2="${r2(hx)}" y2="${r2(hy)}" stroke="#334155" stroke-width="${3.2 * u}" stroke-linecap="round" pointer-events="none"/>`;
      html += `<circle data-vt="comp-pivot" cx="${r2(hx)}" cy="${r2(hy)}" r="${14 * u}" fill="transparent" style="cursor:move"/>`;
      html += `<circle data-vt="comp-pivot" cx="${r2(hx)}" cy="${r2(hy)}" r="${7 * u}" fill="#0f172a" stroke="#5eead4" stroke-width="${1.8 * u}" style="cursor:move"/>`;
      // High-contrast silver readout pill
      const cpTxt = `R = ${r2(cp.r)} px · ${Math.round(cp.sweepAng)}° · (${Math.round(cp.cx)}, ${Math.round(cp.cy)})`;
      const cpw = Math.max(175, cpTxt.length * 6.5) * u;
      html += `<rect x="${r2((cp.cx + x0) / 2 - cpw / 2)}" y="${r2((cp.cy + y0) / 2 - 22 * u)}" width="${r2(cpw)}" height="${r2(19 * u)}" rx="${4 * u}" fill="#cbd5e1" fill-opacity="0.95" stroke="#334155" stroke-width="${1.3 * u}" pointer-events="none"/>`;
      html += `<text x="${r2((cp.cx + x0) / 2)}" y="${r2((cp.cy + y0) / 2 - 9 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle" pointer-events="none">${cpTxt}</text>`;
      // Generous 14px easy-grab halos + visible crisp draggable handles: Pivot, Radius Leg, Sweep End
      html += `<circle data-vt="comp-pivot" cx="${r2(cp.cx)}" cy="${r2(cp.cy)}" r="${14 * u}" fill="transparent" style="cursor:move"/>`;
      html += `<circle data-vt="comp-pivot" cx="${r2(cp.cx)}" cy="${r2(cp.cy)}" r="${7.5 * u}" fill="#fff" stroke="#e11d48" stroke-width="${2.4 * u}" style="cursor:move"/>`;
      html += `<circle data-vt="comp-rad" cx="${r2(x0)}" cy="${r2(y0)}" r="${14 * u}" fill="transparent" style="cursor:grab"/>`;
      html += `<circle data-vt="comp-rad" cx="${r2(x0)}" cy="${r2(y0)}" r="${7.5 * u}" fill="#077568" stroke="#fff" stroke-width="${2.4 * u}" style="cursor:grab"/>`;
      html += `<circle data-vt="comp-sweep" cx="${r2(x1)}" cy="${r2(y1)}" r="${14 * u}" fill="transparent" style="cursor:grab"/>`;
      html += `<circle data-vt="comp-sweep" cx="${r2(x1)}" cy="${r2(y1)}" r="${7 * u}" fill="#d97706" stroke="#fff" stroke-width="${2 * u}" style="cursor:grab"/>`;
    }

    // ---- 4. VIRTUAL RULER / STRAIGHTEDGE ----
    else if (TOOLS.active === 'ruler') {
      const rl = TOOLS.ruler;
      html += `<g transform="rotate(${r2(rl.rot)} ${r2(rl.x)} ${r2(rl.y)})">`;
      html += `<rect data-vt="ruler-move" x="${r2(rl.x)}" y="${r2(rl.y)}" width="${r2(rl.len)}" height="${r2(rl.h)}" rx="3" fill="rgba(254,243,199,0.72)" stroke="#b45309" stroke-width="${1.5 * u}" style="cursor:move"/>`;
      for (let t = 0; t <= rl.len; t += 10) {
        const is50 = t % 50 === 0, is100 = t % 100 === 0;
        const th = is100 ? 15 : is50 ? 11 : 6;
        html += `<line x1="${r2(rl.x + t)}" y1="${r2(rl.y)}" x2="${r2(rl.x + t)}" y2="${r2(rl.y + th)}" stroke="#92400e" stroke-width="${(is50 ? 1.1 : 0.65) * u}" pointer-events="none"/>`;
        if (is100) html += `<text x="${r2(rl.x + t + 2 * u)}" y="${r2(rl.y + 24 * u)}" font-size="${9 * u}" font-weight="700" fill="#92400e" pointer-events="none">${t}</text>`;
      }
      // Top drawing edge (drag along it to draw a flush straight line!)
      html += `<line data-vt="ruler-draw" x1="${r2(rl.x)}" y1="${r2(rl.y)}" x2="${r2(rl.x + rl.len)}" y2="${r2(rl.y)}" stroke="#077568" stroke-width="${9 * u}" stroke-opacity="0.32" style="cursor:crosshair"/>`;
      // Rotate handle on far right
      html += `<circle data-vt="ruler-rot" cx="${r2(rl.x + rl.len)}" cy="${r2(rl.y + rl.h / 2)}" r="${7 * u}" fill="#b45309" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"/>`;
      html += `<text x="${r2(rl.x + rl.len / 2)}" y="${r2(rl.y + rl.h - 6 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#78350f" text-anchor="middle" pointer-events="none">${r2(rl.rot)}° · Drag green top edge to draw straight line</text>`;
      html += `</g>`;
    }

    // ---- 5. VIRTUAL SET SQUARE ----
    else if (TOOLS.active === 'setsquare') {
      const sq = TOOLS.setsquare;
      const w = sq.size;
      const h = sq.kind === '45-45' ? sq.size : sq.size * Math.tan(Math.PI / 3);
      const p0 = [sq.x, sq.y], p1 = [sq.x + w, sq.y], p2 = [sq.x, sq.y - h];
      const triD = `M${r2(p0[0])} ${r2(p0[1])}L${r2(p1[0])} ${r2(p1[1])}L${r2(p2[0])} ${r2(p2[1])}Z`;
      html += `<g transform="rotate(${r2(sq.rot)} ${r2(sq.x)} ${r2(sq.y)})">`;
      html += `<path data-vt="sq-move" d="${triD}" fill="rgba(209,250,229,0.42)" stroke="#047857" stroke-width="${1.6 * u}" style="cursor:move"/>`;
      // Clickable edges to trace straight line along any side!
      [[p0, p1, 'Base'], [p0, p2, 'Perpendicular'], [p1, p2, 'Hypotenuse']].forEach(([a, b], idx) => {
        html += `<line data-vt="sq-edge-${idx}" x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="#077568" stroke-width="${10 * u}" stroke-opacity="0.22" style="cursor:crosshair"/>`;
      });
      html += `<text x="${r2(sq.x + w * 0.25)}" y="${r2(sq.y - h * 0.22)}" font-size="${10 * u}" font-weight="700" fill="#065f46" pointer-events="none">${sq.kind === '45-45' ? '45°/45°/90°' : '30°/60°/90°'} (${r2(sq.rot)}°)</text>`;
      html += `<circle data-vt="sq-rot" cx="${r2(p1[0])}" cy="${r2(p1[1])}" r="${7 * u}" fill="#047857" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"/>`;
      html += `</g>`;
    }

    // ---- 6. PIXEL ANCHORS & BORDER OFFSET INSPECTOR ----
    else if (TOOLS.active === 'anchors') {
      const an = TOOLS.anchors;
      const selPath = an.shape === 'selected' ? ([...(W.sel || [])].find((x) => x.t === 'path') || null) : null;
      const base = buildBaseRing(an.shape === 'selected' ? 'custom' : an.shape, an.cx, an.cy, an.rx, an.ry, selPath);
      const res = resampleRingByPitch(base, an.anchorPitchPx, an.offsetPx);
      an.points = res.pts;
      const baseD = 'M' + base.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
      const offD = an.showTeeth ? toothedRingPath(res, an.toothDepthPx, an.offsetPx >= 0 ? 1 : -1) : ('M' + res.pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z');
      html += `<path d="${baseD}" fill="rgba(148,163,184,0.08)" stroke="#475569" stroke-width="${1.2 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
      html += `<path data-vt="anc-move" d="${offD}" fill="none" stroke="#077568" stroke-width="${1.6 * u}" style="cursor:move"/>`;
      res.pts.forEach(([x, y], idx) => {
        const major = idx % 4 === 0;
        html += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${(major ? 3.2 : 2) * u}" fill="${major ? '#0d9488' : '#5eead4'}" stroke="#0f172a" stroke-width="${0.6 * u}" pointer-events="none"/>`;
      });
      if (base[0] && res.pts[0]) {
        html += `<line x1="${r2(base[0][0])}" y1="${r2(base[0][1])}" x2="${r2(res.pts[0][0])}" y2="${r2(res.pts[0][1])}" stroke="#d97706" stroke-width="${1.6 * u}" pointer-events="none"/>`;
        html += `<text x="${r2(res.pts[0][0] + 6 * u)}" y="${r2(res.pts[0][1] - 4 * u)}" font-size="${10 * u}" font-weight="700" fill="#b45309" pointer-events="none">Border Offset ${an.offsetPx >= 0 ? '+' : ''}${an.offsetPx}px · ${res.pts.length} Anchors (${an.anchorPitchPx}px)</text>`;
      }
    }

    // ---- 7. EXLICON PRECISION METAL DRAFTING DISC ----
    else if (TOOLS.active === 'exlicon') {
      const ex = TOOLS.exlicon;
      const R = ex.r;
      html += `<g transform="rotate(${r2(ex.rot)} ${r2(ex.cx)} ${r2(ex.cy)})">`;
      // Brushed stainless metallic translucent disc body
      html += `<circle data-vt="ex-move" cx="${r2(ex.cx)}" cy="${r2(ex.cy)}" r="${r2(R)}" fill="rgba(203,213,225,0.48)" stroke="#334155" stroke-width="${2 * u}" style="cursor:move"/>`;
      // Outer degree ticks every 5 deg & rim teardrop pinholes every 15 deg
      for (let deg = 0; deg < 360; deg += 5) {
        const a = ((deg - 90) * Math.PI) / 180;
        const is15 = deg % 15 === 0, is30 = deg % 30 === 0;
        const rIn = R - (is30 ? 11 : is15 ? 8 : 5);
        html += `<line x1="${r2(ex.cx + Math.cos(a) * rIn)}" y1="${r2(ex.cy + Math.sin(a) * rIn)}" x2="${r2(ex.cx + Math.cos(a) * R)}" y2="${r2(ex.cy + Math.sin(a) * R)}" stroke="#1e293b" stroke-width="${(is15 ? 1 : 0.55) * u}" pointer-events="none"/>`;
        if (is15) {
          const phR = R - 18;
          const px = ex.cx + Math.cos(a) * phR, py = ex.cy + Math.sin(a) * phR;
          html += `<circle data-vt="ex-pin-${deg}" cx="${r2(px)}" cy="${r2(py)}" r="${3.6 * u}" fill="#fff" stroke="#0f172a" stroke-width="${1 * u}" style="cursor:crosshair"><title>Pin ${deg}° — click to plot ray/mark</title></circle>`;
        }
      }
      // 7 Concentric curved arc slots on the left half (R30..R150)
      const arcRadii = [0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((f) => Math.round(R * f));
      arcRadii.forEach((ar, idx) => {
        const a0 = (115 * Math.PI) / 180, a1 = (265 * Math.PI) / 180;
        const x0 = ex.cx + Math.cos(a0) * ar, y0 = ex.cy + Math.sin(a0) * ar;
        const x1 = ex.cx + Math.cos(a1) * ar, y1 = ex.cy + Math.sin(a1) * ar;
        const arcD = `M${r2(x0)} ${r2(y0)}A${r2(ar)} ${r2(ar)} 0 0 1 ${r2(x1)} ${r2(y1)}`;
        html += `<path data-vt="ex-arc-${ar}" d="${arcD}" fill="none" stroke="#fff" stroke-width="${7.5 * u}" stroke-linecap="round" style="cursor:crosshair"><title>Arc Slot R=${ar}px — click to ink arc</title></path>`;
        html += `<path d="${arcD}" fill="none" stroke="#077568" stroke-width="${1.1 * u}" stroke-linecap="round" pointer-events="none"/>`;
        if (idx % 2 === 0) html += `<text x="${r2(x0 - 4 * u)}" y="${r2(y0 + 11 * u)}" font-size="${8 * u}" font-weight="700" fill="#1e293b" text-anchor="middle" pointer-events="none">R${ar}</text>`;
      });
      // Graduated Circle Stencil Holes fanned on right quadrant
      const holes = [
        [0.24, -45, 7], [0.36, -32, 9], [0.50, -22, 12], [0.66, -12, 15],
        [0.28, 12, 8],  [0.44, 22, 11], [0.62, 30, 14],  [0.76, 42, 17],
        [0.34, 58, 10], [0.54, 64, 13], [0.72, 72, 16],
      ];
      holes.forEach(([rf, deg, hr], idx) => {
        const a = (deg * Math.PI) / 180;
        const hx = ex.cx + Math.cos(a) * (R * rf), hy = ex.cy + Math.sin(a) * (R * rf);
        html += `<circle data-vt="ex-hole-${idx}" cx="${r2(hx)}" cy="${r2(hy)}" r="${r2(hr)}" fill="#fff" fill-opacity="0.88" stroke="#0f172a" stroke-width="${1.1 * u}" style="cursor:crosshair"><title>Circle Stencil Ø${hr * 2}px — click to stamp</title></circle>`;
      });
      // Center diagonal ruler slot
      html += `<line data-vt="ex-diam" x1="${r2(ex.cx - R * 0.85)}" y1="${r2(ex.cy - R * 0.42)}" x2="${r2(ex.cx + R * 0.85)}" y2="${r2(ex.cy + R * 0.42)}" stroke="#fff" stroke-width="${6 * u}" stroke-linecap="round" style="cursor:crosshair"/>`;
      html += `<line x1="${r2(ex.cx - R * 0.85)}" y1="${r2(ex.cy - R * 0.42)}" x2="${r2(ex.cx + R * 0.85)}" y2="${r2(ex.cy + R * 0.42)}" stroke="#077568" stroke-width="${1.2 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
      // Center pivot & rotate handle
      html += `<circle data-vt="ex-move" cx="${r2(ex.cx)}" cy="${r2(ex.cy)}" r="${6.5 * u}" fill="#0f172a" stroke="#5eead4" stroke-width="${1.8 * u}" style="cursor:move"/>`;
      html += `<circle data-vt="ex-rot" cx="${r2(ex.cx + R + 14 * u)}" cy="${r2(ex.cy)}" r="${7 * u}" fill="#077568" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"/>`;
      html += `</g>`;
    }

    // ---- 8. MINI STAR PENTAGON / SACRED GEOMETRY LATTICE DISC ----
    else if (TOOLS.active === 'stardisc') {
      const sd = TOOLS.stardisc;
      const n = sd.sides;
      const rad0 = ((sd.rot - 90) * Math.PI) / 180;
      const verts = [];
      for (let i = 0; i < n; i++) {
        const a = rad0 + (i * 2 * Math.PI) / n;
        verts.push([sd.cx + Math.cos(a) * sd.r, sd.cy + Math.sin(a) * sd.r]);
      }
      const polyD = 'M' + verts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
      html += `<path data-vt="sd-move" d="${polyD}" fill="rgba(203,213,225,0.52)" stroke="#334155" stroke-width="${2 * u}" style="cursor:move"/>`;
      // Internal star diagonals & golden lattice
      const pins = [[sd.cx, sd.cy]];
      verts.forEach((v) => pins.push(v));
      for (let i = 0; i < n; i++) {
        const a = verts[i], b = verts[(i + 2) % n], c = verts[(i + 1) % n];
        html += `<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="#334155" stroke-width="${0.9 * u}" stroke-opacity="0.6" pointer-events="none"/>`;
        // Midpoints & golden-ratio inner ring pins
        pins.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]);
        pins.push([sd.cx + (a[0] - sd.cx) * 0.618, sd.cy + (a[1] - sd.cy) * 0.618]);
        pins.push([sd.cx + (a[0] - sd.cx) * 0.382, sd.cy + (a[1] - sd.cy) * 0.382]);
      }
      sd._pins = pins;
      // Live connected chord preview
      if (sd.chain.length > 1) {
        html += `<path d="${'M' + sd.chain.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}" fill="none" stroke="#e11d48" stroke-width="${2.2 * u}" pointer-events="none"/>`;
      }
      // Clickable lattice pinholes
      pins.forEach(([px, py], idx) => {
        html += `<circle data-vt="sd-pin-${idx}" cx="${r2(px)}" cy="${r2(py)}" r="${4.2 * u}" fill="#fff" stroke="#077568" stroke-width="${1.2 * u}" style="cursor:crosshair"><title>Pin #${idx + 1} — click to connect</title></circle>`;
      });
      // Rotate handle on top vertex
      html += `<circle data-vt="sd-rot" cx="${r2(verts[0][0])}" cy="${r2(verts[0][1] - 16 * u)}" r="${6.5 * u}" fill="#077568" stroke="#fff" stroke-width="${1.5 * u}" style="cursor:grab"/>`;
    }

    // ---- 9. KOKUYO-STYLE TRANSLUCENT GRIDDED STENCIL CARD ----
    else if (TOOLS.active === 'stencil') {
      const st = TOOLS.stencil;
      html += `<g transform="rotate(${r2(st.rot)} ${r2(st.x)} ${r2(st.y)})">`;
      // Translucent warm amber stencil card
      html += `<rect data-vt="st-move" x="${r2(st.x)}" y="${r2(st.y)}" width="${r2(st.w)}" height="${r2(st.h)}" rx="10" fill="rgba(245,196,105,0.46)" stroke="#b45309" stroke-width="${1.8 * u}" style="cursor:move"/>`;
      // Etched 20px grid + right-edge ruler ticks
      for (let gx = st.x + 20; gx < st.x + st.w; gx += 20) html += `<line x1="${r2(gx)}" y1="${r2(st.y)}" x2="${r2(gx)}" y2="${r2(st.y + st.h)}" stroke="#92400e" stroke-opacity="0.16" stroke-width="${0.6 * u}" pointer-events="none"/>`;
      for (let gy = st.y + 20; gy < st.y + st.h; gy += 20) html += `<line x1="${r2(st.x)}" y1="${r2(gy)}" x2="${r2(st.x + st.w)}" y2="${r2(gy)}" stroke="#92400e" stroke-opacity="0.16" stroke-width="${0.6 * u}" pointer-events="none"/>`;
      for (let t = 10; t < st.h - 10; t += 10) {
        const major = t % 50 === 0;
        html += `<line x1="${r2(st.x + st.w - (major ? 14 : 7))}" y1="${r2(st.y + t)}" x2="${r2(st.x + st.w)}" y2="${r2(st.y + t)}" stroke="#78350f" stroke-width="${(major ? 1.1 : 0.65) * u}" pointer-events="none"/>`;
      }
      // Clickable cutout stencils (every cutout stamps directly onto the canvas at exact rotated coordinates!)
      const cutouts = getStencilCutouts(st);
      cutouts.forEach((c, idx) => {
        html += `<path data-vt="st-cut-${idx}" d="${c.d}" fill="${c.strokeOnly ? 'none' : 'rgba(255,255,255,0.82)'}" stroke="${c.strokeOnly ? '#fff' : '#78350f'}" stroke-width="${(c.strokeOnly ? 5.5 : 1.1) * u}" stroke-linecap="round" stroke-linejoin="round" style="cursor:crosshair"><title>${c.name} — click to trace onto canvas</title></path>`;
        if (c.strokeOnly) html += `<path d="${c.d}" fill="none" stroke="#077568" stroke-width="${1.3 * u}" stroke-linecap="round" pointer-events="none"/>`;
      });
      html += `<circle data-vt="st-rot" cx="${r2(st.x + st.w + 14 * u)}" cy="${r2(st.y + st.h / 2)}" r="${7 * u}" fill="#b45309" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"/>`;
      html += `</g>`;
    }

    // ---- 10. MECHANICAL PATTERN WHEEL PEN (Image 1: interchangeable toothed dotting/stitching wheels) ----
    else if (TOOLS.active === 'wheelpen') {
      const wp = TOOLS.wheelpen;
      // Full transparent capture layer so dragging anywhere rolls the mechanical toothed wheel
      const vb = W.sv.viewBox.baseVal;
      html += `<rect data-vt="wp-roll" x="${vb.x}" y="${vb.y}" width="${vb.width}" height="${vb.height}" fill="transparent" style="cursor:crosshair"/>`;
      if (wp.trail.length > 1) {
        html += `<path d="${buildWheelPatternD(wp.trail, wp.wheel, wp.pitchPx, wp.dotR)}" fill="none" stroke="#077568" stroke-width="${Math.max(1.8, wp.dotR) * u}" stroke-linecap="round" pointer-events="none"/>`;
      }
      // Physical spinning stainless toothed wheel right at the active pen position!
      if (wp.curPt) {
        const [wx, wy] = wp.curPt;
        const wr = 14 * u, wTeeth = 14;
        let wd = '';
        for (let i = 0; i < wTeeth * 2; i++) {
          const a = ((wp.spinDeg || 0) * Math.PI) / 180 + (i / (wTeeth * 2)) * Math.PI * 2;
          const rr = i % 2 === 0 ? wr + 2.5 * u : wr - 1.5 * u;
          wd += (i ? 'L' : 'M') + `${r2(wx + Math.cos(a) * rr)} ${r2(wy + Math.sin(a) * rr)}`;
        }
        html += `<path d="${wd}Z" fill="rgba(203,213,225,0.75)" stroke="#334155" stroke-width="${1.2 * u}" pointer-events="none"/>`;
        html += `<circle cx="${r2(wx)}" cy="${r2(wy)}" r="${3.2 * u}" fill="#077568" pointer-events="none"/>`;
      }
    }

    // ---- 11. CX-068 MATH FUNCTION & GEOMETRIC CURVE RULER (Image 4: y=x², sin x, 1/x, log x, iso ellipses) ----
    else if (TOOLS.active === 'mathruler') {
      const mr = TOOLS.mathruler;
      html += `<g transform="rotate(${r2(mr.rot)} ${r2(mr.x)} ${r2(mr.y)})">`;
      html += `<rect data-vt="mr-move" x="${r2(mr.x)}" y="${r2(mr.y)}" width="${r2(mr.w)}" height="${r2(mr.h)}" rx="14" fill="rgba(226,232,240,0.52)" stroke="#475569" stroke-width="${1.8 * u}" style="cursor:move"/>`;
      // Right-edge graduated ruler
      for (let t = 15; t < mr.h - 15; t += 10) {
        const major = t % 50 === 0;
        html += `<line x1="${r2(mr.x + mr.w - (major ? 14 : 7))}" y1="${r2(mr.y + t)}" x2="${r2(mr.x + mr.w)}" y2="${r2(mr.y + t)}" stroke="#334155" stroke-width="${(major ? 1 : 0.6) * u}" pointer-events="none"/>`;
      }
      const curves = getMathRulerCutouts(mr);
      curves.forEach((c, idx) => {
        html += `<path data-vt="mr-cut-${idx}" d="${c.d}" fill="${c.strokeOnly ? 'none' : 'rgba(255,255,255,0.85)'}" stroke="${c.strokeOnly ? '#fff' : '#334155'}" stroke-width="${(c.strokeOnly ? 6 : 1.2) * u}" stroke-linecap="round" style="cursor:crosshair"><title>${c.name} — click to trace onto canvas</title></path>`;
        if (c.strokeOnly) html += `<path d="${c.d}" fill="none" stroke="#077568" stroke-width="${1.4 * u}" stroke-linecap="round" pointer-events="none"/>`;
        html += `<text x="${r2(c.lx)}" y="${r2(c.ly)}" font-size="${8.5 * u}" font-weight="700" fill="#1e293b" text-anchor="middle" pointer-events="none">${c.short}</text>`;
      });
      html += `<circle data-vt="mr-rot" cx="${r2(mr.x + mr.w + 14 * u)}" cy="${r2(mr.y + mr.h / 2)}" r="${7 * u}" fill="#334155" stroke="#fff" stroke-width="${1.6 * u}" style="cursor:grab"/>`;
      html += `</g>`;
    }

    // ---- 12. PRECISION DIVIDERS (Image 3: step-off exact distance transfer tool) ----
    else if (TOOLS.active === 'dividers') {
      const dv = TOOLS.dividers;
      const span = Math.hypot(dv.bx - dv.ax, dv.by - dv.ay);
      const hx = (dv.ax + dv.bx) / 2, hy = Math.min(dv.ay, dv.by) - Math.max(70, span * 0.85);
      // Ghost step-off preview ticks along line
      const ang = Math.atan2(dv.by - dv.ay, dv.bx - dv.ax);
      for (let k = 2; k <= dv.steps; k++) {
        const sx = dv.ax + Math.cos(ang) * span * k, sy = dv.ay + Math.sin(ang) * span * k;
        html += `<circle cx="${r2(sx)}" cy="${r2(sy)}" r="${3 * u}" fill="none" stroke="#0d9488" stroke-width="${1.2 * u}" stroke-dasharray="${2 * u} ${2 * u}" pointer-events="none"/>`;
      }
      // Brass/steel divider legs + high-contrast silver span readout + large easy-grab point handles
      html += `<line x1="${r2(dv.ax)}" y1="${r2(dv.ay)}" x2="${r2(hx)}" y2="${r2(hy)}" stroke="#334155" stroke-width="${3 * u}" stroke-linecap="round" pointer-events="none"/>`;
      html += `<line x1="${r2(dv.bx)}" y1="${r2(dv.by)}" x2="${r2(hx)}" y2="${r2(hy)}" stroke="#334155" stroke-width="${3 * u}" stroke-linecap="round" pointer-events="none"/>`;
      html += `<line x1="${r2(dv.ax)}" y1="${r2(dv.ay)}" x2="${r2(dv.bx)}" y2="${r2(dv.by)}" stroke="#0284c7" stroke-width="${1.6 * u}" stroke-dasharray="${5 * u} ${3 * u}" pointer-events="none"/>`;
      const midX = (dv.ax + dv.bx) / 2, midY = (dv.ay + dv.by) / 2;
      const spanTxt = `Span = ${r2(span)} px · A(${Math.round(dv.ax)},${Math.round(dv.ay)}) → B(${Math.round(dv.bx)},${Math.round(dv.by)})`;
      const spw = Math.max(190, spanTxt.length * 6.5) * u;
      html += `<rect x="${r2(midX - spw / 2)}" y="${r2(midY + 9 * u)}" width="${r2(spw)}" height="${r2(19 * u)}" rx="${4 * u}" fill="#cbd5e1" fill-opacity="0.95" stroke="#334155" stroke-width="${1.3 * u}" pointer-events="none"/>`;
      html += `<text x="${r2(midX)}" y="${r2(midY + 22 * u)}" font-size="${10.5 * u}" font-weight="800" fill="#0f172a" text-anchor="middle" pointer-events="none">${spanTxt}</text>`;
      // Generous 14px invisible grab halos + visible crisp draggable handles for Hinge, Point A, and Point B
      html += `<circle data-vt="dv-move" cx="${r2(hx)}" cy="${r2(hy)}" r="${14 * u}" fill="transparent" style="cursor:move"/>`;
      html += `<circle data-vt="dv-move" cx="${r2(hx)}" cy="${r2(hy)}" r="${7.5 * u}" fill="#0f172a" stroke="#5eead4" stroke-width="${2 * u}" style="cursor:move"/>`;
      html += `<circle data-vt="dv-a" cx="${r2(dv.ax)}" cy="${r2(dv.ay)}" r="${14 * u}" fill="transparent" style="cursor:grab"/>`;
      html += `<circle data-vt="dv-a" cx="${r2(dv.ax)}" cy="${r2(dv.ay)}" r="${7.5 * u}" fill="#fff" stroke="#e11d48" stroke-width="${2.4 * u}" style="cursor:grab"/>`;
      html += `<circle data-vt="dv-b" cx="${r2(dv.bx)}" cy="${r2(dv.by)}" r="${14 * u}" fill="transparent" style="cursor:grab"/>`;
      html += `<circle data-vt="dv-b" cx="${r2(dv.bx)}" cy="${r2(dv.by)}" r="${7.5 * u}" fill="#077568" stroke="#fff" stroke-width="${2.4 * u}" style="cursor:grab"/>`;
    }

    // Show visible Relative Drawing Anchor diamonds (every intersection/touch point between shapes, e.g. Hex-Circle contact points!)
    if (window.GeoCraft && window.GeoCraft.getRelativeDrawingAnchors) {
      const relAnchors = window.GeoCraft.getRelativeDrawingAnchors();
      relAnchors.forEach((a) => {
        if (a.kind === 'touch') {
          const r = 4.6 * u;
          html += `<polygon points="${r2(a.x)},${r2(a.y - r)} ${r2(a.x + r)},${r2(a.y)} ${r2(a.x)},${r2(a.y + r)} ${r2(a.x - r)},${r2(a.y)}" fill="#fbbf24" stroke="#0f172a" stroke-width="${1.2 * u}" pointer-events="none"/>`;
        }
      });
    }
    // Live Snap Target Ring + Silver Pill whenever dragging any tool pivot or drawing point onto an anchor/grid!
    if (vdrag && vdrag.snap && vdrag.snap.snapped) {
      const sn = vdrag.snap;
      const sc = sn.kind === 'touch' ? '#f59e0b' : sn.kind === 'grid' ? '#38bdf8' : '#10b981';
      html += `<g id="gc-vt-snap-ring" pointer-events="none">`;
      html += `<circle cx="${r2(sn.x)}" cy="${r2(sn.y)}" r="${13 * u}" fill="${sc}" fill-opacity="0.18" stroke="${sc}" stroke-width="${2.2 * u}"/>`;
      const stxt = `◎ ${sn.label} (${Math.round(sn.x)}, ${Math.round(sn.y)})`;
      const sw2 = Math.max(145, stxt.length * 6.5) * u;
      html += `<rect x="${r2(sn.x + 14 * u)}" y="${r2(sn.y - 24 * u)}" width="${r2(sw2)}" height="${r2(18 * u)}" rx="${4 * u}" fill="#cbd5e1" fill-opacity="0.96" stroke="${sc}" stroke-width="${1.5 * u}"/>`;
      html += `<text x="${r2(sn.x + 14 * u + sw2 / 2)}" y="${r2(sn.y - 11.5 * u)}" font-size="${10 * u}" font-weight="800" fill="#0f172a" text-anchor="middle">${stxt}</text>`;
      html += `</g>`;
    }

    g.innerHTML = html;
  }

  function buildWheelPatternD(pts, wheel, pitchPx, dotR) {
    if (pts.length < 2) return '';
    // Arc-length resample at exact wheel tooth pitch
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1] || 1;
    const pitch = Math.max(4, pitchPx);
    const count = Math.max(2, Math.floor(total / pitch));
    const sampleAt = (dist) => {
      let k = 0;
      while (k < cum.length - 2 && cum[k + 1] < dist) k++;
      const seg = (cum[k + 1] - cum[k]) || 1, f = clamp((dist - cum[k]) / seg, 0, 1);
      const x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f;
      const y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
      const tx = pts[k + 1][0] - pts[k][0], ty = pts[k + 1][1] - pts[k][1], tl = Math.hypot(tx, ty) || 1;
      return { x, y, tx: tx / tl, ty: ty / tl, nx: -ty / tl, ny: tx / tl };
    };
    let d = '';
    for (let i = 0; i <= count; i++) {
      const s = sampleAt(i * pitch);
      if (wheel === 'fine' || wheel === 'coarse') {
        const rr = Math.max(1, dotR);
        d += `M${r2(s.x - rr)} ${r2(s.y)}A${r2(rr)} ${r2(rr)} 0 1 0 ${r2(s.x + rr)} ${r2(s.y)}A${r2(rr)} ${r2(rr)} 0 1 0 ${r2(s.x - rr)} ${r2(s.y)}Z`;
      } else if (wheel === 'dashdot') {
        if (i % 2 === 0) {
          const half = pitch * 0.38;
          d += `M${r2(s.x - s.tx * half)} ${r2(s.y - s.ty * half)}L${r2(s.x + s.tx * half)} ${r2(s.y + s.ty * half)}`;
        } else {
          const rr = Math.max(1.2, dotR);
          d += `M${r2(s.x - rr)} ${r2(s.y)}A${r2(rr)} ${r2(rr)} 0 1 0 ${r2(s.x + rr)} ${r2(s.y)}A${r2(rr)} ${r2(rr)} 0 1 0 ${r2(s.x - rr)} ${r2(s.y)}Z`;
        }
      } else if (wheel === 'scallop') {
        if (i < count) {
          const nxt = sampleAt((i + 1) * pitch);
          const mx = (s.x + nxt.x) / 2 + s.nx * pitch * 0.45, my = (s.y + nxt.y) / 2 + s.ny * pitch * 0.45;
          d += `M${r2(s.x)} ${r2(s.y)}Q${r2(mx)} ${r2(my)} ${r2(nxt.x)} ${r2(nxt.y)}`;
        }
      }
    }
    return d;
  }

  function getMathRulerCutouts(mr) {
    const x = mr.x, y = mr.y;
    const mkFn = (x0, y0, w, h, fn, samples = 36) => {
      const pts = [];
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        pts.push([x0 + u * w, y0 + fn(u) * h]);
      }
      return smoothOpenD(pts);
    };
    return [
      { name: 'Parabola y = x²', short: 'y = x²', lx: x + 84, ly: y + 104, strokeOnly: true, d: mkFn(x + 24, y + 26, 120, 68, (u) => { const t = u * 2 - 1; return 1 - t * t; }) },
      { name: 'Sine Curve y = sin(x)', short: 'y = sin x', lx: x + 230, ly: y + 104, strokeOnly: true, d: mkFn(x + 165, y + 60, 130, 32, (u) => Math.sin(u * Math.PI * 2)) },
      { name: 'Hyperbola y = 1/x', short: 'y = 1/x', lx: x + 84, ly: y + 204, strokeOnly: true, d: mkFn(x + 24, y + 122, 120, 72, (u) => 0.12 / (u + 0.14)) },
      { name: 'Logarithm y = log(x)', short: 'y = log x', lx: x + 230, ly: y + 204, strokeOnly: true, d: mkFn(x + 165, y + 122, 130, 72, (u) => 1 - Math.log(1 + u * 9) / Math.log(10)) },
      { name: 'Isometric Ellipse 35°', short: 'Iso 35°', lx: x + 78, ly: y + 305, d: `M${x + 26} ${y + 266}A52 30 0 1 0 ${x + 130} ${y + 266}A52 30 0 1 0 ${x + 26} ${y + 266}Z` },
      { name: 'Ellipse 60°', short: 'Ellipse 60°', lx: x + 225, ly: y + 305, d: `M${x + 178} ${y + 266}A48 38 0 1 0 ${x + 274} ${y + 266}A48 38 0 1 0 ${x + 178} ${y + 266}Z` },
      { name: 'Parallelogram', short: 'Parallelogram', lx: x + 84, ly: y + 414, d: `M${x + 42} ${y + 334}H${x + 142}L${x + 122} ${y + 394}H${x + 22}Z` },
      { name: 'Trapezoid', short: 'Trapezoid', lx: x + 230, ly: y + 414, d: `M${x + 190} ${y + 334}H${x + 270}L${x + 292} ${y + 394}H${x + 168}Z` },
    ];
  }

  // Custom User Stencils saved in localStorage
  function loadCustomStencils() {
    try { return JSON.parse(localStorage.getItem('geocraft_custom_stencils') || '[]'); } catch (e) { return []; }
  }
  function saveSelectionAsCustomStencil() {
    const W = getState();
    if (!W) return;
    const sel = W.sel.size ? [...W.sel].filter((x) => x.t === 'path') : W.doc.items.filter((x) => x.t === 'path');
    if (!sel.length) return toast('Draw or select 1+ shapes/holes first to save as a Custom Stencil.');
    const bb = W.api.bbOf(sel);
    if (!bb || bb.w < 2) return;
    const pad = 24;
    const cutouts = sel.map((it, idx) => {
      const pts = buildBaseRing('custom', 0, 0, 50, 50, it);
      const rel = pts.map(([px, py]) => [r2(px - bb.x + pad), r2(py - bb.y + pad)]);
      return { name: it.name || `Cutout ${idx + 1}`, pts: rel, closed: !!(it.sub && it.sub[0] && it.sub[0].c) };
    }).filter((c) => c.pts.length >= 2);
    const list = loadCustomStencils();
    const entry = { name: `User Stencil #${list.length + 1} (${cutouts.length} holes)`, w: Math.max(160, Math.round(bb.w + pad * 2)), h: Math.max(160, Math.round(bb.h + pad * 2)), cutouts };
    list.push(entry);
    try { localStorage.setItem('geocraft_custom_stencils', JSON.stringify(list)); } catch (e) {}
    TOOLS.stencil.customIdx = list.length - 1;
    TOOLS.stencil.w = entry.w; TOOLS.stencil.h = entry.h;
    if (TOOLS.active !== 'stencil') setTool('stencil');
    else { renderVirtualTool(); renderHud(); }
    toast(`Saved "${entry.name}" to your Stencil Maker library!`);
  }

  function getStencilCutouts(st) {
    const x = st.x, y = st.y;
    if (st.customIdx != null && st.customIdx >= 0) {
      const list = loadCustomStencils();
      const entry = list[st.customIdx];
      if (entry && entry.cutouts) {
        return entry.cutouts.map((c) => ({
          name: c.name,
          strokeOnly: !c.closed,
          d: 'M' + c.pts.map(([px, py]) => `${r2(x + px)} ${r2(y + py)}`).join('L') + (c.closed ? 'Z' : ''),
        }));
      }
    }
    const mkWave = (x0, y0, len, amp, cycles) => {
      const pts = [];
      for (let i = 0; i <= cycles * 8; i++) { const f = i / (cycles * 8); pts.push([x0 + f * len, y0 + Math.sin(f * cycles * Math.PI * 2) * amp]); }
      return smoothOpenD(pts);
    };
    const mkZig = (x0, y0, len, amp, teeth) => {
      let d = `M${r2(x0)} ${r2(y0)}`;
      for (let i = 1; i <= teeth * 2; i++) d += `L${r2(x0 + (i / (teeth * 2)) * len)} ${r2(y0 + (i % 2 ? -amp : amp))}`;
      return d;
    };
    const mkPoly = (cx, cy, r, n, inner) => {
      const cnt = inner ? n * 2 : n;
      let d = '';
      for (let i = 0; i < cnt; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / cnt;
        const rr = (inner && i % 2) ? r * inner : r;
        d += (i ? 'L' : 'M') + `${r2(cx + Math.cos(a) * rr)} ${r2(cy + Math.sin(a) * rr)}`;
      }
      return d + 'Z';
    };
    const mkCirc = (cx, cy, r) => `M${r2(cx - r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx + r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 0 ${r2(cx - r)} ${r2(cy)}Z`;
    const mkEll = (cx, cy, rx, ry) => `M${r2(cx - rx)} ${r2(cy)}A${r2(rx)} ${r2(ry)} 0 1 0 ${r2(cx + rx)} ${r2(cy)}A${r2(rx)} ${r2(ry)} 0 1 0 ${r2(cx - rx)} ${r2(cy)}Z`;
    const kind = st.builtinKind || 'kokuyo';
    if (kind === 'circles') {
      const out = [];
      const rows = [
        [60, [34, 30, 26, 22]],
        [142, [28, 24, 20, 18, 15]],
        [214, [20, 17, 15, 13, 11, 9]],
        [274, [14, 12, 10, 9, 8, 7, 6]],
      ];
      rows.forEach(([ry, rads]) => {
        let curX = x + 20;
        rads.forEach((r) => {
          curX += r + 6;
          out.push({ name: `Circle Ø${r * 2}px`, d: mkCirc(curX, y + ry, r) });
          curX += r + 6;
        });
      });
      return out;
    }
    if (kind === 'ellipses') {
      const out = [];
      [[64, 0.55, [34, 28, 22, 16]], [156, 0.42, [38, 30, 24, 18]], [244, 0.72, [30, 24, 18, 14]]].forEach(([ry, ratio, rxs]) => {
        let curX = x + 18;
        rxs.forEach((rx) => {
          curX += rx + 7;
          out.push({ name: `Iso Ellipse ${rx * 2}×${Math.round(rx * 2 * ratio)}px`, d: mkEll(curX, y + ry, rx, Math.round(rx * ratio)) });
          curX += rx + 7;
        });
      });
      return out;
    }
    if (kind === 'arcfan') {
      const out = [];
      const cx = x + 46, cy = y + 170;
      for (let i = 0; i < 9; i++) {
        const rr = 48 + i * 24;
        const a0 = -Math.PI * 0.36, a1 = Math.PI * 0.36;
        out.push({
          name: `Concentric Arc R=${rr}px`,
          strokeOnly: true,
          d: `M${r2(cx + Math.cos(a0) * rr)} ${r2(cy + Math.sin(a0) * rr)}A${rr} ${rr} 0 0 1 ${r2(cx + Math.cos(a1) * rr)} ${r2(cy + Math.sin(a1) * rr)}`,
        });
      }
      [14, 20, 26, 32].forEach((r, idx) => out.push({ name: `Guide Circle Ø${r * 2}`, d: mkCirc(x + 56 + idx * 66, y + 312, r) }));
      return out;
    }
    if (kind === 'polygons') {
      return [
        { name: 'Equilateral Triangle', d: mkPoly(x + 62, y + 66, 34, 3) },
        { name: 'Square', d: mkPoly(x + 148, y + 66, 34, 4) },
        { name: 'Pentagon', d: mkPoly(x + 234, y + 66, 34, 5) },
        { name: 'Hexagon', d: mkPoly(x + 62, y + 152, 34, 6) },
        { name: 'Octagon', d: mkPoly(x + 148, y + 152, 34, 8) },
        { name: '5-Pt Star', d: mkPoly(x + 234, y + 152, 34, 5, 0.44) },
        { name: '6-Pt Star', d: mkPoly(x + 62, y + 242, 34, 6, 0.5) },
        { name: '8-Pt Burst', d: mkPoly(x + 148, y + 242, 34, 8, 0.52) },
        { name: '4-Pt Spark', d: mkPoly(x + 234, y + 242, 34, 4, 0.32) },
      ];
    }
    if (kind === 'badges') {
      return [
        { name: 'Classic Crest Shield', d: `M${x + 30} ${y + 32}H${x + 110}V${y + 92}Q${x + 110} ${y + 132} ${x + 70} ${y + 148}Q${x + 30} ${y + 132} ${x + 30} ${y + 92}Z` },
        { name: 'Diamond Emblem', d: `M${x + 200} ${y + 28}L${x + 258} ${y + 88}L${x + 200} ${y + 148}L${x + 142} ${y + 88}Z` },
        { name: 'Capsule Pill', d: `M${x + 56} ${y + 178}H${x + 224}A26 26 0 0 1 ${x + 224} ${y + 230}H${x + 56}A26 26 0 0 1 ${x + 56} ${y + 178}Z` },
        { name: 'Keystone Frame', d: `M${x + 42} ${y + 256}H${x + 238}L${x + 216} ${y + 324}H${x + 64}Z` },
      ];
    }
    return [
      // Row 1: Classic Geometric Cutouts
      { name: 'Square Box', d: `M${x + 22} ${y + 24}H${x + 86}V${y + 88}H${x + 22}Z` },
      { name: 'Rounded Frame', d: `M${x + 114} ${y + 24}H${x + 242}A10 10 0 0 1 ${x + 252} ${y + 34}V${y + 78}A10 10 0 0 1 ${x + 242} ${y + 88}H${x + 114}A10 10 0 0 1 ${x + 104} ${y + 78}V${y + 34}A10 10 0 0 1 ${x + 114} ${y + 24}Z` },
      // Row 2: Shapes (Circle, Triangle, Diamond, Hexagon, Star)
      { name: 'Circle Ø46', d: `M${x + 24} ${y + 134}A23 23 0 1 0 ${x + 70} ${y + 134}A23 23 0 1 0 ${x + 24} ${y + 134}Z` },
      { name: 'Triangle', d: mkPoly(x + 110, y + 136, 25, 3) },
      { name: 'Diamond', d: mkPoly(x + 162, y + 134, 24, 4) },
      { name: 'Hexagon', d: mkPoly(x + 218, y + 134, 24, 6) },
      // Row 3: Star, Banner Ribbon, Oval, Bracket
      { name: '5-Point Star', d: mkPoly(x + 48, y + 202, 26, 5, 0.44) },
      { name: 'Ribbon Banner', d: `M${x + 96} ${y + 184}H${x + 246}L${x + 234} ${y + 202}L${x + 246} ${y + 220}H${x + 96}L${x + 108} ${y + 202}Z` },
      // Row 4: Line & Divider Slots (Kokuyo style!)
      { name: 'Straight Divider', d: `M${x + 24} ${y + 254}H${x + 250}`, strokeOnly: true },
      { name: 'Wave Line Slot', d: mkWave(x + 24, y + 286, 226, 7, 7), strokeOnly: true },
      { name: 'Zigzag Line Slot', d: mkZig(x + 24, y + 322, 226, 7, 10), strokeOnly: true },
      { name: 'Arrow Pointer', d: `M${x + 24} ${y + 358}H${x + 238}M${x + 224} ${y + 348}L${x + 242} ${y + 358}L${x + 224} ${y + 368}`, strokeOnly: true },
      { name: 'Double Arrow', d: `M${x + 38} ${y + 388}L${x + 22} ${y + 398}L${x + 38} ${y + 408}M${x + 24} ${y + 398}H${x + 244}M${x + 230} ${y + 388}L${x + 246} ${y + 398}L${x + 230} ${y + 408}`, strokeOnly: true },
    ];
  }

  // ------------------------------------------------------------------ Interactive Pointer Handling for Virtual Tools
  let vdrag = null;
  function svgPt(e) {
    const W = getState();
    if (!W || !W.sv) return { x: 0, y: 0 };
    const r = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    return { x: vb.x + ((e.clientX - r.left) * vb.width) / r.width, y: vb.y + ((e.clientY - r.top) * vb.height) / r.height };
  }

  function bindSvgEvents() {
    const W = getState();
    if (!W || !W.sv || W.sv.__gcBound) return;
    W.sv.__gcBound = true;

    W.sv.addEventListener('pointerdown', (e) => {
      if (!TOOLS.active) return;
      const vt = e.target && e.target.getAttribute && e.target.getAttribute('data-vt');
      if (!vt) return;
      e.stopPropagation();
      e.preventDefault();
      const p = svgPt(e);

      if (vt === 'prot-ray') {
        const pr = TOOLS.protractor;
        // the protractor reading under the pointer, snapped (whole degrees; Shift = the 5° ticks; Alt = free)
        const deg = protSnap((((-Math.atan2(p.y - pr.cy, p.x - pr.cx) * 180 / Math.PI) + pr.rot) % 360 + 720) % 360, e);
        const ang = (-(deg - pr.rot) * Math.PI) / 180;
        const x2 = pr.cx + Math.cos(ang) * pr.rayLen, y2 = pr.cy + Math.sin(ang) * pr.rayLen;
        commitPathToCanvas(`M${r2(pr.cx)} ${r2(pr.cy)}L${r2(x2)} ${r2(y2)}`, `Ray ${r2(deg)}°`);
        toast(`Drew ${r2(deg)}° ray (${pr.rayLen} px).`);
        renderVirtualTool();
        return;
      }
      if (vt.startsWith('sq-edge-')) {
        const idx = +vt.split('-')[2];
        const sq = TOOLS.setsquare;
        const w = sq.size, h = sq.kind === '45-45' ? sq.size : sq.size * Math.tan(Math.PI / 3);
        const raw = [[[sq.x, sq.y], [sq.x + w, sq.y]], [[sq.x, sq.y], [sq.x, sq.y - h]], [[sq.x + w, sq.y], [sq.x, sq.y - h]]][idx];
        const rad = (sq.rot * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
        const rotP = ([x, y]) => [sq.x + (x - sq.x) * c - (y - sq.y) * s, sq.y + (x - sq.x) * s + (y - sq.y) * c];
        const a = rotP(raw[0]), b = rotP(raw[1]);
        commitPathToCanvas(`M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`, `Set Square Edge`);
        toast('Traced Set Square edge.');
        renderVirtualTool();
        return;
      }
      // Exlicon Disc interactive slots (arc slots, circle holes, rim pins, diameter slot)
      if (vt.startsWith('ex-arc-')) {
        const ar = +vt.split('-')[2];
        const ex = TOOLS.exlicon;
        const rad = (ex.rot * Math.PI) / 180;
        const a0 = ((115 + ex.rot) * Math.PI) / 180, a1 = ((265 + ex.rot) * Math.PI) / 180;
        const x0 = ex.cx + Math.cos(a0) * ar, y0 = ex.cy + Math.sin(a0) * ar;
        const x1 = ex.cx + Math.cos(a1) * ar, y1 = ex.cy + Math.sin(a1) * ar;
        commitPathToCanvas(`M${r2(x0)} ${r2(y0)}A${r2(ar)} ${r2(ar)} 0 0 1 ${r2(x1)} ${r2(y1)}`, `Exlicon Arc R=${ar}px`);
        toast(`Inked Exlicon Arc (R = ${ar} px).`);
        renderVirtualTool();
        return;
      }
      if (vt.startsWith('ex-hole-')) {
        const idx = +vt.split('-')[2];
        const ex = TOOLS.exlicon, R = ex.r;
        const holes = [
          [0.24, -45, 7], [0.36, -32, 9], [0.50, -22, 12], [0.66, -12, 15],
          [0.28, 12, 8],  [0.44, 22, 11], [0.62, 30, 14],  [0.76, 42, 17],
          [0.34, 58, 10], [0.54, 64, 13], [0.72, 72, 16],
        ];
        const [rf, deg, hr] = holes[idx] || holes[0];
        const a = ((deg + ex.rot) * Math.PI) / 180;
        const hx = ex.cx + Math.cos(a) * (R * rf), hy = ex.cy + Math.sin(a) * (R * rf);
        commitPathToCanvas(`M${r2(hx - hr)} ${r2(hy)}A${r2(hr)} ${r2(hr)} 0 1 0 ${r2(hx + hr)} ${r2(hy)}A${r2(hr)} ${r2(hr)} 0 1 0 ${r2(hx - hr)} ${r2(hy)}Z`, `Exlicon Circle Ø${hr * 2}px`);
        toast(`Stamped Ø${hr * 2} px circle from Exlicon Disc.`);
        renderVirtualTool();
        return;
      }
      if (vt.startsWith('ex-pin-')) {
        const deg = +vt.split('-')[2];
        const ex = TOOLS.exlicon;
        const a = ((deg - 90 + ex.rot) * Math.PI) / 180;
        const phR = ex.r - 18;
        commitPathToCanvas(`M${r2(ex.cx)} ${r2(ex.cy)}L${r2(ex.cx + Math.cos(a) * phR)} ${r2(ex.cy + Math.sin(a) * phR)}`, `Exlicon Ray ${deg}°`);
        toast(`Plotted Exlicon ${deg}° radial ray.`);
        renderVirtualTool();
        return;
      }
      if (vt === 'ex-diam') {
        const ex = TOOLS.exlicon, R = ex.r, rad = (ex.rot * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
        const rotP = (dx, dy) => [ex.cx + dx * c - dy * s, ex.cy + dx * s + dy * c];
        const a = rotP(-R * 0.85, -R * 0.42), b = rotP(R * 0.85, R * 0.42);
        commitPathToCanvas(`M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`, 'Exlicon Diameter Line');
        toast('Traced Exlicon center ruler slot.');
        renderVirtualTool();
        return;
      }
      // Star Pentagon Lattice Pinholes
      if (vt.startsWith('sd-pin-')) {
        const idx = +vt.split('-')[2];
        const sd = TOOLS.stardisc;
        const pt = sd._pins && sd._pins[idx];
        if (pt) {
          sd.chain.push(pt);
          toast(`Pin #${idx + 1} added (${sd.chain.length} pts) — click Bake Chain or keep connecting.`);
          renderVirtualTool();
        }
        return;
      }
      // Stencil Card Cutout Stamp
      if (vt.startsWith('st-cut-')) {
        const idx = +vt.split('-')[2];
        const st = TOOLS.stencil;
        const c = getStencilCutouts(st)[idx];
        if (c) {
          const it = commitPathToCanvas(c.d, `Stencil: ${c.name}`, { fill: c.strokeOnly ? 'none' : 'rgba(13,148,136,0.14)' });
          if (it && st.rot) {
            const W2 = getState();
            if (W2) { W2.api.xform(it, W2.api.rot((st.rot * Math.PI) / 180, st.x, st.y)); W2.api.draw(); }
          }
          toast(`Traced "${c.name}" from Stencil Card.`);
          renderVirtualTool();
        }
        return;
      }
      // Math Function Curve Ruler cutout stamp
      if (vt.startsWith('mr-cut-')) {
        const idx = +vt.split('-')[2];
        const mr = TOOLS.mathruler;
        const c = getMathRulerCutouts(mr)[idx];
        if (c) {
          const it = commitPathToCanvas(c.d, `Math Ruler: ${c.name}`, { fill: c.strokeOnly ? 'none' : 'rgba(13,148,136,0.14)' });
          if (it && mr.rot) {
            const W2 = getState();
            if (W2) { W2.api.xform(it, W2.api.rot((mr.rot * Math.PI) / 180, mr.x, mr.y)); W2.api.draw(); }
          }
          toast(`Traced "${c.name}" from Math Curve Ruler.`);
          renderVirtualTool();
        }
        return;
      }
      if (vt.startsWith('spiro-hole-')) {
        const h = +vt.split('-')[2];
        TOOLS.spiro.penPct = 18 + h * 11;
        TOOLS.spiro.penAngleOff = (h - 1) * 42;
        TOOLS.spiro.trail = [];
        renderVirtualTool(); renderHud();
        toast(`Switched pen to Hole #${h} (${TOOLS.spiro.penPct}%).`);
        return;
      }
      if (vt.startsWith('spiro-tooth-')) {
        const tIdx = +vt.split('-')[2];
        const sp = TOOLS.spiro;
        const st = evalSpiroState(sp, sp.arcDist);
        if (st && st.track.count) {
          sp.arcDist = (tIdx / st.track.count) * st.track.totalLen;
          sp.trail = [];
          renderVirtualTool(); renderHud();
          toast(`Snapped gear to Tooth #${tIdx + 1} of ${st.track.count}.`);
        }
        return;
      }
      if (vt.startsWith('spiro-track-')) {
        TOOLS.spiro.activeTrackIdx = +vt.split('-')[2];
        TOOLS.spiro.trail = [];
        renderVirtualTool(); renderHud();
        toast(`Switched gear onto Track #${TOOLS.spiro.activeTrackIdx + 1}.`);
        return;
      }
      if (vt === 'wp-roll') {
        TOOLS.wheelpen.trail = [[p.x, p.y]];
      }

      vdrag = { vt, start: p, orig: clone(TOOLS[TOOLS.active]), lastAng: Math.atan2(p.y - (TOOLS.spiro.cy), p.x - (TOOLS.spiro.cx)) };
      W.sv.setPointerCapture(e.pointerId);
    }, true);

    W.sv.addEventListener('pointermove', (e) => {
      // Hover feedback for Protractor swing-arm & Wheel Pen live nib even when not dragging
      if (!vdrag && TOOLS.active === 'protractor') {
        const p = svgPt(e), pr = TOOLS.protractor;
        const localAng = (Math.atan2(p.y - pr.cy, p.x - pr.cx) * 180) / Math.PI - pr.rot;
        pr.armAng = -protSnap(-localAng, e);   // the arm shows the same snapped reading a click will draw
        renderVirtualTool();
        return;
      }
      if (!vdrag && TOOLS.active === 'wheelpen') {
        const p = svgPt(e);
        TOOLS.wheelpen.curPt = [p.x, p.y];
        renderVirtualTool();
        return;
      }
      if (!vdrag) return;
      e.stopPropagation();
      const p = svgPt(e);
      const dx = p.x - vdrag.start.x, dy = p.y - vdrag.start.y;
      const vt = vdrag.vt;

      const snapToCenter = (x, y) => {
        if (window.GeoCraft && window.GeoCraft.snapToRelativeAnchor) {
          const res = window.GeoCraft.snapToRelativeAnchor(x, y, { free: e.ctrlKey });
          vdrag.snap = res;
          return [res.x, res.y];
        }
        vdrag.snap = null;
        return [x, y];
      };
      if (vt === 'spiro-move') {
        const [sx, sy] = snapToCenter(Math.round(vdrag.orig.cx + dx), Math.round(vdrag.orig.cy + dy));
        TOOLS.spiro.cx = sx;
        TOOLS.spiro.cy = sy;
        TOOLS.spiro.trail = [];
      } else if (vt === 'spiro-resize-e') {
        const nextRx = Math.max(30, Math.round(vdrag.orig.rx + dx));
        const ratio = (vdrag.orig.ry || 1) / Math.max(1, vdrag.orig.rx || 1);
        TOOLS.spiro.rx = nextRx;
        if (e.ctrlKey || e.shiftKey || TOOLS.spiro.shape === 'round') TOOLS.spiro.ry = Math.max(30, Math.round(nextRx * (TOOLS.spiro.shape === 'round' ? 1 : ratio)));
        TOOLS.spiro.trail = [];
      } else if (vt === 'spiro-resize-s') {
        const nextRy = Math.max(30, Math.round(vdrag.orig.ry + dy));
        const ratio = (vdrag.orig.rx || 1) / Math.max(1, vdrag.orig.ry || 1);
        TOOLS.spiro.ry = nextRy;
        if (e.ctrlKey || e.shiftKey || TOOLS.spiro.shape === 'round') TOOLS.spiro.rx = Math.max(30, Math.round(nextRy * (TOOLS.spiro.shape === 'round' ? 1 : ratio)));
        TOOLS.spiro.trail = [];
      } else if (vt === 'spiro-resize-se') {
        const nrx = Math.max(30, Math.round(vdrag.orig.rx + dx));
        const nry = Math.max(30, Math.round(vdrag.orig.ry + dy));
        TOOLS.spiro.rx = nrx;
        TOOLS.spiro.ry = (e.shiftKey || TOOLS.spiro.shape === 'round') ? nrx : nry;
        TOOLS.spiro.trail = [];
      } else if (vt === 'spiro-rot') {
        const sp = TOOLS.spiro;
        let deg = Math.round((Math.atan2(p.y - sp.cy, p.x - sp.cx) * 180) / Math.PI + 90);
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        sp.outerRot = deg;
        sp.trail = [];
      } else if (vt === 'spiro-offset-drag') {
        const sp = TOOLS.spiro;
        const delta = Math.round((sp.side === 'outside' ? -dy : dy));
        sp.offsetPx = clamp(vdrag.orig.offsetPx + delta, -80, 80);
        sp.trail = [];
      } else if (vt === 'spiro-roll') {
        const sp = TOOLS.spiro;
        const ang = Math.atan2(p.y - sp.cy, p.x - sp.cx);
        let da = ang - vdrag.lastAng;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        vdrag.lastAng = ang;
        const stepPx = da * Math.max(sp.rx, sp.ry);
        const subSteps = Math.max(1, Math.min(20, Math.ceil(Math.abs(stepPx) / 3)));
        for (let k = 1; k <= subSteps; k++) {
          sp.arcDist += stepPx / subSteps;
          const st = evalSpiroState(sp, sp.arcDist);
          if (st) {
            sp.trail.push(st.pen);
            (sp.extraPens || []).forEach((ep, ei) => { if (st.extraPenPts[ei]) ep.trail.push(st.extraPenPts[ei]); });
          }
        }
      } else if (vt === 'spiro-pen-drag') {
        const sp = TOOLS.spiro;
        const st = evalSpiroState(sp, sp.arcDist);
        if (st) {
          const [gx, gy] = st.gear;
          const dist = Math.hypot(p.x - gx, p.y - gy);
          sp.penPct = clamp(Math.round((dist / Math.max(8, sp.gearR)) * 100), 5, 140);
          const ang = Math.atan2(p.y - gy, p.x - gx);
          sp.penAngleOff = Math.round(((ang - st.spinAng) * 180) / Math.PI);
          sp.trail = [];
        }
      } else if (vt.startsWith('spiro-epen-')) {
        const ei = +vt.split('-')[2];
        const sp = TOOLS.spiro, ep = sp.extraPens && sp.extraPens[ei];
        const st = ep && evalSpiroState(sp, sp.arcDist);
        if (st && ep) {
          const [gx, gy] = st.gear;
          ep.pct = clamp(Math.round((Math.hypot(p.x - gx, p.y - gy) / Math.max(8, sp.gearR)) * 100), 5, 140);
          ep.angOff = Math.round(((Math.atan2(p.y - gy, p.x - gx) - st.spinAng) * 180) / Math.PI);
          ep.trail = [];
        }
      } else if (vt === 'prot-move') {
        const [sx, sy] = snapToCenter(vdrag.orig.cx + dx, vdrag.orig.cy + dy);
        TOOLS.protractor.cx = sx;
        TOOLS.protractor.cy = sy;
      } else if (vt === 'prot-rot') {
        const pr = TOOLS.protractor;
        let deg = (Math.atan2(p.y - pr.cy, p.x - pr.cx) * 180) / Math.PI;
        deg = e.altKey ? Math.round(deg * 100) / 100 : e.shiftKey ? Math.round(deg / 15) * 15 : Math.round(deg);   // whole degrees; Shift 15°; Alt free
        pr.rot = deg;
      } else if (vt === 'comp-pivot') {
        const [sx, sy] = snapToCenter(vdrag.orig.cx + dx, vdrag.orig.cy + dy);
        TOOLS.compass.cx = sx;
        TOOLS.compass.cy = sy;
      } else if (vt === 'comp-rad') {
        const cp = TOOLS.compass;
        const [sx, sy] = snapToCenter(p.x, p.y);
        const rr = Math.hypot(sx - cp.cx, sy - cp.cy), a0 = (Math.atan2(sy - cp.cy, sx - cp.cx) * 180) / Math.PI;
        // whole pixels and whole degrees; Shift = 10 px and 15°; Alt = free
        cp.r = Math.max(12, e.altKey ? Math.round(rr * 100) / 100 : e.shiftKey ? Math.round(rr / 10) * 10 : Math.round(rr));
        cp.startAng = e.altKey ? Math.round(a0 * 100) / 100 : e.shiftKey ? Math.round(a0 / 15) * 15 : Math.round(a0);
      } else if (vt === 'comp-sweep') {
        const cp = TOOLS.compass;
        const [sx, sy] = snapToCenter(p.x, p.y);
        let ang = (Math.atan2(sy - cp.cy, sx - cp.cx) * 180) / Math.PI;
        let sw = ang - cp.startAng;
        while (sw < 0) sw += 360;
        sw = e.altKey ? Math.round(sw * 100) / 100 : e.shiftKey ? Math.round(sw / 15) * 15 : Math.round(sw);   // whole degrees; Shift 15°; Alt free
        cp.sweepAng = sw < 5 ? 360 : sw;
      } else if (vt === 'ruler-move') {
        const [sx, sy] = snapToCenter(vdrag.orig.x + dx, vdrag.orig.y + dy);
        TOOLS.ruler.x = sx;
        TOOLS.ruler.y = sy;
      } else if (vt === 'ruler-rot') {
        const rl = TOOLS.ruler;
        let deg = (Math.atan2(p.y - rl.y, p.x - rl.x) * 180) / Math.PI;
        deg = e.altKey ? Math.round(deg * 100) / 100 : e.shiftKey ? Math.round(deg / 15) * 15 : Math.round(deg);   // whole degrees; Shift 15°; Alt free
        rl.rot = deg;
      } else if (vt === 'ruler-draw') {
        vdrag.end = p;
      } else if (vt === 'sq-move') {
        const [sx, sy] = snapToCenter(vdrag.orig.x + dx, vdrag.orig.y + dy);
        TOOLS.setsquare.x = sx;
        TOOLS.setsquare.y = sy;
      } else if (vt === 'sq-rot') {
        const sq = TOOLS.setsquare;
        let deg = (Math.atan2(p.y - sq.y, p.x - sq.x) * 180) / Math.PI;
        deg = e.altKey ? Math.round(deg * 100) / 100 : e.shiftKey ? Math.round(deg / 15) * 15 : Math.round(deg);   // whole degrees; Shift 15°; Alt free
        sq.rot = deg;
      } else if (vt === 'anc-move') {
        TOOLS.anchors.cx = vdrag.orig.cx + dx;
        TOOLS.anchors.cy = vdrag.orig.cy + dy;
      } else if (vt === 'ex-move') {
        TOOLS.exlicon.cx = vdrag.orig.cx + dx;
        TOOLS.exlicon.cy = vdrag.orig.cy + dy;
      } else if (vt === 'ex-rot') {
        let deg = (Math.atan2(p.y - TOOLS.exlicon.cy, p.x - TOOLS.exlicon.cx) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        TOOLS.exlicon.rot = deg;
      } else if (vt === 'sd-move') {
        TOOLS.stardisc.cx = vdrag.orig.cx + dx;
        TOOLS.stardisc.cy = vdrag.orig.cy + dy;
      } else if (vt === 'sd-rot') {
        let deg = ((Math.atan2(p.y - TOOLS.stardisc.cy, p.x - TOOLS.stardisc.cx) * 180) / Math.PI) + 90;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        TOOLS.stardisc.rot = deg;
      } else if (vt === 'st-move') {
        TOOLS.stencil.x = vdrag.orig.x + dx;
        TOOLS.stencil.y = vdrag.orig.y + dy;
      } else if (vt === 'st-rot') {
        let deg = (Math.atan2(p.y - TOOLS.stencil.y, p.x - TOOLS.stencil.x) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        TOOLS.stencil.rot = deg;
      } else if (vt === 'wp-roll') {
        const prev = TOOLS.wheelpen.trail[TOOLS.wheelpen.trail.length - 1];
        if (prev) TOOLS.wheelpen.spinDeg = (TOOLS.wheelpen.spinDeg || 0) + Math.hypot(p.x - prev[0], p.y - prev[1]) * 3.5;
        TOOLS.wheelpen.curPt = [p.x, p.y];
        TOOLS.wheelpen.trail.push([p.x, p.y]);
      } else if (vt === 'mr-move') {
        TOOLS.mathruler.x = vdrag.orig.x + dx;
        TOOLS.mathruler.y = vdrag.orig.y + dy;
      } else if (vt === 'mr-rot') {
        let deg = (Math.atan2(p.y - TOOLS.mathruler.y, p.x - TOOLS.mathruler.x) * 180) / Math.PI;
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        TOOLS.mathruler.rot = deg;
      } else if (vt === 'dv-move') {
        TOOLS.dividers.ax = vdrag.orig.ax + dx;
        TOOLS.dividers.ay = vdrag.orig.ay + dy;
        TOOLS.dividers.bx = vdrag.orig.bx + dx;
        TOOLS.dividers.by = vdrag.orig.by + dy;
      } else if (vt === 'dv-a') {
        const [sx, sy] = snapToCenter(p.x, p.y);
        TOOLS.dividers.ax = sx; TOOLS.dividers.ay = sy;
      } else if (vt === 'dv-b') {
        const [sx, sy] = snapToCenter(p.x, p.y);
        TOOLS.dividers.bx = sx; TOOLS.dividers.by = sy;
      }
      renderVirtualTool();
    }, true);

    W.sv.addEventListener('pointerup', (e) => {
      if (!vdrag) return;
      e.stopPropagation();
      if (vdrag.vt === 'ruler-draw' && vdrag.end) {
        const rl = TOOLS.ruler;
        const rad = (rl.rot * Math.PI) / 180, ux = Math.cos(rad), uy = Math.sin(rad);
        const proj = (pt) => {
          const t = clamp((pt.x - rl.x) * ux + (pt.y - rl.y) * uy, 0, rl.len);
          return [rl.x + ux * t, rl.y + uy * t];
        };
        const a = proj(vdrag.start), b = proj(vdrag.end);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L > 2) {
          commitPathToCanvas(`M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`, `Ruled Line (${r2(L)}px)`);
          toast(`Drew ${r2(L)} px line at ${r2(rl.rot)}°.`);
        }
      } else if (vdrag.vt === 'wp-roll') {
        const wp = TOOLS.wheelpen;
        if (wp.trail.length > 2) {
          const d = buildWheelPatternD(wp.trail, wp.wheel, wp.pitchPx, wp.dotR);
          commitPathToCanvas(d, `Pattern Wheel (${wp.wheel}, ${wp.pitchPx}px)`);
          toast(`Rolled ${wp.wheel} pattern wheel onto canvas!`);
        }
        wp.trail = [];
      }
      vdrag = null;
      renderVirtualTool();
      renderHud();
    }, true);
  }

  // ------------------------------------------------------------------ Automated Spirograph Roll & Tool Controls Panel
  function stepSpiroTeeth(deltaTeeth) {
    const sp = TOOLS.spiro;
    const dist = deltaTeeth * Math.max(4, sp.toothPitchPx);
    const sub = Math.max(3, Math.min(40, Math.ceil(Math.abs(dist) / 2)));
    for (let k = 1; k <= sub; k++) {
      sp.arcDist += dist / sub;
      const st = evalSpiroState(sp, sp.arcDist);
      if (st) {
        sp.trail.push(st.pen);
        (sp.extraPens || []).forEach((ep, ei) => { if (st.extraPenPts[ei]) ep.trail.push(st.extraPenPts[ei]); });
      }
    }
    renderVirtualTool();
  }

  function addExtraContactPoint() {
    const sp = TOOLS.spiro;
    const palette = ['#e11d48', '#2563eb', '#d97706', '#16a34a', '#7c3aed'];
    const idx = (sp.extraPens || []).length;
    if (idx >= 4) return toast('Up to 5 simultaneous drawing contact points supported.');
    sp.extraPens.push({
      pct: Math.max(20, Math.min(110, 35 + idx * 22)),
      angOff: (idx + 1) * 90,
      color: palette[idx % palette.length],
      trail: [],
    });
    renderVirtualTool();
    toast(`Added Contact Point #${idx + 2} — drag it anywhere on the inner gear!`);
  }

  function clearExtraContactPoints() {
    TOOLS.spiro.extraPens = [];
    renderVirtualTool();
    toast('Reset to single primary contact point.');
  }

  // Keyboard Left/Right tactile tooth stepping when Spirograph is active
  window.addEventListener('keydown', (e) => {
    if (TOOLS.active !== 'spiro') return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); e.stopPropagation();
      const step = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 5 : 1);
      stepSpiroTeeth(step);
    }
  }, true);

  function stopSpiroAnim() {
    const sp = TOOLS.spiro;
    if (sp.animId) { cancelAnimationFrame(sp.animId); sp.animId = 0; }
    sp.playing = false;
  }

  function rollSpiroCycle(turns, instant) {
    const sp = TOOLS.spiro;
    stopSpiroAnim();
    const st0 = evalSpiroState(sp, sp.arcDist);
    if (!st0) return;
    const totalTrack = st0.track.totalLen || 600;
    const dir = sp.mapDir === -1 ? -1 : 1;
    const totalDist = totalTrack * turns;
    if (instant) {
      const stepPx = 3;
      const steps = Math.min(2800, Math.ceil(totalDist / stepPx));
      for (let i = 0; i < steps; i++) {
        sp.arcDist += stepPx * dir;
        const st = evalSpiroState(sp, sp.arcDist);
        if (st) {
          sp.trail.push(st.pen);
          (sp.extraPens || []).forEach((ep, ei) => { if (st.extraPenPts[ei]) ep.trail.push(st.extraPenPts[ei]); });
        }
      }
      renderVirtualTool();
      toast(`Rolled ${turns} turn(s) — click Bake Roll to commit!`);
      return;
    }
    // Live physical tooth-by-tooth rolling animation!
    sp.playing = true;
    let remaining = totalDist;
    renderHud();
    const tick = () => {
      if (!sp.playing || TOOLS.active !== 'spiro' || remaining <= 0) {
        stopSpiroAnim();
        renderVirtualTool();
        renderHud();
        toast(`Finished rolling ${turns} turn(s) — click ✓ Bake Roll to commit!`);
        return;
      }
      const chunk = Math.min(remaining, Math.max(4, sp.rollSpeed || 12));
      const sub = Math.max(2, Math.ceil(chunk / 3));
      for (let k = 0; k < sub; k++) {
        sp.arcDist += (chunk / sub) * dir;
        const st = evalSpiroState(sp, sp.arcDist);
        if (st) {
          sp.trail.push(st.pen);
          (sp.extraPens || []).forEach((ep, ei) => { if (st.extraPenPts[ei]) ep.trail.push(st.extraPenPts[ei]); });
        }
      }
      remaining -= chunk;
      renderVirtualTool();
      sp.animId = requestAnimationFrame(tick);
    };
    sp.animId = requestAnimationFrame(tick);
  }

  function bakeSpiroTrail() {
    const sp = TOOLS.spiro;
    if (sp.trail.length < 3) return toast('Roll the Spirograph gear first (drag the red pen wheel or click Roll).');
    let bakedCount = 0;
    const dec = sp.trail.filter((_, i) => i % 2 === 0 || i === sp.trail.length - 1);
    commitPathToCanvas(smoothOpenD(dec), `Spirograph (${sp.shape}/${sp.gearShape}, offset ${sp.offsetPx}px)`, { stroke: sp.penColor || '#077568' });
    bakedCount++;
    sp.trail = [];
    (sp.extraPens || []).forEach((ep, ei) => {
      if (ep.trail && ep.trail.length >= 3) {
        const decE = ep.trail.filter((_, i) => i % 2 === 0 || i === ep.trail.length - 1);
        commitPathToCanvas(smoothOpenD(decE), `Spirograph Pt#${ei + 2} (${sp.shape}/${sp.gearShape})`, { stroke: ep.color || '#e11d48' });
        bakedCount++;
        ep.trail = [];
      }
    });
    renderVirtualTool();
    toast(`Baked ${bakedCount} Spirograph path${bakedCount === 1 ? '' : 's'} into editable Bézier geometry!`);
  }

  function bakeCompassArc(fullCircle) {
    const cp = TOOLS.compass;
    let d;
    if (fullCircle || Math.abs(cp.sweepAng) >= 359.5) {
      d = `M${r2(cp.cx - cp.r)} ${r2(cp.cy)}A${r2(cp.r)} ${r2(cp.r)} 0 1 0 ${r2(cp.cx + cp.r)} ${r2(cp.cy)}A${r2(cp.r)} ${r2(cp.r)} 0 1 0 ${r2(cp.cx - cp.r)} ${r2(cp.cy)}Z`;
    } else {
      const a0 = (cp.startAng * Math.PI) / 180, a1 = ((cp.startAng + cp.sweepAng) * Math.PI) / 180;
      const x0 = cp.cx + Math.cos(a0) * cp.r, y0 = cp.cy + Math.sin(a0) * cp.r;
      const x1 = cp.cx + Math.cos(a1) * cp.r, y1 = cp.cy + Math.sin(a1) * cp.r;
      const large = Math.abs(cp.sweepAng) > 180 ? 1 : 0;
      d = `M${r2(x0)} ${r2(y0)}A${r2(cp.r)} ${r2(cp.r)} 0 ${large} 1 ${r2(x1)} ${r2(y1)}`;
    }
    commitPathToCanvas(d, `Compass ${fullCircle ? 'Circle' : 'Arc'} (R=${r2(cp.r)}px)`);
    toast(`Committed Compass ${fullCircle ? 'Circle' : 'Arc'} (R = ${r2(cp.r)} px).`);
    renderVirtualTool();
  }

  function bakeOffsetAnchorShape(withTeeth) {
    const an = TOOLS.anchors;
    const W = getState();
    const selPath = an.shape === 'selected' ? ([...(W && W.sel || [])].find((x) => x.t === 'path') || null) : null;
    const base = buildBaseRing(an.shape === 'selected' ? 'custom' : an.shape, an.cx, an.cy, an.rx, an.ry, selPath);
    const res = resampleRingByPitch(base, an.anchorPitchPx, an.offsetPx);
    if (!res.pts.length) return;
    const d = withTeeth ? toothedRingPath(res, an.toothDepthPx, an.offsetPx >= 0 ? 1 : -1) : ('M' + res.pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z');
    commitPathToCanvas(d, `${withTeeth ? 'Toothed' : 'Offset'} ${an.shape} (${an.offsetPx >= 0 ? '+' : ''}${an.offsetPx}px)`);
    toast(`Baked ${withTeeth ? 'toothed gear track' : 'offset anchor path'} (${res.pts.length} anchors).`);
    renderVirtualTool();
  }

  // Floating Draggable, Left/Right Anchorable & Minimizable HUD for the active Virtual Tool (hovers above everything, z-index 630)
  let hudEl = null, hudBody = null, hudMin = false, hudDragged = false, hudDock = 'bottom';
  function applyHudDock(mode) {
    hudDock = mode;
    if (!hudEl) return;
    hudEl.style.transform = 'none';
    if (mode === 'left') {
      hudEl.style.left = '48px'; hudEl.style.right = 'auto'; hudEl.style.bottom = '28px'; hudEl.style.top = 'auto'; hudEl.style.maxWidth = '340px';
    } else if (mode === 'right') {
      hudEl.style.right = '8px'; hudEl.style.left = 'auto'; hudEl.style.bottom = '28px'; hudEl.style.top = 'auto'; hudEl.style.maxWidth = '340px';
    } else if (mode === 'bottom') {
      hudEl.style.left = '50%'; hudEl.style.right = 'auto'; hudEl.style.bottom = '28px'; hudEl.style.top = 'auto'; hudEl.style.transform = 'translateX(-50%)'; hudEl.style.maxWidth = '94vw';
    }
  }
  function renderHud() {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-vtool-hud';
      hudEl.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);z-index:630;background:#2f3743;color:#eef2f7;border:1px solid #818cf8;border-radius:9px;display:none;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.44);font:11.5px system-ui;max-width:94vw;overflow:hidden';
      document.body.appendChild(hudEl);
    }
    if (!TOOLS.active) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = '';

    // Draggable Title Bar with Left/Right Anchor, Minimize / Expand & Close
    const hd = document.createElement('div');
    hd.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 10px;background:#262d37;border-bottom:1px solid #475569;cursor:move;user-select:none;';
    const titleNames = { spiro: '◎ Tactile Spirograph', protractor: '⌒ Protractor', compass: '⌖ Compass', ruler: '📏 Ruler', setsquare: '⊿ Set Square', anchors: '⊞ Pixel Anchors', exlicon: '◉ Exlicon Disc', stardisc: '⬠ Star Disc', stencil: '▤ Stencil Card', wheelpen: '⚙ Wheel Pen', mathruler: 'ƒ(x) Math Ruler', dividers: '⌮ Dividers' };
    const titleSp = document.createElement('strong');
    titleSp.textContent = titleNames[TOOLS.active] || TOOLS.active;
    titleSp.style.cssText = 'color:#7dd3fc;font-size:11.5px;white-space:nowrap;';
    const acts = document.createElement('div');
    acts.style.cssText = 'display:flex;align-items:center;gap:4px;';
    const dockL = document.createElement('button');
    dockL.type = 'button'; dockL.className = 'gc-btn sm' + (hudDock === 'left' ? ' pri' : ''); dockL.textContent = '◧'; dockL.title = 'Anchor Tool HUD to Left';
    dockL.onclick = () => { applyHudDock('left'); renderHud(); };
    const dockR = document.createElement('button');
    dockR.type = 'button'; dockR.className = 'gc-btn sm' + (hudDock === 'right' ? ' pri' : ''); dockR.textContent = '◨'; dockR.title = 'Anchor Tool HUD to Right';
    dockR.onclick = () => { applyHudDock('right'); renderHud(); };
    const minB = document.createElement('button');
    minB.type = 'button'; minB.className = 'gc-btn sm'; minB.textContent = hudMin ? '▢' : '—';
    minB.title = hudMin ? 'Expand Tool Panel' : 'Minimize Tool Panel';
    minB.onclick = () => { hudMin = !hudMin; renderHud(); };
    const closeB = document.createElement('button');
    closeB.type = 'button'; closeB.className = 'gc-btn sm'; closeB.textContent = '✕';
    closeB.title = 'Hide Virtual Tool';
    closeB.onclick = () => setTool(null);
    acts.append(dockL, dockR, minB, closeB);
    hd.append(titleSp, acts);
    // Drag anywhere on header
    let dx = 0, dy = 0, drg = false;
    hd.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      drg = true;
      const r = hudEl.getBoundingClientRect();
      if (!hudDragged) { hudEl.style.transform = 'none'; hudEl.style.bottom = 'auto'; hudEl.style.left = r.left + 'px'; hudEl.style.top = r.top + 'px'; hudDragged = true; }
      dx = e.clientX - r.left; dy = e.clientY - r.top;
      hd.setPointerCapture(e.pointerId);
    });
    hd.addEventListener('pointermove', (e) => {
      if (!drg) return;
      hudEl.style.left = Math.max(4, Math.min(window.innerWidth - 140, e.clientX - dx)) + 'px';
      hudEl.style.top = Math.max(30, Math.min(window.innerHeight - 40, e.clientY - dy)) + 'px';
    });
    hd.addEventListener('pointerup', () => {
      if (!drg) return;
      drg = false;
      const r = hudEl.getBoundingClientRect();
      if (r.left < 40) { hudDock = 'left'; renderHud(); }
      else if (window.innerWidth - r.right < 40) { hudDock = 'right'; renderHud(); }
    });
    hudEl.style.resize = 'both';
    hudEl.style.overflow = 'auto';
    hudEl.style.minWidth = '300px';
    hudEl.appendChild(hd);
    if (hudMin) return;

    hudBody = document.createElement('div');
    hudBody.style.cssText = 'padding:8px 11px;display:flex;flex-wrap:wrap;align-items:center;gap:7px;';
    hudEl.appendChild(hudBody);
    const targetHud = hudBody;
    const origHudEl = hudEl;
    hudEl = targetHud;
    const mkLbl = (txt) => Object.assign(document.createElement('span'), { textContent: txt, style: 'color:#5eead4;font-weight:700' });
    const mkBtn = (txt, fn, pri) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn' + (pri ? ' pri' : ''); b.textContent = txt; b.onclick = fn; return b;
    };
    const mkNum = (lbl, val, min, max, step, on) => {
      const l = document.createElement('label'); l.style.cssText = 'display:inline-flex;align-items:center;gap:4px;color:#cbd5e1';
      l.append(document.createTextNode(lbl));
      const i = document.createElement('input'); i.type = 'number'; i.value = val; i.min = min; i.max = max; i.step = step;
      i.style.cssText = 'width:54px;height:24px;border-radius:4px;border:1px solid #3c4858;background:#11151b;color:#fff;padding:0 5px;font:600 11px inherit';
      i.oninput = () => { on(+i.value); renderVirtualTool(); };
      l.append(i); return l;
    };
    const mkSel = (lbl, opts, val, on) => {
      const l = document.createElement('label'); l.style.cssText = 'display:inline-flex;align-items:center;gap:4px;color:#cbd5e1';
      if (lbl) l.append(document.createTextNode(lbl));
      const s = document.createElement('select'); s.className = 'gc-sel'; s.style.height = '24px';
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === val) o.selected = true; s.appendChild(o); });
      s.onchange = () => { on(s.value); renderVirtualTool(); renderHud(); };
      l.append(s); return l;
    };

    if (TOOLS.active === 'spiro') {
      const sp = TOOLS.spiro;
      const penSwatches = document.createElement('div');
      penSwatches.style.cssText = 'display:inline-flex;align-items:center;gap:3px';
      ['#0f172a', '#077568', '#e11d48', '#2563eb', '#16a34a', '#d97706'].forEach((col) => {
        const sw = document.createElement('button'); sw.type = 'button'; sw.title = `Pen Ink ${col}`;
        sw.style.cssText = `width:16px;height:16px;border-radius:50%;border:2px solid ${sp.penColor === col ? '#fff' : '#475569'};background:${col};cursor:pointer;padding:0`;
        sw.onclick = () => { sp.penColor = col; renderVirtualTool(); renderHud(); };
        penSwatches.appendChild(sw);
      });
      hudEl.append(
        mkLbl('◎ Tactile Spirograph'),
        mkSel('Track:', [['square', 'Square'], ['round', 'Round Ring'], ['hexagon', 'Hexagon'], ['octagon', 'Octagon'], ['triangle', 'Triangle'], ['star5', '5-Pt Star'], ['oval', 'Oval'], ['rack', 'Straight Rack'], ['custom', 'Selected Shape(s)']], sp.shape, (v) => {
          if (v === 'custom') {
            const W = getState();
            const sels = W ? [...W.sel].filter((x) => x.t === 'path') : [];
            if (!sels.length) { toast('Select 1 or more drawn paths/shapes first, then pick Selected Shape(s).'); return; }
            loadCustomOuterPaths(sp, sels);
            toast(`Loaded ${sels.length} path(s) as movable outer track!`);
          }
          sp.shape = v; sp.trail = [];
          if (v === 'rack') sp.side = 'outside';
        }),
        mkSel('Teeth:', [['tri', 'Triangle'], ['trap', 'Involute'], ['square', 'Square'], ['round', 'Scallop'], ['saw', 'Sawtooth']], sp.toothStyle || 'tri', (v) => { sp.toothStyle = v; }),
        mkSel('Side:', [['inside', 'Inside'], ['center', 'Center Path'], ['outside', 'Outside'], ['both', 'Both Sides']], sp.side, (v) => { sp.side = v; sp.trail = []; }),
        mkSel('Inner:', [['round', 'Round'], ['cross', 'Cross (+)'], ['football', 'Football/Eye'], ['pick', 'Pick (3-Lobe)'], ['bar', 'Oblong Bar'], ['custom', 'Selected Inner']], sp.gearShape || 'round', (v) => {
          if (v === 'custom') {
            const W = getState();
            const sel = W ? [...W.sel].find((x) => x.t === 'path') : null;
            if (!sel) { toast('Select a shape on canvas first to use as the inner rolling gear.'); return; }
            sp.gearCustomPath = buildCustomGearPolar(sel);
          }
          sp.gearShape = v; sp.trail = [];
        }),
        mkNum('W:', Math.round(sp.rx * 2), 60, 720, 4, (v) => { sp.rx = Math.max(30, v / 2); sp.trail = []; }),
        mkNum('H:', Math.round(sp.ry * 2), 60, 720, 4, (v) => { sp.ry = Math.max(30, v / 2); sp.trail = []; }),
        mkNum('Offset:', sp.offsetPx, -80, 80, 1, (v) => { sp.offsetPx = v; sp.trail = []; }),
        mkNum('Pitch:', sp.toothPitchPx, 2, 60, 1, (v) => { sp.toothPitchPx = Math.max(2, v); }),
        mkNum('Width%:', sp.toothWidthPct || 70, 20, 95, 5, (v) => { sp.toothWidthPct = clamp(v, 20, 95); }),
        mkSel('Pattern:', [['all', 'All Teeth'], ['every2', 'Every 2nd'], ['every3', 'Every 3rd'], ['2on1off', '2-On 1-Off'], ['alt', 'Alt Depth']], sp.toothPattern || 'all', (v) => { sp.toothPattern = v; }),
        mkSel('Groove Side:', [['all', 'All Sides'], ['top', 'Top Side Only'], ['right', 'Right Side Only'], ['bottom', 'Bottom Side Only'], ['left', 'Left Side Only']], sp.grooveSide || 'all', (v) => { sp.grooveSide = v; sp.trail = []; }),
        mkNum('Gear R:', sp.gearR, 14, 150, 2, (v) => { sp.gearR = Math.max(14, v); }),
        mkBtn('Next Inside ▶', cycleInnerGear),
        mkBtn('▣ Overlay 4×', runSquareProgression),
        mkBtn('⊞ 4-Stage Sheet', runSquareProgressionSheet),
        mkBtn('▢ Bake Frame', () => bakeOuterFrame(false)),
        penSwatches,
        mkBtn('◀◀ −5T', () => stepSpiroTeeth(-5)),
        mkBtn('◀ Left', () => stepSpiroTeeth(-1)),
        mkBtn('Right ▶', () => stepSpiroTeeth(1)),
        mkBtn('+5T ▶▶', () => stepSpiroTeeth(5)),
        mkBtn(sp.playing ? '⏸ Pause' : '▶ Play 1×', () => { if (sp.playing) { stopSpiroAnim(); renderHud(); } else rollSpiroCycle(1, false); }),
        mkBtn('Clear', () => { stopSpiroAnim(); sp.trail = []; (sp.extraPens || []).forEach((ep) => { ep.trail = []; }); renderVirtualTool(); }),
        mkBtn(sp.liveMap ? '◎ Map ON' : '◎ Map OFF', () => { sp.liveMap = !sp.liveMap; renderVirtualTool(); renderHud(); }, sp.liveMap),
        mkBtn(sp.mapDir === -1 ? '↺ CCW' : '↻ CW', () => { sp.mapDir = sp.mapDir === -1 ? 1 : -1; renderVirtualTool(); renderHud(); }),
        mkBtn('✓ Commit Map', commitMappedPaths, true),
        mkBtn('✓ Bake Roll', bakeSpiroTrail)
      );
    } else if (TOOLS.active === 'protractor') {
      const pr = TOOLS.protractor;
      const orbitSelected = (mode) => {
        const W = getState();
        if (!W || !W.sel.size) return toast('Select 1+ shapes/lines on canvas first, then orbit around the Protractor pivot.');
        const sel = [...W.sel];
        // + steps turn the way the protractor reads (anticlockwise on screen: 0° right, 90° up)
        const stepRad = (-(pr.stepDeg || 30) * Math.PI) / 180;
        const relabel = (c, k) => { const m = /^Ray (-?[\d.]+)°/.exec(c.name || ''); if (m) c.name = `Ray ${r2((((+m[1] + (pr.stepDeg || 30) * k) % 360) + 360) % 360)}°`; return c; };
        const cloneObj = (o) => JSON.parse(JSON.stringify(o));
        if (mode === 'rotate') {
          W.api.push();
          sel.forEach((it) => { W.api.xform(it, W.api.rot(stepRad, pr.cx, pr.cy)); relabel(it, 1); });
          W.api.draw();
          toast(`Rotated ${sel.length} item(s) ${pr.stepDeg}° around external pivot (${Math.round(pr.cx)}, ${Math.round(pr.cy)}).`);
        } else if (mode === 'copy') {
          W.api.push();
          const copies = sel.map((orig) => { const c = relabel(cloneObj(orig), 1); W.api.xform(c, W.api.rot(stepRad, pr.cx, pr.cy)); W.doc.items.push(c); return c; });
          W.api.pick(copies);
          toast(`Copied & orbited +${pr.stepDeg}° around pivot (${Math.round(pr.cx)}, ${Math.round(pr.cy)}).`);
        } else if (mode === 'fan') {
          const n = Math.max(2, Math.min(36, Math.round(pr.sweepCount || 6)));
          W.api.push();
          const created = [];
          for (let k = 1; k < n; k++) {
            sel.forEach((orig) => { const c = relabel(cloneObj(orig), k); W.api.xform(c, W.api.rot(stepRad * k, pr.cx, pr.cy)); W.doc.items.push(c); created.push(c); });
          }
          W.api.pick([...sel, ...created]);
          toast(`Swept ${n}-copy orbital fan (${pr.stepDeg}° steps) around pivot (${Math.round(pr.cx)}, ${Math.round(pr.cy)})!`);
        } else if (mode === 'exclude') {
          W.api.push();
          const copies = sel.map((orig) => { const c = relabel(cloneObj(orig), 1); W.api.xform(c, W.api.rot(stepRad, pr.cx, pr.cy)); W.doc.items.push(c); return c; });
          W.api.pick([...sel, ...copies]);
          if (W.api.pathfind) W.api.pathfind('exclude');
          toast(`Swept +${pr.stepDeg}° around pivot & applied Boolean Exclude!`);
        }
        renderVirtualTool();
      };
      hudEl.append(
        mkNum('Pivot X:', Math.round(pr.cx), -1200, 2000, 10, (v) => { pr.cx = v; }),
        mkNum('Pivot Y:', Math.round(pr.cy), -1200, 2000, 10, (v) => { pr.cy = v; }),
        mkNum('Angle°:', r2(pr.rot), -360, 360, 1, (v) => { pr.rot = v; }),
        mkNum('Step°:', pr.stepDeg || 30, -180, 180, 5, (v) => { pr.stepDeg = v; }),
        mkNum('Copies:', pr.sweepCount || 6, 2, 36, 1, (v) => { pr.sweepCount = Math.max(2, Math.min(36, v)); }),
        mkBtn(pr.full360 ? '360° Full' : '180° Semi', () => { pr.full360 = !pr.full360; renderVirtualTool(); renderHud(); }),
        mkBtn('⊕ Place Outside', () => {
          const W = getState();
          const b = W && W.sel.size ? W.api.bbOf([...W.sel]) : { x: 250, y: 250, w: 300, h: 300 };
          pr.cx = Math.round(b.x - 160);
          pr.cy = Math.round(b.y + b.h / 2);
          renderVirtualTool(); renderHud();
          toast(`Placed External Pivot Anchor outside shape at (${pr.cx}, ${pr.cy})!`);
        }),
        mkBtn('↻ Rotate', () => orbitSelected('rotate')),
        mkBtn('+ Copy Step', () => orbitSelected('copy'), true),
        mkBtn('◎ Sweep Fan', () => orbitSelected('fan'), true),
        mkBtn('⊖ Sweep Exclude', () => orbitSelected('exclude'))
      );
    } else if (TOOLS.active === 'compass') {
      const cp = TOOLS.compass;
      hudEl.append(
        mkLbl('⌖ Compass'),
        mkNum('R(px):', r2(cp.r), 10, 2000, 1, (v) => { cp.r = Math.max(10, v); }),
        mkNum('Start°:', r2(cp.startAng), -360, 360, 1, (v) => { cp.startAng = v; }),
        mkNum('Sweep°:', r2(cp.sweepAng), 5, 360, 1, (v) => { cp.sweepAng = v; }),
        mkBtn('✓ Draw Arc', () => bakeCompassArc(false), true),
        mkBtn('✓ Full Circle', () => bakeCompassArc(true), true),
        Object.assign(document.createElement('span'), { textContent: 'Drag the pivot, the pencil leg (radius + start) and the sweep handle · whole px and degrees · Shift 10 px / 15° · Alt free', style: 'color:#94a3b8;flex-basis:100%' })
      );
    } else if (TOOLS.active === 'ruler') {
      const rl = TOOLS.ruler;
      hudEl.append(
        mkLbl('📏 Ruler'),
        mkNum('Angle°:', r2(rl.rot), -360, 360, 1, (v) => { rl.rot = v; }),
        mkNum('Length(px):', rl.len, 100, 900, 20, (v) => { rl.len = v; }),
        mkBtn('0° Horiz', () => { rl.rot = 0; renderVirtualTool(); renderHud(); }),
        mkBtn('90° Vert', () => { rl.rot = 90; renderVirtualTool(); renderHud(); }),
        mkBtn('Trace Full Edge', () => {
          const rad = (rl.rot * Math.PI) / 180;
          commitPathToCanvas(`M${r2(rl.x)} ${r2(rl.y)}L${r2(rl.x + Math.cos(rad) * rl.len)} ${r2(rl.y + Math.sin(rad) * rl.len)}`, `Ruled Line (${rl.len}px)`);
          toast(`Drew ${rl.len} px line.`);
        }, true)
      );
    } else if (TOOLS.active === 'setsquare') {
      const sq = TOOLS.setsquare;
      hudEl.append(
        mkLbl('⊿ Set Square'),
        mkBtn(sq.kind === '45-45' ? 'Switch to 30°/60°/90°' : 'Switch to 45°/45°/90°', () => { sq.kind = sq.kind === '45-45' ? '30-60' : '45-45'; renderVirtualTool(); renderHud(); }),
        mkNum('Size(px):', sq.size, 80, 420, 10, (v) => { sq.size = v; }),
        mkNum('Angle°:', r2(sq.rot), -360, 360, 5, (v) => { sq.rot = v; }),
        Object.assign(document.createElement('span'), { textContent: 'Click any green edge to trace', style: 'color:#94a3b8' })
      );
    } else if (TOOLS.active === 'anchors') {
      const an = TOOLS.anchors;
      hudEl.append(
        mkLbl('⊞ Pixel Anchors & Border Offset'),
        mkSel('Shape:', [['square', 'Square'], ['round', 'Round'], ['triangle', 'Triangle'], ['oval', 'Oval'], ['selected', 'Selected Shape']], an.shape, (v) => { an.shape = v; }),
        mkNum('Offset(px):', an.offsetPx, -80, 80, 1, (v) => { an.offsetPx = v; }),
        mkNum('Anchor Pitch(px):', an.anchorPitchPx, 6, 60, 1, (v) => { an.anchorPitchPx = Math.max(6, v); }),
        mkNum('Tooth Depth:', an.toothDepthPx, 0, 20, 1, (v) => { an.toothDepthPx = v; }),
        mkBtn('✓ Bake Offset Path', () => bakeOffsetAnchorShape(false), true),
        mkBtn('✓ Bake Toothed Track', () => bakeOffsetAnchorShape(true), true)
      );
    } else if (TOOLS.active === 'exlicon') {
      const ex = TOOLS.exlicon;
      hudEl.append(
        mkLbl('◉ Exlicon Precision Disc'),
        mkNum('Radius:', ex.r, 110, 320, 5, (v) => { ex.r = v; }),
        mkNum('Rotate°:', r2(ex.rot), -360, 360, 5, (v) => { ex.rot = v; }),
        mkBtn('Trace Full Outer Circle', () => {
          commitPathToCanvas(`M${r2(ex.cx - ex.r)} ${r2(ex.cy)}A${r2(ex.r)} ${r2(ex.r)} 0 1 0 ${r2(ex.cx + ex.r)} ${r2(ex.cy)}A${r2(ex.r)} ${r2(ex.r)} 0 1 0 ${r2(ex.cx - ex.r)} ${r2(ex.cy)}Z`, `Exlicon Outer Ø${ex.r * 2}px`);
          toast(`Inked Exlicon Outer Circle (R=${ex.r}px).`);
        }, true),
        Object.assign(document.createElement('span'), { textContent: 'Click any arc slot, circle hole, or rim pin to ink', style: 'color:#94a3b8' })
      );
    } else if (TOOLS.active === 'stardisc') {
      const sd = TOOLS.stardisc;
      hudEl.append(
        mkLbl('⬠ Star Pentagon Lattice'),
        mkSel('Sides:', [['5', '5 (Pentagon / φ)'], ['6', '6 (Hexagon)'], ['7', '7 (Heptagon)'], ['8', '8 (Octagon)']], String(sd.sides), (v) => { sd.sides = +v; sd.chain = []; }),
        mkNum('Radius:', sd.r, 60, 280, 5, (v) => { sd.r = v; }),
        mkNum('Rotate°:', r2(sd.rot), -360, 360, 5, (v) => { sd.rot = v; }),
        mkBtn('Trace Star Polygon', () => {
          const n = sd.sides, rad0 = ((sd.rot - 90) * Math.PI) / 180;
          let d = '';
          for (let i = 0; i < n; i++) { const a = rad0 + ((i * 2) % n) * (2 * Math.PI / n); d += (i ? 'L' : 'M') + `${r2(sd.cx + Math.cos(a) * sd.r)} ${r2(sd.cy + Math.sin(a) * sd.r)}`; }
          commitPathToCanvas(d + 'Z', `Star Lattice ${n}-gon`);
          toast(`Inked ${n}-point Star Lattice.`);
        }),
        mkBtn('✓ Bake Pin Chain', () => {
          if (sd.chain.length < 2) return toast('Click 2+ white pinholes on the disc first.');
          commitPathToCanvas('M' + sd.chain.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L'), `Star Lattice Chord (${sd.chain.length} pts)`);
          sd.chain = []; renderVirtualTool(); toast('Baked pin lattice chain!');
        }, true),
        mkBtn('Clear Chain', () => { sd.chain = []; renderVirtualTool(); })
      );
    } else if (TOOLS.active === 'stencil') {
      const st = TOOLS.stencil;
      const customList = loadCustomStencils();
      const builtinOpts = [
        ['b:kokuyo', 'Amber: Kokuyo Creative Card'],
        ['b:circles', 'Amber: Graduated Circles (Ø12–Ø68)'],
        ['b:ellipses', 'Amber: Isometric Ellipses'],
        ['b:arcfan', 'Amber: Concentric Arcs & French Fan'],
        ['b:polygons', 'Amber: Polygons & Stars'],
        ['b:badges', 'Amber: Logo Shields & Badges'],
      ];
      const stOpts = [...builtinOpts, ...customList.map((c, i) => ['c:' + i, 'User: ' + c.name])];
      const curVal = (st.customIdx != null && st.customIdx >= 0) ? ('c:' + st.customIdx) : ('b:' + (st.builtinKind || 'kokuyo'));
      hudEl.append(
        mkSel('Template:', stOpts, curVal, (v) => {
          if (v.startsWith('c:')) {
            st.customIdx = +v.slice(2);
            if (customList[st.customIdx]) { st.w = customList[st.customIdx].w; st.h = customList[st.customIdx].h; }
          } else {
            st.customIdx = -1;
            st.builtinKind = v.slice(2);
            st.w = st.builtinKind === 'circles' || st.builtinKind === 'ellipses' ? 360 : 300;
            st.h = st.builtinKind === 'kokuyo' ? 440 : 360;
          }
        }),
        mkBtn('+ Save Selection as Stencil', saveSelectionAsCustomStencil, true),
        mkNum('Rotate°:', r2(st.rot), -360, 360, 5, (v) => { st.rot = v; }),
        Object.assign(document.createElement('span'), { textContent: 'Click any cutout hole to stamp onto canvas', style: 'color:#cbd5e1' })
      );
    } else if (TOOLS.active === 'wheelpen') {
      const wp = TOOLS.wheelpen;
      hudEl.append(
        mkLbl('⚙ Mechanical Pattern Wheel Pen'),
        mkSel('Wheel:', [['fine', 'Fine Dots'], ['coarse', 'Coarse Dots'], ['dashdot', 'Dash-Dot Technical'], ['scallop', 'Scallop Stitch']], wp.wheel, (v) => {
          wp.wheel = v;
          wp.pitchPx = v === 'fine' ? 8 : v === 'coarse' ? 16 : v === 'dashdot' ? 18 : 14;
        }),
        mkNum('Pitch(px):', wp.pitchPx, 4, 40, 1, (v) => { wp.pitchPx = Math.max(4, v); }),
        mkNum('Dot R:', wp.dotR, 1, 8, 0.5, (v) => { wp.dotR = v; }),
        mkBtn('Roll Along Selected Path', () => {
          const W2 = getState();
          const sel = W2 ? [...W2.sel].find((x) => x.t === 'path') : null;
          if (!sel) return toast('Select any path or shape first.');
          const ring = buildBaseRing('custom', 400, 400, 150, 150, sel);
          if (ring.length < 2) return;
          ring.push(ring[0]);
          const d = buildWheelPatternD(ring, wp.wheel, wp.pitchPx, wp.dotR);
          commitPathToCanvas(d, `Wheel Border (${wp.wheel}, ${wp.pitchPx}px)`);
          toast(`Rolled ${wp.wheel} wheel along selected path!`);
        }, true),
        Object.assign(document.createElement('span'), { textContent: 'Or drag anywhere on canvas to roll wheel freehand', style: 'color:#94a3b8' })
      );
    } else if (TOOLS.active === 'mathruler') {
      const mr = TOOLS.mathruler;
      hudEl.append(
        mkLbl('ƒ(x) Math Curve Ruler (CX-068)'),
        mkNum('Rotate°:', r2(mr.rot), -360, 360, 5, (v) => { mr.rot = v; }),
        mkBtn('0° Upright', () => { mr.rot = 0; renderVirtualTool(); renderHud(); }),
        mkBtn('90° Horiz', () => { mr.rot = 90; renderVirtualTool(); renderHud(); }),
        Object.assign(document.createElement('span'), { textContent: 'Click Parabola, Sine, 1/x, Log, Iso Ellipse, or Polygon to trace', style: 'color:#94a3b8' })
      );
    } else if (TOOLS.active === 'dividers') {
      const dv = TOOLS.dividers;
      hudEl.append(
        mkLbl('⌮ Precision Dividers'),
        mkNum('Steps:', dv.steps, 2, 24, 1, (v) => { dv.steps = Math.max(2, v); }),
        mkBtn('✓ Step Along Line', () => {
          const span = Math.hypot(dv.bx - dv.ax, dv.by - dv.ay);
          const ang = Math.atan2(dv.by - dv.ay, dv.bx - dv.ax);
          let d = '';
          for (let k = 0; k <= dv.steps; k++) {
            const sx = dv.ax + Math.cos(ang) * span * k, sy = dv.ay + Math.sin(ang) * span * k;
            d += `M${r2(sx - 3)} ${r2(sy)}A3 3 0 1 0 ${r2(sx + 3)} ${r2(sy)}A3 3 0 1 0 ${r2(sx - 3)} ${r2(sy)}Z`;
          }
          commitPathToCanvas(d, `Dividers Step (${dv.steps}× ${r2(span)}px)`);
          toast(`Stepped ${dv.steps} equal marks (${r2(span)} px apart).`);
        }, true),
        mkBtn('✓ Step Circle Ring', () => {
          const span = Math.hypot(dv.bx - dv.ax, dv.by - dv.ay);
          let d = '';
          for (let k = 0; k < dv.steps; k++) {
            const a = (k / dv.steps) * Math.PI * 2;
            const sx = dv.ax + Math.cos(a) * span, sy = dv.ay + Math.sin(a) * span;
            d += `M${r2(sx - 3)} ${r2(sy)}A3 3 0 1 0 ${r2(sx + 3)} ${r2(sy)}A3 3 0 1 0 ${r2(sx - 3)} ${r2(sy)}Z`;
          }
          commitPathToCanvas(d, `Dividers Ring (${dv.steps} pts, R=${r2(span)}px)`);
          toast(`Plotted ${dv.steps} radial divider marks (R=${r2(span)} px).`);
        })
      );
    }
    hudEl.append(mkBtn('✕ Hide Tool', () => setTool(null)));
    hudEl = origHudEl;
  }

  // a tool turned on comes to the work: centred on the picked part(s), or on the art if it sits off it; sized to the piece
  // (the start values were made for a 1600 px canvas, so on smaller art or a picked part the tools landed off to the side)
  function fitTool(id) {
    const W = getState(); if (!W || !W.VB) return; const T = TOOLS[id]; if (!T) return;
    const vb = W.VB, art = { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
    const picked = W.sel && W.sel.size && W.api && W.api.bbOf ? W.api.bbOf([...W.sel]) : null;
    const cen = { protractor: () => [T.cx, T.cy], compass: () => [T.cx, T.cy], stardisc: () => [T.cx, T.cy], spiro: () => [T.cx, T.cy], ruler: () => [T.x + T.len / 2, T.y], setsquare: () => [T.x, T.y], mathruler: () => [T.x + T.w / 2, T.y + T.h / 2], dividers: () => [(T.ax + T.bx) / 2, (T.ay + T.by) / 2] }[id];
    if (!cen) return; const [tx, ty] = cen(), off = !(tx >= art.x && tx <= art.x + art.w && ty >= art.y && ty <= art.y + art.h);
    if (!picked && !off) return;   // left where you put it
    const b = picked && picked.w + picked.h > 0 ? picked : art, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const R = Math.max(Math.min(art.w, art.h) * 0.22, Math.max(b.w, b.h) * 0.6), r2n = (v) => Math.round(v * 10) / 10;
    if (id === 'protractor') Object.assign(T, { cx: r2n(cx), cy: r2n(cy), r: r2n(R), rayLen: r2n(R * 1.15) });
    else if (id === 'compass') Object.assign(T, { cx: r2n(cx), cy: r2n(cy), r: r2n(R * 0.8) });
    else if (id === 'stardisc') Object.assign(T, { cx: r2n(cx), cy: r2n(cy), r: r2n(R * 0.85) });
    else if (id === 'spiro') { const k = R / (T.rx || 340); Object.assign(T, { cx: r2n(cx), cy: r2n(cy), rx: r2n(R), ry: r2n((T.ry || 340) * k), gearR: r2n((T.gearR || 108) * k), offsetPx: r2n((T.offsetPx || 24) * k), toothPitchPx: r2n(Math.max(6, (T.toothPitchPx || 28) * k)), toothDepthPx: r2n(Math.max(3, (T.toothDepthPx || 12) * k)) }); T.trail = []; }
    else if (id === 'ruler') { const len = Math.max(b.w, R * 2) * 1.2; Object.assign(T, { x: r2n(cx - len / 2), y: r2n(b.y + b.h + R * 0.12), len: r2n(len), h: r2n(Math.max(24, R * 0.2)) }); }
    else if (id === 'setsquare') { const size = R * 1.3; Object.assign(T, { x: r2n(cx - size / 2), y: r2n(cy + size / 2), size: r2n(size) }); }
    else if (id === 'mathruler') { const h = R * 2.2, w = h * 0.75; Object.assign(T, { x: r2n(cx - w / 2), y: r2n(cy - h / 2), w: r2n(w), h: r2n(h) }); }
    else if (id === 'dividers') Object.assign(T, { ax: r2n(cx - R * 0.35), ay: r2n(cy), bx: r2n(cx + R * 0.35), by: r2n(cy) });
  }

  function setTool(id) {
    stopSpiroAnim();
    TOOLS.active = (TOOLS.active === id) ? null : id;
    if (TOOLS.active) try { fitTool(TOOLS.active); } catch (e) { /* keep its own place */ }
    bindSvgEvents();
    document.querySelectorAll('[data-vtool]').forEach((b) => {
      b.classList.toggle('pri', b.dataset.vtool === TOOLS.active);
    });
    renderVirtualTool();
    renderHud();
    if (TOOLS.active) toast(`Virtual ${TOOLS.active} active on canvas.`);
  }

  // Re-attach overlay whenever abd-vector redraws (hook after draw)
  setInterval(() => {
    if (TOOLS.active) {
      bindSvgEvents();
      const W = getState();
      if (W && W.sv && (!overlayG || !overlayG.isConnected || W.sv.lastChild !== overlayG)) {
        renderVirtualTool();
      }
    }
  }, 200);

  const INNER_GEAR_ORDER = ['round', 'cross', 'football', 'pick', 'bar'];
  function cycleInnerGear() {
    const sp = TOOLS.spiro;
    const idx = INNER_GEAR_ORDER.indexOf(sp.gearShape || 'round');
    sp.gearShape = INNER_GEAR_ORDER[(idx + 1) % INNER_GEAR_ORDER.length];
    sp.trail = [];
    renderVirtualTool();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
    toast(`Inner Gear → ${sp.gearShape.toUpperCase()} inside ${sp.shape.toUpperCase()} (${Math.round(sp.rx * 2)}×${Math.round(sp.ry * 2)} px)`);
  }

  function runSquareProgression() {
    stopSpiroAnim();
    if (TOOLS.active !== 'spiro') setTool('spiro');
    const sp = TOOLS.spiro;
    sp.shape = 'square';
    sp.rx = 170; sp.ry = 170;
    sp.outerRot = 0;
    sp.side = 'inside';
    sp.offsetPx = 12;
    sp.toothPitchPx = 14;
    sp.gearR = 52;
    sp.penPct = 76;
    sp.liveMap = true;
    sp.mapTurns = 3;
    const stages = [
      { gear: 'round',    color: '#077568', label: 'Square + Round Inside' },
      { gear: 'cross',    color: '#e11d48', label: 'Square + Cross (+) Inside' },
      { gear: 'football', color: '#2563eb', label: 'Square + Football/Eye Inside' },
      { gear: 'pick',     color: '#d97706', label: 'Square + Pick (3-Lobe) Inside' },
    ];
    // Commit the outer Square frame itself as a light reference stroke, then each progressive inside gear!
    const st0 = evalSpiroState(sp, 0);
    if (st0) {
      const sqD = 'M' + st0.base.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
      commitPathToCanvas(sqD, 'Outer Square Frame (340×340 px)', { stroke: '#334155' });
    }
    stages.forEach((stg, i) => {
      sp.gearShape = stg.gear;
      sp.penColor = stg.color;
      sp.penAngleOff = i * 24;
      const mapped = computeMappedTrails(sp, 3);
      if (mapped && mapped.primary.length >= 3) {
        commitPathToCanvas(smoothOpenD(mapped.primary), stg.label, { stroke: stg.color });
      }
    });
    sp.gearShape = 'pick';
    sp.penColor = '#d97706';
    renderVirtualTool();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
    toast('Built Square (340×340 px) progression across 4 inside gears: Round → Cross → Football → Pick!');
  }

  function snapGearToLobes(lobes) {
    const sp = TOOLS.spiro;
    const st = evalSpiroState(sp, sp.arcDist);
    if (!st || !st.track.totalLen) return;
    const targetCircum = st.track.totalLen / Math.max(2, lobes);
    sp.gearR = clamp(Math.round(targetCircum / (2 * Math.PI)), 16, 150);
    sp.trail = [];
    renderVirtualTool();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
    toast(`Snapped inner gear to ${lobes}-lobe symmetry (Gear R = ${sp.gearR} px).`);
  }

  function bakeOuterFrame(toothed) {
    const sp = TOOLS.spiro;
    const st = evalSpiroState(sp, sp.arcDist);
    if (!st) return;
    const dir = sp.side === 'outside' ? 1 : -1;
    const d = toothed
      ? toothedRingPath(st.track, sp.toothDepthPx, dir, sp.toothStyle || 'tri', sp.toothWidthPct || 70, sp.toothPattern || 'all', sp.grooveSide || 'all')
      : ('M' + st.base.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z');
    commitPathToCanvas(d, `Outer ${sp.shape.toUpperCase()} ${toothed ? 'Toothed Track' : 'Frame'} (${Math.round(sp.rx * 2)}×${Math.round(sp.ry * 2)} px)`, { stroke: toothed ? '#077568' : '#334155' });
    toast(`Baked ${toothed ? 'toothed outer track' : 'outer shape frame'} onto canvas.`);
    renderVirtualTool();
  }

  function runSquareProgressionSheet() {
    stopSpiroAnim();
    if (TOOLS.active !== 'spiro') setTool('spiro');
    const sp = TOOLS.spiro;
    const saved = { cx: sp.cx, cy: sp.cy, rx: sp.rx, ry: sp.ry, shape: sp.shape, gearShape: sp.gearShape, penColor: sp.penColor };
    const cells = [
      { cx: 215, cy: 215, gear: 'round',    color: '#077568', label: '1. Square + Round' },
      { cx: 585, cy: 215, gear: 'cross',    color: '#e11d48', label: '2. Square + Cross (+)' },
      { cx: 215, cy: 585, gear: 'football', color: '#2563eb', label: '3. Square + Football/Eye' },
      { cx: 585, cy: 585, gear: 'pick',     color: '#d97706', label: '4. Square + Pick (3-Lobe)' },
    ];
    sp.shape = 'square';
    sp.rx = 135; sp.ry = 135;
    sp.outerRot = 0;
    sp.side = 'inside';
    sp.offsetPx = 10;
    sp.toothPitchPx = 12;
    sp.gearR = 42;
    sp.penPct = 76;
    sp.penAngleOff = 0;
    sp.liveMap = true;
    sp.mapTurns = 3;
    cells.forEach((cell) => {
      sp.cx = cell.cx; sp.cy = cell.cy;
      sp.gearShape = cell.gear;
      sp.penColor = cell.color;
      const st = evalSpiroState(sp, 0);
      if (st) {
        const sqD = 'M' + st.base.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
        commitPathToCanvas(sqD, `${cell.label} Frame (270×270 px)`, { stroke: '#475569' });
      }
      const mapped = computeMappedTrails(sp, 3);
      if (mapped && mapped.primary.length >= 3) {
        commitPathToCanvas(smoothOpenD(mapped.primary), cell.label, { stroke: cell.color });
      }
    });
    // Leave live Square tool parked cleanly on Stage 4 so user can move/resize/offset it!
    sp.cx = 585; sp.cy = 585;
    renderVirtualTool();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
    toast('Created 2×2 Square Progression Sheet: 1. Round · 2. Cross · 3. Football · 4. Pick!');
  }

  window.GeomVirtualTools = {
    setTool,
    renderVirtualTool,
    renderHud,
    stepSpiroTeeth,
    rollSpiroCycle,
    stopSpiroAnim,
    bakeSpiroTrail,
    addExtraContactPoint,
    clearExtraContactPoints,
    commitMappedPaths,
    buildCustomGearPolar,
    loadCustomOuterPaths,
    cycleInnerGear,
    runSquareProgression,
    runSquareProgressionSheet,
    snapGearToLobes,
    bakeOuterFrame,
    saveSelectionAsCustomStencil,
    loadCustomStencils,
    snapToTooth(idx) {
      const sp = TOOLS.spiro;
      const st = evalSpiroState(sp, sp.arcDist);
      if (st && st.track.count) {
        sp.arcDist = ((((idx % st.track.count) + st.track.count) % st.track.count) / st.track.count) * st.track.totalLen;
        renderVirtualTool();
      }
    },
    getAnchorPoints: () => (TOOLS.active === 'anchors' ? TOOLS.anchors.points : []),
    state: TOOLS,
  };
})();

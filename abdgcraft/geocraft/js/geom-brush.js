/* GeoCraft Natural-Media Hand & Art Stroke Engine (js/geom-brush.js)
 * Corel Painter-inspired expressive vector brushes — 100% real editable SVG vector paths & groups!
 *  - 12 Natural-Media Brush Presets:
 *      Sumi-e Ink · Flat Calligraphy · Pointed Copperplate · Dry Bristle Oil · Fanned Splay ·
 *      Charcoal Stick · Chalk / Pastel · Reed / Bamboo Pen · Watercolor Wash · Palette Knife ·
 *      Sable Taper · Fine Dip Pen
 *  - Brush Size, Tip Shape, Nib Angle, Multi-Bristle Strands & Dry-Brush / Charcoal Texture
 *  - Stroke Pressure Curve, Intensity, Entry/Exit Taper, Opacity & Path Direction (Forward / Reverse / Mirror)
 *  - Live Speed-Sensitive Hand Drawing on Canvas (commits immediately as a single editable SVG path or bristle group)
 *  - Apply or Replace on ANY selected single line, arc, spiral, wave, or group of lines — SHA-256 recipe hashed!
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  // Deterministic pseudo-random (0..1) so dry-brush / charcoal textures are 100% reproducible & SHA-256 hashable
  function hash01(i, seed) {
    const x = Math.sin((i + 1) * 12.9898 + (seed + 1) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  const BRUSH_PRESETS = {
    sumie:       { name: 'Sumi-e Ink',          tip: 'oblique', pressure: 'roll',  maxW: 36, minPct: 4,  angleDeg: 35, entryAngle: 10, peakAngle: 86, exitAngle: 4,  peakPos: 34, bristles: 1, texture: 8,  intensity: 110, entryTaper: 12, exitTaper: 45, opacity: 98,  color: '#0f172a', desc: 'Singular Sumi-e stroke: narrow attack rolling into a lush belly, returning to a razor flick' },
    callig:      { name: 'Flat Calligraphy',    tip: 'oblique', pressure: 'roll',  maxW: 30, minPct: 8,  angleDeg: 38, entryAngle: 14, peakAngle: 82, exitAngle: 10, peakPos: 42, bristles: 1, texture: 0,  intensity: 100, entryTaper: 0,  exitTaper: 0,  opacity: 100, color: '#0f172a', desc: 'Broad-edge oblique calligraphy nib rolling from narrow attack to broad peak & back' },
    copperplate: { name: 'Pointed Copperplate', tip: 'pointed', pressure: 'roll',  maxW: 24, minPct: 3,  angleDeg: 55, entryAngle: 6,  peakAngle: 88, exitAngle: 5,  peakPos: 44, bristles: 1, texture: 0,  intensity: 112, entryTaper: 22, exitTaper: 28, opacity: 100, color: '#1e293b', desc: 'Flexible pointed nib: hairline attack swelling to full broad peak & narrow return' },
    sable:       { name: 'Sable Taper',         tip: 'round',   pressure: 'roll',  maxW: 28, minPct: 3,  angleDeg: 0,  entryAngle: 5,  peakAngle: 90, exitAngle: 4,  peakPos: 38, bristles: 1, texture: 0,  intensity: 105, entryTaper: 25, exitTaper: 35, opacity: 100, color: '#0f172a', desc: 'Singular artist sable brush: smooth needle attack -> full swell -> narrow flick' },
    drybristle:  { name: 'Dry Bristle Oil',     tip: 'fan',     pressure: 'roll',  maxW: 42, minPct: 16, angleDeg: 25, entryAngle: 16, peakAngle: 84, exitAngle: 8,  peakPos: 32, bristles: 5, texture: 58, intensity: 100, entryTaper: 12, exitTaper: 48, opacity: 92,  color: '#1e293b', desc: 'Multi-bristle oil brush with angle-roll swell and dry-brush texture breaks' },
    splay:       { name: 'Fanned Splay',        tip: 'fan',     pressure: 'roll',  maxW: 52, minPct: 20, angleDeg: 0,  entryAngle: 12, peakAngle: 88, exitAngle: 10, peakPos: 45, bristles: 7, texture: 30, intensity: 105, entryTaper: 18, exitTaper: 30, opacity: 88,  color: '#077568', desc: '7 fanned artist bristles that splay wide at the broad peak angle' },
    charcoal:    { name: 'Charcoal Stick',      tip: 'chisel',  pressure: 'pulse', maxW: 36, minPct: 35, angleDeg: 28, entryAngle: 22, peakAngle: 80, exitAngle: 18, peakPos: 40, bristles: 3, texture: 78, intensity: 100, entryTaper: 10, exitTaper: 22, opacity: 84,  color: '#1f2937', desc: 'Rough jagged toothy charcoal grain with fibrous streaks' },
    chalk:       { name: 'Chalk / Pastel',      tip: 'fan',     pressure: 'flat',  maxW: 38, minPct: 45, angleDeg: 15, entryAngle: 25, peakAngle: 75, exitAngle: 20, peakPos: 50, bristles: 6, texture: 88, intensity: 95,  entryTaper: 8,  exitTaper: 18, opacity: 76,  color: '#334155', desc: 'Broken mineral stipple & soft pastel grain across the stroke' },
    reed:        { name: 'Reed / Bamboo Pen',   tip: 'split',   pressure: 'roll',  maxW: 30, minPct: 10, angleDeg: 35, entryAngle: 12, peakAngle: 84, exitAngle: 10, peakPos: 42, bristles: 2, texture: 10, intensity: 100, entryTaper: 0,  exitTaper: 0,  opacity: 100, color: '#0f172a', desc: 'Crisp split-nib gothic/bamboo reed pen rolling from narrow to broad & back' },
    watercolor:  { name: 'Watercolor Wash',     tip: 'round',   pressure: 'roll',  maxW: 58, minPct: 30, angleDeg: 0,  entryAngle: 18, peakAngle: 88, exitAngle: 14, peakPos: 46, bristles: 3, texture: 18, intensity: 100, entryTaper: 18, exitTaper: 22, opacity: 34,  color: '#0d9488', desc: 'Layered translucent feathered vector ribbons with soft wash edges' },
    knife:       { name: 'Palette Knife',       tip: 'chisel',  pressure: 'roll',  maxW: 48, minPct: 14, angleDeg: 20, entryAngle: 12, peakAngle: 86, exitAngle: 8,  peakPos: 62, bristles: 1, texture: 20, intensity: 110, entryTaper: 0,  exitTaper: 0,  opacity: 96,  color: '#0f172a', desc: 'Singular broad impasto smear rolling wide then snapping narrow' },
    dippen:      { name: 'Fine Dip Pen',        tip: 'pointed', pressure: 'roll',  maxW: 10, minPct: 6,  angleDeg: 45, entryAngle: 6,  peakAngle: 82, exitAngle: 5,  peakPos: 40, bristles: 1, texture: 2,  intensity: 100, entryTaper: 18, exitTaper: 24, opacity: 100, color: '#0f172a', desc: 'Singular precision ink dip pen with subtle attack->swell->return roll' },
    tiltpencil:  { name: 'Side-Tilt Pencil',    tip: 'oblique', pressure: 'roll',  maxW: 26, minPct: 12, angleDeg: 25, entryAngle: 18, peakAngle: 72, exitAngle: 14, peakPos: 42, bristles: 1, texture: 52, intensity: 95,  entryTaper: 12, exitTaper: 28, opacity: 78,  color: '#334155', pencilTilt: 62, desc: 'Graphite pencil held on its side: crisp dark leading edge + broad grainy shaded flank' },
  };

  const state = {
    active: false,        // Live preview on selected path(s)
    drawMode: false,      // Live interactive freehand brush drawing on canvas!
    engine: 'pf',         // 'pf' (Perfect-Freehand) | 'roll' (Angle-Roll Natural Media) | 'byob' (Custom SVG-Brush)
    pfSize: 36,           // Perfect-Freehand: stroke size (px)
    pfThinning: 0.72,     // Perfect-Freehand: thinning (-1..1)
    pfSmoothing: 0.65,    // Perfect-Freehand: smoothing (0..1)
    pfStreamline: 0.60,   // Perfect-Freehand: streamline (0..1)
    pfStartTaper: 75,     // Perfect-Freehand: start taper (px)
    pfEndTaper: 110,      // Perfect-Freehand: end taper (px)
    pfSimPressure: true,  // Perfect-Freehand: simulate velocity pressure
    byobItem: null,       // BYOB captured Start Shape A template path
    byobName: '',         // BYOB captured Start Shape A name
    byobEndItem: null,    // BYOB captured End Shape B template path
    byobEndName: '',      // BYOB captured End Shape B name
    byobStartKind: 'hexagon', // 'circle'|'hexagon'|'square'|'triangle'|'star5'|'diamond'|'teardrop'|'captured'
    byobEndKind: 'star5',     // 'circle'|'hexagon'|'square'|'triangle'|'star5'|'diamond'|'teardrop'|'captured'
    byobSpacing: 26,      // Stamp spacing along stroke (px)
    byobStartR: 36,       // Start Shape radius (px)
    byobEndR: 12,         // End Shape radius (px)
    byobTwist: 90,        // Total rotation twist along stroke (deg)
    byobColA: '#077568',  // Start Shape color
    byobColB: '#7c3aed',  // End Shape color
    byobHollow: false,    // Outline-only wireframe stamps vs solid filled stamps
    preset: 'sumie',
    tip: 'oblique',       // 'round' | 'chisel' | 'oblique' | 'pointed' | 'split' | 'fan'
    pressure: 'roll',     // 'roll' (Attack->Peak->Return) | 'bell' | 'tail' | 'entry' | 'pulse' | 'angle' | 'flat'
    direction: 'forward', // 'forward' | 'reverse' | 'mirror'
    maxW: 36,
    minPct: 4,
    angleDeg: 35,
    entryAngle: 10,       // Narrow starting attack angle (deg, 0..90)
    peakAngle: 86,        // Broadest turned angle at thickest part (deg, 15..90)
    exitAngle: 4,         // Narrow return angle at stroke exit (deg, 0..90)
    peakPos: 34,          // Where along the stroke the broadest/thickest peak hits (15..85%)
    bristles: 1,          // Default: 1 singular sculpted vector stroke!
    texture: 8,
    intensity: 110,
    entryTaper: 12,
    exitTaper: 45,
    opacity: 98,
    color: '#0f172a',
    flick: 62,            // Expressive flick, asymmetric swoop & curvature splay (0..100%)
    wristTwist: 32,       // Additional wrist turn/roll angle (-90..+90 deg)
    tailWhip: 36,         // Sweeping flick tail overshoot on open paths (0..120 px)
    drySplit: 45,         // Staggered flying-white (feibai) bristle liftoff when bristles > 1
    seed: 1,              // Organic hand variation seed (re-flick for fresh variety)
    entryPhase: 'catch',  // Shodo Kihitsu: 'none' | 'catch' (45° landing heel) | 'pool' (ink pause) | 'leadin'
    releasePhase: 'harai',// Shodo Shuhitsu: 'harai' (sweeping fade) | 'tome' (grounded stop) | 'hane' (hooked flick)
    hookSize: 55,         // Expressive strength of Kihitsu catch & Hane/Tome release (0..100%)
    pencilTilt: 0,        // Pencil Side-Tilt angle (0° upright needle -> 75° broad shaded flank!)
    trailSplatter: 36,    // Flow-edge ink splatter along the Trailing / Outer side (start to finish, 0..100%)
    leadSplatter: 20,     // Flow-edge ink splatter along the Leading / Inner side (start to finish, 0..100%)
    splatterScale: 100,   // Droplet size & flow-edge drift scale (20..180%)
    inkFlow: 42,          // Dipped Quill / Loaded Brush Ink Flow Depletion (0% constant -> 100% wet start to dry finish!)
    flowThin: 72,         // Physical line-width thinning coupled to ink depletion (0..100%)
    segMode: 'continuous',// 'continuous' | 'per-segment' | 'active-seg'
    inlineTurn: 22,       // Inline segment turn / swoop bow (-60..+60 deg)
    segVar: 45,           // Per-segment organic size/twist/flick variety (0..100%)
    groupAsSingle: true,  // Wrap multi-bristle strokes as 1 unified selectable SVG group
  };

  let overlayG = null;
  let drawBoundSv = null;
  let liveStroke = null; // { pts: [[x,y,p]], lastT }

  function applyPreset(key) {
    const p = BRUSH_PRESETS[key];
    if (!p) return;
    state.preset = key;
    state.tip = p.tip;
    state.pressure = p.pressure;
    state.maxW = p.maxW;
    state.minPct = p.minPct;
    state.angleDeg = p.angleDeg;
    state.entryAngle = p.entryAngle != null ? p.entryAngle : 10;
    state.peakAngle = p.peakAngle != null ? p.peakAngle : 86;
    state.exitAngle = p.exitAngle != null ? p.exitAngle : 6;
    state.peakPos = p.peakPos != null ? p.peakPos : 38;
    state.bristles = p.bristles;
    state.texture = p.texture;
    state.intensity = p.intensity;
    state.entryTaper = p.entryTaper;
    state.exitTaper = p.exitTaper;
    state.opacity = p.opacity;
    state.color = p.color;
    state.pencilTilt = p.pencilTilt != null ? p.pencilTilt : 0;
    renderOverlay();
  }

  function flattenSub(sp, stepPx = 4) {
    const s = sp.s, n = s.length;
    if (n < 2) return [];
    const segs = sp.c ? n : n - 1;
    const out = [];
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % n];
      const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
      const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
      const len = Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(p1x - a.x, p1y - a.y) + Math.hypot(p2x - b.x, p2y - b.y);
      const steps = Math.max(4, Math.min(48, Math.ceil(len / stepPx)));
      for (let j = 0; j < steps; j++) {
        const t = j / steps, u = 1 - t;
        out.push([
          u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x,
          u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y,
          1,
        ]);
      }
    }
    if (!sp.c) out.push([s[n - 1].x, s[n - 1].y, 1]);
    return out;
  }

  function polyClosedD(pts) {
    if (pts.length < 3) return '';
    return 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + 'Z';
  }

  // Evaluate natural-media half-width at point i based on tip, pressure curve, dynamic wrist twist, curvature & flick
  function evalHalfWidth(progRaw, tangAng, closed, handPressure, cfg, curv) {
    const c = cfg || state;
    let prog = progRaw;
    if (c.direction === 'reverse') prog = 1 - progRaw;
    else if (c.direction === 'mirror') prog = 1 - Math.abs(progRaw * 2 - 1);

    const flickF = clamp((c.flick != null ? c.flick : 62) / 100, 0, 1);
    const twistRad = ((c.wristTwist != null ? c.wristTwist : 32) * Math.PI) / 180;

    // Physical Entry Attack -> Peak Broad -> Exit Return Angle Roll along the stroke!
    const pk = clamp((c.peakPos != null ? c.peakPos : 38) / 100, 0.12, 0.88);
    const eA = clamp(c.entryAngle != null ? c.entryAngle : 10, 0, 90);
    const pA = clamp(c.peakAngle != null ? c.peakAngle : 86, 5, 90);
    const xA = clamp(c.exitAngle != null ? c.exitAngle : 5, 0, 90);
    let relAttackDeg;
    if (prog <= pk) {
      const u = 0.5 - 0.5 * Math.cos((Math.PI * prog) / pk);
      relAttackDeg = eA + (pA - eA) * u;
    } else {
      const v = 0.5 - 0.5 * Math.cos((Math.PI * (prog - pk)) / (1 - pk));
      relAttackDeg = pA + (xA - pA) * v;
    }
    const relAttackRad = (relAttackDeg * Math.PI) / 180;
    const rollWidthF = Math.abs(Math.sin(relAttackRad));

    // Dynamic nib angle: in 'roll' mode, rotates relative to the path from narrow entry -> broad peak -> narrow return!
    const dynNibRad = (c.pressure === 'roll')
      ? (tangAng + relAttackRad + (curv || 0) * flickF * 0.45)
      : (((c.angleDeg || 35) * Math.PI) / 180 + twistRad * (prog - 0.35) + (curv || 0) * flickF * 1.35);

    const maxW = Math.max(1.2, c.maxW || 24);
    const minW = Math.max(0.12, maxW * ((c.minPct || 4) / 100));
    const inten = clamp((c.intensity || 100) / 100, 0.1, 2);

    // 1. Pressure & Angle-Roll Curve factor (0..1)
    let pf = 0.7;
    if (c.pressure === 'roll') {
      // Pure physical Attack -> Broaden -> Narrow Return angle change!
      pf = rollWidthF;
    } else if (c.pressure === 'bell') {
      const skewP = flickF > 0.05 ? Math.pow(clamp(prog, 0, 1), 0.72 + (1 - flickF) * 0.28) : prog;
      pf = Math.sin(skewP * Math.PI);
    } else if (c.pressure === 'tail') {
      pf = Math.pow(clamp(1 - prog, 0, 1), 0.68 + flickF * 0.28) * Math.min(1, prog * 9 + 0.48);
    } else if (c.pressure === 'entry') {
      pf = Math.pow(clamp(prog, 0, 1), 0.68) * Math.min(1, (1 - prog) * 8 + 0.42);
    } else if (c.pressure === 'pulse') {
      pf = 0.52 + 0.48 * Math.sin(prog * Math.PI * 7 + (c.seed || 1));
    } else if (c.pressure === 'angle') {
      pf = Math.abs(Math.sin(tangAng - dynNibRad));
    } else {
      pf = 0.85;
    }

    // 2. Tip Shape modulation (in 'roll' mode, rollWidthF already embodies the physical angle change!)
    if (c.pressure !== 'roll') {
      if (c.tip === 'oblique' || c.tip === 'split') {
        const angF = Math.abs(Math.sin(tangAng - dynNibRad));
        pf = c.pressure === 'angle' ? angF : (pf * 0.42 + angF * 0.58);
      } else if (c.tip === 'chisel') {
        const angF = Math.pow(Math.abs(Math.sin(tangAng - dynNibRad)), 0.65);
        pf = pf * 0.38 + angF * 0.62;
      } else if (c.tip === 'pointed') {
        const downF = 0.28 + 0.72 * Math.max(0, Math.sin(tangAng - dynNibRad + Math.PI / 2));
        pf = pf * 0.6 + downF * 0.4;
      }
    }

    // Curvature turn-swell: bristles press & fan slightly when whipping around a bend!
    const turnBoost = 1 + Math.min(0.45, Math.abs(curv || 0) * flickF * 2.4);
    // Dipped-quill physical width thinning: as ink depletes from start to finish, less ink wets the paper -> thinner line!
    const flowF = clamp((c.inkFlow != null ? c.inkFlow : 0) / 100, 0, 1);
    const thinF = clamp((c.flowThin != null ? c.flowThin : 72) / 100, 0, 1);
    const flowWidthMul = flowF > 0.02 ? Math.max(0.18, 1.08 - flowF * thinF * prog * 0.78) : 1;
    pf = clamp(pf * inten * turnBoost * (handPressure != null ? handPressure : 1), 0, 1.4);
    let w = (minW + (maxW - minW) * clamp(pf, 0, 1)) * flowWidthMul;

    // 3. Entry & Exit Tapers on open paths
    if (!closed && c.tip !== 'chisel') {
      const eT = clamp((c.entryTaper || 0) / 100, 0, 0.95);
      const xT = clamp((c.exitTaper || 0) / 100, 0, 0.95);
      let env = 1;
      if (eT > 0.01 && prog < eT) env = Math.min(env, 0.06 + 0.94 * Math.pow(prog / eT, 0.85));
      if (xT > 0.01 && (1 - prog) < xT) env = Math.min(env, 0.04 + 0.96 * Math.pow((1 - prog) / xT, 1.15));
      w *= env;
    }
    return { hw: w / 2, dynNibRad };
  }

  // Extend open strokes with a sweeping tangential flick-whip tail (real wrist liftoff momentum!)
  function addFlickTailPoints(rawPts, closed, cfg) {
    if (closed || rawPts.length < 3) return rawPts;
    const c = cfg || state;
    const whip = Math.max(0, Number(c.tailWhip != null ? c.tailWhip : 40));
    if (whip < 2) return rawPts;
    const pts = rawPts.map((p) => p.slice());
    const n = pts.length;
    const isRev = c.direction === 'reverse';
    const endA = isRev ? pts[0] : pts[n - 1];
    const endB = isRev ? pts[Math.min(n - 1, 2)] : pts[Math.max(0, n - 3)];
    const endC = isRev ? pts[Math.min(n - 1, 5)] : pts[Math.max(0, n - 6)];
    let ang = Math.atan2(endA[1] - endB[1], endA[0] - endB[0]);
    const prevAng = Math.atan2(endB[1] - endC[1], endB[0] - endC[0]);
    let dAng = ang - prevAng;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;
    const curveRate = clamp(dAng * 0.35, -0.18, 0.18) + (hash01(7, c.seed || 1) - 0.5) * 0.08;
    const steps = 8;
    const stepLen = whip / steps;
    let cx = endA[0], cy = endA[1];
    const extra = [];
    for (let k = 1; k <= steps; k++) {
      ang += curveRate * (0.6 + k / steps);
      cx += Math.cos(ang) * stepLen;
      cy += Math.sin(ang) * stepLen;
      const tailP = Math.max(0.06, (endA[2] || 1) * Math.pow(1 - k / (steps + 0.5), 1.35));
      extra.push([cx, cy, tailP]);
    }
    return isRev ? [...extra.reverse(), ...pts] : [...pts, ...extra];
  }

  // Shodo Three-Phase Calligraphy Shaping: Kihitsu (Entry), Sohitsu (Body), Shuhitsu (Tome / Hane / Harai Release)
  function applyShodoPhases(rawPts, closed, cfg) {
    if (closed || rawPts.length < 3) return rawPts;
    const c = cfg || state;
    const isRev = c.direction === 'reverse';
    let pts = (isRev ? rawPts.slice().reverse() : rawPts).map((p) => [p[0], p[1], p[2] != null ? p[2] : 0.75]);
    const n = pts.length;
    const hookF = clamp((c.hookSize != null ? c.hookSize : 55) / 100, 0, 1);
    const sz = Math.max(8, (c.engine === 'pf' ? c.pfSize : c.maxW) || 32);

    // 1. Kihitsu (Entry Phase)
    const entry = c.entryPhase || 'none';
    if (entry === 'catch' && hookF > 0.05) {
      // Classic 45° diagonal brush landing heel before the stroke pulls forward
      const a0 = pts[0], a1 = pts[Math.min(n - 1, 2)];
      const ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
      const catchAng = ang - Math.PI * 0.72;
      const catchLen = sz * 0.55 * hookF;
      const pStart = [a0[0] + Math.cos(catchAng) * catchLen, a0[1] + Math.sin(catchAng) * catchLen, 0.95];
      const pMid = [a0[0] + Math.cos(catchAng) * catchLen * 0.45, a0[1] + Math.sin(catchAng) * catchLen * 0.45, 1.12];
      pts[0][2] = 1.05;
      pts = [pStart, pMid, ...pts];
    } else if (entry === 'pool' && hookF > 0.05) {
      // Deliberate weighted ink-pool landing pause
      const span = Math.max(2, Math.floor(pts.length * 0.14));
      for (let i = 0; i < span; i++) pts[i][2] = Math.min(1.35, pts[i][2] * (1 + 0.36 * hookF * (1 - i / span)));
    } else if (entry === 'leadin') {
      const span = Math.max(2, Math.floor(pts.length * 0.18));
      for (let i = 0; i < span; i++) pts[i][2] *= (0.18 + 0.82 * (i / span));
    }

    // 2. Shuhitsu (Release Phase: Tome grounded stop | Hane hooked flick | Harai sweeping fade)
    const rel = c.releasePhase || 'harai';
    const m = pts.length;
    if (rel === 'tome') {
      // Grounded, anchored stop: firm pressure heel at the end, zero flying tail
      const span = Math.max(2, Math.floor(m * 0.12));
      for (let i = m - span; i < m; i++) pts[i][2] = Math.min(1.3, pts[i][2] * (1 + 0.25 * hookF));
      return pts;
    }
    if (rel === 'hane' && hookF > 0.05) {
      // Energetic upward/inward hooked flick (Hane)!
      const endA = pts[m - 1], endB = pts[Math.max(0, m - 3)];
      const ang = Math.atan2(endA[1] - endB[1], endA[0] - endB[0]);
      const hookAng = ang - Math.PI * 0.68; // crisp inward hook turn
      const hookLen = sz * (0.9 + hookF * 1.5);
      const steps = 7;
      let cx = endA[0], cy = endA[1];
      const extra = [];
      for (let k = 1; k <= steps; k++) {
        const f = k / steps;
        const stepAng = hookAng + f * 0.22;
        cx += Math.cos(stepAng) * (hookLen / steps);
        cy += Math.sin(stepAng) * (hookLen / steps);
        extra.push([cx, cy, Math.max(0.05, endA[2] * Math.pow(1 - f, 1.35))]);
      }
      return [...pts, ...extra];
    }
    // Harai: graceful sweeping tangential fade (uses tailWhip)
    return addFlickTailPoints(pts, closed, { ...c, direction: 'forward' });
  }

  // Generate 2-sided Flow-Edge SVG vector ink splatter (follows BOTH Trailing & Leading edges from start to finish!)
  function buildSplatterRibbons(pts, closed, cfg) {
    if (pts.length < 3) return [];
    const c = cfg || state;
    const trailPct = clamp(c.trailSplatter != null ? c.trailSplatter : 0, 0, 100);
    const leadPct = clamp(c.leadSplatter != null ? c.leadSplatter : 0, 0, 100);
    if (trailPct <= 1 && leadPct <= 1) return [];

    const scF = clamp((c.splatterScale != null ? c.splatterScale : 100) / 100, 0.2, 2.2);
    const flowF = clamp((c.inkFlow != null ? c.inkFlow : 0) / 100, 0, 1);
    const sz = Math.max(8, (c.engine === 'pf' ? c.pfSize : c.maxW) || 32);
    const baseOp = clamp((c.opacity != null ? c.opacity : 100) / 100, 0.12, 1);
    const seed = c.seed || 1;
    const n = pts.length;
    const droplets = [];

    const makeDropletD = (cx, cy, rx, ry, ang) => {
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const rotPt = (lx, ly) => [cx + lx * cs - ly * sn, cy + lx * sn + ly * cs];
      const pts8 = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const stretch = Math.cos(a) > 0 ? 1.28 : 0.82;
        pts8.push(rotPt(Math.cos(a) * rx * stretch, Math.sin(a) * ry));
      }
      return polyClosedD(pts8);
    };

    const scatterEdge = (pct, sideSign, seedSalt, maxCount, driftMul, sizeMul) => {
      if (pct <= 1) return;
      const count = Math.max(2, Math.round((pct / 100) * maxCount));
      for (let i = 0; i < count; i++) {
        const hPos = hash01(i * 4 + 1, seed * 29 + seedSalt);
        const hDrift = hash01(i * 4 + 2, seed * 29 + seedSalt + 7);
        const hSize = hash01(i * 4 + 3, seed * 29 + seedSalt + 13);
        const hAng = hash01(i * 4 + 4, seed * 29 + seedSalt + 19);
        // Distribute organically along the entire flow edge from start (0.04) to finish (0.98)
        const prog = clamp((i + 0.15 + hPos * 0.7) / count, 0.03, 0.99);
        const idx = Math.min(n - 1, Math.max(0, Math.round(prog * (n - 1))));
        const pPrev = pts[Math.max(0, idx - 1)], pNext = pts[Math.min(n - 1, idx + 1)];
        const tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1];
        const tl = Math.hypot(tx, ty) || 1;
        const ux = tx / tl, uy = ty / tl;
        const nx = -uy * sideSign, ny = ux * sideSign;
        const flowAng = Math.atan2(uy, ux) + (hAng - 0.5) * 0.45;
        // Ink flow depletion: freshly dipped start has slightly fuller droplets, running drier toward finish
        const inkLoad = 1 - flowF * prog * 0.45;
        const edgeOffset = sz * (0.42 + hDrift * driftMul) * scF;
        const alongJitter = (hPos - 0.5) * sz * 0.35;
        const dx = pts[idx][0] + nx * edgeOffset + ux * alongJitter;
        const dy = pts[idx][1] + ny * edgeOffset + uy * alongJitter;
        const rBase = Math.max(0.75, sz * (0.028 + hSize * 0.072) * sizeMul * inkLoad * scF);
        const rx = rBase * (1.2 + hDrift * 0.85);
        const ry = rBase * (0.72 + hSize * 0.32);
        const d = makeDropletD(dx, dy, rx, ry, flowAng);
        if (d) droplets.push(d);
      }
    };

    // Side 1: Trailing / Outer Flow Edge (+normal side, slightly wider energetic drift from start to end)
    scatterEdge(trailPct, 1, 5, 18, 1.35, 1.0);
    // Side 2: Leading / Inner Flow Edge (-normal side, tighter subtle edge-hugging spray from start to end)
    scatterEdge(leadPct, -1, 41, 14, 0.78, 0.78);

    if (!droplets.length) return [];
    return [{ d: droplets.join(' '), op: clamp(baseOp * (1 - flowF * 0.25), 0.14, 1) }];
  }

  // Build organic natural-media vector ribbon(s) for a sampled point list [[x, y, handP], ...]
  function buildRibbonsFromPoints(rawPts, closed, cfg) {
    const c = cfg || state;
    const flowF = clamp((c.inkFlow != null ? c.inkFlow : 0) / 100, 0, 1);

    if (c.engine === 'pf' && window.PerfectFreehand && rawPts.length >= 2) {
      const ptsPF = applyShodoPhases(rawPts, closed, c);
      const thinF = clamp((c.flowThin != null ? c.flowThin : 72) / 100, 0, 1);
      // Apply Dipped-Quill Ink Flow Depletion to pressure & physical line thickness along the stroke!
      if (flowF > 0.03 && ptsPF.length > 2) {
        for (let i = 0; i < ptsPF.length; i++) {
          const prog = i / (ptsPF.length - 1);
          const loadMul = Math.max(0.08, 1.12 - flowF * thinF * prog * 0.82);
          ptsPF[i][2] = clamp((ptsPF[i][2] != null ? ptsPF[i][2] : 0.75) * loadMul, 0.05, 1.35);
        }
      }
      const isTome = c.releasePhase === 'tome';
      const isCatch = c.entryPhase === 'catch' || c.entryPhase === 'pool';
      const baseOp = clamp((c.opacity != null ? c.opacity : 100) / 100, 0.08, 1);
      const splat = buildSplatterRibbons(ptsPF, closed, c);

      // Always render ONE singular, seamless, unbroken Perfect-Freehand outline (zero band overlap seams!)
      const outline = window.PerfectFreehand.getStroke(ptsPF, {
        size: Math.max(2, c.pfSize != null ? c.pfSize : 36),
        thinning: c.pfThinning != null ? c.pfThinning : 0.72,
        smoothing: c.pfSmoothing != null ? c.pfSmoothing : 0.65,
        streamline: c.pfStreamline != null ? c.pfStreamline : 0.60,
        simulatePressure: c.pfSimPressure !== false && c.entryPhase === 'none' && c.releasePhase === 'harai' && flowF <= 0.03,
        start: { cap: isCatch || (c.pfStartTaper || 0) <= 0, taper: (closed || isCatch) ? 0 : (c.pfStartTaper || 0) },
        end: { cap: isTome || (c.pfEndTaper || 0) <= 0, taper: (closed || isTome) ? 0 : (c.pfEndTaper || 0) },
        last: true,
      });
      const d = window.PerfectFreehand.getSvgPathFromStroke(outline, true);
      if (d) {
        const combinedD = splat.length ? (d + ' ' + splat[0].d) : d;
        let flowGrad = null;
        if (!closed && flowF > 0.04 && ptsPF.length >= 2) {
          const p0 = ptsPF[0], p1 = ptsPF[ptsPF.length - 1];
          const angDeg = Math.round((Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180) / Math.PI);
          flowGrad = {
            t: 'l',
            a: angDeg,
            c1: c.color || '#0f172a',
            c2: c.color || '#0f172a',
            o1: r2(baseOp),
            o2: r2(clamp(baseOp * (1 - flowF * 0.72), 0.14, 1)),
            id: 'fg' + Math.random().toString(36).slice(2, 9),
          };
        }
        return [{ d: combinedD, op: flowGrad ? 1 : baseOp, grad: flowGrad }];
      }
      return [];
    }
    if (c.engine === 'byob' && rawPts.length >= 2) {
      // Start Shape A -> End Shape B continuous morphing along ANY single stroke or hand-drawn path!
      const N = 36;
      const sampleUnit = (kind, customItem) => {
        const fromPoly = (verts) => {
          const m = verts.length, cum = [0];
          for (let i = 0; i < m; i++) {
            const a = verts[i], b = verts[(i + 1) % m];
            cum.push(cum[cum.length - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
          }
          const total = cum[m] || 1, res = [];
          for (let k = 0; k < N; k++) {
            const td = (k / N) * total;
            let sg = 0; while (sg < m - 1 && cum[sg + 1] < td) sg++;
            const f = (td - cum[sg]) / ((cum[sg + 1] - cum[sg]) || 1);
            const a = verts[sg], b = verts[(sg + 1) % m];
            res.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
          }
          return res;
        };
        if (kind === 'captured' && customItem && customItem.sub && customItem.sub[0]) {
          const raw = flattenSub(customItem.sub[0], 6).map(([x, y]) => [x, y]);
          if (raw.length >= 3) {
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            raw.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
            const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, sc = Math.max(maxX - minX, maxY - minY, 1) / 2;
            return fromPoly(raw.map(([x, y]) => [(x - cx) / sc, (y - cy) / sc]));
          }
        }
        if (kind === 'triangle') return fromPoly(Array.from({ length: 3 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 3; return [Math.cos(a), Math.sin(a)]; }));
        if (kind === 'square') return fromPoly([[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]]);
        if (kind === 'diamond') return fromPoly([[0, -1], [0.72, 0], [0, 1], [-0.72, 0]]);
        if (kind === 'hexagon') return fromPoly(Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [Math.cos(a), Math.sin(a)]; }));
        if (kind === 'star5') return fromPoly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 === 0 ? 1 : 0.42; return [Math.cos(a) * r, Math.sin(a) * r]; }));
        if (kind === 'teardrop') return Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2; return [0.72 * Math.sin(t) * Math.sin(t / 2), -Math.cos(t)]; });
        return Array.from({ length: N }, (_, i) => { const a = -Math.PI / 2 + (i / N) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
      };

      const ptsSrc = c.direction === 'reverse' ? rawPts.slice().reverse() : rawPts;
      const ringA = sampleUnit(c.byobStartKind || 'hexagon', c.byobItem);
      const ringB = sampleUnit(c.byobEndKind || 'star5', c.byobEndItem);
      const spacing = Math.max(5, Number(c.byobSpacing) || 26);
      const rA = Math.max(3, Number(c.byobStartR != null ? c.byobStartR : 36));
      const rB = Math.max(2, Number(c.byobEndR != null ? c.byobEndR : 12));
      const twistRad = ((Number(c.byobTwist) || 0) * Math.PI) / 180;
      const baseOp = clamp((c.opacity != null ? c.opacity : 100) / 100, 0.08, 1);
      const hexRgb = (h) => [parseInt((h || '#077568').slice(1, 3), 16) || 0, parseInt((h || '#077568').slice(3, 5), 16) || 0, parseInt((h || '#077568').slice(5, 7), 16) || 0];
      const cA = hexRgb(c.byobColA || '#077568'), cB = hexRgb(c.byobColB || '#7c3aed');
      const lerpCol = (t) => '#' + [0, 1, 2].map((i) => Math.round(cA[i] + (cB[i] - cA[i]) * t).toString(16).padStart(2, '0')).join('');

      const out = [];
      let acc = spacing;
      for (let i = 0; i < ptsSrc.length; i++) {
        if (i > 0) acc += Math.hypot(ptsSrc[i][0] - ptsSrc[i - 1][0], ptsSrc[i][1] - ptsSrc[i - 1][1]);
        if (acc < spacing && i !== ptsSrc.length - 1) continue;
        acc = 0;
        const prog = i / Math.max(1, ptsSrc.length - 1);
        const prev = ptsSrc[Math.max(0, i - 1)], nxt = ptsSrc[Math.min(ptsSrc.length - 1, i + 1)];
        const tanAng = Math.atan2(nxt[1] - prev[1], nxt[0] - prev[0]);
        const rot = tanAng + prog * twistRad;
        const cs = Math.cos(rot), sn = Math.sin(rot);
        const rad = (rA + (rB - rA) * prog) * (ptsSrc[i][2] != null ? clamp(ptsSrc[i][2], 0.45, 1.35) : 1);
        const poly = [];
        for (let k = 0; k < N; k++) {
          const mx = (ringA[k][0] + (ringB[k][0] - ringA[k][0]) * prog) * rad;
          const my = (ringA[k][1] + (ringB[k][1] - ringA[k][1]) * prog) * rad;
          poly.push([ptsSrc[i][0] + mx * cs - my * sn, ptsSrc[i][1] + mx * sn + my * cs]);
        }
        const d = polyClosedD(poly);
        const op = clamp(baseOp * (1 - flowF * prog * 0.58), 0.16, 1);
        if (d) out.push({ d, op, col: lerpCol(prog), hollow: !!c.byobHollow });
      }
      return out;
    }
    const pts = applyShodoPhases(rawPts, closed, c);
    const n = pts.length;
    if (n < 2) return [];
    const tiltF = clamp((c.pencilTilt || 0) / 75, 0, 1);
    const isChisel = c.tip === 'chisel' || c.tip === 'oblique';
    const tex = clamp((c.texture || 0) / 100, 0, 1);
    const flickF = clamp((c.flick != null ? c.flick : 65) / 100, 0, 1);
    const drySplitF = clamp((c.drySplit != null ? c.drySplit : 50) / 100, 0, 1);
    const seed = c.seed || 1;
    const numBristles = c.tip === 'split' ? 2 : Math.max(1, Math.min(10, Math.round(c.bristles || 1)));
    const isWash = c.preset === 'watercolor';
    const baseOp = clamp((c.opacity != null ? c.opacity : 100) / 100, 0.08, 1);

    // Precompute tangents, normals & signed turning curvature at every point
    const meta = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const nxt = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      const tx = nxt[0] - prev[0], ty = nxt[1] - prev[1];
      const tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl, uy = ty / tl;
      meta.push({ ux, uy, nx: -uy, ny: ux, ang: Math.atan2(uy, ux), curv: 0 });
    }
    for (let i = 0; i < n; i++) {
      const a0 = meta[closed ? (i - 1 + n) % n : Math.max(0, i - 1)].ang;
      const a1 = meta[closed ? (i + 1) % n : Math.min(n - 1, i + 1)].ang;
      let da = a1 - a0;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      meta[i].curv = clamp(da, -1.2, 1.2);
    }

    const makeStrand = (latFrac, wScale, strandIdx, opMul) => {
      const ribbons = [];
      let left = [], right = [];
      // Staggered flying-white (feibai) bristle liftoff: outer bristles end earlier at organic unequal lengths!
      const strandStop = (!closed && numBristles > 1 && drySplitF > 0.05 && Math.abs(latFrac) > 0.12)
        ? clamp(1 - drySplitF * Math.abs(latFrac) * (0.18 + hash01(strandIdx + 3, seed * 13) * 0.36), 0.35, 1)
        : 1.02;

      const flushSeg = () => {
        if (left.length >= 2) {
          const d = polyClosedD([...left, ...right.reverse()]);
          if (d) ribbons.push({ d, op: clamp(baseOp * opMul, 0.08, 1) });
        }
        left = []; right = [];
      };

      for (let i = 0; i < n; i++) {
        const prog = i / Math.max(1, n - 1);
        const effProg = c.direction === 'reverse' ? (1 - prog) : prog;
        if (effProg > strandStop) { flushSeg(); continue; }

        const m = meta[i];
        const hp = pts[i][2] != null ? pts[i][2] : 1;

        // Dry-brush / flying-white skip-gaps on outer bristles & tail!
        if (!closed && (tex > 0.25 || drySplitF > 0.35) && numBristles > 1 && i > 2 && i < n - 2) {
          const outerBias = Math.abs(latFrac) * 0.6 + effProg * 0.55;
          const breakChance = Math.max(tex - 0.2, drySplitF * 0.65) * outerBias * 0.42;
          if (hash01(Math.floor(i / 2), strandIdx * 17 + seed * 7) < breakChance) {
            flushSeg();
            continue;
          }
        }

        const ev = evalHalfWidth(prog, m.ang, closed, hp, c, m.curv);
        const grainJitter = tex > 0.02 ? (1 + (hash01(i, strandIdx * 31 + seed * 11) - 0.5) * tex * 0.78) : 1;
        // Organic wrist drift (subtle non-mechanical wave so strokes feel alive, not CAD-perfect!)
        const drift = flickF * (Math.sin(prog * Math.PI * 3.5 + seed * 2.1 + strandIdx) * 0.18 + (hash01(Math.floor(i / 3), seed + strandIdx) - 0.5) * 0.16);
        const hw = Math.max(0.2, ev.hw * wScale * grainJitter);
        // Centrifugal bristle splay when turning around curves + asymmetric belly shift!
        const turnSplay = 1 + Math.abs(m.curv) * flickF * 1.9;
        const turnShift = m.curv * ev.hw * flickF * 0.85;
        const latOff = (latFrac * ev.hw * (c.tip === 'fan' ? 1.32 : 1.02) * turnSplay) + turnShift + ev.hw * drift;

        let ox, oy;
        if (isChisel) {
          const sx = Math.cos(ev.dynNibRad) * hw, sy = Math.sin(ev.dynNibRad) * hw;
          const sign = (sx * m.nx + sy * m.ny) >= 0 ? 1 : -1;
          ox = sx * sign; oy = sy * sign;
        } else {
          ox = m.nx * hw; oy = m.ny * hw;
        }
        const cx = pts[i][0] + m.nx * latOff;
        const cy = pts[i][1] + m.ny * latOff;
        // Side-Tilt Pencil asymmetry: crisp leading edge (left) + broad grainy graphite flank (right)!
        const leadMul = tiltF > 0.05 ? (1 - tiltF * 0.72) : 1;
        const shadeMul = tiltF > 0.05 ? (1 + tiltF * 1.45 * (0.75 + hash01(i, strandIdx * 19 + seed) * 0.5)) : 1;
        left.push([cx + ox * leadMul, cy + oy * leadMul]);
        right.push([cx - ox * shadeMul, cy - oy * shadeMul]);
      }

      if (closed && left.length >= 3 && ribbons.length === 0) {
        const d = polyClosedD(left) + ' ' + polyClosedD(right.reverse());
        ribbons.push({ d, op: clamp(baseOp * opMul, 0.08, 1) });
      } else {
        flushSeg();
      }
      return ribbons;
    };

    const all = [];
    if (isWash) {
      // Watercolor: 3 concentric feathered translucent layers (wide soft wash -> mid pigment -> inner core)
      all.push(...makeStrand(0, 1.32, 0, 0.45));
      all.push(...makeStrand(0, 1.0, 1, 0.75));
      all.push(...makeStrand(0, 0.62, 2, 1.0));
      return all;
    }
    if (c.tip === 'split') {
      all.push(...makeStrand(-0.56, 0.36, 0, 1.0));
      all.push(...makeStrand(0.56, 0.36, 1, 1.0));
      return all;
    }
    const splatOut = buildSplatterRibbons(pts, closed, c);
    if (numBristles === 1) {
      const base = makeStrand(0, 1.0, 0, 1.0);
      if (base.length === 1 && splatOut.length) {
        return [{ d: base[0].d + ' ' + splatOut[0].d, op: base[0].op }];
      }
      return [...base, ...splatOut];
    }
    // Multi-bristle natural media (Sumi-e, Dry Bristle Oil, Fanned Splay, Charcoal, Chalk)
    for (let b = 0; b < numBristles; b++) {
      const f = numBristles === 1 ? 0 : (b / (numBristles - 1)) * 2 - 1; // -1..+1
      const wSc = (c.tip === 'fan' ? 0.24 : 0.42) * (1 - Math.abs(f) * 0.28);
      const opM = 1 - Math.abs(f) * 0.22;
      all.push(...makeStrand(f * 0.78, wSc, b, opM));
    }
    if (splatOut.length) all.push(...splatOut);
    return all;
  }

  // Convert ribbon list into 1 unified editable SVG path or SVG group item
  function ribbonsToVectorItem(ribbons, label) {
    if (!ribbons.length) return null;
    const presetName = (BRUSH_PRESETS[state.preset] && BRUSH_PRESETS[state.preset].name) || 'Hand Stroke';
    const allD = ribbons.map((r) => r.d).join(' ');
    const rec = window.GeoRecipe
      ? window.GeoRecipe.makeRecipe('hand-stroke', `${presetName} (tip=${state.tip}, pressure=${state.pressure}, maxW=${state.maxW}, bristles=${state.bristles}, tex=${state.texture}%)`, { ...state }, allD)
      : null;

    // Single opacity & single strand → 1 crisp vector path (with optional seamless ink-flow gradient)!
    if (ribbons.length === 1 || (!state.groupAsSingle && state.preset !== 'watercolor')) {
      const sub = window.ABD_vector.parseD(allD);
      if (!sub.length) return null;
      return {
        t: 'path',
        sub,
        fill: state.color,
        grad: ribbons[0].grad || undefined,
        stroke: 'none',
        sw: 0,
        op: (!ribbons[0].grad && ribbons[0].op < 0.99) ? r2(ribbons[0].op) : undefined,
        fr: 'evenodd',
        name: label || `${presetName} Stroke`,
        recipe: rec || undefined,
        rid: rec ? rec.rid : undefined,
        aid: rec ? rec.aid : undefined,
      };
    }

    const kids = [];
    ribbons.forEach((rb, i) => {
      const sub = window.ABD_vector.parseD(rb.d);
      if (!sub.length) return;
      kids.push({
        t: 'path',
        sub,
        fill: rb.hollow ? 'none' : (rb.col || state.color),
        stroke: rb.hollow ? (rb.col || state.color) : 'none',
        sw: rb.hollow ? 0.1 : 0,
        op: rb.op < 0.99 ? r2(rb.op) : undefined,
        fr: 'evenodd',
        name: `${presetName} Step ${i + 1}`,
      });
    });
    if (!kids.length) return null;
    return {
      t: 'g',
      kids,
      name: label || `${presetName} (${kids.length} bristles)`,
      recipe: rec || undefined,
      rid: rec ? rec.rid : undefined,
      aid: rec ? rec.aid : undefined,
    };
  }

  function getSelectedPaths(W) {
    if (!W || !W.sel || !W.sel.size) return [];
    const out = [];
    const walk = (it) => {
      if (!it || it.hide) return;
      if (it.t === 'path') out.push(it);
      else if (it.t === 'g' && it.kids) it.kids.forEach(walk);
    };
    [...W.sel].forEach(walk);
    return out;
  }

  // Sample a single cubic Bézier segment (a -> b) with optional expressive Inline Turn bow & organic variety
  function flattenSegment(a, b, stepPx, inlineTurnDeg, segSeed, segVarF) {
    const p1x = Number.isFinite(a.ox) ? a.ox : a.x, p1y = Number.isFinite(a.oy) ? a.oy : a.y;
    const p2x = Number.isFinite(b.ix) ? b.ix : b.x, p2y = Number.isFinite(b.iy) ? b.iy : b.y;
    const chord = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const len = chord + Math.hypot(p1x - a.x, p1y - a.y) + Math.hypot(p2x - b.x, p2y - b.y);
    const steps = Math.max(8, Math.min(48, Math.ceil(len / stepPx)));
    const nx = -(b.y - a.y) / chord, ny = (b.x - a.x) / chord;
    const varSign = (hash01(5, segSeed) - 0.5) * 2 * segVarF;
    const turnRad = ((inlineTurnDeg || 0) * Math.PI) / 180;
    const bowAmt = chord * Math.sin(turnRad) * (0.24 + varSign * 0.12);
    const skewPow = 0.78 + hash01(11, segSeed) * 0.35 * segVarF;
    const out = [];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, u = 1 - t;
      let x = u * u * u * a.x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * b.x;
      let y = u * u * u * a.y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * b.y;
      if (Math.abs(bowAmt) > 0.2) {
        const bow = Math.sin(Math.pow(t, skewPow) * Math.PI) * bowAmt;
        x += nx * bow;
        y += ny * bow;
      }
      out.push([x, y, 1]);
    }
    return out;
  }

  // Build ribbons for a full path item, honoring Continuous, Per-Segment Inline Turn, or Active Segment Only
  function buildRibbonsForPath(orig, stepPx, cfg) {
    const c = cfg || state;
    const allRibbons = [];
    const mode = c.segMode || 'continuous';
    const segVarF = clamp((c.segVar != null ? c.segVar : 45) / 100, 0, 1);
    const activeSegIdx = (window.GeoMathInspector && window.GeoMathInspector.state && window.GeoMathInspector.state.segIndex != null)
      ? window.GeoMathInspector.state.segIndex : 0;

    if (mode === 'per-segment' || mode === 'active-seg') {
      let globalSeg = 0;
      (orig.sub || []).forEach((sp) => {
        const s = sp.s || [], n = s.length;
        if (n < 2) return;
        const segs = sp.c ? n : n - 1;
        for (let i = 0; i < segs; i++) {
          const idx = globalSeg++;
          if (mode === 'active-seg' && idx !== activeSegIdx) continue;
          const segSeed = (c.seed || 1) + idx * 17;
          const pts = flattenSegment(s[i], s[(i + 1) % n], stepPx, c.inlineTurn, segSeed, segVarF);
          const segCfg = {
            ...c,
            seed: segSeed,
            maxW: Math.max(2, (c.maxW || 24) * (1 + (hash01(3, segSeed) - 0.5) * 0.32 * segVarF)),
            wristTwist: (c.wristTwist || 0) + (hash01(9, segSeed) - 0.5) * 34 * segVarF,
            tailWhip: Math.max(0, (c.tailWhip || 0) * (0.75 + hash01(13, segSeed) * 0.5 * segVarF)),
          };
          allRibbons.push(...buildRibbonsFromPoints(pts, false, segCfg));
        }
      });
      return allRibbons;
    }

    (orig.sub || []).forEach((sp) => {
      const pts = flattenSub(sp, stepPx);
      allRibbons.push(...buildRibbonsFromPoints(pts, !!sp.c, c));
    });
    return allRibbons;
  }

  // Apply active natural-media brush to every selected path (single line or group of lines)
  function commitBrush(replaceOriginal) {
    const W = getW();
    if (!W) return;
    let targets = getSelectedPaths(W);
    if (!targets.length) {
      const last = (W.doc.items || []).slice().reverse().find((it) => it.t === 'path' && !it.hide);
      if (last) targets = [last];
    }
    if (!targets.length) return toast('Select a line, arc, or shape first — or click 🖌 Draw Hand Stroke to paint live!');

    W.api.push();
    const created = [];
    targets.forEach((orig) => {
      const allRibbons = buildRibbonsForPath(orig, 4, state);
      const modeTag = state.segMode === 'per-segment' ? ' [Per-Seg Turn]' : state.segMode === 'active-seg' ? ' [Active Seg]' : '';
      const it = ribbonsToVectorItem(allRibbons, `${BRUSH_PRESETS[state.preset]?.name || 'Art Stroke'}${modeTag} · ${orig.name || 'Line'}`);
      if (it) created.push(it);
    });

    if (!created.length) return toast('Could not generate brush stroke for selection.');
    if (replaceOriginal) {
      const origSet = new Set([...W.sel]);
      W.doc.items = W.doc.items.filter((it) => !origSet.has(it));
    }
    W.doc.items.push(...created);
    W.api.pick(created);
    renderOverlay();
    toast(`Applied ${BRUSH_PRESETS[state.preset]?.name || 'Art Brush'} to ${created.length} editable SVG vector object(s)!`);
  }

  // ------------------------------------------------------------------ Live Freehand Natural-Media Drawing on Canvas
  function bindCanvasDraw() {
    const W = getW();
    if (!W || !W.sv || drawBoundSv === W.sv) return;
    drawBoundSv = W.sv;
    const sv = W.sv;

    const clientToArt = (e) => {
      const pt = sv.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const ctm = sv.getScreenCTM();
      if (!ctm) return [800, 800];
      const p = pt.matrixTransform(ctm.inverse());
      return [p.x, p.y];
    };

    sv.addEventListener('pointerdown', (e) => {
      if (!state.drawMode || e.button !== 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const [x, y] = clientToArt(e);
      const p0 = (e.pressure && e.pressure > 0 && e.pressure < 1) ? (0.4 + e.pressure * 0.9) : 1.0;
      liveStroke = { pts: [[x, y, p0]], lastT: performance.now(), pid: e.pointerId };
      try { sv.setPointerCapture(e.pointerId); } catch (_) {}
      renderOverlay();
    }, true);

    sv.addEventListener('pointermove', (e) => {
      if (!state.drawMode || !liveStroke) return;
      e.stopImmediatePropagation();
      const [x, y] = clientToArt(e);
      const last = liveStroke.pts[liveStroke.pts.length - 1];
      const dist = Math.hypot(x - last[0], y - last[1]);
      if (dist < 4) return;
      const now = performance.now();
      const dt = Math.max(4, now - liveStroke.lastT);
      const speed = dist / dt; // px per ms — slow = thicker pressure, fast flick = tapered!
      const speedP = clamp(1.18 - speed * 0.22, 0.35, 1.25);
      const rawP = (e.pressure && e.pressure > 0 && e.pressure < 1) ? (0.35 + e.pressure * 0.95) : speedP;
      const smoothP = last[2] * 0.65 + rawP * 0.35;
      liveStroke.pts.push([x, y, smoothP]);
      liveStroke.lastT = now;
      renderOverlay();
    }, true);

    const finishStroke = (e) => {
      if (!liveStroke) return;
      if (e) e.stopImmediatePropagation();
      const pts = liveStroke.pts;
      liveStroke = null;
      if (pts.length >= 2) {
        const W2 = getW();
        if (W2) {
          const ribbons = buildRibbonsFromPoints(pts, false, state);
          const it = ribbonsToVectorItem(ribbons, `${BRUSH_PRESETS[state.preset]?.name || 'Hand Stroke'} (Live)`);
          if (it) {
            W2.api.push();
            W2.doc.items.push(it);
            W2.api.pick([it]);
            if (window.GeoSymmetry && window.GeoSymmetry.isActive && window.GeoSymmetry.isActive() && !window.GeoSymmetry.state.autoMirror) {
              window.GeoSymmetry.mirrorItems([it]);
            } else {
              toast(`Painted live ${BRUSH_PRESETS[state.preset]?.name} vector stroke — editable as SVG!`);
            }
          }
        }
      }
      renderOverlay();
    };
    sv.addEventListener('pointerup', finishStroke, true);
    sv.addEventListener('pointercancel', finishStroke, true);
  }

  function ensureOverlay() {
    const W = getW();
    if (!W || !W.sv) return null;
    if (overlayG && overlayG.ownerDocument === document && W.sv.contains(overlayG)) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-brush-overlay';
    overlayG.setAttribute('pointer-events', 'none');
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  function renderOverlay() {
    const g = ensureOverlay();
    if (!g) return;
    g.innerHTML = '';
    const W = getW();
    if (!W) return;
    let html = '';

    // 1. Live freehand stroke preview while drawing (with Live Kaleidoscope Symmetry preview when Symmetry is ON!)
    if (liveStroke && liveStroke.pts.length >= 2) {
      const ribbons = buildRibbonsFromPoints(liveStroke.pts, false, state);
      let basePaths = '';
      ribbons.forEach((rb) => {
        const col = rb.col || state.color;
        basePaths += `<path d="${rb.d}" fill="${rb.hollow ? 'none' : col}" stroke="${rb.hollow ? col : 'none'}" stroke-width="${rb.hollow ? 0.9 : 0}" vector-effect="non-scaling-stroke" fill-opacity="${r2(rb.op)}" fill-rule="evenodd"/>`;
      });
      html += basePaths;
      if (window.GeoSymmetry && window.GeoSymmetry.isActive && window.GeoSymmetry.isActive()) {
        const sym = window.GeoSymmetry.state;
        const { cx, cy, mode } = sym;
        if (mode === 'h') html += `<g transform="translate(${r2(cx * 2)},0) scale(-1,1)" opacity="0.78">${basePaths}</g>`;
        else if (mode === 'v') html += `<g transform="translate(0,${r2(cy * 2)}) scale(1,-1)" opacity="0.78">${basePaths}</g>`;
        else if (mode === 'quad') {
          html += `<g transform="translate(${r2(cx * 2)},0) scale(-1,1)" opacity="0.78">${basePaths}</g>`
            + `<g transform="translate(0,${r2(cy * 2)}) scale(1,-1)" opacity="0.78">${basePaths}</g>`
            + `<g transform="translate(${r2(cx * 2)},${r2(cy * 2)}) scale(-1,-1)" opacity="0.78">${basePaths}</g>`;
        } else {
          const folds = mode === 'k12' ? 12 : mode === 'k8' ? 8 : 6;
          for (let k = 1; k < folds; k++) {
            const deg = r2((k * 360) / folds);
            html += `<g transform="rotate(${deg} ${r2(cx)} ${r2(cy)})" opacity="0.78">${basePaths}</g>`;
          }
        }
      }
    }

    // 2. Live preview over selected path(s) when preview mode is active
    if (state.active && !liveStroke) {
      const targets = getSelectedPaths(W);
      targets.forEach((it) => {
        const ribbons = buildRibbonsForPath(it, 6, state);
        ribbons.forEach((rb) => {
          const col = rb.col || state.color;
          html += `<path d="${rb.d}" fill="${rb.hollow ? 'none' : col}" fill-opacity="${r2(rb.op * 0.72)}" fill-rule="evenodd" stroke="${rb.hollow ? col : '#0d9488'}" stroke-width="${rb.hollow ? 1 : 0.6}" vector-effect="non-scaling-stroke" stroke-dasharray="${rb.hollow ? '' : '4 3'}"/>`;
        });
      });
    }
    g.innerHTML = html;
  }

  function setDrawMode(on) {
    state.drawMode = on == null ? !state.drawMode : !!on;
    bindCanvasDraw();
    const W = getW();
    if (W && W.sv) W.sv.style.cursor = state.drawMode ? 'crosshair' : '';
    renderOverlay();
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(state.drawMode
      ? `🖌 Live Hand Brush ON (${BRUSH_PRESETS[state.preset]?.name}) — draw directly on canvas! Slow = swell, fast = taper.`
      : 'Live Hand Brush OFF — back to normal canvas selection.');
  }

  function setActive(on) {
    state.active = on == null ? !state.active : !!on;
    bindCanvasDraw();
    renderOverlay();
    if (state.active && window.GeoCraft && window.GeoCraft.openLabTab) {
      window.GeoCraft.openLabTab('strokes');
    }
  }

  // Expressive swooping calligraphic flourish preview (real land-push-turn-whip-flick motion!)
  function makeStrokePreviewSvg(cfg, w = 260, h = 48) {
    const pts = [];
    const steps = 40;
    const x0 = 16, y0 = h * 0.70;
    const x1 = w * 0.30, y1 = h * 0.14;
    const x2 = w * 0.62, y2 = h * 0.88;
    const x3 = w - 30, y3 = h * 0.24;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, mt = 1 - t;
      const x = mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3;
      const y = mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3;
      pts.push([x, y, 1]);
    }
    const scalePreview = Math.min(1, (h * 0.50) / Math.max(8, (cfg.engine === 'pf' ? cfg.pfSize : cfg.maxW) || 24));
    const pCfg = {
      ...state,
      ...cfg,
      maxW: Math.max(3, (cfg.maxW || 24) * scalePreview),
      pfSize: Math.max(4, (cfg.pfSize != null ? cfg.pfSize : state.pfSize) * scalePreview),
      byobStartR: Math.max(4, (cfg.byobStartR != null ? cfg.byobStartR : state.byobStartR) * scalePreview * 0.65),
      byobEndR: Math.max(2, (cfg.byobEndR != null ? cfg.byobEndR : state.byobEndR) * scalePreview * 0.65),
      byobSpacing: Math.max(8, (cfg.byobSpacing != null ? cfg.byobSpacing : state.byobSpacing) * 0.75),
      pfStartTaper: Math.min(48, (cfg.pfStartTaper != null ? cfg.pfStartTaper : state.pfStartTaper) * 0.45),
      pfEndTaper: Math.min(64, (cfg.pfEndTaper != null ? cfg.pfEndTaper : state.pfEndTaper) * 0.45),
      tailWhip: Math.min(20, (cfg.tailWhip != null ? cfg.tailWhip : state.tailWhip) * 0.35),
    };
    const ribbons = buildRibbonsFromPoints(pts, false, pCfg);
    let defs = '';
    const pathsHtml = ribbons.map((rb) => {
      const col = rb.col || cfg.color || '#0f172a';
      let fillAttr = rb.hollow ? 'none' : col;
      if (rb.grad && !rb.hollow) {
        const g = rb.grad;
        defs += `<linearGradient id="${g.id}" gradientTransform="rotate(${g.a || 0} .5 .5)"><stop offset="0" stop-color="${g.c1}" stop-opacity="${g.o1}"/><stop offset="1" stop-color="${g.c2}" stop-opacity="${g.o2}"/></linearGradient>`;
        fillAttr = `url(#${g.id})`;
      }
      return `<path d="${rb.d}" fill="${fillAttr}" stroke="${rb.hollow ? col : 'none'}" stroke-width="${rb.hollow ? 0.9 : 0}" fill-opacity="${rb.grad ? 1 : r2(rb.op)}" fill-rule="evenodd"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:${h}px;display:block;background:#f8fafc;border-radius:5px;border:1px solid #cbd5e1">`
      + (defs ? `<defs>${defs}</defs>` : '') + pathsHtml + `</svg>`;
  }

  const CUSTOM_BRUSH_KEY = 'geocraft_custom_brushes_v1';
  function loadSavedBrushes() {
    try {
      const arr = JSON.parse(localStorage.getItem(CUSTOM_BRUSH_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }
  function saveSavedBrushes(arr) {
    try { localStorage.setItem(CUSTOM_BRUSH_KEY, JSON.stringify(arr)); } catch (_) {}
  }
  function saveCurrentBrush(customName) {
    const name = (customName || '').trim() || `${state.engine === 'pf' ? 'Freehand' : state.engine === 'byob' ? 'ShapeBlend' : (BRUSH_PRESETS[state.preset]?.name || 'Brush')} #${loadSavedBrushes().length + 1}`;
    const snap = JSON.parse(JSON.stringify(state));
    delete snap.active; delete snap.drawMode; delete snap.uiSub;
    const list = loadSavedBrushes();
    list.unshift({ name, savedAt: new Date().toISOString().slice(0, 10), cfg: snap });
    saveSavedBrushes(list.slice(0, 40));
    toast(`Saved Custom Brush Template "${name}"!`);
    return list;
  }
  function applySavedBrush(idx) {
    const list = loadSavedBrushes();
    const entry = list[idx];
    if (!entry || !entry.cfg) return;
    Object.assign(state, JSON.parse(JSON.stringify(entry.cfg)));
    renderOverlay();
    toast(`Loaded Brush Template "${entry.name}"!`);
  }
  function deleteSavedBrush(idx) {
    const list = loadSavedBrushes();
    if (idx < 0 || idx >= list.length) return;
    const [rem] = list.splice(idx, 1);
    saveSavedBrushes(list);
    toast(`Deleted Brush Template "${rem.name}".`);
  }

  // ------------------------------------------------------------------ Shape Lab `Strokes` Tab UI
  function renderTab(body) {
    bindCanvasDraw();
    if (!state.uiSub) state.uiSub = 'brush'; // 'brush' | 'shodo' | 'presets'
    const curP = BRUSH_PRESETS[state.preset] || BRUSH_PRESETS.sumie;

    // Live Stroke Preview + Engine Switcher + Primary Action Bar + 3-Sub-Tab Switcher
    const secTop = document.createElement('div'); secTop.className = 'gc-sec';
    const engLabel = state.engine === 'pf' ? 'Perfect-Freehand' : state.engine === 'byob' ? 'Shape Blend Stroke' : curP.name;
    secTop.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Hand &amp; Art Stroke Studio</span><span style="font:700 10px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">${engLabel}</span></div>`
      + `<div class="gc-grid3" style="background:#1c232d;padding:2px;border-radius:5px;border:1px solid #475569">`
      + `<button type="button" class="gc-btn sm${state.engine === 'pf' ? ' pri' : ''}" id="gcb-eng-pf" style="justify-content:center;font-size:9.5px;padding:0 3px" title="steveruizok/perfect-freehand@1.2.3 — silky smooth pressure-sensitive SVG calligraphy">✦ Freehand</button>`
      + `<button type="button" class="gc-btn sm${state.engine === 'roll' ? ' pri' : ''}" id="gcb-eng-roll" style="justify-content:center;font-size:9.5px;padding:0 3px" title="Angle-Roll (Attack→Peak→Return) &amp; 13 Corel-inspired Natural-Media brushes">✒ Angle-Roll</button>`
      + `<button type="button" class="gc-btn sm${state.engine === 'byob' ? ' pri' : ''}" id="gcb-eng-byob" style="justify-content:center;font-size:9.5px;padding:0 3px" title="Start Shape A → End Shape B Morphing Stroke &amp; Custom BYOB Vector Brush!">◈ Shape Blend</button>`
      + `</div>`
      + `<div id="gcb-live-prev">${makeStrokePreviewSvg(state, 290, 48)}</div>`
      + `<div class="gc-grid2">`
      + `<button type="button" class="gc-btn sm${state.drawMode ? ' pri' : ''}" id="gcb-draw" style="justify-content:center" title="Paint live natural-media strokes directly on canvas (commits as SVG vector!)">${state.drawMode ? '🖌 Drawing LIVE ✓' : '🖌 Draw Hand Stroke'}</button>`
      + `<button type="button" class="gc-btn sm${state.active ? ' pri' : ''}" id="gcb-prev-tog" style="justify-content:center" title="Preview active brush live over selected line/shape">${state.active ? '👁 Preview ON' : '👁 Live Preview'}</button>`
      + `</div>`
      + `<div class="gc-grid2">`
      + `<button type="button" class="gc-btn sm pri" id="gcb-apply" style="justify-content:center" title="Add artistic vector stroke onto selected line/shape/group">✦ Apply to Selected</button>`
      + `<button type="button" class="gc-btn sm" id="gcb-replace" style="justify-content:center" title="Replace selected line/shape with this artistic vector stroke">⇄ Replace Selected</button>`
      + `</div>`
      + `<div class="gc-grid3" style="background:#1c232d;padding:2px;border-radius:5px;border:1px solid #475569">`
      + `<button type="button" class="gc-btn sm${state.uiSub === 'brush' ? ' pri' : ''}" id="gcb-sub-brush" style="justify-content:center;font-size:9.5px;padding:0 3px">🖌 Brush</button>`
      + `<button type="button" class="gc-btn sm${state.uiSub === 'shodo' ? ' pri' : ''}" id="gcb-sub-shodo" style="justify-content:center;font-size:9.5px;padding:0 3px">⛩ Shodō</button>`
      + `<button type="button" class="gc-btn sm${state.uiSub === 'presets' ? ' pri' : ''}" id="gcb-sub-presets" style="justify-content:center;font-size:9.5px;padding:0 3px">📚 Presets</button>`
      + `</div>`;
    secTop.querySelector('#gcb-eng-pf').onclick = () => { state.engine = 'pf'; state.uiSub = 'brush'; renderOverlay(); renderTabWrap(body); };
    secTop.querySelector('#gcb-eng-roll').onclick = () => { state.engine = 'roll'; state.uiSub = 'brush'; renderOverlay(); renderTabWrap(body); };
    secTop.querySelector('#gcb-eng-byob').onclick = () => { state.engine = 'byob'; state.uiSub = 'brush'; renderOverlay(); renderTabWrap(body); };
    secTop.querySelector('#gcb-sub-brush').onclick = () => { state.uiSub = 'brush'; renderTabWrap(body); };
    secTop.querySelector('#gcb-sub-shodo').onclick = () => { state.uiSub = 'shodo'; renderTabWrap(body); };
    secTop.querySelector('#gcb-sub-presets').onclick = () => { state.uiSub = 'presets'; renderTabWrap(body); };
    secTop.querySelector('#gcb-draw').onclick = () => setDrawMode();
    secTop.querySelector('#gcb-prev-tog').onclick = () => { state.active = !state.active; renderOverlay(); renderTabWrap(body); };
    secTop.querySelector('#gcb-apply').onclick = () => commitBrush(false);
    secTop.querySelector('#gcb-replace').onclick = () => commitBrush(true);

    // Section 1: Corel Painter-Inspired Natural-Media Brush Library
    const secLib = document.createElement('div'); secLib.className = 'gc-sec';
    secLib.innerHTML = `<div class="gc-sec-t">Natural-Media Brush Library (${Object.keys(BRUSH_PRESETS).length})</div>`;
    const libGrid = document.createElement('div');
    libGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;max-height:178px;overflow-y:auto;padding-right:2px;';
    Object.entries(BRUSH_PRESETS).forEach(([k, p]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gc-btn sm' + (state.preset === k ? ' pri' : '');
      b.style.cssText = 'height:auto;padding:4px 5px;flex-direction:column;align-items:stretch;gap:3px;text-align:left;';
      b.title = p.desc;
      b.innerHTML = `<div style="font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.name}</div>${makeStrokePreviewSvg({ ...p, engine: 'roll', trailSplatter: 0, leadSplatter: 0 }, 120, 22)}`;
      b.onclick = () => { state.engine = 'roll'; applyPreset(k); renderTabWrap(body); };
      libGrid.appendChild(b);
    });
    secLib.appendChild(libGrid);

    const refreshPreview = () => {
      const box = secTop.querySelector('#gcb-live-prev');
      if (box) box.innerHTML = makeStrokePreviewSvg(state, 290, 48);
      renderOverlay();
    };

    const mkSl = (lbl, min, max, step, val, onCh) => {
      const w = document.createElement('label'); w.className = 'gc-field';
      w.innerHTML = `<div class="row"><span>${lbl}</span><span class="val">${val}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${val}">`;
      const inp = w.querySelector('input'), vl = w.querySelector('.val');
      inp.oninput = () => { vl.textContent = inp.value; onCh(+inp.value); refreshPreview(); };
      return w;
    };

    // Section 2: Brush Size, Tip Shape & Bristle Texture
    const secSize = document.createElement('div'); secSize.className = 'gc-sec';
    secSize.innerHTML = `<div class="gc-sec-t">Size, Tip Shape &amp; Bristle Texture</div>`
      + `<div class="gc-grid2">`
      + `<label class="gc-field">Tip Shape<select id="gcb-tip">${[['round', 'Round Sable'], ['oblique', 'Oblique Callig'], ['chisel', 'Chiseled Flat'], ['pointed', 'Pointed Flex'], ['split', 'Split Twin Nib'], ['fan', 'Fanned Bristle']].map(([k, l]) => `<option value="${k}"${state.tip === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `<label class="gc-field">Ink Color<input type="color" id="gcb-col" value="${state.color}" style="width:100%;height:26px;padding:1px;border-radius:4px;border:1px solid #475569;background:#14191f;cursor:pointer"></label>`
      + `</div>`;
    secSize.querySelector('#gcb-tip').onchange = (e) => { state.tip = e.target.value; refreshPreview(); };
    secSize.querySelector('#gcb-col').oninput = (e) => { state.color = e.target.value; refreshPreview(); };
    secSize.append(
      mkSl('Max Brush Size (px)', 2, 110, 1, state.maxW, (v) => { state.maxW = v; }),
      mkSl('Min Hairline (%)', 2, 65, 1, state.minPct, (v) => { state.minPct = v; }),
      mkSl('Nib Slant Angle (°)', -90, 90, 1, state.angleDeg, (v) => { state.angleDeg = v; }),
      mkSl('Bristles / Strands', 1, 10, 1, state.bristles, (v) => { state.bristles = v; }),
      mkSl('Dry-Brush & Grain Texture (%)', 0, 100, 2, state.texture, (v) => { state.texture = v; })
    );

    // Section 3: Stroke Pressure, Taper & Intensity
    const secPres = document.createElement('div'); secPres.className = 'gc-sec';
    secPres.innerHTML = `<div class="gc-sec-t">Pressure Curve, Intensity &amp; Direction</div>`
      + `<div class="gc-grid2">`
      + `<label class="gc-field">Pressure Curve<select id="gcb-pres">${[['roll', 'Angle Roll (Attack→Peak→Return)'], ['tail', 'Sumi-e Taper Tail'], ['bell', 'Natural Bell Swell'], ['angle', 'Calligraphic Angle'], ['entry', 'Tapered Entry'], ['pulse', 'Pressure Pulse'], ['flat', 'Constant Ribbon']].map(([k, l]) => `<option value="${k}"${state.pressure === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `<label class="gc-field">Path Direction<select id="gcb-dir">${[['forward', 'Forward →'], ['reverse', 'Reverse ←'], ['mirror', 'Symmetrical ↔']].map(([k, l]) => `<option value="${k}"${state.direction === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `</div>`;
    secPres.querySelector('#gcb-pres').onchange = (e) => { state.pressure = e.target.value; refreshPreview(); };
    secPres.querySelector('#gcb-dir').onchange = (e) => { state.direction = e.target.value; refreshPreview(); };
    secPres.append(
      mkSl('Pressure Intensity (%)', 20, 160, 5, state.intensity, (v) => { state.intensity = v; }),
      mkSl('Entry Taper (%)', 0, 85, 2, state.entryTaper, (v) => { state.entryTaper = v; }),
      mkSl('Exit Taper (%)', 0, 85, 2, state.exitTaper, (v) => { state.exitTaper = v; }),
      mkSl('Ink Opacity (%)', 12, 100, 2, state.opacity, (v) => { state.opacity = v; })
    );

    // Section 1.2: Angle Attack -> Broad Peak -> Narrow Return (Singular Calligraphic Roll!)
    const secAngle = document.createElement('div'); secAngle.className = 'gc-sec';
    secAngle.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Angle Change (Attack → Peak → Return)</span><span id="gcb-ang-read" style="font:700 9.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 5px;border-radius:4px">${state.entryAngle}° → ${state.peakAngle}° → ${state.exitAngle}°</span></div>`;
    const updAngBadge = () => {
      const el = secAngle.querySelector('#gcb-ang-read');
      if (el) el.textContent = `${state.entryAngle}° → ${state.peakAngle}° → ${state.exitAngle}°`;
    };
    secAngle.append(
      mkSl('Entry Attack Angle (° Narrow)', 0, 90, 1, state.entryAngle, (v) => { state.entryAngle = v; state.pressure = 'roll'; updAngBadge(); }),
      mkSl('Peak Broad Angle (° Thickest)', 10, 90, 1, state.peakAngle, (v) => { state.peakAngle = v; state.pressure = 'roll'; updAngBadge(); }),
      mkSl('Exit Return Angle (° Narrow)', 0, 90, 1, state.exitAngle, (v) => { state.exitAngle = v; state.pressure = 'roll'; updAngBadge(); }),
      mkSl('Thickest Peak Position (%)', 15, 85, 1, state.peakPos, (v) => { state.peakPos = v; state.pressure = 'roll'; })
    );

    // Section 1.5: Expressive Flick Motion, Wrist Turn & Per-Segment Inline Turn
    const secFlick = document.createElement('div'); secFlick.className = 'gc-sec';
    secFlick.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Expressive Flick &amp; Inline Turn</span><button type="button" class="gc-btn sm" id="gcb-reflick" style="height:20px;font-size:10px" title="Randomize organic wrist flick &amp; per-segment variation for fresh human variety">🎲 Re-Flick</button></div>`
      + `<label class="gc-field">Segment Mode<select id="gcb-segmode">`
      + [['continuous', 'Continuous Path (Single Flow)'], ['per-segment', 'Per-Segment Inline Turn (Varied)'], ['active-seg', 'Active Segment Only (Ctrl+Click)']].map(([k, l]) => `<option value="${k}"${state.segMode === k ? ' selected' : ''}>${l}</option>`).join('')
      + `</select></label>`;
    secFlick.querySelector('#gcb-reflick').onclick = () => {
      state.seed = (state.seed || 1) + 1;
      refreshPreview();
      toast(`Fresh organic flick variation #${state.seed}!`);
    };
    secFlick.querySelector('#gcb-segmode').onchange = (e) => {
      state.segMode = e.target.value;
      refreshPreview();
      toast(`Segment Mode: ${e.target.options[e.target.selectedIndex].text}`);
    };
    secFlick.append(
      mkSl('Inline Turn Curve (°)', -60, 60, 2, state.inlineTurn, (v) => { state.inlineTurn = v; }),
      mkSl('Segment-to-Segment Variety (%)', 0, 100, 5, state.segVar, (v) => { state.segVar = v; }),
      mkSl('Flick & Swoop Emotion (%)', 0, 100, 2, state.flick, (v) => { state.flick = v; }),
      mkSl('Dynamic Wrist Twist / Turn (°)', -90, 90, 2, state.wristTwist, (v) => { state.wristTwist = v; }),
      mkSl('Tail Whip / Flick Overshoot (px)', 0, 120, 2, state.tailWhip, (v) => { state.tailWhip = v; }),
      mkSl('Flying-White Bristle Split (%)', 0, 100, 2, state.drySplit, (v) => { state.drySplit = v; })
    );

    // Section: Shodo Three-Phase Calligraphy (Kihitsu Entry · Shuhitsu Tome/Hane/Harai · Pencil Side-Tilt)
    const secShodo = document.createElement('div'); secShodo.className = 'gc-sec';
    secShodo.innerHTML = `<div class="gc-sec-t">Shodō Phases (Entry · Release · Tilt)</div>`
      + `<div class="gc-grid2">`
      + `<label class="gc-field">Entry (Kihitsu)<select id="gcb-entry">${[['none', 'Direct Clean'], ['catch', '45° Sharp Catch'], ['pool', 'Weighted Ink Pool'], ['leadin', 'Whisper Lead-In']].map(([k, l]) => `<option value="${k}"${state.entryPhase === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `<label class="gc-field">Release (Shūhitsu)<select id="gcb-rel">${[['harai', 'Harai (Sweep Fade)'], ['tome', 'Tome (Grounded Stop)'], ['hane', 'Hane (Hooked Flick)']].map(([k, l]) => `<option value="${k}"${state.releasePhase === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`
      + `</div>`;
    secShodo.querySelector('#gcb-entry').onchange = (e) => { state.entryPhase = e.target.value; refreshPreview(); };
    secShodo.querySelector('#gcb-rel').onchange = (e) => { state.releasePhase = e.target.value; refreshPreview(); };
    secShodo.append(
      mkSl('Ink Flow Depletion (Dip → Dry %)', 0, 100, 2, state.inkFlow, (v) => { state.inkFlow = v; }),
      mkSl('Flow Width Thinning (%)', 0, 100, 2, state.flowThin, (v) => { state.flowThin = v; }),
      mkSl('Catch / Hook Strength (%)', 0, 100, 5, state.hookSize, (v) => { state.hookSize = v; }),
      mkSl('Trailing Flow-Edge Splatter (%)', 0, 100, 2, state.trailSplatter, (v) => { state.trailSplatter = v; }),
      mkSl('Leading Flow-Edge Splatter (%)', 0, 100, 2, state.leadSplatter, (v) => { state.leadSplatter = v; }),
      mkSl('Splatter Spread / Size (%)', 20, 180, 5, state.splatterScale, (v) => { state.splatterScale = v; }),
      mkSl('Pencil Side-Tilt (° Flat Flank)', 0, 75, 5, state.pencilTilt, (v) => { state.pencilTilt = v; })
    );

    // Sub-Tab 2: Shodō Phases, Ink Flow, 2-Sided Flow-Edge Splatter & Expressive Flick
    if (state.uiSub === 'shodo') {
      body.append(secTop, secShodo, secFlick);
      return;
    }

    // Sub-Tab 3: Saved Custom Brush Templates + Built-in Natural-Media Library
    if (state.uiSub === 'presets') {
      const saved = loadSavedBrushes();
      const secSaved = document.createElement('div'); secSaved.className = 'gc-sec';
      secSaved.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>My Brush Templates (${saved.length})</span><button type="button" class="gc-btn sm pri" id="gcb-save-tpl" style="height:20px;font-size:9.5px">+ Save Current</button></div>`;
      secSaved.querySelector('#gcb-save-tpl').onclick = () => {
        const nm = prompt('Name for this custom Stroke / Brush Template:', `${engLabel} Custom`);
        if (nm === null) return;
        saveCurrentBrush(nm);
        renderTabWrap(body);
      };
      if (!saved.length) {
        const em = document.createElement('div');
        em.style.cssText = 'font-size:10px;color:#94a3b8;line-height:1.3';
        em.textContent = 'Save any tuned Freehand, Angle-Roll, Shodō, Splatter, or Shape-Blend brush here for 1-click reuse!';
        secSaved.appendChild(em);
      } else {
        const sGrid = document.createElement('div');
        sGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;max-height:160px;overflow-y:auto;';
        saved.forEach((entry, idx) => {
          const card = document.createElement('div');
          card.style.cssText = 'background:#1e2631;border:1px solid #475569;border-radius:5px;padding:4px;display:grid;gap:3px;cursor:pointer;';
          card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:2px"><span style="font:700 9.5px system-ui;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${entry.name}</span><button type="button" class="gc-btn sm" data-del="${idx}" style="height:16px;padding:0 4px;font-size:9px" title="Delete template">✕</button></div>${makeStrokePreviewSvg(entry.cfg, 120, 22)}`;
          card.onclick = (e) => {
            if (e.target.closest('[data-del]')) { deleteSavedBrush(idx); renderTabWrap(body); return; }
            applySavedBrush(idx); renderTabWrap(body);
          };
          sGrid.appendChild(card);
        });
        secSaved.appendChild(sGrid);
      }
      body.append(secTop, secSaved, secLib);
      return;
    }

    // Sub-Tab 1 ('brush'): Focused engine-specific controls (zero clutter!)
    if (state.engine === 'pf') {
      const secPF = document.createElement('div'); secPF.className = 'gc-sec';
      secPF.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Perfect-Freehand Engine (MIT)</span><button type="button" class="gc-btn sm${state.pfSimPressure ? ' pri' : ''}" id="gcb-pf-sim" style="height:20px;font-size:9.5px" title="Simulate velocity pressure for mouse drawing">Sim Pressure ${state.pfSimPressure ? '✓' : 'OFF'}</button></div>`
        + `<div style="display:flex;align-items:center;gap:6px"><label class="gc-field" style="flex:1">Ink Color<input type="color" id="gcb-pf-col" value="${state.color}" style="width:100%;height:24px;padding:1px;border-radius:4px;border:1px solid #475569;background:#14191f;cursor:pointer"></label><label class="gc-field" style="flex:1">Direction<select id="gcb-pf-dir">${[['forward', 'Forward →'], ['reverse', 'Reverse ←']].map(([k, l]) => `<option value="${k}"${state.direction === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>`;
      secPF.querySelector('#gcb-pf-sim').onclick = () => { state.pfSimPressure = !state.pfSimPressure; renderTabWrap(body); };
      secPF.querySelector('#gcb-pf-col').oninput = (e) => { state.color = e.target.value; refreshPreview(); };
      secPF.querySelector('#gcb-pf-dir').onchange = (e) => { state.direction = e.target.value; refreshPreview(); };
      secPF.append(
        mkSl('Stroke Size (px)', 4, 120, 1, state.pfSize, (v) => { state.pfSize = v; }),
        mkSl('Thinning (Calligraphy Contrast)', -1, 1, 0.05, state.pfThinning, (v) => { state.pfThinning = v; }),
        mkSl('Smoothing', 0, 1, 0.05, state.pfSmoothing, (v) => { state.pfSmoothing = v; }),
        mkSl('Streamline (Hand Stabilization)', 0, 1, 0.05, state.pfStreamline, (v) => { state.pfStreamline = v; }),
        mkSl('Start Taper (px)', 0, 240, 5, state.pfStartTaper, (v) => { state.pfStartTaper = v; }),
        mkSl('End Taper (px)', 0, 240, 5, state.pfEndTaper, (v) => { state.pfEndTaper = v; }),
        mkSl('Ink Opacity (%)', 12, 100, 2, state.opacity, (v) => { state.opacity = v; })
      );
      body.append(secTop, secPF);
      return;
    }

    // Start Shape A -> End Shape B Morphing Stroke & BYOB Controls (when engine === 'byob')
    if (state.engine === 'byob') {
      const SHP = [['circle', 'Circle'], ['hexagon', 'Hexagon'], ['square', 'Square'], ['triangle', 'Triangle'], ['star5', '5-Pt Star'], ['diamond', 'Diamond'], ['teardrop', 'Teardrop']];
      const secByob = document.createElement('div'); secByob.className = 'gc-sec';
      secByob.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Start → End Shape Stroke Brush</span><button type="button" class="gc-btn sm${state.byobHollow ? ' pri' : ''}" id="gcb-byob-hol" style="height:20px;font-size:9.5px" title="Toggle Outline Wireframe vs Solid Filled stamps">${state.byobHollow ? '◯ Outline' : '● Solid'}</button></div>`
        + `<div style="font-size:10px;color:#9fb0c6;line-height:1.3">Paint live or apply to any single stroke/segment — Start Shape A morphs smoothly into End Shape B along the stroke!</div>`
        + `<div class="gc-grid2">`
        + `<label class="gc-field">Start Shape A<select id="gcb-byob-a">${SHP.map(([k, l]) => `<option value="${k}"${state.byobStartKind === k ? ' selected' : ''}>${l}</option>`).join('')}${state.byobItem ? `<option value="captured"${state.byobStartKind === 'captured' ? ' selected' : ''}>★ ${state.byobName}</option>` : ''}</select></label>`
        + `<label class="gc-field">End Shape B<select id="gcb-byob-b">${SHP.map(([k, l]) => `<option value="${k}"${state.byobEndKind === k ? ' selected' : ''}>${l}</option>`).join('')}${state.byobEndItem ? `<option value="captured"${state.byobEndKind === 'captured' ? ' selected' : ''}>★ ${state.byobEndName}</option>` : ''}</select></label>`
        + `</div>`
        + `<div class="gc-grid2">`
        + `<button type="button" class="gc-btn sm" id="gcb-byob-cap" style="justify-content:center" title="Capture selected canvas shape as Start Shape A">⊕ Pick Start A</button>`
        + `<button type="button" class="gc-btn sm" id="gcb-byob-cap-b" style="justify-content:center" title="Capture selected canvas shape as End Shape B">⊕ Pick End B</button>`
        + `</div>`
        + `<div style="display:flex;align-items:center;gap:6px">`
        + `<label class="gc-in-lbl" style="flex:1">Start Color:<input type="color" id="gcb-byob-ca" class="gc-sub-col" value="${state.byobColA}"></label>`
        + `<label class="gc-in-lbl" style="flex:1">End Color:<input type="color" id="gcb-byob-cb" class="gc-sub-col" value="${state.byobColB}"></label>`
        + `</div>`;
      secByob.querySelector('#gcb-byob-hol').onclick = () => { state.byobHollow = !state.byobHollow; renderTabWrap(body); };
      secByob.querySelector('#gcb-byob-a').onchange = (e) => { state.byobStartKind = e.target.value; refreshPreview(); };
      secByob.querySelector('#gcb-byob-b').onchange = (e) => { state.byobEndKind = e.target.value; refreshPreview(); };
      secByob.querySelector('#gcb-byob-ca').oninput = (e) => { state.byobColA = e.target.value; refreshPreview(); };
      secByob.querySelector('#gcb-byob-cb').oninput = (e) => { state.byobColB = e.target.value; refreshPreview(); };
      const capSlot = (isEnd) => {
        const W = getW(), sel = getSelectedPaths(W);
        if (!sel.length) return toast('Select a vector shape on canvas first to capture it.');
        const orig = sel[0], cp = JSON.parse(JSON.stringify(orig));
        delete cp.isMaster; delete cp.masterId;
        if (isEnd) { state.byobEndItem = cp; state.byobEndName = orig.name || 'Custom B'; state.byobEndKind = 'captured'; }
        else { state.byobItem = cp; state.byobName = orig.name || 'Custom A'; state.byobStartKind = 'captured'; }
        renderTabWrap(body);
        toast(`Captured "${orig.name || 'Custom Shape'}" as ${isEnd ? 'End Shape B' : 'Start Shape A'}!`);
      };
      secByob.querySelector('#gcb-byob-cap').onclick = () => capSlot(false);
      secByob.querySelector('#gcb-byob-cap-b').onclick = () => capSlot(true);
      secByob.append(
        mkSl('Start Shape Radius (px)', 4, 120, 1, state.byobStartR, (v) => { state.byobStartR = v; }),
        mkSl('End Shape Radius (px)', 2, 120, 1, state.byobEndR, (v) => { state.byobEndR = v; }),
        mkSl('Stamp Spacing (px)', 5, 120, 1, state.byobSpacing, (v) => { state.byobSpacing = v; }),
        mkSl('Twist Along Stroke (°)', -360, 360, 10, state.byobTwist, (v) => { state.byobTwist = v; }),
        mkSl('Ink Flow Depletion (%)', 0, 100, 2, state.inkFlow, (v) => { state.inkFlow = v; }),
        mkSl('Ink Opacity (%)', 12, 100, 2, state.opacity, (v) => { state.opacity = v; })
      );
      body.append(secTop, secByob);
      return;
    }

    body.append(secTop, secAngle, secSize, secPres);
  }

  function renderTabWrap(body) {
    if (!body) return;
    body.innerHTML = '';
    renderTab(body);
  }

  // Keep live preview synced when selection changes
  setInterval(() => {
    if (state.active || state.drawMode) {
      bindCanvasDraw();
      renderOverlay();
    }
  }, 450);

  // ABDGCraft: style ONE line with a brush, no editor needed (Compose’s Brush style layer, any engine’s lines).
  // width = the stroke’s width in the line’s own units. The line is scaled up to the brush’s own size, stroked with the
  // brush exactly as GeoCraft does it, and scaled back, so tapers, flicks and splatter stay in proportion at any size.
  function styleItem(orig, cfg, width) {
    const save = {}; Object.keys(state).forEach((k) => { save[k] = state[k]; });
    try {
      if (cfg && cfg.preset && BRUSH_PRESETS[cfg.preset]) applyPresetQuiet(cfg.preset);
      Object.assign(state, cfg || {});
      const base = state.engine === 'pf' ? state.pfSize : state.maxW, k = Math.max(1e-6, base / Math.max(0.05, width || base));
      const S = (n, f) => ({ x: n.x * f, y: n.y * f, ix: (n.ix ?? n.x) * f, iy: (n.iy ?? n.y) * f, ox: (n.ox ?? n.x) * f, oy: (n.oy ?? n.y) * f });
      const big = { ...orig, sub: (orig.sub || []).map((sp) => ({ c: sp.c, s: sp.s.map((n) => S(n, k)) })) };
      const it = ribbonsToVectorItem(buildRibbonsForPath(big, 4, state), cfg && cfg.label);
      if (!it) return null;
      const back = (x) => { if (x.t === 'path') x.sub = x.sub.map((sp) => ({ c: sp.c, s: sp.s.map((n) => S(n, 1 / k)) })); if (x.sw) x.sw /= k; (x.kids || []).forEach(back); };
      back(it); if (cfg && cfg.gid) { let n = 0; const ren = (x) => { if (x.grad && x.grad.id) x.grad.id = cfg.gid + (n++); (x.kids || []).forEach(ren); }; ren(it); }   // ids from the caller: the same recipe, the same SVG
      return it;
    } finally { Object.keys(save).forEach((k) => { state[k] = save[k]; }); }
  }
  function applyPresetQuiet(key) { const p = BRUSH_PRESETS[key]; if (!p) return; state.preset = key; state.engine = 'roll';
    ['tip', 'pressure', 'maxW', 'minPct', 'angleDeg', 'bristles', 'texture', 'intensity', 'entryTaper', 'exitTaper', 'opacity', 'color'].forEach((k) => { if (p[k] != null) state[k] = p[k]; });
    state.entryAngle = p.entryAngle ?? 10; state.peakAngle = p.peakAngle ?? 86; state.exitAngle = p.exitAngle ?? 6; state.peakPos = p.peakPos ?? 38; state.pencilTilt = p.pencilTilt ?? 0; }

  window.GeoBrush = {
    styleItem,
    state,
    BRUSH_PRESETS,
    setActive,
    setDrawMode,
    applyPreset,
    commitBrush,
    renderTab,
    loadSavedBrushes,
    saveCurrentBrush,
    applySavedBrush,
    deleteSavedBrush,
    makeStrokePreviewSvg,
    isActive: () => state.active || state.drawMode,
    renderOverlay,
  };
})();

/* GeoCraft Physics-Driven Waveform Path-Follow & Editable Object Chain Engine (js/geom-wave.js)
 * Full coupled wave variables (all stored in SHA-256 Recipe ID & Wave Preset Library):
 *  - Wave Type: Sine, Square, Triangle, Sawtooth, Scallop, Double Guilloché, Tapered
 *  - Medium: EM/Light (Vacuum), Air/Sound, Water, Solid/Crystal (sets propagation speed & damping)
 *  - Wavelength (λ px), Period (p s), Frequency (ν Hz = 1/p), Speed (s = λ·ν px/s)
 *  - Amplitude (A px), Phase (ϕ/h °), Zero-Displacement Offset (k px): g(x) = A·f(x − h) + k
 *  - Optional 2nd Interfering Wave (relative phase Δϕ) for coherent/interference superpositions
 *  - Live visual Node (zero-crossing), Peak (crest), Trough, and λ peak-to-peak measurement markers
 *  - Live Propagation animation (▶ Propagate) + Save/Recall Wave Presets
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  const MEDIA = {
    vacuum: { name: 'EM / Light (Vacuum)', speed: 120, damp: 0.00 },
    air:    { name: 'Air / Sound',         speed: 68,  damp: 0.08 },
    water:  { name: 'Water Surface',       speed: 42,  damp: 0.18 },
    solid:  { name: 'Solid / Crystal',     speed: 96,  damp: 0.04 },
  };

  const state = {
    active: false,
    waveType: 'sine',
    medium: 'vacuum',
    ampPx: 20,            // Amplitude A (px)
    periodPx: 44,         // Wavelength λ (px)
    freqHz: 2.73,         // Frequency ν (Hz) = speed / λ
    periodSec: 0.37,      // Period p (s) = 1 / ν
    speedPxS: 120,        // Propagation Speed s (px/s) = λ · ν
    phaseDeg: 0,          // Phase ϕ / h (deg)
    offsetK: 0,           // Zero-displacement vertical shift k (px)
    wave2On: false,       // 2nd coherent/interfering wave superposition
    phase2Deg: 90,        // Relative phase Δϕ of 2nd wave (deg)
    showMarkers: true,    // Visual Nodes, Peaks, Troughs & λ bracket
    propagating: false,   // Live wave travel animation
    fitInteger: true,
    sideMode: 'center',   // 'center' | 'out' | 'in' | 'twin'
    edgeScope: 'all',     // 'all' | 'top' | 'right' | 'bottom' | 'left' (attach wave/grooves to ONLY one side of a shape!)
    sourceItem: null,
    closed: false,
    spinePts: [],
  };

  let overlayG = null, boundSv = null, hudEl = null, hudMin = false;
  let dragIdx = -1, animId = 0, lastT = 0;

  function syncPhysicsFrom(changed) {
    state.periodPx = Math.max(6, state.periodPx || 44);
    state.speedPxS = Math.max(1, state.speedPxS || 120);
    if (changed === 'freq') {
      state.freqHz = Math.max(0.05, state.freqHz || 1);
      state.periodSec = r2(1 / state.freqHz);
      state.periodPx = r2(clamp(state.speedPxS / state.freqHz, 6, 240));
    } else if (changed === 'periodSec') {
      state.periodSec = Math.max(0.05, state.periodSec || 0.5);
      state.freqHz = r2(1 / state.periodSec);
      state.periodPx = r2(clamp(state.speedPxS * state.periodSec, 6, 240));
    } else if (changed === 'speed') {
      state.freqHz = r2(state.speedPxS / state.periodPx);
      state.periodSec = r2(1 / Math.max(0.01, state.freqHz));
    } else {
      // lambda changed
      state.freqHz = r2(state.speedPxS / state.periodPx);
      state.periodSec = r2(1 / Math.max(0.01, state.freqHz));
    }
  }
  syncPhysicsFrom('lambda');

  const PRESET_KEY = 'geocraft-wave-presets';
  function loadWavePresets() {
    try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveCurrentWavePreset() {
    const list = loadWavePresets();
    const params = currentRecipeParams();
    const rec = window.GeoRecipe ? window.GeoRecipe.makeRecipe('wave-preset', `g(x)=A·${state.waveType}(x−ϕ)+k`, params, JSON.stringify(params)) : null;
    const entry = {
      name: `${state.waveType.toUpperCase()} · ${state.medium} (λ${Math.round(state.periodPx)} A${state.ampPx})${rec ? ' #' + rec.shortRid.slice(0, 6) : ''}`,
      params,
      rid: rec ? rec.rid : undefined,
    };
    list.push(entry);
    try { localStorage.setItem(PRESET_KEY, JSON.stringify(list)); } catch (e) {}
    renderHud();
    toast(`Saved Wave Preset "${entry.name}"!`);
  }
  function applyWavePreset(p) {
    if (!p) return;
    Object.assign(state, p);
    syncPhysicsFrom('lambda');
    renderOverlay();
    renderHud();
    toast(`Loaded wave preset (${state.waveType}, λ=${state.periodPx}px, ν=${state.freqHz}Hz).`);
  }
  function currentRecipeParams() {
    return {
      waveType: state.waveType, medium: state.medium,
      lambdaPx: state.periodPx, periodSec: state.periodSec, freqHz: state.freqHz, speedPxS: state.speedPxS,
      ampPx: state.ampPx, phaseDeg: state.phaseDeg, offsetK: state.offsetK,
      wave2On: state.wave2On, phase2Deg: state.phase2Deg, sideMode: state.sideMode,
    };
  }

  function svgPt(e) {
    const W = getW();
    if (!W || !W.sv) return { x: 0, y: 0 };
    const r = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
  }

  function smoothD(pts, closed) {
    const n = pts.length;
    if (n < 2) return '';
    if (closed && n >= 3) {
      const q = (i) => pts[(i + n) % n];
      let d = `M${r2(q(0)[0])} ${r2(q(0)[1])}`;
      for (let i = 0; i < n; i++) {
        const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2);
        d += `C${r2(b[0] + (c[0] - a[0]) / 6)} ${r2(b[1] + (c[1] - a[1]) / 6)} ${r2(c[0] - (e[0] - b[0]) / 6)} ${r2(c[1] - (e[1] - b[1]) / 6)} ${r2(c[0])} ${r2(c[1])}`;
      }
      return d + 'Z';
    }
    const q = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2);
      d += `C${r2(b[0] + (c[0] - a[0]) / 6)} ${r2(b[1] + (c[1] - a[1]) / 6)} ${r2(c[0] - (e[0] - b[0]) / 6)} ${r2(c[1] - (e[1] - b[1]) / 6)} ${r2(c[0])} ${r2(c[1])}`;
    }
    return d;
  }

  const polyD = (pts, closed) => (pts.length ? 'M' + pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L') + (closed ? 'Z' : '') : '');

  function extractSpineFromItem(it) {
    if (!it || it.t !== 'path' || !it.sub || !it.sub[0]) return null;
    const sp = it.sub[0];
    const s = sp.s, n = s.length;
    if (n < 2) return null;
    if (n <= 16) {
      let pts = s.map((nd) => [nd.x, nd.y]);
      if (pts.length === 2 && !sp.c) {
        pts = [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
      }
      return { pts, closed: !!sp.c };
    }
    const dense = [];
    const segs = sp.c ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % n];
      for (let j = 0; j < 8; j++) {
        const t = j / 8, u = 1 - t;
        dense.push([
          u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
          u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
        ]);
      }
    }
    if (!sp.c) dense.push([s[n - 1].x, s[n - 1].y]);
    const out = [], targetN = 12;
    for (let k = 0; k < targetN; k++) {
      const idx = Math.min(dense.length - 1, Math.round((k / (sp.c ? targetN : targetN - 1)) * (dense.length - 1)));
      out.push(dense[idx]);
    }
    return { pts: out, closed: !!sp.c };
  }

  function denseSpine(ctrlPts, closed) {
    const n = ctrlPts.length;
    if (n < 2) return [];
    const parsed = window.ABD_vector.parseD(smoothD(ctrlPts, closed));
    if (!parsed[0]) return ctrlPts.slice();
    const s = parsed[0].s, m = s.length, segs = closed ? m : m - 1;
    const dense = [];
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % m];
      const len = Math.hypot(b.x - a.x, b.y - a.y) + 1;
      const steps = Math.max(8, Math.min(48, Math.ceil(len / 3)));
      for (let j = 0; j < steps; j++) {
        const t = j / steps, u = 1 - t;
        dense.push([
          u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
          u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
        ]);
      }
    }
    if (!closed) dense.push([s[m - 1].x, s[m - 1].y]);
    return dense;
  }

  // Exact canonical wave equations
  function evalWaveVal(type, u, progress01) {
    const rad = u * Math.PI * 2;
    if (type === 'tri') return (2 / Math.PI) * Math.asin(Math.sin(rad));
    if (type === 'square') return Math.sin(rad) >= 0 ? 1 : -1;
    if (type === 'scallop') return Math.abs(Math.sin(rad * 0.5)) * 2 - 1;
    if (type === 'saw') return 2 * (u - Math.floor(0.5 + u));
    if (type === 'taper') return Math.sin(rad) * Math.sin(progress01 * Math.PI);
    return Math.sin(rad);
  }

  function buildWaveStrands() {
    const base = denseSpine(state.spinePts, state.closed);
    if (base.length < 2) return [];
    const n = base.length;
    const cum = [0];
    for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]));
    if (state.closed) cum.push(cum[n - 1] + Math.hypot(base[0][0] - base[n - 1][0], base[0][1] - base[n - 1][1]));
    const totalLen = cum[cum.length - 1] || 1;

    const rawCycles = Math.max(1, totalLen / Math.max(6, state.periodPx));
    const cycles = state.fitInteger ? Math.max(1, Math.round(rawCycles)) : rawCycles;
    const samplesPerCycle = state.waveType === 'square' || state.waveType === 'tri' || state.waveType === 'saw' ? 8 : 16;
    const totalSamples = Math.min(1200, Math.max(24, Math.round(cycles * samplesPerCycle)));
    const damp = (MEDIA[state.medium] && MEDIA[state.medium].damp) || 0;

    const sampleAt = (dist) => {
      const d = state.closed ? ((dist % totalLen) + totalLen) % totalLen : clamp(dist, 0, totalLen);
      let k = 0;
      while (k < cum.length - 2 && cum[k + 1] < d) k++;
      const a = base[k % n], b = base[(k + 1) % n];
      const seg = (cum[k + 1] - cum[k]) || 1, f = (d - cum[k]) / seg;
      const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      const pPrev = base[(k - 1 + n) % n], pNext = base[(k + 2) % n];
      let tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1];
      const tl = Math.hypot(tx, ty) || 1;
      return { x, y, nx: -ty / tl, ny: tx / tl };
    };

    const mkStrand = (phaseOffDeg, sideSign) => {
      const pts = [], vals = [], nodes = [], peaks = [], troughs = [];
      const phaseCycles = ((state.phaseDeg || 0) + phaseOffDeg) / 360;
      const phase2Cycles = ((state.phaseDeg || 0) + (state.phase2Deg || 90)) / 360;
      const count = state.closed ? totalSamples : totalSamples + 1;
      const baseType = state.waveType === 'braid' ? 'sine' : state.waveType;
      for (let i = 0; i < count; i++) {
        const prog = i / totalSamples;
        const s = sampleAt(prog * totalLen);
        const onEdge = state.edgeScope === 'all'
          || (state.edgeScope === 'top' && prog >= 0 && prog <= 0.25)
          || (state.edgeScope === 'right' && prog >= 0.25 && prog <= 0.5)
          || (state.edgeScope === 'bottom' && prog >= 0.5 && prog <= 0.75)
          || (state.edgeScope === 'left' && prog >= 0.75 && prog <= 1);
        let wv = onEdge ? evalWaveVal(baseType, prog * cycles - phaseCycles, prog) : 0;
        if (onEdge && state.wave2On) {
          wv = (wv + evalWaveVal(baseType, prog * cycles - phase2Cycles, prog)) * 0.65;
        }
        // Medium attenuation (only on open paths so closed rings stay seamless)
        if (!state.closed && damp > 0) wv *= Math.exp(-damp * prog * 2.2);
        if (onEdge) {
          if (state.sideMode === 'out') wv = (wv + 1) * 0.5;
          else if (state.sideMode === 'in') wv = -(wv + 1) * 0.5;
          else if (state.sideMode === 'twin') wv = wv * 0.5 + sideSign * 0.75;
        }
        const off = onEdge ? (wv * state.ampPx + (state.offsetK || 0)) : 0;
        const pt = [s.x + s.nx * off, s.y + s.ny * off];
        pts.push(pt);
        vals.push(wv);
        // Detect zero-displacement Nodes
        if (i > 0 && ((vals[i - 1] <= 0 && wv > 0) || (vals[i - 1] >= 0 && wv < 0))) {
          nodes.push([s.x + s.nx * (state.offsetK || 0), s.y + s.ny * (state.offsetK || 0)]);
        }
      }
      // Detect Peaks (crests) & Troughs
      for (let i = 1; i < vals.length - 1; i++) {
        if (vals[i] >= vals[i - 1] && vals[i] > vals[i + 1] && vals[i] > 0.2) peaks.push(pts[i]);
        else if (vals[i] <= vals[i - 1] && vals[i] < vals[i + 1] && vals[i] < -0.2) troughs.push(pts[i]);
      }
      const sharp = state.waveType === 'square' || state.waveType === 'tri' || state.waveType === 'saw';
      return { pts, d: sharp ? polyD(pts, state.closed) : smoothD(pts, state.closed), cycles, samplesPerCycle, nodes, peaks, troughs };
    };

    if (state.waveType === 'braid') return [mkStrand(0, 1), mkStrand(180, -1)];
    if (state.sideMode === 'twin') return [mkStrand(0, 1), mkStrand(0, -1)];
    return [mkStrand(0, 1)];
  }

  function stopPropagate() {
    state.propagating = false;
    if (animId) { cancelAnimationFrame(animId); animId = 0; }
  }
  function togglePropagate() {
    if (state.propagating) { stopPropagate(); renderHud(); return; }
    state.propagating = true;
    lastT = performance.now();
    renderHud();
    const tick = (now) => {
      if (!state.propagating || !state.active) { animId = 0; return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      // Advance phase according to Frequency ν (Hz): 360° per period!
      state.phaseDeg = r2(((state.phaseDeg + dt * state.freqHz * 180) + 180) % 360 - 180);
      renderOverlay();
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
  }

  function commitWave(mode = 'keep') {
    stopPropagate();
    const W = getW(); if (!W) return;
    const strands = buildWaveStrands();
    if (!strands.length) return toast('No waveform to commit.');
    const col = (W.paint && W.paint.stroke && W.paint.stroke !== 'none') ? W.paint.stroke : '#077568';
    const sw = Math.max(1.8, (W.paint && W.paint.sw) || 2);
    const params = currentRecipeParams();
    W.api.push();
    const created = [];

    if (mode === 'chain') {
      const st0 = strands[0], spc = st0.samplesPerCycle, pts = st0.pts;
      for (let i = 0; i < pts.length - 1; i += spc) {
        const slice = pts.slice(i, Math.min(pts.length, i + spc + 1));
        if (slice.length < 2) continue;
        const sharp = state.waveType === 'square' || state.waveType === 'tri' || state.waveType === 'saw';
        const dStr = sharp ? polyD(slice, false) : smoothD(slice, false);
        const sub = window.ABD_vector.parseD(dStr);
        if (!sub.length) continue;
        const rec = window.GeoRecipe ? window.GeoRecipe.makeRecipe('wave-chain', `g(x)=A·${state.waveType}(x−ϕ)+k`, { ...params, archIndex: created.length + 1 }, dStr) : null;
        const it = { t: 'path', sub, fill: 'none', stroke: col, sw, cap: 'round', join: 'round', name: `Wave Chain #${created.length + 1} (${state.waveType})`, recipe: rec || undefined, rid: rec ? rec.rid : undefined, aid: rec ? rec.aid : undefined };
        W.doc.items.push(it);
        created.push(it);
      }
    } else {
      strands.forEach((st, idx) => {
        const sub = window.ABD_vector.parseD(st.d);
        if (!sub.length) return;
        const rec = window.GeoRecipe ? window.GeoRecipe.makeRecipe('wave-follow', `g(x)=A·${state.waveType}(x−ϕ)+k`, params, st.d) : null;
        const it = {
          t: 'path', sub, fill: 'none', stroke: idx === 1 ? '#6366f1' : col, sw, cap: 'round', join: 'round',
          name: `Wave ${state.waveType} λ${Math.round(state.periodPx)}${rec ? ` #${rec.shortRid.slice(0, 6)}` : ''}`,
          recipe: rec || undefined, rid: rec ? rec.rid : undefined, aid: rec ? rec.aid : undefined,
        };
        W.doc.items.push(it);
        created.push(it);
      });
      if (mode === 'replace' && state.sourceItem) {
        const oi = W.doc.items.indexOf(state.sourceItem);
        if (oi >= 0) W.doc.items.splice(oi, 1);
      }
    }
    W.api.pick(created);
    setActive(false);
    toast(mode === 'chain'
      ? `Committed ${created.length} individual Wave Arch objects (each hashed)!`
      : `Committed ${created.length} editable ${state.waveType} wave(s) [λ=${state.periodPx}px, ν=${state.freqHz}Hz]!`);
  }

  // Wave Extrapolation: Unroll ANY selected shape's y(t) vertical motion into a horizontal periodic waveform!
  function extrapolateSelectedShapeWave(cycles = 3) {
    const W = getW(); if (!W || !W.doc) return;
    const src = (W.sel.size ? [...W.sel].find((x) => x.t === 'path') : null) || state.sourceItem || W.doc.items.find((x) => x.t === 'path');
    if (!src) return toast('Select a shape on canvas first to extrapolate its wave.');
    const sp = extractSpineFromItem(src);
    if (!sp) return;
    const dense = denseSpine(sp.pts, sp.closed);
    if (dense.length < 4) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    dense.forEach(([x, y]) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; });
    const startX = x1 + 36, spanX = Math.max(260, cycles * 120);
    const wavePts = [];
    const totalPts = cycles * 72;
    for (let i = 0; i <= totalPts; i++) {
      const f = i / totalPts;
      const idx = Math.floor((f * cycles % 1) * dense.length) % dense.length;
      wavePts.push([startX + f * spanX, dense[idx][1]]);
    }
    const waveD = smoothD(wavePts, false);
    const axisY = (y0 + y1) / 2;
    const axisD = `M${r2(x0)} ${r2(axisY)}L${r2(startX + spanX)} ${r2(axisY)}`;
    const projD = `M${r2(dense[0][0])} ${r2(dense[0][1])}L${r2(startX)} ${r2(dense[0][1])}`;
    const rec = window.GeoRecipe ? window.GeoRecipe.makeRecipe('wave-extrapolation', 'y(t) = y-pos(Shape(t))', { source: src.name || 'Shape', cycles, spanX }, waveD) : null;
    W.api.push();
    const curSw = (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05;
    const axisIt = { t: 'path', sub: window.ABD_vector.parseD(axisD), fill: 'none', stroke: '#94a3b8', sw: curSw, cap: 'round', join: 'round', name: 'Extrapolation Axis' };
    const projIt = { t: 'path', sub: window.ABD_vector.parseD(projD), fill: 'none', stroke: '#a78bfa', sw: curSw, cap: 'round', join: 'round', name: 'Projection Ray' };
    const waveIt = { t: 'path', sub: window.ABD_vector.parseD(waveD), fill: 'none', stroke: '#077568', sw: curSw, cap: 'round', join: 'round', name: `Extrapolated Wave (${cycles}×)${rec ? ` #${rec.shortRid.slice(0, 6)}` : ''}`, recipe: rec || undefined, rid: rec ? rec.rid : undefined, aid: rec ? rec.aid : undefined };
    W.doc.items.push(axisIt, projIt, waveIt);
    W.api.pick([waveIt]);
    toast(`Extrapolated ${cycles}× wave from "${src.name || 'Shape'}"${rec ? ` [Recipe #${rec.shortRid}]` : ''}!`);
  }

  function addChainPoint() {
    if (state.spinePts.length < 2) return;
    const out = [], n = state.spinePts.length, segs = state.closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const a = state.spinePts[i], b = state.spinePts[(i + 1) % n];
      out.push(a);
      if (out.length < 28) out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    }
    if (!state.closed) out.push(state.spinePts[n - 1]);
    state.spinePts = out;
    renderOverlay();
    toast(`Subdivided spine chain to ${state.spinePts.length} draggable control points!`);
  }

  function ensureOverlay() {
    const W = getW(); if (!W || !W.sv) return null;
    if (overlayG && overlayG.isConnected) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-wave-layer';
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  function renderOverlay() {
    const g = ensureOverlay(); if (!g) return;
    const W = getW(); if (!W) return;
    if (!state.active) { g.innerHTML = ''; return; }
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    let html = '';

    // Zero-displacement medium axis (soft purple dashed)
    html += `<path d="${smoothD(state.spinePts, state.closed)}" fill="none" stroke="#a78bfa" stroke-width="${1.3 * u}" stroke-dasharray="${4 * u} ${3 * u}" pointer-events="none"/>`;
    const strands = buildWaveStrands();
    strands.forEach((st, idx) => {
      html += `<path d="${st.d}" fill="none" stroke="${idx === 1 ? '#818cf8' : '#0d9488'}" stroke-width="${2.2 * u}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
      // Visual Nodes, Peaks, Troughs & λ Peak-to-Peak Bracket on primary strand!
      if (idx === 0 && state.showMarkers) {
        st.nodes.slice(0, 48).forEach(([nx, ny]) => {
          html += `<circle cx="${r2(nx)}" cy="${r2(ny)}" r="${2.6 * u}" fill="#22d3ee" stroke="#0f172a" stroke-width="${0.7 * u}" pointer-events="none"/>`;
        });
        st.peaks.slice(0, 32).forEach(([px, py]) => {
          html += `<circle cx="${r2(px)}" cy="${r2(py)}" r="${2.8 * u}" fill="#fbbf24" stroke="#0f172a" stroke-width="${0.7 * u}" pointer-events="none"/>`;
        });
        st.troughs.slice(0, 32).forEach(([tx, ty]) => {
          html += `<circle cx="${r2(tx)}" cy="${r2(ty)}" r="${2.5 * u}" fill="#fb7185" stroke="#0f172a" stroke-width="${0.7 * u}" pointer-events="none"/>`;
        });
        if (st.peaks.length >= 2) {
          const p0 = st.peaks[0], p1 = st.peaks[1];
          html += `<line x1="${r2(p0[0])}" y1="${r2(p0[1])}" x2="${r2(p1[0])}" y2="${r2(p1[1])}" stroke="#fbbf24" stroke-width="${1.4 * u}" stroke-dasharray="${3 * u} ${2 * u}" pointer-events="none"/>`;
          html += `<text x="${r2((p0[0] + p1[0]) / 2)}" y="${r2((p0[1] + p1[1]) / 2 - 6 * u)}" font-size="${9.5 * u}" font-weight="700" fill="#b45309" text-anchor="middle" pointer-events="none">λ=${Math.round(state.periodPx)}px</text>`;
        }
      }
    });
    state.spinePts.forEach(([px, py], idx) => {
      html += `<circle data-wpt="${idx}" cx="${r2(px)}" cy="${r2(py)}" r="${5.5 * u}" fill="#2e3744" stroke="${idx === 0 ? '#22d3ee' : '#fbbf24'}" stroke-width="${1.8 * u}" style="cursor:move"><title>Chain Point #${idx + 1} — drag to bend waveform live!</title></circle>`;
    });
    g.innerHTML = html;
  }

  function bindEvents() {
    const W = getW(); if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;
    W.sv.addEventListener('pointerdown', (e) => {
      if (!state.active || e.button !== 0) return;
      const el = e.target.closest('[data-wpt]');
      if (!el) return;
      e.stopPropagation(); e.preventDefault();
      dragIdx = +el.getAttribute('data-wpt');
      W.sv.setPointerCapture(e.pointerId);
    }, true);
    W.sv.addEventListener('pointermove', (e) => {
      if (!state.active || dragIdx < 0) return;
      e.stopPropagation();
      const p = svgPt(e);
      state.spinePts[dragIdx] = [p.x, p.y];
      renderOverlay();
    }, true);
    W.sv.addEventListener('pointerup', () => { dragIdx = -1; }, true);
  }

  function renderHud() {
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-wave-hud';
      hudEl.style.cssText = 'position:fixed;bottom:34px;left:50%;transform:translateX(-50%);z-index:635;background:#2f3743;color:#eef2f7;border:1px solid #818cf8;border-radius:9px;display:none;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.46);font:11.5px system-ui;max-width:95vw;overflow:hidden';
      document.body.appendChild(hudEl);
    }
    if (!state.active) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = '';

    const hd = document.createElement('div');
    hd.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 10px;background:#262d37;border-bottom:1px solid #475569;user-select:none;';
    hd.innerHTML = `<strong style="color:#7dd3fc">∿ Wave Physics &amp; Object Chain · g(x)=A·f(x−ϕ)+k</strong>`;
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:4px;';
    const minB = document.createElement('button'); minB.type = 'button'; minB.className = 'gc-btn sm'; minB.textContent = hudMin ? '▢' : '—';
    minB.onclick = () => { hudMin = !hudMin; renderHud(); };
    const xB = document.createElement('button'); xB.type = 'button'; xB.className = 'gc-btn sm'; xB.textContent = '✕';
    xB.onclick = () => setActive(false);
    acts.append(minB, xB); hd.appendChild(acts); hudEl.appendChild(hd);
    if (hudMin) return;

    const body = document.createElement('div');
    body.style.cssText = 'padding:8px 11px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;';
    const mkSel = (lbl, opts, val, on) => {
      const l = document.createElement('label'); l.className = 'gc-in-lbl'; l.append(document.createTextNode(lbl));
      const s = document.createElement('select'); s.className = 'gc-sel'; s.style.height = '24px';
      opts.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (String(v) === String(val)) o.selected = true; s.appendChild(o); });
      s.onchange = () => { on(s.value); renderOverlay(); };
      l.appendChild(s); return l;
    };
    const mkNum = (lbl, val, min, max, step, on) => {
      const l = document.createElement('label'); l.className = 'gc-in-lbl'; l.append(document.createTextNode(lbl));
      const i = document.createElement('input'); i.type = 'number'; i.className = 'gc-num'; i.style.height = '24px';
      i.value = val; i.min = min; i.max = max; i.step = step;
      i.oninput = () => { on(+i.value); renderOverlay(); };
      l.appendChild(i); return l;
    };
    const mkB = (txt, fn, pri) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn' + (pri ? ' pri' : ''); b.textContent = txt; b.onclick = fn; return b; };

    const presets = loadWavePresets();
    const presetSel = presets.length
      ? mkSel('Saved:', [['', 'Load Wave…'], ...presets.map((p, i) => [String(i), p.name])], '', (v) => { if (v !== '') applyWavePreset(presets[+v].params); })
      : null;

    body.append(
      mkSel('Wave:', [['sine', 'Sine'], ['square', 'Square'], ['tri', 'Triangle'], ['saw', 'Sawtooth'], ['scallop', 'Scallop'], ['braid', 'Double Guilloché'], ['taper', 'Tapered']], state.waveType, (v) => { state.waveType = v; }),
      mkSel('Medium:', Object.entries(MEDIA).map(([k, m]) => [k, m.name]), state.medium, (v) => { state.medium = v; state.speedPxS = MEDIA[v].speed; syncPhysicsFrom('speed'); renderHud(); }),
      mkNum('λ(px):', state.periodPx, 6, 240, 2, (v) => { state.periodPx = Math.max(6, v); syncPhysicsFrom('lambda'); }),
      mkNum('ν(Hz):', state.freqHz, 0.1, 40, 0.1, (v) => { state.freqHz = v; syncPhysicsFrom('freq'); }),
      mkNum('p(s):', state.periodSec, 0.05, 10, 0.05, (v) => { state.periodSec = v; syncPhysicsFrom('periodSec'); }),
      mkNum('s(px/s):', state.speedPxS, 5, 600, 5, (v) => { state.speedPxS = v; syncPhysicsFrom('speed'); }),
      mkNum('A(px):', state.ampPx, 1, 90, 1, (v) => { state.ampPx = v; }),
      mkNum('ϕ(°):', state.phaseDeg, -180, 180, 5, (v) => { state.phaseDeg = v; }),
      mkNum('k(px):', state.offsetK, -60, 60, 2, (v) => { state.offsetK = v; }),
      mkSel('Edge:', [['all', 'All Sides'], ['top', 'Top Side Only'], ['right', 'Right Side Only'], ['bottom', 'Bottom Side Only'], ['left', 'Left Side Only']], state.edgeScope || 'all', (v) => { state.edgeScope = v; }),
      mkB(state.wave2On ? '2nd Wave ON' : '+ 2nd Wave', () => { state.wave2On = !state.wave2On; renderOverlay(); renderHud(); }, state.wave2On),
      state.wave2On ? mkNum('Δϕ(°):', state.phase2Deg, -180, 180, 10, (v) => { state.phase2Deg = v; }) : null,
      mkB(state.showMarkers ? '● Nodes/Peaks ON' : '○ Markers OFF', () => { state.showMarkers = !state.showMarkers; renderOverlay(); renderHud(); }, state.showMarkers),
      mkB(state.propagating ? '⏸ Pause' : '▶ Propagate', togglePropagate, state.propagating),
      mkB('+ Chain Pts', addChainPoint),
      mkB('💾 Save Wave', saveCurrentWavePreset),
      presetSel,
      mkB('∿ Extrapolate Shape→Wave', () => extrapolateSelectedShapeWave(3)),
      mkB('✓ Commit Wave', () => commitWave('keep'), true),
      mkB('✓ Replace Line', () => commitWave('replace')),
      mkB('✓ Commit Arch Chain', () => commitWave('chain'), true)
    );
    // Cleanly remove any null placeholders
    [...body.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent === 'null') n.remove(); });
    hudEl.appendChild(body);
  }

  function setActive(on) {
    const W = getW();
    const want = (on == null) ? !state.active : !!on;
    if (want) {
      if (window.GeomVirtualTools && window.GeomVirtualTools.state.active) window.GeomVirtualTools.setTool(null);
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
      if (window.GeoVectorPro && window.GeoVectorPro.getMode()) window.GeoVectorPro.setMode(null);
      const sel = W && W.sel.size ? [...W.sel].find((x) => x.t === 'path') : (W && W.doc && W.doc.items.find((x) => x.t === 'path'));
      if (sel) {
        const sp = extractSpineFromItem(sel);
        if (sp) { state.sourceItem = sel; state.spinePts = sp.pts; state.closed = sp.closed; }
      } else {
        state.sourceItem = null;
        state.spinePts = [[200, 400], [400, 340], [600, 400]];
        state.closed = false;
      }
      state.active = true;
      bindEvents();
      toast('∿ Wave Physics ON — tune λ, ν, p, s, A, ϕ, k & Medium, or click ▶ Propagate!');
    } else {
      stopPropagate();
      state.active = false;
    }
    renderOverlay();
    renderHud();
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
  }

  setInterval(() => {
    if (state.active) {
      bindEvents();
      const W = getW();
      if (W && W.sv && (!overlayG || !overlayG.isConnected || W.sv.lastChild !== overlayG)) renderOverlay();
    }
  }, 220);

  window.GeoWave = {
    state,
    MEDIA,
    setActive,
    commitWave,
    addChainPoint,
    saveCurrentWavePreset,
    extrapolateSelectedShapeWave,
    togglePropagate,
    isActive: () => state.active,
  };
})();

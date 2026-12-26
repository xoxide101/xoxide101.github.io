/* GeoCraft Recursive Object-Follows-Object Geometric Fractaling Engine (js/geom-fractal.js)
 * - ANY vector object on the canvas can follow ANY other object (or itself for self-similar fractals!)
 * - Every generated object automatically becomes selectable & followable as the Host for the NEXT generation
 * - Step generation-by-generation (+ Next Gen) — even swapping to a different Follower shape between generations —
 *   OR run 1..4 recursive generations in 1 click with Scale Decay %, Twist/Lean progression, Outside/On/Inside placement,
 *   and full SHA-256 math recipe logging (100% unflattened editable vector paths!). */
(function () {
  'use strict';

  const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const getW = () => window.ABD_vector && window.ABD_vector.state;
  const toast = (m) => { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(m); };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const MAX_TOTAL_OBJECTS = 420; // safety guard so deep fractals stay 60fps

  const state = {
    followerSource: 'self', // 'self' (self-similar fractal!) | 'picked' (captured canvas object) | 'stencil' (active Stencil)
    pickedFollower: null,   // deep-cloned normalized template item centered at (0,0)
    pickedName: '',
    count: 6,               // followers per host object
    scalePct: 38,           // size ratio relative to host (10..85%)
    generations: 2,         // 1..4 recursive generations when clicking Run Fractal
    placement: 'outside',   // 'outside' | 'on' | 'inside'
    orient: 'outward',      // 'outward' | 'inward' | 'tangent' | 'upright'
    lean: 0,                // base lean angle (deg)
    twistPerGen: 15,        // additional twist angle added per generation (deg)
    side: 'all',            // 'all' | 'top' | 'right' | 'bottom' | 'left'
    genCounter: 0,
    colorCycle: true,       // shift stroke hue subtly per generation for visual depth
  };

  const GEN_COLORS = ['#077568', '#0284c7', '#7c3aed', '#d97706', '#e11d48', '#059669'];

  // Sample N evenly-spaced points + outward normals + tangent angles along a path item
  function sampleHostPath(it, count) {
    if (!it || it.t !== 'path' || !Array.isArray(it.sub) || !it.sub.length) return [];
    const evalBez = (a, b, t) => {
      const u = 1 - t;
      return [
        u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
        u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
      ];
    };
    const sp = it.sub[0], s = sp.s;
    if (!Array.isArray(s) || s.length < 2) return [];
    const dense = [];
    const segs = sp.c ? s.length : s.length - 1;
    const perSeg = Math.max(4, Math.min(16, Math.round(96 / Math.max(1, segs))));
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % s.length];
      for (let k = 0; k < perSeg; k++) dense.push(evalBez(a, b, k / perSeg));
    }
    if (!sp.c) dense.push([s[s.length - 1].x, s[s.length - 1].y]);
    if (dense.length < 2) return [];

    const cum = [0];
    for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const total = cum[cum.length - 1] || 1;
    const out = [];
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
      out.push({ x, y, ang, nx: -ty / L, ny: tx / L });
    }
    return out;
  }

  // Pure-math bounding box for any path item (works on live items, clones, and unmounted multi-gen children!)
  function itemBounds(W, item) {
    if (!item) return null;
    if (item.t === 'path' && item.sub && item.sub.length) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const pushPt = (x, y) => {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      };
      for (let s = 0; s < item.sub.length; s++) {
        const sub = item.sub[s];
        const pts = sub.s || [];
        const n = pts.length;
        if (!n) continue;
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          pushPt(a.x, a.y);
          if (i < n - 1 || sub.c) {
            const b = pts[(i + 1) % n];
            const p0x = a.x, p0y = a.y, p3x = b.x, p3y = b.y;
            const p1x = Number.isFinite(a.ox) ? a.ox : p0x;
            const p1y = Number.isFinite(a.oy) ? a.oy : p0y;
            const p2x = Number.isFinite(b.ix) ? b.ix : p3x;
            const p2y = Number.isFinite(b.iy) ? b.iy : p3y;
            for (let k = 1; k < 8; k++) {
              const t = k / 8, mt = 1 - t;
              const bx = mt * mt * mt * p0x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * p3x;
              const by = mt * mt * mt * p0y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * p3y;
              pushPt(bx, by);
            }
          }
        }
      }
      if (Number.isFinite(minX) && Number.isFinite(maxX)) {
        return { x: minX, y: minY, w: Math.max(0.01, maxX - minX), h: Math.max(0.01, maxY - minY) };
      }
    }
    return (W && W.api && W.api.bbOf) ? W.api.bbOf([item]) : null;
  }

  // Normalize any path item to a centered unit template (radius = 100 centered at 0,0)
  function normalizeTemplate(W, item) {
    if (!W || !item) return null;
    const cp = clone(item);
    delete cp.isMaster; delete cp.masterId; delete cp.lock; delete cp.hide;
    const b = itemBounds(W, cp);
    if (!b || (b.w < 0.5 && b.h < 0.5)) return null;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const halfMax = Math.max(b.w, b.h) / 2 || 50;
    W.api.xform(cp, W.api.tr(-cx, -cy));
    const sc = 100 / halfMax;
    W.api.xform(cp, W.api.sc(sc, sc, 0, 0));
    return { item: cp, origW: b.w, origH: b.h };
  }

  function pickSelectedAsFollower() {
    const W = getW();
    if (!W || !W.sel || !W.sel.size) return toast('Select any object on the canvas first to capture it as the Follower Shape.');
    const target = [...W.sel].find((it) => it.t === 'path') || [...W.sel][0];
    const norm = normalizeTemplate(W, target);
    if (!norm) return toast('Could not normalize selected shape.');
    state.pickedFollower = norm.item;
    state.pickedName = target.name || 'Picked Shape';
    state.followerSource = 'picked';
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Captured "${state.pickedName}" as Follower Shape! Now select any Host object and click + Follow Next Gen.`);
  }

  function getFollowerTemplate(W, hostItem) {
    if (state.followerSource === 'picked' && state.pickedFollower) {
      return { item: state.pickedFollower, name: state.pickedName || 'Follower' };
    }
    if (state.followerSource === 'stencil' && window.GeoStencils && window.GeoStencils.getActiveStencil) {
      const st = window.GeoStencils.getActiveStencil();
      const d = st.build(100);
      const sub = window.ABD_vector.parseD(d);
      return {
        item: { t: 'path', sub, fill: 'none', stroke: '#077568', sw: (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05, cap: 'round', join: 'round', name: st.name },
        name: st.name,
      };
    }
    // Default: 'self' — true self-similar geometric fractal (each object is followed by scaled copies of ITSELF!)
    const norm = normalizeTemplate(W, hostItem);
    return norm ? { item: norm.item, name: hostItem.name || 'Self' } : null;
  }

  // Run 1 generation of objects following all current host items
  function runOneGeneration(W, hostItems, genNum) {
    const created = [];
    const ratio = Math.max(0.08, Math.min(0.92, (state.scalePct || 38) / 100));
    const genCol = state.colorCycle ? GEN_COLORS[(genNum - 1) % GEN_COLORS.length] : null;
    let capped = false;

    for (let h = 0; h < hostItems.length; h++) {
      const host = hostItems[h];
      if (host.t !== 'path' || host.hide) continue;
      const hb = itemBounds(W, host);
      if (!hb) continue;
      const hcx = hb.x + hb.w / 2, hcy = hb.y + hb.h / 2;
      const hostRadius = Math.max(8, Math.max(hb.w, hb.h) / 2);
      const childRadius = Math.max(3, hostRadius * ratio);
      const tpl = getFollowerTemplate(W, host);
      if (!tpl) continue;

      const samples = sampleHostPath(host, state.count).filter((pt) => {
        if (state.side === 'all') return true;
        const dx = pt.x - hcx, dy = pt.y - hcy;
        if (state.side === 'top') return dy <= 0 && Math.abs(dy) >= Math.abs(dx) * 0.45;
        if (state.side === 'bottom') return dy >= 0 && Math.abs(dy) >= Math.abs(dx) * 0.45;
        if (state.side === 'right') return dx >= 0 && Math.abs(dx) >= Math.abs(dy) * 0.45;
        if (state.side === 'left') return dx <= 0 && Math.abs(dx) >= Math.abs(dy) * 0.45;
        return true;
      });

      for (let i = 0; i < samples.length; i++) {
        if (W.doc.items.length + created.length >= MAX_TOTAL_OBJECTS) { capped = true; break; }
        const pt = samples[i];
        let ox = pt.nx, oy = pt.ny;
        if ((pt.x - hcx) * ox + (pt.y - hcy) * oy < 0) { ox = -ox; oy = -oy; }
        const outDeg = (Math.atan2(oy, ox) * 180) / Math.PI;

        let shift = 0;
        if (state.placement === 'outside') shift = childRadius;
        else if (state.placement === 'inside') shift = -childRadius;
        const px = pt.x + ox * shift;
        const py = pt.y + oy * shift;

        let deg = 0;
        if (state.orient === 'outward') deg = outDeg + 90;
        else if (state.orient === 'inward') deg = outDeg - 90;
        else if (state.orient === 'tangent') deg = pt.ang + 90;
        deg += (state.lean || 0) + (state.twistPerGen || 0) * (genNum - 1);

        const child = clone(tpl.item);
        const sc = childRadius / 100;
        W.api.xform(child, W.api.sc(sc, sc, 0, 0));
        if (deg) W.api.xform(child, W.api.rot((deg * Math.PI) / 180, 0, 0));
        W.api.xform(child, W.api.tr(px, py));
        child.sw = Math.max(0.05, r2((host.sw != null ? host.sw : 0.05) * Math.pow(0.88, genNum - 1)));
        if (genCol) child.stroke = genCol;
        child.name = `Fractal G${genNum} · ${tpl.name} #${i + 1}`;
        child.fractalGen = genNum;
        if (window.GeoRecipe && i === 0) {
          const rec = window.GeoRecipe.makeRecipe('fractal-follow', `F_${genNum}(host → ${state.count}× ${tpl.name}, scale=${state.scalePct}%, ${state.placement})`, {
            gen: genNum, follower: tpl.name, count: state.count, scalePct: state.scalePct,
            placement: state.placement, orient: state.orient, lean: state.lean, twistPerGen: state.twistPerGen,
          }, `${px},${py},${childRadius},${deg}`);
          child.recipe = rec; child.rid = rec.rid; child.aid = rec.aid;
        }
        created.push(child);
      }
      if (capped) break;
    }
    return { created, capped };
  }

  function runFractal(numGens) {
    const W = getW();
    if (!W) return;
    let hosts = (W.sel && W.sel.size) ? [...W.sel].filter((it) => it.t === 'path' && !it.hide) : [];
    if (!hosts.length) {
      const last = (W.doc.items || []).slice().reverse().find((it) => it.t === 'path' && !it.hide);
      if (last) hosts = [last];
    }
    if (!hosts.length) return toast('Select or draw any host shape first.');

    const gens = Math.max(1, Math.min(4, Number(numGens) || 1));
    W.api.push();
    let currentHosts = hosts;
    let totalAdded = 0;
    let lastGenItems = [];
    let wasCapped = false;

    for (let g = 1; g <= gens; g++) {
      const nextGen = state.genCounter + 1;
      const res = runOneGeneration(W, currentHosts, nextGen);
      if (!res.created.length) break;
      state.genCounter = nextGen;
      W.doc.items.push(...res.created);
      totalAdded += res.created.length;
      lastGenItems = res.created;
      currentHosts = res.created; // Every generated object becomes the Host for the NEXT generation!
      if (res.capped) { wasCapped = true; break; }
    }

    if (lastGenItems.length) {
      // Auto-select the newest generation so clicking "+ Next Gen ↻" immediately continues fractaling!
      W.api.pick(lastGenItems);
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      toast(`Fractal Gen ${state.genCounter}: added ${totalAdded} editable follower object(s)${wasCapped ? ` (capped at ${MAX_TOTAL_OBJECTS} for 60fps)` : ''}! Click "+ Next Gen" to keep fractaling.`);
    }
  }

  function applyPreset(kind) {
    if (kind === 'self') {
      state.followerSource = 'self'; state.count = 6; state.scalePct = 36; state.generations = 2; state.placement = 'outside'; state.orient = 'outward'; state.lean = 0; state.twistPerGen = 0;
    } else if (kind === 'mandala') {
      state.followerSource = 'stencil'; state.count = 8; state.scalePct = 34; state.generations = 2; state.placement = 'outside'; state.orient = 'outward'; state.lean = 15; state.twistPerGen = 15;
    } else if (kind === 'inside') {
      state.followerSource = 'self'; state.count = 6; state.scalePct = 32; state.generations = 2; state.placement = 'inside'; state.orient = 'inward'; state.lean = 0; state.twistPerGen = 30;
    } else if (kind === 'chain') {
      state.followerSource = 'self'; state.count = 8; state.scalePct = 28; state.generations = 2; state.placement = 'on'; state.orient = 'tangent'; state.lean = 0; state.twistPerGen = 0;
    }
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    runFractal(state.generations);
  }

  function renderTab(body) {
    const W = getW();
    const selCount = (W && W.sel) ? W.sel.size : 0;
    const activeSt = (window.GeoStencils && window.GeoStencils.getActiveStencil) ? window.GeoStencils.getActiveStencil() : null;

    const secTop = document.createElement('div'); secTop.className = 'gc-sec';
    secTop.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>Recursive Object Fractal</span><span style="font:700 10px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">Host: ${selCount || 1} · Gen ${state.genCounter}</span></div>`
      + `<div style="font-size:10.5px;color:#b0bccb;line-height:1.35">Any object follows any object — and every created generation stays selected so you can keep fractaling infinitely!</div>`;

    const srcRow = document.createElement('div'); srcRow.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:4px;align-items:center;';
    srcRow.innerHTML = `
      <select id="gcf-src" class="gc-sel" style="height:25px;font-size:10.5px" title="Choose what shape follows along the Host object(s)">
        <option value="self"${state.followerSource === 'self' ? ' selected' : ''}>Follower: Same as Host (Self-Fractal)</option>
        <option value="picked"${state.followerSource === 'picked' ? ' selected' : ''}>Follower: Picked (${state.pickedName || 'None yet'})</option>
        <option value="stencil"${state.followerSource === 'stencil' ? ' selected' : ''}>Follower: Stencil (${activeSt ? activeSt.name : 'Teardrop'})</option>
      </select>
      <button type="button" class="gc-btn sm" id="gcf-pick" title="Capture currently selected canvas object as the Follower shape">⊕ Pick</button>
    `;
    secTop.appendChild(srcRow);
    srcRow.querySelector('#gcf-src').onchange = (e) => { state.followerSource = e.target.value; if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab(); };
    srcRow.querySelector('#gcf-pick').onclick = pickSelectedAsFollower;

    const secP = document.createElement('div'); secP.className = 'gc-sec';
    secP.innerHTML = `<div class="gc-sec-t">Fractal Growth &amp; Orientation</div>`;
    const g1 = document.createElement('div'); g1.className = 'gc-grid2';
    g1.innerHTML = `
      <label class="gc-field">Count / Host<input type="number" id="gcf-cnt" min="2" max="24" step="1" value="${state.count}"></label>
      <label class="gc-field">Scale Decay (%)<input type="number" id="gcf-sc" min="10" max="85" step="2" value="${state.scalePct}"></label>
      <label class="gc-field">Placement
        <select id="gcf-place">
          ${[['outside', 'Outside'], ['on', 'On Line'], ['inside', 'Inside']].map(([k, l]) => `<option value="${k}"${state.placement === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
      <label class="gc-field">Orientation
        <select id="gcf-ori">
          ${[['outward', 'Outward ⊥'], ['inward', 'Inward ⊥'], ['tangent', 'Tangent'], ['upright', 'Upright']].map(([k, l]) => `<option value="${k}"${state.orient === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
      <label class="gc-field">Lean (°)<input type="number" id="gcf-lean" min="-85" max="85" step="5" value="${state.lean}"></label>
      <label class="gc-field">Twist / Gen (°)<input type="number" id="gcf-tw" min="-90" max="90" step="5" value="${state.twistPerGen}"></label>
      <label class="gc-field">Generations<input type="number" id="gcf-gens" min="1" max="4" step="1" value="${state.generations}"></label>
      <label class="gc-field">Side Filter
        <select id="gcf-side">
          ${[['all', 'All Sides'], ['top', 'Top Only'], ['right', 'Right Only'], ['bottom', 'Bottom Only'], ['left', 'Left Only']].map(([k, l]) => `<option value="${k}"${state.side === k ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
      </label>
    `;
    secP.appendChild(g1);
    g1.querySelector('#gcf-cnt').onchange = (e) => { state.count = Math.max(2, Math.min(24, Number(e.target.value) || 6)); };
    g1.querySelector('#gcf-sc').onchange = (e) => { state.scalePct = Math.max(10, Math.min(85, Number(e.target.value) || 38)); };
    g1.querySelector('#gcf-place').onchange = (e) => { state.placement = e.target.value; };
    g1.querySelector('#gcf-ori').onchange = (e) => { state.orient = e.target.value; };
    g1.querySelector('#gcf-lean').onchange = (e) => { state.lean = Number(e.target.value) || 0; };
    g1.querySelector('#gcf-tw').onchange = (e) => { state.twistPerGen = Number(e.target.value) || 0; };
    g1.querySelector('#gcf-gens').onchange = (e) => { state.generations = Math.max(1, Math.min(4, Number(e.target.value) || 2)); };
    g1.querySelector('#gcf-side').onchange = (e) => { state.side = e.target.value; };

    const actRow = document.createElement('div'); actRow.className = 'gc-grid2';
    const bNext = document.createElement('button'); bNext.type = 'button'; bNext.id = 'gcf-next-gen'; bNext.className = 'gc-btn pri'; bNext.style.justifyContent = 'center';
    bNext.textContent = '+ Next Gen ↻';
    bNext.title = 'Generate 1 recursive follower layer around selected object(s), then select the new layer for the next step!';
    bNext.onclick = () => runFractal(1);
    const bRun = document.createElement('button'); bRun.type = 'button'; bRun.id = 'gcf-run-all'; bRun.className = 'gc-btn pri'; bRun.style.justifyContent = 'center';
    bRun.textContent = `❄ Run ${state.generations} Gens`;
    bRun.title = 'Cascade multiple recursive generations automatically!';
    bRun.onclick = () => runFractal(state.generations);
    actRow.append(bNext, bRun);

    const secPre = document.createElement('div'); secPre.className = 'gc-sec';
    secPre.innerHTML = `<div class="gc-sec-t">1-Click Fractal Presets</div>`;
    const pGrid = document.createElement('div'); pGrid.className = 'gc-grid2';
    [
      ['❄ Self-Fractal', 'self'],
      ['✿ Stencil Mandala', 'mandala'],
      ['◈ Inner Nest', 'inside'],
      ['◎ Chain Ring', 'chain'],
    ].forEach(([lbl, k]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm'; b.style.justifyContent = 'center';
      b.textContent = lbl; b.onclick = () => applyPreset(k); pGrid.appendChild(b);
    });
    secPre.appendChild(pGrid);

    body.append(secTop, secP, actRow, secPre);
  }

  window.GeoFractal = {
    state,
    pickSelectedAsFollower,
    runFractal,
    applyPreset,
    renderTab,
  };
})();

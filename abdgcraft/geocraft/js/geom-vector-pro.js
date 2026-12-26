/* GeoCraft Illustrator / VectorCraft Pro Line & Object Engine (js/geom-vector-pro.js)
 *  - Interactive Live Paint / Fill Spaces (click any enclosed space between lines/objects to turn it into a real editable vector shape!)
 *  - Interactive Knife Slice (drag a cut line across any objects/lines to slice them into separate selectable pieces!)
 *  - Node Subdivide (add midpoint nodes for morphing) & Simplify / Smooth
 *  - Separate Subpaths / Ungroup All (make every nested/compound SVG line individually selectable)
 *  - Illustrator-style Select By (Same Stroke, Same Fill, Same Weight, Open Lines, Closed Shapes, Invert)
 *  - Named Selection Groups (save & recall multi-object selection sets with 1 click)
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function getW() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  let activeMode = null; // 'paint' | 'knife' | 'wand' | null
  let overlayG = null, boundSv = null, hudEl = null;
  let knifePts = null;
  const savedGroups = []; // [{ name, items: Set }]
  let uidSeq = 1;
  const ensureUid = (it) => { if (!it._uid) it._uid = 'obj_' + (uidSeq++); return it._uid; };

  function svgPt(e) {
    const W = getW();
    if (!W || !W.sv) return { x: 0, y: 0 };
    const r = W.sv.getBoundingClientRect();
    const vb = W.sv.viewBox.baseVal;
    return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
  }

  function ptsToSmoothD(pts, closed) {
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

  function rdp(P, eps) {
    if (P.length < 3) return P;
    const a = P[0], b = P[P.length - 1];
    let m = 0, k = 0;
    const den = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    for (let i = 1; i < P.length - 1; i++) {
      const d = Math.abs((b[1] - a[1]) * P[i][0] - (b[0] - a[0]) * P[i][1] + b[0] * a[1] - b[1] * a[0]) / den;
      if (d > m) { m = d; k = i; }
    }
    return m > eps ? [...rdp(P.slice(0, k + 1), eps).slice(0, -1), ...rdp(P.slice(k), eps)] : [a, b];
  }

  // ------------------------------------------------------------------ 1. LIVE PAINT / FILL SPACES BETWEEN OBJECTS
  // Renders all visible paths as crisp barrier lines, flood-fills from click point, traces boundary -> editable cubic Bézier shape!
  function fillSpaceAtPoint(artX, artY) {
    const W = getW();
    if (!W || !W.doc || !W.doc.items.length) return toast('Draw overlapping shapes or lines first.');
    // Expand barrier bounds to include ALL shapes even when swept outside the 800×800 artboard!
    let [bx, by, bw, bh] = W.VB;
    let x0 = bx, y0 = by, x1 = bx + bw, y1 = by + bh;
    const allBb = W.api && W.api.bbOf ? W.api.bbOf(W.doc.items) : null;
    if (allBb) {
      x0 = Math.min(x0, allBb.x - 24); y0 = Math.min(y0, allBb.y - 24);
      x1 = Math.max(x1, allBb.x + allBb.w + 24); y1 = Math.max(y1, allBb.y + allBb.h + 24);
    }
    bx = x0; by = y0; bw = x1 - x0; bh = y1 - y0;
    const scale = Math.min(2, 1400 / Math.max(bw, bh));
    const cw = Math.max(64, Math.round(bw * scale));
    const ch = Math.max(64, Math.round(bh * scale));
    const sx = Math.round((artX - bx) * scale);
    const sy = Math.round((artY - by) * scale);
    if (sx < 1 || sx >= cw - 1 || sy < 1 || sy >= ch - 1) return toast('Click inside an enclosed space between shapes/lines.');

    // Build crisp barrier SVG (every path drawn with solid black stroke so all boundaries are watertight)
    const docSvg = window.ABD_vector.docSvg(W.doc);
    const barrierSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bx} ${by} ${bw} ${bh}" width="${cw}" height="${ch}">`
      + `<style>* { fill: none !important; stroke: #000000 !important; stroke-opacity: 1 !important; stroke-width: ${Math.max(2, 2.2 / scale)}px !important; }</style>`
      + docSvg + `</svg>`;

    const img = new Image();
    img.onload = () => {
      const cvs = document.createElement('canvas');
      cvs.width = cw; cvs.height = ch;
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      const data = ctx.getImageData(0, 0, cw, ch).data;

      const isBarrier = (x, y) => data[(y * cw + x) * 4] < 190;
      if (isBarrier(sx, sy)) return toast('Clicked directly on a line — click inside an open space between lines.');

      // Fast scanline flood-fill
      const visited = new Uint8Array(cw * ch);
      const stack = [sx, sy];
      let minX = sx, maxX = sx, minY = sy, maxY = sy, area = 0;
      let hitEdge = false;
      while (stack.length) {
        const y = stack.pop(), x = stack.pop();
        const idx = y * cw + x;
        if (visited[idx] || isBarrier(x, y)) continue;
        visited[idx] = 1;
        area++;
        if (x <= 0 || x >= cw - 1 || y <= 0 || y >= ch - 1) hitEdge = true;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (x > 0 && !visited[idx - 1]) stack.push(x - 1, y);
        if (x < cw - 1 && !visited[idx + 1]) stack.push(x + 1, y);
        if (y > 0 && !visited[idx - cw]) stack.push(x, y - 1);
        if (y < ch - 1 && !visited[idx + cw]) stack.push(x, y + 1);
      }
      if (area < 12) return toast('Enclosed space is too tiny to fill.');
      if (hitEdge) return toast('That space is not enclosed — surround it with lines or shapes first.');

      // Find top-most left-most filled pixel & run Moore-Neighbor contour tracing
      let startX = -1, startY = -1;
      outer: for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if (visited[y * cw + x]) { startX = x; startY = y; break outer; }
        }
      }
      if (startX < 0) return;

      const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      const contour = [];
      let cx = startX, cy = startY, dir = 7;
      const maxSteps = Math.min(20000, area * 4 + 200);
      for (let step = 0; step < maxSteps; step++) {
        contour.push([bx + cx / scale, by + cy / scale]);
        let found = false;
        const startDir = (dir + 5) % 8;
        for (let k = 0; k < 8; k++) {
          const nd = (startDir + k) % 8;
          const nx = cx + dirs[nd][0], ny = cy + dirs[nd][1];
          if (nx >= 0 && nx < cw && ny >= 0 && ny < ch && visited[ny * cw + nx]) {
            cx = nx; cy = ny; dir = nd; found = true; break;
          }
        }
        if (!found || (cx === startX && cy === startY && step > 3)) break;
      }
      if (contour.length < 4) return toast('Could not trace space boundary.');

      // Simplify & smooth into a clean editable Bézier vector shape!
      const simp = rdp(contour, 1.6);
      const d = ptsToSmoothD(simp, true);
      const sub = window.ABD_vector.parseD(d);
      if (!sub.length) return;
      const fillCol = (W.paint && W.paint.fill && W.paint.fill !== 'none') ? W.paint.fill : '#0d9488';
      const strokeCol = (W.paint && W.paint.stroke && W.paint.stroke !== 'none') ? W.paint.stroke : '#077568';
      W.api.push();
      const it = {
        t: 'path', sub,
        fill: fillCol, stroke: strokeCol, sw: (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05, op: 0.78,
        cap: 'round', join: 'round',
        name: `Filled Space (${Math.round((maxX - minX) / scale)}×${Math.round((maxY - minY) / scale)}px)`,
      };
      // Insert behind strokes or on top cleanly so user sees it immediately
      W.doc.items.push(it);
      W.api.pick([it]);
      toast(`Filled enclosed space as editable vector shape (${simp.length} nodes)!`);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(barrierSvg);
  }

  // ------------------------------------------------------------------ 2. INTERACTIVE KNIFE SLICE (Split Objects & Lines)
  function segIx(a, b, c, d) {
    const rX = b[0] - a[0], rY = b[1] - a[1], sX = d[0] - c[0], sY = d[1] - c[1];
    const den = rX * sY - rY * sX;
    if (Math.abs(den) < 1e-8) return null;
    const t = ((c[0] - a[0]) * sY - (c[1] - a[1]) * sX) / den;
    const u = ((c[0] - a[0]) * rY - (c[1] - a[1]) * rX) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { t, u, pt: [a[0] + t * rX, a[1] + t * rY] };
    return null;
  }

  function flattenSub(sp, stepPx = 2.5) {
    const s = sp.s, n = s.length;
    if (n < 2) return [];
    const segs = sp.c ? n : n - 1;
    const out = [];
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % n];
      const len = Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(a.ox - a.x, a.oy - a.y) + Math.hypot(b.ix - b.x, b.iy - b.y);
      const steps = Math.max(4, Math.min(36, Math.ceil(len / stepPx)));
      for (let j = 0; j < steps; j++) {
        const t = j / steps, u = 1 - t;
        out.push([
          u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
          u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
        ]);
      }
    }
    if (!sp.c) out.push([s[n - 1].x, s[n - 1].y]);
    return out;
  }

  function sliceObjectsWithKnife(kA, kB) {
    const W = getW();
    if (!W || !W.doc) return;
    const targets = W.sel.size ? [...W.sel].filter((x) => x.t === 'path') : W.doc.items.filter((x) => x.t === 'path' && !x.hide && !x.lock);
    if (!targets.length) return toast('No paths to slice.');

    const created = [];
    const toRemove = [];
    targets.forEach((it) => {
      let itemHit = false;
      const newSubs = [];
      (it.sub || []).forEach((sp) => {
        const pts = flattenSub(sp, 2.5);
        if (pts.length < 2) return;
        const n = pts.length, segs = sp.c ? n : n - 1;
        const cuts = [];
        for (let i = 0; i < segs; i++) {
          const hit = segIx(pts[i], pts[(i + 1) % n], kA, kB);
          if (hit) cuts.push({ segIdx: i, t: hit.t, pt: hit.pt });
        }
        if (!cuts.length) return;
        itemHit = true;
        // Split polyline at every cut
        const chains = [];
        let cur = [pts[0]];
        let ci = 0;
        for (let i = 0; i < segs; i++) {
          while (ci < cuts.length && cuts[ci].segIdx === i) {
            cur.push(cuts[ci].pt);
            if (cur.length >= 2) chains.push(cur);
            cur = [cuts[ci].pt];
            ci++;
          }
          cur.push(pts[(i + 1) % n]);
        }
        if (cur.length >= 2) chains.push(cur);
        // For closed shapes, merge first & last chain if they connect smoothly around index 0
        if (sp.c && chains.length >= 2) {
          const last = chains.pop();
          chains[0] = last.concat(chains[0].slice(1));
        }
        chains.forEach((ch) => {
          const simp = rdp(ch, 1.0);
          if (simp.length >= 2) newSubs.push({ d: ptsToSmoothD(simp, sp.c && cuts.length >= 2), closed: sp.c && cuts.length >= 2 });
        });
      });
      if (itemHit && newSubs.length) {
        toRemove.push(it);
        newSubs.forEach((ns, idx) => {
          const sub = window.ABD_vector.parseD(ns.d);
          if (!sub.length) return;
          created.push({
            t: 'path', sub,
            fill: ns.closed ? it.fill : 'none',
            stroke: (it.stroke && it.stroke !== 'none') ? it.stroke : '#077568',
            sw: Math.max(1.8, it.sw || 2),
            cap: 'round', join: 'round',
            name: `${it.name || 'Path'} Slice ${idx + 1}`,
          });
        });
      }
    });
    if (!created.length) return toast('Knife line did not cross any objects.');
    W.api.push();
    toRemove.forEach((it) => { const idx = W.doc.items.indexOf(it); if (idx >= 0) W.doc.items.splice(idx, 1); });
    created.forEach((c) => W.doc.items.push(c));
    W.api.pick(created);
    toast(`Knife sliced ${toRemove.length} object(s) into ${created.length} selectable pieces!`);
  }

  // ------------------------------------------------------------------ 3. NODE SUBDIVIDE (FOR MORPHING), SIMPLIFY & SEPARATE SUBPATHS
  function subdivideSelected() {
    const W = getW(); if (!W) return;
    const sel = [...W.sel].filter((x) => x.t === 'path');
    if (!sel.length) return toast('Select a line or shape first.');
    W.api.push();
    let added = 0;
    sel.forEach((it) => {
      it.sub.forEach((sp) => {
        const s = sp.s, n = s.length;
        if (n < 2) return;
        const out = [];
        const segs = sp.c ? n : n - 1;
        for (let i = 0; i < segs; i++) {
          const a = s[i], b = s[(i + 1) % n];
          // De Casteljau midpoint split at t=0.5
          const ab = [(a.x + a.ox) / 2, (a.y + a.oy) / 2];
          const bc = [(a.ox + b.ix) / 2, (a.oy + b.iy) / 2];
          const cd = [(b.ix + b.x) / 2, (b.iy + b.y) / 2];
          const abc = [(ab[0] + bc[0]) / 2, (ab[1] + bc[1]) / 2];
          const bcd = [(bc[0] + cd[0]) / 2, (bc[1] + cd[1]) / 2];
          const mid = [(abc[0] + bcd[0]) / 2, (abc[1] + bcd[1]) / 2];
          if (i === 0) out.push({ x: a.x, y: a.y, ix: a.ix, iy: a.iy, ox: ab[0], oy: ab[1] });
          else { out[out.length - 1].ox = ab[0]; out[out.length - 1].oy = ab[1]; }
          out.push({ x: mid[0], y: mid[1], ix: abc[0], iy: abc[1], ox: bcd[0], oy: bcd[1] });
          if (i === segs - 1 && !sp.c) out.push({ x: b.x, y: b.y, ix: cd[0], iy: cd[1], ox: b.ox, oy: b.oy });
          else if (i === segs - 1 && sp.c) { out[0].ix = cd[0]; out[0].iy = cd[1]; }
          else out.push({ x: b.x, y: b.y, ix: cd[0], iy: cd[1], ox: b.ox, oy: b.oy });
          added++;
        }
        sp.s = out;
      });
    });
    W.api.draw();
    toast(`Subdivided: added ${added} editable Bézier nodes (switch to Nodes A to morph!).`);
  }

  function simplifySelected() {
    const W = getW(); if (!W) return;
    const sel = [...W.sel].filter((x) => x.t === 'path');
    if (!sel.length) return toast('Select a path to simplify/smooth.');
    W.api.push();
    let before = 0, after = 0;
    sel.forEach((it) => {
      it.sub.forEach((sp) => {
        before += sp.s.length;
        const pts = flattenSub(sp, 2);
        const simp = rdp(pts, 3.2);
        if (simp.length >= (sp.c ? 3 : 2)) {
          const parsed = window.ABD_vector.parseD(ptsToSmoothD(simp, sp.c));
          if (parsed[0]) { sp.s = parsed[0].s; after += sp.s.length; }
        }
      });
    });
    W.api.draw();
    toast(`Simplified & smoothed path (${before} → ${after} clean Bézier nodes).`);
  }

  function separateSubpathsAndUngroup() {
    const W = getW(); if (!W) return;
    const sel = W.sel.size ? [...W.sel] : W.doc.items.slice();
    if (!sel.length) return;
    W.api.push();
    const out = [];
    sel.forEach((it) => {
      const idx = W.doc.items.indexOf(it);
      if (idx < 0) return;
      if (it.t === 'g' && it.kids && it.kids.length) {
        const kids = it.kids.map(clone);
        W.doc.items.splice(idx, 1, ...kids);
        out.push(...kids);
      } else if (it.t === 'path' && it.sub && it.sub.length > 1) {
        const pieces = it.sub.map((sp, k) => ({ ...clone(it), sub: [clone(sp)], name: `${it.name || 'Path'} Part ${k + 1}` }));
        W.doc.items.splice(idx, 1, ...pieces);
        out.push(...pieces);
      }
    });
    if (!out.length) return toast('Selected objects are already individual paths.');
    W.api.pick(out);
    toast(`Separated into ${out.length} individually selectable paths/objects!`);
  }

  // ------------------------------------------------------------------ 4. ILLUSTRATOR SELECT BY & NAMED SELECTION GROUPS
  function selectBy(kind) {
    const W = getW(); if (!W || !W.doc) return;
    const all = W.doc.items.filter((x) => !x.hide && !x.lock);
    const ref = [...W.sel][0];
    let picked = [];
    if (kind === 'all') picked = all;
    else if (kind === 'invert') picked = all.filter((x) => !W.sel.has(x));
    else if (kind === 'every2' || kind === 'every3') {
      const step = kind === 'every2' ? 2 : 3;
      const pool = W.sel.size > 1 ? all.filter((x) => W.sel.has(x)) : all;
      picked = pool.filter((_, idx) => idx % step === 1);
    } else if (kind === 'open') picked = all.filter((x) => x.t === 'path' && x.sub && x.sub.some((s) => !s.c));
    else if (kind === 'closed') picked = all.filter((x) => x.t === 'path' && x.sub && x.sub.every((s) => s.c));
    else if (kind === 'stroke') {
      if (!ref) return toast('Select a reference object first.');
      picked = all.filter((x) => x.stroke === ref.stroke);
    } else if (kind === 'fill') {
      if (!ref) return toast('Select a reference object first.');
      picked = all.filter((x) => x.fill === ref.fill);
    } else if (kind === 'weight') {
      if (!ref) return toast('Select a reference object first.');
      picked = all.filter((x) => Math.abs((x.sw || 0) - (ref.sw || 0)) < 0.2);
    }
    W.api.pick(picked);
    toast(`Selected ${picked.length} object(s) (${kind}).`);
  }

  function deleteEveryOther(step = 2) {
    const W = getW(); if (!W || !W.doc) return;
    const all = W.doc.items.filter((x) => !x.hide && !x.lock);
    const pool = W.sel.size > 1 ? all.filter((x) => W.sel.has(x)) : all;
    if (pool.length < 2) return toast('Need at least 2 shapes/segments to delete every other one.');
    const toDel = pool.filter((_, idx) => idx % step === 1);
    W.api.push();
    toDel.forEach((it) => { const idx = W.doc.items.indexOf(it); if (idx >= 0) W.doc.items.splice(idx, 1); });
    W.api.pick(pool.filter((_, idx) => idx % step !== 1));
    toast(`Deleted ${toDel.length} alternating object(s) (every ${step === 2 ? '2nd' : '3rd'}).`);
  }

  function saveSelectionGroup() {
    const W = getW(); if (!W || !W.sel.size) return toast('Select 1+ objects/lines first to save a Selection Group.');
    const name = `Group ${String.fromCharCode(65 + (savedGroups.length % 26))}${savedGroups.length >= 26 ? savedGroups.length : ''} (${W.sel.size})`;
    savedGroups.push({ name, items: new Set(W.sel) });
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
    toast(`Saved Selection Group "${name}"!`);
  }

  function recallSelectionGroup(idx) {
    const W = getW(), g = savedGroups[idx];
    if (!W || !g) return;
    const alive = [...g.items].filter((it) => W.doc.items.includes(it));
    W.api.pick(alive);
    toast(`Selected "${g.name}" (${alive.length} active objects).`);
  }

  // ------------------------------------------------------------------ 5. ILLUSTRATOR MAGIC WAND + MASTER-ANCHORED LAYERS & MERGE BELOW
  function magicWandAtPoint(artX, artY) {
    const W = getW(); if (!W || !W.doc) return;
    // Find nearest object to clicked point
    let hit = null, bestD = 36;
    W.doc.items.forEach((it) => {
      if (it.hide || it.lock) return;
      const b = W.api.bbOf([it]); if (!b) return;
      if (artX >= b.x - 8 && artX <= b.x + b.w + 8 && artY >= b.y - 8 && artY <= b.y + b.h + 8) {
        const d = Math.hypot(artX - (b.x + b.w / 2), artY - (b.y + b.h / 2));
        if (d < bestD || !hit) { bestD = d; hit = it; }
      }
    });
    if (!hit) return toast('Magic Wand: click on any shape or line to select all matching objects.');
    const refB = W.api.bbOf([hit]);
    const refDiag = refB ? Math.hypot(refB.w, refB.h) : 0;
    const matched = W.doc.items.filter((it) => {
      if (it.hide || it.lock) return false;
      const sameStroke = (it.stroke || 'none') === (hit.stroke || 'none');
      const sameFill = (it.fill || 'none') === (hit.fill || 'none');
      const sameSw = Math.abs((it.sw || 2) - (hit.sw || 2)) <= 0.6;
      const b = W.api.bbOf([it]);
      const diag = b ? Math.hypot(b.w, b.h) : 0;
      const simSize = refDiag > 0 ? Math.abs(diag - refDiag) / refDiag <= 0.22 : false;
      return (sameStroke && sameFill && sameSw) || (sameStroke && simSize);
    });
    W.api.pick(matched);
    toast(`🪄 Magic Wand selected ${matched.length} matching object(s)!`);
  }

  function setMasterShape() {
    const W = getW(); if (!W || !W.sel.size) return toast('Select a shape to designate as the Master Shape.');
    const master = [...W.sel][0];
    const uid = ensureUid(master);
    W.doc.items.forEach((it) => { if (it !== master && it.isMaster) delete it.isMaster; });
    master.isMaster = true;
    delete master.masterId;
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`★ Set "${master.name || 'Shape'}" as Master Shape (ID: ${uid}).`);
  }

  function anchorSelectedToMaster() {
    const W = getW(); if (!W || !W.sel.size) return toast('Select 1+ shapes/attempts to anchor to the Master Shape.');
    let master = W.doc.items.find((x) => x.isMaster);
    if (!master) {
      master = W.doc.items[0];
      if (!master) return;
      ensureUid(master);
      master.isMaster = true;
    }
    const mid = ensureUid(master);
    let n = 0;
    W.sel.forEach((it) => { if (it !== master) { ensureUid(it); it.masterId = mid; n++; } });
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`⚓ Anchored ${n} layer(s) under Master "${master.name || 'Shape'}".`);
  }

  function releaseFromMaster() {
    const W = getW(); if (!W || !W.sel.size) return;
    let n = 0;
    W.sel.forEach((it) => { if (it.masterId) { delete it.masterId; n++; } });
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Released ${n} layer(s) from Master anchor.`);
  }

  function mergeSelectedBelow() {
    const W = getW(); if (!W || !W.sel.size) return toast('Select a layer to merge with the layer directly below it.');
    const top = [...W.sel][0];
    const idx = W.doc.items.indexOf(top);
    if (idx <= 0) return toast('No layer below the selected object to merge into.');
    const below = W.doc.items[idx - 1];
    if (top.t !== 'path' || below.t !== 'path') return toast('Both layers must be vector paths to Merge Below.');
    W.api.push();
    const merged = clone(below);
    merged.sub = [...(below.sub || []), ...(top.sub || [])];
    merged.name = `${below.name || 'Layer'} + ${top.name || 'Merged'}`;
    W.doc.items.splice(idx - 1, 2, merged);
    W.api.pick([merged]);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`⬇ Merged "${top.name || 'Layer'}" into "${below.name || 'Below'}" (still editable & separable!).`);
  }

  // Non-Destructive Boolean-to-New-Layer Engine (keeps original math construction layers intact!)
  // Supports: 'xor-fill' (true compound evenodd XOR layer), 'exclude', 'unite', 'intersect', 'minus'
  function booleanToNewLayer(op, withFill = true) {
    const W = getW(); if (!W || !W.doc) return;
    const picked = [...W.sel].filter((x) => x.t === 'path');
    if (picked.length < 2) return toast('Select 2+ shapes/paths first (Shift+click or Select All).');
    const fillCol = withFill ? ((W.paint && W.paint.fill && W.paint.fill !== 'none') ? W.paint.fill : '#0d9488') : 'none';
    const strokeCol = (W.paint && W.paint.stroke && W.paint.stroke !== 'none') ? W.paint.stroke : '#077568';

    if (op === 'xor-fill') {
      // Combine all selected subpaths into a fresh non-destructive compound XOR layer (fill-rule="evenodd")
      W.api.push();
      const subs = [];
      picked.forEach((it) => (it.sub || []).forEach((sp) => subs.push(clone(sp))));
      const dStr = window.ABD_vector.pathD({ sub: subs });
      const rec = window.GeoRecipe
        ? window.GeoRecipe.makeRecipe('boolean-xor-layer', `XOR(evenodd, ${picked.length} shapes)`, { op: 'xor-fill', sources: picked.map((p) => p.name || 'Path') }, dStr)
        : null;
      const layer = {
        t: 'path', sub: subs,
        fill: fillCol, fo: 0.78, fr: 'evenodd',
        stroke: strokeCol, sw: (W.paint && W.paint.sw != null) ? W.paint.sw : 0.05, cap: 'round', join: 'round',
        name: `XOR Layer (${subs.length} comp)${rec ? ` #${rec.shortRid.slice(0, 6)}` : ''}`,
        recipe: rec || undefined, rid: rec ? rec.rid : undefined, aid: rec ? rec.aid : undefined,
      };
      W.doc.items.push(layer);
      W.api.pick([layer]);
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      return toast(`Created non-destructive XOR Fill Layer (${subs.length} vector components, originals kept)!`);
    }

    // Exact geometric Boolean ('exclude' | 'unite' | 'intersect' | 'minus') executed on CLONES so originals stay untouched!
    const clones = picked.map((p) => clone(p));
    W.api.push();
    clones.forEach((c) => W.doc.items.push(c));
    W.api.pick(clones);
    const beforeLen = W.doc.items.length;
    W.api.pathfind(op === 'subtract' ? 'minus' : op);
    const res = [...W.sel][0];
    if (res && res.t === 'path') {
      res.fill = fillCol;
      res.fo = withFill ? 0.78 : undefined;
      res.fr = 'evenodd';
      res.stroke = strokeCol;
      res.sw = Math.max(1.8, res.sw || 2);
      const dStr = window.ABD_vector.pathD(res);
      const rec = window.GeoRecipe
        ? window.GeoRecipe.makeRecipe(`boolean-${op}`, `${op.toUpperCase()}(${picked.length} shapes)`, { op, sources: picked.map((p) => p.name || 'Path') }, dStr)
        : null;
      res.name = `${op.toUpperCase()} Layer (${(res.sub || []).length} out)${rec ? ` #${rec.shortRid.slice(0, 6)}` : ''}`;
      if (rec) { res.recipe = rec; res.rid = rec.rid; res.aid = rec.aid; }
      W.api.draw();
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      toast(`Created ${op.toUpperCase()} Vector Layer (${(res.sub || []).length} component(s), originals preserved)!`);
    } else if (W.doc.items.length >= beforeLen) {
      toast(`Boolean ${op} produced empty result.`);
    }
  }

  function toggleXorFillRule() {
    const W = getW(); if (!W || !W.sel.size) return toast('Select a layer to toggle XOR (evenodd) fill rule.');
    W.api.push();
    let mode = 'evenodd';
    W.sel.forEach((it) => {
      if (it.t !== 'path') return;
      it.fr = it.fr === 'evenodd' ? 'nonzero' : 'evenodd';
      mode = it.fr;
      if (!it.fill || it.fill === 'none') { it.fill = '#0d9488'; it.fo = 0.75; }
    });
    W.api.draw();
    toast(`Switched Fill Rule → ${mode === 'evenodd' ? 'XOR (evenodd)' : 'Solid (nonzero)'}.`);
  }

  // ------------------------------------------------------------------ Interactive Mode Overlay & HUD
  function ensureOverlay() {
    const W = getW(); if (!W || !W.sv) return null;
    if (overlayG && overlayG.isConnected) return overlayG;
    overlayG = document.createElementNS(NS, 'g');
    overlayG.id = 'gc-vpro-layer';
    W.sv.appendChild(overlayG);
    return overlayG;
  }

  function bindEvents() {
    const W = getW(); if (!W || !W.sv || boundSv === W.sv) return;
    boundSv = W.sv;
    W.sv.addEventListener('pointerdown', (e) => {
      if (!activeMode || e.button !== 0) return;
      e.stopPropagation(); e.preventDefault();
      const p = svgPt(e);
      if (activeMode === 'paint') {
        fillSpaceAtPoint(p.x, p.y);
      } else if (activeMode === 'wand') {
        magicWandAtPoint(p.x, p.y);
      } else if (activeMode === 'knife') {
        knifePts = [p, p];
        renderOverlay();
      }
    }, true);
    W.sv.addEventListener('pointermove', (e) => {
      if (activeMode !== 'knife' || !knifePts) return;
      e.stopPropagation();
      knifePts[1] = svgPt(e);
      renderOverlay();
    }, true);
    W.sv.addEventListener('pointerup', (e) => {
      if (activeMode !== 'knife' || !knifePts) return;
      e.stopPropagation();
      const a = [knifePts[0].x, knifePts[0].y], b = [knifePts[1].x, knifePts[1].y];
      knifePts = null;
      renderOverlay();
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 8) sliceObjectsWithKnife(a, b);
    }, true);
  }

  function renderOverlay() {
    const g = ensureOverlay(); if (!g) return;
    const W = getW(); if (!W) return;
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    if (activeMode === 'knife' && knifePts) {
      g.innerHTML = `<line x1="${r2(knifePts[0].x)}" y1="${r2(knifePts[0].y)}" x2="${r2(knifePts[1].x)}" y2="${r2(knifePts[1].y)}" stroke="#fb7185" stroke-width="${2.2 * u}" stroke-dasharray="${5 * u} ${3 * u}" pointer-events="none"/>`
        + `<circle cx="${r2(knifePts[0].x)}" cy="${r2(knifePts[0].y)}" r="${4 * u}" fill="#fb7185" pointer-events="none"/>`
        + `<circle cx="${r2(knifePts[1].x)}" cy="${r2(knifePts[1].y)}" r="${4 * u}" fill="#fbbf24" pointer-events="none"/>`;
    } else {
      g.innerHTML = '';
    }
  }

  function setMode(mode) {
    activeMode = (activeMode === mode) ? null : mode;
    if (activeMode) {
      if (window.GeomVirtualTools && window.GeomVirtualTools.state.active) window.GeomVirtualTools.setTool(null);
      if (window.GeoCut && window.GeoCut.isTrimActive()) window.GeoCut.setTrimMode(false);
    }
    bindEvents();
    const W = getW();
    if (W && W.sv) W.sv.style.cursor = activeMode ? 'crosshair' : '';
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'gc-vpro-hud';
      hudEl.style.cssText = 'position:fixed;bottom:36px;left:50%;transform:translateX(-50%);z-index:645;background:#2f3743;color:#eef2f7;border:1px solid #22d3ee;border-radius:9px;padding:7px 12px;display:none;align-items:center;gap:8px;box-shadow:0 14px 34px rgba(0,0,0,.46);font:11.5px system-ui';
      document.body.appendChild(hudEl);
    }
    if (activeMode) {
      hudEl.style.display = 'flex';
      const title = activeMode === 'paint' ? '🖌 Live Paint — Fill Spaces' : activeMode === 'wand' ? '🪄 Magic Wand Active' : '🔪 Knife Slice Active';
      const tip = activeMode === 'paint'
        ? 'Click inside ANY enclosed space between lines or shapes to turn it into a filled editable vector shape!'
        : activeMode === 'wand'
          ? 'Click ANY shape or line to select all objects with matching color, stroke weight, or size!'
          : 'Drag a cut line across ANY objects or lines to slice them into separate selectable pieces!';
      hudEl.innerHTML = `<strong style="color:#22d3ee">${title}</strong><span style="color:#d5dfeb">${tip}</span><button type="button" class="gc-btn pri" id="gc-vpro-done">✓ Done</button>`;
      hudEl.querySelector('#gc-vpro-done').onclick = () => setMode(null);
      toast(title);
    } else {
      hudEl.style.display = 'none';
      knifePts = null;
      renderOverlay();
    }
    if (window.GeoCraft && window.GeoCraft.renderRibbon) window.GeoCraft.renderRibbon();
  }

  window.GeoVectorPro = {
    setMode,
    getMode: () => activeMode,
    fillSpaceAtPoint,
    subdivideSelected,
    simplifySelected,
    separateSubpathsAndUngroup,
    selectBy,
    deleteEveryOther,
    saveSelectionGroup,
    recallSelectionGroup,
    getGroups: () => savedGroups,
    magicWandAtPoint,
    setMasterShape,
    anchorSelectedToMaster,
    releaseFromMaster,
    mergeSelectedBelow,
    booleanToNewLayer,
    toggleXorFillRule,
  };
})();

/* GeoCraft Precision Vector Cutting, Pixel-Accurate Trimming, Endpoint Welding & Stroke Expansion (js/geom-cut.js)
 * Turns strokes, arcs, circles, and shapes into cuttable, trimmable, mergeable vector geometry:
 *   1. Interactive CAD Trim Tool (✂ Trim): highlights all exact path intersections & sub-segments on canvas;
 *      Click = snip/delete that exact segment; Shift+Click = isolate & keep ONLY that arch as a standalone path!
 *   2. Split at Intersections: breaks overlapping shapes/lines into individual selectable arcs/segments.
 *   3. Exact Pixel Trim (Start px / End px): live arch extraction from any curve down to 1-pixel accuracy.
 *   4. Join / Weld Endpoints: stitches open arcs/segments into continuous paths & closed fillable shapes.
 *   5. Expand Stroke → Vector Outline: converts stroked lines/arcs into closed cuttable/mergeable vector outlines.
 *   6. Quick Arch Transform: Flip H, Flip V, Copy + Rotate by exact angle, and Reverse Path.
 * 100% offline. */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const r2 = (v) => Math.round(v * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function getState() { return window.ABD_vector && window.ABD_vector.state; }
  function toast(msg) { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(msg); }

  // ------------------------------------------------------------------ Polyline Flattening & Smooth Cubic Reconstruction
  function flattenSubpath(sp, tol = 0.8) {
    const s = sp.s, n = s.length;
    if (n < 2) return [];
    const segs = sp.c ? n : n - 1;
    const pts = [[s[0].x, s[0].y]];
    for (let i = 0; i < segs; i++) {
      const a = s[i], b = s[(i + 1) % n];
      const curvy = !(a.ox === a.x && a.oy === a.y && b.ix === b.x && b.iy === b.y);
      if (!curvy) {
        pts.push([b.x, b.y]);
      } else {
        const len = Math.hypot(a.ox - a.x, a.oy - a.y) + Math.hypot(b.ix - a.ox, b.iy - a.oy) + Math.hypot(b.x - b.ix, b.y - b.iy);
        const k = Math.max(4, Math.min(80, Math.ceil(len / Math.max(0.5, tol))));
        for (let j = 1; j <= k; j++) {
          const t = j / k, u = 1 - t;
          pts.push([
            u * u * u * a.x + 3 * u * u * t * a.ox + 3 * u * t * t * b.ix + t * t * t * b.x,
            u * u * u * a.y + 3 * u * u * t * a.oy + 3 * u * t * t * b.iy + t * t * t * b.y,
          ]);
        }
      }
    }
    return pts;
  }

  function polyLen(pts) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return L;
  }

  // Douglas-Peucker simplify so trimmed curves stay light & cleanly editable
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    const a = pts[0], b = pts[pts.length - 1];
    let maxD = 0, idx = 0;
    const dx = b[0] - a[0], dy = b[1] - a[1], den = Math.hypot(dx, dy) || 1;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / den;
      if (d > maxD) { maxD = d; idx = i; }
    }
    return maxD > eps ? [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)] : [a, b];
  }

  function ptsToSmoothD(pts, closed) {
    if (pts.length < 2) return '';
    const simp = rdp(pts, 0.35);
    if (simp.length < 2) return '';
    if (simp.length === 2) return `M${r2(simp[0][0])} ${r2(simp[0][1])}L${r2(simp[1][0])} ${r2(simp[1][1])}`;
    const n = simp.length;
    const q = (i) => closed ? simp[(i + n) % n] : simp[Math.max(0, Math.min(n - 1, i))];
    let d = `M${r2(simp[0][0])} ${r2(simp[0][1])}`;
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2);
      // Keep sharp corners sharp if turn angle > 52 deg
      const v1x = b[0] - a[0], v1y = b[1] - a[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
      const v3x = e[0] - c[0], v3y = e[1] - c[1];
      const dot1 = (v1x * v2x + v1y * v2y) / ((Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1);
      const dot2 = (v2x * v3x + v2y * v3y) / ((Math.hypot(v2x, v2y) * Math.hypot(v3x, v3y)) || 1);
      const c1x = dot1 < 0.62 ? b[0] : b[0] + (c[0] - a[0]) / 6;
      const c1y = dot1 < 0.62 ? b[1] : b[1] + (c[1] - a[1]) / 6;
      const c2x = dot2 < 0.62 ? c[0] : c[0] - (e[0] - b[0]) / 6;
      const c2y = dot2 < 0.62 ? c[1] : c[1] - (e[1] - b[1]) / 6;
      d += `C${r2(c1x)} ${r2(c1y)} ${r2(c2x)} ${r2(c2y)} ${r2(c[0])} ${r2(c[1])}`;
    }
    return closed ? d + 'Z' : d;
  }

  // Exact segment-segment intersection
  function segIntersect(a, b, c, d) {
    const rX = b[0] - a[0], rY = b[1] - a[1];
    const sX = d[0] - c[0], sY = d[1] - c[1];
    const den = rX * sY - rY * sX;
    if (Math.abs(den) < 1e-10) return null;
    const t = ((c[0] - a[0]) * sY - (c[1] - a[1]) * sX) / den;
    const u = ((c[0] - a[0]) * rY - (c[1] - a[1]) * rX) / den;
    if (t >= 1e-5 && t <= 1 - 1e-5 && u >= 1e-5 && u <= 1 - 1e-5) {
      return { t, u, x: a[0] + t * rX, y: a[1] + t * rY };
    }
    return null;
  }

  // Slice a polyline from arc-length s0 to s1 (in px)
  function slicePolylineByDist(pts, s0, s1) {
    if (pts.length < 2) return [];
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1] || 0;
    const a = Math.max(0, Math.min(total, s0));
    const b = Math.max(a, Math.min(total, s1));
    if (b - a < 0.5) return [];
    const ptAt = (dist) => {
      let k = 0;
      while (k < cum.length - 2 && cum[k + 1] < dist) k++;
      const seg = (cum[k + 1] - cum[k]) || 1, f = (dist - cum[k]) / seg;
      return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
    };
    const out = [ptAt(a)];
    for (let i = 1; i < pts.length - 1; i++) {
      if (cum[i] > a + 0.05 && cum[i] < b - 0.05) out.push(pts[i]);
    }
    out.push(ptAt(b));
    return out;
  }

  // ------------------------------------------------------------------ Compute All Intersections & Cuttable Segments Across Canvas
  let trimAtGridGuides = true;  // Cut at background grid lines, (0,0) axes & margin guides too!
  let trimKeepOnlyMode = false; // 1-click Keep ONLY Single Arc mode (without needing Shift)

  function computeCutMap(items, opts) {
    const includeGuides = !!(opts && opts.includeGridGuides);
    const chains = [];
    items.forEach((it, itemIdx) => {
      if (it.t !== 'path' || it.hide || it.lock) return;
      it.sub.forEach((sp, subIdx) => {
        const pts = flattenSubpath(sp, 1.0);
        if (pts.length < 2) return;
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
        pts.forEach(([x, y]) => { if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; });
        chains.push({ it, itemIdx, subIdx, sp, closed: !!sp.c, pts, cum, total: cum[cum.length - 1] || 0, bb: [minX, minY, maxX, maxY], cuts: [] });
      });
    });

    const ixPts = [];
    const guidePts = [];
    for (let i = 0; i < chains.length; i++) {
      const A = chains[i];
      for (let j = i; j < chains.length; j++) {
        const B = chains[j];
        if (A.bb[2] < B.bb[0] - 1 || B.bb[2] < A.bb[0] - 1 || A.bb[3] < B.bb[1] - 1 || B.bb[3] < A.bb[1] - 1) continue;
        for (let ai = 0; ai < A.pts.length - 1; ai++) {
          const bStart = (i === j) ? ai + 2 : 0;
          for (let bi = bStart; bi < B.pts.length - 1; bi++) {
            if (i === j && ai === 0 && bi === A.pts.length - 2 && A.closed) continue;
            const hit = segIntersect(A.pts[ai], A.pts[ai + 1], B.pts[bi], B.pts[bi + 1]);
            if (hit) {
              const dA = A.cum[ai] + hit.t * (A.cum[ai + 1] - A.cum[ai]);
              const dB = B.cum[bi] + hit.u * (B.cum[bi + 1] - B.cum[bi]);
              A.cuts.push(dA);
              B.cuts.push(dB);
              ixPts.push([hit.x, hit.y]);
            }
          }
        }
        // Also detect tangent / vertex-to-edge touches (e.g. Hexagon corners touching a circumscribed Circle!)
        if (i !== j) {
          const checkTouches = (src, dst) => {
            const verts = src.sp.s || [];
            for (let vi = 0; vi < verts.length; vi++) {
              const vx = verts[vi].x, vy = verts[vi].y;
              if (vx < dst.bb[0] - 2.5 || vx > dst.bb[2] + 2.5 || vy < dst.bb[1] - 2.5 || vy > dst.bb[3] + 2.5) continue;
              let bestD = 2.2, bestDistDst = -1, bestPt = null;
              for (let di = 0; di < dst.pts.length - 1; di++) {
                const ax = dst.pts[di][0], ay = dst.pts[di][1], bx = dst.pts[di + 1][0], by = dst.pts[di + 1][1];
                const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
                const t = Math.max(0, Math.min(1, ((vx - ax) * dx + (vy - ay) * dy) / l2));
                const px = ax + t * dx, py = ay + t * dy;
                const dist = Math.hypot(vx - px, vy - py);
                if (dist < bestD) { bestD = dist; bestDistDst = dst.cum[di] + t * (dst.cum[di + 1] - dst.cum[di]); bestPt = [px, py]; }
              }
              if (bestDistDst >= 0) {
                // Find arc-length on src nearest to (vx, vy)
                let bestSD = 1e9, bestDistSrc = 0;
                for (let si = 0; si < src.pts.length; si++) {
                  const d = Math.hypot(src.pts[si][0] - vx, src.pts[si][1] - vy);
                  if (d < bestSD) { bestSD = d; bestDistSrc = src.cum[si]; }
                }
                src.cuts.push(bestDistSrc);
                dst.cuts.push(bestDistDst);
                ixPts.push(bestPt);
              }
            }
          };
          checkTouches(A, B);
          checkTouches(B, A);
        }
      }
    }

    // Also cut where any path crosses Background Grid Lines, Movable (0,0) Axes & Margin Guides!
    if (includeGuides && chains.length) {
      const W = getState();
      const gi = (window.GeoCraft && window.GeoCraft.getGridInfo) ? window.GeoCraft.getGridInfo() : { gridMode: 'square', gridStep: 40, originX: 0, originY: 0, marginPx: 40 };
      const vb = W ? W.VB : [0, 0, 1600, 1600];
      const vLines = new Set([gi.originX, vb[0] + vb[2] / 2]);
      const hLines = new Set([gi.originY, vb[1] + vb[3] / 2]);
      if (gi.marginPx > 0) {
        vLines.add(vb[0] + gi.marginPx); vLines.add(vb[0] + vb[2] - gi.marginPx);
        hLines.add(vb[1] + gi.marginPx); hLines.add(vb[1] + vb[3] - gi.marginPx);
      }
      const step = (gi.gridMode !== 'none' && gi.gridStep >= 10) ? gi.gridStep : 0;
      chains.forEach((ch) => {
        const xs = new Set(vLines), ys = new Set(hLines);
        if (step) {
          for (let gx = Math.floor(ch.bb[0] / step) * step; gx <= ch.bb[2] + step; gx += step) xs.add(gx);
          for (let gy = Math.floor(ch.bb[1] / step) * step; gy <= ch.bb[3] + step; gy += step) ys.add(gy);
        }
        const xArr = [...xs].filter((x) => x >= ch.bb[0] - 0.5 && x <= ch.bb[2] + 0.5);
        const yArr = [...ys].filter((y) => y >= ch.bb[1] - 0.5 && y <= ch.bb[3] + 0.5);
        for (let ai = 0; ai < ch.pts.length - 1; ai++) {
          const [x1, y1] = ch.pts[ai], [x2, y2] = ch.pts[ai + 1];
          const segLen = ch.cum[ai + 1] - ch.cum[ai];
          if (segLen < 1e-6) continue;
          const dx = x2 - x1, dy = y2 - y1;
          if (Math.abs(dx) > 1e-6) {
            for (let xi = 0; xi < xArr.length; xi++) {
              const gx = xArr[xi];
              if ((x1 - gx) * (x2 - gx) <= 0) {
                const t = (gx - x1) / dx;
                if (t >= 0 && t <= 1) {
                  ch.cuts.push(ch.cum[ai] + t * segLen);
                  guidePts.push([gx, y1 + t * dy]);
                }
              }
            }
          }
          if (Math.abs(dy) > 1e-6) {
            for (let yi = 0; yi < yArr.length; yi++) {
              const gy = yArr[yi];
              if ((y1 - gy) * (y2 - gy) <= 0) {
                const t = (gy - y1) / dy;
                if (t >= 0 && t <= 1) {
                  ch.cuts.push(ch.cum[ai] + t * segLen);
                  guidePts.push([x1 + t * dx, gy]);
                }
              }
            }
          }
        }
      });
    }

    // Build discrete sub-segments between consecutive intersection cuts
    const segments = [];
    chains.forEach((ch) => {
      const uniq = [];
      ch.cuts.sort((a, b) => a - b).forEach((d) => {
        if (!uniq.length || d - uniq[uniq.length - 1] > 1.2) uniq.push(d);
      });
      if (!uniq.length) {
        segments.push({ chain: ch, segIdx: 0, s0: 0, s1: ch.total, pts: ch.pts, closed: ch.closed, whole: true });
        return;
      }
      if (ch.closed) {
        for (let k = 0; k < uniq.length; k++) {
          const a = uniq[k], b = uniq[(k + 1) % uniq.length];
          let segPts;
          if (k < uniq.length - 1) {
            segPts = slicePolylineByDist(ch.pts, a, b);
          } else {
            const tail = slicePolylineByDist(ch.pts, a, ch.total);
            const head = slicePolylineByDist(ch.pts, 0, b);
            segPts = tail.concat(head.slice(1));
          }
          if (segPts.length >= 2) segments.push({ chain: ch, segIdx: k, s0: a, s1: b, pts: segPts, closed: false, whole: false });
        }
      } else {
        const stops = [0, ...uniq.filter((d) => d > 1 && d < ch.total - 1), ch.total];
        for (let k = 0; k < stops.length - 1; k++) {
          const segPts = slicePolylineByDist(ch.pts, stops[k], stops[k + 1]);
          if (segPts.length >= 2) segments.push({ chain: ch, segIdx: k, s0: stops[k], s1: stops[k + 1], pts: segPts, closed: false, whole: false });
        }
      }
    });

    return { chains, segments, ixPts, guidePts };
  }

  // ------------------------------------------------------------------ Interactive On-Canvas CAD Trim Mode (✂ Trim)
  let trimActive = false;
  let trimMap = null;
  let trimLayer = null;
  let trimHud = null;

  function ensureTrimLayer() {
    const W = getState();
    if (!W || !W.sv) return null;
    if (trimLayer && trimLayer.isConnected) return trimLayer;
    trimLayer = document.createElementNS(NS, 'g');
    trimLayer.id = 'gc-trim-layer';
    W.sv.appendChild(trimLayer);
    return trimLayer;
  }

  function renderTrimOverlay() {
    const g = ensureTrimLayer();
    const W = getState();
    if (!g || !W) return;
    if (!trimActive) { g.innerHTML = ''; return; }
    if (W.sv.lastChild !== g) W.sv.appendChild(g);
    const u = W.sv.viewBox.baseVal.width / (W.sv.clientWidth || 800) || 1;
    trimMap = computeCutMap(W.doc.items, { includeGridGuides: trimAtGridGuides });
    let html = '';

    // Highlight every cuttable segment (hover turns crimson for snip, or bright emerald for Keep-Only-Arc!)
    const hovColor = trimKeepOnlyMode ? 'rgba(16,185,129,0.82)' : 'rgba(225,29,72,0.75)';
    trimMap.segments.forEach((seg, idx) => {
      const d = 'M' + seg.pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L');
      const slen = r2(polyLen(seg.pts));
      html += `<path data-trim-seg="${idx}" d="${d}" fill="none" stroke="rgba(13,148,136,0.22)" stroke-width="${11 * u}" stroke-linecap="round" style="cursor:crosshair"><title>${trimKeepOnlyMode ? `Click = KEEP ONLY this single arc (${slen}px)` : `Click = Snip/Remove (${slen}px) · Shift+Click = Keep ONLY this arc`}</title></path>`;
    });
    // Render crisp cyan dots where curves cross background grid lines / axes / margin guides
    (trimMap.guidePts || []).forEach(([x, y]) => {
      html += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${3.2 * u}" fill="#38bdf8" stroke="#0f172a" stroke-width="${0.9 * u}" pointer-events="none"/>`;
    });
    // Render crisp amber dots where objects cross or touch each other
    trimMap.ixPts.forEach(([x, y]) => {
      html += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${4.4 * u}" fill="#f59e0b" stroke="#0f172a" stroke-width="${1.1 * u}" pointer-events="none"/>`;
    });
    g.innerHTML = html;

    // Live hover highlight
    g.querySelectorAll('[data-trim-seg]').forEach((el) => {
      el.onmouseenter = () => { el.setAttribute('stroke', hovColor); };
      el.onmouseleave = () => { el.setAttribute('stroke', 'rgba(13,148,136,0.22)'); };
      el.onpointerdown = (e) => {
        e.stopPropagation();
        e.preventDefault();
        const seg = trimMap.segments[+el.getAttribute('data-trim-seg')];
        if (!seg) return;
        if (e.altKey) {
          applySegmentTrim(seg, true);
          setTrimMode(false);
          const W2 = getState();
          if (W2 && W2.api.setTool) W2.api.setTool('a');
          toast('Segment isolated in Direct Node Editor (A) — drag handles to bend/modify!');
        } else {
          applySegmentTrim(seg, trimKeepOnlyMode || e.shiftKey);
        }
      };
    });
  }

  function applySegmentTrim(targetSeg, keepOnly) {
    const W = getState();
    if (!W || !trimMap) return;
    const ch = targetSeg.chain;
    const siblings = trimMap.segments.filter((s) => s.chain === ch);
    const kept = keepOnly ? [targetSeg] : siblings.filter((s) => s !== targetSeg);

    W.api.push();
    const orig = ch.it;
    const newItems = kept.map((seg, k) => {
      const d = ptsToSmoothD(seg.pts, seg.closed);
      const sub = window.ABD_vector.parseD(d);
      return {
        t: 'path',
        sub,
        fill: seg.closed ? (orig.fill || 'none') : 'none',
        stroke: (orig.stroke && orig.stroke !== 'none') ? orig.stroke : (orig.fill && orig.fill !== 'none' ? orig.fill : '#077568'),
        sw: orig.sw != null ? orig.sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05),
        cap: 'round',
        join: 'round',
        name: keepOnly ? `Kept Arch (${r2(polyLen(seg.pts))}px)` : `${orig.name || 'Path'} part ${k + 1}`,
      };
    }).filter((x) => x.sub && x.sub.length);

    // Replace that subpath (or whole item if single subpath)
    if (orig.sub.length <= 1) {
      const idx = W.doc.items.indexOf(orig);
      if (idx >= 0) W.doc.items.splice(idx, 1, ...newItems);
    } else {
      orig.sub.splice(ch.subIdx, 1);
      W.doc.items.push(...newItems);
    }
    W.api.pick(newItems);
    renderTrimOverlay();
    toast(keepOnly ? `Isolated arch (${r2(polyLen(targetSeg.pts))} px) as standalone editable path!` : `Trimmed segment cleanly (${newItems.length} kept).`);
  }

  function setTrimMode(on) {
    trimActive = (on == null) ? !trimActive : !!on;
    if (trimActive && window.GeomVirtualTools && window.GeomVirtualTools.state.active) {
      window.GeomVirtualTools.setTool(null);
    }
    const btn = document.getElementById('gc-trim-btn');
    if (btn) btn.classList.toggle('pri', trimActive);
    if (!trimHud) {
      trimHud = document.createElement('div');
      trimHud.id = 'gc-trim-hud';
      trimHud.style.cssText = 'position:fixed;bottom:34px;left:50%;transform:translateX(-50%);z-index:640;background:#1a2028;color:#f1f5f9;border:1px solid #e11d48;border-radius:9px;padding:7px 12px;display:none;align-items:center;gap:8px;box-shadow:0 14px 34px rgba(0,0,0,.52);font:11.5px system-ui';
      document.body.appendChild(trimHud);
    }
    if (trimActive) {
      const renderTrimHud = () => {
        trimHud.style.display = 'flex';
        trimHud.innerHTML = `<span style="color:#fda4af;font-weight:700;cursor:move" id="gc-trim-hd">✂ Precision Trim</span>`
          + `<button type="button" class="gc-btn sm gc-trim-body${trimAtGridGuides ? ' pri' : ''}" id="gc-trim-grid" title="Cut curves where they cross background grid lines, (0,0) axes &amp; margin guides">⊞ Grid &amp; Guides: ${trimAtGridGuides ? 'ON' : 'OFF'}</button>`
          + `<button type="button" class="gc-btn sm gc-trim-body${trimKeepOnlyMode ? ' pri' : ''}" id="gc-trim-keep" title="1-click any sub-arc between two cut points to KEEP ONLY that single arc">${trimKeepOnlyMode ? '✦ Keep ONLY Arc: ON' : '✂ Snip Tail Mode'}</button>`
          + `<button type="button" class="gc-btn sm gc-trim-body" id="gc-trim-split">Split All</button>`
          + `<button type="button" class="gc-btn sm" id="gc-trim-min" title="Minimize / Expand">—</button>`
          + `<button type="button" class="gc-btn sm pri" id="gc-trim-done">✓ Done</button>`;
        trimHud.querySelector('#gc-trim-grid').onclick = () => { trimAtGridGuides = !trimAtGridGuides; renderTrimOverlay(); renderTrimHud(); };
        trimHud.querySelector('#gc-trim-keep').onclick = () => { trimKeepOnlyMode = !trimKeepOnlyMode; renderTrimOverlay(); renderTrimHud(); };
        trimHud.querySelector('#gc-trim-split').onclick = () => splitSelectedAtIntersections();
        trimHud.querySelector('#gc-trim-done').onclick = () => setTrimMode(false);
        let tMin = false;
        trimHud.querySelector('#gc-trim-min').onclick = (e) => {
          tMin = !tMin;
          e.target.textContent = tMin ? '▢' : '—';
          trimHud.querySelectorAll('.gc-trim-body').forEach((el) => { el.style.display = tMin ? 'none' : ''; });
        };
      };
      renderTrimHud();
      renderTrimOverlay();
      const gCnt = trimMap && trimMap.guidePts ? trimMap.guidePts.length : 0;
      toast(`Trim ready: ${trimMap ? trimMap.ixPts.length : 0} object crossing(s) + ${gCnt} grid/guide cut point(s).`);
    } else {
      trimHud.style.display = 'none';
      if (trimLayer) trimLayer.innerHTML = '';
    }
  }

  // ------------------------------------------------------------------ Split Selected (or All) at Every Intersection
  function splitSelectedAtIntersections() {
    const W = getState();
    if (!W) return;
    const map = computeCutMap(W.doc.items);
    const selSet = W.sel.size ? W.sel : new Set(W.doc.items.filter((x) => x.t === 'path'));
    const targets = map.chains.filter((ch) => selSet.has(ch.it) && ch.cuts.length > 0);
    if (!targets.length) return toast('No intersections found on selected shapes (overlap 2+ shapes/lines first).');

    W.api.push();
    const created = [];
    const byItem = new Map();
    targets.forEach((ch) => {
      const segs = map.segments.filter((s) => s.chain === ch);
      if (!byItem.has(ch.it)) byItem.set(ch.it, []);
      byItem.get(ch.it).push(...segs);
    });

    byItem.forEach((segs, orig) => {
      const idx = W.doc.items.indexOf(orig);
      if (idx < 0) return;
      const pieces = segs.map((seg, k) => {
        const sub = window.ABD_vector.parseD(ptsToSmoothD(seg.pts, false));
        return {
          t: 'path',
          sub,
          fill: 'none',
          stroke: (orig.stroke && orig.stroke !== 'none') ? orig.stroke : (orig.fill && orig.fill !== 'none' ? orig.fill : '#077568'),
          sw: orig.sw != null ? orig.sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05),
          cap: 'round',
          join: 'round',
          name: `Arch ${k + 1} (${r2(polyLen(seg.pts))}px)`,
        };
      }).filter((x) => x.sub && x.sub.length);
      W.doc.items.splice(idx, 1, ...pieces);
      created.push(...pieces);
    });
    W.api.pick(created);
    if (trimActive) renderTrimOverlay();
    toast(`Split into ${created.length} individual editable vector arcs/segments!`);
  }

  // ------------------------------------------------------------------ Join / Weld Open Endpoints into Continuous / Closed Shapes
  function joinSelectedPaths(closeLoop) {
    const W = getState();
    if (!W) return;
    const sel = [...W.sel].filter((x) => x.t === 'path' && x.sub && x.sub.length);
    if (sel.length < 1) return toast('Select 2+ open arcs/lines to weld (or 1 open path to close).');
    if (sel.length === 1 && closeLoop) {
      W.api.push();
      sel[0].sub.forEach((sp) => { sp.c = true; });
      if (!sel[0].fill || sel[0].fill === 'none') sel[0].fill = 'rgba(13,148,136,0.16)';
      W.api.draw();
      return toast('Closed path into fillable shape!');
    }
    if (sel.length < 2) return toast('Select at least 2 arcs or segments (Shift+click) to weld.');

    const chains = sel.map((it) => flattenSubpath(it.sub[0], 0.8)).filter((p) => p.length >= 2);
    if (chains.length < 2) return;
    // Greedy nearest-endpoint stitching
    let merged = chains.shift().slice();
    while (chains.length) {
      const head = merged[0], tail = merged[merged.length - 1];
      let bestI = 0, bestMode = 'tt', bestD = Infinity;
      chains.forEach((c, i) => {
        const ch = c[0], ct = c[c.length - 1];
        const tests = [
          ['tt', Math.hypot(tail[0] - ch[0], tail[1] - ch[1])],
          ['tr', Math.hypot(tail[0] - ct[0], tail[1] - ct[1])],
          ['ht', Math.hypot(head[0] - ct[0], head[1] - ct[1])],
          ['hr', Math.hypot(head[0] - ch[0], head[1] - ch[1])],
        ];
        tests.forEach(([m, d]) => { if (d < bestD) { bestD = d; bestI = i; bestMode = m; } });
      });
      const nxt = chains.splice(bestI, 1)[0];
      if (bestMode === 'tt') merged = merged.concat(nxt.slice(bestD < 2 ? 1 : 0));
      else if (bestMode === 'tr') merged = merged.concat(nxt.reverse().slice(bestD < 2 ? 1 : 0));
      else if (bestMode === 'ht') merged = nxt.concat(merged.slice(bestD < 2 ? 1 : 0));
      else merged = nxt.reverse().concat(merged.slice(bestD < 2 ? 1 : 0));
    }

    const endGap = Math.hypot(merged[0][0] - merged[merged.length - 1][0], merged[0][1] - merged[merged.length - 1][1]);
    const shouldClose = !!closeLoop || endGap < 6;
    if (shouldClose && endGap < 6) merged.pop();

    W.api.push();
    const first = sel[0];
    const sub = window.ABD_vector.parseD(ptsToSmoothD(merged, shouldClose));
    const welded = {
      t: 'path',
      sub,
      fill: shouldClose ? (first.fill && first.fill !== 'none' ? first.fill : 'rgba(13,148,136,0.18)') : 'none',
      stroke: (first.stroke && first.stroke !== 'none') ? first.stroke : '#077568',
      sw: first.sw != null ? first.sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05),
      cap: 'round',
      join: 'round',
      name: shouldClose ? 'Welded Shape' : 'Welded Path',
    };
    sel.forEach((it) => { const i = W.doc.items.indexOf(it); if (i >= 0) W.doc.items.splice(i, 1); });
    W.doc.items.push(welded);
    W.api.pick([welded]);
    toast(`Welded ${sel.length} segments into ${shouldClose ? 'a closed shape' : 'one continuous path'}!`);
  }

  // ------------------------------------------------------------------ Expand Stroke → Closed Editable Vector Outline
  function expandSelectedStroke(overrideWidth) {
    const W = getState();
    if (!W) return;
    const sel = [...W.sel].filter((x) => x.t === 'path' && x.sub && x.sub.length);
    if (!sel.length) return toast('Select a stroked line, arc, or shape to expand.');

    W.api.push();
    const created = [];
    sel.forEach((orig) => {
      const half = Math.max(1, (overrideWidth || orig.sw || 6) / 2);
      const col = (orig.stroke && orig.stroke !== 'none') ? orig.stroke : (orig.fill && orig.fill !== 'none' ? orig.fill : '#077568');
      orig.sub.forEach((sp) => {
        const pts = flattenSubpath(sp, 1.0);
        if (pts.length < 2) return;
        const left = [], right = [];
        for (let i = 0; i < pts.length; i++) {
          const prev = pts[Math.max(0, i - 1)], nxt = pts[Math.min(pts.length - 1, i + 1)];
          let dx = nxt[0] - prev[0], dy = nxt[1] - prev[1];
          const L = Math.hypot(dx, dy) || 1;
          const nx = -dy / L, ny = dx / L;
          left.push([pts[i][0] + nx * half, pts[i][1] + ny * half]);
          right.push([pts[i][0] - nx * half, pts[i][1] - ny * half]);
        }
        let dStr;
        if (sp.c) {
          dStr = ptsToSmoothD(left, true) + ' ' + ptsToSmoothD(right.reverse(), true);
        } else {
          const outline = left.concat(right.reverse());
          dStr = ptsToSmoothD(outline, true);
        }
        const sub = window.ABD_vector.parseD(dStr);
        if (sub.length) {
          const it = {
            t: 'path',
            sub,
            fill: col,
            stroke: 'none',
            fr: sp.c ? 'evenodd' : undefined,
            name: `Expanded Stroke (${r2(half * 2)}px)`,
          };
          W.doc.items.push(it);
          created.push(it);
        }
      });
      const idx = W.doc.items.indexOf(orig);
      if (idx >= 0) W.doc.items.splice(idx, 1);
    });
    W.api.pick(created);
    toast(`Expanded ${created.length} stroke(s) into cuttable/mergeable vector outlines!`);
  }

  // ------------------------------------------------------------------ Exact Pixel Trim (Start px / End px) on Selected Path
  function exactPixelTrim(startPx, endPx, extractCopy) {
    const W = getState();
    if (!W) return;
    const orig = [...W.sel].find((x) => x.t === 'path' && x.sub && x.sub[0]);
    if (!orig) return toast('Select a line, circle, or curve first.');
    const pts = flattenSubpath(orig.sub[0], 0.6);
    const total = polyLen(pts);
    if (total < 2) return;
    const s0 = Math.max(0, Math.min(total - 1, startPx));
    const s1 = Math.max(s0 + 1, Math.min(total, endPx));
    const sliced = slicePolylineByDist(pts, s0, s1);
    if (sliced.length < 2) return toast('Trim range too narrow.');

    W.api.push();
    const sub = window.ABD_vector.parseD(ptsToSmoothD(sliced, false));
    const arch = {
      t: 'path',
      sub,
      fill: 'none',
      stroke: (orig.stroke && orig.stroke !== 'none') ? orig.stroke : (orig.fill && orig.fill !== 'none' ? orig.fill : '#077568'),
      sw: orig.sw != null ? orig.sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05),
      cap: 'round',
      join: 'round',
      name: `Trimmed Arch (${r2(s1 - s0)}px)`,
    };
    if (!extractCopy) {
      const idx = W.doc.items.indexOf(orig);
      if (idx >= 0) W.doc.items.splice(idx, 1, arch);
    } else {
      W.doc.items.push(arch);
    }
    W.api.pick([arch]);
    toast(`${extractCopy ? 'Extracted copy of' : 'Trimmed to'} ${r2(s1 - s0)} px arch (${r2(s0)}→${r2(s1)} px).`);
  }

  // ------------------------------------------------------------------ Quick Arch Flip / Copy-Rotate / Reverse
  function quickTransform(mode, angleDeg) {
    const W = getState();
    if (!W) return;
    const sel = [...W.sel];
    if (!sel.length) return toast('Select an arch or shape first.');
    const b = W.api.bbOf(sel);
    if (!b) return;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    W.api.push();
    if (mode === 'fliph') {
      sel.forEach((it) => W.api.xform(it, W.api.sc(-1, 1, cx, cy)));
      W.api.draw();
      toast('Flipped horizontally.');
    } else if (mode === 'flipv') {
      sel.forEach((it) => W.api.xform(it, W.api.sc(1, -1, cx, cy)));
      W.api.draw();
      toast('Flipped vertically.');
    } else if (mode === 'copyrot') {
      const rad = ((angleDeg || 45) * Math.PI) / 180;
      const copies = sel.map((orig) => {
        const cp = clone(orig);
        W.api.xform(cp, W.api.rot(rad, cx, cy));
        W.doc.items.push(cp);
        return cp;
      });
      W.api.pick(copies);
      toast(`Duplicated & rotated ${angleDeg}° around selection center.`);
    } else if (mode === 'copyfliph' || mode === 'copyflipv') {
      const sx = mode === 'copyfliph' ? -1 : 1, sy = mode === 'copyflipv' ? -1 : 1;
      const copies = sel.map((orig) => {
        const cp = clone(orig);
        W.api.xform(cp, W.api.sc(sx, sy, cx, cy));
        W.doc.items.push(cp);
        return cp;
      });
      W.api.pick([...sel, ...copies]);
      toast(`Created mirrored copy (${mode === 'copyfliph' ? 'H' : 'V'}).`);
    }
  }

  function getSelectedPathLength() {
    const W = getState();
    if (!W) return 0;
    const orig = [...W.sel].find((x) => x.t === 'path' && x.sub && x.sub[0]);
    if (!orig) return 0;
    return r2(polyLen(flattenSubpath(orig.sub[0], 0.8)));
  }

  // Wrap selected (or all) artwork in a crisp concentric Logo Badge Ring (or Double Crest Ring)
  function addBadgeRing(doubleRing) {
    const W = getState();
    if (!W || !W.doc || !W.doc.items.length) return toast('Draw or select artwork first.');
    const targets = W.sel.size ? [...W.sel] : W.doc.items;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    targets.forEach((it) => {
      const b = W.api.bbOf(it);
      if (b) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
    });
    if (!isFinite(x0)) return;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const r = Math.max(40, Math.hypot((x1 - x0) / 2, (y1 - y0) / 2) + 16);
    const col = (W.paint && W.paint.stroke && W.paint.stroke !== 'none') ? W.paint.stroke : '#077568';
    const mkCircle = (rad, sw, name) => ({
      t: 'path',
      sub: window.ABD_vector.parseD(`M${r2(cx - rad)} ${r2(cy)}A${r2(rad)} ${r2(rad)} 0 1 0 ${r2(cx + rad)} ${r2(cy)}A${r2(rad)} ${r2(rad)} 0 1 0 ${r2(cx - rad)} ${r2(cy)}Z`),
      fill: 'none', stroke: col, sw, cap: 'round', join: 'round', name,
    });
    W.api.push();
    const added = [mkCircle(r, 2.4, `Badge Ring (Ø${Math.round(r * 2)}px)`)];
    if (doubleRing) added.push(mkCircle(r + 10, 1.2, `Outer Crest Ring (Ø${Math.round((r + 10) * 2)}px)`));
    added.forEach((it) => W.doc.items.push(it));
    W.api.pick(added);
    toast(doubleRing ? `Added Double Crest Badge Ring (Ø${Math.round((r + 10) * 2)} px).` : `Added Logo Badge Ring (Ø${Math.round(r * 2)} px).`);
  }

  // Create a parallel twin offset contour (+distPx outward / -distPx inward) of selected paths
  function parallelOffsetSelected(distPx = 8) {
    const W = getState();
    if (!W) return;
    const sel = [...W.sel].filter((x) => x.t === 'path' && x.sub && x.sub[0]);
    if (!sel.length) return toast('Select one or more paths first.');
    W.api.push();
    const created = [];
    sel.forEach((orig) => {
      const sp = orig.sub[0];
      const pts = flattenSubpath(sp, 0.8);
      if (pts.length < 2) return;
      const n = pts.length;
      const out = pts.map(([x, y], i) => {
        const prev = pts[sp.c ? (i - 1 + n) % n : Math.max(0, i - 1)];
        const nxt = pts[sp.c ? (i + 1) % n : Math.min(n - 1, i + 1)];
        let nx = -(nxt[1] - prev[1]), ny = nxt[0] - prev[0];
        const l = Math.hypot(nx, ny) || 1;
        return [x + (nx / l) * distPx, y + (ny / l) * distPx];
      });
      const sub = window.ABD_vector.parseD(ptsToSmoothD(out, sp.c));
      const cp = {
        t: 'path', sub, fill: 'none',
        stroke: (orig.stroke && orig.stroke !== 'none') ? orig.stroke : '#077568',
        sw: orig.sw != null ? orig.sw : ((W.paint && W.paint.sw != null) ? W.paint.sw : 0.05), cap: 'round', join: 'round',
        name: `Parallel Offset (${distPx >= 0 ? '+' : ''}${distPx}px)`,
      };
      W.doc.items.push(cp);
      created.push(cp);
    });
    W.api.pick([...sel, ...created]);
    toast(`Created ${created.length} parallel contour(s) at ${distPx >= 0 ? '+' : ''}${distPx} px.`);
  }

  // Align selected items to shared horizontal center, vertical center, or stacked center
  function alignSelected(mode = 'center') {
    const W = getState();
    if (!W) return;
    const sel = [...W.sel];
    if (sel.length < 2) return toast('Select 2+ shapes (Shift+click) to align.');
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const bbs = sel.map((it) => W.api.bbOf(it));
    bbs.forEach((b) => { if (b) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); } });
    if (!isFinite(x0)) return;
    const tcx = (x0 + x1) / 2, tcy = (y0 + y1) / 2;
    W.api.push();
    sel.forEach((it, i) => {
      const b = bbs[i]; if (!b) return;
      const dx = (mode === 'h' || mode === 'center') ? tcx - (b.x + b.w / 2) : 0;
      const dy = (mode === 'v' || mode === 'center') ? tcy - (b.y + b.h / 2) : 0;
      if (dx || dy) W.api.xform(it, W.api.tr(dx, dy));
    });
    W.api.draw();
    toast(`Aligned ${sel.length} items (${mode === 'center' ? 'Stack Center' : mode === 'h' ? 'Center H' : 'Center V'}).`);
  }

  // Keep trim overlay synced when canvas redraws
  setInterval(() => {
    if (trimActive) {
      const W = getState();
      if (W && W.sv && (!trimLayer || !trimLayer.isConnected || W.sv.lastChild !== trimLayer)) {
        renderTrimOverlay();
      }
    }
  }, 250);

  let contactCacheKey = '', contactCachePts = [];
  function getContactPoints(items) {
    if (!Array.isArray(items) || items.length < 2) return [];
    // Fast signature so dragging stays 60fps
    const sig = items.map((it) => {
      if (it.hide || it.t !== 'path' || !it.sub) return '';
      const s0 = it.sub[0] && it.sub[0].s && it.sub[0].s[0];
      return (it.sub.length) + ':' + (s0 ? `${Math.round(s0.x)},${Math.round(s0.y)}` : '');
    }).join('|');
    if (sig === contactCacheKey) return contactCachePts;
    contactCacheKey = sig;
    try {
      const map = computeCutMap(items);
      const pts = [];
      (map.ixPts || []).forEach((c) => {
        const cx = Array.isArray(c) ? c[0] : c.x;
        const cy = Array.isArray(c) ? c[1] : c.y;
        if (isFinite(cx) && isFinite(cy) && !pts.some((q) => Math.hypot(q[0] - cx, q[1] - cy) < 3)) pts.push([cx, cy]);
      });
      contactCachePts = pts;
      return pts;
    } catch (e) {
      return [];
    }
  }

  let gridCacheKey = '', gridCachePts = [];
  function getGridContactPoints(items) {
    if (!Array.isArray(items) || !items.length) return [];
    const gi = (window.GeoCraft && window.GeoCraft.getGridInfo) ? window.GeoCraft.getGridInfo() : {};
    const sig = `${gi.gridMode}:${gi.gridStep}:${gi.originX}:${gi.originY}|` + items.map((it) => {
      if (it.hide || it.t !== 'path' || !it.sub) return '';
      const s0 = it.sub[0] && it.sub[0].s && it.sub[0].s[0];
      return (it.sub.length) + ':' + (s0 ? `${Math.round(s0.x)},${Math.round(s0.y)}` : '');
    }).join('|');
    if (sig === gridCacheKey) return gridCachePts;
    gridCacheKey = sig;
    try {
      const map = computeCutMap(items, { includeGridGuides: true });
      const pts = [];
      (map.guidePts || []).forEach((c) => {
        const cx = Array.isArray(c) ? c[0] : c.x;
        const cy = Array.isArray(c) ? c[1] : c.y;
        if (isFinite(cx) && isFinite(cy) && !pts.some((q) => Math.hypot(q[0] - cx, q[1] - cy) < 3)) pts.push([cx, cy]);
      });
      gridCachePts = pts;
      return pts;
    } catch (e) {
      return [];
    }
  }

  window.GeoCut = {
    setTrimMode,
    splitSelectedAtIntersections,
    joinSelectedPaths,
    expandSelectedStroke,
    exactPixelTrim,
    quickTransform,
    getSelectedPathLength,
    addBadgeRing,
    parallelOffsetSelected,
    alignSelected,
    getContactPoints,
    getGridContactPoints,
    isTrimActive: () => trimActive,
  };
})();

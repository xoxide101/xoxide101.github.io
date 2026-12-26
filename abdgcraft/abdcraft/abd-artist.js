// Artist renderings for ANY picture or shape: the same shading kit as the hand-built Artist drawings (qa/artist-draw.py), done by the
// app on whatever it is given, shape by shape (a filter only sees the whole picture; this sees every part).
//   photo:   each part gets a darker edge, its own colour inset toward the light, a lit core and a shine on the bigger parts
//   drawing: each part becomes a watercolour wash with an ink outline and pen hatching on its shadow side (denser on dark parts)
// Used by the finishes 'artphoto' and 'artdraw' (abd-geo.js finish()), so the Shape maker, the generator and Compose all have it.
// Needs a browser (it measures every part); without one the picture is returned as it was. Same input gives the same output and the
// same ids, so many copies on one page never clash.
(function () {
  const INK = '#3a2616', PAPER = '#fbf6ec', LIGHT = [-0.62, -0.78], NS = 'http://www.w3.org/2000/svg', SHAPES = 'path,ellipse,circle,rect,polygon,polyline';
  const cache = new Map(); let host = null;
  const r2 = (v) => Math.round(v * 100) / 100;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const rgbOf = (c) => { if (!c) return null; let m = c.match(/^#([0-9a-f]{6})$/i); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    m = c.match(/^#([0-9a-f]{3})$/i); if (m) return [0, 1, 2].map((i) => parseInt(m[1][i] + m[1][i], 16));
    m = c.match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/); return m ? [+m[1], +m[2], +m[3]] : null; };
  const hex = (a) => '#' + a.map((v) => ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2)).join('');
  const mix = (a, b, t) => hex(a.map((v, i) => v + (b[i] - v) * t));
  const lum = (a) => (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) / 255;
  const W = [255, 255, 255], K = [0, 0, 0], PA = rgbOf(PAPER), IN = rgbOf(INK);

  function mount(vb) {
    if (!host) { host = document.createElementNS(NS, 'svg'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:fixed;left:-3000px;top:0;width:400px;height:400px;visibility:hidden;pointer-events:none'; document.documentElement.appendChild(host); }
    host.setAttribute('viewBox', vb.join(' ')); return host;
  }
  // the colour a part is painted with: its computed fill, or the first stop of its gradient
  function colourOf(el, root) {
    const cs = getComputedStyle(el); let f = cs.fill || el.getAttribute('fill') || '';
    const u = f.match(/url\(["']?#([^"')]+)/); if (u) return { rgb: null, op: 0 };   // already shaded with a gradient: leave it as painted (a flat copy over it made a ghost)
    if (u) { const gr = root.querySelector(`[id="${CSS.escape(u[1])}"]`); const st = gr && gr.querySelector('stop'); f = st ? (st.getAttribute('stop-color') || getComputedStyle(st).stopColor) : ''; }
    const op = +(cs.fillOpacity || 1) * +(cs.opacity || 1);
    return { rgb: f === 'none' ? null : rgbOf(f), op };
  }
  // lines at an angle across a box, kept where they are on the shadow side (side: -1 = everywhere)
  function hatchLines(bb, gap, ang, side) {
    const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2, R = Math.hypot(bb.width, bb.height) / 2, a = ang * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, out = [];
    const ok = (x, y) => x >= bb.x - 0.01 && x <= bb.x + bb.width + 0.01 && y >= bb.y - 0.01 && y <= bb.y + bb.height + 0.01 && (side < -0.99 || ((x - cx) * -LIGHT[0] + (y - cy) * -LIGHT[1]) / R > side);
    const step = R / 40;
    for (let k = -R; k <= R; k += gap) { let p = null, last = null;
      for (let t = -R; t <= R + 1e-6; t += step) { const x = cx + nx * k + ux * t, y = cy + ny * k + uy * t;
        if (ok(x, y)) { if (!p) p = [x, y]; last = [x, y]; } else if (p) { out.push([p, last]); p = null; } }
      if (p) out.push([p, last]); }
    return out.filter(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap * 0.5).map(([p, q]) => `M${r2(p[0])} ${r2(p[1])}L${r2(q[0])} ${r2(q[1])}`).join('');
  }
  const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); return e; };

  /* body: SVG markup; vb: [x, y, w, h]; how: 'photo' | 'draw'; k: 0..1 strength */
  function render(body, vb, how, k) {
    if (typeof document === 'undefined' || !body) return body;
    k = Math.max(0, Math.min(1, k == null ? 0.5 : k));
    const key = how + r2(k) + vb.join(',') + hash(body) + body.length; if (cache.has(key)) return cache.get(key);
    const root = mount(vb); root.innerHTML = body; const id = 'abdArt' + hash(key); let n = 0;
    const unit = vb[3] / 200;   // the drawing's own size: lines and gaps are set for a 200-unit frame
    const rootM = root.getScreenCTM(); if (!rootM) return body;
    const inv = rootM.inverse(), parts = [...root.querySelectorAll(SHAPES)].filter((e) => !e.closest('defs,clipPath,mask,pattern,symbol,marker'));
    const defs = el('defs', {}); let done = 0;
    for (const e of parts) {
      if (done > 220) break;
      const { rgb, op } = colourOf(e, root); if (!rgb || op < 0.35) continue;
      let bb; try { bb = e.getBBox(); } catch (_) { continue; } if (!bb.width || !bb.height) continue;
      const m = inv.multiply(e.getScreenCTM()), s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;   // local units → drawing units
      const R = Math.max(bb.width, bb.height) / 2, Rd = R * s / unit;   // its size in a 200 frame
      if (Rd < 2.2) continue;
      const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2, L = lum(rgb), tr = e.getAttribute('transform');
      const wrap = (child) => { if (!tr) return child; const g = el('g', { transform: tr }); g.append(child); return g; };
      const clone = (extra) => { const c = e.cloneNode(false); c.removeAttribute('transform'); c.removeAttribute('id'); c.removeAttribute('class'); c.removeAttribute('filter'); c.removeAttribute('mask'); c.removeAttribute('style'); for (const a in extra) c.setAttribute(a, extra[a]); return c; };
      const after = []; done++;
      if (how === 'photo') {
        // all inside the part itself (clipped to it): its colour shifted toward the light over a darker base leaves a shadow
        // crescent that follows any outline; then a lit core and a shine
        if (op >= 0.95) { e.setAttribute('fill', mix(rgb, K, 0.2 + 0.3 * k)); e.style && e.style.removeProperty('fill'); }   // see-through layers are not darkened: stacked they went black
        const cid = `${id}c${n++}`, cp = el('clipPath', { id: cid }); cp.append(clone({})); defs.append(cp);
        const g = el('g', { 'clip-path': `url(#${cid})` }), sh = (0.07 + 0.08 * k) * R;
        g.append(clone({ fill: hex(rgb), stroke: 'none', transform: `translate(${r2(LIGHT[0] * sh)} ${r2(LIGHT[1] * sh)})` }));
        if (Rd > 4) g.append(el('ellipse', { cx: r2(cx + LIGHT[0] * 0.35 * R), cy: r2(cy + LIGHT[1] * 0.35 * R), rx: r2(0.62 * R), ry: r2(0.5 * R), fill: mix(rgb, W, 0.3 + 0.15 * k), 'fill-opacity': r2(0.3 + 0.25 * k) }));
        if (Rd > 7) g.append(el('ellipse', { cx: r2(cx + LIGHT[0] * 0.5 * R), cy: r2(cy + LIGHT[1] * 0.5 * R), rx: r2(0.18 * R), ry: r2(0.1 * R), fill: '#fff', 'fill-opacity': r2(0.35 + 0.5 * k), transform: `rotate(-40 ${r2(cx + LIGHT[0] * 0.5 * R)} ${r2(cy + LIGHT[1] * 0.5 * R)})` }));
        after.push(wrap(g));
      } else {
        const dark = L < 0.22, sw = r2((0.7 + 0.5 * k) * unit / s);
        e.setAttribute('fill', dark ? INK : mix(rgb, PA, 0.55 - 0.15 * k)); e.style && e.style.removeProperty('fill');
        if (!e.getAttribute('stroke') || e.getAttribute('stroke') === 'none') { e.setAttribute('stroke', INK); e.setAttribute('stroke-width', sw); e.setAttribute('stroke-linejoin', 'round'); }
        if (!dark && Rd > 3.5 && op >= 0.95) {   // no hatching on see-through layers (stacked, it filled them dark)
          const cid = `${id}c${n++}`, cp = el('clipPath', { id: cid }); cp.append(clone({})); defs.append(cp);
          const gap = (4.6 - 2.2 * k) * unit / s * (L < 0.45 ? 0.7 : 1), side = L < 0.45 ? -1 : 0.08;
          let d = hatchLines(bb, gap, 40, side); if (L < 0.3) d += hatchLines(bb, gap * 1.2, -40, 0.25);
          if (d) { const g = el('g', { 'clip-path': `url(#${cid})` }); g.append(el('path', { d, fill: 'none', stroke: INK, 'stroke-width': r2(0.55 * unit / s), 'stroke-opacity': 0.72, 'stroke-linecap': 'round', class: 'k' })); after.push(wrap(g)); }
        }
      }
      let ref = e; for (const a of after) { ref.after(a); ref = a; }
    }
    const out = (defs.childNodes.length ? defs.outerHTML : '') + root.innerHTML; root.innerHTML = '';
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    cache.set(key, out); return out;
  }
  window.ABD_artist = { render };
})();

/* ABDCraft shape plugin: LAND AND SKY — clouds, mountains and dunes as lines or segments across a page (added 2026-12-27; the older clouds,
   mountains and cactus garden in abd-shapes-rows.js stay). Each kind has ten styles plus a time of day and details:
     clouds    fair-weather cumulus, towering anvil, stratus layers, cirrus wisps, mackerel sky, lenticular, storm with rain, fog bank, sunset-lit, storybook puffs
     mountains alpine snow peaks, layered ranges, rolling hills, mesas and buttes, volcano, karst towers in mist, fjord cliffs, glacier, autumn hills, low-poly
     dunes     rolling dunes, crisp crescent dunes, sand sea, rippled dunes, star dune, oasis, white gypsum, caravan on the ridge, coastal dunes, red desert rocks
   Time of day: day, golden hour, dusk, night, misty pastel, winter. Details: snow, trees, strata, ripples, birds, sun or moon, grass, rocks.
   Ridges come from seeded midpoint displacement (hand-like 1/f roughness), light comes from the upper left, shadows fall on the right faces.
   ABD_land.render(o, seed, W, H, uid, bw): o.kind 'clouds' | 'mountains' | 'dunes', o.style 1–10. Original drawing (references were style only). */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const rng = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hex = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h);
  const mix = (a, b, t) => { const q = (h) => [1, 3, 5].map((i) => parseInt(hex(h).slice(i, i + 2), 16)); const A = q(a), B = q(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join(''); };
  const STY = {
    clouds: ['', 'fair-weather cumulus', 'towering anvil', 'stratus layers', 'cirrus wisps', 'mackerel sky', 'lenticular', 'storm with rain', 'fog bank', 'sunset-lit', 'storybook puffs'],
    mountains: ['', 'alpine snow peaks', 'layered ranges', 'rolling hills', 'mesas and buttes', 'volcano', 'karst towers in mist', 'fjord cliffs', 'glacier', 'autumn hills', 'low-poly'],
    dunes: ['', 'rolling dunes', 'crescent dunes', 'sand sea', 'rippled dunes', 'star dune', 'oasis', 'white gypsum', 'caravan on the ridge', 'coastal dunes', 'red desert rocks'] };
  const TODS = ['', 'day', 'golden hour', 'dusk', 'night', 'misty pastel', 'winter'];
  const TINT = [null, null, ['#ffb860', 0.18], ['#b05a7a', 0.3], ['#1a2440', 0.5], ['#e8e4f0', 0.4], ['#dfe8f0', 0.35]];

  function render(o, seed, W, H, uid, bw) {
    const rs = rng(seed), R = (a, b) => a + (b - a) * rs(), pick = (A) => A[Math.floor(rs() * A.length)];
    const kind = STY[o.kind] ? o.kind : 'mountains', st = Math.max(1, Math.min(10, Math.round(o.style || 1))), tod = Math.round(o.tod || 0), det = (o.det == null ? 60 : o.det) / 100,
      lay = Math.max(1, Math.min(4, Math.round(o.lay || (kind === 'mountains' && (st === 2 || st === 6) ? 4 : 2)))), cnt = (o.cnt == null ? 60 : o.cnt) / 100, haze = (o.haze == null ? 40 : o.haze) / 100;
    const ink = '#111', tint = (c) => { if (bw) return '#fff'; const t = TINT[tod]; return t ? mix(c, t[0], t[1]) : c; }, dk = (c, t) => mix(c, '#000', t), lt = (c, t) => mix(c, '#fff', t);
    const ST = (w) => (bw ? ` stroke="${ink}" stroke-width="${w || 0.55}"` : ''), base = H * 0.97;
    let defs = '', out = '';
    // midpoint displacement: n+1 values 0…1, rough = how fast detail falls away (≈ 0.45 natural, 0.6 craggy, 0.3 smooth)
    function md(n, rough) { const a = new Array(n + 1).fill(0); a[0] = R(-0.4, 0.4); a[n] = R(-0.4, 0.4); let step = n, sc = 1; while (step > 1) { const h = step / 2; for (let i = h; i < n; i += step) a[i] = (a[i - h] + a[i + h]) / 2 + R(-1, 1) * sc; step = h; sc *= rough; }
      const mn = Math.min(...a), mx = Math.max(...a); return a.map((v) => (v - mn) / (mx - mn || 1)); }
    const P = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + r(p[0]) + ' ' + r(p[1])).join('');
    const smooth = (pts) => { let d = `M${r(pts[0][0])} ${r(pts[0][1])}`; for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; d += `Q${r(pts[i][0])} ${r(pts[i][1])} ${r(m[0])} ${r(m[1])}`; } const e = pts[pts.length - 1]; return d + `L${r(e[0])} ${r(e[1])}`; };
    const sun = (x, y, rr) => { if (!det) return ''; const night = tod === 4, c = night ? '#f4f0dc' : tod === 3 || tod === 2 ? '#ffb050' : '#ffe08a';
      return bw ? `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rr)}" fill="#fff" stroke="${ink}" stroke-width=".6"/>` : `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rr * 1.9)}" fill="${c}" opacity=".18"/><circle cx="${r(x)}" cy="${r(y)}" r="${r(rr)}" fill="${c}"/>` + (night ? `<circle cx="${r(x + rr * 0.35)}" cy="${r(y - rr * 0.2)}" r="${r(rr * 0.85)}" fill="${tint('#9ab0c8')}" opacity=".0"/>` : ''); };
    const birds = (n) => { let s = ''; for (let i = 0; i < n; i++) { const x = R(W * 0.1, W * 0.9), y = R(H * 0.08, H * 0.35), w = R(1.5, 3); s += `<path d="M${r(x - w)} ${r(y)}q${r(w * 0.5)} ${r(-w * 0.6)} ${r(w)} 0q${r(w * 0.5)} ${r(-w * 0.6)} ${r(w)} 0" fill="none" stroke="${bw ? ink : tint('#3a3a44')}" stroke-width=".4"/>`; } return s; };

    // ── CLOUDS: each a heap of puffs; a flat-ish base, a shade below, light on top (black and white: one outline round the union)
    function cloud(cx, by, w, h, c, shade, flat) { const n = Math.max(4, Math.round(w / (h * 0.45))), pf = []; for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1) * 2 - 1, rr = h * R(0.32, 0.5) * (1 - t * t * 0.45); pf.push([cx + t * w / 2 * 0.85 + R(-1, 1), by - rr * (flat ? 0.55 : 0.75) - (1 - t * t) * h * R(0.1, 0.35), rr]); }
      for (let i = 0; i < Math.round(n / 2); i++) { const t = R(-0.5, 0.5), rr = h * R(0.3, 0.42); pf.push([cx + t * w / 2, by - h * R(0.55, 0.8), rr]); }
      const id = uid + 'c' + Math.round(cx * 10) + Math.round(by); defs += `<clipPath id="${id}"><rect x="${r(cx - w)}" y="${r(by - h * 3)}" width="${r(w * 2)}" height="${r(h * 3 + 0.2)}"/></clipPath>`;
      const C = (dx, dy, k, f, extra) => pf.map(([x, y, rr]) => `<circle cx="${r(x + dx)}" cy="${r(y + dy)}" r="${r(rr * k)}" fill="${f}"${extra || ''}/>`).join('');
      if (bw) return `<g clip-path="url(#${id})">${C(0, 0, 1, '#fff', ` stroke="${ink}" stroke-width="1.1"`)}${C(0, 0, 1, '#fff')}<line x1="${r(cx - w / 2)}" y1="${r(by)}" x2="${r(cx + w / 2)}" y2="${r(by)}" stroke="${ink}" stroke-width=".6"/></g>`;
      return `<g clip-path="url(#${id})">${C(0, 0, 1, shade)}${C(-0.3, -h * 0.1, 0.9, c)}${C(-h * 0.08, -h * 0.2, 0.55, lt(c, 0.5), ' opacity=".55"')}</g>`; }
    if (kind === 'clouds') { const day = { c: '#ffffff', s: '#c4ccd8' }, gold = { c: '#fff4e0', s: '#e8a878' }, storm = { c: '#8a909c', s: '#4e5462' };
      let pal = st === 7 ? storm : st === 9 ? gold : day; if (tod === 3) pal = { c: '#ffd8d0', s: '#9a6a8a' }; if (tod === 4) pal = { c: '#a8b4c8', s: '#4a5470' }; if (tod === 2) pal = gold;
      const c = pal.c, s = pal.s;
      if (det > 0.3 && st !== 7 && st !== 8) out += sun(W * R(0.15, 0.85), H * R(0.2, 0.4), H * 0.07);
      if (st === 1 || st === 9 || st === 10) { const n = Math.max(2, Math.round(2 + cnt * 5 * W / 400)); for (let i = 0; i < n; i++) { const w = H * R(0.4, 0.9), x = W * (i + 0.5) / n + R(-W / n * 0.3, W / n * 0.3), y = H * R(0.45, 0.85);
          if (st === 10) { out += cloud(x, y, w, w * 0.45, '#fff', bw ? '#fff' : '#d8e4f0', false); if (!bw || true) out += `<path d="M${r(x - w * 0.15)} ${r(y - w * 0.22)}a${r(w * 0.06)} ${r(w * 0.06)} 0 1 1 ${r(w * 0.08)} ${r(w * 0.04)}" fill="none" stroke="${bw ? ink : '#8aa0c0'}" stroke-width=".5"/><line x1="${r(x - w * 0.45)}" y1="${r(y)}" x2="${r(x + w * 0.45)}" y2="${r(y)}" stroke="${bw ? ink : '#8aa0c0'}" stroke-width=".6"/>`; }
          else out += cloud(x, y, w, w * R(0.35, 0.5), c, st === 9 ? '#e88a6a' : s, false); } }
      else if (st === 2) { const x = W * R(0.35, 0.65), w = H * 1.1; out += cloud(x, H * 0.92, w, H * 0.5, c, s, false) + cloud(x, H * 0.6, w * 0.7, H * 0.4, c, s, false);
        out += `<path d="M${r(x - w * 0.3)} ${r(H * 0.28)}Q${r(x)} ${r(H * 0.12)} ${r(x + w * 0.9)} ${r(H * 0.14)}Q${r(x + w * 0.5)} ${r(H * 0.26)} ${r(x + w * 0.3)} ${r(H * 0.32)}Z" fill="${bw ? '#fff' : c}"${ST()}/>` + cloud(x, H * 0.36, w * 0.5, H * 0.3, c, s, false);
        for (let i = 0; i < 2; i++) out += cloud(W * pick([0.12, 0.85]) + R(-20, 20), H * R(0.75, 0.9), H * 0.5, H * 0.2, c, s, true); }
      else if (st === 3) { for (let i = 0; i < 3 + Math.round(cnt * 3); i++) { const y = H * (0.3 + i * 0.13), x0 = R(-20, W * 0.3), x1 = R(W * 0.6, W + 20), hh = H * R(0.05, 0.09), cc = mix(c, s, i * 0.12);
          out += `<path d="M${r(x0)} ${r(y)}Q${r((x0 + x1) / 2)} ${r(y - hh * 1.6)} ${r(x1)} ${r(y)}Q${r((x0 + x1) / 2)} ${r(y + hh * 0.5)} ${r(x0)} ${r(y)}Z" fill="${bw ? '#fff' : cc}"${ST(0.5)} opacity="${bw ? 1 : 0.92}"/>`; } }
      else if (st === 4) { for (let i = 0; i < 6 + Math.round(cnt * 10); i++) { const x = R(0, W), y = H * R(0.1, 0.7), L = R(30, 80), b = R(-6, 6); out += `<path d="M${r(x)} ${r(y)}q${r(L * 0.4)} ${r(-4 + b)} ${r(L)} ${r(R(-8, -2))}" fill="none" stroke="${bw ? ink : c}" stroke-width="${r(R(0.6, 1.8))}" stroke-linecap="round" opacity="${bw ? 0.9 : 0.85}"/>`;
          if (!bw) out += `<path d="M${r(x + 4)} ${r(y + 1.2)}q${r(L * 0.35)} ${r(-3 + b)} ${r(L * 0.8)} ${r(R(-6, -1))}" fill="none" stroke="${s}" stroke-width=".5" opacity=".5"/>`; } }
      else if (st === 5) { for (let y = H * 0.2; y < H * 0.8; y += H * 0.1) for (let x = R(0, 8); x < W; x += R(9, 14)) if (rs() < 0.35 + cnt * 0.5) { const w = R(5, 9); out += bw ? `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(w / 2)}" ry="${r(w / 4)}" fill="#fff" stroke="${ink}" stroke-width=".4"/>` : `<ellipse cx="${r(x)}" cy="${r(y + 0.6)}" rx="${r(w / 2)}" ry="${r(w / 4)}" fill="${s}"/><ellipse cx="${r(x - 0.3)}" cy="${r(y)}" rx="${r(w / 2)}" ry="${r(w / 4.4)}" fill="${c}"/>`; } }
      else if (st === 6) { for (let i = 0; i < 1 + Math.round(cnt * 2); i++) { const x = W * R(0.15, 0.85), y = H * R(0.35, 0.7), w = R(50, 110); for (let k = 0; k < 4; k++) { const ww = w * (1 - k * 0.18), yy = y - k * 4.5; out += `<path d="M${r(x - ww / 2)} ${r(yy)}Q${r(x)} ${r(yy - 7)} ${r(x + ww / 2)} ${r(yy)}Q${r(x)} ${r(yy + 3)} ${r(x - ww / 2)} ${r(yy)}Z" fill="${bw ? '#fff' : mix(c, s, k * 0.12)}"${ST(0.5)}/>`; } } }
      else if (st === 7) { const n = 2 + Math.round(cnt * 3); for (let i = 0; i < n; i++) { const x = W * (i + 0.5) / n + R(-15, 15), w = H * R(0.8, 1.2); out += cloud(x, H * 0.5, w, H * 0.35, c, s, true);
          for (let k = 0; k < 10; k++) { const rx = x + R(-w * 0.4, w * 0.4); out += `<line x1="${r(rx)}" y1="${r(H * 0.52)}" x2="${r(rx - 6)}" y2="${r(base)}" stroke="${bw ? ink : '#7a8aa0'}" stroke-width=".35" opacity=".7"/>`; } }
        if (det > 0.4) { const lx = W * R(0.3, 0.7); out += `<path d="M${r(lx)} ${r(H * 0.52)}l-4 12l4 -1l-5 14l9 -17l-4 1l3 -9Z" fill="${bw ? '#fff' : '#ffe680'}"${ST(0.5)}/>`; } }
      else if (st === 8) { for (let i = 0; i < 4; i++) { const y = H * (0.55 + i * 0.1); let d = `M-2 ${r(y)}`; for (let x = 0; x <= W + 10; x += 20) d += `Q${r(x + 10)} ${r(y - R(3, 8))} ${r(x + 20)} ${r(y)}`; d += `L${r(W + 2)} ${r(base)}L-2 ${r(base)}Z`; out += `<path d="${d}" fill="${bw ? '#fff' : c}"${ST(0.45)} opacity="${bw ? 1 : 0.35 + i * 0.12}"/>`; } }
      if (det > 0.5 && st !== 8) out += birds(Math.round(det * 5));
      return finish(); }

    // ── MOUNTAINS
    const GREEN = ['#6a9a4a', '#5a8a42', '#7aa858', '#4e7a3c'], AUT = ['#d8602a', '#e8a030', '#c8402a', '#e8c040', '#9a5a2a', '#6a8a3a'];
    function ridge(top, amp, rough, n) { const v = md(n || 64, rough); return v.map((t, i) => [W * i / (n || 64), top + (1 - t) * amp]); }
    function tree(x, y, s, k, c) { if (k === 'pine') return `<path d="M${r(x)} ${r(y - s)}L${r(x + s * 0.32)} ${r(y)}L${r(x - s * 0.32)} ${r(y)}Z" fill="${bw ? '#fff' : c}"${ST(0.4)}/>`;
      return `<line x1="${r(x)}" y1="${r(y)}" x2="${r(x)}" y2="${r(y - s * 0.4)}" stroke="${bw ? ink : '#5a4030'}" stroke-width=".5"/><circle cx="${r(x)}" cy="${r(y - s * 0.6)}" r="${r(s * 0.38)}" fill="${bw ? '#fff' : c}"${ST(0.4)}/>`; }
    const atY = (pts, x) => { const i = Math.max(0, Math.min(pts.length - 2, Math.floor(x / W * (pts.length - 1)))), a = pts[i], b = pts[i + 1], t = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; };
    function peaksShade(pts, c) { let s = ''; for (let i = 1; i < pts.length - 1; i++) { if (!(pts[i][1] < pts[i - 1][1] && pts[i][1] <= pts[i + 1][1])) continue; let j = i + 1; while (j < pts.length - 1 && pts[j + 1][1] >= pts[j][1]) j++;
        const pk = pts[i], vl = pts[j], dep = Math.min(base, Math.max(vl[1], pk[1] + (base - pk[1]) * R(0.55, 0.8))), foot = [pk[0] + (vl[0] - pk[0]) * R(0.35, 0.6), dep]; const mid = [pk[0] + (foot[0] - pk[0]) * 0.35 + R(-1.5, 1.5), pk[1] + (dep - pk[1]) * 0.5];
        s += `<path d="${P(pts.slice(i, j + 1))}L${r(foot[0])} ${r(foot[1])}L${r(mid[0])} ${r(mid[1])}Z" fill="${bw ? 'none' : dk(c, 0.22)}"${bw ? '' : ' opacity=".4"'}/>`;
        if (bw) s += `<path d="M${r(pk[0])} ${r(pk[1])}L${r(mid[0])} ${r(mid[1])}L${r(foot[0])} ${r(foot[1] - 4)}" fill="none" stroke="${ink}" stroke-width=".4"/>`; } return s; }
    function snow(pts, line) { let s = '', run = []; const flush = () => { if (run.length > 1) { let d = P(run); for (let k = run.length - 1; k >= 0; k -= 2) { const x = run[k][0]; d += `L${r(x)} ${r(Math.max(run[k][1], line + R(-2, 4)))}L${r(x - 1.5)} ${r(Math.max(run[k][1], line + R(3, 9)))}`; } s += `<path d="${d}Z" fill="${bw ? '#fff' : '#f4f8fc'}"${ST(0.45)}/>`; } run = []; };
      pts.forEach((p) => { if (p[1] < line) run.push(p); else flush(); }); flush(); return s; }
    if (kind === 'mountains') {
      const PAL = { 1: ['#7a8aa0', '#5e6e86', '#4a586e', '#3a4658'], 2: ['#a8b8d0', '#8aa0bc', '#6a84a4', '#4e6888'], 3: ['#9ac07a', '#7aa85a', '#5e9048', '#4a7a3a'], 4: ['#e0a070', '#c8784a', '#b0603a', '#8e4a2e'],
        5: ['#8a8078', '#6e645c', '#5a5048', '#463c36'], 6: ['#b8c8c0', '#90a8a0', '#6a8a80', '#4a6a60'], 7: ['#8a9488', '#6e786e', '#565e56', '#3e463e'], 8: ['#d0e0ee', '#b0c8de', '#90b0cc', '#7098b8'], 9: ['#d8b870', '#c89a48', '#a88a3e', '#8a7a34'], 10: ['#8ab0c8', '#6890b0', '#4e7898', '#386080'] }[st];
      if (det > 0.3 && tod !== 1 || det > 0.7) out += sun(W * R(0.6, 0.9), H * R(0.15, 0.3), H * 0.07);
      const L = lay; for (let li = 0; li < L; li++) { const back = L - 1 - li, k = L === 1 ? 1 : li / (L - 1), c0 = PAL[Math.min(3, Math.round(k * 3))], c = tint(mix(c0, '#e8eef4', back * haze * 0.25)), top = H * (0.12 + li * 0.1), amp = H * (0.55 - li * 0.08);
        let pts;
        if (st === 3 || st === 9) pts = ridge(top + H * 0.2, amp * 0.6, 0.3, 16);
        else if (st === 4) { pts = []; let x = -5; while (x < W + 5) { const w = R(30, 90) * (W / 400 + 0.5) / 1.5, h = li === L - 1 ? R(0.3, 0.6) : R(0.2, 0.45); if (rs() < 0.55) { const yt = base - H * h; pts.push([x, base - 2], [x + w * 0.12, yt + 3], [x + w * 0.16, yt], [x + w * 0.84, yt], [x + w * 0.88, yt + 3], [x + w, base - 2]); } else pts.push([x, base - 1], [x + w, base - 1 - R(0, 3)]); x += w; } }
        else if (st === 5 && li === L - 1) { const cx = W * R(0.35, 0.65), cw = H * 1.6, ct = H * 0.28; pts = [[-5, base - 5], [cx - cw, base - H * 0.12], [cx - cw * 0.18, ct], [cx - cw * 0.08, ct + 3], [cx + cw * 0.08, ct + 3], [cx + cw * 0.18, ct], [cx + cw, base - H * 0.12], [W + 5, base - 4]];
          if (det > 0.2) for (let k = 0; k < 6; k++) { const pr = H * R(0.06, 0.12); out += `<circle cx="${r(cx + k * 6 + R(-3, 3))}" cy="${r(ct - 6 - k * 7)}" r="${r(pr)}" fill="${bw ? '#fff' : mix('#9a948e', '#e8e4e0', k / 6)}"${ST(0.4)} opacity="${bw ? 1 : 0.85}"/>`; } }
        else if (st === 6) { pts = []; let x = -5; while (x < W + 5) { const w = R(14, 30), h = H * R(0.3, 0.75) * (1 - back * 0.15); pts.push([x, base - 3], [x + w * 0.05, base - h * 0.6], [x + w * 0.2, base - h], [x + w * 0.8, base - h + R(-2, 2)], [x + w * 0.95, base - h * 0.55], [x + w, base - 3]); x += w + R(2, 14); } }
        else if (st === 10) pts = ridge(top, amp, 0.55, 8);
        else pts = ridge(top, amp, st === 7 ? 0.62 : 0.5, 64);
        if (st === 7 && li === L - 1) pts = pts.map((p) => [p[0], Math.min(p[1], base - H * 0.18)]);
        const poly = (st === 3 || st === 9 ? smooth(pts) : P(pts)) + `L${r(W + 2)} ${r(base)}L-2 ${r(base)}Z`;
        out += `<path d="${poly}" fill="${bw ? '#fff' : c}"${ST()}/>`;
        if (st === 10 && !bw) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = [(a[0] + b[0]) / 2 + R(-6, 6), base - (base - Math.min(a[1], b[1])) * R(0.3, 0.5)]; out += `<path d="M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}L${r(m[0])} ${r(m[1])}Z" fill="${dk(c, R(0, 0.2))}"/><path d="M${r(a[0])} ${r(a[1])}L${r(m[0])} ${r(m[1])}L${r(a[0])} ${r(base)}Z" fill="${lt(c, R(0, 0.12))}"/>`; } }
        if ((st === 1 || st === 2 || st === 5 || st === 7 || st === 8) && st !== 10) out += peaksShade(pts, c);
        if ((st === 1 || st === 8 || tod === 6) && det > 0.1 && li >= L - 2) out += snow(pts, Math.min(...pts.map((p) => p[1])) + amp * (st === 8 ? 0.55 : 0.3));
        if (st === 4 && det > 0.1) { const id = uid + 'm' + li; defs += `<clipPath id="${id}"><path d="${poly}"/></clipPath>`; let s = ''; for (let y = top; y < base; y += R(2.5, 5)) s += `<line x1="0" y1="${r(y)}" x2="${r(W)}" y2="${r(y + R(-0.5, 0.5))}" stroke="${bw ? ink : dk(c, 0.18)}" stroke-width="${r(R(0.3, 0.8))}" opacity=".6"/>`; out += `<g clip-path="url(#${id})">${s}</g>`; }
        if (st === 8 && det > 0.2 && li === L - 1) for (let i = 0; i < 8; i++) { const x = R(0, W), y = atY(pts, x) + R(5, 20); out += `<path d="M${r(x)} ${r(y)}l${r(R(2, 5))} ${r(R(2, 5))}l${r(R(-1, 2))} ${r(R(2, 4))}" fill="none" stroke="${bw ? ink : '#6a8aa8'}" stroke-width=".4"/>`; }
        if ((st === 3 || st === 9 || st === 1) && li === L - 1 && det > 0.15) { const n = Math.round(det * W / (st === 1 ? 14 : 7)); for (let i = 0; i < n; i++) { const x = R(0, W), y = atY(pts, x); if (st === 1 && y < base - H * 0.25) continue; const yy = st === 1 ? R(y + 2, base) : y + R(1, (base - y) * 0.5), sz = R(6, 11) * (0.7 + 0.6 * (yy - y) / Math.max(1, base - y));
            out += tree(x, yy, sz, st === 1 || (st === 3 && rs() < 0.4) ? 'pine' : 'round', st === 9 ? pick(AUT) : pick(st === 1 ? ['#3e6a4a', '#355e40', '#4a7a52'] : GREEN)); } }
        if (st === 6 && haze && li < L - 1 && !bw) out += `<rect x="0" y="${r(base - H * 0.35)}" width="${r(W)}" height="${r(H * 0.35)}" fill="url(#${uid}mist)"/>`; }
      if (st === 6 && !bw) defs += `<linearGradient id="${uid}mist" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f4f6f8" stop-opacity=".9"/><stop offset="1" stop-color="#f4f6f8" stop-opacity="0"/></linearGradient>`;
      if (st === 7 || (st === 6 && det > 0.5)) { const wy = base - H * 0.16; out += `<rect x="0" y="${r(wy)}" width="${r(W)}" height="${r(base - wy)}" fill="${bw ? '#fff' : tint('#6a90b0')}"${ST(0.4)}/>`; for (let i = 0; i < 12; i++) { const x = R(0, W), y = R(wy + 2, base - 1); out += `<line x1="${r(x)}" y1="${r(y)}" x2="${r(x + R(4, 12))}" y2="${r(y)}" stroke="${bw ? ink : '#c8dcec'}" stroke-width=".4"/>`; } }
      if (det > 0.6) out += birds(Math.round(det * 4));
      return finish(); }

    // ── DUNES: a gentle windward rise to a sharp crest, a darker slip face; ripples, grass, palms, rocks, camels as details
    const SAND = { 1: '#e8c48a', 2: '#e0b070', 3: '#e8b878', 4: '#e4c08a', 5: '#d89a5a', 6: '#e8c890', 7: '#f2f0ea', 8: '#e2b47a', 9: '#e8d4a8', 10: '#c8683a' }[st];
    if (det > 0.3) out += sun(W * R(0.1, 0.9), H * R(0.15, 0.3), H * 0.07);
    const L = st === 3 ? Math.max(3, lay + 1) : lay;
    for (let li = 0; li < L; li++) { const back = L - 1 - li, sand = tint(mix(st === 7 ? SAND : mix(SAND, '#fff', back * 0.08), '#f0e0d0', back * haze * 0.3)), shade = st === 7 ? tint('#b8c4d8') : tint(dk(SAND, 0.22 - back * 0.03));
      const top = H * (0.42 + li * 0.11), n = Math.max(1, Math.round((1 + cnt * 2.2) * W / 400)) + (st === 5 ? 0 : li);
      let crests = []; for (let i = 0; i < n; i++) crests.push([W * (i + R(0.3, 0.7)) / n, top + R(0, H * 0.15)]);
      if (st === 5 && li === L - 1) crests = [[W * R(0.35, 0.65), H * 0.3]];
      let d = `M-2 ${r(base)}`, slips = '', rip = '';
      crests.forEach(([cx, cy], i) => { const lx = i ? (crests[i - 1][0] + cx) / 2 : -2, rx = i < crests.length - 1 ? (cx + crests[i + 1][0]) / 2 : W + 2, foot = base - H * 0.04 * (li + 1);
        d += `L${r(lx)} ${r(foot)}C${r(lx + (cx - lx) * 0.45)} ${r(foot - (foot - cy) * 0.15)} ${r(cx - (cx - lx) * 0.4)} ${r(cy)} ${r(cx)} ${r(cy)}C${r(cx + (rx - cx) * 0.12)} ${r(cy + 0.5)} ${r(cx + (rx - cx) * 0.3)} ${r(foot)} ${r(rx)} ${r(foot)}`;
        const sw = st === 2 ? 0.55 : 0.4; slips += `<path d="M${r(cx)} ${r(cy)}C${r(cx + (rx - cx) * 0.12)} ${r(cy + 0.5)} ${r(cx + (rx - cx) * 0.3)} ${r(foot)} ${r(rx)} ${r(foot)}L${r(cx + (rx - cx) * sw)} ${r(foot)}Q${r(cx + (rx - cx) * 0.1)} ${r(cy + (foot - cy) * 0.6)} ${r(cx)} ${r(cy)}Z" fill="${bw ? 'none' : shade}"${bw ? ` stroke="${ink}" stroke-width=".4"` : ''}/>`;
        if (st === 5) for (let k = 0; k < 3; k++) { const ex = cx + (k - 1) * R(30, 50), ey = foot - R(2, 6); slips += `<path d="M${r(cx)} ${r(cy)}Q${r((cx + ex) / 2)} ${r((cy + ey) / 2 - 4)} ${r(ex)} ${r(ey)}" fill="none" stroke="${bw ? ink : lt(SAND, 0.3)}" stroke-width=".6"/>`; }
        if ((st === 4 || det > 0.6) && li === L - 1) for (let k = 1; k < 7; k++) { const t = k / 7, x0 = lx + (cx - lx) * t * 0.9, y0 = foot - (foot - cy) * t * t * 0.9; rip += `<path d="M${r(x0 - 8)} ${r(y0 + 2.5)}q${r(4)} -1.2 ${r(8)} 0t${r(8)} 0" fill="none" stroke="${bw ? ink : dk(sand, 0.12)}" stroke-width=".35" opacity=".8"/>`; } });
      d += `L${r(W + 2)} ${r(base)}Z`;
      out += `<path d="${d}" fill="${bw ? '#fff' : sand}"${ST()}/>${slips}${rip}`;
      if (!bw) out += `<path d="${d.replace(/^M[^L]*/, 'M-2 ' + r(base))}" fill="none" stroke="${lt(sand, 0.4)}" stroke-width=".5" opacity=".7"/>`;
      if (st === 8 && li === 0 && det > 0.1) { const cx = crests[Math.floor(crests.length / 2)], k = 3 + Math.round(det * 3); for (let i = 0; i < k; i++) { const x0 = cx[0] - 24 + i * 9, y0 = cx[1] + 1.5 + Math.abs(i - k / 2) * 0.4, cc = bw ? ink : tint('#5a3a2a'); out += `<g transform="translate(${r(x0)} ${r(y0)}) scale(1.8) translate(${r(-x0)} ${r(-y0)})">`; const x = x0, y = y0;
          out += `<path d="M${r(x)} ${r(y - 2.6)}q1 -1.6 2 0q.6 -1 1.2 0l.8 -1.2l.6 .2l-.8 1.6q-.2 .8 -.8 1h-3Z" fill="${cc}"/><path d="M${r(x + 0.3)} ${r(y - 1.6)}v1.6M${r(x + 2.8)} ${r(y - 1.6)}v1.6" stroke="${cc}" stroke-width=".35"/></g>`; } } }
    if (st === 6 && det > 0.05) { const cx = W * R(0.3, 0.7), y = base - 4; out += `<ellipse cx="${r(cx)}" cy="${r(y)}" rx="${r(H * 0.45)}" ry="${r(H * 0.05)}" fill="${bw ? '#fff' : tint('#5aa0c0')}"${ST(0.45)}/>`;
      for (let i = 0; i < 3 + Math.round(det * 3); i++) { const x = cx + R(-H * 0.5, H * 0.5), h = H * R(0.28, 0.45), b = R(-5, 5); out += `<path d="M${r(x)} ${r(y - 1)}Q${r(x + b * 0.4)} ${r(y - h * 0.6)} ${r(x + b)} ${r(y - h)}" fill="none" stroke="${bw ? ink : '#7a5a3a'}" stroke-width="1"/>`;
        for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55, L2 = H * R(0.12, 0.18); out += `<path d="M${r(x + b)} ${r(y - h)}q${r(Math.cos(a) * L2 * 0.6)} ${r(Math.sin(a) * L2 * 0.6 - 3)} ${r(Math.cos(a) * L2)} ${r(Math.sin(a) * L2 + 2)}" fill="none" stroke="${bw ? ink : pick(['#3a7a3a', '#4a8a3a', '#2e6a34'])}" stroke-width="1.1" stroke-linecap="round"/>`; } }
      for (let i = 0; i < 5; i++) out += `<circle cx="${r(cx + R(-H * 0.55, H * 0.55))}" cy="${r(y - 1.5)}" r="${r(R(2, 3.5))}" fill="${bw ? '#fff' : pick(GREEN)}"${ST(0.4)}/>`; }
    if (st === 9 && det > 0.05) { const wy = base - H * 0.08; out += `<rect x="0" y="${r(wy)}" width="${r(W)}" height="${r(base - wy)}" fill="${bw ? '#fff' : tint('#7ab0c8')}"${ST(0.4)}/>`;
      for (let i = 0; i < W / 4 * det; i++) { const x = R(0, W), y = R(H * 0.55, wy - 1); out += `<path d="M${r(x)} ${r(y)}l${r(R(-1.5, -0.5))} ${r(R(-4, -2))}M${r(x)} ${r(y)}l${r(R(-0.3, 0.3))} ${r(R(-5, -3))}M${r(x)} ${r(y)}l${r(R(0.5, 1.5))} ${r(R(-4, -2))}" stroke="${bw ? ink : pick(['#7a9a4a', '#8aa858', '#6a8a3e'])}" stroke-width=".35"/>`; }
      for (let x = R(10, 30); x < W; x += R(14, 22)) out += `<line x1="${r(x)}" y1="${r(wy - 1)}" x2="${r(x)}" y2="${r(wy - 6)}" stroke="${bw ? ink : '#8a6a4a'}" stroke-width=".6"/>`; }
    if (st === 10 && det > 0.05) for (let i = 0; i < 1 + Math.round(det * 2 * W / 400); i++) { const x = R(0, W - 40), w = R(25, 50), h = H * R(0.3, 0.55), c = tint('#a84e2e'); const pts = [[x, base], [x + w * 0.1, base - h * 0.7], [x + w * 0.25, base - h], [x + w * 0.7, base - h * R(0.85, 1)], [x + w * 0.85, base - h * 0.6], [x + w, base]];
      out += `<path d="${P(pts)}Z" fill="${bw ? '#fff' : c}"${ST()}/>` + (bw ? '' : `<path d="M${r(x + w * 0.7)} ${r(base - h * 0.92)}L${r(x + w * 0.85)} ${r(base - h * 0.6)}L${r(x + w)} ${r(base)}L${r(x + w * 0.6)} ${r(base)}Z" fill="${dk(c, 0.25)}" opacity=".7"/>`); }
    if (det > 0.7) out += birds(2);
    return finish();

    function finish() { const tx = Math.round(o.tex == null ? 40 : o.tex), T2 = window.ABD_rows && !bw && tx ? window.ABD_rows.texture(uid + 'tx', tx, seed, { warp: 1 + Math.max(-100, Math.min(100, +o.warp || 0)) / 100 }) : '';
      return `<defs>${defs}${T2}</defs>${T2 ? `<g filter="url(#${uid}tx)">${out}</g>` : out}`; } }

  window.ABD_land = { render, STY, TODS };
  (window.ABD_stripEngines = window.ABD_stripEngines || {}).land = { render };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const list = (A) => A.slice(1).map((n, i) => (i + 1) + ' ' + n).join(', ');
  [['clouds', 'Clouds and sky', '#ffffff'], ['mountains', 'Mountains and hills', '#7a8aa0'], ['dunes', 'Dunes and desert', '#e8c48a']].forEach(([k, l, c]) =>
    ABD_geo.addShape('land-' + k, { l, grp: 'Scenes & rows', tip: l + ' as a line or segment: ' + list(STY[k]), mainPart: 'land', noLight: () => true, pal: { land: c },
      s: [['style', 'Style', 1, 1, 10, list(STY[k]), 1], ['tod', 'Time of day', 0, 0, 6, '0 = the style’s own; ' + list(TODS), 1], ['det', 'Details', 0, 60, 100, 'Snow, trees, strata, ripples, birds, sun or moon, grass, rocks'],
        ['lay', 'Layers', 1, 2, 4, 'Ranges or rows of dunes one behind the other', 1], ['cnt', 'How many', 0, 60, 100, 'How many clouds or dunes'], ['haze', 'Haze', 0, 40, 100, 'Far layers fade into the air'], ['tex', 'Texture', 0, 40, 100, 'Surface: 0 flat colour; more = a bump map']],
      base(o, x) { return { sd: Math.floor(x.rs() * 1e6) }; },
      parts: [{ id: 'land', l, tip: l, draw: (x) => `<g transform="translate(0 45)">${render(Object.assign({}, x.o, { kind: k }), x.geo.sd, 200, 110, x.uid + 'ld', x.mode === 'bw')}</g>` }] }));
})();

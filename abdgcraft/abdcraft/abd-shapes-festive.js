/* ABDGCraft shape plugin: FESTIVITIES (2026-12-26). Holidays from New Year’s Day to May Day, birthdays and events.
   1. Festivities: one maker for any occasion: the occasion gives the colours and the motif, the layout gives the
      arrangement (bunting, confetti burst, streamers, balloon bunch, rosette, sparkle frame, motif ring, banner).
      Every occasion is also its own family (search “Holi”, “Mardi Gras”…), its layout by the seed: good for Make many.
   2. Motif pictures that were missing: π, Holi colour burst, Nowruz sabzeh and goldfish bowl, crescent and star,
      seder plate, king cake, Mardi Gras beads, jester hat, maypole, May basket, sapling, recycle sign, lucky coin,
      party horn, stovepipe hat.
   Four layers: Shadow, Main, Detail (strings, confetti, sparkles), Shine. Natural drift, never jitter: positions wander
   with two slow waves from the seed, like a hand placing them. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape || !window.ABD_obj) return;
  const { r2, P } = ABD_geo.lib;
  const K = window.ABD_obj, { lt, dk, rich, fill, contact, glow, glint, tube, ell, pickOf, hash, poly } = K;
  const TAU = Math.PI * 2, cs = Math.cos, sn = Math.sin;
  // hand-like drift: two slow waves (not random jitter), seeded
  const drift = (sd, i, amp) => amp * (0.65 * sn(i * 0.83 + sd * 1.7) + 0.35 * sn(i * 2.21 + sd * 0.9));
  const pt = (cx, cy, r, a) => [cx + r * cs(a), cy + r * sn(a)];

  // ---------------------------------------------------------------- motif outlines (paths, any size)
  const D = {
    star(cx, cy, r, n = 5, k = 0.45, rot = -Math.PI / 2) { const L = []; for (let i = 0; i < n * 2; i++) L.push(pt(cx, cy, i % 2 ? r * k : r, rot + i * Math.PI / n)); return poly(L, true); },
    heart(cx, cy, s) { const w = s * 0.5; return `M${P(cx, cy + s * 0.42)}C${P(cx - w * 1.25, cy - s * 0.05)} ${P(cx - w * 0.75, cy - s * 0.62)} ${P(cx, cy - s * 0.22)}C${P(cx + w * 0.75, cy - s * 0.62)} ${P(cx + w * 1.25, cy - s * 0.05)} ${P(cx, cy + s * 0.42)}Z`; },
    egg(cx, cy, s) { const w = s * 0.36, h = s * 0.48; return `M${P(cx, cy - h)}C${P(cx + w * 0.95, cy - h)} ${P(cx + w * 1.12, cy + h * 0.25)} ${P(cx + w * 0.92, cy + h * 0.55)}C${P(cx + w * 0.6, cy + h * 1.02)} ${P(cx - w * 0.6, cy + h * 1.02)} ${P(cx - w * 0.92, cy + h * 0.55)}C${P(cx - w * 1.12, cy + h * 0.25)} ${P(cx - w * 0.95, cy - h)} ${P(cx, cy - h)}Z`; },
    crescent(cx, cy, s) { const R = s * 0.48, r = R * 0.82; return `M${P(cx + R * 0.18, cy - R * 0.98)}A${r2(R)} ${r2(R)} 0 1 0 ${P(cx + R * 0.18, cy + R * 0.98)}A${r2(r)} ${r2(r)} 0 1 1 ${P(cx + R * 0.18, cy - R * 0.98)}Z`; },
    leaf(cx, cy, s, a = 0) { const L = s * 0.5, W = s * 0.24, c = cs(a), si = sn(a), T = (x, y) => P(cx + x * c - y * si, cy + x * si + y * c);
      return `M${T(-L, 0)}C${T(-L * 0.3, -W * 1.3)} ${T(L * 0.5, -W)} ${T(L, 0)}C${T(L * 0.5, W)} ${T(-L * 0.3, W * 1.3)} ${T(-L, 0)}Z`; },
    petal(cx, cy, s, a) { return D.leaf(cx + cs(a) * s * 0.42, cy + sn(a) * s * 0.42, s * 0.84, a); },
    diamond(cx, cy, s) { return poly([[cx, cy - s * 0.55], [cx + s * 0.36, cy], [cx, cy + s * 0.55], [cx - s * 0.36, cy]], true); },
    coin(cx, cy, s) { const R = s * 0.48, h = s * 0.13; return ell(cx, cy, R, R) + `M${P(cx - h, cy - h)}L${P(cx - h, cy + h)}L${P(cx + h, cy + h)}L${P(cx + h, cy - h)}Z`; },
    splash(cx, cy, s, sd) { const L = []; const n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = s * (0.34 + 0.16 * (0.5 + 0.5 * sn(i * 2.7 + sd)) + (i % 3 === 0 ? 0.08 : 0)); L.push(pt(cx, cy, r, a)); }
      const mid = (i) => { const p = L[i % n], q = L[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, m0 = mid(n - 1);
      let d = `M${P(m0[0], m0[1])}` + L.map((p, i) => { const m = mid(i); return `Q${P(p[0], p[1])} ${P(m[0], m[1])}`; }).join('') + 'Z';   // smooth blob through the midpoints
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + sd, [x, y] = pt(cx, cy, s * (0.62 + 0.08 * (i % 2)), a); d += ell(x, y, s * 0.05, s * 0.05); } return d; },
    ring(cx, cy, s) { const R = s * 0.3, w = s * 0.07; return ell(cx - R * 0.55, cy, R, R) + ell(cx - R * 0.55, cy, R - w, R - w) + ell(cx + R * 0.55, cy, R, R) + ell(cx + R * 0.55, cy, R - w, R - w); },
    cap(cx, cy, s) { const w = s * 0.55, h = s * 0.2; return poly([[cx - w, cy - h * 0.2], [cx, cy - h * 1.3], [cx + w, cy - h * 0.2], [cx, cy + h * 0.8]], true) + `M${P(cx - w * 0.55, cy + h * 0.3)}L${P(cx - w * 0.55, cy + h * 1.5)}Q${P(cx, cy + h * 2.2)} ${P(cx + w * 0.55, cy + h * 1.5)}L${P(cx + w * 0.55, cy + h * 0.3)}L${P(cx, cy + h * 0.8)}Z`; },
    crown(cx, cy, s) { const w = s * 0.5, h = s * 0.42; return poly([[cx - w, cy + h * 0.5], [cx - w, cy - h * 0.5], [cx - w * 0.5, cy], [cx, cy - h * 0.75], [cx + w * 0.5, cy], [cx + w, cy - h * 0.5], [cx + w, cy + h * 0.5]], true); },
    matzah(cx, cy, s) { const w = s * 0.46, L = []; for (let i = 0; i <= 8; i++) { const t = i / 8; L.push([cx - w + 2 * w * t, cy - w + drift(3, i, s * 0.012)]); } for (let i = 0; i <= 8; i++) { const t = i / 8; L.push([cx + w + drift(5, i, s * 0.012), cy - w + 2 * w * t]); }
      for (let i = 0; i <= 8; i++) { const t = i / 8; L.push([cx + w - 2 * w * t, cy + w + drift(7, i, s * 0.012)]); } for (let i = 0; i <= 8; i++) { const t = i / 8; L.push([cx - w + drift(9, i, s * 0.012), cy + w - 2 * w * t]); } return poly(L, true); },
    globe(cx, cy, s) { return ell(cx, cy, s * 0.48, s * 0.48); },
    sun(cx, cy, s) { return D.star(cx, cy, s * 0.5, 12, 0.72, 0); },
    flower(cx, cy, s) { let d = ''; for (let i = 0; i < 5; i++) d += D.petal(cx, cy, s * 0.5, -Math.PI / 2 + i * TAU / 5); return d; },
    candle(cx, cy, s) { return `M${P(cx - s * 0.1, cy - s * 0.15)}L${P(cx + s * 0.1, cy - s * 0.15)}L${P(cx + s * 0.1, cy + s * 0.5)}L${P(cx - s * 0.1, cy + s * 0.5)}Z`; },
    flame(cx, cy, s) { const w = s * 0.12, h = s * 0.32; return `M${P(cx, cy - h)}C${P(cx + w, cy - h * 0.4)} ${P(cx + w * 1.1, cy)} ${P(cx, cy)}C${P(cx - w * 1.1, cy)} ${P(cx - w, cy - h * 0.4)} ${P(cx, cy - h)}Z`; },
  };
  // glyphs drawn as strokes: π, ?, and the shamrock (three hearts on a stem)
  const pi = (x, cx, cy, s, c) => { const w = Math.max(1.2, s * 0.13);
    return x.L(`M${P(cx - s * 0.46, cy - s * 0.22)}Q${P(cx - s * 0.4, cy - s * 0.36)} ${P(cx - s * 0.2, cy - s * 0.34)}L${P(cx + s * 0.44, cy - s * 0.36)}`, c, w)
      + x.L(`M${P(cx - s * 0.16, cy - s * 0.34)}Q${P(cx - s * 0.14, cy + s * 0.1)} ${P(cx - s * 0.3, cy + s * 0.42)}`, c, w)
      + x.L(`M${P(cx + s * 0.16, cy - s * 0.34)}L${P(cx + s * 0.15, cy + s * 0.26)}Q${P(cx + s * 0.18, cy + s * 0.42)} ${P(cx + s * 0.36, cy + s * 0.32)}`, c, w); };
  const qmark = (x, cx, cy, s, c) => { const w = Math.max(1.2, s * 0.14);
    return x.L(`M${P(cx - s * 0.24, cy - s * 0.18)}C${P(cx - s * 0.24, cy - s * 0.5)} ${P(cx + s * 0.28, cy - s * 0.5)} ${P(cx + s * 0.26, cy - s * 0.2)}C${P(cx + s * 0.24, cy - s * 0.02)} ${P(cx, cy)} ${P(cx, cy + s * 0.16)}`, c, w) + x.F(ell(cx, cy + s * 0.38, w * 0.6, w * 0.6), c); };
  const shamrockD = (cx, cy, s) => { let d = ''; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3, [hx, hy] = pt(cx, cy, s * 0.24, a); d += `<g transform="rotate(${r2(a * 180 / Math.PI + 90)} ${r2(hx)} ${r2(hy)})"><path d="${D.heart(hx, hy, s * 0.5)}"/></g>`; } return d; };

  // one motif drawn small or large: returns svg (main colour c, accent a)
  function motif(x, id, cx, cy, s, c, a, sd = 1, kind = 'flat') {
    const F = (d, col, k = kind) => fill(x, d, col, k);
    switch (id) {
      case 'heart': return F(D.heart(cx, cy, s), c, 'sphere');
      case 'egg': { const d = D.egg(cx, cy, s); let band = ''; if (s > 14) { const w = s * 0.36; band = x.F(`M${P(cx - w * 1.02, cy)}Q${P(cx - w * 0.5, cy - s * 0.08)} ${P(cx, cy)}T${P(cx + w * 1.02, cy)}L${P(cx + w * 1.0, cy + s * 0.1)}Q${P(cx + w * 0.5, cy + s * 0.02)} ${P(cx, cy + s * 0.1)}T${P(cx - w * 1.0, cy + s * 0.1)}Z`, a); } return F(d, c, 'sphere') + band; }
      case 'shamrock': return x.L(`M${P(cx, cy + s * 0.05)}Q${P(cx + s * 0.06, cy + s * 0.3)} ${P(cx + s * 0.16, cy + s * 0.48)}`, dk(c, 0.2), Math.max(1, s * 0.06))
        + `<g fill="${x.mode === 'colour' ? c : x.mode === 'bw' ? '#fff' : '#9aa1a8'}" stroke="${x.mode === 'colour' && x.look === 'flat' ? 'none' : '#1d2330'}" stroke-width="${r2(Math.max(0.5, x.w * 0.6))}">${shamrockD(cx, cy - s * 0.06, s)}</g>`;
      case 'crescent': return F(D.crescent(cx - s * 0.08, cy, s), c, 'flat') + F(D.star(cx + s * 0.26, cy - s * 0.05, s * 0.16), a);
      case 'star': return F(D.star(cx, cy, s * 0.5), c, 'flat') + glint(x, cx - s * 0.1, cy - s * 0.15, s * 0.07);
      case 'leaf': return F(D.leaf(cx, cy, s, -0.6), c) + x.L(`M${P(cx - s * 0.36, cy + s * 0.26)}L${P(cx + s * 0.36, cy - s * 0.26)}`, dk(c, 0.3), Math.max(0.6, s * 0.03));
      case 'flower': return F(D.flower(cx, cy, s), c) + F(ell(cx, cy, s * 0.14, s * 0.14), a, 'sphere');
      case 'diamond': return F(D.diamond(cx, cy, s), c) + x.F(D.diamond(cx, cy, s * 0.45), a);
      case 'coin': return `<path d="${D.coin(cx, cy, s)}" fill-rule="evenodd" fill="${x.mode === 'colour' ? c : x.mode === 'bw' ? '#fff' : '#b5b9bf'}" stroke="${x.mode === 'colour' && x.look === 'flat' ? dk(c, 0.3) : '#1d2330'}" stroke-width="${r2(Math.max(0.6, x.w * 0.6))}"/>` + (s > 20 ? x.L(ell(cx, cy, s * 0.38, s * 0.38), dk(c, 0.3), Math.max(0.5, s * 0.02)) : '');
      case 'pi': return pi(x, cx, cy, s, c);
      case 'q': return qmark(x, cx, cy, s, c);
      case 'splash': return F(D.splash(cx, cy, s, sd), c);
      case 'ring': return `<path d="${D.ring(cx, cy, s)}" fill-rule="evenodd" fill="${x.mode === 'colour' ? c : x.mode === 'bw' ? '#fff' : '#c8c8c8'}" stroke="#1d2330" stroke-opacity="${x.mode === 'colour' && x.look === 'flat' ? 0 : 1}" stroke-width="${r2(Math.max(0.5, x.w * 0.5))}"/>`;
      case 'cap': return F(D.cap(cx, cy, s), c) + x.L(`M${P(cx, cy - s * 0.05)}L${P(cx + s * 0.4, cy + s * 0.05)}L${P(cx + s * 0.42, cy + s * 0.32)}`, a, Math.max(0.8, s * 0.04));
      case 'crown': return F(D.crown(cx, cy, s), c, 'metal') + [-0.5, 0, 0.5].map((k) => x.F(ell(cx + k * s, cy - s * (k ? 0.24 : 0.34), s * 0.05, s * 0.05), a)).join('');
      case 'matzah': { let dots = ''; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) dots += ell(cx + i * s * 0.17, cy + j * s * 0.17, s * 0.018, s * 0.018); return F(D.matzah(cx, cy, s), c) + x.F(dots, dk(c, 0.45)); }
      case 'globe': { const R = s * 0.48; return F(D.globe(cx, cy, s), c, 'sphere') + x.F(`M${P(cx - R * 0.6, cy - R * 0.5)}C${P(cx - R * 0.1, cy - R * 0.8)} ${P(cx + R * 0.1, cy - R * 0.2)} ${P(cx - R * 0.15, cy + R * 0.1)}C${P(cx - R * 0.4, cy + R * 0.4)} ${P(cx - R * 0.8, cy)} ${P(cx - R * 0.6, cy - R * 0.5)}ZM${P(cx + R * 0.3, cy + R * 0.2)}C${P(cx + R * 0.7, cy + R * 0.1)} ${P(cx + R * 0.6, cy + R * 0.6)} ${P(cx + R * 0.25, cy + R * 0.7)}C${P(cx + R * 0.1, cy + R * 0.5)} ${P(cx + R * 0.1, cy + R * 0.3)} ${P(cx + R * 0.3, cy + R * 0.2)}Z`, a); }
      case 'sun': return F(D.sun(cx, cy, s), a) + F(ell(cx, cy, s * 0.3, s * 0.3), c, 'sphere');
      case 'sprout': { let d = ''; for (let i = 0; i < 7; i++) { const bx = cx + (i - 3) * s * 0.09, h = s * (0.5 + 0.18 * sn(i * 1.9 + sd)), lean = (i - 3) * s * 0.035 + drift(sd, i, s * 0.03); d += x.L(`M${P(bx, cy + s * 0.3)}Q${P(bx + lean * 0.3, cy + s * 0.3 - h * 0.6)} ${P(bx + lean, cy + s * 0.3 - h)}`, i % 2 ? c : lt(c, 0.2), Math.max(0.8, s * 0.05)); } return d + F(`M${P(cx - s * 0.36, cy + s * 0.28)}L${P(cx + s * 0.36, cy + s * 0.28)}L${P(cx + s * 0.26, cy + s * 0.48)}L${P(cx - s * 0.26, cy + s * 0.48)}Z`, a, 'cylsoft'); }
      case 'candle': return F(D.candle(cx, cy, s), c, 'cylsoft') + F(D.flame(cx, cy - s * 0.17, s), '#ffb52e') + glow(x, cx, cy - s * 0.3, s * 0.35, '#ffd35a', 0.45);
      case 'dove': return F(`M${P(cx - s * 0.48, cy + s * 0.05)}C${P(cx - s * 0.2, cy - s * 0.05)} ${P(cx - s * 0.05, cy + s * 0.25)} ${P(cx + s * 0.2, cy + s * 0.12)}C${P(cx + s * 0.34, cy + s * 0.05)} ${P(cx + s * 0.4, cy - s * 0.08)} ${P(cx + s * 0.48, cy - s * 0.1)}C${P(cx + s * 0.38, cy - s * 0.02)} ${P(cx + s * 0.3, cy + s * 0.22)} ${P(cx + s * 0.1, cy + s * 0.3)}C${P(cx - s * 0.14, cy + s * 0.38)} ${P(cx - s * 0.36, cy + s * 0.24)} ${P(cx - s * 0.48, cy + s * 0.05)}Z`, c)
        + F(`M${P(cx - s * 0.1, cy + s * 0.08)}C${P(cx - s * 0.2, cy - s * 0.3)} ${P(cx + s * 0.05, cy - s * 0.5)} ${P(cx + s * 0.22, cy - s * 0.44)}C${P(cx + s * 0.1, cy - s * 0.25)} ${P(cx + s * 0.12, cy - s * 0.05)} ${P(cx + s * 0.04, cy + s * 0.12)}Z`, lt(c, 0.25)) + x.F(ell(cx + s * 0.4, cy - s * 0.1, s * 0.02, s * 0.02), '#1d2330');
      case 'maple': { const M = [[0, -50], [9, -30], [22, -36], [18, -14], [40, -20], [33, -4], [46, 4], [22, 14], [26, 30], [6, 22], [2, 48], [-2, 48], [-6, 22], [-26, 30], [-22, 14], [-46, 4], [-33, -4], [-40, -20], [-18, -14], [-22, -36], [-9, -30]];
        return F(poly(M.map(([u, v]) => [cx + u * s / 100, cy + v * s / 100]), true), c) + x.L(`M${P(cx, cy + s * 0.48)}L${P(cx, cy - s * 0.1)}`, dk(c, 0.3), Math.max(0.6, s * 0.03)); }
      case 'apple': return F(`M${P(cx, cy - s * 0.28)}C${P(cx + s * 0.2, cy - s * 0.42)} ${P(cx + s * 0.52, cy - s * 0.3)} ${P(cx + s * 0.44, cy + s * 0.08)}C${P(cx + s * 0.38, cy + s * 0.38)} ${P(cx + s * 0.18, cy + s * 0.5)} ${P(cx, cy + s * 0.42)}C${P(cx - s * 0.18, cy + s * 0.5)} ${P(cx - s * 0.38, cy + s * 0.38)} ${P(cx - s * 0.44, cy + s * 0.08)}C${P(cx - s * 0.52, cy - s * 0.3)} ${P(cx - s * 0.2, cy - s * 0.42)} ${P(cx, cy - s * 0.28)}Z`, c, 'sphere')
        + x.L(`M${P(cx, cy - s * 0.26)}Q${P(cx + s * 0.02, cy - s * 0.42)} ${P(cx + s * 0.08, cy - s * 0.5)}`, '#6d4c2f', Math.max(0.8, s * 0.04)) + F(D.leaf(cx + s * 0.2, cy - s * 0.42, s * 0.28, -0.4), '#4caf50');
      case 'chili': return F(`M${P(cx - s * 0.36, cy - s * 0.3)}C${P(cx - s * 0.1, cy - s * 0.34)} ${P(cx + s * 0.4, cy - s * 0.1)} ${P(cx + s * 0.44, cy + s * 0.42)}C${P(cx + s * 0.2, cy + s * 0.1)} ${P(cx - s * 0.2, cy - s * 0.04)} ${P(cx - s * 0.36, cy - s * 0.18)}Z`, c, 'cylsoft') + F(`M${P(cx - s * 0.42, cy - s * 0.32)}Q${P(cx - s * 0.38, cy - s * 0.2)} ${P(cx - s * 0.3, cy - s * 0.2)}L${P(cx - s * 0.32, cy - s * 0.3)}Z`, '#2e7d32') + x.L(`M${P(cx - s * 0.4, cy - s * 0.28)}q${r2(-s * 0.04)} ${r2(-s * 0.12)} ${r2(-s * 0.1)} ${r2(-s * 0.14)}`, '#2e7d32', Math.max(0.8, s * 0.04));
      case 'firework': { let o = glow(x, cx, cy, s * 0.6, c, 0.3); for (let i = 0; i < 16; i++) { const an = i * TAU / 16, [a1, b1] = pt(cx, cy, s * 0.14, an), [a2, b2] = pt(cx, cy, s * 0.46, an); o += x.L(`M${P(a1, b1)}L${P(a2, b2)}`, i % 2 ? a : c, Math.max(0.8, s * 0.035)) + x.F(ell(a2, b2, s * 0.03, s * 0.03), i % 2 ? c : a); } return o; }
      case 'snowflake': { let o = ''; const w = Math.max(0.8, s * 0.04); for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + i * TAU / 6, [ex, ey] = pt(cx, cy, s * 0.48, an); o += x.L(`M${P(cx, cy)}L${P(ex, ey)}`, c, w);
          for (const k of [0.28, 0.4]) { const [bx, by] = pt(cx, cy, s * k, an); [-0.6, 0.6].forEach((d) => { const [tx, ty] = pt(bx, by, s * 0.12, an + d); o += x.L(`M${P(bx, by)}L${P(tx, ty)}`, c, w * 0.8); }); } } return o + x.F(D.star(cx, cy, s * 0.1, 6, 0.6), c); }
      case 'pumpkin': return [-0.24, 0.24, 0].map((k) => F(ell(cx + k * s, cy + s * 0.06, s * (k ? 0.24 : 0.22), s * 0.36), k ? dk(c, 0.08) : c, 'sphere')).join('') + F(`M${P(cx - s * 0.04, cy - s * 0.28)}L${P(cx + s * 0.06, cy - s * 0.28)}L${P(cx + s * 0.1, cy - s * 0.44)}L${P(cx + s * 0.02, cy - s * 0.44)}Z`, '#5d4037');
      case 'acorn': return F(`M${P(cx - s * 0.26, cy - s * 0.04)}C${P(cx - s * 0.3, cy + s * 0.3)} ${P(cx - s * 0.06, cy + s * 0.48)} ${P(cx, cy + s * 0.5)}C${P(cx + s * 0.06, cy + s * 0.48)} ${P(cx + s * 0.3, cy + s * 0.3)} ${P(cx + s * 0.26, cy - s * 0.04)}Z`, c, 'sphere') + F(`M${P(cx - s * 0.34, cy - s * 0.02)}C${P(cx - s * 0.34, cy - s * 0.34)} ${P(cx + s * 0.34, cy - s * 0.34)} ${P(cx + s * 0.34, cy - s * 0.02)}Z`, a, 'dome') + x.L(`M${P(cx, cy - s * 0.26)}l${r2(s * 0.04)} ${r2(-s * 0.16)}`, '#5d4037', Math.max(0.8, s * 0.05));
      case 'tie': return F(poly([[cx - s * 0.1, cy - s * 0.48], [cx + s * 0.1, cy - s * 0.48], [cx + s * 0.06, cy - s * 0.32], [cx - s * 0.06, cy - s * 0.32]], true), dk(c, 0.15)) + F(poly([[cx - s * 0.06, cy - s * 0.32], [cx + s * 0.06, cy - s * 0.32], [cx + s * 0.2, cy + s * 0.32], [cx, cy + s * 0.5], [cx - s * 0.2, cy + s * 0.32]], true), c, 'vert') + [0, 1, 2].map((i) => x.L(`M${P(cx - s * 0.12, cy - s * 0.1 + i * s * 0.18)}L${P(cx + s * 0.14, cy - s * 0.2 + i * s * 0.18)}`, a, Math.max(0.6, s * 0.04))).join('');
      case 'pencil': { const T = (u, v) => [cx + (u - v) * 0.7071 * s, cy + (u + v) * 0.7071 * s]; return F(poly([T(-0.42, -0.08), T(0.26, -0.08), T(0.26, 0.08), T(-0.42, 0.08)], true), c, 'cyl') + F(poly([T(0.26, -0.08), T(0.44, 0), T(0.26, 0.08)], true), '#f3d2a2') + x.F(poly([T(0.38, -0.025), T(0.44, 0), T(0.38, 0.025)], true), '#333') + F(poly([T(-0.5, -0.08), T(-0.42, -0.08), T(-0.42, 0.08), T(-0.5, 0.08)], true), '#f48fb1'); }
      case 'mug': return F(`M${P(cx - s * 0.3, cy - s * 0.26)}L${P(cx + s * 0.2, cy - s * 0.26)}L${P(cx + s * 0.18, cy + s * 0.44)}L${P(cx - s * 0.28, cy + s * 0.44)}Z`, c, 'glass') + F(`M${P(cx - s * 0.26, cy - s * 0.12)}L${P(cx + s * 0.16, cy - s * 0.12)}L${P(cx + s * 0.15, cy + s * 0.4)}L${P(cx - s * 0.25, cy + s * 0.4)}Z`, '#f2a516', 'vert')
        + F(`M${P(cx - s * 0.34, cy - s * 0.24)}C${P(cx - s * 0.36, cy - s * 0.46)} ${P(cx - s * 0.1, cy - s * 0.42)} ${P(cx - s * 0.04, cy - s * 0.38)}C${P(cx + s * 0.04, cy - s * 0.48)} ${P(cx + s * 0.28, cy - s * 0.42)} ${P(cx + s * 0.24, cy - s * 0.24)}Z`, '#ffffff') + x.L(`M${P(cx + s * 0.19, cy - s * 0.1)}C${P(cx + s * 0.46, cy - s * 0.1)} ${P(cx + s * 0.46, cy + s * 0.26)} ${P(cx + s * 0.18, cy + s * 0.26)}`, dk(c, 0.2), Math.max(1, s * 0.07));
      case 'rainbow': { const R = ['#e63946', '#f07d0c', '#f2c14e', '#2a9d8f', '#2a6fb5', '#7a3fc4']; return R.map((col, i) => x.L(`M${P(cx - s * (0.48 - i * 0.06), cy + s * 0.22)}A${r2(s * (0.48 - i * 0.06))} ${r2(s * (0.48 - i * 0.06))} 0 0 1 ${P(cx + s * (0.48 - i * 0.06), cy + s * 0.22)}`, col, Math.max(1, s * 0.06))).join(''); }
      case 'diya': return F(`M${P(cx - s * 0.42, cy + s * 0.04)}Q${P(cx, cy + s * 0.5)} ${P(cx + s * 0.42, cy + s * 0.04)}Q${P(cx + s * 0.3, cy + s * 0.12)} ${P(cx + s * 0.1, cy + s * 0.1)}L${P(cx - s * 0.1, cy + s * 0.1)}Q${P(cx - s * 0.3, cy + s * 0.12)} ${P(cx - s * 0.42, cy + s * 0.04)}Z`, c, 'cylsoft') + F(D.flame(cx, cy + s * 0.06, s * 1.1), '#ffb52e') + glow(x, cx, cy - s * 0.12, s * 0.4, '#ffd35a', 0.45);
      case 'tree': return F(poly([[cx, cy - s * 0.5], [cx + s * 0.22, cy - s * 0.18], [cx + s * 0.12, cy - s * 0.18], [cx + s * 0.32, cy + s * 0.14], [cx + s * 0.18, cy + s * 0.14], [cx + s * 0.4, cy + s * 0.38], [cx - s * 0.4, cy + s * 0.38], [cx - s * 0.18, cy + s * 0.14], [cx - s * 0.32, cy + s * 0.14], [cx - s * 0.12, cy - s * 0.18], [cx - s * 0.22, cy - s * 0.18]], true), c, 'vert') + F(`M${P(cx - s * 0.06, cy + s * 0.38)}L${P(cx + s * 0.06, cy + s * 0.38)}L${P(cx + s * 0.06, cy + s * 0.5)}L${P(cx - s * 0.06, cy + s * 0.5)}Z`, '#6d4c2f') + x.F(D.star(cx, cy - s * 0.5, s * 0.08), a);
      case 'flag': { const w = s * 0.46, h = s * 0.32; let o = x.L(`M${P(cx - w, cy - h)}L${P(cx - w, cy + s * 0.5)}`, '#6d6d6d', Math.max(0.8, s * 0.035)); const wave = (t) => s * 0.04 * sn(t * Math.PI * 2);
        for (let i = 0; i < 5; i++) { const y0 = cy - h + i * h * 2 / 5, y1 = y0 + h * 2 / 5; o += x.F(`M${P(cx - w, y0)}Q${P(cx, y0 + wave(0.25) * 2)} ${P(cx + w, y0)}L${P(cx + w, y1)}Q${P(cx, y1 + wave(0.25) * 2)} ${P(cx - w, y1)}Z`, i % 2 ? a : c); } return o; }
      default: return F(D.star(cx, cy, s * 0.5), c);
    }
  }

  // ---------------------------------------------------------------- the occasions: colours and motifs
  const OCC = [
    ['newyear', 'New Year’s Day', ['#d4a017', '#f2c14e', '#1d2330', '#c0c6cf', '#ffffff'], ['star', 'star', 'diamond'], 'Midnight gold, silver and black: stars, sparkles and confetti'],
    ['epiphany', 'Three Kings Day (Epiphany)', ['#d4a017', '#6a2c91', '#b5121b', '#f2c14e'], ['crown', 'star', 'diamond'], 'Gold, royal purple and red: crowns and the star'],
    ['lunar', 'Lunar New Year', ['#c8102e', '#f2c14e', '#8b0000', '#ffd35a'], ['coin', 'flower', 'diamond'], 'Lucky red and gold: coins, plum blossom'],
    ['mlk', 'Martin Luther King Jr. Day', ['#1f4e9a', '#f2c14e', '#ffffff', '#5b8fd8'], ['dove', 'star', 'heart'], 'Blue, gold and white: doves of peace'],
    ['groundhog', 'Groundhog Day', ['#8a5a2b', '#5c8a3a', '#87b8e8', '#f2c14e'], ['sun', 'leaf', 'flower'], 'Earth brown, early green and a hopeful sun'],
    ['valentine', 'Valentine’s Day', ['#d62839', '#ff5d8f', '#ffd6e8', '#ffffff', '#9d0208'], ['heart', 'heart', 'flower'], 'Reds and pinks: hearts and flowers'],
    ['presidents', 'Presidents’ Day', ['#b31942', '#ffffff', '#0a3161', '#c9d3e3'], ['star', 'star', 'diamond'], 'Red, white and blue: stars'],
    ['mardigras', 'Mardi Gras', ['#6a2c91', '#f2c14e', '#1f8a3a', '#a855f7'], ['diamond', 'crown', 'star'], 'Purple, gold and green: harlequin diamonds and crowns'],
    ['piday', 'Pi Day (14 March)', ['#1f6fb2', '#2a9d8f', '#f2c14e', '#f6efe1'], ['pi', 'pi', 'star'], 'π in blues and teal'],
    ['stpatricks', 'St Patrick’s Day', ['#1f8a3a', '#4caf50', '#a5d6a7', '#f2c14e'], ['shamrock', 'shamrock', 'coin'], 'Greens and gold: shamrocks and gold coins'],
    ['holi', 'Holi', ['#e91e8c', '#ffd60a', '#00b4d8', '#ff7a00', '#38b000', '#9b5de5'], ['splash', 'splash', 'flower'], 'Every colour thrown: powder splashes'],
    ['nowruz', 'Nowruz (Persian New Year)', ['#2e9e4f', '#c8102e', '#f2c14e', '#ffffff', '#7fc8f8'], ['sprout', 'flower', 'egg'], 'Spring green, red and gold: sabzeh sprouts, painted eggs'],
    ['spring', 'First day of spring', ['#f7a8c4', '#a8d8f7', '#c8f7a8', '#f7e3a8', '#d8b8f7'], ['flower', 'leaf', 'flower'], 'Pastels: blossoms and new leaves'],
    ['ramadan', 'Ramadan & Eid al-Fitr', ['#d4a017', '#0f5e6e', '#14213d', '#f2c14e', '#ffffff'], ['crescent', 'star', 'crescent'], 'Gold on deep teal and night blue: crescents and stars'],
    ['passover', 'Passover', ['#1f4e9a', '#d4a017', '#ffffff', '#e8d5a8'], ['matzah', 'star', 'flower'], 'Blue, gold and white: matzah'],
    ['easter', 'Easter', ['#f7a8c4', '#a8d8f7', '#fff3a8', '#c8f7a8', '#d8b8f7'], ['egg', 'egg', 'flower'], 'Pastels: painted eggs and spring flowers'],
    ['aprilfools', 'April Fools’ Day', ['#9b5de5', '#f15bb5', '#fee440', '#00bbf9', '#00f5d4'], ['q', 'diamond', 'star'], 'Silly brights: question marks and jester diamonds'],
    ['earthday', 'Earth Day', ['#2a6fb5', '#38b000', '#7fc8f8', '#8a5a2b'], ['globe', 'leaf', 'leaf'], 'Blue and green: the globe and leaves'],
    ['arborday', 'Arbor Day', ['#2e7d32', '#66bb6a', '#a5d6a7', '#8a5a2b'], ['leaf', 'leaf', 'sprout'], 'Greens and bark brown: leaves and saplings'],
    ['mayday', 'May Day', ['#ff5d8f', '#ffd60a', '#a8d8f7', '#38b000', '#ffffff'], ['flower', 'flower', 'leaf'], 'Ribbon colours and flowers'],
    ['birthday', 'Birthday', ['#e63946', '#f2c14e', '#2a9df4', '#2a9d8f', '#c77dff', '#f07d0c'], ['candle', 'star', 'heart'], 'Bright party colours: candles, stars, confetti'],
    ['wedding', 'Wedding & anniversary', ['#ffffff', '#d4a017', '#f4c2c2', '#e8e2d6'], ['ring', 'heart', 'flower'], 'White, gold and blush: rings and hearts'],
    ['graduation', 'Graduation', ['#14213d', '#d4a017', '#ffffff', '#8d99ae'], ['cap', 'star', 'star'], 'Navy, gold and white: caps and stars'],
    ['babyshower', 'Baby shower', ['#a8d8f7', '#f7a8c4', '#fff3a8', '#c8f7a8'], ['heart', 'star', 'flower'], 'Soft blue, pink and lemon'],
    ['cincodemayo', 'Cinco de Mayo', ['#c8102e', '#00843d', '#f2c14e', '#ff7a00', '#ffffff'], ['chili', 'flower', 'star'], 'Red, green and festive brights: chillies and paper flowers'],
    ['mothersday', 'Mother’s Day', ['#f48fb1', '#ce93d8', '#fff3a8', '#ffffff', '#e91e63'], ['flower', 'heart', 'flower'], 'Pinks and lilac: flowers and hearts'],
    ['memorialday', 'Memorial Day', ['#b31942', '#ffffff', '#0a3161', '#d62839'], ['star', 'flag', 'flower'], 'Red, white and blue with poppies: stars and flags'],
    ['pride', 'Pride', ['#e63946', '#f07d0c', '#f2c14e', '#2a9d8f', '#2a6fb5', '#7a3fc4'], ['rainbow', 'heart', 'star'], 'Every colour of the rainbow: rainbows and hearts'],
    ['fathersday', 'Father’s Day', ['#1f4e9a', '#5b8fd8', '#8d99ae', '#f2c14e'], ['tie', 'star', 'diamond'], 'Blues and grey: neckties and stars'],
    ['juneteenth', 'Juneteenth', ['#c8102e', '#00843d', '#14213d', '#f2c14e'], ['star', 'sun', 'star'], 'Red, green, gold and black: stars and the sun'],
    ['canadaday', 'Canada Day', ['#d52b1e', '#ffffff', '#ff8a80'], ['maple', 'maple', 'star'], 'Red and white: maple leaves'],
    ['july4', 'Independence Day (4 July)', ['#b31942', '#ffffff', '#0a3161', '#5b8fd8'], ['firework', 'star', 'flag'], 'Red, white and blue: fireworks, stars and flags'],
    ['bastille', 'Bastille Day (14 July)', ['#0055a4', '#ffffff', '#ef4135'], ['firework', 'star', 'flag'], 'Bleu, blanc, rouge: fireworks and flags'],
    ['summer', 'Summer solstice', ['#ffd60a', '#ff7a00', '#00b4d8', '#38b000'], ['sun', 'flower', 'sun'], 'Sunshine yellow, orange and sea blue'],
    ['backtoschool', 'Back to school', ['#f2c14e', '#e63946', '#2a9df4', '#38b000'], ['pencil', 'apple', 'star'], 'School-bus yellow and crayon brights: pencils and apples'],
    ['laborday', 'Labor Day', ['#0a3161', '#b31942', '#f2c14e', '#ffffff'], ['star', 'flag', 'sun'], 'Blue, red and gold: stars and flags'],
    ['roshhashanah', 'Rosh Hashanah', ['#c8102e', '#d4a017', '#1f4e9a', '#ffffff'], ['apple', 'star', 'flower'], 'Apple red, honey gold and blue: apples for a sweet year'],
    ['oktoberfest', 'Oktoberfest', ['#1f6fb2', '#ffffff', '#f2a516', '#8a5a2b'], ['mug', 'diamond', 'star'], 'Bavarian blue and white diamonds and beer mugs'],
    ['autumn', 'Autumn', ['#c0392b', '#e67e22', '#f1c40f', '#8a5a2b', '#a04000'], ['maple', 'acorn', 'leaf'], 'Fall reds, oranges and golds: maple leaves and acorns'],
    ['diademuertos', 'Día de los Muertos', ['#ff7a00', '#e91e8c', '#9b5de5', '#ffd60a', '#00b4d8'], ['flower', 'candle', 'heart'], 'Marigold orange and papel picado brights: marigolds and candles'],
    ['halloween', 'Halloween', ['#ff7a00', '#1d2330', '#7a3fc4', '#38b000'], ['pumpkin', 'star', 'crescent'], 'Orange, black and purple: pumpkins and moons'],
    ['diwali', 'Diwali', ['#ff9f1c', '#e71d36', '#d4a017', '#7a3fc4', '#ffd35a'], ['diya', 'flower', 'star'], 'Saffron, gold and jewel tones: diya lamps and rangoli flowers'],
    ['remembrance', 'Remembrance & Veterans Day', ['#c8102e', '#1d2330', '#4caf50', '#0a3161'], ['flower', 'star', 'flower'], 'Poppy red and black: poppies and stars'],
    ['thanksgiving', 'Thanksgiving', ['#a04000', '#e67e22', '#f1c40f', '#6d4c2f', '#c0392b'], ['pumpkin', 'maple', 'acorn'], 'Harvest browns and golds: pumpkins, leaves and acorns'],
    ['hanukkah', 'Hanukkah', ['#1f4e9a', '#5b8fd8', '#ffffff', '#c0c6cf', '#d4a017'], ['candle', 'star', 'diamond'], 'Blue, white and silver: candles and stars'],
    ['christmas', 'Christmas', ['#c1121f', '#1f8a3a', '#d4a017', '#ffffff'], ['tree', 'snowflake', 'star'], 'Red, green and gold: trees, snowflakes and stars'],
    ['kwanzaa', 'Kwanzaa', ['#c8102e', '#1d2330', '#00843d', '#f2c14e'], ['candle', 'star', 'diamond'], 'Red, black and green: the seven candles'],
    ['newyearseve', 'New Year’s Eve', ['#d4a017', '#c0c6cf', '#1d2330', '#7a3fc4', '#ffffff'], ['firework', 'star', 'diamond'], 'Gold, silver and midnight: fireworks and stars'],
    ['winter', 'Winter', ['#a8d8f7', '#5b8fd8', '#ffffff', '#c0c6cf'], ['snowflake', 'snowflake', 'star'], 'Ice blue and white: snowflakes'],
    ['event', 'Any event', ['#e63946', '#f2c14e', '#2a9df4', '#2a9d8f', '#c77dff'], ['star', 'diamond', 'heart'], 'Bright and general: stars, diamonds, confetti'],
  ];
  const LAYOUTS = ['Bunting garland', 'Confetti burst', 'Streamers', 'Balloon bunch', 'Rosette badge', 'Sparkle frame', 'Motif ring', 'Banner'];
  const colOf = (g, i) => g.cols[((i % g.cols.length) + g.cols.length) % g.cols.length];
  const mot = (g, i) => g.mots[((i % g.mots.length) + g.mots.length) % g.mots.length];

  // ---------------------------------------------------------------- layouts (main = the things, detail = strings, confetti, sparkles)
  function sparkle(x, cx, cy, s, c) { return x.F(`M${P(cx, cy - s)}Q${P(cx, cy)} ${P(cx + s, cy)}Q${P(cx, cy)} ${P(cx, cy + s)}Q${P(cx, cy)} ${P(cx - s, cy)}Q${P(cx, cy)} ${P(cx, cy - s)}Z`, c); }
  function confetti(x, g, cx, cy, R0, R1, n, ink) { let s = ''; for (let i = 0; i < n; i++) { const a = i * 2.39996 + g.sd, t = (i + 0.5) / n, r = R0 + (R1 - R0) * Math.sqrt(t) + drift(g.sd, i, 4), [px, py] = pt(cx, cy, r, a), c = ink || colOf(g, i), k = i % 4, z = 2.2 + 1.6 * hash(g.sd, i);
      if (k === 0) s += x.F(`M${P(px - z, py - z * 0.45)}L${P(px + z, py - z * 0.45)}L${P(px + z, py + z * 0.45)}L${P(px - z, py + z * 0.45)}Z`, c, ` transform="rotate(${r2(a * 57.3 + i * 23)} ${r2(px)} ${r2(py)})"`);
      else if (k === 1) s += x.F(ell(px, py, z * 0.6, z * 0.6), c);
      else if (k === 2) s += x.L(`M${P(px - z, py)}q${r2(z * 0.5)} ${r2(-z * 0.8)} ${r2(z)} 0t${r2(z)} 0`, c, 0.9);
      else s += sparkle(x, px, py, z * 0.9, c); } return s; }
  const sag = (x0, y0, x1, y1, dip, t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + dip * 4 * t * (1 - t)];

  function layout(x, g, part) {
    const S = g.S, cx = 100, cy = 100, out = [], det = [], n = g.n;
    const add = (s) => out.push(s), adt = (s) => det.push(s);
    switch (g.lay) {
      case 1: { // bunting garland: two swags of pennants, motifs on every other flag
        const rows = S > 70 ? 2 : 1;
        for (let r = 0; r < rows; r++) { const y0 = cy - S * 0.46 + r * S * 0.5, x0 = cx - S * 0.56, x1 = cx + S * 0.56, dip = S * 0.14, k = n || 6;
          adt(x.L('M' + Array.from({ length: 21 }, (_, i) => { const [px, py] = sag(x0, y0, x1, y0, dip, i / 20); return P(px, py); }).join('L'), '#5b4a3a', 1));
          for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, [px, py] = sag(x0, y0, x1, y0, dip, t), w = S * 1.02 / k, h = w * 1.3, ang = drift(g.sd + r, i, 6), c = colOf(g, i + r);
            add(`<g transform="rotate(${r2(ang)} ${r2(px)} ${r2(py)})">${fill(x, poly([[px - w / 2, py], [px + w / 2, py], [px, py + h]], true), c, 'vert')}${i % 2 === 0 ? motif(x, mot(g, i), px, py + h * 0.36, w * 0.5, g.light ? dk(c, 0.5) : '#ffffff', colOf(g, i + 1), g.sd + i) : ''}</g>`); } }
        break; }
      case 2: { // confetti burst around a big motif
        add(glow(x, cx, cy, S * 0.5, colOf(g, 0), 0.35)); add(motif(x, mot(g, 0), cx, cy, S * 0.42, colOf(g, 0), colOf(g, 1), g.sd, 'sphere'));
        adt(confetti(x, g, cx, cy, S * 0.3, S * 0.55, n ? n * 6 : 48));
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + g.sd, [px, py] = pt(cx, cy, S * 0.4, a); add(motif(x, mot(g, i + 1), px, py, S * 0.1, colOf(g, i + 2), colOf(g, i), g.sd + i)); }
        break; }
      case 3: { // streamers: curly ribbons falling from the top, motifs caught between
        const k = n || 6; for (let i = 0; i < k; i++) { const sx = cx - S * 0.5 + S * (i + 0.5) / k, c = colOf(g, i), L = [];
          for (let j = 0; j <= 24; j++) { const t = j / 24, y = cy - S * 0.5 + S * t * (0.8 + 0.2 * hash(g.sd, i)), wav = S * 0.06 * sn(t * 9 + i * 1.3 + g.sd) * (0.4 + t); L.push([sx + wav + drift(g.sd, i * 30 + j, 1.2), y]); }
          adt(tube(x, 'M' + L.map((p) => P(p[0], p[1])).join('L'), c, Math.max(1.6, S * 0.022))); }
        for (let i = 0; i < 5; i++) add(motif(x, mot(g, i), cx - S * 0.4 + S * 0.2 * i + drift(g.sd, i, S * 0.03), cy + S * (i % 2 ? 0.12 : 0.3), S * 0.14, colOf(g, i + 1), colOf(g, i + 2), g.sd + i));
        adt(confetti(x, g, cx, cy + S * 0.2, 0, S * 0.45, 18)); break; }
      case 4: { // balloon bunch tied together, the motif on the middle balloon
        const k = n || 5, knot = [cx, cy + S * 0.42]; const B = [];
        for (let i = 0; i < k; i++) { const a = -Math.PI / 2 + (i - (k - 1) / 2) * 0.42 + drift(g.sd, i, 0.06), r = S * (0.3 + 0.06 * (i % 2)); B.push([cx + cs(a) * r, cy - S * 0.08 + sn(a) * r * 0.75, S * 0.14 * (0.92 + 0.1 * hash(g.sd, i)), colOf(g, i)]); }
        B.forEach(([bx, by, R]) => adt(x.L(`M${P(bx, by + R * 1.15)}Q${P((bx + knot[0]) / 2 + drift(g.sd, bx, 3), (by + knot[1]) / 2)} ${P(knot[0], knot[1])}`, '#6b6b6b', 0.8)));
        adt(x.L(`M${P(knot[0], knot[1])}q${r2(S * 0.04)} ${r2(S * 0.05)} 0 ${r2(S * 0.1)}t0 ${r2(S * 0.08)}`, '#6b6b6b', 0.8));
        B.forEach(([bx, by, R, c], i) => { const d = `M${P(bx, by + R * 1.15)}C${P(bx - R * 0.55, by + R * 0.95)} ${P(bx - R, by + R * 0.4)} ${P(bx - R, by - R * 0.1)}C${P(bx - R, by - R * 0.75)} ${P(bx - R * 0.55, by - R * 1.05)} ${P(bx, by - R * 1.05)}C${P(bx + R * 0.55, by - R * 1.05)} ${P(bx + R, by - R * 0.75)} ${P(bx + R, by - R * 0.1)}C${P(bx + R, by + R * 0.4)} ${P(bx + R * 0.55, by + R * 0.95)} ${P(bx, by + R * 1.15)}Z`;
          add(fill(x, d, c, 'sphere') + (i === Math.floor(k / 2) ? motif(x, mot(g, 0), bx, by, R * 0.9, lt(c, 0.85), dk(c, 0.3), g.sd) : '')); });
        break; }
      case 5: { // rosette badge: pleated ring, ribbon tails, motif in the middle
        const R = S * 0.36, c0 = colOf(g, 0), c1 = colOf(g, 1);
        [[-1, c0], [1, c1]].forEach(([sgn, c]) => add(fill(x, poly([[cx + sgn * R * 0.15, cy + R * 0.4], [cx + sgn * R * 0.7, cy + R * 1.55], [cx + sgn * R * 0.45, cy + R * 1.4], [cx + sgn * R * 0.3, cy + R * 1.62], [cx - sgn * R * 0.12, cy + R * 0.5]], true), c, 'vert')));
        const L = []; for (let i = 0; i < 48; i++) L.push(pt(cx, cy, R * (i % 2 ? 0.9 : 1.04), i * TAU / 48)); add(fill(x, poly(L, true), c0, 'flat'));
        add(fill(x, ell(cx, cy, R * 0.78, R * 0.78), c1, 'dome')); add(fill(x, ell(cx, cy, R * 0.6, R * 0.6), lt(c0, 0.75), 'flat'));
        add(motif(x, mot(g, 0), cx, cy, R * 0.82, c0, c1, g.sd, 'sphere'));
        for (let i = 0; i < 24; i++) { const [a1, b1] = pt(cx, cy, R * 0.62, i * TAU / 24), [a2, b2] = pt(cx, cy, R * 0.76, i * TAU / 24); adt(x.L(`M${P(a1, b1)}L${P(a2, b2)}`, dk(c1, 0.25), 0.6)); }
        break; }
      case 6: { // sparkle frame: motifs round a square, bigger at the corners (a card or page frame)
        const h = S * 0.46, k = n || 5;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => add(motif(x, mot(g, 0), cx + a * h, cy + b * h, S * 0.2, colOf(g, i), colOf(g, i + 1), g.sd + i, 'sphere')));
        for (let side = 0; side < 4; side++) for (let i = 1; i < k; i++) { const t = i / k, sx = side === 0 ? -h + 2 * h * t : side === 1 ? h : side === 2 ? h - 2 * h * t : -h, sy = side === 0 ? -h : side === 1 ? -h + 2 * h * t : side === 2 ? h : h - 2 * h * t;
          const j = side * k + i; if (i % 2) add(motif(x, mot(g, 1 + (j % 2)), cx + sx + drift(g.sd, j, 1.5), cy + sy + drift(g.sd + 4, j, 1.5), S * 0.09, colOf(g, j), colOf(g, j + 1), g.sd + j)); else adt(sparkle(x, cx + sx, cy + sy, S * 0.035, colOf(g, j + 2))); }
        adt(x.L(`M${P(cx - h + S * 0.13, cy - h)}L${P(cx + h - S * 0.13, cy - h)}M${P(cx + h, cy - h + S * 0.13)}L${P(cx + h, cy + h - S * 0.13)}M${P(cx + h - S * 0.13, cy + h)}L${P(cx - h + S * 0.13, cy + h)}M${P(cx - h, cy + h - S * 0.13)}L${P(cx - h, cy - h + S * 0.13)}`, colOf(g, 1), 0.6));
        break; }
      case 7: { // motif ring: big and small motifs round a circle, alternating
        const k = n ? n * 2 : 12, R = S * 0.38;
        for (let i = 0; i < k; i++) { const a = -Math.PI / 2 + i * TAU / k + drift(g.sd, i, 0.03), [px, py] = pt(cx, cy, R + drift(g.sd + 2, i, S * 0.012), a), big = i % 2 === 0;
          add(motif(x, mot(g, big ? 0 : 1), px, py, S * (big ? 0.17 : 0.1), colOf(g, i), colOf(g, i + 1), g.sd + i, big ? 'sphere' : 'flat')); }
        adt(confetti(x, g, cx, cy, 0, R * 0.6, 14)); break; }
      default: { // banner: a ribbon with folded ends, a row of motifs on it
        const w = S * 0.5, h = S * 0.18, c = colOf(g, 0), c2 = dk(c, 0.25);
        [[-1], [1]].forEach(([sg]) => add(fill(x, poly([[cx + sg * w * 0.82, cy - h * 0.2], [cx + sg * w * 1.12, cy - h * 0.2], [cx + sg * w * 0.98, cy + h * 0.4], [cx + sg * w * 1.12, cy + h], [cx + sg * w * 0.82, cy + h]], true), c2, 'flat')));
        const L = []; for (let i = 0; i <= 16; i++) { const t = i / 16; L.push([cx - w + 2 * w * t, cy - h * 0.5 - S * 0.04 * sn(t * Math.PI)]); } for (let i = 16; i >= 0; i--) { const t = i / 16; L.push([cx - w + 2 * w * t, cy + h * 0.5 - S * 0.04 * sn(t * Math.PI)]); }
        add(fill(x, poly(L, true), c, 'vert'));
        const k = n || 5; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; add(motif(x, mot(g, i), cx - w + 2 * w * t, cy - S * 0.04 * sn(t * Math.PI), h * 0.7, g.light ? dk(c, 0.55) : '#ffffff', colOf(g, i + 1), g.sd + i)); }
        adt(confetti(x, g, cx, cy, h * 1.4, S * 0.5, 24)); }
    }
    return part === 'main' ? out.join('') : det.join('');
  }
  const lightPal = (cols) => cols.filter((c) => { const h = c.replace('#', ''); const v = (0.2126 * parseInt(h.slice(0, 2), 16) + 0.7152 * parseInt(h.slice(2, 4), 16) + 0.0722 * parseInt(h.slice(4, 6), 16)) / 255; return v > 0.72; }).length >= cols.length / 2;

  const SET = (occFixed) => [
    ...(occFixed ? [] : [['occ', 'Occasion', 0, 0, OCC.length, '0 = by the seed; ' + OCC.map((o, i) => `${i + 1} ${o[1]}`).join(', '), 1]]),
    ['layout', 'Layout', 0, 0, LAYOUTS.length, '0 = by the seed; ' + LAYOUTS.map((l, i) => `${i + 1} ${l}`).join(', '), 1],
    ['count', 'How many', 0, 0, 12, 'Flags, streamers, balloons, motifs on a side; 0 = what suits the layout', 1],
    ['size', 'Size', 50, 88, 100, 'How big, in % of the picture'], ['tilt', 'Tilt', -30, 0, 30, 'Turn it']];
  function register(id, label, tip, occFixed) {
    ABD_geo.addShape(id, { l: label, grp: 'Festivities', tip, mainPart: 'main', noLight: () => true,
      pal: { shadow: '#000000', main: '#e63946', detail: '#f2c14e', shine: '#ffffff' },
      s: SET(occFixed),
      base(o, x) { const rs = x.rs, oi = occFixed ? OCC.findIndex((q) => q[0] === occFixed) + 1 : pickOf(o.occ, OCC.length, rs), O = OCC[oi - 1], lay = pickOf(o.layout, LAYOUTS.length, rs);
        x.note('layout', LAYOUTS[lay - 1], o.layout ? 'slider' : 'by the seed'); if (!occFixed) x.note('occ', O[1], o.occ ? 'slider' : 'by the seed');
        return { O, cols: O[2], mots: O[3], light: lightPal(O[2]), lay, S: 176 * o.size / 100, n: o.count ? Math.round(o.count) : 0, tilt: o.tilt, sd: 1 + Math.floor(rs() * 997) }; },
      wrap: (o, b, x) => (x.geo.tilt ? `<g transform="rotate(${r2(x.geo.tilt)} 100 100)">${b}</g>` : b),
      parts: [
        { id: 'shadow', l: 'Shadow', tip: 'A soft shadow under the badge and the balloons', colourOnly: true, draw: (x) => ([4, 5].includes(x.geo.lay) ? contact(x, 100, 100 + x.geo.S * 0.56, x.geo.S * 0.34, x.geo.S * 0.06, 0.25) : '') },
        { id: 'main', l: 'Main', tip: 'The flags, balloons, badge, banner and motifs', draw: (x) => layout(x, x.geo, 'main') },
        { id: 'detail', l: 'Detail', tip: 'Strings, streamers, confetti and sparkles', draw: (x) => layout(x, x.geo, 'detail') },
        { id: 'shine', l: 'Shine', tip: 'Glints on the shiny things', colourOnly: true, draw: (x) => (rich(x) ? glint(x, 100 - x.geo.S * 0.3, 100 - x.geo.S * 0.34, x.geo.S * 0.03) + glint(x, 100 + x.geo.S * 0.36, 100 - x.geo.S * 0.1, x.geo.S * 0.02) : '') },
      ] });
  }
  register('festive', 'Festivities (any occasion)', 'Holiday and event decorations for any occasion: bunting, confetti bursts, streamers, balloon bunches, rosettes, sparkle frames, motif rings and banners in each occasion’s colours and motifs', null);
  OCC.forEach((O) => register('festive-' + O[0], O[1] + ': festivities', `${O[1]}: ${O[4]}. Layout by the seed (bunting, confetti, streamers, balloons, rosette, frame, ring, banner)`, O[0]));

  // ---------------------------------------------------------------- motif pictures that were missing (one family each)
  const PICS = [
    ['pi', 'Pi symbol (π)', 'π for Pi Day, 14 March', ['#1f6fb2', '#2a9d8f'], (x, c, a) => glow(x, 100, 100, 70, a, 0.25) + pi(x, 100, 104, 120, c) + [0, 1, 2, 3, 4, 5].map((i) => x.F(ell(100 + 64 * cs(i * 1.05 + 0.4), 100 + 64 * sn(i * 1.05 + 0.4), 3, 3), a)).join('')],
    ['holi', 'Holi colour burst', 'Coloured powder thrown in the air for Holi', ['#e91e8c', '#ffd60a'], (x, c, a, sd) => ['#e91e8c', '#ffd60a', '#00b4d8', '#ff7a00', '#38b000', '#9b5de5'].map((col, i) => { const [px, py] = pt(100, 100, i ? 38 : 0, i * TAU / 5 + sd); return motif(x, 'splash', px, py, i ? 62 : 74, x.userCol('main') && !i ? c : col, a, sd + i); }).join('')],
    ['sabzeh', 'Sabzeh (Nowruz sprouts)', 'Wheat or lentil sprouts in a dish, tied with a red ribbon: the Nowruz table', ['#2e9e4f', '#c8102e'], (x, c, a, sd) => { let s = ''; for (let i = 0; i < 26; i++) { const bx = 58 + i * 3.3, h = 70 + 18 * sn(i * 1.7 + sd) + drift(sd, i, 6), lean = (i - 13) * 1.1; s += x.L(`M${P(bx, 128)}Q${P(bx + lean * 0.3, 128 - h * 0.6)} ${P(bx + lean, 128 - h)}`, i % 3 ? c : lt(c, 0.25), 2.2); }
      return contact(x, 100, 160, 52, 7, 0.3) + s + fill(x, `M${P(48, 124)}L${P(152, 124)}Q${P(148, 160)} ${P(100, 162)}Q${P(52, 160)} ${P(48, 124)}Z`, '#d8c9a8', 'cylsoft') + fill(x, `M${P(50, 134)}L${P(150, 134)}L${P(149, 142)}L${P(51, 142)}Z`, a, 'flat') + fill(x, `M${P(98, 138)}C${P(84, 128)} ${P(80, 150)} ${P(98, 140)}ZM${P(102, 138)}C${P(116, 128)} ${P(120, 150)} ${P(102, 140)}Z`, a, 'flat'); }],
    ['goldfish', 'Goldfish bowl (Nowruz)', 'A round glass bowl with a goldfish: life and the new year', ['#ff7a00', '#7fc8f8'], (x, c, a) => contact(x, 100, 166, 46, 7, 0.3) + fill(x, `M${P(68, 52)}C${P(30, 70)} ${P(28, 150)} ${P(70, 162)}L${P(130, 162)}C${P(172, 150)} ${P(170, 70)} ${P(132, 52)}Z`, a, 'glass')
      + fill(x, `M${P(72, 98)}C${P(70, 92)} ${P(130, 92)} ${P(128, 98)}C${P(150, 118)} ${P(142, 152)} ${P(126, 160)}L${P(74, 160)}C${P(58, 152)} ${P(50, 118)} ${P(72, 98)}Z`, lt(a, 0.3), 'flat')
      + fill(x, `M${P(80, 124)}C${P(90, 108)} ${P(116, 110)} ${P(122, 124)}C${P(116, 138)} ${P(90, 140)} ${P(80, 124)}ZM${P(122, 124)}L${P(138, 112)}Q${P(132, 124)} ${P(138, 136)}Z`, c, 'sphere') + x.F(ell(90, 121, 2, 2), '#1d2330') + x.L(`M${P(66, 52)}L${P(134, 52)}`, dk(a, 0.3), 3)],
    ['crescentstar', 'Crescent and star', 'The crescent moon and a star: Ramadan and Eid', ['#d4a017', '#f2c14e'], (x, c, a) => glow(x, 96, 100, 80, a, 0.3) + motif(x, 'crescent', 100, 100, 140, c, a, 1, 'metal')],
    ['seder', 'Seder plate (Passover)', 'The Passover seder plate with its six places', ['#d4a017', '#1f4e9a'], (x, c, a) => { let s = contact(x, 100, 168, 70, 8, 0.25) + fill(x, ell(100, 100, 76, 76), c, 'metal') + fill(x, ell(100, 100, 66, 66), '#f7f3e8', 'dome'); const F = ['#8bc34a', '#e8d5a8', '#795548', '#c62828', '#f5f5f5', '#a1887f'];
      for (let i = 0; i < 6; i++) { const [px, py] = pt(100, 100, 42, -Math.PI / 2 + i * TAU / 6); s += fill(x, ell(px, py, 15, 15), a, 'flat') + fill(x, ell(px, py, 11, 11), F[i], 'sphere'); } return s + motif(x, 'star', 100, 100, 26, a, c); }],
    ['kingcake', 'King cake (Mardi Gras)', 'A ring cake with purple, green and gold sugar', ['#6a2c91', '#f2c14e'], (x, c, a, sd) => { let s = contact(x, 100, 150, 70, 10, 0.3) + `<path d="${ell(100, 112, 72, 40)}${ell(100, 108, 30, 14)}" fill-rule="evenodd" fill="${x.mode === 'colour' ? '#c98a4b' : x.mode === 'bw' ? '#fff' : '#bbb'}" stroke="#1d2330" stroke-width="${r2(Math.max(0.6, x.w * 0.6))}"/>`;
      const sug = [c, a, '#1f8a3a']; for (let i = 0; i < 12; i++) { const a0 = i * TAU / 12, a1 = a0 + TAU / 12, d = `M${P(100 + 72 * cs(a0), 108 + 36 * sn(a0))}A72 36 0 0 1 ${P(100 + 72 * cs(a1), 108 + 36 * sn(a1))}L${P(100 + 32 * cs(a1), 104 + 15 * sn(a1))}A32 15 0 0 0 ${P(100 + 32 * cs(a0), 104 + 15 * sn(a0))}Z`; s += x.F(d, sug[i % 3]); }
      for (let i = 0; i < 24; i++) { const a0 = i * 0.27 + sd, rr = 40 + 26 * hash(sd, i); s += x.L(`M${P(100 + rr * cs(a0), 106 + rr * 0.5 * sn(a0))}q4 6 8 0`, '#ffffff', 1.4); } return s; }],
    ['beads', 'Mardi Gras beads', 'Strings of shiny beads in purple, gold and green', ['#6a2c91', '#f2c14e'], (x, c, a, sd) => { let s = ''; const cols = [c, a, '#1f8a3a']; for (let k = 0; k < 3; k++) { const R = 58 - k * 10; for (let i = 0; i < 30; i++) { const t = i / 30 * TAU, px = 100 + R * cs(t) + drift(sd + k, i, 1.5), py = 96 + R * 0.9 * sn(t) + 18 * k * 0.5; s += fill(x, ell(px, py, 5.2, 5.2), cols[k], 'sphere'); } } return s; }],
    ['jester', 'Jester hat', 'The three-pointed jester hat with bells: April Fools and Mardi Gras', ['#9b5de5', '#fee440'], (x, c, a) => fill(x, `M${P(52, 140)}C${P(40, 100)} ${P(20, 76)} ${P(26, 52)}C${P(54, 64)} ${P(74, 90)} ${P(84, 120)}Z`, c, 'vert') + fill(x, `M${P(148, 140)}C${P(160, 100)} ${P(180, 76)} ${P(174, 52)}C${P(146, 64)} ${P(126, 90)} ${P(116, 120)}Z`, '#00bbf9', 'vert') + fill(x, `M${P(72, 140)}C${P(76, 90)} ${P(92, 50)} ${P(100, 30)}C${P(108, 50)} ${P(124, 90)} ${P(128, 140)}Z`, a, 'vert')
      + fill(x, `M${P(48, 136)}L${P(152, 136)}L${P(150, 156)}L${P(50, 156)}Z`, '#f15bb5', 'cylsoft') + [[26, 52], [100, 30], [174, 52]].map(([px, py]) => fill(x, ell(px, py, 8, 8), '#f2c14e', 'metal')).join('') + [60, 80, 100, 120, 140].map((px, i) => x.F(D.diamond(px, 146, 12), i % 2 ? a : c)).join('')],
    ['maypole', 'Maypole', 'The May Day pole with ribbons and a flower crown', ['#ff5d8f', '#ffd60a'], (x, c, a, sd) => { let s = contact(x, 100, 178, 40, 5, 0.3) + tube(x, `M${P(100, 40)}L${P(100, 178)}`, '#b07a45', 6); const cols = [c, a, '#a8d8f7', '#38b000', '#c77dff', '#ff7a00'];
      for (let i = 0; i < 6; i++) { const ex = 40 + i * 24, ey = 170 - Math.abs(i - 2.5) * 6; s += tube(x, `M${P(100, 44)}Q${P((100 + ex) / 2 + drift(sd, i, 6), 90 + i * 4)} ${P(ex, ey)}`, cols[i], 2.6); }
      for (let i = 0; i < 8; i++) { const [px, py] = pt(100, 38, 9, i * TAU / 8); s += motif(x, 'flower', px, py, 9, cols[i % 6], '#ffd60a', sd + i); } return s; }],
    ['maybasket', 'May basket', 'A small basket of spring flowers left on a doorstep for May Day', ['#c98a4b', '#ff5d8f'], (x, c, a, sd) => { let s = contact(x, 100, 172, 50, 7, 0.3); for (let i = 0; i < 7; i++) { const [px, py] = [60 + i * 13 + drift(sd, i, 3), 86 - 12 * sn(i * 0.5 + 0.3)]; s += x.L(`M${P(px, py)}L${P(100 + (i - 3) * 5, 120)}`, '#4caf50', 1.6) + motif(x, 'flower', px, py, 22, ['#ff5d8f', '#ffd60a', '#a8d8f7', '#ffffff', '#c77dff'][i % 5], '#ffd60a', sd + i); }
      return s + x.L(`M${P(54, 116)}C${P(54, 40)} ${P(146, 40)} ${P(146, 116)}`, dk(c, 0.2), 4) + fill(x, `M${P(48, 112)}L${P(152, 112)}L${P(138, 170)}L${P(62, 170)}Z`, c, 'cylsoft') + [126, 140, 154].map((yy) => x.L(`M${P(52 + (yy - 112) * 0.24, yy)}L${P(148 - (yy - 112) * 0.24, yy)}`, dk(c, 0.3), 1)).join(''); }],
    ['sapling', 'Sapling (Arbor Day)', 'A young tree planted in fresh soil, staked and tied', ['#4caf50', '#8a5a2b'], (x, c, a, sd) => { let s = contact(x, 100, 168, 56, 8, 0.3) + fill(x, `M${P(44, 166)}Q${P(100, 140)} ${P(156, 166)}Z`, a, 'vert') + tube(x, `M${P(100, 164)}C${P(102, 130)} ${P(96, 100)} ${P(100, 70)}`, '#8a5a2b', 4) + tube(x, `M${P(124, 164)}L${P(122, 96)}`, '#c9a26b', 2.4) + x.L(`M${P(100, 112)}L${P(122, 110)}`, '#e8d5a8', 1.6);
      const L = [[100, 60, 0], [84, 78, -0.9], [116, 76, 0.7], [90, 96, -1.4], [112, 94, 1.2], [100, 46, -0.2]]; L.forEach(([px, py, an], i) => { s += x.L(`M${P(100, py + 10)}L${P(px, py)}`, '#6d8b3a', 1.4) + `<g transform="rotate(${r2(an * 40)} ${r2(px)} ${r2(py)})">${motif(x, 'leaf', px, py, 30 - i, i % 2 ? c : lt(c, 0.2), c, sd + i)}</g>`; }); return s; }],
    ['recycle', 'Recycle sign (Earth Day)', 'Three chasing arrows: reduce, reuse, recycle', ['#2e9e4f', '#7fc8f8'], (x, c) => { let s = ''; for (let i = 0; i < 3; i++) { const a0 = -Math.PI / 2 + i * TAU / 3 + 0.3, a1 = a0 + TAU / 3 - 0.6, R = 56, w = 13; const [x0, y0] = pt(100, 104, R, a0), [x1, y1] = pt(100, 104, R, a1), [hx, hy] = pt(100, 104, R, a1 + 0.32), [b1x, b1y] = pt(100, 104, R + w * 1.5, a1), [b2x, b2y] = pt(100, 104, R - w * 1.5, a1);
      s += tube(x, `M${P(x0, y0)}A${R} ${R} 0 0 1 ${P(x1, y1)}`, c, w) + fill(x, poly([[b1x, b1y], [hx, hy], [b2x, b2y]], true), c, 'flat'); } return s; }],
    ['luckycoin', 'Lucky coin (Lunar New Year)', 'A round gold coin with a square hole, on a red cord', ['#d4a017', '#c8102e'], (x, c, a) => x.L(`M${P(100, 20)}L${P(100, 56)}`, a, 3) + motif(x, 'coin', 100, 106, 120, c, a, 1) + [0, 1, 2, 3].map((i) => { const [px, py] = pt(100, 106, 36, -Math.PI / 4 + i * Math.PI / 2); return x.F(D.star(px, py, 6, 4, 0.4), dk(c, 0.35)); }).join('') + x.L(`M${P(92, 176)}l8 -14l8 14`, a, 3)],
    ['partyhorn', 'Party horn (New Year)', 'A blowout party horn with a curl and fringe', ['#f2c14e', '#1d2330'], (x, c, a) => { let s = fill(x, poly([[30, 120], [86, 104], [86, 128]], true), c, 'cyl'); for (let i = 0; i < 6; i++) s += x.L(`M${P(40 + i * 8, 117 - i * 2)}L${P(40 + i * 8, 123 + i * 1.5)}`, a, 2.2);
      return s + tube(x, `M${P(86, 116)}C${P(120, 110)} ${P(150, 120)} ${P(152, 96)}C${P(154, 72)} ${P(124, 70)} ${P(124, 92)}C${P(124, 104)} ${P(140, 104)} ${P(140, 94)}`, '#e63946', 10) + [0, 1, 2, 3, 4].map((i) => x.L(`M${P(30, 120)}l${r2(-14 + i * 2)} ${r2(-12 + i * 6)}`, ['#e63946', '#2a9df4', '#f2c14e', '#c77dff', '#2a9d8f'][i], 1.6)).join(''); }],
    ['stovepipe', 'Stovepipe hat (Presidents’ Day)', 'A tall black stovepipe hat with a band', ['#1d2330', '#b31942'], (x, c, a) => contact(x, 100, 172, 62, 8, 0.3) + fill(x, `M${P(66, 50)}L${P(134, 50)}L${P(130, 160)}L${P(70, 160)}Z`, c, 'cyl') + fill(x, `M${P(69, 130)}L${P(131, 130)}L${P(130, 148)}L${P(70, 148)}Z`, a, 'cylsoft') + fill(x, ell(100, 162, 64, 11), c, 'flat') + fill(x, ell(100, 50, 34, 6), lt(c, 0.12), 'flat')],
  ];
  PICS.forEach(([id, label, tip, pal, draw]) => ABD_geo.addShape('fest-' + id, { l: label, grp: 'Festivities', tip, mainPart: 'main', noLight: () => true,
    pal: { shadow: '#000000', main: pal[0], detail: pal[1] },
    s: [['size', 'Size', 50, 90, 100, 'How big, in % of the picture'], ['tilt', 'Tilt', -30, 0, 30, 'Turn it']],
    base(o, x) { return { S: o.size / 100, tilt: o.tilt, sd: 1 + Math.floor(x.rs() * 997) }; },
    wrap: (o, b, x) => `<g transform="translate(100 100) scale(${r2(x.geo.S / 0.9 * 1e3) / 1e3}) rotate(${r2(x.geo.tilt)}) translate(-100 -100)">${b}</g>`,
    parts: [{ id: 'main', l: 'Main', tip: 'The picture', draw: (x, c) => draw(x, x.userCol('main') ? c : pal[0], pal[1], x.geo.sd) }] }));

  ABD_geo.festive = { OCC, LAYOUTS, motif, D, ids: () => ['festive'].concat(OCC.map((o) => 'festive-' + o[0]), PICS.map((p) => 'fest-' + p[0])) };
})();

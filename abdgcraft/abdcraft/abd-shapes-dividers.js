/* Shared DIVIDER drawing (ABD_divart) and the 'divider' shape for the Shape maker and the generator: a decorative line
   that tapers (its pieces shrink towards the ends) and fades into the page. ABDCraft’s Dividers window (abd-dividers.js)
   places these on the page; here one is drawn across a 200 × 200 picture (one, two or three rows). */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const STYLES = [
    ['swell', 'Swell rule (thick in the middle)'], ['diamond', 'Double rule, diamond centre'], ['beads', 'Beads that shrink'], ['wave', 'Wave scroll with curls'],
    ['vine', 'Vine with leaves'], ['deco', 'Art deco steps'], ['fleuron', 'Centre fleuron with flourishes'], ['dashes', 'Dashes'], ['hearts', 'Hearts'], ['dots3', 'Dot, dash, dot (Morse-like)'],
    ['floral', 'Floral border (your pack)'], ['mountains', 'Scene: mountain range'], ['rocks', 'Scene: rocks and stones'], ['books', 'Scene: bookshelf with bookends'], ['mantel', 'Scene: mantel (plates, dishes, candles)'], ['pic', 'A picture along the line']];
  // ---- the drawing, in the line’s own frame: x from −L/2 to L/2, y across (h = the band’s height)
  const ribbon = (L, f, hw, n = 120) => { const T = [], B = []; for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, y = f(x), d = (f(x + 0.5) - f(x - 0.5)), l = Math.hypot(1, d), nx = -d / l, ny = 1 / l, w = hw(x);
      T.push([x + nx * w, y + ny * w]); B.push([x - nx * w, y - ny * w]); } return 'M' + T.concat(B.reverse()).map((p) => r(p[0]) + ' ' + r(p[1])).join('L') + 'Z'; };
  const circ = (x, y, rr) => `M${r(x - rr)} ${r(y)}a${r(rr)} ${r(rr)} 0 1 0 ${r(2 * rr)} 0a${r(rr)} ${r(rr)} 0 1 0 ${r(-2 * rr)} 0Z`;
  const heart = (x, y, s) => `M${r(x)} ${r(y + s * 0.45)}C${r(x - s * 0.9)} ${r(y - s * 0.1)} ${r(x - s * 0.45)} ${r(y - s * 0.75)} ${r(x)} ${r(y - s * 0.3)}C${r(x + s * 0.45)} ${r(y - s * 0.75)} ${r(x + s * 0.9)} ${r(y - s * 0.1)} ${r(x)} ${r(y + s * 0.45)}Z`;
  const leaf = (x, y, s, a) => { const c = Math.cos(a), sn = Math.sin(a), P = (u, v) => `${r(x + u * c - v * sn)} ${r(y + u * sn + v * c)}`; return `M${P(0, 0)}Q${P(s * 0.5, -s * 0.38)} ${P(s, 0)}Q${P(s * 0.5, s * 0.38)} ${P(0, 0)}Z`; };
  // ---- SCENE LINES (2026-12-26, the user: “border or line could be … mountains, a bookshelf with ends, dishes and plates on a mantle, candles”):
  // a little scene standing on the line (ground at y = h), as tall as about 2.6 h; things shrink towards the ends (taper) and fade like every divider.
  const srng = (sd) => { let x = (Math.abs(Math.round(sd)) * 9301 + 49297) % 233280 || 11; return () => ((x = (x * 9301 + 49297) % 233280) / 233280); };
  const noise1 = (R) => { const T = Array.from({ length: 64 }, R); const v = (t) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return T[i & 63] * (1 - u) + T[(i + 1) & 63] * u; }; return (t) => { let s2 = 0, a = 1, n = 0; for (let o = 0; o < 5; o++) { s2 += a * v(t * (1 << o) + o * 7); n += a; a *= 0.5; } return s2 / n; }; };
  function scene(d, L, h, sc) { const R = srng(d.seed || 7), col = d.col, F = (p, op = 1) => `<path d="${p}" fill="${col}"${op < 1 ? ` opacity="${r(op)}"` : ''}/>`, W = (p, op = 1) => `<path d="${p}" fill="#fff"${op < 1 ? ` opacity="${r(op)}"` : ''}/>`, x0 = -L / 2, g = h;
    const rect = (x, y, w, hh) => `M${r(x)} ${r(y)}h${r(w)}v${r(hh)}h${r(-w)}Z`;
    let out = '';
    if (d.st === 'mountains') { const layers = 4;
      for (let k = 0; k < layers; k++) { const n = noise1(R), far = 1 - k / (layers - 1), amp = h * [2.7, 2.1, 1.35, 0.45][k], fr = [2.4, 3.2, 4.4, 6][k], P = [];
        for (let i = 0; i <= 140; i++) { const x = x0 + L * i / 140, t = i / 140 * fr + k * 3.1, nn = n(t), ridged = 1 - Math.abs(2 * nn - 1), ridge = k < 3 ? Math.pow(ridged, 1.8) * 0.85 + 0.15 * nn : nn; P.push([x, g - h * 0.15 - amp * ridge * sc(x)]); }
        const top = 'M' + P.map((p) => r(p[0]) + ' ' + r(p[1])).join('L');
        out += F(top + `L${r(L / 2)} ${r(g)}L${r(x0)} ${r(g)}Z`, 0.22 + 0.78 * (k / (layers - 1)) * 0.95);
        if (k < 2) P.forEach((p, i) => { if (i % 5 === 2 && p[1] < g - amp * 0.55 && p[1] < P[Math.max(0, i - 2)][1] && p[1] <= P[Math.min(140, i + 2)][1]) out += W(`M${r(p[0])} ${r(p[1] + 0.3)}l${r(h * 0.18)} ${r(h * 0.34)}l${r(-h * 0.09)} ${r(-h * 0.07)}l${r(-h * 0.08)} ${r(h * 0.1)}l${r(-h * 0.1)} ${r(-h * 0.12)}l${r(-h * 0.1)} ${r(h * 0.06)}Z`, 0.85); });
        if (k < layers - 1) out += `<rect x="${r(x0)}" y="${r(g - h * (0.9 - 0.15 * k))}" width="${r(L)}" height="${r(h * 0.9)}" fill="#fff" opacity=".28"/>`;   // mist between ranges
        if (k === layers - 1) for (let x = x0 + h * 0.3; x < L / 2; x += h * (0.1 + R() * 0.18)) { const q = sc(x), th = h * (0.28 + R() * 0.42) * q; if (q < 0.15) continue; const yb = P[Math.round((x - x0) / L * 140)][1] + h * 0.1;
          out += F(`M${r(x)} ${r(yb - th)}l${r(th * 0.3)} ${r(th * 0.42)}h${r(-th * 0.14)}l${r(th * 0.24)} ${r(th * 0.34)}h${r(-th * 0.16)}l${r(th * 0.22)} ${r(th * 0.3)}h${r(-th * 0.95)}l${r(th * 0.22)} ${r(-th * 0.3)}h${r(-th * 0.16)}l${r(th * 0.24)} ${r(-th * 0.34)}h${r(-th * 0.14)}Z`); } }
      return out; }
    if (d.st === 'rocks') { for (let pass = 0; pass < 2; pass++) for (let x = x0 + h * 0.2; x < L / 2; ) { const q = sc(x), w = h * (0.6 + R() * 1.4) * (pass ? 0.7 : 1) * Math.max(0.3, q), hh = w * (0.45 + R() * 0.4); if (q > 0.12) { const n = 7, P = []; for (let j = 0; j <= n; j++) { const a = Math.PI * j / n; P.push([x + w / 2 - Math.cos(a) * w / 2 * (0.85 + R() * 0.25), g - Math.sin(a) * hh * (0.8 + R() * 0.35)]); }
          out += F('M' + P.map((p) => r(p[0]) + ' ' + r(p[1])).join('L') + 'Z', pass ? 1 : 0.55); if (w > h * 0.5) out += W(`M${r(x + w * 0.3)} ${r(g - hh * 0.75)}q${r(w * 0.15)} ${r(-hh * 0.12)} ${r(w * 0.3)} ${r(hh * 0.02)}`.replace(/q.*/, (m) => m) + `l${r(-w * 0.12)} ${r(hh * 0.08)}Z`, 0.5); }
        x += w * (pass ? 0.9 : 0.75) + R() * h * 0.3; }
      return out + F(rect(x0, g, L, h * 0.12)); }
    if (d.st === 'books') { out += F(rect(x0, g, L, h * 0.22)) + F(rect(x0 + h * 0.3, g + h * 0.22, h * 0.12, h * 0.25), 0.8) + F(rect(L / 2 - h * 0.42, g + h * 0.22, h * 0.12, h * 0.25), 0.8);   // the plank and its brackets
      const lim = L / 2 - h * 0.9; let x = -lim, i = 0;
      const bookend = (xe, side) => { const bw = h * 0.5, bh = h * 1.5; out += F(`M${r(xe)} ${r(g)}h${r(side * bw)}v${r(-h * 0.12)}h${r(-side * (bw - h * 0.12))}v${r(-(bh - h * 0.12))}q${r(-side * h * 0.06)} ${r(-h * 0.3)} ${r(-side * h * 0.12)} 0Z`) + W(`M${r(xe + side * h * 0.05)} ${r(g - bh * 0.55)}a${r(h * 0.04)} ${r(h * 0.04)} 0 1 0 ${r(side * h * 0.001)} 0Z`); };
      bookend(-lim, -1);
      while (x < lim - h * 0.25) { const q = sc(x), bw = h * (0.16 + R() * 0.2), bh = h * (1.1 + R() * 1.2) * (0.55 + 0.45 * q), lean = R() < 0.07 && x < lim - h; const op = 0.45 + R() * 0.55;
        if (lean) { out += `<g transform="rotate(14 ${r(x + bw)} ${r(g)})">${F(rect(x, g - bh, bw, bh), op)}${W(rect(x + bw * 0.2, g - bh * 0.8, bw * 0.6, h * 0.06), 0.7)}</g>`; x += bh * 0.25 + bw; i++; continue; }
        out += F(rect(x, g - bh, bw, bh), op) + W(rect(x, g - bh + h * 0.12, bw, h * 0.05), 0.55) + W(rect(x, g - h * 0.2, bw, h * 0.05), 0.55);
        if (bw > h * 0.26) out += W(rect(x + bw * 0.3, g - bh * 0.6, bw * 0.4, bh * 0.18), 0.35);
        x += bw + h * 0.02; i++; if (R() < 0.06 && x < lim - h * 1.5) { const sh = h * 0.18; for (let k = 0; k < 3; k++) out += F(rect(x + h * 0.04, g - sh * (k + 1) - k * h * 0.01, h * 1.1 - k * h * 0.08, sh), 0.5 + 0.15 * k); x += h * 1.2; } }
      bookend(Math.min(x + h * 0.02, lim) , 1); return out; }
    if (d.st === 'mantel') { out += F(`M${r(x0)} ${r(g)}h${r(L)}v${r(h * 0.16)}h${r(-h * 0.1)}v${r(h * 0.12)}h${r(-(L - h * 0.2))}v${r(-h * 0.12)}h${r(-h * 0.1)}Z`);   // the mantel shelf with its moulding
      const plate = (x, s2) => F(`M${r(x - s2)} ${r(g - s2)}a${r(s2)} ${r(s2)} 0 1 0 ${r(2 * s2)} 0a${r(s2)} ${r(s2)} 0 1 0 ${r(-2 * s2)} 0Z`, 0.85) + W(`M${r(x - s2 * 0.62)} ${r(g - s2)}a${r(s2 * 0.62)} ${r(s2 * 0.62)} 0 1 0 ${r(s2 * 1.24)} 0a${r(s2 * 0.62)} ${r(s2 * 0.62)} 0 1 0 ${r(-s2 * 1.24)} 0Z`, 0.55) + F(`M${r(x - s2 * 0.5)} ${r(g - s2)}a${r(s2 * 0.5)} ${r(s2 * 0.5)} 0 1 0 ${r(s2)} 0a${r(s2 * 0.5)} ${r(s2 * 0.5)} 0 1 0 ${r(-s2)} 0Z`, 0.35) + F(rect(x - s2 * 0.25, g - h * 0.06, s2 * 0.5, h * 0.06));
      const candle = (x, s2) => { const ch = h * 1.3 * s2, cw = h * 0.16 * s2; return F(`M${r(x - cw * 1.6)} ${r(g)}h${r(cw * 3.2)}l${r(-cw * 0.9)} ${r(-h * 0.14 * s2)}h${r(-cw * 1.4)}Z`) + F(rect(x - cw * 0.35, g - h * 0.5 * s2, cw * 0.7, h * 0.38 * s2)) + F(rect(x - cw * 1.2, g - h * 0.56 * s2, cw * 2.4, h * 0.08 * s2)) + F(rect(x - cw / 2, g - h * 0.56 * s2 - ch, cw, ch), 0.75) + F(`M${r(x)} ${r(g - h * 0.56 * s2 - ch - h * 0.42 * s2)}q${r(cw * 0.9)} ${r(h * 0.25 * s2)} 0 ${r(h * 0.36 * s2)}q${r(-cw * 0.9)} ${r(-h * 0.11 * s2)} 0 ${r(-h * 0.36 * s2)}Z`, 0.9); };
      const vase = (x, s2) => { const vh = h * 1.6 * s2, vw = h * 0.55 * s2; return F(`M${r(x - vw * 0.3)} ${r(g)}c${r(-vw * 0.9)} ${r(-vh * 0.25)} ${r(-vw * 0.8)} ${r(-vh * 0.7)} ${r(-vw * 0.05)} ${r(-vh * 0.82)}v${r(-vh * 0.12)}h${r(-vw * 0.12)}v${r(-vh * 0.06)}h${r(vw * 0.94)}v${r(vh * 0.06)}h${r(-vw * 0.12)}v${r(vh * 0.12)}c${r(vw * 0.75)} ${r(vh * 0.12)} ${r(vw * 0.85)} ${r(vh * 0.57)} ${r(-vw * 0.05)} ${r(vh * 0.82)}Z`, 0.9) + W(`M${r(x - vw * 0.42)} ${r(g - vh * 0.5)}q${r(vw * 0.1)} ${r(-vh * 0.2)} ${r(vw * 0.3)} ${r(-vh * 0.25)}q${r(-vw * 0.12)} ${r(vh * 0.12)} ${r(-vw * 0.22)} ${r(vh * 0.32)}Z`, 0.45); };
      const cup = (x, s2) => { const cw = h * 0.42 * s2, chh = h * 0.42 * s2; return F(`M${r(x - cw)} ${r(g - chh)}h${r(2 * cw)}q0 ${r(chh)} ${r(-cw)} ${r(chh)}q${r(-cw)} 0 ${r(-cw)} ${r(-chh)}Z`, 0.85) + `<path d="M${r(x + cw * 0.95)} ${r(g - chh * 0.85)}q${r(cw * 0.55)} 0 ${r(cw * 0.3)} ${r(chh * 0.5)}" fill="none" stroke="${col}" stroke-width="${r(h * 0.05)}" opacity=".85"/>` + F(rect(x - cw * 1.25, g - h * 0.04, cw * 2.5, h * 0.04)); };
      const clock = (x, s2) => { const R2 = h * 0.62 * s2; return F(`M${r(x - R2 * 1.25)} ${r(g)}h${r(R2 * 2.5)}v${r(-R2 * 0.9)}q0 ${r(-R2 * 1.5)} ${r(-R2 * 1.25)} ${r(-R2 * 1.5)}q${r(-R2 * 1.25)} 0 ${r(-R2 * 1.25)} ${r(R2 * 1.5)}Z`, 0.95) + W(`M${r(x - R2 * 0.7)} ${r(g - R2 * 1.4)}a${r(R2 * 0.7)} ${r(R2 * 0.7)} 0 1 0 ${r(R2 * 1.4)} 0a${r(R2 * 0.7)} ${r(R2 * 0.7)} 0 1 0 ${r(-R2 * 1.4)} 0Z`) + `<path d="M${r(x)} ${r(g - R2 * 1.4)}v${r(-R2 * 0.5)}M${r(x)} ${r(g - R2 * 1.4)}l${r(R2 * 0.35)} ${r(R2 * 0.2)}" stroke="${col}" stroke-width="${r(h * 0.05)}" stroke-linecap="round"/>`; };
      // symmetric from the centre: a centre piece, then the same things mirrored outwards, smaller towards the ends
      const MENU = [plate, candle, vase, cup, candle, plate], centre = [clock, vase][Math.floor(R() * 2)], order = Array.from({ length: 9 }, () => MENU[Math.floor(R() * MENU.length)]);
      out += centre(0, 1.15); let x = h * 1.3;
      for (let k = 0; k < order.length && x < L / 2 - h * 0.6; k++) { const q = sc(x); if (q < 0.18) break; const s2 = (order[k] === plate ? 0.95 : 0.8) * Math.max(0.45, q), w = (order[k] === plate ? h * 2.0 : order[k] === vase ? h * 1.25 : h * 1.0) * s2;
        out += order[k](x + w / 2, order[k] === plate ? h * 0.9 * s2 : s2) + order[k](-x - w / 2, order[k] === plate ? h * 0.9 * s2 : s2); x += w + h * 0.25; }
      return out; }
    return out; }
  function body(d, L, h) { const k = d.taper / 100, sc = (x) => Math.max(0, 1 - k * Math.pow(Math.abs(2 * x / L), 1.6)), F = (p) => `<path d="${p}" fill="${d.col}"/>`; let s = '';
    const along = (step, fn) => { const n = Math.floor(L / 2 / step); for (let i = -n; i <= n; i++) { const x = i * step, k2 = sc(x); if (k2 > 0.06) s += fn(x, k2, i); } };
    if (/^(mountains|rocks|books|mantel)$/.test(d.st)) return scene(d, L, h, sc);
    switch (d.st) {
      case 'diamond': s += F(ribbon(L, () => -h * 0.28, (x) => h * 0.07 * sc(x))) + F(ribbon(L, () => h * 0.28, (x) => h * 0.07 * sc(x))) + F(`M${-h * 0.7} 0L0 ${-h * 0.55}L${h * 0.7} 0L0 ${h * 0.55}Z`) + `<path d="M${-h * 0.35} 0L0 ${-h * 0.27}L${h * 0.35} 0L0 ${h * 0.27}Z" fill="#fff"/>`; break;
      case 'beads': along(h * 0.95, (x, q) => F(circ(x, 0, h * 0.32 * q))); break;
      case 'wave': { const wl = h * 2.4, f = (x) => Math.sin(x / wl * 2 * Math.PI) * h * 0.32 * sc(x); s += F(ribbon(L, f, (x) => h * 0.09 * sc(x) + 0.3));
        along(wl / 2, (x, q, i) => { const y = f(x + wl / 4) ; return F(circ(x + wl / 4, y + (i % 2 ? -1 : 1) * h * 0.18 * q, h * 0.12 * q)); }); break; }
      case 'vine': { const wl = h * 3, f = (x) => Math.sin(x / wl * 2 * Math.PI) * h * 0.22 * sc(x); s += F(ribbon(L, f, (x) => h * 0.06 * sc(x) + 0.25));
        along(wl / 2, (x, q, i) => { const xx = x + wl / 4, up = i % 2 ? 1 : -1; return F(leaf(xx, f(xx), h * 0.75 * q, up * (Math.PI / 2 - 0.6))) + (q > 0.6 && i % 3 === 0 ? F(circ(xx - h * 0.25, f(xx) - up * h * 0.3, h * 0.08)) : ''); }); break; }
      case 'deco': [[1, 0], [0.66, -h * 0.32], [0.66, h * 0.32], [0.34, -h * 0.6], [0.34, h * 0.6]].forEach(([m, y]) => { const Lm = L * m; s += F(ribbon(Lm, () => y, (x) => h * 0.06 * Math.max(0, 1 - k * Math.pow(Math.abs(2 * x / Lm), 1.6)) + 0.2));
        if (m < 1) [-1, 1].forEach((sg) => { s += F(`M${r(sg * Lm / 2 - h * 0.1)} ${r(y - h * 0.1)}h${r(h * 0.2)}v${r(h * 0.2)}h${r(-h * 0.2)}Z`); }); }); break;
      case 'fleuron': { s += F(ribbon(L, () => 0, (x) => (Math.abs(x) < h * 1.3 ? 0 : h * 0.07 * sc(x)))); const q = h;
        s += F(`M0 ${-q * 0.75}C${q * 0.35} ${-q * 0.4} ${q * 0.3} ${-q * 0.05} 0 ${q * 0.15}C${-q * 0.3} ${-q * 0.05} ${-q * 0.35} ${-q * 0.4} 0 ${-q * 0.75}Z`);
        [-1, 1].forEach((sg) => { s += F(`M0 ${q * 0.1}C${sg * q * 0.4} ${q * 0.55} ${sg * q * 1.0} ${q * 0.35} ${sg * q * 0.95} ${-q * 0.05}C${sg * q * 0.9} ${-q * 0.35} ${sg * q * 0.55} ${-q * 0.3} ${sg * q * 0.6} ${-q * 0.1}C${sg * q * 0.7} ${q * 0.15} ${sg * q * 0.35} ${q * 0.25} 0 ${q * 0.1}Z`);
          s += `<g transform="translate(${r(sg * (L * 0.16 + q * 1.1))} 0)">${F(ribbon(L * 0.32, (x) => Math.sin((x + L * 0.16) / (L * 0.32) * Math.PI * 2) * q * 0.28, (x) => q * 0.05 * (1 - Math.abs(2 * x / (L * 0.32))) + 0.2))}</g>`; });
        s += F(circ(0, q * 0.42, q * 0.1)); break; }
      case 'dashes': along(h * 1.7, (x, q) => `<g transform="translate(${r(x)} 0)">${F(ribbon(h * 1.1 * q, () => 0, () => h * 0.12 * q, 12))}</g>`); break;
      case 'hearts': along(h * 1.3, (x, q) => F(heart(x, 0, h * 0.75 * q))); break;
      case 'dots3': along(h * 1.2, (x, q, i) => (i % 3 === 1 ? `<g transform="translate(${r(x)} 0)">${F(ribbon(h * 0.8 * q, () => 0, () => h * 0.1 * q, 12))}</g>` : F(circ(x, 0, h * 0.15 * q)))); break;
      case 'floral': { const A = window.ABD_FLORAL; if (!A || !A.length) { s += F(ribbon(L, () => 0, (x) => h * 0.12 * Math.max(0.05, sc(x)))); break; }   // pack not on this copy: a plain swell
        const a = A[(Math.max(1, Math.round(d.fl || 1)) - 1) % A.length], k = Math.min(L / a[1], h * 2.6 / a[2]);
        s += `<g transform="scale(${r(k)}) translate(${r(-a[1] / 2)} ${r(-a[2] / 2)})" fill="${d.col}">${a[3].map((p) => `<path d="${p}"/>`).join('')}</g>`; break; }
      case 'pic': { const id = d.pic || (typeof S !== 'undefined' ? (S.list || '').split(',')[0] || S.icCenter : ''); if (typeof iconAt === 'function' && id && typeof ICONS !== 'undefined' && ICONS[id]) along(h * 1.9, (x, q) => iconAt(id, x, 0, h * 1.5 * q, 0, true)); else along(h * 1.3, (x, q) => F(heart(x, 0, h * 0.75 * q))); break; }
      default: s += F(ribbon(L, () => 0, (x) => h * 0.2 * Math.max(0.03, sc(x)) * Math.cos(Math.min(1, Math.abs(2 * x / L)) * 0.9)));
    }
    return s; }
  // one divider in its own frame with the fade mask (id must be unique in the page)
  function render(d, L, h, id) { const fd = Math.max(0.001, d.fade / 100) * 0.5;
    const g = `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${r(-L / 2)}" y1="0" x2="${r(L / 2)}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${r(fd)}" stop-color="#fff"/><stop offset="${r(1 - fd)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
    const m = `<mask id="${id}m" maskUnits="userSpaceOnUse" x="${r(-L / 2 - h * 2)}" y="${r(-h * 3)}" width="${r(L + h * 4)}" height="${r(h * 6)}"><rect x="${r(-L / 2 - h * 2)}" y="${r(-h * 3)}" width="${r(L + h * 4)}" height="${r(h * 6)}" fill="url(#${id}g)"/></mask>`;
    return `<defs>${g}${m}</defs><g mask="url(#${id}m)">${body(d, L, h)}</g>`; }
  window.ABD_divart = { STYLES, body, render };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const SH = STYLES.filter((s) => s[0] !== 'pic');
  ABD_geo.addShape('divider', { l: 'Divider (decorative rule)', grp: 'Dividers & rules', tip: 'A decorative line that tapers and fades into the page: swell, diamond, beads, wave, vine, art deco, fleuron, dashes, hearts, dot-dash-dot; one to three rows',
    mainPart: 'line', noLight: () => true, pal: { line: '#2b2118' },
    s: [['style', 'Style', 0, 0, SH.length, '0 = by the seed; ' + SH.map((x, i) => `${i + 1} ${x[1]}`).join(', '), 1], ['rows', 'Rows', 1, 1, 3, 'One, two or three rows (the outer ones shorter)', 1],
      ['len', 'Length', 50, 92, 100, 'How long across the picture (%)'], ['size', 'Size', 40, 100, 220, 'How thick, how big its pieces'], ['taper', 'Taper', 0, 80, 100, 'How much it narrows towards the ends'], ['fade', 'Fade', 0, 60, 100, 'How far in from each end it fades'], ['fl', 'Floral border', 0, 0, 100, '0 = by the seed; which of your floral borders (style “Floral border”)', 1]],
    base(o, x) { const k = o.style || 1 + Math.floor(x.rs() * SH.length); x.note('style', `${k} (${SH[k - 1][1]})`, o.style ? 'slider' : 'by the seed'); const nf = (window.ABD_FLORAL || []).length || 1, fl = o.fl || 1 + Math.floor(x.rs() * nf); return { st: SH[k - 1][0], fl, sd: 1 + Math.floor(x.rs() * 9999) }; },
    parts: [{ id: 'line', l: 'Line', tip: 'The divider', draw: (x, c) => { const o = x.o, n = Math.max(1, Math.round(o.rows || 1)), col = x.mode === 'bw' ? '#111' : c, h = 16 * (o.size || 100) / 100; let s = '';
      for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * h * 2.2, Lk = 200 * (o.len || 92) / 100 * (i === (n - 1) / 2 ? 1 : 0.62);
        const d = { st: n > 1 && i !== (n - 1) / 2 ? 'swell' : x.geo.st, col, taper: o.taper == null ? 80 : o.taper, fade: o.fade == null ? 60 : o.fade, pic: '', fl: x.geo.fl, seed: x.geo.sd };
        s += `<g transform="translate(100 ${r(100 + off)})">${render(d, Lk, n > 1 && i !== (n - 1) / 2 ? h * 0.6 : h, x.uid + 'd' + i)}</g>`; }
      return s; } }] });
})();

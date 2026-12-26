/* Shared DIVIDER drawing (ABD_divart) and the 'divider' shape for the Shape maker and the generator: a decorative line
   that tapers (its pieces shrink towards the ends) and fades into the page. ABDCraft’s Dividers window (abd-dividers.js)
   places these on the page; here one is drawn across a 200 × 200 picture (one, two or three rows). */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const STYLES = [
    ['swell', 'Swell rule (thick in the middle)'], ['diamond', 'Double rule, diamond centre'], ['beads', 'Beads that shrink'], ['wave', 'Wave scroll with curls'],
    ['vine', 'Vine with leaves'], ['deco', 'Art deco steps'], ['fleuron', 'Centre fleuron with flourishes'], ['dashes', 'Dashes'], ['hearts', 'Hearts'], ['dots3', 'Dot, dash, dot (Morse-like)'],
    ['pic', 'A picture along the line']];
  // ---- the drawing, in the line’s own frame: x from −L/2 to L/2, y across (h = the band’s height)
  const ribbon = (L, f, hw, n = 120) => { const T = [], B = []; for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, y = f(x), d = (f(x + 0.5) - f(x - 0.5)), l = Math.hypot(1, d), nx = -d / l, ny = 1 / l, w = hw(x);
      T.push([x + nx * w, y + ny * w]); B.push([x - nx * w, y - ny * w]); } return 'M' + T.concat(B.reverse()).map((p) => r(p[0]) + ' ' + r(p[1])).join('L') + 'Z'; };
  const circ = (x, y, rr) => `M${r(x - rr)} ${r(y)}a${r(rr)} ${r(rr)} 0 1 0 ${r(2 * rr)} 0a${r(rr)} ${r(rr)} 0 1 0 ${r(-2 * rr)} 0Z`;
  const heart = (x, y, s) => `M${r(x)} ${r(y + s * 0.45)}C${r(x - s * 0.9)} ${r(y - s * 0.1)} ${r(x - s * 0.45)} ${r(y - s * 0.75)} ${r(x)} ${r(y - s * 0.3)}C${r(x + s * 0.45)} ${r(y - s * 0.75)} ${r(x + s * 0.9)} ${r(y - s * 0.1)} ${r(x)} ${r(y + s * 0.45)}Z`;
  const leaf = (x, y, s, a) => { const c = Math.cos(a), sn = Math.sin(a), P = (u, v) => `${r(x + u * c - v * sn)} ${r(y + u * sn + v * c)}`; return `M${P(0, 0)}Q${P(s * 0.5, -s * 0.38)} ${P(s, 0)}Q${P(s * 0.5, s * 0.38)} ${P(0, 0)}Z`; };
  function body(d, L, h) { const k = d.taper / 100, sc = (x) => Math.max(0, 1 - k * Math.pow(Math.abs(2 * x / L), 1.6)), F = (p) => `<path d="${p}" fill="${d.col}"/>`; let s = '';
    const along = (step, fn) => { const n = Math.floor(L / 2 / step); for (let i = -n; i <= n; i++) { const x = i * step, k2 = sc(x); if (k2 > 0.06) s += fn(x, k2, i); } };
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
      ['len', 'Length', 50, 92, 100, 'How long across the picture (%)'], ['size', 'Size', 40, 100, 220, 'How thick, how big its pieces'], ['taper', 'Taper', 0, 80, 100, 'How much it narrows towards the ends'], ['fade', 'Fade', 0, 60, 100, 'How far in from each end it fades']],
    base(o, x) { const k = o.style || 1 + Math.floor(x.rs() * SH.length); x.note('style', `${k} (${SH[k - 1][1]})`, o.style ? 'slider' : 'by the seed'); return { st: SH[k - 1][0] }; },
    parts: [{ id: 'line', l: 'Line', tip: 'The divider', draw: (x, c) => { const o = x.o, n = Math.max(1, Math.round(o.rows || 1)), col = x.mode === 'bw' ? '#111' : c, h = 16 * (o.size || 100) / 100; let s = '';
      for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * h * 2.2, Lk = 200 * (o.len || 92) / 100 * (i === (n - 1) / 2 ? 1 : 0.62);
        const d = { st: n > 1 && i !== (n - 1) / 2 ? 'swell' : x.geo.st, col, taper: o.taper == null ? 80 : o.taper, fade: o.fade == null ? 60 : o.fade, pic: '' };
        s += `<g transform="translate(100 ${r(100 + off)})">${render(d, Lk, n > 1 && i !== (n - 1) / 2 ? h * 0.6 : h, x.uid + 'd' + i)}</g>`; }
      return s; } }] });
})();

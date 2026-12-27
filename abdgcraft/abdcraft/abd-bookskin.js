/* ABDGCraft BOOK SKINS (2026-12-27): one model for a book cover, a spine and a printable wrap (docs/book-skin-spec.md).
   Layer 0 = the math (JSON, millimetres): cover, spine (from the page count), hinge, turn-in, bleed, safe margins,
   the outer size, the inner (art) areas and the paper that fits. Then four mapping layers, bottom to top:
     1 body      boards, hinge grooves, the rounded spine, raised bands, rubbed edges and bumped corners
     2 material  leather (calf, morocco, pebbled), cloth, paper, vellum: its own grain and mottling
     3 art       the design: rules, corner flourishes, side ornaments, a centre piece, spine panels with fleurons, labels
     4 gilding   gold or silver foil (or blind: pressed, no colour), embossed into the material; worn by the wear setting
   plus the colour (a tint over everything). Everything is SVG in millimetres: sharp at any print size, every layer a named group.
   Original drawing: scrolls are log spirals with leaves set along them (golden angle spacing); reference photos were style only.
   ABD_bookskin.geom(o) → the math       ABD_bookskin.render(o, seed, uid) → { svg, body, geom }       view: 'wrap' | 'front' | 'spine' */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100, P = (x, y) => r(x) + ' ' + r(y);
  const rng = (seed) => { let h = Math.abs(Math.round(seed)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h ^= h >>> 16;   // mix the seed first: neighbouring seeds must not give neighbouring first draws
    let s = ((h >>> 0) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hx = (c) => { const h = String(c).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.length === 3 ? h[i / 2] + h[i / 2] : h.slice(i, i + 2), 16) || 0); };
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const PAPER = { letter: [215.9, 279.4], legal: [215.9, 355.6], tabloid: [279.4, 431.8], a4: [210, 297], a3: [297, 420], 'super-b': [330.2, 482.6] };
  const CAL = { 60: 0.075, 70: 0.085, 80: 0.1, 90: 0.11, 100: 0.12, 120: 0.14 };   // mm per leaf (two pages)
  const SIZES = { mini: [70, 100], note: [105, 148], a5: [148, 210], mag: [210, 276], pocket: [108, 175], trade: [152, 229], royal: [156, 234], letter: [216, 279], legal: [216, 356], quarto: [189, 246], folio: [254, 330] };
  const LEATHER = [['oxblood', '#5e1a1e'], ['claret', '#6e1f33'], ['calf', '#8a5230'], ['tan', '#b07a3e'], ['brown', '#4a2c1c'], ['navy', '#1f2c4a'], ['bottle green', '#1f3d2b'], ['black', '#1c1a1a'], ['red', '#8a1f1f'], ['plum', '#4a2040'], ['slate', '#3e4652'], ['ochre', '#a8742a']];
  const MATS = ['', 'calf leather', 'morocco (pebbled)', 'cloth (buckram)', 'paper', 'vellum', 'gloss paper', 'vinyl', 'card stock', 'kraft'];
  const ARTS = ['', 'rules', 'rules and corners', 'corners and centre', 'ornate frame', 'centre only', 'panel'];
  const GILDS = ['', 'gold foil', 'silver foil', 'blind (pressed)', 'gold and blind', 'printed (no foil)'];
  const BRIGHT = [['red', '#c8402f'], ['orange', '#e8902c'], ['sun', '#e9c23a'], ['leaf', '#4f9a5a'], ['teal', '#2a9a9a'], ['sky', '#3c86c8'], ['indigo', '#3d4a9a'], ['violet', '#7e52b8'], ['rose', '#d86a92'], ['charcoal', '#333a45'], ['cream', '#efe6d2'], ['white', '#f6f4ef']];
  // the kinds: one model, different bodies (all sizes in mm). binding: case, perfect, saddle, ring, coil, wire-o, comb, fold
  const KINDS = { book: { l: 'Book', board: 2.5, hinge: 7, bands: 5, round: 60, bind: 'case', size: 'trade' }, mini: { l: 'Mini book', board: 1.8, hinge: 5, bands: 3, round: 55, bind: 'case', size: 'mini' },
    mag: { l: 'Magazine', board: 0.15, hinge: 0, bands: 0, round: 0, bind: 'perfect', size: 'mag' }, binder: { l: 'Ring binder', board: 3, hinge: 6, bands: 0, round: 12, bind: 'ring', size: 'letter' },
    spiral: { l: 'Spiral notebook', board: 0.6, hinge: 0, bands: 0, round: 0, bind: 'coil', size: 'a5' }, note: { l: 'Folded note', board: 0.35, hinge: 0, bands: 0, round: 0, bind: 'fold', size: 'note' } };

  // —— layer 0: the math
  function geom(o) {
    o = o || {}; const kind = KINDS[o.kind] ? o.kind : 'book', sz = SIZES[o.size] || SIZES[(KINDS[kind] || {}).size] || null, cw = +o.w || (sz ? sz[0] : 152), ch = +o.h || (sz ? sz[1] : 229);
    const K = KINDS[kind] || KINDS.book, pages = Math.max(4, +o.pages || 400), gsm = +o.gsm || 80, board = K.board;
    const bind = o.bind || (kind === 'mag' && pages <= 64 ? 'saddle' : K.bind), ring = +o.ring || 38;
    const sw = +o.spine || (bind === 'fold' ? 0 : bind === 'ring' ? ring + 14 : bind === 'saddle' ? 1 : (bind === 'coil' || bind === 'wire-o' || bind === 'comb') ? Math.max(8, Math.round((pages / 2 * (CAL[gsm] || 0.1) + 6) * 10) / 10)
      : Math.max(kind === 'mag' ? 2 : 3, Math.round((pages / 2 * (CAL[gsm] || 0.1) + 2 * board) * 10) / 10));
    const wrap = o.view === 'wrap', hinge = o.hinge == null ? K.hinge : +o.hinge, turn = wrap && o.turnIn !== 0 && (K.board >= 1.5 || bind === 'ring') ? (o.turnIn == null ? 15 : +o.turnIn) : 0, bleed = wrap ? (o.bleed == null ? 3 : +o.bleed) : 0, safe = o.safe == null ? 8 : +o.safe;
    const m = turn + bleed, view = o.view || 'wrap', pad = view === 'front' && (bind === 'coil' || bind === 'wire-o' || bind === 'comb') ? 8 : 0;
    const W = view === 'wrap' ? 2 * cw + sw + 2 * m : view === 'spine' ? sw : cw + pad, H = ch + 2 * m;
    const X = view === 'wrap' ? { back: m, spine: m + cw, front: m + cw + sw } : view === 'spine' ? { spine: 0 } : { front: pad };
    const inner = {}; if (X.back != null) inner.back = [X.back + safe, m + safe, cw - hinge - 2 * safe, ch - 2 * safe];
    if (X.front != null) inner.front = [X.front + (view === 'wrap' ? hinge : 0) + safe, m + safe, cw - (view === 'wrap' ? hinge : 0) - 2 * safe, ch - 2 * safe];
    if (X.spine != null) inner.spine = [X.spine + Math.min(2, sw * 0.08), m + safe, sw - 2 * Math.min(2, sw * 0.08), ch - 2 * safe];
    const fits = (p) => (p[0] >= W && p[1] >= H) || (p[1] >= W && p[0] >= H), paper = o.paper && PAPER[o.paper] ? o.paper : Object.keys(PAPER).sort((a, b) => PAPER[a][0] * PAPER[a][1] - PAPER[b][0] * PAPER[b][1]).find((k) => fits(PAPER[k])) || 'custom';
    return { kind, binding: bind, ring: bind === 'ring' ? ring : undefined, board, view, cover: { w: cw, h: ch }, spine: { w: sw, h: ch, round: (o.round == null ? K.round : +o.round) / 100, bands: K.bands ? Math.round(o.bands == null ? K.bands : o.bands) : 0 },
      pages: { count: pages, gsm }, hinge, turnIn: turn, bleed, safe, outer: { w: r(W), h: r(H) }, x: X, top: m, inner, paper, fits: paper !== 'custom' };
  }

  function render(o, seed, uid) {
    o = Object.assign({}, o || {}); uid = uid || 'bk'; const G = geom(o), rs = rng(seed), R = (a, b) => a + (b - a) * rs(), pick = (A) => A[Math.floor(rs() * A.length)];
    const W = G.outer.w, H = G.outer.h, cw = G.cover.w, ch = G.cover.h, sw = G.spine.w, top = G.top;
    const KD = G.kind, fine = KD === 'book' || KD === 'mini', MATK = { book: [1, 2, 3, 4, 5], mini: [1, 2, 3, 5], mag: [6], binder: [7, 7, 3], spiral: [8, 6, 9, 7], note: [8, 8, 9, 4] }[KD];
    // every pick is drawn every time and a setting only overrides it, so pinning one thing changes only that thing (adjust again safely)
    const m0 = pick(MATK), a0 = 2 + Math.floor(rs() * 5), g0 = 1 + Math.floor(rs() * 4), mat = Math.round(o.mat || 0) || m0, art = Math.round(o.art || 0) || a0, gild = Math.round(o.gild == null ? (fine || KD === 'note' ? 1 : 5) : o.gild) || g0;
    const PAL = mat >= 6 ? BRIGHT : LEATHER, c0 = pick(PAL)[1], lc = o.colour ? o.colour : (Math.round(o.col || 0) ? PAL[(Math.round(o.col) - 1) % PAL.length][1] : c0);
    const base = mat === 5 ? mix('#e9dcbc', lc, 0.08) : mat === 4 ? mix(lc, '#d8cbb0', 0.15) : mat === 9 ? mix('#a57d52', lc, 0.12) : mat === 8 ? mix(lc, '#ffffff', 0.08) : lc, wear = Math.max(0, Math.min(100, o.wear == null ? 25 : o.wear)) / 100;
    const label = mix(pick(LEATHER.filter((q) => q[1] !== lc))[1], '#000', 0.1), round = G.spine.round, nb = G.spine.bands, sd = Math.abs(Math.round(seed)) % 997;
    const gc = gild === 2 ? ['#6f7378', '#f4f6f8', '#9aa0a6', '#ffffff', '#5d6166'] : ['#6d4c14', '#f7e3a0', '#b8892e', '#fff4c4', '#7a5618'];
    const blind = gild === 3, printed = gild === 5, ink = o.ink || (hx(base).reduce((a, b) => a + b, 0) > 420 ? '#2a2622' : '#f6f1e6'), gfill = printed ? ink : blind ? mix(base, '#000', 0.35) : `url(#${uid}gd)`;
    // —— defs: foil, emboss, material grain, wear
    let defs = `<linearGradient id="${uid}gd" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r(W * 0.06)}" y2="${r(H * 0.05)}" spreadMethod="reflect">${gc.map((c, i) => `<stop offset="${[0, 0.3, 0.55, 0.78, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`
      + `<filter id="${uid}em" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation=".28" result="b"/>`
      + `<feSpecularLighting in="b" surfaceScale="${blind ? 2.2 : 1.6}" specularConstant="${blind ? 0.45 : 1.05}" specularExponent="${blind ? 10 : 22}" lighting-color="${gild === 2 ? '#ffffff' : '#fff6d8'}" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>`
      + `<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feOffset in="b" dx=".32" dy=".32" result="o"/><feFlood flood-color="#000" flood-opacity="${blind ? 0.55 : 0.5}"/><feComposite in2="o" operator="in" result="sh"/>`
      + `<feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k2="1" k3="${blind ? 0.5 : 0.85}" result="lit"/><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter>`
      + `<filter id="${uid}mt" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${mat === 3 ? '0.03 0.05' : '0.035'}" numOctaves="3" seed="${sd}" result="m"/>`
      + `<feColorMatrix in="m" type="matrix" values="0 0 0 0 ${mat === 5 ? 0.42 : 0.05}  0 0 0 0 ${mat === 5 ? 0.28 : 0.03}  0 0 0 0 ${mat === 5 ? 0.12 : 0.02}  0 0 0 ${mat === 5 ? -1.7 : -1.9} ${mat === 5 ? 0.9 : 1.02}" result="mo"/>`
      + (mat === 2 || mat === 1 || mat === 5 || mat === 8 || mat === 9 ? `<feTurbulence type="fractalNoise" baseFrequency="${mat === 2 ? 1.25 : mat === 1 ? 2.2 : mat === 8 ? 2.8 : mat === 9 ? '0.9 3.2' : 0.3}" numOctaves="2" seed="${sd + 3}" result="p"/><feDiffuseLighting in="p" surfaceScale="${mat === 2 ? 0.75 : mat === 9 ? 0.55 : 0.4}" lighting-color="#fff" result="pl"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting><feComposite in="pl" in2="SourceGraphic" operator="arithmetic" k1="1.22" result="pm"/>` : `<feOffset in="SourceGraphic" result="pm"/>`)
      + `<feComposite in="mo" in2="SourceAlpha" operator="in" result="mo2"/><feComponentTransfer in="mo2" result="mo3"><feFuncA type="linear" slope="${r(((mat === 6 || mat === 7 ? 0.08 : mat === 8 ? 0.16 : mat === 5 ? 0.3 : 0.4) + wear * 0.3) * (mat !== 5 && hx(base).reduce((p, q) => p + q, 0) > 600 ? 0.45 : 1))}"/></feComponentTransfer><feMerge><feMergeNode in="pm"/><feMergeNode in="mo3"/></feMerge></filter>`
      + (mat === 3 ? `<pattern id="${uid}wv" width=".7" height=".7" patternUnits="userSpaceOnUse"><path d="M0 .175h.7M0 .525h.7" stroke="#000" stroke-width=".12" opacity=".18"/><path d="M.175 0v.7M.525 0v.7" stroke="#fff" stroke-width=".1" opacity=".1"/></pattern>` : '')
      + `<filter id="${uid}gw" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="2" seed="${sd + 9}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  14 0 0 0 ${r(-14 * (0.74 - wear * 0.2))}"/></filter>`
      + `<mask id="${uid}gm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${wear > 0.05 ? `<rect width="${W}" height="${H}" filter="url(#${uid}gw)"/>` : ''}</mask>`
      + `<linearGradient id="${uid}sp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${r(0.25 + round * 0.35)}"/><stop offset=".3" stop-color="#fff" stop-opacity="${r(0.06 + round * 0.16)}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${r(0.25 + round * 0.4)}"/></linearGradient>`
      + `<linearGradient id="${uid}sh" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".34" stop-color="#fff" stop-opacity="${mat === 6 ? 0.22 : 0.13}"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".68" stop-color="#fff" stop-opacity="${mat === 6 ? 0.1 : 0.06}"/><stop offset=".74" stop-color="#fff" stop-opacity="0"/></linearGradient>`
      + `<linearGradient id="${uid}cm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.coil || '#5c6168'}"/><stop offset=".35" stop-color="${mix(o.coil || '#5c6168', '#fff', 0.75)}"/><stop offset=".6" stop-color="${o.coil || '#5c6168'}"/><stop offset="1" stop-color="${mix(o.coil || '#5c6168', '#000', 0.5)}"/></linearGradient>`
      + `<radialGradient id="${uid}rb" cx=".5" cy=".5" r=".72"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0d05" stop-opacity="${r(0.2 + wear * 0.45)}"/></radialGradient>`;

    // —— art helpers (all in millimetres)
    const rect = (x, y, w, h, sw0) => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="none" stroke="${gfill}" stroke-width="${r(sw0)}"/>`;
    const leaf = (x, y, ang, len, wid) => { const c = Math.cos(ang), s = Math.sin(ang), q = (u, v) => P(x + u * c - v * s, y + u * s + v * c);   // a teardrop leaf, base at (x,y)
      return `M${q(0, 0)}C${q(len * 0.3, wid)} ${q(len * 0.75, wid * 0.8)} ${q(len, 0)}C${q(len * 0.75, -wid * 0.8)} ${q(len * 0.3, -wid)} ${q(0, 0)}Z`; };
    const dot = (x, y, d) => `M${P(x - d, y)}a${r(d)} ${r(d)} 0 1 0 ${r(2 * d)} 0a${r(d)} ${r(d)} 0 1 0 ${r(-2 * d)} 0Z`;
    // a scroll: a stem from (0,0) along +x that ends in a log-spiral curl; leaves set along it at golden-angle-ish spacing, alternating sides
    function scroll(L, curl, nLeaves, lw, lr) { const pts = [], n = 40;
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([L * 0.78 * t, -L * 0.1 * Math.sin(Math.PI * t) * curl]); }
      const cx = L * 0.78, cy = 0, a0 = Math.PI / 2 * curl; for (let i = 1; i <= 30; i++) { const t = i / 30, ang = -Math.PI / 2 * curl + t * Math.PI * 1.7 * curl, rr = L * 0.16 * Math.exp(-1.1 * t); pts.push([cx + rr * Math.cos(ang - a0 + Math.PI / 2 * curl) * 0 + rr * Math.sin(t * Math.PI * 1.7) * 1, cy - curl * (L * 0.16 - rr * Math.cos(t * Math.PI * 1.7))]); }
      let d = 'M' + pts.map((p) => P(p[0], p[1])).join('L'), lv = '';
      for (let k = 0; k < nLeaves; k++) { const t = 0.16 + 0.62 * (k / Math.max(1, nLeaves - 1)) * (0.92 + lr() * 0.12), x = L * 0.78 * t, side = k % 2 ? 1 : -1, y = -L * 0.1 * Math.sin(Math.PI * t) * curl;
        const ang = side * (0.55 + lr() * 0.35) - 0.15, len = L * (0.26 - 0.1 * t) * (0.85 + lr() * 0.3); lv += leaf(x, y, ang, len, len * lw); }
      return { stem: d, leaves: lv }; }
    // a corner flourish for the top-left corner of a box, mirrored on its diagonal (other corners by scale)
    function corner(x, y, s, fx, fy, style) { const lr = rng(seed * 3 + 11), L = s, curl = 1, nL = 5 + Math.floor(lr() * 3), lw = 0.38 + lr() * 0.14;
      const a = scroll(L, curl, nL, lw, lr), b = scroll(L * (0.62 + lr() * 0.2), -1, Math.max(2, nL - 1), lw, lr);
      const half = `<path d="${a.stem}" fill="none" stroke="${gfill}" stroke-width="${r(s * 0.04)}" stroke-linecap="round"/><path d="${a.leaves}" fill="${gfill}"/>`
        + `<g transform="translate(${r(s * 0.12)} ${r(s * 0.12)}) rotate(14)"><path d="${b.stem}" fill="none" stroke="${gfill}" stroke-width="${r(s * 0.032)}" stroke-linecap="round"/><path d="${b.leaves}" fill="${gfill}"/></g>`;
      const rose = fleuron(s * 0.1, s * 0.1, s * 0.13, 4 + (style % 2) * 2, 0.785);
      return `<g transform="translate(${r(x)} ${r(y)}) scale(${fx} ${fy})"><g transform="translate(${r(s * 0.06)} ${r(s * 0.06)})">${half}<g transform="matrix(0 1 1 0 0 0)">${half}</g></g>${rose}</g>`; }
    // a fleuron: petals round a centre, small dots between
    function fleuron(cx, cy, s, n, rot) { let d = ''; for (let i = 0; i < n; i++) { const a = (rot || 0) + i * Math.PI * 2 / n; d += leaf(cx + Math.cos(a) * s * 0.16, cy + Math.sin(a) * s * 0.16, a, s * 0.62, s * 0.24); const b = a + Math.PI / n; d += dot(cx + Math.cos(b) * s * 0.48, cy + Math.sin(b) * s * 0.48, s * 0.06); }
      return `<path d="${d}${dot(cx, cy, s * 0.15)}" fill="${gfill}"/>`; }
    // a centre piece: four scrolls round a fleuron (a lozenge), or an oval cartouche
    function centre(cx, cy, s, kind) { if (kind === 1) { const lr = rng(seed * 5 + 1); let g = `<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(s * 0.55)}" ry="${r(s * 0.75)}" fill="none" stroke="${gfill}" stroke-width="${r(s * 0.03)}"/><ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(s * 0.5)}" ry="${r(s * 0.7)}" fill="none" stroke="${gfill}" stroke-width="${r(s * 0.012)}"/>`;
        let lv = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = cx + Math.cos(a) * s * 0.55, y = cy + Math.sin(a) * s * 0.75; lv += leaf(x, y, a + (i % 2 ? 0.4 : -0.4), s * (0.14 + lr() * 0.05), s * 0.05); }
        return g + `<path d="${lv}" fill="${gfill}"/>` + fleuron(cx, cy - s * 0.82, s * 0.3, 6, -Math.PI / 2) + fleuron(cx, cy + s * 0.82, s * 0.3, 6, Math.PI / 2); }
      const lr = rng(seed * 7 + 2), one = scroll(s * 0.75, 1, 3, 0.36, lr), arm = `<path d="${one.stem}" fill="none" stroke="${gfill}" stroke-width="${r(s * 0.025)}" stroke-linecap="round"/><path d="${one.leaves}" fill="${gfill}"/>`;
      let g = ''; for (let i = 0; i < 4; i++) g += `<g transform="translate(${r(cx)} ${r(cy)}) rotate(${i * 90 - 90}) translate(${r(s * 0.12)} 0)">${arm}</g>`;
      return g + fleuron(cx, cy, s * 0.42, 8, 0); }
    // the art for one face (front or back) in its inner box
    // a component as gilding (o.piece = { body, vb } from ABDGCraft's makers): it becomes a mask the foil is cut through,
    // ink mode = its dark lines turn to foil, shape mode = its whole outline; then the same emboss and wear as all gilding
    const PU = [], PC = o.piece && o.piece.body ? o.piece : null;
    function placePiece(cx, cy, sz) { if (!PC) return; const vb = PC.vb || [0, 0, 200, 200], k = sz / Math.max(vb[2], vb[3]); PU.push(`<use href="#${uid}pc" transform="translate(${r(cx - vb[2] * k / 2)} ${r(cy - vb[3] * k / 2)}) scale(${r(k * 1000) / 1000})"/>`); }
    function face(box, mirror) { const [x, y, w, h] = box, s = Math.min(w, h); let g = ''; const at = o.pieceAt || 'centre';
      if (PC) { if (at !== 'corners') placePiece(x + w / 2, y + h / 2, s * (art === 5 || art === 1 ? 0.62 : 0.5)); if (at !== 'centre') { const cs = s * 0.2; [[x + cs * 0.7, y + cs * 0.7], [x + w - cs * 0.7, y + cs * 0.7], [x + cs * 0.7, y + h - cs * 0.7], [x + w - cs * 0.7, y + h - cs * 0.7]].forEach(([a, b]) => placePiece(a, b, cs)); } }
      if (art === 1 || art === 2 || art === 4 || art === 6) { g += rect(x, y, w, h, 0.9) + rect(x + 2.2, y + 2.2, w - 4.4, h - 4.4, 0.35); if (art === 4) g += rect(x + 5.5, y + 5.5, w - 11, h - 11, 0.5); }
      if ((art === 2 || art === 3 || art === 4) && !(PC && at !== 'centre')) { const cs = s * (art === 4 ? 0.3 : 0.26), o2 = art === 4 ? 5.5 : 2.2; [[x + o2, y + o2, 1, 1], [x + w - o2, y + o2, -1, 1], [x + o2, y + h - o2, 1, -1], [x + w - o2, y + h - o2, -1, -1]].forEach(([a, b, fx, fy]) => { g += corner(a, b, cs, fx * (mirror ? -1 : 1) * (mirror ? -1 : 1), fy, art); }); }
      if (art === 4) { g += fleuron(x + w / 2, y + 5.5, s * 0.07, 6, 0) + fleuron(x + w / 2, y + h - 5.5, s * 0.07, 6, 0) + fleuron(x + 5.5, y + h / 2, s * 0.07, 6, 0) + fleuron(x + w - 5.5, y + h / 2, s * 0.07, 6, 0); }
      if ((art === 3 || art === 4 || art === 5) && !(PC && at !== 'corners')) g += centre(x + w / 2, y + h / 2, s * (art === 5 ? 0.42 : 0.3), Math.floor(rng(seed * 2)() * 2));
      if (art === 6) { const ix = x + w * 0.18, iy = y + h * 0.16, iw = w * 0.64, ih = h * 0.68, k = Math.min(iw, ih) * 0.12;   // a panel with cut corners and corner fleurons
        g += `<path d="M${P(ix + k, iy)}H${r(ix + iw - k)}L${P(ix + iw, iy + k)}V${r(iy + ih - k)}L${P(ix + iw - k, iy + ih)}H${r(ix + k)}L${P(ix, iy + ih - k)}V${r(iy + k)}Z" fill="none" stroke="${gfill}" stroke-width=".6"/>`;
        [[ix, iy], [ix + iw, iy], [ix, iy + ih], [ix + iw, iy + ih]].forEach(([a, b]) => { g += fleuron(a, b, k * 0.9, 6, 0); }); g += fleuron(x + w / 2, y + h / 2, s * 0.12, 8, 0); }
      return g; }
    // the spine: raised bands with gilt rules, panels with fleurons, a title label (lines stand in for type, or o.title / a volume number)
    function spineArt(box) { const [x, y, w, h] = box, cx = x + w / 2; let g = '', bd = '';
      const n = Math.max(0, nb), y0 = y + h * 0.06, y1 = y + h * 0.94, panels = Math.max(1, n + 1), ph = (y1 - y0) / panels;
      for (let i = 0; i <= panels; i++) { const yy = y0 + ph * i; g += `<path d="M${P(x, yy - 0.5)}H${r(x + w)}M${P(x, yy + 0.5)}H${r(x + w)}" stroke="${gfill}" stroke-width=".35"/>`;
        if (n && i > 0 && i < panels) bd += `<rect x="${r(x - 1)}" y="${r(yy - 1.6)}" width="${r(w + 2)}" height="3.2" rx="1.2" fill="${mix(base, '#000', 0.12)}"/><rect x="${r(x - 1)}" y="${r(yy - 1.6)}" width="${r(w + 2)}" height="1.1" fill="#fff" opacity=".16"/><rect x="${r(x - 1)}" y="${r(yy + 0.9)}" width="${r(w + 2)}" height=".7" fill="#000" opacity=".35"/>`; }
      const lp = panels > 2 ? 1 : 0;
      for (let i = 0; i < panels; i++) { const py = y0 + ph * i, pc = py + ph / 2;
        if (i === lp) { const lh = Math.min(ph * 0.62, w * 1.1); g += `<rect x="${r(x + 1)}" y="${r(pc - lh / 2)}" width="${r(w - 2)}" height="${r(lh)}" fill="${label}"/>` + rect(x + 1.6, pc - lh / 2 + 0.6, w - 3.2, lh - 1.2, 0.3);
          if (o.title || o.vol) g += `<text x="${r(cx)}" y="${r(pc + Math.min(2.2, w * 0.09))}" font-family="Georgia,serif" font-size="${r(Math.min(5.5, w * 0.2))}" text-anchor="middle" fill="${gfill}" letter-spacing=".3">${String(o.title || 'VOL. ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][(Math.max(1, +o.vol) - 1) % 12]).replace(/[<&]/g, '')}</text>`;
          else for (let k = 0; k < 2; k++) g += `<rect x="${r(cx - w * (0.32 - k * 0.07))}" y="${r(pc - lh * 0.18 + k * lh * 0.28)}" width="${r(w * (0.64 - k * 0.14))}" height="${r(Math.max(0.6, lh * 0.09))}" fill="${gfill}"/>`; }
        else if (art > 1) g += fleuron(cx, pc, Math.min(w * 0.55, ph * 0.55), i % 2 ? 6 : 4, i % 2 ? 0 : 0.785); }
      return { bands: bd, art: g }; }

    // —— the parts that only some kinds have: magazine covers, binder pockets, label holders and finger rings, coils and combs, folds and deckle edges
    const magStyle = Math.max(1, Math.min(4, Math.round(o.art || 0) || 1 + Math.floor(rng(seed * 13 + 5)() * 4)));
    function kindParts() { let art2 = '', bod = '', over = ''; const kr = rng(seed * 29 + 3), fx = G.x.front, bx = G.x.back, sx = G.x.spine;
      const sheen = (x, w) => `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(ch)}" fill="url(#${uid}sh)"/>`;
      if (mat === 6 || mat === 7) faces.forEach(([k, x, w]) => { over += sheen(x, w); });
      if (KD === 'mag') {
        if (fx != null) { const x = fx, y = top, w = cw, h = ch, c2 = pick(BRIGHT)[1], c3 = pick(BRIGHT)[1], sky = mix(c2, '#ffffff', 0.45);
          // the cover picture: an original simple scene (sky, sun or moon, three hill lines, a path), soft like a photo
          const hz = y + h * (0.52 + kr() * 0.12); defs += `<linearGradient id="${uid}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(c2, '#1a2a4a', 0.35)}"/><stop offset=".55" stop-color="${sky}"/><stop offset="1" stop-color="${mix(c3, '#fff', 0.7)}"/></linearGradient><filter id="${uid}ph" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation=".35" result="b"/><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="${sd + 21}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .22 0" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="g2"/><feBlend in="b" in2="g2" mode="overlay"/></filter><radialGradient id="${uid}sun"><stop offset=".55" stop-color="#fffbe8"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>`;
          let pic = `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="url(#${uid}sky)"/><circle cx="${r(x + w * (0.25 + kr() * 0.5))}" cy="${r(y + h * (0.3 + kr() * 0.1))}" r="${r(w * (0.12 + kr() * 0.07))}" fill="url(#${uid}sun)" opacity=".95"/>`;
          for (let i = 0; i < 3; i++) { const yy = hz + i * h * 0.09, a = kr() * 6; let d = `M${P(x, yy)}`; for (let j = 0; j <= 12; j++) d += `L${P(x + w * j / 12, yy - Math.sin(a + j * (0.5 + i * 0.2)) * h * 0.03 - kr() * h * 0.012)}`; pic += `<path d="${d}V${r(y + h)}H${r(x)}Z" fill="${mix(mix(c2, '#10202a', 0.3 + i * 0.25), mix(sky, '#fff', 0.2), 0.45 - i * 0.2)}"/>`; }
          pic += `<path d="M${P(x + w * 0.44, y + h)}C${P(x + w * 0.5, hz + h * 0.2)} ${P(x + w * 0.55, hz + h * 0.12)} ${P(x + w * 0.52, hz + h * 0.05)}L${P(x + w * 0.535, hz + h * 0.05)}C${P(x + w * 0.6, hz + h * 0.14)} ${P(x + w * 0.62, hz + h * 0.25)} ${P(x + w * 0.66, y + h)}Z" fill="${mix(sky, '#fff', 0.3)}" opacity=".5"/>`;
          const ms = magStyle, mh = h * (ms === 2 ? 0.1 : 0.13), tcol = ms === 3 ? c3 : '#ffffff';
          art2 += `<g filter="url(#${uid}ph)">${pic}</g>` + (ms === 4 ? `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h * 0.2)}" fill="${c3}"/>` : '');
          // the masthead: the user's title, or bold letter blocks that stand for one; cover lines as bars; issue badge; barcode
          const word = () => { const C = 'BDFGKLMNPRSTVZ', V = 'AEIOU'; let t = ''; for (let i = 0, n = 2 + Math.floor(kr() * 2); i < n; i++) t += C[Math.floor(kr() * C.length)] + V[Math.floor(kr() * V.length)]; return kr() < 0.4 ? t + C[Math.floor(kr() * C.length)] : t; };   // a made-up word (never a real title)
          const tt = (o.title || word()).replace(/[<&]/g, '');
          art2 += tt ? `<text x="${r(x + w * 0.06)}" y="${r(y + mh * 0.95)}" font-family="Impact,Haettenschweiler,'Arial Black',sans-serif" font-size="${r(mh * 1.05)}" textLength="${r(w * 0.88)}" lengthAdjust="spacingAndGlyphs" fill="${tcol}">${tt.toUpperCase()}</text>`
            : (() => { let g = '', xx = x + w * 0.06; const n = 4 + Math.floor(kr() * 4), lw = w * 0.88 / n; for (let i = 0; i < n; i++) { g += `<rect x="${r(xx + lw * 0.08)}" y="${r(y + mh * 0.18)}" width="${r(lw * 0.84)}" height="${r(mh * 0.78)}" rx="${r(lw * 0.08)}" fill="${tcol}"/>`; xx += lw; } return g; })();
          for (let i = 0; i < 5; i++) { const yy = y + h * (0.24 + i * 0.07), lw2 = w * (0.18 + kr() * 0.18); art2 += `<rect x="${r(x + w * 0.06)}" y="${r(yy)}" width="${r(lw2)}" height="${r(h * (i === 0 ? 0.022 : 0.012))}" fill="${i === 0 ? c3 : '#ffffff'}" opacity="${i === 0 ? 1 : 0.9}"/>`; }
          art2 += `<circle cx="${r(x + w * 0.82)}" cy="${r(y + h * 0.3)}" r="${r(w * 0.08)}" fill="${c3}"/><rect x="${r(x + w * 0.77)}" y="${r(y + h * 0.29)}" width="${r(w * 0.1)}" height="${r(h * 0.012)}" fill="#fff"/>`;
          let bc = `<rect x="${r(x + w * 0.06)}" y="${r(y + h * 0.86)}" width="${r(w * 0.16)}" height="${r(h * 0.09)}" fill="#fff"/>`; for (let i = 0; i < 28; i++) if (kr() > 0.35) bc += `<rect x="${r(x + w * 0.07 + i * w * 0.0048)}" y="${r(y + h * 0.865)}" width="${r(w * 0.0032)}" height="${r(h * 0.07)}" fill="#111"/>`; art2 += bc; }
        if (bx != null) art2 += `<rect x="${r(bx)}" y="${r(top)}" width="${r(cw)}" height="${r(ch)}" fill="${mix(lc, '#fff', 0.2)}"/><rect x="${r(bx + cw * 0.1)}" y="${r(top + ch * 0.1)}" width="${r(cw * 0.8)}" height="${r(ch * 0.8)}" fill="${mix(lc, '#000', 0.25)}" opacity=".5"/>`;
        if (sx != null && G.binding === 'perfect') { art2 += `<rect x="${r(sx)}" y="${r(top)}" width="${r(sw)}" height="${r(ch)}" fill="${mix(lc, '#000', 0.12)}"/>`; for (let i = 0; i < 3; i++) art2 += `<rect x="${r(sx + sw * 0.25)}" y="${r(top + ch * (0.08 + i * 0.3))}" width="${r(sw * 0.5)}" height="${r(ch * (i === 0 ? 0.2 : 0.12))}" fill="#fff" opacity="${i ? 0.75 : 1}"/>`; }
        if (sx != null && G.binding === 'saddle') bod += `<rect x="${r(sx)}" y="${r(top)}" width="${r(Math.max(0.4, sw))}" height="${r(ch)}" fill="#000" opacity=".25"/>`; }
      if (KD === 'binder') {
        if (fx != null) { const ix = fx + G.hinge + 3, iw = cw - G.hinge - 6;   // a clear overlay pocket over the cover: its edges catch the light
          bod += `<rect x="${r(ix)}" y="${r(top + 3)}" width="${r(iw)}" height="${r(ch - 6)}" fill="#fff" opacity=".06" stroke="#fff" stroke-opacity=".45" stroke-width=".5"/><path d="M${P(ix, top + 3)}H${r(ix + iw)}" stroke="#000" stroke-opacity=".25" stroke-width=".6"/>`;
          if (G.view !== 'wrap') bod += `<rect x="${r(fx + G.hinge - 0.8)}" y="${r(top)}" width="1.6" height="${r(ch)}" fill="#000" opacity=".25"/>`; }
        if (sx != null) { const lx = sx + sw * 0.14, lw = sw * 0.72, ly = top + ch * 0.12, lh = ch * 0.36;   // the label holder with its card, and the finger ring
          art2 += `<rect x="${r(lx)}" y="${r(ly)}" width="${r(lw)}" height="${r(lh)}" rx="1.5" fill="#fbfaf5"/>`;
          art2 += (o.title ? `<text transform="translate(${r(lx + lw / 2 + 2)} ${r(ly + lh / 2)}) rotate(-90)" font-family="Arial,sans-serif" font-size="${r(Math.min(7, lw * 0.3))}" text-anchor="middle" fill="#222">${String(o.title).replace(/[<&]/g, '')}</text>` : `<rect x="${r(lx + lw * 0.42)}" y="${r(ly + lh * 0.1)}" width="${r(lw * 0.16)}" height="${r(lh * 0.8)}" fill="#333" opacity=".7"/>`);
          over += `<rect x="${r(lx - 0.8)}" y="${r(ly - 0.8)}" width="${r(lw + 1.6)}" height="${r(lh + 1.6)}" rx="2" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/>`;
          const cy = top + ch * 0.82, rr = Math.min(sw * 0.3, 12); over += `<circle cx="${r(sx + sw / 2)}" cy="${r(cy)}" r="${r(rr + 2.2)}" fill="url(#${uid}cm)"/><circle cx="${r(sx + sw / 2)}" cy="${r(cy)}" r="${r(rr)}" fill="#151515"/><circle cx="${r(sx + sw / 2)}" cy="${r(cy)}" r="${r(rr)}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1"/>`; } }
      if ((KD === 'spiral') && fx != null) { const holes = Math.max(6, Math.round(ch / (G.binding === 'wire-o' ? 8.47 : G.binding === 'comb' ? 14.3 : 6.35))), step = ch / holes, edge = fx, met = G.binding === 'comb' ? (o.coil || '#2a2a2e') : null;
        for (let i = 0; i < holes; i++) { const cy = top + step * (i + 0.5);
          if (G.binding === 'comb') { art2 += `<rect x="${r(edge + 3.5)}" y="${r(cy - step * 0.2)}" width="3" height="${r(step * 0.4)}" rx=".8" fill="#141414" opacity=".85"/>`; over += `<path d="M${P(edge + 6.2, cy - step * 0.17)}C${P(edge - 2, cy - step * 0.25)} ${P(edge - 6, cy - step * 0.1)} ${P(edge - 6, cy)}C${P(edge - 6, cy + step * 0.1)} ${P(edge - 2, cy + step * 0.25)} ${P(edge + 6.2, cy + step * 0.17)}" fill="none" stroke="${met}" stroke-width="${r(step * 0.3)}" stroke-linecap="round"/>`; continue; }
          const pair = G.binding === 'wire-o' ? [-step * 0.18, step * 0.18] : [0];
          pair.forEach((dy) => { const yy = cy + dy, tilt = G.binding === 'coil' ? step * 0.35 : 0; art2 += `<circle cx="${r(edge + 4.5)}" cy="${r(yy)}" r="${r(Math.min(1.6, step * 0.22))}" fill="#151515" opacity=".9"/>`;
            over += `<path d="M${P(edge + 4.5, yy)}C${P(edge + 2, yy - step * 0.2 - tilt * 0.3)} ${P(edge - 5, yy - step * 0.15 - tilt)} ${P(edge - 5.5, yy - tilt * 0.6)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round" transform="translate(.5 .7)"/>`
              + `<path d="M${P(edge + 4.5, yy)}C${P(edge + 2, yy - step * 0.2 - tilt * 0.3)} ${P(edge - 5, yy - step * 0.15 - tilt)} ${P(edge - 5.5, yy - tilt * 0.6)}" fill="none" stroke="url(#${uid}cm)" stroke-width="${G.binding === 'wire-o' ? 0.9 : 1.2}" stroke-linecap="round"/>`; }); } }
      if (KD === 'spiral' && sx != null && G.view !== 'front') { const holes = Math.max(6, Math.round(ch / 6.35)), step = ch / holes;   // the coil seen from the spine side
        bod += `<rect x="${r(sx)}" y="${r(top)}" width="${r(sw)}" height="${r(ch)}" fill="#f3efe4"/>`; for (let i = 0; i < holes; i++) over += `<ellipse cx="${r(sx + sw / 2)}" cy="${r(top + step * (i + 0.5))}" rx="${r(sw * 0.46)}" ry="${r(step * 0.32)}" fill="none" stroke="url(#${uid}cm)" stroke-width="1.1" transform="rotate(-8 ${r(sx + sw / 2)} ${r(top + step * (i + 0.5))})"/>`; }
      if (KD === 'note') { if (G.view === 'wrap' && sx != null) bod += `<rect x="${r(sx - 1.2)}" y="${r(top)}" width="1.2" height="${r(ch)}" fill="#000" opacity=".1"/><rect x="${r(sx)}" y="${r(top)}" width=".6" height="${r(ch)}" fill="#fff" opacity=".35"/>`;
        else if (fx != null) bod += `<rect x="${r(fx)}" y="${r(top)}" width="2.2" height="${r(ch)}" fill="#000" opacity=".08"/>`; }
      if (o.deckle && fx != null) { const dr = rng(seed * 41 + 7); let d = `M${P(fx + cw - 0.2, top)}`; for (let yy = 0; yy <= ch; yy += 1.4) d += `L${P(fx + cw - 0.4 - dr() * 2.2, top + yy)}`; over += `<path d="${d}L${P(fx + cw + 1, top + ch)}L${P(fx + cw + 1, top)}Z" fill="${o.bg || '#e9e4da'}"/>`; }
      return { art: art2, body: bod, over }; }
    const MAGL = ['', 'photo cover', 'photo, slim masthead', 'photo, coloured masthead', 'photo with a colour band'];

    // —— layer 1 + 2: body and material
    const faces = [], body = [], ma = [];
    const cover = (x, w) => `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(ch)}" rx="${r(KD === 'binder' ? 3 : fine ? 1.2 : KD === 'spiral' ? 2 : 0.3)}"/>`;
    if (G.x.back != null) faces.push(['back', G.x.back, cw]); if (G.x.spine != null) faces.push(['spine', G.x.spine, sw]); if (G.x.front != null) faces.push(['front', G.x.front, cw]);
    const all = faces.map((f) => cover(f[1], f[2])).join(''), turnArea = G.turnIn ? `<rect x="0" y="0" width="${r(W)}" height="${r(H)}" fill="${mix(base, '#000', 0.18)}"/>` : '';
    ma.push(turnArea + `<g fill="${base}" filter="url(#${uid}mt)">${G.turnIn ? `<rect x="0" y="0" width="${r(W)}" height="${r(H)}"/>` : all}</g>` + (mat === 3 ? `<rect x="0" y="0" width="${r(W)}" height="${r(H)}" fill="url(#${uid}wv)"/>` : ''));
    let bands = '';
    faces.forEach(([k, x, w]) => { if (k === 'spine') { body.push(`<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(ch)}" fill="url(#${uid}sp)"/>`); }
      else { body.push(`<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(ch)}" fill="url(#${uid}rb)"/>`);
        if (G.view === 'wrap' && G.hinge) { const hx0 = k === 'back' ? x + w - G.hinge : x + G.hinge; body.push(`<rect x="${r(hx0 - 0.9)}" y="${r(top)}" width="1.8" height="${r(ch)}" fill="#000" opacity=".22"/><rect x="${r(hx0 + 0.9)}" y="${r(top)}" width=".5" height="${r(ch)}" fill="#fff" opacity=".12"/>`); } } });
    if (wear > 0.05) { const wr = rng(seed * 17 + 4); let sc = ''; for (let i = 0; i < Math.round(wear * 26); i++) { const f = faces[Math.floor(wr() * faces.length)], x = f[1] + f[2] * wr(), y = top + ch * wr(); sc += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(1 + wr() * 6)}" ry="${r(0.3 + wr() * 1.4)}" transform="rotate(${r(wr() * 180)} ${r(x)} ${r(y)})" fill="${wr() < 0.65 ? '#f1dfc0' : '#120a05'}" opacity="${r(0.05 + wr() * 0.12 * wear)}"/>`; }
      faces.forEach(([k, x, w]) => { if (k !== 'spine') [[x, top], [x + w, top], [x, top + ch], [x + w, top + ch]].forEach(([a, b]) => { sc += `<circle cx="${r(a)}" cy="${r(b)}" r="${r(2 + wear * 5)}" fill="#e9d6b4" opacity="${r(0.12 * wear)}"/>`; }); });
      body.push(sc); }
    // —— layer 3 + 4: art and gilding
    let gilt = '';
    faces.forEach(([k]) => { const box = G.inner[k]; if (!box) return; if (k === 'spine') { if (!fine) return; const sa = spineArt(box); bands += sa.bands; gilt += sa.art; } else if (KD !== 'mag' || art !== 1) gilt += KD === 'mag' ? '' : face(box, k === 'back'); });
    if (PU.length) { const vb = PC.vb || [0, 0, 200, 200], ink = o.pieceMode !== 'shape';
      defs += `<symbol id="${uid}pc" viewBox="${vb.join(' ')}" overflow="visible">${String(PC.css ? `<style>${PC.css}</style>` : '')}${PC.body}</symbol>`
        + `<filter id="${uid}pk" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${ink ? '-0.3 -0.59 -0.11 0 1  -0.3 -0.59 -0.11 0 1  -0.3 -0.59 -0.11 0 1  0 0 0 1 0' : '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0'}"/>${ink ? '<feComponentTransfer><feFuncR type="linear" slope="1.6" intercept="-0.25"/><feFuncG type="linear" slope="1.6" intercept="-0.25"/><feFuncB type="linear" slope="1.6" intercept="-0.25"/></feComponentTransfer>' : ''}</filter>`
        + `<mask id="${uid}pm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g filter="url(#${uid}pk)">${PU.join('')}</g></mask>`;
      gilt += `<rect width="${W}" height="${H}" fill="${gfill}" mask="url(#${uid}pm)"/>`; }
    const kp = kindParts(); body.push(kp.body);
    const giltBlind = gild === 4 ? `<g filter="url(#${uid}em)" opacity=".9">${gilt.replace(new RegExp(`url\\(#${uid}gd\\)`, 'g'), mix(base, '#000', 0.35))}</g>` : '';
    const goldOnly = printed ? '' : gild === 4 ? faces.filter((f) => f[0] === 'spine' && fine).map(() => spineArt(G.inner.spine).art).join('') : gilt;
    const tint = o.tint ? `<rect width="${W}" height="${H}" fill="${o.tintc || '#7a3010'}" opacity="${r(Math.min(100, o.tint) / 100 * 0.5)}" style="mix-blend-mode:color"/>` : '';
    const marks = o.marks && G.view === 'wrap' ? (() => { const m = G.top, L = Math.max(4, m - 2); let d = ''; [m, W - m].forEach((x) => { d += `M${P(x, 0)}V${r(L)}M${P(x, H)}V${r(H - L)}`; }); [m, H - m].forEach((y) => { d += `M${P(0, y)}H${r(L)}M${P(W, y)}H${r(W - L)}`; }); [G.x.spine, G.x.spine + sw].forEach((x) => { d += `M${P(x, 0)}V${r(L * 0.6)}M${P(x, H)}V${r(H - L * 0.6)}`; }); return `<path d="${d}" stroke="#000" stroke-width=".2"/>`; })() : '';
    const inner = `<g id="${uid}-material" data-layer="material">${ma.join('')}</g><g id="${uid}-body" data-layer="body">${body.join('')}${bands}</g>`
      + `<g id="${uid}-art" data-layer="art">${kp.art}${printed ? gilt : ''}${giltBlind}</g><g id="${uid}-gilding" data-layer="gilding" filter="url(#${uid}em)" mask="url(#${uid}gm)">${goldOnly}</g>`
      + `<g id="${uid}-hardware" data-layer="hardware">${kp.over}</g><g id="${uid}-colour" data-layer="colour">${tint}</g><g id="${uid}-marks" data-layer="marks">${marks}</g>`;
    const meta = `<metadata>${JSON.stringify({ engine: 'abd-bookskin', v: 3, seed, o: Object.assign({}, o, { piece: PC ? { fam: PC.fam || '', vb: PC.vb } : undefined }), geom: G }).replace(/[<&]/g, '')}</metadata>`;
    const bodyOut = `<defs>${defs}</defs>${meta}${inner}`;
    return { body: bodyOut, geom: G, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">${bodyOut}</svg>`, mat: MATS[mat], art: KD === 'mag' ? MAGL[magStyle] : ARTS[art], gild: GILDS[gild], colour: lc, kind: KINDS[KD].l }; }

  window.ABD_bookskin = { geom, render, PAPER, SIZES, LEATHER, BRIGHT, MATS, ARTS, GILDS, KINDS };
})();

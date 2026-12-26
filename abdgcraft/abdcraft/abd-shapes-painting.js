/* ABDCraft shape plugin: FAMOUS PAINTINGS. 100 cleaned tracings of famous paintings (paintings/index.js lists them; each
   painting's colour regions are in paintings/<key>.js and load the first time it is used, by a script tag, so file:// works too).
   One set of regions gives every style: the colour painting, a thin-line colouring page (the regions drawn white with a fine
   outline in their stacking order, so only the true edges show), colour with thin lines, a soft wash, coloured outlines,
   duotone, and fewer colours. Line weight, line colour, hue, colourfulness, lightness and how it fits the frame all change.
   Line weight 0 (the middle) is the thin line; the shared Background setting puts it on a tile. */
(function () {
  'use strict';
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const { r2 } = ABD_geo.lib;
  const LIST = window.ABD_PAINT_LIST || [], N = Math.max(1, LIST.length);
  const DATA = (window.ABD_PAINT = window.ABD_PAINT || {});
  const BASE = (() => { const s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  const waiting = {};
  // load one painting's data (a script tag: works on http, https and file://); when it arrives, tell the app to draw again
  function load(key) { if (DATA[key]) return Promise.resolve(DATA[key]); if (waiting[key]) return waiting[key];
    return (waiting[key] = new Promise((ok) => { const s = document.createElement('script'); s.src = BASE + 'paintings/' + key + '.js';
      s.onload = () => { ok(DATA[key]); dispatchEvent(new CustomEvent('abd-data-loaded', { detail: { key } })); };
      s.onerror = () => { ok(null); console.warn('ABD paintings: missing paintings/' + key + '.js (copy the paintings folder next to abd-shapes-painting.js)'); }; document.head.append(s); })); }
  const STYLES = [null, 'as painted (soft brushwork, canvas)', 'thin lines (colouring page)', 'colour with thin lines', 'soft wash with lines', 'coloured outlines', 'duotone with lines', 'fewer colours (poster)'];
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mixC = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
  function hsl(c) { let [r, g, b] = hx(c).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
  function fromHsl(h, s, l) { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return toHex([f(0) * 255, f(8) * 255, f(4) * 255]); }
  // the painting's colours after the Hue, Colourful, Lighter and Fewer colours settings
  function recolour(c, g) { let [h, s, l] = hsl(c); h = (h + g.hue / 360 + 1) % 1; s = Math.max(0, Math.min(1, s * (1 + g.sat / 100))); l = Math.max(0, Math.min(1, l + g.light / 250));
    if (g.levels) { const q = g.levels; l = Math.round(l * q) / q; s = Math.round(s * q) / q; h = Math.round(h * q * 2) / (q * 2); } return fromHsl(h, s, l); }
  const lum = (c) => { const [r, g, b] = hx(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

  ABD_geo.addShape('painting', { l: 'Famous paintings', grp: 'Paintings', noLight: () => true, mainPart: 'paint',
    tip: '100 famous paintings as clean vector art: as painted (soft brushwork and canvas, in a frame if you like), a thin-line colouring page, colour with lines, a soft wash, coloured outlines, duotone or a poster in fewer colours; change the lines, colours and fit',
    pal: { paint: '#8a6a4a', lines: '#1a1a1a' },
    s: [['kind', 'Painting', 0, 0, N, '0 = by the seed; ' + LIST.map(([, t], i) => `${i + 1} ${t}`).join(', '), 1],
      ['style', 'Style', 1, 1, STYLES.length - 1, STYLES.slice(1).map((n, i) => `${i + 1} ${n}`).join(', '), 1],
      ['lw', 'Line weight', -80, 0, 80, 'Line thickness: 0 (the middle) = the thin line, − finer, + bolder'],
      ['hue', 'Hue', -180, 0, 180, 'Turn every colour round the colour wheel (0 = as painted)'], ['sat', 'Colourful', -100, 0, 100, '0 = as painted, − greyer, + more colourful'],
      ['light', 'Lighter', -100, 0, 100, '0 = as painted, − darker, + lighter'], ['levels', 'Fewer colours', 0, 0, 8, '0 = every colour; 2–8 = a poster in fewer steps (the Fewer colours style uses 4 when this is 0)', 1],
      ['fit', 'Fit', 1, 1, 2, '1 the whole painting inside the frame, 2 fill the square (the edges are cut)', 1],
      ['brush', 'Brushwork', -100, 0, 100, 'As painted: 0 (the middle) = soft blended edges, a little brush movement and canvas grain; − flatter (−100 = flat colour areas), + more brushy'],
      ['hint', 'Line hint', -100, 0, 100, 'A hint round the painted shapes to bring them out, without changing them: 0 none, + a dark hint line, − a light (glowing) one'],
      ['depth', 'Stroke depth', -100, 0, 100, 'Every brush stroke given a little depth from its light and dark (like thick paint with a soft shadow): 0 none, + raised, − pressed in'],
      ['puzzle', 'Puzzle', -100, 0, 100, 'Jigsaw cuts over the painting: 0 none, further from 0 = more pieces; + cut lines, − pieces pulled a little apart'],
      ['hang', 'Frame', 0, 0, 5, '0 none; 1 thin black frame; 2 gilded gold; 3 dark wood; 4 white mat with a thin frame; 5 ornate gold with a mat', 1]],
    base(o, x) { const kind = Math.max(1, Math.min(N, o.kind ? Math.round(o.kind) : 1 + Math.floor(x.rs() * N))), [key, title] = LIST[kind - 1] || ['', 'Paintings missing'];
      x.note('painting', title, o.kind ? 'slider' : 'by the seed'); x.note('style', STYLES[Math.round(o.style)] || '', 'slider');
      const P = DATA[key]; if (!P && key) load(key);
      return { key, title, P, style: Math.round(o.style), lw: Math.pow(2, o.lw / 40), hue: o.hue, sat: o.sat, light: o.light, levels: Math.round(o.levels) || (Math.round(o.style) === 7 ? 4 : 0), fit: Math.round(o.fit), brush: (o.brush + 100) / 100, hang: Math.round(o.hang || 0), hint: o.hint || 0, depth: o.depth || 0, puzzle: o.puzzle || 0, seed: o.seed || 0 }; },
    parts: [
      { id: 'paint', l: 'Painting', tip: 'The painting: its colour regions (or the white page of a colouring page)', draw: (x, c) => { const g = x.geo; if (!g.P) return placeholder(x, g); return frame(x, g, regions(x, g, c, false)); } },
      { id: 'lines', l: 'Lines', tip: 'The thin outlines between the regions (their colour is this layer’s colour)', draw: (x, c) => { const g = x.geo; if (!g.P || ((g.style === 1 || g.style === 7) && x.mode === 'colour')) return '';  /* in one ink or black and white every style is the line page */ return frame(x, g, regions(x, g, c, true)); } },
      { id: 'puzzle', l: 'Puzzle cuts', tip: 'The jigsaw cut lines (Puzzle setting); their colour is this layer’s colour', draw: (x, c) => { const g = x.geo; return g.P && Math.abs(g.puzzle) >= 1 ? frame(x, g, puzzle(x, g, c)) : ''; } },
      { id: 'hang', l: 'Frame', tip: 'The picture frame round the painting (Frame setting): its colour tints the frame', draw: (x, c) => { const g = x.geo; return g.P && g.hang ? hangFrame(x, g, c) : ''; } },
    ] });

  // the regions in stacking order: colour fills, or (lines) white fills with a fine outline so only the true edges stay
  function regions(x, g, lineCol, lines) { const P = g.P, k = Math.max(P.w, P.h) / 1100, mode = x.mode;
    const ink = mode === 'one' ? '#1d2330' : mode === 'bw' ? '#111111' : (x.userCol('lines') ? lineCol : '#1a1a1a');
    const st = g.style, colourOK = mode === 'colour' && !(st === 2);
    const LK = mode === 'colour' && st === 1 ? lookFx(x, g) : { paper: 0 };
    const fills = P.pal.map((c) => { let c2 = recolour(c, g); if (LK.paper) c2 = mixC(c2, '#f6efe2', LK.paper); if (st === 4) return mixC(c2, '#ffffff', 0.62); if (st === 6) return mixC(ink === '#1a1a1a' ? '#3a2a1a' : ink, '#ffffff', lum(c2)); return c2; });
    if (!lines) { if (!colourOK || st === 5) return `<rect x="0" y="0" width="${P.w}" height="${P.h}" fill="#ffffff"/>`;
      const flat = `<rect x="0" y="0" width="${P.w}" height="${P.h}" fill="${fills[P.r[0] ? P.r[0][0] : 0]}"/>` + P.r.map(([i, d]) => `<path d="${d}" fill="${fills[i]}"/>`).join('');
      const L = lookFx(x, g); let out = st === 1 && g.brush > 0.02 ? painterly(x, g, flat) : flat;
      if (L.depth) out = relief(x, g, out, L.depth);
      if (L.edge) out += edgeHint(x, g, L.edge, L.sepia);
      return out; }
    const sw = r2(1.1 * k * g.lw);
    if (st === 5 && mode === 'colour') return `<g stroke-width="${sw}" stroke-linejoin="round">` + P.r.map(([i, d]) => `<path d="${d}" fill="#ffffff" stroke="${mixC(fills[i], '#000000', 0.25)}"/>`).join('') + '</g>';
    // the colouring page: white regions with a fine outline in stacking order (upper regions hide the edges under them);
    // over colour it is multiplied, so the white leaves the colours as they are and only the lines show
    const page = `<g fill="#ffffff" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round">` + P.r.map(([, d]) => `<path d="${d}"/>`).join('') + '</g>';
    return (st === 3 || st === 4 || st === 6) && mode === 'colour' ? `<g style="mix-blend-mode:multiply" opacity="${st === 3 ? 0.9 : 0.75}">${page}</g>` : page; }
  // AS PAINTED: the colour areas blended softly into each other, moved a little like brush strokes, with canvas grain over them
  // (all done by an SVG filter at draw time, so the shapes stay clean vectors underneath and the Brushwork slider turns it up or down)
  function painterly(x, g, flat) { const P = g.P, k = Math.max(P.w, P.h) / 1100, t = g.brush, id = x.uid + 'pt', cl = x.uid + 'pk';
    const disp = r2(3.2 * k * t), blur = r2(0.9 * k * t + 0.3 * k), grain = Math.min(0.5, 0.13 * t), bf = (0.035 / k).toFixed(4), cf = (0.9 / k).toFixed(3);
    return `<defs><clipPath id="${cl}"><rect x="0" y="0" width="${P.w}" height="${P.h}"/></clipPath><filter id="${id}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${bf} ${(bf * 2.6).toFixed(4)}" numOctaves="3" seed="7" result="n"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="n" scale="${disp}" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
      `<feGaussianBlur in="d" stdDeviation="${blur}" result="b"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="${cf}" numOctaves="2" seed="3" result="c"/><feColorMatrix in="c" type="saturate" values="0" result="cg"/>` +
      `<feComponentTransfer in="cg" result="cv"><feFuncA type="linear" slope="0" intercept="${grain.toFixed(3)}"/></feComponentTransfer>` +
      `<feBlend in="cv" in2="b" mode="overlay" result="o"/><feComposite in="o" in2="SourceGraphic" operator="in"/></filter></defs>` +
      `<g clip-path="url(#${cl})"><g filter="url(#${id})">${flat}</g></g>`; }
  // the Look menu on a painting (it has no lighting of its own): Flat = as painted; Inked = a dark line hint; Shaded and Realistic = stroke depth;
  // Photo = a little depth and a soft light hint; Drawing = paper-light colour with sepia lines. The Line hint and Stroke depth settings add to these.
  function lookFx(x, g) { const lk = x.look || 'flat', add = { flat: [0, 0, 0, 0], inked: [45, 0, 0, 0], shaded: [0, 40, 0, 0], realistic: [15, 30, 0, 0], photo: [-20, 25, 0, 0], drawing: [55, 0, 0.42, 1] }[lk] || [0, 0, 0, 0];
    const cl = (v) => Math.max(-100, Math.min(100, v)); return { edge: cl(g.hint + add[0]), depth: cl(g.depth + add[1]), paper: add[2], sepia: add[3] }; }
  // LINE HINT: the true edges between the painted areas (each upper area hides the edges under it), multiplied over the colour so only a fine
  // dark line shows (+), or screened so a fine light line shows (−); the painting itself is not changed
  function edgeHint(x, g, e, sepia) { const P = g.P, k = Math.max(P.w, P.h) / 1100, a = Math.min(0.9, Math.abs(e) / 100 * 0.85), dark = e > 0, sw = r2(0.9 * k * g.lw * (0.7 + Math.abs(e) / 160));
    const col = dark ? (sepia ? '#5a3a1e' : '#1a1410') : '#fffbe8', bg = dark ? '#ffffff' : '#000000';
    return `<g style="mix-blend-mode:${dark ? 'multiply' : 'screen'}" opacity="${a.toFixed(2)}"><g fill="${bg}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round">` + P.r.map(([, d]) => `<path d="${d}"/>`).join('') + '</g></g>'; }
  // STROKE DEPTH: the painting's light and dark used as the height of the paint, lit from the top left, so every stroke gets a soft raised edge
  // and a little shadow (− = pressed in); mixed with the painting so the colours stay as painted
  function relief(x, g, body, d) { const P = g.P, k = Math.max(P.w, P.h) / 1100, id = x.uid + 'rl' + Math.round(d), a = Math.min(1, Math.abs(d) / 100);
    const s = r2(1.1 * k), ss = (9 * a + 1.5).toFixed(2), az = d > 0 ? 225 : 45, flat = Math.sin(48 * Math.PI / 180);
    return `<defs><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="h"/>` +
      `<feGaussianBlur in="h" stdDeviation="${s}" result="hb"/><feDiffuseLighting in="hb" surfaceScale="${ss}" diffuseConstant="1" lighting-color="#ffffff" result="li"><feDistantLight azimuth="${az}" elevation="48"/></feDiffuseLighting>` +
      `<feComposite in="SourceGraphic" in2="li" operator="arithmetic" k1="${(a / flat).toFixed(3)}" k2="${(1 - a).toFixed(3)}" k3="0" k4="0"/></filter></defs><g filter="url(#${id})">${body}</g>`; }
  // PUZZLE: jigsaw cuts across the painting (classic tabs, the same every time for the same seed); − pulls the pieces a little apart
  function puzzle(x, g, c) { const P = g.P, k = Math.max(P.w, P.h) / 1100, n = 2 + Math.round(Math.abs(g.puzzle) / 100 * 14), cols = P.w >= P.h ? n : Math.max(2, Math.round(n * P.w / P.h)), rows = P.w >= P.h ? Math.max(2, Math.round(n * P.h / P.w)) : n;
    const cw = P.w / cols, rh = P.h / rows, hs = (i, j) => { const v = Math.sin((i * 127.1 + j * 311.7 + g.seed * 7.3) * 12.9898) * 43758.5453; return v - Math.floor(v); };
    // one edge from (x0,y0) along (ux,uy) of length len, its tab out to one side (sgn) at the normal (nx,ny)
    const edge = (x0, y0, ux, uy, len, sgn, j) => { const nx = -uy * sgn, ny = ux * sgn, t = 0.36 + (hs(j, 5) - 0.5) * 0.08, w = 0.14, hgt = 0.22 + hs(j, 9) * 0.05;
      const P2 = (a, b) => `${r2(x0 + ux * len * a + nx * len * b)} ${r2(y0 + uy * len * a + ny * len * b)}`;
      return `M${P2(0, 0)}L${P2(t, 0)}C${P2(t + 0.04, 0)} ${P2(t + 0.06, hgt * 0.4)} ${P2(t - 0.01, hgt * 0.6)}C${P2(t - 0.05, hgt * 1.05)} ${P2(t + w + 0.13, hgt * 1.15)} ${P2(t + w + 0.09, hgt * 0.6)}C${P2(t + w + 0.02, hgt * 0.4)} ${P2(t + w + 0.06, 0)} ${P2(t + w + 0.1, 0)}L${P2(1, 0)}`; };
    let d = ''; for (let r = 1; r < rows; r++) for (let i = 0; i < cols; i++) d += edge(i * cw, r * rh, 1, 0, cw, hs(i, r) < 0.5 ? 1 : -1, r * 31 + i);
    for (let i = 1; i < cols; i++) for (let r = 0; r < rows; r++) d += edge(i * cw, r * rh, 0, 1, rh, hs(r + 50, i) < 0.5 ? 1 : -1, i * 37 + r + 900);
    const ink = x.mode === 'colour' ? (x.userCol('puzzle') ? c : '#2a2016') : x.mode === 'one' ? '#1d2330' : '#111111', sw = r2(1.1 * k * g.lw);
    const gap = g.puzzle < 0 ? `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${r2(4.5 * k)}" stroke-linecap="round"/>` : '';
    return gap + `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="${sw}" transform="translate(${r2(0.9 * k)} ${r2(0.9 * k)})"/><path d="${d}" fill="none" stroke="${ink}" stroke-opacity="0.75" stroke-width="${sw}" stroke-linecap="round"/>`; }
  // the picture frame: drawn round the painting's own edge (in the 200 frame), in its real proportions
  function hangFrame(x, g, c) { const b = box(g), m = HANG_W[g.hang], mode = x.mode, uid = x.uid + 'hf', X0 = b.x - m, Y0 = b.y - m, W = b.w + 2 * m, H = b.h + 2 * m;
    const ring = (o, i) => `M${r2(X0 + o)} ${r2(Y0 + o)}h${r2(W - 2 * o)}v${r2(H - 2 * o)}h${r2(-(W - 2 * o))}Z M${r2(X0 + i)} ${r2(Y0 + i)}v${r2(H - 2 * i)}h${r2(W - 2 * i)}v${r2(-(H - 2 * i))}Z`;
    if (mode !== 'colour') { const ink = mode === 'one' ? '#1d2330' : '#111111'; return `<g fill="none" stroke="${ink}" stroke-width="0.8"><rect x="${r2(X0)}" y="${r2(Y0)}" width="${r2(W)}" height="${r2(H)}"/><rect x="${r2(b.x)}" y="${r2(b.y)}" width="${r2(b.w)}" height="${r2(b.h)}"/>${g.hang >= 4 ? `<rect x="${r2(X0 + 3)}" y="${r2(Y0 + 3)}" width="${r2(W - 6)}" height="${r2(H - 6)}"/>` : ''}</g>`; }
    const own = x.userCol('hang'), tint = (base) => own ? mixC(base, c, 0.55) : base;
    const grad = (id, cols) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${cols.map((q, i) => `<stop offset="${(i / (cols.length - 1)).toFixed(2)}" stop-color="${tint(q)}"/>`).join('')}</linearGradient>`;
    const gold = ['#6b4a12', '#e9c76a', '#fff1b8', '#b58a2c', '#7a5516', '#e2bd5a'], wood = ['#3b2414', '#6e4424', '#8a5a32', '#4a2c18'];
    if (g.hang === 1) return `<path d="${ring(0, m)}" fill="${tint('#1b1b1f')}" fill-rule="evenodd"/>`;
    if (g.hang === 2 || g.hang === 3) { const cols = g.hang === 2 ? gold : wood;
      return `<defs>${grad(uid, cols)}</defs><path d="${ring(0, m)}" fill="url(#${uid})" fill-rule="evenodd"/><path d="${ring(m * 0.35, m * 0.42)}" fill="${g.hang === 2 ? '#fff3c4' : '#a0703f'}" fill-opacity="0.55" fill-rule="evenodd"/><path d="${ring(m - 1, m)}" fill="#000" fill-opacity="0.35" fill-rule="evenodd"/>`; }
    const fw = g.hang === 4 ? 3 : 7, mat = `<path d="${ring(fw, m)}" fill="${tint('#f7f4ec')}" fill-rule="evenodd"/><path d="${ring(m - 1.2, m)}" fill="#000" fill-opacity="0.12" fill-rule="evenodd"/>`;
    if (g.hang === 4) return mat + `<path d="${ring(0, fw)}" fill="${tint('#222226')}" fill-rule="evenodd"/>`;
    return `<defs>${grad(uid, gold)}</defs>` + mat + `<path d="${ring(0, fw)}" fill="url(#${uid})" fill-rule="evenodd"/><path d="${ring(fw * 0.4, fw * 0.55)}" fill="#fff3c4" fill-opacity="0.6" fill-rule="evenodd"/>` +
      [[X0, Y0], [X0 + W, Y0], [X0, Y0 + H], [X0 + W, Y0 + H]].map(([cx, cy]) => `<circle cx="${r2(cx + (cx > 100 ? -fw / 2 : fw / 2))}" cy="${r2(cy + (cy > 100 ? -fw / 2 : fw / 2))}" r="${r2(fw * 0.75)}" fill="url(#${uid})" stroke="#7a5516" stroke-width="0.4"/>`).join(''); }
  const HANG_W = [0, 3, 10, 9, 16, 20];
  // where the painting sits in the 200 frame (room is left for the picture frame when there is one)
  function box(g) { const P = g.P, m = HANG_W[g.hang] || 0, room = 192 - 2 * m, s = g.fit === 2 ? (200 - 2 * m) / Math.min(P.w, P.h) : room / Math.max(P.w, P.h);
    const w = g.fit === 2 ? Math.min(P.w * s, 200 - 2 * m) : P.w * s, h = g.fit === 2 ? Math.min(P.h * s, 200 - 2 * m) : P.h * s; return { s, x: 100 - w / 2, y: 100 - h / 2, w, h }; }
  // put the painting in the 200 × 200 frame: whole (inside, centred) or filling the square (cut to it)
  function frame(x, g, body) { const P = g.P, b = box(g), tx = 100 - P.w * b.s / 2, ty = 100 - P.h * b.s / 2;
    const t = `<g transform="translate(${r2(tx)} ${r2(ty)}) scale(${b.s.toFixed(5)})">${body}</g>`;
    if (g.fit !== 2) return t; const id = x.uid + 'pc' + (body.length % 997); return `<defs><clipPath id="${id}"><rect x="${r2(b.x)}" y="${r2(b.y)}" width="${r2(b.w)}" height="${r2(b.h)}"/></clipPath></defs><g clip-path="url(#${id})">${t}</g>`; }
  function placeholder(x, g) { return `<rect x="20" y="30" width="160" height="140" rx="6" fill="#f3f4f8" stroke="#c9cfdb" stroke-dasharray="4 3"/><text x="100" y="96" font-family="system-ui,sans-serif" font-size="10" text-anchor="middle" fill="#6b7280">${(g.title || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 34)}</text><text x="100" y="112" font-family="system-ui,sans-serif" font-size="9" text-anchor="middle" fill="#9ca3af">${g.key ? 'loading…' : 'paintings missing'}</text>`; }

  window.ABD_paintings = { LIST, load, STYLES, data: DATA, KEEP: ['style', 'lw', 'hue', 'sat', 'light', 'levels', 'fit', 'brush', 'hang', 'hint', 'depth', 'puzzle'],
    // load the painting a recipe will draw (the generator waits for it before drawing)
    ensureFor: (fam, v, seed) => { const S = ABD_geo.settingsOf('deco', fam) || [], q = S.find((r) => r[0] === 'kind'); if (!q) return Promise.resolve();
      try { const a = ABD_geo.make({ kind: 'deco', fam, v: v || {}, seed: seed || 0, look: 'flat', mode: 'colour', trace: [] }); } catch (e) { /* the make above asks for the data */ }
      return Promise.all(Object.values(waiting)); } };
})();

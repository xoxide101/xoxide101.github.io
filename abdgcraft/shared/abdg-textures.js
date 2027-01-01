/* ABDGCraft Textures: a texture made of the four layers (docs/four-layers.md), every one a seamless SVG tile.
     Ground (g) the base colour        Form (f)  greys = height: grain, weave, bricks, scales… (lit as relief)
     Ink (i)    fine marks on top       Light (l) greys = gloss: white = shiny (masks the highlights)
   The same recipe gives the flat picture (SVG master, four real layers), the 3 × 3 tiled check, and the material maps
   for 3D: albedo (Ground + Ink), height (Form), gloss (Light): the page turns height into a normal map.
   ABDG_textures = { kinds, presets, render(rec, { mode, tiles, layered }), random(seed), clone(rec) }
     mode: 'flat' (everything, lit) · 'albedo' · 'height' · 'gloss'      tiles: 1 (one tile) or 3 (3 × 3)
   A recipe: { name, seed, relief, shine, metal, light: { az, el }, g: {on, kind, c1, c2, …}, f: {…}, i: {…}, l: {…} }
   Number settings are stored as zero-centred adjustments (−100…100, 0 = the kind's own default): see val(). */
(() => {
  const S = 256;
  const rnd = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f2 = (n) => Math.round(n * 100) / 100;
  const hex2 = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')) || [0, '808080']; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255); };
  const grey = (v) => { const h = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0'); return '#' + h + h + h; };
  // every number setting: −100…100 around the kind's default, doubling every 50 (so 0 = normal, −50 = half, +50 = double)
  const val = (L, k, def, lo, hi, int) => { const a = Number(L[k] || 0), v = def * Math.pow(2, a / 50); const c = Math.max(lo, Math.min(hi, v)); return int ? Math.round(c) : c; };
  // shapes that cross an edge are drawn again on the far side, so the tile repeats with no seam
  const wrap = (x, y, r, fn) => { let o = ''; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx + r > 0 && x + dx - r < S && y + dy + r > 0 && y + dy - r < S) o += fn(x + dx, y + dy); return o; };
  // noise as a filter: seamless (stitchTiles) over exactly one tile; grey out, contrast, then a colour ramp or a table
  function noise(id, { type = 'fractalNoise', fx = 0.02, fy, oct = 4, seed = 1, contrast = 2.2, table, ramp, alphaInk }) {
    let f = `<filter id="${id}" x="0" y="0" width="${S}" height="${S}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`
      + `<feTurbulence type="${type}" baseFrequency="${f2(fx * 1000) / 1000} ${f2((fy ?? fx) * 1000) / 1000}" numOctaves="${oct}" seed="${seed % 9973}" stitchTiles="stitch"/>`
      + `<feColorMatrix type="matrix" values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1"/>`
      + `<feComponentTransfer><feFuncR type="linear" slope="${contrast}" intercept="${f2(0.5 - 0.5 * contrast)}"/><feFuncG type="linear" slope="${contrast}" intercept="${f2(0.5 - 0.5 * contrast)}"/><feFuncB type="linear" slope="${contrast}" intercept="${f2(0.5 - 0.5 * contrast)}"/></feComponentTransfer>`;
    if (table) f += `<feComponentTransfer><feFuncR type="table" tableValues="${table}"/><feFuncG type="table" tableValues="${table}"/><feFuncB type="table" tableValues="${table}"/></feComponentTransfer>`;
    if (ramp) { const C = ramp.map(hex2); f += `<feComponentTransfer>${['R', 'G', 'B'].map((ch, i) => `<feFunc${ch} type="table" tableValues="${C.map((c) => f2(c[i])).join(' ')}"/>`).join('')}</feComponentTransfer>`; }
    if (alphaInk) { const c = hex2(alphaInk); f += `<feColorMatrix type="matrix" values="0 0 0 0 ${f2(c[0])} 0 0 0 0 ${f2(c[1])} 0 0 0 0 ${f2(c[2])} 1 0 0 0 0"/>`; }
    return f + '</filter>';
  }
  const rect = (fill, extra = '') => `<rect x="0" y="0" width="${S}" height="${S}" fill="${fill}"${extra}/>`;
  // decorative tile patterns (seamless: n tiles across the square; patterns that offset every other row use an even n)
  const TILE_PATS = ['square', 'subway', 'diamond', 'quatrefoil', 'moroccan star', 'fish scale', 'chevron', 'ogee lantern', 'penny round'];
  function tilePath(pat, n0) { const even = /subway|fish/.test(pat), n = even ? Math.max(2, n0 + (n0 % 2)) : Math.max(1, n0), u = S / n; let d = '';
    for (let r = -1; r <= n; r++) for (let c = -1; c <= n; c++) { const x = c * u, y = r * u, cx = x + u / 2, cy = y + u / 2;
      if (pat === 'square') d += `M${f2(x)} ${f2(y)}H${f2(x + u)}M${f2(x)} ${f2(y)}V${f2(y + u)}`;
      else if (pat === 'subway') { const h = u / 2; for (const k of [0, 1]) { const yy = y + k * h, o = k ? u / 2 : 0; d += `M${f2(x)} ${f2(yy)}H${f2(x + u)}M${f2(x + o)} ${f2(yy)}V${f2(yy + h)}`; } }
      else if (pat === 'diamond') d += `M${f2(cx)} ${f2(y)}L${f2(x + u)} ${f2(cy)}L${f2(cx)} ${f2(y + u)}L${f2(x)} ${f2(cy)}Z`;
      else if (pat === 'quatrefoil') { const q = u / 4; d += `M${f2(cx + q)} ${f2(cy - q)}A${f2(q)} ${f2(q)} 0 0 1 ${f2(cx + q)} ${f2(cy + q)}A${f2(q)} ${f2(q)} 0 0 1 ${f2(cx - q)} ${f2(cy + q)}A${f2(q)} ${f2(q)} 0 0 1 ${f2(cx - q)} ${f2(cy - q)}A${f2(q)} ${f2(q)} 0 0 1 ${f2(cx + q)} ${f2(cy - q)}Z`; }
      else if (pat === 'moroccan star') { const ro = u * 0.5, ri = ro * 0.64; d += Array.from({ length: 16 }, (_, k) => { const a = k * Math.PI / 8, q = k % 2 ? ri : ro; return (k ? 'L' : 'M') + f2(cx + Math.cos(a) * q) + ' ' + f2(cy + Math.sin(a) * q); }).join('') + 'Z'; }
      else if (pat === 'fish scale') { const o = (r % 2 + 2) % 2 ? u / 2 : 0; d += `M${f2(x + o)} ${f2(y + u)}A${f2(u / 2)} ${f2(u / 2)} 0 0 1 ${f2(x + o + u)} ${f2(y + u)}M${f2(x + o + u / 2)} ${f2(y + u)}A${f2(u * 0.3)} ${f2(u * 0.3)} 0 0 1 ${f2(x + o + u / 2)} ${f2(y + u)}`; }
      else if (pat === 'chevron') d += `M${f2(x)} ${f2(y + u)}L${f2(cx)} ${f2(y)}L${f2(x + u)} ${f2(y + u)}`;
      else if (pat === 'ogee lantern') d += `M${f2(cx)} ${f2(y)}C${f2(cx)} ${f2(y + u * 0.32)} ${f2(x + u * 0.68)} ${f2(cy)} ${f2(x + u)} ${f2(cy)}C${f2(x + u * 0.68)} ${f2(cy)} ${f2(cx)} ${f2(y + u * 0.68)} ${f2(cx)} ${f2(y + u)}C${f2(cx)} ${f2(y + u * 0.68)} ${f2(x + u * 0.32)} ${f2(cy)} ${f2(x)} ${f2(cy)}C${f2(x + u * 0.32)} ${f2(cy)} ${f2(cx)} ${f2(y + u * 0.32)} ${f2(cx)} ${f2(y)}Z`;
      else d += `M${f2(cx + u * 0.42)} ${f2(cy)}A${f2(u * 0.42)} ${f2(u * 0.42)} 0 1 1 ${f2(cx - u * 0.42)} ${f2(cy)}A${f2(u * 0.42)} ${f2(u * 0.42)} 0 1 1 ${f2(cx + u * 0.42)} ${f2(cy)}Z`; }
    return { d, closed: /diamond|quatrefoil|star|ogee|penny/.test(pat), u }; }
  const PAT = ['pat', 'Pattern', 'The tile shape: square, subway, diamond (harlequin), quatrefoil, Moroccan star, fish scale (art deco fan), chevron, ogee lantern (arabesque), penny round', 'pick', TILE_PATS];

  // ---- the kinds of each layer: [label, tip, settings [key, label, tip]] and make(L, P, seed) → { defs, body }
  const C = (k, l, tip) => [k, l, tip, 'colour'], N = (k, l, tip) => [k, l, tip, 'adjust'];
  const KINDS = {
    g: {
      flat: ['Flat colour', 'One colour', [C('c1', 'Colour')], (L) => ({ body: rect(L.c1 || '#e9e4da') })],
      mottle: ['Mottled', 'Two colours in soft noise: stone, plaster, parchment', [C('c1', 'Colour 1'), C('c2', 'Colour 2'), N('scale', 'Size', 'The size of the blotches'), N('mix', 'Contrast', 'How strongly the two colours show')],
        (L, P, sd) => ({ defs: noise(P + 'n', { fx: 0.012 / Math.pow(2, Number(L.scale || 0) / 50), oct: 4, seed: sd, contrast: val(L, 'mix', 2.2, 0.3, 8), ramp: [L.c1 || '#e9e4da', L.c2 || '#c9c0b0'] }), body: rect('#000', ` filter="url(#${P}n)"`) })],
      paper: ['Paper', 'A paper base: the colour of the stock with the faint cloud of its pulp (cotton, kraft, parchment, newsprint)', [C('c1', 'Paper colour'), N('cloud', 'Pulp cloud', 'How much the pulp shows as soft clouds'), N('scale', 'Size', 'How big the clouds are')],
        (L, P, sd) => { const c = hex2(L.c1 || '#f4efe4'), d = 0.07 * Math.pow(2, Number(L.cloud || 0) / 50), dk = '#' + c.map((v) => Math.round(Math.max(0, v - d) * 255).toString(16).padStart(2, '0')).join('');
          return { defs: noise(P + 'n', { fx: 0.02 / Math.pow(2, Number(L.scale || 0) / 50), oct: 5, seed: sd, contrast: 1.6, ramp: [dk, L.c1 || '#f4efe4'] }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      wash: ['Watercolour wash', 'Three colours drifting slowly: washes, skies, dyed cloth', [C('c1', 'Colour 1'), C('c2', 'Colour 2'), C('c3', 'Colour 3'), N('scale', 'Size', 'How big the drifts are')],
        (L, P, sd) => ({ defs: noise(P + 'n', { fx: 0.005 / Math.pow(2, Number(L.scale || 0) / 50), oct: 2, seed: sd, contrast: 2.6, ramp: [L.c1 || '#dfe9f3', L.c2 || '#b9cfe6', L.c3 || '#f3e7d9'] }), body: rect('#000', ` filter="url(#${P}n)"`) })],
    },
    f: {
      none: ['None (flat)', 'No relief', [], () => ({ body: rect('#808080') })],
      noise: ['Grain noise', 'Fine bumpy grain: paper tooth, stucco, sand', [N('scale', 'Size', 'Grain size'), N('depth', 'Roughness', 'How much the grain varies')],
        (L, P, sd) => ({ defs: noise(P + 'n', { fx: 0.06 / Math.pow(2, Number(L.scale || 0) / 50), oct: 4, seed: sd, contrast: val(L, 'depth', 1.8, 0.3, 6) }), body: rect('#000', ` filter="url(#${P}n)"`) })],
      tooth: ['Paper tooth', 'The surface of paper: hot press (smooth), cold press (the usual watercolour grain) or rough', [['press', 'Press', 'Hot press is smooth, cold press has a soft grain, rough has big hills and hollows', 'pick', ['cold press', 'hot press', 'rough']], N('scale', 'Size', 'Size of the grain'), N('depth', 'Depth', 'How deep the hollows are')],
        (L, P, sd) => { const pr = { 'hot press': [0.12, 0.9], 'cold press': [0.045, 2.0], rough: [0.022, 2.8] }[L.press || 'cold press'] || [0.045, 2];
          return { defs: noise(P + 'n', { fx: pr[0] / Math.pow(2, Number(L.scale || 0) / 50), oct: 4, seed: sd, contrast: val(L, 'depth', pr[1], 0.2, 8), table: '0 0.45 0.62 0.75 0.85 1' }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      laid: ['Laid paper', 'The fine parallel lines of laid paper, with the wider chain lines across', [N('count', 'Lines', 'Laid lines across the tile'), N('chain', 'Chain lines', 'Chain lines across the tile')],
        (L, P, sd) => { const n = val(L, 'count', 48, 8, 160, true), c = val(L, 'chain', 3, 1, 12, true); let b = rect(grey(0.55));
          for (let k = 0; k < n; k++) b += `<rect x="0" y="${f2(k * S / n)}" width="${S}" height="${f2(S / n * 0.45)}" fill="${grey(0.72)}"/>`;
          for (let k = 0; k < c; k++) b += `<rect x="${f2((k + 0.5) * S / c - 1)}" y="0" width="2" height="${S}" fill="${grey(0.4)}"/>`;
          return { defs: noise(P + 'n', { fx: 0.05, oct: 3, seed: sd, contrast: 0.6 }), body: b + rect('#000', ` filter="url(#${P}n)" opacity=".35" style="mix-blend-mode:multiply"`) }; }],
      grain: ['Wood grain', 'Long rings and streaks: oak, pine, walnut', [N('scale', 'Ring size', 'How wide the rings are'), N('rings', 'Rings', 'How many rings'), N('stretch', 'Stretch', 'How long the streaks run')],
        (L, P, sd) => { const n = val(L, 'rings', 6, 2, 20, true), tb = Array.from({ length: n * 2 + 1 }, (_, i) => (i % 2 ? 0.85 : 0.2)).join(' ');
          return { defs: noise(P + 'n', { fx: 0.0035 / val(L, 'stretch', 1, 0.25, 4), fy: 0.03 / Math.pow(2, Number(L.scale || 0) / 50), oct: 3, seed: sd, contrast: 1.6, table: tb }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      crease: ['Creases', 'Folded, wrinkled grain: leather, bark, crumpled paper', [N('scale', 'Size', 'Crease size'), N('depth', 'Depth', 'How deep the creases are')],
        (L, P, sd) => ({ defs: noise(P + 'n', { type: 'turbulence', fx: 0.035 / Math.pow(2, Number(L.scale || 0) / 50), oct: 4, seed: sd, contrast: val(L, 'depth', 2.4, 0.5, 8), table: '0.15 0.75 0.85 0.9' }), body: rect('#000', ` filter="url(#${P}n)"`) })],
      weave: ['Weave', 'Threads over and under: linen, canvas, basket', [N('count', 'Threads', 'Threads across the tile'), N('gap', 'Gap', 'Space between threads')],
        (L, P) => { const n = val(L, 'count', 16, 4, 64, true) * 2 / 2 | 0, w = S / n, g = w * Math.min(0.4, val(L, 'gap', 0.1, 0.01, 0.4)); let b = rect(grey(0.18));
          const defs = `<linearGradient id="${P}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${grey(0.35)}"/><stop offset=".5" stop-color="${grey(0.95)}"/><stop offset="1" stop-color="${grey(0.35)}"/></linearGradient><linearGradient id="${P}v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${grey(0.35)}"/><stop offset=".5" stop-color="${grey(0.95)}"/><stop offset="1" stop-color="${grey(0.35)}"/></linearGradient>`;
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) b += (i + j) % 2 ? `<rect x="${f2(j * w)}" y="${f2(i * w + g / 2)}" width="${f2(w)}" height="${f2(w - g)}" fill="url(#${P}h)"/>` : `<rect x="${f2(j * w + g / 2)}" y="${f2(i * w)}" width="${f2(w - g)}" height="${f2(w)}" fill="url(#${P}v)"/>`;
          return { defs, body: b }; }],
      brick: ['Bricks', 'Bricks and mortar (or tiles: set the offset)', [N('rows', 'Rows', 'Rows of bricks'), N('per', 'Per row', 'Bricks in a row'), N('mortar', 'Mortar', 'Mortar width')],
        (L, P, sd) => { const r = rnd(sd), rows = val(L, 'rows', 8, 2, 32, true), per = val(L, 'per', 4, 1, 16, true), h = S / rows, w = S / per, m = Math.max(1, val(L, 'mortar', 3, 0.5, 16)); let b = rect(grey(0.15));
          const defs = `<linearGradient id="${P}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>`;
          for (let k = 0; k < rows; k++) for (let j = 0; j <= per; j++) { const x = j * w - (k % 2) * w / 2, t = grey(0.66 + (r() - 0.5) * 0.14);
            b += `<rect x="${f2(x + m / 2)}" y="${f2(k * h + m / 2)}" width="${f2(w - m)}" height="${f2(h - m)}" rx="${f2(m * 0.6)}" fill="${t}"/><rect x="${f2(x + m / 2)}" y="${f2(k * h + m / 2)}" width="${f2(w - m)}" height="${f2(h - m)}" rx="${f2(m * 0.6)}" fill="url(#${P}b)"/>`; }
          return { defs, body: b }; }],
      hex: ['Honeycomb', 'Six-sided cells: honeycomb, tiles, chicken wire', [N('count', 'Cells', 'Cells across'), N('gap', 'Groove', 'Groove width'), N('dome', 'Dome', 'How rounded each cell is')],
        (L, P) => { const c = val(L, 'count', 8, 2, 32, true), rows = c * 2, w = S / c, h = S / rows * 2 / 2, R = (S / rows) * 2 / 3 * 2 / 2 * 1.0, gap = 1 - Math.min(0.5, val(L, 'gap', 0.08, 0.01, 0.5)), d = Math.min(1, val(L, 'dome', 0.5, 0, 1));
          const defs = `<radialGradient id="${P}d"><stop offset="0" stop-color="${grey(0.6 + 0.35 * d)}"/><stop offset="1" stop-color="${grey(0.6 - 0.25 * d)}"/></radialGradient>`, hw = w / 2 * gap, rr = (S / rows) / 1.5 * 2 / 2 * gap * 1.0;
          const hexp = (x, y) => `<polygon points="${[[0, -rr], [hw, -rr / 2], [hw, rr / 2], [0, rr], [-hw, rr / 2], [-hw, -rr / 2]].map(([a, b]) => f2(x + a) + ',' + f2(y + b)).join(' ')}" fill="url(#${P}d)"/>`;
          let b = rect(grey(0.12)); const rh = S / rows; for (let k = 0; k < rows; k++) for (let j = 0; j < c; j++) { const x = (j + 0.5 + (k % 2) * 0.5) * w, y = (k + 0.5) * rh; b += wrap(x, y, w, hexp); }
          void h; void R; return { defs, body: b }; }],
      scales: ['Scales', 'Overlapping round scales: fish, mermaid, roof shingles', [N('count', 'Scales', 'Scales across'), N('round', 'Shine', 'How bright the top of each scale is')],
        (L, P) => { const c = val(L, 'count', 8, 2, 32, true), rows = c * 2, w = S / c, rh = S / rows, r = w * 0.62, s = Math.min(1, val(L, 'round', 0.6, 0, 1));
          const defs = `<radialGradient id="${P}s" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="${grey(0.55 + 0.4 * s)}"/><stop offset=".75" stop-color="${grey(0.5)}"/><stop offset="1" stop-color="${grey(0.12)}"/></radialGradient>`;
          let b = rect(grey(0.3)); for (let k = -1; k <= rows; k++) for (let j = 0; j < c; j++) { const x = (j + 0.5 + (k % 2 ? 0.5 : 0)) * w, y = k * rh; b += wrap(x, (y + S) % S, r, (X, Y) => `<circle cx="${f2(X)}" cy="${f2(Y)}" r="${f2(r)}" fill="url(#${P}s)"/>`); }
          return { defs, body: b }; }],
      bumps: ['Bumps', 'A grid of round bumps: knurling, studs, braille, quilting', [N('count', 'Bumps', 'Bumps across'), N('size', 'Size', 'Bump size')],
        (L, P) => { const c = val(L, 'count', 10, 2, 48, true), w = S / c, r = w / 2 * Math.min(1.2, val(L, 'size', 0.8, 0.1, 1.2));
          const defs = `<radialGradient id="${P}b"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${grey(0.2)}"/></radialGradient>`; let b = rect(grey(0.2));
          for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) b += wrap((j + 0.5) * w, (i + 0.5) * w, r, (x, y) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="url(#${P}b)"/>`); return { defs, body: b }; }],
      hammered: ['Hammered', 'Overlapping dents: hammered metal, beaten copper', [N('count', 'Dents', 'How many dents'), N('size', 'Size', 'Dent size')],
        (L, P, sd) => { const r = rnd(sd), n = val(L, 'count', 70, 5, 400, true), z = val(L, 'size', 22, 4, 90);
          const defs = `<radialGradient id="${P}d"><stop offset="0" stop-color="${grey(0.3)}"/><stop offset=".7" stop-color="${grey(0.62)}"/><stop offset="1" stop-color="${grey(0.62)}" stop-opacity="0"/></radialGradient>`; let b = rect(grey(0.6));
          for (let k = 0; k < n; k++) { const x = r() * S, y = r() * S, rr = z * (0.6 + r() * 0.8); b += wrap(x, y, rr, (X, Y) => `<circle cx="${f2(X)}" cy="${f2(Y)}" r="${f2(rr)}" fill="url(#${P}d)"/>`); } return { defs, body: b }; }],
      tiled: ['Decorative tiles', 'Raised tiles with sunken grout in a pattern: subway, Moroccan star, quatrefoil, fish scale, ogee…', [PAT, N('count', 'Tiles', 'Tiles across the texture'), N('gap', 'Grout', 'Grout width'), N('dome', 'Bevel', 'How rounded each tile edge is')],
        (L) => { const T = tilePath(L.pat || 'square', val(L, 'count', 6, 1, 40, true)), g = val(L, 'gap', T.u * 0.05, 0.4, 30), bv = val(L, 'dome', g * 1.6, 0, 40);
          return { body: rect(grey(0.78)) + (bv > 0.2 ? `<path d="${T.d}" stroke="${grey(0.5)}" stroke-width="${f2(g + bv * 2)}" stroke-linejoin="round" fill="none" opacity=".55"/>` : '') + `<path d="${T.d}" stroke="${grey(0.1)}" stroke-width="${f2(g)}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>` }; }],
    },
    i: {
      none: ['None', 'No marks', [], () => ({ body: '' })],
      speckle: ['Speckle', 'Round flecks: terrazzo chips, granite, eggshell', [C('c1', 'Colour'), N('count', 'How many', 'Number of flecks'), N('size', 'Size', 'Fleck size')],
        (L, P, sd) => { const r = rnd(sd), n = val(L, 'count', 120, 5, 1500, true), z = val(L, 'size', 2.2, 0.3, 30); let b = '';
          for (let k = 0; k < n; k++) { const x = r() * S, y = r() * S, rr = z * (0.4 + r() * 1.2); b += wrap(x, y, rr, (X, Y) => `<circle cx="${f2(X)}" cy="${f2(Y)}" r="${f2(rr)}"/>`); }
          return { body: `<g fill="${L.c1 || '#3a3a3a'}">${b}</g>` }; }],
      flecks: ['Fibres', 'Short hair-like strokes: paper fibres, wood flecks, tweed', [C('c1', 'Colour'), N('count', 'How many', 'Number of fibres'), N('size', 'Length', 'Fibre length')],
        (L, P, sd) => { const r = rnd(sd), n = val(L, 'count', 90, 5, 1200, true), z = val(L, 'size', 9, 2, 60); let b = '';
          for (let k = 0; k < n; k++) { const x = r() * S, y = r() * S, a = r() * Math.PI, dx = Math.cos(a) * z / 2, dy = Math.sin(a) * z / 2, bend = (r() - 0.5) * z * 0.5;
            b += wrap(x, y, z, (X, Y) => `<path d="M${f2(X - dx)} ${f2(Y - dy)}Q${f2(X + bend)} ${f2(Y - bend)} ${f2(X + dx)} ${f2(Y + dy)}"/>`); }
          return { body: `<g fill="none" stroke="${L.c1 || '#6b5a45'}" stroke-width="0.7" stroke-linecap="round" opacity=".7">${b}</g>` }; }],
      veins: ['Marble veins', 'Thin branching veins: marble, quartz, crackle glaze', [C('c1', 'Colour'), N('scale', 'Size', 'Vein spacing'), N('thin', 'Width', 'How thick the veins are')],
        (L, P, sd) => { const t = Math.min(0.9, val(L, 'thin', 0.12, 0.02, 0.9)), steps = 12, tb = Array.from({ length: steps }, (_, i) => (i / (steps - 1) < t ? f2(1 - i / (steps - 1) / t) : 0)).join(' ');
          return { defs: noise(P + 'n', { type: 'turbulence', fx: 0.008 / Math.pow(2, Number(L.scale || 0) / 50), oct: 5, seed: sd, contrast: 1, table: tb, alphaInk: L.c1 || '#5d6470' }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      granulate: ['Pigment granulation', 'Pigment settling into the hollows of the paper as fine grains (ultramarine, burnt sienna, cobalt…)', [C('c1', 'Pigment'), N('amount', 'Amount', 'How much pigment settles'), N('scale', 'Grain', 'Size of the pigment grains')],
        (L, P, sd) => { const t = Math.min(0.95, val(L, 'amount', 0.42, 0.05, 0.95)), steps = 16, tb = Array.from({ length: steps }, (_, i) => (i / (steps - 1) < t ? f2(Math.pow(1 - i / (steps - 1) / t, 0.7)) : 0)).join(' ');
          return { defs: noise(P + 'n', { fx: 0.24 / Math.pow(2, Number(L.scale || 0) / 50), oct: 2, seed: sd + 11, contrast: 1.7, table: tb, alphaInk: L.c1 || '#3b4fa8' }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      bloom: ['Pigment wash and bloom', 'A watery pigment wash: darker where it dried at the edges, with soft blooms (cauliflowers)', [C('c1', 'Pigment'), N('amount', 'Strength', 'How strong the wash is'), N('scale', 'Size', 'Size of the pools and blooms')],
        (L, P, sd) => { const a = Math.min(1, val(L, 'amount', 0.55, 0.05, 1));
          return { defs: noise(P + 'n', { type: 'turbulence', fx: 0.009 / Math.pow(2, Number(L.scale || 0) / 50), oct: 3, seed: sd + 5, contrast: 1, table: `0 ${f2(a * 0.35)} ${f2(a * 0.55)} ${f2(a)} ${f2(a * 0.6)} ${f2(a * 0.3)}`, alphaInk: L.c1 || '#8a3b22' }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      hatch: ['Hatching', 'Straight engraved lines: hatching, pinstripe, brushed metal', [C('c1', 'Colour'), N('count', 'Lines', 'Lines across the tile'), N('width', 'Width', 'Line width'), ['angle', 'Angle', 'The direction of the lines', 'pick', [0, 45, 90, 135]]],
        (L) => { const n = val(L, 'count', 16, 2, 128, true), sp = S / n, wd = val(L, 'width', 0.8, 0.1, 8), a = Number(L.angle || 0); let d = '';
          for (let k = -n; k <= 2 * n; k++) { const c = k * sp; d += a === 0 ? `M-${S} ${f2(c)}H${2 * S}` : a === 90 ? `M${f2(c)} -${S}V${2 * S}` : a === 45 ? `M${f2(c + S)} ${-S}L${f2(c - 2 * S)} ${2 * S}` : `M${f2(c - S)} ${-S}L${f2(c + 2 * S)} ${2 * S}`; }
          return { body: `<path d="${d}" stroke="${L.c1 || '#2f3640'}" stroke-width="${f2(wd)}" fill="none"/>` }; }],
      stars: ['Stars', 'Little scattered stars: night skies, gift wrap', [C('c1', 'Colour'), N('count', 'How many', 'Number of stars'), N('size', 'Size', 'Star size')],
        (L, P, sd) => { const r = rnd(sd), n = val(L, 'count', 26, 2, 400, true), z = val(L, 'size', 5, 1, 40); let b = '';
          const star = (x, y, s, rot) => `<path d="${Array.from({ length: 10 }, (_, k) => { const a = rot + k * Math.PI / 5, q = k % 2 ? s * 0.42 : s; return (k ? 'L' : 'M') + f2(x + Math.sin(a) * q) + ' ' + f2(y - Math.cos(a) * q); }).join('')}Z"/>`;
          for (let k = 0; k < n; k++) { const x = r() * S, y = r() * S, s = z * (0.5 + r()), rot = r() * 1.2; b += wrap(x, y, s, (X, Y) => star(X, Y, s, rot)); }
          return { body: `<g fill="${L.c1 || '#e8c45a'}">${b}</g>` }; }],
      hearts: ['Hearts', 'Scattered little hearts', [C('c1', 'Colour'), N('count', 'How many', 'Number of hearts'), N('size', 'Size', 'Heart size')],
        (L, P, sd) => { const r = rnd(sd), n = val(L, 'count', 22, 2, 300, true), z = val(L, 'size', 6, 1, 40); let b = '';
          const heart = (x, y, s, rot) => `<path transform="translate(${f2(x)} ${f2(y)}) rotate(${f2(rot)}) scale(${f2(s / 10)})" d="M0 8C-9 1-9-6-4-7C-2-7.5 0-6 0-4C0-6 2-7.5 4-7C9-6 9 1 0 8Z"/>`;
          for (let k = 0; k < n; k++) { const x = r() * S, y = r() * S, s = z * (0.6 + r() * 0.8), rot = (r() - 0.5) * 50; b += wrap(x, y, s, (X, Y) => heart(X, Y, s, rot)); }
          return { body: `<g fill="${L.c1 || '#d9527a'}">${b}</g>` }; }],
      tiles: ['Tile grout and inlay', 'The lines of a tile pattern in a colour (gold grout, dark joints) with an optional inlay colour inside each shape', [PAT, C('c1', 'Grout / line colour'), C('c2', 'Inlay colour'), N('count', 'Tiles', 'Tiles across the texture (match the Form layer)'), N('width', 'Line', 'Line width'), ['look', 'Look', 'Lines only, inlay only, or both', 'pick', ['lines', 'inlay', 'lines + inlay']]],
        (L) => { const T = tilePath(L.pat || 'square', val(L, 'count', 6, 1, 40, true)), w = val(L, 'width', T.u * 0.05, 0.3, 30), lk = L.look || 'lines';
          const fill = T.closed && lk !== 'lines' ? `<path d="${T.d}" fill="${L.c2 || '#1f5f5b'}" fill-rule="evenodd" opacity=".9"/>` : '';
          return { body: fill + (lk !== 'inlay' ? `<path d="${T.d}" stroke="${L.c1 || '#c9a548'}" stroke-width="${f2(w)}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>` : '') }; }],
    },
    l: {
      even: ['Even', 'The same shine everywhere: satin, gloss paint, glaze', [N('level', 'Shine', 'How glossy')], (L) => ({ body: rect(grey(val(L, 'level', 0.5, 0, 1))) })],
      patchy: ['Patchy', 'Worn, uneven shine: old leather, waxed wood, polished stone', [N('scale', 'Size', 'Patch size'), N('level', 'Shine', 'How glossy the shiny parts are')],
        (L, P, sd) => { const hi = val(L, 'level', 0.7, 0.05, 1); return { defs: noise(P + 'n', { fx: 0.015 / Math.pow(2, Number(L.scale || 0) / 50), oct: 3, seed: sd + 7, contrast: 2.4, ramp: ['#000000', grey(hi)] }), body: rect('#000', ` filter="url(#${P}n)"`) }; }],
      bands: ['Sheen bands', 'Stripes of shine: silk, satin ribbon, brushed metal', [N('count', 'Bands', 'Bands across'), N('level', 'Shine', 'How glossy the bands are'), ['dir', 'Direction', 'Which way the bands run', 'pick', ['across', 'down', 'diagonal']]],
        (L, P) => { const n = val(L, 'count', 3, 1, 24, true), hi = val(L, 'level', 0.85, 0.05, 1), dir = L.dir || 'diagonal', a = S / n, [x2, y2] = dir === 'across' ? [0, a] : dir === 'down' ? [a, 0] : [a / 2, a / 2];
          return { defs: `<linearGradient id="${P}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${f2(x2)}" y2="${f2(y2)}" spreadMethod="repeat"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="${grey(hi)}"/><stop offset="1" stop-color="#000"/></linearGradient>`, body: rect(`url(#${P}g)`) }; }],
      form: ['From the relief', 'The raised parts shine, the hollows stay dull: polished tops, worn edges', [N('level', 'Shine', 'How glossy the raised parts are')], null],   // (made from the Form layer: see layerOf)
    },
  };
  // PICTURE and SHADER layers (any of the four): L.src is a seamless tile the page made (from a photo, a scan or a Paper shader).
  // Ground and Ink use it as it is; Form and Light take only its greys (Contrast and Level change them).
  const PIC = (k) => (L, P) => { let src = L.src || ''; if (src.startsWith('pic:')) src = (window.ABDG_texpicCache || {})[src.slice(4)] || '';
    const c = val(L, 'contrast', 1, 0.2, 5), b = Number(L.level || 0) / 200;
    if (!src) return { body: rect(k === 'g' ? '#d8d4cc' : k === 'i' ? 'none' : '#808080') };
    const grey = k === 'f' || k === 'l', inv = k === 'l' && L.invert;
    const flt = grey ? `<filter id="${P}q" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${['R', 'G', 'B'].map((ch) => `<feFunc${ch} type="linear" slope="${f2(inv ? -c : c)}" intercept="${f2((inv ? 0.5 + 0.5 * c : 0.5 - 0.5 * c) + b)}"/>`).join('')}</feComponentTransfer></filter>` : '';
    return { defs: flt, body: `<image href="${src}" x="0" y="0" width="${S}" height="${S}" preserveAspectRatio="none"${grey ? ` filter="url(#${P}q)"` : ''}/>` }; };
  const picSet = (k) => (k === 'f' || k === 'l' ? [N('contrast', 'Contrast', 'How strongly the greys differ'), N('level', 'Level', 'Lighter or darker overall')] : []);
  for (const k of ['g', 'f', 'i', 'l']) {
    KINDS[k].picture = ['Picture', 'A picture used as this layer: a photo, scan or texture file (made seamless). A single picture that is the whole texture goes in Ground, and its detail makes Form', picSet(k), PIC(k)];
    KINDS[k].shader = ['Shader (Paper shaders)', 'A Paper shader drawn as this layer: paper texture, grain gradient, mesh gradient, voronoi, perlin noise, waves, warp… (made seamless)', picSet(k), PIC(k)];
  }
  const DEF = { g: { on: true, kind: 'mottle', c1: '#e9e4da', c2: '#cfc5b3' }, f: { on: true, kind: 'noise' }, i: { on: false, kind: 'speckle', c1: '#3a3a3a' }, l: { on: true, kind: 'even' } };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  // one layer's tile → <pattern id="P">
  function layerOf(rec, k, P) {
    const L = Object.assign({}, DEF[k], rec[k] || {}), sd = (rec.seed || 1) * 31 + ' gfil'.indexOf(k) * 977;
    if (k === 'l' && L.kind === 'form') { const F = Object.assign({}, DEF.f, rec.f || {}), K = KINDS.f[F.kind] || KINDS.f.none, o = K[3](F, P + 'x', (rec.seed || 1) * 31 + 1954), hi = val(L, 'level', 0.85, 0.05, 1);
      return { defs: (o.defs || '') + `<filter id="${P}m" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="${f2(hi)}"/><feFuncG type="linear" slope="${f2(hi)}"/><feFuncB type="linear" slope="${f2(hi)}"/></feComponentTransfer></filter>`, body: `<g filter="url(#${P}m)">${o.body}</g>` }; }
    const K = KINDS[k][L.kind] || KINDS[k][Object.keys(KINDS[k])[0]]; return K[3](L, P, sd);
  }
  // render: the picture for one view. tiles = 1 or 3 (3 × 3 check). layered = Inkscape layer groups (the SVG master)
  function render(rec, { mode = 'flat', tiles = 1, layered = false } = {}) {
    const U = 'tx' + hash(JSON.stringify(rec)).slice(0, 6), W = S * tiles, on = (k) => rec[k] && rec[k].on !== false, defs = [], pat = {};
    for (const k of ['g', 'f', 'i', 'l']) { if (!on(k) && !(k === 'f' && mode === 'height')) continue; const o = layerOf(rec, k, U + k); pat[k] = U + 'p' + k;
      defs.push((o.defs || '') + `<pattern id="${pat[k]}" width="${S}" height="${S}" patternUnits="userSpaceOnUse">${o.body}</pattern>`); }
    const big = (id, extra = '') => `<rect x="${-S}" y="${-S}" width="${W + 2 * S}" height="${W + 2 * S}" fill="url(#${id})"${extra}/>`, flatGrey = (v) => `<rect x="0" y="0" width="${W}" height="${W}" fill="${grey(v)}"/>`;
    const grp = (id, label, body, style = '') => (layered ? `<g id="${id}" inkscape:groupmode="layer" inkscape:label="${label}"${style}>${body}</g>` : `<g${style}>${body}</g>`);
    let body = '';
    if (mode === 'ground') body = pat.g ? big(pat.g) : flatGrey(0.85); // one layer on its own (for files named name.ground / name.ink)
    else if (mode === 'ink') body = pat.i ? big(pat.i) : '';
    else if (mode === 'height') body = pat.f && on('f') ? big(pat.f) : flatGrey(0.5);
    else if (mode === 'gloss') body = pat.l ? big(pat.l) : flatGrey(0);
    else {
      body += grp('ground', '1 Ground', pat.g ? big(pat.g) : flatGrey(0.85));
      const az = (rec.light && rec.light.az) ?? 135, el = (rec.light && rec.light.el) ?? 50, relief = (rec.relief ?? 50) / 100, kd = f2(0.5 / Math.sin(el * Math.PI / 180)), R = `x="${-S}" y="${-S}" width="${W + 2 * S}" height="${W + 2 * S}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"`;
      if (mode === 'flat' && pat.f && relief > 0) {
        defs.push(`<filter id="${U}sh" ${R}><feColorMatrix type="luminanceToAlpha"/><feDiffuseLighting surfaceScale="${f2(relief * 6)}" diffuseConstant="${kd}" lighting-color="#fff"><feDistantLight azimuth="${az}" elevation="${el}"/></feDiffuseLighting></filter>`);
        body += grp('form', '2 Form', big(pat.f, ` filter="url(#${U}sh)"`), ` style="mix-blend-mode:soft-light" opacity="${f2(Math.min(1, 0.35 + relief))}"`);
      }
      if (pat.i) body += grp('ink', '3 Ink', big(pat.i));
      if (mode === 'flat' && pat.l) {
        const shine = (rec.shine ?? 50) / 100, metal = (rec.metal ?? 0) / 100, light = metal > 0.5 ? (rec.g && rec.g.c1) || '#ffffff' : '#ffffff';
        defs.push(`<filter id="${U}sp" ${R}><feColorMatrix type="luminanceToAlpha"/><feSpecularLighting surfaceScale="${f2(Math.max(0.5, relief * 6))}" specularConstant="${f2(0.4 + shine * 1.4)}" specularExponent="${f2(8 + shine * 40)}" lighting-color="${light}"><feDistantLight azimuth="${az}" elevation="${el}"/></feSpecularLighting></filter>`,
          `<mask id="${U}gm" maskUnits="userSpaceOnUse" x="${-S}" y="${-S}" width="${W + 2 * S}" height="${W + 2 * S}">${big(pat.l)}</mask>`);
        body += grp('light', '4 Light', `<g mask="url(#${U}gm)">${pat.f ? big(pat.f, ` filter="url(#${U}sp)"`) : `<rect x="0" y="0" width="${W}" height="${W}" fill="#fff" opacity="${f2(shine * 0.35)}"/>`}</g>`, ' style="mix-blend-mode:screen"');
      }
    }
    const ns = layered ? ' xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg"${ns} viewBox="0 0 ${W} ${W}" width="${W}" height="${W}"><defs>${defs.join('')}<clipPath id="${U}c"><rect x="0" y="0" width="${W}" height="${W}"/></clipPath></defs><g clip-path="url(#${U}c)">${body}</g></svg>`;
  }
  // the layer code for ClipArtCraft's 'layers' look-up: the layers in use, in order
  const code = (rec) => ['g', 'f', 'i', 'l'].filter((k) => rec[k] && rec[k].on !== false && !(k === 'f' && rec.f.kind === 'none') && !(k === 'i' && rec.i.kind === 'none')).join('');
  // ---- ready-made textures (a start: change anything)
  const P = (name, o) => Object.assign({ name, use: 'material', seed: 7, relief: 50, shine: 40, metal: 0, light: { az: 135, el: 50 } }, o);
  const PRESETS = [
    P('Cold-press watercolour paper', { use: 'paper', relief: 45, shine: 5, g: { on: true, kind: 'paper', c1: '#f6f2e8' }, f: { on: true, kind: 'tooth' }, i: { on: false, kind: 'flecks', c1: '#cbbfa6' }, l: { on: true, kind: 'even', level: -100 } }),
    P('Hot-press paper', { use: 'paper', relief: 20, shine: 15, g: { on: true, kind: 'paper', c1: '#fbf9f3', cloud: -50 }, f: { on: true, kind: 'tooth', press: 'hot press' }, l: { on: true, kind: 'even', level: -70 } }),
    P('Rough handmade paper', { use: 'paper', relief: 70, shine: 5, g: { on: true, kind: 'paper', c1: '#efe6d2', cloud: 40 }, f: { on: true, kind: 'tooth', press: 'rough' }, i: { on: true, kind: 'flecks', c1: '#b5a483', count: 30 }, l: { on: true, kind: 'even', level: -100 } }),
    P('Kraft paper', { use: 'paper', relief: 30, shine: 10, g: { on: true, kind: 'paper', c1: '#b8916a', cloud: 50 }, f: { on: true, kind: 'noise', scale: -30, depth: -40 }, i: { on: true, kind: 'flecks', c1: '#7a5a3a', count: 60, size: -30 }, l: { on: true, kind: 'even', level: -80 } }),
    P('Laid writing paper', { use: 'paper', relief: 30, shine: 15, g: { on: true, kind: 'paper', c1: '#f3ecdc' }, f: { on: true, kind: 'laid' }, l: { on: true, kind: 'even', level: -70 } }),
    P('Parchment', { use: 'paper', relief: 25, shine: 20, g: { on: true, kind: 'mottle', c1: '#efdfb8', c2: '#d9be86', scale: 30, mix: 20 }, f: { on: true, kind: 'crease', depth: -60 }, l: { on: true, kind: 'patchy', level: -50 } }),
    P('Ultramarine granulation', { use: 'pigment', relief: 40, shine: 5, g: { on: true, kind: 'paper', c1: '#f4f1ea' }, f: { on: true, kind: 'tooth' }, i: { on: true, kind: 'granulate', c1: '#2f3f9e' }, l: { on: true, kind: 'even', level: -100 } }),
    P('Burnt sienna wash', { use: 'pigment', relief: 40, shine: 5, g: { on: true, kind: 'paper', c1: '#f6f1e6' }, f: { on: true, kind: 'tooth' }, i: { on: true, kind: 'bloom', c1: '#9a4a26' }, l: { on: true, kind: 'even', level: -100 } }),
    P('Sap green bloom', { use: 'pigment', relief: 35, shine: 5, seed: 21, g: { on: true, kind: 'paper', c1: '#f5f2e9' }, f: { on: true, kind: 'tooth', press: 'rough', depth: -40 }, i: { on: true, kind: 'bloom', c1: '#4f7a2a', amount: 30, scale: 30 }, l: { on: true, kind: 'even', level: -100 } }),
    P('Indigo ink granules', { use: 'pigment', relief: 30, shine: 10, seed: 3, g: { on: true, kind: 'paper', c1: '#f2efe8' }, f: { on: true, kind: 'tooth', press: 'hot press' }, i: { on: true, kind: 'granulate', c1: '#1f2a4a', amount: 40, scale: -40 }, l: { on: true, kind: 'even', level: -80 } }),
    P('Carrara marble', { relief: 12, shine: 75, g: { on: true, kind: 'mottle', c1: '#f4f2ee', c2: '#dcd8d1', scale: 20 }, f: { on: true, kind: 'noise', scale: 40, depth: -40 }, i: { on: true, kind: 'veins', c1: '#6d7380' }, l: { on: true, kind: 'even', level: 40 } }),
    P('Oak plank', { relief: 45, shine: 30, g: { on: true, kind: 'mottle', c1: '#b8834e', c2: '#8b5b31', scale: -30 }, f: { on: true, kind: 'grain' }, i: { on: true, kind: 'flecks', c1: '#5e3b1f', count: -30 }, l: { on: true, kind: 'patchy', level: -30 } }),
    P('Linen', { relief: 40, shine: 10, g: { on: true, kind: 'mottle', c1: '#ebe3d3', c2: '#ddd2bd', mix: -50 }, f: { on: true, kind: 'weave', count: 40 }, i: { on: true, kind: 'flecks', c1: '#b9a98c', count: 20, size: -20 }, l: { on: true, kind: 'even', level: -100 } }),
    P('Old brick', { relief: 70, shine: 15, g: { on: true, kind: 'mottle', c1: '#a4513a', c2: '#73321f', scale: -40, mix: 30 }, f: { on: true, kind: 'brick' }, i: { on: true, kind: 'speckle', c1: '#3d2018', count: 40, size: -50 }, l: { on: true, kind: 'patchy', level: -40 } }),
    P('Saddle leather', { relief: 55, shine: 45, g: { on: true, kind: 'mottle', c1: '#6b3e22', c2: '#432414' }, f: { on: true, kind: 'crease' }, l: { on: true, kind: 'patchy' } }),
    P('Gold leaf', { relief: 45, shine: 95, metal: 90, g: { on: true, kind: 'mottle', c1: '#e8c25a', c2: '#b78a2c', mix: 20 }, f: { on: true, kind: 'hammered' }, l: { on: true, kind: 'even', level: 60 } }),
    P('Mermaid scales', { relief: 60, shine: 80, g: { on: true, kind: 'wash', c1: '#2bb3a3', c2: '#6a5acd', c3: '#9ad7e8' }, f: { on: true, kind: 'scales' }, l: { on: true, kind: 'bands', count: 0 } }),
    // wall tiles (luxury decorative tiles as backgrounds, walls and 3D: Form = the raised tiles, Ink = grout / gold inlay)
    P('Marble with gold grout', { use: 'wall', relief: 35, shine: 80, g: { on: true, kind: 'mottle', c1: '#f5f3ef', c2: '#dedad3', scale: 20 }, f: { on: true, kind: 'tiled', pat: 'square', count: -25 }, i: { on: true, kind: 'tiles', pat: 'square', count: -25, c1: '#c9a548', width: -10 }, l: { on: true, kind: 'form' } }),
    P('Moroccan star zellige', { use: 'wall', relief: 55, shine: 85, seed: 11, g: { on: true, kind: 'mottle', c1: '#1f6f78', c2: '#154c55', scale: -50, mix: 20 }, f: { on: true, kind: 'tiled', pat: 'moroccan star', count: -15, dome: 30 }, i: { on: true, kind: 'tiles', pat: 'moroccan star', count: -15, c1: '#f2ead8', c2: '#e3b448', look: 'lines' }, l: { on: true, kind: 'patchy', level: 40 } }),
    P('Art deco fans in black and gold', { use: 'wall', relief: 45, shine: 75, metal: 30, g: { on: true, kind: 'flat', c1: '#15161a' }, f: { on: true, kind: 'tiled', pat: 'fish scale', count: 0 }, i: { on: true, kind: 'tiles', pat: 'fish scale', count: 0, c1: '#d4af37', width: 10 }, l: { on: true, kind: 'form' } }),
    P('Quatrefoil cream and sage', { use: 'wall', relief: 40, shine: 60, g: { on: true, kind: 'mottle', c1: '#efe8d8', c2: '#e2d8c2', mix: -40 }, f: { on: true, kind: 'tiled', pat: 'quatrefoil', count: -25 }, i: { on: true, kind: 'tiles', pat: 'quatrefoil', count: -25, c1: '#8aa58a', c2: '#c9d6c0', look: 'lines + inlay' }, l: { on: true, kind: 'even', level: 20 } }),
    P('Ogee lantern in navy and brass', { use: 'wall', relief: 45, shine: 80, metal: 20, g: { on: true, kind: 'mottle', c1: '#1c2a4a', c2: '#142038', scale: -30 }, f: { on: true, kind: 'tiled', pat: 'ogee lantern', count: -30 }, i: { on: true, kind: 'tiles', pat: 'ogee lantern', count: -30, c1: '#c89b4a' }, l: { on: true, kind: 'form' } }),
    P('Glazed subway', { use: 'wall', relief: 40, shine: 90, g: { on: true, kind: 'mottle', c1: '#f4f6f4', c2: '#e6ebe8', mix: -60 }, f: { on: true, kind: 'tiled', pat: 'subway', count: -15, dome: 40 }, i: { on: true, kind: 'tiles', pat: 'subway', count: -15, c1: '#b9bfbd', width: -20 }, l: { on: true, kind: 'even', level: 70 } }),
    P('Harlequin marble diamonds', { use: 'wall', relief: 25, shine: 85, g: { on: true, kind: 'mottle', c1: '#f1eee8', c2: '#2a2a2e', mix: -80, scale: 30 }, f: { on: true, kind: 'tiled', pat: 'diamond', count: -25 }, i: { on: true, kind: 'tiles', pat: 'diamond', count: -25, c1: '#b8963e', c2: '#1d1d21', look: 'lines + inlay', width: -20 }, l: { on: true, kind: 'form' } }),
    P('Penny round mosaic', { use: 'wall', relief: 55, shine: 70, seed: 5, g: { on: true, kind: 'wash', c1: '#2f7d8c', c2: '#4aa3a2', c3: '#e0f0ee' }, f: { on: true, kind: 'tiled', pat: 'penny round', count: 50, gap: 30 }, i: { on: true, kind: 'tiles', pat: 'penny round', count: 50, c1: '#e9ece8', width: 0, look: 'lines' }, l: { on: true, kind: 'form' } }),
    P('Terrazzo', { relief: 10, shine: 70, g: { on: true, kind: 'flat', c1: '#efe9df' }, f: { on: true, kind: 'noise', depth: -60 }, i: { on: true, kind: 'speckle', c1: '#d9785e', count: -60, size: 60 }, l: { on: true, kind: 'even', level: 30 } }),
    P('Knurled steel', { relief: 70, shine: 70, metal: 100, g: { on: true, kind: 'flat', c1: '#a3a9b0' }, f: { on: true, kind: 'bumps', count: 40 }, l: { on: true, kind: 'form' } }),
    P('Starry velvet', { relief: 25, shine: 55, g: { on: true, kind: 'mottle', c1: '#1d2452', c2: '#0f1430', scale: 30 }, f: { on: true, kind: 'noise', scale: -60 }, i: { on: true, kind: 'stars', c1: '#f0cf6a' }, l: { on: true, kind: 'bands', level: -40 } }),
    P('Honeycomb', { relief: 65, shine: 60, g: { on: true, kind: 'mottle', c1: '#f0b429', c2: '#c98710' }, f: { on: true, kind: 'hex' }, l: { on: true, kind: 'form' } }),
    P('Artist canvas', { relief: 35, shine: 5, g: { on: true, kind: 'flat', c1: '#f7f5f0' }, f: { on: true, kind: 'weave', count: 10, gap: -60 }, l: { on: true, kind: 'even', level: -100 } }),
    P('Brushed aluminium', { relief: 20, shine: 75, metal: 100, g: { on: true, kind: 'flat', c1: '#c3c8cd' }, f: { on: true, kind: 'none' }, i: { on: true, kind: 'hatch', c1: '#8e959c', count: 150, width: -80 }, l: { on: true, kind: 'bands', dir: 'across', count: -50 } }),
    P('Love-letter paper', { relief: 30, shine: 20, g: { on: true, kind: 'wash', c1: '#fbe3e8', c2: '#f6c9d3', c3: '#fff3e8' }, f: { on: true, kind: 'noise', scale: -40, depth: -30 }, i: { on: true, kind: 'hearts', c1: '#d9527a', count: -30 }, l: { on: true, kind: 'even', level: -60 } }),
  ];
  // 🎲 a texture from the maths: one kind per layer, colours that belong together
  function random(seed = 1) {
    const r = rnd(seed * 7919 + 13), pick = (o) => { const ks = Object.keys(o); return ks[Math.floor(r() * ks.length)]; }, h = r() * 360, hsl = (hh, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + hh / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
    const L = 0.3 + r() * 0.55, rec = P('Texture ' + seed, { seed, relief: 20 + Math.round(r() * 60), shine: Math.round(r() * 90), metal: r() < 0.15 ? 90 : 0,
      g: { on: true, kind: pick(KINDS.g), c1: hsl(h, 0.45, L), c2: hsl(h + 15, 0.5, L - 0.12), c3: hsl(h + 40, 0.35, L + 0.1) }, f: { on: true, kind: pick(KINDS.f) }, i: { on: r() < 0.6, kind: pick(KINDS.i), c1: hsl(h + 180, 0.5, L < 0.5 ? 0.8 : 0.25) }, l: { on: true, kind: pick(KINDS.l) } });
    return rec;
  }
  // what a texture is for: paper (a surface to paint/print on), pigment (paint and ink settling on paper), material (a surface for 3D and fills), relief (height/bump only)
  const USES = { paper: 'Paper', pigment: 'Pigment', material: 'Material', wall: 'Wall tiles', relief: 'Relief (bump only)' };
  // FILE NAMES that match the layering: name.ground / name.form / name.ink / name.light (one layer each), name.flat (one picture that is the
  // whole texture: sorted into Ground, with Form made from its detail). Other usual names are understood too.
  const FILE_ROLE = [[/\.(ground|albedo|base_?colou?r|diffuse|colou?r|col)$/i, 'g'], [/\.(form|height|bump|disp(lacement)?|relief)$/i, 'f'], [/\.(normal|nrm|nor)$/i, 'n'],
    [/\.(ink|detail|marks?|overlay)$/i, 'i'], [/\.(light|gloss|specular|spec|shine)$/i, 'l'], [/\.(rough(ness)?)$/i, 'r'], [/\.(flat|preview|full|texture|tex)$/i, 'flat']];
  function roleOf(fileName) { const base = String(fileName).replace(/\.[a-z0-9]+$/i, '').replace(/[_\- ](ground|albedo|base_?colou?r|diffuse|colou?r|form|height|bump|disp(lacement)?|normal|nrm|ink|detail|light|gloss|specular|rough(ness)?|flat|preview)$/i, (m) => '.' + m.slice(1));
    for (const [re, r] of FILE_ROLE) if (re.test(base)) return { role: r, name: base.replace(re, '') }; return { role: 'flat', name: base }; }
  window.ABDG_textures = { uses: USES, roleOf, LAYER_FILE: { g: 'ground', f: 'form', i: 'ink', l: 'light' }, size: S, kinds: KINDS, defaults: DEF, presets: PRESETS, render, random, clone, code, val };
})();

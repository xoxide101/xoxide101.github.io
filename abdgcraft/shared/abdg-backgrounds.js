/* ABDGCraft background generator: papers, patterns and washes made only from Compose layers (a canvas shape with gradient paint
   and textures, stamp fills, pattern lines, finishes). Each kind is maths: a seed picks the palette, sizes, spacing and turns.
   Repeating kinds come out as seamless tiles (recipe.tile = true). Used by Compose (🎨 Backgrounds) and anything that wants one.
   ABDG_backgrounds = { kinds: {id: label}, tiles: [ids that repeat], make(kind, seed) → recipe, mix(seed, n, kind?) → [recipes] } */
(function () {
  'use strict';
  const rnd = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // palettes: [paper, ink, accent, light, name]
  const PAL = [['#f6efe2', '#7a2e2e', '#d98b3a', '#f3d9b0', 'Rust and cream'], ['#eef4f1', '#1f5f5b', '#7fb7a4', '#cfe5dc', 'Sage'], ['#fdf2f5', '#b4386b', '#f19bb5', '#fbd3df', 'Rose'],
    ['#f1f3fa', '#273b7a', '#6b8ee8', '#cdd8f6', 'Cornflower'], ['#fbf6e6', '#6b5b16', '#d4a72c', '#f1e2a6', 'Mustard'], ['#f4f0fa', '#563a8f', '#a98ae0', '#e0d4f5', 'Lavender'],
    ['#141b2d', '#f5c542', '#7dd3fc', '#2a3656', 'Night'], ['#fff7ed', '#c2410c', '#fb923c', '#fed7aa', 'Tangerine'], ['#ecfdf5', '#065f46', '#34d399', '#a7f3d0', 'Mint'],
    ['#f5f5f4', '#292524', '#a8a29e', '#e7e5e4', 'Charcoal'], ['#1c1917', '#e7c873', '#b45309', '#3a302a', 'Gold on black'], ['#fef9c3', '#1e3a8a', '#ef4444', '#fde68a', 'Primary']];
  const KINDS = { polka: 'Polka dots', ditsy: 'Ditsy flowers', starfield: 'Night sky (stars)', confetti: 'Heart confetti', bokeh: 'Bokeh lights', geotiles: 'Geometric tiles',
    damask: 'Tone-on-tone roses (damask feel)', sunburst: 'Sunburst', stripes: 'Pinstripes', waves: 'Wavy stripes', rings: 'Ripple rings', mosaic: 'Mosaic fade',
    marble: 'Marble', wood: 'Wood grain', linen: 'Linen and kraft', wash: 'Watercolour wash' };
  const TILES = ['polka', 'ditsy', 'starfield', 'confetti', 'geotiles', 'damask', 'linen'];
  let make = function (kind, seed = 1, pal) {
    const r = rnd(seed * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length)], num = (a, b) => a + Math.floor(r() * (b - a + 1));
    const night = ['starfield', 'bokeh'].includes(kind), P = pal != null ? PAL[pal % PAL.length] : night ? pick([PAL[6], PAL[10]]) : pick(PAL.filter((p, i) => i !== 6 && i !== 10 && !(kind === 'wash' && i === 9))), [paper, ink, acc, light] = P;
    let n = 0; const id = () => 'B' + (++n);
    const BG = (col, o = {}) => Object.assign({ id: id(), type: 'shape', shape: 'canvas', col, w: 0, fill: true, op: 100 }, o);
    const grad = (a, b, how = 'linear', ang = 90) => ({ paint: how, scheme: 'custom', stops: [a, b], pAngle: ang, paintHow: 'replace' });
    const FILL = (fam, o = {}) => Object.assign({ id: id(), type: 'fill', base: 'B1', src: { kind: 'deco', fam, seed: num(1, 99) }, fit: 'inlay', layout: 'scatter', size: 12, gap: 14, rotJ: 25, sizeJ: 20, max: 400, seed: num(1, 999), op: 100 }, o);
    const ink1 = (col) => ({ paint: 'flat', scheme: 'custom', pc1: col, stops: null, paintHow: 'replace' });
    const PAT = (k, o = {}) => Object.assign({ id: id(), type: 'pattern', base: '', kind: k, n: 10, seed: num(1, 99), col: ink, w: 0.8, op: 100, look: 'solid', hue: 'one' }, o);
    const FIN = (look, o = {}) => Object.assign({ id: id(), type: 'finish', look, amt: 35, scale: 0, wob: 0, seed: num(1, 999) }, o);
    let L;
    switch (kind) {
      case 'polka': { const s = num(4, 9); L = [BG(paper), FILL('pdot', { layout: pick(['grid', 'brick']), size: s, gap: s * (1.4 + r() * 1.2), rotJ: 0, sizeJ: 0, max: 2500, ...ink1(pick([ink, acc])) }), FIN('paper', { col: paper, amt: 25 })]; break; }
      case 'ditsy': L = [BG(paper), FILL(pick(['pflower5', 'pdaisy', 'ptulip', 'prose']), { size: num(8, 13), gap: num(10, 18), rotJ: 180, sizeJ: 30, ...ink1(acc) }), FILL('pleaf', { size: num(5, 8), gap: num(22, 34), rotJ: 180, ...ink1(ink) }), FIN('paper', { col: paper, amt: 30 })]; break;
      case 'starfield': L = [BG(paper, grad(light, paper, 'radial')), FILL('psparkle', { size: num(3, 6), gap: num(8, 14), sizeJ: 80, rotJ: 45, ...ink1(ink) }), FILL('pstar', { size: num(6, 9), gap: num(40, 70), sizeJ: 40, ...ink1(acc) }), FIN('grain', { amt: 25 })]; break;
      case 'confetti': L = [BG(paper), FILL('pheart', { size: num(6, 11), gap: num(8, 14), rotJ: 180, sizeJ: 45, paint: 'rainbow', paintHow: 'replace' }), FIN('paper', { col: paper, amt: 25 })]; break;
      case 'bokeh': L = [BG(paper, grad(light, paper, 'radial')), FILL('pdot', { size: num(20, 34), gap: num(4, 12), sizeJ: 70, rotJ: 0, op: 35, blend: 'screen', paint: 'linear', scheme: 'custom', stops: [ink, acc], paintHow: 'replace', pAngle: num(0, 359) }), FILL('pdot', { size: num(5, 9), gap: num(16, 26), sizeJ: 60, op: 55, blend: 'screen', ...ink1(ink) })]; break;
      case 'geotiles': { const s = pick([20, 25, 33.4, 40, 50]); L = [BG(paper), FILL(pick(['geotile', 'georose']), { layout: 'grid', size: s, gap: 0, rotJ: 0, sizeJ: 0 }), FIN('paper', { col: paper, amt: 20 })]; break; }   // their own colours (flat paint would fill the backing disc too)
      case 'damask': L = [BG(acc), FILL('geosacred', { layout: 'brick', size: num(26, 40), gap: num(4, 10), rotJ: 0, sizeJ: 0, ...ink1(light) }), FIN('canvas', { amt: 25 })]; break;   // one colour on its own ground: tone on tone
      case 'sunburst': L = [BG(paper, grad(light, paper, 'radial')), Object.assign({ id: id(), type: 'shape', shape: pick(['ellipse', 'flower', 'star']), size: num(34, 56), cx: 100, cy: 100, turn: 0, col: acc, w: 0, fill: true, op: 85, n: num(8, 16), inner: 70 }), PAT('sunburst', { base: 'B2', n: num(16, 30), gap: 40, col: acc, w: 0.6 + r() * 1.4, op: 70 }), FIN('paper', { col: paper, amt: 25 })]; break;
      case 'stripes': L = [BG(paper), PAT('waves', { amp: 0, waves: 1, n: num(10, 22), col: pick([ink, acc]), w: 0.4 + r() * 0.8 }), FIN('paper', { col: paper, amt: 25 })]; break;
      case 'waves': L = [BG(paper, grad(paper, light, 'linear', 90)), PAT('waves', { amp: num(4, 14), waves: num(2, 5), twist: num(-40, 40), n: num(8, 16), col: acc, w: 1 + r() * 1.5 }), FIN('paper', { col: paper, amt: 20 })]; break;
      case 'rings': L = [BG(paper), PAT('rings', { n: num(10, 20), col: pick([ink, acc]), w: 1.2 + r() * 1.3, hue: pick(['one', 'palEach']), paint: 'none', scheme: 'custom', stops: [ink, acc, light] }), FIN('paper', { col: paper, amt: 25 })]; break;
      case 'mosaic': L = [BG(paper), PAT('tiles', { n: num(8, 14), hue: 'palEach', scheme: 'custom', stops: [ink, acc, light], w: 0.6 }), FIN('paper', { col: paper, amt: 20 })]; break;
      case 'marble': L = [BG(pick(['#f4f2ee', '#eceae6', light]), { tex: 'marble', texAmt: num(55, 85), texHow: 'multiply', texScale: num(-40, 40), texSeed: num(1, 999) }), FIN('paper', { col: '#ffffff', amt: 15 })]; break;
      case 'wood': L = [BG(pick(['#c8a27a', '#b5885c', '#d9b98f', '#8b5e3c']), { tex: 'wood', texAmt: num(60, 90), texHow: 'multiply', texScale: num(-30, 30), texSeed: num(1, 999) })]; break;
      case 'linen': L = [BG(pal != null ? light : pick([paper, '#e9dcc4', '#d8c3a0']), { tex: 'linen', texAmt: num(40, 70), texHow: 'multiply', texSeed: num(1, 999) }), FIN(pal != null ? pick(['canvas', 'paper']) : pick(['kraft', 'canvas', 'paper']), { amt: 30 })]; break;   // in a paper pack: the palette's own light colour, no kraft
      default: /* wash */ L = [BG(paper, grad(light, acc, pick(['linear', 'radial']), num(0, 359))), FIN('watercolour', { base: 'B1', amt: num(45, 75) }), FIN('paper', { col: paper, amt: 30 })];
    }
    const rec = { v: 1, name: `${KINDS[kind] || 'Background'}: ${P[4]}`, layers: L };
    if (TILES.includes(kind)) rec.tile = true;
    return rec;
  }
  function mix(seed = 1, count = 12, kind) { const ks = Object.keys(KINDS), out = []; for (let i = 0; i < count; i++) out.push(make(kind && kind !== 'all' ? kind : ks[(seed * 5 + i) % ks.length], seed * 101 + i)); return out; }
  // a digital paper pack: twelve papers in ONE palette (the kinds that take the palette's colours), like the packs sold as sets
  const PACK = ['wash', 'polka', 'ditsy', 'stripes', 'damask', 'waves', 'polka', 'rings', 'mosaic', 'sunburst', 'ditsy', 'linen'];
  function paperPack(seed = 1, pal) { const p = pal != null ? pal : [0, 1, 2, 3, 4, 5, 7, 8, 11][seed % 9]; return PACK.map((k, i) => { const r = make(k, seed * 31 + i, p); r.pal = PAL[p][4]; return r; }); }
  // the listing cover for a paper pack: a title band over the papers scattered in two tilted rows (4:3, like shop listing photos).
  // render = ABDG_compose.render; each paper's ids get their own prefix so gradients and filters of one paper never colour another
  function cover(L, render, o = {}) {
    const pi = PAL.findIndex((p) => p[4] === L[0].pal), [paper, ink, acc, light, name] = o.cols ? [...o.cols, ''] : PAL[pi < 0 ? 0 : pi], W = 400, H = 300, S = 74, n = L.length, per = Math.ceil(n / 2), r = rnd(o.seed || 7);
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); let css = '', cards = '';
    L.forEach((rec, i) => { const a = render(rec, { final: true }), p = 'pp' + i + '-', fix = (t) => t.replace(/\bid="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
      css += fix(a.css || ''); const row = i < per ? 0 : 1, k = row ? i - per : i, cnt = row ? n - per : per, step = Math.min(S * 0.86, (W - 40 - S) / Math.max(1, cnt - 1)), x = W / 2 + (k - (cnt - 1) / 2) * step, y = 146 + row * 92 + (r() - 0.5) * 8, t = (r() - 0.5) * 14;
      cards += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${t.toFixed(1)})"><rect x="${-S / 2 + 1.5}" y="${-S / 2 + 2.5}" width="${S}" height="${S}" fill="#000" opacity="0.22" filter="url(#ppShadow)"/><rect x="${-S / 2 - 2}" y="${-S / 2 - 2}" width="${S + 4}" height="${S + 4}" fill="#fff"/><svg x="${-S / 2}" y="${-S / 2}" width="${S}" height="${S}" viewBox="${a.vb.join(' ')}" preserveAspectRatio="xMidYMid slice" overflow="hidden">${fix(a.body)}</svg></g>`; });
    const title = o.title || `${n} Digital Papers`, sub = o.sub || `${name} collection`, small = o.small || 'Patterns and textures · seamless tiles · 300 DPI · SVG, PNG and JPG';
    const body = `<defs><filter id="ppShadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs><rect width="${W}" height="${H}" fill="${light}"/><rect width="${W}" height="${H}" fill="${paper}" opacity="0.55"/>`
      + `<rect x="0" y="0" width="${W}" height="84" fill="${paper}"/><rect x="0" y="84" width="${W}" height="2" fill="${acc}"/>`
      + `<text x="${W / 2}" y="40" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" fill="${ink}">${esc(title)}</text>`
      + `<text x="${W / 2}" y="60" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${acc}">${esc(sub)}</text>`
      + `<text x="${W / 2}" y="76" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="7.5" letter-spacing="0.6" fill="${ink}" opacity="0.75">${esc(small.toUpperCase())}</text>` + cards;
    return { vb: [0, 0, W, H], css, body };
  }
  // ===================== STUDIO: BW masters + colour maps =====================
  // A studio background is made in GREYS only (texture, light, pattern lines, stamps, a mapped shape with its own texture inside, a print
  // finish). recipe.cmap (a colour ramp, dark → light) turns every grey into a colour, so one master gives endless true colour variations
  // with the same light and depth. The grey levels ARE the design: the ramp only says what colour each level is.
  const RAMPS = { 'Sunset': ['#2b0f3a', '#8e2c5a', '#e2614b', '#f7b267', '#fff1d0'], 'Ocean deep': ['#03141f', '#0b4f6c', '#1f8fa6', '#7fd1d9', '#effafa'], 'Forest': ['#0e1c12', '#24452b', '#557a3d', '#a3b86c', '#f1f0d2'],
    'Berry': ['#1d0618', '#5c1240', '#a3245e', '#e48aa8', '#fde8ef'], 'Gold foil': ['#2a1a05', '#6b4a12', '#b8862b', '#e8c766', '#fff6d6'], 'Rose gold': ['#3a1f1d', '#8a5148', '#c98a7a', '#ecc3b2', '#fff3ec'],
    'Mint cream': ['#12332b', '#2f7a64', '#7cc7a8', '#c9eedc', '#fbfff9'], 'Neon night': ['#07051a', '#3b0a6b', '#c2187a', '#ff6ec7', '#7af7ff'], 'Sepia': ['#1e140b', '#4f3720', '#8c6a45', '#cdb08a', '#f6ecd9'],
    'Teal and coral': ['#0b3c40', '#13706f', '#8fbfa8', '#f29e83', '#ffe9dc'], 'Lavender haze': ['#1f1838', '#4d3e7a', '#8d7cc4', '#c9bdf0', '#f6f2ff'], 'Autumn': ['#2a0d05', '#7a2b0c', '#c45a1a', '#e9a23b', '#fbe6b8'],
    'Ice': ['#0c1a2b', '#2c4f73', '#6f9cc4', '#bcd9ef', '#ffffff'], 'Desert': ['#3a2414', '#8a5a34', '#c98f5b', '#e8c49a', '#fbf1e3'], 'Candy': ['#3d0f4a', '#d6336c', '#ff8fab', '#ffd6a5', '#fdffb6'],
    'Peacock': ['#04161c', '#064e5a', '#0a8f8f', '#5fc9a8', '#d9f2c4'], 'Ink and paper': ['#111111', '#3a3a3a', '#8a8a86', '#d8d6cf', '#faf8f2'], 'Cherry blossom': ['#3b1d2a', '#8c4a64', '#d98fa8', '#f6cfdc', '#fff7fa'],
    'Matcha': ['#1e2610', '#4a5f22', '#8aa24a', '#cfdc9a', '#f8faeb'], 'Royal': ['#0a0f2e', '#1f2f80', '#4d5fc7', '#c9a84a', '#fff4d1'], 'Copper patina': ['#16312e', '#2f6b5f', '#6fae96', '#c27a45', '#f3d4b4'],
    'Coral reef': ['#0d2238', '#1d6e8c', '#ff7f6e', '#ffc2a8', '#fff5ea'], 'Midnight gold': ['#05060f', '#141a3a', '#3a3f72', '#d4af37', '#fff2b8'], 'Pastel rainbow': ['#6c5b7b', '#c06c84', '#f8b195', '#a8e6cf', '#fdfdfd'] };
  const hx = (h, s2, l) => { s2 /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s2 * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  // a harmonious ramp from maths: lightness always climbs (so the light and depth survive), hue drifts (analogous) or swings to its complement near the top
  function randomRamp(seed = 1) { const r = rnd(seed * 4241 + 7), h0 = r() * 360, swing = r() < 0.4 ? 150 + r() * 60 : 30 + r() * 50, sat = 45 + r() * 40;
    return [0, 1, 2, 3, 4].map((i) => hx((h0 + swing * (i / 4) ** 1.6) % 360, Math.max(15, sat - i * 6), 8 + i * 22)); }
  const G = (v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0'); return '#' + n + n + n; };   // a grey: 0 black … 1 white
  const STUDIO = { 'st-veil': 'Studio: veil of light', 'st-medallion': 'Studio: medallion', 'st-heart': 'Studio: heart mapped', 'st-terrazzo': 'Studio: terrazzo', 'st-ripple': 'Studio: ripple light',
    'st-lace': 'Studio: lace', 'st-maze': 'Studio: maze glow', 'st-bloom': 'Studio: bloom', 'st-moon': 'Studio: moon night', 'st-woodcut': 'Studio: woodcut' };
  const STILES = ['st-terrazzo', 'st-lace'];
  function studio(kind, seed = 1, ramp) {
    const r = rnd(seed * 6151 + 29), pick = (a) => a[Math.floor(r() * a.length)], num = (a, b) => a + Math.floor(r() * (b - a + 1)); let n = 0, bid = 'S1'; const id = () => 'S' + (++n);
    const BASE = (g, tex, o = {}) => Object.assign({ id: (bid = id()), type: 'shape', shape: 'canvas', col: G(g), w: 0, fill: true, op: 100 }, tex ? { tex, texAmt: num(45, 80), texHow: 'multiply', texScale: num(-40, 40), texSeed: num(1, 999) } : {}, o);
    const LIGHT = (o = {}) => Object.assign({ id: id(), type: 'shape', shape: 'canvas', col: '#808080', w: 0, fill: true, op: num(45, 75), blend: 'soft-light', paint: 'radial', scheme: 'custom', stops: ['#ffffff', '#000000'], paintHow: 'replace' }, o);
    const SH = (shape, g, o = {}) => Object.assign({ id: id(), type: 'shape', shape, size: num(110, 150), cx: 100, cy: 100, turn: 0, col: G(g), w: 0, fill: true, op: 100, n: num(5, 9), inner: num(45, 75) }, o);
    const STAMP = (fam, g, o = {}) => Object.assign({ id: id(), type: 'fill', base: bid, src: { kind: 'deco', fam, seed: num(1, 99) }, fit: 'inlay', layout: 'scatter', size: 10, gap: 10, rotJ: 40, sizeJ: 40, max: 900, seed: num(1, 999), op: 100, paint: 'flat', scheme: 'custom', pc1: G(g), stops: null, paintHow: 'replace' }, o);
    const LINES = (k, g, o = {}) => Object.assign({ id: id(), type: 'pattern', base: '', kind: k, n: num(10, 20), seed: num(1, 99), col: G(g), w: 0.8 + r() * 1.2, op: num(35, 70), look: 'solid', hue: 'one' }, o);
    const FIN = (look, o = {}) => Object.assign({ id: id(), type: 'finish', look, amt: num(20, 40), scale: 0, wob: 0, seed: num(1, 999) }, o);
    let L;
    switch (kind) {
      case 'st-medallion': { const B0 = BASE(0.3, 'clouds'), S = SH(pick(['flower', 'reuleaux', 'superformula', 'ellipse']), 0.72, { tex: 'marble', texAmt: 55, texHow: 'multiply', texSeed: num(1, 999), n1: 0.6 + r() * 2, n2: 1 + r() * 2, n3: 1 + r() * 2 });
        L = [B0, LINES('rings', 0.6, { n: num(14, 26), op: 45 }), S, STAMP(pick(['geosacred', 'georose', 'geospiro']), 0.95, { base: S.id, layout: 'golden', size: num(10, 16), gap: 3, rotJ: 0, sizeJ: 0, ramp: 'in', sizeTo: 4 }), LIGHT(), FIN('grain')]; break; }
      case 'st-heart': { const B0 = BASE(0.22, 'canvas'), S = SH('heart', 0.78, { size: num(130, 160), cy: 104, tex: 'linen', texAmt: 50, texHow: 'multiply', texSeed: num(1, 999) });
        L = [B0, LINES(pick(['rings', 'sunburst']), 0.55, { op: 40 }), S, STAMP('pheart', 0.98, { base: S.id, layout: 'golden', size: num(7, 11), gap: 2, rotJ: 0, sizeJ: 0, ramp: pick(['in', 'out', 'tunnel']), sizeTo: 2 }), LIGHT(), FIN('paper', { col: '#ffffff' })]; break; }
      case 'st-terrazzo': L = [BASE(0.82, 'grain'), STAMP('pdot', 0.25, { size: num(5, 8), gap: num(10, 16), sizeJ: 80 }), STAMP('pdot', 0.55, { size: num(3, 6), gap: num(8, 12), sizeJ: 80 }), STAMP('psparkle', 0.4, { size: num(4, 7), gap: num(14, 22), rotJ: 180 }), FIN('paper', { col: '#ffffff' })]; break;
      case 'st-ripple': L = [BASE(0.35, 'clouds'), LINES('waves', 0.85, { amp: num(4, 12), waves: num(2, 5), twist: num(-50, 50), n: num(12, 24), op: 55, blend: 'screen' }), LINES('sunburst', 0.9, { n: num(18, 36), gap: 30, op: 25, blend: 'screen' }), LIGHT({ op: 70 }), FIN('grain')]; break;
      case 'st-lace': L = [BASE(0.2, 'linen'), STAMP(pick(['geosacred', 'georose']), 0.85, { layout: 'brick', size: num(24, 36), gap: num(2, 8), rotJ: 0, sizeJ: 0 }), STAMP('pdot', 0.6, { layout: 'grid', size: 2.5, gap: num(14, 20), rotJ: 0, sizeJ: 0 }), FIN('paper', { col: '#ffffff', amt: 20 })]; break;
      case 'st-maze': L = [BASE(0.15, 'clouds'), LINES(pick(['labyrinth', 'hilbert', 'maze']), 0.9, { op: 60, blend: 'screen', w: 1 + r() }), LIGHT({ op: 80, stops: ['#ffffff', '#000000'] }), FIN('grain')]; break;
      case 'st-bloom': { const B0 = BASE(0.4, 'canvas'), S = SH('flower', 0.7, { size: num(140, 170), n: num(5, 8), inner: num(35, 60), tex: 'paper', texAmt: 40, texHow: 'multiply', texSeed: num(1, 999) });
        L = [B0, STAMP(pick(['pflower5', 'pdaisy']), 0.55, { size: num(7, 10), gap: num(8, 12), rotJ: 180 }), S, STAMP('pleaf', 0.92, { base: S.id, layout: 'golden', size: num(6, 9), gap: 2, rotJ: 0, sizeJ: 0, ramp: 'in', sizeTo: 2 }), LIGHT(), FIN('paper', { col: '#ffffff' })]; break; }
      case 'st-moon': { const B0 = BASE(0.12, 'clouds', { paint: 'linear', scheme: 'custom', stops: [G(0.05), G(0.35)], pAngle: 90, paintHow: 'replace' }), M = SH('ellipse', 0.95, { size: num(50, 80), cx: num(55, 145), cy: num(45, 80), tex: 'clouds', texAmt: 45, texHow: 'multiply', texSeed: num(1, 999), relief: 'glow', reliefAmt: 70, reliefCol: '#ffffff' });
        L = [B0, STAMP('psparkle', 0.85, { size: num(2, 4), gap: num(7, 11), sizeJ: 90, rotJ: 45 }), M, LINES('waves', 0.5, { amp: 3, waves: 2, n: 6, op: 40 }), FIN('grain')]; break; }
      case 'st-woodcut': L = [BASE(0.6, 'wood', { texAmt: 85 }), LINES('waves', 0.15, { amp: num(1, 4), waves: num(3, 7), n: num(20, 34), op: 45, w: 0.5 }), LIGHT({ op: 55 }), FIN('grain', { amt: 30 })]; break;
      default: /* st-veil */ L = [BASE(0.3, 'clouds', { texAmt: 85 }), LIGHT({ op: 80 }), STAMP('psparkle', 0.95, { size: num(3, 6), gap: num(14, 24), sizeJ: 80, rotJ: 45, blend: 'screen' }), LINES('spiral', 0.9, { op: 18, blend: 'screen' }), FIN('grain')];
    }
    const names = Object.keys(RAMPS), rname = ramp && typeof ramp === 'string' ? ramp : names[Math.floor(r() * names.length)], stops = Array.isArray(ramp) ? ramp : RAMPS[rname] || RAMPS.Sunset;
    const rec = { v: 1, name: `${STUDIO[kind] || STUDIO['st-veil']}: ${Array.isArray(ramp) ? 'own ramp' : rname}`, layers: L, cmap: stops.slice(), ramp: Array.isArray(ramp) ? 'own ramp' : rname };
    if (STILES.includes(kind)) rec.tile = true;
    return rec;
  }
  // the SAME design in other colours: only the ramp changes (any design works; a colour design is read by its light and dark)
  function recolour(rec, ramp) { const c = JSON.parse(JSON.stringify(rec)), nm = typeof ramp === 'string' ? ramp : 'own ramp', st = Array.isArray(ramp) ? ramp : RAMPS[ramp]; c.cmap = st.slice(); c.ramp = nm; c.name = String(rec.name || 'Design').replace(/: [^:]*$/, '') + ': ' + nm; return c; }
  function variations(rec, count = 12, seed = 1) { const names = Object.keys(RAMPS), out = [], r = rnd(seed * 97 + 3), used = new Set([rec.ramp]);
    while (out.length < count) { if (out.length >= count - 3) { const rr = randomRamp(seed * 13 + out.length); out.push(recolour(rec, rr)); continue; } const nm = names[Math.floor(r() * names.length)]; if (used.has(nm)) { if (used.size >= names.length) used.clear(); continue; } used.add(nm); out.push(recolour(rec, nm)); }
    return out; }
  // ---- a ramp from a picture: the pixels sorted dark → light, cut into n equal bands; each band gives its DOMINANT hue (the
  // chroma-weighted hue bin holding most of it, averaged inside that bin), so a sunset gives plum → coral → gold, not mud.
  // rgba = Uint8ClampedArray (canvas ImageData.data); see-through pixels are left out. → ['#rrggbb', …] (dark first)
  function rampFromPixels(rgba, n = 5) {
    const px = []; for (let i = 0; i < rgba.length; i += 4) { if (rgba[i + 3] < 128) continue; const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2]; px.push([0.2126 * r + 0.7152 * g + 0.0722 * b, r, g, b]); }
    if (px.length < n) return null; px.sort((x, y) => x[0] - y[0]);
    const hex = (v) => '#' + v.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join(''), out = [];
    for (let k = 0; k < n; k++) {
      const band = px.slice(Math.floor(k * px.length / n), Math.max(Math.floor((k + 1) * px.length / n), Math.floor(k * px.length / n) + 1)), bins = Array.from({ length: 13 }, () => ({ w: 0, s: [0, 0, 0], c: 0 }));
      for (const [, r, g, b] of band) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), ch = mx - mn; let bi = 12;   // bin 12 = the greys
        if (ch > 18) { let h = mx === r ? ((g - b) / ch) % 6 : mx === g ? (b - r) / ch + 2 : (r - g) / ch + 4; bi = Math.floor(((h * 60 + 360) % 360) / 30); }
        const B = bins[bi], w = bi === 12 ? 0.6 : 1 + ch / 64; B.w += w; B.c++; B.s[0] += r; B.s[1] += g; B.s[2] += b; }
      const best = bins.reduce((x, y) => (y.w > x.w ? y : x)); out.push(hex(best.s.map((v) => v / best.c)));
    }
    return out; }
  Object.assign(KINDS, STUDIO); STILES.forEach((k) => TILES.push(k));
  const make0 = make; make = function (kind, seed, pal) { return STUDIO[kind] ? studio(kind, seed) : make0(kind, seed, pal); };
  window.ABDG_backgrounds = { kinds: KINDS, tiles: TILES, palettes: PAL.map((p) => p[4]), make, mix, paperPack, cover, studio, studioKinds: STUDIO, ramps: RAMPS, randomRamp, rampFromPixels, recolour, variations };
})();

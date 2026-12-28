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
  function make(kind, seed = 1, pal) {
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
    const pi = PAL.findIndex((p) => p[4] === L[0].pal), [paper, ink, acc, light, name] = PAL[pi < 0 ? 0 : pi], W = 400, H = 300, S = 74, n = L.length, per = Math.ceil(n / 2), r = rnd(o.seed || 7);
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
  window.ABDG_backgrounds = { kinds: KINDS, tiles: TILES, palettes: PAL.map((p) => p[4]), make, mix, paperPack, cover };
})();

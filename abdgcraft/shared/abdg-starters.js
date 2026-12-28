/* abdg-starters.js: showcase Compose designs to start from (★ Starters in Compose; also checked by qa/compose.html).
   Each is a recipe's layers; open one, change anything, keep it. “favourite: …” is the user's own favourite: keep it exactly. */
window.ABDG_starters = {
    'neon: beads, maze, labyrinth, spiral, Hilbert on black': { layers: [
      { id: 'BG', type: 'shape', shape: 'canvas', col: '#05060a', w: 0, fill: true },
      { id: 'H', type: 'shape', shape: 'heart', size: 84, cx: 52, cy: 140, col: '#fff', w: 0, on: false },
      { id: 'F', type: 'shape', shape: 'flower', n: 9, inner: 80, size: 80, cx: 52, cy: 52, col: '#fff', w: 0, on: false },
      { id: 'S', type: 'shape', shape: 'star', n: 6, inner: 55, size: 84, cx: 150, cy: 145, col: '#fff', w: 0, on: false },
      { id: 'D', type: 'shape', shape: 'ellipse', aspect: 100, size: 30, cx: 52, cy: 142, col: '#fff', w: 0, on: false },
      { id: 'M', type: 'pattern', base: '', kind: 'maze', n: 11, seed: 7, w: 0.75, look: 'dots', hue: 'each', cycles: 1, avoid: ['H', 'F', 'S'], avoidGap: 2 },
      { id: 'L', type: 'pattern', base: 'H', kind: 'labyrinth', n: 7, seed: 3, w: 0.8, look: 'dots', hue: 'each', cycles: 1, hue0: 200, glow: true, clipTo: ['D'], clipMode: 'outside' },
      { id: 'P', type: 'pattern', base: 'F', kind: 'spiral', n: 7, w: 0.75, look: 'dots', hue: 'along', cycles: 1.5, hue0: 60 },
      { id: 'Q', type: 'pattern', base: 'S', kind: 'hilbert', n: 5, w: 0.7, look: 'dots', hue: 'along', cycles: 3, hue0: 280, blend: 'screen' },
      { id: 'B', type: 'pattern', base: 'D', kind: 'dotfill', w: 0.55, look: 'dots', hue: 'along', cycles: 0.14, hue0: 50, glow: true },
      { id: 'K', type: 'pattern', base: '', kind: 'koch', n: 4, w: 0.6, look: 'dots', hue: 'one', col: '#fb923c', fade: 'top', fadeAmt: 80 }] },
    'drops, capsule, bead piles, dashed sun rays': { layers: [
      { id: 'BG', type: 'shape', shape: 'canvas', col: '#05060a', w: 0, fill: true },
      { id: 'A', type: 'shape', shape: 'capsule', aspect: 45, size: 110, cx: 45, cy: 95, col: '#2a2f3a', w: 0, fill: true, op: 70 },
      { id: 'Ap', type: 'pattern', base: 'A', kind: 'dotfill', level: 18, w: 0.8, look: 'dots', hue: 'along', cycles: 0.25, hue0: 0 },
      { id: 'D', type: 'shape', shape: 'drop', size: 70, cx: 155, cy: 120, col: '#2a2f3a', w: 0, fill: true, op: 70 },
      { id: 'Dp', type: 'pattern', base: 'D', kind: 'dotfill', level: 25, w: 0.7, look: 'dots', hue: 'one', col: '#ef4444', glow: true },
      { id: 'S', type: 'shape', shape: 'ellipse', aspect: 100, size: 50, cx: 105, cy: 60, col: '#2a2f3a', w: 0, fill: true, op: 70 },
      { id: 'R', type: 'pattern', base: 'S', kind: 'sunburst', n: 8, gap: 16, w: 1, look: 'dots', hue: 'one', col: '#d946ef' },
      { id: 'Sw', type: 'shape', shape: 'heart', size: 60, cx: 105, cy: 160, col: '#fff', w: 0.9, look: 'dashes', hue: 'along', cycles: 1, glow: true }] },
    'paint and texture: gradient, scheme, metal, paper, marble': { layers: [
      { id: 'P', type: 'shape', shape: 'rounded', size: 190, cx: 100, cy: 100, col: '#f5efe2', w: 0, fill: true, tex: 'paper', texAmt: 60 },
      { id: 'H', type: 'shape', shape: 'heart', size: 120, cx: 100, cy: 104, col: '#e11d48', w: 0, fill: true, paint: 'radial', scheme: 'sunset', tex: 'marble', texAmt: 35, texHow: 'overlay' },
      { id: 'S', type: 'spiro', base: 'H', side: 'outside', teeth: 96, gearT: 30, pen: 80, col: '#000', w: 1.2, paint: 'shine', scheme: 'gold', pAngle: 45 },
      { id: 'T', type: 'follow', base: 'H', src: { kind: 'deco', fam: 'pstar', seed: 3 }, n: 14, size: 22, align: 'turn', paint: 'linear', scheme: 'triad', pc1: '#22d3ee', paintHow: 'replace' }] },
    'paint colours along a line: sunset Spirograph, ocean beads': { layers: [
      { id: 'BG', type: 'shape', shape: 'canvas', col: '#0b0d14', w: 0, fill: true },
      { id: 'A', type: 'shape', shape: 'flower', n: 7, inner: 70, size: 170, col: '#fff', w: 0, on: false },
      { id: 'B', type: 'spiro', base: 'A', side: 'inside', teeth: 105, gearT: 40, pen: 85, w: 0.7, hue: 'palAlong', scheme: 'sunset', cycles: 3, glow: true },
      { id: 'C', type: 'pattern', base: 'A', kind: 'rings', n: 4, w: 0.9, look: 'dots', hue: 'palEach', scheme: 'ocean' }] },
    'relief: gold coin bevel, pressed heart, sticker shadows, glow': { layers: [
      { id: 'C', type: 'shape', shape: 'gear', n: 40, inner: 94, size: 176, col: '#ca8a04', w: 0, fill: true, paint: 'shine', scheme: 'gold', pAngle: 30, relief: 'bevel', reliefAmt: 70 },
      { id: 'I', type: 'shape', shape: 'ellipse', aspect: 100, size: 140, col: '#a16207', w: 1.2, fill: false, relief: 'emboss', reliefAmt: 60 },
      { id: 'H', type: 'shape', shape: 'heart', size: 80, cx: 100, cy: 104, col: '#b45309', w: 0, fill: true, paint: 'radial', scheme: 'sunset', relief: 'emboss', reliefAmt: 80 },   // the user’s favourite: keep it
      { id: 'S', type: 'follow', base: 'I', src: { kind: 'deco', fam: 'pstar', seed: 2 }, n: 10, size: 18, align: 'turn', paint: 'flat', pc1: '#fff7d6', relief: 'shadow', reliefAmt: 60 },
      { id: 'G', type: 'shape', shape: 'ellipse', aspect: 100, size: 184, col: '#fde047', w: 0.6, relief: 'glow', reliefAmt: 70, reliefCol: '#facc15' }] },
    'favourite: sunset heart on a gold coin (keep exactly)': { layers: [
      { id: 'C', type: 'shape', shape: 'gear', n: 40, inner: 94, size: 176, col: '#ca8a04', w: 0, fill: true, paint: 'shine', scheme: 'gold', pAngle: 30, relief: 'bevel', reliefAmt: 70 },
      { id: 'I', type: 'shape', shape: 'ellipse', aspect: 100, size: 140, col: '#a16207', w: 1.2, fill: false, relief: 'emboss', reliefAmt: 60 },
      { id: 'H', type: 'shape', shape: 'heart', size: 120, cx: 100, cy: 104, col: '#e11d48', w: 0, fill: true, paint: 'radial', scheme: 'sunset', relief: 'emboss', reliefAmt: 80 },
      { id: 'S', type: 'spiro', base: 'H', side: 'outside', teeth: 96, gearT: 30, pen: 80, col: '#000', w: 1.2, paint: 'shine', scheme: 'gold', pAngle: 45 },
      { id: 'G', type: 'shape', shape: 'ellipse', aspect: 100, size: 184, col: '#fde047', w: 0.6, relief: 'glow', reliefAmt: 70, reliefCol: '#facc15' }] },
    // ---- styles from the reference frames (the art in them can be anything: the arrangement is the style)
    'style: ring with accent groupings (sprays in two corners)': { layers: [
      { id: 'R', type: 'shape', shape: 'ellipse', aspect: 100, size: 150, cx: 100, cy: 100, col: '#c9a227', w: 1.6, paint: 'shine', scheme: 'custom', stops: ['#8a6a12', '#f5d76e', '#b8860b'], pAngle: 35 },
      { id: 'B', type: 'follow', base: 'R', src: { kind: 'deco', fam: 'botleaf', v: { arr: 75 }, seed: 5 }, n: 7, size: 36, from: 50, span: 26, taper: 65, opJ: 40, offset: -4, scatter: 8, rotJ: 30, align: true, turn: 0, twin: 'turn', seed: 3, op: 35, which: 'outer' },
      { id: 'F', type: 'follow', base: 'R', src: { kind: 'deco', fam: 'botleaf', v: { arr: 75 }, seed: 8 }, n: 6, size: 32, from: 53, span: 22, taper: 70, opJ: 30, offset: 2, scatter: 6, rotJ: 20, align: true, turn: 0, twin: 'turn', seed: 9, op: 100, which: 'outer', paint: 'linear', paintHow: 'tint', scheme: 'custom', stops: ['#1f5f55', '#8fc5b3'], pAmt: 70 } ] },
    'style: square line frame, corner bunches': { layers: [
      { id: 'Q', type: 'shape', shape: 'canvas', col: '#ffffff', w: 0, on: false },
      { id: 'K', type: 'shape', shape: 'polygon', n: 4, size: 150, cx: 100, cy: 100, turn: 45, col: '#e2c48a', w: 2.4 },
      { id: 'P', type: 'follow', base: 'K', src: { kind: 'deco', fam: 'peony', seed: 4 }, n: 3, size: 40, from: 0, span: 12, taper: 40, opJ: 15, scatter: 10, rotJ: 40, align: false, twin: 'turn', seed: 4, op: 100, which: 'outer' },
      { id: 'L', type: 'follow', base: 'K', src: { kind: 'deco', fam: 'botleaf', v: { arr: 9 }, seed: 2 }, n: 3, size: 26, from: 2, span: 10, taper: 30, opJ: 30, offset: 10, rotJ: 60, align: true, twin: 'turn', seed: 6, op: 90, which: 'outer' } ] },
    'style: hearts on wavy staffs (top and bottom)': { layers: [
      { id: 'W', type: 'pattern', base: '', kind: 'waves2', n: 4, gap: 5, amp: 9, waves: 1, twist: 35, col: '#dc2626', w: 0.7, look: 'solid', hue: 'one' },
      { id: 'H', type: 'follow', base: 'W', src: { kind: 'svg', name: 'Heart', art: { vb: [0, 0, 24, 24], css: '', body: '<path d="M12 21C5 15.5 2 12.3 2 8.4 2 5.4 4.4 3 7.3 3c1.9 0 3.6 1 4.7 2.6C13.1 4 14.8 3 16.7 3 19.6 3 22 5.4 22 8.4c0 3.9-3 7.1-10 12.6z" fill="#e11d2e"/>' } },
        gap: 230, size: 9, scatter: 4, sizeJ: 35, rotJ: 25, align: false, twin: 'none', seed: 11, which: 'all', op: 100, relief: 'shadow', reliefAmt: 45 } ] },
    'style: music notes on a staff path': { layers: [
      { id: 'W', type: 'pattern', base: '', kind: 'waves', n: 5, gap: 4.5, amp: 16, waves: 1.25, twist: 0, col: '#1e293b', w: 0.45, look: 'solid', hue: 'one' },
      { id: 'N', type: 'follow', base: 'W', src: { kind: 'svg', name: 'Notes', art: { vb: [0, 0, 24, 24], css: '', body: '<path d="M9 3v11.3A3.5 3.5 0 1 0 11 17V8h6v4.3A3.5 3.5 0 1 0 19 15V3z" fill="#1e293b"/>' } },
        gap: 300, size: 13, scatter: 10, sizeJ: 25, rotJ: 12, align: false, twin: 'none', seed: 5, which: 'all', op: 100, paint: 'rainbow', paintHow: 'replace' } ] },
    'style: mosaic tiles fading out across': { layers: [
      { id: 'T', type: 'pattern', base: '', kind: 'tiles', gap: 10, level: 72, seed: 4, w: 1.4, look: 'solid', hue: 'palAlong', cycles: 1, scheme: 'custom', stops: ['#f4b6d2', '#b38ddf', '#5b6ee8', '#2fb8f0'] } ] },
    'style: jigsaw puzzle in a heart': { layers: [
      { id: 'H', type: 'shape', shape: 'heart', size: 176, cx: 100, cy: 104, col: '#fde68a', w: 0, fill: true, paint: 'radial', scheme: 'custom', stops: ['#fff7d6', '#fbbf24'] },
      { id: 'J', type: 'pattern', base: 'H', kind: 'jigsaw', n: 7, seed: 12, col: '#7c2d12', w: 0.7, look: 'solid', hue: 'one' } ] },
    'style: art nouveau rings, circle chain, corners': { layers: [
      { id: 'O', type: 'shape', shape: 'ellipse', aspect: 100, size: 192, cx: 100, cy: 100, col: '#111', w: 2.2 },
      { id: 'O2', type: 'shape', shape: 'ellipse', aspect: 100, size: 184, cx: 100, cy: 100, col: '#111', w: 0.8 },
      { id: 'I', type: 'shape', shape: 'ellipse', aspect: 100, size: 112, cx: 100, cy: 100, col: '#111', w: 2.2 },
      { id: 'M', type: 'shape', shape: 'ellipse', aspect: 100, size: 148, cx: 100, cy: 100, col: '#111', w: 0, on: false },
      { id: 'C', type: 'follow', base: 'M', src: { kind: 'svg', name: 'Ring', art: { vb: [0, 0, 24, 24], css: '', body: '<circle cx="12" cy="12" r="11" fill="none" stroke="#111" stroke-width="0.9"/>' } }, n: 12, size: 34, align: true, twin: 'none', seed: 1, which: 'outer', op: 100 },
      { id: 'S', type: 'follow', base: 'M', src: { kind: 'deco', fam: 'botleaf', v: { arr: 84 }, seed: 3, mode: 'bw' }, n: 12, size: 24, from: 4.2, align: true, turn: 90, twin: 'none', seed: 2, which: 'outer', op: 100 },
      { id: 'Q', type: 'shape', shape: 'canvas', col: '#111', w: 0, on: false },
      { id: 'K', type: 'follow', base: 'Q', src: { kind: 'deco', fam: 'sakura', seed: 7, mode: 'bw' }, n: 3, size: 24, from: 0, span: 6, offset: -13, taper: 40, align: false, rotJ: 40, twin: 'four', seed: 3, which: 'outer', op: 100 } ] },
    'style: calligraphy flourish frame': { layers: [
      { id: 'Q', type: 'shape', shape: 'rounded', size: 150, cx: 100, cy: 100, col: '#111', w: 0.8 },
      { id: 'S', type: 'follow', base: 'Q', src: { kind: 'svg', name: 'Scroll', art: { vb: [0, 0, 48, 24], css: '', body: '<path d="M24 20C18 20 8 18 6 11 4 4 13 3 14 9 15 14 9 14 9 10M24 20C30 20 40 18 42 11 44 4 35 3 34 9 33 14 39 14 39 10M24 20C22 14 22 8 24 2 26 8 26 14 24 20M2 21H46" fill="none" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>' } }, n: 4, size: 52, offset: 9, align: true, turn: 0, twin: 'none', seed: 1, which: 'outer', op: 100 },
      { id: 'K', type: 'follow', base: 'Q', src: { kind: 'svg', name: 'Curl', art: { vb: [0, 0, 24, 24], css: '', body: '<path d="M4 20C4 10 10 4 20 4M4 20C10 20 14 16 14 12 14 8 10 8 9 11M20 4C20 10 16 14 12 14" fill="none" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>' } }, n: 4, size: 26, from: 12.5, offset: 6, align: true, turn: -45, twin: 'none', seed: 1, which: 'outer', op: 100 },
      { id: 'G', type: 'shape', shape: 'rounded', size: 128, cx: 100, cy: 100, col: '#111', w: 0.6, look: 'dashes' } ] },
    'style: palm fronds from the corners': { layers: [
      { id: 'Q', type: 'shape', shape: 'canvas', col: '#fff', w: 0, on: false },
      { id: 'P', type: 'follow', base: 'Q', src: { kind: 'deco', fam: 'leaf1', v: { type: 67, lobes: 100, wide: -100, len: 100 }, seed: 6 }, n: 2, size: 120, from: 97, span: 6, offset: -34, taper: 20, opJ: 30, align: true, turn: 100, rotJ: 30, twin: 'four', seed: 8, which: 'outer', op: 100, paint: 'linear', paintHow: 'tint', scheme: 'custom', stops: ['#14532d', '#65a30d'], pAmt: 75 } ] },
    'style: flower pile from the bottom, gold ring': { layers: [
      { id: 'E', type: 'shape', shape: 'ellipse', aspect: 100, size: 186, cx: 100, cy: 100, col: '#111', w: 0, on: false },
      { id: 'D', type: 'pattern', base: 'E', kind: 'dotfill', n: 9, level: 34, seed: 3, w: 0, on: false },
      { id: 'F', type: 'follow', base: 'D', src: { kind: 'deco', fam: 'sakura', seed: 4 }, size: 30, sizeJ: 35, rotJ: 180, opJ: 15, scatter: 4, twin: 'none', seed: 5, which: 'all', op: 100 },
      { id: 'R', type: 'shape', shape: 'ellipse', aspect: 100, size: 150, cx: 100, cy: 92, col: '#c9a227', w: 1.6, paint: 'shine', scheme: 'custom', stops: ['#8a6a12', '#f5d76e', '#b8860b'] } ] },
    'style: paw trail on a wavy path': { layers: [
      { id: 'W', type: 'pattern', base: '', kind: 'waves', n: 1, amp: 34, waves: 1, seed: 1, col: '#ccc', w: 0, look: 'solid', hue: 'one', on: false },
      { id: 'P', type: 'follow', base: 'W', src: { kind: 'deco', fam: 'paw', v: { animal: 7 }, seed: 1 }, gap: 170, size: 26, offset: 0, align: true, turn: 90, alt: 1, twin: 'none', seed: 1, which: 'all', op: 100 },
      { id: 'H', type: 'shape', shape: 'heart', size: 60, cx: 100, cy: 48, col: '#e11d48', w: 0, fill: true, paint: 'radial', scheme: 'custom', stops: ['#fb7185', '#be123c'], relief: 'bevel', reliefAmt: 50 },
      { id: 'C', type: 'follow', base: 'H', src: { kind: 'deco', fam: 'paw', v: { animal: 13 }, seed: 2 }, n: 9, size: 13, offset: 9, align: true, turn: 90, twin: 'none', seed: 2, which: 'outer', op: 100 } ] },
    'style: ring of hands round a handshake': { layers: [
      { id: 'R', type: 'shape', shape: 'ellipse', aspect: 100, size: 150, cx: 100, cy: 100, col: '#94a3b8', w: 0.8, look: 'dashes' },
      { id: 'H', type: 'follow', base: 'R', src: { kind: 'deco', fam: 'hand', v: { gesture: 75, tone: 0, style: 0 }, seed: 9 }, n: 10, size: 36, offset: 10, align: true, turn: 0, rotJ: 0, twin: 'none', seed: 4, which: 'outer', op: 100 },
      { id: 'S', type: 'art', src: { kind: 'deco', fam: 'hand', v: { gesture: 94, tone: 43, style: 33 }, seed: 3 }, size: 120, cx: 100, cy: 100, turn: 0, show: true } ] },
    'style: ornate corners and mid-side sprays, double frame': { layers: [
      { id: 'Q', type: 'shape', shape: 'rounded', size: 164, cx: 100, cy: 100, col: '#a16207', w: 1.4, paint: 'shine', scheme: 'custom', stops: ['#7a5a00', '#f5d76e', '#a16207'] },
      { id: 'Q2', type: 'shape', shape: 'rounded', size: 154, cx: 100, cy: 100, col: '#a16207', w: 0.5 },
      { id: 'K', type: 'follow', base: 'Q', src: { kind: 'svg', name: 'Corner curl', art: { vb: [0, 0, 24, 24], css: '', body: '<path d="M4 20C4 10 10 4 20 4M4 20C10 20 14 16 14 12 14 8 10 8 9 11M20 4C20 10 16 14 12 14M4 20C2 14 0 12 1 9M20 4C14 2 12 0 9 1" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="round"/><path d="M12 14C9 17 6 18 4 20 7 19 10 18 12 14Z" fill="#111"/>' } }, n: 4, size: 40, from: 12.5, offset: 4, align: true, turn: -45, twin: 'none', seed: 1, which: 'outer', op: 100, paint: 'shine', paintHow: 'replace', scheme: 'custom', stops: ['#7a5a00', '#f5d76e', '#a16207'] },
      { id: 'M', type: 'follow', base: 'Q2', src: { kind: 'deco', fam: 'botleaf', v: { arr: 84 }, seed: 3 }, n: 4, size: 30, offset: -10, align: true, turn: 90, twin: 'none', seed: 2, which: 'outer', op: 100, paint: 'linear', paintHow: 'tint', scheme: 'custom', stops: ['#7a5a00', '#d4a017'], pAmt: 85 } ] },
    'style: engraved compass rose with accent sprays': { layers: [
      { id: 'C', type: 'art', src: { kind: 'deco', fam: 'compass', v: { look: 100, points: 100, letters: 100 }, seed: 1 }, size: 160, cx: 100, cy: 100, turn: 0, show: true },
      { id: 'R', type: 'shape', shape: 'ellipse', aspect: 100, size: 178, cx: 100, cy: 100, col: '#2b2118', w: 0, on: false },
      { id: 'S', type: 'follow', base: 'R', src: { kind: 'deco', fam: 'botleaf', v: { arr: 84 }, seed: 4, mode: 'bw' }, n: 5, size: 30, from: 55, span: 18, taper: 60, opJ: 20, rotJ: 20, align: true, twin: 'turn', seed: 3, which: 'outer', op: 100 } ] },
    'style: sundial on a gold coin': { layers: [
      { id: 'G', type: 'shape', shape: 'gear', n: 48, inner: 95, size: 186, cx: 100, cy: 100, col: '#b8860b', w: 0, fill: true, paint: 'shine', scheme: 'custom', stops: ['#7a5a00', '#f5d76e', '#b8860b'], pAngle: 30, relief: 'bevel', reliefAmt: 60 },
      { id: 'D', type: 'art', src: { kind: 'deco', fam: 'compass', v: { look: 83 }, seed: 1 }, size: 170, cx: 100, cy: 100, turn: 0, show: true } ] },

    'travel: postage stamp with a cancellation': { layers: [
      { id: 'P', type: 'finish', look: 'aged', amt: 35, col: '#f1e6cc', seed: 4 },
      { id: 'S', type: 'shape', shape: 'stamp', size: 128, aspect: 125, n: 9, cx: 92, cy: 104, col: '#fbf3dc', w: 0, fill: true },
      { id: 'S1', type: 'shape', shape: 'stamp', size: 128, aspect: 125, n: 9, cx: 92, cy: 104, col: '#b9a37a', w: 0.6 },
      { id: 'IN', type: 'shape', shape: 'rounded', size: 100, aspect: 100, cx: 92, cy: 100, col: '#1f4e79', w: 0, fill: true },
      { id: 'A', type: 'art', src: { kind: 'deco', fam: 'pairplane', seed: 3 }, size: 54, cx: 92, cy: 92, turn: -12 },
      { id: 'V', type: 'text', text: '45', font: 'Cinzel', fsize: 14, bold: true, cx: 66, cy: 70, col: '#fbf3dc' },
      { id: 'T', type: 'text', text: 'AIR MAIL', font: 'Cinzel', fsize: 9, bold: true, cx: 92, cy: 134, col: '#fbf3dc' },
      { id: 'LP', type: 'finish', look: 'letterpress', base: 'IN', amt: 45 },
      { id: 'CR', type: 'shape', shape: 'ellipse', aspect: 100, size: 58, cx: 150, cy: 52, col: '#26262c', w: 1.1 },
      { id: 'CT', type: 'text', text: '• PORT ORELLA • 27 DEC •', font: 'Cinzel', fsize: 7.5, bold: true, base: 'CR', side: 'in', col: '#26262c' },
      { id: 'CB', type: 'shape', shape: 'capsule', aspect: 34, size: 120, cx: 132, cy: 62, turn: 90, col: '#000', w: 0, on: false },
      { id: 'CW', type: 'pattern', base: '', kind: 'waves', n: 22, seed: 2, col: '#26262c', w: 1.1, look: 'solid', hue: 'one' , clipTo: ['CB'] },
      { id: 'IK', type: 'finish', look: 'riso', base: 'CR', amt: 55 } ] },
    'travel: passport stamp (arrival)': { layers: [
      { id: 'P', type: 'finish', look: 'paper', amt: 45, col: '#efe9dc', seed: 2 },
      { id: 'O', type: 'shape', shape: 'ellipse', aspect: 70, size: 184, col: '#a3122a', w: 2.2 },
      { id: 'O2', type: 'shape', shape: 'ellipse', aspect: 64, size: 164, col: '#a3122a', w: 0.9 },
      { id: 'T', type: 'text', text: 'ARRIVED • REPUBLIC OF VALMORA •', font: 'Cinzel', fsize: 9, bold: true, base: 'O2', side: 'in', col: '#a3122a' },
      { id: 'D', type: 'text', text: '27 DEC 2026', font: 'Cinzel', fsize: 10, bold: true, cx: 100, cy: 116, col: '#a3122a' },
      { id: 'A', type: 'art', src: { kind: 'deco', fam: 'pairplane', seed: 1 }, size: 26, cx: 100, cy: 90, turn: 0 },
      { id: 'R1', type: 'finish', look: 'riso', base: 'O', amt: 60, wob: 10 },
      { id: 'R2', type: 'finish', look: 'chalk', base: 'T', amt: 35 } ] },
    'travel: luggage tag': { layers: [
      { id: 'TG', type: 'shape', shape: 'tag', size: 170, aspect: 52, col: '#c49a6c', w: 0, fill: true },
      { id: 'TG1', type: 'shape', shape: 'tag', size: 170, aspect: 52, col: '#7a5530', w: 0.8 },
      { id: 'K', type: 'finish', look: 'canvas', amt: 30, col: '#ffffff' },
      { id: 'H', type: 'shape', shape: 'ellipse', aspect: 100, size: 14, cx: 34, cy: 100, col: '#fff', w: 0, fill: true },
      { id: 'H2', type: 'shape', shape: 'ellipse', aspect: 100, size: 20, cx: 34, cy: 100, col: '#7a5530', w: 2.5 },
      { id: 'B', type: 'shape', shape: 'rounded', size: 96, aspect: 100, cx: 118, cy: 100, col: '#7a1f1f', w: 0, fill: true, turn: 0 },
      { id: 'T', type: 'text', text: 'PRIORITY', font: 'Cinzel', fsize: 15, bold: true, cx: 118, cy: 96, col: '#f8ecd3' },
      { id: 'T2', type: 'text', text: 'VLM • 0427', font: 'Cinzel', fsize: 8, bold: true, cx: 118, cy: 112, col: '#f8ecd3' },
      { id: 'LP', type: 'finish', look: 'letterpress', base: 'B', amt: 55 } ] },
    'travel: sticker from the seaside': { layers: [
      { id: 'SC', type: 'shape', shape: 'flower', n: 24, inner: 92, size: 176, col: '#fff', w: 0, fill: true },
      { id: 'C', type: 'shape', shape: 'ellipse', aspect: 100, size: 150, col: '#0e7490', w: 0, fill: true },
      { id: 'R', type: 'shape', shape: 'ellipse', aspect: 100, size: 118, col: '#fde68a', w: 1.2 },
      { id: 'T', type: 'text', text: 'GREETINGS FROM SUNNYCOVE', font: 'Cinzel', fsize: 11, bold: true, base: 'R', side: 'out', col: '#fff7d6' },
      { id: 'SUN', type: 'art', src: { kind: 'deco', fam: 'psun', seed: 2 }, size: 44, cx: 100, cy: 80 },
      { id: 'SB', type: 'art', src: { kind: 'deco', fam: 'psailboat', seed: 2 }, size: 50, cx: 100, cy: 112 },
      { id: 'WB', type: 'shape', shape: 'capsule', aspect: 30, size: 100, cx: 100, cy: 140, turn: 90, col: '#000', w: 0, on: false },
      { id: 'W', type: 'pattern', base: 'R', kind: 'waves', n: 18, seed: 3, col: '#a5f3fc', w: 1, look: 'solid', hue: 'one', clipTo: ['WB'] },
      { id: 'G', type: 'finish', look: 'grain', amt: 25 } ] },
    'travel: express ticket': { layers: [
      { id: 'K', type: 'shape', shape: 'ticket', size: 184, aspect: 46, inner: 26, col: '#f4d35e', w: 0, fill: true },
      { id: 'K1', type: 'shape', shape: 'ticket', size: 172, aspect: 40, inner: 26, col: '#7a1f1f', w: 0.8 },
      { id: 'T', type: 'text', text: 'ADMIT ONE', font: 'Cinzel', fsize: 20, bold: true, cx: 100, cy: 96, col: '#7a1f1f' },
      { id: 'T2', type: 'text', text: '★ COASTAL EXPRESS ★ No 0427 ★', font: 'Cinzel', fsize: 7.5, bold: true, cx: 100, cy: 116, col: '#7a1f1f' },
      { id: 'D', type: 'finish', look: 'dots', amt: 30, scale: 0 },
      { id: 'LP', type: 'finish', look: 'letterpress', base: 'T', amt: 45 } ] },
    'travel: seamless paper of stamps (tile)': { tile: true, layers: [
      { id: 'P', type: 'finish', look: 'aged', amt: 30, col: '#f1e6cc', seed: 9 },
      { id: 'F', type: 'fill', src: { kind: 'deco', fam: 'pstamp', seed: 2 }, fit: 'inlay', layout: 'scatter', size: 40, gap: 25, rotJ: 25, max: 200, seed: 4 },
      { id: 'F2', type: 'fill', src: { kind: 'deco', fam: 'pairplane', seed: 2 }, fit: 'inlay', layout: 'scatter', size: 18, gap: 160, rotJ: 40, max: 60, seed: 8 } ] },
};

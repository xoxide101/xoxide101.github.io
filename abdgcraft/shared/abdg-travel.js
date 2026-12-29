/* abdg-travel.js: the travel set as maths. ABDG_travel.make(kind, seed) gives a Compose recipe (every layer editable):
   postage stamps, cancellations, passport stamps, luggage tags, hotel labels, seaside stickers, tickets, boarding passes,
   airmail envelopes, wax seals, visa pages, customs labels. Place names, codes, dates, palettes, pictures, shapes and finishes
   all come from the seed (the same seed: the same piece). Names are made up from syllables: no real brands or places.
   ABDG_travel.kinds = { id: label }; ABDG_travel.mix(seed, n) = n pieces of mixed kinds. */
(function () {
  'use strict';
  const rnd = (s) => { let a = (s * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
  const KINDS = { postage: 'Postage stamp', postmark: 'Postmark', passport: 'Passport stamp', tag: 'Luggage tag', hotel: 'Hotel label', sticker: 'Travel sticker', ticket: 'Ticket', boarding: 'Boarding pass', airmail: 'Airmail envelope', seal: 'Wax seal', visa: 'Visa page', customs: 'Customs label', metro: 'Metro ticket (route map)', cruise: 'Cruise deck pass', patch: 'Embroidered patch', postcard: 'Postcard back', sheet: 'Sheet of four stamps' };
  const A = ['Val', 'Mor', 'Sun', 'Or', 'Lan', 'Bel', 'Cas', 'Mar', 'Ri', 'Tor', 'Ven', 'Ash', 'Cor', 'Del', 'Fen', 'Hal', 'Kes', 'Lir', 'Nor', 'Pel', 'Quin', 'Sar', 'Tav', 'Ul', 'Zan', 'Ely', 'Isa', 'Bra', 'Cal', 'Dun'];
  const B = ['ora', 'mora', 'cove', 'ella', 'haven', 'stad', 'ford', 'mar', 'ia', 'ino', 'aro', 'ville', 'port', 'bury', 'holm', 'esse', 'anta', 'wick', 'mere', 'osa'];
  const PICS = { air: ['pairplane', 'pglobe', 'pcompass', 'pmappin', 'psuitcase'], sea: ['psailboat', 'pseashell', 'psun', 'pbeachumbrella', 'pwave', 'psunhat'], land: ['ptrain', 'pcar', 'pbicycle', 'pfoldmap', 'ptent', 'pcampfire', 'pcamera'], nature: ['pbird', 'pbutterfly', 'pflower5', 'psunflower', 'ptree2', 'pcactus', 'pmoon', 'prainbow', 'pdove', 'pleaf'] };
  const ALL = [].concat(...Object.values(PICS));
  const PAL = [   // ink, paper, accent, light
    ['#1d3f8f', '#f7f1e3', '#c8102e', '#fbf3dc'], ['#7a1f1f', '#f4ead5', '#2f6b4f', '#fde68a'], ['#0e4a7a', '#fdfcf8', '#f59e0b', '#e0f2fe'], ['#2f6b4f', '#eef3ea', '#7a1f6e', '#fef9c3'],
    ['#5b2a86', '#f5f0fa', '#0f766e', '#fde68a'], ['#26262c', '#efe9dc', '#a3122a', '#f8ecd3'], ['#0e7490', '#fff7ed', '#ea580c', '#fef3c7'], ['#7c2d12', '#fdf2e9', '#155e75', '#fde68a'],
    ['#14532d', '#f0fdf4', '#b45309', '#fef9c3'], ['#831843', '#fdf2f8', '#1e3a8a', '#fce7f3']];
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const FONTS = ['Cinzel', 'Cinzel', 'Cinzel'];   // the bundled serif reads as print; more come with the Font Vault

  function kit(seed) { const r = rnd(seed * 7919 + 3), pick = (L) => L[Math.floor(r() * L.length)], name = () => pick(A) + pick(B);
    const place = name(), land = name(), code = (place.slice(0, 2) + place.slice(-1)).toUpperCase(), code2 = (() => { const n2 = name(); return (n2.slice(0, 2) + n2.slice(-1)).toUpperCase(); })();
    const d = 1 + Math.floor(r() * 28), m = Math.floor(r() * 12), y = 2026 + Math.floor(r() * 2), date = `${d} ${MON[m]} ${y}`, sdate = `${String(d).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${String(y).slice(2)}`;
    const P = pick(PAL), title = pick(['REPUBLIC OF', 'KINGDOM OF', 'ISLES OF', 'FREE STATE OF', 'PRINCIPALITY OF']) + ' ' + land.toUpperCase();
    return { r, pick, place, land, code, code2, date, sdate, P, title, font: pick(FONTS), pic: () => pick(ALL), num: (a, b) => a + Math.floor(r() * (b - a + 1)) }; }
  const art = (fam, seed, o) => ({ type: 'art', src: { kind: 'deco', fam, seed }, ...o });
  const T = (text, o) => ({ type: 'text', text, font: 'Cinzel', bold: true, ...o });
  const S = (shape, o) => ({ type: 'shape', shape, w: 0, ...o });
  const F = (look, o) => ({ type: 'finish', look, ...o });
  // No background by default: the paper under a piece (paper, aged, kraft, canvas finishes; a canvas shape) and the grain or dots over all of it
  // stay in the recipe but switched off (ground: true), so a piece is a see-through template; { ground: true } keeps them on
  const GROUND = ['paper', 'aged', 'kraft', 'canvas', 'grain', 'dots'];
  const isGround = (L) => (L.type === 'finish' && GROUND.includes(L.look || 'paper') && !L.base) || (L.type === 'shape' && L.shape === 'canvas');
  const ids = (L, o) => L.map((x, i) => { const y = { id: x.id || 'L' + i, ...x }; if (!(o && o.ground) && isGround(y)) { y.on = false; y.ground = true; } return y; });

  const MAKE = {
    postage(k, s) { const [ink, paper, acc, lt] = k.P, asp = k.pick([120, 125, 82, 100]), wide = asp < 100, val = k.pick(['5', '10', '25', '45', '60', '1½', '2', '75']);
      return [F('aged', { amt: k.num(15, 45), col: '#f1e6cc', seed: k.num(1, 99) }), S('stamp', { id: 'ST', size: 140, aspect: asp, n: k.num(8, 12), col: paper, fill: true }), S('stamp', { size: 140, aspect: asp, n: 0, col: '#b9a37a', w: 0.5, on: false }),
        S('rect', { id: 'IN', size: 108, aspect: asp - 4, inner: k.pick([0, 6, 14]), col: k.r() < 0.5 ? ink : acc, fill: true }), art(k.pic(), k.num(1, 9), { size: wide ? 46 : 58, cx: 100, cy: 94, turn: k.num(-15, 15) }),
        T(val, { fsize: 14, cx: wide ? 56 : 64, cy: wide ? 82 : 68, col: lt }), T(k.land.toUpperCase(), { fsize: 8, cx: 100, cy: wide ? 124 : 136, col: lt }), F('letterpress', { base: 'IN', amt: k.num(30, 65) }),
        ...(k.r() < 0.7 ? MAKE.postmark(k, s, { cx: 150, cy: 52, size: 54 }) : [])]; },
    postmark(k, s, at) { const o = at || { cx: 100, cy: 100, size: 120 }, ink = '#26262c', sc = o.size / 120;
      return [...(at ? [] : [F('paper', { amt: 35, col: '#efe9dc', seed: k.num(1, 99) })]), S('ellipse', { id: 'PM', aspect: 100, size: o.size, cx: o.cx, cy: o.cy, col: ink, w: 1.2 * Math.max(0.7, sc) }),
        S('ellipse', { id: 'PM2', aspect: 100, size: o.size * 0.62, cx: o.cx, cy: o.cy, col: ink, w: 0.6, on: k.r() < 0.5 }),
        T(`• ${k.place.toUpperCase()} • ${k.date.slice(0, 6)} •`, { fsize: 9 * sc, base: 'PM', side: 'in', col: ink }), T(k.sdate, { fsize: 11 * sc, cx: o.cx, cy: o.cy + 4 * sc, col: ink }),
        S('capsule', { id: 'WB', aspect: 34, size: o.size * 2.1, cx: o.cx - o.size * 0.15, cy: o.cy, turn: 90, col: '#000', on: false }),
        { type: 'pattern', base: '', kind: 'waves', n: k.num(18, 26), seed: k.num(1, 9), col: ink, w: 1, look: 'solid', hue: 'one', clipTo: ['WB'] }, F('riso', { base: 'PM', amt: k.num(35, 65) })]; },
    passport(k) { const [ink] = k.P, col = k.inSet ? k.P[2] : k.pick(['#a3122a', '#1d3f8f', '#2f6b4f', '#7a1f6e', '#9a3412']), shp = k.pick(['ellipse', 'rect', 'ellipse', 'stamp', 'polygon']), asp = shp === 'ellipse' ? k.num(62, 100) : k.num(60, 80), turn = k.num(-18, 18);
      const base = { size: 176, aspect: asp, n: shp === 'polygon' ? 8 : 14, inner: shp === 'rect' ? 12 : 45, turn, col, fill: false };
      return [F('paper', { amt: 40, col: '#efe9dc', seed: k.num(1, 99) }), S(shp, { id: 'O', ...base, w: 2.2 }), S(shp, { id: 'O2', ...base, size: 154, aspect: asp - 4, w: 0.8 }),
        T(`${k.pick(['ARRIVED', 'DEPARTED', 'ENTRY', 'ADMITTED'])} • ${k.title} •`, { fsize: 7.5, base: 'O2', side: 'in', col }), art(k.pick(PICS.air.concat(PICS.land)), k.num(1, 9), { size: 24, cx: 100, cy: 90 }),
        T(k.date, { fsize: 10, cx: 100, cy: 116, col, turn }), T(k.code + ' ' + k.num(10, 99), { fsize: 6, cx: 100, cy: 130, col, turn }), F('riso', { base: 'O', amt: k.num(40, 70), wob: k.num(0, 15) }), F('chalk', { base: 'O2', amt: k.num(15, 40) })]; },
    tag(k) { const [ink, paper, acc, lt] = k.P, card = k.inSet ? paper : k.pick(['#c49a6c', '#e8d5b0', '#f4ead5', '#d6b98c']);
      return [F('canvas', { amt: 25, col: '#fff' }), S('tag', { id: 'TG', size: 176, aspect: k.num(46, 58), col: card, fill: true }), S('tag', { size: 176, aspect: 52, col: '#7a5530', w: 0.8, on: false }),
        S('ellipse', { aspect: 100, size: 14, cx: 30, cy: 100, col: '#fff', fill: true }), S('ellipse', { aspect: 100, size: 21, cx: 30, cy: 100, col: '#7a5530', w: 2.5 }),
        S('rect', { id: 'B', size: 108, aspect: 62, inner: k.pick([4, 10, 20]), cx: 118, cy: 100, col: k.r() < 0.5 ? ink : acc, fill: true }),
        T(k.pick(['PRIORITY', 'FRAGILE', 'EXPRESS', 'TRANSIT', 'FIRST CLASS', 'HEAVY']), { fsize: 13, cx: 118, cy: 97, col: lt }), T(`${k.code} → ${k.code2} • ${k.num(1000, 9999)}`, { fsize: 7, cx: 118, cy: 112, col: lt }),
        F('letterpress', { base: 'B', amt: k.num(35, 65) })]; },
    hotel(k) { const [ink, paper, acc, lt] = k.P, shp = k.pick(['ellipse', 'flower', 'stamp', 'rect', 'polygon']), n = shp === 'flower' ? k.num(16, 30) : shp === 'polygon' ? k.pick([6, 8]) : 10;
      return [S(shp, { id: 'H', size: 184, aspect: shp === 'ellipse' ? k.num(66, 100) : 100, n, inner: shp === 'flower' ? 90 : 10, col: ink, fill: true }),
        S('ellipse', { id: 'R', aspect: 100, size: 126, col: lt, w: 1.2 }), T(`HOTEL ${k.place.toUpperCase()}`, { fsize: 11, base: 'R', side: 'out', col: lt }),
        art(k.pick(PICS.sea.concat(PICS.nature)), k.num(1, 9), { size: 56, cx: 100, cy: 92 }), T(k.land.toUpperCase(), { fsize: 9, cx: 100, cy: 134, col: lt }),
        S('rect', { id: 'BN', size: 120, aspect: 16, inner: 30, cx: 100, cy: 152, col: acc, fill: true }), T(`EST. ${k.num(1890, 1960)}`, { fsize: 6.5, cx: 100, cy: 154, col: lt }), F('grain', { amt: k.num(15, 35) })]; },
    sticker(k) { const [ink, paper, acc, lt] = k.P, edge = k.pick(['flower', 'ellipse', 'gear', 'star']);
      return [S(edge, { size: 180, n: edge === 'star' ? k.num(18, 28) : k.num(18, 32), inner: edge === 'star' ? 90 : 92, aspect: 100, col: '#fff', fill: true }), S('ellipse', { id: 'C', aspect: 100, size: 152, col: ink, fill: true }),
        S('ellipse', { id: 'R', aspect: 100, size: 120, col: lt, w: 1.2 }), T(`${k.pick(['GREETINGS FROM', 'VISIT', 'SUMMER IN', 'SOUVENIR OF', 'WISH YOU WERE IN'])} ${k.place.toUpperCase()}`, { fsize: 10, base: 'R', side: 'out', col: lt }),
        art(k.pick(PICS.sea), k.num(1, 9), { size: 40, cx: 100, cy: 80 }), art(k.pick(PICS.sea.concat(PICS.nature)), k.num(1, 9), { size: 46, cx: 100, cy: 114 }),
        S('capsule', { id: 'WB', aspect: 30, size: 100, cx: 100, cy: 142, turn: 90, col: '#000', on: false }), { type: 'pattern', base: 'R', kind: 'waves', n: 18, seed: k.num(1, 9), col: acc, w: 1, look: 'solid', hue: 'one', clipTo: ['WB'] }, F('grain', { amt: k.num(15, 35) })]; },
    ticket(k) { const [ink, paper, acc, lt] = k.P, card = k.inSet ? lt : k.pick(['#f4d35e', '#fca5a5', '#a7f3d0', '#bfdbfe', '#fde68a', '#f5d0fe']);
      return [S('ticket', { size: 184, aspect: k.num(40, 50), inner: k.num(18, 32), col: card, fill: true }), S('ticket', { id: 'K1', size: 172, aspect: 40, inner: 26, col: ink, w: 0.8 }),
        T(k.pick(['ADMIT ONE', 'ONE WAY', 'RETURN', 'DAY PASS', 'DECK CLASS']), { id: 'TT', fsize: 18, cx: 100, cy: 96, col: ink }),
        T(`★ ${k.pick(['COASTAL', 'MOUNTAIN', 'NIGHT', 'LAKESIDE', 'ISLAND'])} ${k.pick(['EXPRESS', 'FERRY', 'LINE', 'RAILWAY', 'TRAM'])} ★ No ${k.num(1000, 9999)} ★`, { fsize: 7, cx: 100, cy: 116, col: ink }),
        F(k.pick(['dots', 'grain']), { amt: k.num(20, 35) }), F('letterpress', { base: 'TT', amt: k.num(30, 55) })]; },
    boarding(k) { const [ink, paper, acc, lt] = k.P;
      return [S('ticket', { size: 190, aspect: 44, inner: 20, col: '#fdfcf8', fill: true }), S('ticket', { size: 190, aspect: 44, inner: 20, col: '#94a3b8', w: 0.5 }),
        S('rect', { size: 190, aspect: 13, cx: 100, cy: 70, col: ink, fill: true }), T(k.pick(['BOARDING PASS', 'EMBARKATION', 'BOARDING CARD']), { fsize: 9.5, cx: 70, cy: 73, col: '#fff' }), art(k.pick(PICS.air), k.num(1, 9), { size: 16, cx: 160, cy: 70 }),
        T(k.code, { fsize: 20, cx: 40, cy: 104, col: ink }), T('→', { fsize: 15, cx: 82, cy: 102, col: acc }), T(k.code2, { fsize: 20, cx: 124, cy: 104, col: ink }),
        T(`GATE ${k.num(1, 40)}   SEAT ${k.num(1, 40)}${k.pick(['A', 'B', 'C', 'D', 'F'])}   ${k.date.slice(0, 6)}`, { fsize: 6.5, cx: 82, cy: 122, col: '#475569' }),
        S('rect', { id: 'BR', size: 34, aspect: 120, cx: 166, cy: 108, col: '#000', on: false }), { type: 'fill', base: 'BR', src: { kind: 'shape', shape: 'rect', aspect: 900, inner: 0, col: '#111' }, fit: 'inlay', layout: 'grid', size: 1.6, gap: 60, sizeJ: 60, rotJ: 0, max: 900, seed: k.num(1, 99) }]; },
    airmail(k) { const [ink, paper, acc] = k.P, c1 = k.pick(['#c8102e', '#b91c1c', '#c2410c']), c2 = k.pick(['#1d3f8f', '#1e3a8a', '#0e4a7a']);
      return [S('canvas', { col: '#d9d4c7', fill: true }), S('rect', { size: 186, aspect: k.num(58, 66), inner: 3, col: '#f7f1e3', fill: true }), F('paper', { amt: 35, col: '#f7f1e3', seed: k.num(1, 99) }),
        S('rect', { id: 'RL', size: 176, aspect: 58, inner: 2, col: '#000', on: false }),
        { type: 'follow', base: 'RL', src: { kind: 'shape', shape: k.pick(['rect', 'rect', 'polygon']), n: 4, aspect: 38, inner: 0, col: c1 }, n: 60, size: 9, turn: 45, align: true },
        { type: 'follow', base: 'RL', src: { kind: 'shape', shape: 'rect', aspect: 38, inner: 0, col: c2 }, n: 60, size: 9, turn: 45, align: true, from: 1 },
        S('stamp', { size: 38, aspect: 120, n: 6, cx: 158, cy: 70, col: '#fbf3dc', fill: true }), S('rect', { size: 28, aspect: 125, inner: 8, cx: 158, cy: 70, col: acc, fill: true }), art(k.pic(), k.num(1, 9), { size: 20, cx: 158, cy: 68 }),
        ...MAKE.postmark(k, 0, { cx: 132, cy: 80, size: 32 }),
        S('rect', { size: 70, aspect: 30, inner: 10, cx: 58, cy: 70, col: c2, fill: true }), T('PAR AVION', { fsize: 8.5, cx: 58, cy: 67, col: '#fff' }), T('BY AIR MAIL', { fsize: 5.5, cx: 58, cy: 77, col: '#fff' }),
        T(`${k.pick(['Mx.', 'Ms.', 'Mr.', 'Dr.'])} ${k.pick(['A.', 'J.', 'R.', 'L.', 'M.'])} ${k.pick(A)}${k.pick(['er', 'son', 'wood', 'ley', 'ford'])}`, { bold: false, fsize: 8, cx: 112, cy: 116, col: '#3b3b44' }),
        T(`${k.num(2, 99)} ${k.pick(['Lantern', 'Harbour', 'Cedar', 'Orchard', 'Gull'])} ${k.pick(['Row', 'Lane', 'Way', 'Street'])}, ${k.place}`, { bold: false, fsize: 6.5, cx: 112, cy: 128, col: '#3b3b44' })]; },
    seal(k) { const wax = k.inSet ? k.P[0] : k.pick(['#8f1d21', '#1e3a8a', '#14532d', '#5b2a86', '#b8860b', '#26262c']), dk = '#00000055', mono = k.place[0];
      return [F('paper', { amt: 40, col: '#efe6d2', seed: k.num(1, 99) }), S('flower', { id: 'W', n: k.num(10, 16), inner: k.num(84, 92), size: 150, turn: k.num(0, 30), col: wax, fill: true }),
        S('ellipse', { id: 'W2', aspect: 100, size: 112, col: wax, fill: true }), S('ellipse', { id: 'R', aspect: 100, size: 100, col: '#00000066', w: 1.4 }),
        T(`✦ ${k.pick(['SEALED IN', 'FROM', 'POSTED IN', 'WITH LOVE FROM'])} ${k.place.toUpperCase()} ✦`, { fsize: 7.5, base: 'R', side: 'in', col: '#00000088' }),
        k.r() < 0.6 ? T(mono, { id: 'M', fsize: 46, cx: 100, cy: 115, col: '#00000077' }) : art(k.pick(PICS.nature), k.num(1, 9), { id: 'M', size: 46, cx: 100, cy: 100 }),
        F('emboss', { base: 'W', amt: k.num(55, 80) }), F('emboss', { base: 'W2', amt: k.num(30, 55) }), F('letterpress', { base: 'M', amt: k.num(50, 80) })]; },
    visa(k) { const [ink, paper, acc] = k.P, gc = k.pick(['#9fc7a8', '#a5b4fc', '#fda4af', '#fcd34d', '#93c5fd']);
      return [F('paper', { amt: 30, col: paper, seed: k.num(1, 99) }), S('ellipse', { id: 'GT', aspect: 100, size: 196, col: '#000', on: false }), { type: 'spiro', base: 'GT', side: 'inside', teeth: k.num(150, 240), gearT: k.num(41, 97), pen: k.num(80, 98), col: gc, w: 0.25 },
        S('rect', { size: 184, aspect: 100, inner: 4, col: ink, w: 1.2 }), T('VISA', { fsize: 20, cx: 46, cy: 40, col: ink }), T(k.title, { fsize: 5, cx: 140, cy: 36, col: ink }),
        S('rect', { size: 46, aspect: 125, inner: 6, cx: 44, cy: 104, col: ink, w: 0.8 }), art(k.pick(['pme', 'pselfie', 'psmile']), k.num(1, 9), { size: 32, cx: 44, cy: 104 }),
        T(`TYPE  ${k.pick(['TOURIST', 'TRANSIT', 'STUDENT', 'WORK'])}    ENTRIES  ${k.pick(['SINGLE', 'MULTIPLE'])}`, { fsize: 4.2, cx: 126, cy: 84, col: ink }),
        T(`VALID ${k.date} – ${k.num(1, 28)} ${k.pick(MON)} ${2027 + k.num(0, 1)}`, { fsize: 4.2, cx: 126, cy: 98, col: ink }), T(`NAME  ${k.pick(['A.', 'J.', 'R.'])} ${k.pick(A).toUpperCase()}${k.pick(['ER', 'SON', 'LEY'])}`, { fsize: 4.2, cx: 126, cy: 112, col: ink }),
        T(`V<${k.code}${k.land.toUpperCase()}<<${'<'.repeat(14)}`, { fsize: 4.6, cx: 100, cy: 172, col: ink }), ...MAKE.passport(k).slice(1).map((L) => (L.type === 'shape' ? { ...L, size: L.size * 0.4, cx: 140, cy: 140 } : L.type === 'text' && !L.base ? { ...L, fsize: L.fsize * 0.5, cx: 140, cy: (L.cy - 100) * 0.4 + 140 } : L.type === 'art' ? { ...L, size: L.size * 0.4, cx: 140, cy: 132 } : L.type === 'text' ? { ...L, fsize: L.fsize * 0.55 } : L))]; },
    customs(k) { const [ink, paper, acc, lt] = k.P, warn = k.inSet ? acc : k.pick(['#dc2626', '#ea580c', '#16a34a', '#1d4ed8']);
      return [S('rect', { size: 180, aspect: 62, inner: 6, col: '#fdfcf8', fill: true }), S('rect', { size: 170, aspect: 56, inner: 4, col: warn, w: 2 }),
        S('rect', { id: 'HB', size: 170, aspect: 14, cx: 100, cy: 63, col: warn, fill: true }), T(k.pick(['CUSTOMS', 'DECLARATION', 'INSPECTED', 'CLEARED']), { fsize: 11, cx: 100, cy: 66, col: '#fff' }),
        (() => { const w2 = k.pick(['FRAGILE', 'HANDLE WITH CARE', 'THIS WAY UP', 'KEEP DRY', 'PERISHABLE']); return T(w2, { id: 'W', fsize: Math.min(13, 140 / (w2.length * 0.68)), cx: 100, cy: 100, col: warn }); })(),
        art(k.pick(['pumbrella', 'parrowright', 'pwarning', 'pbox', 'pglobe']), k.num(1, 9), { size: 24, cx: 40, cy: 112 }),
        T(`${k.code} ${k.num(100000, 999999)} • ${k.sdate}`, { fsize: 6.5, cx: 112, cy: 120, col: '#334155' }), F('riso', { base: 'W', amt: k.num(30, 60) }), F('grain', { amt: k.num(10, 30) })]; }
  };
  Object.assign(MAKE, {
    metro(k) { const [ink, paper, acc, lt] = k.P, line = k.pick(['#dc2626', '#16a34a', '#2563eb', '#9333ea', '#ea580c', '#0891b2']), n = k.num(4, 6), x0 = 34, x1 = 166, y = 112, L = [];
      L.push(S('rect', { size: 186, aspect: 56, inner: 8, col: '#fdfcf8', fill: true }), S('rect', { size: 186, aspect: 14, cx: 100, cy: 60, col: line, fill: true }),
        T(`${k.pick(['METRO', 'SUBWAY', 'TRAM', 'U-LINE', 'CITY RAIL'])} • ${k.place.toUpperCase()}`, { fsize: 9, cx: 100, cy: 63, col: '#fff' }), S('rect', { size: x1 - x0, aspect: 2.4, cx: 100, cy: y, col: line, fill: true }));
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1), end = i === 0 || i === n - 1, nm = k.pick(A) + k.pick(['', ' Sq', ' Pk', ' Hill', ' Gate', ' Quay']);
        L.push(S('ellipse', { aspect: 100, size: end ? 11 : 8, cx: x, cy: y, col: '#fff', fill: true }), S('ellipse', { aspect: 100, size: end ? 11 : 8, cx: x, cy: y, col: line, w: end ? 2.2 : 1.6 }),
          T(nm, { fsize: 5, cx: x + 6, cy: y - 12, turn: -35, col: '#334155' })); }
      L.push(T(`${k.pick(['SINGLE', 'RETURN', 'DAY', 'WEEK'])} • ZONE ${k.num(1, 4)} • ${k.sdate}`, { fsize: 6.5, cx: 100, cy: 136, col: ink }), F('grain', { amt: k.num(10, 25) })); return L; },
    cruise(k) { const [ink, paper, acc, lt] = k.P, ship = `${k.pick(['MS', 'SS', 'MV'])} ${k.pick(A).toUpperCase()}${k.pick(B).toUpperCase()}`;
      return [S('rect', { size: 180, aspect: 64, inner: 10, col: ink, fill: true }), S('rect', { size: 168, aspect: 56, inner: 7, col: lt, w: 0.8 }),
        T(ship, { id: 'SH', fsize: 15, cx: 100, cy: 64, col: lt }), T(k.pick(['DECK PASS', 'CABIN KEY', 'SHORE PASS', 'CAPTAIN’S TABLE']), { fsize: 7.5, cx: 100, cy: 77, col: acc }),
        art(k.pick(['psailboat', 'plifering', 'pcompass', 'pseashell']), k.num(1, 9), { size: 26, cx: 42, cy: 106 }),
        T(`DECK ${k.num(2, 12)} • CABIN ${k.num(100, 999)}`, { fsize: 6.8, cx: 124, cy: 100, col: lt }), T(`${k.place.toUpperCase()} → ${k.land.toUpperCase()}`, { fsize: 5.4, cx: 124, cy: 112, col: lt }),
        S('rect', { id: 'WB', size: 168, aspect: 14, cx: 100, cy: 140, col: '#000', on: false }), { type: 'pattern', base: '', kind: 'waves', n: 30, seed: k.num(1, 9), col: acc, w: 0.9, look: 'solid', hue: 'one', clipTo: ['WB'] },
        F('foil', { base: 'SH', amt: k.num(40, 70), col: k.pick(['#d4a72c', '#c0c0c0', '#b87333']) })]; },
    patch(k) { const [ink, paper, acc, lt] = k.P, shp = k.pick(['ellipse', 'polygon', 'rounded', 'ellipse', 'flower']), o = { size: 180, aspect: shp === 'ellipse' ? k.num(70, 100) : 100, n: shp === 'polygon' ? 6 : 12, inner: 94, turn: shp === 'polygon' ? 90 : 0 };
      return [S(shp, { id: 'BD', ...o, col: acc, fill: true }), S(shp, { id: 'BG', ...o, size: 160, aspect: o.aspect, col: ink, fill: true }), S(shp, { id: 'ST', ...o, size: 170, col: '#000', on: false }),
        { type: 'follow', base: 'ST', src: { kind: 'shape', shape: 'rect', aspect: 30, inner: 50, col: lt }, n: 70, size: 4, align: true },
        S('ellipse', { id: 'R', aspect: 100, size: 118, col: '#000', on: false }), T(`${k.pick(['EXPLORE', 'CAMP', 'TRAIL', 'SUMMIT', 'VOYAGE'])} ${k.place.toUpperCase()}`, { fsize: 10, base: 'R', side: 'out', col: lt }),
        art(k.pick(PICS.land.concat(PICS.nature)), k.num(1, 9), { size: 60, cx: 100, cy: 100 }), T(`EST ${k.num(1950, 2026)}`, { fsize: 6, cx: 100, cy: 140, col: lt }),
        F('emboss', { base: 'BD', amt: k.num(40, 70) }), F('chalk', { base: 'BG', amt: k.num(8, 20) })]; },
    postcard(k) { const [ink, paper, acc] = k.P, L = [S('canvas', { col: '#cfc8b8', fill: true }), S('rect', { size: 190, aspect: 64, inner: 2, col: '#fbf7ec', fill: true }), F('paper', { amt: 30, col: '#fbf7ec', seed: k.num(1, 99) }),
        T('POST CARD', { fsize: 11, cx: 76, cy: 52, col: ink }), S('rect', { size: 190, aspect: 0.6, cx: 100, cy: 58, col: ink, fill: true, on: false }), S('rect', { size: 116, aspect: 0.9, cx: 100, cy: 100, turn: 90, col: ink, fill: true }),
        S('rect', { size: 30, aspect: 120, inner: 0, cx: 166, cy: 62, col: ink, w: 0.6 }), T('PLACE STAMP HERE', { fsize: 3, cx: 166, cy: 63, col: ink })];
      for (let i = 0; i < 4; i++) L.push(S('rect', { size: 72, aspect: 0.8, cx: 146, cy: 100 + i * 12, col: '#64748b', fill: true }));
      const msg = [`Greetings from ${k.place}!`, `The ${k.pick(['sea', 'hills', 'old town', 'harbour', 'lake'])} is lovely,`, `the ${k.pick(['food', 'people', 'sunsets', 'trains', 'markets'])} even more.`, `Wish you were here — ${k.pick(['A.', 'J.', 'M.', 'R.'])}`];
      msg.forEach((t, i) => L.push(T(t, { bold: false, fsize: Math.min(4.8, 150 / (t.length * 1.25)), cx: 57, cy: 84 + i * 11, col: '#3b3b44' })));   // sized to fit the left half
      return L.concat(k.r() < 0.7 ? MAKE.postmark(k, 0, { cx: 160, cy: 66, size: 28 }) : []); },
    sheet(k) { const [ink, paper, acc, lt] = k.P, L = [F('paper', { amt: 30, col: '#f3ecd9', seed: k.num(1, 99) })], val = k.pick(['5', '10', '25', '45']), pics = [k.pic(), k.pic(), k.pic(), k.pic()];
      [[60, 60], [140, 60], [60, 140], [140, 140]].forEach(([x, y], i) => { L.push(S('stamp', { size: 78, aspect: 120, n: 7, cx: x, cy: y, col: paper, fill: true }), S('rect', { id: 'I' + i, size: 60, aspect: 118, inner: 6, cx: x, cy: y, col: i % 2 ? ink : acc, fill: true }),
        art(pics[i], k.num(1, 9), { size: 30, cx: x, cy: y - 3 }), T(val, { fsize: 7, cx: x - 21, cy: y - 26, col: lt }), T(k.land.toUpperCase(), { fsize: 4.2, cx: x, cy: y + 26, col: lt }), F('letterpress', { base: 'I' + i, amt: 40 })); });
      return L; }
  });
  function make(kind, seed = 1, o) { const k = kit(seed + (Object.keys(KINDS).indexOf(kind) + 1) * 1000), f = MAKE[kind] || MAKE.postage;
    return { v: 1, name: `${KINDS[kind] || 'Travel'}: ${k.place}`, layers: ids(f(k, seed), o) }; }
  function mix(seed = 1, n = 12, kinds, o) { const K2 = kinds && kinds.length ? kinds : Object.keys(KINDS), out = []; for (let i = 0; i < n; i++) out.push(make(K2[(seed + i) % K2.length], seed * 37 + i, o)); return out; }
  const SET = ['postage', 'postmark', 'tag', 'sticker', 'ticket', 'postcard', 'hotel', 'seal'];
  function set(seed = 1, kinds, o) {   // one matching set: the same place, country, codes, dates and palette on every piece (a themed bundle for one listing)
    const base = kit(seed * 131 + 17), L = kinds && kinds.length ? kinds : SET;
    return L.map((kind, i) => { const k = kit(seed * 131 + 17 + (i + 1) * 7); ['place', 'land', 'code', 'code2', 'date', 'sdate', 'P', 'title'].forEach((f) => { k[f] = base[f]; }); k.inSet = true;
      return { v: 1, name: `${base.place} set: ${KINDS[kind]}`, layers: ids((MAKE[kind] || MAKE.postage)(k, seed), o) }; }); }
  window.ABDG_travel = { kinds: KINDS, make, mix, set, setKinds: SET, isGround };
})();

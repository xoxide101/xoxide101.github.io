/* ABDCraft presets: named items made from the shape makers, so every section of the generator has plenty to pick from
   (each kind of each maker becomes its own item: Vase, Teapot, Ruby brilliant, Full moon, Cottage at night…). A preset
   is the maker with some settings fixed (ABD_geo.addPreset): it opens in the Shape maker like any shape, and every
   slider still works. Lists group them for the generator’s sections: ‘list:NAME’ in a section means all of that list. */
(function () {
  'use strict';
  const G = window.ABD_geo; if (!G || !G.addPreset) return;
  const LISTS = {}, slug = (s) => String(s).toLowerCase().replace(/’/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const put = (list, id) => { if (!id) return; (LISTS[list] = LISTS[list] || []).includes(id) || LISTS[list].push(id); };
  // make one preset; returns its id (or the id that already exists)
  function P(list, base, label, set, vary) { const S = G.shapes[base]; if (!S) return null; const id = base + '-' + slug(label);
    if (!G.shapes[id]) G.addPreset(id, base, { l: label, grp: S.grp, tip: label + ' (' + S.l + ': any slider still changes it)', set, vary: vary || [] });
    if (G.shapes[id]) put(list, id); return G.shapes[id] ? id : null; }
  // the numbered names in a slider’s tip: ‘0 = by the seed; 1 dog, 2 cat, …’ → [[1, 'dog'], [2, 'cat'], …]
  function namesOf(base, key) { const q = G.settingsOf('deco', base).find((s) => s[0] === key); if (!q) return []; const t = String(q[5] || '').replace(/^0 = [^;]*;\s*/, ''), out = [];
    t.replace(/(?:^|[,;]\s*)(\d+) ([^,;]+)/g, (m, n, l) => { out.push([+n, l.trim().replace(/\s*\(.*\)$/, '')]); return m; }); return out; }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const each = (list, base, key, fmt = (l) => cap(l), extra = {}, skip = []) => namesOf(base, key).forEach(([n, l]) => { if (!skip.includes(n)) P(list, base, fmt(l, n), { [key]: n, ...extra }); });
  const K = (mod) => (window[mod] || {});
  // ---- the new makers: one item per kind, each in a subject list
  const by = (k, M) => { for (const [list, ks] of M) if (ks.includes(k)) return list; return 'misc'; };
  const TURNED = (K('ABD_turned').PR || []).map((p) => p[0]);
  TURNED.forEach((l, i) => P(by(i + 1, [['k-vases', [1, 2, 3, 4, 5, 9, 10, 25]], ['k-bottles', [6, 7, 8]], ['k-cups', [11, 12, 13, 16, 17, 18, 19, 20]], ['k-pots', [14, 15, 26]], ['turned-lights', [21, 22, 23, 24, 34]], ['turned-games', [27, 28, 29, 30, 31, 32, 33]], ['turned-cakes', [35, 36]], ['turned-fruit', [37, 38]]]), 'turned', l, { kind: i + 1 }));
  [['Gold vase', 1, 3], ['Glass vase', 1, 2], ['Terracotta vase', 1, 6], ['Blue-and-white vase', 1, 7], ['Silver teapot', 14, 4], ['Cast-iron teapot', 14, 10], ['Wooden bowl', 11, 9], ['Glass bowl', 11, 2], ['Brass pitcher', 15, 5], ['Gold urn', 3, 3], ['Porcelain teacup', 12, 7], ['Silver goblet', 16, 4]].forEach(([l, k, m]) => P('k-materials', 'turned', l, { kind: k, mat: m }));
  (K('ABD_orbs').KINDS || []).forEach((l, i) => { const k = i + 1; P(by(k, [['sp-balls', [1, 2, 3, 4, 5, 6, 7, 8]], ['sp-pool', [9, 10, 11]], ['sky-planets', [12, 13, 14, 15, 16, 17, 18, 19]], ['sky-moon', [20, 21]], ['fruit', [22, 23, 24, 25, 26, 27, 28, 37, 38, 39, 40, 41, 42, 43]], ['orbs-party', [30, 31, 34, 35, 36]], ['orbs-more', [29, 32, 33]]]), 'orb', l, { kind: k }); });
  for (let n = 1; n <= 15; n++) if (n !== 8) P('sp-pool', 'orb', 'Pool ball ' + n, { kind: n < 8 ? 11 : 10, num: n });
  [['New moon', 1], ['Waxing crescent', 3], ['First quarter', 5], ['Waxing gibbous', 7], ['Full moon', 8], ['Waning gibbous', 10], ['Last quarter', 12], ['Waning crescent', 14]].forEach(([l, n]) => P('sky-moon', 'orb', l, { kind: 20, num: n }));
  [['Earth, the Americas', 0], ['Earth, Africa and Europe', 100], ['Earth, Asia', -120]].forEach(([l, sp]) => P('sky-planets', 'orb', l, { kind: 14, spin: sp }));
  const GEM = K('ABD_gems'); (GEM.CUTS || []).forEach((l, i) => P(i < 13 ? 'gem-cuts' : 'gem-jewellery', 'gem', l, { cut: i + 1 }));
  (GEM.STONES || []).forEach(([st], i) => P('gem-stones', 'gem', cap(st) + ' (brilliant)', { cut: 1, stone: i + 1 }));
  [['Emerald step cut', 3, 4], ['Sapphire oval', 4, 3], ['Ruby heart', 7, 2], ['Amethyst cushion', 8, 5]].forEach(([l, c, st]) => P('gem-stones', 'gem', l, { cut: c, stone: st }));
  [['Diamond ring', 14, 1], ['Ruby pendant', 15, 2], ['Pearl and sapphire brooch', 19, 3]].forEach(([l, c, st]) => P('gem-jewellery', 'gem', l, { cut: c, stone: st }));
  const WINGS = K('ABD_wings').SP || []; WINGS.forEach((l, i) => P(by(i + 1, [['ins-moths', [11, 12]], ['ins-bugs', [15, 16, 17, 18, 19]]]) === 'misc' ? 'ins-butterflies' : by(i + 1, [['ins-moths', [11, 12]], ['ins-bugs', [15, 16, 17, 18, 19]]]), 'wings', l, { kind: i + 1 }));
  WINGS.slice(0, 14).forEach((l, i) => P('ins-resting', 'wings', l + ' (resting)', { kind: i + 1, open: 45 }));
  (K('ABD_sea').KINDS || []).forEach((l, i) => P(by(i + 1, [['sea-shells', [1, 2, 3, 4, 5, 6, 7, 8]], ['sea-creatures', [9, 10, 11, 12, 13, 14, 15]], ['sea-fish', [16, 17, 18, 19, 20, 21, 22, 23]], ['sea-nautical', [24, 25, 26, 27]]]), 'sea', l, { kind: i + 1 }));
  (K('ABD_bakery').KINDS || []).forEach((l, i) => P(by(i + 1, [['sw-bakes', [2, 3, 6, 7, 8, 9, 10, 12, 16, 17, 18, 19]], ['sw-sweets', [1, 5, 13, 14, 15]], ['sw-ice', [4, 11, 25]], ['fruit-slices', [20, 21, 22, 23, 24]]]), 'bakery', l, { kind: i + 1 }));
  [['Chocolate donut', 1, 2, 'sw-sweets'], ['Mint macaron', 2, 4, 'sw-bakes'], ['Lemon macaron', 2, 6, 'sw-bakes'], ['Chocolate cupcake', 3, 2, 'sw-bakes'], ['Mint ice cream', 4, 4, 'sw-ice'], ['Raspberry lollipop', 5, 8, 'sw-sweets']].forEach(([l, k, f, list]) => P(list, 'bakery', l, { kind: k, flavour: f }));
  each('travel', 'travel', 'kind');   // the 20 travel pieces (abd-shapes-travel.js), one item each
  const PARTY = K('ABD_party').KINDS || []; PARTY.forEach((l, i) => P(by(i + 1, [['li-fireworks', [1, 2, 3, 4, 5, 6]], ['li-balloons', [7, 8, 9, 10, 11]], ['li-prizes', [18, 19, 20]], ['li-holiday', [21, 22, 23, 24]]]) === 'misc' ? 'li-party' : by(i + 1, [['li-fireworks', [1, 2, 3, 4, 5, 6]], ['li-balloons', [7, 8, 9, 10, 11]], ['li-prizes', [18, 19, 20]], ['li-holiday', [21, 22, 23, 24]]]), 'party', l, { kind: i + 1 }));
  // ---- space: every planet, moon, dwarf planet, asteroid, galaxy and craft by name
  const SPC = K('ABD_space');
  (SPC.PLANETS || []).forEach((l, i) => P(i < 8 ? 'space-planets' : i === 8 ? 'space-sun' : i < 14 ? 'space-dwarfs' : 'space-moons', 'planet', l === 'Moon' ? 'The Moon' : l, { kind: i + 1 }));
  [['Earth at night', 3, 45], ['Half moon', 15, 50], ['Crescent moon', 15, 78], ['Saturn, rings wide open', 6, 0, -30], ['Saturn, rings edge on', 6, 0, -4], ['Mars, half lit', 4, 50], ['Jupiter, crescent', 5, 70]].forEach(([l, k, n, t]) => P(k === 15 ? 'space-moons' : 'space-planets', 'planet', l, { kind: k, night: n, ...(t != null ? { tilt: t } : {}) }));
  (SPC.ROCKS || []).forEach((l, i) => P(i < 12 ? 'space-asteroids' : 'space-comets', 'spacerock', l, { kind: i + 1 }));
  (SPC.DEEP || []).forEach((l, i) => P(i < 4 ? 'space-galaxies' : /constellation/.test(l) ? 'space-constellations' : 'space-deep', 'deepspace', l, { kind: i + 1 }));
  [['Spiral galaxy (face on)', 1, 0], ['Spiral galaxy (edge on)', 1, 80], ['Galaxy without a sky', 1, 45, 0], ['Nebula on a square sky', 5, 45, 2]].forEach(([l, k, t, sky]) => P('space-galaxies', 'deepspace', l, { kind: k, tilt: t, ...(sky != null ? { sky } : {}) }));
  (SPC.CRAFT || []).forEach((l, i) => P(i === 13 ? 'space-people' : 'space-craft', 'spacecraft', l, { kind: i + 1 }));
  [['Rocket on the launch pad', 1, 0], ['Rocket in flight (leaning)', 1, 70, 30], ['Shuttle launching', 4, 100], ['Saucer with its beam', 11, 100]].forEach(([l, k, f, t]) => P('space-craft', 'spacecraft', l, { kind: k, flame: f, ...(t ? { turn: t } : {}) }));
  // ---- famous paintings: each one by name, plus a family per style that picks a painting by the seed
  (window.ABD_PAINT_LIST || []).forEach(([, t], i) => P('paintings', 'painting', t, { kind: i + 1 }));
  [['Colouring page (thin lines)', 2], ['Colour with thin lines', 3], ['Soft wash with lines', 4], ['Coloured outlines', 5], ['Duotone with lines', 6], ['Poster in fewer colours', 7]].forEach(([l, st]) => P('painting-styles', 'painting', l, { style: st }));
  const BLD = K('ABD_buildings').KINDS || []; BLD.forEach((l, i) => P(by(i + 1, [['b-homes', [1, 2, 8, 13, 14, 18, 19, 21, 24]], ['b-landmarks', [4, 5, 6, 7, 9, 10, 11, 12, 15, 16, 17]], ['b-garden', [3, 20, 22, 23]]]), 'building', l, { kind: i + 1 }));
  [['Cottage at night', 1, 2, 0], ['Cottage in snow', 1, 1, 1], ['Townhouse at night', 2, 2, 0], ['Church in snow', 4, 1, 1], ['Castle at night', 5, 2, 0], ['Log cabin in snow', 8, 1, 1], ['Gingerbread house at night', 18, 2, 1], ['Lighthouse at night', 7, 2, 0]].forEach(([l, k, t, sn]) => P('b-night', 'building', l, { kind: k, time: t, snow: sn }));
  each('fruit-gourds', 'gourd', 'kind');
  // ---- holidays and occasions: items with the right colours or kind
  const occ = (name, items) => items.forEach((a) => { const id = a.length === 1 ? a[0] : P('occ-' + slug(name), a[0], a[1], a[2]); if (id) put('occ-' + slug(name), id); });
  occ('New Year', [['party', 'New Year fireworks (gold)', { kind: 2, scheme: 2 }], ['party', 'Champagne pop', { kind: 26 }], ['party', 'Confetti burst', { kind: 25 }], ['party', 'Party hat', { kind: 14 }], ['building', 'Clock tower', { kind: 17 }], ['party', 'Firework: peony', { kind: 1 }], ['party', 'Firework: willow', { kind: 3 }]]);
  occ('Birthday', [['turned', 'Birthday cake', { kind: 36 }], ['party', 'Bunch of balloons', { kind: 10 }], ['party', 'Number balloon', { kind: 11 }], ['party', 'Gift box', { kind: 16 }], ['party', 'Party popper', { kind: 15 }], ['bakery', 'Cupcake', { kind: 3 }], ['party', 'Balloon', { kind: 7 }]]);
  occ('St Patrick’s Day', [['party', 'Green and gold fireworks', { kind: 1, scheme: 8 }], ['party', 'Green and gold bunting', { kind: 17, scheme: 8 }], ['party', 'Green balloon bunch', { kind: 10, scheme: 8 }], ['gem', 'Emerald (brilliant)', { cut: 1, stone: 4 }], ['turned', 'Gold urn', { kind: 3, mat: 3 }]]);
  occ('Hanukkah', [['party', 'Menorah', { kind: 21 }], ['turned', 'Spinning top', { kind: 32 }], ['party', 'Silver and blue star garland', { kind: 27, scheme: 6 }], ['party', 'Blue and silver balloons', { kind: 10, scheme: 6 }], ['bakery', 'Glazed donut', { kind: 1 }]]);
  occ('Diwali', [['party', 'Diya lamp', { kind: 22 }], ['party', 'Firecracker', { kind: 23 }], ['party', 'Firework: chrysanthemum', { kind: 2 }], ['party', 'Sparkler', { kind: 13 }], ['party', 'String of lights', { kind: 12 }], ['turned', 'Pillar candle', { kind: 21 }]]);
  occ('Lunar New Year', [['turned', 'Chinese lantern', { kind: 24 }], ['party', 'Red and gold firecracker', { kind: 23, scheme: 1 }], ['party', 'Firework: palm', { kind: 5 }], ['building', 'Pagoda', { kind: 12 }], ['bakery', 'Orange slice', { kind: 23 }], ['orb', 'Orange', { kind: 22 }]]);
  occ('Thanksgiving', [['bakery', 'Slice of pie', { kind: 10 }], ['turned', 'Pear', { kind: 37 }], ['orb', 'Apple', { kind: 23 }], ['building', 'Barn', { kind: 3 }], ['turned', 'Honey pot', { kind: 10 }], ['pumpkin'], ['gourd']]);
  occ('Independence Day', [['party', 'Red, white and blue fireworks', { kind: 1, scheme: 4 }], ['party', 'Red, white and blue bunting', { kind: 17, scheme: 4 }], ['party', 'Star balloon', { kind: 9 }], ['party', 'Stars and stripes balloons', { kind: 10, scheme: 4 }], ['party', 'Firework: ring', { kind: 4, scheme: 4 }], ['party', 'Shooting star', { kind: 24 }]]);
  occ('Graduation', [['party', 'Trophy', { kind: 18 }], ['party', 'Medal', { kind: 19 }], ['party', 'Rosette', { kind: 20 }], ['building', 'School', { kind: 10 }], ['party', 'Gold confetti', { kind: 25, scheme: 2 }]]);
  occ('Eid', [['orb', 'Waxing crescent', { kind: 20, num: 3 }], ['turned', 'Chinese lantern', { kind: 24 }], ['building', 'Domed palace', { kind: 16 }], ['party', 'Gold star garland', { kind: 27, scheme: 2 }], ['party', 'String of lights', { kind: 12 }]]);
  occ('Mother’s Day', [['party', 'Heart balloon', { kind: 8 }], ['party', 'Pink and gold gift box', { kind: 16, scheme: 7 }], ['turned', 'Porcelain teacup', { kind: 12, mat: 7 }], ['bakery', 'Macaron', { kind: 2 }], ['gem', 'Pearl necklace', { cut: 20 }], ['rose']]);
  occ('Father’s Day', [['turned', 'Mug', { kind: 13 }], ['party', 'Trophy', { kind: 18 }], ['orb', 'Golf ball', { kind: 8 }], ['turned', 'Chess king', { kind: 31 }], ['party', 'Medal', { kind: 19 }]]);
  occ('Baby shower', [['party', 'Pastel balloons', { kind: 10, scheme: 3 }], ['party', 'Pastel bunting', { kind: 17, scheme: 3 }], ['turned', 'Milk bottle', { kind: 7 }], ['bakery', 'Cupcake', { kind: 3 }], ['party', 'Pastel star garland', { kind: 27, scheme: 3 }]]);
  // ---- Christmas, Halloween: a few more from the new makers
  ['Glass bauble', 'Snow globe'].forEach((l) => put('xmas-more', G.shapes['orb-' + slug(l)] ? 'orb-' + slug(l) : null));
  [['bakery', 'Gingerbread man', { kind: 12 }], ['bakery', 'Candy cane', { kind: 13 }], ['building', 'Gingerbread house at night', { kind: 18, time: 2, snow: 1 }], ['building', 'Log cabin in snow', { kind: 8, time: 1, snow: 1 }], ['building', 'Church in snow', { kind: 4, time: 1, snow: 1 }], ['turned', 'Taper candle in a holder', { kind: 22 }], ['party', 'Gold star garland', { kind: 27, scheme: 2 }], ['party', 'Christmas lights', { kind: 12, scheme: 1 }]].forEach(([b, l, s]) => P('xmas-more', b, l, s));
  [['turned', 'Cauldron', { kind: 26 }], ['orb', 'Full moon', { kind: 20, num: 8 }], ['orb', 'Waning crescent', { kind: 20, num: 14 }], ['building', 'Castle at night', { kind: 5, time: 2 }], ['orb', 'Crystal ball', { kind: 32 }], ['turned', 'Pillar candle', { kind: 21 }], ['wings', 'Atlas moth', { kind: 12 }], ['building', 'Church at night', { kind: 4, time: 2 }]].forEach(([b, l, s]) => P('halloween-more', b, l, s));
  // ---- the families that were thin: named versions of their own choices
  each('hands', 'hand', 'gesture', (l) => cap(l) + ' (hand)');
  [['Open palm, simple', { gesture: 1, build: 0 }], ['Thumbs up, simple', { gesture: 4, build: 0 }], ['Peace, simple', { gesture: 7, build: 0 }], ['Wave, dark skin', { gesture: 2, tone: 6 }], ['Thumbs up, tan', { gesture: 4, tone: 4 }], ['Point, brown', { gesture: 6, tone: 5 }], ['High five, light', { gesture: 12, tone: 1 }], ['Fist, medium', { gesture: 3, tone: 3 }], ['OK, cartoon yellow', { gesture: 8, tone: 7 }], ['Two-tone heart hands', { two: 1, inside: 2 }, 'hands'], ['Heart hands', { inside: 2 }, 'hands']].forEach(([l, s, b]) => P('hands', b || 'hand', l, s));
  each('paws', 'paw', 'animal', (l) => cap(l) + ' print');
  each('paws', 'paw', 'animal', (l) => cap(l) + ' trail', { steps: 5 }, [12]);
  each('compass', 'compass', 'look', (l) => cap(l) + ' compass', { frame: 1, dial: 1 });
  each('compass', 'compass', 'look', (l) => cap(l) + ' compass, square', { frame: 2, dial: 1 });
  each('compass', 'compass', 'look', (l) => cap(l) + ' sundial', { dial: 2, frame: 1 }, [5]);
  [['Compass corner fan', { cut: 1, look: 1 }], ['Compass half arc', { cut: 2, look: 2 }], ['Sundial corner fan', { cut: 1, dial: 2 }], ['32-point compass rose', { points: 3, look: 1, letters: 2 }], ['16-point compass rose', { points: 2, look: 3, letters: 2 }], ['Compass heading north-east', { heading: 45, look: 4 }], ['Compass, no letters', { letters: 0, look: 2 }], ['Square sundial corner fan', { cut: 1, dial: 2, frame: 2 }]].forEach(([l, s]) => P('compass', 'compass', l, s));
  each('dividers', 'divider', 'style', (l) => cap(l));
  each('dividers', 'divider', 'style', (l) => cap(l) + ', double row', { rows: 2 });
  each('dividers', 'divider', 'style', (l) => cap(l) + ', short and faded', { len: 60, fade: 100 });
  // styles: each fill on each shape, and the layouts
  const FILLS = namesOf('heart-st', 'fill'), SHP = [['heart-st', 'heart'], ['star-st', 'star'], ['round-st', 'circle'], ['cloud-st', 'cloud']];
  SHP.forEach(([b, n]) => FILLS.forEach(([f, l]) => P('styles-' + n, b, cap(l) + ' ' + n, { fill: f })));
  SHP.forEach(([b, n]) => namesOf(b, 'lay').forEach(([v, l]) => { if (v > 1) P('styles-' + n, b, cap(n) + 's: ' + l, { lay: v }); }));
  // geometry: every kind of every maker
  [['geopoly', 'kind'], ['geocurve', 'curve'], ['georose', 'kind'], ['geospiro', 'kind'], ['geoliss', 'kind'], ['geospiral', 'kind'], ['geoguill', 'kind'], ['geodiatom', 'kind'], ['geosacred', 'kind'], ['geotile', 'kind'], ['geofractal', 'kind']].forEach(([b, k]) => each('geo-' + b, b, k));
  // office and Halloween: each subject gets its named items
  each('o-docs', 'doc', 'type', (l) => cap(l)); each('o-folders', 'folder', 'style', (l) => cap(l) + ' folder'); each('o-folders', 'folder', 'hue', (l) => cap(l) + ' folder', { style: 1 });
  each('o-cal', 'calendar', 'style', (l) => cap(l)); each('o-cal', 'calendar', 'month', (l) => cap(l) + ' calendar', { style: 2 });
  each('o-comp', 'computer', 'kind', (l) => cap(l)); each('o-dev', 'device', 'kind', (l) => cap(l));
  each('h-ghosts', 'ghost', 'mood', (l) => cap(l) + ' ghost'); each('h-ghosts', 'ghost', 'body', (l) => 'Ghost: ' + l);
  ['face', 'shape'].forEach((k) => each('h-pumpkins', 'pumpkin', k, (l) => 'Pumpkin: ' + l));
  each('x-sweets', 'wrapped', 'kind', (l) => cap(l));
  window.ABD_presets = { LISTS, namesOf, add: P };
})();

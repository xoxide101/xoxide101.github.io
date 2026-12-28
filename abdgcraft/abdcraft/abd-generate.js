/* ABDCraft: the Generate ribbon tab. Every shape the generators make, in families, as live thumbnails drawn by the same
   maths: click one to open the Shape maker on it (sliders, Mix, Ten ideas, layers). The look (colour, black and white,
   one ink) applies to the thumbnails and to what opens. New shape plugins (ABD_geo.addShape) show up by themselves
   under “More” until they are given a family here. */
(function () {
  'use strict';
  if (!window.ABD || !window.ABD_geo || !ABD.addTab) return;
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) { if (v == null || v === false) continue; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v === true ? '' : v); } k.flat().forEach((c) => c != null && e.append(c)); return e; };
  // ---------------------------------------------------------------- sections and subjects (data: change them here or in ✎ Sections…)
  // A section has subjects; a subject is a list of entries: a shape family id ("rose"), a whole picture group
  // ("pictures:Holidays") or one picture ("picture:pumpkin"). Your own sections (kept in this browser) are added after
  // these; one with the same id replaces the built-in one, { "id": "xmas", "hide": true } hides it.
  const SECTIONS0 = [
    { id: 'xmas', name: 'Christmas & winter', subjects: { 'Trees & snow': ['tree', 'snow', 'crystal', 'snowgrown', 'snowgg', 'snowkoch', 'wreath'], Ornaments: ['bauble', 'cane', 'star', 'bell', 'holly', 'gift'], Sweets: ['ribbon', 'wrapped', 'list:x-sweets'], Pictures: ['pictures:December', 'picture:snowman', 'picture:gingerbread'], 'Lights, treats & cabins': ['list:xmas-more'] } },
    { id: 'occasions', name: 'Occasions', subjects: { Christmas: ['wreath-noel', 'wreath', 'poinsettia'], Easter: ['wreath-easter', 'egg', 'tulip', 'daisy'], Wedding: ['wreath-wedding', 'rose', 'peony'],
      'Sympathy (funeral, wake)': ['wreath-sympathy', 'mum', 'camellia'], Autumn: ['wreath-autumn', 'pumpkin', 'gourd', 'botleaf', 'sunflower', 'dahlia', 'leaf1'], Spring: ['wreath-spring', 'sakura', 'cosmos'], 'Valentine’s': ['wreath-love', 'heart-st', 'hands', 'rose', 'camellia'],
      'New Year': ['list:occ-new-year'], 'Birthday': ['list:occ-birthday'], 'St Patrick’s Day': ['list:occ-st-patricks-day'], 'Hanukkah': ['list:occ-hanukkah'], 'Diwali': ['list:occ-diwali'], 'Lunar New Year': ['list:occ-lunar-new-year'], 'Thanksgiving': ['list:occ-thanksgiving'], 'Independence Day': ['list:occ-independence-day'], 'Graduation': ['list:occ-graduation'], 'Eid': ['list:occ-eid'], 'Mother’s Day': ['list:occ-mothers-day'], 'Father’s Day': ['list:occ-fathers-day'], 'Baby shower': ['list:occ-baby-shower'] } },
    { id: 'sketch', name: 'Silhouettes & line art (bold black and white)', subjects: {
      'Tree branches': ['branch'], 'Plumeria (line art)': ['plumeria'] } },
    { id: 'festive', name: 'Holidays Jan–May, birthdays & events', subjects: { 'Any occasion': ['festive', 'festive-event'],
      'New Year’s Day': ['festive-newyear', 'fest-partyhorn', 'list:occ-new-year'], 'Three Kings Day': ['festive-epiphany', 'fest-kingcake'], 'Lunar New Year': ['festive-lunar', 'fest-luckycoin', 'plantern', 'turned-chinese-lantern', 'list:occ-lunar-new-year'],
      'Martin Luther King Jr. Day': ['festive-mlk', 'pdove', 'hand-peace-hand', 'hand-peace-simple'], 'Groundhog Day': ['festive-groundhog', 'pictures:February'], 'Valentine’s Day': ['festive-valentine', 'wreath-love', 'heart-st'], 'Presidents’ Day': ['festive-presidents', 'fest-stovepipe'],
      'Mardi Gras': ['festive-mardigras', 'fest-kingcake', 'fest-beads', 'fest-jester'], 'Pi Day': ['festive-piday', 'fest-pi'], 'St Patrick’s Day': ['festive-stpatricks', 'pshamrock', 'pfourleaf', 'list:occ-st-patricks-day'], 'Holi': ['festive-holi', 'fest-holi'],
      'Nowruz': ['festive-nowruz', 'fest-sabzeh', 'fest-goldfish'], 'First day of spring': ['festive-spring', 'wreath-spring'], 'Ramadan & Eid': ['festive-ramadan', 'fest-crescentstar', 'list:occ-eid'], 'Passover': ['festive-passover', 'fest-seder', 'pmatzah'],
      'Easter': ['festive-easter', 'wreath-easter', 'egg', 'pbunny', 'pchick', 'phatching'], 'April Fools’ Day': ['festive-aprilfools', 'fest-jester'], 'Earth Day': ['festive-earthday', 'fest-recycle'], 'Arbor Day': ['festive-arborday', 'fest-sapling'], 'May Day': ['festive-mayday', 'fest-maypole', 'fest-maybasket'],
      'Birthday': ['festive-birthday', 'list:occ-birthday'], 'Wedding & anniversary': ['festive-wedding', 'wreath-wedding'], 'Graduation': ['festive-graduation', 'list:occ-graduation'], 'Baby shower': ['festive-babyshower', 'list:occ-baby-shower'] } },
    { id: 'festive2', name: 'Holidays May–Dec & seasons', subjects: {
      'Cinco de Mayo': ['festive-cincodemayo'], 'Mother’s Day': ['festive-mothersday', 'list:occ-mothers-day'], 'Memorial Day': ['festive-memorialday'], 'Pride': ['festive-pride'], 'Father’s Day': ['festive-fathersday', 'list:occ-fathers-day'],
      'Juneteenth': ['festive-juneteenth'], 'Canada Day': ['festive-canadaday'], 'Independence Day (4 July)': ['festive-july4', 'list:occ-independence-day'], 'Bastille Day': ['festive-bastille'], 'Summer solstice': ['festive-summer', 'pictures:July'],
      'Back to school': ['festive-backtoschool', 'pictures:School'], 'Labor Day': ['festive-laborday'], 'Rosh Hashanah': ['festive-roshhashanah'], 'Oktoberfest': ['festive-oktoberfest'], 'Autumn': ['festive-autumn', 'wreath-autumn'],
      'Día de los Muertos': ['festive-diademuertos'], 'Halloween': ['festive-halloween', 'pumpkin', 'ghost', 'list:halloween-more'], 'Diwali': ['festive-diwali', 'list:occ-diwali'], 'Remembrance & Veterans Day': ['festive-remembrance'],
      'Thanksgiving': ['festive-thanksgiving', 'list:occ-thanksgiving'], 'Hanukkah': ['festive-hanukkah', 'list:occ-hanukkah'], 'Christmas': ['festive-christmas', 'wreath-noel', 'list:xmas-more'], 'Kwanzaa': ['festive-kwanzaa'],
      'New Year’s Eve': ['festive-newyearseve', 'fest-partyhorn'], 'Winter': ['festive-winter', 'snowgrown', 'snow'] } },
    { id: 'harvest', name: 'Halloween & harvest', subjects: { Pumpkins: ['pumpkin', 'list:h-pumpkins'], 'Gourds & squash': ['gourd', 'list:fruit-gourds'], Ghosts: ['ghost', 'list:h-ghosts'], 'Spooky things': ['list:halloween-more'], 'October pictures': ['pictures:October'], 'November pictures': ['pictures:November'] } },
    { id: 'office', name: 'Office & computers', subjects: { Documents: ['doc', 'list:o-docs'], Folders: ['folder', 'list:o-folders'], Calendars: ['calendar', 'list:o-cal'], Computers: ['computer', 'list:o-comp'], 'Computer parts': ['device', 'list:o-dev'], 'Office pictures': ['pictures:Office', 'pictures:Tech'] } },
    { id: 'styles', name: 'Styles (fills and layouts)', subjects: { Hearts: ['heart-st', 'hands', 'list:styles-heart'], Stars: ['star-st', 'list:styles-star'], Circles: ['round-st', 'list:styles-circle'], Clouds: ['cloud-st', 'list:styles-cloud'] } },
    { id: 'nature', name: 'Plants & flowers', subjects: { Clusters: ['clhydrangea', 'cllacecap', 'clgeranium', 'cllilac', 'clallium', 'clbougain', 'clqal', 'clverbena'], Flowers: ['flower', 'rose', 'peony', 'daisy', 'sunflower', 'lily', 'dahlia', 'poppy', 'hibiscus', 'gerbera', 'cosmos', 'anemone', 'sakura', 'marigold', 'zinnia', 'aster', 'mum', 'lotus', 'camellia', 'clematis', 'tulip', 'poinsettia'], Trees: ['leafy', 'canopy', 'plansym', 'shrub', 'conifer', 'palm'], Leaves: ['botleaf', 'leaf1', 'stemleaf', 'meadow'], Pictures: ['pictures:Nature'] } },
    { id: 'geometry', name: 'Geometry & maths', subjects: { 'Polygons & stars': ['geopoly', 'list:geo-geopoly'], 'Math curves': ['geocurve', 'list:geo-geocurve'], 'Rose curves': ['georose', 'list:geo-georose'], Spirograph: ['geospiro', 'list:geo-geospiro'], 'Lissajous & harmonograph': ['geoliss', 'list:geo-geoliss'], 'Spirals & phyllotaxis': ['geospiral', 'list:geo-geospiral'], 'Guilloché': ['geoguill', 'list:geo-geoguill'], 'Diatoms & radiolaria': ['geodiatom', 'list:geo-geodiatom'], 'Sacred geometry': ['geosacred', 'list:geo-geosacred'], 'Pattern tiles': ['geotile', 'list:geo-geotile'], Fractals: ['geofractal', 'list:geo-geofractal'] } },
    { id: 'hands', name: 'Hands, paws & tracks', subjects: { 'Paw prints & trails': ['paw', 'list:paws'], 'Hands & gestures': ['hand', 'list:hands'] } },
    { id: 'compass', name: 'Compass, sundial & corners', subjects: { 'Compass & sundial': ['compass', 'list:compass'] } },
    { id: 'rules', name: 'Dividers & rules', subjects: { Dividers: ['divider', 'list:dividers'] } },
    { id: 'kitchen', name: 'Kitchen & tableware', subjects: { 'Vases, urns & jars': ['turned', 'list:k-vases'], 'Bottles': ['list:k-bottles'], 'Cups, glasses & bowls': ['list:k-cups'], 'Teapots, pitchers & pots': ['list:k-pots'], 'In gold, glass, silver, wood…': ['list:k-materials'] } },
    { id: 'fruit', name: 'Fruit & vegetables', subjects: { 'Whole fruit': ['list:fruit'], 'Slices': ['list:fruit-slices'], 'Gourds, pumpkins & pears': ['gourd', 'list:fruit-gourds', 'pumpkin', 'list:turned-fruit'] } },
    { id: 'gems', name: 'Gems & jewels', subjects: { 'Cuts': ['gem', 'list:gem-cuts'], 'Stones': ['list:gem-stones'], 'Jewellery': ['list:gem-jewellery'] } },
    { id: 'paintings', name: 'Famous paintings', subjects: { 'Paintings': ['list:paintings'], 'Styles (colouring pages, wash, poster…)': ['painting', 'list:painting-styles'] } },
    { id: 'space', name: 'Space & sky', subjects: { 'Planets': ['planet', 'list:space-planets', 'list:sky-planets'], 'The Sun': ['list:space-sun'], 'Dwarf planets (plutoids)': ['list:space-dwarfs'], 'Moons': ['list:space-moons', 'list:sky-moon'], 'Asteroids': ['spacerock', 'list:space-asteroids'], 'Comets & meteors': ['list:space-comets'], 'Galaxies': ['deepspace', 'list:space-galaxies'], 'Nebulae, stars & black holes': ['list:space-deep'], 'Constellations': ['list:space-constellations'], 'Spacecraft': ['spacecraft', 'list:space-craft'], 'Astronauts': ['list:space-people'], 'Sun & moon (classic)': ['list:sky-moon'], 'Stars & fireworks': ['party-shooting-star', 'party-star-garland', 'list:li-fireworks', 'star-st', 'cloud-st'] } },
    { id: 'sea', name: 'Sea & shore', subjects: { 'Shells': ['sea', 'list:sea-shells'], 'Sea creatures': ['list:sea-creatures'], 'Fish & whales': ['list:sea-fish'], 'Nautical': ['list:sea-nautical', 'building-lighthouse', 'building-beach-hut', 'orb-pearl', 'orb-beach-ball'] } },
    { id: 'insects', name: 'Butterflies & insects', subjects: { 'Butterflies': ['wings', 'list:ins-butterflies'], 'Moths': ['list:ins-moths'], 'Bees, beetles & bugs': ['list:ins-bugs'], 'Resting (wings tilted)': ['list:ins-resting'] } },
    { id: 'sports', name: 'Sports & games', subjects: { 'Balls': ['orb', 'list:sp-balls'], 'Pool & billiards': ['list:sp-pool'], 'Chess & games': ['list:turned-games', 'orb-marble'], 'Trophies & prizes': ['list:li-prizes'] } },
    { id: 'lights', name: 'Lights & celebrations', subjects: { 'Fireworks': ['party', 'list:li-fireworks'], 'Balloons': ['list:li-balloons'], 'Party': ['list:li-party', 'list:orbs-party'], 'Holiday lights': ['list:li-holiday'], 'Candles & lanterns': ['list:turned-lights'] } },
    { id: 'buildings', name: 'Buildings & places', subjects: { 'Homes': ['building', 'list:b-homes'], 'Landmarks & towers': ['list:b-landmarks'], 'Farm & garden': ['list:b-garden'], 'Night & snow': ['list:b-night'] } },
    { id: 'sweets', name: 'Sweets & bakery', subjects: { 'Cakes & bakes': ['bakery', 'list:sw-bakes', 'list:turned-cakes'], 'Sweets & candy': ['list:sw-sweets', 'ribbon', 'wrapped'], 'Ice cream & lollies': ['list:sw-ice'] } },
    { id: 'pictures', name: 'Pictures', subjects: '@pictures' },
    { id: 'safety', name: 'Safety signs (ISO 7010: warning, prohibition, mandatory, fire, safe condition)', subjects: '@safety' },
    { id: 'lineart', name: 'Line art (colouring pages)', subjects: '@lineart' },   // the line-art masters, by the group of the picture each was drawn from   // one subject per picture group
    { id: 'travel', name: 'Travel & post', subjects: { 'Travel set (stamps, tags, tickets, seals, postcards)': ['list:travel'] } },   // abd-shapes-travel.js: the 20 baked travel pieces; Compose › ✈ Travel makes more
    { id: 'more', name: 'More shapes', subjects: '@rest' },         // every shape family no other section has
  ];
  const SKEY = 'abdcraft-gen-sections';
  let MINE = (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || []; } catch (e) { return []; } })();
  const famOfPic = (id) => window.ABD_picvary && ABD_picvary.famOf[id];
  const expand = (entry) => { const e = String(entry).trim(), pv = window.ABD_picvary;
    if (/^pictures:/i.test(e)) { const c = e.slice(9).trim(); return pv && pv.byCat[c] ? pv.byCat[c].map((id) => pv.famOf[id]) : []; }
    if (/^picture:/i.test(e)) { const f = famOfPic(e.slice(8).trim()); return f ? [f] : []; }
    if (/^list:/i.test(e)) { const L = window.ABD_presets && ABD_presets.LISTS[e.slice(5).trim()]; return L ? L.filter((f) => FAM()[f]) : []; }
    return FAM()[e] || ['bauble', 'cane', 'star', 'bell', 'holly', 'gift'].includes(e) ? [e] : []; };
  function sections() {   // the sections in use: built-in, then yours; '@pictures' and '@rest' filled in
    const out = SECTIONS0.map((x) => ({ ...x, built: true })); MINE.forEach((m) => { if (!m || !m.id) return; const i = out.findIndex((x) => x.id === m.id); if (m.hide) { if (i >= 0) out.splice(i, 1); return; } const v = { ...m, built: false }; if (i >= 0) out[i] = v; else out.push(v); });
    const pv = window.ABD_picvary, named = new Set();
    const LA = 'Line art: ', SF = 'Safety sign: '; out.forEach((x) => { if (x.subjects === '@safety') x.subjects = pv ? Object.fromEntries(pv.cats.filter((c) => c.startsWith(SF)).map((c) => [c.slice(SF.length), ['pictures:' + c]])) : {}; if (x.subjects === '@pictures') x.subjects = pv ? Object.fromEntries(pv.cats.filter((c) => !c.startsWith(LA) && !c.startsWith(SF)).map((c) => [c, ['pictures:' + c]])) : {};
      if (x.subjects === '@lineart') x.subjects = pv ? Object.fromEntries(pv.cats.filter((c) => c.startsWith(LA)).map((c) => [c.slice(LA.length), ['pictures:' + c]])) : {}; });
    out.forEach((x) => { if (x.subjects && typeof x.subjects === 'object') Object.values(x.subjects).forEach((L) => [].concat(L).forEach((e) => expand(e).forEach((f) => named.add(f)))); });
    out.forEach((x) => { if (x.subjects === '@rest') { const rest = Object.keys(FAM()).filter((f) => !FAM()[f].pic && !named.has(f)); x.subjects = rest.length ? { 'Other shapes': rest } : {}; } });
    return out.filter((x) => Object.keys(x.subjects || {}).length); }
  const famsOf = (sec, sub) => { const L = []; Object.entries(sec.subjects).forEach(([k, v]) => { if (!sub || sub === k) [].concat(v).forEach((e) => expand(e).forEach((f) => { if (!L.includes(f)) L.push(f); })); }); return L; };
  const KEY = 'abdcraft-gen-look';
  let look = (() => { try { return localStorage.getItem(KEY) || 'colour'; } catch (e) { return 'colour'; } })();
  const OPT = Object.assign({ style: 'shaded', n: 1, lab: 'names', start: '', pcat: '', line: -40, ovs: ['none'], ova: 55, lns: ['none'] }, (() => { try { return JSON.parse(localStorage.getItem(KEY + '-opt')) || {}; } catch (e) { return {}; } })());
  const keepOpt = () => { try { localStorage.setItem(KEY + '-opt', JSON.stringify(OPT)); } catch (e) { /* private mode */ } };
  const COUNTS = [1, 2, 5, 10, 15, 20, 25, 50, 100, 200, 500, 1000, 2500, 5000];
  // LOOKS as ticks (any number): each piece made takes one of the ticked looks; the first ticked one is the preview
  const LOOKT = [['flat', 'Flat', 'Plain colours, no lines'], ['inked', 'Inked', 'Black and white line art, coloured in'], ['shaded', 'Shaded', 'Inked, with light, shading and highlights'], ['real', 'Realistic', 'Light, highlights and a shadow, no ink lines'],
    ['photo', 'Photo', 'Realistic with depth: rounded volume, soft shadows in the hollows, fine grain'], ['drawn', 'Drawing', 'A pen drawing: paper-light colour, sepia lines, hatching'], ['bw', 'Black and white', 'White fills and black lines: prints well and can be coloured in'], ['grey', 'Grey', 'Black and white with grey: black ink lines, each colour turned into its grey of the same lightness'], ['one', 'One ink', 'One colour with white gaps']];
  if (!Array.isArray(OPT.looks) || !OPT.looks.length) OPT.looks = [look === 'colour' ? OPT.style || 'shaded' : look];
  if (!Array.isArray(OPT.arts) || !OPT.arts.length) OPT.arts = ['none'];
  const syncLook = () => { const f = OPT.looks[0] || 'shaded'; if (f === 'bw' || f === 'one' || f === 'grey') look = f; else { look = 'colour'; OPT.style = f; } };
  const rndPick = (L, seed) => L[Math.floor(rndAt(seed) * L.length) % L.length];
  const lookFor = (seed, all) => { const L = all && OPT.looks.length < 2 ? LOOKT.map((x) => x[0]) : OPT.looks, v = rndPick(L, seed * 5 + 11); return v === 'bw' || v === 'one' ? { mode: v, look: 'shaded' } : v === 'grey' ? { mode: v, look: 'inked' } : { mode: 'colour', look: v }; };
  const fxFor = (seed) => { const fx = {}, vary = OPT.fxv !== false, amt = (v, k) => (vary ? Math.round(v * rndAt(seed * 23 + k)) : v), art = rndPick(OPT.arts, seed * 29 + 3);
    if (art && art !== 'none') { fx.art = art; if (vary) fx.artAmt = 30 + Math.round(rndAt(seed * 31 + 5) * 50); }
    if (OPT.fxw) { const v = amt(OPT.fxw, 1); if (v) fx.wobble = v; } if (OPT.fxp) { const v = amt(OPT.fxp, 4); if (v) fx.pen = v; } if (OPT.fxr) { const v = amt(OPT.fxr, 2); if (v) fx.round = v; } if (OPT.fxa) { const v = vary ? Math.round(OPT.fxa * (rndAt(seed * 37 + 7) * 2 - 1)) : OPT.fxa; if (v) fx.aspect = v; }
    if (OPT.line) fx.line = OPT.line;   // line weight for every piece (− thinner for finer detail)
    { const ov = rndPick(OPT.ovs || [], seed * 41 + 9); if (ov && ov !== 'none') { fx.ov = ov; fx.ovAmt = vary ? Math.max(10, Math.round((OPT.ova || 55) * (0.6 + rndAt(seed * 43 + 11) * 0.6))) : OPT.ova || 55; } }
    { const ln = rndPick(OPT.lns || [], seed * 47 + 13); if (ln && ln !== 'none' && window.ABD_strokes && ABD_strokes.OVER[ln]) fx.over = ln; }   // lines over colour: each piece takes one of the ticked styles
    return Object.keys(fx).length ? fx : null; };
  const FAM = () => (window.ABD_geo && ABD_geo.shapes) || {};
  const label = (id) => { const s = FAM()[id]; return s ? s.l : ({ bauble: 'Bauble', cane: 'Candy cane', star: 'Christmas star', bell: 'Bell', holly: 'Holly', gift: 'Gift box' }[id] || id); };
  const cache = new Map();
  function thumb(id) { syncLook(); const k = id + '|' + look + '|' + OPT.style; if (cache.has(k)) return cache.get(k);
    let s = ''; try { const a = ABD_geo.make({ kind: 'deco', fam: id, v: {}, mode: look, look: OPT.style, col: '#1d2330' }); s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.vb.join(' ')}" width="100%" height="100%">${a.body}</svg>`; } catch (e) { s = ''; }
    cache.set(k, s); return s; }
  const openOn = (id, extra = {}) => ABD_geo.open('deco', { kind: 'deco', fam: id, v: {}, col: '#1d2330', mode: look, look: OPT.style, ...extra });

  const css = E('style', { id: 'abd-gen-css' }, `.abd-gen{display:grid;grid-template-rows:repeat(2,34px);grid-auto-flow:column;grid-auto-columns:34px;gap:3px;padding:0 2px}
    .abd-gen button{width:34px;height:34px;padding:2px;border:1px solid #d9dde7;border-radius:6px;background:#fff;cursor:pointer;display:flex}
    .abd-gen button:hover{border-color:#7c3aed;box-shadow:0 0 0 2px #ede9fe}.abd-gen button:focus-visible{outline:2px solid #7c3aed}
    .abd-gen button{position:relative}.abd-gen .x{position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#fff;border:1px solid #c9cedb;font:10px/12px system-ui;text-align:center;color:#555;display:none}.abd-gen button:hover .x{display:block}.abd-gen .x:hover{background:#fee2e2;color:#b91c1c}
    .abd-gen-none{grid-row:1/3;grid-column:span 3;width:108px;font:10.5px/1.3 system-ui;color:#7a8091;display:flex;align-items:center;text-align:center;cursor:help}
    .abd-genlook{display:flex;flex-direction:column;gap:3px;font:11.5px system-ui;color:#3b4150;padding:2px 4px}.abd-genpanel{padding:6px 8px 10px;display:flex;flex-direction:column;gap:6px}.abd-genpanel .abd-gp-row{display:flex;flex-wrap:wrap;gap:4px}.abd-genpanel .abd-gp-h{font:600 10.5px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#6b7280;margin-top:4px}
    .abd-pick{display:flex;gap:6px;align-items:flex-start}.abd-pick-sels{display:flex;flex-direction:column;gap:3px}.abd-pick-sels select{width:150px}
    .abd-genpanel .abd-pick{flex-direction:column;align-items:stretch}.abd-genpanel .abd-pick-sels{display:grid;grid-template-columns:1fr 1fr;gap:4px}.abd-genpanel .abd-pick-sels select{width:100%;min-width:0}.abd-genpanel .abd-pick-sels>div{grid-column:1/-1}
    .abd-kinds{position:fixed;z-index:2147482500;background:#fff;border:1px solid #cbd2e1;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.22);padding:10px 12px;font:12px system-ui;color:#2b3140;max-height:70vh;overflow:auto;width:min(560px,92vw)}
    .abd-kinds .k-sec{break-inside:avoid;margin:0 0 6px}.abd-kinds .k-cols{columns:3 150px;column-gap:14px}.abd-kinds label{display:flex;gap:4px;align-items:center;cursor:pointer;padding:1px 0}.abd-kinds .k-h{font-weight:600;margin-top:2px}
    .abd-genpanel .abd-gen{grid-template-rows:none;grid-auto-flow:row;grid-template-columns:repeat(auto-fill,34px);grid-auto-columns:auto}.abd-genpanel .abd-gen-none{grid-row:auto;grid-column:1/-1;width:auto;justify-content:center}.abd-genpanel .abd-genopt{grid-template-columns:auto;padding:0}
    .abd-genopt{display:grid;grid-template-columns:auto auto;gap:6px 10px;align-items:center;font:11.5px system-ui;color:#3b4150;padding:4px 4px 0}.abd-genopt label{display:flex;gap:5px;align-items:center}.abd-genopt select,.abd-genopt input{height:21px;padding:0 2px;box-sizing:border-box;font-size:11.5px}.abd-genlook label{display:flex;gap:4px;align-items:center;cursor:pointer}
    .abd-genticks{display:grid;grid-template-rows:repeat(4,auto);grid-auto-flow:column;gap:1px 10px;font:11px system-ui;color:#3b4150;padding:2px 4px}.abd-genticks label{display:flex;gap:4px;align-items:center;cursor:pointer;white-space:nowrap}.abd-genpanel .abd-genticks{grid-template-rows:none;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));grid-auto-flow:row}
    .abd-tree{display:flex;flex-direction:column;gap:4px;font:12px system-ui;color:#2b3140}.abd-tree-rows{max-height:320px;overflow:auto;border:1px solid #d9dde7;border-radius:6px;padding:2px 0;background:#fff}.abd-tree-row{display:flex;gap:4px;align-items:center;padding:1px 6px;cursor:pointer;user-select:none;min-height:22px}.abd-tree-row:hover{background:#f3f0ff}.abd-tree-row.on{background:#ede9fe;color:#4c1d95;font-weight:600}.abd-tree-row.in{background:#faf8ff}.abd-tree-row:focus-visible{outline:2px solid #7c3aed;outline-offset:-2px}.abd-tree-row .tw{width:12px;color:#6b7280;text-align:center}.abd-tree-row input{margin:0}.abd-tree-row .th{width:20px;height:20px;display:inline-flex}.abd-tree-row .th svg{width:20px;height:20px}.abd-tree-row .tx{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.abd-tree-row small{color:#8a90a0}.abd-tree-info{font:10.5px system-ui;color:#6b7280}.abd-treewin{width:min(420px,94vw)}`);
  if (!document.getElementById('abd-gen-css')) document.head.append(css);

  const boxes = [], CT = {}, CM = {}; let lookN = 0;
  const syncOpt = () => document.querySelectorAll('[data-opt]').forEach((e) => { const k = e.dataset.opt; if (k === 'look') e.checked = e.value === look; else if (document.activeElement !== e) e.value = String(OPT[k] ?? ''); });   // ribbon and panel show the same
  const ctl = (name, fn) => { CT[name] = fn; ABD.addCtl(name, fn); }, cmd = (id, c) => { CM[id] = c; ABD.addCmd(id, c); };   // the ribbon and the Design & save tab share them
  function grid(ids) { const box = E('div', { class: 'abd-gen', role: 'list' }); const fill = () => box.replaceChildren(...(typeof ids === 'function' ? ids() : ids).filter((id) => FAM()[id] || ['bauble', 'cane', 'star', 'bell', 'holly', 'gift'].includes(id)).map((id) => {
      const b = E('button', { type: 'button', role: 'listitem', title: `${label(id)}: open it in the Shape maker (sliders, Mix, Ten ideas, layers)${FAM()[id] && FAM()[id].tip ? ' · ' + FAM()[id].tip : ''}`, 'aria-label': label(id), onclick: () => openOn(id),
        oncontextmenu: (e) => { if (!FAM()[id]) return; e.preventDefault(); e.stopPropagation(); if (typeof menu === 'function') menu(e.clientX, e.clientY, [{ head: label(id) }, { label: 'Open it in the Shape maker', act: () => openOn(id) },
          { label: '＋ Add it to the Kept list', act: () => keep({ fam: id, v: {}, col: '#1d2330', mode: look, look: OPT.style }, true).then(() => say('✓ In the Kept list')) },
          { label: `✨ Make ${OPT.n > 1 ? OPT.n : 10} into the Kept list`, act: () => makeMany(id, OPT.n > 1 ? OPT.n : 10) }]); } });
      b.innerHTML = thumb(id); return b; })); fill(); boxes.push(fill); box.refill = fill; return box; }
  // the picker: section ▸ subject ▸ its shapes; ✨ makes many from the subject (or the whole section), 🎲 opens one
  const pickers = [];
  // the TREE: section ▸ subject ▸ item. Click picks one (with everything under it); Ctrl+click adds or removes; Shift+click picks a
  // run; the tick boxes do the same as Ctrl+click (touch). ✨ Make draws from everything picked; double-click an item to open it
  const TSEL = new Set(OPT.tsel || []), TOPEN = new Set(OPT.topen || []); let tLast = '', tFind = '';
  const kS = (sec) => 'S:' + sec.id, kJ = (sec, sub) => 'J:' + sec.id + '|' + sub, kI = (sec, sub, f) => 'I:' + sec.id + '|' + sub + '|' + f;
  const tSave = () => { OPT.tsel = [...TSEL]; OPT.topen = [...TOPEN]; keepOpt(); };
  function picked() { const L = [], add = (f) => { if (!L.includes(f)) L.push(f); };
    sections().forEach((sec) => { const all = TSEL.has(kS(sec)); Object.keys(sec.subjects).forEach((sub) => { const sj = all || TSEL.has(kJ(sec, sub)); famsOf(sec, sub).forEach((f) => { if (sj || TSEL.has(kI(sec, sub, f))) add(f); }); }); }); return L; }
  const pickN = () => picked().length;
  // while a search is typed, the picks it hides are a trap (user, 2026-12-26: searched "snow", ticked 2, got 495 kinds): the window's Make uses only what the search shows
  const tHit = (f) => { const q = tFind.trim().toLowerCase(); return !q || label(f).toLowerCase().includes(q) || f.includes(q); };
  const pickedShown = () => picked().filter(tHit);
  function treeEl(onChange, tall) {
    const rows = E('div', { class: 'abd-tree-rows', role: 'tree', 'aria-multiselectable': 'true', style: tall ? 'max-height:46vh' : '' }), find = E('input', { type: 'search', placeholder: 'Find (rose, ball, gem…)', value: tFind, 'aria-label': 'Find in the tree', title: 'Show only the items whose name has this (their sections open by themselves)', style: 'width:100%;box-sizing:border-box;font:12px system-ui' });
    const info = E('div', { class: 'abd-tree-info' });
    const vis = []; // the rows shown, in order (for Shift+click)
    const draw = () => { vis.length = 0; const q = tFind.trim().toLowerCase(), out = [];
      sections().forEach((sec) => { const subs = Object.keys(sec.subjects), m = (f) => !q || label(f).toLowerCase().includes(q) || f.includes(q), secHit = subs.some((sub) => famsOf(sec, sub).some(m)); if (q && !secHit) return;
        const sOpen = q ? true : TOPEN.has(kS(sec)), sSel = TSEL.has(kS(sec));
        out.push(row(kS(sec), 0, sec.name, famsOf(sec).length, sOpen, sSel, false, true)); if (!sOpen) return;
        subs.forEach((sub) => { const fs = famsOf(sec, sub).filter(m); if (q && !fs.length) return; const jOpen = q ? true : TOPEN.has(kJ(sec, sub)), jSel = TSEL.has(kJ(sec, sub));
          out.push(row(kJ(sec, sub), 1, sub, famsOf(sec, sub).length, jOpen, jSel, sSel, true)); if (!jOpen) return;
          fs.forEach((f) => out.push(row(kI(sec, sub, f), 2, label(f), 0, false, TSEL.has(kI(sec, sub, f)), sSel || jSel, false, f))); }); });
      rows.replaceChildren(...out); const n = pickN(), sh = q ? pickedShown().length : n;
      info.style.color = q && sh < n ? '#b45309' : ''; info.style.fontWeight = q && sh < n ? '600' : '';
      info.textContent = !n ? 'Click a section, subject or item (Ctrl+click: several, Shift+click: a run)' : q && sh < n ? `${sh} of your ${n} picks match “${tFind.trim()}”: ✨ Make makes only these ${sh} (clear the search to make all ${n})` : `${n} picked · Ctrl+click adds or removes, Shift+click a run`; };
    const row = (key, lvl, text, n, open, sel, inSel, kids, fam) => { vis.push(key);
      const tw = kids ? E('span', { class: 'tw', title: open ? 'Close' : 'Open', onclick: (e) => { e.stopPropagation(); if (TOPEN.has(key)) TOPEN.delete(key); else TOPEN.add(key); tSave(); draw(); } }, open ? '▾' : '▸') : E('span', { class: 'tw' }, '');
      const cb = E('input', { type: 'checkbox', checked: sel || null, title: 'Pick or unpick (like Ctrl+click)', onclick: (e) => { e.stopPropagation(); toggle(key); } });
      return E('div', { class: 'abd-tree-row' + (sel ? ' on' : inSel ? ' in' : ''), role: 'treeitem', 'aria-selected': String(!!sel), 'aria-level': lvl + 1, tabindex: 0, style: `padding-left:${4 + lvl * 14}px`, title: fam ? `${text}: double-click to open it in the Shape maker${FAM()[fam] && FAM()[fam].tip ? ' · ' + FAM()[fam].tip : ''}` : `${text} (${n})`,
        onclick: (e) => click(key, e), ondblclick: () => { if (fam) openOn(fam); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(key, e); } if (kids && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { if (e.key === 'ArrowRight') TOPEN.add(key); else TOPEN.delete(key); tSave(); draw(); rows.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus(); } }, 'data-k': key },
        tw, cb, fam ? (() => { const t = E('span', { class: 'th' }); t.innerHTML = thumb(fam); return t; })() : null, E('span', { class: 'tx' }, text), n ? E('small', {}, String(n)) : null); };
    const toggle = (key) => { if (TSEL.has(key)) TSEL.delete(key); else TSEL.add(key); tLast = key; done(); };
    const click = (key, e) => { if (e.ctrlKey || e.metaKey) return toggle(key);
      if (e.shiftKey && tLast && vis.includes(tLast)) { const a = vis.indexOf(tLast), b = vis.indexOf(key); for (let i = Math.min(a, b); i <= Math.max(a, b); i++) TSEL.add(vis[i]); done(); return; }
      TSEL.clear(); TSEL.add(key); tLast = key; done(); };
    const done = () => { tSave(); draw(); onChange && onChange(); pickers.forEach((f) => f !== redraw && f()); };
    const redraw = () => draw(); pickers.push(redraw);
    find.oninput = () => { tFind = find.value; draw(); };
    draw(); return E('div', { class: 'abd-tree' }, find, rows, info); }
  function inView() { const L = []; sections().forEach((sec) => famsOf(sec).forEach((f) => { if (tHit(f) && !L.includes(f)) L.push(f); })); return L; }
  // the picker window (user, 2026-12-26: "a selection palette… make selected items, make all items… so much it's a little confusing"):
  // every Make button says what it makes and how many; palettes keep named sets of ticks to come back to
  function treeWin(at) { document.querySelectorAll('.abd-treewin').forEach((x) => x.remove()); const pop = E('div', { class: 'abd-kinds abd-treewin', role: 'dialog', 'aria-label': 'Pick sections, subjects and items' });
    const n = () => (OPT.n > 1 ? OPT.n : 10), bt = (t, f) => E('button', { class: 'btn', type: 'button', title: t, onclick: f });
    const mk = (L, what) => { if (L.length) makeMany(L, n()); else say('Nothing to make: ' + what); };
    const bTick = bt('Make variations of every ticked item (How many each, or 10), into Kept', () => mk(picked(), 'tick something first'));
    const bTickV = bt('Make only the ticked items the search shows (the other ticks stay ticked but are not made)', () => mk(pickedShown(), 'no ticked item in this search'));
    const bAll = bt('Make every item the tree shows now, ticked or not (with a search: everything it found)', () => mk(inView(), 'the tree shows nothing'));
    const bClr = bt('Untick everything (also ticks a search hides)', () => { TSEL.clear(); tSave(); pickers.forEach((f) => f()); });
    // palettes: named sets of ticks, kept in this browser
    OPT.tsets = OPT.tsets || {}; const palSel = E('select', { title: 'Palettes: your saved sets of ticks. Pick one to tick exactly those again', style: 'flex:1;min-width:0;font:12px system-ui', onchange: (e) => { const v = e.target.value; if (!v || !OPT.tsets[v]) return; TSEL.clear(); OPT.tsets[v].forEach((k) => TSEL.add(k)); tSave(); pickers.forEach((f) => f()); } });
    const fillPal = () => { const names = Object.keys(OPT.tsets).sort(); palSel.replaceChildren(E('option', { value: '' }, names.length ? `Palettes (${names.length})…` : 'Palettes: none saved yet'), ...names.map((k) => E('option', { value: k }, `${k} (${OPT.tsets[k].length})`))); };
    const savePal = bt('Save the ticks as a palette (a named set to come back to)', () => { if (!TSEL.size) { say('Tick something first'); return; } const nm = (prompt('Name for this palette of ticks:', tFind.trim() || 'My picks') || '').trim().slice(0, 40); if (!nm) return; OPT.tsets[nm] = [...TSEL]; keepOpt(); fillPal(); palSel.value = nm; say(`✓ Palette “${nm}” saved`); });
    const delPal = bt('Delete the palette chosen in the list', () => { const v = palSel.value; if (!v) { say('Choose a palette in the list first'); return; } delete OPT.tsets[v]; keepOpt(); fillPal(); say(`Palette “${v}” deleted`); });
    savePal.textContent = '💾 Save'; delPal.textContent = '🗑'; fillPal();
    const lab = () => { const t = pickN(), q = tFind.trim(), tv = q ? pickedShown().length : t, av = inView().length;
      bTick.textContent = `✨ Make ticked (${t})`; bTick.disabled = !t;
      bTickV.textContent = `✨ Make ticked in view (${tv})`; bTickV.style.display = q && tv < t ? '' : 'none'; bTickV.disabled = !tv;
      bAll.textContent = q ? `✨ Make all found (${av})` : `✨ Make all (${av})`;
      bClr.textContent = t ? `✕ Clear ${t} tick${t > 1 ? 's' : ''}` : 'Clear'; bClr.disabled = !t; };
    pickers.push(lab);
    pop.append(E('div', { style: 'display:flex;gap:6px;align-items:center;margin-bottom:6px' }, E('b', { style: 'flex:1' }, 'Pick what to make'), bt('Close (Esc)', () => pop.remove())),
      E('div', { style: 'display:flex;gap:4px;align-items:center;margin-bottom:6px' }, palSel, savePal, delPal),
      treeEl(lab, true),
      E('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px' }, bTick, bTickV, bAll, bClr));
    pop.querySelector('button[title^="Close"]').textContent = 'Close'; lab();
    const findIn = pop.querySelector('input[type="search"]'); if (findIn) findIn.addEventListener('input', lab);
    document.body.append(pop); const r = at && at.getBoundingClientRect ? at.getBoundingClientRect() : { left: 40, bottom: 80 }; pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 4)) + 'px';
    const off = (e) => { if (!pop.contains(e.target) && !(at && at.contains && at.contains(e.target))) { pop.remove(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true)); pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.remove(); }); }
  ctl('@gen.pick', (inPane) => {
    const box = grid(() => { const L = picked(); return L.length > 48 ? L.slice(0, 48) : L; }), n = () => (OPT.n > 1 ? OPT.n : 10), b = (l, t, f) => E('button', { class: 'btn', type: 'button', title: t, style: 'padding:1px 6px', onclick: f }, l);
    const cnt = E('span', { style: 'font:11px system-ui;color:#5b6170' }); const upd = () => { const k = pickN(); cnt.textContent = k ? `${k} picked` : 'nothing picked'; box.refill(); }; pickers.push(upd);
    const make = b('✨ Make', 'Make variations from everything picked in the tree: How many, or 10 when it is 1; each in one of the ticked looks and art styles. All go into Kept', () => { const L = picked(); if (L.length) makeMany(L, n()); else say('Pick something in the tree first (🌳)'); });
    const one = b('🎲', 'One at random from what is picked, in the Shape maker', () => { const L = picked(); if (L.length) { const s = rndSeed(), lk = lookFor(s); openOn(L[Math.floor(Math.random() * L.length)], { v: { seed: s }, ...lk, fx: fxFor(s) }); } });
    const sec = b('✎', 'Sections…: see every section and subject, make your own, change or hide one (kept in this browser; save or load as a .json file)', () => sectionsWin());
    const clr = b('✕', 'Clear: unpick everything', () => { TSEL.clear(); tSave(); pickers.forEach((f) => f()); });
    if (inPane === true) { const t = treeEl(upd); upd(); return E('div', { class: 'abd-pick' }, t, E('div', { style: 'display:flex;gap:3px;align-items:center' }, make, one, clr, sec, cnt), box); }
    const open = b('🌳 Pick…', 'Pick sections, subjects and items in a tree (Ctrl+click several, Shift+click a run)', (e) => treeWin(e.currentTarget)); upd();
    return E('div', { class: 'abd-pick' }, E('div', { class: 'abd-pick-sels' }, open, E('div', { style: 'display:flex;gap:3px' }, make, one, clr, sec), cnt), box); });

  ctl('@gen.look', () => { const box = E('div', { class: 'abd-genticks', role: 'group', 'aria-label': 'Looks' });
    LOOKT.forEach(([v, l, t]) => box.append(E('label', { title: t + ' (tick as many as you like: each piece takes one; the first ticked is the preview)' }, E('input', { type: 'checkbox', 'data-look': v, checked: OPT.looks.includes(v) || null, style: 'margin:0', onchange: (e) => {
      const L = LOOKT.map((x) => x[0]).filter((k) => (k === v ? e.target.checked : OPT.looks.includes(k))); if (!L.length) { e.target.checked = true; return; } OPT.looks = L; syncLook(); keepOpt(); document.querySelectorAll('[data-look]').forEach((c) => { c.checked = OPT.looks.includes(c.dataset.look); }); boxes.forEach((f) => f()); } }), l)));
    return box; });
  ctl('@gen.finish', () => { const FIN = (window.ABD_geo && ABD_geo.finishes) ? ABD_geo.finishes() : [['none', 'None', '']], arts = E('div', { class: 'abd-genticks', role: 'group', 'aria-label': 'Art styles' });
    FIN.forEach(([v, l, t]) => arts.append(E('label', { title: (t || l) + ' (tick several: each piece takes one)' }, E('input', { type: 'checkbox', 'data-art': v, checked: OPT.arts.includes(v) || null, style: 'margin:0', onchange: (e) => {
      const L = FIN.map((x) => x[0]).filter((k) => (k === v ? e.target.checked : OPT.arts.includes(k))); if (!L.length) { e.target.checked = true; return; } OPT.arts = L; keepOpt(); document.querySelectorAll('[data-art]').forEach((c) => { c.checked = OPT.arts.includes(c.dataset.art); }); } }), l)));
    const sl = (k, l, mn, mx, t) => E('label', { title: t }, l, E('input', { type: 'range', min: mn, max: mx, step: 1, value: OPT[k] || 0, 'data-opt': k, style: 'width:70px', title: t + ' (double-click: 0)', oninput: (e) => { OPT[k] = +e.target.value; keepOpt(); }, ondblclick: (e) => { e.target.value = 0; OPT[k] = 0; keepOpt(); } }));
    const shape = E('div', { class: 'abd-genopt', style: 'grid-template-columns:auto' }, sl('fxp', 'Pen', -100, 100, 'Pen for every piece: 0 = as drawn; − a dry pen (the ink goes lighter and streaky on straights and at the ends, like a dry brush); + a wet pen (ink pools in curves and joins)'), sl('fxw', 'Hand', -100, 100, 'Hand-drawn irregularity for every piece: 0 = exact; − a calm hand (smooth drift); + a lively hand (drift and a fine fractal edge)'), sl('fxr', 'Round', 0, 100, 'Round off sharp corners (0 = as drawn)'), sl('fxa', 'Proportion', -100, 100, 'Rectangle instead of square: + wider, − taller (0 = square)'),
      E('label', { title: 'Vary: each piece gets its own amount (up to the sliders) and its own art-style strength; off: all exactly as set' }, E('input', { type: 'checkbox', checked: OPT.fxv !== false || null, onchange: (e) => { OPT.fxv = e.target.checked; keepOpt(); } }), 'Vary each'));
    return E('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, arts, shape); });
  ctl('@gen.overlay', () => { const OV = (window.ABD_geo && ABD_geo.overlays) ? ABD_geo.overlays() : [['none', 'None', '']], box = E('div', { class: 'abd-genticks', role: 'group', 'aria-label': 'Overlay effects' });
    OV.forEach(([v, l, t]) => box.append(E('label', { title: (t || l) + ' (tick several: each piece takes one)' }, E('input', { type: 'checkbox', 'data-ov': v, checked: (OPT.ovs || ['none']).includes(v) || null, style: 'margin:0', onchange: (e) => {
      const L = OV.map((x) => x[0]).filter((k) => (k === v ? e.target.checked : (OPT.ovs || []).includes(k))); if (!L.length) { e.target.checked = true; return; } OPT.ovs = L; keepOpt(); document.querySelectorAll('[data-ov]').forEach((c) => { c.checked = OPT.ovs.includes(c.dataset.ov); }); } }), l)));
    const amt = E('label', { title: 'How strong the overlay is (each piece varies around it when Vary each is on)' }, 'Amount', E('input', { type: 'range', min: 5, max: 100, step: 1, value: OPT.ova || 55, style: 'width:70px', oninput: (e) => { OPT.ova = +e.target.value; keepOpt(); } }));
    return E('div', { style: 'display:flex;flex-direction:column;gap:3px' }, box, amt); });
  ctl('@gen.lines', () => { const LN = [['none', 'No lines over', 'The picture as its look draws it']].concat(Object.entries((window.ABD_strokes && ABD_strokes.OVER) || {}).map(([k, v]) => [k, v.l, v.tip])), box = E('div', { class: 'abd-genticks', role: 'group', 'aria-label': 'Lines over colour' });
    LN.forEach(([v, l, t]) => box.append(E('label', { title: t + ' (tick several: each piece takes one; colour pieces only, drawn on the flat colour)' }, E('input', { type: 'checkbox', 'data-ln': v, checked: (OPT.lns || ['none']).includes(v) || null, style: 'margin:0', onchange: (e) => {
      const L = LN.map((x) => x[0]).filter((k) => (k === v ? e.target.checked : (OPT.lns || []).includes(k))); if (!L.length) { e.target.checked = true; return; } OPT.lns = L; keepOpt(); document.querySelectorAll('[data-ln]').forEach((c) => { c.checked = OPT.lns.includes(c.dataset.ln); }); } }), l)));
    return box; });
  ctl('@gen.line', () => { const out = E('span', { style: 'font:11px system-ui;color:#5b6170;min-width:34px' }), show = () => { const v = OPT.line || 0; out.textContent = v ? (v < 0 ? `×${Math.round((1 + v / 100 * 0.8) * 100) / 100}` : `×${Math.round((1 + v / 100 * 1.5) * 100) / 100}`) : 'as drawn'; };
    const r = E('input', { type: 'range', min: -100, max: 100, step: 1, value: OPT.line || 0, 'data-opt': 'line', style: 'width:80px', title: 'Line weight for new pieces: 0 = as drawn; − thinner lines for finer detail; + heavier (double-click: 0)', oninput: (e) => { OPT.line = +e.target.value; keepOpt(); show(); }, ondblclick: (e) => { e.target.value = 0; OPT.line = 0; keepOpt(); show(); } });
    show(); return E('label', { title: 'Line weight for new pieces: 0 = as drawn; − thinner lines for finer detail; + heavier', style: 'display:flex;gap:4px;align-items:center;font:12px system-ui' }, 'Lines', r, out); });
  ctl('@gen.count', () => E('div', { class: 'abd-genopt' },
    E('label', { title: 'How many to make at once with Generate similar and Surprise me. All are kept (under Kept); remove the ones you don’t want' }, 'How many',
      E('select', { 'aria-label': 'How many to make', 'data-opt': 'n', style: 'font:12px system-ui', onchange: (e) => { OPT.n = +e.target.value; keepOpt(); syncOpt(); } }, ...COUNTS.map((n) => E('option', { value: n, selected: OPT.n === n }, String(n))))),
    E('label', { title: 'The seed number a batch starts from (each next one counts up: 1234, 1235…). Empty: a new random start each time. The start is written on every item and on the sheet, so a batch can be made again' }, 'Seed',
      E('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'Start seed', 'data-opt': 'start', placeholder: '🎲 random', value: OPT.start, style: 'width:78px;font:12px system-ui', onchange: (e) => { OPT.start = e.target.value.replace(/\D/g, ''); e.target.value = OPT.start; keepOpt(); syncOpt(); } })),
    E('label', { title: 'Background for shapes and pictures: none, a circle (coin), rounded square (tile), square, bordered square tile, plaque or seal; for pictures also a sticker border, tag, starburst or wheel (others round it); or mixed by the seed' }, 'Backing', E('select', { 'aria-label': 'Pictures as', 'data-opt': 'picAs', style: 'font:11.5px system-ui;margin-top:1px', onchange: (e) => { OPT.picAs = e.target.value; keepOpt(); syncOpt(); } },
      ...PIC_AS.map(([v, l]) => E('option', { value: v, selected: (OPT.picAs || 'plain') === v }, l))))));

  // ---------------------------------------------------------------- kept: what you generate is kept by itself (set “Generated”) until you remove it
  const SET = 'generated', MAXK = 5000;   // the biggest How many fits whole
  let kept = [];
  const sig = (g) => JSON.stringify([g.fam, g.seed || 0, g.v || {}, g.mode || 'colour', g.col || '', g.pc || {}, g.off || {}, !!g.colSet, g.look || 'shaded', g.fx || null]);
  const touched = (g) => Object.keys(g.v || {}).length || Object.keys(g.pc || {}).length || Object.keys(g.off || {}).length || g.colSet || (g.mode && g.mode !== 'colour') || (g.look && g.look !== OPT.style);
  let keptReady = false, keptLoad = null;
  async function loadKept() {   // waits for the browser's sets to be read; anything kept meanwhile goes in front of what was stored (never saved over it)
    try { if (window.ABD_packs && ABD_packs.ready) await ABD_packs.ready; if (window.ABD_packs && ABD_packs.isLocal(SET)) { const p = await ABD_packs.load(SET), old = (p && p.items) || [], ids = new Set(kept.map((k) => k.id));
      kept = [...kept, ...old.filter((k) => !ids.has(k.id))]; } } catch (e) { console.warn('Kept:', e.message); }
    keptReady = true; boxes.forEach((f) => f()); }
  // the recipe book: every recipe ever made, by its Recipe ID (kept even when the item is removed), so an ID makes it again exactly
  const BOOK = 'abdcraft-recipe-book', book = (() => { try { return JSON.parse(localStorage.getItem(BOOK)) || {}; } catch (e) { return {}; } })();
  const toBook = (list) => { let ch = false; list.forEach((k) => { if (k.rid && k.gen && !book[k.rid]) { book[k.rid] = { n: k.n, g: k.gen.src ? { ...k.gen, src: { name: k.gen.src.name, vb: k.gen.src.vb, box: k.gen.src.box, css: k.gen.src.css, body: k.gen.src.body } } : k.gen, t: k.t }; ch = true; } });
    if (ch) { const ks = Object.keys(book); if (ks.length > 20000) ks.sort((a, b) => book[a].t - book[b].t).slice(0, ks.length - 20000).forEach((x) => delete book[x]);
      try { localStorage.setItem(BOOK, JSON.stringify(book)); } catch (e) { /* full: the sheets still carry every recipe */ } } };
  async function saveKept() { kept.forEach((k) => idsOf(k)); toBook(kept); if (!window.ABD_packs) return; if (!keptReady) await keptLoad; await ABD_packs.saveSet({ id: SET, name: 'Generated', src: 'Generate (kept by itself; remove what you don’t want)', made: new Date().toISOString(), items: kept }); boxes.forEach((f) => f()); if (typeof refresh === 'function') try { refresh(); } catch (e) { /* not ready */ } }
  async function keep(g, force) {   // untouched shapes are not kept by themselves (the gallery makes them again any time); ＋ Kept list forces it
    if (g) delete g.kind; if (!g || !FAM()[g.fam] || (!force && !touched(g))) return; const s = sig(g), i = kept.findIndex((x) => x.sig === s);
    if (i >= 0) { kept.unshift(kept.splice(i, 1)[0]); return saveKept(); }
    let a; try { a = ABD_geo.make({ kind: 'deco', ...g }); } catch (e) { return; }
    const n = kept.filter((x) => x.gen && x.gen.fam === g.fam).length + 1;
    kept.unshift({ id: 'k' + Date.now().toString(36), n: `${label(g.fam).replace(/ \(.*/, '')} ${n}`, cat: 'design', vb: a.vb, box: a.vb, css: a.css || '', body: a.body, gen: { kind: 'deco', ...g }, sig: s, t: Date.now() });
    if (kept.length > MAXK) kept.length = MAXK; return saveKept(); }
  // art finished in the editor (GeoCraft) kept as a new piece; its recipe stays with it, marked as edited by hand
  function keepArt(art, name, g) { if (!art || !art.body) return null; const k = { id: 'k' + Date.now().toString(36), n: String(name || 'Edited art').slice(0, 60), cat: 'design', vb: art.vb, box: art.vb, css: art.css || '', body: art.body, gen: g ? { kind: 'deco', ...JSON.parse(JSON.stringify(g)), edited: true } : null, sig: 'ed' + Date.now().toString(36), t: Date.now() };
    kept.unshift(k); if (kept.length > MAXK) kept.length = MAXK; saveKept(); return k; }
  let fromPicNow = false;   // a piece opened by “Generate similar” from a picture is kept even untouched
  async function keepDef(d, must) {   // strips, corners and centre pieces: kept when changed (or made from a picture, or ＋ Kept list)
    const g = d && d.art && d.art.gen; if (!g) { fromPicNow = false; return; } const force = fromPicNow || must; fromPicNow = false;
    if (!force && !Object.keys(g.v || {}).length && !g.edited) return;
    const s = JSON.stringify([d.kind, { ...g, src: g.src ? g.src.name + ':' + (g.src.body || '').length : '' }]), i = kept.findIndex((x) => x.sig === s);
    if (i >= 0) { kept.unshift(kept.splice(i, 1)[0]); return saveKept(); }
    const a = d.art; const nm = g.src && /^From one art/.test(d.name) ? `${g.src.name} ${{ seg: 'strip', corner: 'corner', design: 'round' }[d.kind] || ''}`.trim() : d.name;
    kept.unshift({ id: 'k' + Date.now().toString(36), n: nm, cat: d.kind, vb: a.vb, box: a.box || a.vb, css: a.css || '', body: a.body, unit: a.u, for: a.for, gen: g, sig: s, t: Date.now() });
    if (kept.length > MAXK) kept.length = MAXK; return saveKept(); }
  // picture size (zoom) for a grid of pieces: − slider + and Ctrl+wheel over the grid; remembered per grid (key)
  function zoomCtl(key, def, apply, over) {
    let px = +(localStorage.getItem('abd-zoom-' + key) || def); const lab = E('span', { style: 'min-width:46px;text-align:right;font:12px system-ui;color:#4b5563', title: 'How big each picture shows' });
    const set = (v) => { px = Math.max(60, Math.min(480, Math.round(v))); sl.value = px; lab.textContent = px + ' px'; try { localStorage.setItem('abd-zoom-' + key, px); } catch (e) { /* private */ } apply(px); };
    const sl = E('input', { type: 'range', min: 60, max: 480, step: 10, value: px, title: 'Zoom: how big each picture shows (Ctrl + mouse wheel over the pictures does it too)', style: 'width:110px;vertical-align:middle', oninput: (e) => set(+e.target.value) });
    const b = (t, tip, d) => E('button', { type: 'button', title: tip, style: 'border:1px solid #cbd2e1;background:#fff;border-radius:5px;width:24px;height:24px;cursor:pointer;font:13px system-ui', onclick: () => set(px * d) }, t);
    if (over) over.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); set(px * (e.deltaY < 0 ? 1.15 : 0.87)); }, { passive: false });
    const el = E('span', { style: 'display:inline-flex;gap:4px;align-items:center', title: 'Zoom' }, E('span', { style: 'font:12px system-ui;color:#4b5563' }, '🔍'), b('−', 'Smaller pictures', 0.8), sl, b('＋', 'Bigger pictures', 1.25), lab);
    setTimeout(() => set(px)); return el; }
  // the menu for one kept piece (the Kept strip, the generator page’s big grid): edit it first, then the rest
  function popMenu(x, y, items) {   // the border designer has menu(); the generator page gets this small one
    if (typeof menu === 'function') return menu(x, y, items);
    document.getElementById('abdGenMenu')?.remove();
    const m = E('div', { id: 'abdGenMenu', role: 'menu', style: 'position:fixed;z-index:2147483000;background:#fff;border:1px solid #d6d0e4;border-radius:8px;box-shadow:0 8px 24px rgba(20,16,40,.18);padding:4px 0;min-width:200px;font:13px system-ui;color:#1f1a2e' });
    items.forEach((it) => { if (it.sep) m.append(E('hr', { style: 'border:0;border-top:1px solid #eee;margin:4px 0' })); else if (it.head) m.append(E('div', { style: 'padding:4px 12px;font-weight:600;color:#6b6480' }, it.head));
      else { const r = E('div', { role: 'menuitem', tabindex: '-1', style: 'padding:5px 12px;cursor:pointer', onclick: () => { m.remove(); it.act(); } }, it.label); r.onmouseenter = () => { r.style.background = '#efe9fb'; }; r.onmouseleave = () => { r.style.background = ''; }; m.append(r); } });
    document.body.append(m); const b = m.getBoundingClientRect(); m.style.left = Math.max(4, Math.min(x, innerWidth - b.width - 6)) + 'px'; m.style.top = Math.max(4, Math.min(y, innerHeight - b.height - 6)) + 'px';
    const shut = (e) => { if (!m.contains(e.target)) { m.remove(); removeEventListener('pointerdown', shut, true); } }; setTimeout(() => addEventListener('pointerdown', shut, true)); addEventListener('scroll', () => m.remove(), { once: true, capture: true }); }
  // the standard tree (shared/abdg-tile.js): View · Edit ▸ · Save ▸ · Remove; the same actions as the icons on each square
  function keptTree(k) { const I = ABDG_tile.ICON, item = () => ({ svg: (k.css ? `<style>${k.css}</style>` : '') + k.body, vb: [].concat(k.vb), label: k.n }), deco = (k.gen.kind || 'deco') === 'deco';
    const edit = [{ icon: '✎', label: 'In the Shape maker (every layer still changeable)', run: () => reopen(k) }];
    if (k.gen && k.gen.fam && window.ABDG_source) edit.push({ icon: I.full, label: 'Full edit (Drafting: every geo tool)', run: () => ABDG_source.handOff({ ...JSON.parse(JSON.stringify(k.gen)), label: k.n }) });
    if (deco && window.ABD_maths) edit.push({ icon: '🔬', label: 'The maths…', run: () => ABD_maths.open(k.gen) });
    if (deco) edit.push({ icon: '✦', label: 'Make more like it…', run: () => openOn(k.gen.fam, { ...k.gen, v: { ...(k.gen.v || {}), seed: Math.round(Math.random() * 200 - 100) } }) });
    edit.push({ icon: 'ℹ', label: 'How it was made (its recipe)…', run: () => recipesWin([k], `Recipe: ${k.n}`) });
    return [{ act: 'view', icon: I.view, label: 'View it (full size, its settings and look)', run: () => viewKept(k) }, { act: 'edit', icon: I.edit, label: 'Edit', kids: edit },
      { act: 'save', icon: I.save, label: 'Save', kids: ABDG_tile.saveKids(item) }, '-', { act: 'del', icon: I.del, label: 'Remove it', run: () => unkeep(k.id) },
      { icon: I.copy, label: 'Copy its recipe id', run: () => navigator.clipboard && navigator.clipboard.writeText(String(k.rid || k.id || '')) }]; }
  function keptMarks(k) { const kd = (k.gen && k.gen.kind) || 'deco', ks = [kd === 'seg' ? 'seg' : kd === 'corner' ? 'corner' : 'deco', 'math', 'master']; return window.ABD_marks ? ABD_marks.html(ks) : ''; }
  function keptMenu(k, x, y) {
    if (window.ABDG_tile) { ABDG_tile.menu(x, y, keptTree(k), k.n); return; }
    popMenu(x, y, [{ head: k.n }, { label: '🔍 View it (full size: zoom in, change its settings and look)', act: () => viewKept(k) }, { label: '✎ Edit it (Shape maker: every layer still changeable)', act: () => reopen(k) }, ...(k.gen && k.gen.fam && window.ABDG_source ? [{ label: '◧ Open in the full editor (Drafting: every geo tool, its form ⇄ drawing, overlay test; Keep it adds the result to All kept)', act: () => ABDG_source.handOff({ ...JSON.parse(JSON.stringify(k.gen)), label: k.n }) }] : []), { label: 'ℹ How it was made (its recipe)…', act: () => recipesWin([k], `Recipe: ${k.n}`) },
      ...((k.gen.kind || 'deco') === 'deco' && window.ABD_maths ? [{ label: '🔬 The maths…', act: () => ABD_maths.open(k.gen) }] : []),
      ...(k.gen.kind === 'deco' ? [{ label: 'Make more like it…', act: () => openOn(k.gen.fam, { ...k.gen, v: { ...(k.gen.v || {}), seed: Math.round(Math.random() * 200 - 100) } }) }] : []),
      { sep: 1 }, { label: 'Remove it', act: () => unkeep(k.id) }]); }
  // ---------------------------------------------------------------- 🔍 View: a kept piece full size as scalable SVG (wheel or ± to zoom, drag to move),
  // with its own settings, look, colour mode and finish beside it, drawn again as you change them; save over it, keep as new, or open in the Shape maker
  let REAL = true;   // the viewer shows settings in their own real values (the Units choice)
  function viewKept(k, opts) { opts = opts || {}; document.querySelector('.abd-view')?.remove();
    const g0 = JSON.parse(JSON.stringify(k.gen || {})), isDeco = (g0.kind || 'deco') === 'deco' && FAM()[g0.fam], g = JSON.parse(JSON.stringify(opts.gen || g0)); g.v = g.v || {};   // (opts.gen: settings not saved yet, coming back from the full editor)
    let z = 1, px = 0, py = 0, art = { vb: k.vb, body: k.body, css: k.css || '' }, dirty = false;
    // before | after: the same picture twice, side by side, sharing one zoom and pan (to decide on a setting or a finish)
    let cmp = false, before = 'saved', art0 = { ...art }, artNo = null;
    const css = `.abd-view{position:fixed;inset:0;z-index:100000;background:#1d2027;display:grid;grid-template-rows:auto 1fr auto;grid-template-columns:1fr ${isDeco ? '300px' : '0'};font:13px system-ui,sans-serif;color:#e8e8ee}
      .abd-view .bar{grid-column:1/-1;display:flex;gap:6px;align-items:center;padding:6px 10px;background:#272b34;border-bottom:1px solid #3a3f4b;flex-wrap:wrap}.abd-view .bar b{margin-right:auto;font-weight:600}
      .abd-view button,.abd-view select{font:inherit;background:#353a46;color:#e8e8ee;border:1px solid #4a5060;border-radius:6px;padding:4px 9px;cursor:pointer}.abd-view button:hover{background:#414757}.abd-view button.go{background:#6d3df0;border-color:#6d3df0}
      .abd-view .stage{overflow:hidden;position:relative;cursor:grab;background:repeating-conic-gradient(#ffffff 0 25%,#eceef3 0 50%) 0 0/24px 24px}.abd-view .stage.dark{background:repeating-conic-gradient(#2a2e37 0 25%,#232730 0 50%) 0 0/24px 24px}.abd-view .stage.drag{cursor:grabbing}
      .abd-view .art{position:absolute;left:50%;top:50%;transform-origin:0 0;display:flex}.abd-view .art>div{position:relative;flex:1 1 0;height:100%}.abd-view .art .cap{position:absolute;left:50%;top:-22px;transform:translateX(-50%);white-space:nowrap;font-size:12px;color:#fff;background:#000a;border-radius:4px;padding:1px 7px}.abd-view .art.cmp>div+div{border-left:2px dashed #6d3df088}.abd-view .side{overflow:auto;padding:8px 12px;background:#242831;border-left:1px solid #3a3f4b}
      .abd-view .side label{display:grid;grid-template-columns:92px 1fr 50px;gap:6px;align-items:center;margin:5px 0}.abd-view .side input[type=number]{width:50px;background:#1b1e25;color:#fff;border:1px solid #4a5060;border-radius:4px;padding:2px 3px;font:inherit}.abd-view .side small{grid-column:2/4;color:#9aa3b5!important;font-size:11px;margin-top:-4px}.abd-view .side input[type=range]{width:100%}.abd-view .side h4{margin:10px 0 4px;font-size:12px;color:#aab}.abd-view .side label,.abd-view .side span,.abd-view .side .row{color:#e8e8ee!important;opacity:1!important;font-size:13px}
      .abd-view .side .row{display:grid;grid-template-columns:96px 1fr;gap:6px;align-items:center;margin:5px 0}.abd-view .foot{grid-column:1/-1;padding:4px 10px;background:#272b34;border-top:1px solid #3a3f4b;color:#aab;font-size:12px}`;
    const box = E('div', { class: 'abd-view', role: 'dialog', 'aria-label': 'View ' + k.n }); box.append(E('style', {}, css));
    const stage = E('div', { class: 'stage', title: 'Wheel: zoom where the pointer is · drag: move · double-click: fit' }), holder = E('div', { class: 'art' }); stage.append(holder);
    const foot = E('div', { class: 'foot' }), zl = E('span', {}, '');
    const size = () => { const r = stage.getBoundingClientRect(), s = Math.min(cmp ? r.width / 2 : r.width, r.height - (cmp ? 40 : 0)) * 0.92; return Math.max(100, s); };
    const draw = () => { const s = size() * z; const w = cmp ? s * 2 : s; holder.style.width = w + 'px'; holder.style.height = s + 'px'; holder.style.transform = `translate(${px - w / 2}px,${py - s / 2}px)`; zl.textContent = Math.round(z * 100) + ' %';
      foot.textContent = `${k.n} · ${Math.round(s)} px across (it is vector: sharp at any size) · zoom ${Math.round(z * 100)} %${dirty ? ' · changed (not saved yet)' : ''}`; };
    const svgOf = (a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[].concat(a.vb).join(' ')}" width="100%" height="100%">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
    const noFin = () => { if (!g.fx || !g.fx.art) return art; if (!artNo) { try { const g2 = JSON.parse(JSON.stringify(g)); delete g2.fx.art; delete g2.fx.artAmt; const a = ABD_geo.make(g2); artNo = { vb: a.vb, body: a.body, css: a.css || '' }; } catch (e) { artNo = art; } } return artNo; };
    const paint = () => { holder.classList.toggle('cmp', cmp);
      if (!cmp) { holder.innerHTML = svgOf(art); draw(); return; }
      const L = before === 'plain' ? noFin() : art0, lc = before === 'plain' ? 'Before: without the finish' : 'Before: as saved';
      holder.innerHTML = `<div><span class="cap">${lc}</span>${svgOf(L)}</div><div><span class="cap">After: now${dirty ? ' (not saved)' : ''}</span>${svgOf(art)}</div>`; draw(); };
    const zoomAt = (f, cx, cy) => { const r = stage.getBoundingClientRect(), ox = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, oy = (cy ?? r.top + r.height / 2) - r.top - r.height / 2, nz = Math.max(0.2, Math.min(40, z * f)), q = nz / z; px = ox - (ox - px) * q; py = oy - (oy - py) * q; z = nz; draw(); };
    const fit = () => { z = 1; px = 0; py = 0; draw(); };
    stage.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
    stage.addEventListener('pointerdown', (e) => { const sx = e.clientX - px, sy = e.clientY - py; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId);
      const mv = (ev) => { px = ev.clientX - sx; py = ev.clientY - sy; draw(); }, up = () => { stage.classList.remove('drag'); stage.removeEventListener('pointermove', mv); stage.removeEventListener('pointerup', up); }; stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', up); });
    stage.addEventListener('dblclick', fit);
    let busy = 0; const redo = async () => { const my = ++busy; dirty = JSON.stringify(g) !== JSON.stringify(g0);
      if (window.ABD_paintings && /^painting/.test(g.fam)) await ABD_paintings.ensureFor(g.fam, g.v, g.seed); if (my !== busy) return;
      try { const a = ABD_geo.make(g); art = { vb: a.vb, body: a.body, css: a.css || '' }; artNo = null; } catch (e) { foot.textContent = 'Could not draw it with that setting: ' + e.message; return; } paint(); };
    const close = () => { box.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === '+' || e.key === '=') zoomAt(1.25); else if (e.key === '-') zoomAt(0.8); else if ((e.key === 'b' || e.key === 'B') && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '') && box._cmp) box._cmp.click(); else if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !/INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) toFull(); else if (e.key === '0') fit(); };
    addEventListener('keydown', key, true);
    const save = async () => { if (!isDeco) return; k.gen = JSON.parse(JSON.stringify(g)); k.vb = art.vb; k.box = art.vb; k.body = art.body; k.css = art.css; k.sig = sig(k.gen); await saveKept(); Object.assign(g0, JSON.parse(JSON.stringify(g))); dirty = false; art0 = { ...art }; draw(); boxes.forEach((f) => f()); dispatchEvent(new CustomEvent('abd-kept-changed')); say('Saved over “' + k.n + '”', 1); };
    const asNew = async () => { const n = { ...k, id: 'k' + Date.now().toString(36), n: k.n + ' (changed)', gen: JSON.parse(JSON.stringify(g)), vb: art.vb, box: art.vb, body: art.body, css: art.css, t: Date.now() }; n.sig = sig(n.gen); delete n.batch; kept.unshift(n); await saveKept(); boxes.forEach((f) => f()); dispatchEvent(new CustomEvent('abd-kept-changed')); say('Kept as new: “' + n.n + '”', 1); };
        // the two ways of working, always in sight: 🔍 View & adjust (here) ⇄ ✎ Full editor (GeoCraft: every drawing and geometry tool, layers)
    const toFull = () => { if (!window.ABDG_editor || !ABDG_editor.openGen) { foot.textContent = 'The full editor is not on this page.'; return; } const now = JSON.parse(JSON.stringify(g)), unsaved = dirty; close();
      if (!isDeco) { ABDG_editor.open({ name: k.n, kind: 'design', art: { vb: [].concat(art.vb), body: art.body, css: art.css || '' } }, (a) => { const n = keepArt(ABDG_editor.trim ? ABDG_editor.trim(a) : a, k.n + ' (edited)', k.gen); say(n ? `✓ Kept as “${n.n}” (All kept)` : 'Saved'); }, { back: () => viewKept(k) }); return; }
      ABDG_editor.openGen({ ...now, label: k.n }, { back: () => viewKept(k, unsaved ? { gen: now } : {}) }); };
    const segB = (lab, tip, on, f) => E('button', { type: 'button', title: tip, 'aria-pressed': String(on), onclick: on ? null : f, style: `height:34px;padding:0 14px;border:0;border-radius:0;font:800 13.5px system-ui;cursor:${on ? 'default' : 'pointer'};background:${on ? '#f97316' : '#facc15'};color:${on ? '#fff' : '#1d2330'}` }, lab);
    const modes = E('div', { role: 'group', 'aria-label': 'How to work on it', style: 'display:flex;border:2px solid #ea580c;border-radius:9px;overflow:hidden;flex:none;box-shadow:0 0 0 2px rgba(250,204,21,.35)' },
      segB('🔍 View & adjust', 'You are here: settings, look, colours, finish, before | after, big view and zoom', true),
      segB('✎ Full editor', 'Switch to the full editor: every drawing tool, the GEO tools (protractor, compass, ruler, spirograph…) and layers; your settings come along (E)', false, toFull));
    box.append(E('div', { class: 'bar' }, modes, E('b', {}, '🔍 ' + k.n),
      E('button', { type: 'button', title: 'Zoom out (−)', onclick: () => zoomAt(0.8) }, '−'), zl, E('button', { type: 'button', title: 'Zoom in (+)', onclick: () => zoomAt(1.25) }, '+'),
      E('button', { type: 'button', title: 'Fit the window (0, or double-click the picture)', onclick: fit }, 'Fit'), E('button', { type: 'button', title: 'Four times bigger', onclick: () => { z = 4; px = py = 0; draw(); } }, '400 %'),
      E('button', { type: 'button', title: 'Light or dark checkerboard behind it (dark line art shows on light, white or glowing art on dark)', onclick: () => stage.classList.toggle('dark') }, '◐'),
      (() => { const bsel = E('select', { title: 'What the left side shows: the piece as it was saved, or the same settings without the art finish', style: 'display:none', onchange: () => { before = bsel.value; paint(); } }, E('option', { value: 'saved' }, 'Before: as saved'), E('option', { value: 'plain' }, 'Before: without the finish'));
        const b = E('button', { type: 'button', 'aria-pressed': 'false', title: 'Before | after: the picture twice side by side (left = before, right = now), one zoom and pan for both, so you can decide on a setting or a finish (B)', onclick: () => { cmp = !cmp; b.setAttribute('aria-pressed', String(cmp)); b.classList.toggle('go', cmp); bsel.style.display = cmp ? '' : 'none'; px = py = 0; paint(); } }, '⇔ Before | after');
        box._cmp = b; return E('span', { style: 'display:inline-flex;gap:4px' }, b, bsel); })(),
      ...(isDeco ? [E('button', { type: 'button', title: 'The base: every setting back to 0 and no finish, in colour (a painting shown as painted, flat look); the picture itself is kept', onclick: () => {
          const keep = window.ABD_paintings && /^painting/.test(g.fam) ? { kind: g.v.kind } : {}; g.v = Object.fromEntries(Object.entries(keep).filter(([, v]) => v != null)); delete g.fx; g.mode = 'colour'; if (/^painting/.test(g.fam)) g.look = 'flat'; build(); redo(); } }, '↺ Original')] : []),
      ...(isDeco && opts.apply ? [E('button', { type: 'button', title: 'Put back what it was when you opened it', onclick: () => { Object.keys(g).forEach((q) => delete g[q]); Object.assign(g, JSON.parse(JSON.stringify(g0))); build(); redo(); } }, '↺ Undo changes'),
        E('button', { type: 'button', class: 'go', title: 'Take these changes back into the Shape maker', onclick: () => { opts.apply(JSON.parse(JSON.stringify(g))); close(); } }, '✓ Use in the Shape maker')] : []),
      ...(isDeco && !opts.apply ? [E('button', { type: 'button', title: 'Put back what it was when you opened it', onclick: () => { Object.keys(g).forEach((q) => delete g[q]); Object.assign(g, JSON.parse(JSON.stringify(k.gen))); build(); redo(); } }, '↺ Undo changes'),
        E('button', { type: 'button', class: 'go', title: 'Save the changes over this kept piece', onclick: save }, '💾 Save over it'), E('button', { type: 'button', title: 'Keep the changed one as a new piece (this one stays as it was)', onclick: asNew }, '＋ Keep as new'),
        E('button', { type: 'button', title: 'Open it in the Shape maker: every layer, colour and tool', onclick: () => { close(); openOn(g.fam, g); } }, '✎ Shape maker')] : []),
      E('button', { type: 'button', title: 'Close (Esc): unsaved changes are dropped', onclick: close }, '✕ Close')));
    box.append(stage);
    const side = E('div', { class: 'side' });
    const build = () => { if (!isDeco) return; side.replaceChildren();
      const sel = (lab, tip, opts, cur, set) => { const s2 = E('select', { title: tip, onchange: () => { set(s2.value); redo(); } }, ...opts.map(([v, l]) => E('option', { value: v, ...(v === cur ? { selected: '' } : {}) }, l))); side.append(E('div', { class: 'row' }, E('span', { title: tip }, lab), s2)); };
      side.append(E('h4', {}, 'Look'));
      sel('Look', 'How it is drawn', [['flat', 'Flat'], ['inked', 'Inked'], ['shaded', 'Shaded'], ['realistic', 'Realistic'], ['photo', 'Photo'], ['drawing', 'Drawing']], g.look || 'shaded', (v) => { g.look = v; });
      sel('Colour', 'Colour mode', [['colour', 'Colour'], ['bw', 'Black and white'], ['grey', 'Black and white with grey'], ['one', 'One ink']], g.mode || 'colour', (v) => { g.mode = v; });
      // one control: a slider and a box you can type in (or step with the arrow keys), −100…100, 0 = the base (as made / normal); what it means is shown under it
      // rg: the control's own range {lo, hi, base, step} (real values); without it −100…100 with 0 as the base
      const ctl = (lab, tip, get, set, mean, rg) => { rg = rg || { lo: -100, hi: 100, base: 0, step: 1 }; const sm = E('small', {}, ''), clamp = (n) => { n = Math.max(rg.lo, Math.min(rg.hi, +n)); return isFinite(n) ? n : rg.base; };
        const rng = `${rg.lo} to ${rg.hi}`, r = E('input', { type: 'range', min: rg.lo, max: rg.hi, step: rg.step, value: get(), title: tip + ' · double-click: back to the base (' + rg.base + ')' }), nb = E('input', { type: 'number', min: rg.lo, max: rg.hi, step: rg.step === 1 ? 1 : 'any', value: get(), title: `Type a number from ${rng} (base ${rg.base}), or use the arrow keys` });
        const put = (n) => { n = clamp(n); r.value = n; nb.value = +(+n).toFixed(3); set(n); sm.textContent = mean ? mean(n) : ''; redo(); };
        r.oninput = () => put(r.value); r.ondblclick = () => put(rg.base); nb.onchange = () => put(nb.value); nb.onkeydown = (e) => { if (e.key === 'Enter') put(nb.value); };
        sm.textContent = mean ? mean(get()) : ''; side.append(E('label', { title: tip }, E('span', {}, lab), r, nb), sm); };
      const FX = ABD_geo.finishes ? ABD_geo.finishes() : [['none', 'None']], fxOf = () => (g.fx = g.fx || {}), fxSet = (q, v) => { const f = fxOf(); if (v === '' || v === 'none' || v === null) delete f[q]; else f[q] = v; if (!Object.keys(f).length) delete g.fx; };
      sel('Finish', 'The art finish over it (watercolour, oil paint, engraving…): None keeps it as made', FX.map((f) => [f[0], f[1]]), (g.fx && g.fx.art) || 'none', (v) => fxSet('art', v === 'none' ? null : v));
      ctl('Finish strength', 'How strong the finish is: 0 = its normal strength', () => (g.fx && g.fx.artAmt != null ? (g.fx.artAmt - 50) * 2 : 0), (n) => fxSet('artAmt', n ? Math.round(50 + n / 2) : null), (n) => `strength ${Math.round(50 + n / 2)} of 100`);
      ctl('Pen', 'Pen: 0 = as drawn; − a dry pen (the ink goes lighter and streaky on straights and at the ends, like a dry brush); + a wet pen (ink pools in curves, corners and joins)', () => (g.fx && g.fx.pen) || 0, (n) => fxSet('pen', n || null), (n) => (n ? (n < 0 ? `dry ${-n}` : `wet ${n}`) : 'as drawn'));
      ctl('Hand', 'Hand-drawn irregularity: 0 = exact (as made); − a calm hand (smooth drift only); + a lively hand (drift and a fine fractal edge a little over and under the line)', () => (g.fx && g.fx.wobble) || 0, (n) => fxSet('wobble', n || null), (n) => (n ? (n < 0 ? `calm ${-n}` : `lively ${n}`) : 'exact'));
      ctl('Round', 'Rounded corners on the outline: 0 = none; either side rounder', () => (g.fx && g.fx.round) || 0, (n) => fxSet('round', n ? Math.abs(n) : null), (n) => (n ? `round ${Math.abs(n)}` : 'none'));
      ctl('Inner lines', 'Every line inside it thinner (−) or heavier (+): 0 = as drawn', () => (g.fx && g.fx.line) || 0, (n) => fxSet('line', n || null), (n) => (n ? (n < 0 ? 'thinner ' : 'heavier ') + Math.abs(n) : 'as drawn'));
      ctl('Outer line', 'An outline round the whole shape: + dark, − white (a sticker edge); 0 = none', () => (g.fx && g.fx.lineOut) || 0, (n) => fxSet('lineOut', n || null), (n) => (n ? (n > 0 ? 'dark ' : 'white ') + Math.abs(n) : 'none'));
      ctl('Drop shadow', 'A shadow under it: 0 = none, 100 = strongest (darker and softer)', () => (g.fx && g.fx.shadow) || 0, (n) => fxSet('shadow', n || null), (n) => (n ? `shadow ${n} of 100` : 'none'), { lo: 0, hi: 100, base: 0, step: 1 });
      { // two small dials: the direction the shadow falls (a compass) and how far (a knob); drag on them, or type
        const dial = (lab, tip, kind, get, set) => { const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '-34 -34 68 68'); sv.setAttribute('width', '68'); sv.setAttribute('height', '68'); sv.style.cssText = 'cursor:pointer;touch-action:none;display:block';
          const nb = E('input', { type: 'number', min: 0, max: kind === 'dir' ? 359 : 100, step: 1, title: tip, style: 'width:52px' }), cap = E('small', { style: 'display:block;text-align:center' }, '');
          const draw = () => { const v = get(), a = kind === 'dir' ? v : -135 + v / 100 * 270, ra = a * Math.PI / 180, x = Math.sin(ra) * 22, y = -Math.cos(ra) * 22;
            const marks = kind === 'dir' ? ['N', 'E', 'S', 'W'].map((t, i) => { const r2a = i * Math.PI / 2; return `<text x="${Math.sin(r2a) * 27}" y="${-Math.cos(r2a) * 27 + 3}" font-size="8" fill="#9aa3b5" text-anchor="middle" font-family="system-ui">${t}</text>`; }).join('')
              : `<path d="M${Math.sin(-135 * Math.PI / 180) * 26} ${-Math.cos(-135 * Math.PI / 180) * 26}A26 26 0 1 1 ${Math.sin(135 * Math.PI / 180) * 26} ${-Math.cos(135 * Math.PI / 180) * 26}" fill="none" stroke="#3a4152" stroke-width="3"/>`
                + (v > 0 ? `<path d="M${Math.sin(-135 * Math.PI / 180) * 26} ${-Math.cos(-135 * Math.PI / 180) * 26}A26 26 0 ${v / 100 * 270 > 180 ? 1 : 0} 1 ${Math.sin(ra) * 26} ${-Math.cos(ra) * 26}" fill="none" stroke="#7c9cff" stroke-width="3"/>` : '');
            sv.innerHTML = `<circle r="20" fill="#1b1e25" stroke="#4a5060"/>${marks}<line x1="0" y1="0" x2="${x * 0.82}" y2="${y * 0.82}" stroke="#7c9cff" stroke-width="2.4" stroke-linecap="round"/>${kind === 'dir' ? `<circle cx="${x * 0.82}" cy="${y * 0.82}" r="3" fill="#7c9cff"/>` : ''}<circle r="2.6" fill="#e8ecf2"/>`;
            nb.value = Math.round(v); cap.textContent = lab + ': ' + (kind === 'dir' ? `${Math.round(v)}° ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(v / 45) % 8]}` : Math.round(v)); };
          const fromPt = (e) => { const r = sv.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; let a = Math.atan2(dx, -dy) * 180 / Math.PI;
            if (kind === 'dir') { a = (a + 360) % 360; if (e.shiftKey) a = Math.round(a / 45) * 45; return Math.round(a) % 360; } return Math.round(Math.max(0, Math.min(270, a + 135)) / 270 * 100); };
          let drag = false; sv.onpointerdown = (e) => { drag = true; sv.setPointerCapture(e.pointerId); set(fromPt(e)); draw(); redo(); };
          sv.onpointermove = (e) => { if (!drag) return; set(fromPt(e)); draw(); redo(); }; sv.onpointerup = () => { drag = false; };
          sv.ondblclick = () => { set(kind === 'dir' ? 135 : 35); draw(); redo(); };
          nb.onchange = () => { let v = +nb.value || 0; v = kind === 'dir' ? ((v % 360) + 360) % 360 : Math.max(0, Math.min(100, v)); set(v); draw(); redo(); };
          const t = E('div', { title: tip + ' · drag on the dial (Shift: 45° steps) · double-click: back to the default', style: 'display:flex;flex-direction:column;align-items:center;gap:2px' }); t.append(sv, nb, cap); draw(); return t; };
        const shOn = () => { if (!(g.fx && g.fx.shadow)) fxSet('shadow', 40); };   // turning a dial with no shadow yet starts one at 40
        side.append(E('div', { style: 'display:flex;gap:14px;justify-content:center;margin:4px 0 8px' },
          dial('Direction', 'Which way the shadow falls (compass: 0° north, 90° east, 135° down-right)', 'dir', () => (g.fx && g.fx.shAng != null ? g.fx.shAng : 135), (v) => { shOn(); fxSet('shAng', v); }),
          dial('Distance', 'How far the shadow falls from it (0 = right under it)', 'dist', () => (g.fx && g.fx.shDist != null ? g.fx.shDist : 35), (v) => { shOn(); fxSet('shDist', v); }))); }
      { const OV = ABD_geo.overlays ? ABD_geo.overlays() : [['none', 'None']]; sel('Overlay', 'An effect laid over it (grain, paper, canvas, crackle, foil…): None = nothing', OV.map((f) => [f[0], f[1]]), (g.fx && g.fx.ov) || 'none', (v) => fxSet('ov', v === 'none' ? null : v)); }
      ctl('Overlay amount', 'How strong the overlay is: 0 = its normal strength', () => (g.fx && g.fx.ovAmt != null ? (g.fx.ovAmt - 60) * 2.5 : 0), (n) => fxSet('ovAmt', n ? Math.max(0, Math.min(100, Math.round(60 + n / 2.5))) : null), (n) => `amount ${Math.max(0, Math.min(100, Math.round(60 + n / 2.5)))} of 100`);
      ctl('Proportion', 'Wider (+) or taller (−): 0 = its own proportion', () => (g.fx && g.fx.aspect) || 0, (n) => fxSet('aspect', n || null), (n) => (n ? (n > 0 ? 'wider' : 'taller') + ' ' + Math.abs(n) : 'as made'));
      side.append(E('h4', {}, 'Settings'), E('div', { class: 'row' }, E('span', { title: 'How the settings are shown: their own real values (min to max, every decimal kept, for colour and other exact settings) or all as −100 … 0 … 100' }, 'Units'),
        E('select', { title: 'Real values keep full precision; −100 … 100 puts every setting on one scale with 0 = the base', onchange: (e) => { REAL = e.target.value === 'real'; build(); } }, E('option', { value: 'real', ...(REAL ? { selected: '' } : {}) }, 'Real values (min … max)'), E('option', { value: 'pct', ...(REAL ? {} : { selected: '' }) }, '−100 … 0 (base) … 100'))));
      ABD_geo.settingsOf('deco', g.fam).forEach((spec) => { const [key, lab, lo, mid, hi, tip, int] = spec; if (key === 'seed') return;
        if (REAL) { const toV = (val) => { const t = val < mid ? (mid === lo ? 0 : (val - mid) / (mid - lo)) : (hi === mid ? 0 : (val - mid) / (hi - mid)); return Math.max(-100, Math.min(100, t * 100)); };
          const span = Math.abs(hi - lo), step = int ? 1 : span <= 2 ? 0.001 : span <= 20 ? 0.01 : span <= 400 ? 0.1 : 1, t2 = String(tip || '');
          const meanR = (val) => { if (!int) return val === mid ? 'the base' : (val > mid ? 'above' : 'below') + ' the base (' + mid + ')'; const m = t2.match(new RegExp('(?:^|[;,]\\s*)' + Math.round(val) + ' ([^;,]+)')); return m ? m[1].trim() : (Math.round(val) === mid ? 'the base' : ''); };
          ctl(lab, tip || lab, () => +(+ABD_geo.valOf(spec, g.v[key])).toFixed(3), (val) => { const vv = toV(int ? Math.round(val) : val); if (Math.abs(vv) > 1e-9) g.v[key] = int ? Math.round(vv * 1000) / 1000 : vv; else delete g.v[key]; }, meanR, { lo, hi, base: mid, step });
          return; }
        const mean = (n) => { const val = ABD_geo.valOf(spec, n); const num = typeof val === 'number' ? (Number.isInteger(val) || Math.abs(val) >= 10 ? Math.round(val) : val.toFixed(1)) : val;
          const t = String(tip || ''), m = spec[6] ? t.match(new RegExp('(?:^|[;,]\\s*)' + num + ' ([^;,]+)')) : null; return '= ' + num + (m ? ' ' + m[1].trim() : ''); };
        ctl(lab, tip || lab, () => Math.round(+g.v[key] || 0), (n) => { if (n) g.v[key] = n; else delete g.v[key]; }, mean); }); };
    build(); if (isDeco) box.append(side); box.append(foot); document.body.append(box); requestAnimationFrame(opts.gen ? redo : paint); }
  const reopen = (k) => (k.gen.kind === 'deco' || (!k.gen.kind && FAM()[k.gen.fam]) ? openOn(k.gen.fam, k.gen) : ABD_geo.open(k.gen.kind, k.gen));
  async function unkeep(id) { kept = kept.filter((x) => x.id !== id); return saveKept(); }   // no “are you sure”: removing it says you don’t want it
  ctl('@gen.kept', () => { const box = E('div', { class: 'abd-gen', role: 'list', 'aria-label': 'Kept' }); const fill = () => {
      if (!kept.length) { box.replaceChildren(E('div', { class: 'abd-gen-none', title: 'Change a shape in the Shape maker (a slider, Mix, a layer, its colour or look): it is kept here by itself when you close it or pick another shape' }, 'What you make is kept here by itself')); return; }
      box.replaceChildren(...kept.slice(0, kept.length > 24 ? 23 : 24).map((k) => { const b = E('button', { type: 'button', role: 'listitem', title: `${k.n}: open it in the Shape maker (right-click or × to remove; kept in your set “Generated”)`, 'aria-label': k.n, onclick: (e) => { if (e.target.closest('.x')) return; reopen(k); },
          oncontextmenu: (e) => { e.preventDefault(); e.stopPropagation(); keptMenu(k, e.clientX, e.clientY); } });
        b.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k.vb.join(' ')}" width="100%" height="100%">${k.body}</svg>`;
        // tiny ribbon tiles (34 px): no marks or icons over the picture; right click gives the standard tree (keptMenu)
        b.append(E('span', { class: 'x', title: 'Remove it (no asking: it is gone from “Generated”)', onclick: (e) => { e.stopPropagation(); unkeep(k.id); } }, '×')); return b; }), ...(kept.length > 24 ? [E('button', { type: 'button', title: `All ${kept.length} kept: open, remove, save as one SVG sheet, send to ClipArtCraft`, style: 'font:600 11px system-ui;color:#5b21b6;align-items:center;justify-content:center', onclick: () => keptWin() }, `+${kept.length - 23}`)] : [])); };
    fill(); boxes.push(fill); return box; });

  // ---------------------------------------------------------------- right-click a picture › Generate similar
  const LIKE = [[/sunflower/, 'sunflower'], [/\brose/, 'rose'], [/peony/, 'peony'], [/daisy|marguerite/, 'daisy'], [/lily|lotus|water ?lil/, 'lily'], [/dahlia|chrysanth|\baster\b|zinnia/, 'dahlia'], [/poppy|anemone/, 'poppy'], [/hibiscus/, 'hibiscus'],
    [/flower|blossom|bloom|tulip|floral|bouquet|petal/, 'flower'], [/snowflake|snow ?flake|winter|frost/, 'snow'], [/snowflake|snow ?flake|winter|frost|snow ?crystal/, 'snowgg'], [/snowflake|snow ?flake|frost/, 'snowgrown'], [/koch|fractal/, 'snowkoch'], [/crystal|icicle/, 'crystal'], [/christmas ?tree|xmas ?tree/, 'tree'],
    [/pine|spruce|conifer|cypress|\bfir\b|evergreen/, 'conifer'], [/palm|coconut|tropic/, 'palm'], [/bush|shrub|hedge/, 'shrub'], [/bonsai|\bpark\b/, 'canopy'], [/\btree|forest|\boak\b(?! ?leaf)/, 'leafy'],
    [/leaf|leaves|maple|fern|\bivy|monstera|ginkgo|shamrock|clover/, 'leaf1'], [/wreath|garland/, 'wreath'], [/ornament|bauble/, 'bauble'], [/candy ?cane|\bcane\b/, 'cane'], [/\bstar/, 'star'], [/\bbell/, 'bell'], [/holly|mistletoe|\bberr(y|ies)\b/, 'holly'], [/gift|\bpresents?\b|parcel/, 'gift']];
  const likeOf = (txt) => { const s = String(txt || '').toLowerCase(), out = []; LIKE.forEach(([re, f]) => { if (re.test(s) && !out.includes(f) && (FAM()[f] || ['bauble', 'cane', 'star', 'bell', 'holly', 'gift'].includes(f))) out.push(f); }); return out.slice(0, 3); };
  function artOfPic(id) { const ic = typeof ICONS !== 'undefined' && ICONS[id]; if (!ic) return null; const nm = ic[0], d = String(ic[1] || '');
    if (!d.startsWith('data:') && !/^(https?:|blob:)/.test(d)) return { name: nm, vb: [0, 0, 24, 24], body: d };
    if (d.startsWith('data:image/svg')) try { const txt = d.includes(';base64,') ? atob(d.split(',')[1]) : decodeURIComponent(d.split(',')[1]), m = txt.match(/viewBox="([^"]+)"/), vb = m ? m[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 100, 100];
      return { name: nm, vb, body: txt.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') }; } catch (e) { /* fall through to a picture */ }
    return { name: nm, vb: [0, 0, 100, 100], body: `<image href="${d}" x="0" y="0" width="100" height="100"/>` }; }
  function fromPic(id) { const a = artOfPic(id); if (!a) return; fromPicNow = true; ABD_geo.open('design', { kind: 'design', fam: 'radial', v: {}, col: '#4c1d95', fill: true }); try { ABD_geo.W && ABD_geo.W.setSrc(a); } catch (e) { /* the maker shows its own source */ } }
  const menuFor = (id) => { const ic = typeof ICONS !== 'undefined' && ICONS[id]; if (!ic) return [];
    const like = likeOf(ic[0]);   // its own name (the group name would pull every holiday picture to one shape)
    return [{ sep: 1 }, ...like.map((f) => ({ label: `✨ Generate similar: ${label(f)}${OPT.n > 1 ? ` (${OPT.n})` : ''}`, act: () => similar(f) })),
      { label: like.length ? '✨ Generate from this picture itself…' : '✨ Generate similar (from this picture)…', act: () => fromPic(id) }]; };
  // ---------------------------------------------------------------- many at once
  const rndSeed = () => Math.round(Math.random() * 200 - 100), rndAt = (s) => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };   // the shape picked for seed s (Surprise me), the same every time
  let toast = null; const say = (txt, ms = 4000) => { if (!toast) { toast = E('div', { role: 'status', style: 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:9600;background:#1f2937;color:#fff;border-radius:8px;padding:8px 14px;font:13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.3)' }); document.body.append(toast); } toast.textContent = txt; clearTimeout(say.t); if (ms) say.t = setTimeout(() => { if (toast) { toast.remove(); toast = null; } }, ms); };
  // a seed's own take on a shape: each slider moved by up to ±30 (of ±100), the same for the same seed; kinds and styles (small whole-number pickers) stay as they are
  const FIXED = ['w', 'edge', 'seed', 'wild', 'bkc'];   // the background tone stays where it is (space keeps its night blue)
  const varyFor = (fam, seed) => { const v = {}; (ABD_geo.settingsOf ? ABD_geo.settingsOf('deco', fam) : []).forEach((s, j) => { const [k, , mn, def, mx, , int] = s; if (k === 'scheme' && def) return;   // artist pictures and rebuilt masters keep their own colours (a nudge turned brown groundhogs olive)
      if (FAM()[fam] && FAM()[fam].fixed && FAM()[fam].fixed.includes(k)) return;   // a named item keeps what makes it that item (this check had slipped inside the comment above)
      if (window.ABD_paintings && /^painting/.test(fam) && ABD_paintings.KEEP.includes(k)) return;   // a painting is kept as painted (like a photo): its look changes only when you change it
      if (FIXED.includes(k) || (int && mx - mn <= 6)) return; const d = Math.round((rndAt(seed * 31 + j * 7 + 3) * 2 - 1) * 30); if (d) v[k] = d; }); return v; };
  // pictures: plain unless you choose a backing or a wheel (slider positions: Backing 0–7 and Layout 0–6 are whole steps of 100/7 and 100/6)
  const PIC_AS = [['plain', 'None (no sticker border)'], ['sticker', 'Sticker border'], ['coin', 'Coin (circle)'], ['tile', 'Tile (rounded square)'], ['square', 'Square'], ['frame', 'Square tile with a border'], ['plaque', 'Plaque (cut corners)'], ['seal', 'Seal'], ['tag', 'Tag'], ['burst', 'Starburst'], ['wheel', 'Wheel (others round it)'], ['any', 'Mixed (by the seed)']];
  const BADGE_OF = { plain: 1, sticker: 4, coin: 2, tile: 3, seal: 6, tag: 7, burst: 5, wheel: 1, square: 1, frame: 1, plaque: 1 };
  // the same choice for shapes (and the square kinds for pictures too): the shared Background setting, 0–6 in whole steps of 100/6
  const BK_OF = { coin: 1, square: 2, tile: 3, frame: 4, seal: 5, plaque: 6 };
  const bkV = (seed, isPic, fam) => { const as = OPT.picAs || 'plain'; let k = 0;
    const own = (ABD_geo.settingsOf ? ABD_geo.settingsOf('deco', fam) : []).map((q) => q[0]);   // shapes with their own sky or backing take the choice there
    if (own.includes('sky') && as !== 'any') { const v = { coin: 1, seal: 1, square: 2, tile: 3, frame: 3, plaque: 3 }[as]; if (v) return { sky: Math.round(v / 3 * 100) }; }
    if (own.includes('back') && as !== 'any') { const v = { coin: 2, seal: 2, square: 5, tile: 3, frame: 3, plaque: 3 }[as]; if (v) return { back: Math.round(v / 5 * 100) }; }
    if (as === 'any') k = rndAt(seed * 23 + 4) < 0.5 ? 0 : 1 + Math.floor(rndAt(seed * 29 + 6) * 6); else k = BK_OF[as] || 0;
    if (isPic && ['coin', 'tile', 'seal'].includes(as)) k = 0;   // pictures draw their own coin, tile and seal
    return k ? { bk: Math.round(k / 6 * 100) } : {}; };
  const picV = (seed) => { const as = OPT.picAs || 'plain', pb = (b) => Math.round(b / 7 * 100), pm = (m) => Math.round(m / 6 * 100);
    if (as === 'any') return { badge: pb(1 + Math.floor(rndAt(seed * 13 + 5) * 7)), mix: pm(rndAt(seed * 17 + 9) < 0.7 ? 1 : 2 + Math.floor(rndAt(seed * 19 + 1) * 5)) };
    return { badge: pb(BADGE_OF[as] || 1), mix: pm(as === 'wheel' ? 5 : 1) }; };
  // one piece for shape f at this seed, made with the ticked looks, art styles and options (not kept); makeMany and the preview use it
  async function pieceOf(f, seed, mix) { const lk = lookFor(seed, mix), fx = fxFor(seed), g = { kind: 'deco', fam: f, seed, v: { ...varyFor(f, seed), ...(FAM()[f] && FAM()[f].pic ? picV(seed) : {}), ...bkV(seed, !!(FAM()[f] && FAM()[f].pic), f), wild: 30 }, col: '#1d2330', ...lk, ...(fx ? { fx } : {}) };
    if (window.ABD_paintings && /^painting/.test(f)) { g.look = 'flat'; g.mode = 'colour'; delete g.fx;   // a painting is shown as painted: no random finish, look or colour mode
      await ABD_paintings.ensureFor(f, g.v, g.seed); }   // a painting's shapes load the first time it is used
    let a; try { a = ABD_geo.make(g); } catch (e) { return null; }
    return { id: 'k' + Date.now().toString(36), n: label(f).replace(/ \(.*/, ''), cat: 'design', vb: a.vb, box: a.vb, css: a.css || '', body: a.body, gen: g, sig: sig(g), t: Date.now() }; }
  // 👁 Preview: what ✨ Make would make from the picks, with the settings as they are now; nothing is kept until you say so
  async function preview(n, start) { const L = picked(); if (!L.length) return []; const out = [];
    for (let i = 0; i < n; i++) { const f = L.length >= n ? L[Math.floor(i * L.length / n)] : L[i % L.length], k = await pieceOf(f, start + i); if (k) { k.id = 'pv' + i; out.push(k); } if (i % 12 === 11) await new Promise((r) => setTimeout(r)); }
    return out; }
  const pvSig = () => JSON.stringify([picked(), OPT]);   // picks + every setting: when it changes, the preview is out of date
  async function makeMany(fam, n, mix) {   // mix: each piece in a random style (flat, inked, shaded, realistic)   // fam null: any shape or picture (Surprise me: half and half); a list: any of those
    const all = Object.keys(FAM()), shapes = all.filter((id) => !FAM()[id].pic), pics = all.filter((id) => FAM()[id].pic), list = Array.isArray(fam) ? fam : null, ids = shapes, made = [], start = OPT.start ? +OPT.start : 1 + Math.floor(Math.random() * 999999), batch = { start, n, fam: list ? (list.length === 1 ? list[0] : 'picked') : fam || 'any', look: OPT.looks.join('+'), arts: OPT.arts.join('+'), made: new Date().toISOString() };
    for (let i = 0; i < n; i++) { const f = list ? list[Math.floor(rndAt(start + i) * list.length)] : fam || (pics.length && rndAt(start * 3 + i) < 0.5 ? pics[Math.floor(rndAt(start + i * 7) * pics.length)] : ids[Math.floor(rndAt(start + i) * ids.length)]);
      const k = await pieceOf(f, start + i, mix); if (!k) continue; k.id += i.toString(36); k.batch = batch; made.push(k);
      if (i % 10 === 9) { say(`Making ${i + 1} of ${n}…`, 0); await new Promise((r) => setTimeout(r)); } }
    const cnt = {}; kept.forEach((x) => { const f = x.gen && x.gen.fam; if (f) cnt[f] = (cnt[f] || 0) + 1; });
    made.forEach((k) => { const f = k.gen.fam; cnt[f] = (cnt[f] || 0) + 1; k.n = `${label(f).replace(/ \(.*/, '')} ${cnt[f]}`; });
    kept = [...made, ...kept]; /* the batch in seed order, at the front */ if (kept.length > MAXK) kept.length = MAXK; await saveKept(); say(`✓ ${made.length} made and kept`); keptWin(made.map((k) => k.id)); }
  const similar = (f) => (OPT.n > 1 ? makeMany(f, OPT.n) : openOn(f, { v: { seed: rndSeed(), wild: 30 } }));

  // ---------------------------------------------------------------- the Kept window: all of them, a sheet of SVG, ClipArtCraft
  const svgOfK = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${k.vb.join(' ')}" width="100%" height="100%">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg>`;
  const escX = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // ---------------------------------------------------------------- fingerprints: where each piece came from and how
  // Recipe ID = SHA-256 of the recipe (shape, settings, seed, randomness, style, colours, layers, source picture): how it is made.
  // Art ID = SHA-256 of the drawing itself: exactly this picture (the same recipe can draw a little differently when the formulas improve).
  // Our own SHA-256: the browser’s crypto.subtle only works on https pages, and the server is plain http.
  const sha256 = (() => { const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
    return (str) => { const m = new TextEncoder().encode(str), l = m.length, n = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(n); b.set(m); b[l] = 0x80; const dv = new DataView(b.buffer); dv.setUint32(n - 4, l * 8 >>> 0); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
      const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Uint32Array(64), ro = (x, r) => (x >>> r) | (x << (32 - r));
      for (let o = 0; o < n; o += 64) { for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4); for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (ro(a, 7) ^ ro(a, 18) ^ (a >>> 3)) + w[i - 7] + (ro(c, 17) ^ ro(c, 19) ^ (c >>> 10))) >>> 0; }
        let [A, B, C, D, E2, F, G, Hh] = H; for (let i = 0; i < 64; i++) { const t1 = (Hh + (ro(E2, 6) ^ ro(E2, 11) ^ ro(E2, 25)) + ((E2 & F) ^ (~E2 & G)) + K[i] + w[i]) >>> 0, t2 = ((ro(A, 2) ^ ro(A, 13) ^ ro(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) >>> 0; Hh = G; G = F; F = E2; E2 = (D + t1) >>> 0; D = C; C = B; B = A; A = (t1 + t2) >>> 0; }
        H[0] += A; H[1] += B; H[2] += C; H[3] += D; H[4] += E2; H[5] += F; H[6] += G; H[7] += Hh; }
      return [...H].map((x) => x.toString(16).padStart(8, '0')).join(''); }; })();
  const canon = (o) => (Array.isArray(o) ? '[' + o.map(canon).join(',') + ']' : o && typeof o === 'object' ? '{' + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}' : JSON.stringify(o));
  const recipeOf = (k) => { const g = { ...(k.gen || {}) }; if (g.src) g.src = { name: g.src.name, art: sha256(g.src.body || '').slice(0, 16) }; delete g.edited; return { app: 'ABDCraft', kind: g.kind || 'deco', ...g }; };
  const idsOf = (k) => { if (!k.rid) { k.rid = sha256(canon(recipeOf(k))); k.aid = sha256((k.css || '') + k.body); } return k; };   // stored with the item once made
  const short = (h) => h.slice(0, 10);
  // the recipe code: short, readable, and it IS the recipe (a printed sheet alone is enough to make the piece again)
  //   ABD1:rose:1234:l=shaded;wild=30;petals=20;pc=outer.c0392b~core.f1c40f;off=leaves
  const LOOKS = ['flat', 'inked', 'shaded', 'real', 'photo', 'drawn'], MODES = { bw: 'bw', one: 'one', grey: 'grey' };
  function codeOf(g) { if (!g || g.src || (g.kind && g.kind !== 'deco')) return ''; const p = [];
    p.push('l=' + (MODES[g.mode] || g.look || 'shaded')); Object.entries(g.v || {}).sort().forEach(([k, v]) => p.push(`${k}=${v}`));
    if (g.colSet && g.col) p.push('c=' + g.col.replace('#', '')); const pc = Object.entries(g.pc || {}); if (pc.length) p.push('pc=' + pc.map(([k, v]) => k + '.' + String(v).replace('#', '')).join('~'));
    const off = Object.entries(g.off || {}).filter(([, v]) => v != null); if (off.length) p.push('off=' + off.map(([k, v]) => (v ? '' : '!') + k).join('~'));
    const fx = Object.entries(g.fx || {}); if (fx.length) p.push('fx=' + fx.map(([k, v]) => k + '.' + v).join('~'));   // finish: art style, strength, irregular, round, proportion
    return `ABD1:${g.fam}:${g.seed || 0}:${p.join(';')}`; }
  function fromCode(s) { const m = String(s).trim().match(/^ABD1:([a-z0-9-]+):(\d+):(.*)$/i); if (!m) return null; const g = { kind: 'deco', fam: m[1], v: {}, col: '#1d2330', mode: 'colour', look: 'shaded' }; if (+m[2]) g.seed = +m[2];
    m[3].split(';').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); if (k === 'l') { if (MODES[v]) g.mode = v; else g.look = v; } else if (k === 'c') { g.col = '#' + v; g.colSet = true; }
      else if (k === 'pc') g.pc = Object.fromEntries(v.split('~').map((x) => { const [a, b] = x.split('.'); return [a, '#' + b]; }));
      else if (k === 'fx') g.fx = Object.fromEntries(v.split('~').map((x) => { const [a, b] = x.split('.'); return [a, a === 'art' || a === 'ov' ? b : +b]; }));
      else if (k === 'off') g.off = Object.fromEntries(v.split('~').map((x) => (x[0] === '!' ? [x.slice(1), false] : [x, true])));
      else g.v[k] = +v; }); return g; }
  const settings = (g) => Object.entries(g.v || {}).filter(([n]) => n !== 'seed' && n !== 'wild').map(([n, v]) => `${n} ${v > 0 ? '+' : ''}${v}`).join(', ');
  const refLines = (k, i) => { idsOf(k); const g = k.gen || {}, c = codeOf(g); return [`${i + 1}. ${k.n}`, `ID ${short(k.rid)}`, c || `${g.kind || ''} ${g.fam || ''}${g.src ? ' · from ' + g.src.name : ''} (recipe in the file)`]; };
  function sheet(list, lab) {   // one SVG: a grid, each cell its art and its label; the full recipes ride inside (metadata), so a sheet brings its items back
    list.forEach(idsOf); const ref = lab === 'ref', n = list.length, FT = 46, cols = Math.max(1, Math.ceil(Math.sqrt(n * (ref ? 1.6 : 1.3)))), C = 240, P = 20, RL = ref ? list.map((k, i) => wrapRef(refLines(k, i))) : null, TH = lab === 'none' ? 0 : ref ? 14 + 15 * Math.max(...RL.map((L) => L.length)) : 30, rows = Math.ceil(n / cols), W = cols * C, H = rows * (C + TH) + FT;
    const cells = list.map((k, i) => { const x = (i % cols) * C, y = Math.floor(i / cols) * (C + TH), L = ref ? RL[i] : [lab === 'numbers' ? String(i + 1) : lab === 'both' ? `${i + 1}. ${k.n}` : k.n];
      return `<g id="abd-${short(k.rid)}" data-recipe-id="${k.rid}" data-art-id="${k.aid}"><svg x="${x + P}" y="${y + P}" width="${C - 2 * P}" height="${C - 2 * P}" viewBox="${k.vb.join(' ')}">${k.css ? `<style>${k.css}</style>` : ''}${k.body}</svg>`
        + (TH ? L.map((s, j) => `<text x="${x + C / 2}" y="${y + C + 6 + j * (ref ? 15 : 0)}" text-anchor="middle" font-family="${ref && j ? 'Consolas, monospace' : 'Arial, sans-serif'}" font-size="${ref ? (j ? 10.5 : 15) : 17}" fill="${j ? '#555' : '#222'}">${escX(ref ? s : s.length > 38 ? s.slice(0, 37) + '…' : s)}</text>`).join('') : '') + '</g>'; }).join('\n');
    const layout = { lab, cols, cell: C }, sid = sheetIdOf(list.map((k) => k.rid), layout), batches = [...new Map(list.filter((k) => k.batch).map((k) => [k.batch.start + ':' + k.batch.made, k.batch])).values()];
    const foot = `Sheet ID ${short(sid)} · ${n} item${n === 1 ? '' : 's'} · ${new Date().toISOString().slice(0, 10)}${batches.length ? ' · ' + batches.slice(0, 3).map((b) => `${b.fam === 'any' ? 'any shape' : b.fam} ×${b.n} from seed ${b.start} (${b.mode !== 'colour' ? b.mode : b.look})`).join('; ') : ''} · ABDCraft`;
    const meta = { format: 'abdcraft-sheet', v: 1, sheetId: sid, layout, batches, engine: 'abd-geo 2026-12-20', made: new Date().toISOString(), items: list.map((k, i) => ({ no: i + 1, name: k.n, recipeId: k.rid, artId: k.aid, code: codeOf(k.gen) || undefined, cat: k.cat, unit: k.unit, for: k.for, batch: k.batch, recipe: k.gen })) };
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><metadata id="abd-recipes"><![CDATA[${JSON.stringify(meta).replace(/]]>/g, ']]]]><![CDATA[>')}]]></metadata><rect width="${W}" height="${H}" fill="#fff"/>\n${cells}\n<text x="14" y="${H - 16}" font-family="Consolas, monospace" font-size="13" fill="#444" data-sheet-id="${sid}">${escX(foot)}</text>\n</svg>`; }
  async function sheetPic(s, t) {   // a sheet as PNG or JPG: up to 4800 px on its longer side, on white
    const m = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), w = m ? +m[1] : 1000, h = m ? +m[2] : 1000, k = Math.min(4, 4800 / Math.max(w, h)), url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    try { const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const b = await new Promise((r) => c.toBlob(r, t === 'jpg' ? 'image/jpeg' : 'image/png', 0.92)); return new Uint8Array(await b.arrayBuffer()); } finally { URL.revokeObjectURL(url); } }
  const sheetIdOf = (rids, layout) => sha256(canon({ items: rids, layout }));   // the whole sheet: which recipes, in which order, laid out how
  const wrapRef = (L) => L.flatMap((s, j) => (j < 2 || s.length <= 36 ? [s] : (s.match(/.{1,40}(;|$)|.{1,40}/g) || [s])));
  async function fromSheet(file) {   // a sheet made here: every item back into Kept, drawn again from its recipe (or as drawn, if its shape is gone)
    const txt = await file.text(), m = txt.match(/<metadata id="abd-recipes"><!\[CDATA\[([\s\S]*?)\]\]><\/metadata>/); if (!m) return 'That SVG has no ABDCraft recipes in it.';
    let meta; try { meta = JSON.parse(m[1].replace(/]]]]><!\[CDATA\[>/g, ']]>')); } catch (e) { return 'The recipes in that sheet could not be read.'; }
    const check = meta.sheetId && meta.layout ? sheetIdOf((meta.items || []).map((x) => x.recipeId), meta.layout) === meta.sheetId : null;
    const doc = new DOMParser().parseFromString(txt.replace(/^<\?xml[^>]*>\s*/, ''), 'image/svg+xml'); let back = 0, same = 0; const got = [];
    for (const it of meta.items || []) { if (kept.some((k) => k.rid === it.recipeId)) { same++; continue; }
      if (!it.art) { const cell = doc.getElementById('abd-' + short(it.recipeId || '')), sv = cell && cell.querySelector('svg'); if (sv) it.art = { vb: (sv.getAttribute('viewBox') || '0 0 200 200').split(/[\s,]+/).map(Number), body: sv.innerHTML, css: '' }; }
      const k = itemFromRecipe(it, back); if (!k) continue; got.push(k); back++; }
    kept = [...got, ...kept]; /* in the sheet’s order, at the front */
    if (kept.length > MAXK) kept.length = MAXK; await saveKept();
    const dr = kept.slice(0, back).filter((k) => k.drift).length;
    return `${check === true ? `Sheet ID ${short(meta.sheetId)} ✓ matches. ` : check === false ? 'Sheet ID does NOT match its contents (changed by hand?). ' : ''}✓ ${back} brought back from the sheet${same ? `, ${same} were here already` : ''}${dr ? `; ${dr} draw a little differently now (newer formulas): same recipe, new Art ID` : ''}.`; }
  // ---------------------------------------------------------------- recipes: see how each piece was made, save, copy, and enter them again (one or many)
  const recipeItem = (k, i) => { idsOf(k); const code = codeOf(k.gen || {}), r = recipeOf(k);
    return { no: i + 1, name: k.n, recipeId: k.rid, artId: k.aid, code: code || undefined, cat: k.cat, unit: k.unit, for: k.for, batch: k.batch, recipe: k.gen && k.gen.src ? { ...k.gen, src: { name: k.gen.src.name, vb: k.gen.src.vb, box: k.gen.src.box, css: k.gen.src.css, body: k.gen.src.body } } : k.gen, art: code ? undefined : { vb: k.vb, box: k.box, css: k.css || '', body: k.body }, kind: r.kind }; };
  const listIdOf = (L) => sha256(canon(L.map((k) => idsOf(k).rid)));
  const recipesFile = (L) => JSON.stringify({ format: 'abdcraft-recipes', v: 1, listId: listIdOf(L), engine: 'abd-geo 2026-12-20', made: new Date().toISOString(), count: L.length, items: L.map(recipeItem) }, null, 1);
  const recipesText = (L) => [`# ABDCraft recipes · ${L.length} item${L.length === 1 ? '' : 's'} · List ID ${short(listIdOf(L))} · ${new Date().toISOString().slice(0, 10)}`, '# one per line: number. name | ID | recipe code (pieces without a code need the .json recipe file)',
    ...L.map((k, i) => { idsOf(k); const c = codeOf(k.gen || {}); return `${i + 1}. ${k.n} | ID ${short(k.rid)} | ${c || `(${(k.gen && k.gen.kind) || k.cat} ${(k.gen && k.gen.fam) || ''}: recipe in the .json file)`}`; })].join('\n');
  function itemFromRecipe(it, n) {   // one entry of a recipe file or sheet: drawn again from its recipe (or as drawn, if its shape is gone here)
    const g = it.recipe || {}; let a = null;
    if ((g.kind === 'deco' || !g.kind) && FAM()[g.fam]) try { a = ABD_geo.make({ kind: 'deco', ...g }); } catch (e) { a = null; }
    if (!a && it.art && it.art.body) a = it.art; if (!a) return null;
    const k = { id: 'k' + Date.now().toString(36) + n.toString(36), n: it.name || label(g.fam || '') || 'Piece', cat: it.cat || 'design', vb: a.vb, box: a.box || a.vb, css: a.css || '', body: a.body, unit: it.unit, for: it.for, gen: g, sig: sig(g), t: Date.now(), batch: it.batch };
    idsOf(k); k.drift = !!(it.artId && k.aid !== it.artId); return k; }
  async function enterRecipes(txt) {   // a recipe file (.json), or lines with recipe codes and/or IDs: every one into Kept (already kept ones are found, not doubled)
    txt = String(txt || '').trim(); if (!txt) return { msg: 'Nothing to enter.', ids: [] }; const out = [], miss = [], add = []; let n = 0, here = 0;
    const take = (k) => { const had = kept.find((x) => x.rid === k.rid) || add.find((x) => x.rid === k.rid); if (had) { here++; if (!out.includes(had)) out.push(had); } else { out.push(k); add.push(k); } };
    if (txt[0] === '{') { let f; try { f = JSON.parse(txt); } catch (e) { return { msg: 'That recipe file could not be read.', ids: [] }; }
      for (const it of f.items || []) { const k = itemFromRecipe(it, n++); if (k) take(k); else miss.push(it.name || it.recipeId); } }
    else for (const line of txt.split(/\r?\n/)) { const s = line.trim(); if (!s || s[0] === '#') continue;
      const cm = s.match(/ABD1:\S+/), nm = (s.match(/^\d+\.\s*([^|]+?)\s*\|/) || [])[1]; let g = cm ? fromCode(cm[0]) : null, name = nm;
      if (!g) { const im = s.match(/\bID\s+([0-9a-f]{6,64})\b/i) || s.match(/^([0-9a-f]{6,64})$/i); const h = im && im[1].toLowerCase(), hit = h ? Object.keys(book).filter((r) => r.startsWith(h)) : [];
        if (hit.length === 1) { g = JSON.parse(JSON.stringify(book[hit[0]].g)); name = name || book[hit[0]].n; } else { miss.push(s.slice(0, 40)); continue; } }
      const k = itemFromRecipe({ recipe: g, name }, n++); if (k) take(k); else miss.push(s.slice(0, 40)); }
    kept = [...add, ...kept]; /* in the order entered, at the front */ if (kept.length > MAXK) kept.length = MAXK; await saveKept();
    return { msg: `✓ ${out.length} entered${here ? ` (${here} were kept already)` : ''}${miss.length ? `; ${miss.length} not found: ${miss.slice(0, 3).join(' · ')}${miss.length > 3 ? '…' : ''}` : ''}.`, ids: out.map((k) => k.id), drift: out.filter((k) => k.drift).length }; }
  function recipesWin(L, title) {   // view, copy, save, load and enter recipes; opens over the Kept window
    document.querySelector('.abd-rw-bg')?.remove(); const bg = E('div', { class: 'abd-rw-bg', style: 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9100;display:flex;align-items:center;justify-content:center' });
    const win = E('div', { role: 'dialog', 'aria-label': 'Recipes', style: 'background:#fff;border-radius:10px;width:min(980px,96vw);height:min(720px,92vh);display:flex;flex-direction:column;font:13px system-ui;box-shadow:0 18px 50px rgba(0,0,0,.35)' });
    const info = E('div', { style: 'padding:4px 12px;color:#555;font-size:12px;min-height:16px' }), cards = E('div', { style: 'flex:1;overflow:auto;padding:8px 12px;display:flex;flex-direction:column;gap:6px;background:#f6f7fb;min-height:120px' });
    const ta = E('textarea', { spellcheck: false, 'aria-label': 'Recipes as text', title: 'The recipes as text: copy them out, or paste recipe lines, recipe codes (ABD1:…), IDs or a whole .json recipe file here, then Enter these', style: 'height:150px;margin:0 12px 8px;font:11.5px Consolas,monospace;resize:vertical;border:1px solid #cbd2e1;border-radius:6px;padding:6px' });
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const show = (list) => { L = list; ta.value = recipesText(L); info.textContent = `${L.length} item${L.length === 1 ? '' : 's'} · List ID ${short(listIdOf(L))} (the same pieces in the same order always give the same List ID)`;
      cards.replaceChildren(...L.slice(0, 300).map((k, i) => { const it = recipeItem(k, i), g = k.gen || {}, sl = Object.entries(g.v || {}).filter(([, v]) => v).map(([a, v]) => `${a} ${v > 0 ? '+' : ''}${v}`).join(' · ');
        const c = E('div', { style: 'display:grid;grid-template-columns:64px 1fr;gap:10px;background:#fff;border:1px solid #e3e6ee;border-radius:8px;padding:6px 8px;content-visibility:auto;contain-intrinsic-size:auto 90px' }), pic = E('div', { style: 'width:64px;height:64px' }); pic.innerHTML = svgOfK(k);
        c.append(pic, E('div', { style: 'min-width:0;font-size:12px;line-height:1.5' })); c.lastChild.innerHTML = `<b>${i + 1}. ${esc(k.n)}</b> <span style="color:#777">${esc(it.kind)}${g.fam ? ' · ' + esc(g.fam) : ''}${g.seed ? ' · seed ' + g.seed : ''}${g.mode && g.mode !== 'colour' ? ' · ' + esc(g.mode) : g.look ? ' · ' + esc(g.look) : ''}${k.batch ? ` · batch from seed ${esc(k.batch.start)}` : ''}${k.drift ? ' · <span style="color:#b45309">draws a little differently now</span>' : ''}</span><br>
          <span style="color:#6b7280">Recipe ID</span> <code style="font:11px Consolas,monospace;color:#5b21b6;word-break:break-all">${k.rid}</code><br><span style="color:#6b7280">Art ID</span> <code style="font:11px Consolas,monospace;color:#555;word-break:break-all">${k.aid}</code><br>
          ${it.code ? `<span style="color:#6b7280">Code</span> <code style="font:11px Consolas,monospace;word-break:break-all">${esc(it.code)}</code>` : `<span style="color:#6b7280">Settings</span> ${esc(sl || 'all normal')}${g.src ? ` · from the art “${esc(g.src.name)}”` : ''} <span style="color:#999">(full recipe in the .json file)</span>`}`; return c; }),
        ...(L.length > 300 ? [E('div', { style: 'color:#777;text-align:center' }, `…and ${L.length - 300} more (all are in the text and the files)`)] : [])); };
    const close = () => { bg.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const btn = (l, t, f, pri) => E('button', { class: 'btn' + (pri ? ' pri' : ''), type: 'button', title: t, onclick: f }, l);
    const save = (txt, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    const enter = async (sheetToo) => { const r = await enterRecipes(ta.value); info.textContent = r.msg; if (!r.ids.length) return; const list = r.ids.map((id) => kept.find((k) => k.id === id)).filter(Boolean); show(list); info.textContent = r.msg;
      if (sheetToo) download(sheet(list, OPT.lab), `abd-sheet-${list.length}-${sha256(list.map((k) => k.rid).join()).slice(0, 8)}.svg`); keptWin(r.ids, true); document.body.append(bg); };
    win.append(E('div', { style: 'display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e3e6ee;flex-wrap:wrap' }, E('b', {}, title || 'Recipes'), E('span', { style: 'flex:1' }),
        btn('Copy', 'Copy the recipes as text (one line each: number, name, ID, recipe code)', () => { navigator.clipboard && navigator.clipboard.writeText(ta.value).then(() => { info.textContent = '✓ Copied'; }, () => { ta.select(); }); }),
        btn('Save recipe file', 'Save every recipe in full as a .json file (it also carries the drawing of pieces that have no short code): Load it later to get the same pieces back', () => save(recipesFile(L), `abd-recipes-${L.length}-${short(listIdOf(L))}.json`, 'application/json')),
        btn('Save as text', 'Save the text lines as a .txt file', () => save(ta.value, `abd-recipes-${L.length}-${short(listIdOf(L))}.txt`, 'text/plain')),
        btn('Load…', 'Load a recipe file (.json or .txt) or a sheet (.svg made here) into the box below, to look at it and enter it', () => { const f = E('input', { type: 'file', accept: '.json,.txt,.svg,application/json,text/plain,image/svg+xml' }); f.onchange = async () => { const file = f.files[0]; if (!file) return; const s = await file.text();
          if (/<svg/i.test(s.slice(0, 2000))) { const m = s.match(/<metadata id="abd-recipes"><!\[CDATA\[([\s\S]*?)\]\]><\/metadata>/); if (!m) { info.textContent = 'That SVG has no ABDCraft recipes in it.'; return; } try { const meta = JSON.parse(m[1]); const got = (meta.items || []).map((it, i) => itemFromRecipe(it, i)).filter(Boolean); ta.value = JSON.stringify({ format: 'abdcraft-recipes', v: 1, items: got.map(recipeItem) }); info.textContent = `${file.name}: ${got.length} recipes from the sheet — Enter these to put them in Kept.`; } catch (e) { info.textContent = 'The recipes in that sheet could not be read.'; } return; }
          ta.value = s; info.textContent = `${file.name} loaded below — Enter these to put them in Kept.`; }; f.click(); }),
        btn('Enter these', 'Make every recipe in the box (codes, IDs or a recipe file) and put them in Kept, shown as one group to pick from', () => enter(false), 1),
        btn('Enter + sheet', 'Enter them and save one SVG sheet of exactly these (labels as chosen in Kept)', () => enter(true)),
        btn('Close', 'Close (Esc)', close)), info, cards, E('div', { style: 'padding:6px 12px 2px;font-size:11.5px;color:#555' }, 'As text — copy out, or paste recipe lines, codes (ABD1:…), IDs or a .json recipe file, then Enter these:'), ta);
    bg.append(win); bg.onclick = (e) => { if (e.target === bg) close(); }; addEventListener('keydown', key, true); document.body.append(bg); show(L); }
  const download = (txt, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'image/svg+xml' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  async function sync(list, out) {   // to the shared clip-art library, each with its record; sent ones are not sent twice
    if (!window.ABD_repo) { out('ClipArtCraft link is missing.'); return; } const todo = list.filter((k) => !k.sent); let done = 0;
    for (const k of todo) { const deco = !k.gen || k.gen.kind === 'deco' || !k.gen.kind;
      try { await ABD_repo.send({ id: k.id, name: k.n, kind: k.cat, art: { vb: k.vb, box: k.box, css: k.css, body: k.body, u: k.unit, for: k.for, gen: k.gen }, category: deco ? 'Decorations' : 'Borders', form: deco ? 'clip art' : 'border', style: deco ? ({ flat: 'flat colour', inked: 'inked colour', shaded: 'shaded', real: 'realistic' }[k.gen && k.gen.look] || 'colour') : 'line art', tags: ['generated', k.gen && k.gen.fam].filter(Boolean) }); k.sent = new Date().toISOString(); done++; out(`Sending to ClipArtCraft: ${done} of ${todo.length}…`); }
      catch (e) { out(`Stopped after ${done}: ${e.message}`); await saveKept(); return; } }
    await saveKept(); out(todo.length ? `✓ ${done} sent to ClipArtCraft (${list.length - todo.length} were there already).` : 'All of these are on ClipArtCraft already.'); }
  // try a finish on many: every piece twice (before | after), tick the ones it suits, apply to those or keep them as new pieces
  function finishTry(list) {
    document.querySelector('.abd-ft-bg')?.remove();
    const can = (k) => k.gen && (k.gen.kind || 'deco') === 'deco' && FAM()[k.gen.fam], L = list.filter(can), skip = list.length - L.length, LIM = 240, items = L.slice(0, LIM);
    const FX = (window.ABD_geo && ABD_geo.finishes) ? ABD_geo.finishes() : [['none', 'None']];
    let fin = 'watercolour', amt = 0, before = 'kept', busy = 0; const use = new Set(items.map((k) => k.id)), after = new Map();
    const bg = E('div', { class: 'abd-ft-bg', style: 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9100;display:flex;align-items:center;justify-content:center' });
    const win = E('div', { role: 'dialog', 'aria-label': 'Try a finish', style: 'background:#fff;border-radius:10px;width:min(1200px,97vw);height:min(820px,95vh);display:flex;flex-direction:column;font:13px system-ui;box-shadow:0 18px 50px rgba(0,0,0,.35)' });
    const grid = E('div', { style: 'flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;padding:12px;align-content:start;background:#f6f7fb' });
    const info = E('span', { style: 'color:#555;font-size:12px;margin-left:auto' });
    const svgA = (a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[].concat(a.vb).join(' ')}" width="100%" height="100%">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
    const genOf = (k, f) => { const g = JSON.parse(JSON.stringify(k.gen)); g.fx = g.fx || {}; if (!f || f === 'none') { delete g.fx.art; delete g.fx.artAmt; } else { g.fx.art = f; if (amt) g.fx.artAmt = Math.round(50 + amt / 2); else delete g.fx.artAmt; } if (!Object.keys(g.fx).length) delete g.fx; return g; };
    const make = async (g) => { if (window.ABD_paintings && /^painting/.test(g.fam)) await ABD_paintings.ensureFor(g.fam, g.v, g.seed); const a = ABD_geo.make(g); return { vb: a.vb, body: a.body, css: a.css || '' }; };
    const count = () => { info.textContent = `${use.size} of ${items.length} ticked${L.length > LIM ? ` (first ${LIM} of ${L.length} shown)` : ''}${skip ? ` · ${skip} not made from settings (pictures, imports) left out` : ''}`; };
    const cards = items.map((k) => { const tick = E('input', { type: 'checkbox', checked: true, title: 'Use the finish on this one', style: 'width:16px;height:16px;cursor:pointer' });
      const b = E('div', { style: 'flex:1;aspect-ratio:1;background:#fff' }), a = E('div', { style: 'flex:1;aspect-ratio:1;background:#fff;border-left:2px dashed #7c3aed55' });
      const c = E('div', { title: `${k.n}: tick it if the finish suits it · double-click: open it big (before | after, zoom)`, style: 'background:#fff;border:2px solid #7c3aed;border-radius:8px;padding:6px;cursor:pointer' },
        E('div', { style: 'display:flex;gap:6px;align-items:center;margin-bottom:4px;font-size:12px' }, tick, E('span', { style: 'flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, k.n)),
        E('div', { style: 'display:flex;gap:4px' }, b, a), E('div', { style: 'display:flex;font-size:10px;color:#777' }, E('span', { style: 'flex:1;text-align:center' }, 'before'), E('span', { style: 'flex:1;text-align:center' }, 'after')));
      const set = (on) => { on ? use.add(k.id) : use.delete(k.id); tick.checked = on; c.style.borderColor = on ? '#7c3aed' : '#d9dde7'; c.style.opacity = on ? 1 : 0.6; count(); };
      tick.onclick = (e) => e.stopPropagation(); tick.onchange = () => set(tick.checked); c.onclick = () => set(!use.has(k.id));
      c.ondblclick = (e) => { e.preventDefault(); const kk = { ...k, gen: genOf(k, fin), ...(after.get(k.id) || {}) }; viewKept(kk); };
      return { k, c, b, a, set }; });
    const paint = async () => { const my = ++busy; count();
      for (let i = 0; i < cards.length; i++) { if (my !== busy) return; const { k, b, a } = cards[i];
        try { const B = before === 'plain' ? await make(genOf(k, 'none')) : { vb: k.vb, body: k.body, css: k.css || '' }; b.innerHTML = svgA(B); const A = await make(genOf(k, fin)); after.set(k.id, A); a.innerHTML = svgA(A); } catch (e) { a.textContent = 'could not draw: ' + e.message; }
        if (i % 6 === 5) { info.textContent = `drawing ${i + 1} / ${cards.length}…`; await new Promise((r) => setTimeout(r, 0)); } }
      if (my === busy) count(); };
    const fsel = E('select', { title: 'The finish to try on all of them', onchange: () => { fin = fsel.value; paint(); } }, ...FX.map((f) => E('option', { value: f[0], selected: f[0] === fin || null }, f[1])));
    const aIn = E('input', { type: 'range', min: -100, max: 100, value: 0, title: 'Finish strength: 0 = its normal strength, − weaker, + stronger', style: 'width:120px' }), aOut = E('span', { style: 'width:34px;font-size:12px' }, '0');
    aIn.oninput = () => { aOut.textContent = aIn.value; }; aIn.onchange = () => { amt = +aIn.value; paint(); }; aIn.ondblclick = () => { aIn.value = 0; aOut.textContent = '0'; amt = 0; paint(); };
    const bsel = E('select', { title: 'What the left of each pair shows: the piece as kept, or the same piece without any finish', onchange: () => { before = bsel.value; paint(); } }, E('option', { value: 'kept' }, 'Before: as kept'), E('option', { value: 'plain' }, 'Before: without a finish'));
    const btn = (l, t, f, pri) => E('button', { class: 'btn' + (pri ? ' pri' : ''), type: 'button', title: t, onclick: f }, l);
    const ticked = () => cards.filter((x) => use.has(x.k.id));
    const apply = async () => { const T = ticked(); if (!T.length) return; for (const { k } of T) { const g = genOf(k, fin), A = after.get(k.id) || await make(g); k.gen = g; k.vb = A.vb; k.box = A.vb; k.body = A.body; k.css = A.css; k.sig = sig(g); k.t = Date.now(); }
      await saveKept(); say(`✓ ${label2()} put on ${T.length} kept piece${T.length > 1 ? 's' : ''}`); close(); };
    const asNew = async () => { const T = ticked(); if (!T.length) return; const add = []; for (const { k } of T) { const g = genOf(k, fin), A = after.get(k.id) || await make(g); const n = { ...k, id: 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: `${k.n} (${label2()})`, gen: g, vb: A.vb, box: A.vb, body: A.body, css: A.css, t: Date.now() }; delete n.batch; delete n.sent; n.sig = sig(g); add.push(n); }
      kept.unshift(...add); if (kept.length > MAXK) kept.length = MAXK; await saveKept(); say(`✓ ${add.length} new piece${add.length > 1 ? 's' : ''} kept with ${label2()} (the others stay as they were)`); close(); };
    const label2 = () => (FX.find((f) => f[0] === fin) || [0, fin])[1];
    const close = () => { busy++; bg.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    win.append(E('div', { style: 'display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e3e6ee;flex-wrap:wrap' }, E('b', { title: 'One finish tried on many pieces at once: before on the left of each pair, after on the right' }, '⇔ Try a finish'), fsel,
        E('label', { style: 'display:inline-flex;gap:4px;align-items:center', title: 'Finish strength (0 = normal; double-click the slider: back to 0)' }, 'Strength', aIn, aOut), bsel,
        btn('Tick all', 'Tick every one', () => cards.forEach((x) => x.set(true))), btn('Tick none', 'Untick all', () => cards.forEach((x) => x.set(false))),
        btn('✓ Put on the ticked', 'Change the ticked kept pieces to this finish (save over them)', apply, 1), btn('＋ Keep ticked as new', 'Keep the ticked ones with this finish as new pieces; the originals stay as they were', asNew),
        btn('Close', 'Close without changing anything (Esc)', () => close()), info), grid);
    grid.append(...cards.map((x) => x.c)); if (!cards.length) grid.append(E('div', { style: 'padding:20px;color:#666' }, 'None of these is made from settings, so a finish cannot be tried on them (pictures and imports keep their own look).'));
    bg.append(win); bg.onclick = (e) => { if (e.target === bg) close(); }; addEventListener('keydown', key, true); document.body.append(bg); paint(); }
  function keptWin(only) {
    document.querySelector('.abd-kw-bg')?.remove(); let show = only && only.length ? 'batch' : 'all'; const bg = E('div', { class: 'abd-kw-bg', style: 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9000;display:flex;align-items:center;justify-content:center' });
    const win = E('div', { role: 'dialog', 'aria-label': 'Kept', style: 'background:#fff;border-radius:10px;width:min(1100px,96vw);height:min(760px,94vh);display:flex;flex-direction:column;font:13px system-ui;box-shadow:0 18px 50px rgba(0,0,0,.35)' });
    const grid = E('div', { class: 'abd-kw-grid', style: 'flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;padding:12px;align-content:start;background:#f6f7fb' }), info = E('span', { style: 'flex:1 1 100%;order:9;color:#555;font-size:12px' });
    let kwq = '';   // search: only the kept pieces whose name (or family) has all the words
    const kwHit = (k) => { const ws = kwq.trim().toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return true; const h = ((k.n || '') + ' ' + ((k.gen && k.gen.fam) || '') + ' ' + (k.gen && k.gen.fam ? label(k.gen.fam) : '')).toLowerCase(); return ws.every((w) => h.includes(w)); };
    const list = () => (show === 'batch' ? kept.filter((k) => only.includes(k.id)) : kept).filter(kwHit), picked = new Set(), sel = () => { const L = list(); return picked.size ? L.filter((k) => picked.has(k.id)) : L; };
    const paint = () => { const L = list(); picked.forEach((id) => { if (!L.some((k) => k.id === id)) picked.delete(id); }); info.textContent = `${picked.size ? `${picked.size} of ` : ''}${L.length} ${show === 'batch' ? 'just made' : 'kept'}${picked.size ? ' picked: the buttons use the picked ones' : ' (tick some to use only those)'}${L.filter((k) => k.sent).length ? ` · ${L.filter((k) => k.sent).length} on ClipArtCraft` : ''}`; if (kwq.trim()) info.textContent += ` · search “${kwq.trim()}”: ${L.length} found of ${(show === 'batch' ? kept.filter((k) => only.includes(k.id)) : kept).length}`;
      grid.replaceChildren(...L.map((k, i) => { const c = E('div', { title: `${k.n}: click to open it in the Shape maker (every layer still changeable)`, style: `position:relative;background:#fff;border:${picked.has(k.id) ? '2px solid #7c3aed' : '1px solid #d9dde7'};border-radius:8px;padding:6px;cursor:pointer;text-align:center;content-visibility:auto;contain-intrinsic-size:auto 150px`, onclick: (e) => { if (e.target.closest('.x,.pk')) return; close(); reopen(k); } });
        c.append(E('input', { type: 'checkbox', class: 'pk', title: 'Pick it (for a sheet, sending or removing only the picked ones)', checked: picked.has(k.id) || null, style: 'position:absolute;top:5px;left:5px;width:16px;height:16px;cursor:pointer', onchange: (e) => { if (e.target.checked) picked.add(k.id); else picked.delete(k.id); paint(); } }));
        const pic = E('div', { style: 'aspect-ratio:1' }); pic.innerHTML = svgOfK(k);
        idsOf(k); c.append(pic, E('div', { style: 'font-size:11px;color:#444;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }, `${i + 1}. ${k.n}${k.sent ? ' ☁' : ''}`),
          E('div', { class: 'kid', title: `Recipe ID (how it is made): ${k.rid}\nArt ID (this exact picture): ${k.aid}\nClick: copy both`, style: 'font:10px Consolas,monospace;color:#7c3aed', onclick: (e) => { e.stopPropagation(); navigator.clipboard && navigator.clipboard.writeText(`Recipe ID ${k.rid}\nArt ID ${k.aid}`).then(() => { e.target.textContent = 'copied'; setTimeout(() => { e.target.textContent = short(k.rid); }, 1200); }, () => {}); } }, short(k.rid)),
          E('span', { class: 'x', title: 'How it was made: its recipe (view, copy, save)', style: 'position:absolute;top:3px;right:22px;color:#7c3aed;font-size:13px', onclick: (e) => { e.stopPropagation(); recipesWin([k], `Recipe: ${k.n}`); } }, 'ℹ'),
          E('span', { class: 'x', title: 'Remove it (no asking)', style: 'position:absolute;top:3px;right:5px;color:#999;font-size:15px', onclick: async (e) => { e.stopPropagation(); await unkeep(k.id); paint(); } }, '×')); return c; })); };
    const close = () => { bg.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const btn = (l, t, f, pri) => E('button', { class: 'btn' + (pri ? ' pri' : ''), type: 'button', title: t, onclick: f }, l);
    const labSel = E('select', { style: 'flex:none', title: 'Under each picture on the sheet: its name, its number, both, nothing, or Reference (number, name, Recipe ID, shape, seed, randomness, style and settings). Every sheet also carries the full recipes inside it, so Open a sheet brings the items back', onchange: (e) => { OPT.lab = e.target.value; keepOpt(); } }, ...[['names', 'Names'], ['numbers', 'Numbers'], ['both', 'Numbers and names'], ['ref', 'Reference (ID, seed, recipe)'], ['none', 'No labels']].map(([v, l]) => E('option', { value: v, selected: OPT.lab === v }, l)));
    const which = E('select', { style: 'flex:none', title: 'Show what was just made, or everything kept', onchange: (e) => { show = e.target.value; paint(); } }, ...(only && only.length ? [E('option', { value: 'batch' }, 'Just made')] : []), E('option', { value: 'all', selected: show === 'all' }, 'Everything kept'));
    win.append(E('div', { style: 'display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e3e6ee;flex-wrap:wrap' }, E('b', {}, 'Kept'), which, E('input', { type: 'search', placeholder: 'Search kept (saturn, rose…)', 'aria-label': 'Search the kept pieces', title: 'Show only the kept pieces whose name has these words; the buttons then use only those', style: 'width:180px;font:12px system-ui;padding:3px 6px', oninput: (e) => { kwq = e.target.value; paint(); }, onkeydown: (e) => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; kwq = ''; paint(); } } }), zoomCtl('kept', 110, (px) => { grid.style.gridTemplateColumns = `repeat(auto-fill,minmax(${px}px,1fr))`; }, grid), E('button', { type: 'button', title: 'Full screen (again for the smaller window)', style: 'border:1px solid #cbd2e1;background:#fff;border-radius:5px;height:24px;cursor:pointer;font:12px system-ui', onclick: () => { const f = win.dataset.full = win.dataset.full ? '' : '1'; win.style.width = f ? '100vw' : 'min(1100px,96vw)'; win.style.height = f ? '100vh' : 'min(760px,94vh)'; win.style.borderRadius = f ? '0' : '10px'; } }, '⛶'), info,
        labSel, fmtBoxes(), btn('📄 Make sheet', 'Look at a sheet of the ticked ones (or all shown) first, then save it', () => makeSheet(sel(), 'Sheet of the Kept list')),
        btn('⬇ Save sheet', 'One sheet of the ticked ones (or all shown), labelled as chosen: SVG (with every recipe inside it) and the formats ticked', async () => { const L = sel(); if (!L.length) return; await saveKept(); const d = await saveSheet(L); say(`✓ Sheet saved: ${d.join(', ')}`); }),
        btn('📦 Make pack…', 'A ZIP for sale of the ticked ones (or all shown): SVG masters, transparent PNGs, JPGs, a details file for each, a preview sheet, the recipes', () => { if (window.ABD_pack) ABD_pack.open(sel()); }, 1),
        btn('⇔ Try a finish…', 'Try one finish on the ticked ones (or all shown): each twice, before | after, tick the ones it suits, then put it on them or keep them as new', () => finishTry(sel())),
        btn('📋 Recipes…', 'How each of these was made (the ticked ones, or all shown): look, copy, save as a file; or load and enter recipes to get pieces back for a new sheet', () => recipesWin(sel(), `Recipes: ${picked.size ? 'the ticked ones' : show === 'batch' ? 'just made' : 'everything kept'}`)),
        btn('Make again…', 'Make a piece again exactly: paste its Recipe ID (from the recipe book) or its recipe code (ABD1:…, printed on Reference sheets)', async () => { const q = prompt('Recipe ID or recipe code (ABD1:…):', ''); if (q) { info.textContent = await again(q); show = 'all'; which.value = 'all'; paint(); } }),
        btn('Open a sheet…', 'Bring the items of a sheet made here back into Kept (drawn again from the recipes inside it)', () => { const f = E('input', { type: 'file', accept: '.svg,image/svg+xml' }); f.onchange = async () => { if (!f.files[0]) return; info.textContent = await fromSheet(f.files[0]); show = 'all'; which.value = 'all'; paint(); }; f.click(); }),
        btn('☁ Send to ClipArtCraft', 'Send these to the shared clip-art library (each with its recipe, so it opens here again with its layers); ones already sent are skipped', () => sync(sel(), (s) => { info.textContent = s; })),
        btn('Pick all', 'Tick every one shown', () => { list().forEach((k) => picked.add(k.id)); paint(); }), btn('Pick none', 'Untick all (the buttons then use every one shown)', () => { picked.clear(); paint(); }),
        btn('Remove these', 'Remove the picked ones (or all shown when none are picked) from Kept (no asking)', async () => { const ids = new Set(sel().map((k) => k.id)); picked.clear(); kept = kept.filter((k) => !ids.has(k.id)); await saveKept(); paint(); }),
        btn('Close', 'Close (Esc)', () => close())), grid);
    bg.append(win); bg.onclick = (e) => { if (e.target === bg) close(); }; addEventListener('keydown', key, true); document.body.append(bg); paint(); }

  async function again(q) {   // a Recipe ID (or its first 6+ characters) from the recipe book, or a recipe code
    q = String(q || '').trim(); if (!q) return ''; let g = fromCode(q), name = '';
    if (!g) { const h = q.replace(/^(recipe )?id\s*/i, '').toLowerCase(); if (h.length < 6) return 'Give at least 6 characters of the ID.'; const hit = Object.keys(book).filter((r) => r.startsWith(h));
      if (!hit.length) return `No recipe with ID ${h} in this browser’s recipe book (open the sheet it is on instead).`; if (hit.length > 1) return `${hit.length} recipes start with ${h}: give more of the ID.`; g = JSON.parse(JSON.stringify(book[hit[0]].g)); name = book[hit[0]].n; }
    if (!FAM()[g.fam] && (g.kind === 'deco' || !g.kind)) return `This browser has no shape “${g.fam}”.`;
    if (g.kind && g.kind !== 'deco') { ABD_geo.open(g.kind, g); return 'Opened in the Shape maker.'; }
    let a; try { a = ABD_geo.make({ kind: 'deco', ...g }); } catch (e) { return 'It could not be drawn: ' + e.message; }
    const k = { id: 'k' + Date.now().toString(36), n: name || `${label(g.fam).replace(/ \(.*/, '')} (again)`, cat: 'design', vb: a.vb, box: a.vb, css: a.css || '', body: a.body, gen: g, sig: sig(g), t: Date.now() }; idsOf(k);
    const had = kept.find((x) => x.rid === k.rid); if (had) return `Already kept: ${had.n} (ID ${short(k.rid)}).`;
    kept.unshift(k); await saveKept(); return `✓ Made again: ${k.n} · ID ${short(k.rid)}`; }
  // ---------------------------------------------------------------- saving: SVG always (the master), PNG / JPG / WebP as ticked in the Save as boxes (one setting, every window)
  const FMT = [['png', 'PNG', 'PNG: a picture with a see-through background'], ['jpg', 'JPG', 'JPG: a picture on white (photos, most printers and shops)'], ['webp', 'WebP', 'WebP: a small picture for web pages (see-through)']];
  if (!OPT.fmts) OPT.fmts = { png: true, jpg: false, webp: false };
  function fmtBoxes() { const lb = (t, ...k) => E('label', { title: t, style: 'display:inline-flex;gap:3px;align-items:center;cursor:pointer' }, ...k);
    return E('span', { class: 'abd-fmts', title: 'What to save: SVG always (the master: every detail, any size), and PNG, JPG or WebP as ticked', style: 'display:inline-flex;gap:8px;align-items:center;font:12px system-ui;white-space:nowrap;flex-wrap:wrap' }, E('span', { style: 'color:#5b6275' }, 'Save as'),
      lb('SVG: the vector master, always saved (every detail, any size)', E('input', { type: 'checkbox', checked: true, disabled: true, style: 'margin:0' }), 'SVG'),
      ...FMT.map(([k, l, t]) => lb(t, E('input', { type: 'checkbox', 'data-fmt': k, checked: OPT.fmts[k] ? true : null, style: 'margin:0', onchange: (e) => { OPT.fmts[k] = e.target.checked; keepOpt(); document.querySelectorAll(`[data-fmt="${k}"]`).forEach((x) => { x.checked = e.target.checked; }); } }), l))); }
  async function rasterOf(svg, t, maxPx, white) {   // an SVG as PNG / JPG / WebP, maxPx on its longer side (JPG always on white)
    const m = svg.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/), w = m ? +m[1] : 1000, h = m ? +m[2] : 1000, k = maxPx / Math.max(w, h), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try { const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d');
      if (white || t === 'jpg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((r) => c.toBlob(r, t === 'jpg' ? 'image/jpeg' : t === 'webp' ? 'image/webp' : 'image/png', 0.92)); } finally { URL.revokeObjectURL(url); } }
  const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const safeName = (s) => String(s || 'art').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'art';
  async function saveAll(svg, name, maxPx, white) { dl(new Blob([svg], { type: 'image/svg+xml' }), name + '.svg'); const done = ['SVG'];
    for (const [k, l] of FMT) if (OPT.fmts[k]) { const b = await rasterOf(svg, k, maxPx, white); if (b) { dl(b, `${name}.${k}`); done.push(l); } } return done; }
  const itemOf = (a, n, gen) => ({ id: 't' + Math.random().toString(36).slice(2, 8), n, cat: 'design', vb: [].concat(a.vb), box: [].concat(a.vb), css: a.css || '', body: a.body, gen: gen || null, sig: gen ? sig(gen) : '', t: Date.now() });
  async function saveSheet(items) { const L = items.map(idsOf); if (!L.length) return []; const s = sheet(L, OPT.lab); return saveAll(s, `abd-sheet-${L.length}-${sha256(L.map((k) => k.rid).join()).slice(0, 8)}`, 4800, true); }
  async function savePiece(a, name) {   // one piece: the SVG at 2400 px (whole pixels per unit) and the ticked pictures
    const v = String([].concat(a.vb).join(' ')).trim().split(/[\s,]+/).map(Number), sc = 2400 / Math.max(v[2] || 200, v[3] || 200);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}" width="${Math.round((v[2] || 200) * sc)}" height="${Math.round((v[3] || 200) * sc)}">${a.css ? `<style>${a.css}</style>` : ''}${a.body}</svg>`;
    return saveAll(svg, safeName(name), 2400, false); }
  // listing kit row (any sheet): kit name, colouring pages on/off, one zip with listing pictures, text, SVG + PNG (abd-listing.js)
  function kitRow(L, info) {
    if (!window.ABD_listing) return E('span');
    const nm = E('input', { type: 'text', value: OPT.kitName || 'My art', title: 'Kit name: used in the title, the listing pictures and the zip name', style: 'width:150px;font:12px system-ui;padding:3px 6px' });
    const col = E('input', { type: 'checkbox', checked: OPT.kitCol === false ? null : true, style: 'margin:0', title: 'Also make a colouring-page version of every picture (black brush lines, no colour)' });
    const go = E('button', { class: 'btn', type: 'button', title: 'Listing kit: one zip with 3 listing pictures (cover, colour + colouring, what’s inside), the listing text (title, description, 13 tags), a README, and every picture as SVG + PNG. Every SVG is checked so each opens on its own. Nothing is published.',
      onclick: async () => { OPT.kitName = nm.value.trim() || 'My art'; OPT.kitCol = col.checked; keepOpt(); go.disabled = true;
        try { const r = await ABD_listing.kit(L, { title: OPT.kitName, colouring: col.checked, progress: (t) => { info.textContent = '⏳ ' + t; } }); info.textContent = `✓ Kit saved: ${r.name} (${r.pictures} pictures, ${r.files} files${r.noCol && r.noCol.length ? `; no colouring page for ${r.noCol.length} very detailed` : ''}${r.left.length ? `; left out: ${r.left.join(', ')}` : ''})`; }
        catch (e) { info.textContent = '⚠ ' + e.message; } go.disabled = false; } }, '🛍 Listing kit');
    return E('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:12px system-ui;color:#4b5563' }, E('span', {}, 'Shop kit'), nm, E('label', { style: 'display:inline-flex;gap:4px;align-items:center;cursor:pointer', title: col.title }, col, 'colouring pages'), go); }
  function makeSheet(items, title) {   // a sheet to look at first: labels, Save as boxes, Save sheet
    const L = items.map(idsOf); if (!L.length) { say('Nothing to put on a sheet yet'); return; }
    const bg = E('div', { style: 'position:fixed;inset:0;z-index:2147482000;background:rgba(15,18,30,.55);display:grid;place-items:center;padding:16px' }), shut = () => bg.remove();
    const view = E('div', { style: 'flex:1;min-height:0;overflow:auto;background:#eef0f5;border-radius:8px;padding:10px;display:grid;place-items:start center' });
    const paint = () => { view.innerHTML = `<img alt="The sheet" style="max-width:100%;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(sheet(L, OPT.lab))}">`; };
    const lab = E('select', { title: 'Under each picture: its name, its number, both, nothing, or Reference (number, name, Recipe ID, recipe)', onchange: (e) => { OPT.lab = e.target.value; keepOpt(); paint(); } }, ...[['names', 'Names'], ['numbers', 'Numbers'], ['both', 'Numbers and names'], ['none', 'No labels'], ['ref', 'Reference']].map(([v, l]) => E('option', { value: v, selected: OPT.lab === v || null }, l)));
    const info = E('span', { style: 'flex:1;color:#4b5563;font-size:12px' }, `${L.length} on the sheet`);
    const save = E('button', { class: 'btn pri', type: 'button', title: 'Save this sheet: SVG (with every recipe inside it) and the formats ticked', onclick: async () => { save.disabled = true; const d = await saveSheet(L); save.disabled = false; info.textContent = `✓ Saved: ${d.join(', ')}`; } }, '⬇ Save sheet');
    bg.append(E('div', { role: 'dialog', 'aria-label': 'Sheet', style: 'width:min(1100px,100%);height:min(820px,100%);background:#fff;border-radius:12px;display:flex;flex-direction:column;gap:8px;padding:12px;font:13px system-ui' },
      E('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, E('b', {}, title || 'Sheet'), lab, fmtBoxes(), info, save, E('button', { class: 'btn', type: 'button', title: 'Close (Esc)', onclick: shut }, 'Close')),
      kitRow(L, info), view));
    bg.onclick = (e) => { if (e.target === bg) shut(); }; bg.tabIndex = -1; bg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }); document.body.append(bg); paint(); save.focus(); }
  window.ABD_gen = { keptTree, keptMarks, preview, pvSig, picked, keepPiece: (k) => keep({ ...k.gen }, true), keepArt, viewKept, finishTry, fmtBoxes, saveAll, saveSheet, savePiece, makeSheet, itemOf, canon, recipeOf, sha256, sections, famsOf, sheetPic, recipeItem, label, recipes: recipesWin, enterRecipes, recipesFile, recipesText, again, codeOf, fromCode, keepWin: keptWin, sheet, fromSheet, idsOf, makeMany, keep, keepDef, unkeep, menu: menuFor, keptMenu, zoomCtl, edit: (k) => reopen(k), get kept() { return kept.slice(); }, like: likeOf };
  keptLoad = loadKept();

  cmd('gen.originals', { l: 'Originals', i: 'image', tip: '🖼 Every picture and shape exactly as made (no options, no variation): a preview sheet first, then the files (SVG master, PNG and JPG made from it, manifest with SHA-256), in ZIPs by category or all', run: () => { if (window.ABD_originals) ABD_originals.open(); } });
  cmd('gen.maths', { l: 'Maths', i: 'measure', tip: '🔬 The maths of a piece, step by step (recipe → SHA-256 → seed number → random numbers → choices → layers → SVG → Art ID): change numbers, sweep a setting, edit ranges and rules. Opens on the Shape maker’s piece, else the newest kept one', run: () => { if (!window.ABD_maths) return; const c = ABD_geo.current && ABD_geo.current(); ABD_maths.open(c || (kept[0] && kept[0].gen && (kept[0].gen.kind || 'deco') === 'deco' ? kept[0].gen : null)); } });
  function sectionsWin() {   // every section and subject; your own as JSON (kept in this browser; save or load as a file)
    document.querySelector('.abd-sw-bg')?.remove(); const bg = E('div', { class: 'abd-sw-bg', style: 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9300;display:flex;align-items:center;justify-content:center' });
    const win = E('div', { role: 'dialog', 'aria-label': 'Sections', style: 'background:#fff;border-radius:10px;width:min(1080px,96vw);height:min(760px,94vh);display:flex;flex-direction:column;font:13px system-ui;box-shadow:0 18px 50px rgba(0,0,0,.35)' });
    const mono = 'font:11.5px/1.45 Consolas,monospace', msg = E('span', { style: 'flex:1;color:#555;font-size:12px' }), view = E('div', { style: 'overflow:auto;padding:8px 12px;border-right:1px solid #e3e6ee;width:340px;flex:none' });
    const ta = E('textarea', { spellcheck: 'false', style: `${mono};flex:1;width:100%;box-sizing:border-box;resize:none;padding:6px` }, JSON.stringify(MINE, null, 1));
    const ref = E('div', { style: `${mono};overflow:auto;height:150px;border-top:1px solid #e3e6ee;padding:4px 6px;background:#fafbfd` }), find = E('input', { type: 'search', placeholder: 'Find a shape or picture group (click one to put it in)', style: 'width:100%;box-sizing:border-box;padding:3px 6px' });
    const paintView = () => view.replaceChildren(...sections().map((x) => E('div', { style: 'margin-bottom:8px' }, E('div', { style: 'font-weight:600;color:#4c1d95' }, `${x.name} `, E('span', { style: 'font-weight:400;color:#888;font-size:11px' }, `${x.id}${x.built ? ' · built in' : ' · yours'} · ${famsOf(x).length}`)),
      ...Object.keys(x.subjects).map((k) => E('div', { style: 'padding-left:12px;color:#374151' }, `${k} `, E('span', { style: 'color:#888' }, `(${famsOf(x, k).length})`))))));
    const all = () => [...Object.entries(FAM()).filter(([, f]) => !f.pic).map(([k, f]) => [k, f.l]), ...(window.ABD_picvary ? ABD_picvary.cats.map((c) => ['pictures:' + c, `all pictures in “${c}”`]) : []), ...(window.ABD_picvary ? ABD_picvary.ids.map((id) => ['picture:' + id, ICONS[id][0]]) : [])];
    const paintRef = () => { const q = find.value.trim().toLowerCase(); ref.replaceChildren(...all().filter(([k, l]) => !q || k.toLowerCase().includes(q) || String(l).toLowerCase().includes(q)).slice(0, 300).map(([k, l]) => E('div', { style: 'cursor:pointer', title: 'Click: put it into the text where the cursor is', onclick: () => { const t = JSON.stringify(k), a2 = ta.selectionStart; ta.setRangeText(t, a2, ta.selectionEnd, 'end'); ta.focus(); } }, E('b', {}, k), `  ${l}`))); };
    find.oninput = paintRef;
    const save = (L) => { MINE = L; try { localStorage.setItem(SKEY, JSON.stringify(L)); } catch (e) { /* private mode */ } pickers.forEach((f) => f()); paintView(); };
    const btn = (l, t, f, pri) => E('button', { class: 'btn' + (pri ? ' pri' : ''), type: 'button', title: t, onclick: f }, l);
    const close = () => { bg.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    win.append(E('div', { style: 'display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e3e6ee;flex-wrap:wrap' }, E('b', { style: 'font-size:15px' }, '✎ Sections'), msg,
        btn('Apply', 'Use the sections in the text (kept in this browser)', () => { try { const L = JSON.parse(ta.value || '[]'); if (!Array.isArray(L)) throw new Error('it must be a list: [ … ]'); save(L); msg.textContent = `✓ Applied: ${L.length} of yours`; } catch (e) { msg.textContent = 'Not valid: ' + e.message; } }, 1),
        btn('＋ New section', 'Put a new section in the text to fill in', () => { const L = (() => { try { return JSON.parse(ta.value || '[]'); } catch (e) { return MINE.slice(); } })(); L.push({ id: 'my' + (L.length + 1), name: 'My section', subjects: { 'First subject': ['rose', 'pictures:Food and drink'] } }); ta.value = JSON.stringify(L, null, 1); }),
        btn('Copy a built-in…', 'Copy a built-in section into the text, to change it (yours replaces it: same id)', () => { const id = prompt('Which one? ' + SECTIONS0.map((x) => x.id).join(', '), 'nature'); const x = SECTIONS0.find((q) => q.id === id); if (!x) return; const L = (() => { try { return JSON.parse(ta.value || '[]'); } catch (e) { return []; } })(); L.push(JSON.parse(JSON.stringify(x))); ta.value = JSON.stringify(L, null, 1); }),
        btn('Save file…', 'Save your sections as a .json file', () => { const a = E('a', { href: URL.createObjectURL(new Blob([JSON.stringify(MINE, null, 1)], { type: 'application/json' })), download: 'abdcraft-sections.json' }); document.body.append(a); a.click(); a.remove(); }),
        btn('Load file…', 'Load sections from a .json file into the text (then Apply)', () => { const f = E('input', { type: 'file', accept: '.json,application/json' }); f.onchange = async () => { if (f.files[0]) ta.value = await f.files[0].text(); }; f.click(); }),
        btn('Close', 'Close (Esc)', close)),
      E('div', { style: 'flex:1;display:flex;min-height:0' }, view, E('div', { style: 'flex:1;display:flex;flex-direction:column;min-width:0;padding:8px 12px;gap:6px' },
        E('div', { style: 'color:#555;font-size:12px' }, 'Your sections, as JSON: a list of { "id", "name", "subjects": { "Subject name": [ entries ] } }. An entry is a shape ("rose"), a whole picture group ("pictures:Holidays") or one picture ("picture:pumpkin"). Same id as a built-in = yours replaces it; { "id": "more", "hide": true } hides one.'), ta, find, ref)));
    bg.append(win); bg.onclick = (e) => { if (e.target === bg) close(); }; addEventListener('keydown', key, true); document.body.append(bg); paintView(); paintRef(); }
  cmd('gen.maker', { l: 'Shape maker', i: 'shape', tip: 'The Shape maker: every decoration and picture (flowers, wreaths, hearts, office things, Christmas…) and the border strips, corners and centre pieces, from formulas, with sliders for everything', run: () => ABD_geo.open() });
  // Kinds: which sections and subjects Surprise me draws from: everything, only the ticked ones, or all but the ticked ones
  if (!OPT.kinds) OPT.kinds = { mode: 'all', subs: [] };
  let kFind = '';   // the Kinds window's search (kept while the page is open)
  function kindsPool() { const all = Object.keys(FAM()), K = OPT.kinds; if (K.mode === 'all' || !K.subs.length) return all;
    const set = new Set(), W = []; sections().forEach((sec) => Object.keys(sec.subjects).forEach((sub) => { if (!K.subs.includes(sec.id + '|' + sub)) return; const fs = famsOf(sec, sub).filter((f) => FAM()[f]);
      fs.forEach((f) => set.add(f)); const rep = Math.max(1, Math.round(12 / (fs.length || 1))); fs.forEach((f) => { for (let i = 0; i < rep; i++) W.push(f); }); }));   // each ticked subject gets about the same share: one pumpkin shape weighs as much as 12 October pictures
    const L = K.mode === 'only' ? W : all.filter((f) => !set.has(f)); return L.length ? L : all; }
  const kindsLabel = () => (OPT.kinds.mode === 'all' || !OPT.kinds.subs.length ? 'Everything' : `${OPT.kinds.mode === 'only' ? 'Only' : 'All but'} ${OPT.kinds.subs.length} subject${OPT.kinds.subs.length === 1 ? '' : 's'}`);
  function kindsWin(at) { document.querySelectorAll('.abd-kinds').forEach((x) => x.remove()); const K = OPT.kinds, pop = E('div', { class: 'abd-kinds', role: 'dialog', 'aria-label': 'Kinds for Surprise me' });
    const upd = () => { keepOpt(); document.querySelectorAll('[data-kinds]').forEach((b) => { b.textContent = '🎯 ' + kindsLabel(); }); };
    const mode = E('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;margin-bottom:6px' }, ...[['all', 'Everything', 'Surprise me draws from every shape and picture'], ['only', 'Only the ticked', 'Only the subjects ticked below'], ['except', 'All but the ticked', 'Everything except the subjects ticked below']].map(([v, l, t]) =>
      E('label', { title: t }, E('input', { type: 'radio', name: 'abd-kmode', checked: K.mode === v || null, onchange: () => { K.mode = v; upd(); } }), l)));
    const cols = E('div', { class: 'k-cols' }, ...sections().map((sec) => E('div', { class: 'k-sec' }, E('div', { class: 'k-h', title: `${sec.name}: tick or untick all its subjects` }, E('label', {}, E('input', { type: 'checkbox', checked: Object.keys(sec.subjects).every((sub) => K.subs.includes(sec.id + '|' + sub)) || null, onchange: (e) => { Object.keys(sec.subjects).forEach((sub) => { const k = sec.id + '|' + sub, i = K.subs.indexOf(k); if (e.target.checked && i < 0) K.subs.push(k); if (!e.target.checked && i >= 0) K.subs.splice(i, 1); }); pop.querySelectorAll(`[data-sec="${sec.id}"]`).forEach((c) => { c.checked = e.target.checked; }); if (K.mode === 'all' && K.subs.length) { K.mode = 'only'; mode.querySelectorAll('input')[1].checked = true; } upd(); } }), sec.name)),
      ...Object.keys(sec.subjects).map((sub) => E('label', { 'data-sub': sub, title: `${sub} (${famsOf(sec, sub).length} kinds)`, style: 'padding-left:16px' }, E('input', { type: 'checkbox', 'data-sec': sec.id, checked: K.subs.includes(sec.id + '|' + sub) || null, onchange: (e) => { const k = sec.id + '|' + sub, i = K.subs.indexOf(k); if (e.target.checked && i < 0) K.subs.push(k); if (!e.target.checked && i >= 0) K.subs.splice(i, 1); if (K.mode === 'all' && K.subs.length) { K.mode = 'only'; mode.querySelectorAll('input')[1].checked = true; } upd(); } }), sub)))));
    // search: show only the sections and subjects whose name, or the name of any item inside, has the words; ✓ ticks all shown
    const kq = E('input', { type: 'search', placeholder: 'Search kinds (planet, rose, rocket…)', value: kFind, 'aria-label': 'Search kinds', title: 'Show only the subjects whose name, section or items have these words (pluto finds Dwarf planets)', style: 'flex:1;min-width:140px;font:12px system-ui;padding:3px 6px' }),
      kInfo = E('span', { style: 'color:#667;font-size:11px;white-space:nowrap' }), kHit = (sec, sub, q) => { const ws = q.split(/\s+/).filter(Boolean); if (!ws.length) return true; const hay = (sec.name + ' ' + sub + ' ' + famsOf(sec, sub).map((f) => label(f) + ' ' + f).join(' ')).toLowerCase(); return ws.every((w) => hay.includes(w)); };
    const kFilter = () => { kFind = kq.value; const q = kFind.trim().toLowerCase(); let n = 0; cols.querySelectorAll('.k-sec').forEach((box, i) => { const sec = sections()[i]; let any = false; box.querySelectorAll('label[data-sub]').forEach((lb) => { const on = kHit(sec, lb.dataset.sub, q); lb.style.display = on ? '' : 'none'; if (on) { any = true; n++; } }); box.style.display = any ? '' : 'none'; }); kInfo.textContent = q ? `${n} subject${n === 1 ? '' : 's'}` : ''; };
    kq.addEventListener('input', kFilter); kq.addEventListener('keydown', (e) => { if (e.key === 'Escape' && kq.value) { e.stopPropagation(); kq.value = ''; kFilter(); } });
    const kAll = E('button', { class: 'btn', type: 'button', title: 'Tick every subject shown by the search (and use Only the ticked)', onclick: () => { cols.querySelectorAll('label[data-sub]').forEach((lb) => { if (lb.style.display === 'none') return; const c = lb.querySelector('input'); if (!c.checked) { c.checked = true; c.dispatchEvent(new Event('change')); } }); } }, '✓ Tick shown');
    pop.append(E('div', { style: 'display:flex;gap:8px;align-items:center;margin-bottom:6px' }, E('b', { style: 'flex:1' }, 'Kinds for Surprise me'), E('button', { class: 'btn', type: 'button', title: 'Untick everything (back to Everything)', onclick: () => { K.subs.length = 0; K.mode = 'all'; pop.remove(); upd(); kindsWin(at); } }, 'Clear'), E('button', { class: 'btn', type: 'button', title: 'Close (Esc)', onclick: () => pop.remove() }, 'Close')), E('div', { style: 'display:flex;gap:6px;align-items:center;margin-bottom:6px' }, kq, kInfo, kAll), mode, cols);
    document.body.append(pop); kFilter(); setTimeout(() => kq.focus()); const r = at && at.getBoundingClientRect ? at.getBoundingClientRect() : { left: 40, bottom: 80 }; pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px'; pop.style.top = Math.max(8, Math.min(innerHeight - pop.offsetHeight - 8, r.bottom + 4)) + 'px';
    const off = (e) => { if (!pop.contains(e.target) && !(at && at.contains && at.contains(e.target))) { pop.remove(); removeEventListener('pointerdown', off, true); } }; setTimeout(() => addEventListener('pointerdown', off, true)); pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.remove(); }); }
  const kindsBtn = () => E('button', { class: 'btn', type: 'button', 'data-kinds': 1, title: 'Kinds for Surprise me: everything, only the subjects you tick, or all but those', style: 'font:12px system-ui;padding:2px 8px', onclick: (e) => kindsWin(e.currentTarget) }, '🎯 ' + kindsLabel());
  cmd('gen.surprise', { l: 'Surprise me', i: 'flow', tip: 'Ideas from anything: random shapes and pictures from every section (or the Kinds you chose), each in a random style and look; How many sets the number (24 when it is 1). They go into Kept to look through', run: () => { const L = kindsPool(); if (!L.length) return; return makeMany(L, OPT.n > 1 ? OPT.n : 24, true); } });
  ctl('@gen.kinds', () => kindsBtn()); ctl('@gen.fmts', () => fmtBoxes());
  cmd('gen.surprise1', { l: 'One surprise', i: 'flow', tip: 'One random shape or picture, opened in the Shape maker', run: () => { const ids = Object.keys(FAM()), sh = ids.filter((id) => !FAM()[id].pic), pc = ids.filter((id) => FAM()[id].pic); if (!ids.length) return; if (OPT.n > 1) return makeMany(null, OPT.n); const L = pc.length && Math.random() < 0.5 ? pc : sh; openOn(L[Math.floor(Math.random() * L.length)], { v: { seed: rndSeed(), wild: 30 } }); } });
  cmd('gen.kept', { l: 'All kept…', i: 'pics', tip: 'Everything you generated and kept: open, remove, save as one SVG sheet (names or numbers), send to ClipArtCraft', run: () => keptWin() });
  cmd('gen.strip', { l: 'Border strip', i: 'lines', tip: 'Make a border strip (wave, zigzag, beads, chain, rope…) in the Shape maker', run: () => ABD_geo.open('seg') });
  cmd('gen.corner', { l: 'Corner', i: 'shape', tip: 'Make the corner that matches the strip', run: () => ABD_geo.open('corner') });
  cmd('gen.centre', { l: 'Centre piece', i: 'spots', tip: 'Make a centre piece (star, rosette, rose curve, spirograph, medallion…)', run: () => ABD_geo.open('design') });
  // ---------------------------------------------------------------- the same, as a tab of the Design & save panel
  const pane = document.getElementById('p-gen');
  if (pane) { const H = (s) => E('div', { class: 'abd-gp-h' }, s), B = (id, extra) => { const c = CM[id] || extra; return E('button', { class: 'btn', type: 'button', title: c.tip, onclick: () => c.run() }, c.l); };
    pane.classList.add('abd-genpanel');
    pane.append(E('div', { class: 'abd-gp-row' }, B('gen.maker'), B('gen.surprise'), kindsBtn(), B('gen.kept'), B('gen.originals'), B('gen.maths')),
      H('Pick (tree)'), CT['@gen.pick'](true),
      H('Looks (tick any)'), CT['@gen.look'](), H('Lines over colour (tick any)'), CT['@gen.lines'](), H('Art style and shape'), CT['@gen.finish'](), H('Options'), E('div', { class: 'abd-gp-row', style: 'align-items:flex-start;gap:14px' }, CT['@gen.count']()),
      H('Saving'), E('div', { class: 'abd-gp-row' }, fmtBoxes()),
      H('Kept'), CT['@gen.kept'](),
      H('Border pieces'), E('div', { class: 'abd-gp-row' }, B('gen.strip'), B('gen.corner'), B('gen.centre'))); }

  ABD.addTab('gen', 'Generate', [['Make', ['gen.maker:big', 'gen.surprise:big', '@gen.kinds', 'gen.kept:big', 'gen.originals:big']], ['Border pieces', ['gen.strip', 'gen.corner', 'gen.centre']], ['Looks', ['@gen.look']], ['Art style & shape', ['@gen.finish']],
    ['Options', ['@gen.count', '@gen.line']], ['Overlay effects', ['@gen.overlay']], ['Lines over colour', ['@gen.lines']], ['Sections', ['@gen.pick']], ['Kept', ['@gen.kept']], ['Saving', ['@gen.fmts']], ['Maths', ['gen.maths:big']]], 'home');
})();

/* ABDGCraft suite switcher: the ABDG mark and Borders · Components · Drafting, put into the top bar of whichever
   part is open, so moving between the parts is one click and the parts read as one app.
   Each part keeps working on its own; this only adds the switcher (and the shared colours, abdg-theme.css). */
(function () {
  'use strict';
  const me = document.currentScript && document.currentScript.src;
  const root = me ? me.replace(/shared\/abdg-suite\.js(\?.*)?$/, '') : '../';
  const PARTS = [
    { id: 'abdcraft', l: 'Borders', tip: 'ABDCraft: put segments, corners, centre pieces and decorations together as borders' },
    { id: 'artgen', l: 'Components', tip: 'Art generator: every section as components (decorations, plants, office, geometry & maths…): keep, sheets, packs, clip art' },
    { id: 'compose', l: 'Compose', tip: 'Compose: clip art × geometry in layers: shaped Spirograph on any outline, stamps that follow lines, fractals, booleans, text and special characters; ideas and variations' },
    { id: 'geocraft', l: 'Drafting', tip: 'GeoCraft: compass, protractor, spirograph gears, curves from formulas, brushes and symmetry' },
    { id: 'strips', l: 'Generation', href: 'generate.html', tip: 'Generation: every generator on one page (backgrounds, textures, pots, books, shelves, walls, landscapes, towns, sky) with 🎲 and Create menus; the strip composer is one of them: make new strips (shelves, walls and masonry, sky, mountains and dunes, homes and towns, streets), play with them, keep the ones you like as separators or top and bottom sections' },
    { id: 'books', l: 'Books', href: 'abdcraft/bookskins.html', tip: 'Book skins: photo- and art-realistic book covers, spines and printable wraps from one recipe (math + body, material, art, gilding, colour), any size' },
    { id: 'pots', l: 'Pots', href: 'abdcraft/potskins.html', tip: 'Pot skins: pots, vases, bowls and planters from ten base shapes and layers (material, colour, pattern that wraps round, gilded rim), photo or art look' },
    { id: 'fonts', l: 'Fonts', href: '../fontcraft/index.html', tip: 'FontCraft: create, edit & export infinite-scale TrueType / WOFF2 vector fonts with GeoCraft parametric, wave, symmetry & fractal tools' },
    { id: 'vault', l: 'Font Vault', href: 'abdcraft/fontvault.html', tip: 'Font Vault: home for all fonts (100s to 2M+ via lazy folder indexing) — Little Grey Fox pangrams, waterfall, preflight, ★ favorites, specimen/Etsy sheets & export to all apps' },
    { id: 'wordfx', l: 'CraftFX', href: 'abdcraft/wordfx.html', tip: 'CraftFX: WYSIWYG typography, per-letter styling, image/object FX, 120+ effects, switches, locks, 10–1000 generator, .FNT atlas, Preview & Etsy sheets' },
    { id: 'library', l: 'Library', href: 'abdcraft/artdb.html', tip: 'Art library: everything usable in the apps by kind: decorations (pictures, line art), brushes, stamps (brush shapes), segments and corners; search, stars, tags' },
  ];
  const here = /\/fontcraft\//.test(location.pathname) ? 'fonts' : /\/fontvault\.html$/.test(location.pathname) ? 'vault' : /\/artdb\.html$/.test(location.pathname) ? 'library' : /\/strips\.html$/.test(location.pathname) ? 'strips' : /\/generate\.html$/.test(location.pathname) ? 'generate' : /\/section\.html$/.test(location.pathname) ? 'sec-' + (new URLSearchParams(location.search).get('s') || 'create') : /\/textures\/(index\.html)?$/.test(location.pathname) ? 'textures' : /\/bookskins\.html$/.test(location.pathname) ? 'books' : /\/potskins\.html$/.test(location.pathname) ? 'pots' : /\/(books3d|shelf3d)\.html$/.test(location.pathname) ? '' : /\/wordfx\.html$/.test(location.pathname) ? 'wordfx' : (PARTS.find((p) => !p.href && location.pathname.indexOf('/' + p.id + '/') >= 0) || {}).id;
  // where each part's own top bar is (the switcher goes at its start, after the part's mark if it has one)
  const SPOT = { abdcraft: ['.atb', '.atb .mark'], artgen: ['header', null], geocraft: ['#gc-menubar', null], compose: ['header', null], library: ['header', null], strips: ['header', null], books: ['header', null], pots: ['header', null], fonts: ['#titlebar', null], vault: ['header', null], wordfx: ['header', null], qa: ['header', null] };

  const THEME_KEY = 'abdfg-theme';
  function applySuiteTheme(mode) {
    const m = ['light', 'dark', 'nord', 'warm'].indexOf(mode) >= 0 ? mode : 'light';
    document.documentElement.dataset.abdfgTheme = m;
    // Sync FontCraft's native data-theme attribute too so Fonts matches every other page
    document.documentElement.dataset.theme = m === 'warm' ? 'solarized' : m;
    try { localStorage.setItem(THEME_KEY, m); } catch (_) {}
    document.querySelectorAll('.abdg-theme-pick').forEach((el) => { if (el.value !== m) el.value = m; });
  }
  const initTheme = (() => { try { return localStorage.getItem(THEME_KEY) || 'light'; } catch (_) { return 'light'; } })();
  applySuiteTheme(initTheme);

  // ONE MENU FOR THE WHOLE SUITE: five sections by what you want to do. Click a section for its page (everything in it, with tools);
  // ▾ (or hover) drops its list to go straight to one part. Parts are grouped by what their engine does (Create: make parts / put them together).
  // Items: { p: part id } (from PARTS, skipped when a copy of this file has no such part) or { href, l, tip }; ic = icon, l = what it does, e = the engine.
  const SEC = (s) => 'section.html?s=' + s;
  const SECTIONS = [
    { id: 'generate', l: 'Generate', ic: '⚙', href: 'generate.html', tip: 'Generate: the machine makes it from a seed; 🎲 for more. Quick generator = everything on one page; each generator has its own page, then its engine', groups: [
      ['Quick generator', [{ href: 'generate.html', direct: 1, ic: '⚡', l: 'Quick generator (everything)', e: 'every generator on one page', tip: 'A few of every generator on one page, 🎲 for more of each' }]],
      ['Backgrounds and materials', [{ g: 'tex', href: 'textures/index.html', ic: '🧱', l: 'Textures', e: 'Textures (four layers)', tip: 'Ground · Form · Ink · Light textures, seamless tiles' }, { g: 'bg', href: 'textures/index.html', ic: '🌅', l: 'Backgrounds', e: 'shaders', tip: 'Whole backgrounds: gradients, smoke, waves, grain, cells, swirls' }, { href: 'backgrounds.html', ic: '🌅', l: 'Background maker (any page or screen size)', e: 'Background maker', tip: 'Backgrounds made at the exact size: any PressCraft page (named or custom, in/mm/cm/pt × DPI) or any screen up to 4K and beyond; shader looks and patterns; PNG, JPG, SVG, 📤 Send to PressCraft' }]],
      ['Things', [{ g: 'pots', p: 'pots', ic: '🏺', l: 'Pots, cups and vases', e: 'Pot skins', tip: '40 shapes, handles, lids, spouts, materials' }, { g: 'plantpots', p: 'pots', ic: '🪴', l: 'Plant pots', e: 'Pot skins', tip: 'Open pots with a plant' }, { g: 'books', p: 'books', ic: '📚', l: 'Books', e: 'Book skins', tip: 'Covers, spines and printable wraps' }, { href: 'abdcraft/books3d.html', ic: '📘', l: 'Books in 3D', e: 'Books in 3D', tip: 'Book skins as real 3D books (boards, spine, page block, the cover wrapped on); .glb for Blender, viewers and printing' }, { href: 'abdcraft/shelf3d.html', ic: '🪵', l: '3D shelf (books and pots)', e: '3D shelf', tip: 'A wooden shelf filled with generated books and pots at their real sizes, in 3D; the whole scene as one .glb' }]],
      ['Strips and scenes', [{ g: 'shelf', href: 'abdcraft/strips.html', ic: '📖', l: 'Shelves of books and things', e: 'Strip composer' }, { g: 'collect', href: 'abdcraft/strips.html', ic: '🖼', l: 'Collector shelves', e: 'Strip composer' }, { g: 'masonry', href: 'abdcraft/strips.html', ic: '🧱', l: 'Walls and masonry', e: 'Strip composer' },
        { g: 'land', href: 'abdcraft/strips.html', ic: '⛰', l: 'Landscapes', e: 'Strip composer' }, { g: 'town', href: 'abdcraft/strips.html', ic: '🏘', l: 'Homes and towns', e: 'Strip composer' }, { g: 'sky', href: 'abdcraft/strips.html', ic: '☁', l: 'Sky, mountains and dunes', e: 'Strip composer' }, { g: 'street', href: 'abdcraft/strips.html', ic: '🛣', l: 'Streets and walls', e: 'Strip composer' }]],
      ['Engines (every setting)', [{ p: 'pots', direct: 1, ic: '🏺', l: 'Pot skins engine', e: 'Pot skins', tip: 'Every setting: shape, handle, lid, spout, material, pattern, look' }, { p: 'books', direct: 1, ic: '📚', l: 'Book skins engine', e: 'Book skins', tip: 'Covers, spines and printable wraps, every setting' }, { href: 'abdcraft/strips.html', direct: 1, ic: '➖', l: 'Strip composer engine', e: 'Strip composer', tip: 'Every strip engine with its settings; keep strips as separators or border sides' }, { href: 'textures/index.html', direct: 1, ic: '🧱', l: 'Textures engine', e: 'Textures', tip: 'Build four-layer textures and backgrounds, every setting' }]]] },
    { id: 'create', l: 'Create', ic: '✎', href: SEC('create'), tip: 'Create: you build it, the system helps. Make parts with an engine, or put parts together', groups: [
      ['Make parts', [{ p: 'compose', ic: '🧬', l: 'Layered parts', e: 'Compose', tip: 'Clip art × geometry in layers: shaped Spirograph, stamps along lines, fractals, booleans, text' }, { p: 'geocraft', ic: '📐', l: 'Drawn and measured parts', e: 'Drafting (GeoCraft)', tip: 'Compass, protractor, spirograph gears, curves from formulas, brushes, symmetry' },
        { p: 'artgen', ic: '🧩', l: 'Ready-made parts', e: 'Components', tip: 'Every section as parts: decorations, plants, office, geometry & maths; keep, sheets, packs' }, { href: 'textures/index.html', ic: '🧱', l: 'Materials and textures', e: 'Textures', tip: 'Build four-layer textures from layers, shaders and your own pictures; seamless tiles, 3D wrap, material maps' },
      ]],
      ['Fonts', [{ p: 'fonts', ic: '🔤', l: 'Make and edit fonts', e: 'FontCraft' }, { p: 'vault', ic: '🗄', l: 'Every font (find, preview, specimen sheets)', e: 'Font Vault' }]],
      ['Font FX / CraftFX', [{ p: 'wordfx', ic: '✨', l: 'Text effects and lettering', e: 'CraftFX' }]],
      ['Put parts together', [{ p: 'abdcraft', ic: '🖼', l: 'Borders and frames', e: 'Borders (ABDCraft)', tip: 'A composition: segments, corners, centre pieces and decorations on a page' }]]] },
    { id: 'edit', l: 'Edit', ic: '🖌', href: SEC('edit'), tip: 'Edit: change something that already exists, in the one editor (layers, drafting tools, brushes)', groups: [
      ['Edit directly', [{ href: SEC('edit') + '#open', ic: '📂', l: 'Open a picture or SVG to edit', e: 'the one editor', tip: 'Open any SVG or picture from your computer in the full editor; save it back out' }, { href: 'abdcraft/artdb.html', ic: '📦', l: 'Edit something in the Library', e: 'Library › ✎ Edit', tip: 'Pick any piece, then ✎ Edit: full editor, or try a brush on it' }, { p: 'geocraft', ic: '📐', l: 'Full editor on its own', e: 'GeoCraft', tip: 'Every tool: layers, compass, protractor, brushes, symmetry' }]],
      ['Change a recipe', [{ href: 'textures/index.html', ic: '🧱', l: 'A texture’s layers', e: 'Textures' }, { p: 'compose', ic: '🧬', l: 'A composed piece’s layers', e: 'Compose' }, { p: 'abdcraft', ic: '🖼', l: 'A border', e: 'Borders' }, { p: 'pots', ic: '🏺', l: 'A pot’s settings', e: 'Pot skins' }, { p: 'books', ic: '📚', l: 'A book’s settings', e: 'Book skins' }]],
      ['Edit text and fonts', [{ p: 'wordfx', ic: '✨', l: 'Text, per letter, with effects', e: 'CraftFX' }, { p: 'fonts', ic: '🔤', l: 'A font’s letters', e: 'FontCraft' }]]] },
    { id: 'view', l: 'View', ic: '👁', href: SEC('view'), tip: 'View: find it and look closely: the Library, zoom, tiles, the original beside what was made', groups: [
      ['Find', [{ p: 'library', ic: '📦', l: 'Everything we have', e: 'Library', tip: 'Every kind: pictures, brushes, stamps, segments, corners, artwork, textures; 🔍 View big and 👁 View original on each' }, { p: 'vault', ic: '🗄', l: 'Every font', e: 'Font Vault' }]],
      ['In the Library', [{ href: 'abdcraft/artdb.html#group=Famous%20paintings', ic: '🖼', l: 'Famous paintings', e: 'Library › Artwork' }, { href: 'abdcraft/artdb.html#group=Travel%20set', ic: '✈', l: 'Travel set', e: 'Library › Artwork' }, { href: 'abdcraft/artdb.html#group=Backgrounds', ic: '🌅', l: 'Backgrounds (papers, patterns)', e: 'Library › Artwork' },
        { href: 'abdcraft/artdb.html#kind=texture', ic: '🧱', l: 'Textures', e: 'Library › Textures' }, { href: 'abdcraft/artdb.html#kind=brush', ic: '🖌', l: 'Brushes', e: 'Library › Brushes' }, { href: 'abdcraft/artdb.html#kind=stamp', ic: '⬢', l: 'Stamps (brush shapes)', e: 'Library › Stamps' },
        { href: 'abdcraft/artdb.html#kind=segment', ic: '═', l: 'Segments, shelves, walls, scenes', e: 'Library › Segments' }, { href: 'abdcraft/artdb.html#kind=corner', ic: '⌜', l: 'Corners', e: 'Library › Corners' }, { href: 'abdcraft/artdb.html#kind=mine', ic: '👤', l: 'Mine (what you brought in)', e: 'Library › Mine' }]],
      ['Look closely', [{ href: 'viewer.html', ic: '🔍', l: 'Viewer', e: 'Viewer', tip: 'Open many SVGs and pictures (drop, pick or paste): zoom to 3200 %, tiles, checks/white/black, compare two side by side, details, save SVG/PNG/JPG, edit' }, { href: 'originals.html', ic: '👁', l: 'Originals and what was made', e: 'Originals', tip: 'The original beside what was made from it: famous paintings (full-colour original ↔ our traced version) or any two files of your own; side by side, wipe, or one at a time, with the same zoom on both' }, { href: 'generate.html', ic: '⚙', l: 'Look at many new ones', e: 'Generation page' }]],
      ['Test and check pages', [{ href: 'qa/tools.html', ic: '🧪', l: 'Every tool on every object', e: 'test page' }, { href: 'qa/borders.html', ic: '🧪', l: 'Every object as strip, corner and centre', e: 'border check' }, { href: 'qa/strokes.html', ic: '✒', l: 'Stroke lab', e: 'brush strokes' },
        { href: 'qa/brush-tests.html', ic: '🖌', l: 'Brush tests (lines, sizes, shapes)', e: 'test page' }, { href: 'qa/stroke-sizes.html', ic: '🖌', l: 'Strokes over a picture (sizes, tones)', e: 'test page' }, { href: 'qa/effects-demo.html', ic: '✨', l: 'Effects showcase', e: 'size, light, growth, tiles' },
        { href: 'qa/area-demo.html', ic: '◩', l: 'Areas: keep or cut art to a shape', e: 'test page' }, { href: 'qa/compose.html', ic: '🧬', l: 'Compose check (every layer kind)', e: 'test page' }, { href: 'qa/shaders-check.html', ic: '🌅', l: 'Every shader', e: 'test page' }, { href: 'qa/review.html', ic: '🔎', l: 'Art review', e: 'picture masters' }]]] },
    { id: 'use', l: 'Use', ic: '📦', href: SEC('use'), tip: 'Use: get it out: save as SVG/PNG/JPG, sheets and packs, brushes in other apps’ formats, ClipArtCraft', groups: [
      ['Save and convert', [{ href: SEC('use') + '#convert', ic: '🔁', l: 'Picture to PNG / JPG / SVG', e: 'converter', tip: 'Open an SVG or picture, save it as PNG, JPG or SVG at any size' }, { href: SEC('use') + '#brushes', ic: '🖌', l: 'Brushes to another app', e: 'brush formats', tip: 'Open Procreate, Photoshop, GIMP, Krita, MyPaint, Clip Studio brushes; save as any of them' }]],
      ['Sheets, packs and sharing', [{ p: 'artgen', ic: '🧩', l: 'Sheets and packs', e: 'Components', tip: 'Kept pieces as sheets and packs' }, { p: 'library', ic: '📤', l: 'To / from ClipArtCraft, sheets', e: 'Library' }]]] },
  ];
  // the main tools, one click each, always in the bar (the sections above hold everything; these are the ones used most)
  const QUICK = [{ p: 'library', s: 'view', l: 'Library', ic: '📦' }, { p: 'abdcraft', s: 'create', l: 'Borders', ic: '🖼' }, { p: 'compose', s: 'create', l: 'Compose', ic: '🧬' }, { p: 'geocraft', s: 'edit', l: 'Editor', ic: '📐', t: 'The full editor (GeoCraft): every drawing and drafting tool' },
    { href: 'textures/index.html', here: 'textures', s: 'create', l: 'Textures', ic: '🧱', e: 'Textures' }, { p: 'fonts', s: 'create', l: 'Fonts', ic: '🔤' }, { p: 'vault', s: 'view', l: 'Font Vault', ic: '🗄' }, { p: 'wordfx', s: 'create', l: 'CraftFX', ic: '✨' }];
  const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  SECTIONS.forEach((S) => S.groups.forEach(([g, L]) => L.forEach((it) => { it._sec = S.id; it._grp = g; it._key = it.g || slug(it.l); })));
  const groupHref = (sid, g) => sid === 'generate' ? 'generate.html?grp=' + slug(g) : 'section.html?s=' + sid + '&grp=' + slug(g);
  const secOf = (h) => { if (!h) return null; if (h === 'generate') return 'generate'; if (/^sec-/.test(h)) return h.slice(4); const order = ['generate', 'create', 'view', 'edit', 'use'];
    for (const id of order) { const S = SECTIONS.find((x) => x.id === id); if (S.groups.some((g) => g[1].some((it) => it.p === h || (h === 'strips' && it.href === 'abdcraft/strips.html') || (h === 'textures' && it.href === 'textures/index.html')))) return id; } return null; };
  const pathOf = (h) => { try { return new URL(root + h, location.href).pathname.replace(/\/index\.html$/, '/'); } catch (e) { return ''; } };
  const PATH = location.pathname.replace(/\/index\.html$/, '/'), listed = !here && SECTIONS.some((S) => S.groups.some(([, L]) => L.some((it) => it.href && !it.p && pathOf(it.href) === PATH)));
  const hereSec = secOf(here) || (listed ? ['view', 'create', 'edit', 'use', 'generate'].find((id) => SECTIONS.find((x) => x.id === id).groups.some(([, L]) => L.some((it) => it.href && !it.p && pathOf(it.href) === PATH))) : null);
  const itemOf = (it) => { const P = it.p ? PARTS.find((x) => x.id === it.p) : null; if (it.p && !P) return null; const href = it.href || (P.href || P.id + '/index.html');
    const start = it.g && !it.direct ? 'generate.html?g=' + it.g : href;
    return { href, start, key: it._key, sec: it._sec, grp: it._grp, g: it.g, l: it.l || P.l, e: it.e || (P && P.l), tip: it.tip || (P && P.tip) || '', ic: it.ic || '•', on: !!(it.p && it.p === here) }; };
  // Crisp monochrome 16×16 line-art SVG icon set shared across every ABDFGCraft page
  const SVG_PATH = {
    '⚙': '<circle cx="8" cy="8" r="2.3"/><path d="M8 1.8v1.7M8 12.5v1.7M1.8 8h1.7M12.5 8h1.7M3.6 3.6l1.2 1.2M11.2 11.2l1.2 1.2M12.4 3.6l-1.2 1.2M4.8 11.2l-1.2 1.2"/>',
    '⚡': '<path d="M9.2 1.8L3.6 9h4.1l-.9 5.2L12.4 7H8.3l.9-5.2z"/>',
    '🧱': '<rect x="2" y="2.5" width="12" height="11" rx="1.2"/><path d="M2 6.2h12M2 9.8h12M8 2.5v3.7M5.5 6.2v3.6M10.5 6.2v3.6M8 9.8v3.7"/>',
    '🌅': '<path d="M2 11.5h12M3.5 13.8h9M8 4v2M4.2 5.8l1.2 1.2M11.8 5.8l-1.2 1.2"/><path d="M4.5 11.5a3.5 3.5 0 0 1 7 0"/>',
    '🏺': '<path d="M5.5 2.5h5M6.3 2.5v2.2c-1.8.8-2.8 2.6-2.8 4.8 0 2.5 1.4 4 4.5 4s4.5-1.5 4.5-4c0-2.2-1-4-2.8-4.8V2.5"/>',
    '🪴': '<path d="M4.5 9.2h7l-.9 4.5H5.4l-.9-4.5zM8 9.2V4.5M8 6.8C6 6.8 4.8 5.5 4.8 3.8c1.7 0 3.2 1 3.2 3zM8 5.8c2 0 3.2-1.3 3.2-3-1.7 0-3.2 1-3.2 3z"/>',
    '📚': '<path d="M3 2.8h3.5v10.4H3zM6.5 2.8H10v10.4H6.5zM10.2 3.2l2.8-.6 1.5 10-2.8.6z"/>',
    '📖': '<path d="M2 3.2h4.8c1 0 1.2.6 1.2 1.3v8.8c0-.7-.5-1.3-1.4-1.3H2V3.2zM14 3.2H9.2c-1 0-1.2.6-1.2 1.3v8.8c0-.7.5-1.3 1.4-1.3H14V3.2z"/>',
    '🖼': '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><circle cx="5.7" cy="6" r="1.1"/><path d="M2.5 11.8l3.2-3.2 2.4 2.2 2.1-2.1 3.3 3.1"/>',
    '⛰': '<path d="M1.8 13L6.2 4.8 9.4 10l1.8-2.6L14.2 13H1.8z"/>',
    '🏘': '<path d="M2.2 8.2L6.2 4.5l4 3.7M3.4 7.2V13h5.6V7.2M9.5 9.2l2.2-2 2.1 2V13H9.5"/>',
    '☁': '<path d="M4.6 12.2h7.2a2.6 2.6 0 0 0 .4-5.1A3.7 3.7 0 0 0 5 6.3a2.9 2.9 0 0 0-.4 5.9z"/>',
    '🛣': '<path d="M4.5 2.5L2.2 13.5M11.5 2.5l2.3 11M8 3.2v2.2M8 7.2v2.2M8 11.2v2.2"/>',
    '➖': '<path d="M2 5h12M2 8h12M2 11h12"/>',
    '✎': '<path d="M10.8 2.6l2.6 2.6-7.6 7.6H3.2v-2.6l7.6-7.6z"/>',
    '🧬': '<path d="M4.5 2.2c0 3.2 7 3.2 7 5.8s-7 2.6-7 5.8M11.5 2.2c0 3.2-7 3.2-7 5.8s7 2.6 7 5.8M5.4 5h5.2M5.4 11h5.2"/>',
    '📐': '<path d="M2.5 13.5V2.8l10.7 10.7H2.5zM5.2 10.8h2.6L5.2 8.2v2.6z"/>',
    '🧩': '<path d="M3 4.5h3.2a1.3 1.3 0 1 1 2.6 0H12v3.2a1.3 1.3 0 1 1 0 2.6V13H3V4.5z"/>',
    '🔤': '<path d="M3 13L7 3h2l4 10M4.6 9.5h6.8"/>',
    '🗄': '<rect x="2.5" y="2.2" width="11" height="11.6" rx="1.4"/><path d="M2.5 8h11M6.3 5h3.4M6.3 10.8h3.4"/>',
    '✨': '<path d="M8 2l1.4 3.8L13.2 7.2 9.4 8.6 8 12.4 6.6 8.6 2.8 7.2l3.8-1.4L8 2zM12.5 11.2l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5z"/>',
    '🖌': '<path d="M12.8 2.4l.8.8-5.8 6.4-2.2-2.2 7.2-5zM5.6 7.4c-1.8.4-2.8 1.6-2.8 3.2 0 1.2-.5 1.9-1.2 2.4 1.6.4 3.6.2 4.8-1 .8-.8 1-1.9.8-3"/>',
    '📂': '<path d="M2 4.2h4.2l1.3 1.5H14v7.5H2V4.2z"/>',
    '📦': '<path d="M2.5 5.2L8 2.2l5.5 3v5.6L8 13.8l-5.5-3V5.2zM2.5 5.2L8 8.2l5.5-3M8 8.2v5.6"/>',
    '👁': '<path d="M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4z"/><circle cx="8" cy="8" r="1.9"/>',
    '✈': '<path d="M13.5 2.5L2.5 7l4.3 1.6L8.4 13l1.7-3.4 3.4-7.1z"/>',
    '⬢': '<path d="M8 2.2l4.8 2.8v6L8 13.8 3.2 11V5L8 2.2z"/>',
    '═': '<path d="M2 5.5h12M2 10.5h12"/>',
    '⌜': '<path d="M3.5 13V3.5H13M6.8 13V6.8H13"/>',
    '👤': '<circle cx="8" cy="5.2" r="2.5"/><path d="M3.2 13.5a4.8 4.8 0 0 1 9.6 0"/>',
    '🔍': '<circle cx="7" cy="7" r="4.3"/><path d="M10.3 10.3l3.3 3.3"/>',
    '🔎': '<circle cx="7" cy="7" r="4.3"/><path d="M10.3 10.3l3.3 3.3"/>',
    '🧪': '<path d="M6 2.5h4M6.8 2.5v4.3l-3 5.2a1.2 1.2 0 0 0 1 1.8h6.4a1.2 1.2 0 0 0 1-1.8l-3-5.2V2.5M5.2 9.8h5.6"/>',
    '✒': '<path d="M11.5 2.5l2 2-5.5 6.8-3.8 1.2 1.2-3.8 6.1-6.2zM4.2 12.5l3.2-3.2"/>',
    '◩': '<rect x="2.5" y="2.5" width="11" height="11" rx="1.4"/><path d="M2.5 2.5l11 11"/>',
    '🔁': '<path d="M11.8 4.5H5.2a2.5 2.5 0 0 0-2.5 2.5v1M10 2.7l2 1.8-2 1.8M4.2 11.5h6.6a2.5 2.5 0 0 0 2.5-2.5V8M6 13.3l-2-1.8 2-1.8"/>',
    '📤': '<path d="M8 10V2.8M5.2 5.4L8 2.6l2.8 2.8M2.8 9.8v3.2h10.4V9.8"/>',
    '◀': '<path d="M10.5 3.5L5.5 8l5 4.5"/>',
    '↗': '<path d="M5 11L11 5M6.2 5H11v4.8"/>',
    '▾': '<path d="M4.5 6.2L8 9.8l3.5-3.6"/>',
    '▸': '<path d="M6.2 4.5L9.8 8l-3.6 3.5"/>',
    'pal': '<circle cx="8" cy="8" r="6"/><circle cx="6" cy="6.2" r="1" fill="currentColor" stroke="none"/><circle cx="9.8" cy="5.8" r="1" fill="currentColor" stroke="none"/><circle cx="10.8" cy="9.2" r="1" fill="currentColor" stroke="none"/><circle cx="6.2" cy="10" r="1" fill="currentColor" stroke="none"/>',
    'hub': '<circle cx="8" cy="8" r="2.2"/><circle cx="3" cy="4" r="1.4"/><circle cx="13" cy="4" r="1.4"/><circle cx="8" cy="13.5" r="1.4"/><path d="M4.2 5l2.2 1.7M11.8 5L9.6 6.7M8 10.2v1.9"/>'
  };
  const iconHtml = (ic, cls) => {
    const p = SVG_PATH[ic];
    if (!p) return `<span class="abdg-ico-txt">${ic || '•'}</span>`;
    return `<svg class="abdg-ico${cls ? ' ' + cls : ''}" viewBox="0 0 16 16" aria-hidden="true">${p}</svg>`;
  };

  // Universal Craft Suite Plugin Loader (shared across all 15 ABDGCraft pages -> PressCraft / ImageCraft / WordCraft)
  const _plugCache = {};
  const loadPlug = (src) => _plugCache[src] || (_plugCache[src] = new Promise((res) => {
    const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = res; document.head.appendChild(sc);
  }));
  async function loadPlugins() {
    const base = root + '../pluginscraft/include/';
    await Promise.all([
      window.CraftBus ? Promise.resolve() : loadPlug(base + 'craft-suite-bus.js?v=3'),
      window.CraftPalette10 ? Promise.resolve() : loadPlug(base + 'craft-palette10.js?v=3'),
      window.CraftFontPicker ? Promise.resolve() : loadPlug(base + 'craft-font-picker.js?v=3'),
      window.CraftDesignKit ? Promise.resolve() : loadPlug(base + 'craft-design-kit.js?v=7'),
    ]);
  }
  const hubCount = () => { try { const a = JSON.parse(localStorage.getItem('craft-suite-bus-v1') || '[]'); return Array.isArray(a) ? a.length : 0; } catch (_) { return 0; } };
  async function openPalettes() { await loadPlugins(); if (window.CraftPalette10) window.CraftPalette10.open({}); }
  async function openHub() { await loadPlugins(); if (window.CraftBus) window.CraftBus.openHub({ filter: 'all', showPlacement: false }); }
  async function sendToHub(item) { await loadPlugins(); if (window.CraftBus && window.CraftBus.send) return window.CraftBus.send(item); return false; }

  const MCSS = `.abdg-ico{width:14px;height:14px;flex:none;display:inline-block;vertical-align:-2px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.abdg-sec{position:relative;display:inline-flex;align-items:center;height:26px;box-sizing:border-box}
.abdg-sec>a.abdg-part,.abdg-suite .abdg-quick,.abdg-back{display:inline-flex !important;align-items:center !important;gap:5px;height:26px !important;box-sizing:border-box !important;line-height:1 !important}
.abdg-sec>a.abdg-part{padding:0 5px 0 7px !important;border-radius:6px 0 0 6px !important}
.abdg-sec>button.abdg-dd{all:unset;cursor:pointer;display:inline-flex !important;align-items:center !important;justify-content:center !important;height:26px !important;box-sizing:border-box !important;color:rgba(255,255,255,.78) !important;background:transparent !important;border:1px solid transparent !important;border-left:0 !important;padding:0 5px 0 2px !important;border-radius:0 6px 6px 0 !important;margin:0 !important;transition:background .12s,color .12s}
.abdg-sec>button.abdg-dd .abdg-ico{width:12px;height:12px}
.abdg-sec>button.abdg-dd:hover{background:rgba(255,255,255,.12) !important;color:#fff !important}
.abdg-sec.on>button.abdg-dd{color:#111827 !important;background:#facc15 !important;border-color:#eab308 !important}
.abdg-sec.on>a.abdg-part{border-radius:6px 0 0 6px !important}
.abdg-sec small.abdg-here{font-weight:600;opacity:.78;margin-left:3px;font-size:10.5px}
.abdg-dmenu{position:fixed;z-index:10050;min-width:304px;max-height:80vh;overflow:auto;background:var(--abdg-panel,#fff);color:var(--abdg-ink,#1d2330);border:1px solid var(--abdg-panel-line,#cfd6e2);border-top:3px solid var(--sc,#2453c7);border-radius:10px;box-shadow:0 14px 36px rgba(15,23,42,.24);padding:6px;font:13px/1.35 system-ui,"Segoe UI",sans-serif;display:none}
.abdg-dmenu.open{display:block}
.abdg-dmenu .gh{font:700 10px/1 system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--sc,#2453c7);padding:9px 9px 4px;opacity:.92}
.abdg-dmenu a{display:flex;gap:9px;align-items:flex-start;padding:6px 9px;border-radius:7px;color:var(--abdg-ink,#1d2330);text-decoration:none;transition:background .1s}
.abdg-dmenu a:hover{background:var(--abdg-hover,#eef3fb)}
.abdg-dmenu a.on{background:rgba(250,204,21,.22)}
.abdg-dmenu a i{font-style:normal;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--abdg-muted,#5b6478);margin-top:1px}
.abdg-dmenu a:hover i{color:var(--sc,#2453c7)}
.abdg-dmenu a span{display:flex;flex-direction:column}
.abdg-dmenu a small{color:var(--abdg-muted,#6b7280);font-size:11px}
.abdg-dmenu a.abdg-eng-go{padding:6px 8px;color:var(--abdg-muted,#6b7280);align-items:center}
.abdg-dmenu a.abdg-eng-go:hover{color:var(--sc,#2453c7)}
.abdg-dmenu .all{border-top:1px solid var(--abdg-panel-line,#e5e7eb);margin-top:5px;padding-top:7px;font-weight:600}
.abdg-sec>a.abdg-part{box-shadow:inset 0 -2px 0 var(--sc)}
.abdg-sec[data-sec=generate]{--sc:hsl(24 82% 54%)}.abdg-sec[data-sec=create]{--sc:hsl(152 72% 44%)}.abdg-sec[data-sec=edit]{--sc:hsl(335 78% 58%)}.abdg-sec[data-sec=view]{--sc:hsl(215 82% 58%)}.abdg-sec[data-sec=use]{--sc:hsl(265 78% 64%)}
.abdg-suite.c1 .ql,.abdg-suite.c2 .ql,.abdg-suite.c2 .sl,.abdg-suite.c2 .abdg-here{display:none}.abdg-suite.c3 .abdg-find input{width:76px}.abdg-suite.c4 .abdg-quick{display:none}.abdg-suite.c3 .abdg-theme-pick{width:54px}
.abdg-suite .abdg-quick{font-weight:600;padding:0 7px !important;background:rgba(255,255,255,.07) !important;border:1px solid rgba(255,255,255,.1) !important;box-shadow:inset 0 -2px 0 var(--sc)}
.abdg-suite .abdg-quick:hover{background:rgba(255,255,255,.15) !important;border-color:rgba(255,255,255,.22) !important}
.abdg-suite .abdg-quick.on{background:#facc15 !important;color:#111827 !important;border-color:#eab308 !important}
.abdg-suite .abdg-quick .abdg-ico{width:13px;height:13px;opacity:.92}
.abdg-find{position:relative;display:inline-flex;align-items:center;height:26px;margin-left:4px}
.abdg-find .abdg-f-ico{position:absolute;left:8px;width:12px;height:12px;color:rgba(255,255,255,.68);pointer-events:none}
.abdg-find input{height:26px !important;box-sizing:border-box !important;font:600 11.5px/1 system-ui !important;width:102px;padding:0 8px 0 24px !important;border-radius:999px !important;border:1px solid rgba(255,255,255,.24) !important;background:rgba(255,255,255,.1) !important;color:#fff !important;outline:none;margin:0 !important;transition:width .16s,background .15s,border-color .15s}
.abdg-find input::placeholder{color:rgba(255,255,255,.68)}
.abdg-find input:focus{width:206px;background:#fff !important;color:#111827 !important;border-color:#93c5fd !important}
.abdg-find:focus-within .abdg-f-ico{color:#475569}`;
  // ◀ BACK on every engine page: to the page you came from (that generator's or tool's own page), else this engine's own start page;
  // plus ⚡ Quick generator in Generate, or the section's page elsewhere. Hub and start pages have their own way back, so nothing is added there.
  function backs() { if ((!here && !listed) || /^(generate|sec-)/.test(here || '')) return '';
    const path = location.pathname.replace(/\/index\.html$/, '/'), mine = [];
    SECTIONS.forEach((S) => S.groups.forEach(([g, L]) => L.forEach((it) => { const x = itemOf(it); if (!x || it.direct || /^(section|generate)\.html/.test(x.href)) return; const u = new URL(root + x.href, location.href).pathname.replace(/\/index\.html$/, '/'); if (u === path) mine.push(Object.assign({ gname: g, S }, x)); })));
    let ref = null; try { const r = document.referrer && new URL(document.referrer); if (r && r.origin === location.origin && /\/generate\.html$/.test(r.pathname) && /[?&]g=/.test(r.search)) ref = r; } catch (e) { /* */ }
    const fromRef = ref && mine.find((x) => x.start !== x.href && new URL(root + x.start, location.href).search === ref.search), pick = fromRef || mine.find((x) => x.sec === hereSec) || mine[0];
    const BCSS = '.abdg-back{height:26px !important;box-sizing:border-box !important;font:700 11.5px/1 system-ui !important;color:#f8fafc !important;background:rgba(255,255,255,.12) !important;border:1px solid rgba(255,255,255,.18) !important;border-radius:6px !important;padding:0 8px !important;text-decoration:none;margin:0 3px 0 0 !important;white-space:nowrap;transition:background .12s}.abdg-back:hover{background:#facc15 !important;color:#111827 !important;border-color:#eab308 !important}.abdg-suite.c2 .abdg-back .bl{display:none}';
    if (!document.getElementById('abdg-back-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-back-css', textContent: BCSS }));
    let h = '';
    if (pick && pick.start !== pick.href) h += `<a class="abdg-back" href="${ref && fromRef ? ref.href : root + pick.start}" title="Back to ${pick.l.replace(/"/g, '&quot;')}: its own page (${pick.S.l} › ${pick.gname})">${iconHtml('◀')}<span class="bl">${pick.l}</span></a>`;
    else if (pick) h += `<a class="abdg-back" href="${root}${groupHref(pick.S.id, pick.gname)}" title="Back to ${pick.gname.replace(/"/g, '&quot;')}: everything in that group (${pick.S.l})">${iconHtml('◀')}<span class="bl">${pick.gname}</span></a>`;
    const sec = (pick && pick.S) || SECTIONS.find((x) => x.id === hereSec);
    if (sec) h += sec.id === 'generate' ? `<a class="abdg-back" href="${root}generate.html" title="Back to the Quick generator: every generator on one page">${iconHtml('⚡')}<span class="bl">Quick generator</span></a>` : `<a class="abdg-back" href="${root}${sec.href}" title="Back to ${sec.l}: everything in it">${iconHtml(sec.ic)}<span class="bl">${sec.l} page</span></a>`;
    return h; }
  function build() {
    if (!document.getElementById('abdg-menu-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-menu-css', textContent: MCSS }));
    const s = document.createElement('span');
    s.className = 'abdg-suite';
    const cur = here && PARTS.find((x) => x.id === here);
    s.innerHTML = `<a class="abdg-mark" href="${root}index.html" title="ABDFGCraft (Art Border Design + Font + Geo): the start page">ABDFG</a>` + backs()
      + SECTIONS.map((S) => `<span class="abdg-sec${S.id === hereSec ? ' on' : ''}" data-sec="${S.id}"><a class="abdg-part${S.id === hereSec ? ' on' : ''}" href="${root}${S.href}" title="${S.tip} (click for the ${S.l} page; ▾ for the list)"${S.id === hereSec ? ' aria-current="page"' : ''}>${iconHtml(S.ic)}<span class="sl">${S.l}</span>${S.id === hereSec && cur ? `<small class="abdg-here" title="The part you are in">› ${cur.l}</small>` : ''}</a><button class="abdg-dd" type="button" aria-label="${S.l}: list" title="${S.l}: the list of everything in it">${iconHtml('▾')}</button></span>`).join('')
      + '<span class="abdg-sep"></span>' + QUICK.map((q) => { const x = itemOf(q); if (!x) return ''; const on = (q.p && q.p === here) || (q.here && q.here === here); return `<a class="abdg-part abdg-quick${on ? ' on' : ''}" style="--sc:hsl(${COL[q.s]} 78% 52%)" href="${root}${x.href}" title="${(q.l + ': ' + (q.t || x.tip || x.e)).replace(/"/g, '&quot;')} · one click">${iconHtml(x.ic)}<span class="ql">${q.l}</span></a>`; }).join('')
      + `<span class="abdg-find">${iconHtml('🔍', 'abdg-f-ico')}<input type="search" placeholder="Find…" aria-label="Find any page or tool" title="Find any page or tool: type a word (fonts, pots, brushes, textures, paintings, convert…) and press Enter for the first one"></span>`
      + `<button type="button" class="abdg-part abdg-quick abdg-plug-pal" style="--sc:#14b8a6;cursor:pointer" title="Open Unified 10-Color Semantic Palette & Dual-Font Studio (synced across all Craft apps)">${iconHtml('pal')}<span class="ql">Palettes</span></button>`
      + `<button type="button" class="abdg-part abdg-quick abdg-plug-hub" style="--sc:#6366f1;cursor:pointer" title="Open Craft Suite Shared Asset Hub (send/receive artwork between ABDGCraft, PressCraft & ImageCraft)">${iconHtml('hub')}<span class="ql">Hub</span><small class="abdg-hcnt" style="margin-left:2px;padding:1px 5px;border-radius:99px;background:rgba(99,102,241,.35);font-size:9.5px">${hubCount()}</small></button>`
      + `<select class="abdg-theme-pick" aria-label="ABDFGCraft theme" title="Switch Light / Dark / Nord / Warm theme across every ABDFGCraft page"><option value="light">Light</option><option value="dark">Dark</option><option value="nord">Nord</option><option value="warm">Warm</option></select>`
      + '<span class="abdg-sep"></span>';
    const palBtn = s.querySelector('.abdg-plug-pal');
    const hubBtn = s.querySelector('.abdg-plug-hub');
    if (palBtn) palBtn.addEventListener('click', openPalettes);
    if (hubBtn) hubBtn.addEventListener('click', openHub);
    const syncHcnt = () => { const el = s.querySelector('.abdg-hcnt'); if (el) el.textContent = String(hubCount()); };
    window.addEventListener('storage', (e) => { if (e.key === 'craft-suite-bus-v1') syncHcnt(); });
    try { if (typeof BroadcastChannel !== 'undefined') { const bc = new BroadcastChannel('craft-suite-bus'); bc.onmessage = syncHcnt; } } catch (_) {}
    const sel = s.querySelector('.abdg-theme-pick');
    if (sel) {
      sel.value = document.documentElement.dataset.abdfgTheme || 'light';
      sel.addEventListener('change', () => applySuiteTheme(sel.value));
    }
    // the drop-down lists (fixed to the page, so a bar that clips its children cannot cut them off)
    let menu = document.querySelector('.abdg-dmenu'); if (!menu) { menu = document.createElement('div'); menu.className = 'abdg-dmenu'; document.body.append(menu); }
    let openId = null, hideT = 0, openedAt = 0;
    const show = (span) => { const S = SECTIONS.find((x) => x.id === span.dataset.sec); clearTimeout(hideT); if (openId === S.id && menu.classList.contains('open')) return; openId = S.id; openedAt = Date.now();
      menu.style.setProperty('--sc', `hsl(${COL[S.id]} 78% 52%)`); menu.innerHTML = S.groups.map(([g, L]) => { const rows = L.map(itemOf).filter(Boolean); return rows.length ? `<div class="gh">${g}</div>` + rows.map((r) => `<div style="display:flex;align-items:stretch"><a style="flex:1" href="${root}${r.start}" title="${r.tip.replace(/"/g, '&quot;')}${r.start !== r.href ? ' (its own page first)' : ''}"${r.on ? ' class="on"' : ''}><i>${iconHtml(r.ic)}</i><span>${r.l}<small>${r.e || ''}</small></span></a>${r.start !== r.href ? `<a class="abdg-eng-go" href="${root}${r.href}" title="Straight into the engine: ${(r.e || r.l).replace(/"/g, '&quot;')}">${iconHtml('↗')}</a>` : ''}</div>`).join('') : ''; }).join('')
        + `<a class="all" href="${root}${S.href}" title="${S.tip}"><i>${iconHtml(S.ic)}</i><span>All of ${S.l}…<small>its page, with everything in it</small></span></a>`;
      const r = span.getBoundingClientRect(); menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 314)) + 'px'; menu.style.top = (r.bottom + 4) + 'px'; menu.classList.add('open'); };
    const hide = (now) => { clearTimeout(hideT); hideT = setTimeout(() => { menu.classList.remove('open'); openId = null; }, now ? 0 : 250); };
    s.querySelectorAll('.abdg-sec').forEach((span) => { span.addEventListener('mouseenter', () => show(span)); span.addEventListener('mouseleave', () => hide());
      span.querySelector('.abdg-dd').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (openId === span.dataset.sec && menu.classList.contains('open') && Date.now() - openedAt > 600) hide(true); else show(span); }); });
    menu.onmouseenter = () => clearTimeout(hideT); menu.onmouseleave = () => hide();
    document.addEventListener('click', (e) => { if (!e.target.closest('.abdg-dmenu,.abdg-sec,.abdg-find')) hide(true); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(true); });
    // 🔎 Find: every page of every section, plus the Library's kinds; matches what it does, the engine, the tip and the group
    const LIB = [];   // the Library's kinds and groups are in View › In the Library (with links that open them)
    const ALL = () => { const seen = new Set(), out = []; SECTIONS.forEach((S) => S.groups.forEach(([g, L]) => L.map(itemOf).filter(Boolean).forEach((x) => { const k = x.href + '|' + x.l; if (seen.has(k)) return; seen.add(k); out.push(Object.assign({ g: S.l + ' › ' + g, sc: S.id }, x)); })));
      return out.concat(LIB); };
    const fi = s.querySelector('.abdg-find input');
    const findShow = () => { const q = fi.value.trim().toLowerCase(); if (!q) return hide(true); const words = q.split(/\s+/);
      const hits = ALL().map((x) => { const t = (x.l + ' ' + (x.e || '') + ' ' + (x.tip || '') + ' ' + (x.g || '')).toLowerCase(); let sc = 0; for (const w of words) { if (!t.includes(w)) return null; sc += (x.l.toLowerCase().includes(w) ? 3 : 0) + ((x.e || '').toLowerCase().includes(w) ? 2 : 0) + 1; } return [sc, x]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 14).map((h) => h[1]);
      clearTimeout(hideT); openId = 'find'; menu.style.setProperty('--sc', '#2453c7');
      menu.innerHTML = `<div class="gh">Find: ${q.replace(/</g, '&lt;')}</div>` + (hits.length ? hits.map((x) => `<a href="${root}${x.start || x.href}" title="${(x.tip || '').replace(/"/g, '&quot;')}"><i>${iconHtml(x.ic)}</i><span>${x.l}<small>${x.g || ''}${x.e ? ' · ' + x.e : ''}</small></span></a>`).join('') : '<div style="padding:8px;color:var(--abdg-muted,#6b7280)">Nothing by that name. Try another word, or open a section’s page.</div>');
      const r = fi.getBoundingClientRect(); menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 314)) + 'px'; menu.style.top = (r.bottom + 5) + 'px'; menu.classList.add('open'); };
    fi.addEventListener('input', findShow); fi.addEventListener('focus', findShow);
    fi.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = menu.querySelector('a'); if (a && menu.classList.contains('open')) location.href = a.href; } if (e.key === 'Escape') { fi.value = ''; hide(true); fi.blur(); } });
    addEventListener('keydown', (e) => { if (e.key === '/' && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) { e.preventDefault(); fi.focus(); } });
    rail();
    return s;
  }
  // BINDER INDEX TABS on the left edge: always-visible vertical studio dock (Generate orange, Create green, Edit pink, View blue, Use purple);
  // the section you are in fans out into its groups & pages in shades of its colour; the page you are on sticks out furthest.
  // Hover any tab to read its full label; click to jump there. ‹ folds them away (remembered).
  const COL = { generate: 24, create: 150, edit: 335, view: 215, use: 265 };
  const RCSS = `.abdg-rail{position:fixed;left:0;bottom:0;width:42px;z-index:10040;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:8px 0 10px 0;box-sizing:border-box;
  background:rgba(15,23,42,.045);border-right:1px solid rgba(15,23,42,.09);pointer-events:none;font:12px/1.15 system-ui,"Segoe UI",sans-serif;overflow:visible}
:root[data-abdfg-theme="dark"] .abdg-rail,:root[data-abdfg-theme="nord"] .abdg-rail{background:rgba(0,0,0,.22);border-right-color:rgba(255,255,255,.08)}
.abdg-rail a,.abdg-rail button{pointer-events:auto}
.abdg-rail a.tab{position:relative;display:flex;align-items:center;gap:8px;height:26px;padding:0 10px 0 8px;width:32px;box-sizing:border-box;overflow:hidden;white-space:nowrap;text-decoration:none;color:#fff;font-weight:700;border-radius:0 8px 8px 0;
  background:hsl(var(--h) 74% var(--l,46%));box-shadow:2px 2px 6px rgba(15,23,42,.18), inset 0 1px 0 rgba(255,255,255,.26);transition:width .14s ease, box-shadow .14s ease, filter .12s ease}
.abdg-rail a.tab i{font-style:normal;width:18px;display:inline-flex;align-items:center;justify-content:center;flex:none}
.abdg-rail a.tab .tlbl{opacity:0;transition:opacity .12s ease}
.abdg-rail a.tab:hover{z-index:10060;box-shadow:4px 4px 16px rgba(15,23,42,.28), inset 0 1px 0 rgba(255,255,255,.32);filter:brightness(1.06)}
.abdg-rail a.tab:hover .tlbl{opacity:1}
.abdg-rail a.sec{flex-direction:column;justify-content:center;gap:5px;height:auto;width:32px;padding:9px 0 10px 0;border-radius:0 9px 9px 0}
.abdg-rail a.sec i{width:16px;height:16px}
.abdg-rail a.sec .abdg-ico{width:13px;height:13px}
.abdg-rail a.sec .tlbl{opacity:1;writing-mode:vertical-rl;transform:rotate(180deg);font:800 9.5px/1 system-ui,"Segoe UI",sans-serif;letter-spacing:.11em;text-transform:uppercase}
.abdg-rail a.sec.on{width:37px;box-shadow:3px 2px 9px rgba(15,23,42,.3), inset 3px 0 0 rgba(255,255,255,.92)}
.abdg-rail a.sec:hover,.abdg-rail a.sec.on:hover{width:39px}
.abdg-rail a.sub{--l:var(--sl);color:#1e293b;font-weight:600;width:28px;height:25px}
.abdg-rail a.sub.on{width:37px;--sl:50%;color:#fff;font-weight:800;box-shadow:3px 2px 8px rgba(15,23,42,.28), inset 3px 0 0 #0f172a}
.abdg-rail a.sub:hover,.abdg-rail a.sub.on:hover{width:228px}
.abdg-rail a.grp{--l:var(--sl);height:27px;width:31px;font-size:12px;color:#1e293b;margin-top:2px}
.abdg-rail a.grp.on{width:37px;--sl:48%;color:#fff;box-shadow:3px 2px 8px rgba(15,23,42,.28), inset 3px 0 0 #0f172a}
.abdg-rail a.grp:hover,.abdg-rail a.grp.on:hover{width:228px}
.abdg-rail .items{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:1px 0 3px}
.abdg-rail .fan{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:2px 0 5px}
.abdg-rail .fold{all:unset;cursor:pointer;pointer-events:auto;background:#1e293b;color:#e2e8f0;font:700 11px/1 system-ui;padding:6px 8px;border-radius:0 6px 6px 0;margin-top:auto;box-shadow:2px 2px 6px rgba(15,23,42,.22);transition:background .12s}
.abdg-rail .fold:hover{background:#334155;color:#fff}
.abdg-rail.folded{width:auto;bottom:auto;background:transparent;border-right:none;padding:6px 0}
.abdg-rail.folded>*{display:none}.abdg-rail.folded>.fold{display:block;margin-top:0}
body.abdg-rail-open{padding-left:42px !important;box-sizing:border-box !important}
body.abdg-rail-open>header,body.abdg-rail-open>.fv-bar,body.abdg-rail-open>.abdg-subbar,body.abdg-rail-open>#titlebar,body.abdg-rail-open>#gc-menubar,body.abdg-rail-open>.atb{margin-left:-42px !important}`;
  function rail() { if (document.querySelector('.abdg-rail')) return; const cur = SECTIONS.find((x) => x.id === hereSec) || null;
    document.head.append(Object.assign(document.createElement('style'), { textContent: RCSS }));
    const r = document.createElement('nav'); r.className = 'abdg-rail'; r.setAttribute('aria-label', 'Index tabs');
    const isOn = (h) => { const u = new URL(root + h, location.href); return u.pathname === location.pathname && (u.search || '') === (location.search || '') && (u.hash || '') === (location.hash || ''); };
    const paint = () => r.querySelectorAll('a.sub').forEach((a) => a.classList.toggle('on', isOn(a.dataset.h)));
    const q = (t) => String(t).replace(/"/g, '&quot;');
    // the open group: named in the address (?grp=), else the group of this generator (?g=), else the group holding this page
    const P = new URLSearchParams(location.search); let openG = null;
    if (cur) {
      cur.groups.forEach(([g, L]) => { if (openG) return; if (P.get('grp') === slug(g)) openG = g; else if (P.get('g') && L.some((it) => it.g === P.get('g'))) openG = g; });
      if (!openG && !/\/(section|generate)\.html$/.test(location.pathname)) cur.groups.forEach(([g, L]) => { if (!openG && L.some((it) => { const x = itemOf(it); return x && !it.direct && new URL(root + x.href, location.href).pathname === location.pathname; })) openG = g; });
    }
    r.innerHTML = SECTIONS.map((S) => { const on = !!(cur && S.id === cur.id), h = COL[S.id];
      let html = `<a class="tab sec${on ? ' on' : ''}" style="--h:${h}" href="${root}${S.href}" title="${q(S.tip)}"><i>${iconHtml(S.ic)}</i><span class="tlbl">${S.l}</span></a>`;
      if (on) { let k = 0; html += '<div class="fan">' + S.groups.map(([g, L], gi) => { const rows = L.map(itemOf).filter(Boolean); if (!rows.length) return ''; const gh = groupHref(S.id, g), open = g === openG;
          return `<a class="tab grp${isOn(gh) ? ' on' : ''}" style="--h:${h};--sl:${[72, 66][gi % 2]}%" href="${root}${gh}" title="${q(g + ': everything in this group (' + rows.map((x) => x.l).join(', ') + ')')}"><i>${iconHtml(open ? '▾' : '▸')}</i><span class="tlbl">${g}</span></a>`
            + (open ? '<div class="items">' + rows.map((x) => { const sl = [86, 80, 88, 82][k++ % 4];
              return `<a class="tab sub" style="--h:${h};--sl:${sl}%" href="${root}${x.start}" data-h="${x.start}" title="${q(g + ' › ' + x.l + (x.e ? ' (' + x.e + ')' : '') + (x.tip ? ': ' + x.tip : ''))}"><i>${iconHtml(x.ic)}</i><span class="tlbl">${x.l}</span></a>`; }).join('') + '</div>' : ''); }).join('') + '</div>'; }
      return html; }).join('') + `<button class="fold" type="button" title="Fold the index tabs away (click again to bring them back)">‹</button>`;
    const top = () => {
      const b = document.querySelector('.abdg-suite');
      const bar = b && (b.parentElement.closest('header,nav,#titlebar,#gc-menubar,.atb') || b.parentElement);
      const fv = document.getElementById('fvBar') || document.querySelector('.abdg-subbar');
      const y1 = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 44;
      const y2 = fv ? Math.max(y1, fv.getBoundingClientRect().bottom) : y1;
      r.style.top = y2 + 'px';
    };
    const fold = (on) => {
      r.classList.toggle('folded', on);
      document.body.classList.toggle('abdg-rail-open', !on);
      r.querySelector('.fold').textContent = on ? 'tabs ›' : '‹';
      try { localStorage.setItem('abdg-rail-fold', on ? '1' : ''); } catch (e) { /* */ }
    };
    r.querySelector('.fold').onclick = (e) => { e.preventDefault(); fold(!r.classList.contains('folded')); };
    document.body.append(r); fold(!!(() => { try { return localStorage.getItem('abdg-rail-fold'); } catch (e) { return ''; } })()); paint(); top(); setTimeout(top, 400);
    addEventListener('hashchange', paint); addEventListener('resize', top); }
  function place() {
    const spot = SPOT[here || (location.pathname.indexOf('/qa/') >= 0 ? 'qa' : '')] || (/^(generate|sec-|textures)/.test(here || '') || document.body.dataset.abdgBar ? [document.body.dataset.abdgBar || 'header', null] : null); if (!spot) return true;
    const bar = document.querySelector(spot[0]); if (!bar) return false;
    if (bar.querySelector('.abdg-suite')) return true;
    const after = spot[1] && document.querySelector(spot[1]);
    if (after && after.parentNode === bar) { after.style.display = 'none'; bar.insertBefore(build(), after.nextSibling); }   // the ABDG mark stands in for the part's own
    else bar.insertBefore(build(), bar.firstChild);
    // never push the page's own controls off its bar: drop the one-click names, then the section names, then narrow the find box (names stay in the tips)
    const sw = bar.querySelector('.abdg-suite'), over = () => bar.scrollWidth > bar.clientWidth + 2 || bar.getBoundingClientRect().width > document.documentElement.clientWidth + 2;   // overflowing its bar, or stretching the bar (and the page) wider than the window
    const fit = () => { sw.classList.remove('c1', 'c2', 'c3', 'c4'); bar.style.flexWrap = ''; for (const c of ['c1', 'c2', 'c3', 'c4']) { if (!over()) break; sw.classList.add(c); } if (over() && getComputedStyle(bar).display.includes('flex')) { bar.style.flexWrap = 'wrap'; bar.style.rowGap = '2px'; } /* still too wide: the bar takes a second line instead of widening the page */ if (scrollX && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2) scrollTo(0, scrollY); };
    fit(); setTimeout(fit, 600); setTimeout(fit, 2000); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
    return true;
  }
  // the bars are often built by script after load: try until they exist (up to 8 s)
  let n = 0; const tryIt = () => { if (!place() && n++ < 80) setTimeout(tryIt, 100); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryIt); else tryIt();
  window.ABDG = { groupHref, slug, root, part: here, parts: PARTS.map((p) => p.id), sections: SECTIONS, section: hereSec, itemOf, icon: iconHtml, loadPlugins, openPalettes, openHub, sendToHub };
  // every page: ℹ How (what the page does, how to use it) with 💾 Save at screen/print sizes, ⭐ Keep in My art, ☁ ClipArtCraft
  if (!window.ABDG_pagehelp && !/[?&]nohelp\b/.test(location.search)) document.head.append(Object.assign(document.createElement('script'), { src: root + 'shared/abdg-pagehelp.js?v=20270101k' }));
})();

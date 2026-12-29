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
    { id: 'library', l: 'Library', href: 'abdcraft/artdb.html', tip: 'Art library: everything usable in the apps by kind: decorations (pictures, line art), brushes, stamps (brush shapes), segments and corners; search, stars, tags' },
  ];
  const here = /\/artdb\.html$/.test(location.pathname) ? 'library' : /\/strips\.html$/.test(location.pathname) ? 'strips' : /\/generate\.html$/.test(location.pathname) ? 'generate' : /\/section\.html$/.test(location.pathname) ? 'sec-' + (new URLSearchParams(location.search).get('s') || 'create') : /\/textures\/(index\.html)?$/.test(location.pathname) ? 'textures' : /\/bookskins\.html$/.test(location.pathname) ? 'books' : /\/potskins\.html$/.test(location.pathname) ? 'pots' : (PARTS.find((p) => !p.href && location.pathname.indexOf('/' + p.id + '/') >= 0) || {}).id;
  // where each part's own top bar is (the switcher goes at its start, after the part's mark if it has one)
  const SPOT = { abdcraft: ['.atb', '.atb .mark'], artgen: ['header', null], geocraft: ['#gc-menubar', null], compose: ['header', null], library: ['header', null], strips: ['header', null], books: ['header', null], pots: ['header', null], qa: ['header', null] };

  // ONE MENU FOR THE WHOLE SUITE: five sections by what you want to do. Click a section for its page (everything in it, with tools);
  // ▾ (or hover) drops its list to go straight to one part. Parts are grouped by what their engine does (Create: make parts / put them together).
  // Items: { p: part id } (from PARTS, skipped when a copy of this file has no such part) or { href, l, tip }; ic = icon, l = what it does, e = the engine.
  const SEC = (s) => 'section.html?s=' + s;
  const SECTIONS = [
    { id: 'generate', l: 'Generate', ic: '⚙', href: 'generate.html', tip: 'Generate: the machine makes it from a seed; 🎲 for more. Quick generator = everything on one page; each generator has its own page, then its engine', groups: [
      ['Quick generator', [{ href: 'generate.html', direct: 1, ic: '⚡', l: 'Quick generator (everything)', e: 'every generator on one page', tip: 'A few of every generator on one page, 🎲 for more of each' }]],
      ['Backgrounds and materials', [{ g: 'tex', href: 'textures/index.html', ic: '🧱', l: 'Textures', e: 'Textures (four layers)', tip: 'Ground · Form · Ink · Light textures, seamless tiles' }, { g: 'bg', href: 'textures/index.html', ic: '🌅', l: 'Backgrounds', e: 'shaders', tip: 'Whole backgrounds: gradients, smoke, waves, grain, cells, swirls' }]],
      ['Things', [{ g: 'pots', p: 'pots', ic: '🏺', l: 'Pots, cups and vases', e: 'Pot skins', tip: '40 shapes, handles, lids, spouts, materials' }, { g: 'plantpots', p: 'pots', ic: '🪴', l: 'Plant pots', e: 'Pot skins', tip: 'Open pots with a plant' }, { g: 'books', p: 'books', ic: '📚', l: 'Books', e: 'Book skins', tip: 'Covers, spines and printable wraps' }]],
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
      ['Look closely', [{ href: 'viewer.html', ic: '🔍', l: 'Viewer', e: 'Viewer', tip: 'Open many SVGs and pictures (drop, pick or paste): zoom to 3200 %, tiles, checks/white/black, compare two side by side, details, save SVG/PNG/JPG, edit' }, { href: 'generate.html', ic: '⚙', l: 'Look at many new ones', e: 'Generation page' }]],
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
  const MCSS = `.abdg-sec{position:relative;display:inline-flex;align-items:center}.abdg-sec>a.abdg-part{padding-right:4px}
.abdg-sec>button.abdg-dd{all:unset;cursor:pointer;color:#fff;padding:5px 6px 5px 2px;border-radius:0 6px 6px 0;font-size:10px;opacity:.85}.abdg-sec>button.abdg-dd:hover{background:rgba(250,204,21,.18)}
.abdg-sec.on>button.abdg-dd{color:#1d2330;background:#facc15}.abdg-sec.on>a.abdg-part{border-radius:6px 0 0 6px}.abdg-sec small.abdg-here{font-weight:600;opacity:.8;margin-left:4px}
.abdg-dmenu{position:fixed;z-index:10050;min-width:290px;max-height:80vh;overflow:auto;background:#fff;color:#1d2330;border:1px solid #cfd6e2;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,.22);padding:4px;font:13px/1.3 system-ui,"Segoe UI",sans-serif;display:none}
.abdg-dmenu.open{display:block}.abdg-dmenu .gh{font:700 10.5px/1 system-ui;letter-spacing:.07em;text-transform:uppercase;color:#a85a00;padding:8px 8px 4px}
.abdg-dmenu a{display:flex;gap:8px;align-items:flex-start;padding:5px 8px;border-radius:5px;color:#1d2330;text-decoration:none}.abdg-dmenu a:hover{background:#eef3fb}.abdg-dmenu a.on{background:#fff3c4}
.abdg-dmenu a i{font-style:normal;width:20px;text-align:center;flex:none}.abdg-dmenu a span{display:flex;flex-direction:column}.abdg-dmenu a small{color:#6b7280;font-size:11px}
.abdg-dmenu .all{border-top:1px solid #eee;margin-top:4px;padding-top:6px;font-weight:600}
.abdg-sec>a.abdg-part{box-shadow:inset 0 -3px 0 var(--sc)}.abdg-sec[data-sec=generate]{--sc:hsl(24 78% 52%)}.abdg-sec[data-sec=create]{--sc:hsl(150 78% 45%)}.abdg-sec[data-sec=edit]{--sc:hsl(335 78% 58%)}.abdg-sec[data-sec=view]{--sc:hsl(215 78% 60%)}.abdg-sec[data-sec=use]{--sc:hsl(265 78% 66%)}
.abdg-dmenu{border-top:4px solid var(--sc,#cfd6e2)}
.abdg-suite.c1 .ql,.abdg-suite.c2 .ql,.abdg-suite.c2 .sl,.abdg-suite.c2 .abdg-here{display:none}.abdg-suite.c3 .abdg-find input{width:60px}.abdg-suite.c4 .abdg-quick{display:none}.abdg-suite.c3 .abdg-theme-pick{width:34px}
.abdg-suite a.abdg-quick{font-weight:600;padding:5px 7px;box-shadow:inset 0 -2px 0 var(--sc)}
.abdg-find input{font:600 11.5px/1 system-ui;width:120px;padding:4px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.14);color:#fff;margin-left:6px;outline:none}.abdg-find input::placeholder{color:#e5e9f0}.abdg-find input:focus{width:200px;background:#fff;color:#1d2330}`;
  // ◀ BACK on every engine page: to the page you came from (that generator's or tool's own page), else this engine's own start page;
  // plus ⚡ Quick generator in Generate, or the section's page elsewhere. Hub and start pages have their own way back, so nothing is added there.
  function backs() { if ((!here && !listed) || /^(generate|sec-)/.test(here || '')) return '';
    const path = location.pathname.replace(/\/index\.html$/, '/'), mine = [];
    SECTIONS.forEach((S) => S.groups.forEach(([g, L]) => L.forEach((it) => { const x = itemOf(it); if (!x || it.direct || /^(section|generate)\.html/.test(x.href)) return; const u = new URL(root + x.href, location.href).pathname.replace(/\/index\.html$/, '/'); if (u === path) mine.push(Object.assign({ gname: g, S }, x)); })));
    let ref = null; try { const r = document.referrer && new URL(document.referrer); if (r && r.origin === location.origin && /\/generate\.html$/.test(r.pathname) && /[?&]g=/.test(r.search)) ref = r; } catch (e) { /* */ }
    const fromRef = ref && mine.find((x) => x.start !== x.href && new URL(root + x.start, location.href).search === ref.search), pick = fromRef || mine.find((x) => x.sec === hereSec) || mine[0];
    const BCSS = '.abdg-back{font:700 11.5px/1 system-ui;color:#1d2330;background:#e5e9f0;border-radius:6px;padding:5px 8px;text-decoration:none;margin-right:3px;white-space:nowrap}.abdg-back:hover{background:#facc15}.abdg-suite.c2 .abdg-back .bl{display:none}';
    if (!document.getElementById('abdg-back-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-back-css', textContent: BCSS }));
    let h = '';
    if (pick && pick.start !== pick.href) h += `<a class="abdg-back" href="${ref && fromRef ? ref.href : root + pick.start}" title="Back to ${pick.l.replace(/"/g, '&quot;')}: its own page (${pick.S.l} › ${pick.gname})">◀<span class="bl"> ${pick.l}</span></a>`;
    else if (pick) h += `<a class="abdg-back" href="${root}${groupHref(pick.S.id, pick.gname)}" title="Back to ${pick.gname.replace(/"/g, '&quot;')}: everything in that group (${pick.S.l})">◀<span class="bl"> ${pick.gname}</span></a>`;
    const sec = (pick && pick.S) || SECTIONS.find((x) => x.id === hereSec);
    if (sec) h += sec.id === 'generate' ? `<a class="abdg-back" href="${root}generate.html" title="Back to the Quick generator: every generator on one page">⚡<span class="bl"> Quick generator</span></a>` : `<a class="abdg-back" href="${root}${sec.href}" title="Back to ${sec.l}: everything in it">${sec.ic}<span class="bl"> ${sec.l} page</span></a>`;
    return h; }
  function build() {
    if (!document.getElementById('abdg-menu-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-menu-css', textContent: MCSS }));
    const s = document.createElement('span');
    s.className = 'abdg-suite';
    const cur = here && PARTS.find((x) => x.id === here);
    s.innerHTML = `<a class="abdg-mark" href="${root}index.html" title="ABDFGCraft (Art Border Design + Font + Geo): the start page">ABDFG</a>` + backs()
      + SECTIONS.map((S) => `<span class="abdg-sec${S.id === hereSec ? ' on' : ''}" data-sec="${S.id}"><a class="abdg-part${S.id === hereSec ? ' on' : ''}" href="${root}${S.href}" title="${S.tip} (click for the ${S.l} page; ▾ for the list)"${S.id === hereSec ? ' aria-current="page"' : ''}>${S.ic}<span class="sl"> ${S.l}</span>${S.id === hereSec && cur ? `<small class="abdg-here" title="The part you are in">› ${cur.l}</small>` : ''}</a><button class="abdg-dd" type="button" aria-label="${S.l}: list" title="${S.l}: the list of everything in it">▾</button></span>`).join('')
      + '<span class="abdg-sep"></span>' + QUICK.map((q) => { const x = itemOf(q); if (!x) return ''; const on = (q.p && q.p === here) || (q.here && q.here === here); return `<a class="abdg-part abdg-quick${on ? ' on' : ''}" style="--sc:hsl(${COL[q.s]} 78% 52%)" href="${root}${x.href}" title="${(q.l + ': ' + (q.t || x.tip || x.e)).replace(/"/g, '&quot;')} · one click">${x.ic}<span class="ql"> ${q.l}</span></a>`; }).join('')
      + `<span class="abdg-find"><input type="search" placeholder="🔎 Find…" aria-label="Find any page or tool" title="Find any page or tool: type a word (fonts, pots, brushes, textures, paintings, convert…) and press Enter for the first one"></span>`
      + `<select class="abdg-theme-pick" aria-label="ABDFGCraft theme" title="Switch Light / Dark / Nord / Warm theme across every ABDFGCraft page"><option value="light">☀ Light</option><option value="dark">🌙 Dark</option><option value="nord">🌊 Nord</option><option value="warm">📜 Warm</option></select>`
      + '<span class="abdg-sep"></span>';
    const sel = s.querySelector('.abdg-theme-pick');
    if (sel) {
      sel.value = document.documentElement.dataset.abdfgTheme || 'light';
      sel.addEventListener('change', () => applySuiteTheme(sel.value));
    }
    // the drop-down lists (fixed to the page, so a bar that clips its children cannot cut them off)
    let menu = document.querySelector('.abdg-dmenu'); if (!menu) { menu = document.createElement('div'); menu.className = 'abdg-dmenu'; document.body.append(menu); }
    let openId = null, hideT = 0, openedAt = 0;
    const show = (span) => { const S = SECTIONS.find((x) => x.id === span.dataset.sec); clearTimeout(hideT); if (openId === S.id && menu.classList.contains('open')) return; openId = S.id; openedAt = Date.now();
      menu.style.setProperty('--sc', `hsl(${COL[S.id]} 78% 52%)`); menu.innerHTML = S.groups.map(([g, L]) => { const rows = L.map(itemOf).filter(Boolean); return rows.length ? `<div class="gh">${g}</div>` + rows.map((r) => `<div style="display:flex;align-items:stretch"><a style="flex:1" href="${root}${r.start}" title="${r.tip.replace(/"/g, '&quot;')}${r.start !== r.href ? ' (its own page first)' : ''}"${r.on ? ' class="on"' : ''}><i>${r.ic}</i><span>${r.l}<small>${r.e || ''}</small></span></a>${r.start !== r.href ? `<a href="${root}${r.href}" title="Straight into the engine: ${(r.e || r.l).replace(/"/g, '&quot;')}" style="padding:5px 9px;color:#6b7280">↗</a>` : ''}</div>`).join('') : ''; }).join('')
        + `<a class="all" href="${root}${S.href}" title="${S.tip}"><i>${S.ic}</i><span>All of ${S.l}…<small>its page, with everything in it</small></span></a>`;
      const r = span.getBoundingClientRect(); menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 300)) + 'px'; menu.style.top = (r.bottom + 2) + 'px'; menu.classList.add('open'); };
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
      clearTimeout(hideT); openId = 'find'; menu.style.setProperty('--sc', '#facc15');
      menu.innerHTML = `<div class="gh">Find: ${q.replace(/</g, '&lt;')}</div>` + (hits.length ? hits.map((x) => `<a href="${root}${x.start || x.href}" title="${(x.tip || '').replace(/"/g, '&quot;')}"><i>${x.ic}</i><span>${x.l}<small>${x.g || ''}${x.e ? ' · ' + x.e : ''}</small></span></a>`).join('') : '<div style="padding:8px;color:#6b7280">Nothing by that name. Try another word, or open a section’s page.</div>');
      const r = fi.getBoundingClientRect(); menu.style.left = Math.max(4, Math.min(r.left, innerWidth - 300)) + 'px'; menu.style.top = (r.bottom + 4) + 'px'; menu.classList.add('open'); };
    fi.addEventListener('input', findShow); fi.addEventListener('focus', findShow);
    fi.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = menu.querySelector('a'); if (a && menu.classList.contains('open')) location.href = a.href; } if (e.key === 'Escape') { fi.value = ''; hide(true); fi.blur(); } });
    addEventListener('keydown', (e) => { if (e.key === '/' && !/input|textarea|select/i.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) { e.preventDefault(); fi.focus(); } });
    if (hereSec) rail();
    return s;
  }
  // BINDER INDEX TABS on the right edge: one coloured tab per section (Generate orange, Create green, Edit pink, View blue, Use purple);
  // the section you are in fans out into its pages as smaller tabs in shades of its colour; the page you are on sticks out furthest.
  // Hover a tab to read it; click to flip there. ‹ folds them to a thin strip (remembered).
  const COL = { generate: 24, create: 150, edit: 335, view: 215, use: 265 };
  const RCSS = `.abdg-rail{position:fixed;right:0;z-index:10040;display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;font:12px/1.15 system-ui,"Segoe UI",sans-serif;overflow:visible}
.abdg-rail a,.abdg-rail button{pointer-events:auto}
.abdg-rail a.tab{display:flex;align-items:center;gap:7px;height:26px;padding:0 9px 0 8px;width:22px;overflow:hidden;white-space:nowrap;text-decoration:none;color:#fff;font-weight:700;border-radius:8px 0 0 8px;
  background:hsl(var(--h) 78% var(--l,48%));box-shadow:-2px 2px 4px #0003, inset 0 1px 0 #fff5, inset 0 -2px 0 #0002;transition:width .14s, transform .14s;text-shadow:0 1px 1px #0005}
.abdg-rail a.tab i{font-style:normal;width:20px;text-align:center;flex:none;text-shadow:none}
.abdg-rail a.tab:hover{width:230px}.abdg-rail a.sec{height:34px;font-size:13px;width:28px}.abdg-rail a.sec:hover{width:180px}
.abdg-rail a.sec.on{width:40px;box-shadow:-3px 2px 6px #0005, inset 0 1px 0 #fff5}.abdg-rail a.sub{--l:var(--sl);color:#1d2330;text-shadow:none;font-weight:600;margin-right:0;width:18px;height:24px}
.abdg-rail a.sub.on{width:32px;--sl:58%;color:#fff;text-shadow:0 1px 1px #0006;font-weight:800;box-shadow:-3px 2px 6px #0005, inset 3px 0 0 #1d2330}.abdg-rail a.sub:hover{width:230px}
.abdg-rail a.grp{--l:var(--sl);height:29px;width:24px;font-size:12.5px;color:#1d2330;text-shadow:none;margin-top:2px}.abdg-rail a.grp:hover{width:230px}
.abdg-rail a.grp.on{width:36px;--sl:52%;color:#fff;text-shadow:0 1px 1px #0006;box-shadow:-3px 2px 6px #0005, inset 3px 0 0 #1d2330}.abdg-rail .items{display:flex;flex-direction:column;align-items:flex-end;gap:2px;padding:1px 0 3px}
.abdg-rail .fan{display:flex;flex-direction:column;align-items:flex-end;gap:2px;padding:2px 0 6px}
.abdg-rail .fold{all:unset;cursor:pointer;pointer-events:auto;background:#1f2737;color:#e5e9f0;font:700 11px/1 system-ui;padding:5px 7px;border-radius:6px 0 0 6px;margin-top:4px}
.abdg-rail.folded>*{display:none}.abdg-rail.folded>.fold{display:block}
body.abdg-railpad{padding-right:46px}
body:not(.abdg-railpad) .abdg-rail:not(:hover) a.tab{width:5px;padding:0 0 0 3px;opacity:.9}body:not(.abdg-railpad) .abdg-rail:not(:hover) a.tab.on{width:10px}body:not(.abdg-railpad) .abdg-rail:not(:hover) a.tab i{visibility:hidden}body:not(.abdg-railpad) .abdg-rail{padding-left:14px}`;
  function rail() { if (document.querySelector('.abdg-rail')) return; const cur = SECTIONS.find((x) => x.id === hereSec); if (!cur) return;
    document.head.append(Object.assign(document.createElement('style'), { textContent: RCSS }));
    const r = document.createElement('nav'); r.className = 'abdg-rail'; r.setAttribute('aria-label', 'Index tabs');
    const isOn = (h) => { const u = new URL(root + h, location.href); return u.pathname === location.pathname && (u.search || '') === (location.search || '') && (u.hash || '') === (location.hash || ''); };
    const paint = () => r.querySelectorAll('a.sub').forEach((a) => a.classList.toggle('on', isOn(a.dataset.h)));
    const q = (t) => String(t).replace(/"/g, '&quot;');
    // the open group: named in the address (?grp=), else the group of this generator (?g=), else the group holding this page
    const P = new URLSearchParams(location.search); let openG = null;
    cur.groups.forEach(([g, L]) => { if (openG) return; if (P.get('grp') === slug(g)) openG = g; else if (P.get('g') && L.some((it) => it.g === P.get('g'))) openG = g; });
    if (!openG && !/\/(section|generate)\.html$/.test(location.pathname)) cur.groups.forEach(([g, L]) => { if (!openG && L.some((it) => { const x = itemOf(it); return x && !it.direct && new URL(root + x.href, location.href).pathname === location.pathname; })) openG = g; });
    r.innerHTML = SECTIONS.map((S) => { const on = S.id === cur.id, h = COL[S.id];
      let html = `<a class="tab sec${on ? ' on' : ''}" style="--h:${h}" href="${root}${S.href}" title="${q(S.tip)}"><i>${S.ic}</i>${S.l}</a>`;
      if (on) { let k = 0; html += '<div class="fan">' + S.groups.map(([g, L], gi) => { const rows = L.map(itemOf).filter(Boolean); if (!rows.length) return ''; const gh = groupHref(S.id, g), open = g === openG;
          return `<a class="tab grp${isOn(gh) ? ' on' : ''}" style="--h:${h};--sl:${[66, 60][gi % 2]}%" href="${root}${gh}" title="${q(g + ': everything in this group (' + rows.map((x) => x.l).join(', ') + ')')}"><i>${open ? '▾' : '▸'}</i>${g}</a>`
            + (open ? '<div class="items">' + rows.map((x) => { const sl = [84, 76, 88, 80][k++ % 4];
              return `<a class="tab sub" style="--h:${h};--sl:${sl}%" href="${root}${x.start}" data-h="${x.start}" title="${q(g + ' › ' + x.l + (x.e ? ' (' + x.e + ')' : '') + (x.tip ? ': ' + x.tip : ''))}"><i>${x.ic}</i>${x.l}</a>`; }).join('') + '</div>' : ''); }).join('') + '</div>'; }
      return html; }).join('') + `<button class="fold" type="button" title="Fold the index tabs away (click again to bring them back)">›</button>`;
    const top = () => { const b = document.querySelector('.abdg-suite'), bar = b && (b.parentElement.closest('header,nav,#titlebar,#gc-menubar,.atb') || b.parentElement); const y = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 44; r.style.top = (y + 8) + 'px'; };
    const fold = (on) => { r.classList.toggle('folded', on); r.querySelector('.fold').textContent = on ? '‹ tabs' : '›'; try { localStorage.setItem('abdg-rail-fold', on ? '1' : ''); } catch (e) { /* */ } };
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
    const fit = () => { sw.classList.remove('c1', 'c2', 'c3', 'c4'); for (const c of ['c1', 'c2', 'c3', 'c4']) { if (!over()) break; sw.classList.add(c); } if (scrollX && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2) scrollTo(0, scrollY); };
    fit(); setTimeout(fit, 600); setTimeout(fit, 2000); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
    return true;
  }
  // the bars are often built by script after load: try until they exist (up to 8 s)
  let n = 0; const tryIt = () => { if (!place() && n++ < 80) setTimeout(tryIt, 100); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryIt); else tryIt();
  window.ABDG = { groupHref, slug, root, part: here, parts: PARTS.map((p) => p.id), sections: SECTIONS, section: hereSec, itemOf };
})();

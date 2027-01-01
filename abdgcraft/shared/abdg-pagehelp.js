/* ABDGCraft PAGE GUIDE + SAVE (2027-01-01): every page gets an ℹ button on its top bar that opens a panel with
     • what this page can do, and how to use it (step by step)
     • 💾 Save: the page's picture (or one you 🎯 pick) as SVG, PNG or JPG at any size: tiles, monitors, laptops,
       phones, tablets, posts and shop listings, or print sizes × DPI (ABDG_sizes); fit = fill, whole, or repeat
     • ⭐ Keep in My art (this browser; the Viewer and Art review show it) and ☁ Send to ClipArtCraft (with its record)
   The panel opens by itself the first time you visit a page (then only when you press ℹ; a tick turns that off).
   For agents and pages:
     window.ABDG_SAVE = () => ({ svg: '<svg…>' | canvas: HTMLCanvasElement, name })   the page says what to save
     window.ABDG_batch  (see abdg-savesvg.js) adds 💾 Save all
     ABDG_pagehelp.open() / .close() / .target() / .save('png'|'jpg'|'svg', { size, dpi, fit, turn }) / .keep() / .clip() */
(function () {
  'use strict';
  if (window.ABDG_pagehelp) return;
  const me = document.currentScript && document.currentScript.src, root = me ? me.replace(/shared\/abdg-pagehelp\.js(\?.*)?$/, '') : '../';
  const P = location.pathname, RP = new URL(root, location.href).pathname, rel = P.startsWith(RP) ? P.slice(RP.length) : P.replace(/^.*\/(fontcraft\/)/, '$1');
  const at = (s) => rel === s || (s.endsWith('index.html') && rel === s.slice(0, -10));   // exact page (a folder’s index.html also as the folder)
  // ---- what each page does and how to use it (pages not listed here use their menu description)
  const SAVE_STD = 'Use 💾 below: pick a size (screen, phone, post or print × DPI), then SVG, PNG or JPG. 🎯 Pick chooses which picture, if there are several.';
  const HELP = [
    ['index.html', 'The start page: every part of ABDFGCraft on one map, in five sections: Generate (the machine makes it), Create (you build it), Edit, View and Use (save and send).',
      ['Click a tile to open that tool. Generators show their designs page first, with an obvious ⚙ Open the engine button.', 'The coloured tabs on the right flip between sections like a binder; a section tab shows its groups, a group shows its tools.', '🔎 Find on the top bar jumps to any page or tool by name.', 'The one-click names on the bar (Library, Borders, Compose, Editor, Textures…) open the main tools from anywhere.']],
    ['generate.html', 'The Quick generator: every generator on one page, each making many designs from seeds. With ?g= it shows one generator only; with ?grp= one group.',
      ['Each row is one generator. 🎲 makes new designs; ➕ More adds more; How many sets 6 to 48.', 'Click a design to see it big (👁 View original, 🔍 View big).', 'A row’s name (or Only this) opens that generator alone; the orange ⚙ Engine button opens its full settings.', '◀ at the top goes back where you came from.'], 'Each design has its own save buttons. Or 🎯 Pick one here and save it at a screen or print size.'],
    ['section.html', 'A section or group page: every tool in that section (or group) as tiles, with what each one does.',
      ['Click a tile to open that tool.', 'A group heading opens a page with only that group; “Other groups” are listed below it.', 'The tabs on the right show where you are: section, then group, then the tools in it.', '◀ goes back to the section or the page you came from.']],
    ['viewer.html', 'The Viewer: open your own pictures and SVGs (or ones you kept from any page) to look closely, compare, edit and convert. Everything here stays in this browser as My art.',
      ['📂 Open files, drop them anywhere on the page, or paste (a file or SVG text).', 'Each card shows shapes, colours, layers and size. Click it to see it big, with deep zoom.', 'Tick two (☑) and press ⇆ Compare to see them side by side.', '✎ Edit opens it in the editor; the result is added beside the original (the original is never changed).', 'Behind sets the backdrop (checks, white, grey, black); Size sets the card size.'], 'Each card has ◇ SVG, 🖼 PNG, 📷 JPG. 🖼 Save all as PNG saves every card. For screen or print sizes use 💾 below with 🎯 Pick.'],
    ['backgrounds.html', 'Background maker: backgrounds made at the exact size you need, not a small picture stretched. Any PressCraft page (Letter, Legal, Tabloid, Broadsheet, A3–A5, cards, banners, or any custom size in inches, mm, cm or points × DPI) or any screen, phone or post size up to 4K and beyond.',
      ['Pick the Size (or Custom… and type the width, height and unit); for print pick the DPI. ⇄ Turn swaps portrait and landscape.', '🌈 Shader looks are drawn pixel by pixel at the full size; 🔁 Patterns are vector: the seamless ones repeat across the page (Pattern size: 0 = normal).', 'Click a background to choose it, 🎲 New set for more.', 'Save 🖼 PNG (DPI in the file), 📷 JPG or ◇ SVG (vector patterns stay exact at any size); 📤 Send to PressCraft puts it in the Shared Asset Hub: in PressCraft click it in the hub and it fills the page, behind everything.'], 'The buttons under the chosen background save at the size set at the top. ⭐ Keep and ☁ ClipArtCraft are there too.'],
    ['originals.html', 'Originals and what was made: the original beside what was made from it, with the same zoom and position on both. Famous paintings: the full-colour original SVG (exactly as you had it rendered) and our traced version. Or any two files of your own: an original and a generated one.',
      ['Pick a painting on the left (◀ ▶ or the arrow keys step through them), or choose “Your own pair” and drop two files.', '👁 Original or ✨ Made shows one; ◧ Side by side shows both; ◐ Wipe lays one over the other: drag the orange line.', 'Scroll to zoom, drag to move: both move together. Double-click or ⤢ Fit to fit again; 🔍 400 % for a close look.', '🔍 View big opens the deep-zoom viewer with its 👁 Original / Made switch; ⬇ Original file downloads the original unchanged.'], 'Use 💾 below to save the side showing (the original when both show) at a screen or print size. ⬇ Original file gives the untouched original.'],
    ['qa/review.html', 'Art review: go through art and flag what needs redoing. Sources: the hand-made pictures, generated designs (made fresh from seeds), and My art (what you opened in the Viewer or kept with ⭐).',
      ['Pick a Source at the top, then kind, group or search to narrow it.', 'Click a picture to see it big on white.', '⚑ flags it; Flagged only shows just those.', '📋 Copy flagged keys copies the list, so you can paste it to me (or an agent) to remake them.']],
    ['qa/shaders-check.html', 'Every shader (moving backgrounds and surfaces) with each of its presets, drawn as stills.',
      ['Each card’s preset list switches the look; ▶ goes to the next preset.', '▶ Next preset on all changes every card; 🎲 Mix them up picks random presets and moments.', '🔍 Big renders it large and opens the viewer; 🖼 PNG saves that card.', 'Find narrows the cards; Size changes how big they are.'], 'Use 💾 below with 🎯 Pick to save any card at a monitor, phone or print size.'],
    ['textures/index.html', 'Textures: build a seamless material from four layers: Ground (the colour), Form (height: grain, weave, tiles, bricks, scales…), Ink (marks and pattern) and Light (gloss). For backgrounds, papers, walls and 3D.',
      ['Start from a preset or 🎲, or 📂 open your own picture as a layer.', 'Each layer has a kind and sliders; every slider has 0 in the middle = normal.', 'View switches flat, colour only, height, gloss; 3 × 3 checks the seams; the 3D preview shows it on an object.', 'Pick the output size: tiles, monitors (HD to 8K), phones, posts or print × DPI.', '🖼 Export PNG for a picture, the SVG master for any size, or 🧊 Material maps for 3D (PBR set: base colour, normal, roughness, metallic, AO, height, ORM, plus material.json and a glTF).'], 'The page’s own 🖼 Export PNG and 🧊 Material maps use its size list. 💾 below also saves what is shown.'],
    ['abdcraft/artdb.html', 'The Library: everything usable in the apps, by kind: pictures, line art, brushes, stamps, segments, corners, shelves, textures, famous paintings and your own.',
      ['Kinds run across the top; groups down the left; search finds anything by name or tag.', 'Click an item: the right panel shows its details and tools. 👁 View original shows it as it was made; 🔍 View big zooms in.', 'Famous paintings open on the full-colour original; ⬇ Original SVG downloads that file unchanged.', '“Try a brush on it” shows a brush over the picture.', '☁ sends what is shown to ClipArtCraft with its record.'], 'The right panel has the item’s own save buttons. 💾 below saves the big picture at any screen or print size.'],
    ['abdcraft/shelf3d.html', '3D shelf: a wooden shelf, or a bookcase of 2–5 shelves (Shelves), filled with generated books and pots at their real sizes. Books stand spine-out (a stack lying flat now and then, a book leaning after a gap), pots sit between them, plant pots with their leaves, grass or trailing vine; click a pot or book to pick it and right-click it for choices. Pots: pencils and pens, paint brushes, cut flowers, plants (spider plant, fern, tall snake plant, palm, big-leaf), cacti and succulents (tall cactus with arms and spines, organ pipe, barrel, pincushion cluster, prickly pear, aloe), tulips, daisies, roses, lavender; new shape, pattern or colour; lid on or off. Books: new cover, another kind, spine out, leaning, face out or lying flat; a lying book (or any empty spot on a shelf) takes a framed picture: one of 100 famous paintings or your own picture, frame gold, black, white, wood or silver. The Turn, Tilt and Shadow dials turn the view round, look from above or below, and swing the light (double-click = back to 0); ✨ Light sets brightness, warm or cool light, shadow strength and softness. Picked things get a Position bar: slide along, forward/back, lift, spin, size, shelf above/below, ↺ snap back (keys: arrows, PgUp/PgDn, [ ], + −, Home, Delete; Shift+drag slides it); the .glb keeps them where you put them. Frame: bookcase (hutch), open shelves or none; plain white or any colour; Shadows on/off; Background soft, white, black, see-through or a colour; Fill “plants only” makes a plant shelf; every one is a real 3D object with its own cover or painted pattern.',
      ['Fill: books and pots, books only or pots only. Width and Height are the shelf’s inside size in mm: anything taller stays off (or lies flat).', 'Wood: walnut, oak, pine, dark, or painted white or black. Stacks lays some books flat.', '🎲 New shelf for new books and pots. Drag to turn, wheel to zoom, right-drag to slide.', '⬇ 3D shelf (.glb) saves the whole scene as one file: every book and pot is its own object with its own picture and craft-pbr material, for Blender and 3D viewers. 🖼 Picture saves this view.'], '💾 saves this view as a picture at screen or print sizes.'],
    ['abdcraft/books3d.html', 'Books in 3D: the Book skins as real 3D books. Boards, spine and the page block (set in by the squares, with leaf lines on the edges), and the cover art wrapped on: front, spine and back are one picture, the same wrap you can print.',
      ['Pick a Kind (hardback, mini, magazine, ring binder, spiral notebook, folded note) or all; Pages sets how thick it is.', 'Click a cover: it opens as a 3D book. Drag to turn, wheel to zoom, ↻ Back to see the back cover.', '⬇ 3D book (.glb) saves the solid with the cover picture inside the file (glTF 2.0, craft-pbr/1 material: leather, cloth, paper or plastic, from the book’s own material).', '◇ Cover wrap (SVG) saves the flat print wrap with turn-ins and bleed. Book skins › has every cover setting.'], 'The buttons under the book save it; 💾 saves the cover wrap at screen or print sizes.'],
    ['abdcraft/potskins.html', 'Pots, cups, mugs and vases: a shape (profile and height), a skin (texture, glaze, colour), with or without handle and lid; plant pots too. Made straight-on for the shelves.',
      ['Pick a shape and a skin, or 🎲 for new ones.', 'Handle and lid switch on or off; a pot with no lid can hold plants.', 'Background: white, black, see-through or a colour.', 'Kept pots show on the shelves in the Strip composer.', 'Click ∑ on a card to open it big: 🧊 3D look turns it into a real 3D pot (drag to turn, wheel to zoom); ⬇ 3D pot (.glb) saves it, with its handle, spout, lid, saucer and feet, for Blender, 3D viewers and printing. 🎨 Pattern wraps its painted pattern, material and gilding round it (off = plain colour). Wall sets the thickness in mm.']],
    ['abdcraft/bookskins.html', 'Book skins: covers, spines and bindings, made for shelves and for covers (foil, stamping, cloth, leather).', ['Pick a style or 🎲.', 'Change the colours, title and finish.', 'Kept books show on the shelves.']],
    ['abdcraft/strips.html', 'The Strip composer: shelves of books, pots and things, and other strips and scenes, built from generated parts.', ['Pick a scene kind, then 🎲 for new arrangements.', 'Change what goes on the shelves and how full they are.', 'Save the strip, or use it as a border segment.']],
    ['compose/index.html', 'Compose: layered parts: clip art × geometry. Spirograph on any outline, stamps that follow a path, fills, keep inside/outside a shape, knockouts, text on a path, brushes and finishes (paper, riso, emboss, letterpress).',
      ['Start from an idea, a starter, Travel, or 🎲.', 'The Layers panel lists each layer: click to change its kind, its base shape and its settings; ◉ turns it on or off.', 'A layer’s base is the shape it follows or fills (pick it in the layer).', 'The picture redraws as you change things.'], 'The page has its own SVG/PNG saving; 💾 below adds screen and print sizes.'],
    ['geocraft/index.html', 'The full editor (GeoCraft): every drawing and drafting tool, layers, measured shapes, brushes and effects.', ['File opens and saves (SVG keeps the layers).', 'Tools are on the left, settings for the tool on top, layers on the right.', 'Every SVG opens as layers.']],
    ['artgen/index.html', 'Ready-made parts: families of generated decorations (pictures, ornaments, line art) to use in borders and compositions.', ['Pick a family, then 🎲 for new seeds.', 'Click one to see it big; keep the ones you like.', 'Kept parts show in the Library and in Borders.']],
    ['abdcraft/index.html', 'Borders (ABDCraft): put segments, corners, centre pieces and decorations together as borders and frames, for pages, cards, tables and boxes.',
      ['Pick the frame shape and size, then a strip (segment), corners and accents.', 'Everything can be moved and sized; it snaps back to the symmetric home.', '🎲 Generate 10 makes ten variations to choose from.', 'Save as SVG, PNG or a pack.']],
    ['abdcraft/fontvault.html', 'Font Vault: the home for all fonts: find, preview and make specimen sheets.', ['Search or browse families.', 'Type your own sample text.', 'Open a font in FontCraft to edit it.'], 'none'],
    ['abdcraft/wordfx.html', 'CraftFX: lettering with effects: per-letter styles, object effects, switches and layers.', ['Type the text, pick an effect, change it per letter.', 'Save from the page’s own export.'], 'none'],
    ['qa/tools.html', 'Every tool on every object: each drawing and effect tool run on each kind of object (shapes, segments, corners, pictures), to find anything that breaks.', ['Press Run every check (a few minutes).', 'Each row is one tool; a ✗ names what failed and why.', 'Nothing here is saved.'], 'none'],
    ['qa/borders.html', 'Border check: every object made into a strip, a corner and a centre piece, in colour, black and white and one ink, so you can see how each works in a border.', ['Pick a Section and how each object is used (As), and the Look.', 'Run all checks draws every object; Graph strips shows the six maths strips.', 'Click a result to see it big.']],
    ['qa/strokes.html', 'The stroke lab: redraw any picture with a brush (tip, medium, ink, pressure, steadiness) and fix the stroke map by hand where the automatic one is wrong.', ['Pick a Set and a picture (Find helps), then a brush Type, Tip and Medium.', 'The sliders change the hand: Taper, Speed, Unsteady, Size (0 = normal), Hold, Corner; Seed gives another hand.', 'In the stroke map: select strokes, then ⇄ Flip, 🔗 Join, ✂ Split, ▲▼ order or 🗑 Remove; 💾 Save map keeps it.', '💾 Save SVG saves the big brushed picture; 🖼 All of this set draws every picture with this brush.']],
    ['qa/brush-tests.html', 'Brush tests: one brush on a sample page, lines, sizes and shapes, to see how it behaves everywhere before you use it.', ['Pick a Brush (or build one from Shape, Pressure, Texture, Technique, Medium).', 'Every sample redraws with it.', 'Click a sample to see it big.']],
    ['qa/stroke-sizes.html', 'Strokes over a picture: each brush at 15 sizes, then in 12 ink tones and at several strengths, drawn over the same picture, to pick sizes and tones.', ['Pick a Picture at the top.', 'Rows are brushes; columns are sizes (1 = normal), tones, or strength.', 'Use 🎯 Pick below to save any one of them at a screen or print size.']],
    ['qa/effects-demo.html', 'The effects showcase: size, light, growth, finishes and texture effects shown on the same art, side by side.', ['Look through the rows; each names its effect.', 'Click one to see it big where it allows.', 'Use 🎯 Pick below to save one.']],
    ['qa/area-demo.html', 'Areas: keep art inside, or cut it away from, a band, corner, wedge or shape: the tools borders use to fit art into a space.', ['Each example names its area and whether art is kept or cut.', 'Use 🎯 Pick below to save one.']],
    ['qa/compose.html', 'The compose check: renders 300 ideas and one test of every layer kind, timing each, and lists anything that fails (with its reason).', ['Press Run all checks (about a minute).', 'The first line is the summary (good, average time, slow ones); ✗ rows name the layer and the problem.', 'Show 48 draws a sheet of ideas to look at.'], 'none'],
    ['fontcraft/index.html', 'FontCraft: make and edit vector fonts, export TrueType or WOFF2.', ['Draw or import glyphs.', 'Export the font from the page.'], 'none']];
  const TEST = ['qa/tools.html', 'qa/borders.html', 'qa/strokes.html', 'qa/brush-tests.html', 'qa/stroke-sizes.html', 'qa/effects-demo.html', 'qa/area-demo.html', 'qa/compose.html'];
  function info() {
    const h = HELP.find(([p]) => at(p)); if (h) return { what: h[1], how: h[2], save: h[3] };
    let it = null; try { for (const S of window.ABDG.sections) for (const [, L] of S.groups) for (const x of L) { const o = ABDG.itemOf(x); if (o && new URL(o.href, location.href).pathname === P) it = it || o; } } catch (e) { /* */ }
    const what = (it && (it.tip || it.e)) || document.title.replace(/\s*[–-]\s*ABD.*$/, '').replace(/^ABD\w*\s*[–-]\s*/, '');
    if (TEST.some(at) || /\/qa\//.test(P)) return { what: what + ' (a test and check page: it shows many results at once so you can compare them).', how: ['Change the choices at the top (picture, size, kind) and the results redraw.', 'Click a result to see it big where the page allows it.', 'Nothing here is saved unless you save it.'] };
    return { what, how: ['Use the controls on the page; hover any button for what it does.', '◀ on the top bar goes back to the group you came from.'] };
  }
  // ---- the panel
  const CSS = `.abdg-hb{margin-left:4px;font:600 12px system-ui;border:1px solid #f59e0b;background:#fff7e6;color:#92400e;border-radius:6px;padding:2px 8px;cursor:pointer;white-space:nowrap}.abdg-hb:hover{background:#fde68a}
.abdg-hp{position:fixed;top:44px;left:50%;transform:translateX(-50%);width:min(880px,calc(100vw - 70px));max-height:calc(100vh - 70px);overflow:auto;z-index:10050;background:#fffdf7;color:#1f2937;border:2px solid #f59e0b;border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.28);font:13px/1.45 system-ui;padding:12px 16px 14px}
.abdg-hp h3{margin:0 0 4px;font-size:15px;color:#92400e}.abdg-hp .w{margin:0 0 8px}.abdg-hp ol{margin:0 0 10px 20px;padding:0}.abdg-hp li{margin:2px 0}
.abdg-hp .x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:18px;cursor:pointer;color:#92400e}
.abdg-hp .sv{border-top:1px solid #f3d9a4;padding-top:9px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.abdg-hp .sv b{color:#92400e}
.abdg-hp .sv select,.abdg-hp .sv input{font:12px system-ui;height:26px;max-width:100%}.abdg-hp .sv button{font:600 12px system-ui;height:27px;border:1px solid #d97706;background:#fff;border-radius:6px;padding:0 9px;cursor:pointer}.abdg-hp .sv button:hover{background:#fef3c7}
.abdg-hp .sv button.pri{background:#f59e0b;color:#fff;border-color:#d97706}.abdg-hp .say{flex-basis:100%;color:#555;font-size:12px;min-height:16px}.abdg-hp .note{flex-basis:100%;color:#6b7280;font-size:12px}
.abdg-hp label{font-size:12px;display:inline-flex;gap:4px;align-items:center}.abdg-picked{outline:3px dashed #f59e0b!important;outline-offset:2px}.abdg-picking *{cursor:crosshair!important}
[data-theme="dark"] .abdg-hp,.abdg-dark .abdg-hp{background:#1f1a12;color:#f3f4f6}`;
  let box = null, picked = null;
  const $ = (q) => box && box.querySelector(q), say = (t) => { const s = $('.say'); if (s) s.textContent = t; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const noSave = () => { const h = HELP.find(([p]) => at(p)); return h && h[3] === 'none'; };
  function open() {
    if (box) { box.hidden = false; return; }
    const I = info(); box = document.createElement('div'); box.className = 'abdg-hp'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'What this page does');
    const sizes = window.ABDG_sizes;
    box.innerHTML = `<button class="x" title="Close (ℹ on the top bar opens it again)">✕</button><h3>ℹ What this page does</h3><p class="w">${esc(I.what)}</p>
      <h3>How to use it</h3><ol>${I.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` + (noSave() ? '' : `<div class="sv"><b>💾 Save</b>
      <button data-a="pick" title="Click this, then click any picture on the page to choose it (otherwise the biggest picture is used)">🎯 Pick</button>
      <select data-k="size" title="Output size: tiles, monitors, laptops, phones, tablets, posts and listings, or print sizes × DPI"></select>
      <select data-k="dpi" title="Dots per inch: for print sizes it sets the pixels (300 is standard print); it is also written into the file"></select>
      <label title="Swap portrait and landscape"><input type="checkbox" data-k="turn">⇄ Turn</label>
      <select data-k="fit" title="Fill: cover the whole size (edges may be cut) · Whole: all of it, with space round it · Repeat: tile it (for seamless textures and papers)"><option value="cover">Fill (crop)</option><option value="contain">Whole (fit in)</option><option value="repeat">Repeat (tile)</option></select>
      <input data-k="tile" type="number" min="16" max="4096" value="512" style="width:70px" title="Repeat: the size of one tile in pixels" hidden>
      <select data-k="bg" title="What is behind the picture (JPG has no see-through: white is used)"><option value="">See-through</option><option value="#ffffff">White</option><option value="#000000">Black</option><option value="pick">Colour…</option></select><input type="color" data-k="col" value="#f5efe0" hidden title="Background colour">
      <input data-k="name" placeholder="name" style="width:130px" title="File name (and the name in My art / ClipArtCraft)">
      <button class="pri" data-a="svg" title="SVG: the master, sharp at any size (size and DPI are written in)">◇ SVG</button><button class="pri" data-a="png" title="PNG at the chosen size">🖼 PNG</button><button class="pri" data-a="jpg" title="JPG at the chosen size (smaller file, no see-through)">📷 JPG</button>
      <button data-a="keep" title="Keep it in My art (this browser): the Viewer and Art review show it">⭐ Keep in My art</button><button data-a="clip" title="Send it to ClipArtCraft, the shared clip-art library, with its record (needs the clip-art server and your key or login)">☁ ClipArtCraft</button>
      ${window.ABDG_batch ? '<button data-a="all" title="Save every design on this page as SVG masters (folder or ZIP)">💾 Save all</button>' : ''}
      <div class="say"></div><div class="note">${esc(I.save || SAVE_STD)}</div></div>`) + `<label style="margin-top:8px" title="When ticked, this panel opens by itself the first time you visit each page"><input type="checkbox" data-k="auto"${auto() ? ' checked' : ''}> Open by itself on pages I have not seen</label>`;
    document.body.append(box);
    if (sizes && $('[data-k=size]')) { sizes.fill($('[data-k=size]')); sizes.dpiFill($('[data-k=dpi]')); $('[data-k=size]').value = 'px:1920x1080'; }
    box.querySelector('.x').onclick = close;
    box.addEventListener('change', (e) => { const k = e.target.dataset.k; if (k === 'fit') $('[data-k=tile]').hidden = e.target.value !== 'repeat'; if (k === 'bg') $('[data-k=col]').hidden = e.target.value !== 'pick'; if (k === 'auto') try { localStorage.setItem('abdg-help-auto', e.target.checked ? '1' : '0'); } catch (er) { /* */ } });
    box.addEventListener('click', (e) => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; ({ pick, svg: () => save('svg'), png: () => save('png'), jpg: () => save('jpg'), keep, clip, all: saveAll })[a](); });
    const t = target(); if ($('[data-k=name]')) $('[data-k=name]').value = (t && t.name) || slugName();
  }
  function close() { if (box) box.hidden = true; }
  const auto = () => { try { return localStorage.getItem('abdg-help-auto') !== '0'; } catch (e) { return true; } };
  const slugName = () => (document.title.replace(/\s*[–-]\s*ABD.*$/, '') || 'picture').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'picture';
  // ---- what to save: the page says, or the one you picked, or the biggest picture showing
  const mine = (el) => el.closest('.abdg-hp,.abdg-suite,.abdg-rail,header .abdg-suite');
  function target() {
    if (typeof window.ABDG_SAVE === 'function') { try { const r = window.ABDG_SAVE(); if (r && (r.svg || r.canvas)) return r; } catch (e) { /* */ } }
    let el = picked && document.contains(picked) ? picked : null;
    if (!el) { let best = 0; for (const e of document.querySelectorAll('svg,canvas,img')) { if (mine(e) || (e.tagName.toLowerCase() === 'svg' && e.parentElement && e.parentElement.closest('svg'))) continue; const r = e.getBoundingClientRect(); if (r.width < 60 || r.height < 60 || r.bottom < 0 || r.top > innerHeight) continue; const a = r.width * Math.min(r.height, innerHeight); if (a > best) { best = a; el = e; } } }
    if (!el) return null;
    const tag = el.tagName.toLowerCase();
    if (tag === 'canvas') return { canvas: el, name: el.getAttribute('aria-label') || '' };
    if (tag === 'img') { const src = el.currentSrc || el.src || '', nm = (el.alt || el.title || '').slice(0, 40);   // a picture that is really an SVG: keep it vector
      if (/^data:image\/svg\+xml/i.test(src)) { const i = src.indexOf(','), body = src.slice(i + 1); try { return { svg: /;base64/i.test(src.slice(0, i)) ? decodeURIComponent(escape(atob(body))) : decodeURIComponent(body), name: nm }; } catch (e) { /* as a picture */ } }
      return { img: el, name: nm }; }
    const c = el.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    if (!c.getAttribute('viewBox')) { const b = el.getBoundingClientRect(); c.setAttribute('viewBox', `0 0 ${Math.round(b.width)} ${Math.round(b.height)}`); }
    return { svg: new XMLSerializer().serializeToString(c), name: (el.getAttribute('aria-label') || '').slice(0, 40) };
  }
  function pick() { say('Click the picture you want to save…'); document.documentElement.classList.add('abdg-picking'); box.hidden = true;
    const on = (e) => { const el = e.target.closest && (e.target.closest('svg') || e.target.closest('canvas,img')); if (!el || mine(el)) return; e.preventDefault(); e.stopPropagation();
      let s = el; while (s.parentElement && s.parentElement.closest('svg')) s = s.parentElement.closest('svg'); document.removeEventListener('click', on, true); document.documentElement.classList.remove('abdg-picking');
      if (picked) picked.classList.remove('abdg-picked'); picked = s; s.classList.add('abdg-picked'); box.hidden = false; say(`Picked: ${s.tagName.toLowerCase() === 'svg' ? 'a vector picture' : s.tagName.toLowerCase() === 'canvas' ? 'a drawn picture' : 'a picture'} (${Math.round(s.getBoundingClientRect().width)} × ${Math.round(s.getBoundingClientRect().height)} on screen). Now pick a size and save.`); };
    document.addEventListener('click', on, true); }
  // ---- making the files
  const opt = (o = {}) => { const g = (k) => $(`[data-k=${k}]`); const bgv = o.bg ?? (g('bg') ? (g('bg').value === 'pick' ? g('col').value : g('bg').value) : '');
    return { size: o.size || (g('size') ? g('size').value : 'px:1920x1080'), dpi: +(o.dpi || (g('dpi') && g('dpi').value) || 300), turn: o.turn ?? (g('turn') ? g('turn').checked : false), fit: o.fit || (g('fit') ? g('fit').value : 'cover'), tile: +(o.tile || (g('tile') && g('tile').value) || 512), bg: bgv, name: o.name || (g('name') && g('name').value.trim()) || slugName() }; };
  const picture = (t) => new Promise((ok, no) => { if (t.canvas) return ok(t.canvas); if (t.img) return t.img.complete ? ok(t.img) : (t.img.onload = () => ok(t.img));
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('the browser could not draw this picture')); im.src = URL.createObjectURL(new Blob([t.svg], { type: 'image/svg+xml' })); });
  const natural = (p, t) => { if (t && t.svg) { const m = t.svg.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/); if (m) return [+m[1], +m[2]]; } return [p.naturalWidth || p.width || 512, p.naturalHeight || p.height || 512]; };
  async function raster(t, o) { const S = window.ABDG_sizes.spec(o.size, o.dpi, o.turn), c = document.createElement('canvas'); c.width = S.w; c.height = S.h; const g = c.getContext('2d'), p = await picture(t), [nw, nh] = natural(p, t);
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, S.w, S.h); }
    if (o.fit === 'repeat') { const tw = o.tile, th = tw * nh / nw; for (let y = 0; y < S.h; y += th) for (let x = 0; x < S.w; x += tw) g.drawImage(p, x, y, tw, th); }
    else { const k = (o.fit === 'contain' ? Math.min : Math.max)(S.w / nw, S.h / nh), w = nw * k, h = nh * k; g.drawImage(p, (S.w - w) / 2, (S.h - h) / 2, w, h); }
    return { c, S }; }
  const down = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); };
  // pHYs chunk so PNGs carry their DPI (print apps read it)
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  async function withDpi(blob, dpi) { const b = new Uint8Array(await blob.arrayBuffer()), ppm = Math.round(dpi / 0.0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
    dv.setUint32(0, 9); ch.set([112, 72, 89, 115], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1; let c = 0xffffffff; for (let i = 4; i < 17; i++) c = crcT[(c ^ ch[i]) & 255] ^ (c >>> 8); dv.setUint32(17, (c ^ 0xffffffff) >>> 0);
    return new Blob([b.slice(0, 33), ch, b.slice(33)], { type: 'image/png' }); }
  // the picture as an <svg> element (its own viewBox kept), sized and placed inside the output
  function inner(t) { let text; if (t.svg) text = t.svg; else { const c = t.canvas || (() => { const k = document.createElement('canvas'); k.width = t.img.naturalWidth; k.height = t.img.naturalHeight; k.getContext('2d').drawImage(t.img, 0, 0); return k; })();
      text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.width} ${c.height}"><image width="${c.width}" height="${c.height}" href="${c.toDataURL('image/png')}"/></svg>`; }
    const el = new DOMParser().parseFromString(text.replace(/^<\?xml[^>]*>\s*/, ''), 'image/svg+xml').documentElement; if (el.nodeName.toLowerCase() !== 'svg') throw new Error('this picture is not an SVG the browser can read');
    if (!el.getAttribute('viewBox')) el.setAttribute('viewBox', `0 0 ${parseFloat(el.getAttribute('width')) || 512} ${parseFloat(el.getAttribute('height')) || 512}`);
    const vb = el.getAttribute('viewBox').trim().split(/[\s,]+/).map(Number); return { el, nw: vb[2], nh: vb[3] }; }
  const place = (el, x, y, w, h, par) => { const c = el.cloneNode(true); c.setAttribute('x', x); c.setAttribute('y', y); c.setAttribute('width', w); c.setAttribute('height', h); c.setAttribute('preserveAspectRatio', par); return new XMLSerializer().serializeToString(c).replace(/\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/, ''); };
  function svgOut(t, o) { const S = window.ABDG_sizes.spec(o.size, o.dpi, o.turn), unit = S.print ? [S.inches[0] + 'in', S.inches[1] + 'in'] : [S.w, S.h], { el, nw, nh } = inner(t);
    const bg = o.bg ? `<rect width="${S.w}" height="${S.h}" fill="${o.bg}"/>` : '', meta = `<metadata>{"made":"ABDGCraft","size":"${S.label}","px":[${S.w},${S.h}],"dpi":${S.dpi},"fit":"${o.fit}"}</metadata>`;
    let mid; if (o.fit === 'repeat') { const tw = o.tile, th = tw * nh / nw; mid = `<defs><pattern id="abdgTile" width="${tw}" height="${th}" patternUnits="userSpaceOnUse">${place(el, 0, 0, tw, th, 'none')}</pattern></defs><rect width="${S.w}" height="${S.h}" fill="url(#abdgTile)"/>`; }
    else mid = place(el, 0, 0, S.w, S.h, o.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice');
    return { text: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${unit[0]}" height="${unit[1]}" viewBox="0 0 ${S.w} ${S.h}">${meta}${bg}${mid}</svg>`, S }; }
  async function save(kind, o0) { const t = target(); if (!t) { say('No picture found on this page: use 🎯 Pick, or the page’s own save buttons.'); return false; } const o = opt(o0);
    try { if (kind === 'svg') { const r = svgOut(t, o); down(new Blob([r.text], { type: 'image/svg+xml' }), `${o.name}-${r.S.key}.svg`); say(`◇ SVG saved: ${r.S.label}, ${r.S.w} × ${r.S.h}${r.S.print ? ` (${r.S.inches.join(' × ')} in at ${r.S.dpi} DPI)` : ''}.`); return true; }
      const { c, S } = await raster(t, kind === 'jpg' && !o.bg ? { ...o, bg: '#ffffff' } : o), blob = await new Promise((ok) => c.toBlob(ok, kind === 'jpg' ? 'image/jpeg' : 'image/png', 0.93));
      down(kind === 'png' ? await withDpi(blob, S.dpi) : blob, `${o.name}-${S.key}.${kind}`);
      say(`${kind === 'png' ? '🖼 PNG' : '📷 JPG'} saved: ${S.label}, ${S.w} × ${S.h} px${S.print ? ` = ${S.inches.join(' × ')} in at ${S.dpi} DPI` : ''}${S.capped ? ' (scaled down to the browser’s limit: save the SVG for full print size)' : ''}.`); return true;
    } catch (e) { say('✕ ' + e.message + (/tainted|insecure/i.test(e.message) ? ' (the picture comes from another site; save the SVG instead)' : '')); return false; } }
  async function asSvgText(t) { if (t.svg) return t.svg; return svgOut(t, { size: 'tile:1024', dpi: 96, fit: 'contain', bg: '', tile: 512 }).text; }
  async function keep() { const t = target(); if (!t) return say('No picture found: use 🎯 Pick first.'); const o = opt(), text = await asSvgText(t), m = text.match(/<svg[^>]*>/i);
    const vbm = m && m[0].match(/viewBox\s*=\s*["']([^"']+)["']/i), vb = vbm ? vbm[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 512, 512], inner = text.slice(text.indexOf(m[0]) + m[0].length).replace(/<\/svg>\s*$/i, '');
    const it = { id: Date.now() + '-k', name: o.name, svg: inner, vb, bytes: text.length, from: location.pathname.split('/').slice(-2).join('/'), info: `SVG · kept from ${document.title.replace(/\s*[–-]\s*ABD.*$/, '')}` };
    const d = await new Promise((ok) => { try { const r = indexedDB.open('abdg-viewer', 1); r.onupgradeneeded = () => r.result.createObjectStore('it', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
    if (!d) return say('✕ This browser will not keep it (storage is off).'); await new Promise((ok) => { const x = d.transaction('it', 'readwrite'); x.objectStore('it').put(it); x.oncomplete = ok; x.onerror = ok; });
    say(`⭐ Kept in My art as “${o.name}”. The Viewer and Art review (Source: My art) show it.`); return it; }
  const load = (src) => new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.append(s); });
  async function clip() { const t = target(); if (!t) return say('No picture found: use 🎯 Pick first.'); const o = opt(); say('Sending to ClipArtCraft…');
    if (!window.ABD_repo && !(await load(root + 'abdcraft/abd-repo.js'))) return say('✕ The ClipArtCraft link (abdcraft/abd-repo.js) did not load.');
    try { const text = await asSvgText(t), art = ABD_repo.artOfSvg(text); let h = 0; for (let i = 0; i < text.length; i += 7) h = (h * 31 + text.charCodeAt(i)) | 0;
      await ABD_repo.send({ id: 'page-' + (h >>> 0).toString(36), name: o.name, kind: 'design', category: /textures/.test(P) ? 'Textures' : /shader|background/.test(P) ? 'Backgrounds' : 'Decorations', form: 'picture', style: 'colour', art, packName: '' });
      say(`☁ Sent “${o.name}” to ClipArtCraft with its record.`); return true;
    } catch (e) { say('✕ ClipArtCraft: ' + e.message); return false; } }
  async function saveAll() { const B = window.ABDG_batch; if (!B) return; if (!window.ABDG_savesvg && !(await load(root + 'shared/abdg-savesvg.js'))) return say('✕ The save-all helper did not load.');
    const L = await B.items(); say(`Saving ${L.length} designs…`); await ABDG_savesvg.save(L, { name: B.name || slugName() }); say(`💾 Saved ${L.length} designs.`); }
  // ---- the ℹ button on the bar (the bar is often built after load)
  function button() { const bar = document.querySelector('.abdg-suite'); if (!bar) return false; if (bar.querySelector('.abdg-hb')) return true;
    if (!document.getElementById('abdg-help-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-help-css', textContent: CSS }));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'abdg-hb'; b.textContent = 'ℹ How'; b.title = 'What this page does and how to use it, plus 💾 Save (SVG, PNG, JPG at screen or print sizes), ⭐ Keep in My art and ☁ ClipArtCraft';
    b.onclick = (e) => { e.stopPropagation(); box && !box.hidden ? close() : open(); }; const f = bar.querySelector('.abdg-find, input[type=search]'); (f && f.parentElement === bar ? bar.insertBefore(b, f) : bar.append(b)); dispatchEvent(new Event('resize'));   // the bar re-fits itself (it shrinks its names when it would not fit)
    try { const seen = JSON.parse(localStorage.getItem('abdg-help-seen') || '[]'); if (auto() && !seen.includes(P) && !/[?&](auto|test)=/.test(location.search)) { seen.push(P); localStorage.setItem('abdg-help-seen', JSON.stringify(seen.slice(-300))); setTimeout(open, 700); } } catch (e) { /* */ }
    return true; }
  let n = 0; const tryIt = () => { if (!button() && n++ < 100) setTimeout(tryIt, 120); };
  if (!window.ABDG_sizes) load(root + 'shared/abdg-sizes.js?v=20270101b');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryIt); else tryIt();
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && box && !box.hidden) close(); });
  window.ABDG_pagehelp = { open, close, target, save, keep, clip, info, raster: (o) => raster(target(), opt(o)), svg: (o) => svgOut(target(), opt(o)).text, pngDpi: withDpi, download: down };
})();

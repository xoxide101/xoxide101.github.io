# Making books (and pots) for ABDGCraft — notes for agents

Goal: every design stays **adjustable**: it is a recipe (engine + seed + settings) inside our master SVG, so a person can load it,
right-click → Edit → ✎ Adjust (settings back in the panel, every choice pinned; change one thing and only that changes),
🖌 Touch up (the one editor, GeoCraft), then ✓ Keep (update in place) or ⧉ Keep as new, and save again.

## Best: drive our engine (recipes, fully adjustable)
Open `abdcraft/bookskins.html` (or `potskins.html`) and use the page API in the browser:

```js
// set the panel (kind, view, material, art, gilding, wear… are normal controls), or pass settings per design:
const B = ABD_bookskin;                          // B.MATS, B.ARTS, B.GILDS, B.LEATHER, B.BRIGHT, B.SIZES, B.KINDS
const r = B.render({ kind: 'book', view: 'front', mat: 1, art: 4, gild: 1, wear: 60, title: 'Odyssey' }, 1234, 'u1');
// r.svg is the master SVG with <metadata>{engine, v, seed, o}</metadata>; r.geom is the math in millimetres
ABDG_batch.more(100);                            // add 100 designs from the panel’s current settings
ABDG_batch.items();                              // [{ name, svg, recipe }]
await ABDG_batch.save({ to: 'zip' });            // SVG files + recipes.json + index.svg
```
For “various times”: vary `mat` (calf, morocco, cloth, paper, vellum…), `art` (rules, corners, ornate frame, panel…), `gild`,
`wear` (0 new – 100 old), `round`, `bands`, `tint`, `deckle`, `pages`, sizes. Seeds pick everything you leave at 0, so the
same seed with one setting changed gives the same book with only that changed.

## Photos, scans or AI pictures of real-looking books (My books)
One book = the wrap laid flat (back | spine | front) + layer maps that line up with it. Bring them as files:

| file | what |
|---|---|
| `name.jpg` | the whole wrap (or `name.back.jpg`, `name.spine.jpg`, `name.front.jpg`) |
| `name.bump.png` | height: light = raised (embossing, cloth weave); `name.height.png` / `name.normal.png` also read |
| `name.texture.png` | fine grain of the material (mid grey = none) |
| `name.gloss.png` | where it shines (white = shiny) |
| `name.foil.png` | the SHAPE of the gilding/stamping (white = stamped); the gilding setting colours and lights it |
| `name.json` | `{ "title", "mm": [w, h, thick], "cuts": [0.46, 0.54], "mat": 0–9, "gild": "photo|gold|silver|copper|blind" }` |

Or one **layered book SVG** per book (best for packs): `<svg data-abdg-book="slug" data-title="…">` with groups
`<g id="back">`, `<g id="spine">`, `<g id="front">` (each an embedded `<image>` placed side by side), and optionally `<g id="bump">`,
`texture`, `gloss`, `foil` (each an `<image>` over the whole wrap), plus a `recipes.json` listing `{ file, title, author, year,
category, mm, mat, gild }`. 💾 Export book writes this same SVG.

Missing layers are made from the photo; the material makes the texture. In code:
`ABD_mybooks.importBook(files)`, `.addBook({ wrap, cuts } | { parts })`, `.setMapFrom(id, 'foil', urlOrBlob)`,
`.setMaterial(id, 3)`, `.setGilding(id, 'gold')`, `.exportBook(id)`. In the page: My books → 📥 Book files… (a ZIP works too).

## Keeping packs
📦 My packs imports ZIPs, SVG files and folders, keeps them in the browser with their recipes, ▶ Show here redraws them as
cards (adjustable), ⬆ Keep this page / ↻ Save back stores the adjusted set again.

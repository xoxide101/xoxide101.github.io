# ABDGCraft — ABDCraft + GeoCraft, merged

**ABDGCraft** = **A**rt **B**order **D**esign + **G**eo. One studio that will join:

- **ABDCraft** (`abdcraft/`): the parametric border designer and art generator. Seed + sliders → the same picture every time (Art ID). Shape maker, Ideas, Surprise me, Kept, packs (SVG master, PNG/JPG/WebP), MATHS.md.
- **Art generator** (`artgen/`): the generator as a plugin page. It loads its engine from `../abdcraft/`, so the two folders stay side by side.
- **GeoCraft** (`geocraft/`): the geometric drafting studio. Compass, protractor, spirograph gears, curves from formulas, calligraphy brushes, symmetry, filter layers.

## Where it started (for going back)

| Part | From | Mark point |
|---|---|---|
| abdcraft + artgen | pluginscraft repo, `plugins/abdcraft`, `plugins/artgen` | tag `abd-mark-2026-12-25` (commit 7bb1e56) |
| geocraft | geocraft repo | tag `geo-mark-2026-12-25` (commit 6e80d52) |

Server snapshots of both, as they were live on the main server on 2026-12-25, are kept outside the web folder in `craft-marks/`.

The original apps stay as they are. All merge work happens here, so any step can be compared with or rolled back to the originals.

## Kept out of this repo

- `abdcraft/packs/` (purchased/stock art) and `abdcraft/abd-testpics.js` (test pictures). Both stay on the server only.
- Home network addresses (examples use 192.168.1.x).

## Merge plan (first steps)

1. Run all three side by side from this folder, unchanged.
2. One shared vector core. Both apps have their own `abd-vector.js`; compare them and keep one.
3. GeoCraft's curves (superformula, rose, spirograph, guilloché) become ABD shape families with seeds and Art IDs. ABD's Shape maker, Kept and packs become available in GeoCraft.
4. One app shell (menus, ribbon, docking), one storage layer, one launcher entry.


## Components (the plan, 2026-12-25)

Borders are made from components. Each section stays its own file, so each component can go to clip art on its own and be used anywhere:

| Component | Status | Where |
| :--- | :--- | :--- |
| Segments (strips, corners, centre pieces) | working | abdcraft (Shape maker: Strip, Corner, Centre piece) |
| Decorations (pictures, flowers, occasions, leaves…) | working | abdcraft `abd-shapes-*.js` |
| Geometric and math shapes | **new**: 11 families | abdcraft `abd-shapes-geometry.js` (GeoCraft's formulas as generator components) |
| Fonts | later (the user is working on it) | — |

Each section registers its families with `ABD_geo.addShape` (a plugin in all but name). That gives every component, with no extra code: seed + sliders, Art ID, colour/black-and-white/one ink, styles, Kept, sheets, SVG/PNG/JPG/WebP, → clip art, Surprise me and Kinds. Sections combine through Surprise me (mixed kinds), Wheel/Mixed backings and "From one art" (a component repeated as a strip, corner or centre piece).

Next: one look and feel (one shell for ABDCraft, Art generator and GeoCraft), GeoCraft's tools working on components, and each section offered as its own plugin card.

## 2026-12-25: components into borders (continuity)
- **One look**: `shared/abdg-theme.css` (ABDCraft's colours), `shared/abdg-theme-geo.css` (GeoCraft by CSS only), suite switcher `shared/abdg-suite.js`.
- **Every object → border**: Shape maker › Decoration › **✦ Border from it** makes the strip, corner and centre piece from it; Kept items are in “Pick the one art”.
- **Graph strips**: Strip › Graph (math curves): rolling wheel, guilloché, Fourier, figure eights, beats, petal row; whole periods per repeat = seamless.
- **Light pieces**: made pieces hold their object once (`<defs>` + `<use>`); frame preview the same.
- **Check page**: `qa/borders.html` (Run all checks: 1377 of 1377 objects good, 540 Graph settings seamless; whole-border sheets per section).


## 2026-12-25: Compose (clip art × geometry, in layers)
GeoCraft’s ideas as a shared engine, so every result is a component like the others (vector + its recipe):
- `shared/abdg-compose.js` (window.ABDG_compose) and the page `compose/index.html` (suite switcher: Compose).
- Layers: maths shape (polygon, star, ellipse, superformula, heart, rounded square, gear, flower, Reuleaux), art (any decoration,
  picture, Kept item or SVG file), shaped Spirograph (gear round, cross, football, pick, bar, polygon or shaped like any art; rolls
  inside, outside or along ANY outline, counted in teeth; pens anywhere; Round off for picture outlines), follow a line (stamps:
  count or gap, offset, scatter, drift, size wave, every other mirrored/smaller/pushed), fractal (grow on its own outline),
  boolean (unite, minus, intersect, exclude: true outlines), text and special characters (bundled fonts, round any outline).
- ✨ Ideas (seeded mixes of clip art and maths), ⟳ Variations, ★ Keep (goes to the Kept list → borders, sheets, packs, clip art),
  ⬇ Save (SVG with the recipe inside, only the font faces used embedded), ✎ Edit by hand, 📂 Open (recipe back from the SVG).
- Recipe ID = SHA-256 of the recipe; Art ID = SHA-256 of the SVG.
- Check page: `qa/compose.html` (300 ideas + each layer kind).
- Editor fix (abdcraft/abd-vector.js): arc flags are single characters (`a4 4 0 01-.6-8.8`); pictures with compact arcs (cloud,
  candy cane, paperclip…) were read as two points. Also exported `boolean`, `rings`, `ringPath`. The same fix is still needed
  in the pluginscraft original.

## 2026-12-25: drawing tools in the editor, brush style, font-style knockout

- **🧰 Tools in the art editor** (ABDCraft, Art generator, Compose › Edit by hand): a dock beside the art with GeoCraft’s
  Brushes (draw by hand, or turn picked lines into brush strokes), Stamps, Fractal, Symmetry (mirror / kaleidoscope, live
  or on the picked ones) and Compose (send the picked art to Compose as a layer; bring the Compose design in as shapes).
  `shared/abdg-geotools.js` loads the GeoCraft modules on first use; any page can add tabs with `window.ABD_vectorAddons`.
- **Brush style layer** (Compose): any line of any layer (shape, Spirograph, art outline, stamps, text…) re-painted with
  a natural-media brush: trace on top, or replace. Width, paint, Character (0 = calm, 100 = every flick and splatter),
  Strokes (paint each line as several overlapping strokes), hand seed. Uses `GeoBrush.styleItem` (added in this copy of
  geom-brush.js: draws one line with a brush without the editor, scaled so tapers stay in proportion; gradient ids fixed
  so the same recipe gives the same SVG). Size cap 1.5 MB a layer.
- **Knockout layer** (Compose): the font trick. Every outline of one or two layers in ONE path with the even-odd rule,
  so overlaps alternate solid / see-through like the hole in an o or an 8. Or true outlines (exclude, cut-ready), or a
  plain silhouette. Fractal layers now keep every copy’s outline for it.
- Compose follows changes made in another tab (the editor’s ⧉ Compose tab).
- Checks: qa/compose.html 300/300 ideas + 11 kinds; qa/borders.html 1377/1377.

## 2026-12-25 (later): drafting instruments, points, subtle ↔ bold, keep inside, neon patterns, blend and fade

- **📐 Drafting** in the editor’s 🧰 panel: GeoCraft’s compass, protractor, ruler, set square and offset anchors, sized to
  the art, each with a how-to (compass = a distance: circles, arcs, equal lengths; protractor = an angle: rays, turning,
  fanning copies round a pivot; ruler = straight lines; set square = 90° 60° 45° 30°). Their bar sits above the editor.
- **Points fixed** (abd-vector.js): the view keeps the canvas’s shape (no letterboxing when a panel opens), so a click lands
  where it shows (it was 12 units off, so anchors were missed and the whole path moved). One press on an anchor drags only
  it. **Break** button: handles move on their own (same as Alt+drag, works on touch); handles not in line stay independent.
- **Compose, every layer:** Subtle ↔ Bold (0 = as designed; colour, line weight, opacity), carried to the layers built on
  it; **Keep it to** another layer’s shape (inside only / outside only); **Blend** (multiply, screen, overlay…);
  **Fade** (from the centre, to the edges, top, bottom, left, right).
- **Line looks** (shape, Spirograph, patterns): solid, beads, dashes; one colour, rainbow along, rainbow per line; glow.
- **Pattern lines** layer: rings, spiral, labyrinth, maze / circuit, Hilbert curve, Koch snowflake, sunburst inside any
  shape or the whole canvas. Shape **Whole canvas** for backgrounds. The neon QA design copies the feel of the user’s
  reference picture (beads + rainbow + mazes on black).
- Checks: qa/compose.html 300/300 ideas, 13/13 kinds.
- **Keep it to several shapes** at once (tick boxes; overlapping shapes join, no holes). **Go round** on maze / Hilbert
  patterns: the paths route round the ticked shapes with a gap instead of being cut. **Bead fill** pattern (sunflower /
  golden-angle packing) for solid bead balls. Neon QA design: maze round flower, heart and star; ball kept clear of the
  labyrinth with Keep it to → outside.
- **Paint** on every layer: recolour anything (shapes, clip art, beads, text) with a straight or round gradient, a rainbow,
  a metal shine or one colour; replace its colours, tint (keeps its light and shade), multiply or overlay.
  **Colour system**: colours from a scheme worked out from Colour 1 (one colour light→dark, neighbours, opposites, split,
  three-way, four-way) or a ready set (neon, pastel, sunset, ocean, fire, ice, forest, earth, candy, gold, silver, rose
  gold, the seasons, Halloween, Christmas, vintage, black and white).
  **Texture** on every layer: grain, paper, canvas, linen, marble, wood grain, clouds, brushed stripes, speckle; strength,
  size (0 = normal), darken / overlay / lighten, seed. Only where the layer is. Ideas use paint and texture now and then.
- Shapes **Drop** and **Capsule**; Bead fill **Fill level** (a pile of beads from the bottom).
- Checks: 300/300 ideas, 15/15 kinds.
- **Paint colours along a line** (line looks: *Paint colours along each line* / *A paint colour per line*): the scheme or
  set flows along Spirographs, shapes and patterns; drawn as coloured runs of the real points, so curves stay smooth.
  **Colour 4**. **My colours** row: *My sets…* (kept in this browser), **＋ Save set**, **−** remove, **🖼 From a picture**
  (the 4 main colours by k-means; nothing is uploaded). Checks: 300/300 ideas, 16/16 kinds.
- **Gradient palette** replaces the colour menus (user’s idea): a gradient bar, **How many** colours (1–100, worked out
  along the current gradient), a colour square per stop (≤12) with ×, ＋, **Fade to** none / see-through / white /
  black (one colour + see-through = a colour fading away), and ready gradients to click (schemes from colour 1, rainbow,
  the 20 sets). Stored as `stops` (any length) + `pFade`; old pc1–pc4 / scheme designs still work.
- **Relief** on every layer: drop shadow (stickers), outer glow, inner glow, raised bevel (coins), pressed emboss; amount,
  colour, light direction. **🎨 mine** next to ✨ Ideas: ideas in my saved colour sets. My sets show as swatch chips.
- **Fix:** gradient / mask / filter ids are now unique per design (a page showing many designs mixed them up, e.g. two
  layers called H). The mix-up made a heart the user loved: rebuilt on purpose as QA design “favourite: sunset heart
  on a gold coin (keep exactly)”. Checks: 300/300 ideas, 18/18 kinds.
- **★ Starters** in Compose: the showcase designs (neon beads/mazes, drops, paint and texture, paint along a line, relief,
  the favourite coin heart) as a grid; click one to work on a copy. They live in `shared/abdg-starters.js`, which
  qa/compose.html also checks (one copy). 300/300 ideas, 18/18 kinds.
- **Colour well** on every colour setting: quick swatches (this layer’s paint colours + a basic row); the layer colour has
  **→ gradient** (Paint on, from that colour). **☆ Add to starters**: my own starters (this browser) show in ★ Starters with
  ☆ and a × to remove.
- **Starters on borders** (tested): ★ Keep in Compose → ABDCraft lists it as a corner design → Placement preview on all
  4 corners. Found: the *Pressed in (emboss)* lighting filter turns black in mirrored corner copies (negative scale).
  Added **Pressed in (soft, safe for mirrored corners)** (inner shadows); the original emboss stays for the favourite.
- Checks: 300/300 ideas, 18/18 kinds.
- **Styles from reference frames** (the art can be anything; the arrangement is the style):
  - **Follow a line**: *Start at* + *Part of the line* (accent clusters: corner bunches, a spray on a ring),
    *Taper* (thins towards the ends), *Fade jitter* (watercolour depth), *Twin* (mirrored / turned / all four ways).
    *Start at* also shifts a full run round a ring (sprays between chain circles).
  - **Pattern lines**: *Wavy lines* and *Wavy lines top and bottom* (a staff: a path for notes, hearts…; Wave height,
    Waves across, Fan out), *Tile mosaic* (rounded tiles fading out across, colours along a gradient), *Jigsaw puzzle*.
  - 9 new **★ Starters** (`style: …`): ring with accent groupings, square frame corner bunches, hearts on wavy staffs,
    music notes on a staff path, mosaic tiles, jigsaw heart, art nouveau rings + circle chain + corners, calligraphy
    flourish frame, palm fronds from the corners.
  - **✨ Ideas** mix them in: new ops *accent* (gold/line ring or square + clustered stamps, ghost layer behind) and
    *staff* (wavy lines + stamps riding them); 35% of Follow layers become clusters; patterns include tiles and jigsaw.
  - Note: deco `v` settings are slider positions (−100…100, 0 = normal), not values.
- Checks: 300/300 ideas, 27/27 kinds.
- **Paw prints & tracks** (new maker, `abdcraft/abd-shapes-paws.js`, group *Animals & tracks*): dog, cat, big cat, bear,
  rabbit, raccoon, mouse, bird, duck, deer, horse, human foot, elephant, dinosaur, frog; one print or a walking trail
  (Prints, Trail width), claws on/off.
- **Hands & gestures** (same file, group *Hands & gestures*): open palm, wave, fist, thumbs up/down (side-view fist),
  point, peace, OK, rock on, call me, stop, high five, fist bump face on (knuckles to you, arm going away), praying,
  handshake, fist bump (two fists); Curl closes any hand towards a fist; 7 skin tones; sleeve; left hand.
- Both have **Style**: 1 clip art · 2 soft realistic (shaded, soft shadow) · 3 pen sketch (old-master sepia ink,
  doubled lines, cross-hatching) · 4 bold fluffy fur edges (paws, puppy prints) / bold ink (hands).
- **Flower pile**: Follow on a *Bead fill* pattern puts one stamp on every bead (a pile from the bottom up: Fill level).
- New starters: flower pile under a gold ring, paw trail on a wavy path (+ cat paws round a heart), ring of hands
  round a handshake, ornate corners + mid-side sprays on a double frame; palm fronds longer.
- Checks: 300/300 ideas, 31/31 kinds.

## 2026-12-25 — drawings, compass & sundial, art as corners
- Hands: **Build › drawn** (anatomical, back of the hand: three tapering joints, knuckles, nails, creases) is the default; **Style 5 drawing** (pen and ink: thick-thin broken lines, contour shading) for hands and paws. Drawing, sketch and soft styles skip the engine gloss (`noLight`).
- New shape **Compass & sundial** (Geometry & maths): 8 looks — classic, classic nautical, modern, modern heading dial, sundial, engraved pen drawing, ornate (beaded ring, scrolls), ornate gold (scalloped). Round or square frame, compass or sundial (any look), all picked by the seed in the generator. Sundial hour lines are true for a latitude; the gnomon’s shadow shows the hour.
- ABDCraft: picture group **Art: corners & centres** (66): whole compasses and sundials for any spot, corner fans (a quarter rose opening from the corner; `artc-` pictures mirror into each corner by themselves), half-sundial arches for side centres, drawn hands, paw prints.
- Compose starters: engraved compass rose with accent sprays; sundial on a gold coin.
- **Drawing look** for every shape (beside Flat, Inked, Shaded, Realistic): paper-light colour, sepia pen edge, soft hatch, slight hand wobble. In the Shape maker, the generator’s Style list, the Maths window and pack names (recipe code l=drawn).
- Art: corners & centres: paw trails walking in from each corner (5 prints) and along the sides (3 prints).

## Dividers (ABDCraft › Border › Dividers)
- Decorative lines across the page anywhere — top, middle, bottom, left, right, down the centre, or any % — that stop short of the corners: they **taper** (pieces shrink to the ends) and **fade** into the blank space (a gradient mask).
- 11 styles: swell rule, double rule with diamond, beads, wave scroll with curls, vine with leaves, art deco steps, centre fleuron with flourishes, dashes, hearts, dot-dash-dot, any picture along the line.
- Per divider: where, length, shift (0 = centred), size, taper, fade, colour, "and the other side" (mirror). 8 ready sets (title and footer rules, chapter break, letterhead, side vines, hearts, art deco without corners, beads all round, wave scrolls). Saved in the design as `S.div`; undo works.
- Generator: new sections **Hands, paws & tracks**, **Compass, sundial & corners**, **Dividers & rules** (the `divider` shape: 10 styles, 1–3 rows, taper, fade; drawing shared as ABD_divart in abd-shapes-dividers.js). Compass **Cut**: whole, corner fan, half arch. Surprise me now also picks the Drawing look.

## Tool check (qa/tools.html): every tool on every object
Run every check (or `qa/tools.html?run=1`; `&only=shapes,pieces,compose,geo,extras` for parts) makes and validates about 25,000 pictures in about 2 minutes. Each is checked for valid SVG, bad numbers (NaN, undefined, empty paths), `url(#…)`/`href="#…"` pointing at ids that exist, and no id shared by different things. On top of that:
- **Shapes:** every family in all 5 looks plus black-and-white and one ink; every slider at both ends; parts drawn in their order, and each part switched off on its own (the others stay).
- **Segments, corners, centre pieces:** every family, filled and not, with every slider at both ends.
- **Compose layer tree:** every starter and 60 ideas. Layers come out in recipe order, each once and never nested, and hidden or off layers stay out. Every layer kind runs with every setting; every modifier (blend, fade, paint and paint how, schemes, texture, relief) runs on every layer kind and has to land on that layer; keep inside/outside runs on every pair of layers.
- **Art on geometry:** every family as stamps following a shape and as centre art.
- **Dividers** in every style at the taper/fade extremes, and every **border corner/centre art** icon.
Fixed by this run: blank shading paths on small paw prints in the drawing style; single-ring flowers (cosmos, anemone, sakura, clematis) broke when the Petal rings slider went up because they had no ring step; a blank shading path on a botanical leaf; strips, corners and centre pieces made without a colour now use the usual ink; a boolean with nothing left (the outlines don’t overlap) draws nothing and says so. `ABD_geo.fams(kind)` lists the families of a kind.

## 2026-12-25 (night): deeper variety: tree picker, looks as ticks, art styles, photo-style objects, 30+ per category
- **Generator picker is a tree** (sections › subjects › items, with thumbnails): click one, Ctrl+click to add, Shift+click for a run, tick boxes on any level, find box, arrow keys, double-click opens the item in the Shape maker. In the side panel it sits inline; on the ribbon it opens from 🌳 Pick….
- **Looks are ticks** (any number): Flat, Inked, Shaded, Realistic, **Photo** (new: lit like Realistic with a soft photo finish), Drawing, Black and white, One ink. Each piece made takes one of the ticked looks.
- **Art styles** (ticks) on top of any look: watercolour, pencil, charcoal, engraving, oil, pastel, vintage, poster, neon, glass, photo. Plus **Irregular** (hand-drawn wobble), **Round** (softens every corner) and **Proportion** (wider or taller, rectangles from squares), with "Vary each". The same Finish row is in the Shape maker, and recipe codes carry it (`fx=art.watercolour~wobble.20`).
- **Carved pumpkin faces:** the eyes and mouth are now cut holes: you see the thick flesh wall below the cut and the candle glow inside, not a raised bevel.
- **New object makers with depth** (gradients that follow the form, contact shadows, glints; plain in Flat/Inked/B&W):
  - Turned ware (38 kinds: vases, jars, bottles, glasses with wine/champagne, teapots, candles with flames, lanterns, chess pieces, cakes…; 12 materials)
  - Orbs (43: sports and pool balls, planets, moon phases, sun, fruit, pearls, snow globe, disco ball…)
  - Gems & jewels (13 cuts × 12 stones, plus rings, pendant, earrings, tiara, crown, brooch, pearl necklace)
  - Butterflies & insects (14 species with real patterns, plus bee, ladybird, dragonfly, scarab, firefly)
  - Sea & shore (27)
  - Sweets & bakery (25)
  - Lights & celebrations (27: fireworks, balloons, menorah, diya…)
  - Buildings & places (24, day or night, snow)
  - Shared depth kit: `abd-objkit.js`.
- **Presets** (`abd-presets.js`, `ABD_geo.addPreset`): about 750 named items made from the makers. Every kind gets its own item, and the thin families get named versions of their own choices (hand gestures, paw animals, compass looks, divider styles, fills × shapes, every geometry kind, document types, ghost moods…). The generator never wobbles a preset's fixed settings.
- **Sections:** 10 new categories (Kitchen & tableware, Fruit & vegetables, Gems & jewels, Space & sky, Sea & shore, Butterflies & insects, Sports & games, Lights & celebrations, Buildings & places, Sweets & bakery). Occasions has 13 more holidays (New Year, Birthday, St Patrick's, Hanukkah, Diwali, Lunar New Year, Thanksgiving, Independence Day, Graduation, Eid, Mother's Day, Father's Day, Baby shower). There are 128 subjects in all, and every category has 30 or more items. Sections can name a preset list with `list:NAME`.
- **Tool check:** the Photo look added; a new Finishes part (every art style on 8 families, plus wobble, round and proportion); the generator check (30+ per section, every entry a real shape). Presets get three looks each, since they share their maker's code.

## 2026-12-25 (late): line-art masters (994 colouring-page drawings)
- **New picture file `abdcraft/border_icons_lineart.js`**, loaded after border_icons2.js in every page. It holds 994 black-line drawings (colouring-book style), made from a 1,000-drawing line-art set by `qa/lineart-import.py`:
  - **sorted:** each drawing goes into "Line art: <group>", where the group is that of the picture it was drawn from (Holidays, Office, the months, Home…; 28 groups, 355 subjects);
  - **near-copies dropped:** 6;
  - **labels fixed:** "Turned ware 1" was a light bulb, and "Orbs 1" a moon;
  - **renumbered:** numbers restart per subject, e.g. "Coin (line art 3)";
  - **smaller:** lines simplified (points within 0.6 px of the 600 px master dropped) and scaled to 24 × 24. The file went from 3.3 MB to 1.15 MB with no visible change.
- **Full pictures:** each drawing is a picture and a picture family (Shape maker, strips, corners, sheets, packs). Lines are `class="k"`, so they stay black in line-art output.
- **Generator section "Line art (colouring pages)":** one subject per group. The Pictures section keeps only the coloured pictures.
- **To re-run with a new set:**
  - get the fam → group map from the app (`ABD_picvary.famOf` + `CAT`);
  - run `python -I qa/lineart-import.py <set folder> <map file>`.

## 2026-12-25 (late): pictures follow the Look (Flat, Inked, Shaded, Realistic, Photo and Drawing now differ)
- Before, picture families took their finish and lines from the seed and ignored the Look, so the looks only differed by the general bevel and looked almost the same. Now, in colour, the Look decides unless you set the Finish or Lines slider yourself:

  | Look | Lines | Light |
  |---|---|---|
  | Flat | none (details in a darker shade) | plain |
  | Inked | bold black (1.7×) | plain |
  | Shaded | its own ink | one soft light across the picture |
  | Realistic | thin, a darker shade of each colour | each part rounded on its own: highlight and dark rim |
  | Photo | thin, a darker shade of each colour | harder light, tight highlight, deep shadows, warm top and cool bottom |
  | Drawing | fine sepia pen | paper wash, hatching on the shadow side |

- The light is a separate layer cut to the picture's shape (`lightLayer` in abd-picvary.js), so it sits over any colours. The seed's colour treatments (ombre, metallic, glitter) stay.
- The general bevel is off on the picture itself; the backing keeps it, and so do the Realistic/Photo drop shadows.
- Shape maker › Styles row: added the Photo and One ink tiles (8 tiles).

## 2026-12-25 (late): line-art set 2 (2,000 drawings from Tabler Icons + Lucide)
- **New picture file `abdcraft/border_icons_lineart2.js`** (keys `l2-…`), loaded after set 1. It holds 2,000 different drawings: 1,666 from Tabler Icons 3.62 (MIT) and 334 from Lucide 1.96 (ISC). Their licence texts are kept with the pictures in `abdcraft/licenses/`, and the file header credits both.
- **Sorted by the words in the name:** `NAME_RULES` in `qa/lineart-import.py`, where the first matching rule wins. Group names are shared with set 1, so both sets fill the same groups. New groups: Weather and sky, Animals, Sports and games, Music and film, Buildings and places, Clothes and style, Health and science, Screen and app icons (305 interface icons kept apart). Only 3 drawings fell to "Things".
- **Generator section Line art (colouring pages):** 2,994 items in 37 subjects.
- **One import tool for both kinds of set:**
  - `qa/lineart-import.py family …` sorts by the picture a drawing was drawn from (set 1; it rebuilds byte for byte);
  - `qa/lineart-import.py name …` sorts by the words in the name (set 2 and later).
- **Page weight:** the two line-art files add about 2.6 MB to each page load. If that's ever too slow, they can load on demand.

## 2026-12-25 (evening): the art library as a local SQLite database
- **`qa/art-db.py`** builds `data/abd-art.sqlite` from the line-art sets and the built-in pictures, using the same sorting as the app files. It runs in about 6 s.
  - It holds 3,380 drawings in 65 groups and 2,252 subjects, with 2,089 search words.
  - The layout is relational: small id tables for licence, source, set, group, subject and word; `drawing` points at them; search words are a link table (`drawing_word`).
  - Masters are stored once, by SHA-256. A drawing that turns up in two sets is kept once.
  - Search uses FTS4 (whole words and word starts), plus LIKE on the word list for any part of a word. It's FTS4 because the browser's sql.js has no FTS5.
  - Re-running updates rows in place (upserts) and drops drawings that left a set. Everything runs in one transaction, then the file is compacted.
  - There are two views: `v_drawing` (everything joined) and `v_group_counts`.
- **Two files:**
  - `abd-art.sqlite` (19.8 MB): the full masters (600 × 600 line art). It stays on this PC.
  - `abd-art-web.sqlite` (6.4 MB): everything except the master SVGs. This is the one the browser loads.
  - `data/` is not in git. Rebuild it with `qa/art-db.py`.
- **`abdcraft/abd-artdb.js`** opens the database in the page with sql.js (copied from NetCraft into `abdcraft/vendor/sqljs/`, MIT).
  - It's fetched once and then kept in this browser (IndexedDB). A newer file on the server (a new `built` stamp) replaces it; offline, the kept copy is used.
  - Your own ★ stars and tags (`mine_fav`, `mine_tag` + `mine_tagname`) are saved in the browser and carried into a newer file.
  - It offers search(), groups(), inGroup(), get(), tag(), fav(), sql() and export().
- **`abdcraft/artdb.html`, the Art library page** (linked from the start page):
  - search, group list, grid, a detail panel (source, licence, master hash), stars, tags and Save .sqlite;
  - it fits narrow windows;
  - measured: opens in 50–125 ms, searches in about 2 ms.

## 2026-12-25 (night): generator page, Shape maker and Kept window: zoom, ribbon, status bar, full-screen editing
- **How many** now goes up to 2,500 and 5,000, and Kept holds 5,000. A 2,500 run took about 3 s.
- **Generator page:**
  - A sticky **ribbon** over the pictures, working on the selected piece: Edit (✎ Edit, ✏ Points, ℹ Recipe, 🔬 Maths), Modify (✦ More like it, ⬇ Save, 🗑 Remove), and View (🔍 zoom).
  - A **status bar** along the bottom: kept, showing, selected, zoom, messages.
  - Click a picture to select it, double-click to edit it, right-click for its menu (✎ Edit, recipe, maths, more like it, remove). The page has its own small menu because the border designer's menu() isn't loaded there.
- **Zoom** (`ABD_gen.zoomCtl`): − slider ＋ and Ctrl+wheel, from 60 to 480 px, remembered per grid. It's on the generator page and in the Kept window, which also has a ⛶ full-screen button.
- **Shape maker:**
  - preview zoom: the wheel zooms where it points, − ＋ Fit, drag to move, double-click for 400%; it stays put when the piece redraws;
  - a **⛶ Full screen** button, remembered, with a taller view.
- **The hand editor (✎ Edit)** now fills the whole screen.
- **Fix:** the generator page didn't load `abd-fit.js`, `abd-styles.js` or `abd-import.js`. That caused "check failed: reading 'defaults'", and ✎ Edit failed silently. The check now also copes when the fitter is missing.

## 2026-12-25 (night): the Space section, plus search in Kinds, Kept and the gallery
- **abdcraft/abd-shapes-space.js** adds four makers, each kind a named item in the generator (presets in abd-presets.js, lists `space-*`):
  - **Planets & moons** (29 items): the 8 planets, the Sun, the dwarf planets/plutoids (Pluto, Ceres, Eris, Haumea, Makemake) and the big moons (Moon, Io, Europa, Ganymede, Callisto, Titan, Enceladus, Phobos), plus views (Earth at night, half and crescent moon, Saturn's rings open or edge-on…). The features sit on a real sphere, so *Spin* turns them; *Night side* moves the shadow; *Tilt* angles the rings; *Atmosphere* sets the glow.
    - **Earth** uses real coastlines (about 900 lon/lat points, split into 2° steps so they bend round the globe). It has biomes (forest, desert, highland, tundra, ice), shallow sea along the coasts, cloud streaks along the wind belts with spiral storms, a blue rim of air, and city lights on the night side.
    - **Moon:** the real maria (Procellarum, Imbrium, Serenitatis, Tranquillitatis, Crisium…) and ray craters (Tycho, Copernicus, Kepler, Aristarchus).
    - **Mars:** Syrtis Major and the dark regions, Hellas, the Tharsis volcanoes with Olympus Mons, Valles Marineris and the polar caps.
    - **Jupiter's Red Spot, Neptune's dark spot**, Saturn's rings behind and in front of the ball.
    - Planets use matt shading: limb darkening, with no gloss.
  - **Asteroids, comets & meteors** (17): Vesta, Pallas, Hygiea, Eros, Ida with Dactyl, Gaspra, Bennu, Ryugu, Itokawa, Psyche, Apophis and Arrokoth by their real shapes; any asteroid; a comet with dust and ion tails; a meteor, a meteorite and the asteroid belt.
  - **Galaxies, nebulae & stars** (22): spiral, barred, elliptical and Andromeda galaxies, a nebula, the Ring nebula, a black hole, a star cluster, a pulsar, a supernova, the solar system, 5 constellations, a starfield and the Milky Way. Each can have a dark round or square sky, or none (the colours deepen so they show on white).
  - **Spacecraft & astronauts** (18): retro rocket, Moon rocket, steel starship, shuttle, capsule (also on parachutes), space station, satellite, Mars rover, lunar lander, flying saucer, deep-space probe, space telescope, astronaut. *Engines* sets the flame length.
- The generator's **Space & sky** section now has the subjects Planets, The Sun, Dwarf planets, Moons, Asteroids, Comets & meteors, Galaxies, Nebulae/stars/black holes, Constellations, Spacecraft, Astronauts, plus the older sun/moon and stars.
- **Search:**
  - **Kinds for Surprise me** has a search box. It matches section and subject names and the names of the items inside, so *pluto* finds Dwarf planets. *✓ Tick shown* ticks the results.
  - The **Kept** window and the **generator page gallery** filter kept pieces by name and show the count found.
- Checks: 90 space items × 8 looks with 0 errors; tools QA finishes and extras 528/528.

## 2026-12-25 (night): square backgrounds for everything
- Every shape maker without its own sky or backing now has a shared **Background** setting (abd-geo.js): none, circle, square, rounded square, square tile with a border, circle badge with a ring, or plaque with cut corners. **Background tone** (0 in the middle) runs from darker on the left to lighter on the right.
  - It is drawn behind everything and doesn't turn when the picture leans.
  - It is tinted from the shape's own main colour. Space shapes get a starry night blue instead.
  - In black and white it is a white tile with a line; in one ink, an outline.
- Space's own night sky adds a rounded square (Night sky 3). The geometry Backing adds a hard square (Backing 5).
- **Generator Backing** (beside How many) now works for shapes as well as pictures. The new choices are Square, Square tile with a border and Plaque; Coin and Tile also give shapes a circle or rounded square. Galaxies and geometry take the choice in their own sky or backing setting. The tone isn't jittered by the generator's variations.
- Fixed: line art in one ink drew white lines, so it was invisible without a filled badge. Pure line art now draws in the ink colour.

## 2026-12-25 (late): Famous paintings (100, from Freebuff’s tracings)
- New Shape maker family **Famous paintings** (`abd-shapes-painting.js`) and a generator section of the same name: all 100 by name (The Great Wave, The Starry Night, Mona Lisa, Girl with a Pearl Earring, The Scream, The Kiss, Hunters in the Snow…) plus one family per style.
- **Styles:** colour painting · thin lines (colouring page) · colour with thin lines · soft wash with lines · coloured outlines · duotone with lines · poster in fewer colours. In one ink or black and white every style becomes the line page.
- **Change it:** line weight (0 = the thin line), line colour (the Lines layer), hue, colourful, lighter, fewer colours, fit (whole, or fill the square), plus the shared Background (square, tile…).
- **Cleanup** (`qa/paintings-clean.py`): the traced ink layer was scribbly edge noise, so it is dropped. The colouring page comes from the colour regions instead: white regions with a fine outline, drawn in stacking order, so each upper region hides the edges under it and only the true region edges show.
- **Data:** `abdcraft/paintings/<key>.js` (one per painting, about 0.8 MB, palette + regions, one decimal) and `paintings/index.js` (titles). They load when a painting is first used, by a script tag, so file:// works too. They are not in git (gitignored, rebuilt with the script); they are deployed to the server. The cleaned SVG masters (colour + line) are in `data/paintings`.
- **As painted** (style 1, the default): the painting is shown as intended. The colour areas blend softly, with a little brush movement and canvas grain, from an SVG filter at draw time. The vector shapes underneath are never changed (kept like an SVG photo). Brushwork: 0 = as painted, −100 = flat areas, + brushier.
- **Frame:** none, thin black, gilded gold, dark wood, white mat, ornate gold with a mat; it fits the painting’s real proportions; one ink / black and white draw it as lines.
- **Kept faithful in the generator:** Surprise me no longer jitters a painting’s style, colours, lines, fit, brushwork or frame (only the painting choice varies in the style families).
- **🔍 View full size** (right-click any kept piece › View it, in the art generator and the Kept window; and the ⛶ button by the Shape maker’s zoom): the whole window, scalable SVG, wheel/± to zoom where the pointer is, drag to move, double-click to fit, ◐ light or dark checkerboard. Beside it: look, colour mode, finish (strength, irregular, round, proportion) and every setting, drawn again as you change them. From the gallery: 💾 Save over it, ＋ Keep as new, ✎ Shape maker; from the Shape maker: ✓ Use in the Shape maker.
- **Generator:** paintings get no random finish, look or colour mode any more (those made the torn edges and black blocks).
- **Viewer controls:** every setting has a slider and a box to type in (or arrow keys). The **Units** choice shows real values (min … max, decimals kept: hue −180…180°, painting 1…100…) or all as −100 … 0 … 100; double-click = back to the base. **↺ Original** puts every setting back to the base, no finish, colour (a painting: as painted, flat look).
- **Paintings, new:** **Line hint** (a fine dark (+) or light (−) line round the painted shapes to bring them out, without changing them), **Stroke depth** (each brush stroke raised (+) or pressed in (−) from its own light and dark, like thick paint), **Puzzle** (jigsaw cuts; − pulls the pieces apart). The **Look** menu now does something on a painting: Inked = dark hint, Shaded/Realistic = depth, Photo = depth + light hint, Drawing = paper colour + sepia lines.
- The painting's key for Line hint is `hint` (`edge` is the engine's own Outline).

## 2026-12-25 (night): Artist’s drawings
- New picture set **Artist drawings** (`border_icons_artist.js`, made by `qa/artist-draw.py`): masters drawn as art, in two renderings from one geometry: **photo** (tonal layers, fur or foil, light and shadow, catch-lights, a soft ground shadow) and **drawing** (sepia ink, watercolour wash, hatching on the shadow side). First: Groundhog, Party popper. They join every look, badge, background and the generator like any picture.
- In black and white or one ink, an artist picture uses its own ink drawing (ink lines in ink, washes white) instead of outlining every fur stroke.
- Next: more subjects through the art review (the flat clip-art masters first).
- Artist drawings, round 2: Jack-o’-lantern (glowing carved face), Cupcake (pleated wrapper, piped frosting, cherry, sprinkles), Gift box (three-quarter view, ribbon, bow), Balloons (glossy, tied), Snowman (scarf, top hat, twig arms), Dog paw print (fluffy coat round leather pads), Credit card (chip, tap mark, embossed numbers, no brand). The script has a shading kit (body(): photo = dark edge / mid tone / lit side / shine; drawing = wash + hatching on the shadow side + ink), so new subjects are short.
- Ink modes judge a wash light or dark by its real brightness.

## 2026-12-25 (late): Artist renderings made by the app, on anything
- New `abdcraft/abd-artist.js`: the Artist-drawings shading kit done by the app on ANY picture or shape, part by part (filters only see the whole picture). **Artist: photo**: each part clipped to itself gets a darker base, its colour shifted toward the light (a shadow crescent that follows any outline), a lit core and a shine. **Artist: drawing**: each part becomes a wash with an ink outline and pen hatching on its shadow side (whole part and cross-hatched when dark). Same input gives the same output and ids.
- Two new finishes, so it is everywhere finishes are: the Shape maker Finish menu, the generator’s Art styles ticks (tick them, Make or Surprise me, and the whole batch comes out as artist versions), the viewer, and Compose (kept pieces carry their finish). The Amount slider sets how strong.
- 2–14 ms a picture. Pure one-line line art is left as it is (no areas to shade).

## 2026-12-25 (later): rebuilt masters
- **Rebuilt in place:** Groundhog, Party popper, Cupcake, Snowman, Paw, Credit card and Handshake now use the artist masters, so every family, look, generator batch and border made from them gets the better art. The old drawings stay as “<name> (classic)”. Ink modes use each master’s own ink drawing (`window.ABD_REBUILT`).
- **New hand masters** (photo + drawing): Thumbs up, Open hand (finger joints, palm lines), Fist bump face on (knuckles, the middle bones facing you, thumb across, impact lines), Handshake (two sleeves, back of one hand, the other’s thumb over the top, fingers wrapping under). **New prints:** Cat paw print, Paw trail (lean shaded prints walking). Dog paw fur thinned (160 → 82 KB).
- Artist and rebuilt pictures keep **their own colours** by default (Colours normal = 1); colour schemes still on the slider.

## 2026-12-25 (night): Originals export, hands style 6
- **🖼 Originals** (Generate › Make, and the art generator’s top row): every picture (3,417 master drawings, untouched) and every shape (846, normal settings, randomness 0, seed 1, no finish; one look chosen for all) exactly as made. **Step 1: the preview sheet**: shown in the window (category, search) and saved as one SVG with names and IDs. **Step 2: the files**: ZIPs of 200, each with its own preview sheet, every original as the SVG master (whole pixels per unit, 2400 px), PNG (see-through) and JPG (white) drawn from that SVG, and manifest.csv / manifest.json with each SVG’s SHA-256. Same original → same file and hash every time. `abdcraft/abd-originals.js`.
- **Hands: style 6, artist photo** (now the normal): real skin, every part shaded toward the light (clipped shadow crescent, lit core, shine), nails with a gloss, creases in darker skin. Styles 1–5 unchanged.

## 2026-12-25 (night): the full editor works from our art (◧ Source in Drafting)
- **◧ Source** (Drafting / GeoCraft top bar): open any picture or shape onto the canvas as a **live piece** (search by name; presets like Ornate gold compass are there too). Our art engine loads the first time the panel opens, so GeoCraft stays quick without it.
- **📐 Form ⇄ 🖼 Drawing:** Form shows the original beside what your settings make, the look, colours, finish and every setting (0 = the original; each label shows the real value). A change redraws the piece where it now stands (moved or sized). Drawing lists its parts to pick, ✎ Edit points (Direct Selection), ◌ Ghost of the form (the original laid over it, faint and locked, to trace), Detach (plain shapes).
- **Editable parts or kept whole:** soft-shadow filters keep parts whole (they move and size, points locked); ✎ Editable parts lifts the filters so every shape is a path. Remembered when the piece is redrawn.
- **Hand edits are safe:** after editing points, a Form change first keeps the edited drawing as a hidden “(hand-edited copy)” layer.
- **🧪 Overlay test:** your image (or a test picture) under or over the art: order, 16 blend modes, opacity, image filters (black and white, sepia, warm, cool, high contrast, soft focus, faded, negative) plus brightness, contrast, saturation; the art’s finish and look. ⤓ Place in the drawing puts the result on the canvas as one object (image kept inside as data).
- **Open from elsewhere:** the Shape maker’s ◧ button (beside ⛶) and right-click on a kept piece › ◧ Open in the full editor (new tab).
- Fixes found on the way: GeoCraft’s inside-drag “move” took over Direct Selection (points inside groups could not be dragged; now points win, and Direct Selection never body-moves); editor API gets `getTool()`; art gradients drawn in their own units now keep their place on the canvas (each element’s real transform is built into its own copy); pictures start from the seed closest to the master (the normal seed picked a blended variant); paintings redraw once their data has loaded.
- **Drafting tools, first test pass** (log in `qa/TOOL-TESTS.md`): one angle rule everywhere: whole degrees, Shift = the ticks (protractor 5°, turns 15°), Alt = free. Protractor rim rays snap and the hover arm shows the reading first; Copy Step and Sweep Fan turn the way the scale reads and name each ray by its angle. Compass radius whole px (Shift 10 px), a Start° box, R up to 2000. Ruler and set square turns snap too.

## 2026-12-26: Art generator page, formal layout; overlays, line weight, four art styles
- Page: a File · Edit · View · Make · Help menu bar; the ribbon in two compact bands: Make as picture buttons (Shape maker, Surprise me, Kinds, All kept, Originals) · Looks · Art style & shape · Overlay effects, then Sections in 3 rows of icons with Options, Saving and Maths beside it. The Kept strip is gone (the big gallery is the kept view). Zoom moved to the status bar: −, slider, ＋, Fit (largest size that fits every shown piece), 1:1; Ctrl + wheel still works. View › Ribbon on / off.
- Engine (abd-geo.js finish): fx.line (−100…100, 0 = as drawn, − to a fifth, + to 2.5×) scales every stroke; fx.ov + fx.ovAmt overlay effects (film grain, paper, canvas, linen, crackle, print dots, vignette, dome light, emboss, gold foil) inside the art’s outline; new art styles woodcut, ink wash, stained glass, gouache. ABD_geo.overlays().
- Generator: Options › Lines (default −40 = thinner lines for finer detail), Overlay effects group (tick several, Amount), recipe codes carry ov/line; the Shape maker has Line weight, Overlay and Overlay amount for one piece.
- Viewer / edit window (later on 2026-12-26): Inner lines (was Line weight), Outer line (an outline round the whole silhouette: + dark, − white sticker edge), Drop shadow (strength) with two small dials: a compass for the direction it falls (0° N, 90° E; Shift = 45° steps) and a knob for the distance; double-click a dial for its default (135°, 35). Engine fx.lineOut, fx.shadow, fx.shAng, fx.shDist.
- Drop shadow retuned: slider 0–100 (not zero-centred: 0 = none); 100 = deep, nearly black (opacity to .95, crisper blur); distance 100 = a fifth of the width; the shadow has its own wider filter area and the picture’s frame grows on the side the shadow falls, so it is never cut off.
- Finishes fixed after a side-by-side test on paintings, an artist picture (groundhog photo), a see-through flower (rose) and shapes: Pencil and Engraving laid their line screen over a fixed 200-unit box (paintings are far bigger, so most of them went solid black) and used a hard threshold (blobs); both now fit the art’s own box and shade smoothly (dark × lines), pencil with cross-hatching in the darks and lighter edges, engraving cream and ink with cross lines in the darks. Screen print: softened first and 5–6 steps (3 steps flipped browns to green and red). Woodcut: softened, 5 steps, less ink. Artist photo/drawing: parts already painted with gradients are left as they are (a flat copy over them made a ghost), see-through layers are not darkened or hatched (stacked, they went black).
- Generator: artist pictures and rebuilt masters keep their own colours. The variety nudge moved every setting by up to ±30, Colours included (13 steps, so it wasn't skipped like small step settings), which turned brown groundhogs olive green. Colours is left alone now when a picture’s normal is its own colours; other pictures still vary.
- ONE EDITOR FOR EVERYTHING (shared/abdg-editor.js, on every page): every Edit in every part (ABDCraft pieces and pictures, imports, Transmute, the Shape maker’s editor button, the Art generator, Compose) now opens GeoCraft itself, full screen over the page, with all its tool sets; Save hands the art back to whatever asked, as the old small editor did (that one stays as “Quick editor”). “Open in the full editor” (viewer, Shape maker, kept pieces) uses the same overlay with the live piece (Form ⇄ Drawing) instead of a new tab; “Keep it” adds the result to All kept, trimmed to the art, its recipe marked as edited by hand. ⧉ Group preview: the piece live beside what it goes with (a segment in a row, a corner at four corners, the whole current border in ABDCraft, any group a part passes in). Editor fixes found on the way: art read into GeoCraft kept its lines at their drawn width when it was scaled (a 24-unit icon at ×6 came back hair-thin); lines now scale when art is read in (hairlines still keep their width when you size shapes on the canvas). Shapes with their own filter, clip or mask are kept whole instead of losing the effect (both editor copies).
- Golden growth for plants (golden angle 137.508°, golden ratio φ = 1.618, Fibonacci counts). New “Golden growth” setting (100 = standard, 0 = the old even look) on every flower from above, the stem flower and the tree from above. Flowers with many rings (rose, peony, dahlia, marigold, mum, camellia, lotus, lily…): every petal 137.5° round from the last, a little smaller each time, so the rings run into one spiral; petal counts snap to Fibonacci numbers. Single whorls (daisy, sunflower, gerbera, cosmos…): even places, sizes in golden-angle order. Poppy and hibiscus keep even rings; anemone, clematis and tulip keep their 6 / 3+3 (golden 40: size order only). Leaves behind flowers come round at 137.5°, later ones smaller. Stem leaves: gaps shorter by 1/φ going up, side and length from each leaf’s 137.5° turn round the stem, upper leaves smaller. Tree from above: main branches 137.5° apart, higher ones shorter, each branch 1/φ of the one before, filler clumps on a sunflower spiral. Leafy tree: Shrink 62 (1/φ) and Spread 34° (¼ of the golden angle) as standard. Seed heads already used the golden angle. Recipe codes for plants made before this now redraw with golden growth unless it is set to 0.

## 2026-12-26 — Flower forms, succulents, Originals only
- Bloom engine (Flowers from above) learned the botanical forms from the user's reference charts: **Two-sided** (zygomorphic vs radial), **Pinwheel** (frangipani/periwinkle twist), **Eye** (a second colour at the petal base, the bee bullseye), **Nectar lines**, a **clawed** petal shape (unguiculate), and two centres: **trumpet crown** (coronate, daffodil) and **tube throat** (salverform/funnel).
- 23 new kinds: carnation, ranunculus, spider mum, pompon, cornflower, daffodil, periwinkle, frangipani, mandevilla, desert rose, geranium, violet, pansy, orchid, azalea, wallflower (cruciform), buttercup (cyathiform), black-eyed Susan, magnolia; succulents and cactus from above: spiral aloe, echeveria, agave, barrel cactus (golden-angle rosettes).
- Art generator main grid: **🖼 Originals only** shows each subject in Kept once, exactly as made (normal settings, seed 1, no style/finish/effects); **⤓ Save originals** saves them unmodified in one click (SVG master, PNG, JPG, preview sheet, manifest with SHA-256).
- Roadmap for the rest of the plant references: qa/PLANTS-ROADMAP.md.
- **Houseplants from above** (new engine, group "Plants from above"): leaves from the centre on the golden spiral, young ones smaller in the middle; leaf kinds oval, lance, heart, monstera (real slits and holes), round (pilea), sword, frond, hand, arrow; patterns: stripes, coloured veins, blotches, edge band, speckles, centre band, feathering, cross bands; pot and soil. 16 kinds: monstera, calathea, rattlesnake plant, snake plant, pilea, ficus, fern, aglaonema, caladium, alocasia, fatsia, hosta, spider plant, croton, dieffenbachia, banana.
- **Balance** (user: plants leaned to one side): golden growth made the first parts biggest, so the weight bunched on one side; each plant (and each flower ring) is weighed and the heavy side shrunk; the **Balance** slider (default 70) keeps some natural lean (user: "in nature there is always an off balance").
- **Flowers from the side** (new engine, group "Flowers from the side"): the corolla forms from the botanical charts (cup, bell, funnel, trumpet ± crown, tube, urn, calla), Tilt 0 up → 180 hanging, sprays up an arching stem (alternate by the golden angle or all on one side) with drooping stalks and buds at the top; sepals (calyx or long fuchsia sepals), freckles, stamens, leaves. 16 kinds: tulip, magnolia, crocus, rose bud, campanula, bluebell, lily of the valley, heather, foxglove, salvia, morning glory, petunia, lily, daffodil, fuchsia, calla.
- **Potted plants and bushes** (side view): ground or terracotta / modern / bowl pot; arching leaves, upright swords, succulent rosette, leafy bush with roses / daisies / hydrangea balls / geranium clusters / lavender spikes, fern fronds, cactus; flower stalks with the side-view heads. 13 kinds: rose bush, hydrangea, azalea, daisy bush, lavender, geranium, spider plant, snake plant, peace lily, amaryllis, echeveria, fern, cactus.
- **Picker window reworked** (user: picked snowflakes, got 495 kinds; "a little confusing"): every button says what it makes and how many — ✨ Make ticked (N), ✨ Make ticked in view (only while a search hides ticks), ✨ Make all / all found (M), ✕ Clear N ticks; **palettes** save named sets of ticks to tick again later; ✕ clear also in the ribbon’s Pick group.

## 2026-12-26 — Snowflakes grown, not drawn (added beside the old ones)
- **Snowflake (grown by physics)** (`snowgrown`): Reiter's 2005 vapour model on a hexagon grid. It starts from one frozen seed in the middle; vapour diffuses, the edge cells take it in, and a cell freezes at 1.
  - Forms: stellar/fern dendrite, sectored, plate, hexagon plate, stellar plate, needle.
  - **By the weather**: Temperature (−10…−22 °C) plus Air moisture pick the form, as in the Nakaya diagram.
  - Other settings: Twelve branches, Flaws (uneven air), growth ridges (freeze-time stages), thick ice, dark photo backdrop.
  - With no flaws, only one 30° wedge is grown (12× faster, finer detail). Outlines are chained and simplified (Douglas–Peucker).
- **Snowflake (Koch fractal)** (`snowkoch`): the maths snowflake. Settings: steps 0–6, bump height, inward (anti-snowflake), earlier steps as ghosts.
- The old Snowflake and Snow crystal are unchanged. Both new ones are in the generator under Christmas › Trees & snow.
- Next idea: Gravner–Griffeath (7 numbers, boundary layer) for ridged plates; columns, capped columns, triangular crystals.

## 2026-12-26 — Snow crystal (Gravner–Griffeath) + our weather formula
- **Snow crystal (Gravner–Griffeath)** (`snowgg`, added beside the others): the 2008 seven-number model.
  - What each cell holds: vapour d, a wet layer b and ice c.
  - The rules: vapour diffuses; on the edge, κ of it freezes outright and the rest turns into wet layer. A cell joins the crystal when its wet layer passes β (1–2 frozen neighbours), 1 or α under θ (3 neighbours), or always with 4 or more. The wet layer melts back (μ) and loose ice sublimates (γ).
  - Speed: one 30° wedge is computed (no Flaws).
  - Settings: Ice levels (whiter where thicker), Twelve branches, Flaws, Detail. No backdrop and no vapour lines (user: not needed).
- **10 recipes**, named by what each grows: hexagonal plate, sectored plate, stellar dendrite, fern-like dendrite, broad branches, leafy star, spindly star, plate with branches, plus the user's star plate and feather fern.
  - Each of ρ β α θ κ μ γ has a slider (0 = the recipe's value, ± in %).
- **Our weather formula (default, Recipe = By the weather):**
  - Each recipe is placed on Nakaya's diagram (temperature °C, supersaturation).
  - Any Temperature + Moisture blends the nearby recipes: inverse-distance weights; κ and γ blended as logarithms.
  - Outside −10…−22 °C the formula leans to plates, because columns seen end-on look like hexagons.
  - **Weather change:** the Mix seed draws a smooth fall path (its own start spot plus three gentle waves in temperature and moisture). The seven numbers follow it as the crystal grows, so the centre records the first weather and the tips the last.
  - Steady air (0) gives the pure recipe; more change gives plates with branches, branches with plates, and so on.
  - Tested at −15 °C: moisture 15/40/65/90 → plate / sectored / stellar / fern.

- 2026-12-26 — **Stroke-map editor (Stroke lab).** Above every picture: its strokes with start dots and direction arrows (colour pictures show the picture faintly behind). Click to pick, Shift+click for more; ⇄ Flip direction, 🔗 Join two (nearest ends meet), ✂ Split at a click, ◉ Start here (closed shapes), ▲▼ order, 🗑 Remove; 💾 Save map keeps it in this browser (localStorage `abd-stroke-draw`, wins over the file) and draws with it at once; 📋 Copy for the file gives the line for abdcraft/abd-strokes-draw.js; ↺ Automatic again forgets it. Saved maps are simplified (Ramer–Douglas–Peucker) and keep the chosen start point (hand-loop rotation skipped). Engine: `ownStrokes`, `toMap`, `simplify`, `brushPicture({strokesOnly})`; line art in the lab and gallery uses a map when there is one.
- 2026-12-26 — **Round circles + custom draw paths.** Curves are now flattened at the drawn size (the 24-unit pictures were flattened small, so circles became 16-sided and the pen swelled at each corner: bumpy rings, a beaded paperclip). Closed shapes are drawn like a hand: start near the upper left, go round once, run a little past the start. New `abdcraft/abd-strokes-draw.js` (window.ABD_STROKE_DRAW): custom strokes for the few pictures whose automatic strokes don’t look right (99.9 % need none); key = picture key, value = strokes in picture units in drawing order (`d` or `{d, w, ink}`); they replace the automatic strokes, fills stay. First entry: the paperclip as one unbroken wire. Loaded by the Stroke lab and the pack builder.
- 2026-12-26 — **First test pack + colouring pages.** `qa/pack-sample.html?cat=Office&type=brushpen` builds a pack sheet from one category of the early colour pictures: each piece hand-inked, in colour and as a black-and-white colouring page. `python -I qa/build-pack.py <Category> [brush]` saves it to data/test-packs/<date>-<cat>-doodles/ (sheet.svg, sheet-preview.png, svg/ 2400 px masters, png/ made from them, transparent); data/ stays out of git. brushPicture `noFill` (colouring page): small dark details stay solid (dots, eyes), shapes with no line get a thin brushed outline (text, buttons, labels), every line in the ink colour.
- 2026-12-26 — **Inker’s weight + momentum.** With Hold on, each stroke’s width follows where it sits: on the outer silhouette heavier (×1.25), details inside lighter (×0.8), found by flood-filling a coarse grid from the border (small gaps don’t leak). The overshoot past each end now scales with stroke length (a short flick carries on less than a long sweep). Works across colours in colour pictures (one silhouette for the whole picture).
- 2026-12-26 — **Hold (brushed line art stays strong).** Brushed strokes run a little past their ends (about half their own taper), so the fade/lift happens just beyond the drawn line instead of on it; shorter tapers and ends keep some weight; watercolour wash deeper. On by default (70) for line art and line-art pieces; Stroke lab has a *Hold* slider (0 = the old free-hand fade). Lines over colour on coloured pictures unchanged.
- 2026-12-26 — **Lines over colour in the sheet build + brushes on every picture.** Art generator: a *Lines over colour* tick group (band 2, between Options and Saving): tick the styles you want (or *No lines over*); each piece takes one ticked style, so a sheet can mix them. Line-art pieces (nothing filled) get their drawn lines brushed with the matching pen instead. Engine (abd-strokes.js): own path flattener (M L H V C S Q T A Z, packed arc flags) — outlines ~30× faster than getPointAtLength (busy plants 1.3 s → 40 ms); `brushPicture(svg)` keeps a picture’s fills and redraws every line with a brush (dark outlines take the Ink colour, coloured lines keep theirs); busy pictures get finer lines. Stroke lab: *Set* = Line art (2,994) or Colour pictures (the early 348, border_icons 1+2), and *🖼 All of this set* draws the whole set (or the Find matches) with the current brush; click one to open it. Sections group in the art generator no longer squeezed (min width).
- 2026-12-26: right-click › Generate similar: the words snowflake/winter/frost now give the old Snowflake plus Snow crystal (Gravner–Griffeath) and Snowflake (grown by physics); "snow crystal" gives the G–G crystal plus the old Snow crystal (grown); koch/fractal gives the Koch snowflake.

## 2026-12-26 — Landscape plan symbol (roadmap 4)
- New shape **Landscape plan symbol** (`plansym`, group Plants from above, generator: Trees). These are trees and shrubs as drawn on a garden plan.
- 10 styles: outline + spokes, cloud edge, star palm, clipped hedge, shrub mass (clumps), winter tree (bare, dashed drip line), flowering shrub, conifer (spiky), zigzag crown, modern rings.
- How each one is built: a superellipse outline (round → square, stretched into a hedge), with points evenly spaced by length. On top of it go an edge (smooth, scallop, zigzag, spiky) and an inside pattern (spokes, rings, branches, fronds, flower dots).
- Golden mode snaps the lobe and spoke counts to Fibonacci numbers and puts clumps on a golden spiral.
- Shrub mass stacks the plants painter-style, so there are no crossing lines in black and white.
- The picture-style "Tree from above" is unchanged.

## 2026-12-26 — Stem and leaves (phyllotaxis, roadmap 5)
- New shape **Stem and leaves (phyllotaxis)** (`stemleaf`, group Flowers from the side, generator: Leaves). A side view of how leaves sit along a stem.
- Arrangements: alternate spiral (golden angle 137.5°, or any divergence: 180/144/135/120), opposite, decussate, whorled (3–6), two-ranked, basal rosette (old outer leaves spread, young inner ones upright).
- Leaves: simple, heart, grass-like, pinnate, palmate, doubly compound. Extras: tendrils, thorns, axil buds, a flower on top.
- 3D placement: each leaf has an azimuth round the stem and a lean. Its direction is projected onto the page, so leaves pointing at you are foreshortened. Leaves behind the stem are drawn first and darker.
- Golden internodes (1/φ steps); leaves are biggest low-middle, with droop and stem curve.
- Line art gets thinner outlines on small compound leaflets.

## 2026-12-26 — Meadow and ground cover (roadmap 6)
- New shape **Meadow and ground cover** (`meadow`, generator: Leaves). A side-view strip of low plants that fades to nothing at both ends, for border segments that taper into the space.
- 8 mixes: mixed meadow, grass drift, broad-leaf clumps, seed heads (oats, dandelion clocks), fern patch, flower spikes, wildflower meadow, low ground cover.
- Settings: density, height, taper, width, wind lean, share in flower, 1–6 flower colours, back row, fading ground line, rise/dip.
- Golden placement: x = frac(i·φ), the most even scatter, with no clumps or rows.
- Look: no emboss lighting (`noLight`) and its own fine-edged fills, because the inked look's outlines drowned the thin blades. Line art outlines each plant in turn.

## 2026-12-26 — Flower clusters (roadmap 7)
- New group **Flower clusters** (generator: Plants & flowers › Clusters), 8 shapes: Hydrangea (mophead), Hydrangea (lacecap), Geranium umbel, Lilac panicle, Allium, Bougainvillea, Queen Anne's lace, Verbena.
- Florets sit on a Fibonacci sphere: point i at height z = 1 − 2·cap·(i+½)/N, turned i × 137.5°. That covers a ball, dome, cone (lilac) or umbels of umbels (Queen Anne's lace) evenly, with no seams.
- Each floret faces outward: it is squashed when seen edge-on, lit by how it faces the light, and drawn back to front.
- A shaded head body (the convex hull of the floret centres) stops gaps from showing the stem.
- Side view or from above. Settings: florets, head size, floret size, dome shading, colour mix, rays, stem, leaves, golden, plus colourways per kind (Colour 0 = by the Mix).
- No emboss lighting; colour fills have fine edges.

## 2026-12-26 — Shaded-look audit + fine ink
- Measured every shape (4,268) in the shaded and flat looks: rendered each to a canvas and compared the average brightness of the painted pixels.
  - Most change by less than ±10.
  - Pale picture objects get darker, but that's the ink making white visible on white paper: good, left alone.
  - Real mud only in **guilloché** (dense engraving lines) and **confetti** (party kind 25).
- New engine option **`fineInk(o)`** in abd-geo.js: a shape can ask for a thin (0.3×), one-shade-darker ink edge instead of the usual thick edge three shades darker. Used by guilloché (also `noLight`) and confetti.
- Earlier today: meadow and flower clusters draw their own fine-edged fills for the same reason.

## 2026-12-26 — Hand replaces Irregular
- The old **Irregular** effect warped the whole picture with one slow wave, so stems and edges bent like rubber (a skew).
- New **Hand** slider, zero-centred:
  - 0 = exact
  - − = a calm hand: smooth drift only
  - + = a lively hand: drift plus a fine fractal edge that runs a little over and under the line, capped small
- How it works: the drift is fractal noise in 4 octaves (1/f), with a wavelength a fifth of the picture, so nothing large leans. Seeded per piece.
- Same setting (`fx.wobble`, now −100…100) in the Shape maker, the editor and the batch generator. Old saved values (0–100) now read as lively.

## 2026-12-26 — Pen (stroke physics)
- New **Pen** slider next to Hand (Shape maker, editor, batch generator). It's zero-centred and stored as `fx.pen`, −100…100.
- **Wet pen (+):** ink pools where a real pen slows down (curves, corners, where lines meet), with a slow pressure swell.
- **Dry pen (−):** the ink goes lighter and streaky on fast straights and at stroke ends, like a dry brush. It never borrows the colours beside the line.
- **How it works:** a blur of the dark lines gives an "ink density" map: high in curves and joins, low on straights and at ends. A slow fractal noise adds the pressure.
  - Everything scales to the picture's own drawn ink width, measured with `inkWidth()`: stroke-width × each element's scale, median of the dark strokes only. Thin and thick pens behave alike.
  - Works on every picture, imported art included.

## 2026-12-26 — Stroke lab: line art as strokes, brushes in four parts
- **abdcraft/abd-strokes.js** (new shared engine, `window.ABD_strokes`):
  - **separate(d):** line art → strokes, split where the line turns sharply (where a hand pivots or lifts). Near-duplicate points are removed first.
  - **orient:** strokes run the way people draw (top → down, left → right).
  - **walk:** samples along each stroke with direction and curvature.
  - **render(strokes, type or spec):** draws each stroke as a filled outline.
- **Brushes in four parts** (the user's idea):
  - **Tip (brush shape):** fine, round, chisel/flat, pointed flexible, bristles.
  - **Stroke (how the hand moves it):** angle, turns-with-stroke, taper, speed (two-thirds power law: slow in curves), unsteadiness (1/f drift), size.
  - **Medium (what the mark is made of):** ink, graphite, felt marker, watercolour (wash + pooled edge), charcoal.
  - **Type:** a named mix of the three (ballpoint, technical pen, pencil point, pencil at an angle, felt tip, felt chisel, fountain pen, brush pen, watercolour brush, dry bristle, charcoal stick).
- **qa/strokes.html (Stroke lab):** pick any of the ~2,000 line-art drawings. It shows the drawing as stored, the pieces as saved, and the strokes (dot = where the pen lands), drawn big with the chosen brush. Below that: every brush type, and a tip × medium grid. Save SVG.
- Parser: M/L/Z line art in pure JS (Z closes the outline); paths with curves are flattened through the browser.

## 2026-12-26 — Lines over colour
- New **Lines** menu next to Finish in the Shape maker (`fx.over`). It takes the flat colour picture and draws the outline of every part back over it with the stroke engine.
- Six styles:
  - **Clip-art ink**
  - **Brush pen over**
  - **Loose colouring**: colour slightly off the line, ink multiplied
  - **Watercolour + pen**: made richer after review, with saturation 1.3, a stronger pooled edge and a darker sepia pen
  - **Colour-hold lines**: each part in a darker shade of its own colour; gradients use the mean of their stops
  - **Marker + pencil**: made fuller after review, with saturation 1.25, softer streaks and darker graphite
- `ABD_strokes.outlinesOf(body, vb)` reads part outlines with each element's own transform; `ABD_strokes.over(body, vb, style)` draws them.
- abd-strokes.js is now loaded by every page that loads abd-geo.js. Without it, the option is skipped.

## 2026-12-26 — colouring-page fixes + two more test packs
- Colouring pages: small details with no line of their own (letters, buttons) get a fine, even pen with no overshoot; heavy coloured lines are capped (no black bars, e.g. the highlighter mark); big unlined shapes (black cat) get a full brush outline; words in text (RIP) stay readable.
- Pack builder takes several categories under one title: `python -I qa/build-pack.py "October,November,December" brushpen Holidays 36`.
- Test packs built (not in git): Office (48 pieces), Food and drink (30), Holidays (72).
- Colouring pages, size bands: tiny dark marks (< 1.5% of the picture: eyes, dots, buttons) stay solid; small dark parts (wheels, feet, lamp bases, TV stands) get a normal outline so they can be coloured; the fine detail pen is a little heavier (toes, stars).
- Test packs for every category (data/test-packs, not in git): Office, Food and drink, Holidays (Oct–Dec), January to June, July to September, Home, Kids and baby, Shop and money, Tech, Tools, Awards, Shapes and signs, Nature, School, Work, Car and travel, All about me — 17 packs, 664 pieces.
- Rounded rectangles (rx/ry) are traced along their curves (the mouse, phone, laptop and keyboard were getting square brush corners).
- Hidden lines: a line point inside a filled shape painted later (and not right on its edge) is not drawn, so colouring pages no longer show the car body through its wheels or the back people through the front one. Uses the browser's isPointInFill / isPointInStroke on the probe picture.
- All 17 sheets checked by eye after these fixes.
- FOUND + FIXED: 103 colour SVGs were invalid XML (library icons like `<g ${N} stroke=…>` repeat an attribute; browsers keep the first quietly, standalone files fail) and their PNGs were pictures of the error page. build-pack.py now drops repeated attributes (keeps the first, as browsers do), checks every SVG as strict XML and makes no PNGs if any fail. 664/664 valid.
- qa/build-listing.py <pack folder> → <pack>/listing/: 01-cover.png, 02-colouring.png, 03-whats-inside.png (2700×2025, 4:3), listing.md (title, description, 13 tags ≤ 20 chars, file list) and the download zip (svg/ + png/ + README.txt). No web fonts or network; nothing is published. Licence text is a placeholder for the owner to fill in. Kits built for all 17 packs.

## 2026-12-26 — Listing kit from any sheet (in the browser)
- New shared part `abdcraft/abd-listing.js` (`ABD_listing.kit(items, {title, colouring})`): the same kit as qa/build-listing.py, made in the page.
  One zip: listing/01-cover.png, 02-colouring.png, 03-whats-inside.png (2700 × 2025), listing/listing.md (title, description, 13 tags), README.txt, svg/ + png/ (2400 px), colour + colouring-page versions.
- Every SVG is checked as strict XML (a repeated attribute repaired, keeping the first); pictures that still fail are left out and named.
- Very detailed pictures (over 600 shapes, e.g. painting tracings) get no colouring page (named in listing.md); the page breathes between pictures so it never freezes.
- 🛍 Listing kit row (kit name, colouring pages tick) in the shared sheet window, so every Make sheet / Sheet / ideas sheet has it; and a 🛍 Listing kit button in Originals (what is shown, up to 60).
- abd-strokes.js: the hidden-line check is skipped for pictures of more than 400 shapes (it costs points × shapes).
- Tested: 28 kept pieces → 113 files in ~10 s; Originals Tech → 65 files; real clicks, downloads caught.

## 2026-12-26 — Network hardware (150) + Black and white with grey (all shapes)
- New `abdcraft/abd-shapes-network.js`: 150 network devices for NetCraft, each its own family (net_router, net_switchpoe, net_ont…), in 9 groups
  (routing & switching, modems & WAN, wireless, security, cabling & power, servers & storage, office & clients, cameras & AV, smart home & building), plus "Network hardware (any)" with a Kind slider.
- One shared kit (ABD_geo.netkit): 3/4 boxes, rack units with ears, RJ45/SFP/coax/fibre ports, lights, vents, antennas, screens, cables, ~45 small symbols. Four layers: Body, Panel, Detail, Lights. Colourway slider (white, black, silver, graphite, blue, beige; 0 = the device’s usual).
- Rack boxes that look alike at icon size (firewall, IDS, IPS, VPN, WAF, load balancer…) carry a big coloured emblem above them.
- New engine mode **grey** (Black and white with grey) for every shape: drawn Inked, then each colour turned to its grey of the same lightness (Rec. 709); plain editable greys, no filter; ids prefixed so grey + colour copies share a sheet. In the Shape maker, the generator Looks (Grey), Maths and Compose.
- qa/netgear.html?set=net&look=colour|bw|grey|photo: every device on one page, to check by eye.

## 2026-12-26 — Business desk objects (150)
- New `abdcraft/abd-shapes-desk.js`: 150 things on or in a business desk, each its own family (desk_stapler, desk_mug, desk_ballpoint…), in 9 groups (technology, power & cables, writing & drawing, paper & notebooks, fasteners & cutting, organisation & filing, lighting & comfort, personal care, food, drink & decor), plus "Desk objects (any)" with a Kind slider.
- Built on the network kit (ABD_geo.netkit.register, prefix desk_), so the same four layers, colourways and looks: Black and white, Black and white with grey, Colour, Photo.
- Repeats reuse the network drawings (laptop, smartphone, tablet, desk phone); the rest are new. Shared helpers: pens/pencils/markers by tip type, bottles, sheets of paper, monitors, mugs, books, top-view mouse, glasses.
- qa/netgear.html?set=desk&look=colour|bw|grey|photo checks them all by eye.

## 2026-12-26 — Art generator: 👁 Preview picked
- New Preview group in the Art generator ribbon. **👁 Preview picked** shows, in the main grid, what ✨ Make would make from the picks in Sections (12–60 pieces), using the looks, art styles and options as set now. Nothing is kept.
- It redraws by itself when the picks or any setting change. **⟳ Refresh** gives new seeds, so new variations. Double-click a preview to keep it; **＋ Keep all** keeps every one shown.
- abd-generate.js: the piece maker is split out of makeMany (`pieceOf`), so the preview and ✨ Make draw pieces the same way; `ABD_gen.preview / pvSig / picked / keepPiece`.
- Art review: coloured pictures 112–384 seen (qa/review.html, ledger qa/review-ledger.json); bird, dove and cornucopia redrawn.

## 2026-12-26 — Art review: planets and hands
- Art review, shapes: planets Venus, Uranus, Pluto (real heart, Cthulhu), Makemake, Io, Europa, Ganymede redrawn with irregular 1/f outlines (blobLL), great-circle cracks (gcLL), soft mottling; no more four-corner patches. Hands: thumbs up/down drawn as big as the other gestures. qa/netgear.html?fam=planet&kinds=…&key=…&v={…} shows any family's kinds.

## 2026-12-26 — The one editor, Illustrator / VectorCraft style
- GeoCraft (the one editor) gets workspaces: **Essentials** (Illustrator / VectorCraft style, now the default) = slim top (menus + Control bar), tools on the left, nothing floating over the drawing, one docked panel column on the right picked from an icon strip (Properties & Layers, Line weight, Transform, Artboard, Shape Lab, Spirograph, Fractal, Wave, Fill space, Drafting, Strokes, Filters, Math, Export), one panel at a time; ▤ shows the big ribbon. **GeoCraft classic** = as before (ribbon, floating panels, wall tabs). Switch in View › Workspace or ⇄ on the strip (geocraft/js/geom-workspace.js).
- Editor Properties panel (Illustrator’s Stroke + Align panels): line ends (butt/round/square), corners (mitre/round/bevel), dashes (dashed, long dash, dotted, dash · dot; sized from the stroke width and kept in step when it changes; saved as stroke-dasharray and read back), Distribute centres across / up–down, Equal gaps across / up–down (3 or more), and Align to artboard.
- Editor **Swatches** panel (◐ on the strip, View › Swatches panel): Fill/Stroke chips (X swaps, Shift+click colours the other one), In this drawing (the art’s own colours, most used first), Basics (greys + 12-hue ring ×3), Gradients (11 two-colour fades; Shift+click = radial), every art-media set from craft-colors.js, My swatches (＋ adds, right-click removes; kept per browser). Colours the picked shapes and the next shapes drawn (geocraft/js/geom-swatches.js).
- Editor Pathfinder: **Divide** (every overlap its own piece, top colour wins; 3 overlapping circles → 7 pieces in a group) and **Trim** (each shape loses what the shapes above hide; no merging), beside Unite, Minus front, Intersect, Exclude.
- Editor **Appearance stack** (Illustrator’s Appearance panel): extra strokes and fills under a shape (colour, width, opacity, hide, order, remove), one-click looks Sticker, Double line, Shadow, Glow, Coin rim. Scales and moves with the shape; saved as a tagged group (data-abd-ap) so it reads back as one shape with its layers.
- Essentials strip: ☰ Layers opens Properties scrolled to its layer list.
- Editor **Symbols** panel (❖ on the strip, View › Symbols panel): ＋ New from picked (the picked shapes become the first copy), click places a copy, ⟳ Redefine redraws EVERY copy to fit its own box (sizes kept), ▣ Pick copies, ⇲ Break link; double-click renames, right-click deletes (copies stay as plain groups). Symbols kept per browser; copies keep their link through Save (data-abd-sym on the group).
- One editor: its panels are **dockable dialogs** — drag a title to float it anywhere (resize from the corner), drop it at the left or right edge to dock (stacked in a column), ▁ fold / ✕ hide, ⟲ Panels puts them back; places remembered. ⧉ Group preview became one; new **ⓘ Details** dialog (art size, objects, shapes, lines, points, picked box, colours, changed or not; warns when one shape holds many lines).
- Editor: **every line on its own** — Break apart (Ctrl+Shift+B; filled shapes keep real holes, judged by winding/even-odd, so a square with 8 circles gives 9 pieces and an O stays an O; Shift = every ring alone), Into segments (every piece between two points its own line), Ungroup all, right-click “Pull out this line”. In Properties (“Lines on their own”, with a count) and the right-click menu.
- **Every window is movable and dockable** (shared/abdg-dialogs.js, on ABDCraft, Art generator, Compose): View, Kept, Sheet, Originals, Shape maker, Recipes, Maths, Placement and the rest get a grip at the top centre — drag to move, drop at the left/right screen edge to dock to that half, at the top for full screen; ◧ ❐ ◨ ⛶ buttons; resize from the corner. Once moved or docked the dimmed backdrop clears so the page stays usable beside it. Places kept per window kind in the browser.

## 2026-12-26 — Pre-release 2026.12.26.14.59
- First pre-release: GitHub release (pre-release) on the private repo, a try-it copy at xoxide101.github.io/abdgcraft/, live on the main server and its mirror. README.md added. Packs, generated data and the paintings tracings are not part of it.

## 2026-12-26 — Art library ⇄ ClipArtCraft, validated
- **abdcraft/abd-artclip.js**: a picture of the art library (SQLite) as a ClipArtCraft item and back, with everything it knows: key, label, kind, set, group, subject, variant, family, original name/file, source + version, licence, master SHA-256 and size, box, paths, points, near-copy hash, search words, your tags and ★, and the drawing — as `meta.abdgart` beside the item. The item’s own fields are filled for other apps (name, category = group, form/style, tags = subject + group + set + your tags + ★, description, source, author, licence, hash, SVG, PNG).
- Sending is **update-in-place**: a picture the server already has is changed, never copied (`known()` + `put()`). Plain clip art from anywhere comes in as new pictures of the set “From ClipArtCraft” (group, licence, source, tags, ★ kept; drawn into the 24 frame; searchable).
- Every SVG file is written as valid XML the way the app shows it: **110 built-in pictures** (nametag, clock, coin, cart, plug, wifi, padlock, trophy…) repeat an attribute (`stroke-width` twice), which a page forgives but other apps refuse in a file — cleaned on the way out (keeps the first, as the browser does). Commas inside tags become “; ” (the server keeps tags as one comma list); the record keeps the real text.
- **qa/artclip-check.html** (`?srv=` a TEST clip-art server): 13 checks, all PASS on a throwaway local server: all 3,379 pictures identical in every field through the item shape; SVG alone gives the drawing back; every file valid; 103 sampled (one line + one colour per group + 35 with test tags/★) sent with PNG and read back — record identical, SVG byte for byte, clip-art fields right; sending again updates (0 copies, same ids, no renames); back into a fresh database 103/103 matched, tags and ★ merged 82/82, twice = no change; plain clip art in as new searchable pictures and out/back again unchanged.

## 2026-12-26 (later): pictures fixed at the source, library ⇄ ClipArtCraft buttons, before | after
- **110 built-in pictures fixed where they are drawn** (`border_icons.js`, `border_icons2.js`): 129 shapes said `stroke` / `stroke-width` twice (the shared outline style, then their own). Browsers draw the first, so these pictures showed the shared dark .9 outline instead of their own colour or width (Wi-Fi and @ were meant blue, mistletoe stems green, the spider web finer…). Now each says it once, with the picture’s own value. `qa/dupattr-sheet.html` shows every such picture side by side (left as it was drawn, right as meant) and finds 0 now. Both database files updated in place (117 drawings, new master hashes, `built` 2026-12-26 15:17:07, stats recounted); the round-trip check finds 0 repeated attributes.
- **Art library page** (`abdcraft/artdb.html`): **⇪ To ClipArtCraft** sends the pictures shown (up to 1,000, asks first) with their full record and a 1200 px PNG; pictures sent before are updated, not copied. **⇩ From ClipArtCraft** brings back tags and ★ given there, and can add clip art made elsewhere (found by words) as new pictures. One picture: **⇪ Send to ClipArtCraft** in its details. Uses the server ClipArtCraft is connected to and its key. Tested on a throwaway server with real clicks: 3 new, then 3 updated (0 copies); a tag + ★ given on the server came back. The tag list now shows only tags still on a picture.
- **⇔ Before | after** in the art viewer (🔍 View it): the piece twice side by side, one zoom and pan for both; left = as saved or the same settings without the finish, right = now (B key). For deciding on a setting or a finish.
- **Fix:** the move/dock grip no longer goes on windows that already fill the screen (it covered the viewer’s toolbar buttons).

## 2026-12-26 (evening): try a finish on many, look-ups for the clip-art library
- **⇔ Try a finish…** (Kept window): one finish tried on the ticked pieces (or all shown) at once. Each piece shows twice, before | after (before = as kept, or without any finish), with a strength slider (0 = normal). Tick the ones it suits, then **✓ Put on the ticked** (save over) or **＋ Keep ticked as new**. Double-click a pair to open it big in the viewer. Pictures and imports (not made from settings) are left out and counted.
- **Look-ups sent with everything** (for the clip-art library’s new facets, see ClipArtCraft): `app` abdgcraft · `part` artwork (library pictures), segment, corner, centre, decoration (generated pieces) · `art` svg-bw, svg-colour, svg-picture (paintings and the photo-like artist drawings), image · `size` when a part has one (1/2/3 = s/m/l, like accents light/mid/heavy) · `stroke` the finish (pencil, watercolour…) · `set` the pack or set. The full details (recipe/maths, master hash, anchors…) stay in the app’s record beside the item. The round-trip check has **2g**: found by app + part + kind (67 / 30 / 6 of 103), 14/14 pass.
- **Fix:** the move/dock grip gets its own thin strip when it would cover a window’s controls (it covered the Kept and Try a finish toolbars).

## 2026-12-26 (night): View & adjust ⇄ Full editor, GEO tools in sight, everything as layers
- **One obvious switch on both sides:** a two-part toggle at the front of the toolbar, **🔍 View & adjust | ✎ Full editor** (the one you are in is lit).
  - In the viewer: ✎ Full editor (or E) opens the piece in GeoCraft with your current settings, even unsaved ones.
  - In the editor: 🔍 View & adjust goes back. If you drew changes, it asks first whether to keep them as a new piece. Your unsaved viewer settings come back with you.
  - Pieces not made from settings open as their drawing; border parts opened from ABDCraft get ◫ Quick editor in the same place.
- **GEO column** beside the drawing tools (labelled, teal): Protractor, Compass, Ruler, Set square, Dividers, Spirograph, Curves, Stencil, Star disc. One click turns a tool on (button lit), another puts it away. They were only inside a properties panel before.
- **Every SVG is layers:**
  - **☰ Layers** dialog in the editor, docked right and open by default. It shows every part as a tree (▸ open a group, ▾ Open all / ▸ Fold all), with 👁 show/hide, 🔒 lock, click to pick (Shift adds), double-click to rename. A piece that just came in opens by itself.
  - Live pieces say how many parts are kept whole (soft shadows). **✎ Make the parts editable** turns them into paths in one click (the test rose: 105 paths in 41 groups), and ◐ Soft shadows back undoes it.
  - The Layers list in GeoCraft's own panel is a tree now too.

## 2026-12-26 (late): 📚 Library in the editor, GEO tools come to the work, bold colours
- **📚 Library** in the full editor: docked on the left, opposite Layers and Details. It opens by itself on wide screens; the bold yellow **📚 Library** button in the top bar is always there. Four tabs:
  - **🧩 Parts:** every generator section and subject (24 sections) plus a search over all 4,754 shapes. Each part comes in as a live piece whose settings stay editable in Source.
  - **⭐ Kept:** your kept pieces. Ones made from settings come in live.
  - **🖼 Art:** the art library (3,379 drawings), by group or search, with a link to the full library page.
  - **✂ Clip art:** ClipArtCraft's picker. The picture you choose comes in as editable layers.
- **GEO tools come to the work:** turning a tool on centres it on the picked part, or on the art if it sits off it, sized to the piece. Before, the start places were made for a 1600 px canvas.
- **Bold colours:** the tool panel's buttons are bright yellow and its main action orange (they read as switched off before). The section tabs at the top (Borders, Components, Compose, Drafting) are bold white, and the part you're in is bright yellow.
- Tested with real clicks: protractor Sweep Fan at 60° made a 6-petal rosette; the Wreath part, an art-library drawing and the Kept list all came into the art.

## 2026-12-26 (late): Festivities: holidays Jan–May, birthdays and events
- New kit `abdcraft/abd-shapes-festive.js`, 42 families, in a new generator section **Holidays Jan–May, birthdays & events** (25 subjects, each with the new festivities plus matching art that already existed).
- **Festivities (any occasion):** occasion × layout.
  - Occasions: New Year’s Day, Three Kings Day, Lunar New Year, MLK Jr. Day, Groundhog Day, Valentine’s, Presidents’ Day, Mardi Gras, Pi Day, St Patrick’s, Holi, Nowruz, first day of spring, Ramadan & Eid, Passover, Easter, April Fools’, Earth Day, Arbor Day, May Day, Birthday, Wedding & anniversary, Graduation, Baby shower, Any event. Each has its own colours and motifs.
  - Layouts: bunting garland, confetti burst, streamers, balloon bunch, rosette badge, sparkle frame, motif ring, banner.
  - Each occasion is also its own family with the layout picked by the seed, so Make many gives variety straight away.
- **New motif pictures for the gaps:** π, Holi colour burst, Nowruz sabzeh and goldfish bowl, crescent and star, seder plate, king cake, Mardi Gras beads, jester hat, maypole, May basket, sapling, recycle sign, lucky coin, party horn, stovepipe hat.
- Natural drift (two slow waves from the seed), never jitter. Checked: 756 renders (6 looks × 3 seeds × 42 families) with no errors.

## 2026-12-26 (night): the ways in, bolder
- **View & adjust | Full editor switch** (both screens): taller and bolder. The side you're on is solid orange; the other side is bright yellow, so it reads as a button to press.
- **📚 Library** button: the same size and weight, yellow with an orange edge.
- **📐 GEO column:** wider (60 px), warm yellow with an orange edge, an orange GEO header, bigger icons and bold labels. The tool that's on is solid orange with a glow.

## 2026-12-26 (night): Festivities for the whole year
- 25 more occasions in the Festivities generator, in a new section **Holidays May–Dec & seasons**. Each subject holds the new festivities plus matching art that already existed.
  - Occasions: Cinco de Mayo, Mother’s Day, Memorial Day, Pride, Father’s Day, Juneteenth, Canada Day, 4 July, Bastille Day, summer solstice, back to school, Labor Day, Rosh Hashanah, Oktoberfest, autumn, Día de los Muertos, Halloween, Diwali, Remembrance & Veterans Day, Thanksgiving, Hanukkah, Christmas, Kwanzaa, New Year’s Eve, winter.
- 14 new motifs: maple leaf, apple, chili, firework, snowflake, pumpkin, acorn, necktie, pencil, beer mug, rainbow, diya lamp, Christmas tree, waving flag.
- The kit now has 67 families (50 occasions × 8 layouts in one generator). Checked: 1,206 renders with no errors.

## 2026-12-26 (night): art review: the last weak hands redrawn
- Fist bump (face on), praying hands, handshake and two fists (side) are now drawn with the same jointed fingers as the other hands: tapered joints, nails, joint creases, and thumbs with rounded bases.
  - **Fist bump:** one fist with a knuckle ridge, finger folds and the thumb across the front, instead of a grid of balls.
  - **Praying hands:** palm to palm from the front, thumbs side by side, index and middle fingers to the tips.
  - **Handshake:** the left hand’s fingers wrap over, the right hand’s thumb lies on top, its fingertips peek out below.
  - **Two fists:** bigger, knuckles meeting.
- Build 0 (simple shapes) keeps the old versions.
- `abd-shapes-paws.js` now has a version stamp on every page, so browsers pick up changes.

## 2026-12-26 (night): Silhouettes & line art: bold black and white
- New kit `abdcraft/abd-shapes-sketch.js`, in a new generator section **Silhouettes & line art**. Styled after the user’s pack references (style only, our own originals).
  - **Tree branch (silhouette):** grown, not drawn.
    - Kinds: bare twigs, leafy, sparse, willow, blossom, berries.
    - Forms: a branch from a corner (sweeps sideways), a sprig from the side, a small tree on a flared trunk.
    - **White cuts** (the bold black-and-white look): grooves in the bark, a vein in each leaf (drawn with its own leaf, so leaves in front cover it), white hearts in the blossom.
    - One ink by default, or natural colours.
  - **Plumeria (line art):** five broad pinwheel petals, each tucked over the next all the way round (the first tucks over the last, by a wedge clip); creases, a throat, 1–5 flowers, veined leaves, buds. Bold, medium or fine ink, or colour (white, pink, sunset, red, yellow to a golden heart).
- Gotcha: shapes merged into one path need `fill-rule="nonzero"`, or overlaps punch holes.

## 2026-12-26 (night): Engraving finishes: real vector ink
- New `abdcraft/abd-engrave.js` adds 6 finishes to every Finish menu: Engraved lines, Cross-hatch, Stipple, Halftone dots, Linocut, Wavy engraving.
- **Tone from the SVG itself, no pixels:** a hidden copy is hit-tested on a 120-cell grid (`elementsFromPoint`). Each stack of shapes is blended (fill or stroke via `isPointInFill`, gradients as their average stop, opacity up the tree).
  - Then each picture’s tones are stretched to its own 2–97 % range, the edges are sharpened (tone + 1.4 × (tone − blur)), and an S-curve sends lights to paper and darks to ink.
- **Marks:**
  - Ribbon lines whose width follows the darkness and bend a little with the form; four hatch layers at rising thresholds; seeded natural stipple; a 45° halftone; linocut as white cuts in black.
  - Plus solid black above 0.86 and an ink outline, both traced with marching squares and smoothed.
- All output is paths (vector master). Results are cached. Roughly 250 ms per picture.
- `abd-geo.js` gets a version stamp on every page; `abd-engrave.js` is in the editor’s engine list.

## 2026-12-26 (night): Brushes as stroke shapes (the user: “a brush should be a brush stroke shape”)
- `abd-strokes.js` has 12 stroke-shape brushes, the Illustrator art/pattern brush and Corel artistic media idea. Each is a set of closed vector shapes in unit space (u along 0→1, v across −½…½), bent along every stroke.
  - **Stretch** (one shape over the whole stroke): ink taper, engraver’s bundle, dry brush, lino gouge, ink with spatter.
  - **Repeat** (tiled, tile = width × aspect): hatch band, cross-hatch band, stipple, chalk, feather, rope twist, scallops.
  - Each stroke gets its own seed. They are types `art_*`, so every pen menu that lists `TYPES` offers them.
- The engraving finishes (whole picture) stay as finishes. Brushes act per stroke.
- Next: read and write brush files (Illustrator art brushes and Corel artistic media are this same idea; Photoshop .abr and Procreate .brushset are stamped tips).

## 2026-12-26 (night): Safety signs (ISO 7010), 321 of them
- `abdcraft/border_icons_safety.js`, made by `qa/iso7010-import.py` from the user’s set: E safe condition, F fire, M mandatory, P prohibition and W warning signs, each named with its meaning and code ("No smoking (P002)"). One raster-only file was skipped.
- Each sign keeps its exact drawing (its own viewBox inside the 24 box). The outer `<svg>` settings (fill-rule evenodd etc.) are kept, editor-only Inkscape/Sodipodi parts are removed, and ids get a per-sign prefix.
- Checked: all 321 pixel-compared against the original files, each under 2% difference (worst 1.2%).
- New generator section **Safety signs**, kept out of the general Pictures list. Standard signs always stay as drawn: own colours, flat, own lines, no backing or mix (`abd-picvary.js` STD rule). Their colours are the meaning.

## 2026-12-26 (night): Floral borders as dividers (the user: “those would be line or segment”)
- The user’s 100 Floral Border SVGs are now a divider style, **Floral border (your pack)**. It is in the Shape maker’s Divider (a Floral border pick, 0 = by the seed) and in ABDCraft’s Dividers window (a Border slider, 1–100).
  - Each border is fitted to the line’s length and height, takes the divider colour, and fades with the Fade setting.
- The art is purchased, so it is **server only**: `abdcraft/packs/floral-borders.js` (gitignored), made by `qa/floral-import.py`. Copies without it draw a plain rule and say so in the Dividers window.

## 2026-12-26 (night): Brush parts (the user: “brush texture is one aspect, brush shape another, pressure and size another, stroke technique another, along with media/ink and the deposition material”)
- `abd-strokes.js` now builds a brush from six separate parts. `ABD_strokes.mix({shape, texture, pressure, size, technique, medium, deposit})` gives a spec, and `PARTS` lists every choice for menus.
  - **Shape:** any stroke shape (`art:…`) or tip (`tip:…`).
  - **Pressure & size:** as the shape, even, taper, press-then-lift, light-then-press, swell, pulsing.
  - **Texture:** none, paper grain, dry streaks, speckle, canvas weave, chalky.
  - **Technique:** one pass, two passes, sketchy, scribble, broken, hatch across.
  - **Medium / ink:** ink, graphite, felt, watercolour, charcoal, airbrush.
  - **Deposition:** solid, glaze, pooled edge, dry skip, spray.
- 23 more stroke shapes, from the user’s references (style only):
  - Fixed 1–5 line ribbons.
  - Pens: G-pen, mapping pen, soft ink, textured ink, sketch line.
  - Markers: broad, shader, round marker.
  - Paint: watercolour, dry gouache, airbrush.
  - Foliage: leafy vine, fern, eucalyptus, ivy, grass.
  - Effects: grunge, halftone.
- Straight-sided stroke shapes get extra points along their length before bending, so markers follow curves instead of cutting across them.

## 2026-12-26 (night): Scene lines (the user: “border or line could be the ones I sent, or a bookshelf with ends, dishes and plates on a mantle, candles”)
- Four new divider styles. They work everywhere dividers do (ABDCraft Dividers window, Shape maker Divider, generator):
  - **Scene: mountain range.** Four ridged ranges, lighter with distance, mist between them, snow on the peaks, a pine tree line on the front hill.
  - **Scene: rocks and stones.**
  - **Scene: bookshelf with bookends.** Books of mixed heights and tones with spine bands, a leaning book, a small stack, the plank on brackets.
  - **Scene: mantel.** A moulded shelf with a clock or vase in the centre, and plates, candles in holders, vases and cups mirrored outwards.
- Things get smaller towards the ends and fade like every divider. Each has its own seed, so no two are alike.
- The user’s Mountain/Rock Borders zip (61 large watercolour PNGs) was used as a style reference only; nothing from it is stored.

## 2026-12-26 (night): Procreate brushes → brush parts (the user’s 20,000-brush bundle)
- `abdcraft/abd-procreate.js` reads `.brushset` / `.brush` files in the browser with no server. It has its own unzip (DecompressionStream), binary-plist reader and NSKeyedArchiver unarchiving.
  - Each brush gives its name, its ~240 settings, Shape.png, Grain.png and Procreate’s preview.
- The settings map onto the six brush parts:
  - **Shape:** Shape.png is traced to a VECTOR tip (marching squares at 256 px, direction-free joining, even-odd fill). Brushes that use a built-in Procreate tip (Hard, Crayon, Chinese Ink, Blotch, Soft, Bleed…) get our nearest stroke shape.
  - **Pressure:** from taper start/end and pressure→size.
  - **Technique:** from jitter.
  - **Deposition:** spray / pooled (wet edges) / glaze (mix vs load) / dry skip (charcoal/pastel grain).
  - **Texture:** from the grain’s name, kept clean on smooth inking brushes.
  - Grainy built-in tips packed tight stay solid, as Procreate draws them. Exact duplicate brushes in a set are skipped.
- New **stamp** brushes in `abd-strokes.js` (`sp.stamp` + `sp.tipD`): the vector tip is placed along each line by spacing, pressure, jitter and size jitter, turning with the line or held at its angle. Picture stamps (bats, ghosts, flowers) come out as clean vector pictures.
- `qa/procreate.html`: open .brushset files and see each brush (Procreate’s preview, the traced tip, our vector stroke, the parts it mapped to).
- Checked on 5 of the user’s sets (sketch, tattoo, Halloween stamps, floral stamps, pattern); their files are never stored in the app or repo.

## 2026-12-26 (late): Art library by kind, My brushes, the Procreate brush pack, brush tests
- **Art library tabs:** Everything · Decorations · Brushes · Stamps · Segments · Corners, each with a sample and a count. The left side lists only the chosen tab’s groups. Every picture (colour or line art) is a **Decoration**. The other kinds come from `abdcraft/abd-usable.js`, drawn live by their own engines:
  - Brushes: pens, shaped brush strokes, My brushes.
  - Stamps: stroke shapes, repeating stamps, picture stamps.
  - Segments: border strips plus line dividers.
  - Corners: each strip’s matching corner, shown with a run of its strip on both sides.
  - Search covers every kind. The details panel gives the key, kind, group, engine and where to use it.
- **Suite bar:** gains **Library**, and the library page has the same dark top bar as the other parts.
- **My brushes** (`abd-brushlib.js`): imported brushes are kept in the browser (IndexedDB) and added to `ABD_strokes.OVER` as `my_…`.
  - The editor’s Finish › Lines over list shows them in a “My brushes” group, with “＋ Import brushes…” (.brushset/.brush).
  - `ABD_strokes.over()` takes any brush spec, plus `o.ink`, `o.size`, `o.opacity` and `o.bare`.
- **Procreate brush pack:** `qa/procreate-bulk.py` (local helper) and `qa/procreate-bulk.html` (converter) turn the whole bundle into `abdcraft/packs/procreate/<set>.json` plus `index.json`.
  - Contents: vector tips traced at 160 px, mapped parts, 240 px WebP previews; copies across sets are skipped.
  - The folder is gitignored and server only.
  - In the library each set is a group under Brushes (and Stamps for picture stamps) that loads when opened, with “＋ Add to My brushes”.
- **Tests:**
  - `qa/brush-tests.html`: a sample page drawn by the chosen brush (frame, underline, divider, cup, shading, signature), 12 line tests, 15 sizes and every brush shape. Choose any brush or mix your own from the parts; size is zero-centred.
  - `qa/stroke-sizes.html`: strokes over a picture at 15 sizes, 12 ink tones and 10 strengths.

### 2026-12-26 (night): brush pack fixes and finding things
- Procreate tips: the paint is now told by the picture's border (or its transparency), not overall brightness, so big tips no longer come out as negatives (square frames with holes). Whole pack converted again: 9,807 brushes, 105 sets.
- Art library search reaches the whole brush pack: matching sets are opened by brush name or set name (butterfly finds Butterflies); simple word stems (leaf/leaves).
- An opened Procreate set has **＋ Add the whole set to My brushes**.
- Brush tests page: **🎨 From the Procreate pack**, then Set and Brush.
- Safety signs (ISO 7010) stay flat in every look (no light, gloss or photo sheen).
- **Brush and stamp tests** (qa/pack-showcase.html): from a random mix, one set (page by page, 10/20/50/all) or My brushes; brushes, stamps or both; 15 shapes and objects; 🔍 one brush on every shape with its settings; ✕ takes one off; comparison table (turnable); **📄 Make sheet** like the picture sheets (SVG, PNG, JPG). "Pack look" on/off compares our crisper, lighter look with Procreate's settings.
- Pack look shared in ABD_usable.packSpec (library tiles, My brushes, tests). Library: 🧪 Test this set / 🧪 Test this brush.

### 2026-12-27: stamps with their shading, colour, and the brush parts panel
- Procreate stamps are greyscale; the reader now traces 3 tone layers (light, mid, solid) when a tip has shading, stacked as layers (5,123 of 6,351 stamps). Stamps traced at 256 px. Colour jitter kept (188 brushes). Pack 416 MB, server only.
- abd-brushtest.js: the brush parts panel, live, in the Art library preview and the test page's 🔍 view: stroke path (as drawn, one stroke, halves, 4/8 segments, sketchy, broken, double pass, reversed) + start; shape, texture, pressure, technique, material, deposit; size, angle, nib (round/flat); orientation (follow the line, horizontal, vertical, set angle to the paper); stamp spacing, scatter, wobble, roundness, strength, step (mirror/turn every other, step through 2–6 stamps of the set); colour (as the brush, one ink, palette along/at random); tones; pack look.
- abd-strokes: tone layers in stamp tips, per-stamp colour (palette or jitter), stepping (sp.tips, sp.step), flat nib for shaped strokes (sp.nib, nibFollow).

## 2026-12-27 — Strip baseline, Strip composer, kept strips
- Shelves: Kind of books (11 kinds: matching sets, leather, library bound, special editions, children's, paperbacks + spiral, binders, magazines + folders, office organiser, old book recycler), Arrangement (spines out, pages out, piles, mixed), Shelf style (wood, oak, walnut, white, black metal, library steel, rustic crate, cubbies; metal uprights only on mini widths).
- Baseline: every ready-made strip (93 shelves and scenes) is frozen in `abdcraft/strips-baseline.js` (made by `node qa/freeze-strips.js <date>`), with its recipe (engine, family, settings, seed). The library shows the frozen copy; moving a setting draws live from the recipe.
- Strip composer (`abdcraft/strips.html`, was qa/rows-test.html): make versions, place them (separator / top / bottom; full, ¾, ½, ⅓ mini; left / centre / right — narrower strips are made at that width, not squashed), ✓ Keep. Kept strips live in this browser (IndexedDB `abdg-strips`, `abd-strips.js`) with recipe, placement and a frozen copy, and show in the library under Segments › My strips (kept). Library ✨ Make more like this opens a recipe in the composer.
- Masonry walls (`abdcraft/abd-shapes-masonry.js`, Shape maker › Scenes & rows › Masonry wall, composer family, library group "Walls and masonry" with 41 baseline walls): 16 materials (modern, reclaimed, glazed, concrete block, sand-lime, ledgestone, polygonal, river rock, broken rock, fieldstone, adobe, cob with shards, gabion, glass blocks, bottle wall, can wall), 12 bonds, 7 grouts, 5 conditions (complete, sparse screen, broken top, old, discovered under plaster), 14 colours, mix, a second-material plinth, coping/soldier/capstone tops. Stones are Voronoi cells (cell = mortar, inset = stone).
- Land and sky (`abdcraft/abd-shapes-land.js`): clouds, mountains and dunes, 10 styles each, time of day (day, golden hour, dusk, night, misty, winter), details, layers, haze; library group "Sky, mountains and dunes" (42).
- Homes and towns (`abdcraft/abd-shapes-town.js`): 8 types (single homes, duplexes, mixed, townhouses, apartments, town skyline, city skyline, hill village) × 14 flavours (suburban, French, Italian, Dutch canal, Tudor, Greek island, Scandinavian, Japanese, colonial, Victorian, Spanish mission, modern, thatched, alpine chalet); library group "Homes and towns" (42).
- Strip baseline is now one file per group in `abdcraft/strips-base/` (218 strips), loaded only when that group opens; `strips-baseline.js` retired.

## 2026-12-27 · Collector shelves, the dice, sheets
- New engine abdcraft/abd-shapes-collect.js: kitchen (pots, pans, mugs, jars with pasta, marbles, pens and pencils, cotton balls, silver/gold or coloured balls, shells, jam), dish display (12 patterns incl. Delft windmill, rose bouquet, blue willow scene, folk peacock eyes, painted fruit, geometric border), glassware (wine, bottles, decanters, jugs, demijohns), picture frames (8 art styles), collectables (gnomes, dolls, houses, cats, owls), toy cars you can recognise (round bug, camper van, pickup, sports car, taxi, double-decker bus, racer, jeep, police car, sedan), board games, plants and hanging plants, lamps and candles, curio mix. Library group “Collector shelves” (36), Shape maker shape, Generation family.
- Generation: 🎲 Dice (12 strips, each with its own random settings and seed; nothing picked = everything), ➕ More (adds the next batch), 🧾 Sheet (test sheet with each recipe, promo sheet, square 1080 promo; SVG master, PNG/JPG from it, recipes JSON).
- Gabion walls: the upright cage lines read as seams and are gone (baseline refrozen for that one strip).
- Generation, tidied: six topic buttons (Shelves, Walls, Towns, Sky, Mountains, Desert; Ctrl+click adds or removes), then 🎲 Randomize · ➕ More · 🧾 Print sheet right under them. Randomize works on what is shown (everything when nothing is picked).
- Every roll is its own set (Set 1, Set 2, …) with ✓ Keep set, 🧾 Sheet (this set only) and ✕; kept sets are listed in the left column (5 · Kept sets) and open again from their recipes.
- Cards follow the library standard: marks before the heading (segment, math), the picture untouched, a bottom row with the seed and icons (view, edit, save SVG/PNG/JPG, keep, send to ClipArtCraft with the recipe); right click = the same as a tree. Spacing kept tight to the card edges.

## 2026-12-27 (evening): settings where you use them, tweak one strip, full borders, photo books, sends that work
- **Generation settings under each family**: every family (Shelf, Wall, Street …) has its own ⚙ Settings fold right under its styles, with only the sliders that family uses. They open by themselves when one or two families are picked, otherwise one click; ↺ puts a family back.
- **Tweak one strip**: ✎ (or right click › Edit › Tweak this one) opens the strip with *its own* settings, starting from exactly how it was made; changes redraw it and its card, the family settings stay as they are.
- **Recipe on hover**: hovering the ∑ mark of any card shows the whole recipe: family, style, seed, engine, look and every setting (own ones marked).
- **Placement**: a ¼ edge width; Turn (shelf down, up, left, right); ⧈ Full border makes a page border from one strip on all four edges, each made at its edge’s own length (not stretched), with the shelf on the outside or the inside.
- **Photo look (books)**: a 0–100 slider on shelves: rounded spines in real light, rubbed head and tail, scuffed leather, gloss streaks on jackets, soft leather mottling and a contact shadow on the board. Its randomness has its own stream: at 0 every strip is byte-for-byte the same (the 254 frozen baseline strips re-checked).
- **Send to ClipArtCraft fixed**: the send now carries the Craft login every app on the site shares (it used to wait for an account script these pages don’t load, so the server refused it); the server finder waits longer and tries twice; a refusal says what to do (log in once in any Craft app). Look-ups sent: app, part (segment, corner, decoration, artwork …), art, set, **subject** (what it shows: network hardware, office …) and **marks**.
- **Next (books as art)**: cover tooling as its own choices: gold and silver foil, blind stamping, panel compartments with fleurons, title labels, raised bands, embossed boards, marbling, twine-tied and long-stitch bindings, Coptic, spiral/wire-o/comb; edges you can choose for any object.
- **📚 Book skins** (new tab **Books**, `abdcraft/bookskins.html`, engine `abdcraft/abd-bookskin.js`, spec `docs/book-skin-spec.md`): two formats for every case: the drawn books stay; these are the photo- and art-realistic ones. One recipe = the math (JSON, millimetres: cover, spine from the page count, hinge, turn-in, bleed, safe areas, outer size, the paper that fits) + four layers: body (boards, rounded spine, raised bands, rubbed edges, bumped corners), material (calf, pebbled morocco, buckram cloth, paper, vellum), art (rules, scroll corners, side ornaments, centre lozenge or oval, panels; spine panels with fleurons and a title label), gilding (gold or silver foil, blind, gold and blind; worn by the wear setting), plus a colour tint. Views: front, spine, printable wrap with crop marks; matching sets (volumes I, II, III …). SVG in millimetres with every layer a named group and the recipe in its metadata. Next: magazines, binders, spiral notebooks, folded notes; the skins on shelf strips.
- **Book skins, every kind on a shelf**: Book, Mini (70 × 100), Magazine (photo cover with sky, sun and hills, made-up masthead word or your title, cover lines, issue badge, barcode; perfect bound or saddle stitched), Ring binder (vinyl, clear cover pocket, spine label holder, finger ring; spine = rings + 14 mm), Spiral notebook (coil, wire-o double loops or comb, holes at the real pitches 6.35 / 8.47 / 14.3 mm; the coil seen from the spine side too), Folded note (card stock, fold crease, optional deckle edge). New materials gloss paper, vinyl, card stock, kraft; bright print colours; gilding "printed (no foil)". Each kind brings its own math (board, hinge, binding, spine width) and a hardware layer. Seeds are mixed before use so neighbouring seeds give different designs.
- **My books (your own photos and scans)**: Books › 📷 Photo or scan… (on a phone the camera opens; several pictures at once). Drag to crop, ⟳ to turn, ✂ to split one photo of a whole shelf into many spines (click between the books), then save as spines or a cover. Kept as data in this browser (IndexedDB, `abdcraft/abd-mybooks.js`; spines ≤ 200 × 1000 px, covers ≤ 900 px JPEG). Generation › Shelf › ⚙ › **My books** 0–100 puts them in place of drawn spines (own random stream: 0 = the baseline, checked: all 254 strips identical).
- **Components as gilding**: Books › From components: any of ABDGCraft's makers (compass roses, guilloché, leaves, flowers from above, snowflakes, wings, gems, paws, sacred geometry, fractals … 135) stamped as foil: ink lines (fine, engraved) or the whole shape (bold), at the centre, the corners or both; each card makes its own from its seed; the same emboss and wear as all gilding.
- **Automatic batches**: ⚡ Auto 100 / ⚡ Auto 200 (no touching), 🧾 Sheet puts every design on one printable page; How many goes to 200.
- **Picture database, schema 2**: every drawing now has a **part** (decoration, segment, artwork; brush and stamp ready) and a **topic** (one type field any app can look up by: "network hardware", "flowers from the side", "office" … 58 so far), both small id tables, and they are words in search too. All 323 Shape maker families are in it as drawings (set "Shape maker families", key `mk-<family>`), so the 150 network devices are found by "network hardware" (151 with the balun), "router" etc. 3,702 drawings; the web edition is 26.8 MB (maker drawings are full colour). Sends to ClipArtCraft use the stored part and topic as look-ups. Rebuild: `node qa/makers-dump.js abdcraft data/makers.json` then `python -I qa/art-db.py data/abd-art.sqlite makers:<makers.json>:-:mk`.
- **Shelves in the newer style, 100 of them; book preview** (2026-12-27): "home mix" (the default kind of books) now draws the detailed kinds — matching sets, leather, library bound, special editions, paperbacks, children’s, worn — with old school / contemporary leaning on the book age; the first simple spines stay as kind 12 "classic simple spines". 63 more starting shelves (every book kind × shelf style × arrangement × age × plants × photo look) make the group 100. The shelf baseline was re-frozen in the new look; the first one is kept in `abdcraft/strips-base/archive/`. Book skins has a **Preview** view: the finished book, magazine, mini book, binder or notebook standing turned a little, spine, page edges and a shadow, from the same recipe and seed.
- **100 in every Segments and Corners group** (2026-12-27): Border strips (each family 10 ways: its own settings, rails, line weight, an ink), Matching corners (one per strip, bends square/round/cut/stepped, ornament centre piece/dot/diamond/none), Line dividers (each drawn style in six inks, tapers and fades), Divider sets (ten page layouts: certificate, menu card, three sections, two columns…), Walls, Sky/mountains/dunes, Homes and towns, Collector shelves, Scenes as lines (mountain ranges and cactus gardens added), Segment centres, Art corners and Whole art (rosette, medallion, star, Spirograph, rose curve, snow crystal nine ways each as whole, corner fan and clipped centre arch; seasonal pictures; two more compass looks). Baseline now 600 frozen strips; the 217 frozen earlier are byte-identical.
- **Pot skins** (2026-12-27, `abdcraft/potskins.html`, engine `abd-potskin.js`, suite tab Pots): pots, vases, bowls and planters as one recipe like book skins. Ten base shapes (flowerpot, cylinder planter, low bowl, urn, amphora, bulb vase, bottle vase, ovoid planter, trumpet vase, ginger jar with lid), each a profile turned round and seen from a little above; everything on the surface goes through surf(θ, t), so bands curve and stripes and dots wrap round. Layers: material (terracotta, glazed, speckled stoneware, porcelain, concrete, brass, copper, glass, wicker, wood staves), colour, pattern (bands, stripes, dots, painted flowers, zigzag, drip glaze, leaf vine, chevrons, Greek key, scallops), rim gilding (gold/silver lip and foot), top (soil or empty). Photo and art looks from the same recipe; Auto 100/200. The library now loads the nature shapes, so the Christmas tree, snowflake and wreath art spots draw there too.
- **💾 Save all as SVG** (2026-12-27, `shared/abdg-savesvg.js`, on Book skins and Pot skins): every design shown saved as our master SVG, one file each (millimetres, named layers, recipe + seed in `<metadata>`, a `<title>`), with `recipes.json` and an `index.svg` contact sheet. Into a folder you pick (a new dated folder inside it each time; Chrome/Edge) or Shift+click for one ZIP. For agents: `ABDG_batch.more(n)` adds n designs, `ABDG_batch.items()` lists them, `ABDG_batch.save({to:'zip'})` saves; `ABDG_savesvg.blob(items)` builds the ZIP without downloading.
- **📦 My packs** (2026-12-27, `shared/abdg-packin.js`, on Book skins and Pot skins): import packs and keep them. Reads a ZIP (ours or any ZIP of SVGs), loose SVG files, a whole folder (with sub-folders; drag and drop too), recipes.json and .abdset.json. Each design keeps its SVG body (ids made unique), viewBox, name and recipe (from `<metadata>` or recipes.json). Kept in this browser as data (IndexedDB abdcraft › sets, the same store as ABDCraft import sets), so kept packs also show in the border designer as “Designs: <pack>”. Per pack: ▶ Show here (redraws the designs live from their recipes on the page with that engine), 💾 save again, rename, remove. API: `ABDG_packin.read/keep/list/get/remove/rename/open`, `ABDG_batch.load(recipes)`.
- **📖 Whole books in My books** (2026-12-27, `abd-mybooks.js` m2, Book skins): one scan or photo of a book laid open flat (back | spine | front) → crop dialog 📖 Whole book (two yellow cut lines mark the spine) → 💾 Save as one book. Or 📖 Book from parts… (1 picture = front; 3 = back, spine, front). Each book keeps the wrap, the cuts, the three parts and four layer maps that line up with the wrap: bump (height), texture (fine grain), gloss, foil (gilding). ✨ makes each from the photo (high-pass for bump/texture, bright colourless for gloss, gold/silver hue for foil); 📂 takes a map from a file (an AI, scanner or 3D program). The Book layers window shows it lit (SVG lighting filters: light angle, depth, shine), with cut sliders, part replace, title and mm. A book’s spine and front also join My books spines/covers, so shelves (Generation › Shelf › My books) use them. API: `ABD_mybooks.addBook/setCuts/setPart/setMap/setInfo/litSVG`, `.books`.
- **Adjust again, touch up, keep** (2026-12-27, `shared/abdg-adjust.js`, Book skins + Pot skins): right-click any card → Edit → ✎ Adjust (or the ✎ icon): its recipe goes back into the panel with every choice the seed made pinned; any change redraws that one design only; ✓ Keep (update in place) · ⧉ Keep as new · ↺ Back · ✕ Cancel; the panel returns to how it was afterwards. The engines now draw every pick every time and a setting only overrides it (pots: details on their own random streams), so one change = one change; verified pinned = identical for 12 pots and 8 designs × 6 kinds × 4 views of books (book recipes v3: same seeds draw differently from before today). 🖌 Touch up opens the design in the one editor (GeoCraft); the saved drawing comes back marked touched with its recipe kept, and survives save → My packs → Show here. My packs: ⬆ Keep this page, ↻ Save back into the pack it came from. Scanned books: Material (texture made for calf, morocco, cloth, paper, vellum…), Gilding (gold/silver/copper/blind through the foil SHAPE map), 💾 Export book / 📥 Book files (name.jpg + .bump/.texture/.gloss/.foil.png + .json). Agent how-to: `AGENT-BOOKS.md`.
- **My books, many at once** (2026-12-27): 📥 Book files takes one book, a book ZIP, or a pack ZIP of book ZIPs (ZIPs inside ZIPs; files grouped by book name; catalog/contact sheet/SVG previews skipped) — Antigravity’s pd-books-100 pack (100 books) imported in 74 s. ☑ Select in My books: tick pictures, All / None, 🗑 Delete (n) with a confirm (one transaction: 5 books in 56 ms). Book layers: Flat · Standing · Original (as it came in, no layers) · Compare (original beside layered). Book skins also carries Antigravity’s 📚 Classics (100) browser (data/pd-books-100 on .8 and .41).
- **Layered book SVG** (2026-12-27): one SVG per book with groups back / spine / front (+ optional bump / texture / gloss / foil), details from recipes.json (title, author, year, category, mm, mat, gild) or the SVG’s metadata. 📥 Book files reads them (loose or in ZIPs); 💾 Export book writes it (round trip checked). Antigravity’s pd-books-vol2-svgs (100) imported in 93 s.
- **Library › Mine + real books on shelves** (2026-12-27): new Mine tab in the Art library lists My books (front covers, with title, author, year, category, size, material, gilding, layers; 📖 Open in Book skins) and every 📦 My packs pack (small pictures for the squares, full pictures for view/edit/save). Shelf settings (Library › Segments › Shelves and the Strip composer): **Real ↔ Created** (−100 all drawn · 0 half and half · +100 all real), **Real seed** (which books; dealt like cards, no repeats until all are used), **Real order** (mixed, rainbow, dark→light, light→dark; each spine’s colour is worked out in the background), **Age (rustic)** (tan wash, darker head and foot, sun-faded, different per book). Importing many books is ~6× faster (the list is read once at the end). All 300 Classics (vol 1–3) on .8 and .41; Book skins opens a book from bookskins.html#mb=<id>.
- **Real books true to shape, lit, and effects by layer** (2026-12-27): real spines keep their picture’s own width ÷ height (never squeezed; 529 checked, ≤0.2 % rounding) with their height from their millimetres, a round-spine light (lit from the upper left, contact shadow between books, darker foot) and are drawn above the texture filter so photos are not warped. **Rustic** (0–100): weathered rough planks, saw marks, nail heads, iron brackets, jars and candles among the things, older drawn books, real books aged (unless Age is set). Shelves are now drawn in layers (books · plants & things · the shelf · real photos): **Texture on** (everything as before / books / plants & things / shelf / books + things / everything and photos) and **Age on** (real books as before / all books / books + things / everything). Shape maker’s shelf settings got the real-book controls too.
- **Pots on shelves** (2026-12-27): **Pots: drawn ↔ Pot skins** (−100 all drawn · 0 half and half · +100 all Pot skins): planters under the shelf plants come from the Pot skins engine (plant look → terracotta flowerpot, white cylinder, glazed bowl, wicker, tall ovoid, with soil; the plant grows out of the top) and some things become Pot skins vases (urn, amphora, bulb, bottle, trumpet, ginger jar), each its own seed, placed with its true shape. −100 draws exactly as before. In the Library shelf settings, the Strip composer and Shape maker.
- **Book tops stay level** (2026-12-27): the texture filter’s edge warp (watercolour bleed) tilted book tops (one corner higher than the other). ABD_rows.texture(id, amt, seed, { warp: false }) keeps grain and light but leaves every edge where it was drawn; shelves use it for books, real photos and the boards, and keep the soft warp only for plants and things. Walls, towns and the rest are unchanged.
- **Same look = same size** (2026-12-27): every shelf book gets a fingerprint (FNV-1a hash of its design: kind, colour, style; a real book: its id). The first one with a fingerprint sets width and height and every match after it is drawn exactly that size, so matching sets have level tops (the old ±1.5 % per-volume nudge is gone) and a set split into two runs still matches.
- **Book fingerprint made on save** (2026-12-27): every My books save (import, scan, and every edit: cuts, parts, maps, info, material, gilding) stamps `fp` = full SHA-256 hex of the book’s look (spine + front pictures; a loose spine/cover: its picture), the same kind of hash ClipArtCraft keeps in its `hash` field. Same fingerprint = same book: a later copy takes the first one’s size (mm) and stays that size; books kept before get theirs once in the background. Shelves size real books by fingerprint (two copies of one book are drawn alike); the Library › Mine info shows it to copy.
- **Edge warp** (2026-12-27): every texture is now straight-edged by default (0 = no warping, unless you set it). **Edge warp** 0–100 on walls and masonry, homes and towns, sky/mountains/dunes, collector shelves, the older row kinds and shelves (there: plants and things only; books and boards always true): 50 ≈ the old soft watercolour bleed, 100 the most. ABD_rows.texture(…, { warp: number }) scales the edge displacement; 0 leaves no displacement at all; grain and light are unchanged.
- **Everything into ClipArtCraft** (2026-12-27): the Art library sends every kind of item, not only pictures: segments, corners, brushes, stamps, shelves, walls, towns, My books and My packs (side panel **⇪ Send to ClipArtCraft**, right-click, or **⇪ To ClipArtCraft** for all shown), each with its look-ups (app, part, art, set, subject, marks, size, stroke), its recipe and seed, and its SHA-256 hash (a book: its fingerprint). Sent once, updated after; bought packs never go. ClipArtCraft gained sort orders (name Z–A, newest, oldest, category, largest) and `?hash=`; the shared clip-art picker in every app shows **Part**, **Subject** and **Sort** and can open narrowed (`open({ part, subject, order })`). How to store, find and use it all: **CLIPART.md**.
- **Favourites and lists** (2026-12-27): ★ Favourite on every Library item (not only pictures): tile ☆ icon, side panel, right-click. Named lists (★ Favourites = the default list; right-click › Add to list › New list…). The List box on the top bar shows one list with every kind together; the sheet and ⇪ To ClipArtCraft export exactly that (pictures and parts in one go). Sent items carry tag ★ and list:<name> (and meta.abdgart.fav / lists), so other apps can pull a whole list back from ClipArtCraft.
- **Your things follow you** (2026-12-27): shared/abdg-usersync.js. Logged in with the Craft account (AccountCraft), ABDGCraft keeps your saved things in your account (app 'abdgcraft') and brings them back on any computer: favourites and lists, kept strips, your segments, borders, the recipe book, brush settings and stroke maps, font favourites and lists, and each My books item and kept art pack (one key each, up to 4 MB). Changed here → sent; changed there → brought down (a chip offers a reload); changed on both → lists merged, objects keep this computer's. Deleting here deletes there. Logged out (or no account server, e.g. github.io) nothing changes and no chip shows. Loaded on Borders, Components, Compose and Library (all pages share one browser store, so any of them syncs everything).

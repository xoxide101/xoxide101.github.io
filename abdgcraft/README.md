# ABDGCraft — Art Border Design + Geo

**Pre-release 2026.12.26.14.59.** ABDCraft (borders) and GeoCraft (geometric drafting) in one app, for making original art: borders, corners, centre pieces, decorations, pictures and shapes, in many styles, saved as clean SVG masters with PNG and JPG made from them.

Runs in the browser with no build step and no server: open `index.html` (or serve the folder with any static web server).

## The parts

| Part | What it does |
|---|---|
| **ABDCraft · borders** (`abdcraft/`) | Strips, corners and centre pieces (segments), decorations and pictures put together as borders on a page. |
| **Art generator · components** (`artgen/`) | Every section as components: decorations, plants, occasions, office, network and desk objects, space, hands and paws, geometry and maths. Looks (flat, inked, shaded, realistic, photo, line art, black and white, greys), Surprise me, Preview, Kept, sheets, packs, Originals. |
| **Art library · database** (`abdcraft/artdb.html`) | Every picture master in one SQLite database kept in the browser: search, groups, stars. |
| **Compose · clip art × geometry** (`compose/`) | Layers: a shaped Spirograph on any outline, stamps that follow lines, fractals, blends. |
| **GeoCraft · drafting** (`geocraft/`) | Compass, protractor, spirograph gears, curves from formulas, brushes, symmetry, filters — and **the one editor** every page’s ✎ Edit opens. |

## The editor (GeoCraft)

Illustrator / VectorCraft style, Essentials workspace by default (Classic keeps the ribbon):

- Properties and Layers, Swatches (gradients, colours in the drawing, your own), Stroke (ends, corners, dashes), Align and Distribute (equal gaps, to the artboard)
- Pathfinder: unite, minus front, intersect, exclude, divide, trim
- Appearance stack: extra strokes and fills under a shape, looks (sticker, double line, shadow, glow, coin rim)
- Symbols: save once, place copies, redefine updates every copy
- Every line on its own: break apart (holes kept), into segments, pull out one line, ungroup all
- Dockable, movable dialogs everywhere: drag by the title or grip, drop at an edge to dock

## Formats

The master is high-quality SVG (whole pixels per unit, about 2400 px). PNG, JPG and WebP are made from the SVG. Corel and other clip-art formats come in through the import.

## Not included

Generated packs, kits and the art data folder (`data/`), and traced paintings stay out of the repository.

## Status

Beta / pre-release: work in progress, changes daily. See [NOTES.md](NOTES.md) for the full history.

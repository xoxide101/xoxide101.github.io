# ABDGCraft full editor: tool-by-tool test log

Real mouse clicks in the Drafting page (GeoCraft) at 1440×900. Each tool: what was tried, what was found, what changed.

## 2026-12-25 (night)

### ◧ Source panel (new)
- Search → place: Groundhog (artist photo), Ornate gold compass, The Scream (painting): ✓ live pieces in the middle of the artboard.
- Move with the Selection tool, then a Form setting (Points 2 → 3, Heading 0 → 197°): ✓ redrawn where it was moved to.
- Drawing › ✎ Editable parts › ✎ Edit points › drag the rose’s north tip: ✓ the point moves; Form then warns, and the next change keeps a hidden “(hand-edited copy)”.
- Overlay test: test picture, Overlay blend, Warm filter, ⤓ Place in the drawing: ✓ one object with the image inside.
- Hand-offs: kept right-click › ◧ Open in the full editor (✓, The Scream); Shape maker ◧ button (wired; same hand-off).
- Found and fixed: stale objects after canvas edits (panel now looks pieces up by id); the whole-panel rebuild cut slider drags short (only the preview refreshes now); gradients in the art’s own units turned green on the canvas (each element’s real transform is now built into its own gradient copy); pictures started from a blended variant (seed closest to the master now); paintings stayed “loading…” (redrawn when their data arrives); panel hidden under Line Weight (z-index).

### Selection / Direct Selection
- Found and fixed: GeoCraft’s “drag inside a selection to move it” took over Direct Selection, so a point inside a group could not be dragged (it moved the whole object). Points win now (also inside groups), and Direct Selection never body-moves.

### ⌒ Protractor
- Rim click: was 64.93° (free). ✓ Now whole degrees; Shift = the 5° ticks; Alt = free. The hover arm shows the same snapped reading before you click. Measured from the drawn lines: 60°, 120° (Shift), 47°.
- + Copy Step: was turning clockwise (“+30°” from 47° gave 17°) and kept the old name. ✓ Now anticlockwise like the scale, and renamed (Ray 77°).
- ◎ Sweep Fan, 6 × 30° from 53°: ✓ 53, 83, 113, 143, 173, 203, each named right.
- Rotate handle: was free. ✓ Whole degrees; Shift 15°; Alt free.

### ⌖ Compass
- Pencil leg drag: radius and start were free (e.g. 253.47). ✓ Whole px and degrees; Shift 10 px / 15°; Alt free.
- New Start° box; R now up to 2000 (was 400 on a 1600 canvas); a hint line on the panel.
- ✓ Draw Arc measured: R = 324.00 at both ends, −41° → 139° (sweep 180°).

### 📏 Ruler, ⊿ Set Square
- Turn handles were free: ✓ whole degrees; Shift 15°; Alt free (same rule everywhere).

## Next in the queue
Spirograph and gears, Exlicon / Star discs and stencils, Cut / Trim / Build, Shape Lab tabs (Gen, Strokes, Fractal, Text, Parts, Stencils, Spiro, Gears, Sym, Morph, Hatch, Layers, Library, Recipes), Filters, Brushes, Fill Space, Wave Physics, Export. Then the two abd-vector.js copies (abdcraft and geocraft) made one.

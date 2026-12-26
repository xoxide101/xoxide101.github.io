# ABDCraft: the maths, from number to picture

Every generated piece is made by the same chain of steps. Nothing is hidden: the 🔬 Maths window
(Generate › Maths, the Shape maker’s 🔬 Maths button, or right-click a kept piece › The maths…) shows every step
with the piece’s own numbers. You can change any number there and watch what happens.

```
recipe ──► recipe code + Recipe ID (SHA-256)
   │
   ├─► slider positions ──► slider values
   ├─► seed number ──► random numbers (Park–Miller) ──► choices ──► layers ──► SVG ──► Art ID (SHA-256)
```

## 1. The recipe

What you set. Nothing else goes in.

| Field | Meaning |
|---|---|
| `fam` | the shape family (`rose`, `ribbon`, `pjack` = the Jack-o’-lantern picture…) |
| `seed` | the batch seed: a whole number. Generate gives piece *i* of a batch the seed `start + i` |
| `v` | slider positions, each −100 … 0 … +100 (0 = normal; only the ones not 0 are written) |
| `mode`, `look` | colour / black and white / one ink; flat / inked / shaded / realistic |
| `col`, `pc`, `off` | colours you picked, part colours, parts switched off |

## 2. Recipe code and Recipe ID

- **Recipe code**: the short readable form, `ABD1:family:seed:l=look;slider=position;…`
  e.g. `ABD1:pjack:42:l=shaded;badge=86`. Paste it into Kept › Make again, or into the Maths window.
- **Recipe ID** = SHA-256 of the recipe written *canonically*: keys sorted, no spaces, `"app":"ABDCraft"` added.
  The same recipe always gives the same ID; change one thing and the ID is completely different.

## 3. Slider positions → values

Every slider is zero-centred. With `t = position ÷ 100`:

```
value = normal + (max − normal) · t      when t ≥ 0
value = normal + (normal − min) · t      when t < 0
```

Whole-number sliders are rounded. Example: Backing has min 0, normal 0, max 7; position 86 gives
`0 + (7 − 0) × 0.86 = 6.02 → 6` (scalloped seal).

**“0 = by the seed”** sliders have min = normal = 0: at position 0 (or below) the value is 0, and 0 means
“let the seed choose” (step 6).

You can change any slider’s min · normal · max in the Maths window (kept in this browser). Doing that changes what
every recipe of that family draws, so pieces made before will get a different Art ID.

## 4. The seed number

```
seed = (batch seed × 100 + Mix) × 7919
```

Mix is the Shape maker’s Mix slider (1–99, normal 7). 7919 is the 1000th prime: it spreads nearby seeds far apart.

## 5. The random numbers

The Park–Miller “minimal standard” generator:

```
s₀ = seed mod 2147483646 + 1
s  ← s × 16807 mod 2147483647
r  = s ÷ 2147483647            (0 < r < 1)
```

The **base** stream (the shape’s overall choices) starts at the seed. Layer *i* (1, 2, …) has its own stream that
starts at `seed + 101 × i`, so changing one layer never moves another.

**The scrambled stream.** Each Park–Miller step is a multiplication, so the numbers drawn from nearby seeds stay
in step (seed and seed + 5 give nearly the same r, however many steps you skip). Shapes that make big choices first
(the flowers’ colourway, petal shape, counts) draw them from a second stream that starts at a hash of the seed:

```
h = seed;  h = (h xor (h >> 16)) × 0x45d9f3b;  h = (h xor (h >> 16)) × 0x45d9f3b;  h = h xor (h >> 16)
scrambled stream starts at  h mod 2147483646 + 1
```

The Maths window lists those draws as “scrambled”.

Randomness (`wild`, 0–100) scales the small wobbles: `jitter = (2r − 1) × wild ÷ 100 × k`.

## 6. The choices

Each setting left at 0 is chosen with the next random number and the **rules**. A slider you set wins.

- A **chance** (one number between 0 and 1): e.g. `badgeNone 0.5`. r < 0.5 → no backing, otherwise one of the
  other 6, spread evenly over the rest of r.
- **Weights** (a list): out of their total. `finish [30, 20, 15, 15, 10, 10]` means flat 30 %, blend 20 %, ombre 15 %,
  gloss 15 %, metallic 10 %, glitter 10 %. Pick: walk the list adding weights until the sum passes `r × total`.

The Maths window lists every choice like this:

```
finish = 1   slider 0 → by the seed: r = 0.1918 → weights 30 : 20 : 15 : 15 : 10 : 10 → 1 (flat)
badge  = 6   slider badge = 6 (scalloped seal)
```

The picture rules (`RULES0` in `abd-picvary.js`) can be edited in the Maths window under “The rules”
(kept in this browser; ↺ puts the shipped ones back):

| Rule | Shipped | What it does |
|---|---|---|
| `original` | 0.25 | chance of keeping the picture’s own colours |
| `finish` | 30 20 15 15 10 10 | weights: flat, blend, ombre, gloss, metallic, glitter |
| `line` | 50 15 15 10 10 | weights: own ink, black, darker shade, none, soft colour |
| `badgeNone` | 1 | chance of no backing (1 = always plain; choose a backing with the slider or Generate › Pictures) |
| `layoutAlone` | 1 | chance of the picture on its own (1 = always; else pair, row, cluster, wheel, stack) |
| `matesSame` | 0.5 | chance the others in a mix are itself in other colours (else others from its group) |
| `size` | 7.5 | how big a 24-unit picture is drawn in the 200-unit box |
| `roomInBacking` | 0.74 | how much smaller it gets inside a backing |
| `mateHueStep` | 60 120 | hue turn (degrees) between copies of itself |
| `ombre` | 50 160 | how far the ombre colour turns |
| `tilt` | 12 | how far the others in a mix may tilt (degrees) |

**Flowers** (21 kinds in Plants & flowers › Flowers) have two extra sliders:

- **Colours**: 0 = the scrambled stream picks one of that kind’s real colourways (`1 + ⌊r × count⌋`); 1, 2, … picks one by hand.
  A part colour you set yourself still wins.
- **Variety** (normal 60 → V = 0.6): every slider you left at 0 is moved by the seed:
  `value = normal × (1 + (2r − 1) × spread × V) + (2r − 1) × shift × V`, kept inside min … max.
  Petals ±35 %, rings ±30 %, petal width ±25 %, ruffle/cup/stagger ±30, centre ±25 %, leaves ±3, size ±6 %.
  With chance `0.35 × V` the petal shape becomes the kind’s other shape (a cactus dahlia, a spider chrysanthemum…).
  Variety 0 = always the plain preset.

The lists live in `abd-shapes-plants.js`: `BCOL` (colourways: name, outer, inner, centre, stamens) and `BALT` (other shapes).
A new kind is one `addBloom(id, name, tip, colours, preset)` line plus a `BCOL` entry.

Other shapes write their own choices into the trace with `x.note(name, value, why)`; the sweets do (folds,
stripes, kind, swirl…).

## 7. The layers

Each layer (part) is drawn from its own stream (step 5) in its colour, and wrapped as
`<g data-part="…">` so a pack’s SVG master has them as named layers.

## 8. The picture and its Art ID

**Art ID** = SHA-256 of the SVG text drawn. The Maths window draws it twice and shows ✓ when both IDs match:
the maths is repeatable. A kept piece whose Art ID no longer matches its recipe is marked as drifted (the drawing code
or your ranges/rules changed since).

## Curves used by shapes (examples)

- **Ribbon candy** (`abd-shapes-sweets.js`): `x(t) = a·t − (c/2)·sin 2t`, `y(t) = b·cos t`, t from 0 to π × folds;
  b = height ÷ 2, a = 2.6·b ÷ (π × folds) × spacing ÷ 100, c = Curl × a. Where `dx/dt = a − c·cos 2t < 0` the
  ribbon runs back over itself (the fold) and is drawn darker.
- **Peppermint swirl**: wedge *i* spans angles `2πi/n … 2π(i+1)/n`, turned by `twist × radius ÷ R` as it goes out.
- **Slider values**: straight lines through min, normal and max (step 3).

## Fill styles and layouts (abd-shapes-fills.js)

Heart, star, circle and cloud (Styles section) are one outline × a **fill style** (glossy, scribble, patchwork, stripes,
paint strokes, watercolour, sketch, polka dots, chevrons) × a **layout** (one, pair, cluster, row, garland, balloons) ×
a **colour scheme**. Layout by the seed: one with chance 0.35, else one of the other 5 evenly. In clusters, garlands and
balloons each shape takes another fill with chance 0.6 (Mixed fills). Any shape can use the fills: `ABD_fills.paint(x, outline, size, fill, colours, random, id)`;
a new outline is one `ABD_fills.addStyled(id, (s) => pathData, name, tip)` line.

## Halloween and harvest (abd-shapes-harvest.js)

- **Pumpkin**: lobes = ellipses side by side. Lobe j of m sits at t = j/(m−1)·2−1 (−1 left … +1 right), centre x = 100 + t·W·0.36, width W·(0.3 − 0.07·|t|), height H·0.5·(1 − 0.1·t²). Drawn outer lobes first, a little darker by |t|. "For" picks the use: 1 Halloween (a face: carved, with or without candle glow, or painted), 2 harvest (a design clipped to the lobes), 3 plain.
- **Gourds and squash**: each kind is a profile, a list of [height 0..1, radius] points eased with a cosine between points. The neck bends by bend·((0.55 − t)/0.55)² for t < 0.55, so only the top curls (crookneck, swan). Stripes and ribs follow the centre line at fixed fractions of the radius.
- **Ghost**: a dome (half circle) on a body that flares out, and a hem of n scallops (quadratic curves). Mood chooses an eyes + mouth pair; picking Eyes or Mouth yourself overrides the mood.

## The Leaf maker (abd-shapes-leaves.js)

A leaf is four choices, as on a botany chart, plus a season:

1. **Shape** gives the right half of the blade, base (0,0) to tip (0,−1): a width formula hw(t) (ovate = 0.32·sin(π·t^0.68)^0.7, widest low), key points through a Catmull-Rom curve (cordate, sagittate…), or a polar formula for palmate lobes. Width multiplies x.
2. **Margin** walks the edge in even steps s and pushes each point out along its normal: serrate = a saw (rises slowly, drops fast, so the teeth lean to the tip), dentate = a triangle, crenate = √|sin|, spiny = a narrow peak with a hollow between, sinuate/undulate = sines. Teeth fade out at the base and tip. The left half is the mirror.
3. **Veins** are lines inside the blade, clipped to it: pinnate pairs, arcuate curves, palmate rays, parallel or longitudinal lines, a reticulate net, dichotomous forks (each fork ±0.2 rad), rotate rays.
4. **Arrangement** places leaflets on stems: pinnate pairs at even steps along the rachis, angled 62° and a little less toward the tip; bipinnate = pinnate on pinnate; fern = pinnae longest in the middle (sin profile); sprigs = alternate, opposite or rings of four.

The whole is fitted into the 200 box. The more leaflets, the fewer points each gets (over 90 or 250 leaflets), so packs stay small. **Season** sets the blade, stem and vein colours; blends are a gradient base → tip; "Autumn mix" gives each leaflet one of three colours by its number. **Plant** presets set all four choices; a slider you move wins.

## Geometry & maths (abd-shapes-geometry.js)

Eleven families, each its own component. Each one makes points in its own units, and one shared **finish** does the rest:

- **Layers:** copy *n* times; copy *L* is scaled by 1 − L·gap and turned by L·Twist.
- **Fit:** the bounding box is scaled into the 200 box (182·size/88), centred.
- **Draw:** lines, or fills with **even-odd** (a point is filled when a ray from it crosses the outline an odd number of times, so overlapping loops alternate), or beads (dots every few units along the lines).

| Family | Formula |
| :--- | :--- |
| Polygon & star | vertices (R cos(θ₀ + 2πi/n), R sin(…)); stars alternate R and r; {n/k} joins every k-th vertex (gcd(n,k) separate loops); Reuleaux = arcs centred on the opposite vertex; squircle \|x\|^e + \|y\|^e = 1; rounding = Chaikin corner cutting |
| Math curve | superformula r = (\|cos(mθ/4)\|^n₂ + \|sin(mθ/4)\|^n₃)^(−1/n₁); astroid (cos³t, sin³t); epicycloid ((k+1)cos t − cos((k+1)t), …); heart (16 sin³t, −(13 cos t − 5 cos 2t − 2 cos 3t − cos 4t)); butterfly r = e^sinθ − 2 cos 4θ + sin⁵((2θ−π)/24) |
| Rose | r = cos(n/d·θ), θ to π·d (n·d odd) or 2π·d; Maurer rose joins the points at θ = k·step° with straight lines |
| Spirograph | inside: ((R−r)cos t + d cos((R−r)t/r), (R−r)sin t − d sin((R−r)t/r)); outside uses R+r; r/R = p/q closes after t = 2πp |
| Lissajous | (sin(a t + δ), sin(b t)); harmonograph multiplies by e^(−damping·t) |
| Spiral | Archimedean r = θ; golden r = φ^(2θ/π); Fermat r = √θ; seed n at angle n·137.508° (golden angle) and radius √n |
| Guilloché | line k: r(θ) = R₀ + A₁ sin(f₁θ + φₖ) + A₂ cos(f₂θ − 2φₖ), φₖ = 2πk/N |
| Diatom | rings of pores at radius rⱼ, count growing with the ring; spokes; spines; a lattice of small circles |
| Sacred geometry | unit circles on a hexagonal grid (seed, flower, egg, fruit of life); Metatron = 13 centres all joined; triquetra = three pointed loops (two arcs each) |
| Pattern tile | cells of size 2/n clipped to the shape; Truchet tiles turn by the seed |
| Fractal | Koch: each segment → 4 at ⅓; Sierpiński: keep 3 of 4 (or 8 of 9); dragon/Lévy: each segment → 2 at 45°; Hilbert curve index → (x, y); Pythagoras: square + two at 45° |

## Graph strips (maths curves as border segments)

A strip is one repeat unit, 200 × 100, laid end to end. A curve can be a strip when a **whole number of its periods** fits the
unit: then x = 0 and x = 200 have the same height and the same slope, and the repeats join with no seam. With k = 2πn/200
(n = Periods) and the strip's middle at y = 50, a = Height:

| Curve | Formula along the band | Shape slider |
|---|---|---|
| Rolling wheel (trochoid) | a wheel of radius r = 200/(2πn) rolls n turns: x = r·t − d·sin t, y = 50 − a·cos t, t 0…2πn | pen distance d = r·(0.25 … 2): past r the line loops (coils) |
| Guilloché | y = 50 + a·(0.62 sin(kx + φ) + 0.38 sin(h·kx − hφ)), each strand φ = 2πs/S | h = 2 … 7 harmonics |
| Fourier | y = 50 + a·Σ sin((2i+1)(kx + φ))/(2i+1), i up to (K−1)/2, normalised | K = 1 … 15 odd harmonics (towards a square wave) |
| Figure eights (Lissajous chain) | x = r·t + c·sin 2t, y = 50 − a·sin t | c = r·(0 … 1.6): past r/2 the line crosses itself |
| Beats | y = 50 ± a·sin(m·2πx/200)·|cos(kx/2)| | m = n·(3 … 9) inner waves |
| Petal row (rose band) | y = 50 ∓ a·sc·|sin(kx/2)|^p, above and below | p = 0.35 … 1.75 (thin to full petals); strands nest smaller |

Sampling: each line is drawn through samples with one extra sample past each end, turned into cubic curves, so the slope at
the ends is the true slope. The heights where lines leave the unit (for the matching corner) come from the same formulas.

## One object → a whole border

Any decoration (459 of them, every section) becomes the **one art**: the strip repeats it (From one art), the corner carries
it at the bend (Ornament 4) and the centre piece turns it round (From one art, round). **✦ Border from it** in the Shape
maker does all three. Two rules keep it light and readable:
- the object is drawn **once** in each piece (`<defs>`), every copy is a reference (`<use>`); the id comes from a hash of the
  drawing, so the strip, corner and centre piece share it. A piece is at most ~5.6 × its object, not 8 ×+ (a wreath centre
  piece went from 20 MB to under 1 MB). The editor gets the references written out as real shapes.
- line-drawn maths shapes get bolder lines (Line ≥ +55) as border art, so they still show at band size.
`qa/borders.html` checks every object × colour, black and white, one ink (strip, corner, centre piece: valid, uses the
object, size) and 540 Graph settings for seamless joins.

## Compose: the shaped Spirograph and friends (shared/abdg-compose.js)
- **Track**: any closed outline (a maths shape, the outline of a picture or decoration, a boolean result). It is walked by arc
  length; the outward normal comes from the signed area. Every track is turned the same way first (positive area).
- **Gear**: track teeth T and gear teeth G give the pitch p = length / T and the gear radius r = G·p / 2π. A shaped gear has a
  radius profile ρ(θ) (cross 0.72+0.34|cos2θ|^1.6, football 0.58+0.48|cosθ|^1.2, pick 0.86+0.16cos3θ, bar 0.52+0.54|cosθ|^2.2,
  polygon cos(π/n)/cos(θ mod 2π/n − π/n), or 72 smoothed bins taken from an art’s outline).
- **Rolling**: at arc length s, contact angle c = the direction from the gear centre to the track (inside: +normal, outside:
  −normal); spin = c + d·s/r (d = −1 inside, +1 outside); centre = point + normal·d·r·ρ(c − spin); pen = centre + r·hole% at
  (spin + pen angle). Laps until the line closes = G / gcd(T, G).
- **Round off**: the line is resampled evenly and each point averaged with its neighbours (¼, ½, ¼) up to 80 times.
- **Follow**: copies at even arc length (count, or gap = size × gap%); each is pushed along the normal (offset + scatter),
  slid along the line (drift), sized by 1 + wave·sin(2π·i·waves/n), turned with the line or upright.
- **Fractal**: copies on the outline of the copy before, smaller by the decay each generation (at most 1,500 copies).
- **Outlines**: the art read as shapes (filters and masks left out, strokes as bands as wide as the stroke), the 40 biggest
  parts kept, thinned to ≤ 2,500 points, then united.

## Saving (formats)

SVG is always saved (the master). PNG, JPG and WebP are ticked boxes, the same everywhere (Design & save, the Kept window, the Shape maker, Ideas, sheets): one piece is 2400 px on its long side, a sheet 4800 px on white.

## Kinds for Surprise me

Everything, Only the ticked subjects, or All but the ticked. With "Only", every ticked subject gets about the same share: a subject with f kinds puts each of them round(12 / f) times in the pool (at least once), so one Pumpkin shape weighs as much as 12 October pictures.

## Sections and subjects

Generate › Sections: a **section** holds **subjects**; a subject is a list of entries:

| Entry | Means |
|---|---|
| `"rose"` | one shape family |
| `"pictures:Holidays"` | every picture in that picture group |
| `"picture:pumpkin"` | one picture |

Built-in sections are in `SECTIONS0` (`abd-generate.js`). ✎ Sections… shows them all and lets you add your own as
JSON (kept in this browser; Save file… / Load file… for a `.json`). A section of yours with a built-in’s id replaces
it; `{ "id": "more", "hide": true }` hides one. Example:

```json
[{ "id": "autumn", "name": "Autumn", "subjects": {
   "Leaves": ["leaf1", "picture:maple", "picture:oakleaf"],
   "Harvest": ["pictures:November", "picture:pumpkin"] } }]
```

## Adding a shape family (for code)

```js
ABD_geo.addShape('id', { l: 'Name', tip: '…', mainPart: 'body', pal: { body: '#c00' },
  s: [['key', 'Label', min, normal, max, 'tip', wholeNumber?]],   // never use w, edge, wild, seed as keys
  base(o, x) { /* o = slider values, x.r() = random, x.note(name, value, why) */ return { /* shared geometry */ }; },
  parts: [{ id: 'body', l: 'Body', tip: '…', draw: (x, colour) => x.F(pathData, colour) }] });
```

Then put its id into a subject of a section (`SECTIONS0`, or your own in ✎ Sections…).

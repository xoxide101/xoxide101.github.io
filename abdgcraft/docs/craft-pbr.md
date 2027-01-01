# craft-pbr/1 — one material standard for every Craft app

Every texture, material and 3D object in the Craft apps uses the **glTF 2.0 metallic–roughness** model. Blender, three.js, Babylon, Godot, Unity, Unreal, 3DCraft and FormaCraft all read it.

Maker: `shared/abdg-pbr.js` (`window.ABDG_pbr`). Textures › 🧊 Material maps writes it today.

## Files (one folder per material, `<name>` = the material's file name)

| File | What it holds | Colour space |
|---|---|---|
| `<name>_basecolor.png` | colour only, no light or shadow baked in (`_albedo.png` is the same, kept for old readers) | sRGB |
| `<name>_normal.png` | tangent-space normal, **OpenGL** (+Y, green up): Blender, glTF, three.js, Godot, Unity | linear |
| `<name>_normal-dx.png` | the same, **DirectX** (−Y, green down): Unreal, 3ds Max | linear |
| `<name>_roughness.png` | white = rough/matte, black = smooth/shiny | linear |
| `<name>_metallic.png` | white = metal, black = not metal | linear |
| `<name>_ao.png` | ambient occlusion: white = open, dark = crevices | linear |
| `<name>_height.png` | height / displacement, white = high (also the bump map) | linear |
| `<name>_orm.png` | packed: **R** = AO, **G** = roughness, **B** = metallic | linear |
| `<name>.gltf` | a 1 × 1 tile with the material on it (opens anywhere; copy the material from it) | — |
| `material.json` | the record: `pbr` block below, plus the four-layer recipe so it can be remade exactly | — |

All maps in a set are the same size. Seamless sources give seamless maps: normal and AO wrap at the edges.

## material.json › pbr

```json
{ "standard": "craft-pbr/1", "workflow": "metallic-roughness (glTF 2.0)", "size": [1024, 1024],
  "maps": { "basecolor": "…_basecolor.png", "normal": "…_normal.png", "normalDX": "…_normal-dx.png", "roughness": "…", "metallic": "…", "ao": "…", "height": "…", "orm": "…" },
  "colorSpace": { "basecolor": "sRGB", "others": "linear" },
  "factors": { "metallic": 0, "roughness": 1, "normalScale": 1, "occlusionStrength": 1, "displacement": 0.02 },
  "tiling": [1, 1], "seamless": true, "gltf": "….gltf" }
```

## Rules for apps

1. **Read** `material.json › pbr` first. If it's missing, fall back to the file names above.
2. **Write** every map in the table; never only some of them. A missing map is written flat: metallic black, AO white, height mid-grey.
3. **3D objects** (pots, books, shelves, 3DCraft models) point each surface at a craft-pbr/1 folder, or embed the same maps in a `.glb`.
4. **Four layers → PBR:** Ground (+ Ink) → base colour · Form → height → normal + AO · Light → gloss → roughness · the recipe's metal → metallic.

## Standard materials (one table for every 3D object)

`ABDG_pbr.MATERIALS` in `shared/abdg-pbr.js`. The object gives the base colour; the material gives the surface.

| Material | Roughness | Metal | Extra |
|---|---|---|---|
| terracotta | 0.88 | 0 | |
| glazed ceramic | 0.12 | 0 | clearcoat 1 |
| speckled stoneware | 0.62 | 0 | |
| porcelain | 0.20 | 0 | clearcoat 0.6 |
| matte ceramic | 0.72 | 0 | |
| enamel | 0.18 | 0 | clearcoat 0.8 |
| concrete | 0.92 | 0 | |
| stone | 0.82 | 0 | |
| brass | 0.32 | 1 | |
| copper | 0.36 | 1 | |
| silver | 0.20 | 1 | |
| gold leaf | 0.25 | 1 | |
| iron | 0.55 | 1 | |
| glass | 0.04 | 0 | alpha 0.32, IOR 1.5 |
| plastic | 0.45 | 0 | |
| fibreglass | 0.50 | 0 | |
| rubber | 0.85 | 0 | |
| wicker | 0.90 | 0 | |
| wood staves | 0.70 | 0 | |
| paper | 0.95 | 0 | |
| cloth | 0.98 | 0 | |
| leather | 0.60 | 0 | |

`ABDG_pbr.material(name, '#rrggbb', maps)` gives the glTF material: the colour is converted to linear, glass is BLEND, and clearcoat and IOR use `KHR_materials_clearcoat` and `KHR_materials_ior`.

## 3D objects

- **Units:** metres in the file, Y up, the object standing on y = 0 and centred on x = z = 0. A pot's profile is drawn in mm and scaled 0.001.
- **Solids:** `ABDG_pbr.lathe([[y, r], …], { wall, seg })` spins a side profile (foot to lip) into a closed solid: outer wall, base, inner wall, floor and rim. With `wall: 0` it's one open surface. UVs: u goes round the object (0–1); v runs up the outside in 0–0.5 and down the inside in 0.5–1.
- **Files:** `ABDG_pbr.glb(mesh, material, { base, orm, normal }, name)` writes one binary `.glb` (glTF 2.0) with the maps embedded. It opens in Blender, Windows 3D Viewer, three.js and game engines, and slicers can import it.
- **Previews** use `ABDG_pbr.threeMesh(THREE, mesh, material)`, the same data as the file, so what you see is what you export.
- **First user:** Pot skins › ∑ big view › 🧊 3D look / ⬇ 3D pot (.glb), with every handle style, the teapot spout (tapered tube), lid and knob, saucer and three feet, all merged into one solid (`ABDG_pbr.build(parts)`, with `tube()` for bars along a curve). The painted pattern as a texture comes next. Books and shelves follow the same rules (they're boxes, not lathes).


### Painted surfaces (wrap pictures)

- `lathe(pts, { uv: 'wrap' })` maps the outer wall by height onto the top 90 % of a wrap-round picture (rim at the top, u = once round); the inside, floor, rim ring and every other part of a `build()` with a wrap part use the plain strip at v = 0.95.
- The picture's bottom 10 % is that plain strip (the body colour), so handles, lids and insides come out in the plain colour.
- `threeMesh(THREE, mesh, mat, canvas)` shows the picture; `glb(mesh, mat, { base: pngBytes })` stores it as the baseColorTexture. Set baseColorFactor to white (keep alpha) when a picture is used, since glTF multiplies them.
- First user: Pot skins. The engine draws the front half laid flat (`render(o, seed, uid)` with `o.unwrap`: angle across, height down, no foreshortening), and two copies go round the pot.
- `box(x0, x1, y0, y1, z0, z1, uvf, plain)` (mm): a box whose faces can each show part of a picture. `uvf(face)` returns `(x, y, z) → [u, v]` or null (the plain strip at v = `plain`); the faces are px, nx, py, ny, pz, nz. Second user: **Books in 3D** (abdcraft/books3d.html). It has boards, a spine and a page block; the Book skins wrap (back | spine | front, no turn-ins or bleed) sits on the top 90 % of the picture, then the board-edge colour, then the page edges with leaf lines.
- `turn(mesh, 'x' | 'y' | 'z', deg)` turns a mesh (positions and normals); `glbScene([{ mesh, mat, maps, name }], name)` writes many objects into one .glb, each with its own material and pictures (PNG or JPEG bytes). `glb()` is the one-object case of it.
- **shared/abdg-obj3d.js**: the generated things as solids with their art (`book(it)`, `pot(o, seed)`), used by Pot skins, Books in 3D and the **3D shelf** (abdcraft/shelf3d.html). The shelf holds books spine-out, stacks lying flat and pots, at real sizes, in one scene .glb, with JPEG pictures to keep it small (about 3 MB for 20 objects).
- `blade(path, halfWidth)` makes a leaf or grass blade along a 3D path (half-width per point). `ABDG_obj3d.pot()` now also returns `extras` (soil and plant, from the engine's `plant3d`: leafy, rosette, grass, trailing vine) in the pot's own frame; Pot skins and the shelf show and save them. The shelf can be a bookcase (Shelves 1–5) and lets books lean.
- `ABDG_obj3d.pot(o, seed, { contents })` fills an open pot: `pencils` (pencils and capped pens), `brushes` (paint brushes, some dipped), `flowers`, `plant2`–`plant5`, or `none` (`CONTENTS` lists them). Things stand on the pot's inside floor (above any stem, from the engine's `mouth3d.floor`), lean out to rest inside the rim, and sink deeper to stay under `maxH`. On the 3D shelf: click to pick, right-click for these choices.
- More plants (`ABDG_obj3d.GROW`): spider plant, fern, snake plant, parlour palm, big-leaf plant, cactus with arms, barrel cactus, prickly pear, tulips, daisies, roses, lavender (cacti sit in gravel). With `maxH` a plant shrinks round its soil to stay under a shelf. The 3D shelf: Frame (bookcase / open shelves / none), plain finishes, Shadows (one soft light + a shadow-only floor), Background (soft, white, black, see-through, colour); right-click books for a new cover, another kind, spine out / leaning / face out / lying.
- Cacti now have deep ribs and rows of spines with woolly areoles; more kinds: organ pipe, pincushion cluster, aloe. Pot skins has an **In it** choice in its 3D view (everything the shelf offers). The shelf takes framed pictures (paintings/mini.js or your own image, on a box face's UVs) and has Turn / Tilt / Shadow dials.
- **shared/abdg-view3d.js** (`ABDG_view3d.tune(host, {R, sc, cam, ctl}, {box, bounds, floorY})`): one kit of fine tunes for every 3D view: Turn / Tilt / Shadow dials, Shadows, Background, ✨ Light (brightness, warmth, shadow strength, softness; zero-centred). Used by the 3D shelf, Books in 3D and Pot skins. The shelf adds per-object positioning (offset from home: along, depth, lift, spin, size; snap back), and the .glb bakes it in.

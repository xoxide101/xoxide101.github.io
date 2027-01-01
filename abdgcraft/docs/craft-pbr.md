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

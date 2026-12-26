/* GeoCraft Art & Clipart Export Studio (js/geom-export.js)
 * Exports:
 *  - Vector SVG (.svg) with embedded <metadata id="geocraft-recipes"> AND <metadata id="geocraft-math-md">
 *  - High-Res PNG (.png) with Transparent (clipart/logo) or Paper background at 1×/2×/3×/4×
 *  - High-Res JPG (.jpg) with clean paper/white background & configurable quality
 *  - Companion Math & Geometry Specification (.md) with full formulas, variables, SHA-256 Recipe/Art IDs,
 *    and layer/geometry inventory — automatically paired with the SVG filename so math always follows the SVG!
 *  - 1-click Art / Clipart Pack (SVG + PNG + JPG + MD) with optional Tight Artwork Crop for clipart. */
(function () {
  'use strict';

  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const getW = () => window.ABD_vector && (window.ABD_vector.state || window.ABD_vector._state);
  const toast = (m) => {
    const t = document.getElementById('gc-toast');
    if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2800);
  };

  function slugify(name) {
    const clean = String(name || '').trim().toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/\.(svg|png|jpe?g|md)$/i, '');
    return clean || ('geocraft-art-' + new Date().toISOString().slice(0, 10).replace(/-/g, ''));
  }

  function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function getArtworkBounds(W, pad = 16) {
    const items = (W && W.doc && W.doc.items) || [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    items.forEach((it) => {
      const b = W.api.bbOf(it);
      if (b && isFinite(b.x) && isFinite(b.w)) {
        const sw = Number(it.sw || 2);
        x0 = Math.min(x0, b.x - sw);
        y0 = Math.min(y0, b.y - sw);
        x1 = Math.max(x1, b.x + b.w + sw);
        y1 = Math.max(y1, b.y + b.h + sw);
      }
    });
    if (!isFinite(x0)) return W.VB.slice();
    return [
      Math.floor(x0 - pad),
      Math.floor(y0 - pad),
      Math.max(32, Math.ceil((x1 - x0) + pad * 2)),
      Math.max(32, Math.ceil((y1 - y0) + pad * 2)),
    ];
  }

  function collectMathBundle(W, opts) {
    const items = (W && W.doc && W.doc.items) || [];
    const vb = opts && opts.tightCrop ? getArtworkBounds(W, opts.pad != null ? opts.pad : 16) : W.VB.slice();
    const artBounds = getArtworkBounds(W, 0);
    const bodySvg = window.ABD_vector ? window.ABD_vector.docSvg(W.doc) : '';
    const GR = window.GeoRecipe;

    const recipes = items.filter((it) => it.recipe).map((it, idx) => ({
      index: idx + 1,
      name: it.name || it.recipe.kind || 'Geometric Object',
      kind: it.recipe.kind || 'custom',
      formula: it.recipe.formula || '',
      params: it.recipe.params || {},
      rid: it.rid || it.recipe.rid || '',
      aid: it.aid || it.recipe.aid || '',
    }));

    const layers = items.map((it, idx) => {
      const b = W.api.bbOf(it) || { x: 0, y: 0, w: 0, h: 0 };
      const subs = Array.isArray(it.sub) ? it.sub.length : (it.d ? (String(it.d).match(/M/gi) || []).length : 1);
      const nodes = Array.isArray(it.sub) ? it.sub.reduce((s, sp) => s + (sp.s ? sp.s.length : 0), 0) : 0;
      return {
        index: idx + 1,
        uid: it._uid || `layer-${idx + 1}`,
        name: it.name || `${it.t || 'path'} #${idx + 1}`,
        type: it.t || 'path',
        x: r2(b.x), y: r2(b.y), w: r2(b.w), h: r2(b.h),
        cx: r2(b.x + b.w / 2), cy: r2(b.y + b.h / 2),
        stroke: it.stroke || 'none',
        strokeWidth: r2(it.sw || 0),
        fill: it.fill || 'none',
        fillRule: it.fr || 'nonzero',
        opacity: it.op != null ? r2(it.op) : 1,
        hidden: !!it.hide,
        locked: !!it.lock,
        subpaths: subs,
        nodes,
        master: !!(it.isMaster || it.gcMaster),
        anchoredTo: it.masterId || it.gcParent || '',
        rid: it.rid || '',
        aid: it.aid || '',
      };
    });

    const masterArtId = GR ? GR.sha256(bodySvg) : '';
    const bundleRecipeId = GR ? GR.sha256(GR.canon({ vb, recipes: recipes.map((r) => ({ kind: r.kind, formula: r.formula, params: r.params })) })) : '';

    return {
      format: 'geocraft-art-bundle',
      version: 3,
      app: 'GeoCraft',
      baseName: slugify(opts && opts.baseName),
      category: (opts && opts.category) || 'Clipart',
      flattened: !!(opts && opts.flatten),
      made: new Date().toISOString(),
      artboardVB: W.VB.slice(),
      exportVB: vb,
      artworkBounds: { x: r2(artBounds[0]), y: r2(artBounds[1]), w: r2(artBounds[2]), h: r2(artBounds[3]) },
      masterArtId,
      bundleRecipeId,
      objectCount: items.length,
      hiddenCount: layers.filter((l) => l.hidden).length,
      lockedCount: layers.filter((l) => l.locked).length,
      recipeCount: recipes.length,
      recipes,
      layers,
    };
  }

  function buildMathMarkdown(opts) {
    const W = getW();
    if (!W) return '';
    const bundle = collectMathBundle(W, opts);
    const [vx, vy, vw, vh] = bundle.exportVB;
    const base = bundle.baseName;
    const lines = [];

    lines.push(`# ${base} — GeoCraft Math & Clipart Specification`);
    lines.push('');
    lines.push(`> Companion mathematical documentation for \`${base}.svg\`.`);
    lines.push('');
    lines.push(`![${base}](./${base}.svg)`);
    lines.push('');
    lines.push('## 1. Artwork & File Metadata');
    lines.push('');
    lines.push('| Field | Value |');
    lines.push('| :--- | :--- |');
    lines.push(`| **Base Filename** | \`${base}\` |`);
    lines.push(`| **Category / Use** | ${bundle.category} |`);
    lines.push(`| **Layer Retention** | ${bundle.flattened ? 'Flattened (Intentional)' : `Unflattened — 100% Lossless Editable Layers (${bundle.objectCount} total, ${bundle.hiddenCount} hidden, ${bundle.lockedCount} locked)`} |`);
    lines.push(`| **Created (UTC)** | \`${bundle.made}\` |`);
    lines.push(`| **Export ViewBox** | \`${vx} ${vy} ${vw} ${vh}\` (${vw} × ${vh} px) |`);
    lines.push(`| **Artboard Size** | ${bundle.artboardVB[2]} × ${bundle.artboardVB[3]} px |`);
    lines.push(`| **Tight Artwork Bounds** | X: ${bundle.artworkBounds.x}, Y: ${bundle.artworkBounds.y}, W: ${bundle.artworkBounds.w} px, H: ${bundle.artworkBounds.h} px |`);
    lines.push(`| **Total Vector Objects** | ${bundle.objectCount} |`);
    lines.push(`| **Parametric Math Recipes** | ${bundle.recipeCount} |`);
    lines.push(`| **Master Art ID (SHA-256)** | \`${bundle.masterArtId}\` |`);
    lines.push(`| **Bundle Recipe ID (SHA-256)** | \`${bundle.bundleRecipeId}\` |`);
    lines.push('');
    lines.push('**Companion Files:** ' + [`\`${base}.svg\``, `\`${base}.png\``, `\`${base}.jpg\``, `\`${base}.md\``].join(' · '));
    lines.push('');

    lines.push('## 2. Mathematical Formulas & Parametric Variables');
    lines.push('');
    if (!bundle.recipes.length) {
      lines.push('_This drawing currently contains freehand or basic geometric primitives without parametric generator recipes. All vector geometry coordinates, centers, and stroke/fill rules are documented in Section 3 below._');
      lines.push('');
    } else {
      bundle.recipes.forEach((rec) => {
        lines.push(`### ${rec.index}. ${rec.name} (\`${rec.kind}\`)`);
        lines.push('');
        if (rec.formula) lines.push(`- **Formula:** \`${rec.formula}\``);
        if (rec.rid) lines.push(`- **Recipe ID (SHA-256):** \`${rec.rid}\``);
        if (rec.aid) lines.push(`- **Art ID (SHA-256):** \`${rec.aid}\``);
        const pKeys = Object.keys(rec.params || {});
        if (pKeys.length) {
          lines.push('');
          lines.push('| Variable | Value |');
          lines.push('| :--- | :--- |');
          pKeys.forEach((k) => {
            const val = typeof rec.params[k] === 'object' ? JSON.stringify(rec.params[k]) : String(rec.params[k]);
            lines.push(`| \`${k}\` | \`${val}\` |`);
          });
        }
        lines.push('');
      });
    }

    lines.push('## 3. Vector Layer & Geometry Inventory');
    lines.push('');
    lines.push('| # | Layer / Object | State | Type | Bounds (X, Y, W×H) | Center Anchor | Stroke | Fill (Rule) | Subpaths / Nodes |');
    lines.push('| ---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
    bundle.layers.forEach((ly) => {
      const tag = ly.master ? ' ★Master' : (ly.anchoredTo ? ' ⚓Anchored' : '');
      const state = [ly.hidden ? 'Hidden' : 'Visible', ly.locked ? 'Locked' : 'Unlocked'].join(' · ');
      const st = ly.stroke === 'none' ? 'none' : `${ly.stroke} (${ly.strokeWidth}px)`;
      const fl = ly.fill === 'none' ? 'none' : `${ly.fill} (${ly.fillRule})`;
      lines.push(`| ${ly.index} | ${ly.name}${tag} | ${state} | ${ly.type} | ${ly.x}, ${ly.y}, ${ly.w}×${ly.h} | (${ly.cx}, ${ly.cy}) | ${st} | ${fl} | ${ly.subpaths} / ${ly.nodes} |`);
    });
    lines.push('');

    lines.push('## 4. Machine-Readable GeoCraft Recipe JSON');
    lines.push('');
    lines.push('This exact metadata is also embedded inside `<metadata id="geocraft-recipes">` inside `' + base + '.svg`, so re-importing the SVG into GeoCraft restores all recipes automatically.');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify({
      format: bundle.format,
      version: bundle.version,
      baseName: bundle.baseName,
      category: bundle.category,
      made: bundle.made,
      exportVB: bundle.exportVB,
      masterArtId: bundle.masterArtId,
      bundleRecipeId: bundle.bundleRecipeId,
      recipes: bundle.recipes,
    }, null, 2));
    lines.push('```');
    lines.push('');

    return lines.join('\n');
  }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildLayeredSvgBody(W, flatten) {
    const doc = W.doc;
    if (flatten) {
      // Intentional flattened SVG: visible objects only, compact output
      return window.ABD_vector.docSvg(doc);
    }
    // 100% Lossless Unflattened SVG: every layer wrapped in its own named <g> with full attributes,
    // including hidden layers (preserved with display="none" so nothing is ever lost!)
    const defs = doc.defs ? `<defs>${doc.defs}</defs>` : '';
    const groups = (doc.items || []).map((it, idx) => {
      const tempItem = it.hide ? { ...it, hide: false } : it;
      const inner = window.ABD_vector.docSvg({ defs: '', items: [tempItem] });
      const attrs = [
        `id="gc-layer-${idx + 1}"`,
        `data-gc-layer="${escAttr(it.name || `Layer ${idx + 1}`)}"`,
        it._uid ? `data-gc-uid="${escAttr(it._uid)}"` : '',
        it.isMaster ? 'data-gc-master="1"' : '',
        it.masterId ? `data-gc-master-id="${escAttr(it.masterId)}"` : '',
        it.lock ? 'data-gc-lock="1"' : '',
        it.hide ? 'data-gc-hidden="1" display="none"' : '',
        it.rid ? `data-gc-rid="${escAttr(it.rid)}"` : '',
        it.aid ? `data-gc-aid="${escAttr(it.aid)}"` : '',
      ].filter(Boolean).join(' ');
      return `<g ${attrs}>${inner}</g>`;
    }).join('');
    return defs + groups;
  }

  function buildEnrichedSvg(opts) {
    const W = getW();
    if (!W) return '';
    const flatten = !!(opts && opts.flatten);
    const bundle = collectMathBundle(W, opts);
    const [x, y, w, h] = bundle.exportVB;
    const mdText = buildMathMarkdown(opts);
    const safeCdata = (s) => String(s || '').replace(/]]>/g, ']]]]><![CDATA[>');

    const recipePayload = {
      format: 'geocraft-recipes',
      v: 3,
      flattened: flatten,
      baseName: bundle.baseName,
      category: bundle.category,
      made: bundle.made,
      masterArtId: bundle.masterArtId,
      bundleRecipeId: bundle.bundleRecipeId,
      items: bundle.recipes.map((r) => ({ name: r.name, rid: r.rid, aid: r.aid, recipe: { app: 'GeoCraft', kind: r.kind, formula: r.formula, params: r.params, rid: r.rid, aid: r.aid } })),
    };

    const metaRecipes = `<metadata id="geocraft-recipes"><![CDATA[${safeCdata(JSON.stringify(recipePayload))}]]></metadata>`;
    const metaMd = `<metadata id="geocraft-math-md" data-companion="${escAttr(bundle.baseName)}.md"><![CDATA[${safeCdata(mdText)}]]></metadata>`;
    // Lossless layer snapshot (retained 100% intact unless user intentionally flattens!)
    const metaLayers = flatten ? '' : `<metadata id="geocraft-layers" data-lossless="true"><![CDATA[${safeCdata(JSON.stringify({
      format: 'geocraft-layers',
      v: 1,
      flattened: false,
      vb: W.VB,
      doc: W.doc,
    }))}]]></metadata>`;

    const body = buildLayeredSvgBody(W, flatten);
    const incFilters = !opts || opts.includeFilters !== false;
    const fltActive = !!(incFilters && window.GeoFilters && window.GeoFilters.isActive && window.GeoFilters.isActive());
    const fltSvg = fltActive && window.GeoFilters.getExportSvg ? window.GeoFilters.getExportSvg() : '';
    const hideBaseVisual = !!(fltActive && fltSvg && window.GeoFilters.shouldHideBase && window.GeoFilters.shouldHideBase());
    const artBody = hideBaseVisual ? `<g id="gc-base-art-hidden" opacity="0" data-gc-hidden-by-filter="1">${body}</g>` : body;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" data-geocraft-flattened="${flatten ? 'true' : 'false'}">${metaRecipes}${metaLayers}${metaMd}${artBody}${fltSvg}</svg>`;
  }

  function rasterizeAndDownload(opts, format) {
    const W = getW();
    if (!W) return;
    const svgStr = buildEnrichedSvg(opts);
    const bundle = collectMathBundle(W, opts);
    const [, , w, h] = bundle.exportVB;
    const scale = Math.max(1, Math.min(4, Number((opts && opts.scale) || 2)));
    const base = bundle.baseName;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * scale));
      c.height = Math.max(1, Math.round(h * scale));
      const ctx = c.getContext('2d');
      if (format === 'jpg' || !(opts && opts.transparent)) {
        const bg = (opts && opts.bgColor) || '#ffffff';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, c.width, c.height);
      } else {
        ctx.clearRect(0, 0, c.width, c.height);
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      if (format === 'jpg') {
        const q = Math.max(0.5, Math.min(1, Number((opts && opts.jpgQuality) || 0.92)));
        c.toBlob((b) => {
          if (b) downloadBlob(b, `${base}.jpg`);
          toast(`Exported ${base}.jpg (${c.width}×${c.height}px, ${Math.round(q * 100)}% quality)`);
        }, 'image/jpeg', q);
      } else {
        c.toBlob((b) => {
          if (b) downloadBlob(b, `${base}.png`);
          toast(`Exported ${base}.png (${c.width}×${c.height}px${opts && opts.transparent ? ', transparent' : ''})`);
        }, 'image/png');
      }
    };
    img.onerror = () => toast('Raster export failed to decode SVG.');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  }

  function exportSvgWithOptionalMd(opts) {
    const W = getW();
    if (!W) return;
    const base = slugify(opts && opts.baseName);
    const merged = { ...(opts || {}), baseName: base };
    const svgStr = buildEnrichedSvg(merged);
    downloadBlob(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), `${base}.svg`);
    const includeMd = merged.withMd !== false;
    if (includeMd) {
      const mdStr = buildMathMarkdown(merged);
      setTimeout(() => {
        downloadBlob(new Blob([mdStr], { type: 'text/markdown;charset=utf-8' }), `${base}.md`);
      }, 180);
      toast(`Exported ${base}.svg + companion ${base}.md (math embedded & paired)!`);
    } else {
      toast(`Exported ${base}.svg (math metadata embedded inside SVG).`);
    }
  }

  function exportMdOnly(opts) {
    const W = getW();
    if (!W) return;
    const base = slugify(opts && opts.baseName);
    const mdStr = buildMathMarkdown({ ...(opts || {}), baseName: base });
    downloadBlob(new Blob([mdStr], { type: 'text/markdown;charset=utf-8' }), `${base}.md`);
    toast(`Exported ${base}.md (full math & geometry spec)!`);
  }

  function exportFullPack(opts) {
    const W = getW();
    if (!W) return;
    const base = slugify(opts && opts.baseName);
    const merged = { ...(opts || {}), baseName: base, withMd: false };
    const svgStr = buildEnrichedSvg(merged);
    const mdStr = buildMathMarkdown(merged);

    downloadBlob(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), `${base}.svg`);
    setTimeout(() => downloadBlob(new Blob([mdStr], { type: 'text/markdown;charset=utf-8' }), `${base}.md`), 180);
    setTimeout(() => rasterizeAndDownload({ ...merged, transparent: merged.pngTransparent !== false }, 'png'), 420);
    setTimeout(() => rasterizeAndDownload({ ...merged, transparent: false }, 'jpg'), 720);
    toast(`Exporting full Art/Clipart Pack: ${base}.svg + .md + .png + .jpg!`);
  }

  // Restore embedded <metadata id="geocraft-recipes"> when importing an SVG back into GeoCraft
  function restoreRecipesFromSvg(svgEl, importedItems) {
    try {
      const meta = svgEl && svgEl.querySelector('metadata#geocraft-recipes');
      if (!meta || !meta.textContent) return 0;
      const parsed = JSON.parse(meta.textContent.trim());
      const recs = (parsed && parsed.items) || [];
      if (!recs.length) return 0;
      const GR = window.GeoRecipe;
      let restored = 0;
      recs.forEach((entry, i) => {
        if (entry && entry.recipe && GR) {
          const book = GR.loadBook ? GR.loadBook() : {};
          const rid = entry.rid || entry.recipe.rid;
          if (rid) {
            book[rid] = { ...entry.recipe, rid, aid: entry.aid || entry.recipe.aid || '', ts: Date.now() };
            try { localStorage.setItem('geocraft-recipe-book', JSON.stringify(book)); } catch (e) {}
          }
        }
        const target = (importedItems || []).find((it) => it.name && entry.name && it.name === entry.name) || (importedItems && importedItems[i]);
        if (target && entry.recipe) {
          target.recipe = entry.recipe;
          target.rid = entry.rid || entry.recipe.rid || '';
          target.aid = entry.aid || entry.recipe.aid || '';
          restored++;
        }
      });
      return restored;
    } catch (e) {
      return 0;
    }
  }

  // 100% Lossless restore when re-importing an unflattened GeoCraft SVG
  function restoreLosslessSvg(svgEl, W) {
    try {
      const meta = svgEl && svgEl.querySelector('metadata#geocraft-layers');
      if (!meta || !meta.textContent) return null;
      const parsed = JSON.parse(meta.textContent.trim());
      if (!parsed || !parsed.doc || !Array.isArray(parsed.doc.items)) return null;
      const items = parsed.doc.items;
      // Restore recipes into local Recipe Book as well
      const GR = window.GeoRecipe;
      let recCount = 0;
      items.forEach((it) => {
        if (it && it.recipe && GR) {
          const book = GR.loadBook ? GR.loadBook() : {};
          const rid = it.rid || it.recipe.rid;
          if (rid) {
            book[rid] = { ...it.recipe, rid, aid: it.aid || it.recipe.aid || '', ts: Date.now() };
            try { localStorage.setItem('geocraft-recipe-book', JSON.stringify(book)); } catch (e) {}
            recCount++;
          }
        }
      });
      if (W) {
        W.api.push();
        W.doc.defs = (W.doc.defs || '') + (parsed.doc.defs || '');
        W.doc.items.push(...items);
        W.api.pick(items.filter((it) => !it.hide));
      }
      return { count: items.length, recipes: recCount, hidden: items.filter((it) => it.hide).length };
    } catch (e) {
      return null;
    }
  }

  // Intentional Flatten Layers (canvas-level, undo-safe via W.api.push)
  function flattenCanvasLayers(skipConfirm) {
    const W = getW();
    if (!W || !W.doc || !W.doc.items.length) return toast('No layers to flatten.');
    const visible = W.doc.items.filter((it) => !it.hide);
    const hiddenCount = W.doc.items.length - visible.length;
    if (visible.length <= 1 && hiddenCount === 0) return toast('Canvas already has a single visible layer.');
    if (!skipConfirm && !window.confirm(`Intentionally flatten ${W.doc.items.length} layers (${visible.length} visible${hiddenCount ? `, ${hiddenCount} hidden will be dropped` : ''}) into a single merged vector layer?\n\nYou can still Undo (Ctrl+Z) after flattening.`)) {
      return false;
    }
    const mergedSub = [];
    const nonPath = [];
    let stroke = '#1d2330', sw = 2, fill = 'none', fr;
    const collectPaths = (it) => {
      if (it.t === 'path' && Array.isArray(it.sub)) {
        if (mergedSub.length === 0) {
          stroke = it.stroke || stroke; sw = it.sw || sw; fill = it.fill || fill; fr = it.fr;
        }
        it.sub.forEach((sp) => mergedSub.push(JSON.parse(JSON.stringify(sp))));
      } else if (it.t === 'g' && Array.isArray(it.kids)) {
        it.kids.forEach(collectPaths);
      } else {
        nonPath.push(it);
      }
    };
    visible.forEach(collectPaths);
    W.api.push();
    const out = [];
    if (mergedSub.length) {
      out.push({
        t: 'path',
        name: `Flattened Artwork (${visible.length} layers)`,
        sub: mergedSub,
        fill,
        stroke,
        sw,
        fr: fr || 'evenodd',
        flattened: true,
      });
    }
    out.push(...nonPath);
    W.doc.items = out;
    W.doc.flattened = true;
    W.api.pick(out);
    toast(`Flattened ${visible.length} visible layer(s) into ${out.length} layer (Ctrl+Z to undo).`);
    return true;
  }

  // ------------------------------------------------------------------ Floating Export Studio Dialog (#gc-export-dlg)
  const prefs = {
    baseName: 'geocraft-clipart',
    category: 'Clipart',
    tightCrop: false,
    pad: 16,
    scale: 2,
    pngTransparent: true,
    jpgQuality: 0.92,
    withMd: true,
    includeFilters: true,
    flatten: false,
    minimized: false,
    dock: 'float',
  };
  let dlg = null;

  function openExportDialog(paperColor) {
    const W = getW();
    if (!W) return;
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'gc-export-dlg';
      dlg.style.cssText = 'position:fixed;top:186px;left:50%;transform:translateX(-50%);width:480px;max-width:94vw;max-height:calc(100vh - 220px);min-height:42px;overflow:auto;resize:vertical;z-index:840;background:#2f3743;color:#eef2f7;border:1px solid #34d399;border-radius:10px;box-shadow:0 18px 46px rgba(0,0,0,0.52);padding:12px;display:grid;gap:9px;font:12px/1.35 system-ui,sans-serif;';
      document.body.appendChild(dlg);
    }
    dlg.style.display = 'grid';
    renderDialog(paperColor || '#ffffff');
  }

  function dockExport(mode, paperColor) {
    prefs.dock = mode;
    if (!dlg) return;
    dlg.style.transform = 'none';
    if (mode === 'left') { dlg.style.left = '48px'; dlg.style.right = 'auto'; dlg.style.top = '204px'; }
    else if (mode === 'right') { dlg.style.right = '8px'; dlg.style.left = 'auto'; dlg.style.top = '204px'; }
    renderDialog(paperColor || '#ffffff');
  }

  function renderDialog(paperColor) {
    const W = getW();
    if (!W || !dlg) return;
    const opts = { ...prefs, bgColor: paperColor || '#ffffff' };
    const bundle = collectMathBundle(W, opts);
    const mdPreview = buildMathMarkdown(opts);
    const [vx, vy, vw, vh] = bundle.exportVB;

    dlg.innerHTML = `
      <div id="gce-drag" style="display:flex;align-items:center;justify-content:space-between;border-bottom:${prefs.minimized ? '0' : '1px solid #475569'};padding-bottom:${prefs.minimized ? '0' : '6px'};cursor:move">
        <strong style="color:#6ee7b7;font-size:13px">📦 Export Art &amp; Clipart Studio (SVG · PNG · JPG · MD)</strong>
        <div style="display:flex;align-items:center;gap:4px">
          <button type="button" class="gc-btn sm${prefs.dock === 'left' ? ' on' : ''}" id="gce-dock-l" title="Snap Left">◧</button>
          <button type="button" class="gc-btn sm${prefs.dock === 'right' ? ' on' : ''}" id="gce-dock-r" title="Snap Right">◨</button>
          <button type="button" class="gc-btn sm" id="gce-min" title="${prefs.minimized ? 'Expand' : 'Minimize'}">${prefs.minimized ? '▢' : '—'}</button>
          <button type="button" class="gc-btn sm" id="gce-close">✕</button>
        </div>
      </div>
      ${prefs.minimized ? '' : `
      <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:8px">
        <label class="gc-field">Base Filename (shared by SVG, PNG, JPG &amp; MD)
          <input type="text" id="gce-name" value="${prefs.baseName}" style="height:27px;border-radius:5px;border:1px solid #526175;background:#1a2028;color:#eef2f7;padding:0 7px;font:600 11.5px ui-monospace,Consolas,monospace">
        </label>
        <label class="gc-field">Art / Clipart Category
          <select id="gce-cat">
            ${['Clipart', 'Logo', 'Border / Frame', 'Geometric Art', 'Wave / Math Study'].map((c) => `<option value="${c}"${prefs.category === c ? ' selected' : ''}>${c}</option>`).join('')}
          </select>
        </label>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
        <label class="gc-field">Export Bounds
          <select id="gce-bounds">
            <option value="board"${!prefs.tightCrop ? ' selected' : ''}>Full Artboard</option>
            <option value="tight"${prefs.tightCrop ? ' selected' : ''}>Tight Clipart Crop</option>
          </select>
        </label>
        <label class="gc-field">Raster Scale (PNG/JPG)
          <select id="gce-scale">
            ${[1, 2, 3, 4].map((s) => `<option value="${s}"${prefs.scale === s ? ' selected' : ''}>${s}× (${vw * s}×${vh * s})</option>`).join('')}
          </select>
        </label>
        <label class="gc-field">JPG Quality
          <select id="gce-jpgq">
            ${[[1.0, '100% Max'], [0.92, '92% High'], [0.85, '85% Web']].map(([q, l]) => `<option value="${q}"${Math.abs(prefs.jpgQuality - q) < 0.01 ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:11px;color:#cbd5e1;background:#242b35;border:1px solid #3c4858;border-radius:6px;padding:6px 8px">
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
          <input type="checkbox" id="gce-withmd"${prefs.withMd ? ' checked' : ''}>
          <span><strong>Pair companion <code>.md</code></strong> with <code>.svg</code></span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
          <input type="checkbox" id="gce-trans"${prefs.pngTransparent ? ' checked' : ''}>
          <span>Transparent PNG</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer" title="Include active non-destructive Visual Filter Layers (WLED Color/Contact/Follow/Letter overlays) as a separate layer in SVG &amp; PNG/JPG without flattening base vector art.">
          <input type="checkbox" id="gce-filters"${prefs.includeFilters !== false ? ' checked' : ''}>
          <span style="color:#a78bfa">✦ Include Active Visual Filters${window.GeoFilters && window.GeoFilters.isActive() ? ' (ACTIVE)' : ''}</span>
        </label>
        <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer" title="OFF by default: 100% of layers, hidden layers, locks, Master/Anchor hierarchy, and math recipes are preserved in the SVG until you intentionally flatten.">
          <input type="checkbox" id="gce-flatten"${prefs.flatten ? ' checked' : ''}>
          <span style="color:${prefs.flatten ? '#fbbf24' : '#6ee7b7'}">${prefs.flatten ? '⚠ Flatten layers on export' : 'Flatten layers (OFF · 100% retained)'}</span>
        </label>
      </div>
      <div id="gce-layer-badge" style="font:600 10.5px ui-monospace,Consolas,monospace;color:${prefs.flatten ? '#fbbf24' : '#6ee7b7'};background:${prefs.flatten ? '#3b2f1d' : '#1b3532'};border:1px solid ${prefs.flatten ? '#f59e0b' : '#10b981'};border-radius:5px;padding:4px 8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span>${prefs.flatten ? '⚠ Flattened Export (Intentional — visible paths only)' : `✓ Unflattened · 100% Lossless Layers (${bundle.objectCount} layers${bundle.hiddenCount ? `, ${bundle.hiddenCount} hidden` : ''})`}</span>
        <span>Art ID: ${bundle.masterArtId.slice(0, 12)}</span>
      </div>
      <div style="font:600 10.5px ui-monospace,Consolas,monospace;color:#93c5fd;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span>Export Box: ${vw}×${vh}px · Objects: ${bundle.objectCount} · Recipes: ${bundle.recipeCount}</span>
        <span>Bundle ID: ${bundle.bundleRecipeId.slice(0, 12)}</span>
      </div>
      <details open style="background:#1c222b;border:1px solid #475569;border-radius:6px;padding:6px 8px">
        <summary style="cursor:pointer;font-size:11px;font-weight:700;color:#7dd3fc">📄 Live Preview: ${slugify(prefs.baseName)}.md (Math &amp; Geometry Spec)</summary>
        <pre id="gce-md-prev" style="margin:6px 0 0;max-height:150px;overflow:auto;white-space:pre-wrap;word-break:break-word;font:10.5px/1.4 ui-monospace,Consolas,monospace;color:#dbe4ef"></pre>
      </details>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
        <button type="button" class="gc-btn" id="gce-go-svg" title="Download .svg (with embedded math + companion .md if checked)">SVG${prefs.withMd ? ' + MD' : ''}</button>
        <button type="button" class="gc-btn" id="gce-go-png" title="Download high-res PNG">PNG ${prefs.scale}×</button>
        <button type="button" class="gc-btn" id="gce-go-jpg" title="Download high-res JPG">JPG ${prefs.scale}×</button>
        <button type="button" class="gc-btn" id="gce-go-md" title="Download Markdown math specification only">MD Spec</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;background:#1e2631;border:1px solid #475569;border-radius:6px;padding:6px">
        <button type="button" class="gc-btn sm${window.GeoBridge && window.GeoBridge.isAnimating() ? ' pri' : ''}" id="gce-anim-tog" style="justify-content:center;font-size:10px" title="Toggle Live WLED Phase Animation on canvas">${window.GeoBridge && window.GeoBridge.isAnimating() ? '⏸ Pause Loop' : '▶ Live Loop'}</button>
        <button type="button" class="gc-btn sm" id="gce-anim-svg" style="justify-content:center;font-size:10px" title="Export self-contained looping Animated SVG">✦ Anim SVG</button>
        <button type="button" class="gc-btn sm" id="gce-anim-webm" style="justify-content:center;font-size:10px" title="Record 3-second looping WebM video">🎬 3s WebM</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;background:#1c2530;border:1px solid #34d399;border-radius:6px;padding:6px">
        <button type="button" class="gc-btn sm" id="gce-send-abd" style="justify-content:center;font-size:10px;color:#6ee7b7" title="Send Border / Medallion directly to ABDCraft library with math .md &amp; hash">→ ABDCraft</button>
        <button type="button" class="gc-btn sm" id="gce-send-clip" style="justify-content:center;font-size:10px;color:#7dd3fc" title="Send Artwork / Clipart to ClipArt &amp; PressCraft shared library">→ PressCraft</button>
        <button type="button" class="gc-btn sm pri" id="gce-save-plug" style="justify-content:center;font-size:10px" title="Save to PluginsCraft GeoCraft Asset Library (Borders, Backgrounds, Artwork, Designs)">🧩 Plugin Lib</button>
      </div>
      <button type="button" class="gc-btn pri" id="gce-go-pack" style="height:32px;justify-content:center;font-size:12px">📦 Export Full Art / Clipart Pack (.svg + .png + .jpg + .md)</button>
      `}
    `;

    dlg.querySelector('#gce-close').onclick = () => { dlg.style.display = 'none'; };
    dlg.querySelector('#gce-dock-l').onclick = () => dockExport('left', paperColor);
    dlg.querySelector('#gce-dock-r').onclick = () => dockExport('right', paperColor);
    dlg.querySelector('#gce-min').onclick = () => { prefs.minimized = !prefs.minimized; renderDialog(paperColor); };
    const ehd = dlg.querySelector('#gce-drag');
    ehd.onpointerdown = (e) => {
      if (e.target.closest('button')) return;
      const r = dlg.getBoundingClientRect();
      dlg.style.transform = 'none'; dlg.style.left = r.left + 'px'; dlg.style.top = r.top + 'px'; dlg.style.right = 'auto';
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => {
        dlg.style.left = Math.max(4, Math.min(window.innerWidth - 120, ev.clientX - ox)) + 'px';
        dlg.style.top = Math.max(28, Math.min(window.innerHeight - 50, ev.clientY - oy)) + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        const rr = dlg.getBoundingClientRect();
        if (rr.left < 40) dockExport('left', paperColor);
        else if (window.innerWidth - rr.right < 40) dockExport('right', paperColor);
        else prefs.dock = 'float';
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    };
    if (prefs.minimized) return;

    const pre = dlg.querySelector('#gce-md-prev');
    if (pre) pre.textContent = mdPreview;
    dlg.querySelector('#gce-name').oninput = (e) => { prefs.baseName = e.target.value; };
    dlg.querySelector('#gce-name').onchange = () => renderDialog(paperColor);
    dlg.querySelector('#gce-cat').onchange = (e) => { prefs.category = e.target.value; renderDialog(paperColor); };
    dlg.querySelector('#gce-bounds').onchange = (e) => { prefs.tightCrop = e.target.value === 'tight'; renderDialog(paperColor); };
    dlg.querySelector('#gce-scale').onchange = (e) => { prefs.scale = Number(e.target.value) || 2; renderDialog(paperColor); };
    dlg.querySelector('#gce-jpgq').onchange = (e) => { prefs.jpgQuality = Number(e.target.value) || 0.92; renderDialog(paperColor); };
    dlg.querySelector('#gce-withmd').onchange = (e) => { prefs.withMd = !!e.target.checked; renderDialog(paperColor); };
    dlg.querySelector('#gce-trans').onchange = (e) => { prefs.pngTransparent = !!e.target.checked; renderDialog(paperColor); };
    dlg.querySelector('#gce-filters').onchange = (e) => { prefs.includeFilters = !!e.target.checked; renderDialog(paperColor); };
    dlg.querySelector('#gce-flatten').onchange = (e) => { prefs.flatten = !!e.target.checked; renderDialog(paperColor); };

    const curOpts = () => ({ ...prefs, baseName: slugify(prefs.baseName), bgColor: paperColor || '#ffffff' });
    dlg.querySelector('#gce-go-svg').onclick = () => exportSvgWithOptionalMd(curOpts());
    dlg.querySelector('#gce-go-png').onclick = () => rasterizeAndDownload({ ...curOpts(), transparent: prefs.pngTransparent }, 'png');
    dlg.querySelector('#gce-go-jpg').onclick = () => rasterizeAndDownload({ ...curOpts(), transparent: false }, 'jpg');
    dlg.querySelector('#gce-go-md').onclick = () => exportMdOnly(curOpts());
    dlg.querySelector('#gce-go-pack').onclick = () => exportFullPack(curOpts());
    if (dlg.querySelector('#gce-anim-tog')) dlg.querySelector('#gce-anim-tog').onclick = () => { if (window.GeoBridge) { window.GeoBridge.toggleLiveAnimation(); renderDialog(paperColor); } };
    if (dlg.querySelector('#gce-anim-svg')) dlg.querySelector('#gce-anim-svg').onclick = () => { if (window.GeoBridge) window.GeoBridge.exportAnimatedSvg(prefs.baseName); };
    if (dlg.querySelector('#gce-anim-webm')) dlg.querySelector('#gce-anim-webm').onclick = () => { if (window.GeoBridge) window.GeoBridge.recordWebmLoop(prefs.baseName, 3); };
    if (dlg.querySelector('#gce-send-abd')) dlg.querySelector('#gce-send-abd').onclick = () => { if (window.GeoBridge) window.GeoBridge.sendToAbdCraft(prefs.baseName); };
    if (dlg.querySelector('#gce-send-clip')) dlg.querySelector('#gce-send-clip').onclick = () => { if (window.GeoBridge) window.GeoBridge.sendToClipArtPressCraft(prefs.baseName); };
    if (dlg.querySelector('#gce-save-plug')) dlg.querySelector('#gce-save-plug').onclick = () => { if (window.GeoBridge) window.GeoBridge.saveToPluginLibrary(prefs.category || 'Design', prefs.baseName); };
  }

  window.GeoExport = {
    prefs,
    slugify,
    getArtworkBounds,
    collectMathBundle,
    buildMathMarkdown,
    buildEnrichedSvg,
    exportSvgWithOptionalMd,
    exportPng: (opts) => rasterizeAndDownload({ ...prefs, ...(opts || {}) }, 'png'),
    exportJpg: (opts) => rasterizeAndDownload({ ...prefs, ...(opts || {}), transparent: false }, 'jpg'),
    exportMdOnly,
    exportFullPack,
    restoreRecipesFromSvg,
    restoreLosslessSvg,
    flattenCanvasLayers,
    openExportDialog,
  };
})();

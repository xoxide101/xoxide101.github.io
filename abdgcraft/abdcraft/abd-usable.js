/* ABD usable parts (2026-12-26): every kind of thing the apps can USE, as one list for the Art library (and any picker):
   Decorations live in the art database (pictures, line art); this file adds the other kinds, drawn live by their own engines:
   Brushes (pens, shaped brush strokes, My brushes), Stamps (brush shapes: stroke shapes and picture stamps),
   Segments (border strips and line dividers), Corners (a matching corner for every strip).
   ABD_usable.KINDS → [{id, l, tip}];  ABD_usable.items() → [{kind, grp, key, label, tip, vb, svg, info}]  (built once, cached; 'abd-brushlib' rebuilds) */
(function () {
  'use strict';
  const SEGOV = {};   // live settings for the scene segment groups (the library’s settings bar): { group name: { key: value } }
  const KINDS = [
    { id: 'brush', l: 'Brushes', tip: 'Pens and brushes: what draws a line (tip, pressure, texture, technique, ink, deposit)' },
    { id: 'stamp', l: 'Stamps', tip: 'Brush shapes: the mark a brush lays down, stretched along a line or stamped again and again' },
    { id: 'segment', l: 'Segments', tip: 'Border strips (the sides of a border) and line dividers (a decorative line across a page that fades out)' },
    { id: 'corner', l: 'Corners', tip: 'Corners that turn a strip round a bend, made to match each strip' },
  ];
  const r2 = (v) => Math.round(v * 100) / 100, esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S_CURVE = Array.from({ length: 70 }, (_, i) => [14 + i * 2.6, 60 - Math.sin(i / 11) * 30]);
  const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296 % 1;
  let cache = null;
  // the brush pack converted from a Procreate bundle (packs/procreate: server only): an index of sets, each set loaded when opened
  const PACK = { index: null, sets: {} }, packBase = () => (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const ROOT = packBase();
  async function packIndex() { if (PACK.index) return PACK.index; try { const r = await fetch(ROOT + 'packs/procreate/index.json', { cache: 'no-store' }); PACK.index = r.ok ? await r.json() : { index: [] }; } catch (e) { PACK.index = { index: [] }; } return PACK.index; }
  async function packSet(f) { if (PACK.sets[f]) return PACK.sets[f]; const j = await (await fetch(ROOT + 'packs/procreate/' + f)).json(); PACK.sets[f] = j; cache = null; return j; }
  // the pack look: Procreate's soft spray reads as blur here, so it is drawn crisper (dry skip if textured, else solid; airbrush as ink),
  // and weight is kept moderate: lines (brushes, and stamps packed into a solid line) get a lower top size; picture stamps keep theirs.
  // raw = true gives Procreate's settings as converted (for comparing)
  function packSpec(b, o = {}) { const sp = Object.assign({}, b.s, b.d && o.tip !== false ? { tipD: b.d } : {}, b.l && o.tip !== false && o.tones !== false ? { tipL: b.l } : {}); if (!b.d) delete sp.stamp; if (o.raw) return sp;
    if (sp.deposit === 'spray') sp.deposit = sp.texture && sp.texture !== 'none' ? 'dryskip' : 'solid'; if (sp.medium === 'air') sp.medium = 'ink'; if (sp.art === 'softink') sp.art = 'inktaper';
    if (!sp.stamp) sp.size = Math.min(+sp.size || 1, 1.2); else if ((sp.stamp.spacing || 1) < 1) sp.size = Math.min(+sp.size || 1, 0.9);
    return sp; }
  function packed(out) {
    Object.entries(PACK.sets).forEach(([f, j]) => (j.brushes || []).forEach((b, i) => { const sp = packSpec(b);
      let svg = ''; try { svg = window.ABD_strokes ? ABD_strokes.render([S_CURVE], sp, { seed: 3, gid: 'pk' + f.length + '_' + i + '_' }) : ''; } catch (e) { svg = ''; }
      const base = { grp: 'Procreate: ' + j.set, tip: 'From the Procreate bundle, set ' + j.set + (b.b ? ' (built-in tip ' + b.b.replace(/\.(jpg|png)$/i, '') + ')' : ''), info: { Set: j.set, Pressure: sp.pressure, Technique: sp.technique, Texture: sp.texture, Deposit: sp.deposit, Medium: sp.medium, Shape: b.d ? 'traced tip (vector)' : 'stroke shape ' + (sp.art || '') }, pack: { f, i, b, spec: sp, set: j.set } };
      out.push(Object.assign({ kind: 'brush', key: 'brush:pc:' + f + ':' + i, label: b.n, vb: [0, 0, 200, 120], svg }, base));
      if (b.d && sp.stamp) out.push(Object.assign({ kind: 'stamp', key: 'stamp:pc:' + f + ':' + i, label: b.n, vb: [-0.55, -0.55, 1.1, 1.1], svg: `<path d="${b.d}" fill="#2a1d14" fill-rule="evenodd"/>` }, base)); }));
  }
  function brushes(out) {
    const S = window.ABD_strokes; if (!S) return;
    Object.entries(S.TYPES || {}).forEach(([k, t]) => { let svg = ''; try { svg = S.render([S_CURVE], k, { seed: 3, gid: 'u' + k }); } catch (e) { return; }
      out.push({ kind: 'brush', grp: /^art_/.test(k) ? 'Shaped brush strokes' : 'Pens and brushes', key: 'brush:' + k, label: t.l.replace(/^Brush stroke: (.)/, (m, c) => c.toUpperCase()), tip: t.tip, vb: [0, 0, 200, 120], svg, info: { Engine: 'abd-strokes.js', Name: k, Shape: t.art ? 'stroke shape ' + t.art : t.tip ? 'tip ' + (t.tipK || '') : '', Medium: t.medium || '' } }); });
    Object.entries(S.OVER || {}).filter(([, v]) => v.mine).forEach(([k, v]) => { let svg = ''; try { svg = S.render([S_CURVE], v.spec, { seed: 3, gid: 'u' + k }); } catch (e) { return; }
      out.push({ kind: 'brush', grp: 'My brushes', key: 'brush:' + k, label: v.l.replace(/^🖌 /, ''), tip: v.tip, vb: [0, 0, 200, 120], svg, info: { Kept: 'in this browser only', Pressure: v.spec.pressure, Deposit: v.spec.deposit, Texture: v.spec.texture } }); });
  }
  function stamps(out) {
    const S = window.ABD_strokes; if (!S) return;
    Object.entries(S.ARTS || {}).forEach(([k, a]) => { let P; try { P = a.make(rng(7), 0, 4); } catch (e) { return; }
      const pt = (p) => (Array.isArray(p) ? p : [p.x, p.y]), d = (P || []).map((poly) => 'M' + poly.map((p) => { const q = pt(p); return r2(8 + q[0] * 184) + ' ' + r2(60 + q[1] * 70); }).join('L') + 'Z').join('');
      const ops = new Set((P || []).map((poly) => poly.op || 1));
      out.push({ kind: 'stamp', grp: a.mode === 'repeat' ? 'Repeating stamps' : 'Stroke shapes (stretched)', key: 'stamp:' + k, label: a.l, tip: a.tip, vb: [0, 0, 200, 120], svg: `<path d="${d}" fill="#2a1d14" fill-rule="nonzero"${ops.size > 1 ? ' fill-opacity=".8"' : ''}/>`, info: { Engine: 'abd-strokes.js', Name: k, Mode: a.mode === 'repeat' ? 'stamped again and again along the line' : 'stretched along the whole line', Parts: (P || []).length } }); });
    if (window.ABD_brushlib) ABD_brushlib.list().filter((b) => b.tipD).forEach((b) => out.push({ kind: 'stamp', grp: 'My picture stamps', key: 'stamp:my_' + b.id, label: b.name, tip: 'From ' + b.set + ' (kept in this browser only)', vb: [-0.55, -0.55, 1.1, 1.1], svg: `<path d="${b.tipD}" fill="#2a1d14" fill-rule="evenodd"/>`, info: { Set: b.set, Spacing: b.spec.stamp ? r2(b.spec.stamp.spacing) : '', Turns: b.spec.stamp ? b.spec.stamp.rot : '' } }));
  }
  // art for the border's spots (abd-artspots.js): corner fans and corner pictures (mirrored into each corner), whole compasses/sundials for a corner or centre, centre pieces for the middle of a side
  function artSpots(out, want) { const A = window.ABD_artspots; if (!A || typeof ICONS === 'undefined') return;
    A.ids.forEach((id) => { const ic = ICONS[id]; if (!ic) return; const corner = /^artc-/.test(id), whole = /^art-(compass|sundial)-/.test(id), kind = corner || whole ? 'corner' : 'segment'; if (kind !== want) return;
      const it = { kind, grp: corner ? 'Art corners (mirrored into each corner)' : whole ? 'Whole art for a corner or centre' : 'Segment centres (art)', key: kind + ':' + id, label: ic[0].replace(/^(Corner fan|Corner|Centre arch|Centre): /, (m, w) => (w === 'Corner fan' ? 'Fan: ' : w === 'Centre arch' ? 'Arch: ' : '')).replace(/^./, (c) => c.toUpperCase()), tip: ic[0], vb: [0, 0, 24, 24],
        info: { Engine: 'abd-artspots.js (from the shape makers)', Id: id, Place: corner ? 'top-left, mirrored into each corner' : whole ? 'any corner or the middle of a side' : 'the middle of a side' } };
      Object.defineProperty(it, 'svg', { get: () => ic[1], enumerable: true }); out.push(it); }); }
  function segments(out) {
    const G = window.ABD_geo;
    if (G) G.fams('seg').forEach((f) => { let a; try { a = G.make({ kind: 'seg', fam: f }); } catch (e) { return; }
      out.push({ kind: 'segment', grp: 'Border strips', key: 'segment:' + f, label: f.charAt(0).toUpperCase() + f.slice(1), tip: 'A border strip: repeats along each side of a border', vb: a.vb, svg: a.body, info: { Engine: 'abd-geo.js', Family: f, Size: 'one band; joins end to end' } });
      try { const c = G.make({ kind: 'corner', fam: 'match', seg: { fam: f, v: {} } }), U = c.vb[2], sv = a.vb, L = U * 2.2;
        // shown in place: the corner with a short run of its strip going off to the right and downwards
        const run = `<svg width="${L}" height="${U}" viewBox="${sv.join(' ')}" preserveAspectRatio="xMinYMid slice" overflow="hidden">${a.body}</svg>`;
        const svgL = `<g>${c.body}</g><g transform="translate(${U} 0)">${run}</g><g transform="translate(0 ${U}) rotate(90) scale(1 -1)">${run}</g>`;
        out.push({ kind: 'corner', grp: 'Matching corners', key: 'corner:match-' + f, label: 'Corner for ' + f.charAt(0).toUpperCase() + f.slice(1), tip: 'The strip’s rails turned round the corner, with an ornament at the bend', vb: [0, 0, U + L, U + L], svg: svgL, info: { Engine: 'abd-geo.js', Strip: f } }); } catch (e) { /* skip */ } });
    const D = window.ABD_divart; if (D) D.STYLES.forEach(([st, l]) => { let b = ''; try { b = D.render({ st, col: '#2a1d14', taper: 60, fade: 45, pic: 'star', fl: 1, seed: 3 }, 180, 16, 'ud' + st); } catch (e) { return; }
      out.push({ kind: 'segment', grp: 'Line dividers', key: 'segment:div-' + st, label: l, tip: 'A decorative line across a page: does not join the corners, tapers and fades into the space', vb: [-92, -30, 184, 60], svg: b, info: { Engine: 'abd-shapes-dividers.js', Style: st, Sizes: 'any length; heavy, mid or light' } }); });
    // ready divider sets (abd-dividers.js): whole-page layouts of lines that stop short of the corners, shown on a small page
    const SETS = { 'Title and footer rules': [{ st: 'fleuron', dir: 'h', pos: 10, len: 55 }, { st: 'swell', dir: 'h', pos: 90, len: 45 }], 'Chapter break (middle)': [{ st: 'fleuron', dir: 'h', pos: 50, len: 50, sz: 120 }],
      'Letterhead': [{ st: 'diamond', dir: 'h', pos: 12, len: 70 }, { st: 'dots3', dir: 'h', pos: 92, len: 50, sz: 80 }], 'Vines up the sides': [{ st: 'vine', dir: 'v', pos: 13, len: 60, twin: true, col: '#3f6b2a' }],
      'Hearts top and bottom': [{ st: 'hearts', dir: 'h', pos: 7, len: 50, twin: true, col: '#b4233c', sz: 80 }], 'Art deco frame (no corners)': [{ st: 'deco', dir: 'h', pos: 8, len: 50, twin: true, col: '#8a6a1a' }, { st: 'deco', dir: 'v', pos: 12, len: 40, twin: true, col: '#8a6a1a' }],
      'Beads all round (no corners)': [{ st: 'beads', dir: 'h', pos: 10, len: 60, twin: true, sz: 70 }, { st: 'beads', dir: 'v', pos: 12, len: 55, twin: true, sz: 70 }], 'Wave scrolls': [{ st: 'wave', dir: 'h', pos: 9, len: 55, twin: true, col: '#1e3a8a' }] };
    if (D) Object.entries(SETS).forEach(([n, L], si) => { let b = '<rect x="1" y="1" width="198" height="138" rx="3" fill="#fff" stroke="#e3dccf"/>'; try { L.forEach((d, j) => [d.pos].concat(d.twin ? [100 - d.pos] : []).forEach((pos, t) => {
        const v = d.dir === 'v', len = (v ? 140 : 200) * d.len / 100, h = 12 * (d.sz || 100) / 100, k = len / 180, body = D.render({ st: d.st, col: d.col || '#2a1d14', taper: 60, fade: 45, pic: 'star', fl: 1, seed: 3 }, 180, 16, 'us' + si + j + t);
        b += `<g transform="translate(${v ? 200 * pos / 100 : 100} ${v ? 70 : 140 * pos / 100})${v ? ' rotate(90)' : ''} scale(${r2(k)} ${r2(k * h / 16 * 180 / len * len / 180)})">${body}</g>`; })); } catch (e) { return; }
      out.push({ kind: 'segment', grp: 'Divider sets (whole page)', key: 'segment:divset-' + si, label: n, tip: 'Ready lines for a page: top, bottom, sides or middle, stopping short of the corners', vb: [0, 0, 200, 140], svg: b, info: { Engine: 'abd-dividers.js', Lines: L.length + (L.some((d) => d.twin) ? ' (with mirror)' : '') } }); });
    // scenes as lines: shelves and rows (abd-shapes-shelves.js, abd-shapes-rows.js); drawn on first look (lazy), two seeds each
    // Each strip keeps its recipe (engine, family, settings, seed). The ones made up to 2026-12-27 are the BASELINE: a frozen copy of each
    // (strips-baseline.js, loaded when a strip group opens) is shown as saved; moving a setting in the library draws it live from the recipe.
    const SH = window.ABD_shelf, RW = window.ABD_rows, MS = window.ABD_masonry;
    const drawR = (rc, ov, uid) => (rc.eng === 'masonry' ? MS.render(Object.assign({}, rc.o, ov), rc.seed, 400, 110, uid, false) : rc.eng === 'shelf' ? SH.render(Object.assign({}, rc.o, ov), rc.seed, 400, 110, uid, false) : RW.render(rc.fam, Object.assign({}, ov, rc.o), rc.seed, 400, 110, uid, false));
    const recipeText = (rc) => Object.entries(rc.o).map(([k, v]) => k + ' ' + v).join(', ');
    const lazy = (o, rc, uid) => { let v, vk; o.recipe = rc; o.info = Object.assign(o.info || {}, { Family: rc.eng === 'shelf' ? 'shelf' : rc.eng === 'masonry' ? 'masonry wall' : rc.fam, Settings: recipeText(rc), Seed: rc.seed, Baseline: 'saved 2026-12-27 (frozen copy)' });
      Object.defineProperty(o, 'svg', { get: () => { const ov = SEGOV[o.grp] || {}, k = JSON.stringify(ov), B = window.ABD_stripBase; if (k === '{}' && B && B[o.key]) return B[o.key];
        if (v == null || k !== vk) { vk = k; try { v = drawR(rc, ov, uid); } catch (e) { v = ''; } } return v; }, enumerable: true }); o.live = true; return o; };
    if (SH) ['rainbow', 'blues', 'lavender', 'earthy', 'pastel', 'antique'].forEach((n, i) => [1, 2].forEach((tiers) => out.push(lazy({ kind: 'segment', grp: 'Shelves (books and things)', key: `segment:shelf-${i + 1}-${tiers}`, label: `${n[0].toUpperCase() + n.slice(1)} shelf${tiers === 2 ? ', two tiers' : ''}`, tip: 'A shelf as a line or segment: books, stacks, plants, lamps (Shape maker › Shelves & mantels for every setting)', vb: [0, 0, 400, 110], info: { Engine: 'abd-shapes-shelves.js', Colours: n } },
      { eng: 'shelf', o: { theme: i + 1, tiers, cab: tiers === 2 && i % 2 ? 1 : 0, ends: i % 3, veg: 0 }, seed: 200 + i * 7 + tiers }, `ush${i}${tiers}`))));
    if (SH) [['Snake plants', { plants: 1, pvar: 1 }], ['Pothos', { plants: 2, pvar: 2 }], ['Succulents', { plants: 3, pvar: 3 }], ['Ferns', { plants: 4, pvar: 4 }], ['Monstera', { plants: 5, pvar: 5 }],
      ['Old school books', { theme: 6, era: -100, ends: 3, plants: 0 }], ['Contemporary books', { theme: 1, era: 100, ends: 0, plants: 0 }], ['Books to books', { theme: 2, plants: 0, ends: 0, props: 0, dens: 100 }], ['Bookends', { theme: 4, ends: 3, plants: 0 }], ['Old and new mixed', { theme: 5, era: 0, ends: 1 }],
      ['Matching sets', { theme: 1, bk: 2, sh: 3 }], ['Leather collection', { theme: 6, bk: 3, sh: 4, ends: 3 }], ['Library bound', { theme: 2, bk: 4, sh: 6, ends: 0 }], ['Special editions', { theme: 6, bk: 5, sh: 5 }], ['Children’s books', { theme: 5, bk: 6, sh: 8 }],
      ['Paperbacks and spiral bound', { theme: 1, bk: 7, sh: 2 }], ['Binders', { theme: 1, bk: 8, sh: 4, ends: 0 }], ['Magazines and folders', { theme: 4, bk: 9, sh: 2 }], ['Office organiser', { theme: 5, bk: 10, sh: 4, arr: 4 }], ['Old book recycler', { theme: 4, bk: 11, sh: 7, arr: 4 }],
      ['Books lying in piles', { theme: 1, bk: 1, arr: 3, sh: 2 }], ['Pages out', { theme: 6, bk: 3, arr: 2, sh: 3 }], ['Binders, pages out', { theme: 2, bk: 8, arr: 2, sh: 6 }], ['White cubbies', { theme: 5, sh: 8, bk: 1 }], ['Black metal shelf', { theme: 6, sh: 5, bk: 2 }]]
      .forEach(([n, b], i) => out.push(lazy({ kind: 'segment', grp: 'Shelves (books and things)', key: `segment:shelf-x${i + 1}`, label: n, tip: 'A shelf as a line or segment (Shape maker › Shelves & mantels for every setting)', vb: [0, 0, 400, 110], info: { Engine: 'abd-shapes-shelves.js', Shelf: n } },
        { eng: 'shelf', o: Object.assign({ theme: 4, ends: 1 }, b), seed: 300 + i * 13 }, `ushx${i}`)));
    // masonry walls (abd-shapes-masonry.js): material, bond, grout, condition, colour, mix, plinth, top — 41 to start from
    if (MS) [["White brick, white grout", {"mat": 1, "col": 1, "grout": 1}], ["Classic red brick", {"mat": 1}], ["Buff brick, English bond", {"mat": 1, "col": 3, "bond": 3}], ["Dark red Flemish bond", {"mat": 1, "col": 6, "bond": 4, "grout": 2}], ["Charcoal stack bond, black grout", {"mat": 1, "col": 9, "bond": 2, "grout": 4}], ["Painted blue brick", {"mat": 1, "col": 11, "grout": 1}], ["Orange herringbone", {"mat": 1, "col": 4, "bond": 10}], ["Red basketweave", {"mat": 1, "bond": 11, "grout": 5}], ["Common bond with coping", {"mat": 1, "col": 7, "bond": 5, "cap": 1}], ["Monk bond", {"mat": 1, "col": 5, "bond": 6}], ["English garden wall", {"mat": 1, "col": 5, "bond": 7, "cap": 2}], ["Flemish garden wall, plum", {"mat": 1, "col": 8, "bond": 8}], ["Header bond, cream", {"mat": 1, "col": 2, "bond": 9, "grout": 3}], ["Reclaimed brick", {"mat": 2}], ["Reclaimed, old and weathered", {"mat": 2, "cond": 4, "grout": 7}], ["Reclaimed, broken top", {"mat": 2, "cond": 3}], ["Brick discovered under plaster", {"mat": 1, "cond": 5}], ["Brick screen (sparse)", {"mat": 1, "col": 4, "cond": 2, "cap": 1}], ["Mixed bricks", {"mat": 1, "mix": 70}], ["Glazed green brick", {"mat": 3, "col": 12}], ["Glazed blue, stack bond", {"mat": 3, "bond": 2}], ["Concrete blocks", {"mat": 4}], ["Sand-lime, random ashlar", {"mat": 5, "bond": 12}], ["Ledgestone", {"mat": 6}], ["Polygonal masonry", {"mat": 7}], ["Polygonal, black grout", {"mat": 7, "grout": 4}], ["River rock", {"mat": 8}], ["Broken rock, dry laid", {"mat": 9}], ["Fieldstone", {"mat": 10}], ["Fieldstone, old with moss", {"mat": 10, "cond": 4, "cap": 3}], ["Mud brick (adobe)", {"mat": 11}], ["Cob with shards", {"mat": 12}], ["Gabion cages", {"mat": 13}], ["Glass blocks", {"mat": 14}], ["Glass blocks, green tint", {"mat": 14, "col": 12}], ["Bottle wall", {"mat": 15}], ["Can wall", {"mat": 16, "mix": 30}], ["Brick on a stone plinth", {"mat": 1, "base": 10, "cap": 1}], ["Reclaimed brick on river rock", {"mat": 2, "base": 8}], ["Glass blocks on brick", {"mat": 14, "base": 1}], ["Stone ruin, discovered", {"mat": 7, "cond": 5}]]
      .forEach(([n, b], i) => out.push(lazy({ kind: 'segment', grp: 'Walls and masonry', key: `segment:masonry-${i + 1}`, label: n, tip: 'A wall as a line or segment (Shape maker › Scenes & rows › Masonry wall, or the Strip composer, for every setting)', vb: [0, 0, 400, 110], info: { Engine: 'abd-shapes-masonry.js', Wall: n } },
        { eng: 'masonry', o: b, seed: 500 + i * 17 }, `ums${i}`)));
    if (RW) [['wall', ['Brick wall', 'Dry stone wall', 'Pebbles', 'Rock pile', 'Standing stones', 'Slate wall', 'Fieldstone wall', 'Garden wall with caps', 'Cairns', 'Concrete blocks']], ['street', ['Row houses', 'Little village', 'Old town', 'Night skyline', 'Western street', 'Snowy village', 'Classic buildings', 'Modern city', 'Cottages', 'Victorian row']], ['clouds', ['Soft clouds', 'Rain clouds', 'Storm clouds']], ['mountains', ['Misty ranges', 'Snowy peaks', 'Rolling hills', 'Desert mesas']], ['desert', ['Cactus garden']]]
      .forEach(([k, names]) => names.forEach((n, i) => [1, 2].forEach((v) => out.push(lazy({ kind: 'segment', grp: 'Scenes as lines', key: `segment:${k}-${i + 1}-${v}`, label: n + (v === 2 ? ' (2)' : ''), tip: 'A scene as a line or segment (Shape maker › Scenes & rows for every setting)', vb: [0, 0, 400, 110], info: { Engine: 'abd-shapes-rows.js', Style: n } },
        { eng: 'rows', fam: k, o: { style: i + 1 }, seed: 31 + i * 11 + v * 101 }, `urw${k}${i}${v}`)))));
    // your Floral Border pack (purchased: on the server only, never in a repo): lines and segments
    (window.ABD_FLORAL || []).forEach(([n, w, h, P], i) => out.push({ kind: 'segment', grp: 'Your floral borders', key: 'segment:floral-' + (i + 1), label: n, tip: 'From your Floral Border pack: a line or segment (on the server only)', vb: [0, 0, w, h], svg: P.map((d) => `<path d="${d}" fill="#2a1d14"/>`).join(''), info: { Source: 'Floral Border pack (purchased, never in a repo)', Size: Math.round(w) + ' × ' + Math.round(h) } }));
    artSpots(out, 'segment'); artSpots(out, 'corner');
  }
  function items() { if (cache) return cache; const out = []; [brushes, stamps, segments, packed].forEach((f) => { try { f(out); } catch (e) { console.warn('usable', e); } }); return (cache = out); }
  window.addEventListener('abd-brushlib', () => { cache = null; });
  // strips you kept in the Strip composer (abd-strips.js, this browser): frozen copies with their recipe and placement
  const KEPT = 'My strips (kept)';
  function addKept(list) { const out = items(); for (let i = out.length - 1; i >= 0; i--) if (out[i].grp === KEPT) out.splice(i, 1);
    (list || []).forEach((k) => out.push({ kind: 'segment', grp: KEPT, key: 'segment:my-' + k.id, label: k.name || 'My strip', tip: 'A strip you made and kept in the Strip composer: use it as a separator, a top or a bottom section', vb: [0, 0, 400, 110], svg: k.svg, recipe: k.rc, kept: k,
      info: { Engine: k.rc.eng === 'shelf' ? 'abd-shapes-shelves.js' : 'abd-shapes-rows.js', Family: k.rc.eng === 'shelf' ? 'shelf' : k.rc.fam, Settings: Object.entries(k.rc.o).filter(([n]) => n !== 'wood').map(([n, v]) => n + ' ' + v).join(', '), Seed: k.rc.seed,
        Placement: window.ABD_strips ? ABD_strips.placeText(k.place) : '', Colours: k.bw ? 'black and white' : 'colour', Made: (k.made || '').replace('T', ' ').slice(0, 16), Saved: 'frozen copy in this browser' } })); }
  window.ABD_usable = { segOv: SEGOV, KINDS, items, addKept, KEPT, esc, packIndex, packSet, packSpec, get pack() { return PACK; } };
})();

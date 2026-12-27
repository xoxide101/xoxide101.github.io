/* ABDCraft: ART AS CORNERS AND SEGMENT CENTRES. Pictures for the border’s spots made from the shape makers: compass roses
   and sundials (classic, modern, ornate; round or square) as quarter fans for corners and whole medallions for centres,
   drawn hands and paw trails. A corner picture (id artc-…) is drawn for the top-left corner and mirrored into each corner
   by itself, so it always opens towards the page. Pictures are made the first time they are shown (lazy). */
(function () {
  'use strict';
  if (!window.ABD_geo || typeof ICONS === 'undefined') return;
  const GRP = 'Art: corners & centres';
  const L8 = (k) => Math.round(k / 8 * 100);           // compass look k (1..8) as a slider position
  const C = (look, sq, dial) => ({ kind: 'deco', fam: 'compass', v: { look: L8(look), frame: sq ? 100 : 50, dial: dial ? 100 : 50, letters: 0, ticks: 100 }, seed: 1 });
  const H = (g, extra) => ({ kind: 'deco', fam: 'hand', v: Object.assign({ gesture: g, tone: 29, sleeve: -100 }, extra || {}), seed: 1 });
  const P = (a, extra) => ({ kind: 'deco', fam: 'paw', v: Object.assign({ animal: a, style: 100 }, extra || {}), seed: 1 });
  const LN = { 1: 'classic', 3: 'classic nautical', 2: 'modern', 4: 'modern dial', 7: 'ornate', 8: 'ornate gold' };
  // crop: the part of the 200 × 200 art shown — [x, y, w, h]; a corner fan is the quarter beside the centre (centre in the corner)
  const ITEMS = [];
  [1, 3, 2, 4, 7, 8].forEach((k) => [0, 1].forEach((sq) => { const f = sq ? 'square' : 'round';
    ITEMS.push(['artc-compass-' + k + '-' + f, `Corner fan: compass, ${LN[k]} (${f})`, C(k, sq, 0), [94, 94, 90, 90]]);
    ITEMS.push(['art-compass-' + k + '-' + f, `Compass: ${LN[k]} (${f}), a whole little compass for a corner or centre`, C(k, sq, 0), null]); }));
  [1, 3, 2, 4, 7, 8].forEach((k) => [0, 1].forEach((sq) => { const f = sq ? 'square' : 'round';
        ITEMS.push(['art-sundial-' + k + '-' + f, `Sundial: ${LN[k]} (${f}), whole, for a corner or centre`, C(k, sq, 1), null]);
    ITEMS.push(['art-sunhalf-' + k + '-' + f, `Centre arch: half sundial, ${LN[k]} (${f})`, C(k, sq, 1), [0, 0, 200, 112]]); }));
  [[94, 'handshake'], [75, 'high five'], [88, 'praying hands'], [6, 'open hand'], [44, 'peace'], [81, 'fist bump']].forEach(([g, n]) => {
    ITEMS.push(['art-hand-' + g, `Centre: drawn hand, ${n}`, H(g), null]);
    ITEMS.push(['artc-hand-' + g, `Corner: drawn hand, ${n} (pointing in)`, H(g), null, 135]); });
  [[7, 'dog'], [13, 'cat'], [27, 'bear']].forEach(([a, n]) => {
    ITEMS.push(['artc-paws-' + a, `Corner: ${n} paw print (walking in)`, P(a), null, 135]);
    ITEMS.push(['artc-trail-' + a, `Corner: ${n} paw trail walking in from the corner (5 prints)`, P(a, { steps: 50, size: -100, spread: 100 }), null, 135]);
    ITEMS.push(['art-trail-' + a, `Centre: ${n} paw trail along the side (3 prints)`, P(a, { steps: 25, size: -100, spread: 100 }), null, 90]);
    ITEMS.push(['art-paw-' + a, `Centre: ${n} paw print`, P(a), null]); });
  // round 2 (2026-12-27): 100 in each spot group. Geometric designs (rosette, medallion, star, Spirograph, rose curve, snowflake), each
  // nine ways in an ink: whole for a corner or centre (art-w-), a corner fan (artc-) and a centre arch (art-arch-); seasonal pictures whole,
  // pointing in from a corner and centred; and the two compass looks not used above.
  const INK = [['#1d2330', 'ink'], ['#7a1f2b', 'garnet'], ['#1f4d3a', 'forest'], ['#8a6a1a', 'old gold'], ['#23479a', 'royal blue'], ['#5a2a6a', 'plum'], ['#4a3a2a', 'sepia'], ['#b4233c', 'red'], ['#2a6a8a', 'teal']];
  const DN = { rosette: 'rosette', medallion: 'medallion', star: 'star', spiro: 'Spirograph', rose: 'rose curve', snow: 'snow crystal' };
  Object.keys(DN).forEach((f, fi) => { const S0 = ABD_geo.settingsOf('design', f) || []; let x = 7 + fi * 131; const R = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    for (let k = 0; k < 9; k++) { const v = {}, bits = []; S0.forEach(([n, l, mn, df, mx, tip, int]) => { const lim = n === 'w' ? [1.5, f === 'spiro' || f === 'rose' ? 2.6 : 6] : f === 'star' && n === 'inner' ? [18, 58] : f === 'spiro' && n === 'hole' ? [25, 70] : [mn, mx], t = k === 0 ? (n === 'w' ? Math.min(df, lim[1]) : df) : lim[0] + (lim[1] - lim[0]) * (0.12 + 0.76 * R()), val = int || n === 'seed' ? Math.round(t) : Math.round(t * 10) / 10; v[n] = val; if (k && n !== 'w' && n !== 'seed' && bits.length < 2) bits.push(l.toLowerCase() + ' ' + val); });
      if (f === 'spiro') { const P = [[96, 40], [96, 40], [48, 24], [48, 24], [48, 10], [48, 30], [96, 16], [96, 30], [96, 45]][k]; v.big = P[0]; v.small = P[1]; v.hole = [70, 40, 95, 55, 65, 50, 45, 62, 58][k]; v.w = 1.6 + (k % 3) * 0.4; bits.length = 0; bits.push(P[0] + '/' + P[1] + ' teeth'); }
      if (f === 'star' && v.round > 30) v.round = Math.round(v.round / 4);
      const ink = INK[(k + fi * 2) % INK.length], g = { kind: 'design', fam: f, v, col: ink[0], seed: 1 + k }, nm = `${DN[f]} ${k + 1} (${ink[1]}${bits.length ? ', ' + bits.join(', ') : ''})`;
      ITEMS.push(['art-w-' + f + '-' + (k + 1), `Whole: ${nm}, for a corner or centre`, g, null]);
      ITEMS.push(['artc-' + f + '-' + (k + 1), `Corner fan: ${nm}`, g, [94, 94, 90, 90]]);
      ITEMS.push(['art-arch-' + f + '-' + (k + 1), `Centre arch: half ${nm}`, g, [0, 0, 200, 112]]); } });
  [['holly', 'holly'], ['star', 'Christmas star'], ['bell', 'bell'], ['bauble', 'bauble'], ['gift', 'gift box'], ['cane', 'candy cane'], ['tree', 'Christmas tree'], ['snow', 'snowflake'], ['wreath', 'wreath']].filter(([f]) => { try { return ABD_geo.make({ kind: 'deco', fam: f, seed: 7 }).body.length > 0; } catch (e) { return false; } }).forEach(([f, n], fi) => [1, 2].forEach((sd) => { const S0 = ABD_geo.settingsOf('deco', f) || [], v = {}; let x = 3 + fi * 97 + sd * 13; const R = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
    if (sd > 1) S0.forEach(([nm, l, mn, df, mx, tip, int]) => { if (nm === 'w') return; const t = mn + (mx - mn) * (0.2 + 0.6 * R()); v[nm] = int ? Math.round(t) : Math.round(t * 10) / 10; });
    const g = { kind: 'deco', fam: f, v, seed: sd * 7 }, v2 = {}; S0.forEach(([nm, l, mn, df, mx, tip, int]) => { if (nm === 'w') return; const t = mn + (mx - mn) * (0.15 + 0.7 * R()); v2[nm] = int ? Math.round(t) : Math.round(t * 10) / 10; });
    ITEMS.push(['art-w-x' + f + '-' + sd, `Whole: ${n} ${sd}, for a corner or centre`, g, null]);
    ITEMS.push(['artc-x' + f + '-' + sd, `Corner: ${n} ${sd} (pointing in)`, g, null, 135]);
    ITEMS.push(['art-x' + f + '-' + sd, `Centre: ${n} ${sd + 2}`, { kind: 'deco', fam: f, v: v2, seed: sd * 11 }, null]); }));
  [5, 6].forEach((k) => [0, 1].forEach((sq) => { const f = sq ? 'square' : 'round', nm = k === 5 ? 'engraved' : 'starburst';
    ITEMS.push(['artc-compass-' + k + '-' + f, `Corner fan: compass, ${nm} (${f})`, C(k, sq, 0), [94, 94, 90, 90]]);
    ITEMS.push(['art-compass-' + k + '-' + f, `Compass: ${nm} (${f}), a whole little compass for a corner or centre`, C(k, sq, 0), null]);
    ITEMS.push(['art-sunhalf-' + k + '-' + f, `Centre arch: half sundial, ${nm} (${f})`, C(k, sq, 1), [0, 0, 200, 112]]); }));
  let CLIPN = 0;
  const make = (g, crop, rot) => { const a = ABD_geo.make(g), vb = crop || [].concat(a.vb).map(Number), m = Math.max(vb[2], vb[3]);
    return `<svg x="0" y="0" width="24" height="24" viewBox="${vb[0] - (m - vb[2]) / 2} ${vb[1] - (m - vb[3]) / 2} ${m} ${m}">${a.css ? `<style>${a.css}</style>` : ''}${crop && crop[2] !== crop[3] ? `<clipPath id="asc${++CLIPN}"><rect x="${crop[0]}" y="${crop[1]}" width="${crop[2]}" height="${crop[3]}"/></clipPath><g clip-path="url(#asc${CLIPN})">${a.body}</g>` : rot ? `<g transform="rotate(${rot} ${vb[0] + vb[2] / 2} ${vb[1] + vb[3] / 2})">${a.body}</g>` : a.body}</svg>`; };   // a half (arch) is clipped to its half
  ITEMS.forEach(([id, label, g, crop, rot]) => { let svg = null;
    const entry = [label, ''];
    Object.defineProperty(entry, 1, { get() { if (svg == null) { try { svg = make(g, crop, rot); } catch (e) { svg = ''; console.warn('art spot', id, e); } } return svg; }, enumerable: true });
    ICONS[id] = entry; CAT[id] = GRP; });
  if (typeof CATS !== 'undefined' && !CATS.includes(GRP)) CATS.push(GRP);
  // the picker was built before these existed: build it again so the group shows (as packs do)
  setTimeout(() => { try { if (typeof buildPicker === 'function' && document.getElementById('pick')) buildPicker(); } catch (e) { console.warn(e); } }, 0);
  window.ABD_artspots = { ids: ITEMS.map((i) => i[0]), group: GRP };
})();

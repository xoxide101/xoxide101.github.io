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
  const make = (g, crop, rot) => { const a = ABD_geo.make(g), vb = crop || [].concat(a.vb).map(Number), m = Math.max(vb[2], vb[3]);
    return `<svg x="0" y="0" width="24" height="24" viewBox="${vb[0] - (m - vb[2]) / 2} ${vb[1] - (m - vb[3]) / 2} ${m} ${m}">${a.css ? `<style>${a.css}</style>` : ''}${rot ? `<g transform="rotate(${rot} ${vb[0] + vb[2] / 2} ${vb[1] + vb[3] / 2})">${a.body}</g>` : a.body}</svg>`; };
  ITEMS.forEach(([id, label, g, crop, rot]) => { let svg = null;
    const entry = [label, ''];
    Object.defineProperty(entry, 1, { get() { if (svg == null) { try { svg = make(g, crop, rot); } catch (e) { svg = ''; console.warn('art spot', id, e); } } return svg; }, enumerable: true });
    ICONS[id] = entry; CAT[id] = GRP; });
  if (typeof CATS !== 'undefined' && !CATS.includes(GRP)) CATS.push(GRP);
  // the picker was built before these existed: build it again so the group shows (as packs do)
  setTimeout(() => { try { if (typeof buildPicker === 'function' && document.getElementById('pick')) buildPicker(); } catch (e) { console.warn(e); } }, 0);
  window.ABD_artspots = { ids: ITEMS.map((i) => i[0]), group: GRP };
})();

/* ABDCraft shape plugin: TRAVEL SET. The 20 travel pieces from the travel generator (postage stamps, postmarks, passport and visa
   stamps, luggage tags, hotel labels, stickers, tickets, boarding passes, airmail, wax seals, customs labels, metro tickets, cruise
   passes, patches, postcard backs, stamp sheets), shown here by default so they can be found in Components and the Shape maker.
   They are finished colour art (made in Compose from maths shapes, text and stamps); the endless generator is Compose › ✈ Travel.
   Needs shared/abdg-travel-gallery.js (window.ABDG_TRAVEL_GALLERY) loaded first. */
(function () {
  'use strict';
  const G = window.ABDG_TRAVEL_GALLERY;
  if (!window.ABD_geo || !ABD_geo.addShape || !G || !G.length) return;
  const { r2 } = ABD_geo.lib;
  ABD_geo.addShape('travel', { l: 'Travel set', grp: 'Travel set', tip: 'Postage stamps, postmarks, passport and visa stamps, luggage tags, hotel labels, stickers, tickets, boarding passes, airmail, wax seals, metro tickets, cruise passes, patches and postcards (made-up places). Make endless more in Compose › ✈ Travel',
    mainPart: 'main', noLight: () => true,
    pal: { main: '#1d2330' },
    s: [['kind', 'Kind', 0, 0, G.length, '0 = by the seed; ' + G.map((g, i) => `${i + 1} ${g.label}`).join(', '), 1],
      ['size', 'Size', 50, 96, 100, 'How big, in % of the picture'], ['tilt', 'Tilt', -45, 0, 45, 'Turn it']],
    base(o, x) { const n = o.kind ? Math.min(G.length, Math.max(1, Math.round(o.kind))) : 1 + Math.floor(x.rs() * G.length); x.note('kind', G[n - 1].label, o.kind ? 'slider' : 'by the seed');
      return { n, k: o.size / 100, tilt: o.tilt }; },
    parts: [{ id: 'main', l: 'Piece', tip: 'The finished travel piece (its own colours; change it in Compose › ✈ Travel)', draw: (x) => { const g = x.geo, k = g.k, d = 100 - 100 * k;
      const it = G[g.n - 1], T = window.ABDG_travelArt, art = it.svg || (T ? (T.load(), T.wait(it.label)) : '');   // the pictures load after the page; a card until then
      return `<g transform="${g.tilt ? `rotate(${r2(g.tilt)} 100 100) ` : ''}translate(${r2(d)} ${r2(d)}) scale(${r2(k)})">${art}</g>`; } }] });
})();

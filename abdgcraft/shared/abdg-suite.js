/* ABDGCraft suite switcher: the ABDG mark and Borders · Components · Drafting, put into the top bar of whichever
   part is open, so moving between the parts is one click and the parts read as one app.
   Each part keeps working on its own; this only adds the switcher (and the shared colours, abdg-theme.css). */
(function () {
  'use strict';
  const me = document.currentScript && document.currentScript.src;
  const root = me ? me.replace(/shared\/abdg-suite\.js(\?.*)?$/, '') : '../';
  const PARTS = [
    { id: 'abdcraft', l: 'Borders', tip: 'ABDCraft: put segments, corners, centre pieces and decorations together as borders' },
    { id: 'artgen', l: 'Components', tip: 'Art generator: every section as components (decorations, plants, office, geometry & maths…): keep, sheets, packs, clip art' },
    { id: 'compose', l: 'Compose', tip: 'Compose: clip art × geometry in layers: shaped Spirograph on any outline, stamps that follow lines, fractals, booleans, text and special characters; ideas and variations' },
    { id: 'geocraft', l: 'Drafting', tip: 'GeoCraft: compass, protractor, spirograph gears, curves from formulas, brushes and symmetry' },
    { id: 'strips', l: 'Generation', href: 'generate.html', tip: 'Generation: every generator on one page (backgrounds, textures, pots, books, shelves, walls, landscapes, towns, sky) with 🎲 and Create menus; the strip composer is one of them: make new strips (shelves, walls and masonry, sky, mountains and dunes, homes and towns, streets), play with them, keep the ones you like as separators or top and bottom sections' },
    { id: 'books', l: 'Books', href: 'abdcraft/bookskins.html', tip: 'Book skins: photo- and art-realistic book covers, spines and printable wraps from one recipe (math + body, material, art, gilding, colour), any size' },
    { id: 'pots', l: 'Pots', href: 'abdcraft/potskins.html', tip: 'Pot skins: pots, vases, bowls and planters from ten base shapes and layers (material, colour, pattern that wraps round, gilded rim), photo or art look' },
    { id: 'library', l: 'Library', href: 'abdcraft/artdb.html', tip: 'Art library: everything usable in the apps by kind: decorations (pictures, line art), brushes, stamps (brush shapes), segments and corners; search, stars, tags' },
  ];
  const here = /\/artdb\.html$/.test(location.pathname) ? 'library' : /\/(strips|generate)\.html$/.test(location.pathname) ? 'strips' : /\/bookskins\.html$/.test(location.pathname) ? 'books' : /\/potskins\.html$/.test(location.pathname) ? 'pots' : (PARTS.find((p) => !p.href && location.pathname.indexOf('/' + p.id + '/') >= 0) || {}).id;
  // where each part's own top bar is (the switcher goes at its start, after the part's mark if it has one)
  const SPOT = { abdcraft: ['.atb', '.atb .mark'], artgen: ['header', null], geocraft: ['#gc-menubar', null], compose: ['header', null], library: ['header', null], strips: ['header', null], books: ['header', null], pots: ['header', null], qa: ['header', null] };

  function build() {
    const s = document.createElement('span');
    s.className = 'abdg-suite';
    s.innerHTML = `<a class="abdg-mark" href="${root}index.html" title="ABDGCraft (Art Border Design + Geo): the start page">ABDG</a>`
      + PARTS.map((p) => `<a class="abdg-part${p.id === here ? ' on' : ''}" href="${root}${p.href || p.id + '/index.html'}" title="${p.tip}"${p.id === here ? ' aria-current="page"' : ''}>${p.l}</a>`).join('')
      + '<span class="abdg-sep"></span>';
    return s;
  }
  function place() {
    const spot = SPOT[here || (location.pathname.indexOf('/qa/') >= 0 ? 'qa' : '')]; if (!spot) return true;
    const bar = document.querySelector(spot[0]); if (!bar) return false;
    if (bar.querySelector('.abdg-suite')) return true;
    const after = spot[1] && document.querySelector(spot[1]);
    if (after && after.parentNode === bar) { after.style.display = 'none'; bar.insertBefore(build(), after.nextSibling); }   // the ABDG mark stands in for the part's own
    else bar.insertBefore(build(), bar.firstChild);
    return true;
  }
  // the bars are often built by script after load: try until they exist (up to 8 s)
  let n = 0; const tryIt = () => { if (!place() && n++ < 80) setTimeout(tryIt, 100); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryIt); else tryIt();
  window.ABDG = { root, part: here, parts: PARTS.map((p) => p.id) };
})();

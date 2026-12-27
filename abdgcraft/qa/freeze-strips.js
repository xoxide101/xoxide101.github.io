/* Freeze the baseline strips: node qa/freeze-strips.js
   Draws every ready-made strip (shelves, scenes) from its recipe and writes abdcraft/strips-baseline.js,
   so the library shows them exactly as saved even after the engines change. Run once per baseline; never on a whim. */
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '..', 'abdcraft');
global.window = global; global.location = { protocol: 'http:', href: 'http://x/abdcraft/artdb.html', search: '' };
global.addEventListener = () => {}; global.removeEventListener = () => {}; global.dispatchEvent = () => {};
global.document = { createElement: () => ({ getContext: () => null, style: {} }), currentScript: null, addEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [] };
global.localStorage = { getItem: () => null, setItem: () => {} };
['abd-shapes-rows.js', 'abd-shapes-shelves.js', 'abd-shapes-masonry.js', 'abd-shapes-land.js', 'abd-shapes-town.js', 'abd-shapes-collect.js', 'abd-usable.js'].forEach((f) => require(path.join(A, f)));
// one file per library group (abdcraft/strips-base/<group>.js), so opening a group loads only its own drawings
const it = window.ABD_usable.items().filter((x) => x.recipe), groups = {}, D = path.join(A, 'strips-base');
it.forEach((x) => { const g = groups[x.grp] = groups[x.grp] || { base: {}, rec: {} }; g.base[x.key] = x.svg; g.rec[x.key] = x.recipe; });
const day = process.argv[2] || new Date().toISOString().slice(0, 10); if (!fs.existsSync(D)) fs.mkdirSync(D);
let total = 0; Object.entries(groups).forEach(([g, v]) => { const f = g.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.js';
  fs.writeFileSync(path.join(D, f), `/* ABDGCraft strip baseline ${day}, group “${g}”: ${Object.keys(v.base).length} strips frozen exactly as made (qa/freeze-strips.js) */\n`
    + `window.ABD_stripBaseDay = ${JSON.stringify(day)};\nObject.assign(window.ABD_stripRecipes = window.ABD_stripRecipes || {}, ${JSON.stringify(v.rec)});\nObject.assign(window.ABD_stripBase = window.ABD_stripBase || {}, ${JSON.stringify(v.base)});\n`);
  const kb = Math.round(fs.statSync(path.join(D, f)).size / 1024); total += kb; console.log(f, Object.keys(v.base).length, 'strips,', kb, 'KB'); });
console.log('froze', it.length, 'strips,', total, 'KB in', Object.keys(groups).length, 'files');

// abd-marks.js — what a thing is and what it carries, as short marks: shown in the Art library's corners (with a legend) and sent to ClipArtCraft
// with each item (record.marks, facets.marks), so the same identifier follows the art everywhere.
(function () {
  // kind marks (coloured): what it is; one thing can be two (a Procreate stamp brush is a brush stroke and a stamp)
  // feature marks (plain): what it carries
  const MK = {
    brush: ['🖌', 'k-brush', 'Brush stroke: draws a line'],
    stamp: ['⬢', 'k-stamp', 'Stamp: a picture repeated along the line'],
    deco: ['❀', 'k-deco', 'Decoration: a picture placed as art'],
    seg: ['═', 'k-seg', 'Segment / line: a border strip or a line across the page'],
    corner: ['⌐', 'k-corner', 'Corner: where two strips meet'],
    math: ['∑', 'f', 'Math: made from a formula or recipe, remade exactly at any size'],
    master: ['◇', 'f', 'SVG master kept (high quality, the source of PNG and JPG)'],
    line: ['✎', 'f', 'Line art'],
    tones: ['◐', 'f', 'Shading tones: light, mid and solid layers'],
    colour: ['🎨', 'f', 'Colour jitter: each stamp shifts its colour (from Procreate)'],
    pc: ['P', 'f', 'From the Procreate brush pack']
  };
  const ORDER = Object.keys(MK);
  const sort = (ks) => [...new Set(ks)].filter((k) => MK[k]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  // a picture (a row of the art database, or a ClipArtCraft record): decoration, line art, math (built-in pictures and line art tied to a Shape maker family), SVG master
  function ofPicture(r) { const ks = ['deco'];
    if (r.kind === 'line') ks.push('line');
    const prefix = r.setp || (r.set && r.set.prefix) || ''; if (prefix === 'pic' || r.family) ks.push('math');
    if (r.hasmaster || r.master) ks.push('master');
    return sort(ks); }
  // a usable part from abd-usable.js (brush, stamp, segment, corner; pack records carry b = {s, d, l})
  function ofPart(x) { const P = x.pack && x.pack.b, ks = [];
    if (x.marks) return sort(x.marks.slice());   // a part that says what it is (Mine: books, pack designs)
    if (x.kind === 'segment') ks.push('seg', 'math'); else if (x.kind === 'corner') ks.push('corner', 'math');
    else { if (x.kind === 'brush' || P) ks.push('brush'); if (P ? !!(P.d && P.s.stamp) : x.kind === 'stamp') ks.push('stamp'); if (!P) ks.push('math'); }
    if (P && P.l) ks.push('tones'); if (P && P.s.colour) ks.push('colour'); if (P) ks.push('pc');
    return sort(ks); }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = (ks) => `<span class="mk">${sort(ks).map((k) => `<i class="${MK[k][1]}" title="${esc(MK[k][2])}">${MK[k][0]}</i>`).join('')}</span>`;
  // the legend line; the right end holds the sheet button (📄 a sample sheet of what is shown, columns kept)
  const legend = () => `<div id="legend"><b>Marks:</b>${ORDER.map((k) => `<span title="${esc(MK[k][2])}"><i class="${MK[k][1]}">${MK[k][0]}</i>${esc(MK[k][2].split(':')[0].replace(/ \(.*/, ''))}</span>`).join('')}<span style="margin-left:auto" title="A sample sheet of what is shown (up to 200), with names: then save it as SVG, PNG or JPG"><select id="shcols" title="Columns on the sheet">${[4, 5, 6, 8, 10].map((n) => `<option${n === +(localStorage.getItem('abd-lib-shcols') || 6) ? ' selected' : ''}>${n}</option>`).join('')}</select><button data-sheet="1">📄 Sheet of what’s shown</button></span></div>`;
  const CSS = `.mk{position:absolute;top:3px;left:3px;display:flex;gap:2px;flex-wrap:wrap;max-width:72%}
.mk i,#legend i{font-style:normal;font-size:10px;line-height:14px;min-width:14px;padding:0 2px;border-radius:4px;text-align:center;color:#fff;font-weight:600}
.mk i.f,#legend i.f{background:#efe9dd;color:#5b5146;font-weight:normal}
.k-brush{background:#d9822b}.k-stamp{background:#7d4fb3}.k-deco{background:#3f8f4f}.k-seg{background:#2f6fb3}.k-corner{background:#1f8f8f}
#legend{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;font-size:11px;color:#7a6f60;padding:4px 2px 6px;border-bottom:1px solid #e3dccf;margin-bottom:4px}
#legend span{display:inline-flex;gap:4px;align-items:center}`;
  function css() { if (!document.getElementById('mk-css')) { const s = document.createElement('style'); s.id = 'mk-css'; s.textContent = CSS; document.head.append(s); } }
  window.ABD_marks = { MK, ofPicture, ofPart, html, legend, css, sort };
})();

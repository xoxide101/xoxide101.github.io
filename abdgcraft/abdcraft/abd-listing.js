/* ABDGCraft — listing kit, in the browser: any set of pictures (a sheet) → one zip ready for a shop listing.
   ABD_listing.kit(items, { title, colouring, type }) where items = [{ n: name, vb: [x y w h], css, body }]
   The zip holds: listing/01-cover.png, 02-colouring.png (when colouring pages are made), 03-whats-inside.png (2700 × 2025, 4:3),
   listing/listing.md (title, description, 13 tags, picture list), README.txt, svg/ (2400 px masters) and png/ (2400 px, see-through).
   Colouring pages come from the stroke engine (ABD_strokes.brushPicture, noFill). Every SVG is checked as strict XML first
   (a repeated attribute is repaired, keeping the first, as browsers do), so no file in the kit fails to open on its own.
   Needs ABD_pack (zip, raster). Nothing is published: the zip is only downloaded to this computer.
   The same kit from the command line: qa/build-pack.py + qa/build-listing.py. */
(function () {
  'use strict';
  const W = 2700, H = 2025, enc = new TextEncoder();
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'art';
  const ATTR = /\s([\w:.-]+)\s*=\s*("[^"]*"|'[^']*')/g;
  const oneEach = (svg) => svg.replace(/<[A-Za-z][^<>]*>/g, (tag) => { const seen = new Set(); return tag.replace(ATTR, (m, k) => (seen.has(k) ? '' : (seen.add(k), m))); });
  const valid = (svg) => !new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror');
  function clean(svg) { if (valid(svg)) return svg; const r = oneEach(svg); return valid(r) ? r : null; }   // null: still broken, left out (and named)
  const vbOf = (it) => String([].concat(it.vb || [0, 0, 200, 200]).join(' ')).trim().split(/[\s,]+/).map(Number);
  function standalone(it, body, vb) { const v = vb || vbOf(it), sc = 2400 / Math.max(v[2] || 200, v[3] || 200);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(' ')}" width="${Math.round((v[2] || 200) * sc)}" height="${Math.round((v[3] || 200) * sc)}">${body}</svg>`; }
  const dataUri = (svg) => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.replace(/^<\?xml[^>]*>\s*/, ''))));
  // a picture placed on a card: its own image, so the pictures’ styles never mix
  const pic = (svg, x, y, s) => `<image href="${dataUri(svg)}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
  function card(inner, head, sub) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="bg" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#f6ead6"/><stop offset="1" stop-color="#efdcc0"/></radialGradient>
<filter id="sh" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#5a3c14" flood-opacity=".18"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/><rect x="70" y="70" width="${W - 140}" height="${H - 140}" rx="44" fill="#fffdf8" filter="url(#sh)"/>
<g font-family="Georgia,'Times New Roman',serif" fill="#2b2118">${head ? `<text x="190" y="290" font-size="140" font-weight="700">${esc(head)}</text>` : ''}${sub ? `<text x="194" y="380" font-size="56" fill="#8a6a48">${esc(sub)}</text>` : ''}</g>${inner}</svg>`; }

  async function kit(items, o = {}) {
    if (!window.ABD_pack) throw new Error('The pack maker (abd-pack.js) is not loaded on this page.');
    const title = String(o.title || 'Art').trim() || 'Art', type = o.type || 'brushpen', withCol = o.colouring !== false && !!(window.ABD_strokes && ABD_strokes.brushPicture), say = o.progress || (() => {});
    const files = [], left = [], P = [], noCol = [], breathe = () => new Promise((r) => setTimeout(r, 0));   // let the page draw between pictures
    const busy = (it) => (String(it.body).match(/<(path|circle|ellipse|rect|polygon|polyline|line)\b/g) || []).length > 600 || String(it.body).length > 400000;   // painting tracings etc.: no colouring page
    for (let i = 0; i < items.length; i++) { const it = items[i]; const nm = it.n || `Picture ${i + 1}`, base = `${String(i + 1).padStart(2, '0')}-${slug(nm)}`; say(`Preparing ${i + 1} of ${items.length}`); await breathe();
      const c = clean(standalone(it, (it.css ? `<style>${it.css}</style>` : '') + it.body)); if (!c) { left.push(nm); continue; }
      let b = null; if (withCol && busy(it)) noCol.push(nm); else if (withCol) { try { b = clean(standalone(it, ABD_strokes.brushPicture((it.css ? `<style>${it.css}</style>` : '') + it.body, type, { vb: vbOf(it), noFill: true, ink: '#1a1a1a', seed: i + 1 }), [0, 0, 200, 200])); } catch (e) { b = null; } }
      P.push({ nm, base, c, b }); }
    if (!P.length) throw new Error('None of the pictures could be made into files.');
    const N = P.length;
    for (let i = 0; i < N; i++) { const p = P[i]; say(`Saving ${i + 1} of ${N}`); await breathe();
      files.push({ name: `svg/${p.base}${withCol ? '-colour' : ''}.svg`, data: enc.encode(p.c), z: true }, { name: `png/${p.base}${withCol ? '-colour' : ''}.png`, data: await ABD_pack.raster(p.c, 2400, 2400, 'image/png') });
      if (p.b) files.push({ name: `svg/${p.base}-colouring.svg`, data: enc.encode(p.b), z: true }, { name: `png/${p.base}-colouring.png`, data: await ABD_pack.raster(p.b, 2400, 2400, 'image/png') }); }
    const nCol = P.filter((p) => p.b).length, nFiles = N + nCol;
    // 1. cover: up to 18 pictures in 3 rows, title, count badge
    say('Listing pictures');
    const cv = P.slice(0, 18), rows = Math.ceil(cv.length / 6), cell = 330, gx = (W - 260 - 6 * cell) / 5, gy = rows > 1 ? Math.min(140, (H - 700 - rows * cell) / (rows - 1)) : 0, top = 470 + Math.max(0, (H - 700 - rows * cell - (rows - 1) * gy) / 2);   // fewer rows sit in the middle
    let g = cv.map((p, i) => pic(p.c, 130 + (i % 6) * (cell + gx), top + Math.floor(i / 6) * (cell + gy), cell)).join('');
    g += `<g transform="translate(${W - 330} 260) rotate(8)"><circle r="150" fill="#c8553d"/><text y="10" text-anchor="middle" font-family="Georgia,serif" font-size="110" font-weight="700" fill="#fff">${N}</text><text y="70" text-anchor="middle" font-family="Georgia,serif" font-size="38" fill="#fff">designs</text><text y="108" text-anchor="middle" font-family="Georgia,serif" font-size="28" fill="#fff" opacity=".85">${nFiles} files</text></g>`;
    g += `<text x="${W / 2}" y="${H - 130}" text-anchor="middle" font-family="Georgia,serif" font-size="46" fill="#8a6a48">SVG + PNG · instant download</text>`;
    files.push({ name: 'listing/01-cover.png', data: await ABD_pack.raster(card(g, `${title} Doodles`, withCol ? 'Hand-inked clip art · colour + colouring pages' : 'Hand-inked clip art'), W, H, 'image/png') });
    // 2. colour beside colouring
    if (nCol) { const pr = P.filter((p) => p.b).slice(0, 6); let g2 = '';
      pr.forEach((p, i) => { const x = 230 + (i % 2) * 1200, y = 470 + Math.floor(i / 2) * 470; g2 += pic(p.c, x, y, 400) + `<text x="${x + 480}" y="${y + 225}" font-family="Georgia,serif" font-size="80" fill="#c8a27a">→</text>` + pic(p.b, x + 600, y, 400); });
      files.push({ name: 'listing/02-colouring.png', data: await ABD_pack.raster(card(g2, 'Every picture, two ways', 'Full colour for crafts and planners · clean lines to colour in'), W, H, 'image/png') }); }
    // 3. what's inside
    const li = [`<tspan font-weight="700">${N}</tspan> hand-inked designs`, withCol ? '<tspan font-weight="700">Colour</tspan> + <tspan font-weight="700">colouring-page</tspan> versions' : 'Full colour', '<tspan font-weight="700">SVG</tspan> — any size, Cricut &amp; Silhouette', '<tspan font-weight="700">PNG</tspan> — 2400 px, transparent', 'Instant download · one zip file'];
    let g3 = `<text x="190" y="640" font-family="Georgia,serif" font-size="130" font-weight="700" fill="#2b2118">What’s inside</text>` + li.map((t, i) => `<text x="200" y="${800 + i * 100}" font-family="Georgia,serif" font-size="60" fill="#2b2118">• ${t}</text>`).join('');
    P.slice(N > 10 ? 6 : 0, (N > 10 ? 6 : 0) + 4).forEach((p, i) => { g3 += pic(i % 2 && p.b ? p.b : p.c, 1500 + (i % 2) * 520, 430 + Math.floor(i / 2) * 560, 460); });
    files.push({ name: 'listing/03-whats-inside.png', data: await ABD_pack.raster(card(g3), W, H, 'image/png') });
    // listing text + readme
    const low = title.toLowerCase(), tags = [`${low} clipart`, `${low} svg`, 'doodle clipart', 'hand drawn clipart', withCol ? 'coloring pages' : 'clipart bundle', withCol ? 'kids coloring' : 'sticker clipart', 'cricut svg', 'png clipart', 'planner stickers', 'digital download', 'commercial clipart', 'line art bundle', withCol ? 'printable coloring' : 'printable clipart'].map((t) => t.slice(0, 20));
    const md = `# ${title} Doodles — listing draft\n\n## Title (max 140 characters)\n${title} Doodle Clipart Bundle, ${nFiles} Hand-Drawn SVG PNG${withCol ? ', Colour + Colouring Pages' : ''}, Cricut Cut Files, Printable, Planner Stickers\n\n## Description\nBring a hand-drawn touch to your projects with ${N} ${low} doodles.\n\n${withCol ? 'Every picture comes two ways:\n• Full colour — for planners, stickers, cards, classroom displays and crafts\n• Colouring page — clean black lines, ready to print and colour in\n\n' : ''}WHAT YOU GET\n• ${nFiles} SVG files (scale to any size; work with Cricut and Silhouette)\n• ${nFiles} PNG files, 2400 × 2400 px, transparent background\n• One zip download\n\nPICTURES INCLUDED\n${P.map((p) => p.nm).join(', ')}\n\nUSE\n[Fill in your licence terms here.]\n\nThis is a digital download; nothing is shipped. Colours may look slightly different on different screens.\n\n## Tags (13, each ≤ 20 characters)\n${tags.map((t) => '- ' + t).join('\n')}\n\n## Images\n01-cover.png${nCol ? ' · 02-colouring.png' : ''} · 03-whats-inside.png\n${noCol.length ? `\n## No colouring page (too detailed)\n${noCol.join(', ')}\n` : ''}${left.length ? `\n## Left out (could not be made into valid files)\n${left.join(', ')}\n` : ''}`;
    files.push({ name: 'listing/listing.md', data: enc.encode(md), z: true }, { name: 'README.txt', data: enc.encode(`${title} Doodles\n${N} pictures${withCol ? ', each in colour and colouring-page versions' : ''}.\n\nsvg/  vector files (any size, cut machines, print)\npng/  2400 x 2400 px, transparent background\n\nThank you for your purchase!\n[Licence terms go here.]\n`), z: true });
    say('Packing the zip');
    const z = await ABD_pack.zip(files), blob = z instanceof Blob ? z : new Blob([z], { type: 'application/zip' }), name = `${slug(title)}-listing-kit.zip`;
    if (o.download !== false) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); }
    return { name, blob, pictures: N, files: files.length, colouring: nCol, left, noCol, list: files };
  }
  window.ABD_listing = { kit, clean, valid };
})();

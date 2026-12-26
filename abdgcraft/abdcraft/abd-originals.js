// Originals: every piece of art exactly as made, no options, variations or morphing. A preview sheet first, then the files.
//   pictures: the master drawing itself (ICONS), untouched
//   shapes:   each shape family at its normal settings, randomness 0, seed 1, no finish (the look is picked once for all)
// Save rules: the SVG is the master (whole pixels per unit, 2400 px on the long side); PNG (see-through) and JPG (on white) are
// drawn FROM that SVG; every file is listed in a manifest with its SHA-256, and each ZIP part carries its own preview sheet.
(function () {
  const E = (t, a = {}, ...k) => { const e = document.createElement(t); for (const n in a) { const v = a[n]; if (v == null) continue; if (n.startsWith('on')) e[n] = v; else if (n === 'style') e.style.cssText = v; else e.setAttribute(n, v); } e.append(...k.filter((c) => c != null)); return e; };
  const enc = new TextEncoder(), MAX = 2400, PART = 200;
  const safe = (s) => String(s).replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
  const sha = (t) => (window.ABD_gen && ABD_gen.sha256 ? ABD_gen.sha256(t) : '');
  const OPT = { what: 'pictures', cat: '', q: '', look: 'shaded', svg: true, png: true, jpg: true };

  // ---------------------------------------------------------------- the list
  function all() {
    const out = [];
    if (window.ABD_picvary && typeof ICONS !== 'undefined') for (const id of ABD_picvary.ids) out.push({ kind: 'picture', id, label: ICONS[id][0], cat: (typeof CAT !== 'undefined' && CAT[id]) || 'Pictures' });
    if (window.ABD_geo) for (const f of ABD_geo.fams('deco')) { const sp = ABD_geo.shapes[f] || {}; if (sp.pic || /^painting/.test(f)) continue; out.push({ kind: 'shape', id: f, label: sp.l || f, cat: 'Shapes: ' + (sp.grp || 'Other') }); }
    return out;
  }
  const shown = () => all().filter((it) => (OPT.what === 'both' || it.kind === OPT.what.replace(/s$/, '')) && (!OPT.cat || it.cat === OPT.cat) && (!OPT.q || (it.label + ' ' + it.id + ' ' + it.cat).toLowerCase().includes(OPT.q.toLowerCase())));

  // ---------------------------------------------------------------- one original as an SVG master
  function svgOf(it) {
    let vb, body, css = '';
    if (it.kind === 'picture') { vb = [0, 0, 24, 24]; body = ICONS[it.id][1]; }
    else { const a = ABD_geo.make({ kind: 'deco', fam: it.id, v: { wild: -100 }, seed: 1, look: OPT.look, mode: 'colour', trace: [] }); vb = [].concat(a.vb).map(Number); body = a.body; css = a.css || ''; }
    const ppu = Math.max(1, Math.floor(MAX / Math.max(vb[2], vb[3]))), W = Math.round(vb[2] * ppu), H = Math.round(vb[3] * ppu);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(' ')}" width="${W}" height="${H}">${css ? `<style>${css}</style>` : ''}${body}</svg>`;
    return { svg, W, H };
  }
  const uniq = (s, p) => s.replace(/id="([^"]+)"/g, (m, i) => `id="${p}${i}"`).replace(/url\(#([^)]+)\)/g, (m, i) => `url(#${p}${i})`).replace(/href="#([^"]+)"/g, (m, i) => `href="#${p}${i}"`);
  // a preview sheet: every original with its name and ID, 10 across
  function sheet(L, title) {
    const C = 10, cw = 240, ch = 290, rows = Math.ceil(L.length / C), W = C * cw, H = 70 + rows * ch;
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    let s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><text x="20" y="44" font-family="system-ui,sans-serif" font-size="28" fill="#222">${esc(title)} · ${L.length} originals</text>`;
    L.forEach((it, i) => { const x = (i % C) * cw, y = 70 + Math.floor(i / C) * ch, m = svgOf(it).svg.replace('<svg ', `<svg x="${x + 20}" y="${y + 10}" width="200" height="200" `).replace(/ width="\d+" height="\d+">/, '>');
      s += uniq(m, `o${i}_`) + `<text x="${x + cw / 2}" y="${y + 236}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" fill="#222">${esc(it.label.slice(0, 30))}</text><text x="${x + cw / 2}" y="${y + 256}" text-anchor="middle" font-family="monospace" font-size="12" fill="#777">${esc(it.id.slice(0, 32))}</text>`; });
    return s + '</svg>';
  }
  const save = (blob, name) => { const a = E('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

  // ---------------------------------------------------------------- the files: ZIPs of PART originals each
  async function files(L, say) {
    if (!window.ABD_pack) { say('The pack maker (abd-pack.js) is not loaded'); return; }
    const parts = Math.ceil(L.length / PART), stamp = new Date().toISOString().slice(0, 10);
    for (let p = 0; p < parts; p++) {
      const chunk = L.slice(p * PART, (p + 1) * PART), F = [], man = [];
      for (let i = 0; i < chunk.length; i++) { const it = chunk[i], dir = safe(it.cat) + '/', nm = safe(it.id), { svg, W, H } = svgOf(it), row = { kind: it.kind, id: it.id, label: it.label, category: it.cat, width: W, height: H, svg: dir + nm + '.svg', sha256_svg: sha(svg) };
        F.push({ name: row.svg, data: enc.encode(svg), z: true });
        if (OPT.png) { const b = await ABD_pack.raster(svg, W, H, 'image/png'); F.push({ name: dir + nm + '.png', data: b }); row.png = dir + nm + '.png'; }
        if (OPT.jpg) { const b = await ABD_pack.raster(svg, W, H, 'image/jpeg', '#ffffff'); F.push({ name: dir + nm + '.jpg', data: b }); row.jpg = dir + nm + '.jpg'; }
        man.push(row); if (i % 5 === 0) say(`Part ${p + 1} of ${parts}: ${i + 1} of ${chunk.length}…`); }
      const sh = sheet(chunk, `Originals part ${p + 1} of ${parts}`);
      F.unshift({ name: 'preview-sheet.svg', data: enc.encode(sh), z: true });
      const cols = ['kind', 'id', 'label', 'category', 'width', 'height', 'svg', 'png', 'jpg', 'sha256_svg'], q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      F.push({ name: 'manifest.csv', data: enc.encode(cols.join(',') + '\n' + man.map((r) => cols.map((c) => q(r[c])).join(',')).join('\n')), z: true });
      F.push({ name: 'manifest.json', data: enc.encode(JSON.stringify({ app: 'ABDGCraft', what: 'originals (no options, no variation)', rules: 'SVG master, whole pixels per unit, 2400 px long side; PNG and JPG drawn from the SVG', shapes_look: OPT.look, part: p + 1, parts, made: stamp, items: man }, null, 1)), z: true });
      save(await ABD_pack.zip(F), `abdg-originals-${safe(OPT.cat || OPT.what)}-${stamp}-part${p + 1}of${parts}.zip`);
    }
    say(`Done: ${L.length} originals in ${parts} ZIP${parts > 1 ? 's' : ''}`);
  }

  // ---------------------------------------------------------------- the window: preview sheet first, then the files
  function open() {
    document.querySelector('.abd-orig-bg')?.remove();
    const bg = E('div', { class: 'abd-orig-bg', style: 'position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:9400;display:flex;align-items:center;justify-content:center' });
    const win = E('div', { role: 'dialog', 'aria-label': 'Originals', style: 'background:#fff;color:#1e293b;border-radius:10px;width:min(1180px,97vw);height:min(820px,95vh);display:flex;flex-direction:column;font:13px system-ui;box-shadow:0 18px 50px rgba(0,0,0,.35)' });
    const st = E('span', { style: 'color:#475569' }), grid = E('div', { style: 'flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;padding:10px;align-content:start;background:#f8fafc' });
    const catSel = E('select', { title: 'Only one category (or all)', onchange: (e) => { OPT.cat = e.target.value; fill(); } });
    const fillCats = () => { const cats = [...new Set(all().filter((it) => OPT.what === 'both' || it.kind === OPT.what.replace(/s$/, '')).map((it) => it.cat))].sort(); catSel.replaceChildren(E('option', { value: '' }, `Every category (${cats.length})`), ...cats.map((c) => E('option', { value: c, selected: c === OPT.cat || null }, c))); if (OPT.cat && !cats.includes(OPT.cat)) OPT.cat = ''; };
    let run = 0;
    function fill() { const L = shown(), my = ++run; grid.replaceChildren(); st.textContent = `${L.length} originals`;
      let i = 0; const step = () => { if (my !== run) return; const end = Math.min(L.length, i + 60);
        for (; i < end; i++) { const it = L[i], url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(it).svg);
          grid.append(E('figure', { title: `${it.label}\n${it.id}\n${it.cat}`, style: 'margin:0;background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:4px;text-align:center' }, E('img', { src: url, alt: it.label, loading: 'lazy', style: 'width:100%;aspect-ratio:1;object-fit:contain' }), E('figcaption', { style: 'font-size:10px;line-height:1.2;overflow:hidden;white-space:nowrap;text-overflow:ellipsis' }, it.label))); }
        if (i < L.length) setTimeout(step, 0); }; step(); }
    const tick = (k, l, t) => E('label', { title: t, style: 'display:inline-flex;gap:3px;align-items:center' }, E('input', { type: 'checkbox', checked: OPT[k] || null, disabled: k === 'svg' || null, onchange: (e) => { OPT[k] = e.target.checked; } }), l);
    const btn = (l, t, fn) => E('button', { type: 'button', title: t, onclick: fn, style: 'padding:4px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;cursor:pointer' }, l);
    const bar = E('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e2e8f0' },
      E('b', { style: 'font-size:15px' }, '🖼 Originals'),
      E('select', { title: 'Which art', onchange: (e) => { OPT.what = e.target.value; fillCats(); fill(); } }, ...[['pictures', 'Pictures (the master drawings)'], ['shapes', 'Shapes (normal settings, seed 1)'], ['both', 'Pictures and shapes']].map(([v, l]) => E('option', { value: v, selected: v === OPT.what || null }, l))),
      catSel,
      E('input', { type: 'search', placeholder: 'Search (name, ID, category)', value: OPT.q, style: 'width:180px', oninput: (e) => { OPT.q = e.target.value; fill(); } }),
      E('label', { title: 'The look used for shapes (pictures are always exactly as drawn)' }, 'Shapes look ', E('select', { onchange: (e) => { OPT.look = e.target.value; fill(); } }, ...[['shaded', 'Shaded'], ['flat', 'Flat'], ['inked', 'Inked'], ['realistic', 'Realistic']].map(([v, l]) => E('option', { value: v, selected: v === OPT.look || null }, l)))),
      st, E('span', { style: 'flex:1' }),
      btn('✕', 'Close', () => bg.remove()));
    const foot = E('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 12px;border-top:1px solid #e2e8f0' },
      E('span', { style: 'color:#475569' }, 'Save rules: SVG master (2400 px, whole pixels per unit) · PNG and JPG drawn from the SVG · manifest with SHA-256'),
      tick('svg', 'SVG', 'The vector master, always saved'), tick('png', 'PNG', 'A see-through picture made from the SVG'), tick('jpg', 'JPG', 'A picture on white made from the SVG'), E('span', { style: 'flex:1' }),
      btn('1 · Preview sheet (SVG)', 'Save the preview sheet of what is shown: every original with its name and ID', () => { const L = shown(); if (!L.length) return; save(new Blob([sheet(L, 'Originals: ' + (OPT.cat || OPT.what))], { type: 'image/svg+xml' }), `abdg-originals-sheet-${safe(OPT.cat || OPT.what)}.svg`); }),
      btn('2 · Save the files (ZIP)', `Every original shown as its files, in ZIPs of ${PART} (each with its own preview sheet and manifest)`, async (e) => { const L = shown(); if (!L.length) return; e.target.disabled = true; try { await files(L, (t) => { st.textContent = t; }); } finally { e.target.disabled = false; } }),
      window.ABD_listing ? btn('🛍 Listing kit', 'Listing kit of what is shown (up to 60): 3 listing pictures (cover, colour + colouring, what’s inside), the listing text (title, description, 13 tags), a README, and every picture as SVG + PNG with a colouring-page version. Nothing is published.', async (e) => { const L = shown().slice(0, 60); if (!L.length) return; e.target.disabled = true;
        try { const items = L.map((it) => { const m = svgOf(it).svg, vb = (m.match(/viewBox="([^"]+)"/) || [])[1]; return { n: it.label, vb: vb.split(/\s+/).map(Number), body: m.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') }; });
          const r = await ABD_listing.kit(items, { title: OPT.cat || 'Originals', progress: (t) => { st.textContent = t; } }); st.textContent = `✓ Kit saved: ${r.name} (${r.pictures} pictures, ${r.files} files)`; }
        catch (er) { st.textContent = '⚠ ' + er.message; } finally { e.target.disabled = false; } }) : '');
    win.append(bar, grid, foot); bg.append(win); bg.onclick = (e) => { if (e.target === bg) bg.remove(); }; document.body.append(bg);
    fillCats(); fill();
  }
  window.ABD_originals = { open, all, svgOf, sheet, files, opt: OPT };
})();

/* ABDGCraft SAVE ALL AS SVG (2026-12-27): every design on a page saved as our master SVG, one file each, in one go.
   Each file is the engine's own SVG: millimetre size, every layer a named group, the recipe and seed in <metadata>, so it can be
   remade exactly. With them: recipes.json (every recipe in one list) and index.svg (a contact sheet of all of them).
   Where it goes: a folder you pick (Chrome/Edge: files written straight in; pick the same folder again to add more), or one ZIP.
   For people and for agents alike:
     ABDG_savesvg.save(items, { name, to: 'folder' | 'zip' })   items = [{ name, svg, recipe }]
     ABDG_savesvg.blob(items, name) → a ZIP Blob (no download; for checks and scripts)
   A page that uses it sets window.ABDG_batch = { items(): [...], name: '…' } and gets the 💾 Save all button wired by ABDG_savesvg.button(el). */
(function () {
  'use strict';
  const enc = new TextEncoder();
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function deflate(u8) { if (typeof CompressionStream === 'undefined') return null; try { const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); } catch (e) { return null; } }
  async function zip(files) { const out = [], cen = []; let off = 0;
    for (const f of files) { const nm = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data), c = await deflate(data), z = c && c.length < data.length, body = z ? c : data;
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, z ? 8 : 0, true); h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
      out.push(new Uint8Array(h.buffer), nm, body);
      const ce = new DataView(new ArrayBuffer(46)); ce.setUint32(0, 0x02014b50, true); ce.setUint16(4, 20, true); ce.setUint16(6, 20, true); ce.setUint16(8, 0x0800, true); ce.setUint16(10, z ? 8 : 0, true); ce.setUint32(16, crc, true); ce.setUint32(20, body.length, true); ce.setUint32(24, data.length, true); ce.setUint16(28, nm.length, true); ce.setUint32(42, off, true);
      cen.push(new Uint8Array(ce.buffer), nm); off += 30 + nm.length + body.length; }
    const cl = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob([...out, ...cen, new Uint8Array(e.buffer)], { type: 'application/zip' }); }
  const safe = (s) => String(s || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'design';
  const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
  // make sure every file stands alone as our master SVG: the xml header, xmlns, and the recipe if the engine left it out
  function master(it) { let s = String(it.svg || '').trim(); if (!/^<svg\b/.test(s)) s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(it.vb || [0, 0, 100, 100]).join(' ')}">${s}</svg>`;
    if (!/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(s.slice(0, 300))) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    if (it.recipe && !/<metadata>/.test(s)) s = s.replace(/<\/svg>\s*$/, `<metadata>${JSON.stringify(it.recipe).replace(/</g, '\\u003c')}</metadata></svg>`);
    if (!/<title>/.test(s)) s = s.replace(/(<svg\b[^>]*>)/, `$1<title>${String(it.name || '').replace(/[<&]/g, '')}</title>`);
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + s; }
  // the contact sheet: every design scaled into a cell, its file name under it
  function sheet(items, names) { const n = items.length, cols = Math.min(10, Math.ceil(Math.sqrt(n * 1.4))), cw = 60, chh = 74, rows = Math.ceil(n / cols);
    const cells = items.map((it, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * chh, inner = String(it.svg).replace(/<\?xml[^>]*>/, '').replace(/^<svg\b([^>]*)>/, (m, a) => `<svg${a.replace(/ (width|height|x|y)="[^"]*"/g, '')} x="${x + 3}" y="${y + 3}" width="${cw - 6}" height="${chh - 16}" preserveAspectRatio="xMidYMid meet">`);
      return `<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${chh - 2}" fill="#fff" stroke="#ddd" stroke-width=".3"/>${inner}<text x="${x + cw / 2}" y="${y + chh - 5}" font-size="2.3" font-family="sans-serif" textLength="${cw - 6}" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="#555">${names[i]}</text>`; }).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cw} ${rows * chh}" width="${cols * cw}mm" height="${rows * chh}mm"><rect width="100%" height="100%" fill="#f4f1ea"/>${cells}</svg>`; }
  function files(items, name) { const used = {}, names = items.map((it, i) => { let b = String(i + 1).padStart(String(items.length).length, '0') + '-' + safe(it.name); while (used[b]) b += 'b'; used[b] = 1; return b; });
    const list = items.map((it, i) => ({ file: names[i] + '.svg', name: it.name, recipe: it.recipe || null }));
    return [...items.map((it, i) => ({ name: names[i] + '.svg', data: master(it) })), { name: 'recipes.json', data: JSON.stringify({ made: new Date().toISOString(), set: name, count: items.length, items: list }, null, 1) }, { name: 'index.svg', data: sheet(items, names) }]; }
  async function blob(items, name) { return zip(files(items, name)); }
  async function save(items, o = {}) { if (!items || !items.length) return { saved: 0 }; const name = safe(o.name || 'abdg-designs') + '-' + stamp(), F = files(items, name);
    if (o.to !== 'zip' && window.showDirectoryPicker) { try { const root = await window.showDirectoryPicker({ mode: 'readwrite', id: 'abdg-svg' }), dir = await root.getDirectoryHandle(name, { create: true });
        for (const f of F) { const fh = await dir.getFileHandle(f.name, { create: true }), w = await fh.createWritable(); await w.write(f.data); await w.close(); }
        return { saved: items.length, to: 'folder', folder: name }; } catch (e) { if (e && e.name === 'AbortError') return { saved: 0, cancelled: true }; /* no folder access: fall back to a ZIP */ } }
    const b = await zip(F), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.zip'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return { saved: items.length, to: 'zip', file: name + '.zip', bytes: b.size }; }
  // the page's 💾 button: a small menu (folder or ZIP), and a status line
  function button(el, say) { if (!el) return; el.addEventListener('click', async (e) => { const B = window.ABDG_batch; if (!B) return; const items = B.items(); if (!items.length) { say && say('Nothing to save yet'); return; }
      const to = e.shiftKey || !window.showDirectoryPicker ? 'zip' : 'folder'; say && say(`Saving ${items.length} SVG files…`); const r = await save(items, { name: B.name, to });
      say && say(r.cancelled ? 'Not saved' : r.to === 'folder' ? `${r.saved} SVG files + recipes.json + index.svg saved in the folder ${r.folder}` : `${r.saved} SVG files + recipes.json + index.svg saved as ${r.file}`); }); }
  window.ABDG_savesvg = { save, blob, files, button, master, zip };
})();

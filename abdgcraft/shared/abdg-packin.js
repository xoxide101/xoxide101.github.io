/* ABDGCraft IMPORT AND KEEP PACKS (2026-12-27): the other half of 💾 Save all as SVG.
   Brings packs in from a ZIP, a folder, loose SVG files, recipes.json or an .abdset.json, and keeps them in this browser as data
   (IndexedDB abdcraft › sets, the same store ABDCraft's own import sets use), so every kept pack also shows in the border designer
   as “Designs: <pack>”, ready for corners, spots and anchors.
   Each design keeps: its SVG body (ids made unique so many can share a page), its viewBox, its name, and its recipe (from the file’s
   <metadata> or recipes.json), so a page with that engine can draw it again live ("Show here").
     ABDG_packin.read(filesOrBlob) → { name, items: [{ n, vb, body, recipe }] }       ABDG_packin.keep(pack) → saved set
     ABDG_packin.list() / get(id) / remove(id) / rename(id, name)                     ABDG_packin.open()  the 📦 My packs window
   A page may set window.ABDG_batch.load(recipes) to show kept designs as its own cards. */
(function () {
  'use strict';
  const dec = new TextDecoder();
  const DB = () => new Promise((ok, no) => { const r = indexedDB.open('abdcraft', 1); r.onupgradeneeded = () => r.result.createObjectStore('sets', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, f) => { const db = await DB(); return new Promise((ok, no) => { const t = db.transaction('sets', mode), r = f(t.objectStore('sets')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  // ---- reading a ZIP (stored or deflated entries)
  async function inflate(u8) { const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function unzip(blob) { const u = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(u.buffer), out = []; let e = -1;
    for (let i = u.length - 22; i >= Math.max(0, u.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a ZIP file'); let p = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true);
    for (let k = 0; k < n; k++) { if (dv.getUint32(p, true) !== 0x02014b50) break; const meth = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nl)), ln = dv.getUint16(off + 26, true), lx = dv.getUint16(off + 28, true), raw = u.subarray(off + 30 + ln + lx, off + 30 + ln + lx + cs);
      if (!/\/$/.test(name)) out.push({ name, data: meth === 8 ? await inflate(raw) : meth === 0 ? raw : null }); p += 46 + nl + xl + cl; }
    return out.filter((f) => f.data); }
  // ---- one SVG file → a design: viewBox, body with its ids made unique, its title and recipe
  let N = 0;
  function design(text, file, recipes) { const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), sv = doc.documentElement; if (!sv || sv.nodeName !== 'svg' || doc.querySelector('parsererror')) return null;
    let vb = (sv.getAttribute('viewBox') || '').split(/[ ,]+/).map(Number); if (vb.length !== 4 || vb.some(isNaN)) { const w = parseFloat(sv.getAttribute('width')) || 100, h = parseFloat(sv.getAttribute('height')) || 100; vb = [0, 0, w, h]; }
    const md = sv.querySelector('metadata'), t = sv.querySelector('title'); let recipe = null; if (md) { try { recipe = JSON.parse(md.textContent); } catch (e) { /* not ours */ } }
    const base = file.split('/').pop(); if (!recipe && recipes && recipes[base]) recipe = recipes[base].recipe;
    const pre = 'q' + (++N).toString(36) + Date.now().toString(36).slice(-3) + '_'; let body = [...sv.childNodes].filter((c) => c.nodeName !== 'title').map((c) => new XMLSerializer().serializeToString(c)).join('');
    body = body.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '').replace(/\bid="([^"]+)"/g, (m, i) => `id="${pre}${i}"`).replace(/url\(#([^)]+)\)/g, (m, i) => `url(#${pre}${i})`).replace(/href="#([^"]+)"/g, (m, i) => `href="#${pre}${i}"`);
    const n = (t && t.textContent.trim()) || base.replace(/\.svg$/i, '').replace(/^\d+-/, '').replace(/-/g, ' ');
    return { n, vb, body, recipe }; }
  // ---- read anything: File list, one Blob (ZIP), a folder handle
  async function filesOfDir(dir, path = '') { const out = []; for await (const [nm, h] of dir.entries()) { if (h.kind === 'file') out.push({ name: path + nm, file: await h.getFile() }); else out.push(...await filesOfDir(h, path + nm + '/')); } return out; }
  async function read(input, name) { let F = []; // [{ name, text }]
    const add = async (nm, f) => { if (/\.zip$/i.test(nm) || f.type === 'application/zip') { for (const z of await unzip(f)) F.push({ name: z.name, text: dec.decode(z.data) }); } else if (/\.(svg|json)$/i.test(nm)) F.push({ name: nm, text: await f.text() }); };
    if (input instanceof Blob && !(input instanceof File)) await add('pack.zip', input);
    else if (input && input.kind === 'directory') { name = name || input.name; for (const x of await filesOfDir(input)) await add(x.name, x.file); }
    else for (const f of input || []) await add(f.webkitRelativePath || f.name, f);
    const set = F.find((f) => /\.abdset\.json$/i.test(f.name)); if (set) { const p = JSON.parse(set.text); return { name: p.name, set: p, items: p.items || [] }; }
    const rj = F.find((f) => /(^|\/)recipes\.json$/i.test(f.name)); let recipes = null, rname = null; if (rj) { try { const j = JSON.parse(rj.text); rname = j.set; recipes = {}; (j.items || []).forEach((it) => { recipes[it.file] = it; }); } catch (e) { /* skip */ } }
    const items = F.filter((f) => /\.svg$/i.test(f.name) && !/(^|\/)index\.svg$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map((f) => design(f.text, f.name, recipes)).filter(Boolean);
    const folder = (F[0] && F[0].name.includes('/') ? F[0].name.split('/')[0] : '') || '';
    return { name: name || rname || folder || 'Imported pack', items }; }
  // ---- keep (as an ABDCraft set, so the border designer lists it too)
  async function keep(pk, name) { if (pk.set) { const p = Object.assign({}, pk.set, { id: 'imp' + Date.now().toString(36) }); await tx('readwrite', (st) => st.put(p)); changed(); return p; }
    const id = 'imp' + Date.now().toString(36), p = { format: 'abdcraft-set', version: 1, id, name: name || pk.name, made: new Date().toISOString(), src: 'import',
      items: pk.items.map((it, i) => ({ id: 'd' + (i + 1), n: it.n, cat: 'design', vb: it.vb, box: it.vb, css: '', body: it.body, ...(it.recipe ? { recipe: it.recipe } : {}) })) };
    await tx('readwrite', (st) => st.put(p)); changed(); return p; }
  const list = async () => ((await tx('readonly', (st) => st.getAll())) || []).sort((a, b) => String(b.made || '').localeCompare(String(a.made || '')));
  const get = (id) => tx('readonly', (st) => st.get(id));
  async function remove(id) { await tx('readwrite', (st) => st.delete(id)); changed(); }
  async function rename(id, name) { const p = await get(id); if (!p) return; p.name = name; await tx('readwrite', (st) => st.put(p)); changed(); }
  const CB = []; const changed = () => CB.forEach((f) => { try { f(); } catch (e) { /* */ } });
  const thumb = (it, h = 54) => `<svg viewBox="${(it.box || it.vb).join(' ')}" style="height:${h}px;max-width:${h * 1.6}px;background:#f4f1ea;border:1px solid #ddd;border-radius:2px">${it.css ? `<style>${it.css}</style>` : ''}${it.body}</svg>`;
  // ---- the 📦 My packs window
  function open() { let w = document.getElementById('abdgPacks'); if (w) { w.style.display = 'flex'; draw(); return; }
    const css = `#abdgPacks{position:fixed;inset:0;z-index:9000;background:rgba(20,24,32,.55);display:flex;align-items:center;justify-content:center;font:13px system-ui,Segoe UI,sans-serif}
#abdgPacks .pw{background:#fff;border-radius:8px;width:min(980px,96vw);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.35)}
#abdgPacks .ph{display:flex;gap:8px;align-items:center;padding:8px 10px;background:linear-gradient(#ffb347,#ff8a00);border-radius:8px 8px 0 0}#abdgPacks .ph b{flex:1}
#abdgPacks button{font:inherit;font-size:12px;border:1px solid #b9c3d3;background:#f5f7fb;border-radius:4px;padding:3px 8px;cursor:pointer}#abdgPacks button:hover{background:#e6ecf7}
#abdgPacks .drop{margin:8px 10px;border:2px dashed #ffb347;border-radius:6px;padding:10px;text-align:center;color:#8a5a00}#abdgPacks .drop.on{background:#fff4e0}
#abdgPacks .pl{overflow:auto;padding:0 10px 10px}#abdgPacks .pk{border:1px solid #d3dae6;border-radius:6px;padding:6px;margin:6px 0}#abdgPacks .pk .t{display:flex;gap:6px;align-items:center}#abdgPacks .pk .t b{flex:1}
#abdgPacks .th{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}#abdgPacks .st{padding:4px 10px;border-top:1px solid #e3e7ef;font-size:12px;color:#4b5567}`;
    w = document.createElement('div'); w.id = 'abdgPacks'; w.innerHTML = `<style>${css}</style><div class="pw"><div class="ph"><b title="Packs you brought in, kept in this browser as data; they also show in the border designer as Designs: pack name">📦 My packs</b>
<button data-a="zip" title="Import a ZIP (one saved with 💾 Save all as SVG, or any ZIP of SVG files)">📥 ZIP</button><button data-a="files" title="Import SVG files (and recipes.json or an .abdset.json if you have them)">📥 SVG files</button>${window.showDirectoryPicker ? '<button data-a="dir" title="Import a whole folder (with its sub-folders)">📥 Folder</button>' : ''}<button data-a="page" title="Keep every design on this page as a new pack (after adjusting or touching up)">⬆ Keep this page</button><button data-a="back" title="Save this page back into the pack it was shown from (that pack is replaced by what is on the page now)" style="display:none">↻ Save back</button><button data-a="x" title="Close">✕</button></div>
<div class="drop" title="Drop a ZIP, SVG files or a folder here">Drop a ZIP, SVG files or a folder here — every pack is kept in this browser with each design’s recipe</div><div class="pl"></div><div class="st">—</div>
<input type="file" data-f="zip" accept=".zip,application/zip" hidden><input type="file" data-f="files" accept=".svg,.json,image/svg+xml" multiple hidden></div>`;
    document.body.appendChild(w); const say = (t) => { w.querySelector('.st').textContent = t; };
    const bring = async (input, name) => { try { say('Reading…'); const pk = await read(input, name); if (!pk.items.length) { say('No designs found in that (SVG files, a ZIP of them, or an .abdset.json)'); return; } const p = await keep(pk); say(`Kept “${p.name}”: ${p.items.length} designs${pk.items.filter((i) => i.recipe).length ? ` (${pk.items.filter((i) => i.recipe).length} with their recipe)` : ''}`); draw(); } catch (e) { say('Could not import: ' + e.message); } };
    w.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (e.target === w) { w.style.display = 'none'; return; } if (!b) return; const a = b.dataset.a, id = b.dataset.id;
      if (a === 'x') w.style.display = 'none';
      if (a === 'page' || a === 'back') { const B = window.ABDG_batch; if (!B) return; const its = B.items(); if (!its.length) { say('Nothing on this page'); return; } const F = window.ABDG_savesvg ? ABDG_savesvg.files(its, B.name) : its.map((x, i) => ({ name: i + '.svg', data: x.svg }));
        const pk = { name: a === 'back' && B._from ? B._from.name : (prompt('Name for the new pack', B.name + ' ' + new Date().toISOString().slice(0, 10)) || '').trim(), items: F.filter((f) => /\.svg$/.test(f.name) && f.name !== 'index.svg').map((f) => design(f.data, f.name, null)).filter(Boolean) }; if (!pk.name) return;
        const p = await keep(pk); if (a === 'back' && B._from) { await remove(B._from.id); p.id !== B._from.id && (await tx('readwrite', (st) => { st.delete(p.id); p.id = B._from.id; return st.put(p); })); } say(`${a === 'back' ? 'Saved back into' : 'Kept as'} “${p.name}”: ${p.items.length} designs`); draw(); } if (a === 'zip' || a === 'files') w.querySelector(`[data-f="${a}"]`).click();
      if (a === 'dir') { try { const d = await window.showDirectoryPicker({ id: 'abdg-svg' }); bring(d, d.name); } catch (er) { /* cancelled */ } }
      if (a === 'del') { const p = await get(id); if (p && confirm(`Remove the pack “${p.name}” (${p.items.length} designs) from this browser? Files you saved elsewhere stay.`)) { await remove(id); say('Removed'); draw(); } }
      if (a === 'ren') { const p = await get(id), nm = p && prompt('Pack name', p.name); if (nm) { await rename(id, nm.trim()); draw(); } }
      if (a === 'more') { const el = w.querySelector(`[data-th="${id}"]`); el.dataset.all = el.dataset.all ? '' : '1'; draw(); }
      if (a === 'svg' && window.ABDG_savesvg) { const p = await get(id); const r = await ABDG_savesvg.save(p.items.map((it) => ({ name: it.n, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(it.box || it.vb).join(' ')}">${it.css ? `<style>${it.css}</style>` : ''}${it.body}</svg>`, recipe: it.recipe })), { name: p.name, to: e.shiftKey ? 'zip' : 'folder' }); say(r.saved ? `${r.saved} saved` : 'Not saved'); }
      if (a === 'here') { const p = await get(id), R = p.items.map((it) => it.recipe && Object.assign({}, it.recipe, it.recipe.touched ? { __svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(it.box || it.vb).join(' ')}">${it.body}</svg>` } : {})).filter((r) => r && r.engine); if (window.ABDG_batch) ABDG_batch._from = { id: p.id, name: p.name }; const n = window.ABDG_batch && ABDG_batch.load ? ABDG_batch.load(R) : 0; say(n ? `${n} shown on this page from their recipes` : 'This page has no engine for these recipes'); if (n) w.style.display = 'none'; } });
    w.querySelectorAll('input[type=file]').forEach((i) => i.addEventListener('change', () => { if (i.files.length) bring([...i.files]); i.value = ''; }));
    const dz = w.querySelector('.drop'); dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('on'); }); dz.addEventListener('dragleave', () => dz.classList.remove('on'));
    dz.addEventListener('drop', async (e) => { e.preventDefault(); dz.classList.remove('on'); const its = [...e.dataTransfer.items]; const h = its[0] && its[0].getAsFileSystemHandle ? await its[0].getAsFileSystemHandle() : null; if (h && h.kind === 'directory') bring(h, h.name); else bring([...e.dataTransfer.files]); });
    draw(); }
  async function draw() { const w = document.getElementById('abdgPacks'); if (!w) return; const bb = w.querySelector('[data-a="back"]'), fr = window.ABDG_batch && ABDG_batch._from; if (bb) { bb.style.display = fr ? '' : 'none'; if (fr) bb.textContent = '↻ Save back into ' + fr.name; } const L = await list(), eng = window.ABDG_batch && ABDG_batch.engine;
    w.querySelector('.pl').innerHTML = L.length ? L.map((p) => { const all = (w.querySelector(`[data-th="${p.id}"]`) || {}).dataset?.all, its = all ? p.items : p.items.slice(0, 14), withR = p.items.filter((i) => i.recipe).length, here = eng && p.items.some((i) => i.recipe && String(i.recipe.engine || '').indexOf(eng) === 0);
      return `<div class="pk"><div class="t"><b title="${p.id}">${String(p.name).replace(/</g, '&lt;')}</b><small>${p.items.length} designs${withR ? ` · ${withR} with recipes` : ''} · ${String(p.made || '').slice(0, 10)}</small>${here ? `<button data-a="here" data-id="${p.id}" title="Show these designs on this page as cards, drawn again from their recipes (you can change and save them)">▶ Show here</button>` : ''}<button data-a="svg" data-id="${p.id}" title="Save this pack as SVG files again (folder; Shift+click for a ZIP)">💾</button><button data-a="ren" data-id="${p.id}" title="Rename">✎</button><button data-a="del" data-id="${p.id}" title="Remove from this browser">🗑</button></div>
        <div class="th" data-th="${p.id}" ${all ? 'data-all="1"' : ''}>${its.map((it) => `<span title="${String(it.n).replace(/"/g, '&quot;')}">${thumb(it)}</span>`).join('')}${p.items.length > 14 ? `<button data-a="more" data-id="${p.id}">${all ? 'less' : '+' + (p.items.length - 14) + ' more'}</button>` : ''}</div></div>`; }).join('') : '<p style="color:#8a93a3">No packs kept yet: import a ZIP, SVG files or a folder above.</p>'; }
  window.ABDG_packin = { read, keep, list, get, remove, rename, open, unzip, onChange: (f) => CB.push(f) };
})();

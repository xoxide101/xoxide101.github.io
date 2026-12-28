/* Art library ⇄ ClipArtCraft (abdcraft/abd-artclip.js): a picture of the art library (the SQLite database) as a clip-art item
 * and back, keeping everything it knows, for use in every app.
 *   OUT  item(db, key)          → the clip-art item: name, category (group), form/style (line art / colour), tags (subject, group,
 *                                 set, your own tags, ★), description, source, licence, hash, the SVG, and meta.abdgart = the full record
 *   IN   recordOf(item, svg)    → the record: the one it was sent with, or one made from the item’s own fields (plain clip art)
 *        bringIn(db, entries)   → into the database: known pictures get your tags and ★ merged (and differences listed);
 *                                 new ones become pictures of the set “From ClipArtCraft” (master kept, drawn in the 24 frame, searchable)
 *   CHECK diff(a, b)            → every field that differs between two records (empty = the same)
 *   SERVER send(url, headers, body) · list(url, headers)  (the clip-art server API: POST /api/items, GET /api/items?meta=abdgart)
 * db = a sql.js Database (ABD_artdb.open() gives it as .db). The record’s app name on the server is "abdgart". */
(function () {
  'use strict';
  const APP = 'abdgart', V = 1;
  const one = (db, q, p) => { const s = db.prepare(q); s.bind(p || []); const r = s.step() ? s.getAsObject() : null; s.free(); return r; };
  const all = (db, q, p) => { const s = db.prepare(q); s.bind(p || []); const o = []; while (s.step()) o.push(s.getAsObject()); s.free(); return o; };
  const has = (db, t) => !!one(db, "SELECT 1 AS x FROM sqlite_master WHERE name = ?", [t]);
  async function sha256(text) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  // the drawing as valid SVG/XML, read the way the app shows it (an HTML page forgives a repeated attribute and keeps the first;
  // an SVG file must not repeat one, or other apps refuse to open it): the same markup every time, so two drawings compare fairly
  function canon(inner) { const t = document.createElement('template'); t.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + String(inner || '') + '</svg>'; const sv = t.content.firstElementChild; if (!sv) return '';
    const ser = new XMLSerializer(); return [...sv.childNodes].map((n) => ser.serializeToString(n)).join('').replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ''); }
  const svgDoc = (inner, frame = 24) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${frame} ${frame}" width="${frame * 100}" height="${frame * 100}">${canon(inner)}</svg>`;
  // the clip-art server keeps tags as one comma-separated text: a comma inside a tag would split it (the record keeps the real text)
  const tagSafe = (t) => String(t).replace(/\s*,\s*/g, '; ').trim();
  const STD = new Set(['abdgcraft', 'line art', 'colour', '★']);

  // —— the full record of one picture
  function record(db, key) {
    const d = one(db, `SELECT d.*, a.name AS set_name, a.prefix AS set_prefix, a.kind AS set_kind, g.name AS grp, s.name AS subject,
        so.name AS source, so.version AS source_version, l.name AS licence, m.sha256, m.width AS mw, m.height AS mh
        FROM drawing d JOIN artset a ON a.id = d.set_id JOIN grp g ON g.id = d.grp_id JOIN subject s ON s.id = d.subject_id
        LEFT JOIN source so ON so.id = d.source_id LEFT JOIN licence l ON l.id = so.licence_id LEFT JOIN master m ON m.id = d.master_id WHERE d.key = ?`, [key]);
    if (!d) return null;
    const words = all(db, 'SELECT w.word FROM drawing_word dw JOIN word w ON w.id = dw.word_id WHERE dw.drawing_id = ? ORDER BY w.word', [d.id]).map((r) => r.word);
    const tags = has(db, 'mine_tag') ? all(db, 'SELECT t.name FROM mine_tag m JOIN mine_tagname t ON t.id = m.tag_id WHERE m.key = ? ORDER BY t.name', [key]).map((r) => r.name) : [];
    const fav = has(db, 'mine_fav') ? !!one(db, 'SELECT 1 AS x FROM mine_fav WHERE key = ?', [key]) : false;
    const built = (one(db, "SELECT v FROM meta WHERE k = 'built'") || {}).v || null;
    const pt = d.part_id != null ? one(db, 'SELECT (SELECT name FROM part WHERE id = ?) AS part, (SELECT name FROM topic WHERE id = ?) AS topic', [d.part_id, d.topic_id]) || {} : {};   // schema 2: the stored look-up fields
    return { v: V, key: d.key, label: d.label, kind: d.kind, set: { name: d.set_name, prefix: d.set_prefix, kind: d.set_kind }, grp: d.grp, subject: d.subject, part: pt.part || null, topic: pt.topic || null, variant: d.variant,
      family: d.family ?? null, orig: { name: d.orig_name ?? null, file: d.orig_file ?? null }, source: d.source ? { name: d.source, version: d.source_version ?? null } : null, licence: d.licence ?? null,
      master: d.sha256 ? { sha256: d.sha256, width: d.mw ?? null, height: d.mh ?? null } : null, box: d.bx == null ? null : [d.bx, d.by, d.bw, d.bh], paths: d.paths ?? null, points: d.points ?? null,
      near: d.near_hash ?? null, added: d.added_at ?? null, built, frame: 24, svg24: d.svg24, words, mine: { tags, fav },
      // marks (abd-marks.js): what it is and what it carries (decoration, line art, math, SVG master…), the same identifier as in the Art library
      marks: window.ABD_marks ? ABD_marks.ofPicture({ kind: d.kind, setp: d.set_prefix, family: d.family, hasmaster: !!d.sha256 }) : [] };
  }
  // —— OUT: the clip-art item (POST /api/items body); png = base64 if you have one
  function item(db, key, png) {
    const r = record(db, key); if (!r) return null; const svg = svgDoc(r.svg24, r.frame);
    const tags = [...new Set([r.subject, r.grp, r.set.name, ...r.mine.tags, r.mine.fav ? '★' : null, 'abdgcraft'].filter(Boolean).map(tagSafe))];
    const body = { name: r.label, category: r.grp, form: r.kind === 'line' ? 'line art' : 'colour', style: r.kind === 'line' ? 'line art' : 'colour', tags,
      description: `${r.label} · ${r.subject} (${r.grp}) · ${r.set.name}${r.source ? ' · from ' + r.source.name : ''}`, source: r.source ? r.source.name : 'ABDGCraft', author: r.source ? r.source.name : 'ABDGCraft',
      licence: r.licence || 'Own work', hash: r.master ? r.master.sha256 : null, svg, meta: { [APP]: r },
      // the clip-art library's look-ups: app, part, kind of art (line art = svg-bw; the artist drawings are photo-like pictures kept as SVG), set
      facets: { app: 'abdgcraft', part: r.part || 'artwork', art: r.kind === 'line' ? 'svg-bw' : /^Artist drawings/.test(r.grp || '') ? 'svg-picture' : 'svg-colour', set: r.set.name, subject: r.topic || String(r.grp || '').replace(/^Artist drawings: /, '').toLowerCase(), marks: r.marks || [] } };
    if (png) { body.png = png; body.pngExt = 'png'; }
    return body;
  }
  // —— IN: the record of an item (sent from here, or plain clip art from anywhere)
  function recordOf(it, svgText) {
    const m = it && it.meta && it.meta[APP]; if (m && m.key) return JSON.parse(JSON.stringify(m));
    const tags = Array.isArray(it.tags) ? it.tags : String(it.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    const kind = /line/i.test((it.form || '') + ' ' + (it.style || '')) ? 'line' : 'colour', label = it.name || 'Clip art';
    return { v: V, key: 'cc-' + it.id, label, kind, set: { name: 'From ClipArtCraft', prefix: 'cc', kind }, grp: it.category || 'From ClipArtCraft', subject: label.replace(/\s*\d+$/, '').toLowerCase() || 'clip art', variant: 1,
      family: null, orig: { name: it.original || null, file: null }, source: it.source ? { name: it.source, version: null } : { name: 'ClipArtCraft', version: null }, licence: it.licence || null,
      master: null, box: null, paths: null, points: null, near: null, added: it.added || null, built: null, frame: 24, svg24: svgText ? into24(svgText) : '', words: [],
      mine: { tags: tags.filter((t) => !STD.has(t) && t !== it.category), fav: tags.includes('★') }, cc: { id: it.id } };
  }
  // any SVG drawn into the 24 × 24 frame (centred, aspect kept), as the database keeps it
  function into24(svgText) {
    const sv = new DOMParser().parseFromString(svgText, 'image/svg+xml').documentElement; if (!sv || sv.nodeName.toLowerCase() !== 'svg') return '';
    let vb = (sv.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); if (vb.length !== 4 || vb.some((v) => !isFinite(v))) vb = [0, 0, parseFloat(sv.getAttribute('width')) || 24, parseFloat(sv.getAttribute('height')) || 24];
    if (vb[0] === 0 && vb[1] === 0 && vb[2] === 24 && vb[3] === 24) return canon(sv.innerHTML);
    const k = 24 / Math.max(vb[2], vb[3]), ox = (24 - vb[2] * k) / 2, oy = (24 - vb[3] * k) / 2, r = (x) => Math.round(x * 1e5) / 1e5;
    return `<g transform="translate(${r(ox)} ${r(oy)}) scale(${r(k)}) translate(${r(-vb[0])} ${r(-vb[1])})">${canon(sv.innerHTML)}</g>`;
  }
  // —— CHECK: every field that differs (paths like "mine.tags", "svg24")
  function diff(a, b, at = '', out = []) {
    if (a === b) return out; const ta = Object.prototype.toString.call(a), tb = Object.prototype.toString.call(b);
    if (ta !== tb || (ta !== '[object Object]' && ta !== '[object Array]')) { if (!(typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9)) out.push(at || '(all)'); return out; }
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => diff(a[k], b[k], at ? at + '.' + k : k, out)); return out;
  }
  // —— IN: into the database
  const idOf = (db, table, col, val, extra = {}) => { const cols = [col, ...Object.keys(extra)]; db.run(`INSERT OR IGNORE INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, [val, ...Object.values(extra)]); return one(db, `SELECT id FROM ${table} WHERE ${col} = ?`, [val]).id; };
  function ensureMine(db) { db.run(`CREATE TABLE IF NOT EXISTS mine_tagname (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS mine_tag (tag_id INTEGER NOT NULL REFERENCES mine_tagname(id), key TEXT NOT NULL, PRIMARY KEY (tag_id, key)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS mine_fav (key TEXT PRIMARY KEY, at TEXT);`); }
  function mergeMine(db, key, mine) { ensureMine(db); let n = 0;
    (mine.tags || []).forEach((t) => { db.run('INSERT OR IGNORE INTO mine_tagname (name) VALUES (?)', [t]); const before = one(db, 'SELECT COUNT(*) AS n FROM mine_tag').n; db.run('INSERT OR IGNORE INTO mine_tag (tag_id, key) SELECT id, ? FROM mine_tagname WHERE name = ?', [key, t]); n += one(db, 'SELECT COUNT(*) AS n FROM mine_tag').n - before; });
    if (mine.fav && !one(db, 'SELECT 1 AS x FROM mine_fav WHERE key = ?', [key])) { db.run("INSERT INTO mine_fav VALUES (?, datetime('now'))", [key]); n++; } return n; }
  async function bringIn(db, entries) {
    const rep = { known: 0, same: 0, differs: [], added: [], mineAdded: 0 };
    for (const { item: it, svg } of entries) {
      const rec = recordOf(it, svg), have = one(db, 'SELECT id FROM drawing WHERE key = ?', [rec.key]);
      if (have) { rep.known++; const mine = record(db, rec.key), d = diff({ ...mine, mine: null, built: null }, { ...rec, mine: null, built: null, cc: undefined }).filter((p) => p !== 'cc');
        if (d.length) rep.differs.push({ key: rec.key, fields: d }); else rep.same++; rep.mineAdded += mergeMine(db, rec.key, rec.mine); continue; }
      // a new picture
      const lic = rec.licence ? idOf(db, 'licence', 'name', rec.licence) : null, src = rec.source ? idOf(db, 'source', 'name', rec.source.name, { version: rec.source.version, licence_id: lic }) : null;
      const set = idOf(db, 'artset', 'name', rec.set.name, { prefix: rec.set.prefix || 'cc', kind: rec.set.kind || rec.kind, sorted_by: 'clip-art category', imported_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
      const grp = idOf(db, 'grp', 'name', rec.grp), sub = idOf(db, 'subject', 'name', rec.subject);
      let mid = null; if (svg) { const h = await sha256(svg); db.run('INSERT OR IGNORE INTO master (sha256, bytes, width, height, svg) VALUES (?,?,?,?,?)', [h, new TextEncoder().encode(svg).length, null, null, svg]); mid = one(db, 'SELECT id FROM master WHERE sha256 = ?', [h]).id; }
      db.run(`INSERT INTO drawing (key, label, set_id, grp_id, subject_id, source_id, variant, orig_name, orig_file, family, master_id, svg24, kind, paths, points, bx, by, bw, bh, near_hash, added_at)
              VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))`, [rec.key, rec.label, set, grp, sub, src, rec.variant || 1, rec.orig.name, rec.orig.file, rec.family, mid, rec.svg24, rec.kind, rec.paths, rec.points, ...(rec.box || [null, null, null, null]), rec.near]);
      const did = one(db, 'SELECT id FROM drawing WHERE key = ?', [rec.key]).id;
      const ws = [...new Set([rec.label, rec.subject, rec.grp, ...(rec.words || [])].join(' ').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !['line', 'art', 'and', 'the', 'of', 'a', 'with'].includes(w)))];
      ws.forEach((w) => { const wid = idOf(db, 'word', 'word', w); db.run('INSERT OR IGNORE INTO drawing_word (word_id, drawing_id) VALUES (?,?)', [wid, did]); });
      db.run('INSERT INTO drawing_fts (docid, label, subject, grp, words) VALUES (?,?,?,?,?)', [did, rec.label, rec.subject, rec.grp, ws.join(' ')]);
      rep.mineAdded += mergeMine(db, rec.key, rec.mine); rep.added.push(rec.key);
    }
    return rep;
  }
  // —— the clip-art server
  const tidy = (u) => String(u || '').trim().replace(/\/+$/, '');
  async function send(url, headers, body) { const r = await fetch(tidy(url) + '/api/items', { method: 'POST', headers: { ...(headers || {}), 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
  async function list(url, headers, app = APP) { const out = []; for (let off = 0; off < 100000; off += 500) { const r = await fetch(`${tidy(url)}/api/items?meta=${app}&limit=500&offset=${off}`, { headers: headers || {} }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); out.push(...j.items); if (j.items.length < 500) break; } return out; }
  // which pictures the server already has: { key: item id } (the first one made, if a picture was ever sent twice)
  async function known(url, headers) { const m = {}, when = {}; (await list(url, headers)).forEach((it) => { const k = it.meta && it.meta[APP] && it.meta[APP].key; if (k && (!m[k] || String(it.added) < when[k])) { m[k] = it.id; when[k] = String(it.added); } }); return m; }
  // send once, update after: a picture the server already has is changed in place (same item, same name), never copied
  async function put(url, headers, body, have) { const k = body.meta && body.meta[APP] && body.meta[APP].key, id = have && k ? have[k] : null;
    if (!id) { const j = await send(url, headers, body); if (have && k) have[k] = j.id; return { ...j, made: true }; }
    const r = await fetch(tidy(url) + '/api/items/' + encodeURIComponent(id), { method: 'PATCH', headers: { ...(headers || {}), 'content-type': 'application/json' }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return { ...j, made: false }; }
  async function svgOf(it, headers) { const u = it.links && it.links.svg; if (!u) return null; const r = await fetch(u, { headers: headers || {} }); return r.ok ? r.text() : null; }
  // —— EVERYTHING ELSE IN THE LIBRARY (abd-usable.js items: brushes, stamps, segments, corners, shelves, walls, towns, My books, My packs)
  // → one clip-art item with its look-ups, so any Craft app can find, search and sort it: app, part, size, art kind, stroke, set, subject, marks.
  // Bought packs (Procreate brushes and the stamps cut from them, the floral border pack) are never sent: PURCHASED says which.
  const PURCHASED = /^(brush|stamp):pc:|^stamp:my_|^segment:floral-/;
  const sendable = (x) => !!x && !PURCHASED.test(x.key || '');
  const PART = { brush: 'brush', stamp: 'stamp', segment: 'segment', corner: 'corner', artwork: 'artwork', texture: 'texture' };
  function subjectOf(x) { const g = String(x.grp || ''), f = String((x.info && x.info.Family) || '');
    if (x.kind === 'mine') return /^My books/.test(g) ? 'books' : 'my packs';
    if (x.kind === 'artwork') return /^Travel/.test(g) ? 'travel' : /^Famous paintings/.test(g) ? 'paintings' : 'artwork';
    if (x.kind === 'texture') return ((x.recipe && x.recipe.use) || 'material') + ' textures';   // paper / pigment / material / relief textures
    if (x.kind === 'brush') return 'brushes'; if (x.kind === 'stamp') return 'stamps'; if (x.kind === 'corner') return 'corners';   // what it is; the group goes in the set look-up
    if (/^Border strips/.test(g)) return 'borders'; if (/centre/i.test(g)) return 'centre pieces';
    if (/shel/i.test(g) || /shelf/.test(f)) return /collector/.test(f) ? 'collector shelves' : 'shelves';
    if (/masonry|wall/i.test(g + f)) return 'walls and masonry'; if (/town|home/i.test(g + f)) return 'homes and towns';
    if (/sky|cloud|mountain|dune|desert/i.test(g + f)) return 'sky and landscape'; if (/divider/i.test(g)) return 'page dividers';
    return g.replace(/\s*\(.*\)$/, '').toLowerCase().slice(0, 60) || x.kind; }
  function artOf(x, svg) { if (x.paint) return 'svg-picture';   // famous paintings: photo-like pictures kept as SVG
    if (x.kind === 'mine' && x.src) return 'svg-picture'; if (/<image\b/.test(svg)) return 'svg-picture';
    const cols = (svg.match(/#[0-9a-f]{3,6}\b|rgb\([^)]*\)/gi) || []).map((c) => c.toLowerCase()); return cols.every((c) => /^#(0{3}|0{6}|f{3}|f{6}|111|111111|222|222222)$/.test(c)) ? 'svg-bw' : 'svg-colour'; }
  async function usableItem(x, opt) { opt = opt || {}; if (!sendable(x)) return null; const body0 = (x.full ? await x.full() : x.svg) || '';   // full(): the whole master where the Library shows a light version if (!body0) return null;
    const vb = x.vb || [0, 0, 200, 120], svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(' ')}">${body0}</svg>`;
    const mb = x.mine && x.mine.type === 'book' && window.ABD_mybooks ? ABD_mybooks.books.find((b) => b.id === x.mine.id) : null;
    const hash = mb && mb.fp ? mb.fp : await sha256(svg);   // a book keeps the fingerprint made when it was saved; the rest: SHA-256 of the SVG master
    const marks = x.marks || (window.ABD_marks ? ABD_marks.ofPart(x) : []), part = PART[x.kind] || (x.kind === 'mine' ? 'artwork' : 'decoration');
    const subject = subjectOf(x), art = artOf(x, body0), stroke = x.kind === 'brush' ? String(x.label || '').toLowerCase().slice(0, 60) : '';
    const size = x.size || (x.info && (x.info.Size || x.info.Accent)) || '';
    const rec = x.kind === 'texture' ? x.recipe : x.recipe ? { eng: x.recipe.eng || x.recipe.kind || null, seed: x.recipe.seed ?? null, o: x.recipe.o || null } : x.recipeGeo || null;   // a texture: its whole recipe (small), so ClipArtCraft can give it back exactly
    const star = !!(window.ABD_usable && ABD_usable.isFav && ABD_usable.isFav(x.key));   // ★ favourite: tag ★ (searchable in every app) and in the record
    const tags = [...new Set([subject, x.grp, part, x.label, 'abdgcraft', star ? '★' : null, ...((window.ABD_usable && ABD_usable.listsOf ? ABD_usable.listsOf(x.key) : []).map((n) => 'list:' + n))].filter(Boolean).map(tagSafe))];
    const info = Object.assign({}, x.info || {}); delete info.Baseline;
    const body = { name: String(x.label || x.key).slice(0, 120), category: x.grp || part, form: art === 'svg-bw' ? 'line art' : 'colour', style: art === 'svg-bw' ? 'line art' : 'colour', tags,
      description: `${x.label || ''} · ${x.grp || part} · ${x.tip || ''}`.slice(0, 480), source: 'ABDGCraft', author: (info.Author && x.kind === 'mine') ? String(info.Author) : 'ABDGCraft', licence: x.kind === 'mine' ? (info.Licence || 'Own collection') : 'Own work',
      hash, svg, meta: { [APP]: { key: x.key, kind: x.kind, grp: x.grp, label: x.label, fav: star, lists: window.ABD_usable && ABD_usable.listsOf ? ABD_usable.listsOf(x.key) : [], recipe: rec, info, marks, fingerprint: hash, v: V } },
      facets: { app: 'abdgcraft', part, art, set: x.grp || '', subject, marks, ...(size ? { size: String(size) } : {}), ...(stroke ? { stroke } : {}), ...(x.layers ? { layers: x.layers } : {}) } };
    if (opt.png) { body.png = opt.png; body.pngExt = 'png'; }
    return body; }
  window.ABD_artclip = { APP, tagSafe, canon, known, put, record, item, recordOf, into24, diff, bringIn, send, list, svgOf, sha256, svgDoc, usableItem, sendable, PURCHASED };
})();

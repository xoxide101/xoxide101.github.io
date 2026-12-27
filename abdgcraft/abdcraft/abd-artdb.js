// ABD art database in the browser: the SQLite file made by qa/art-db.py, opened locally with sql.js (SQLite as WebAssembly).
// Fetched once, then kept in this browser (IndexedDB), so it opens with no server; a newer file on the server replaces it
// (checked by its "built" stamp; offline the kept copy is used). Your own tags and favourites live in the same database
// (tables mine_tag, mine_fav) and are saved back to this browser a moment after each change; a newer file keeps them.
//
//   const db = await ABD_artdb.open();          // loads sql.js + the database (web edition by default)
//   db.search('basket', {grp, kind, limit})     // words, word starts, then any part of a word
//   db.groups()  db.inGroup(name)  db.get(key)  db.tag(key, 'etsy pack 1')  db.fav(key, true)  db.sql('select …')
(function () {
  const HERE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const OPT = { file: HERE + '../data/abd-art-web.sqlite', sqljs: HERE + 'vendor/sqljs/', store: 'abd-artdb', key: 'web' };
  let opening = null;

  const idb = () => new Promise((ok, no) => { const r = indexedDB.open(OPT.store, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idbGet = async k => { const d = await idb(); return new Promise(ok => { const r = d.transaction('files').objectStore('files').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };
  const idbPut = async (k, v) => { const d = await idb(); return new Promise(ok => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').put(v, k); t.oncomplete = () => ok(true); t.onerror = () => ok(false); }); };
  const script = src => new Promise((ok, no) => { if (window.initSqlJs) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('sql.js did not load from ' + src)); document.head.appendChild(s); });
  const stamp = db => { try { return db.exec("SELECT v FROM meta WHERE k = 'built'")[0].values[0][0]; } catch (e) { return ''; } };

  async function open(o) {
    Object.assign(OPT, o || {});
    if (opening) return opening;
    return (opening = (async () => {
      const t0 = performance.now();
      await script(OPT.sqljs + 'sql-wasm.js');
      const SQL = await initSqlJs({ locateFile: f => OPT.sqljs + f });
      const kept = await idbGet(OPT.key);   // {bytes, built}
      let db = null, from = 'browser';
      try {
        const r = await fetch(OPT.file, { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status + ' ' + OPT.file);
        const fresh = new SQL.Database(new Uint8Array(await r.arrayBuffer()));
        if (!kept || stamp(fresh) !== kept.built) {   // a newer file: use it, carrying your tags and favourites over
          if (kept) carry(new SQL.Database(kept.bytes), fresh);
          db = fresh; from = 'server'; await idbPut(OPT.key, { bytes: db.export(), built: stamp(db) });
        } else { fresh.close(); }
      } catch (e) { if (!kept) throw new Error('The art database is not on the server (' + OPT.file + ') and not kept in this browser yet: ' + e.message); }
      if (!db) db = new SQL.Database(kept.bytes);
      mine(db);
      return api(db, { from, ms: Math.round(performance.now() - t0) });
    })());
  }

  function mine(db) {   // your own tables (only in this browser)
    db.run(`CREATE TABLE IF NOT EXISTS mine_tagname (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
            CREATE TABLE IF NOT EXISTS mine_tag (tag_id INTEGER NOT NULL REFERENCES mine_tagname(id), key TEXT NOT NULL, PRIMARY KEY (tag_id, key)) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS mine_fav (key TEXT PRIMARY KEY, at TEXT);
            CREATE INDEX IF NOT EXISTS mine_tag_key ON mine_tag(key);`);
  }
  function carry(old, fresh) {
    try {
      mine(fresh);
      const names = old.exec('SELECT id, name FROM mine_tagname')[0]?.values || [];
      for (const [, n] of names) fresh.run('INSERT OR IGNORE INTO mine_tagname (name) VALUES (?)', [n]);
      for (const [n, k] of old.exec('SELECT t.name, m.key FROM mine_tag m JOIN mine_tagname t ON t.id = m.tag_id')[0]?.values || [])
        fresh.run('INSERT OR IGNORE INTO mine_tag (tag_id, key) SELECT id, ? FROM mine_tagname WHERE name = ?', [k, n]);
      for (const [k, at] of old.exec('SELECT key, at FROM mine_fav')[0]?.values || []) fresh.run('INSERT OR IGNORE INTO mine_fav VALUES (?, ?)', [k, at]);
    } catch (e) { /* an old copy without your tables */ }
    old.close();
  }

  function api(db, info) {
    let timer = 0;
    const save = () => { clearTimeout(timer); timer = setTimeout(() => idbPut(OPT.key, { bytes: db.export(), built: stamp(db) }), 1500); };
    const rows = (q, p) => { const s = db.prepare(q); s.bind(p || []); const out = []; while (s.step()) out.push(s.getAsObject()); s.free(); return out; };
    const COLS = `d.id, d.key, d.label, d.kind, g.name AS grp, s.name AS subject, d.variant, d.paths, d.points, d.svg24, d.family, (d.master_id IS NOT NULL) AS hasmaster, (SELECT prefix FROM artset WHERE id = d.set_id) AS setp,
                  (SELECT 1 FROM mine_fav f WHERE f.key = d.key) AS fav`;
    const FROM = 'FROM drawing d JOIN grp g ON g.id = d.grp_id JOIN subject s ON s.id = d.subject_id';
    const filt = (o, p) => { let w = ''; if (o.grp) { w += ' AND g.name = ?'; p.push(o.grp); } if (o.kind) { w += ' AND d.kind = ?'; p.push(o.kind); } if (o.fav) w += ' AND d.key IN (SELECT key FROM mine_fav)'; if (o.tag) { w += ' AND d.key IN (SELECT m.key FROM mine_tag m JOIN mine_tagname t ON t.id = m.tag_id WHERE t.name = ?)'; p.push(o.tag); } return w; };
    return {
      info: Object.assign(info, { built: stamp(db), drawings: db.exec('SELECT COUNT(*) FROM drawing')[0].values[0][0] }),
      sql: (q, p) => rows(q, p),
      groups: o => rows(`SELECT g.name AS grp, COUNT(*) AS items, SUM(d.kind = 'line') AS line, SUM(d.kind = 'colour') AS colour ${FROM.replace(' JOIN subject s ON s.id = d.subject_id', '')} GROUP BY g.name ORDER BY g.name`),
      inGroup: (grp, o = {}) => { const p = [grp]; return rows(`SELECT ${COLS} ${FROM} WHERE g.name = ?${filt(Object.assign({}, o, { grp: '' }), p)} ORDER BY s.name, d.variant LIMIT ${o.limit | 0 || 5000}`, p); },
      search(text, o = {}) {
        const t = String(text || '').toLowerCase().trim(); const lim = o.limit | 0 || 500;
        if (!t) { const p = []; return rows(`SELECT ${COLS} ${FROM} WHERE 1${filt(o, p)} ORDER BY g.name, s.name, d.variant LIMIT ${lim}`, p); }
        const words = t.split(/[^a-z0-9]+/).filter(Boolean);
        if (!words.length) return [];
        const p1 = [words.map(w => w + '*').join(' ')];   // every word (or word start) must be there
        let r = rows(`SELECT ${COLS} ${FROM} WHERE d.id IN (SELECT docid FROM drawing_fts WHERE drawing_fts MATCH ?)${filt(o, p1)} ORDER BY (lower(s.name) = ?) DESC, length(d.label), d.label LIMIT ${lim}`, p1.concat([t]));
        if (!r.length) {   // part of a word ("sketb"): every typed piece found inside one of its words
          const p2 = []; const each = words.map(w => { p2.push('%' + w + '%'); return 'd.id IN (SELECT dw.drawing_id FROM word w JOIN drawing_word dw ON dw.word_id = w.id WHERE w.word LIKE ?)'; }).join(' AND ');
          r = rows(`SELECT ${COLS} ${FROM} WHERE ${each}${filt(o, p2)} ORDER BY length(d.label), d.label LIMIT ${lim}`, p2);
        }
        return r;
      },
      get: key => rows(`SELECT ${COLS}, d.orig_name, d.orig_file, a.name AS artset, so.name AS source, so.version, l.name AS licence, m.sha256, m.bytes AS master_bytes,
                        (SELECT group_concat(t.name, ', ') FROM mine_tag mt JOIN mine_tagname t ON t.id = mt.tag_id WHERE mt.key = d.key) AS tags
                        ${FROM} JOIN artset a ON a.id = d.set_id LEFT JOIN source so ON so.id = d.source_id LEFT JOIN licence l ON l.id = so.licence_id LEFT JOIN master m ON m.id = d.master_id
                        WHERE d.key = ?`, [key])[0] || null,
      tags: () => rows('SELECT t.name, COUNT(m.key) AS items FROM mine_tagname t JOIN mine_tag m ON m.tag_id = t.id GROUP BY t.id ORDER BY t.name'),   // only tags still on a picture
      tag(key, name, on = true) {
        name = String(name || '').trim(); if (!name) return;
        db.run('INSERT OR IGNORE INTO mine_tagname (name) VALUES (?)', [name]);
        db.run(on ? 'INSERT OR IGNORE INTO mine_tag (tag_id, key) SELECT id, ? FROM mine_tagname WHERE name = ?' : 'DELETE FROM mine_tag WHERE key = ? AND tag_id = (SELECT id FROM mine_tagname WHERE name = ?)', [key, name]); save();
      },
      fav(key, on = true) { db.run(on ? "INSERT OR REPLACE INTO mine_fav VALUES (?, datetime('now'))" : 'DELETE FROM mine_fav WHERE key = ?', [key]); save(); },
      save,   // keep the database in this browser now (after changes made straight on .db, e.g. bringing in from ClipArtCraft)
      export: () => db.export(),   // the whole database with your tags, as bytes (Save as… a .sqlite file)
      db,
    };
  }
  window.ABD_artdb = { open, OPT };
})();

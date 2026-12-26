"""ABD art database: one local SQLite file with every picture master (line-art sets + the built-in coloured pictures).

Made for the browser too: the same file opens in the page with SQLite-in-the-browser (sql.js), so the app can query it
locally instead of loading big picture scripts. Built to grow: integer keys, an index on every lookup, masters stored once by
SHA-256 (the same drawing in two sets is kept once), full-text search (FTS4 words and word starts; any part of a word by LIKE on the small word list), upserts (re-running an
import updates rows), one transaction per import, WAL while building, then compacted for shipping.

Relational: names live in small id tables (licence, source, artset, grp, subject, word); drawings point at them by id;
search words are a link table (drawing_word), never a text list.

Run (from the abdgcraft folder):
  python -I qa/art-db.py data/abd-art.sqlite \
      family:<set 1 folder>:<fam-group map>:la  name:<set 2 folder>:-:l2  icons:<built-in pictures JSON>:-:pic
Then:  python -I qa/art-db.py data/abd-art.sqlite --search "ball"     (a quick look-up)
"""
import hashlib, importlib.util, json, os, re, sqlite3, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('lineart', os.path.join(HERE, 'lineart-import.py'))
LA = importlib.util.module_from_spec(spec); spec.loader.exec_module(LA)   # the same sorting, simplifying and scaling as the app files

SCHEMA = """
CREATE TABLE IF NOT EXISTS licence (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, text TEXT);
CREATE TABLE IF NOT EXISTS source  (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, version TEXT, licence_id INTEGER REFERENCES licence(id));
CREATE TABLE IF NOT EXISTS artset  (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, prefix TEXT NOT NULL, kind TEXT NOT NULL, sorted_by TEXT NOT NULL, imported_at TEXT, items INTEGER);
CREATE TABLE IF NOT EXISTS grp     (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS subject (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS word    (id INTEGER PRIMARY KEY, word TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS master  (id INTEGER PRIMARY KEY, sha256 TEXT NOT NULL UNIQUE, bytes INTEGER NOT NULL, width INTEGER, height INTEGER, svg TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS drawing (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,              -- the app's picture key (la-…, l2-…, pumpkin…)
  label TEXT NOT NULL,                   -- what the app shows
  set_id INTEGER NOT NULL REFERENCES artset(id),
  grp_id INTEGER NOT NULL REFERENCES grp(id),
  subject_id INTEGER NOT NULL REFERENCES subject(id),
  source_id INTEGER REFERENCES source(id),
  variant INTEGER NOT NULL DEFAULT 1,     -- 1, 2, 3… within its subject
  orig_name TEXT, orig_file TEXT, family TEXT,
  master_id INTEGER REFERENCES master(id),   -- the full-quality master SVG (600 × 600 for line art, 24 × 24 for built-ins)
  svg24 TEXT NOT NULL,                   -- what the app draws (24 × 24)
  kind TEXT NOT NULL,                    -- line | colour
  paths INTEGER, points INTEGER,
  bx REAL, by REAL, bw REAL, bh REAL,    -- the drawing's box in the 24 × 24 frame
  near_hash TEXT,                        -- the same drawing to within 20 px (finds near-copies across sets)
  added_at TEXT
);
CREATE TABLE IF NOT EXISTS drawing_word (word_id INTEGER NOT NULL REFERENCES word(id), drawing_id INTEGER NOT NULL REFERENCES drawing(id) ON DELETE CASCADE, PRIMARY KEY (word_id, drawing_id)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS drawing_set     ON drawing(set_id);
CREATE INDEX IF NOT EXISTS drawing_grp     ON drawing(grp_id, label);
CREATE INDEX IF NOT EXISTS drawing_subject ON drawing(subject_id);
CREATE INDEX IF NOT EXISTS drawing_source  ON drawing(source_id);
CREATE INDEX IF NOT EXISTS drawing_kind    ON drawing(kind);
CREATE INDEX IF NOT EXISTS drawing_near    ON drawing(near_hash);
CREATE INDEX IF NOT EXISTS drawing_master  ON drawing(master_id);
CREATE INDEX IF NOT EXISTS dw_drawing      ON drawing_word(drawing_id);
CREATE VIRTUAL TABLE IF NOT EXISTS drawing_fts USING fts4(label, subject, grp, words, prefix='2,3');   -- docid = drawing.id; FTS4 so the browser's sql.js reads it too
CREATE VIEW IF NOT EXISTS v_drawing AS
  SELECT d.id, d.key, d.label, d.kind, g.name AS grp, s.name AS subject, a.name AS artset, so.name AS source, l.name AS licence,
         d.variant, d.paths, d.points, d.orig_name, d.orig_file, d.svg24, m.sha256, m.bytes AS master_bytes
  FROM drawing d JOIN grp g ON g.id = d.grp_id JOIN subject s ON s.id = d.subject_id JOIN artset a ON a.id = d.set_id
  LEFT JOIN source so ON so.id = d.source_id LEFT JOIN licence l ON l.id = so.licence_id LEFT JOIN master m ON m.id = d.master_id;
CREATE VIEW IF NOT EXISTS v_group_counts AS
  SELECT g.name AS grp, d.kind, COUNT(*) AS items FROM drawing d JOIN grp g ON g.id = d.grp_id GROUP BY g.name, d.kind;
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
"""
NUM = LA.NUM
STOP = {'line', 'art', 'and', 'the', 'of', 'a', 'with'}

class DB:
    def __init__(self, path):
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        self.c = sqlite3.connect(path); c = self.c
        c.execute('PRAGMA page_size = 8192'); c.execute('PRAGMA journal_mode = WAL'); c.execute('PRAGMA synchronous = NORMAL'); c.execute('PRAGMA foreign_keys = ON'); c.execute('PRAGMA cache_size = -65536')
        c.executescript(SCHEMA); self.ids = {}
    def idof(self, table, col, val, **extra):   # get or make a row in a small name table (cached)
        if val is None or val == '': return None
        k = (table, val)
        if k in self.ids: return self.ids[k]
        r = self.c.execute(f'SELECT id FROM {table} WHERE {col} = ?', (val,)).fetchone()
        if r: rid = r[0]
        else:
            cols = [col] + list(extra); rid = self.c.execute(f'INSERT INTO {table} ({",".join(cols)}) VALUES ({",".join("?" * len(cols))})', [val] + list(extra.values())).lastrowid
        self.ids[k] = rid; return rid
    def master(self, svg, w, h):
        sha = hashlib.sha256(svg.encode()).hexdigest()
        r = self.c.execute('SELECT id FROM master WHERE sha256 = ?', (sha,)).fetchone()
        return r[0] if r else self.c.execute('INSERT INTO master (sha256, bytes, width, height, svg) VALUES (?,?,?,?,?)', (sha, len(svg.encode()), w, h, svg)).lastrowid

def stats(svg24):   # paths, points and box of a 24 × 24 drawing
    nums = [float(v) for d in re.findall(r'\sd="([^"]+)"', svg24) for v in NUM.findall(d)]
    xs, ys = nums[0::2], nums[1::2]
    box = (min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)) if xs and ys else (None,) * 4
    return len(re.findall(r'<(path|circle|ellipse|rect|polygon|polyline|line)\b', svg24)), len(nums) // 2, box

def words_of(*texts):
    ws = set()
    for t in texts:
        for w in re.split(r'[^a-z0-9]+', (t or '').lower()):
            if len(w) > 1 and w not in STOP: ws.add(w)
    return sorted(ws)

LINE_SVG = 'class="k" fill="none" stroke="#2b2118" stroke-width=".42" stroke-linecap="round" stroke-linejoin="round"'

def rows_for_set(mode, folder, mapfile, prefix):
    """The same rows the app file gets (keys, labels, groups, 24 × 24 paths), plus the masters and source details."""
    import csv, collections, glob
    index = glob.glob(os.path.join(folder, '*index*.csv'))[0]
    rows = list(csv.DictReader(open(index, encoding='utf-8')))
    famcat = dict(x.split('=', 1) for x in open(mapfile, encoding='utf-8').read().strip().split(';')) if mode == 'family' else {}
    seen, kept = set(), []
    for r in rows:
        svg = open(os.path.join(folder, 'svg', r['file']), encoding='utf-8').read()
        h = LA.near(svg)
        if h in seen: continue
        seen.add(h)
        if mode == 'family':
            base = re.sub(r'\s+\d+$', '', r['name']).strip(); grp = famcat.get(r['family'], 'General')
            if base in LA.FIX: base, grp = LA.FIX[base]
        else:
            base, grp = LA.nice(r['name']), LA.group_by_name(r['name'])
        kept.append((base, grp, r, svg, h))
    total = collections.Counter(k[0] for k in kept); count = collections.Counter()
    for base, grp, r, svg, h in kept:
        count[base] += 1; n = count[base]; many = mode == 'family' or total[base] > 1
        key = prefix + '-' + re.sub(r'[^a-z0-9]+', '-', base.lower()).strip('-') + ('-' + str(n) if many else '')
        d = ''.join(LA.scale(LA.simplify(p)) for p in LA.paths(svg))
        yield dict(key=key, label=f'{base} (line art {n})' if many else f'{base} (line art)', grp='Line art: ' + grp, subject=base, variant=n,
                   orig_name=r['name'], orig_file=r['file'], family=r.get('family'), master=svg, mw=600, mh=600,
                   svg24=f'<path {LINE_SVG} d="{d}"/>', kind='line', near=h, source=r.get('source'), licence=r.get('license'))

def rows_for_icons(jsonfile):
    I = json.load(open(jsonfile, encoding='utf-8'))
    for key, (label, grp, svg) in I.items():
        yield dict(key=key, label=label, grp=grp, subject=label, variant=1, orig_name=key, orig_file=None, family=None, master=svg, mw=24, mh=24,
                   svg24=svg, kind='colour', near=None, source='ABDCraft built-in pictures', licence='Own work')

def load(db, setname, prefix, kind, sorted_by, rows, folder=None):
    c = db.c; t0 = time.time(); now = time.strftime('%Y-%m-%d %H:%M:%S')
    for f in (sorted(__import__('glob').glob(os.path.join(folder, 'LICENSE*'))) if folder else []):   # licence texts of the set's sources
        txt = open(f, encoding='utf-8').read(); nm = 'MIT' if 'MIT License' in txt else 'ISC' if 'ISC License' in txt else os.path.basename(f)
        lid = db.idof('licence', 'name', nm); c.execute('UPDATE licence SET text = ? WHERE id = ? AND text IS NULL', (txt, lid))
    sid = db.idof('artset', 'name', setname, prefix=prefix, kind=kind, sorted_by=sorted_by)
    n = 0; keys = []
    for r in rows:
        lic = db.idof('licence', 'name', r['licence']) if r['licence'] else None
        src = None
        if r['source']:
            m = re.match(r'(.*?)\s+([\d.]+)$', r['source']); nm, ver = (m.group(1), m.group(2)) if m else (r['source'], None)
            src = db.idof('source', 'name', nm, version=ver, licence_id=lic)
        mid = db.master(r['master'], r['mw'], r['mh'])
        p, pts, (bx, by, bw, bh) = stats(r['svg24'])
        vals = (r['key'], r['label'], sid, db.idof('grp', 'name', r['grp']), db.idof('subject', 'name', r['subject']), src, r['variant'], r['orig_name'], r['orig_file'], r['family'], mid, r['svg24'], r['kind'], p, pts, bx, by, bw, bh, r['near'], now)
        did = c.execute("""INSERT INTO drawing (key,label,set_id,grp_id,subject_id,source_id,variant,orig_name,orig_file,family,master_id,svg24,kind,paths,points,bx,by,bw,bh,near_hash,added_at)
                           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                           ON CONFLICT(key) DO UPDATE SET label=excluded.label, set_id=excluded.set_id, grp_id=excluded.grp_id, subject_id=excluded.subject_id, source_id=excluded.source_id,
                             variant=excluded.variant, orig_name=excluded.orig_name, orig_file=excluded.orig_file, family=excluded.family, master_id=excluded.master_id, svg24=excluded.svg24,
                             kind=excluded.kind, paths=excluded.paths, points=excluded.points, bx=excluded.bx, by=excluded.by, bw=excluded.bw, bh=excluded.bh, near_hash=excluded.near_hash
                           RETURNING id""", vals).fetchone()[0]
        ws = words_of(r['label'], r['subject'], r['grp'].replace('Line art: ', ''), r['orig_name'])
        c.execute('DELETE FROM drawing_word WHERE drawing_id = ?', (did,))
        c.executemany('INSERT OR IGNORE INTO drawing_word (word_id, drawing_id) VALUES (?, ?)', [(db.idof('word', 'word', w), did) for w in ws])
        c.execute('DELETE FROM drawing_fts WHERE docid = ?', (did,))
        c.execute('INSERT INTO drawing_fts (docid, label, subject, grp, words) VALUES (?,?,?,?,?)', (did, r['label'], r['subject'], r['grp'], ' '.join(ws)))
        n += 1; keys.append(r['key'])
    # drawings of this set that are no longer in it go (a set re-imported with fewer items)
    q = ','.join('?' * len(keys))
    gone = [x[0] for x in c.execute(f'SELECT id FROM drawing WHERE set_id = ? AND key NOT IN ({q})', [sid] + keys)] if keys else []
    for g in gone: c.execute('DELETE FROM drawing_fts WHERE docid = ?', (g,)); c.execute('DELETE FROM drawing WHERE id = ?', (g,))
    c.execute('UPDATE artset SET items = ?, imported_at = ? WHERE id = ?', (n, now, sid))
    print(f'  {setname}: {n} drawings ({len(gone)} removed) in {time.time() - t0:.1f} s')

def main(argv):
    path = argv[0]
    if len(argv) > 2 and argv[1] == '--search':
        c = sqlite3.connect(path); q = argv[2]
        sql = "SELECT d.key, d.label, g.name FROM drawing d JOIN grp g ON g.id = d.grp_id WHERE d.id IN ({}) ORDER BY d.label LIMIT 40"
        hits = c.execute(sql.format("SELECT docid FROM drawing_fts WHERE drawing_fts MATCH ?"), (q + '*',)).fetchall()
        if not hits:   # part of a word: look in the word list
            hits = c.execute(sql.format("SELECT dw.drawing_id FROM word w JOIN drawing_word dw ON dw.word_id = w.id WHERE w.word LIKE ?"), ('%' + q + '%',)).fetchall()
        for r in hits: print('  ', *r)
        return
    db = DB(path); t0 = time.time()
    with db.c:   # one transaction for everything
        for spec in argv[1:]:
            mode, a, b, prefix = spec.split(':', 3) if not re.match(r'^\w+:[A-Za-z]:', spec) else _split_win(spec)
            if mode == 'icons':
                load(db, 'Built-in pictures', prefix, 'colour', 'own groups', rows_for_icons(a))
            else:
                load(db, os.path.basename(os.path.normpath(a)), prefix, 'line', 'picture it was drawn from' if mode == 'family' else 'words in the name', rows_for_set(mode, a, b, prefix), folder=a)
        db.c.execute("INSERT OR REPLACE INTO meta (k, v) VALUES ('built', ?), ('schema', '1')", (time.strftime('%Y-%m-%d %H:%M:%S'),))
    db.c.execute("INSERT INTO drawing_fts(drawing_fts) VALUES ('optimize')"); db.c.commit()
    db.c.execute('PRAGMA journal_mode = DELETE'); db.c.execute('VACUUM'); db.c.execute('ANALYZE')   # one compact file, ready to ship to the browser
    c = db.c
    web = re.sub(r'\.sqlite$', '', path) + '-web.sqlite'   # the browser edition: everything but the big masters (sha256 kept, so the full file finds them)
    if os.path.exists(web): os.remove(web)
    c.execute('VACUUM INTO ?', (web,))
    w = sqlite3.connect(web); w.execute("UPDATE master SET svg = ''"); w.execute("INSERT OR REPLACE INTO meta (k, v) VALUES ('edition', 'web')"); w.commit(); w.execute('VACUUM'); w.close()
    print('drawings', c.execute('SELECT COUNT(*) FROM drawing').fetchone()[0], '| masters', c.execute('SELECT COUNT(*) FROM master').fetchone()[0],
          '| groups', c.execute('SELECT COUNT(*) FROM grp').fetchone()[0], '| subjects', c.execute('SELECT COUNT(*) FROM subject').fetchone()[0],
          '| words', c.execute('SELECT COUNT(*) FROM word').fetchone()[0], f'| {os.path.getsize(path) / 1e6:.1f} MB (web edition {os.path.getsize(web) / 1e6:.1f} MB) in {time.time() - t0:.1f} s')

def _split_win(spec):   # "name:C:\path\set:-:l2" — a Windows drive letter inside the first path
    mode, rest = spec.split(':', 1)
    m = re.match(r'^([A-Za-z]:[^:]*):(.*?):([^:]+)$', rest)
    if m: return mode, m.group(1), m.group(2), m.group(3)
    # "family:C:\set:C:\map:la"
    m = re.match(r'^([A-Za-z]:[^:]*):([A-Za-z]:[^:]*|-):([^:]+)$', rest)
    return mode, m.group(1), m.group(2), m.group(3)

if __name__ == '__main__':
    main(sys.argv[1:])

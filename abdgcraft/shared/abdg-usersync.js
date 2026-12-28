/* ABDGCraft: your things follow you (window.ABDG_usersync).
   Logged in with the Craft account (AccountCraft, the one login for every Craft app), what you save in ABDGCraft is
   kept in your account too, and comes back on any computer you log in on. Logged out, everything stays in this browser
   as always. Kept in the account (app 'abdgcraft'), one key a thing:
     ls.<name>              a saved list or setting kept in this browser (favourites and lists, kept strips, your segments,
                            borders, the recipe book, brush settings, font favourites and lists…)
     db.<base>.<store>.<id> one saved object (My books, kept art and My packs), up to 4 MB each
   How it decides: it remembers what it last synced (localStorage 'abdg-usersync', per account). Changed here only → sent
   up; changed in the account only → brought down; changed on both → lists are merged (nothing lost), an object keeps
   the one made here and the account’s copy stays under the same key until this one is sent. Deleting here deletes there.
   ABDG_usersync.now() syncs at once · .status() → { user, at, sent, got, skipped, error }. */
(function () {
  'use strict';
  if (window.ABDG_usersync) return;
  const me = document.currentScript && document.currentScript.src, base = me ? me.replace(/[^/]*$/, '') : '../shared/';
  const APP = 'abdgcraft', STK = 'abdg-usersync', MAX = 3900000;
  // your saved things kept in localStorage (screen settings such as zoom, panels and folds stay per computer)
  const LS = ['abdg-lists', 'abdg-strip-sets', 'abdcraft-segdefs', 'abdcraft-borders', 'abdcraft-recipe-book', 'abdcraft-brush', 'abd-stroke-draw',
    'abdcraft-rules-pictures', 'craft-fontvault-favs', 'craft-fontvault-lists', 'craft-abdg-fonts', 'craft-wordfx-lists', 'craft-wordfx-db'];
  // saved objects kept in IndexedDB (each record has an id)
  const DBS = [{ db: 'abdg-mybooks', st: 'items', ver: 1 }, { db: 'abdcraft', st: 'sets', ver: 1 }];
  const S = { user: '', at: '', sent: 0, got: 0, skipped: 0, error: '' };
  let busy = null, chip = null, alive = null;
  // is there an account server for this page that answers? (none on a plain copy such as github.io: then no chip at all)
  const serverUp = () => alive || (alive = (async () => { const A = window.CraftAccount, u = A && A.server && A.server(); if (!u) return false; try { const r = await fetch(u + '/api/info', { cache: 'no-store' }); return r.ok; } catch (e) { return false; } })());

  const loadJs = (f) => new Promise((ok) => { const s = document.createElement('script'); s.src = base + f; s.onload = ok; s.onerror = ok; document.head.append(s); });
  async function account() {
    if (!window.CraftAccount) { if (!window.CraftCrypto) await loadJs('craft-crypto.js'); await loadJs('craft-account.js'); }
    const A = window.CraftAccount; return A && A.user && A.user() ? A : null;
  }
  const state = (u) => { let s = {}; try { s = JSON.parse(localStorage.getItem(STK) || '{}') || {}; } catch (e) { s = {}; } return s.user === u ? s : { user: u, ls: {}, db: {} }; };
  const keepState = (s) => { try { localStorage.setItem(STK, JSON.stringify(s)); } catch (e) { /* full */ } };
  async function hash(text) {
    if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join(''); }
    let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16);
  }
  const safeKey = (s) => String(s).replace(/[^\w.\- ]/g, '_').slice(0, 100);
  // two versions of a list or setting merged: arrays joined (by id when they have one), objects key by key, else theirs
  function merge(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) { const out = a.slice(), seen = new Set(a.map((x) => (x && x.id) || JSON.stringify(x))); b.forEach((x) => { const k = (x && x.id) || JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }); return out; }
    if (a && b && typeof a === 'object' && typeof b === 'object') { const o = { ...b }; Object.keys(a).forEach((k) => { o[k] = k in b ? merge(a[k], b[k]) : a[k]; }); return o; }
    return b;
  }
  const mergeText = (mine, theirs) => { try { return JSON.stringify(merge(JSON.parse(mine), JSON.parse(theirs))); } catch (e) { return theirs; } };

  // IndexedDB helpers (the stores are made by their own parts; a store that is not there yet is skipped)
  const idb = (d) => new Promise((ok) => { if (!window.indexedDB) return ok(null); const q = indexedDB.open(d.db, d.ver); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains(d.st)) q.result.createObjectStore(d.st, { keyPath: 'id' }); }; q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); });
  const idbAll = (db, st) => new Promise((ok) => { try { const r = db.transaction(st, 'readonly').objectStore(st).getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); } catch (e) { ok([]); } });
  const idbDo = (db, st, fn) => new Promise((ok, no) => { const t = db.transaction(st, 'readwrite'); fn(t.objectStore(st)); t.oncomplete = ok; t.onerror = () => no(t.error); });

  async function sync() {
    S.error = '';
    const A = await account(); S.user = A ? (A.user().display || A.user().name || '') : ''; S.up = await serverUp(); draw();
    if (!A) return S;
    const u = A.user().name || S.user, st = state(u); let remote = {};
    try { remote = (await A.all(APP)) || {}; } catch (e) { S.error = e.message || String(e); draw(); return S; }
    const R = (k) => remote[k] && remote[k].value;
    let sent = 0, got = 0, skipped = 0; const put = async (k, v) => { const t = JSON.stringify({ value: v }); if (t.length > MAX) { skipped++; return false; } await A.put(APP, k, v); sent++; return true; };
    // lists and settings
    for (const name of LS) {
      const k = 'ls.' + name, local = localStorage.getItem(name), lh = local == null ? '' : await hash(local), last = st.ls[name], r = R(k);
      const rh = r ? r.h : (last ? '' : undefined), localCh = lh !== (last || ''), remoteCh = rh !== undefined && rh !== (last || '');
      try {
        if (remoteCh && !localCh) { if (r) { localStorage.setItem(name, r.v); got++; } else if (local != null) { localStorage.removeItem(name); got++; } st.ls[name] = rh; }
        else if (localCh && !remoteCh) { if (local == null) { await A.remove(APP, k).catch(() => {}); st.ls[name] = ''; } else if (await put(k, { h: lh, v: local, saved: new Date().toISOString() })) st.ls[name] = lh; }
        else if (localCh && remoteCh) {   // changed on both (or the first time on this computer)
          if (local != null && r) { if (r.h === lh) st.ls[name] = lh; else { const m = mergeText(local, r.v), mh = await hash(m); localStorage.setItem(name, m); got++; if (await put(k, { h: mh, v: m, saved: new Date().toISOString() })) st.ls[name] = mh; } }   // merged: nothing lost
          else if (local != null) { if (await put(k, { h: lh, v: local, saved: new Date().toISOString() })) st.ls[name] = lh; }   // gone there, changed here: keep it
          else if (r) { localStorage.setItem(name, r.v); got++; st.ls[name] = r.h; }   // gone here, changed there: bring it back
          else st.ls[name] = '';
        }
      } catch (e) { S.error = name + ': ' + (e.message || e); }
    }
    // saved objects
    for (const d of DBS) {
      const db = await idb(d); if (!db || !db.objectStoreNames.contains(d.st)) continue;
      const pre = 'db.' + d.db + '.' + d.st + '.', recs = await idbAll(db, d.st), mine = new Map(), ids = new Set();
      for (const x of recs) { const k = safeKey(pre + x.id); mine.set(k, x); ids.add(k); }
      Object.keys(remote).filter((k) => k.startsWith(pre)).forEach((k) => ids.add(k)); Object.keys(st.db).filter((k) => k.startsWith(pre)).forEach((k) => ids.add(k));
      for (const k of ids) {
        const x = mine.get(k), lh = x ? await hash(JSON.stringify(x)) : '', last = st.db[k], r = R(k), rh = r ? r.h : (last ? '' : undefined);
        const localCh = lh !== (last || ''), remoteCh = rh !== undefined && rh !== (last || '');
        try {
          if (remoteCh && !localCh) { if (r) await idbDo(db, d.st, (s) => s.put(r.v)); else if (x) await idbDo(db, d.st, (s) => s.delete(x.id)); got++; st.db[k] = rh; }
          else if (localCh) {   // made or changed here (it wins over a change there; a delete here never removes a newer copy there)
            if (x) { if (await put(k, { h: lh, v: x, saved: new Date().toISOString() })) st.db[k] = lh; }
            else if (!remoteCh) { await A.remove(APP, k).catch(() => {}); delete st.db[k]; }
            else if (r) { await idbDo(db, d.st, (s) => s.put(r.v)); got++; st.db[k] = r.h; }
          }
          if (!x && !r) delete st.db[k];
        } catch (e) { S.error = k + ': ' + (e.message || e); }
      }
      db.close();
    }
    keepState(st);
    Object.assign(S, { at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), sent, got, skipped });
    draw(got);
    if (got) window.dispatchEvent(new CustomEvent('abdg-usersync', { detail: { got } }));
    return S;
  }
  const now = () => busy || (busy = sync().catch((e) => { S.error = e.message || String(e); draw(); return S; }).finally(() => { busy = null; }));

  // the little account chip (lower left): log in, what was synced, reload when things came from the account
  function draw(got) {
    if (!document.body) return;
    if (!chip) { chip = document.createElement('button'); chip.type = 'button'; chip.className = 'abdg-sync';
      chip.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:9000;font:11px/1.4 system-ui,sans-serif;padding:2px 8px;border-radius:10px;border:1px solid #d9cfbd;background:#fffdf7;color:#2a1d14;opacity:.8;cursor:pointer;max-width:46vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      chip.onmouseenter = () => { chip.style.opacity = '1'; }; chip.onmouseleave = () => { chip.style.opacity = '.8'; };
      chip.onclick = () => { const A = window.CraftAccount; if (chip.dataset.reload) return location.reload(); if (A && A.user && A.user()) return now(); if (A && A.loginDialog) A.loginDialog(); else if (A && A.pageUrl) window.open(A.pageUrl(), '_blank'); };
      document.body.append(chip); }
    const has = S.up;
    if (!has) { chip.hidden = true; return; } chip.hidden = false; delete chip.dataset.reload;
    if (!S.user) { chip.textContent = '☁ Log in: your things in every browser'; chip.title = 'Log in with your Craft account: your favourites and lists, kept strips, segments, borders, recipes, font lists, My books and kept art are then kept in your account and come back on any computer. Without it they stay in this browser.'; return; }
    if (got) { chip.dataset.reload = '1'; chip.textContent = `☁ ${got} brought from your account: click to reload`; chip.title = 'Things saved on another computer came down into this browser. Reload to see them here.'; return; }
    chip.textContent = S.error ? '☁ Sync: ' + S.error : `☁ ${S.user}${S.at ? ' · synced ' + S.at : ' · syncing…'}`;
    chip.title = `Your ABDGCraft things are kept in your account (${S.user}).${S.at ? ` Last sync ${S.at}: ${S.sent} sent, ${S.got} brought down${S.skipped ? `, ${S.skipped} too big for the account (over 4 MB) kept in this browser only` : ''}.` : ''} Click to sync now.`;
  }

  window.ABDG_usersync = { now, status: () => ({ ...S }), LS, DBS };
  const start = () => { now(); setInterval(() => { if (!document.hidden) now(); }, 120000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  document.addEventListener('visibilitychange', () => { if (document.hidden) now(); });
  window.addEventListener('craft-account', () => now());
})();

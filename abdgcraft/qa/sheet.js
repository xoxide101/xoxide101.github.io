/* QA helper: a quick contact sheet of one family over an overlay. Load it in any page that has ABD_geo:
   sheet(fam, n, raw, look, mode, key, seed) draws n items stepping the slider `key` through 1…n (raw values, not positions);
   mix([[fam, raw], …], look, mode) draws a list. Click the sheet to close it. */
(function () {
  const G = () => window.ABD_geo;
  window.posOf = (fam, key, raw) => { const q = G().settingsOf('deco', fam).find((s) => s[0] === key); if (!q) return 0; const [, , mn, nm, mx] = q; return raw >= nm ? (mx === nm ? 0 : (raw - nm) / (mx - nm) * 100) : (nm === mn ? 0 : -(nm - raw) / (nm - mn) * 100); };
  window.mySvg = (g, px = 118) => { const a = G().make(g); return `<svg viewBox="${a.vb.join(' ')}" width="${px}" height="${px}"><style>${a.css || ''}</style>${a.body}</svg>`; };
  const host = () => { const old = document.getElementById('ovl'); if (old) old.remove(); const d = document.createElement('div'); d.id = 'ovl'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#fff;overflow:auto;display:flex;flex-wrap:wrap;gap:2px;padding:4px;align-content:flex-start'; d.onclick = () => d.remove(); document.documentElement.appendChild(d); return d; };
  const cell = (d, svg, label, px) => { const c = document.createElement('div'); c.style.cssText = `width:${px}px;font:9px sans-serif;text-align:center`; c.innerHTML = svg + '<div>' + label + '</div>'; d.appendChild(c); };
  const vOf = (fam, raw) => { const v = {}; Object.entries(raw || {}).forEach(([k, r]) => { v[k] = posOf(fam, k, r); }); return v; };
  window.sheet = (fam, n, raw = {}, look = 'real', mode = 'colour', key = 'kind', seed = 7, px = 118) => { const d = host(), errs = [];
    for (let i = 1; i <= n; i++) { try { const v = vOf(fam, raw); if (key) v[key] = posOf(fam, key, i); cell(d, mySvg({ kind: 'deco', fam, seed: seed + i, look, mode, v }, px), i, px); } catch (e) { errs.push(i + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); } }
    return errs; };
  window.mix = (list, look = 'real', mode = 'colour', px = 118) => { const d = host(), errs = [];
    list.forEach(([fam, raw, seed], i) => { try { cell(d, mySvg({ kind: 'deco', fam, seed: seed || 7 + i, look, mode, v: vOf(fam, raw) }, px), fam + ' ' + (i + 1), px); } catch (e) { errs.push(fam + ': ' + e.message); } });
    return errs; };
  window.looks = (fam, raw = {}, seed = 7, px = 118) => { const d = host(), errs = [];
    [['flat', 'colour'], ['inked', 'colour'], ['shaded', 'colour'], ['real', 'colour'], ['photo', 'colour'], ['drawn', 'colour'], ['real', 'bw'], ['real', 'one']].forEach(([look, mode]) => { try { cell(d, mySvg({ kind: 'deco', fam, seed, look, mode, v: vOf(fam, raw) }, px), look + ' ' + mode, px); } catch (e) { errs.push(look + ': ' + e.message); } });
    return errs; };
})();

/* Tool check: every tool on every object, and the layer tree of everything made.
   Each check renders, then validates: real SVG, no bad numbers (NaN, undefined, Infinity, empty paths), every url(#…) and
   href="#…" points at an id that exists, no id used twice for different things, and the order of layers / parts.
   Sections: shapes (every family × look × colour mode, every slider at both ends, every part off), segments, corners and
   centre pieces, compose layer kinds × every setting, modifiers × every layer kind, art on geometry, dividers, border
   corner art. window.TOOLS holds the results (for scripted runs). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), DP = new DOMParser(), K = window.ABDG_compose, G = window.ABD_geo;
  const R = [], sec = (name) => { let s = R.find((x) => x.name === name); if (!s) { s = { name, n: 0, fails: [], warn: [] }; R.push(s); } return s; };
  const BAD = /NaN|undefined|Infinity|d="M?Z|d=""|="null"/;
  const tick = () => new Promise((r) => setTimeout(r));
  let count = 0; const prog = (t) => { $('prog').textContent = t; };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---- one picture: is it sound?
  function validate(body, css, vb) {
    const s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${[].concat(vb || [0, 0, 200, 200]).join(' ')}">${css ? `<style>${css}</style>` : ''}${body}</svg>`;
    const probs = [], doc = DP.parseFromString(s, 'image/svg+xml');
    if (doc.querySelector('parsererror')) { probs.push('not valid SVG'); return { probs, doc: null }; }
    const m = BAD.exec(body); if (m) probs.push(`bad value “${m[0]}” in …${body.slice(Math.max(0, m.index - 40), m.index + 30).replace(/\s+/g, ' ')}…`);
    const byId = new Map(); doc.querySelectorAll('[id]').forEach((e) => { const k = e.id, h = e.outerHTML; if (!byId.has(k)) byId.set(k, new Set()); byId.get(k).add(h); });
    const clash = [...byId].filter(([, v]) => v.size > 1).map(([k]) => k); if (clash.length) probs.push('one id used for different things: ' + clash.slice(0, 3).join(', '));
    const refs = [...s.matchAll(/url\(#([^)"']+)\)/g)].map((x) => x[1]).concat([...s.matchAll(/href="#([^"]+)"/g)].map((x) => x[1]));
    const miss = [...new Set(refs.filter((r) => !byId.has(r)))]; if (miss.length) probs.push('points at missing ids: ' + miss.slice(0, 3).join(', '));
    return { probs, doc };
  }
  const fail = (S, what, probs) => { S.fails.push(`${what}: ${probs.join('; ')}`); };
  async function step(S, what, fn) { S.n++; count++; try { const p = fn(); if (p && p.length) fail(S, what, p); } catch (e) { fail(S, what, ['error: ' + e.message]); } if (count % 25 === 0) { prog(`${count} checks… (${S.name})`); await tick(); } }

  // ---- shapes (decorations, pictures, every maker)
  const LOOKS = ['flat', 'inked', 'shaded', 'real', 'photo', 'drawn'];
  function geoCheck(g) { const a = G.make(g); const v = validate(a.body, a.css, a.vb); return { a, ...v }; }
  async function shapes() { const S = sec('Shapes: every family × look × colour mode'), SL = sec('Shapes: every slider at both ends'), PT = sec('Shapes: parts (order, each one off)');
    const fams = G.fams('deco');
    for (const f of fams) {
      if (G.shapes[f] && G.shapes[f].preset) { for (const look of ['flat', 'photo']) await step(S, `${f} ${look}`, () => geoCheck({ kind: 'deco', fam: f, seed: 1, v: {}, look, mode: 'colour' }).probs); await step(S, `${f} bw`, () => geoCheck({ kind: 'deco', fam: f, seed: 3, v: {}, mode: 'bw' }).probs); continue; }   // presets share their maker’s code: three looks each
      for (const look of LOOKS) await step(S, `${f} ${look}`, () => geoCheck({ kind: 'deco', fam: f, seed: 1, v: {}, look, mode: 'colour' }).probs);
      for (const mode of ['bw', 'one']) await step(S, `${f} ${mode}`, () => geoCheck({ kind: 'deco', fam: f, seed: 3, v: {}, mode }).probs);
      for (const set of G.settingsOf('deco', f)) for (const pos of [-100, 100]) await step(SL, `${f} ${set[0]}=${pos}`, () => geoCheck({ kind: 'deco', fam: f, seed: 2, v: { [set[0]]: pos } }).probs);
      const SH = G.shapes[f]; if (!SH || !SH.parts) continue;
      const ids = SH.parts.map((p) => p.id);
      await step(PT, `${f} part order`, () => { const r = geoCheck({ kind: 'deco', fam: f, seed: 1, v: {} }); if (!r.doc) return r.probs; const got = [...r.doc.querySelectorAll('[data-part]')].filter((e) => !e.parentElement.closest('[data-part]')).map((e) => e.getAttribute('data-part'));   // top-level parts only (a wreath or badge holds whole shapes with their own parts)
        let i = 0; for (const g of got) { const j = ids.indexOf(g, i); if (j < 0) return [`parts out of order: ${got.join(' › ')} (made as ${ids.join(' › ')})`]; i = j + 1; } return r.probs; });
      for (const id of ids) await step(PT, `${f} without ${id}`, () => { const r = geoCheck({ kind: 'deco', fam: f, seed: 1, v: {}, off: { [id]: true } }); if (!r.doc) return r.probs; return [...r.doc.querySelectorAll(`[data-part="${id}"]`)].some((e) => !e.parentElement.closest('[data-part]')) ? [`part ${id} still drawn when off`] : r.probs; });
    } }

  // ---- segments, corners, centre pieces
  async function pieces() { for (const [kind, name] of [['seg', 'Segments (border strips)'], ['corner', 'Corners'], ['design', 'Centre pieces']]) { const S = sec(name);
    for (const f of G.fams(kind)) { await step(S, `${f}`, () => geoCheck({ kind, fam: f, v: {}, seed: 1 }).probs); await step(S, `${f} filled`, () => geoCheck({ kind, fam: f, v: {}, seed: 1, fill: true }).probs);
      for (const set of G.settingsOf(kind, f)) for (const pos of [-100, 100]) await step(S, `${f} ${set[0]}=${pos}`, () => geoCheck({ kind, fam: f, v: { [set[0]]: pos }, seed: 2 }).probs); } } }

  // ---- compose: the layer tree
  const hiddenOf = (layers) => { const h = new Set(); layers.forEach((L) => { if (L.type === 'boolean' && L.hide) { h.add(L.a); h.add(L.b); } if (L.type === 'brush' && L.bmode === 'replace') h.add(L.base); if (L.type === 'knock' && L.hide) { h.add(L.base); if (L.base2) h.add(L.base2); } }); return h; };
  function treeCheck(rec, expectMod) { const a = K.render(rec), v = validate(a.body, a.css, a.vb), probs = [...v.probs, ...(a.notes || []).map((n) => 'note: ' + n)]; if (!v.doc) return { probs, a };
    const root = v.doc.documentElement, top = [...root.children].filter((e) => e.hasAttribute('data-layer')).map((e) => e.getAttribute('data-layer'));
    const nested = [...root.querySelectorAll('[data-layer] [data-layer]')].length; if (nested) probs.push(`a layer inside another layer (${nested})`);
    const ids = rec.layers.map((L) => L.id), hid = hiddenOf(rec.layers);
    if (new Set(top).size !== top.length) probs.push('a layer drawn twice: ' + top.join(' › '));
    let i = 0; for (const t of top) { const j = ids.indexOf(t, i); if (j < 0) { probs.push(`layer tree out of order: ${top.join(' › ')} (recipe ${ids.join(' › ')})`); break; } i = j + 1; }
    rec.layers.forEach((L) => { if ((L.on === false || hid.has(L.id)) && top.includes(L.id)) probs.push(`layer ${L.id} shows but is ${L.on === false ? 'off' : 'hidden by another layer'}`); });
    if (expectMod) { const [lid, re, what] = expectMod, el = root.querySelector(`[data-layer="${lid}"]`); if (el && !re.test(el.outerHTML.slice(0, 600))) probs.push(`${what} not applied to layer ${lid}`); }
    return { probs, a, top }; }
  function recipes() { const out = []; Object.entries(window.ABDG_starters || {}).forEach(([n, r]) => out.push([n, { v: 1, ...clone(r) }])); for (let s = 1; s <= 60; s++) out.push(['idea ' + s, clone(K.idea(s))]); return out; }
  async function compose() { const S = sec('Compose: layer tree of every starter and 60 ideas'), T = sec('Compose: every layer kind × every setting'), M = sec('Compose: modifiers × every layer kind'), C = sec('Compose: keep inside / outside on every layer');
    const ALL = recipes(); for (const [n, r] of ALL) await step(S, n, () => treeCheck(r).probs);
    // one design per layer kind (the first that has one)
    const byType = {}; ALL.forEach(([n, r]) => r.layers.forEach((L, i) => { if (!byType[L.type]) byType[L.type] = [n, r, i]; }));
    const missing = Object.keys(K.LAYERS).filter((t) => !byType[t]); if (missing.length) T.warn.push('no design to test these kinds on: ' + missing.join(', '));
    const GEN = new Set(['blend', 'fade', 'fadeAmt', 'paint', 'paintHow', 'scheme', 'stops', 'pFade', 'pc1', 'pc2', 'pc3', 'pc4', 'pAngle', 'pAmt', 'tex', 'texAmt', 'texScale', 'texHow', 'texSeed', 'relief', 'reliefAmt', 'reliefCol', 'reliefAng', 'clipTo', 'clipMode']);
    for (const [type, [n, r, li]] of Object.entries(byType)) { const spec = (K.LAYERS[type] || {}).s || [];
      for (const s of spec) { const [key, , kind] = s; if (GEN.has(key)) continue;
        if (kind === 'select' && s[5] && typeof s[5] === 'object') for (const opt of Object.keys(s[5])) await step(T, `${type}.${key}=${opt} (in ${n})`, () => { const x = clone(r); x.layers[li][key] = opt; return treeCheck(x).probs; });
        else if (kind === 'range') for (const val of [s[3], s[4]]) await step(T, `${type}.${key}=${val} (in ${n})`, () => { const x = clone(r); x.layers[li][key] = val; return treeCheck(x).probs; });
        else if (kind === 'check') for (const val of [true, false]) await step(T, `${type}.${key}=${val} (in ${n})`, () => { const x = clone(r); x.layers[li][key] = val; return treeCheck(x).probs; }); }
      // the modifiers on this kind of layer
      const spec0 = (K.LAYERS[type] || {}).s || [], opts = (k) => { const s = spec0.find((q) => q[0] === k); return s && s[5] && typeof s[5] === 'object' ? Object.keys(s[5]) : []; }, lid = r.layers[li].id;
      const MODS = [['blend', { }, /mix-blend-mode/, 'blend'], ['fade', { fadeAmt: 70 }, /mask=/, 'fade'], ['paint', { pAmt: 100 }, null, 'paint'], ['paintHow', { paint: 'linear', pAmt: 100 }, null, 'paint how'],
        ['tex', { texAmt: 60 }, /filter=/, 'texture'], ['texHow', { tex: 'paper', texAmt: 60 }, /filter=/, 'texture how'], ['relief', { reliefAmt: 60 }, /filter=/, 'relief'], ['pFade', { paint: 'linear', pAmt: 100 }, null, 'paint fade']];
      for (const [key, extra, re, what] of MODS) for (const opt of opts(key)) { if (opt === 'none' || opt === 'normal') continue;
        await step(M, `${type} ${key}=${opt} (in ${n})`, () => { const x = clone(r); Object.assign(x.layers[li], extra, { [key]: opt }); return treeCheck(x, re ? [lid, re, what] : null).probs; }); }
      for (const sch of opts('scheme').slice(0, 40)) await step(M, `${type} paint scheme ${sch}`, () => { const x = clone(r); Object.assign(x.layers[li], { paint: 'linear', scheme: sch, pAmt: 100 }); return treeCheck(x).probs; }); }
    // keep inside / outside: every layer kept to every earlier layer with a closed outline
    for (const [n, r] of ALL.slice(0, 40)) for (let i = 1; i < r.layers.length; i++) for (let j = 0; j < i; j++) for (const mode of ['inside', 'outside'])
      await step(C, `${n}: ${r.layers[i].id} kept ${mode} ${r.layers[j].id}`, () => { const x = clone(r); Object.assign(x.layers[i], { clipTo: [r.layers[j].id], clipMode: mode }); const t = treeCheck(x, [r.layers[i].id, /clip-path=|mask=/, 'keep ' + mode]);
        return t.probs.filter((p) => !/needs layers with closed outlines/.test(p) && !(/not applied/.test(p) && (t.a.notes || []).some((q) => /closed outlines/.test(q)))); }); }

  // ---- art on geometry: every family as a centre art and as stamps following a shape (two layers, in order)
  async function artOnGeo() { const S = sec('Art on geometry: every family as art + stamps on a shape');
    for (const f of G.fams('deco')) await step(S, f, () => treeCheck({ v: 1, layers: [{ id: 'A', type: 'shape', shape: 'circle', size: 170, col: '#1d2330', w: 1 }, { id: 'B', type: 'follow', base: 'A', src: { kind: 'deco', fam: f, seed: 1 }, n: 6, size: 30 }, { id: 'C', type: 'art', src: { kind: 'deco', fam: f, seed: 2 }, size: 90, show: true }] }).probs); }

  // ---- dividers and border corner art
  async function extras() { const D = sec('Dividers: every style × taper × fade'), A = sec('Border corner & centre art');
    if (window.ABD_divart) for (const [st] of ABD_divart.STYLES) for (const taper of [0, 100]) for (const fade of [0, 100])
      await step(D, `${st} taper ${taper} fade ${fade}`, () => validate(`<g transform="translate(100 100)">${ABD_divart.render({ st, col: '#2b2118', taper, fade, pic: '' }, 180, 16, 'q' + st + taper + fade)}</g>`).probs);
    else D.warn.push('ABD_divart not loaded');
    if (window.ABD_artspots) for (const id of ABD_artspots.ids) await step(A, id, () => validate(ICONS[id][1], '', [0, 0, 24, 24]).probs);
    else A.warn.push('ABD_artspots not loaded'); }

  // finishes (art styles) and shape changes on a few families, and the generator’s sections
  async function finishes() { const F = sec('Finishes: every art style × families, irregular, round, proportion'), C = sec('Generator: every section has 30 or more items, every entry is a shape');
    const fams = ['rose', 'pumpkin', 'compass', 'turned', 'orb', 'gem', 'wings', 'building'].filter((f) => G.shapes[f]);
    for (const [art] of (G.finishes ? G.finishes() : [])) for (const f of fams) for (const look of ['real', 'shaded']) await step(F, `${f} ${art} ${look}`, () => geoCheck({ kind: 'deco', fam: f, seed: 4, v: {}, look, mode: 'colour', fx: art === 'none' ? {} : { art, artAmt: 60 } }).probs);
    for (const fx of [{ wobble: 60 }, { round: 80 }, { aspect: 70 }, { aspect: -70 }, { wobble: 40, round: 40, aspect: 30, art: 'watercolour' }]) for (const f of fams) await step(F, `${f} ${JSON.stringify(fx)}`, () => geoCheck({ kind: 'deco', fam: f, seed: 5, v: {}, look: 'real', mode: 'colour', fx }).probs);
    const gen = window.ABD_gen; if (!gen) { C.warn.push('ABD_gen not loaded'); return; }
    for (const x of gen.sections()) { if (x.id === 'more') continue; await step(C, x.name, () => { const L = gen.famsOf(x); return L.length >= 30 ? [] : [`only ${L.length} items`]; });
      for (const k of Object.keys(x.subjects)) await step(C, `${x.name} › ${k}`, () => { const L = gen.famsOf(x, k); return L.length ? L.filter((f) => !G.shapes[f] && !['bauble', 'cane', 'star', 'bell', 'holly', 'gift'].includes(f)).map((f) => 'not a shape: ' + f) : ['no items']; }); } }

  function report() { const tot = R.reduce((s, x) => s + x.n, 0), bad = R.reduce((s, x) => s + x.fails.length, 0);
    $('rep').innerHTML = `<b class="${bad ? 'bad' : 'ok'}">${tot - bad} of ${tot} checks good</b>\n` + R.map((s) => `<span class="${s.fails.length ? 'bad' : 'ok'}">${s.fails.length ? '✗' : '✓'} ${s.name}: ${s.n - s.fails.length}/${s.n}</span>${s.warn.map((w) => `\n   ⚠ ${w}`).join('')}${s.fails.slice(0, 30).map((f) => `\n   · ${f.replace(/</g, '&lt;')}`).join('')}${s.fails.length > 30 ? `\n   … ${s.fails.length - 30} more` : ''}`).join('\n');
    window.TOOLS = { total: tot, bad, sections: R.map((s) => ({ name: s.name, n: s.n, fails: s.fails, warn: s.warn })) }; }
  $('run').onclick = async () => { R.length = 0; count = 0; $('rep').textContent = 'Checking…'; const t = performance.now();
    const only = new URLSearchParams(location.search).get('only') || '';
    for (const [k, f] of [['shapes', shapes], ['pieces', pieces], ['compose', compose], ['geo', artOnGeo], ['extras', extras], ['finishes', finishes]]) if (!only || only.split(',').includes(k)) { await f(); report(); }
    prog(`done: ${count} checks in ${Math.round((performance.now() - t) / 1000)} s`); report(); window.TOOLS.done = true; };
  if (/[?&]run=1/.test(location.search)) setTimeout(() => $('run').onclick(), 300);
})();

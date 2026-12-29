// abd-brushtest.js — the brush parts panel: try any brush or stamp with each of its parts changed, live (Art library preview, brush tests)
// Parts: shape, texture, pressure, size, technique, material (medium), deposit, stamp (spacing, scatter, wobble, turning, roundness, strength),
// colour (as the brush / one ink / palette along the line / palette at random) and tones. Every slider is zero-centred: 0 = as the brush.
(function () {
  const S = () => window.ABD_strokes, esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SHAPES = {
    heart: ['Heart', 'M100 172 C40 128 18 98 18 68 C18 42 38 24 62 24 C80 24 93 34 100 50 C107 34 120 24 138 24 C162 24 182 42 182 68 C182 98 160 128 100 172 Z'],
    circle: ['Circle', 'M100 22 A78 78 0 1 1 99.9 22 Z'],
    star: ['Star', 'M100 18 L121 76 L182 78 L134 116 L151 176 L100 141 L49 176 L66 116 L18 78 L79 76 Z'],
    leaf: ['Leaf', 'M30 170 C40 90 90 30 172 26 C168 108 118 160 30 170 Z M30 170 L120 80'],
    wave: ['Wave line', 'M14 100 C44 40 74 40 100 100 S156 160 186 100'],
    line: ['Straight line', 'M16 100 L184 100'],
    cup: ['Cup', 'M50 70 L150 70 L140 160 C138 172 128 178 116 178 L84 178 C72 178 62 172 60 160 Z M150 92 C178 92 178 136 146 136 M70 52 C62 40 78 34 70 22 M100 52 C92 40 108 34 100 22 M130 52 C122 40 138 34 130 22'],
    house: ['House', 'M30 96 L100 30 L170 96 M46 82 L46 176 L154 176 L154 82 M84 176 L84 126 L116 126 L116 176 M60 104 L80 104 L80 122 L60 122 Z M120 104 L140 104 L140 122 L120 122 Z'],
    moon: ['Moon', 'M128 24 C84 30 54 64 54 104 C54 146 88 178 132 178 C100 160 84 132 84 100 C84 68 100 40 128 24 Z'],
    flower: ['Flower', 'M100 76 C86 40 114 40 100 76 C130 52 146 76 112 90 C150 96 140 126 108 110 C120 146 90 146 96 112 C72 140 52 118 86 104 C52 96 62 66 92 84 M100 116 L100 182 M100 150 C120 136 136 140 140 150 C128 160 112 160 100 150']
  };
  const opts = (list, pre) => `<option value="">${pre}</option>` + list.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('');
  const zc = (id, label, tip) => `<label class="bt-z" title="${esc(tip)} (0 = as the brush; left less, right more)"><span>${label}</span><input type="range" data-p="${id}" min="-100" max="100" value="0"><output>0</output></label>`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CSS = `.bt{font:12px system-ui,sans-serif}.bt .bt-prev{display:grid;grid-template-columns:2fr 1fr 1fr;gap:6px;margin-bottom:6px}.bt .bt-prev svg{width:100%;height:auto;background:#fffdf8;border:1px solid #e3dccf;border-radius:6px;display:block}
.bt .bt-rows{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 8px;align-items:center}.bt .bt-rows>span{color:#7a6f60;white-space:nowrap}.bt select{max-width:100%;width:100%;min-width:0}.bt .bt-z input{min-width:0;width:100%}.bt h4{margin:8px 0 3px;font-size:12px}
.bt .bt-z{display:grid;grid-template-columns:78px minmax(0,1fr) 30px;align-items:center;gap:4px}.bt .bt-z span{color:#7a6f60}.bt .bt-z output{font-variant-numeric:tabular-nums;text-align:right;color:#7a6f60}
.bt .bt-pal{display:flex;gap:3px;align-items:center}.bt .bt-pal input[type=color]{width:26px;height:22px;padding:0;border:1px solid #ccc}.bt .bt-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}`;
  function css() { if (!document.getElementById('bt-css')) { const st = document.createElement('style'); st.id = 'bt-css'; st.textContent = CSS; document.head.append(st); } }

  // the brush with its parts changed (b = a pack record {n, s, d, l, t}, or any spec as {s})
  function specOf(b, v) {
    const U = window.ABD_usable, base = U && U.packSpec && !b.own ? U.packSpec(b, { raw: !v.look, tones: v.tones }) : Object.assign({}, b.s, b.d ? { tipD: b.d } : {}, b.l ? { tipL: b.l } : {});   // b.own: our own brush, no pack look
    const sp = JSON.parse(JSON.stringify(base)); if (!v.tones) delete sp.tipL;
    if (v.shape && !sp.stamp) { const [k, n] = v.shape.split(':'); delete sp.art; delete sp.tipK; if (k === 'art') { sp.art = n; sp.b = sp.b || 5; } else { sp.tipK = n; sp.taper = 0.4; } }
    ['texture', 'pressure', 'technique', 'medium', 'deposit'].forEach((k) => { if (v[k]) sp[k] = v[k]; });
    sp.size = (+sp.size || 1) * Math.pow(2, (v.size || 0) / 50);
    // angle: a stamp turns by it; a line brush uses it as the nib angle (flat nib: thick across, thin along)
    // orientation: follow the line (angle measured from the line), horizontal / vertical / a set angle to the paper (angle from the paper)
    const dA = (v.angle || 0) * 0.9, ori = v.ori || '', paperBase = { h: 0, v: 90, paper: 0 }[ori];
    if (sp.stamp) { const st = sp.stamp; if (ori === 'follow') { st.rot = 'follow'; st.angle = dA; } else if (paperBase != null) { st.rot = 'fixed'; st.angle = paperBase + dA; } else st.angle = (+st.angle || 0) + dA; }
    else { const flat = v.nib === 'flat' || (v.nib !== 'round' && (ori || sp.nib != null || (sp.tipK && sp.tipK !== 'round'))); if (v.nib === 'round') { delete sp.nib; if (sp.tipK) sp.tipK = 'round'; }
      if (flat) { const base = paperBase != null ? paperBase : ori === 'follow' ? 40 : (sp.tipK ? (sp.angle == null ? 40 : +sp.angle) : (sp.nib == null ? 40 : +sp.nib));
        if (sp.tipK) { sp.angle = base + dA; if (ori === 'follow') sp.follow = true; else if (ori) sp.follow = false; } else { sp.nib = base + dA; sp.nibFollow = ori === 'follow'; } } }
    if (sp.stamp) { const st = sp.stamp;
      st.spacing = clamp((+st.spacing || 0.5) * Math.pow(2, (v.spacing || 0) / 50), 0.03, 4); st.scatter = clamp((+st.scatter || 0) + (v.scatter || 0) / 100, 0, 1.5);
      st.jitter = clamp((+st.jitter || 0) + (v.wobble || 0) / 100, 0, 1.5); st.roundness = clamp((+st.roundness || 1) * Math.pow(2, (v.round || 0) / 100), 0.1, 1);
      st.opacity = clamp((st.opacity == null ? 1 : +st.opacity) + (v.strength || 0) / 100, 0.1, 1); if (v.turn) st.rot = v.turn;
      if (v.step) { sp.step = v.step.startsWith('cycle') ? 'cycle' : v.step; if (sp.step === 'cycle') sp.tips = (v.seq || []).slice(0, +v.step.slice(5) - 1); } }
    if (v.colour === 'ink') delete sp.colour;
    else if (v.colour === 'along' || v.colour === 'random') { sp.palette = v.palette.slice(0, v.palN); sp.paletteMode = v.colour; }
    return sp;
  }
  // STROKE PATH: how a shape becomes strokes (the same brush looks very different drawn as one stroke, halves, segments, sketchy overlaps…)
  let probe = null;
  function samples(d) { if (!probe) { const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden'); probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); sv.append(probe); document.body.append(sv); }
    probe.setAttribute('d', d); const L = probe.getTotalLength(), n = Math.max(8, Math.ceil(L / 2)), P = []; for (let i = 0; i <= n; i++) { const q = probe.getPointAtLength(L * i / n); P.push([q.x, q.y]); }
    return { P, L, closed: /z\s*$/i.test(d.trim()) }; }
  const rnd = (sd) => () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const poly = (P) => 'M' + P.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  function strokePath(d, mode, start) {
    if (!mode && !start) return d;
    const subs = d.match(/M[^M]*/gi) || [d], out = [];
    subs.forEach((sd, si) => { let { P, closed } = samples(sd); const n = P.length - 1;
      if (closed) { P = P.slice(0, n); const top = P.reduce((bi, p, i) => (p[1] < P[bi][1] ? i : bi), 0), off = (top + Math.round((start || 0) / 100 * P.length / 2) + P.length) % P.length; P = P.slice(off).concat(P.slice(0, off)); P.push(P[0]); }
      else if (start) { const k = Math.round(Math.abs(start) / 100 * n * 0.5); P = start > 0 ? P.slice(k) : P.slice(0, P.length - k); }
      const N = P.length, cut = (a, b) => P.slice(Math.max(0, Math.round(a * (N - 1))), Math.min(N, Math.round(b * (N - 1)) + 1)), R = rnd(17 + si * 31);
      if (mode === 'reverse') out.push(poly(P.slice().reverse()));
      else if (mode === 'halves') { out.push(poly(cut(0, 0.5))); out.push(poly(cut(0.5, 1))); }
      else if (mode === 'seg4' || mode === 'seg8') { const k = mode === 'seg4' ? 4 : 8, gap = 0.012; for (let i = 0; i < k; i++) out.push(poly(cut(i / k + gap, (i + 1) / k - gap))); }
      else if (mode === 'sketchy') { const k = 6; for (let i = 0; i < k; i++) { const a = i / k - 0.035 - R() * 0.02, b = (i + 1) / k + 0.035 + R() * 0.02, Q = cut(Math.max(0, a), Math.min(1, b)), j = (R() - 0.5) * 2.4; out.push(poly(Q.map((p) => [p[0] + j, p[1] - j]))); } }
      else if (mode === 'broken') { let a = 0; while (a < 1) { const b = Math.min(1, a + 0.08 + R() * 0.22); out.push(poly(cut(a, b))); a = b + 0.015 + R() * 0.05; } }
      else if (mode === 'double') { out.push(poly(P)); out.push(poly(P.map((p, i) => [p[0] + 1.6 + Math.sin(i / 9) * 0.8, p[1] + 1.2]))); }
      else out.push(poly(P)); });
    return out.join(' ');
  }
  // the item itself with the brush over it (segments, corners, decorations: o.own = { svg, vb })
  function drawOwn(b, v, own) { try { return S().over(own.svg, own.vb, specOf(b, v), { ink: v.ink || '#1d1a17', size: 1 }); } catch (e) { return own.svg; } }
  // every brush and stamp as a record the panel takes: built-in pens and shaped strokes, stroke shapes, My brushes, My picture stamps
  function choices() { const St = S(), L = [];
    Object.entries(St.TYPES || {}).forEach(([k, t]) => L.push({ id: 't:' + k, grp: /^art_/.test(k) ? 'Shaped brush strokes' : 'Pens and brushes', n: t.l.replace(/^Brush stroke: /, ''), b: { n: t.l, s: Object.assign({}, t), own: true } }));
    Object.entries(St.OVER || {}).filter(([, v]) => v.mine).forEach(([k, v]) => L.push({ id: 'o:' + k, grp: 'My brushes', n: v.l.replace(/^🖌 /, ''), b: { n: v.l, s: Object.assign({}, v.spec), d: v.tip && v.tip.d, own: true } }));
    if (window.ABD_brushlib) ABD_brushlib.list().filter((x) => x.tipD).forEach((x) => L.push({ id: 'm:' + x.id, grp: 'My picture stamps', n: x.name, b: { n: x.name, s: Object.assign({ stamp: { spacing: 1, rot: 'follow' } }, x.spec || {}), d: x.tipD, own: true } }));
    return L; }
  function draw(b, v, shapeKey, ink) {
    const body = `<path d="${strokePath(SHAPES[shapeKey][1], v.path, v.start)}" fill="none" stroke="#000"/>`;
    try { return S().over(body, [0, 0, 200, 200], specOf(b, v), { bare: true, ink: v.ink || ink || '#1d1a17' }); } catch (e) { return `<text x="100" y="100" text-anchor="middle" font-size="10">${esc(e.message)}</text>`; }
  }
  // panel(el, b, o): o.shapes = [big, small, small] keys; o.onChange(spec) after every change
  function panel(el, b, o = {}) {
    css();
    // no brush given (segments, corners, decorations): pick one, then the same parts; the preview shows the item itself with the brush over it
    if (!b && o.own) { const C = choices(), id = o.pickId || C[0].id; b = (C.find((c) => c.id === id) || C[0]).b; o = Object.assign({}, o, { pickId: id, choices: C }); }
    const P = S().PARTS, isStamp = !!(b.d && b.s && b.s.stamp), hasColour = !!(b.s && b.s.colour);
    const v = { look: true, tones: true, size: 0, angle: 0, nib: '', ori: '', path: '', start: 0, step: '', seq: o.seq || [], spacing: 0, scatter: 0, wobble: 0, round: 0, strength: 0, colour: '', palette: ['#c0392b', '#e67e22', '#f1c40f', '#27ae60'], palN: 3, ink: '#1d1a17' };
    const sh = o.shapes || ['heart', 'wave', 'flower'];
    const pickRow = o.choices ? `<div class="bt-rows" style="margin-bottom:6px"><span title="The brush or stamp to try on this">Brush</span><select data-k="pick">${[...new Set(o.choices.map((c) => c.grp))].map((g) => `<optgroup label="${esc(g)}">${o.choices.filter((c) => c.grp === g).map((c) => `<option value="${esc(c.id)}"${c.id === o.pickId ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>` : '';
    el.innerHTML = `<div class="bt">${pickRow}<div class="bt-prev"><svg viewBox="0 0 200 200" data-s="0"></svg><svg viewBox="0 0 200 200" data-s="1"></svg><svg viewBox="0 0 200 200" data-s="2"></svg></div>
      <div class="bt-rows"><span title="The shape the big preview draws">Preview on</span><select data-k="pshape">${Object.entries(SHAPES).map(([k, x]) => `<option value="${k}"${k === sh[0] ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></div>
      <h4>Stroke path <small style="font-weight:normal;color:#7a6f60">(how the shape becomes strokes)</small></h4>
      <div class="bt-rows"><span title="How the shape is drawn: its own path, one stroke, halves, segments, sketchy overlaps, broken, a double pass, or reversed">Strokes</span><select data-k="path"><option value="">as drawn</option><option value="one">one continuous stroke (from the top)</option><option value="halves">two halves (meet top and bottom)</option><option value="seg4">4 segments</option><option value="seg8">8 segments</option><option value="sketchy">sketchy (overlapping strokes)</option><option value="broken">broken (gaps at random)</option><option value="double">double pass</option><option value="reverse">reversed (tapers swap ends)</option></select></div>
      ${zc('start', 'Start', 'Where the strokes begin around the shape')}
      <h4>Brush parts <small style="font-weight:normal;color:#7a6f60">(as the brush unless changed)</small></h4>
      <div class="bt-rows">
        ${isStamp ? '' : `<span title="The shape of the mark the brush lays down">Shape</span><select data-k="shape">${opts(P.shape(), 'as the brush')}</select>`}
        <span title="Grain inside the mark">Texture</span><select data-k="texture">${opts(P.texture(), 'as the brush (' + (b.s.texture || 'none') + ')')}</select>
        <span title="Width along the line: how the hand presses">Pressure</span><select data-k="pressure">${opts(P.pressure(), 'as the brush (' + (b.s.pressure || 'even') + ')')}</select>
        <span title="How the hand moves along each line">Technique</span><select data-k="technique">${opts(P.technique(), 'as the brush (' + (b.s.technique || 'single') + ')')}</select>
        <span title="The material: ink, graphite, paint…">Material</span><select data-k="medium">${opts(P.medium(), 'as the brush (' + (b.s.medium || 'ink') + ')')}</select>
        <span title="How the material lands on the paper">Deposit</span><select data-k="deposit">${opts(P.deposit(), 'as the brush (' + (b.s.deposit || 'solid') + ')')}</select>
      </div>
      ${zc('size', 'Size', 'Weight of the line or size of each stamp')}
      ${zc('angle', 'Angle', isStamp ? 'Turn every stamp (±90°)' : 'The nib angle (±90° from 40°): with a flat nib the line is thick across it and thin along it')}
      <div class="bt-rows"><span title="${isStamp ? 'Stamps turn with the line, or keep one direction on the paper' : 'The nib turns with the line (even width), or keeps one direction on the paper (thick and thin)'}">Orientation</span><select data-k="ori"><option value="">as the brush${isStamp ? ' (' + (b.s.stamp.rot === 'fixed' ? 'fixed' : 'follows the line') + ')' : ''}</option><option value="follow">follow the line (angle from the line)</option><option value="h">horizontal to the paper</option><option value="v">vertical to the paper</option><option value="paper">set angle to the paper (Angle)</option></select></div>
      ${isStamp ? '' : `<div class="bt-rows"><span title="Round = the same width every way; flat = a calligraphy nib or a pencil on its side: thick and thin by direction">Nib</span><select data-k="nib"><option value="">as the brush</option><option value="round">round</option><option value="flat">flat (thick and thin by direction)</option></select></div>`}
      ${isStamp ? `<h4>Stamp</h4>${zc('spacing', 'Spacing', 'Room between stamps')}${zc('scatter', 'Scatter', 'Stamps vary in size')}${zc('wobble', 'Wobble', 'Stamps step off the line to either side')}${zc('round', 'Roundness', 'Squash each stamp (less = flatter)')}${zc('strength', 'Strength', 'How solid each stamp is')}
        <div class="bt-rows"><span title="Stepping: the same stamp each time, every other one mirrored or turned round, or this stamp and the next ones of its set in turn">Step</span><select data-k="step"><option value="">one stamp</option><option value="flip">mirror every other</option><option value="turn">turn every other</option>${(o.seq || []).length ? [2, 3, 4, 6].filter((n) => n - 1 <= o.seq.length).map((n) => `<option value="cycle${n}">step through ${n} stamps of this set</option>`).join('') : ''}</select></div>
` : ''}
      <h4>Colour</h4>
      <div class="bt-rows"><span title="One ink colour">Ink</span><input type="color" data-k="ink" value="${v.ink}">
        <span title="${isStamp ? 'Each stamp’s colour: as the brush (Procreate’s colour jitter if it has one), one ink, or a palette along the line or at random' : 'Palettes colour stamps; a line brush uses the ink'}">Colours</span><select data-k="colour"><option value="">as the brush${hasColour ? ' (colour jitter)' : ''}</option><option value="ink">one ink</option>${isStamp ? '<option value="along">palette along the line</option><option value="random">palette at random</option>' : ''}</select>
        ${isStamp ? `<span title="Palette colours (2 to 4)">Palette</span><span class="bt-pal"><select data-k="palN"><option>2</option><option selected>3</option><option>4</option></select>${v.palette.map((c, i) => `<input type="color" data-pal="${i}" value="${c}">`).join('')}</span>` : ''}
      </div>
      <div class="bt-tools">
        ${b.l ? '<label title="Stamps keep their shading: light, mid and solid layers stacked (off = one flat outline)"><input type="checkbox" data-k="tones" checked> Tones</label>' : ''}
        ${b.own ? '' : '<label title="Our crisper, lighter look for pack brushes (off = Procreate’s settings exactly as converted)"><input type="checkbox" data-k="look" checked> Pack look</label>'}
        <button data-k="reset" title="Every part back to the brush’s own">↺ As the brush</button>
      </div></div>`;
    const q = (s) => el.querySelector(s);
    function redraw() { const ks = [q('[data-k=pshape]').value, sh[1], sh[2]]; el.querySelectorAll('.bt-prev svg').forEach((s, i) => {
        if (i === 0 && o.own) { s.setAttribute('viewBox', o.own.vb.join(' ')); s.innerHTML = drawOwn(b, v, o.own); s.title = (o.own.label || 'This item') + ' with the brush over it'; return; }
        s.innerHTML = draw(b, v, i === 1 && o.own ? q('[data-k=pshape]').value : ks[i]); s.title = SHAPES[i === 1 && o.own ? q('[data-k=pshape]').value : ks[i]][0]; }); if (o.onChange) o.onChange(specOf(b, v), v); }
    el.addEventListener('input', (e) => { const t = e.target;
      if (t.dataset.k === 'pick') { panel(el, null, Object.assign({}, o, { pickId: t.value })); return; }
      if (t.dataset.p) { v[t.dataset.p] = +t.value; t.nextElementSibling.textContent = t.value > 0 ? '+' + t.value : t.value; }
      else if (t.dataset.pal != null) v.palette[+t.dataset.pal] = t.value;
      else if (t.dataset.k === 'look' || t.dataset.k === 'tones') v[t.dataset.k] = t.checked;
      else if (t.dataset.k === 'palN') v.palN = +t.value;
      else if (t.dataset.k && t.dataset.k !== 'pshape') v[t.dataset.k] = t.value;
      redraw(); });
    q('[data-k=reset]').onclick = () => panel(el, o.choices ? null : b, o);
    redraw(); return { spec: () => specOf(b, v), values: v };
  }
  window.ABD_brushtest = { panel, specOf, draw, strokePath, choices, SHAPES };
})();

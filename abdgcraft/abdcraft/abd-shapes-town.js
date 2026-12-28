/* ABDCraft shape plugin: HOMES AND TOWNS — buildings as lines or segments across a page (added 2026-12-27; the older 'street' in abd-shapes-rows.js stays).
   Two mixable parts:
     type    single homes, duplexes, homes and duplexes, townhouses, apartment complex, town skyline, city skyline, hill village
     flavour suburban, French (mansards, iron balconies), Italian (terracotta, ochre, arches, campanile), Dutch canal (step and bell gables),
             Tudor (half-timber), Greek island (white cubes, blue domes), Scandinavian (painted wood), Japanese (curved tiled roofs),
             colonial (brick, symmetric), Victorian (turrets, painted ladies), Spanish mission (stucco, red tile, arches), modern (flat, glass),
             thatched cottage, alpine chalet
   Each house is built from parts (wall, roof by the flavour's roof kinds, windows, shutters, door, chimney, extras) so no two in a row match.
   Time of day: day, golden hour, dusk, night (lit windows), winter (snow on roofs). Original drawing (reference pictures were style only).
   ABD_town.render(o, seed, W, H, uid, bw); also the Shape maker family 'town'. */
(function () {
  'use strict';
  const r = (v) => Math.round(v * 100) / 100;
  const rng = (seed) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hex = (h) => (h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h);
  const mix = (a, b, t) => { const q = (h) => [1, 3, 5].map((i) => parseInt(hex(h).slice(i, i + 2), 16)); const A = q(a), B = q(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join(''); };
  const TYPES = ['', 'single homes', 'duplexes', 'homes and duplexes', 'townhouses', 'apartment complex', 'town skyline', 'city skyline', 'hill village'];
  const FLAVS = ['', 'suburban', 'French', 'Italian', 'Dutch canal', 'Tudor', 'Greek island', 'Scandinavian', 'Japanese', 'colonial', 'Victorian', 'Spanish mission', 'modern', 'thatched cottage', 'alpine chalet'];
  const TODS = ['', 'day', 'golden hour', 'dusk', 'night', 'misty pastel', 'winter'];
  // flavour: walls, roofs, roof kinds, window kind, shutters, doors, pitch (roof height ÷ width), chimney chance, extras
  const F = [null,
    { w: ['#e8e2d4', '#c8d4dc', '#e4d4b8', '#d8dccc', '#f0ece4', '#b8c4b0'], rf: ['#5a5a60', '#6a4a3a', '#4a4e58', '#7a6a5a'], rk: ['gable', 'side', 'hip'], win: 'grid', sh: ['#3a4a5a', '#2a4a3a', '#6a2a2a', null], dr: ['#8a2a2a', '#2a3a5a', '#4a3a2a', '#f0ece4'], p: 0.42, ch: 0.5, siding: true, trim: '#fff' },
    { w: ['#e8dcc4', '#f0e6d2', '#e0d2b8', '#ece4d4'], rf: ['#5a6878', '#4e5c6c', '#6a7888'], rk: ['mansard'], win: 'tall', sh: ['#5a7088', '#3a4a5a', null], dr: ['#2a3a4a', '#4a2a2a'], p: 0.38, ch: 0.8, balc: true, trim: '#f4ece0' },
    { w: ['#e0a860', '#d8905a', '#e8c080', '#c87850', '#e8b890', '#d4a070'], rf: ['#b8553a', '#c4643e', '#a84a32'], rk: ['tile'], win: 'arch', sh: ['#4a6a3a', '#3a5a3a', '#6a7a4a'], dr: ['#5a3a2a', '#4a5a3a'], p: 0.2, ch: 0.3, trim: '#f0e0c0', tower: 'campanile' },
    { w: ['#8a3a2a', '#6a3a2e', '#9a4a34', '#5a2e26', '#7a4a3a'], rf: ['#3a3a3e', '#4a3a34'], rk: ['step', 'bell', 'neck'], win: 'grid', sh: [null], dr: ['#1a3a2a', '#2a2a2a', '#5a1a1a'], p: 0.7, ch: 0.1, trim: '#f4f0e8', tall: true, brick: true },
    { w: ['#f0e8d4', '#ece0c4', '#f4ecdc'], rf: ['#5a4a3e', '#6a5a4a', '#4a3e36'], rk: ['gable', 'gable', 'side'], win: 'lead', sh: [null], dr: ['#4a3022'], p: 0.75, ch: 0.7, timber: '#3a2a20' },
    { w: ['#fafaf6', '#f4f4ee', '#fbf8f0'], rf: ['#f4f4ee'], rk: ['flat', 'flat', 'dome'], win: 'small', sh: ['#2a6aa8', '#3a7ab8', '#2a8a9a'], dr: ['#2a6aa8', '#3a7ab8', '#2a8a9a'], p: 0.3, ch: 0, trim: '#fff', dome: '#2a6aa8' },
    { w: ['#b8402e', '#d8a840', '#f0ece0', '#3a5a7a', '#6a8a5a', '#c87a3a'], rf: ['#2a2a2e', '#3a3a3e', '#6a3a2a'], rk: ['gable', 'gable', 'side'], win: 'grid', sh: [null], dr: ['#f0ece0', '#2a3a4a'], p: 0.6, ch: 0.4, trim: '#f4f2ec', boards: true },
    { w: ['#e8e0cc', '#d8ccb0', '#ece4d4'], rf: ['#3a3e44', '#4a4e54', '#2e3236'], rk: ['pagoda'], win: 'shoji', sh: [null], dr: ['#6a4a30'], p: 0.32, ch: 0, trim: '#5a3e2a', beams: '#5a3e2a' },
    { w: ['#a84a38', '#9a4434', '#b8584a', '#f0ece4'], rf: ['#3a3a3e', '#4a3e3a'], rk: ['side', 'hip'], win: 'grid', sh: ['#1a2a1a', '#2a2a2a', null], dr: ['#1a2a1a', '#4a1a1a', '#2a2a3a'], p: 0.34, ch: 0.95, trim: '#f4f0e8', sym: true, brick: true },
    { w: ['#c8a0c8', '#a8c8d8', '#f0d8a0', '#b8d8b0', '#e8b0a8', '#d8c8e8'], rf: ['#4a4a5a', '#5a4a4a', '#3a4a4a'], rk: ['gable', 'gable', 'hip'], win: 'tall', sh: [null], dr: ['#4a2a3a', '#2a4a4a'], p: 0.65, ch: 0.5, trim: '#fff', turret: true, bay: true },
    { w: ['#f0e4cc', '#ecdcc0', '#e8d4b4', '#f4ecdc'], rf: ['#b8503a', '#c45e40'], rk: ['tile', 'flat'], win: 'arch', sh: ['#5a3a2a', null], dr: ['#6a3a22', '#4a2a1a'], p: 0.2, ch: 0.2, trim: '#c8a070', arches: true, tower: 'mission' },
    { w: ['#f0f0ec', '#3a3a3e', '#c8c4bc', '#a8b0b4', '#d8d0c0'], rf: ['#2a2a2e'], rk: ['flat', 'flat', 'shed'], win: 'glass', sh: [null], dr: ['#2a2a2e', '#a8783a'], p: 0.16, ch: 0, trim: '#2a2a2e', wood: '#a8783a' },
    { w: ['#f4ecd8', '#ece4cc', '#f0e8dc', '#e8dcc4'], rf: ['#c4a060', '#b8944e', '#a88848'], rk: ['thatch'], win: 'lead', sh: ['#4a6a4a', '#5a7a9a', null], dr: ['#4a6a4a', '#5a7a9a', '#6a3a2a'], p: 0.62, ch: 0.6, trim: '#fff', roses: true },
    { w: ['#a87848', '#8a5e3a', '#b88a58'], rf: ['#4a3a2e', '#5a4a3a'], rk: ['chalet'], win: 'grid', sh: ['#6a2a2a', '#2a4a2a'], dr: ['#4a2e1e'], p: 0.34, ch: 0.4, trim: '#f4ecdc', balc: true, stoneBase: '#c8c0b0', flowers: true }];
  const SKY = ['#5a6a7a', '#6a7480', '#4a5a6a', '#7a8088', '#3a4a5a', '#8a96a4', '#2e3a48', '#a8b4c0'];

  function render(o, seed, W, H, uid, bw) {
    const rs = rng(seed), R = (a, b) => a + (b - a) * rs(), pick = (A) => A[Math.floor(rs() * A.length)];
    const type = Math.max(1, Math.min(8, Math.round(o.btype || o.type || 1))), fl = Math.max(1, Math.min(14, Math.round(o.flav || 1))), tod = Math.round(o.tod || 0), det = (o.det == null ? 60 : o.det) / 100,
      dens = (o.bdens == null ? 50 : o.bdens) / 100, ht = (o.tall == null ? 50 : o.tall) / 100, green = (o.green == null ? 50 : o.green) / 100, vary = (o.vary == null ? 50 : o.vary) / 100;
    const FL = F[fl], ink = '#111', night = tod === 4, snowy = tod === 6, yB = H * 0.95, sh = H * (type === 7 ? 0.13 : type === 5 ? 0.15 : 0.17) * (0.8 + ht * 0.45);
    const TINT = [null, null, ['#ffb060', 0.15], ['#7a4a7a', 0.28], ['#141c34', 0.55], ['#e8e4f0', 0.3], ['#dfe8f0', 0.12]][tod];
    const tint = (c) => (bw ? '#fff' : TINT ? mix(c, TINT[0], TINT[1]) : c), dk = (c, t) => mix(c, '#000', t), lt = (c, t) => mix(c, '#fff', t);
    const ST = (w) => (bw ? ` stroke="${ink}" stroke-width="${w || 0.5}"` : ''), STc = (c, w) => (bw ? ` stroke="${ink}" stroke-width="${w || 0.45}"` : ` stroke="${c}" stroke-width="${w || 0.35}"`);
    // pale walls (whitewash, cream, sand-lime) get a fine edge in a darker shade of their own colour, so they never vanish on a white page
    const lum = (c) => { const h = hex(c); return (0.3 * parseInt(h.slice(1, 3), 16) + 0.59 * parseInt(h.slice(3, 5), 16) + 0.11 * parseInt(h.slice(5, 7), 16)) / 255; };
    const EDGE = (c) => (bw ? ST() : lum(c) > 0.7 ? ` stroke="${mix(c, '#34465a', 0.5)}" stroke-width=".5"` : '');
    const SHADE = (x, y, w, h) => (bw ? '' : `<rect x="${r(x + w * 0.8)}" y="${r(y)}" width="${r(w * 0.2)}" height="${r(h)}" fill="#24344e" opacity=".1"/>`);
    const P = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + r(p[0]) + ' ' + r(p[1])).join('') + 'Z';
    let back = '', out = '', front = '';

    // ── windows: kind, lit at night; shutters, balconies and flower boxes as extras
    function win(x, y, w, h, kind, Fx, ex) { const glass = night ? (rs() < 0.6 ? pick(['#ffd878', '#ffe8a0', '#f8c860']) : '#2a3448') : tint(kind === 'glass' ? '#9ab8cc' : '#5a7088'), fr = Fx.trim || '#fff';
      let s = '';
      if (kind === 'arch') s += `<path d="M${r(x)} ${r(y + h)}V${r(y + w / 2)}A${r(w / 2)} ${r(w / 2)} 0 0 1 ${r(x + w)} ${r(y + w / 2)}V${r(y + h)}Z" fill="${bw ? '#fff' : glass}"${STc(tint(fr), 0.5)}/>`;
      else if (kind === 'round') s += `<circle cx="${r(x + w / 2)}" cy="${r(y + h / 2)}" r="${r(Math.min(w, h) / 2)}" fill="${bw ? '#fff' : glass}"${STc(tint(fr), 0.5)}/>`;
      else s += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${bw ? '#fff' : glass}"${STc(tint(kind === 'glass' ? '#2a2a2e' : fr), kind === 'glass' ? 0.3 : 0.5)}/>`;
      if (kind === 'grid' || kind === 'tall') s += `<path d="M${r(x + w / 2)} ${r(y)}v${r(h)}M${r(x)} ${r(y + h / 2)}h${r(w)}" stroke="${bw ? ink : tint(fr)}" stroke-width=".35"/>`;
      if (kind === 'lead') s += `<path d="M${r(x + w / 3)} ${r(y)}v${r(h)}M${r(x + 2 * w / 3)} ${r(y)}v${r(h)}M${r(x)} ${r(y + h / 2)}h${r(w)}" stroke="${bw ? ink : tint('#3a3a3a')}" stroke-width=".25"/>`;
      if (kind === 'shoji') { for (let k = 1; k < 4; k++) s += `<path d="M${r(x + w * k / 4)} ${r(y)}v${r(h)}" stroke="${bw ? ink : tint('#5a3e2a')}" stroke-width=".25"/>`; s += `<path d="M${r(x)} ${r(y + h / 2)}h${r(w)}" stroke="${bw ? ink : tint('#5a3e2a')}" stroke-width=".25"/>`; }
      if (kind === 'glass' && w > 6) s += `<path d="M${r(x + w * 0.5)} ${r(y)}v${r(h)}" stroke="${bw ? ink : '#2a2a2e'}" stroke-width=".3"/>` + (night || bw ? '' : `<path d="M${r(x + w * 0.1)} ${r(y + h * 0.7)}l${r(w * 0.3)} ${r(-h * 0.5)}" stroke="#fff" stroke-width=".5" opacity=".5"/>`);
      if (ex && ex.sh) { const sw = w * 0.42; s += `<rect x="${r(x - sw - 0.4)}" y="${r(y)}" width="${r(sw)}" height="${r(h)}" fill="${tint(ex.sh)}"${ST(0.35)}/><rect x="${r(x + w + 0.4)}" y="${r(y)}" width="${r(sw)}" height="${r(h)}" fill="${tint(ex.sh)}"${ST(0.35)}/>`;
        if (!bw && w > 3) for (let k = 1; k < 4; k++) s += `<path d="M${r(x - sw)} ${r(y + h * k / 4)}h${r(sw - 0.6)}M${r(x + w + 0.8)} ${r(y + h * k / 4)}h${r(sw - 0.6)}" stroke="${dk(tint(ex.sh), 0.25)}" stroke-width=".2"/>`; }
      if (ex && ex.balc) { const by = y + h * (kind === 'tall' ? 0.62 : 0.9); s += `<rect x="${r(x - 0.8)}" y="${r(by)}" width="${r(w + 1.6)}" height="${r(y + h - by + 0.6)}" fill="none" stroke="${bw ? ink : tint('#2a2a2e')}" stroke-width=".35"/>`; for (let k = 1; k < 5; k++) s += `<path d="M${r(x - 0.8 + (w + 1.6) * k / 5)} ${r(by)}v${r(y + h - by + 0.6)}" stroke="${bw ? ink : tint('#2a2a2e')}" stroke-width=".2"/>`; }
      if (ex && ex.box) { s += `<rect x="${r(x - 0.5)}" y="${r(y + h)}" width="${r(w + 1)}" height="1.3" fill="${tint('#7a4a2a')}"${ST(0.3)}/>`; for (let k = 0; k < 4; k++) s += `<circle cx="${r(x + w * (k + 0.5) / 4)}" cy="${r(y + h - 0.2)}" r=".8" fill="${bw ? '#fff' : pick(['#e84a5a', '#f0a030', '#e870a0', '#d83a3a'])}"${ST(0.25)}/>`; }
      return s; }
    function door(x, y, w, h, c, Fx, arch) { let s = arch ? `<path d="M${r(x)} ${r(y + h)}V${r(y + w / 2)}A${r(w / 2)} ${r(w / 2)} 0 0 1 ${r(x + w)} ${r(y + w / 2)}V${r(y + h)}Z" fill="${tint(c)}"${STc(tint(Fx.trim || '#fff'), 0.45)}/>`
      : `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${tint(c)}"${STc(tint(Fx.trim || '#fff'), 0.45)}/>`;
      s += `<circle cx="${r(x + w * 0.78)}" cy="${r(y + h * 0.55)}" r=".35" fill="${bw ? ink : '#d8b860'}"/>`; if (!arch && w > 3 && !bw) s += `<rect x="${r(x + w * 0.2)}" y="${r(y + h * 0.12)}" width="${r(w * 0.6)}" height="${r(h * 0.25)}" fill="${night ? '#ffd878' : lt(tint(c), 0.25)}" opacity=".7"/>`;
      return s; }
    // ── roofs: returns svg and the ridge height used (for chimneys)
    function roof(kind, x, w, wt, c, Fx) { const o = w * 0.06, rh = w * Fx.p * R(0.85, 1.15), col = tint(c), d2 = dk(col, 0.2); let s = '', ridge = [x + w / 2, wt - rh], shape;
      const tex = (path, gap) => { if (bw || !det) return ''; const id = uid + 'r' + Math.round(x * 10) + Math.round(wt * 10); let l = ''; for (let y = wt - 1; y > wt - rh * 1.2 - 4; y -= gap) l += `M${r(x - o * 2)} ${r(y)}h${r(w + o * 4)}`; return `<clipPath id="${id}"><path d="${path}"/></clipPath><path d="${l}" clip-path="url(#${id})" stroke="${d2}" stroke-width=".3" opacity=".7"/>`; };
      const snowOn = (path) => (snowy ? `<path d="${path}" fill="#fff" opacity=".92"${bw ? ` stroke="${ink}" stroke-width=".4"` : ''}/>` : '');
      if (kind === 'gable' || kind === 'chalet') { const oo = kind === 'chalet' ? w * 0.14 : o; shape = P([[x - oo, wt], [x + w / 2, wt - rh], [x + w + oo, wt]]); s += `<path d="${shape}" fill="${col}"${ST()}/>` + tex(shape, 1.8);
        if (kind === 'chalet') s += `<path d="M${r(x - oo)} ${r(wt)}L${r(x + w / 2)} ${r(wt - rh)}L${r(x + w + oo)} ${r(wt)}" fill="none" stroke="${bw ? ink : tint(Fx.trim)}" stroke-width="1"/>` + `<path d="M${r(x + w * 0.2)} ${r(wt - 0.5)}L${r(x + w / 2)} ${r(wt - rh * 0.75)}L${r(x + w * 0.8)} ${r(wt - 0.5)}Z" fill="${tint(dk(Fx.w[0], 0.1))}"${ST(0.35)}/>`;
        else if (Fx.boards || Fx.trim) s += `<path d="M${r(x - o)} ${r(wt)}L${r(x + w / 2)} ${r(wt - rh)}L${r(x + w + o)} ${r(wt)}" fill="none" stroke="${bw ? ink : tint(Fx.trim || '#fff')}" stroke-width=".6"/>`;
        s += snowOn(P([[x - o, wt - 0.2], [x + w / 2, wt - rh - 0.6], [x + w + o, wt - 0.2], [x + w / 2 + w * 0.3, wt - rh * 0.35], [x + w / 2, wt - rh + 1.5], [x + w * 0.2, wt - rh * 0.3]])); }
      else if (kind === 'side' || kind === 'hip' || kind === 'tile' || kind === 'shed') { const rh2 = kind === 'shed' ? rh * 0.9 : rh * 0.75, ins = kind === 'hip' ? w * 0.22 : kind === 'tile' ? w * 0.18 : 0;
        shape = kind === 'shed' ? P([[x - o, wt], [x - o, wt - rh2], [x + w + o, wt - rh2 * 0.35], [x + w + o, wt]]) : P([[x - o, wt], [x + ins, wt - rh2], [x + w - ins, wt - rh2], [x + w + o, wt]]); ridge = [x + w * 0.7, wt - rh2];
        s += `<path d="${shape}" fill="${col}"${ST()}/>` + tex(shape, kind === 'tile' ? 1.4 : 1.8);
        if (kind === 'tile' && !bw) { let sc = ''; for (let xx = x - o; xx < x + w + o; xx += 1.6) sc += `M${r(xx)} ${r(wt)}a.8 .8 0 0 0 1.6 0`; s += `<path d="${sc}" fill="none" stroke="${d2}" stroke-width=".3"/>`; }
        s += `<path d="M${r(x - o)} ${r(wt)}h${r(w + 2 * o)}" stroke="${bw ? ink : dk(col, 0.35)}" stroke-width=".7"/>` + snowOn(P([[x - o, wt - 0.3], [x + ins, wt - rh2 - 0.5], [x + w - ins, wt - rh2 - 0.5], [x + w + o, wt - 0.3], [x + w - ins, wt - rh2 + 1.6], [x + ins, wt - rh2 + 1.6]])); }
      else if (kind === 'mansard') { const a = rh * 0.85, b = rh * 1.1; shape = P([[x - o * 0.5, wt], [x + w * 0.06, wt - a], [x + w * 0.94, wt - a], [x + w + o * 0.5, wt]]);
        s += `<path d="${shape}" fill="${col}"${ST()}/>` + tex(shape, 1.2) + `<path d="${P([[x + w * 0.06, wt - a], [x + w * 0.2, wt - b], [x + w * 0.8, wt - b], [x + w * 0.94, wt - a]])}" fill="${dk(col, 0.12)}"${ST()}/>`;
        s += `<path d="M${r(x - o * 0.5)} ${r(wt)}h${r(w + o)}" stroke="${bw ? ink : tint(Fx.trim)}" stroke-width="1.1"/>`;
        const n = Math.max(1, Math.round(w / 9)); for (let i = 0; i < n; i++) { const dx = x + w * (i + 0.5) / n, dw = Math.min(4, w / n * 0.45), dy = wt - a * 0.85; s += `<path d="M${r(dx - dw / 2 - 0.6)} ${r(dy)}L${r(dx)} ${r(dy - 2.2)}L${r(dx + dw / 2 + 0.6)} ${r(dy)}Z" fill="${tint(Fx.trim)}"${ST(0.35)}/>` + win(dx - dw / 2, dy, dw, a * 0.6, 'grid', Fx); }
        ridge = [x + w * 0.75, wt - b]; s += snowOn(P([[x + w * 0.2, wt - b - 0.5], [x + w * 0.8, wt - b - 0.5], [x + w * 0.85, wt - b + 1.4], [x + w * 0.15, wt - b + 1.4]])); }
      else if (kind === 'flat' || kind === 'dome') { s += `<rect x="${r(x - 0.6)}" y="${r(wt - 1.6)}" width="${r(w + 1.2)}" height="1.8" fill="${tint(Fx.trim === '#2a2a2e' ? '#3a3a3e' : lt(Fx.w[0], 0.2))}"${EDGE(tint(lt(Fx.w[0], 0.2)))}/>`; ridge = [x + w * 0.8, wt - 1.6];
        if (kind === 'dome') { const dr = Math.min(w * 0.3, sh * 0.7), dx = x + w * R(0.35, 0.65); s += `<rect x="${r(dx - dr * 0.75)}" y="${r(wt - 1.6 - dr * 0.4)}" width="${r(dr * 1.5)}" height="${r(dr * 0.4)}" fill="${tint('#fafaf6')}"${EDGE('#fafaf6')}/><path d="M${r(dx - dr)} ${r(wt - 1.6 - dr * 0.4)}A${r(dr)} ${r(dr)} 0 0 1 ${r(dx + dr)} ${r(wt - 1.6 - dr * 0.4)}Z" fill="${tint(Fx.dome || '#2a6aa8')}"${ST()}/><path d="M${r(dx)} ${r(wt - 1.6 - dr * 1.4)}v-2.5M${r(dx - 1)} ${r(wt - 1.6 - dr * 1.4 - 1.6)}h2" stroke="${bw ? ink : tint('#fafaf6')}" stroke-width=".5"/>`; }
        if (snowy) s += `<rect x="${r(x - 0.6)}" y="${r(wt - 2.4)}" width="${r(w + 1.2)}" height="1" fill="#fff"/>`; }
      else if (kind === 'step' || kind === 'bell' || kind === 'neck') { const gh = rh * 1.1; let pts;
        if (kind === 'step') { pts = [[x, wt]]; const st = 4; for (let i = 0; i < st; i++) { const t = i / st, yy = wt - gh * (i + 1) / (st + 0.5); pts.push([x + w * t * 0.42, wt - gh * i / (st + 0.5)], [x + w * t * 0.42, yy]); } pts.push([x + w * 0.42, wt - gh], [x + w * 0.58, wt - gh]); for (let i = st - 1; i >= 0; i--) { const t = i / st; pts.push([x + w - w * t * 0.42, wt - gh * (i + 1) / (st + 0.5)], [x + w - w * t * 0.42, wt - gh * i / (st + 0.5)]); } pts.push([x + w, wt]); shape = P(pts); }
        else if (kind === 'bell') shape = `M${r(x)} ${r(wt)}C${r(x)} ${r(wt - gh * 0.3)} ${r(x + w * 0.3)} ${r(wt - gh * 0.35)} ${r(x + w * 0.3)} ${r(wt - gh * 0.6)}C${r(x + w * 0.3)} ${r(wt - gh * 0.95)} ${r(x + w * 0.7)} ${r(wt - gh * 0.95)} ${r(x + w * 0.7)} ${r(wt - gh * 0.6)}C${r(x + w * 0.7)} ${r(wt - gh * 0.35)} ${r(x + w)} ${r(wt - gh * 0.3)} ${r(x + w)} ${r(wt)}Z`;
        else shape = P([[x, wt], [x + w * 0.12, wt - gh * 0.3], [x + w * 0.28, wt - gh * 0.3], [x + w * 0.28, wt - gh * 0.85], [x + w * 0.5, wt - gh], [x + w * 0.72, wt - gh * 0.85], [x + w * 0.72, wt - gh * 0.3], [x + w * 0.88, wt - gh * 0.3], [x + w, wt]]);
        s += `<path d="${shape}" fill="${tint(Fx.cur || Fx.w[0])}"${ST()}/>` + `<path d="${shape}" fill="none" stroke="${bw ? ink : tint(Fx.trim)}" stroke-width=".7"/>`;
        s += win(x + w * 0.4, wt - gh * 0.62, w * 0.2, gh * 0.3, 'grid', Fx) + (kind !== 'bell' ? `<path d="M${r(x + w / 2)} ${r(wt - gh)}v-2" stroke="${bw ? ink : '#2a2a2a'}" stroke-width=".5"/>` : '');
        ridge = [x + w * 0.5, wt - gh]; }
      else if (kind === 'pagoda') { const oo = w * 0.16, h2 = rh; shape = `M${r(x - oo)} ${r(wt - 1.5)}Q${r(x + w * 0.1)} ${r(wt)} ${r(x + w * 0.22)} ${r(wt - h2 * 0.75)}L${r(x + w * 0.3)} ${r(wt - h2)}L${r(x + w * 0.7)} ${r(wt - h2)}L${r(x + w * 0.78)} ${r(wt - h2 * 0.75)}Q${r(x + w * 0.9)} ${r(wt)} ${r(x + w + oo)} ${r(wt - 1.5)}Z`;
        s += `<path d="${shape}" fill="${col}"${ST()}/>` + tex(shape, 1.3) + `<path d="M${r(x + w * 0.28)} ${r(wt - h2)}h${r(w * 0.44)}" stroke="${bw ? ink : dk(col, 0.4)}" stroke-width="1"/>`;
        if (!bw) s += `<path d="M${r(x - oo)} ${r(wt - 1.5)}Q${r(x + w * 0.1)} ${r(wt)} ${r(x + w * 0.22)} ${r(wt - h2 * 0.75)}" fill="none" stroke="${lt(col, 0.3)}" stroke-width=".4"/>`; ridge = [x + w / 2, wt - h2]; }
      else if (kind === 'thatch') { const oo = w * 0.1; shape = `M${r(x - oo)} ${r(wt + 1)}Q${r(x - oo * 0.5)} ${r(wt - rh * 0.6)} ${r(x + w * 0.2)} ${r(wt - rh * 0.95)}Q${r(x + w / 2)} ${r(wt - rh * 1.08)} ${r(x + w * 0.8)} ${r(wt - rh * 0.95)}Q${r(x + w + oo * 0.5)} ${r(wt - rh * 0.6)} ${r(x + w + oo)} ${r(wt + 1)}Q${r(x + w / 2)} ${r(wt - 1.5)} ${r(x - oo)} ${r(wt + 1)}Z`;
        s += `<path d="${shape}" fill="${col}"${ST()}/>`; if (!bw && det) { let l = ''; for (let i = 0; i < w * 1.2; i++) { const xx = x - oo + R(0, w + 2 * oo), yy = R(wt - rh * 0.9, wt); l += `M${r(xx)} ${r(yy)}l${r(R(-0.4, 0.4))} 1.6`; } s += `<path d="${l}" stroke="${d2}" stroke-width=".25" opacity=".8"/>`; }
        s += `<path d="M${r(x + w * 0.2)} ${r(wt - rh * 0.95)}Q${r(x + w / 2)} ${r(wt - rh * 1.08)} ${r(x + w * 0.8)} ${r(wt - rh * 0.95)}" fill="none" stroke="${bw ? ink : dk(col, 0.3)}" stroke-width="1.2"/>`; ridge = [x + w * 0.7, wt - rh]; }
      return { s, ridge, rh }; }
    // ── one house (or a duplex: two mirrored halves under one roof)
    function house(x, w, st, Fx, opt) { opt = opt || {}; const wc = opt.wc || pick(Fx.w), wall = tint(wc), wt = yB - st * sh, rk = opt.rk || pick(Fx.rk), dup = opt.dup, ex = { sh: pick(Fx.sh), balc: Fx.balc && (st > 1 || fl === 14), box: (Fx.flowers || fl === 3 || fl === 2) && rs() < 0.5 };
      Fx.cur = wc; let s = '';
      if (Fx.stoneBase) s += `<rect x="${r(x)}" y="${r(yB - sh * 0.6)}" width="${r(w)}" height="${r(sh * 0.6)}" fill="${tint(Fx.stoneBase)}"${ST()}/>`;
      s += `<rect x="${r(x)}" y="${r(wt)}" width="${r(w)}" height="${r(yB - wt - (Fx.stoneBase ? sh * 0.6 : 0))}" fill="${wall}"${EDGE(wall)}/>` + SHADE(x, wt, w, yB - wt);
      if (!bw && det) { if (Fx.siding) { let l = ''; for (let y = wt + 1.4; y < yB; y += 1.4) l += `M${r(x)} ${r(y)}h${r(w)}`; s += `<path d="${l}" stroke="${dk(wall, 0.1)}" stroke-width=".25"/>`; }
        if (Fx.brick) { let l = ''; for (let y = wt + 1; y < yB; y += 1) l += `M${r(x)} ${r(y)}h${r(w)}`; s += `<path d="${l}" stroke="${lt(wall, 0.18)}" stroke-width=".15" opacity=".8"/>`; }
        if (Fx.boards) { let l = ''; for (let xx = x + 1.2; xx < x + w; xx += 1.2) l += `M${r(xx)} ${r(wt)}V${r(yB)}`; s += `<path d="${l}" stroke="${dk(wall, 0.12)}" stroke-width=".25"/>`; }
        if (fl === 14) { let l = ''; for (let y = wt + 1.6; y < yB - sh * 0.6; y += 1.6) l += `M${r(x)} ${r(y)}h${r(w)}`; s += `<path d="${l}" stroke="${dk(wall, 0.2)}" stroke-width=".3"/>`; } }
      if (Fx.timber) { const tc = bw ? ink : tint(Fx.timber); let l = `M${r(x)} ${r(wt)}h${r(w)}M${r(x + 0.4)} ${r(wt)}V${r(yB)}M${r(x + w - 0.4)} ${r(wt)}V${r(yB)}`; for (let k = 1; k < st; k++) l += `M${r(x)} ${r(yB - k * sh)}h${r(w)}`;
        const nb = Math.max(2, Math.round(w / 5)); for (let k = 1; k < nb; k++) { const xx = x + w * k / nb; l += `M${r(xx)} ${r(wt)}V${r(yB)}`; if (k % 2) for (let j = 0; j < st; j++) l += `M${r(xx)} ${r(yB - j * sh)}L${r(xx - w / nb)} ${r(yB - (j + 1) * sh)}`; } s += `<path d="${l}" stroke="${tc}" stroke-width=".9"/>`; }
      if (Fx.beams) s += `<path d="M${r(x)} ${r(wt + 0.4)}h${r(w)}M${r(x + 0.5)} ${r(wt)}V${r(yB)}M${r(x + w - 0.5)} ${r(wt)}V${r(yB)}${st > 1 ? `M${r(x)} ${r(yB - sh)}h${r(w)}` : ''}" stroke="${bw ? ink : tint(Fx.beams)}" stroke-width=".9"/>`;
      // windows and doors, storey by storey; a duplex mirrors its two halves
      const halves = dup ? [[x, w / 2, false], [x + w / 2, w / 2, true]] : [[x, w, false]], wk = Fx.win;
      halves.forEach(([hx, hw, mir], hi) => { const nwin = Math.max(1, Math.round(hw / (sh * (wk === 'small' ? 0.8 : 0.95)))), ww = Math.min(hw / nwin * (wk === 'glass' ? 0.8 : 0.42), sh * 0.5), wh = sh * (wk === 'tall' ? 0.62 : wk === 'glass' ? 0.66 : wk === 'small' ? 0.32 : 0.45);
        const dx = dup ? (mir ? hx + hw * 0.18 : hx + hw * 0.82 - sh * 0.3) : Fx.sym ? hx + hw / 2 - sh * 0.17 : hx + hw * R(0.2, 0.75), dw = sh * (Fx.sym || dup ? 0.34 : 0.3);
        for (let k = 0; k < st; k++) { const fy = yB - (k + 1) * sh; for (let i = 0; i < nwin; i++) { const cx = hx + hw * (i + 0.5) / nwin, wx = cx - ww / 2; if (k === 0 && Math.abs(cx - (dx + dw / 2)) < dw * 0.9 + ww / 2) continue;
            s += win(wx, fy + sh * (wk === 'small' ? 0.32 : 0.22), ww, wh, wk, Fx, k === 0 ? { sh: ex.sh, box: ex.box } : ex); } }
        s += door(dx, yB - sh * 0.62, dw, sh * 0.62, pick(Fx.dr), Fx, Fx.arches || fl === 3 || (fl === 6 && rs() < 0.5));
        if (Fx.roses && det && !bw) for (let k = 0; k < 4; k++) s += `<circle cx="${r(dx + R(-2, dw + 2))}" cy="${r(yB - R(sh * 0.4, sh * 0.8))}" r=".9" fill="${pick(['#e84a6a', '#f08aa0', '#d83a4a'])}"/>`;
        if (fl === 6 && det && !bw && rs() < 0.65) { const bx = rs() < 0.5 ? hx + 1 : hx + hw - 1, by = yB - sh * R(0.9, 1.6); s += `<path d="M${r(bx)} ${r(yB)}q${r(R(-2, 2))} ${r((by - yB) * 0.5)} 0 ${r(by - yB)}" fill="none" stroke="#6a5a3a" stroke-width=".5"/>`;
          for (let k = 0; k < 14; k++) { const a = R(0, 6.28), d2 = R(0, sh * 0.45); s += `<circle cx="${r(bx + Math.cos(a) * d2 * 1.3)}" cy="${r(by + Math.sin(a) * d2 * 0.8)}" r="${r(R(0.7, 1.4))}" fill="${k % 4 ? pick(['#d8307a', '#e8509a', '#c02068']) : '#4a7a3a'}"/>`; } }
        if (fl === 6 || fl === 11) s += `<path d="M${r(dx - 1)} ${r(yB)}h${r(dw + 2)}v-.9h${r(-dw - 2)}Z" fill="${tint('#e8e4dc')}"${EDGE('#e8e4dc')}/>`;
        if (dup && hi === 0) s += `<path d="M${r(x + w / 2)} ${r(wt)}V${r(yB)}" stroke="${bw ? ink : dk(wall, 0.25)}" stroke-width=".5"/>`; });
      if (Fx.bay && st > 1 && w > sh * 1.4) { const bx = x + w * 0.12, bwid = sh * 0.75; s += `<path d="M${r(bx)} ${r(yB - sh * 0.2)}V${r(yB - sh * 1.85)}l${r(bwid * 0.2)} -2h${r(bwid * 0.6)}l${r(bwid * 0.2)} 2V${r(yB - sh * 0.2)}Z" fill="${tint(lt(wc, 0.1))}"${STc(tint(Fx.trim), 0.5)}/>` + win(bx + bwid * 0.25, yB - sh * 1.6, bwid * 0.5, sh * 0.5, 'tall', Fx) + win(bx + bwid * 0.25, yB - sh * 0.75, bwid * 0.5, sh * 0.45, 'tall', Fx); }
      const rf = roof(rk, x, w, wt, opt.rc || pick(Fx.rf), Fx);
      if (rs() < Fx.ch && rf.rh > 3) { const cx = dup ? x + w / 2 - 1.2 : rf.ridge[0] + R(-w * 0.15, w * 0.05), cw = 2.4, top = rf.ridge[1] - 2.5; s += `<rect x="${r(cx)}" y="${r(top)}" width="${cw}" height="${r(Math.max(3, wt - top - (rk === 'flat' ? 2 : rf.rh * 0.3)))}" fill="${tint(Fx.brick || fl === 1 || fl === 9 ? '#8a3a2a' : '#7a6a5a')}"${ST(0.4)}/><rect x="${r(cx - 0.4)}" y="${r(top - 0.6)}" width="${r(cw + 0.8)}" height=".9" fill="${tint('#5a4a40')}"${ST(0.3)}/>`;
        if (night && !bw || tod === 6) s += `<path d="M${r(cx + 1.2)} ${r(top - 1)}q-2 -3 0 -5q2 -2 0 -5" fill="none" stroke="${bw ? ink : '#c8ccd4'}" stroke-width=".8" opacity=".5"/>`; }
      if (Fx.turret && rs() < 0.6 && st > 1) { const tw = Math.min(sh * 0.8, w * 0.3), tx = x + w - tw * 0.8, tt = wt - sh * 0.4; s += `<rect x="${r(tx)}" y="${r(tt)}" width="${r(tw)}" height="${r(yB - tt)}" fill="${tint(lt(wc, 0.08))}"${STc(tint(Fx.trim), 0.5)}/>` + win(tx + tw * 0.3, tt + 2, tw * 0.4, sh * 0.4, 'tall', Fx) + `<path d="${P([[tx - 1, tt], [tx + tw / 2, tt - tw * 1.5], [tx + tw + 1, tt]])}" fill="${tint(pick(Fx.rf))}"${ST()}/><path d="M${r(tx + tw / 2)} ${r(tt - tw * 1.5)}v-2" stroke="${bw ? ink : '#2a2a2a'}" stroke-width=".4"/>`; }
      if (fl === 12 && Fx.wood && !bw && rs() < 0.6) s += `<rect x="${r(x + w * 0.6)}" y="${r(wt)}" width="${r(w * 0.35)}" height="${r(sh * 0.9)}" fill="${tint(Fx.wood)}" opacity=".85"/>`;
      return s + rf.s; }
    // ── landmarks for the town skyline and hill village: church spire, campanile, dome, pagoda tower, mission bell tower, clock tower
    function landmark(x, Fx) { const c = tint(fl === 6 ? '#fafaf6' : lt(Fx.w[0], 0.05)), rc = tint(Fx.rf[0]); let s = '', w;
      if (fl === 8) { w = sh * 1.5; for (let k = 0; k < 4; k++) { const ww = w * (1 - k * 0.15), yy = yB - sh * 0.9 * (k + 1), xx = x + (w - ww) / 2; s += `<rect x="${r(xx + ww * 0.15)}" y="${r(yy)}" width="${r(ww * 0.7)}" height="${r(sh * 0.9)}" fill="${tint('#b8402e')}"${ST()}/>` + roof('pagoda', xx, ww, yy + 0.5, Fx.rf[0], Fx).s; } s += `<path d="M${r(x + w / 2)} ${r(yB - sh * 3.6 - 3)}v-6" stroke="${bw ? ink : '#c8a040'}" stroke-width=".7"/>`; return { s, w }; }
      if (fl === 6) { w = sh * 1.6; s += `<rect x="${r(x)}" y="${r(yB - sh * 1.4)}" width="${r(w)}" height="${r(sh * 1.4)}" fill="${c}"${EDGE(c)}/>` + roof('dome', x, w, yB - sh * 1.4, '#fff', Object.assign({}, Fx, { dome: Fx.dome })).s + `<rect x="${r(x + w * 0.75)}" y="${r(yB - sh * 2.4)}" width="${r(w * 0.2)}" height="${r(sh)}" fill="${c}"${EDGE(c)}/><path d="M${r(x + w * 0.75)} ${r(yB - sh * 2.4)}a${r(w * 0.1)} ${r(w * 0.1)} 0 0 1 ${r(w * 0.2)} 0" fill="${tint(Fx.dome)}"${ST()}/>` + door(x + w * 0.4, yB - sh * 0.6, sh * 0.35, sh * 0.6, Fx.dr[0], Fx, true); return { s, w }; }
      if (fl === 3 || fl === 11) { w = sh * 0.9; const th = sh * (fl === 3 ? 4 : 3); s += `<rect x="${r(x)}" y="${r(yB - th)}" width="${r(w)}" height="${r(th)}" fill="${c}"${EDGE(c)}/>`;
        for (let k = 1; k < 4; k++) s += `<path d="M${r(x)} ${r(yB - th * k / 4)}h${r(w)}" stroke="${bw ? ink : dk(c, 0.2)}" stroke-width=".4"/>`; s += win(x + w * 0.3, yB - th + 2.5, w * 0.4, sh * 0.6, 'arch', Fx) + win(x + w * 0.3, yB - th * 0.55, w * 0.4, sh * 0.5, 'arch', Fx);
        s += fl === 3 ? `<path d="${P([[x - 1, yB - th], [x + w / 2, yB - th - w * 0.5], [x + w + 1, yB - th]])}" fill="${rc}"${ST()}/>` : `<path d="M${r(x)} ${r(yB - th)}q${r(w / 2)} ${r(-w * 0.9)} ${r(w)} 0Z" fill="${c}"${EDGE(c)}/><path d="M${r(x + w / 2)} ${r(yB - th - w * 0.45)}v-3M${r(x + w / 2 - 1)} ${r(yB - th - w * 0.45 - 2)}h2" stroke="${bw ? ink : '#5a3a2a'}" stroke-width=".5"/>`;
        const cw = sh * 2.2; s += `<rect x="${r(x + w)}" y="${r(yB - sh * 1.5)}" width="${r(cw)}" height="${r(sh * 1.5)}" fill="${c}"${EDGE(c)}/>` + roof(fl === 3 ? 'tile' : 'flat', x + w, cw, yB - sh * 1.5, Fx.rf[0], Fx).s + door(x + w + cw * 0.42, yB - sh * 0.8, sh * 0.4, sh * 0.8, Fx.dr[0], Fx, true) + win(x + w + cw * 0.4, yB - sh * 1.35, sh * 0.45, sh * 0.45, 'round', Fx); return { s, w: w + cw }; }
      // church with a spire (or a mansard clock tower in French towns)
      w = sh * 2.4; const tw = sh * 0.8, th = sh * 2.4, nave = sh * 1.5; s += `<rect x="${r(x + tw)}" y="${r(yB - nave)}" width="${r(w - tw)}" height="${r(nave)}" fill="${c}"${EDGE(c)}/>` + roof('gable', x + tw, w - tw, yB - nave, Fx.rf[0], Object.assign({}, Fx, { p: 0.5 })).s;
      s += `<rect x="${r(x)}" y="${r(yB - th)}" width="${r(tw)}" height="${r(th)}" fill="${c}"${EDGE(c)}/>` + win(x + tw * 0.3, yB - th + 3, tw * 0.4, sh * 0.5, 'arch', Fx) + `<circle cx="${r(x + tw / 2)}" cy="${r(yB - th * 0.6)}" r="${r(tw * 0.25)}" fill="${bw ? '#fff' : '#f4f0e0'}"${STc('#2a2a2a', 0.4)}/><path d="M${r(x + tw / 2)} ${r(yB - th * 0.6)}v${r(-tw * 0.18)}M${r(x + tw / 2)} ${r(yB - th * 0.6)}h${r(tw * 0.14)}" stroke="${bw ? ink : '#2a2a2a'}" stroke-width=".3"/>`;
      s += fl === 2 ? roof('mansard', x, tw, yB - th, Fx.rf[0], Fx).s : `<path d="${P([[x - 0.6, yB - th], [x + tw / 2, yB - th - sh * 1.8], [x + tw + 0.6, yB - th]])}" fill="${rc}"${ST()}/><path d="M${r(x + tw / 2)} ${r(yB - th - sh * 1.8)}v-3M${r(x + tw / 2 - 1)} ${r(yB - th - sh * 1.8 - 2)}h2" stroke="${bw ? ink : '#c8a040'}" stroke-width=".5"/>`;
      for (let i = 0; i < 3; i++) s += win(x + tw + (w - tw) * (i + 0.6) / 3.4, yB - nave * 0.8, sh * 0.25, nave * 0.5, 'arch', Fx); return { s, w }; }
    // ── city towers
    function tower(x, w, h, c, far) { const top = yB - h, col = tint(c); let s = `<rect x="${r(x)}" y="${r(top)}" width="${r(w)}" height="${r(h)}" fill="${col}"${ST()}/>`, kind = Math.floor(rs() * 6);
      if (!far) { const gx = Math.max(2, Math.round(w / 3.2)), gy = Math.floor((h - 3) / 3.4), glass = rs() < 0.4; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const lit = night ? rs() < 0.45 : false, wx = x + 0.9 + i * (w - 1.8) / gx, wy = top + 2 + j * 3.4;
          s += `<rect x="${r(wx)}" y="${r(wy)}" width="${r((w - 1.8) / gx - 0.7)}" height="${glass ? 2.8 : 1.9}" fill="${bw ? (j % 2 ? '#fff' : '#fff') : lit ? pick(['#ffd878', '#ffe8a0']) : night ? '#1e2838' : glass ? lt(col, 0.25) : dk(col, 0.22)}"${bw ? ` stroke="${ink}" stroke-width=".2"` : ''}/>`; }
        if (!bw && !night) s += `<rect x="${r(x + w * 0.65)}" y="${r(top)}" width="${r(w * 0.35)}" height="${r(h)}" fill="#000" opacity=".12"/>`; }
      if (kind === 1) s += `<path d="${P([[x, top], [x + w / 2, top - w * 0.6], [x + w, top]])}" fill="${dk(col, 0.1)}"${ST()}/><path d="M${r(x + w / 2)} ${r(top - w * 0.6)}v${r(-h * 0.12)}" stroke="${bw ? ink : dk(col, 0.3)}" stroke-width=".5"/>`;
      else if (kind === 2) s += `<rect x="${r(x + w * 0.15)}" y="${r(top - h * 0.08)}" width="${r(w * 0.7)}" height="${r(h * 0.08)}" fill="${col}"${ST()}/><rect x="${r(x + w * 0.3)}" y="${r(top - h * 0.14)}" width="${r(w * 0.4)}" height="${r(h * 0.06)}" fill="${col}"${ST()}/>`;
      else if (kind === 3) s += `<path d="${P([[x, top], [x + w, top - w * 0.5], [x + w, top]])}" fill="${col}"${ST()}/>`;
      else if (kind === 4) s += `<path d="M${r(x + w / 2)} ${r(top)}v${r(-h * 0.2)}" stroke="${bw ? ink : dk(col, 0.35)}" stroke-width=".6"/>` + (night && !bw ? `<circle cx="${r(x + w / 2)}" cy="${r(top - h * 0.2)}" r=".7" fill="#ff4a4a"/>` : '');
      return s; }

    // ── lay out the row
    // ── trees in scale with the houses (a storey ≈ sh): trunk that tapers, branches, a crown of leaf clusters with shade and light
    function crown(blobs, gc) { if (bw) return blobs.map(([x, y, rr]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rr)}" fill="#fff" stroke="${ink}" stroke-width=".9"/>`).join('') + blobs.map(([x, y, rr]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(Math.max(0.3, rr - 0.45))}" fill="#fff"/>`).join('');
      const d = dk(gc, 0.28), l = lt(gc, 0.22); let s2 = blobs.map(([x, y, rr]) => `<circle cx="${r(x + rr * 0.15)}" cy="${r(y + rr * 0.2)}" r="${r(rr)}" fill="${d}"/>`).join('') + blobs.map(([x, y, rr]) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rr * 0.9)}" fill="${gc}"/>`).join('')
        + blobs.filter((b, i) => i % 2 === 0).map(([x, y, rr]) => `<circle cx="${r(x - rr * 0.3)}" cy="${r(y - rr * 0.32)}" r="${r(rr * 0.42)}" fill="${l}" opacity=".75"/>`).join('');
      if (det > 0.3) blobs.forEach(([x, y, rr]) => { for (let k = 0; k < 3; k++) { const a = R(0, 6.28), px = x + Math.cos(a) * rr * 0.95, py = y + Math.sin(a) * rr * 0.95; s2 += `<ellipse cx="${r(px)}" cy="${r(py)}" rx=".7" ry=".38" transform="rotate(${r(a * 57.3)} ${r(px)} ${r(py)})" fill="${rs() < 0.5 ? l : d}"/>`; } });
      return s2; }
    function trunk(tx, yb, h, w, lean) { const c = bw ? '#fff' : tint('#5e4430'), st = bw ? ` stroke="${ink}" stroke-width=".45"` : ''; return `<path d="M${r(tx - w)} ${r(yb)}Q${r(tx - w * 0.5 + lean * 0.5)} ${r(yb - h * 0.5)} ${r(tx - w * 0.3 + lean)} ${r(yb - h)}L${r(tx + w * 0.3 + lean)} ${r(yb - h)}Q${r(tx + w * 0.5 + lean * 0.5)} ${r(yb - h * 0.5)} ${r(tx + w)} ${r(yb)}Z" fill="${c}"${st}/>`; }
    const branch = (x1, y1, x2, y2, w) => `<path d="M${r(x1)} ${r(y1)}Q${r((x1 + x2) / 2 + R(-1, 1))} ${r((y1 + y2) / 2 + 1)} ${r(x2)} ${r(y2)}" fill="none" stroke="${bw ? ink : tint('#5e4430')}" stroke-width="${r(w)}" stroke-linecap="round"/>`;
    function tree(tx, kind, gc) { let s2 = '';
      if (kind === 'round') { const th = sh * R(1.4, 2.5), cy = yB - th * 0.66, rx = th * R(0.26, 0.34), ry = th * 0.3, tw = th * 0.035, lean = R(-1, 1);
        s2 += trunk(tx, yB, th * 0.55, tw, lean); for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.55 + R(-0.15, 0.15); s2 += branch(tx + lean * 0.6, yB - th * (0.32 + k * 0.06), tx + Math.cos(a) * rx * 0.8, cy + Math.sin(a) * ry * 0.5 + ry * 0.2, tw * 0.55); }
        const n = 7 + Math.round(det * 4), bl = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + R(-0.2, 0.2), q = k % 3 ? R(0.55, 0.85) : R(0.1, 0.35); bl.push([tx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q - ry * 0.05, th * R(0.12, 0.18)]); }
        return s2 + crown(bl, gc); }
      if (kind === 'cypress') { const th = sh * R(1.7, 2.7), w = th * 0.13; s2 += trunk(tx, yB, th * 0.12, w * 0.15, 0); const bl = []; for (let k = 0; k < 9; k++) { const t = k / 8, y = yB - th * (0.1 + t * 0.85), ww = w * Math.sin(Math.PI * (0.15 + t * 0.8)) * 0.9 + 0.4; bl.push([tx + R(-0.3, 0.3) * ww, y, ww]); } return s2 + crown(bl, tint('#3a5a30')); }
      if (kind === 'fir') { const th = sh * R(1.5, 2.6), fc = bw ? '#fff' : tint('#2e5a3a'), fd = bw ? '#fff' : dk(fc, 0.25); s2 += trunk(tx, yB, th * 0.2, th * 0.03, 0);
        for (let k = 0; k < 5; k++) { const t = k / 5, yb2 = yB - th * (0.1 + t * 0.78), ww = th * 0.34 * (1 - t * 0.78), hh = th * 0.3; let d = `M${r(tx)} ${r(yb2 - hh)}`; const n = 5; for (let q = 0; q <= n; q++) { const x = tx + ww - 2 * ww * q / n; d += (q ? 'Q' + r(x + ww / n) + ' ' + r(yb2 - 1.2) + ' ' : 'L') + r(x) + ' ' + r(yb2 + (q % 2 ? -0.4 : 0.6)); } d += 'Z';
          s2 += `<path d="${d}" fill="${k % 2 ? fd : fc}"${bw ? ` stroke="${ink}" stroke-width=".45"` : ''}/>`; if (snowy) s2 += `<path d="M${r(tx - ww * 0.5)} ${r(yb2 - hh * 0.45)}L${r(tx)} ${r(yb2 - hh)}L${r(tx + ww * 0.5)} ${r(yb2 - hh * 0.45)}Z" fill="#fff" opacity=".9"/>`; } return s2; }
      if (kind === 'pine') { const th = sh * R(1.5, 2.3), lean = R(-th * 0.25, th * 0.25), top = [tx + lean, yB - th * 0.8]; s2 += `<path d="M${r(tx)} ${r(yB)}Q${r(tx + lean * 0.2)} ${r(yB - th * 0.5)} ${r(top[0])} ${r(top[1])}" fill="none" stroke="${bw ? ink : tint('#5e4430')}" stroke-width="${r(th * 0.05)}" stroke-linecap="round"/>`;
        const bl = []; [[-0.32, 0.05], [0, -0.06], [0.3, 0.04]].forEach(([dx, dy]) => { s2 += branch(top[0], top[1] + 2, top[0] + dx * th, top[1] + dy * th, th * 0.025); for (let q = 0; q < 3; q++) bl.push([top[0] + dx * th + (q - 1) * th * 0.09, top[1] + dy * th - 0.6 + R(-0.5, 0.5), th * 0.09]); });
        return s2 + crown(bl, tint('#3e5e38')); }
      // bush: low leaf clusters
      const bh = sh * R(0.35, 0.6), bl = []; for (let k = 0; k < 5; k++) bl.push([tx + (k - 2) * bh * 0.32 + R(-0.5, 0.5), yB - bh * (0.35 + (k % 2) * 0.18), bh * R(0.3, 0.42)]); return crown(bl, gc); }
    const greenery = (x, w) => { let s = ''; if (!det || green < 0.05) return s; const n = Math.round(green * 2.5 * w / 40 + (rs() < green ? 1 : 0));
      for (let i = 0; i < n; i++) { const tx = x + R(0, w), kind = fl === 6 || fl === 11 ? (rs() < 0.6 ? 'cypress' : 'bush') : fl === 3 ? (rs() < 0.6 ? 'cypress' : 'pine') : fl === 8 ? 'pine' : fl === 14 || fl === 7 ? 'fir' : rs() < 0.72 ? 'round' : 'bush';
        const gc = tint(fl === 13 || tod === 2 ? pick(['#7a9a3a', '#c8a030', '#6a9a4a']) : pick(['#4a7a3a', '#5a8a42', '#3e6a34', '#6a9a4a'])); s += tree(tx, kind, gc); } return s; };
    const gap = () => sh * (0.15 + (1 - dens) * 1.4) * R(0.5, 1.3);
    if (type <= 4) { let x = R(-sh * 0.5, sh * 0.3); const rowRoof = type === 4 ? pick(FL.rk) : null, rowC = type === 4 && rs() > vary ? pick(FL.w) : null;
      while (x < W) { const kind = type === 1 ? 'h' : type === 2 ? 'd' : type === 3 ? (rs() < 0.5 ? 'd' : 'h') : 't', st = kind === 't' ? (FL.tall ? 3 : 2 + (rs() < 0.4 ? 1 : 0)) : 1 + (rs() < 0.35 + ht * 0.4 ? 1 : 0) + (FL.tall && rs() < 0.5 ? 1 : 0);
        const w = kind === 'd' ? sh * R(2.6, 3.4) : kind === 't' ? sh * R(1.1, 1.6) * (FL.tall ? 0.9 : 1) : sh * R(1.5, 2.4) * (FL.tall ? 0.6 : 1);
        if (kind !== 't') out += greenery(x - gap(), gap());
        out += house(x, w, st, FL, { dup: kind === 'd', rk: rowRoof && rs() > vary * 0.6 ? rowRoof : null, wc: rowC });
        x += w + (kind === 't' ? (rs() < 0.15 ? gap() : 0) : gap()); }
      }
    else if (type === 5) { const blocks = Math.max(1, Math.round(W / (sh * (6 + (1 - dens) * 3)))); let x = R(0, sh * 0.6);
      for (let b = 0; b < blocks && x < W; b++) { const w = Math.min(W - x + sh, sh * R(4.5, 7)), st = 3 + Math.round(ht * 2 + R(0, 1.4)), wc = pick(FL.w), wt = yB - st * sh * 0.85, sh2 = sh * 0.85;
        let s = `<rect x="${r(x)}" y="${r(wt)}" width="${r(w)}" height="${r(yB - wt)}" fill="${tint(wc)}"${EDGE(tint(wc))}/>` + SHADE(x, wt, w, yB - wt); if (!bw) s += `<rect x="${r(x)}" y="${r(yB - sh2)}" width="${r(w)}" height="${r(sh2)}" fill="${dk(tint(wc), 0.1)}"/>`;
        const n = Math.max(3, Math.round(w / (sh2 * 0.75))); for (let k = 0; k < st; k++) { const fy = yB - (k + 1) * sh2; for (let i = 0; i < n; i++) { const cx = x + w * (i + 0.5) / n, ww = Math.min(w / n * 0.5, sh2 * 0.4); if (k === 0 && Math.abs(i - (n - 1) / 2) < 0.6) continue;
            s += win(cx - ww / 2, fy + sh2 * 0.22, ww, sh2 * (FL.win === 'tall' ? 0.62 : 0.5), FL.win === 'small' ? 'grid' : FL.win, FL, { balc: fl === 2 ? k === 1 || k === st - 1 : (fl === 12 || fl === 1) ? false : rs() < 0.3, sh: k > 0 ? pick(FL.sh) : null, box: fl === 3 && rs() < 0.3 }); }
          if ((fl === 12 || fl === 1) && k > 0) s += `<rect x="${r(x - 0.6)}" y="${r(fy + sh2 - 0.9)}" width="${r(w + 1.2)}" height="1" fill="${tint('#d8d8d4')}"${ST(0.3)}/>`; }
        s += door(x + w / 2 - sh2 * 0.3, yB - sh2 * 0.75, sh2 * 0.6, sh2 * 0.75, pick(FL.dr), FL, fl === 3 || fl === 11 || fl === 2);
        const rk = fl === 2 ? 'mansard' : fl === 3 || fl === 11 ? 'tile' : fl === 4 ? 'flat' : FL.rk.includes('flat') ? 'flat' : 'hip'; s += roof(rk, x, w, wt, pick(FL.rf), Object.assign({}, FL, { p: rk === 'mansard' ? 0.12 : 0.1 })).s;
        out += s + greenery(x + w, sh); x += w + sh * R(0.4, 1.2) * (1 - dens * 0.7); } }
    else if (type === 6 || type === 8) { const hill = type === 8, hy = (x) => (hill ? H * 0.32 * Math.sin(Math.PI * Math.max(0, Math.min(1, x / W))) * (0.8 + 0.2 * Math.sin(x / W * 9)) : 0);
      const lmX = W * R(0.35, 0.6); let x = R(-sh, 0), placed = false; const items = [];
      while (x < W) { if (!placed && x > lmX) { const lm = landmark(0, FL); items.push({ x, s: lm.s, w: lm.w }); x += lm.w + sh * 0.2; placed = true; continue; }
        const w = sh * R(1.3, 2.2) * (FL.tall ? 0.7 : 1), st = 1 + (rs() < 0.5 + ht * 0.3 ? 1 : 0) + (rs() < ht * 0.4 ? 1 : 0); items.push({ x, s: house(0, w, st, FL), w }); x += w + sh * R(0, 0.5) * (1.4 - dens); }
      if (hill) { let d = `M0 ${r(yB)}`; for (let i = 0; i <= 40; i++) { const xx = W * i / 40; d += `L${r(xx)} ${r(yB - hy(xx) + 2)}`; } d += `L${r(W)} ${r(H)}L0 ${r(H)}Z`; back += `<path d="${d}" fill="${bw ? '#fff' : tint(fl === 6 ? '#c8b890' : '#7a9a4a')}"${ST()}/>`; }
      // back row (smaller, hazier) then the front row
      if (!hill) { let bx = R(-sh, 0); while (bx < W) { const w = sh * R(1.2, 2), h = sh * R(1.4, 2.6); back += `<path d="M${r(bx)} ${r(yB)}V${r(yB - h)}${pick(['h' + r(w), 'l' + r(w / 2) + ' ' + r(-w * FL.p) + 'l' + r(w / 2) + ' ' + r(w * FL.p)])}V${r(yB)}Z" fill="${bw ? '#fff' : tint(mix(FL.w[0], '#b8c4d0', 0.6))}"${ST(0.4)}/>`; bx += w + R(0, sh * 0.4); } }
      items.forEach((it) => { const yo = hy(it.x + it.w / 2); out += yo ? `<g transform="translate(${r(it.x)} ${r(-yo)})">${it.s}</g>` : `<g transform="translate(${r(it.x)} 0)">${it.s}</g>`; if (!hill) out += greenery(it.x + it.w, sh * 0.3); });
      if (hill && det) for (let i = 0; i < W / 30 * green; i++) { const x = R(0, W), y = yB - hy(x) + R(4, 12); front += `<g transform="translate(0 ${r(y - yB)})">${tree(x, 'cypress', '')}</g>`; } }
    else { // city skyline: a far hazy layer, a middle layer, then the front towers with flavour buildings at their feet
      for (let layer = 0; layer < 3; layer++) { let x = R(-10, 0); const far = layer === 0, hk = [0.75, 0.62, 0.48][layer] * (0.6 + ht * 0.6);
        while (x < W) { const w = sh * R(0.9, 2) * (far ? 0.9 : 1), h = H * R(0.25, 1) * hk, c = far ? mix(pick(SKY), '#c8d4e0', 0.5) : layer === 1 ? mix(pick(SKY), '#a8b4c0', 0.2) : pick(fl === 12 || fl === 1 ? SKY : [mix(pick(SKY), FL.w[0], 0.35)]);
          const s = tower(x, w, h, c, far); if (layer === 2) out += s; else back += s; x += w + (rs() < 0.35 ? R(0, sh * (1 - dens)) : 0); } }
      if (fl !== 12 && fl !== 1) { let x = R(-sh, 0); while (x < W) { const w = sh * R(1.3, 2); front += house(x, w, 1 + (rs() < 0.5 ? 1 : 0), FL); x += w + sh * R(0, 0.3); } } }
    if (snowy && !bw) front += `<rect x="0" y="${r(yB - 0.6)}" width="${r(W)}" height="${r(H - yB + 0.6)}" fill="#fff"/>`;
    else front += `<rect x="0" y="${r(yB)}" width="${r(W)}" height="${r(H - yB)}" fill="${bw ? '#fff' : tint(type === 8 ? '#6a8a40' : '#9a9690')}"${ST(0.4)}/>`;
    if (night && !bw && det && type <= 6) for (let x = R(10, 40); x < W; x += R(40, 80)) front += `<path d="M${r(x)} ${r(yB)}v-9" stroke="#2a2a2e" stroke-width=".5"/><circle cx="${r(x)}" cy="${r(yB - 9.5)}" r="1" fill="#ffe8a0"/><circle cx="${r(x)}" cy="${r(yB - 9.5)}" r="3.5" fill="#ffe8a0" opacity=".2"/>`;
    const tx = Math.round(o.tex == null ? 30 : o.tex), T2 = window.ABD_rows && !bw && tx ? window.ABD_rows.texture(uid + 'tx', tx, seed, { warp: 1 + Math.max(-100, Math.min(100, +o.warp || 0)) / 100 }) : '', all = back + out + front;
    return `<defs>${T2}</defs>${T2 ? `<g filter="url(#${uid}tx)">${all}</g>` : all}`; }

  window.ABD_town = { render, TYPES, FLAVS, TODS };
  if (!window.ABD_geo || !ABD_geo.addShape) return;
  const list = (A) => A.slice(1).map((n, i) => (i + 1) + ' ' + n).join(', ');
  ABD_geo.addShape('town', { l: 'Homes and towns', grp: 'Scenes & rows', tip: 'Buildings as a line or segment: single homes, duplexes, townhouses, apartments, town and city skylines, hill villages, in 14 regional flavours',
    mainPart: 'town', noLight: () => true, pal: { town: '#e8e2d4' },
    s: [['btype', 'Type', 1, 1, 8, list(TYPES), 1], ['flav', 'Flavour', 1, 1, 14, list(FLAVS), 1], ['tod', 'Time of day', 0, 0, 6, '0 = day; ' + list(TODS), 1], ['det', 'Details', 0, 60, 100, 'Siding, bricks, roof tiles, flower boxes, chimney smoke, street lamps'],
      ['bdens', 'Density', 0, 50, 100, 'Spread out … packed close'], ['tall', 'Height', 0, 50, 100, 'Low … tall (storeys, towers)'], ['green', 'Trees', 0, 50, 100, 'Trees and bushes between buildings'], ['vary', 'Variety', 0, 50, 100, 'Townhouses: all alike … all different'], ['tex', 'Texture', 0, 30, 100, 'Surface: 0 flat colour; more = a bump map']],
    base(o, x) { return { sd: Math.floor(x.rs() * 1e6) }; },
    parts: [{ id: 'town', l: 'Buildings', tip: 'The buildings', draw: (x) => `<g transform="translate(0 45)">${render(x.o, x.geo.sd, 200, 110, x.uid + 'tw', x.mode === 'bw')}</g>` }] });
})();

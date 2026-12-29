/* ABDGCraft · one standard for every preview square.
   Upper left = WHAT it is (marks, abd-marks.js). Lower right = WHAT YOU CAN DO (icons). Right click = the same actions as a tree menu,
   with branches (Edit ▸ brush parts / try a brush / full edit…, Save ▸ SVG / PNG / JPG…).
   ABDG_tile.acts(list)            → html of the lower-right icons (data-act on each)
   ABDG_tile.menu(x, y, tree)      → right-click tree: [{ icon, label, tip, run() } | { icon, label, kids: [...] } | '-']
   ABDG_tile.bind(root, resolve)   → icon clicks + right clicks inside root; resolve(tileEl) → { tree, run(act) } or null
   ABDG_tile.view(item) / save(item, 'svg'|'png'|'jpg')  item = { svg (inner), vb [x y w h], label } */
'use strict';
(function () {
  const ICON = { view: '👁', edit: '✎', save: '💾', keep: '＋', test: '🧪', send: '⇪', star: '☆', copy: '⧉', full: '⛶', parts: '🎛', brush: '🖌', png: '🖼', jpg: '📷', svg: '◇', del: '✕' };
  const TIP = { view: 'View: large and scalable', edit: 'Edit: change it, or try a brush on it', save: 'Save: SVG (vector), PNG or JPG', keep: 'Keep: add to My brushes', test: 'Test: every shape, sizes and sheets on the test page', send: 'Send to ClipArtCraft', star: 'Star it', del: 'Take it off the list' };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.acts{position:absolute;right:3px;bottom:18px;display:flex;gap:2px;opacity:.55;z-index:2}
.tile:hover .acts,.tile.on .acts,[data-tile]:hover .acts{opacity:1}
.acts button,.acts .b{font-size:11px;line-height:16px;padding:0 3px;min-width:18px;border:1px solid #d9cfbd;border-radius:4px;background:#fff;cursor:pointer;color:#2a1d14}
.acts button:hover,.acts .b:hover{background:#ffe9b8}
.abdg-menu{position:fixed;z-index:9999;min-width:190px;background:#fff;border:1px solid #c9bda8;border-radius:8px;box-shadow:0 6px 22px #0003;padding:4px;font:13px system-ui,sans-serif;color:#2a1d14}
.abdg-menu div.it{display:flex;gap:8px;align-items:center;padding:5px 10px 5px 8px;border-radius:5px;cursor:pointer;white-space:nowrap;position:relative}
.abdg-menu div.it:hover{background:#ffe9b8}.abdg-menu div.it i{font-style:normal;width:18px;text-align:center}
.abdg-menu div.it b{margin-left:auto;font-weight:normal;color:#8a7d6a;padding-left:14px}
.abdg-menu hr{border:0;border-top:1px solid #eee4d3;margin:3px 4px}
.abdg-menu .hd{padding:3px 10px 5px;color:#8a7d6a;font-size:11px;border-bottom:1px solid #eee4d3;margin-bottom:3px;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#abdg-viewer{position:fixed;inset:0;z-index:9998;background:#000d;display:none;flex-direction:column}
#abdg-viewer.on{display:flex}#abdg-viewer .stage{flex:1;overflow:hidden;position:relative;cursor:grab}#abdg-viewer .stage.drag{cursor:grabbing}
#abdg-viewer .pane{position:absolute;left:0;top:0;transform-origin:0 0;box-shadow:0 0 0 1px #fff3}#abdg-viewer .pane svg,#abdg-viewer .pane img{display:block;width:100%;height:100%}
#abdg-viewer .pane.chk{background:repeating-conic-gradient(#d9dde3 0 25%,#fff 0 50%) 0 0/16px 16px}#abdg-viewer .pane.wht{background:#fff}#abdg-viewer .pane.blk{background:#000}
#abdg-viewer .bar{color:#fff;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font:13px system-ui,sans-serif;padding:6px 10px;background:#111c}
#abdg-viewer .bar button{font:12px system-ui,sans-serif;padding:3px 8px;border:1px solid #fff5;background:#fff1;color:#fff;border-radius:4px;cursor:pointer}
#abdg-viewer .bar button:hover{background:#fff3}#abdg-viewer .bar button.on{background:#ff8a00;border-color:#ff8a00;color:#200}#abdg-viewer .bar .sep{width:1px;height:18px;background:#fff4;margin:0 2px}
#abdg-viewer .bar b{max-width:32vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#abdg-viewer .bar .zv{min-width:52px;text-align:center}`;
  function css() { if (!document.getElementById('abdg-tile-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'abdg-tile-css', textContent: CSS })); }
  // tag 'span': for squares that are buttons themselves (a button cannot hold a button)
  const acts = (list, data = '', tag = 'button') => { css(); return `<span class="acts">${list.map((a) => `<${tag} ${tag === 'button' ? 'type="button"' : 'role="button" tabindex="0" class="b"'} data-act="${a}" ${data} title="${esc(TIP[a] || a)}">${ICON[a] || '•'}</${tag}>`).join('')}</span>`; };

  // —— right-click tree
  let open = [];
  function closeMenus(from = 0) { open.splice(from).forEach((m) => m.remove()); }
  function menu(x, y, tree, title, level = 0) { css(); closeMenus(level);
    const m = document.createElement('div'); m.className = 'abdg-menu'; m.setAttribute('role', 'menu');
    if (title && !level) m.innerHTML = `<div class="hd" title="${esc(title)}">${esc(title)}</div>`;
    tree.forEach((t) => { if (t === '-') { m.append(document.createElement('hr')); return; }
      const it = document.createElement('div'); it.className = 'it'; it.setAttribute('role', 'menuitem'); it.title = t.tip || '';
      it.innerHTML = `<i>${t.icon || ''}</i><span>${esc(t.label)}</span>${t.kids ? '<b>▸</b>' : ''}`;
      if (t.kids) { const sub = () => { const r = it.getBoundingClientRect(); menu(r.right - 4, r.top - 4, t.kids, '', level + 1); };
        it.onmouseenter = sub; it.onclick = (e) => { e.stopPropagation(); sub(); }; }
      else { it.onmouseenter = () => closeMenus(level + 1); it.onclick = (e) => { e.stopPropagation(); closeMenus(); t.run && t.run(); }; }
      m.append(it); });
    document.body.append(m); open[level] = m;
    const r = m.getBoundingClientRect(); m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px'; m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    return m; }
  addEventListener('mousedown', (e) => { if (open.length && !e.target.closest('.abdg-menu')) closeMenus(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenus(); const v = document.getElementById('abdg-viewer'); if (v) v.classList.remove('on'); } });
  addEventListener('scroll', () => closeMenus(), true);

  // —— view and save
  const doc = (it, W = 2400) => { const H = Math.round(W * it.vb[3] / it.vb[2]); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${it.vb.join(' ')}" width="${W}" height="${H}">${it.svg || (it.img ? `<image href="${it.img}" x="${it.vb[0]}" y="${it.vb[1]}" width="${it.vb[2]}" height="${it.vb[3]}" preserveAspectRatio="none"/>` : '')}</svg>`; };
  const fname = (it, ext) => (it.label || 'art').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.' + ext;
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function save(it, kind = 'svg') { const text = doc(it);
    if (kind === 'svg') return download(new Blob([text], { type: 'image/svg+xml' }), fname(it, 'svg'));
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d');
      if (kind === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(img, 0, 0);
      c.toBlob((b) => download(b, fname(it, kind)), kind === 'jpg' ? 'image/jpeg' : 'image/png', 0.92); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text); }
  // Big view: zoom (wheel, + −, Fit, 1:1, up to 3200 %), drag to move, tiles 1×–4× for seamless art, what is behind (checks, white, black),
  // and when the item has one, its Original beside what was Made from it (it.orig = { svg, vb } or { img }, it.origLabel).
  function view(it) { css(); let v = document.getElementById('abdg-viewer');
    if (!v) { v = document.createElement('div'); v.id = 'abdg-viewer'; document.body.append(v); }
    const st = v._st = { it, z: 1, x: 0, y: 0, tiles: it.tile ? 2 : 1, bg: it.bg || 'chk', show: 'made' };
    const art = () => { const o = st.show === 'orig' && it.orig ? it.orig : it; return { vb: o.vb || it.vb, svg: o.svg, img: o.img }; };
    v.innerHTML = `<div class="bar"><b title="${esc(it.label)}">${esc(it.label)}</b>
      ${it.orig ? `<span class="sep"></span><button data-show="orig" title="${esc(it.origLabel || 'The original this was made from')}">👁 Original</button><button data-show="made" class="on" title="What was made (the master)">✎ Made</button>` : ''}
      <span class="sep"></span><button data-z="-" title="Zoom out (mouse wheel down)">−</button><span class="zv" title="Zoom">100%</span><button data-z="+" title="Zoom in (mouse wheel up)">＋</button>
      <button data-z="fit" title="Fit the window">Fit</button><button data-z="1" title="Actual size: one unit = one screen pixel">1:1</button><button data-z="4" title="Zoom to 400 % (close look at fine detail)">400%</button>
      <span class="sep"></span>${[1, 2, 3, 4].map((n) => `<button data-tiles="${n}" title="${n === 1 ? 'One copy' : n + ' × ' + n + ' copies side by side: see whether it repeats with no seams'}">${n === 1 ? '▢' : n + '×' + n}</button>`).join('')}
      <span class="sep"></span><button data-bg="chk" title="Behind: checks (see-through shows)">▦</button><button data-bg="wht" title="Behind: white">□</button><button data-bg="blk" title="Behind: black">■</button>
      <span class="sep"></span><button data-save="svg" title="Save as SVG (vector, 2400 px wide)">◇ SVG</button><button data-save="png" title="Save as PNG (2400 px, see-through)">🖼 PNG</button><button data-save="jpg" title="Save as JPG (2400 px, white)">📷 JPG</button>
      <button data-close="1" title="Close the large view (Esc)">✕ Close</button></div><div class="stage"><div class="pane"></div></div>`;
    const stage = v.querySelector('.stage'), pane = v.querySelector('.pane');
    const draw = () => { const a = art(), vb = a.vb, n = st.tiles, one = a.img ? `<image href="${a.img}" x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" preserveAspectRatio="none"/>` : a.svg, id = 'abdgv' + Math.random().toString(36).slice(2, 7);
      const inner = n === 1 ? one : `<defs><g id="${id}">${one}</g></defs>` + Array.from({ length: n * n }, (_, k) => `<use href="#${id}" x="${(k % n) * vb[2]}" y="${Math.floor(k / n) * vb[3]}"/>`).join('');
      pane.innerHTML = `<svg viewBox="${vb[0]} ${vb[1]} ${vb[2] * n} ${vb[3] * n}" preserveAspectRatio="none">${inner}</svg>`; pane.style.width = vb[2] * n + 'px'; pane.style.height = vb[3] * n + 'px';
      pane.className = 'pane ' + st.bg; v.querySelectorAll('[data-tiles]').forEach((b) => b.classList.toggle('on', +b.dataset.tiles === n)); v.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('on', b.dataset.bg === st.bg));
      v.querySelectorAll('[data-show]').forEach((b) => b.classList.toggle('on', b.dataset.show === st.show)); };
    const place = () => { pane.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.z})`; v.querySelector('.zv').textContent = Math.round(st.z * 100) + '%'; };
    const zoomAt = (z, cx, cy) => { z = Math.max(0.02, Math.min(32, z)); if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; } st.x = cx - (cx - st.x) * z / st.z; st.y = cy - (cy - st.y) * z / st.z; st.z = z; place(); };
    const fit = () => { const a = art(), w = a.vb[2] * st.tiles, h = a.vb[3] * st.tiles, W = stage.clientWidth, H = stage.clientHeight; st.z = Math.min((W - 40) / w, (H - 40) / h); st.x = (W - w * st.z) / 2; st.y = (H - h * st.z) / 2; place(); };
    v.onclick = (e) => { const t = e.target.closest('button'); if (!t) { if (e.target === v) v.classList.remove('on'); return; }
      if (t.dataset.close) v.classList.remove('on'); if (t.dataset.save) save(st.show === 'orig' && it.orig && it.orig.svg ? Object.assign({}, it, it.orig, { label: (it.label || 'art') + ' original' }) : it, t.dataset.save);
      if (t.dataset.z === '+') zoomAt(st.z * 1.5); else if (t.dataset.z === '-') zoomAt(st.z / 1.5); else if (t.dataset.z === 'fit') fit(); else if (t.dataset.z) { const z = +t.dataset.z; zoomAt(z); }
      if (t.dataset.tiles) { st.tiles = +t.dataset.tiles; draw(); fit(); } if (t.dataset.bg) { st.bg = t.dataset.bg; draw(); } if (t.dataset.show) { st.show = t.dataset.show; draw(); fit(); } };
    stage.onwheel = (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(st.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - r.left, e.clientY - r.top); };
    stage.onpointerdown = (e) => { const sx = e.clientX - st.x, sy = e.clientY - st.y; stage.classList.add('drag'); stage.setPointerCapture(e.pointerId);
      stage.onpointermove = (m) => { st.x = m.clientX - sx; st.y = m.clientY - sy; place(); }; stage.onpointerup = () => { stage.classList.remove('drag'); stage.onpointermove = null; }; };
    stage.ondblclick = (e) => { const r = stage.getBoundingClientRect(); zoomAt(st.z * 2, e.clientX - r.left, e.clientY - r.top); };
    v.classList.add('on'); draw(); fit(); }
  // the Save branch every tree shares
  const saveKids = (it) => [{ icon: ICON.svg, label: 'SVG (vector)', tip: 'The master: scales to any size', run: () => save(it(), 'svg') }, { icon: ICON.png, label: 'PNG (see-through)', run: () => save(it(), 'png') }, { icon: ICON.jpg, label: 'JPG (white)', run: () => save(it(), 'jpg') }];

  function bind(root, resolve) {
    root.addEventListener('click', (e) => { const b = e.target.closest('.acts [data-act]'); if (!b || !root.contains(b)) return; e.stopPropagation(); e.preventDefault();
      const r = resolve(b.closest('[data-tile],.tile')); if (!r) return;
      if (b.dataset.act === 'edit' || b.dataset.act === 'save') { const node = r.tree.find((t) => t.act === b.dataset.act); if (node && node.kids) { const q = b.getBoundingClientRect(); menu(q.left, q.bottom + 2, node.kids, node.label); return; } }
      r.run(b.dataset.act); }, true);
    root.addEventListener('contextmenu', (e) => { const t = e.target.closest('[data-tile],.tile'); if (!t || !root.contains(t)) return; const r = resolve(t); if (!r) return;
      e.preventDefault(); menu(e.clientX, e.clientY, r.tree, r.title); }); }

  window.ABDG_tile = { ICON, TIP, acts, menu, closeMenus, bind, view, save, saveKids, css };
})();

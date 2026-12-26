/* GeoCraft Illustrator-Grade Clipboard & Free Transform / Skew / Distort Studio (js/geom-transform.js)
 * Works on ALL shapes, stencils, waves, arcs & multi-selections:
 *   - Copy (Ctrl+C), Cut (Ctrl+X), Paste (Ctrl+V), Paste in Place (Ctrl+Shift+V), Duplicate (Ctrl+D)
 *   - Rotate (exact ° + quick angles + Flip H / Flip V)
 *   - Scale (Uniform or Independent X% / Y% + quick presets)
 *   - Skew / Shear (Horizontal Skew X° & Vertical Skew Y°)
 *   - Distort & Warp (Perspective Taper Top/Bottom/Left/Right, Arch Bend, Bulge/Pinch, Twirl, Wave Warp)
 *   - Every transform supports "Apply" or "+ Copy & Apply" (Undo-safe via W.api.push) */
(function () {
  'use strict';

  const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const getW = () => window.ABD_vector && window.ABD_vector.state;
  const toast = (m) => { if (window.GeoCraft && window.GeoCraft.toast) window.GeoCraft.toast(m); };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let clipboard = [];
  let pasteCount = 0;
  let dlg = null;

  function getSelected(W) {
    if (!W || !W.sel || !W.sel.size) return [];
    return [...W.sel].filter((it) => !it.lock);
  }

  function selBounds(W, list) {
    if (!W || !list || !list.length) return null;
    const b = W.api.bbOf(list);
    return b || null;
  }

  // ---- 1. Clipboard: Copy, Cut, Paste, Paste in Place, Duplicate ----
  function copySelected() {
    const W = getW();
    const sel = (W && W.sel && W.sel.size) ? [...W.sel] : [];
    if (!sel.length) return toast('Select one or more shapes or stencils to copy.');
    clipboard = sel.map((it) => clone(it));
    pasteCount = 0;
    toast(`Copied ${clipboard.length} object(s) to GeoCraft clipboard.`);
    return clipboard.length;
  }

  function cutSelected() {
    const W = getW();
    const sel = getSelected(W);
    if (!sel.length) return toast('Select unlocked object(s) to cut.');
    clipboard = sel.map((it) => clone(it));
    pasteCount = 0;
    W.api.push();
    sel.forEach((it) => { const i = W.doc.items.indexOf(it); if (i >= 0) W.doc.items.splice(i, 1); });
    W.api.pick([]);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Cut ${clipboard.length} object(s).`);
    return clipboard.length;
  }

  function pasteClipboard(inPlace) {
    const W = getW();
    if (!W) return 0;
    if (!clipboard.length) return toast('Clipboard is empty — Copy an object first (Ctrl+C).');
    pasteCount++;
    const off = inPlace ? 0 : 24 * pasteCount;
    W.api.push();
    const added = clipboard.map((orig) => {
      const c = clone(orig);
      delete c.isMaster;
      if (off) W.api.xform(c, W.api.tr(off, off));
      W.doc.items.push(c);
      return c;
    });
    W.api.pick(added);
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(inPlace ? `Pasted ${added.length} object(s) in place.` : `Pasted ${added.length} object(s).`);
    return added.length;
  }

  function duplicateSelected() {
    if (!copySelected()) return 0;
    return pasteClipboard(false);
  }

  // ---- 2. Affine Matrix & Non-Linear Bézier Distort Helpers ----
  function applyToTargets(makeCopy, fn, label) {
    const W = getW();
    const sel = getSelected(W);
    if (!sel.length) return toast('Select one or more shapes/stencils first.');
    const b = selBounds(W, sel);
    if (!b) return;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    W.api.push();
    const targets = makeCopy ? sel.map((orig) => {
      const c = clone(orig);
      delete c.isMaster;
      W.doc.items.push(c);
      return c;
    }) : sel;
    fn(W, targets, b, cx, cy);
    W.api.pick(targets);
    W.api.draw();
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`${makeCopy ? 'Copied & ' : ''}${label} (${targets.length} object${targets.length > 1 ? 's' : ''}).`);
  }

  function applyRotate(deg, makeCopy) {
    const rad = (Number(deg) || 0) * Math.PI / 180;
    applyToTargets(makeCopy, (W, targets, b, cx, cy) => {
      targets.forEach((it) => W.api.xform(it, W.api.rot(rad, cx, cy)));
    }, `Rotated ${r2(deg)}°`);
  }

  function applyScale(sxPct, syPct, makeCopy) {
    const sx = Math.max(0.05, (Number(sxPct) || 100) / 100);
    const sy = Math.max(0.05, (Number(syPct) || 100) / 100);
    applyToTargets(makeCopy, (W, targets, b, cx, cy) => {
      targets.forEach((it) => W.api.xform(it, W.api.sc(sx, sy, cx, cy)));
    }, `Scaled ${r2(sx * 100)}% × ${r2(sy * 100)}%`);
  }

  function applyFlip(axis, makeCopy) {
    applyToTargets(makeCopy, (W, targets, b, cx, cy) => {
      const m = axis === 'h' ? W.api.sc(-1, 1, cx, cy) : W.api.sc(1, -1, cx, cy);
      targets.forEach((it) => W.api.xform(it, m));
    }, axis === 'h' ? 'Flipped Horizontal' : 'Flipped Vertical');
  }

  function applySkew(skewXDeg, skewYDeg, makeCopy) {
    const tx = Math.tan(((Number(skewXDeg) || 0) * Math.PI) / 180);
    const ty = Math.tan(((Number(skewYDeg) || 0) * Math.PI) / 180);
    applyToTargets(makeCopy, (W, targets, b, cx, cy) => {
      // Translate to origin -> shear [1, ty, tx, 1, 0, 0] -> translate back
      const m = [1, ty, tx, 1, cx - cx - tx * cy, cy - ty * cx - cy];
      targets.forEach((it) => W.api.xform(it, m));
    }, `Skewed X:${r2(skewXDeg)}° Y:${r2(skewYDeg)}°`);
  }

  function warpPathNodes(it, warpPt) {
    if (it.t === 'path' && Array.isArray(it.sub)) {
      it.sub.forEach((sp) => {
        if (!Array.isArray(sp.s)) return;
        sp.s.forEach((n) => {
          const [nx, ny] = warpPt(n.x, n.y);
          const [ix, iy] = warpPt(n.ix, n.iy);
          const [ox, oy] = warpPt(n.ox, n.oy);
          n.x = nx; n.y = ny; n.ix = ix; n.iy = iy; n.ox = ox; n.oy = oy;
        });
      });
    } else if (it.t === 'g' && Array.isArray(it.kids)) {
      it.kids.forEach((k) => warpPathNodes(k, warpPt));
    }
  }

  function applyDistort(kind, strengthPct, makeCopy) {
    const amt = (Number(strengthPct) || 30) / 100;
    applyToTargets(makeCopy, (W, targets, b, cx, cy) => {
      const hw = Math.max(1, b.w / 2), hh = Math.max(1, b.h / 2);
      const maxR = Math.hypot(hw, hh) || 1;
      const warpPt = (x, y) => {
        const nx = (x - cx) / hw; // -1..1
        const ny = (y - cy) / hh; // -1..1
        if (kind === 'persp-top') {
          const factor = 1 - amt * 0.55 * (1 - ny) * 0.5;
          return [cx + (x - cx) * factor, y];
        }
        if (kind === 'persp-bot') {
          const factor = 1 - amt * 0.55 * (1 + ny) * 0.5;
          return [cx + (x - cx) * factor, y];
        }
        if (kind === 'persp-left') {
          const factor = 1 - amt * 0.55 * (1 - nx) * 0.5;
          return [x, cy + (y - cy) * factor];
        }
        if (kind === 'persp-right') {
          const factor = 1 - amt * 0.55 * (1 + nx) * 0.5;
          return [x, cy + (y - cy) * factor];
        }
        if (kind === 'arch') {
          const lift = (1 - nx * nx) * hh * amt * 0.65;
          return [x, y - lift];
        }
        if (kind === 'bulge') {
          const r = Math.hypot(x - cx, y - cy) / maxR;
          const f = 1 + amt * 0.45 * (1 - r * r);
          return [cx + (x - cx) * f, cy + (y - cy) * f];
        }
        if (kind === 'pinch') {
          const r = Math.hypot(x - cx, y - cy) / maxR;
          const f = 1 - amt * 0.42 * (1 - r * r);
          return [cx + (x - cx) * f, cy + (y - cy) * f];
        }
        if (kind === 'twirl') {
          const r = Math.hypot(x - cx, y - cy);
          const ang = (1 - Math.min(1, r / maxR)) * amt * Math.PI * 0.85;
          const cs = Math.cos(ang), sn = Math.sin(ang);
          const dx = x - cx, dy = y - cy;
          return [cx + dx * cs - dy * sn, cy + dx * sn + dy * cs];
        }
        if (kind === 'wave') {
          const dy = Math.sin(nx * Math.PI * 2) * hh * amt * 0.35;
          return [x, y + dy];
        }
        return [x, y];
      };
      targets.forEach((it) => warpPathNodes(it, warpPt));
    }, `Distort (${kind}, ${Math.round(amt * 100)}%)`);
  }

  // ---- 3. Global Illustrator Keyboard Shortcuts (Ctrl+C / X / V / Shift+V / D) ----
  window.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'c') { e.preventDefault(); copySelected(); }
    else if (k === 'x') { e.preventDefault(); cutSelected(); }
    else if (k === 'v') { e.preventDefault(); pasteClipboard(e.shiftKey); }
    else if (k === 'd') { e.preventDefault(); duplicateSelected(); }
  });

  // ---- 4. Floating Transform, Skew & Distort Dialog (#gc-xform-dlg) ----
  const ui = { rot: 15, sx: 110, sy: 110, lockAspect: true, skewX: 15, skewY: 0, distortKind: 'persp-top', distortAmt: 35, makeCopy: false, minimized: false, dock: 'float' };

  function openTransformDialog() {
    if (!dlg) {
      dlg = document.createElement('aside');
      dlg.id = 'gc-xform-dlg';
      dlg.style.cssText = 'position:fixed;top:204px;left:50%;transform:translateX(-50%);width:420px;max-width:94vw;max-height:calc(100vh - 240px);min-height:42px;overflow:auto;resize:vertical;z-index:820;background:#2f3743;color:#eef2f7;border:1.5px solid #38bdf8;border-radius:10px;box-shadow:0 18px 46px rgba(0,0,0,0.52);padding:11px;display:grid;gap:9px;font:12px/1.35 system-ui,sans-serif;';
      document.body.appendChild(dlg);
    }
    dlg.style.display = 'grid';
    renderDialog();
  }

  function dockTransform(mode) {
    ui.dock = mode;
    if (!dlg) return;
    dlg.style.transform = 'none';
    if (mode === 'left') { dlg.style.left = '48px'; dlg.style.right = 'auto'; dlg.style.top = '204px'; }
    else if (mode === 'right') { dlg.style.right = '8px'; dlg.style.left = 'auto'; dlg.style.top = '204px'; }
    renderDialog();
  }

  function renderDialog() {
    if (!dlg) return;
    const W = getW();
    const cnt = (W && W.sel) ? W.sel.size : 0;
    dlg.style.height = ui.minimized ? 'auto' : dlg.style.height;
    dlg.innerHTML = `
      <div id="gcx-drag" style="display:flex;align-items:center;justify-content:space-between;border-bottom:${ui.minimized ? '0' : '1px solid #475569'};padding-bottom:${ui.minimized ? '0' : '6px'};cursor:move">
        <strong style="color:#7dd3fc;font-size:13px">⤢ Transform, Scale, Skew &amp; Distort</strong>
        <div style="display:flex;align-items:center;gap:4px">
          <span style="font:700 10.5px ui-monospace,Consolas,monospace;color:#0f172a;background:#cbd5e1;padding:1px 6px;border-radius:4px">${cnt} sel · Clip:${clipboard.length}</span>
          <button type="button" class="gc-btn sm${ui.dock === 'left' ? ' on' : ''}" id="gcx-dock-l" title="Snap Left">◧</button>
          <button type="button" class="gc-btn sm${ui.dock === 'right' ? ' on' : ''}" id="gcx-dock-r" title="Snap Right">◨</button>
          <button type="button" class="gc-btn sm" id="gcx-min" title="${ui.minimized ? 'Expand' : 'Minimize'}">${ui.minimized ? '▢' : '—'}</button>
          <button type="button" class="gc-btn sm" id="gcx-close">✕</button>
        </div>
      </div>
      ${ui.minimized ? '' : `

      <div class="gc-sec">
        <div class="gc-sec-t">Clipboard &amp; Quick Flip</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">
          <button type="button" class="gc-btn sm" id="gcx-copy" style="justify-content:center" title="Ctrl+C">Copy</button>
          <button type="button" class="gc-btn sm" id="gcx-cut" style="justify-content:center" title="Ctrl+X">Cut</button>
          <button type="button" class="gc-btn sm pri" id="gcx-paste" style="justify-content:center" title="Ctrl+V">Paste</button>
          <button type="button" class="gc-btn sm" id="gcx-paste-ip" style="justify-content:center" title="Ctrl+Shift+V">In Place</button>
          <button type="button" class="gc-btn sm" id="gcx-dup" style="justify-content:center" title="Ctrl+D">Dup</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:2px">
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;cursor:pointer;color:#fde68a">
            <input type="checkbox" id="gcx-mkcopy"${ui.makeCopy ? ' checked' : ''}> Keep original (+ Copy &amp; Transform)
          </label>
          <div style="display:flex;gap:4px">
            <button type="button" class="gc-btn sm" id="gcx-fliph">⇄ Flip H</button>
            <button type="button" class="gc-btn sm" id="gcx-flipv">⇅ Flip V</button>
          </div>
        </div>
      </div>

      <div class="gc-sec">
        <div class="gc-sec-t">Rotate (°)</div>
        <div style="display:flex;gap:5px;align-items:center">
          <input type="number" id="gcx-rot" class="gc-num" value="${ui.rot}" step="5" style="width:64px">
          <button type="button" class="gc-btn sm pri" id="gcx-do-rot">↻ Rotate</button>
          <button type="button" class="gc-btn sm" data-qrot="-45">−45°</button>
          <button type="button" class="gc-btn sm" data-qrot="15">+15°</button>
          <button type="button" class="gc-btn sm" data-qrot="45">+45°</button>
          <button type="button" class="gc-btn sm" data-qrot="90">+90°</button>
        </div>
      </div>

      <div class="gc-sec">
        <div class="gc-sec-t">Scale (X% × Y%)</div>
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
          <label class="gc-in-lbl">X%:<input type="number" id="gcx-sx" class="gc-num" value="${ui.sx}" min="5" max="500" step="5" style="width:54px"></label>
          <label class="gc-in-lbl">Y%:<input type="number" id="gcx-sy" class="gc-num" value="${ui.sy}" min="5" max="500" step="5" style="width:54px"></label>
          <label style="font-size:10.5px;cursor:pointer"><input type="checkbox" id="gcx-lock"${ui.lockAspect ? ' checked' : ''}> 🔗</label>
          <button type="button" class="gc-btn sm pri" id="gcx-do-scale">⤢ Scale</button>
          <button type="button" class="gc-btn sm" data-qsc="50">50%</button>
          <button type="button" class="gc-btn sm" data-qsc="150">150%</button>
        </div>
      </div>

      <div class="gc-sec">
        <div class="gc-sec-t">Skew / Shear (°)</div>
        <div style="display:flex;gap:6px;align-items:center">
          <label class="gc-in-lbl">Skew X°:<input type="number" id="gcx-skx" class="gc-num" value="${ui.skewX}" min="-65" max="65" step="5" style="width:56px"></label>
          <label class="gc-in-lbl">Skew Y°:<input type="number" id="gcx-sky" class="gc-num" value="${ui.skewY}" min="-65" max="65" step="5" style="width:56px"></label>
          <button type="button" class="gc-btn sm pri" id="gcx-do-skew" style="flex:1;justify-content:center">▱ Apply Skew</button>
        </div>
      </div>

      <div class="gc-sec">
        <div class="gc-sec-t">Distort &amp; Warp (Editable Bézier Vectors)</div>
        <div style="display:grid;grid-template-columns:1.3fr 0.7fr auto;gap:6px;align-items:center">
          <select id="gcx-dkind" class="gc-sel">
            ${[
              ['persp-top', 'Perspective Taper Top'],
              ['persp-bot', 'Perspective Taper Bottom'],
              ['persp-left', 'Perspective Taper Left'],
              ['persp-right', 'Perspective Taper Right'],
              ['arch', 'Arch / Arc Bend'],
              ['bulge', 'Bulge / Fisheye'],
              ['pinch', 'Pinch Inward'],
              ['twirl', 'Twirl / Swirl'],
              ['wave', 'Sine Wave Warp'],
            ].map(([k, l]) => `<option value="${k}"${ui.distortKind === k ? ' selected' : ''}>${l}</option>`).join('')}
          </select>
          <label class="gc-in-lbl">%:<input type="number" id="gcx-damt" class="gc-num" value="${ui.distortAmt}" min="-100" max="100" step="5" style="width:52px"></label>
          <button type="button" class="gc-btn sm pri" id="gcx-do-dist">✦ Distort</button>
        </div>
      </div>
      `}
    `;

    dlg.querySelector('#gcx-close').onclick = () => { dlg.style.display = 'none'; };
    dlg.querySelector('#gcx-dock-l').onclick = () => dockTransform('left');
    dlg.querySelector('#gcx-dock-r').onclick = () => dockTransform('right');
    dlg.querySelector('#gcx-min').onclick = () => { ui.minimized = !ui.minimized; renderDialog(); };
    // Drag header + auto-snap to left/right edges!
    const dhd = dlg.querySelector('#gcx-drag');
    dhd.onpointerdown = (e) => {
      if (e.target.closest('button')) return;
      const r = dlg.getBoundingClientRect();
      dlg.style.transform = 'none'; dlg.style.left = r.left + 'px'; dlg.style.top = r.top + 'px'; dlg.style.right = 'auto';
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => {
        dlg.style.left = Math.max(4, Math.min(window.innerWidth - 120, ev.clientX - ox)) + 'px';
        dlg.style.top = Math.max(28, Math.min(window.innerHeight - 50, ev.clientY - oy)) + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        const rr = dlg.getBoundingClientRect();
        if (rr.left < 40) dockTransform('left');
        else if (window.innerWidth - rr.right < 40) dockTransform('right');
        else ui.dock = 'float';
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    };
    if (ui.minimized) return;
    dlg.querySelector('#gcx-copy').onclick = () => { copySelected(); renderDialog(); };
    dlg.querySelector('#gcx-cut').onclick = () => { cutSelected(); renderDialog(); };
    dlg.querySelector('#gcx-paste').onclick = () => { pasteClipboard(false); renderDialog(); };
    dlg.querySelector('#gcx-paste-ip').onclick = () => { pasteClipboard(true); renderDialog(); };
    dlg.querySelector('#gcx-dup').onclick = () => { duplicateSelected(); renderDialog(); };
    dlg.querySelector('#gcx-mkcopy').onchange = (e) => { ui.makeCopy = !!e.target.checked; };
    dlg.querySelector('#gcx-fliph').onclick = () => applyFlip('h', ui.makeCopy);
    dlg.querySelector('#gcx-flipv').onclick = () => applyFlip('v', ui.makeCopy);

    dlg.querySelector('#gcx-rot').onchange = (e) => { ui.rot = Number(e.target.value) || 0; };
    dlg.querySelector('#gcx-do-rot').onclick = () => applyRotate(Number(dlg.querySelector('#gcx-rot').value) || 0, ui.makeCopy);
    dlg.querySelectorAll('[data-qrot]').forEach((b) => { b.onclick = () => applyRotate(Number(b.getAttribute('data-qrot')), ui.makeCopy); });

    const sxEl = dlg.querySelector('#gcx-sx'), syEl = dlg.querySelector('#gcx-sy');
    sxEl.onchange = () => { ui.sx = Number(sxEl.value) || 100; if (ui.lockAspect) { ui.sy = ui.sx; syEl.value = ui.sy; } };
    syEl.onchange = () => { ui.sy = Number(syEl.value) || 100; if (ui.lockAspect) { ui.sx = ui.sy; sxEl.value = ui.sx; } };
    dlg.querySelector('#gcx-lock').onchange = (e) => { ui.lockAspect = !!e.target.checked; };
    dlg.querySelector('#gcx-do-scale').onclick = () => applyScale(Number(sxEl.value) || 100, Number(syEl.value) || 100, ui.makeCopy);
    dlg.querySelectorAll('[data-qsc]').forEach((b) => { b.onclick = () => { const v = Number(b.getAttribute('data-qsc')); applyScale(v, v, ui.makeCopy); }; });

    dlg.querySelector('#gcx-skx').onchange = (e) => { ui.skewX = Number(e.target.value) || 0; };
    dlg.querySelector('#gcx-sky').onchange = (e) => { ui.skewY = Number(e.target.value) || 0; };
    dlg.querySelector('#gcx-do-skew').onclick = () => applySkew(Number(dlg.querySelector('#gcx-skx').value) || 0, Number(dlg.querySelector('#gcx-sky').value) || 0, ui.makeCopy);

    dlg.querySelector('#gcx-dkind').onchange = (e) => { ui.distortKind = e.target.value; };
    dlg.querySelector('#gcx-damt').onchange = (e) => { ui.distortAmt = Number(e.target.value) || 35; };
    dlg.querySelector('#gcx-do-dist').onclick = () => applyDistort(dlg.querySelector('#gcx-dkind').value, Number(dlg.querySelector('#gcx-damt').value) || 35, ui.makeCopy);
  }

  window.GeoTransform = {
    copySelected,
    cutSelected,
    pasteClipboard,
    duplicateSelected,
    applyRotate,
    applyScale,
    applyFlip,
    applySkew,
    applyDistort,
    openTransformDialog,
  };
})();

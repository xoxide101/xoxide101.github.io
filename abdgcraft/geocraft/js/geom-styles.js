/* GeoCraft PluginsCraft Color Picker, Custom User Gradients & Saved Styles Studio (js/geom-styles.js)
 * - Integrates official CraftColorTool (craft-color-tool.js) & CraftMedia (craft-colors.js)
 * - Shares swatches, Slots 0-9, Temp tray, and Saved Palettes with all Craft apps
 * - Multi-stop Custom Gradient Builder (2–8 stops) synced into Visual Filters & Vector Fills
 * - Full Style Recipe Saver (Line Weight + Stroke/Fill + Brush/Shodo + Visual Filter Stack)
 * - PluginsCraft quick-launch menu (Colour Picker, Colour Hive, Colour Reference, Clip Art, ABDCraft, Hashes) */
(function () {
  'use strict';

  const GRAD_KEY = 'craft-geocraft-gradients';
  const STYLE_KEY = 'craft-geocraft-styles';
  const CRAFT_PALS_KEY = 'craft-colour-palettes';

  const getW = () => window.ABD_vector && (window.ABD_vector.state || window.ABD_vector._state);
  const toast = (m) => {
    const t = document.getElementById('gc-toast');
    if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 2800);
  };
  const lsGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };

  const draft = {
    name: 'My Custom Gradient',
    stops: ['#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b'],
    type: 'linear',
    angle: 45,
  };

  async function pickColor(initialHex, title) {
    if (window.CraftColorTool && typeof window.CraftColorTool.open === 'function') {
      try {
        const res = await window.CraftColorTool.open({
          value: initialHex || '#077568',
          title: title || 'Craft Colour Picker',
          remember: true,
        });
        if (res && res.hex) return res.hex;
        return null;
      } catch (e) {
        console.warn('CraftColorTool.open error:', e);
      }
    }
    return null;
  }

  function loadGradients() {
    const arr = lsGet(GRAD_KEY, []);
    return Array.isArray(arr) ? arr.filter((g) => g && g.id && Array.isArray(g.stops) && g.stops.length >= 2) : [];
  }

  function syncPaletteToCraftShared(name, stops) {
    try {
      const pals = lsGet(CRAFT_PALS_KEY, []);
      const sharedName = 'GeoCraft · ' + name;
      const filtered = (Array.isArray(pals) ? pals : []).filter((p) => p && p.name !== sharedName);
      filtered.unshift({ name: sharedName, colours: stops.slice() });
      lsSet(CRAFT_PALS_KEY, filtered.slice(0, 40));
    } catch (e) { /* ignore */ }
  }

  function saveGradient(name, stops, type, angle) {
    const cleanName = String(name || '').trim() || ('Gradient ' + (loadGradients().length + 1));
    const cleanStops = (Array.isArray(stops) ? stops : draft.stops).filter(Boolean).slice(0, 8);
    if (cleanStops.length < 2) return null;
    const item = {
      id: 'ug_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: cleanName,
      stops: cleanStops.slice(),
      type: type || 'linear',
      angle: Number(angle) || 45,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    const list = loadGradients().filter((g) => g.name.toLowerCase() !== cleanName.toLowerCase());
    list.unshift(item);
    lsSet(GRAD_KEY, list.slice(0, 48));
    syncPaletteToCraftShared(cleanName, cleanStops);
    toast(`Saved custom gradient "${cleanName}" (${cleanStops.length} stops · synced to Craft palettes)!`);
    return item;
  }

  function deleteGradient(id) {
    const list = loadGradients().filter((g) => g.id !== id);
    lsSet(GRAD_KEY, list);
    toast('Removed custom gradient.');
  }

  function applyGradientToFilter(grad) {
    if (!grad || !grad.stops || grad.stops.length < 2) return;
    if (window.GeoFilters && window.GeoFilters.stack && window.GeoFilters.stack.length) {
      const st = window.GeoFilters.stack;
      // Apply to active filter layer cleanly
      const idx = (typeof window.GeoFilters.getActiveIdx === 'function') ? window.GeoFilters.getActiveIdx() : 0;
      const L = st[Math.max(0, Math.min(st.length - 1, idx))] || st[0];
      L.paletteKey = 'custom:' + grad.id;
      L.customPaletteName = grad.name;
      L.stops = grad.stops.slice();
      L.colorType = grad.type || 'linear';
      L.angle = Number(grad.angle) || 45;
      L.on = true;
      L.colorOn = true;
      window.GeoFilters.renderOverlay();
      if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
      toast(`Applied custom gradient "${grad.name}" to Visual Filter Layer!`);
    }
  }

  function applyGradientToVector(grad, asFill) {
    const W = getW();
    if (!W || !grad || !grad.stops || grad.stops.length < 2) return;
    const raw = (W.sel && W.sel.size) ? [...W.sel] : (W.doc.items || []);
    const paths = [];
    const walk = (it) => { if (!it || it.hide) return; if (it.t === 'path') paths.push(it); else if (it.t === 'g' && it.kids) it.kids.forEach(walk); };
    raw.forEach(walk);
    if (!paths.length) return toast('Select or draw a shape first.');
    W.api.push();
    const stops = grad.stops;
    if (asFill) {
      paths.forEach((it) => {
        it.fill = stops[0];
        it.grad = { t: grad.type === 'radial' ? 'r' : 'l', a: Number(grad.angle) || 45, c1: stops[0], c2: stops[stops.length - 1], id: 'ug' + Math.random().toString(36).slice(2, 9) };
      });
    } else {
      paths.forEach((it, idx) => {
        const f = idx / Math.max(1, paths.length - 1);
        const si = Math.min(stops.length - 1, Math.round(f * (stops.length - 1)));
        it.stroke = stops[si];
      });
    }
    W.api.draw();
    toast(`Applied "${grad.name}" to ${paths.length} vector shape(s) (${asFill ? 'Fill' : 'Stroke'})!`);
  }

  // ---- Saved Complete Style Recipes (Line Weight + Colors + Brush + Visual Filter Stack) ----
  function loadStyles() {
    const arr = lsGet(STYLE_KEY, []);
    return Array.isArray(arr) ? arr.filter((s) => s && s.id && s.name) : [];
  }

  function saveCurrentStyle(name) {
    const W = getW();
    if (!W) return null;
    const cleanName = String(name || '').trim() || ('Style ' + (loadStyles().length + 1));
    const pnt = W.paint || { stroke: '#1d2330', fill: 'none', sw: 0.05 };
    const fltActive = !!(window.GeoFilters && window.GeoFilters.isActive && window.GeoFilters.isActive());
    const style = {
      id: 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: cleanName,
      savedAt: new Date().toISOString().slice(0, 10),
      paint: { stroke: pnt.stroke || '#1d2330', fill: pnt.fill || 'none', sw: pnt.sw != null ? pnt.sw : 0.05 },
      brush: window.GeoBrush && window.GeoBrush.state ? {
        engine: window.GeoBrush.state.engine,
        preset: window.GeoBrush.state.preset,
        maxW: window.GeoBrush.state.maxW,
        color: window.GeoBrush.state.color,
      } : null,
      filters: fltActive && window.GeoFilters && window.GeoFilters.stack
        ? JSON.parse(JSON.stringify(window.GeoFilters.stack))
        : null,
      hideBase: !!(window.GeoFilters && window.GeoFilters.shouldHideBase && window.GeoFilters.shouldHideBase()),
    };
    const list = loadStyles().filter((s) => s.name.toLowerCase() !== cleanName.toLowerCase());
    list.unshift(style);
    lsSet(STYLE_KEY, list.slice(0, 48));
    toast(`Saved complete Style "${cleanName}"!`);
    return style;
  }

  function applyStyle(id) {
    const st = loadStyles().find((s) => s.id === id);
    const W = getW();
    if (!st || !W) return;
    if (st.paint) {
      W.paint.stroke = st.paint.stroke;
      W.paint.fill = st.paint.fill;
      W.paint.sw = st.paint.sw;
      if (window.GeoCraft && window.GeoCraft.applyLineWeight) window.GeoCraft.applyLineWeight(st.paint.sw, true);
      if (W.sel && W.sel.size) {
        W.api.push();
        W.sel.forEach((it) => { if (it.t === 'path') { it.stroke = st.paint.stroke; it.fill = st.paint.fill; it.sw = st.paint.sw; } });
        W.api.draw();
      }
    }
    if (st.brush && window.GeoBrush) {
      if (st.brush.preset && window.GeoBrush.BRUSH_PRESETS[st.brush.preset]) window.GeoBrush.applyPreset(st.brush.preset);
      if (st.brush.engine) window.GeoBrush.state.engine = st.brush.engine;
    }
    if (st.filters && window.GeoFilters && window.GeoFilters.stack) {
      window.GeoFilters.stack.length = 0;
      st.filters.forEach((lay) => window.GeoFilters.stack.push(JSON.parse(JSON.stringify(lay))));
      window.GeoFilters.renderOverlay();
    }
    if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
    toast(`Applied Style "${st.name}"!`);
  }

  function deleteStyle(id) {
    lsSet(STYLE_KEY, loadStyles().filter((s) => s.id !== id));
    toast('Deleted saved style.');
  }

  function exportStylesJson() {
    const payload = { format: 'geocraft-gradients-styles', v: 1, exported: new Date().toISOString(), gradients: loadGradients(), styles: loadStyles() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'geocraft-styles-pack.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(`Exported ${payload.gradients.length} gradients & ${payload.styles.length} styles!`);
  }

  function renderGradientBuilder(host) {
    const wrap = document.createElement('div');
    wrap.className = 'gc-sec';
    wrap.id = 'gc-custom-grad-studio';
    const cssGrad = draft.type === 'radial'
      ? `radial-gradient(circle, ${draft.stops.join(', ')})`
      : `linear-gradient(${draft.angle}deg, ${draft.stops.join(', ')})`;
    const savedGrads = loadGradients();
    const savedStyles = loadStyles();

    wrap.innerHTML = `<div class="gc-sec-t" style="display:flex;justify-content:space-between;align-items:center"><span>🎨 Custom Gradients &amp; Styles</span><button type="button" class="gc-btn sm" id="gcst-open-picker" style="height:19px;font-size:9px" title="Open full Craft Colour Picker (Wheels, Harmonies, Art Media, My Swatches)">🎨 Craft Picker</button></div>`
      + `<div id="gcst-grad-bar" style="height:22px;border-radius:5px;border:1px solid #64748b;background:${cssGrad};margin-bottom:4px"></div>`
      + `<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:4px" id="gcst-stops">`
      + draft.stops.map((c, i) => `<button type="button" class="gc-btn sm" data-stop="${i}" style="height:22px;padding:0 5px;gap:3px;font-size:9.5px" title="Click to pick Stop #${i + 1} with Craft Colour Picker"><span style="width:11px;height:11px;border-radius:2px;background:${c};border:1px solid rgba(255,255,255,.5);display:inline-block"></span>#${i + 1}</button>`).join('')
      + (draft.stops.length < 8 ? `<button type="button" class="gc-btn sm pri" id="gcst-add-stop" style="height:22px;padding:0 6px;font-size:9.5px">+ Stop</button>` : '')
      + (draft.stops.length > 2 ? `<button type="button" class="gc-btn sm" id="gcst-rm-stop" style="height:22px;padding:0 6px;font-size:9.5px">− Stop</button>` : '')
      + `</div>`
      + `<div style="display:flex;gap:4px;align-items:center;margin-bottom:4px">`
      + `<input type="text" id="gcst-gname" value="${draft.name.replace(/"/g, '&quot;')}" placeholder="Gradient name..." style="flex:1;height:23px;border-radius:4px;border:1px solid #526175;background:#1a2028;color:#eef2f7;padding:0 6px;font-size:10.5px">`
      + `<button type="button" class="gc-btn sm pri" id="gcst-save-grad" style="height:23px;font-size:9.5px">+ Save</button>`
      + `</div>`
      + `<div class="gc-grid3" style="margin-bottom:5px">`
      + `<button type="button" class="gc-btn sm" id="gcst-use-flt" style="justify-content:center;font-size:9.5px">✦ → Filter</button>`
      + `<button type="button" class="gc-btn sm" id="gcst-use-fill" style="justify-content:center;font-size:9.5px">⚡ → Fill</button>`
      + `<button type="button" class="gc-btn sm" id="gcst-use-st" style="justify-content:center;font-size:9.5px">⚡ → Stroke</button>`
      + `</div>`
      + (savedGrads.length ? `<div style="font:700 9.5px system-ui;color:#93c5fd;margin:2px 0">★ Saved User Gradients (${savedGrads.length})</div><div style="display:grid;gap:3px;max-height:92px;overflow-y:auto" id="gcst-glist">`
        + savedGrads.map((g) => `<div style="display:flex;align-items:center;gap:4px;background:#1b222c;border:1px solid #3e4a5b;border-radius:4px;padding:2px 4px"><button type="button" class="gc-btn sm" data-ug="${g.id}" style="flex:1;height:20px;justify-content:flex-start;font-size:9.5px;background:linear-gradient(90deg,${g.stops.join(',')});color:#fff;text-shadow:0 1px 2px #000;border-color:#64748b">★ ${g.name}</button><button type="button" class="gc-btn sm" data-ug-del="${g.id}" style="height:20px;padding:0 5px;font-size:9px">✕</button></div>`).join('')
        + `</div>` : `<div style="font-size:10px;color:#94a3b8">Click any stop above to pick with Craft Colour Picker, then Save to reuse across all Craft apps.</div>`)
      + `<div style="border-top:1px solid #3e4a5b;margin:6px 0 4px;padding-top:5px;display:flex;justify-content:space-between;align-items:center"><span style="font:700 9.5px system-ui;color:#cbd5e1">★ Saved Complete Styles (${savedStyles.length})</span><div style="display:flex;gap:3px"><button type="button" class="gc-btn sm pri" id="gcst-save-style" style="height:19px;font-size:9px">+ Save Style</button><button type="button" class="gc-btn sm" id="gcst-exp-styles" style="height:19px;font-size:9px" title="Export Gradients &amp; Styles JSON">⬇ JSON</button></div></div>`
      + (savedStyles.length ? `<div style="display:grid;gap:3px;max-height:80px;overflow-y:auto">`
        + savedStyles.map((s) => `<div style="display:flex;align-items:center;gap:4px;background:#1b222c;border:1px solid #3e4a5b;border-radius:4px;padding:2px 5px"><span style="width:10px;height:10px;border-radius:2px;background:${s.paint?.stroke || '#077568'};border:1px solid #94a3b8"></span><button type="button" class="gc-btn sm" data-st-apply="${s.id}" style="flex:1;height:20px;justify-content:flex-start;font-size:9.5px">${s.name} (${s.paint?.sw ?? 0.05}px${s.filters ? ' + Flt' : ''})</button><button type="button" class="gc-btn sm" data-st-del="${s.id}" style="height:20px;padding:0 5px;font-size:9px">✕</button></div>`).join('')
        + `</div>` : '');

    wrap.querySelector('#gcst-open-picker').onclick = async () => {
      const W = getW();
      const curCol = (W && W.paint && W.paint.stroke) || '#077568';
      const picked = await pickColor(curCol, 'Craft Colour Picker → Stroke');
      if (picked && W) {
        W.paint.stroke = picked;
        const inp = document.getElementById('gc-sub-stroke');
        if (inp) inp.value = picked;
        if (W.sel && W.sel.size) { W.api.push(); W.sel.forEach((it) => { if (it.t === 'path') it.stroke = picked; }); W.api.draw(); }
        toast(`Stroke → ${picked} (Craft Colour Picker)`);
      }
    };
    wrap.querySelectorAll('[data-stop]').forEach((b) => {
      b.onclick = async () => {
        const i = Number(b.dataset.stop);
        const picked = await pickColor(draft.stops[i], `Gradient Stop #${i + 1}`);
        if (picked) {
          draft.stops[i] = picked;
          if (window.GeoCraft && window.GeoCraft.renderLab) window.GeoCraft.renderLab();
        }
      };
    });
    const addB = wrap.querySelector('#gcst-add-stop');
    if (addB) addB.onclick = () => { draft.stops.push('#14b8a6'); if (window.GeoCraft) window.GeoCraft.renderLab(); };
    const rmB = wrap.querySelector('#gcst-rm-stop');
    if (rmB) rmB.onclick = () => { if (draft.stops.length > 2) draft.stops.pop(); if (window.GeoCraft) window.GeoCraft.renderLab(); };
    wrap.querySelector('#gcst-gname').oninput = (e) => { draft.name = e.target.value; };
    wrap.querySelector('#gcst-save-grad').onclick = () => {
      saveGradient(draft.name, draft.stops, draft.type, draft.angle);
      if (window.GeoCraft) window.GeoCraft.renderLab();
    };
    wrap.querySelector('#gcst-use-flt').onclick = () => applyGradientToFilter({ id: 'draft', name: draft.name, stops: draft.stops, type: draft.type, angle: draft.angle });
    wrap.querySelector('#gcst-use-fill').onclick = () => applyGradientToVector({ id: 'draft', name: draft.name, stops: draft.stops, type: draft.type, angle: draft.angle }, true);
    wrap.querySelector('#gcst-use-st').onclick = () => applyGradientToVector({ id: 'draft', name: draft.name, stops: draft.stops, type: draft.type, angle: draft.angle }, false);

    wrap.querySelectorAll('[data-ug]').forEach((b) => {
      b.onclick = () => {
        const g = loadGradients().find((x) => x.id === b.dataset.ug);
        if (g) { draft.name = g.name; draft.stops = g.stops.slice(); applyGradientToFilter(g); }
      };
    });
    wrap.querySelectorAll('[data-ug-del]').forEach((b) => {
      b.onclick = () => { deleteGradient(b.dataset.ugDel); if (window.GeoCraft) window.GeoCraft.renderLab(); };
    });
    wrap.querySelector('#gcst-save-style').onclick = () => {
      const nm = prompt('Name this complete Style (Line Weight + Colors + Brush + Active Filters):', draft.name || 'My GeoCraft Style');
      if (nm != null && nm.trim()) { saveCurrentStyle(nm.trim()); if (window.GeoCraft) window.GeoCraft.renderLab(); }
    };
    wrap.querySelector('#gcst-exp-styles').onclick = exportStylesJson;
    wrap.querySelectorAll('[data-st-apply]').forEach((b) => { b.onclick = () => applyStyle(b.dataset.stApply); });
    wrap.querySelectorAll('[data-st-del]').forEach((b) => { b.onclick = () => { deleteStyle(b.dataset.stDel); if (window.GeoCraft) window.GeoCraft.renderLab(); }; });

    host.appendChild(wrap);
  }

  // ---- PluginsCraft Quick-Launch Menu (🧩 Plugins) ----
  let plugPop = null;
  function openPluginsMenu(anchor) {
    if (plugPop) { plugPop.remove(); plugPop = null; return; }
    plugPop = document.createElement('div');
    plugPop.id = 'gc-plugins-menu';
    const r = anchor ? anchor.getBoundingClientRect() : { left: 260, bottom: 32 };
    plugPop.style.cssText = `position:fixed;top:${Math.round(r.bottom + 4)}px;left:${Math.max(8, Math.min(window.innerWidth - 250, Math.round(r.left)))}px;width:236px;z-index:920;background:#1e2631;color:#eef2f7;border:1px solid #60a5fa;border-radius:8px;box-shadow:0 14px 36px rgba(0,0,0,.55);padding:6px;display:grid;gap:4px;font:12px system-ui,sans-serif;`;
    const items = [
      ['🖌 Colour Picker (Stroke)', async () => {
        const W = getW();
        const hex = await pickColor((W && W.paint && W.paint.stroke) || '#077568', 'Craft Colour Picker → Stroke');
        if (hex && W) {
          W.paint.stroke = hex;
          const inp = document.getElementById('gc-sub-stroke'); if (inp) inp.value = hex;
          if (W.sel && W.sel.size) { W.api.push(); W.sel.forEach((it) => { if (it.t === 'path') it.stroke = hex; }); W.api.draw(); }
          toast(`Stroke → ${hex}`);
        }
      }],
      ['🎨 Colour Picker (Fill)', async () => {
        const W = getW();
        const hex = await pickColor((W && W.paint && W.paint.fill && W.paint.fill !== 'none') ? W.paint.fill : '#0d9488', 'Craft Colour Picker → Fill');
        if (hex && W) {
          W.paint.fill = hex;
          const inp = document.getElementById('gc-sub-fill'); if (inp) inp.value = hex;
          if (W.sel && W.sel.size) { W.api.push(); W.sel.forEach((it) => { if (it.t === 'path') it.fill = hex; }); W.api.draw(); }
          toast(`Fill → ${hex}`);
        }
      }],
      ['⬢ Colour Hive (Plugin)', () => window.CraftPlugins && window.CraftPlugins.open('color-hive')],
      ['🎨 Colour Reference (Plugin)', () => window.CraftPlugins && window.CraftPlugins.open('colors')],
      ['🖼 Clip Art Library (Plugin)', () => window.CraftPlugins && window.CraftPlugins.open('clipart')],
      ['🖼 ABDCraft Borders (Full Page)', () => window.open('../abdcraft/index.html', '_blank', 'noopener')],
      ['#️⃣ Hashes Tool (Plugin)', () => window.CraftPlugins && window.CraftPlugins.open('hashes')],
    ];
    plugPop.innerHTML = `<div style="font:700 10.5px system-ui;color:#93c5fd;padding:2px 6px;border-bottom:1px solid #334155">🧩 PluginsCraft Shared Tools</div>`;
    items.forEach(([label, fn]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gc-btn sm';
      b.style.cssText = 'justify-content:flex-start;height:26px;font-size:11px;padding:0 8px;';
      b.textContent = label;
      b.onclick = () => { if (plugPop) { plugPop.remove(); plugPop = null; } fn(); };
      plugPop.appendChild(b);
    });
    document.body.appendChild(plugPop);
    const close = (ev) => {
      if (plugPop && !plugPop.contains(ev.target) && ev.target !== anchor) { plugPop.remove(); plugPop = null; document.removeEventListener('pointerdown', close); }
    };
    setTimeout(() => document.addEventListener('pointerdown', close), 20);
  }

  window.GeoStyles = {
    draft,
    pickColor,
    loadGradients,
    saveGradient,
    deleteGradient,
    applyGradientToFilter,
    applyGradientToVector,
    loadStyles,
    saveCurrentStyle,
    applyStyle,
    deleteStyle,
    exportStylesJson,
    renderGradientBuilder,
    openPluginsMenu,
  };
})();

/* GeoCraft Universal Draggable, Dockable (Left/Right) & Unique-Color Wall-Tab Manager (js/geom-dock.js)
 * - Every panel, dialog & HUD (Shape Lab, Spirograph, Fractal Lab, Wave Physics, Fill Space, Drafting,
 *   Properties, Line Weight, Filters, Strokes, Export, Math, Transform, etc.) is:
 *     1. Draggable & moveable anywhere by its header
 *     2. Dockable to either the Left or Right wall (drag to either half + release, or click ◧ / ◨)
 *     3. Minimizable to its own unique-color vertical gradient wall tab on whichever wall it's docked to!
 * - Even wall tabs themselves can be dragged across or right-clicked to move between Left & Right walls. */
(function () {
  'use strict';

  const STORE_KEY = 'geocraft-dialog-docks';
  const LEFT_EDGE = 44;   // flush against right edge of vertical left tool strip
  const RIGHT_EDGE = 0;   // flush against right viewport wall
  const MANAGED_SEL = '#gc-lab, #gc-props-panel, #gc-lw-dlg, #gc-export-dlg, #gc-math-dlg, #gc-canvas-dlg, #gc-xform-dlg, #gc-vtool-hud, #gc-ext-hud, #gc-trim-hud, #gc-pin-hud, #gc-sym-hud, #gc-vpro-hud, #gc-wave-hud';

  // 13 completely distinct, unique gradient palettes (zero duplicate colors!)
  const PERMANENT_TABS = [
    { id: 'pt-lab',     dlgId: 'gc-lab',         defSide: 'left',  label: 'SHAPE LAB',    top: '#0d9488', bot: '#0b1e24', rim: '#2dd4bf', title: 'Toggle Geometric Shape Lab' },
    { id: 'pt-spiro',   dlgId: 'gc-vtool-hud',   defSide: 'left',  label: 'SPIROGRAPH',   top: '#06b6d4', bot: '#091f2c', rim: '#67e8f9', title: 'Toggle Tactile Spirograph & Gears' },
    { id: 'pt-fractal', dlgId: null,             defSide: 'left',  label: 'FRACTAL LAB',  top: '#4f46e5', bot: '#131433', rim: '#818cf8', title: 'Open Geometric Fractal Lab' },
    { id: 'pt-wave',    dlgId: 'gc-wave-hud',    defSide: 'left',  label: 'WAVE PHYSICS', top: '#10b981', bot: '#09231c', rim: '#6ee7b7', title: 'Toggle Wave Physics & Waveform Path-Follow' },
    { id: 'pt-fill',    dlgId: 'gc-vpro-hud',    defSide: 'left',  label: 'FILL SPACE',   top: '#f59e0b', bot: '#291a07', rim: '#fcd34d', title: 'Toggle Live Paint / Fill Space between shapes' },
    { id: 'pt-draft',   dlgId: null,             defSide: 'left',  label: 'DRAFTING',     top: '#2563eb', bot: '#0c1936', rim: '#60a5fa', title: 'Open Drafting Tools & Discs (Compass, Protractor, Stencils)' },

    { id: 'pt-props',   dlgId: 'gc-props-panel', defSide: 'right', label: 'PROPERTIES',   top: '#65a30d', bot: '#152409', rim: '#a3e635', title: 'Toggle Properties, Appearance, Fill, Arrange & Layers Panel' },
    { id: 'pt-lw',      dlgId: 'gc-lw-dlg',      defSide: 'right', label: 'LINE WEIGHT',  top: '#0284c7', bot: '#0c1d2e', rim: '#38bdf8', title: 'Toggle Line Weight (.05 Hairline to Bold)' },
    { id: 'pt-filters', dlgId: null,             defSide: 'right', label: 'FILTERS',      top: '#c026d3', bot: '#260d2c', rim: '#e879f9', title: 'Open Non-Destructive WLED Visual Filters & Custom Gradients' },
    { id: 'pt-strokes', dlgId: null,             defSide: 'right', label: 'STROKES',      top: '#dc2626', bot: '#2b0d10', rim: '#f87171', title: 'Open Shodō Calligraphy & Natural Media Strokes' },
    { id: 'pt-export',  dlgId: 'gc-export-dlg',  defSide: 'right', label: 'EXPORT',       top: '#059669', bot: '#082118', rim: '#34d399', title: 'Toggle Export Studio (SVG+MD, PNG, JPG, WebM, ABDCraft/PressCraft)' },
    { id: 'pt-math',    dlgId: 'gc-math-dlg',    defSide: 'right', label: 'MATH',         top: '#7c3aed', bot: '#1a1136', rim: '#c4b5fd', title: 'Toggle Live Math Inspector (Page · Object · Segment)' },
    { id: 'pt-xform',   dlgId: 'gc-xform-dlg',   defSide: 'right', label: 'TRANSFORM',    top: '#ec4899', bot: '#2c0f22', rim: '#f9a8d4', title: 'Toggle Transform, Rotate, Scale & Skew Studio' },
  ];

  const EXTRA_META = {
    'gc-canvas-dlg': { label: 'CANVAS',      top: '#ea580c', bot: '#29140a', rim: '#fb923c' },
    'gc-ext-hud':    { label: 'ANCHORS',     top: '#d97706', bot: '#26180a', rim: '#fbbf24' },
    'gc-trim-hud':   { label: 'SNIP / TRIM', top: '#be123c', bot: '#270d16', rim: '#fb7185' },
    'gc-pin-hud':    { label: 'PIN PIVOT',   top: '#ca8a04', bot: '#241c09', rim: '#fde047' },
    'gc-sym-hud':    { label: 'SYMMETRY',    top: '#6366f1', bot: '#151636', rim: '#a5b4fc' },
  };

  const OPENER_TO_DLG = {
    'gc-lab-toggle':  'gc-lab',
    'gc-exp-pack':    'gc-export-dlg',
    'gc-math-toggle': 'gc-math-dlg',
    'gc-sub-xform':   'gc-xform-dlg',
    'gc-sub-canvas':  'gc-canvas-dlg',
  };

  const loadDocks = () => { try { const v = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const saveDock = (id, side) => {
    if (!id) return;
    try { const d = loadDocks(); d[id] = side; localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch (e) { /* quota */ }
  };

  let railLeft = null;
  let railRight = null;
  const tabbedSet = new Set();

  function injectStylesAndRails() {
    if (!document.getElementById('gc-wall-tab-css')) {
      const st = document.createElement('style');
      st.id = 'gc-wall-tab-css';
      st.textContent = `
        [data-gc-wall-tabbed="1"] { display: none !important; }
        .gc-wall-rail {
          position: fixed;
          top: 174px;
          max-height: calc(100vh - 208px);
          overflow-y: auto;
          scrollbar-width: none;
          z-index: 895;
          display: flex;
          flex-direction: column;
          gap: 5px;
          pointer-events: none;
        }
        .gc-wall-rail::-webkit-scrollbar { display: none; }
        #gc-wall-rail-left { left: ${LEFT_EDGE}px; align-items: flex-start; }
        #gc-wall-rail-right { right: ${RIGHT_EDGE}px; align-items: flex-end; }
        .gc-wall-tab {
          pointer-events: auto;
          appearance: none;
          cursor: pointer;
          writing-mode: vertical-rl;
          text-orientation: mixed;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          background: linear-gradient(180deg, var(--tab-top, #0d9488) 0%, var(--tab-bot, #0c1b2a) 100%);
          color: #ffffff;
          border: 1.5px solid var(--tab-rim, #2dd4bf);
          padding: 8px 5px;
          font: 800 9.5px/1 system-ui, -apple-system, sans-serif;
          letter-spacing: 0.11em;
          text-transform: uppercase;
          text-shadow: 0 1px 2px rgba(0,0,0,0.72);
          box-shadow: 0 3px 12px rgba(0,0,0,0.42);
          transition: filter .14s ease, padding .14s ease, box-shadow .14s ease;
          user-select: none;
          white-space: nowrap;
        }
        #gc-wall-rail-left .gc-wall-tab {
          border-radius: 0 8px 8px 0;
          border-left: 0;
        }
        #gc-wall-rail-right .gc-wall-tab {
          border-radius: 8px 0 0 8px;
          border-right: 0;
        }
        .gc-wall-tab .gc-wt-tri {
          writing-mode: horizontal-tb;
          font-size: 8px;
          line-height: 1;
          opacity: 0.92;
        }
        .gc-wall-tab:hover {
          filter: brightness(1.16);
          padding: 8px 7px;
          box-shadow: 0 5px 16px rgba(0,0,0,0.58);
        }
        .gc-wall-tab.is-open {
          box-shadow: 0 0 0 1px #ffffff, 0 4px 16px rgba(0,0,0,0.6);
          filter: brightness(1.12);
        }
        #gc-props-panel {
          position: fixed !important;
          top: 206px;
          width: 264px !important;
          max-height: calc(100vh - 246px);
          z-index: 825;
          background: #ffffff;
          border: 1.5px solid #a3e635 !important;
          border-radius: 9px;
          box-shadow: 0 16px 40px rgba(0,0,0,0.45);
          padding: 0 8px 8px 8px !important;
          resize: vertical;
        }
        .gc-dock-hdr {
          position: sticky;
          top: 0;
          z-index: 4;
          margin: 0 -8px 4px -8px;
          padding: 6px 8px;
          background: #1e2631;
          color: #eef2f7;
          border-bottom: 1px solid #475569;
          border-radius: 7px 7px 0 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          cursor: move;
          user-select: none;
          font: 700 11.5px system-ui, sans-serif;
        }
      `;
      document.head.appendChild(st);
    }
    if (!railLeft && document.body) {
      railLeft = document.createElement('div');
      railLeft.id = 'gc-wall-rail-left';
      railLeft.className = 'gc-wall-rail';
      railLeft.setAttribute('aria-label', 'Left Wall Studio Tabs');
      document.body.appendChild(railLeft);
    }
    if (!railRight && document.body) {
      railRight = document.createElement('div');
      railRight.id = 'gc-wall-rail-right';
      railRight.className = 'gc-wall-rail';
      railRight.setAttribute('aria-label', 'Right Wall Studio Tabs');
      document.body.appendChild(railRight);
    }
  }

  function isVisible(el) {
    if (!el || !el.isConnected || el.dataset.gcWallTabbed === '1') return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.offsetWidth > 0;
  }

  function specForDlg(dlgId) {
    return PERMANENT_TABS.find((t) => t.dlgId === dlgId) || null;
  }

  function getTabSide(spec) {
    const d = loadDocks();
    if (spec.dlgId && (d[spec.dlgId] === 'left' || d[spec.dlgId] === 'right')) return d[spec.dlgId];
    if (d[spec.id] === 'left' || d[spec.id] === 'right') return d[spec.id];
    return spec.defSide || 'right';
  }

  function setTabSide(spec, side) {
    const want = side === 'left' ? 'left' : 'right';
    saveDock(spec.id, want);
    if (spec.dlgId) {
      saveDock(spec.dlgId, want);
      const el = document.getElementById(spec.dlgId);
      if (el) {
        el.dataset.gcDock = want;
        if (isVisible(el)) snapDialog(el, want, false);
      }
    }
    renderWallTabs();
  }

  function defaultSideFor(id) {
    const saved = loadDocks()[id];
    if (saved === 'left' || saved === 'right') return saved;
    const sp = specForDlg(id);
    if (sp) return sp.defSide;
    if (id === 'gc-trim-hud' || id === 'gc-pin-hud') return 'left';
    return 'right';
  }

  function getSide(el) {
    if (!el) return 'right';
    if (el.id === 'gc-lab') {
      if (el.classList.contains('dock-right')) return 'right';
      if (el.classList.contains('dock-left')) return 'left';
    }
    return el.dataset.gcDock || defaultSideFor(el.id);
  }

  function ensurePropsHeader(el) {
    if (!el || el.id !== 'gc-props-panel') return;
    if (el.parentElement !== document.body) document.body.appendChild(el);
    if (el.querySelector('.gc-dock-hdr')) return;
    const hdr = document.createElement('div');
    hdr.className = 'gc-dock-hdr';
    hdr.innerHTML = `<span style="color:#a3e635">◈ Properties &amp; Layers</span>`
      + `<div style="display:flex;align-items:center;gap:3px">`
      + `<button type="button" class="gc-btn sm" data-gc-snap="left" title="Dock Left" style="height:18px;padding:0 4px">◧</button>`
      + `<button type="button" class="gc-btn sm pri" data-gc-snap="right" title="Dock Right" style="height:18px;padding:0 4px">◨</button>`
      + `<button type="button" class="gc-btn sm" id="gc-props-min" title="Minimize to Wall Tab" style="height:18px;padding:0 5px">—</button>`
      + `</div>`;
    el.prepend(hdr);
  }

  function ensureUniversalDrag(el) {
    // Attach smooth free-drag to panels/HUDs that don't have their own native drag handler
    const nativeDragIds = new Set(['gc-lab', 'gc-lw-dlg', 'gc-export-dlg', 'gc-math-dlg', 'gc-xform-dlg']);
    if (!el || nativeDragIds.has(el.id) || el._gcDragBound) return;
    el._gcDragBound = true;
    let active = false, ox = 0, oy = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, select, textarea, a, label')) return;
      const r = el.getBoundingClientRect();
      active = true;
      ox = e.clientX - r.left;
      oy = e.clientY - r.top;
      el.style.transform = 'none';
      el.style.left = r.left + 'px';
      el.style.top = r.top + 'px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    });
    window.addEventListener('pointermove', (e) => {
      if (!active) return;
      el.style.left = Math.max(4, Math.min(window.innerWidth - 80, e.clientX - ox)) + 'px';
      el.style.top = Math.max(140, Math.min(window.innerHeight - 44, e.clientY - oy)) + 'px';
    });
    window.addEventListener('pointerup', () => { active = false; });
  }

  function ensureLabOpen(tabName) {
    const lab = document.getElementById('gc-lab');
    if (lab && lab.dataset.gcWallTabbed === '1') expandFromWallTab(lab);
    if (lab && getComputedStyle(lab).display === 'none') {
      const tog = document.getElementById('gc-lab-toggle');
      if (tog) tog.click();
    }
    if (tabName && window.GeoCraft && window.GeoCraft.openLabTab) {
      window.GeoCraft.openLabTab(tabName);
    }
  }

  function activatePermanentTab(spec) {
    const clickId = (id) => { const b = document.getElementById(id); if (b) b.click(); };
    if (spec.id === 'pt-lab') {
      const lab = document.getElementById('gc-lab');
      if (lab && isVisible(lab)) minimizeToWallTab(lab);
      else ensureLabOpen();
    } else if (spec.id === 'pt-spiro') {
      const vAct = window.GeomVirtualTools && window.GeomVirtualTools.state && window.GeomVirtualTools.state.active === 'spiro';
      if (vAct) {
        if (window.GeomVirtualTools && window.GeomVirtualTools.setTool) window.GeomVirtualTools.setTool(null);
      } else {
        if (window.GeomVirtualTools && window.GeomVirtualTools.setTool) window.GeomVirtualTools.setTool('spiro');
        ensureLabOpen('spiro');
      }
    } else if (spec.id === 'pt-fractal') {
      ensureLabOpen('fractal');
    } else if (spec.id === 'pt-wave') {
      const hud = document.getElementById('gc-wave-hud');
      if (hud && isVisible(hud)) minimizeToWallTab(hud);
      else if (hud && hud.dataset.gcWallTabbed === '1') expandFromWallTab(hud);
      else clickId('gc-sub-wave');
    } else if (spec.id === 'pt-fill') {
      const hud = document.getElementById('gc-vpro-hud');
      if (hud && isVisible(hud)) minimizeToWallTab(hud);
      else if (hud && hud.dataset.gcWallTabbed === '1') expandFromWallTab(hud);
      else clickId('gc-sub-paint');
    } else if (spec.id === 'pt-draft') {
      const rtab = document.querySelector('.gc-rtab[data-rtab="draft"]');
      if (rtab) rtab.click();
      if (window.GeomVirtualTools && window.GeomVirtualTools.setTool) {
        const cur = window.GeomVirtualTools.state && window.GeomVirtualTools.state.active;
        window.GeomVirtualTools.setTool(cur === 'compass' ? null : 'compass');
      }
    } else if (spec.id === 'pt-props') {
      const p = document.getElementById('gc-props-panel');
      if (p) {
        if (isVisible(p)) minimizeToWallTab(p);
        else { expandFromWallTab(p); ensurePropsHeader(p); }
      }
    } else if (spec.id === 'pt-lw') {
      const lw = document.getElementById('gc-lw-dlg');
      if (lw && isVisible(lw)) minimizeToWallTab(lw);
      else if (lw) expandFromWallTab(lw);
    } else if (spec.id === 'pt-filters') {
      ensureLabOpen('layers');
      clickId('gc-sub-filters');
    } else if (spec.id === 'pt-strokes') {
      ensureLabOpen('strokes');
    } else if (spec.id === 'pt-export') {
      const d = document.getElementById('gc-export-dlg');
      if (d && isVisible(d)) minimizeToWallTab(d);
      else if (d && d.dataset.gcWallTabbed === '1') expandFromWallTab(d);
      else clickId('gc-exp-pack');
    } else if (spec.id === 'pt-math') {
      const d = document.getElementById('gc-math-dlg');
      if (d && isVisible(d)) minimizeToWallTab(d);
      else if (d && d.dataset.gcWallTabbed === '1') expandFromWallTab(d);
      else clickId('gc-math-toggle');
    } else if (spec.id === 'pt-xform') {
      const d = document.getElementById('gc-xform-dlg');
      if (d && isVisible(d)) minimizeToWallTab(d);
      else if (d && d.dataset.gcWallTabbed === '1') expandFromWallTab(d);
      else clickId('gc-sub-xform');
    }
    setTimeout(renderWallTabs, 40);
  }

  function isPermanentTabOpen(spec) {
    if (spec.dlgId) {
      const el = document.getElementById(spec.dlgId);
      if (el && isVisible(el)) return true;
    }
    if (spec.id === 'pt-spiro') return !!(window.GeomVirtualTools && window.GeomVirtualTools.state && window.GeomVirtualTools.state.active === 'spiro');
    if (spec.id === 'pt-wave') return !!(window.GeoWave && window.GeoWave.isActive && window.GeoWave.isActive());
    if (spec.id === 'pt-fill') return !!(window.GeoVectorPro && window.GeoVectorPro.isPaintActive && window.GeoVectorPro.isPaintActive());
    if (spec.id === 'pt-filters') return !!(window.GeoFilters && window.GeoFilters.isActive && window.GeoFilters.isActive());
    return false;
  }

  function makeTabBtn(side, meta, idAttr, isOpen, onClick, onFlipWall) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gc-wall-tab' + (isOpen ? ' is-open' : '');
    btn.dataset.gcTabFor = idAttr;
    btn.style.setProperty('--tab-top', meta.top);
    btn.style.setProperty('--tab-bot', meta.bot);
    btn.style.setProperty('--tab-rim', meta.rim);
    btn.title = `${meta.title || meta.label} · Drag or Right-click to move to ${side === 'left' ? 'Right' : 'Left'} wall`;
    btn.innerHTML = `<span class="gc-wt-tri">${side === 'left' ? '▸' : '◂'}</span><span>${meta.label}</span>`;

    // Support horizontal drag on the tab itself to move between Left & Right walls!
    let sx = 0, moved = false;
    btn.onpointerdown = (e) => { if (e.button === 0) { sx = e.clientX; moved = false; } };
    btn.onpointermove = (e) => { if (e.buttons === 1 && Math.abs(e.clientX - sx) > 40) moved = true; };
    btn.onpointerup = (e) => {
      if (moved && onFlipWall) {
        const want = e.clientX < window.innerWidth / 2 ? 'left' : 'right';
        if (want !== side) onFlipWall(want);
        moved = false;
      }
    };
    btn.onclick = () => { if (!moved) onClick(); moved = false; };
    if (onFlipWall) btn.oncontextmenu = (e) => { e.preventDefault(); onFlipWall(side === 'left' ? 'right' : 'left'); };
    return btn;
  }

  function renderWallTabs() {
    injectStylesAndRails();
    if (!railLeft || !railRight) return;
    railLeft.innerHTML = '';
    railRight.innerHTML = '';

    const handledDlgIds = new Set();
    PERMANENT_TABS.forEach((spec) => {
      if (spec.dlgId) handledDlgIds.add(spec.dlgId);
      const side = getTabSide(spec);
      const rail = side === 'left' ? railLeft : railRight;
      rail.appendChild(makeTabBtn(side, spec, spec.dlgId || spec.id, isPermanentTabOpen(spec), () => activatePermanentTab(spec), (want) => setTabSide(spec, want)));
    });

    tabbedSet.forEach((id) => {
      if (handledDlgIds.has(id)) return;
      const el = document.getElementById(id);
      if (!el || !el.isConnected) { tabbedSet.delete(id); return; }
      const side = getSide(el);
      const meta = EXTRA_META[id] || { label: id.replace(/^gc-/, '').toUpperCase(), top: '#0284c7', bot: '#0d1b2f', rim: '#38bdf8' };
      const btn = makeTabBtn(side, meta, id, false, () => expandFromWallTab(id), (want) => {
        el.dataset.gcDock = want;
        saveDock(id, want);
        renderWallTabs();
      });
      (side === 'left' ? railLeft : railRight).appendChild(btn);
    });
  }

  function minimizeToWallTab(elOrId) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || !el.id) return;
    const side = getSide(el);
    el.dataset.gcDock = side;
    el.dataset.gcWallTabbed = '1';
    el.classList.remove('minimized');
    tabbedSet.add(el.id);
    renderWallTabs();
  }

  function expandFromWallTab(elOrId) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el || !el.id) return;
    delete el.dataset.gcWallTabbed;
    el.classList.remove('minimized');
    tabbedSet.delete(el.id);
    renderWallTabs();
    snapDialog(el, getSide(el), false);
  }

  function snapDialog(el, side, persist = true) {
    if (!el || !el.isConnected) return;
    const want = side === 'left' ? 'left' : 'right';
    el.dataset.gcDock = want;
    if (persist && el.id) {
      saveDock(el.id, want);
      const sp = specForDlg(el.id);
      if (sp) saveDock(sp.id, want);
      renderWallTabs();
    }

    if (el.dataset.gcWallTabbed === '1') {
      renderWallTabs();
      return;
    }

    const leftOffset = LEFT_EDGE + 26;
    const rightOffset = RIGHT_EDGE + 26;

    if (el.id === 'gc-lab') {
      const btn = document.getElementById(want === 'left' ? 'gc-lab-dock-l' : 'gc-lab-dock-r');
      if (btn && !btn.classList.contains('on')) btn.click();
      el.style.left = want === 'left' ? (leftOffset + 'px') : 'auto';
      el.style.right = want === 'right' ? (rightOffset + 'px') : 'auto';
      return;
    }

    el.style.transform = 'none';
    if (want === 'left') {
      el.style.left = leftOffset + 'px';
      el.style.right = 'auto';
    } else {
      el.style.right = rightOffset + 'px';
      el.style.left = 'auto';
    }

    const r = el.getBoundingClientRect();
    if (el.id === 'gc-lw-dlg') {
      el.style.top = 'auto';
      el.style.bottom = '34px';
    } else if (r.height > 0) {
      const minTop = 206;
      const maxTop = Math.max(minTop, window.innerHeight - Math.min(r.height, 140) - 34);
      const curTop = Math.max(minTop, Math.min(maxTop, Math.round(r.top)));
      el.style.top = curTop + 'px';
      el.style.bottom = 'auto';
    }

    el.querySelectorAll('[data-gc-snap]').forEach((b) => {
      b.classList.toggle('pri', b.dataset.gcSnap === want);
    });
  }

  function snapNearest(el) {
    if (!isVisible(el)) return;
    const r = el.getBoundingClientRect();
    const mid = r.left + r.width / 2;
    const side = mid < window.innerWidth / 2 ? 'left' : 'right';
    snapDialog(el, side, true);
  }

  function isMinButton(btn) {
    if (!btn || btn.tagName !== 'BUTTON') return false;
    if (/-min$/i.test(btn.id || '')) return true;
    const t = (btn.title || '').toLowerCase();
    return t.includes('minimize');
  }

  function wireDialog(el) {
    if (!el || el._gcDockWired) return;
    el._gcDockWired = true;

    ensurePropsHeader(el);
    ensureUniversalDrag(el);

    if (isVisible(el)) {
      setTimeout(() => { if (isVisible(el)) snapDialog(el, defaultSideFor(el.id), false); }, 20);
    }

    el.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (isMinButton(btn)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        minimizeToWallTab(el);
        return;
      }
      if (btn.dataset.gcSnap) {
        e.preventDefault();
        e.stopPropagation();
        snapDialog(el, btn.dataset.gcSnap, true);
        return;
      }
      if (/-dock-l$/i.test(btn.id || '')) {
        setTimeout(() => snapDialog(el, 'left', true), 15);
      } else if (/-dock-r$/i.test(btn.id || '')) {
        setTimeout(() => snapDialog(el, 'right', true), 15);
      }
    }, true);

    let pointerDownInEl = false;
    let dragged = false;
    let sx = 0, sy = 0;
    el.addEventListener('pointerdown', (e) => {
      pointerDownInEl = true;
      dragged = false;
      sx = e.clientX; sy = e.clientY;
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (pointerDownInEl && e.buttons && (Math.abs(e.clientX - sx) > 5 || Math.abs(e.clientY - sy) > 5)) dragged = true;
    }, true);
    window.addEventListener('pointerup', () => {
      const wasDragged = dragged;
      pointerDownInEl = false;
      dragged = false;
      if (!wasDragged) return;
      if (isVisible(el)) setTimeout(() => snapNearest(el), 15);
    }, true);

    let snapLock = false;
    const mo = new MutationObserver(() => {
      ensurePropsHeader(el);
      if (pointerDownInEl || snapLock || el.dataset.gcWallTabbed === '1') return;
      if (isVisible(el)) {
        const leftTarget = LEFT_EDGE + 26;
        const rightTarget = RIGHT_EDGE + 26;
        const r = el.getBoundingClientRect();
        const nearLeft = Math.abs(r.left - leftTarget) <= 12;
        const nearRight = Math.abs((window.innerWidth - r.right) - rightTarget) <= 12;
        if (!nearLeft && !nearRight) {
          snapLock = true;
          snapDialog(el, getSide(el), false);
          setTimeout(() => { snapLock = false; }, 30);
        }
      }
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  }

  function scanAll() {
    document.querySelectorAll(MANAGED_SEL).forEach(wireDialog);
  }

  const bodyObs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.addedNodes && m.addedNodes.length) { scanAll(); break; }
    }
  });

  function init() {
    injectStylesAndRails();
    scanAll();
    const p = document.getElementById('gc-props-panel');
    if (p && !p._gcInitCollapsed) { p._gcInitCollapsed = true; p.dataset.gcWallTabbed = '1'; }
    renderWallTabs();
    if (document.body) bodyObs.observe(document.body, { childList: true, subtree: false });

    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || !btn.id) return;
      const targetId = OPENER_TO_DLG[btn.id];
      if (targetId && tabbedSet.has(targetId)) {
        expandFromWallTab(targetId);
      }
    }, true);

    window.addEventListener('resize', () => {
      document.querySelectorAll(MANAGED_SEL).forEach((el) => {
        if (isVisible(el)) snapDialog(el, getSide(el), false);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 60);

  window.GeoDock = {
    PERMANENT_TABS,
    snapDialog,
    snapNearest,
    minimizeToWallTab,
    expandFromWallTab,
    renderWallTabs,
    scanAll,
    LEFT_EDGE,
    RIGHT_EDGE,
  };
})();

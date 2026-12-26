/* GeoCraft Animation Studio & Craft Suite Plugin Bridge (js/geom-bridge.js)
 * - Live WLED / Custom Gradient Phase Animation + Looping Animated SVG + 3s WebM Video Export
 * - Direct One-Click Bridges:
 *     * Save to Shared GeoCraft Plugin Asset Library (craft-geocraft-assets: Border / Background / Artwork / Design)
 *     * Send to ABDCraft Borders (localStorage['abdcraft-borders'])
 *     * Send to ClipArt / PressCraft shared browser library */
(function () {
  'use strict';

  const ASSET_KEY = 'craft-geocraft-assets';
  const ABD_KEY = 'abdcraft-borders';
  const CLIP_KEY = 'craft-geocraft-clipart-handoff';

  const getW = () => window.ABD_vector && (window.ABD_vector.state || window.ABD_vector._state);
  const toast = (m) => {
    const t = document.getElementById('gc-toast');
    if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(() => t.classList.remove('show'), 3200);
  };
  const lsGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };

  let animTimer = 0;
  let animOn = false;

  function toggleLiveAnimation(force) {
    animOn = force != null ? !!force : !animOn;
    clearInterval(animTimer);
    animTimer = 0;
    if (animOn) {
      if (window.GeoFilters && !window.GeoFilters.isActive() && window.GeoFilters.applyStackPreset) {
        window.GeoFilters.applyStackPreset('circles2');
      }
      animTimer = setInterval(() => {
        if (!window.GeoFilters || !window.GeoFilters.stack) return;
        window.GeoFilters.stack.forEach((L, idx) => {
          if (L.on) L.phase = ((Number(L.phase) || 0) + (idx % 2 === 0 ? 3 : -2) + 100) % 100;
        });
        window.GeoFilters.renderOverlay();
      }, 90);
      toast('▶ Live WLED Phase Animation ON!');
    } else {
      toast('⏸ Live Animation paused.');
    }
    return animOn;
  }

  function exportAnimatedSvg(baseName) {
    if (!window.GeoExport || !window.GeoExport.buildEnrichedSvg) return toast('Export engine unavailable.');
    const svg = window.GeoExport.buildEnrichedSvg({ includeFilters: true, baseName: baseName || 'geocraft-loop' });
    if (!svg) return;
    const styleBlock = `<style>@keyframes gcHueSpin{0%{filter:hue-rotate(0deg)}100%{filter:hue-rotate(360deg)}}#gc-visual-filters{animation:gcHueSpin 6s linear infinite;transform-origin:center}</style>`;
    const animated = svg.replace(/(<svg[^>]*>)/, `$1${styleBlock}`);
    const fname = (window.GeoExport.slugify ? window.GeoExport.slugify(baseName || 'geocraft-loop') : 'geocraft-loop') + '-animated.svg';
    const blob = new Blob([animated], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`Exported looping Animated SVG (${fname})!`);
  }

  function recordWebmLoop(baseName, seconds = 3) {
    if (typeof MediaRecorder === 'undefined') return toast('WebM MediaRecorder is not supported in this browser.');
    if (!window.GeoExport || !window.GeoExport.buildEnrichedSvg) return;
    const c = document.createElement('canvas');
    c.width = 800; c.height = 800;
    const ctx = c.getContext('2d');
    const stream = c.captureStream(15);
    let rec;
    try { rec = new MediaRecorder(stream, { mimeType: 'video/webm' }); }
    catch (e) { rec = new MediaRecorder(stream); }
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const fname = (window.GeoExport.slugify ? window.GeoExport.slugify(baseName || 'geocraft-loop') : 'geocraft-loop') + '.webm';
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast(`Exported ${seconds}s looping WebM video (${fname})!`);
    };

    toast(`🎬 Recording ${seconds}s WebM loop...`);
    rec.start();
    const totalFrames = Math.max(12, Math.round(seconds * 10));
    let frame = 0;
    const step = () => {
      if (window.GeoFilters && window.GeoFilters.stack) {
        window.GeoFilters.stack.forEach((L, idx) => {
          if (L.on) L.phase = ((Number(L.phase) || 0) + (idx % 2 === 0 ? 5 : -3) + 100) % 100;
        });
        window.GeoFilters.renderOverlay();
      }
      const svgStr = window.GeoExport.buildEnrichedSvg({ includeFilters: true, baseName: baseName || 'geocraft-loop' });
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        frame++;
        if (frame < totalFrames) setTimeout(step, 90);
        else rec.stop();
      };
      img.onerror = () => { rec.stop(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    };
    step();
  }

  function loadAssets() {
    const a = lsGet(ASSET_KEY, []);
    return Array.isArray(a) ? a.filter((x) => x && x.id && x.svg) : [];
  }

  function saveToPluginLibrary(role, baseName) {
    const W = getW();
    if (!W || !window.GeoExport) return null;
    const slug = window.GeoExport.slugify(baseName || 'geocraft-asset');
    const svg = window.GeoExport.buildEnrichedSvg({ includeFilters: true, baseName: slug });
    const md = window.GeoExport.buildMathMarkdown({ baseName: slug, category: role || 'Artwork' });
    const bundle = window.GeoExport.collectMathBundle(W, { baseName: slug, category: role || 'Artwork' });
    const entry = {
      id: 'gca_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      name: baseName || slug,
      slug,
      role: role || 'Artwork',
      savedAt: new Date().toISOString().slice(0, 10),
      artId: bundle.masterArtId,
      bundleId: bundle.bundleRecipeId,
      vb: bundle.exportVB,
      svg,
      md,
    };
    const list = loadAssets().filter((x) => x.slug !== slug || x.role !== entry.role);
    list.unshift(entry);
    lsSet(ASSET_KEY, list.slice(0, 40));
    toast(`Saved "${entry.name}" [${entry.role}] to Shared Craft Plugin Library (${list.length} assets)!`);
    return entry;
  }

  function sendToAbdCraft(baseName) {
    const entry = saveToPluginLibrary('Border', baseName || 'GeoCraft Border');
    if (!entry) return;
    const abd = lsGet(ABD_KEY, []);
    const list = Array.isArray(abd) ? abd : [];
    list.unshift({
      id: entry.id,
      name: entry.name,
      source: 'GeoCraft',
      made: entry.savedAt,
      artId: entry.artId,
      vb: entry.vb,
      svg: entry.svg,
      md: entry.md,
    });
    lsSet(ABD_KEY, list.slice(0, 50));
    toast(`Sent "${entry.name}" directly to ABDCraft Borders library (with math .md & hash)!`);
  }

  function sendToClipArtPressCraft(baseName) {
    const entry = saveToPluginLibrary('Artwork', baseName || 'GeoCraft Clipart');
    if (!entry) return;
    const clip = lsGet(CLIP_KEY, []);
    const list = Array.isArray(clip) ? clip : [];
    list.unshift({
      id: entry.id,
      name: entry.name,
      category: 'GeoCraft Vector Art',
      svg: entry.svg,
      md: entry.md,
      artId: entry.artId,
      savedAt: entry.savedAt,
    });
    lsSet(CLIP_KEY, list.slice(0, 50));
    toast(`Sent "${entry.name}" to ClipArt / PressCraft shared library!`);
  }

  window.GeoBridge = {
    isAnimating: () => animOn,
    toggleLiveAnimation,
    exportAnimatedSvg,
    recordWebmLoop,
    loadAssets,
    saveToPluginLibrary,
    sendToAbdCraft,
    sendToClipArtPressCraft,
  };
})();

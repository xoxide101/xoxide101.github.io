// ABDGCraft: the Paper shaders (@paper-design/shaders, Apache-2.0) as one offline file, with every preset, for people and agents:
//   ABDG_shaders.list → [{ id, label, presets: [names], image: needs a picture }]
//   ABDG_shaders.params(id, preset) → the settings (plain JSON: colours, numbers, shape names)
//   await ABDG_shaders.render(id, params, w, h, { frame, image }) → a canvas (one still frame, any size: it is drawn from the formula)
//   ABDG_shaders.mount(el, id, params, speed) → a live, animated shader filling el ({ set(params), dispose() })
import * as S from './package/dist/index.js';
import PRESETS from './presets.json';
const ENUMS = [S.GrainGradientShapes, S.DitheringShapes, S.DitheringTypes, S.WarpPatterns, S.DotGridShapes, S.GlassDistortionShapes, S.GlassGridShapes, S.LiquidMetalShapes, S.PulsingBorderAspectRatios].filter(Boolean);
const isCol = (v) => typeof v === 'string' && /^(#|rgb|hsl)/i.test(v);
const label = (id) => id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
function uniforms(id, p, image) { const frag = S[PRESETS[id].frag], u = {};
  const MAP = PRESETS[id].map || {};
  for (const [k, v] of Object.entries(p)) { if (k === 'speed' || k === 'frame' || k === 'image') continue; const mp = MAP[k];
    if (mp && mp.e) { const E = S[mp.e] || {}; u[mp.u] = typeof v === 'string' ? (E[v] ?? 0) : v; continue; }
    if (mp && typeof v !== 'string' && !Array.isArray(v)) { u[mp.u] = v; continue; }
    if (k === 'fit') u.u_fit = S.ShaderFitOptions[v] ?? 0;
    else if (Array.isArray(v) && v.every(isCol)) { u['u_' + k] = v.map((c) => S.getShaderColorFromString(c)); u['u_' + k + 'Count'] = v.length; }
    else if (isCol(v)) u['u_' + k] = S.getShaderColorFromString(v);
    else if (typeof v === 'string') { const E = ENUMS.find((e) => v in e); u['u_' + k] = E ? E[v] : 0; }
    else u['u_' + k] = v; }
  if (/u_noiseTexture/.test(frag)) u.u_noiseTexture = S.getShaderNoiseTexture();
  if (/u_image\b/.test(frag)) { u.u_image = image || S.emptyPixel || ''; if (/u_isImage/.test(frag)) u.u_isImage = !!image; }
  if (/u_imageAspectRatio/.test(frag)) u.u_imageAspectRatio = image && image.naturalWidth ? image.naturalWidth / image.naturalHeight : image && image.width ? image.width / image.height : 1;
  return u; }
const ready = (img) => new Promise((ok) => (!img || img.complete ? ok() : (img.onload = img.onerror = () => ok())));
const list = Object.entries(PRESETS).map(([id, v]) => ({ id, label: label(id), presets: v.presets.map((p) => p.name), image: /u_image\b/.test(S[v.frag]) }));
const params = (id, preset) => { const P = PRESETS[id]; if (!P) return null; const p = P.presets.find((x) => x.name === preset) || P.presets[0]; return JSON.parse(JSON.stringify(p.params)); };
async function render(id, p, w = 512, h = w, opt = {}) { const el = document.createElement('div'); el.style.cssText = `position:fixed;left:-${w + 50}px;top:0;width:${w}px;height:${h}px;pointer-events:none`; document.body.append(el);
  const u = uniforms(id, p, opt.image); await ready(u.u_noiseTexture); if (opt.image && typeof opt.image !== 'string') await ready(opt.image);
  const m = new S.ShaderMount(el, S[PRESETS[id].frag], u, { preserveDrawingBuffer: true, premultipliedAlpha: false }, 0, opt.frame ?? p.frame ?? 0, 1, Math.max(w * h, 1));
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(m.canvasElement, 0, 0, w, h); m.dispose(); el.remove(); return c; }
function mount(el, id, p, speed = 1) { const m = new S.ShaderMount(el, S[PRESETS[id].frag], uniforms(id, p), { preserveDrawingBuffer: true }, speed, p.frame || 0);
  return { set: (q) => m.setUniforms(uniforms(id, q)), speed: (s) => m.setSpeed(s), dispose: () => m.dispose(), canvas: m.canvasElement }; }
window.ABDG_shaders = { list, params, render, mount, presets: PRESETS, raw: S };

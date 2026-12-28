// Pull every shader's presets out of the React package (plain data), resolving the sizing spreads from the vanilla package.
import fs from 'fs';
import * as S from './package/dist/index.js';
const dir = './react/package/dist/shaders', out = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(dir + '/' + f, 'utf8'), id = f.replace(/\.js$/, '');
  const list = /([a-zA-Z]+)Presets = \[([^\]]*)\]/.exec(src); if (!list) continue;
  const names = list[2].split(',').map((s) => s.trim()).filter(Boolean), P = [];
  for (const n of names) { const m = new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\n\\});').exec(src); if (!m) continue;
    try { const o = new Function('defaultObjectSizing', 'defaultPatternSizing', 'GrainGradientShapes', 'DitheringShapes', 'DitheringTypes', 'WarpPatterns', 'DotGridShapes', 'GlassDistortionShapes', 'GlassGridShapes', 'LiquidMetalShapes', 'PulsingBorderAspectRatios', 'return ' + m[1])(S.defaultObjectSizing, S.defaultPatternSizing, S.GrainGradientShapes, S.DitheringShapes, S.DitheringTypes, S.WarpPatterns, S.DotGridShapes, S.GlassDistortionShapes, S.GlassGridShapes, S.LiquidMetalShapes, S.PulsingBorderAspectRatios); P.push(o); } catch (e) { console.warn(id, n, e.message); } }
  // which fragment shader belongs to it
  const frag = /import \{[^}]*?(\w+FragmentShader)/.exec(src);
  // how each setting becomes a uniform: renames (size → u_pxSize) and named choices (shape → DitheringShapes[shape])
  const map = {}; for (const m of src.matchAll(/u_(\w+): (\w+)\[(\w+)\]/g)) if (m[2] !== 'ShaderFitOptions') map[m[3]] = { u: 'u_' + m[1], e: m[2] };
  for (const m of src.matchAll(/u_(\w+): (\w+)(?:\s*\?\?[^,\n]*)?,?\n/g)) if (m[2] !== m[1] && /^[a-z]\w*$/.test(m[2]) && !map[m[2]]) map[m[2]] = { u: 'u_' + m[1] };
  for (const [k, v] of Object.entries(map)) if (v.e && !S[v.e]) console.warn('missing enum', id, v.e);
  out[id] = { frag: frag ? frag[1] : null, map, presets: P }; }
fs.writeFileSync('presets.json', JSON.stringify(out, null, 1)); console.log(Object.keys(out).length, 'shaders,', Object.values(out).reduce((a, b) => a + b.presets.length, 0), 'presets');
console.log(Object.entries(out).filter(([, v]) => !v.frag || !S[v.frag]).map(([k]) => k));

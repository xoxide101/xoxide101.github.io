/* ABDGCraft 3D view kit (2027-01-01): the same fine tunes for every 3D view (shelf, books, pots, textures)
   ABDG_view3d.tune(host, S, { box, bounds, floorY }) adds to `host`:
     Turn · Tilt · Shadow dials (little radio knobs: drag round or wheel, 0 at the top, double-click = 0)
     ☑ Shadows · Background (soft, white, black, see-through, colour) · ✨ Light (Light, Warmth, Shadow strength, Softness: zero-centred sliders)
   S = { R, sc, cam, ctl } (three.js renderer, scene, camera, OrbitControls); bounds() = [x0,y0,z0,x1,y1,z1] in metres of what is shown;
   floorY() = the floor height (metres) for the shadow-only floor; box = the element behind the canvas (for the background).
   Returns { apply, cast(obj), on() }: call apply() after the things change; cast(obj) lets an object throw and catch shadows. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', el = (t, a = {}, txt) => { const e = document.createElement(t); Object.assign(e, a); if (txt != null) e.textContent = txt; return e; };
  let css = false; function style() { if (css) return; css = true; document.head.append(el('style', { textContent: `
.v3t{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center}.v3t .dial{display:inline-flex;align-items:center;gap:3px;font:600 12px system-ui;user-select:none}.v3t .dial svg{cursor:grab;touch-action:none}.v3t .dial svg:focus{outline:2px solid #f59e0b;border-radius:50%}.v3t .dial input{width:46px;height:22px;font:600 11px system-ui;border:1px solid #e5e0d6;border-radius:5px;padding:0 3px;color:#6b7280;-moz-appearance:textfield}.v3t .dial input::-webkit-inner-spin-button{opacity:.5}.v3t .dial .deg{font:600 11px system-ui;color:#6b7280;margin-left:-2px}.v3t .dial .z0{height:20px;min-width:20px;padding:0 3px;font:700 12px system-ui;border:1px solid #e5e0d6;border-radius:5px;background:#fff;color:#b45309;cursor:pointer}
.v3t label{display:inline-flex;align-items:center;gap:4px;font:600 12px system-ui}.v3t select,.v3t button{font:600 12px system-ui;height:28px;border:1px solid #d6d0c4;background:#fff;border-radius:6px;padding:0 8px;color:inherit;cursor:pointer}
.v3t .pop{position:relative}.v3t .pan{position:absolute;z-index:8000;top:32px;left:0;background:#fff;border:1px solid #d6d0c4;border-radius:8px;box-shadow:0 8px 24px #0003;padding:8px 10px;display:none;min-width:250px}
.v3t .pan.on{display:block}.v3t .pan label{display:grid;grid-template-columns:96px 1fr 38px;gap:6px;margin:4px 0;font-weight:600}.v3t .pan input[type=range]{width:100%}.v3t .pan output{font:600 11px system-ui;color:#6b7280;text-align:right}` })); }

  // a little round dial: drag round it or wheel; 0 at the top (zero-centred); double-click snaps back to 0
  // a little round dial: drag round it (Shift+drag = fine), wheel = 1° (Shift = 10°), arrow keys when clicked, type the number, ⟲ = back to 0; 0 at the top (zero-centred)
  function dial(host, label, tip, min, max, onInput) { style(); const w = el('span', { className: 'dial', title: tip + ' · Shift+drag = fine · wheel = 1° (Shift = 10°) · click it, then ← → · type a number · ⟲ = 0' }, label), sv = document.createElementNS(NS, 'svg'),
      out = el('input', { type: 'number', min, max, step: 'any', title: 'Type the angle (decimals allowed) and press Enter' }), zero = el('button', { type: 'button', className: 'z0', title: 'Back to 0' }, '⟲');
    sv.setAttribute('width', 30); sv.setAttribute('height', 30); sv.setAttribute('viewBox', '-15 -15 30 30'); sv.setAttribute('tabindex', '0');
    sv.innerHTML = '<circle r="13" fill="#fff" stroke="#b45309" stroke-width="1.5"/><circle r="9.5" fill="#fdf3e7" stroke="#e5e0d6"/><line y1="-14.5" y2="-12" stroke="#92400e" stroke-width="1.5"/><line class="p" y1="-2" y2="-10" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/><circle r="2" fill="#b45309"/>';
    w.append(sv, out, el('span', { className: 'deg' }, '°'), zero); host.append(w); let v = 0; const span = 150, M = Math.max(Math.abs(min), Math.abs(max)), p = sv.querySelector('.p');
    const set = (x, fire) => { v = Math.max(min, Math.min(max, Math.round(x * 10) / 10)); p.setAttribute('transform', `rotate(${(v / M) * span})`); if (document.activeElement !== out) out.value = v; zero.style.visibility = v ? 'visible' : 'hidden'; if (fire) onInput(v); };
    const fromPt = (e) => { const r = sv.getBoundingClientRect(), a = Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI; return Math.max(-span, Math.min(span, a)) / span * M; };
    sv.addEventListener('pointerdown', (e) => { sv.setPointerCapture(e.pointerId); sv.focus(); if (e.shiftKey) { const x0 = e.clientX, y0 = e.clientY, v0 = v; sv.onpointermove = (m) => set(v0 + ((m.clientX - x0) - (m.clientY - y0)) * 0.1, true); return; }   /* fine: 0.1° per pixel */
      set(fromPt(e), true); sv.onpointermove = (m) => set(fromPt(m), true); });
    sv.addEventListener('pointerup', () => { sv.onpointermove = null; }); sv.addEventListener('dblclick', () => set(0, true)); zero.onclick = () => set(0, true);
    sv.addEventListener('wheel', (e) => { e.preventDefault(); set(v + (e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 10 : 1), true); }, { passive: false });
    sv.addEventListener('keydown', (e) => { const st = e.shiftKey ? 10 : e.altKey ? 0.1 : 1, K = e.key; const d = K === 'ArrowRight' || K === 'ArrowUp' ? st : K === 'ArrowLeft' || K === 'ArrowDown' ? -st : null; if (d != null) { e.preventDefault(); e.stopPropagation(); set(v + d, true); } else if (K === 'Home' || K === '0') { e.preventDefault(); e.stopPropagation(); set(0, true); } });
    out.addEventListener('change', () => set(+out.value || 0, true)); out.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { set(+out.value || 0, true); out.blur(); } }); out.addEventListener('blur', () => { out.value = v; });
    set(0, false); return { set, get: () => v }; }

  // a zero-centred slider row (0 in the middle = normal); double-click = 0
  function slider(host, label, tip, onInput) { const l = el('label', { title: tip + ' · 0 = normal · double-click = back to 0' }, label), r = el('input', { type: 'range', min: -100, max: 100, value: 0 }), o = el('output', {}, '0');
    l.append(r, o); host.append(l); const upd = () => { o.textContent = (+r.value > 0 ? '+' : '') + r.value; onInput(+r.value); }; r.addEventListener('input', upd); r.addEventListener('dblclick', () => { r.value = 0; upd(); }); return { get: () => +r.value, set: (v) => { r.value = v; o.textContent = (v > 0 ? '+' : '') + v; } }; }

  function tune(host, S, opt = {}) { style(); const TH = window.THREE, wrap = el('span', { className: 'v3t' }); host.append(wrap);
    const R = S.R, sc = S.sc; R.shadowMap.enabled = true; R.shadowMap.type = TH.PCFShadowMap;
    const sun = new TH.DirectionalLight(0xffffff, 0.9); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sc.add(sun, sun.target);
    const floor = new TH.Mesh(new TH.PlaneGeometry(20, 20), new TH.ShadowMaterial({ opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    let turning = false; const turnView = () => { const t = S.ctl.target, c = S.cam.position, r = c.distanceTo(t), az = DA.get() * Math.PI / 180, e = DT.get() * Math.PI / 180; turning = true; c.set(t.x + Math.cos(e) * Math.sin(az) * r, t.y + Math.sin(e) * r, t.z + Math.cos(e) * Math.cos(az) * r); S.ctl.update(); turning = false; };
    const DA = dial(wrap, 'Turn', 'Turn (horizontal): look from the left or the right · drag round the dial or use the wheel · 0 = straight on · double-click = back to 0', -180, 180, turnView);
    const DT = dial(wrap, 'Tilt', 'Tilt (the angle): look down on it or up at it · 0 = eye level · double-click = back to 0', -45, 85, turnView);
    const DS = dial(wrap, 'Shadow', 'Shadow: swing the light round so the shadows fall the other way · 0 = light from the front left · double-click = back to 0', -180, 180, () => apply());
    S.ctl.addEventListener('change', () => { if (turning) return; const t = S.ctl.target, c = S.cam.position; DA.set(Math.atan2(c.x - t.x, c.z - t.z) * 180 / Math.PI, false); DT.set(Math.asin(Math.max(-1, Math.min(1, (c.y - t.y) / (c.distanceTo(t) || 1)))) * 180 / Math.PI, false); });   // dragging the view keeps the dials in step
    const sh = el('input', { type: 'checkbox', checked: true }), shl = el('label', { title: 'Shadows: a light from above casts soft shadows on the things and the floor' }); shl.append(sh, ' Shadows'); wrap.append(shl); sh.addEventListener('input', () => apply());
    const bg = el('select', { title: 'Behind it (a picture keeps it; see-through saves a PNG with no background)' }), bgc = el('input', { type: 'color', value: '#e8e2d6', title: 'Background colour' }); bgc.style.cssText = 'display:none;width:34px;height:28px;padding:0 2px';
    [['soft', 'soft'], ['#ffffff', 'white'], ['#111111', 'black'], ['none', 'see-through'], ['custom', 'colour…']].forEach(([v, t]) => bg.append(el('option', { value: v }, t))); const bgl = el('label', {}, 'Background '); bgl.append(bg, bgc); wrap.append(bgl);
    [bg, bgc].forEach((x) => x.addEventListener('input', () => apply()));
    // ✨ Light: how the light blends: brightness, warm or cool, shadow strength, softness
    // ☀ Brightness right in the bar (zero-centred: − darker, + lighter; double-click = 0); same value as ✨ Light › Light
    const brl = el('label', { title: 'Brightness: darker (−) or lighter (+) · 0 = normal · double-click = back to 0' }, '☀ '), BR = el('input', { type: 'range', min: -100, max: 100, value: 0 }), BRo = el('output', {}, '0'); BR.style.width = '90px'; BRo.style.cssText = 'font:600 11px system-ui;color:#6b7280;min-width:28px';
    brl.append(BR, BRo); wrap.append(brl); BR.addEventListener('input', () => { SL.light.set(+BR.value); apply(); }); BR.addEventListener('dblclick', () => { BR.value = 0; SL.light.set(0); apply(); });
    const pop = el('span', { className: 'pop' }), lb = el('button', { type: 'button', title: 'Light: brightness, warm or cool light, shadow strength and softness (how the light blends)' }, '✨ Light'), pan = el('div', { className: 'pan' }); pop.append(lb, pan); wrap.append(pop);
    lb.onclick = (e) => { e.stopPropagation(); pan.classList.toggle('on'); }; document.addEventListener('pointerdown', (e) => { if (!pop.contains(e.target)) pan.classList.remove('on'); });
    const SL = { light: slider(pan, 'Light', 'Brighter or darker', () => apply()), warm: slider(pan, 'Warmth', 'Warm (sunny, +) or cool (daylight blue, −) light', () => apply()), dark: slider(pan, 'Shadow strength', 'Darker or lighter shadows', () => apply()), soft: slider(pan, 'Softness', 'Soft, blurry shadow edges (+) or crisp ones (−)', () => apply()) };
    pan.append(el('button', { type: 'button', title: 'Every light setting back to 0', onclick: () => { Object.values(SL).forEach((s) => s.set(0)); apply(); } }, '↺ All back to 0'));
    const mix = (a, b, t) => a.clone().lerp(b, t);
    function apply() { const on = sh.checked, b = opt.bounds ? opt.bounds() : [-0.2, 0, -0.2, 0.2, 0.3, 0.2], c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], s = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2], 0.05);
      const az = (-25 + DS.get()) * Math.PI / 180, rr = s * 0.9 + 0.5; sun.castShadow = on; sun.position.set(c[0] + Math.sin(az) * rr, b[4] + s * 0.6 + 0.6, c[2] + Math.cos(az) * rr); sun.target.position.set(c[0], c[1], c[2]);
      const cm = sun.shadow.camera, q = s * 0.9 + 0.1; cm.left = -q; cm.right = q; cm.top = q; cm.bottom = -q; cm.near = 0.02; cm.far = rr * 3 + s * 3; cm.updateProjectionMatrix();
      const w = SL.warm.get() / 100; sun.color.copy(w >= 0 ? mix(new TH.Color('#ffffff'), new TH.Color('#ffc078'), w) : mix(new TH.Color('#ffffff'), new TH.Color('#b9d2ff'), -w));
      R.toneMappingExposure = 0.8 * Math.pow(2, SL.light.get() / 50);   /* 0 = a touch darker than before (the room light washed wood out); ±100 = ±2 stops */ if (BR.value != SL.light.get()) { BR.value = SL.light.get(); } BRo.textContent = (SL.light.get() > 0 ? '+' : '') + SL.light.get(); if (sc.environment) sc.environmentIntensity = Math.max(0.2, 1 + SL.light.get() / 200); const d = SL.dark.get(); sun.intensity = 0.9 * (1 + d / 250); floor.material.opacity = Math.max(0, Math.min(0.85, 0.22 * Math.pow(2, d / 55)));
      sun.shadow.normalBias = s * 0.003; sun.shadow.bias = -0.0002;   /* bias scaled to the thing: a fixed 20 mm lifted the floor above a low dish’s foot and cut a hole in its shadow */
      sun.shadow.radius = Math.max(0.5, 2.5 * Math.pow(2, SL.soft.get() / 35)); sun.shadow.blurSamples = 16;
      floor.visible = on; floor.position.set(c[0], opt.floorY ? opt.floorY() : b[1], c[2]); sc.traverse((o) => { if (o.isMesh && o !== floor && o.userData.v3cast !== false) { o.castShadow = on; o.receiveShadow = on; } });
      const v = bg.value, box = opt.box; bgc.style.display = v === 'custom' ? '' : 'none';
      if (box) box.style.background = v === 'soft' ? '' : v === 'none' ? 'repeating-conic-gradient(#e7e7e7 0 25%, #fff 0 50%) 0 0/16px 16px' : v === 'custom' ? bgc.value : v;
      if (v === 'soft' || v === 'none') R.setClearColor(0x000000, 0); else R.setClearColor(v === 'custom' ? bgc.value : v, 1); }
    return { apply, on: () => sh.checked, cast: (o) => { const on = sh.checked; o.traverse ? o.traverse((m) => { if (m.isMesh) { m.castShadow = on; m.receiveShadow = on; } }) : null; }, dials: { turn: DA, tilt: DT, shadow: DS }, light: SL }; }

  window.ABDG_view3d = { tune, dial, slider };
})();

/* ABDGCraft SIZES (2027-01-01): one list of output sizes for every page, so a background, texture or picture can be
   made exactly right for a screen, a phone, a post, a shop listing or a print at any DPI.
   Values:  tile:N (square, px) · px:WxH (screens and posts, px) · in: / mm: / cm: / pt:WxH (print, × DPI; any custom size, the way PressCraft takes page sizes)
     ABDG_sizes.groups               → [[group name, [[value, label], …]], …]
     ABDG_sizes.fill(select, keep?)  → fills a <select> with every size (keeps the value it had when it is still there)
     ABDG_sizes.dpiFill(select)      → fills a <select> with the DPI steps (300 picked)
     ABDG_sizes.spec(value, dpi, turn) → { w, h, dpi, label, inches, print, capped }   turn = swap portrait/landscape
   Browsers draw at most 16384 px a side (and about 268 million pixels): bigger sizes are scaled down to fit and say so.
   For print beyond that, save the SVG: it is exact at any DPI. */
(function () {
  'use strict';
  const G = [
    ['PressCraft pages (× DPI)', [['in:8.5x11', 'Letter 8.5 × 11″'], ['in:8.5x14', 'Legal 8.5 × 14″'], ['in:11x17', 'Tabloid 11 × 17″'], ['in:17x22', 'Broadsheet 17 × 22″'], ['in:5.5x8.5', 'Half letter 5.5 × 8.5″'],
      ['mm:210x297', 'A4 210 × 297 mm'], ['mm:297x420', 'A3 297 × 420 mm'], ['mm:148x210', 'A5 148 × 210 mm'], ['in:5x7', 'Greeting card 5 × 7″'], ['in:6x4', 'Postcard 6 × 4″'], ['in:3.5x2', 'Business card 3.5 × 2″'],
      ['mm:120x120', 'CD / DVD label 120 × 120 mm'], ['in:6x9', 'Book 6 × 9″'], ['in:8.5x5.5', 'Brochure panel 8.5 × 5.5″'], ['in:24x72', 'Banner 2 × 6 ft'], ['in:11x8.5', 'Certificate 11 × 8.5″']]],
    ['Square tiles (seamless)', [['tile:512', 'Tile 512 × 512'], ['tile:1024', 'Tile 1024 × 1024'], ['tile:2048', 'Tile 2048 × 2048'], ['tile:4096', 'Tile 4096 × 4096'], ['tile:8192', 'Tile 8192 × 8192']]],
    ['Monitors', [['px:1280x720', 'HD 720p · 1280 × 720'], ['px:1366x768', 'Laptop HD · 1366 × 768'], ['px:1440x900', 'WXGA+ · 1440 × 900'], ['px:1600x900', 'HD+ · 1600 × 900'],
      ['px:1920x1080', 'Full HD 1080p · 1920 × 1080'], ['px:1920x1200', 'WUXGA 16:10 · 1920 × 1200'], ['px:2560x1080', 'Ultrawide 21:9 · 2560 × 1080'], ['px:2560x1440', 'QHD 1440p · 2560 × 1440'],
      ['px:2560x1600', 'WQXGA 16:10 · 2560 × 1600'], ['px:3440x1440', 'Ultrawide QHD · 3440 × 1440'], ['px:3840x1600', 'Ultrawide 24:10 · 3840 × 1600'], ['px:3840x2160', '4K UHD · 3840 × 2160'],
      ['px:4096x2160', 'Cinema 4K (DCI) · 4096 × 2160'], ['px:5120x1440', 'Super ultrawide 32:9 · 5120 × 1440'], ['px:5120x2160', '5K2K ultrawide · 5120 × 2160'], ['px:5120x2880', '5K · 5120 × 2880'],
      ['px:6016x3384', '6K · 6016 × 3384'], ['px:7680x2160', 'Dual 4K 32:9 · 7680 × 2160'], ['px:7680x4320', '8K UHD · 7680 × 4320']]],
    ['Laptops (high-DPI screens)', [['px:2880x1800', '15″ laptop · 2880 × 1800'], ['px:3024x1964', '14″ laptop · 3024 × 1964'], ['px:3456x2234', '16″ laptop · 3456 × 2234'], ['px:2560x1664', '13″ laptop · 2560 × 1664'], ['px:2256x1504', '3:2 laptop · 2256 × 1504'], ['px:2880x1920', '3:2 laptop · 2880 × 1920']]],
    ['Phones and tablets', [['px:1080x1920', 'Phone FHD · 1080 × 1920'], ['px:1080x2400', 'Phone 20:9 · 1080 × 2400'], ['px:1170x2532', 'Phone 6.1″ · 1170 × 2532'], ['px:1290x2796', 'Phone 6.7″ · 1290 × 2796'],
      ['px:1440x3200', 'Phone QHD+ · 1440 × 3200'], ['px:2176x1812', 'Folding phone, open · 2176 × 1812'], ['px:1640x2360', 'Tablet 10.9″ · 1640 × 2360'], ['px:2048x2732', 'Tablet 12.9″ · 2048 × 2732'], ['px:2560x1600', 'Tablet 16:10 · 2560 × 1600']]],
    ['Posts, video and shop listings', [['px:1080x1080', 'Square post · 1080 × 1080'], ['px:1080x1350', 'Portrait post 4:5 · 1080 × 1350'], ['px:1080x1920', 'Story / short video 9:16 · 1080 × 1920'],
      ['px:1200x630', 'Link preview card · 1200 × 630'], ['px:1500x500', 'Profile header 3:1 · 1500 × 500'], ['px:2560x1440', 'Channel banner · 2560 × 1440'], ['px:1920x1080', 'Video 16:9 · 1920 × 1080'],
      ['px:2000x2000', 'Shop listing square · 2000 × 2000'], ['px:3000x2250', 'Shop listing 4:3 · 3000 × 2250'], ['px:2000x3000', 'Pin 2:3 · 2000 × 3000']]],
    ['Print, inches (× DPI)', [['in:4x6', '4 × 6″ photo'], ['in:5x7', '5 × 7″ card'], ['in:8x10', '8 × 10″'], ['in:8.5x11', 'US Letter 8.5 × 11″'], ['in:8.5x14', 'US Legal 8.5 × 14″'], ['in:11x14', '11 × 14″'],
      ['in:11x17', 'Tabloid 11 × 17″'], ['in:16x20', '16 × 20″'], ['in:18x24', '18 × 24″ poster'], ['in:24x36', '24 × 36″ poster'], ['in:6x6', '6 × 6″ square'], ['in:8x8', '8 × 8″ square'], ['in:12x12', '12 × 12″ scrapbook'],
      ['in:6x9', '6 × 9″ book'], ['in:6x4', '6 × 4″ postcard'], ['in:3.5x2', '3.5 × 2″ business card'], ['in:2x2', '2 × 2″ sticker'], ['in:3x3', '3 × 3″ sticker']]],
    ['Print, millimetres (× DPI)', [['mm:105x148', 'A6 105 × 148 mm'], ['mm:148x210', 'A5 148 × 210 mm'], ['mm:210x297', 'A4 210 × 297 mm'], ['mm:297x420', 'A3 297 × 420 mm'], ['mm:420x594', 'A2 420 × 594 mm'], ['mm:594x841', 'A1 594 × 841 mm'], ['mm:85x55', 'Card 85 × 55 mm']]]];
  const DPI = [72, 96, 150, 200, 300, 350, 600, 1200, 2400], MAX = 16384, AREA = 268e6;
  function spec(v, dpi, turn) {
    const [k, s] = String(v || 'tile:1024').split(':'), d = +dpi || 300; let [a, b] = String(s).split('x').map(Number); if (k === 'tile') b = a;
    const inch = { in: 1, mm: 25.4, cm: 2.54, pt: 72 }[k] || 1, print = k in { in: 1, mm: 1, cm: 1, pt: 1 }; if (turn && k !== 'tile') [a, b] = [b, a];
    let w = print ? Math.round(a / inch * d) : a, h = print ? Math.round(b / inch * d) : b, capped = false;
    const f = Math.min(1, MAX / Math.max(w, h), Math.sqrt(AREA / (w * h))); if (f < 1) { w = Math.floor(w * f); h = Math.floor(h * f); capped = true; }
    const lab = (G.flatMap((g) => g[1]).find((x) => x[0] === v) || [v, `Custom ${a} × ${b} ${k === 'in' ? '″' : k}`])[1];
    return { w, h, dpi: print ? d : 96, label: lab + (turn && k !== 'tile' ? ' (turned)' : ''), inches: print ? [+(a / inch).toFixed(2), +(b / inch).toFixed(2)] : [+(w / d).toFixed(2), +(h / d).toFixed(2)], print, capped, tile: k === 'tile', key: `${w}x${h}${print ? '-' + d + 'dpi' : ''}` };
  }
  function fill(sel, keep = true) { const was = keep && sel.value; sel.innerHTML = G.map(([g, L]) => `<optgroup label="${g}">${L.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</optgroup>`).join(''); if (was && [...sel.options].some((o) => o.value === was)) sel.value = was; return sel; }
  function dpiFill(sel, pick = 300) { sel.innerHTML = DPI.map((d) => `<option value="${d}"${d === pick ? ' selected' : ''}>${d} DPI</option>`).join(''); return sel; }
  // custom(w, h, unit) → a size value for any page: unit in · mm · cm · pt (print × DPI) or px
  const custom = (w, h, unit = 'in') => `${unit}:${+w}x${+h}`;
  window.ABDG_sizes = { groups: G, dpi: DPI, max: MAX, spec, fill, dpiFill, custom };
})();

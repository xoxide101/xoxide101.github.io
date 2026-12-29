/* ABDGCraft brush & pattern formats (2026-12-28): open, import and save brushes and patterns from every common painting app, in the
   browser (no server). Everything becomes the same record My brushes already keeps (abd-brushlib.js), so a Photoshop brush, a GIMP
   brush or a Procreate brush all show up in the same "Lines over" lists; patterns become pictures (Textures › Open pictures).

   OPEN   Procreate .brushset/.brush (abd-procreate.js) · Photoshop .abr (v1, v2, v6–v10, with the patterns inside) and .pat ·
          GIMP .gbr .gih .vbr .pat · MyPaint .myb · Krita .kpp .bundle · Clip Studio .sut (the pictures inside) ·
          anything else (Corel, Affinity, Illustrator libraries, PaintShop Pro…): the PICTURE FINDER lifts out every PNG / JPEG / BMP
          stored inside, so their tips and textures can still be used. Zips are opened and everything in them read.
   SAVE   .gbr .gih .vbr · GIMP .pat · Photoshop .abr (v2, sampled) and .pat · MyPaint .myb · Krita .bundle (+ .kpp) · Procreate .brushset
          (Clip Studio, Corel, Affinity and Illustrator keep closed formats: open only).

   For people and agents:  await ABDG_brushfmt.open(file) → { brushes: [...brush records], patterns: [{ name, w, h, rgba, png }] , notes }
                           await ABDG_brushfmt.save(format, { brushes, patterns, name }) → Blob      ABDG_brushfmt.formats → the table
   core.* (pure, no browser): the byte readers and writers, each works on { w, h, rgba } (Uint8Array, 4 bytes a pixel). */
(function (G) {
  'use strict';
  // ------------------------------------------------------------------ bytes
  const te = new TextEncoder(), td = new TextDecoder();
  class R {   // a big-endian reader (Photoshop, GIMP and Krita write big-endian)
    constructor(u8, le) { this.u = u8; this.d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); this.p = 0; this.le = !!le; }
    get left() { return this.u.length - this.p; }
    u8() { return this.u[this.p++]; } i16() { const v = this.d.getInt16(this.p, this.le); this.p += 2; return v; } u16() { const v = this.d.getUint16(this.p, this.le); this.p += 2; return v; }
    i32() { const v = this.d.getInt32(this.p, this.le); this.p += 4; return v; } u32() { const v = this.d.getUint32(this.p, this.le); this.p += 4; return v; }
    bytes(n) { const v = this.u.subarray(this.p, this.p + n); this.p += n; return v; } ascii(n) { return String.fromCharCode(...this.bytes(n)); } skip(n) { this.p += n; }
    ustr() { const n = this.u32(); let s = ''; for (let i = 0; i < n; i++) { const c = this.u16(); if (c) s += String.fromCharCode(c); } return s; }   // Photoshop unicode string
    pstr() { const n = this.u8(); return this.ascii(n); }
  }
  class W {   // a growing big-endian writer
    constructor() { this.a = []; this.n = 0; }
    push(u8) { this.a.push(u8); this.n += u8.length; return this; }
    u8(v) { return this.push(Uint8Array.of(v & 255)); } u16(v) { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v & 65535); return this.push(b); } i16(v) { const b = new Uint8Array(2); new DataView(b.buffer).setInt16(0, v); return this.push(b); }
    u32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0); return this.push(b); } i32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v); return this.push(b); }
    ascii(s) { return this.push(Uint8Array.from(s, (c) => c.charCodeAt(0) & 255)); } ustr(s) { this.u32(s.length + 1); for (const ch of s + '\0') this.i16(ch.charCodeAt(0)); return this; }
    out() { const o = new Uint8Array(this.n); let p = 0; for (const x of this.a) { o.set(x, p); p += x.length; } return o; }
  }
  const u8of = async (src) => (src instanceof Uint8Array ? src : src instanceof ArrayBuffer ? new Uint8Array(src) : new Uint8Array(await src.arrayBuffer()));
  const ext = (name) => (/\.([a-z0-9]+)$/i.exec(name || '') || [0, ''])[1].toLowerCase();
  const base = (name) => String(name || 'brush').replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]+$/i, '');
  // a grey "paint amount" mask (255 = full paint) → black paint on see-through, the way every app means it
  const maskToRGBA = (w, h, m) => { const o = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { o[i * 4 + 3] = m[i]; } return { w, h, rgba: o }; };
  const rgbaToMask = (img) => { const { w, h, rgba } = img, m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const a = rgba[i * 4 + 3], l = 0.3 * rgba[i * 4] + 0.59 * rgba[i * 4 + 1] + 0.11 * rgba[i * 4 + 2]; m[i] = Math.round(a * (1 - l / 255)); } return m; };
  // ---------------------------------------------------------------- PackBits (Photoshop's run-length packing)
  function unpack(r, n) { const o = new Uint8Array(n); let k = 0; while (k < n && r.left > 0) { let c = r.u8(); if (c > 127) c -= 256;
      if (c >= 0) { for (let i = 0; i <= c && k < n; i++) o[k++] = r.u8(); } else if (c !== -128) { const v = r.u8(); for (let i = 0; i < 1 - c && k < n; i++) o[k++] = v; } } return o; }
  function pack(row) { const out = []; let i = 0; while (i < row.length) { let j = i; while (j + 1 < row.length && row[j + 1] === row[i] && j - i < 127) j++;
      if (j > i) { out.push(257 - (j - i + 1) & 255, row[i]); i = j + 1; continue; } let k = i; while (k < row.length && k - i < 128 && !(k + 1 < row.length && row[k + 1] === row[k])) k++; if (k === i) k = i + 1;
      out.push(k - i - 1, ...row.subarray(i, k)); i = k; } return Uint8Array.from(out); }
  // ---------------------------------------------------------------- zip (read: stored + deflate; write: stored)
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = -1; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const inflate = async (raw) => new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const deflateZ = async (raw) => new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  async function unzip(u8) { const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
    const n = d.getUint16(e + 10, true); let p = d.getUint32(e + 16, true); const out = [];
    for (let i = 0; i < n && p + 46 <= u8.length; i++) { if (d.getUint32(p, true) !== 0x02014b50) break; const meth = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), lo = d.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl; if (name.endsWith('/')) continue;
      const lnl = d.getUint16(lo + 26, true), lxl = d.getUint16(lo + 28, true), raw = u8.subarray(lo + 30 + lnl + lxl, lo + 30 + lnl + lxl + cs);
      out.push({ name, get: async () => (meth === 0 ? raw : meth === 8 ? inflate(raw) : null) }); }
    return out; }
  function zip(files) { const w = new W(), cd = new W(); let off = 0;
    for (const f of files) { const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : f.data, c = crc32(data);
      const lh = new W().push(le32(0x04034b50)).push(Uint8Array.of(20, 0, 0, 8, 0, 0, 0, 0, 0, 0)).push(le32(c)).push(le32(data.length)).push(le32(data.length)).push(le16(name.length)).push(le16(0)).push(name).out();
      w.push(lh).push(data);
      cd.push(le32(0x02014b50)).push(Uint8Array.of(20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0, 0)).push(le32(c)).push(le32(data.length)).push(le32(data.length)).push(le16(name.length)).push(new Uint8Array(12)).push(le32(off)).push(name);
      off += lh.length + data.length; }
    const c = cd.out(); w.push(c).push(le32(0x06054b50)).push(new Uint8Array(4)).push(le16(files.length)).push(le16(files.length)).push(le32(c.length)).push(le32(off)).push(le16(0));
    return w.out(); }
  function le32(v) { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0, true); return b; } function le16(v) { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v, true); return b; }
  // ================================================================ GIMP
  function readGBR(u8, at = 0) { const r = new R(u8); r.p = at; const hs = r.u32(), ver = r.u32(), w = r.u32(), h = r.u32(), bytes = r.u32();
    let spacing = 25, name = ''; if (ver === 1) { name = td.decode(u8.subarray(at + 20, at + hs)).replace(/\0.*$/, ''); } else { const magic = r.ascii(4); if (magic !== 'GIMP') throw new Error('not a GIMP brush'); spacing = r.u32(); name = td.decode(u8.subarray(at + 28, at + hs)).replace(/\0[\s\S]*$/, ''); }
    r.p = at + hs; const px = r.bytes(w * h * bytes); let img;
    if (bytes === 1) img = maskToRGBA(w, h, px); else { const o = new Uint8Array(w * h * 4); o.set(px.subarray(0, w * h * 4)); img = { w, h, rgba: o }; }
    return { name: name || 'GIMP brush', spacing: spacing / 100, img, end: r.p }; }
  function writeGBR(name, img, spacing = 0.25, colour = false) { const nm = te.encode((name || 'brush') + '\0'), hs = 28 + nm.length, w = new W();
    w.u32(hs).u32(2).u32(img.w).u32(img.h).u32(colour ? 4 : 1).ascii('GIMP').u32(Math.round(spacing * 100)).push(nm).push(colour ? img.rgba : rgbaToMask(img)); return w.out(); }
  function readGIH(u8) { let p = 0; const line = () => { const s = p; while (p < u8.length && u8[p] !== 10) p++; return td.decode(u8.subarray(s, p++)); };
    const name = line(), params = line(), out = []; while (p < u8.length - 28) { const b = readGBR(u8, p); out.push(b); p = b.end; } return { name, params, cells: out }; }
  function writeGIH(name, imgs, spacing) { const head = te.encode(`${name}\n${imgs.length} ncells:${imgs.length} cellwidth:${imgs[0].w} cellheight:${imgs[0].h} step:${imgs.length} dim:1 cols:1 rows:1 placement:constant rank0:${imgs.length} sel0:random\n`);
    const w = new W().push(head); imgs.forEach((im, i) => w.push(writeGBR(name + ' ' + (i + 1), im, spacing))); return w.out(); }
  function readVBR(text) { const L = text.split(/\r?\n/); if (!/^GIMP-VBR/.test(L[0])) throw new Error('not a GIMP shaped brush'); const v15 = /1\.5/.test(L[1]);
    const o = { name: L[2], spacing: +L[3] / 100, radius: +L[v15 ? 6 : 4], hardness: +L[v15 ? 7 : 5], aspect: +L[v15 ? 8 : 6], angle: +L[v15 ? 9 : 7], shape: v15 ? L[4] : 'circle', spikes: v15 ? +L[5] : 2 }; return o; }
  const writeVBR = (p) => `GIMP-VBR\n1.0\n${p.name}\n${Math.round((p.spacing ?? 0.2) * 100)}\n${(p.radius ?? 10).toFixed(6)}\n${(p.hardness ?? 1).toFixed(6)}\n${(p.aspect ?? 1).toFixed(6)}\n${(p.angle ?? 0).toFixed(6)}\n`;
  function readGPAT(u8, at = 0) { const r = new R(u8); r.p = at; const hs = r.u32(), ver = r.u32(), w = r.u32(), h = r.u32(), bytes = r.u32(); if (r.ascii(4) !== 'GPAT') throw new Error('not a GIMP pattern');
    const name = td.decode(u8.subarray(at + 24, at + hs)).replace(/\0[\s\S]*$/, ''); r.p = at + hs; const px = r.bytes(w * h * bytes), o = new Uint8Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { if (bytes <= 2) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = px[i * bytes]; o[i * 4 + 3] = bytes === 2 ? px[i * 2 + 1] : 255; } else { o[i * 4] = px[i * bytes]; o[i * 4 + 1] = px[i * bytes + 1]; o[i * 4 + 2] = px[i * bytes + 2]; o[i * 4 + 3] = bytes === 4 ? px[i * 4 + 3] : 255; } }
    return { name: name || 'GIMP pattern', img: { w, h, rgba: o }, ver }; }
  function writeGPAT(name, img) { const nm = te.encode((name || 'pattern') + '\0'), w = new W(); w.u32(24 + nm.length).u32(1).u32(img.w).u32(img.h).u32(4).ascii('GPAT').push(nm).push(img.rgba); return w.out(); }
  // ================================================================ Photoshop
  // one picture stored as channels inside a "virtual memory array list" (patterns): rect, then per channel: written?, length, depth, rect, depth, compression, data
  function readVMAL(r, w, h, nColour) { r.u32(); const len = r.u32(), end = r.p + len; r.skip(16); const nch = r.u32(), chans = [];
    for (let i = 0; i < nch + 2 && r.p < end; i++) { const written = r.u32(); if (!written) continue; const clen = r.u32(); if (!clen) continue; const cend = r.p + clen; r.u32(); const t = r.i32(), l = r.i32(), b = r.i32(), rt = r.i32(), depth = r.i16(), comp = r.u8(); const cw = rt - l, ch = b - t;
      let data; if (comp === 1) { const counts = []; for (let y = 0; y < ch; y++) counts.push(r.u16()); data = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) { const rowEnd = r.p + counts[y]; data.set(unpack(r, cw), y * cw); r.p = rowEnd; } }
      else data = r.bytes(cw * ch * (depth === 16 ? 2 : 1)).slice(); if (depth === 16) { const d8 = new Uint8Array(cw * ch); for (let k = 0; k < d8.length; k++) d8[k] = data[k * 2]; data = d8; }
      chans.push({ w: cw, h: ch, data }); r.p = cend; }
    r.p = end; const o = new Uint8Array(w * h * 4), C = chans.filter((c) => c.w === w && c.h === h);
    for (let i = 0; i < w * h; i++) { if (nColour === 1 || C.length < 3) { const v = C[0] ? C[0].data[i] : 0; o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; } else { o[i * 4] = C[0].data[i]; o[i * 4 + 1] = C[1].data[i]; o[i * 4 + 2] = C[2].data[i]; }
      const a = C[nColour === 1 ? 1 : 3]; o[i * 4 + 3] = a ? a.data[i] : 255; }
    return { w, h, rgba: o }; }
  function readPATitems(r, end) { const out = [];
    while (r.p + 12 < end) { const ver = r.u32(); if (ver !== 1) break; const mode = r.u32(), h = r.u16(), w = r.u16(), name = r.ustr(); r.pstr(); let pal = null; if (mode === 2) pal = r.bytes(768);
      const img = readVMAL(r, w, h, mode === 1 || mode === 2 ? 1 : 3); if (pal) for (let i = 0; i < w * h; i++) { const k = img.rgba[i * 4] * 3; img.rgba[i * 4] = pal[k]; img.rgba[i * 4 + 1] = pal[k + 1]; img.rgba[i * 4 + 2] = pal[k + 2]; }
      out.push({ name: name || 'Pattern ' + (out.length + 1), img }); }
    return out; }
  function readPAT(u8) { const r = new R(u8); if (r.ascii(4) !== '8BPT') throw new Error('not a Photoshop pattern file'); r.u16(); const n = r.u32(); return readPATitems(r, u8.length).slice(0, n); }
  function vmal(img, alpha) { const w = new W(), chans = [0, 1, 2].concat(alpha ? [3] : []), body = new W();
    for (const c of chans) { const ch = new Uint8Array(img.w * img.h); for (let i = 0; i < ch.length; i++) ch[i] = img.rgba[i * 4 + c];
      const cw = new W().u32(8).i32(0).i32(0).i32(img.h).i32(img.w).i16(8).u8(0).push(ch).out(); body.u32(1).u32(cw.length).push(cw); }
    // (the user-mask and sheet-mask slots are written as "not written")
    if (!alpha) body.u32(0); body.u32(0); const b = body.out();
    w.u32(3).u32(b.length + 20).i32(0).i32(0).i32(img.h).i32(img.w).u32(24).push(b); return w.out(); }
  function writePAT(items) { const w = new W().ascii('8BPT').i16(1).u32(items.length);
    items.forEach((it, i) => { const id = '00000000-0000-0000-0000-' + String(i + 1).padStart(12, '0'); w.u32(1).u32(3).i16(it.img.h).i16(it.img.w).ustr(it.name || 'Pattern').u8(id.length).ascii(id).push(vmal(it.img, true)); }); return w.out(); }
  // ABR: brushes (v1/v2 inline; v6–v10 in 8BIM blocks: samp = brush tips, patt = patterns, desc = settings)
  function readABR(u8) { const r = new R(u8), ver = r.u16(), out = { brushes: [], patterns: [], ver };
    if (ver === 1 || ver === 2) { const n = r.u16();
      for (let i = 0; i < n && r.left > 6; i++) { const type = r.u16(), size = r.u32(), end = r.p + size;
        if (type === 1) { r.u32(); const spacing = r.u16(); let name = ''; if (ver === 2) name = r.ustr(); const dia = r.u16(), round = r.u16(), ang = r.i16(), hard = r.u16(); out.brushes.push({ name: name || 'Round ' + dia, computed: { diameter: dia, roundness: round / 100, angle: ang, hardness: hard / 100 }, spacing: spacing / 100 }); }
        else if (type === 2) { r.u32(); const spacing = r.u16(); let name = ''; if (ver === 2) name = r.ustr(); r.u8(); r.skip(8); const t = r.i32(), l = r.i32(), b = r.i32(), rt = r.i32(), depth = r.u16(), comp = r.u8(), w = rt - l, h = b - t;
          out.brushes.push({ name: name || 'Brush ' + (i + 1), spacing: spacing / 100, img: maskToRGBA(w, h, sampled(r, w, h, depth, comp)) }); }
        r.p = end; }
      return out; }
    if (ver >= 6 && ver <= 10) { const sub = r.u16();
      while (r.left > 12) { if (r.ascii(4) !== '8BIM') break; const key = r.ascii(4); let len = r.u32(); const end = r.p + len;
        if (key === 'samp') { while (r.p + 4 < end) { const bs = r.u32(), bend = r.p + bs + ((4 - (bs % 4)) % 4); try { r.skip(sub === 1 ? 47 : 301); const t = r.i32(), l = r.i32(), b = r.i32(), rt = r.i32(), depth = r.u16(), comp = r.u8(), w = rt - l, h = b - t;
              if (w > 0 && h > 0 && w < 10000 && h < 10000) out.brushes.push({ name: 'Brush ' + (out.brushes.length + 1), spacing: 0.25, img: maskToRGBA(w, h, sampled(r, w, h, depth, comp)) }); } catch (e) { /* a broken sample: skip it */ } r.p = bend; } }
        else if (key === 'patt') { try { const sub8 = new R(u8); sub8.p = r.p; out.patterns.push(...readPATitems(sub8, end).map((p) => p)); } catch (e) { /* skip */ } }
        else if (key === 'desc') { try { out.names = descNames(u8.subarray(r.p, end)); } catch (e) { /* names are a nicety */ } }
        r.p = end; for (let k = 0; k < 4 && r.left > 4 && String.fromCharCode(...u8.subarray(r.p, r.p + 4)) !== '8BIM'; k++) r.p++; }
      if (out.names) out.names.forEach((n, i) => { if (out.brushes[i] && n) out.brushes[i].name = n; });
      return out; }
    throw new Error('Photoshop brush version ' + ver + ' is not one we know'); }
  function sampled(r, w, h, depth, comp) { const bpp = depth === 16 ? 2 : 1; let data;
    if (comp === 1) { const counts = []; for (let y = 0; y < h; y++) counts.push(r.u16()); data = new Uint8Array(w * h * bpp); for (let y = 0; y < h; y++) { const e = r.p + counts[y]; data.set(unpack(r, w * bpp), y * w * bpp); r.p = e; } }
    else data = r.bytes(w * h * bpp).slice();
    if (bpp === 2) { const d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = data[i * 2]; return d; } return data; }
  // brush names from the settings block: every 'Nm  ' text field, in order (one per brush in most files)
  function descNames(u8) { const out = []; for (let i = 0; i + 12 < u8.length; i++) if (u8[i] === 0x4e && u8[i + 1] === 0x6d && u8[i + 2] === 0x20 && u8[i + 3] === 0x20 && u8[i + 4] === 0x54 && u8[i + 5] === 0x45 && u8[i + 6] === 0x58 && u8[i + 7] === 0x54) {
      const r = new R(u8); r.p = i + 8; try { out.push(r.ustr()); } catch (e) { /* */ } } return out; }
  function writeABR(brushes) { const w = new W().u16(2).u16(brushes.length);
    for (const b of brushes) { const m = rgbaToMask(b.img), body = new W().u32(0).u16(Math.round((b.spacing ?? 0.25) * 100)).ustr(b.name || 'Brush').u8(1).push(new Uint8Array(8)).i32(0).i32(0).i32(b.img.h).i32(b.img.w).u16(8).u8(1);
      const rows = []; for (let y = 0; y < b.img.h; y++) rows.push(pack(m.subarray(y * b.img.w, (y + 1) * b.img.w))); rows.forEach((rw) => body.u16(rw.length)); rows.forEach((rw) => body.push(rw));
      const bb = body.out(); w.u16(2).u32(bb.length).push(bb); } return w.out(); }
  // ================================================================ MyPaint (.myb: JSON in v3, "setting value" lines in v2)
  function readMYB(text) { let S = {};
    try { const j = JSON.parse(text); for (const [k, v] of Object.entries(j.settings || {})) S[k] = v.base_value; } catch (e) { for (const line of text.split(/\r?\n/)) { const m = /^(\w+)\s+([-\d.]+)/.exec(line); if (m && m[1] !== 'version') S[m[1]] = +m[2]; } }
    return { radius: Math.exp(S.radius_logarithmic ?? 2), hardness: S.hardness ?? 0.8, opacity: S.opaque ?? 1, spacing: 1 / Math.max(0.2, (S.dabs_per_actual_radius ?? 2) + (S.dabs_per_basic_radius ?? 0)), aspect: S.elliptical_dab_ratio ?? 1, angle: S.elliptical_dab_angle ?? 90, jitter: S.offset_by_random ?? 0, smudge: S.smudge ?? 0, settings: S }; }
  const writeMYB = (p) => JSON.stringify({ comment: 'Made in ABDGCraft', group: '', parent_brush_name: '', version: 3, settings: Object.fromEntries(Object.entries({ radius_logarithmic: Math.log(Math.max(0.2, p.radius ?? 3)), hardness: p.hardness ?? 0.8, opaque: p.opacity ?? 1, dabs_per_actual_radius: 1 / Math.max(0.05, p.spacing ?? 0.25), elliptical_dab_ratio: p.aspect ?? 1, elliptical_dab_angle: p.angle ?? 90, offset_by_random: p.jitter ?? 0, opaque_multiply: 0, color_h: 0, color_s: 0, color_v: 0 }).map(([k, v]) => [k, { base_value: v, inputs: k === 'opaque_multiply' ? { pressure: [[0, 0], [1, 1]] } : {} }])) }, null, 2);
  // ================================================================ Krita (.kpp = a PNG picture with the preset as XML in a text chunk)
  function pngText(u8) { const out = {}; let p = 8; const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    while (p + 8 < u8.length) { const len = d.getUint32(p), type = String.fromCharCode(...u8.subarray(p + 4, p + 8)), data = u8.subarray(p + 8, p + 8 + len);
      if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') { const z = data.indexOf(0), key = td.decode(data.subarray(0, z)); out[key] = { type, data: data.subarray(z + 1) }; } p += 12 + len; } return out; }
  async function textOf(chunk) { if (!chunk) return ''; const { type, data } = chunk; if (type === 'tEXt') return td.decode(data);
    if (type === 'zTXt') return td.decode(await deflateZ(data.subarray(1)));
    const cflag = data[0]; let p = 2; for (let k = 0; k < 2; k++) { while (data[p]) p++; p++; } return cflag ? td.decode(await deflateZ(data.subarray(p))) : td.decode(data.subarray(p)); }
  function kritaXML(xml) { const get = (n) => { const m = new RegExp('name="' + n + '"[^>]*>(?:<!\\[CDATA\\[)?([^<\\]]*)').exec(xml); return m ? m[1] : null; };
    const def = get('brush_definition') || ''; const un = def.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    const at = (n) => { const m = new RegExp('\\b' + n + '="([^"]*)"').exec(un); return m ? m[1] : null; };
    const name = (/<Preset[^>]*\bname="([^"]*)"/.exec(xml) || [])[1];
    return { name, paintop: (/paintopid="([^"]*)"/.exec(xml) || [])[1], type: at('type'), diameter: +(at('diameter') || at('radius') * 2 || 20), ratio: +(at('ratio') || 1), angle: +(at('angle') || 0), spacing: +(at('spacing') || 0.1), hfade: +(at('hfade') || 1), filename: at('filename'), opacity: +(get('OpacityValue') || 1), xml }; }
  function writeKPP(pngBytes, p) {   // pngBytes: a ready PNG (the preview); adds the preset XML as a tEXt chunk before IEND
    const tip = p.file ? `&lt;Brush type="gbr_brush" filename="${p.file}" spacing="${p.spacing ?? 0.1}" angle="0" scale="1" BrushVersion="2" ColorAsMask="1"/&gt;`
      : `&lt;Brush type="auto_brush" spacing="${p.spacing ?? 0.1}" angle="0" randomness="0" BrushVersion="2" density="1"&gt;&lt;MaskGenerator id="default" type="circle" diameter="${p.diameter ?? 20}" ratio="${p.ratio ?? 1}" hfade="${p.hardness ?? 1}" vfade="${p.hardness ?? 1}" spikes="2" antialiasEdges="1"/&gt;&lt;/Brush&gt;`;
    const xml = `<Preset paintopid="paintbrush" name="${esc(p.name)}"><param type="string" name="brush_definition"><![CDATA[${tip.replace(/&lt;/g, '<').replace(/&gt;/g, '>')}]]></param><param type="string" name="paintop">paintbrush</param><param type="string" name="OpacityValue">${p.opacity ?? 1}</param><param type="string" name="CompositeOp">normal</param></Preset>`;
    const key = te.encode('preset\0'), body = te.encode(xml), chunk = new W().u32(key.length + body.length).ascii('tEXt').push(key).push(body), crc = crc32(new W().ascii('tEXt').push(key).push(body).out());
    const iend = pngBytes.length - 12; return new W().push(pngBytes.subarray(0, iend)).push(chunk.out()).u32(crc).push(pngBytes.subarray(iend)).out(); }
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // ================================================================ Procreate: a binary-plist writer (NSKeyedArchiver) for Brush.archive
  function bplist(obj) {   // obj: the top dict; supports dict, array, string, int, real, bool, {UID: n}, null
    const objs = [], idx = new Map(), add = (v) => { const k = typeof v === 'object' && v !== null ? v : typeof v + ':' + v; if (typeof v !== 'object' || v === null) { if (idx.has(k)) return idx.get(k); } const i = objs.length; objs.push(v); if (typeof v !== 'object' || v === null) idx.set(k, i); return i; };
    const refs = new Map(); const walk = (v) => { const i = add(v); if (v && typeof v === 'object' && !('UID' in v)) { const kids = Array.isArray(v) ? v.map(walk) : [Object.keys(v).map(walk), Object.values(v).map(walk)]; refs.set(i, kids); } return i; };
    walk(obj); const rs = objs.length < 256 ? 1 : 2, parts = [], offs = []; let pos = 8;
    const intB = (n) => (n < 256 ? Uint8Array.of(0x10, n) : n < 65536 ? Uint8Array.of(0x11, n >> 8, n & 255) : Uint8Array.of(0x12, n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255));
    const len = (marker, n) => (n < 15 ? Uint8Array.of(marker | n) : new Uint8Array([marker | 15, ...intB(n)]));
    const ref = (i) => (rs === 1 ? Uint8Array.of(i) : Uint8Array.of(i >> 8, i & 255));
    objs.forEach((v, i) => { let b;
      if (v === null) b = Uint8Array.of(0); else if (v === true) b = Uint8Array.of(9); else if (v === false) b = Uint8Array.of(8);
      else if (typeof v === 'number') { if (Number.isInteger(v) && v >= 0) b = intB(v); else { b = new Uint8Array(9); b[0] = 0x23; new DataView(b.buffer).setFloat64(1, v); } }
      else if (typeof v === 'string') { if (/^[\x00-\x7f]*$/.test(v)) b = new Uint8Array([...len(0x50, v.length), ...te.encode(v)]); else { const u = []; for (const ch of v) { const c = ch.charCodeAt(0); u.push(c >> 8, c & 255); } b = new Uint8Array([...len(0x60, v.length), ...u]); } }
      else if ('UID' in v) b = Uint8Array.of(0x80, v.UID);
      else if (Array.isArray(v)) { const k = refs.get(i); b = new Uint8Array([...len(0xa0, k.length), ...k.flatMap((x) => [...ref(x)])]); }
      else { const [ks, vs] = refs.get(i); b = new Uint8Array([...len(0xd0, ks.length), ...ks.flatMap((x) => [...ref(x)]), ...vs.flatMap((x) => [...ref(x)])]); }
      offs.push(pos); parts.push(b); pos += b.length; });
    const os = pos < 256 ? 1 : pos < 65536 ? 2 : 4, w = new W().ascii('bplist00'); parts.forEach((p) => w.push(p));
    offs.forEach((o) => w.push(os === 1 ? Uint8Array.of(o) : os === 2 ? Uint8Array.of(o >> 8, o & 255) : Uint8Array.of(o >>> 24, (o >> 16) & 255, (o >> 8) & 255, o & 255)));
    w.push(new Uint8Array(6)).u8(os).u8(rs).u32(0).u32(objs.length).u32(0).u32(0).u32(0).u32(pos); return w.out(); }
  function brushArchive(p) {   // a minimal Procreate brush: its name, the picture tip and grain, spacing, size, opacity, angle, roundness
    return bplist({ $archiver: 'NSKeyedArchiver', $version: 100000, $top: { root: { UID: 1 } }, $objects: ['$null',
      { $class: { UID: 3 }, name: { UID: 2 }, plotSpacing: p.spacing ?? 0.1, plotJitter: (p.jitter ?? 0) * 15, maxSize: p.size ?? 0.3, minSize: 0.005, paintOpacity: p.opacity ?? 1, shapeRotation: (p.angle ?? 0) / 360, shapeRoundness: p.roundness ?? 1, shapeOrientation: 1,
        dynamicsPressureSize: 0.6, dynamicsPressureOpacity: 0.2, textureScale: 1, textureMovement: 1, version: 5, shapeInverted: false, grainInverted: false, blendMode: 0 },
      p.name || 'Brush', { $classname: 'SilicaBrush', $classes: ['SilicaBrush', 'NSObject'] }] }); }
  // ================================================================ the PICTURE FINDER: PNG / JPEG / BMP stored inside any file
  function findPictures(u8, max = 400) { const out = [], d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    for (let i = 0; i + 8 < u8.length && out.length < max; i++) {
      if (u8[i] === 0x89 && u8[i + 1] === 0x50 && u8[i + 2] === 0x4e && u8[i + 3] === 0x47 && u8[i + 4] === 13 && u8[i + 5] === 10) { let p = i + 8; while (p + 8 <= u8.length) { const len = d.getUint32(p); const type = String.fromCharCode(...u8.subarray(p + 4, p + 8)); p += 12 + len; if (type === 'IEND' || len > 1e8) break; }
        if (p <= u8.length) { out.push({ type: 'png', bytes: u8.subarray(i, p) }); i = p - 1; } }
      else if (u8[i] === 0xff && u8[i + 1] === 0xd8 && u8[i + 2] === 0xff) { let e = i + 3; while (e + 1 < u8.length && !(u8[e] === 0xff && u8[e + 1] === 0xd9)) e++; if (e + 1 < u8.length && e - i > 600) { out.push({ type: 'jpeg', bytes: u8.subarray(i, e + 2) }); i = e + 1; } }
      else if (u8[i] === 0x42 && u8[i + 1] === 0x4d && i + 54 < u8.length) { const sz = d.getUint32(i + 2, true), off = d.getUint32(i + 10, true), hs = d.getUint32(i + 14, true); if (sz > 54 && i + sz <= u8.length && off < sz && (hs === 40 || hs === 108 || hs === 124)) { out.push({ type: 'bmp', bytes: u8.subarray(i, i + sz) }); i += sz - 1; } } }
    return out; }
  // ---------------------------------------------------------------- the formats table (for menus and agents)
  const FORMATS = [
    ['brushset', 'Procreate brush set', 'open save'], ['brush', 'Procreate brush', 'open'], ['abr', 'Photoshop brushes', 'open save'], ['pat', 'Photoshop or GIMP patterns', 'open save'],
    ['gbr', 'GIMP brush', 'open save'], ['gih', 'GIMP picture hose (animated brush)', 'open save'], ['vbr', 'GIMP shaped brush', 'open save'], ['gpat', 'GIMP pattern (.pat)', 'save'],
    ['myb', 'MyPaint brush', 'open save'], ['kpp', 'Krita brush preset', 'open'], ['bundle', 'Krita bundle (brushes, presets, patterns)', 'open save'], ['sut', 'Clip Studio Paint brush', 'open'],
    ['zip', 'A zip of any of these', 'open'], ['*', 'Anything else (Corel, Affinity, Illustrator, PaintShop Pro…): the pictures inside', 'open']];
  const ACCEPT = '.brushset,.brush,.abr,.pat,.gbr,.gih,.vbr,.myb,.kpp,.bundle,.sut,.zip,.afbrushes,.nib,.jbr,.PspBrush,.brushes,.ai,.cpl,.png,.jpg,.jpeg,.webp,.bmp';
  G.ABDG_brushfmt_core = { R, W, unpack, pack, crc32, unzip, zip, readGBR, writeGBR, readGIH, writeGIH, readVBR, writeVBR, readGPAT, writeGPAT, readPAT, writePAT, readABR, writeABR, readMYB, writeMYB, pngText, textOf, kritaXML, writeKPP, bplist, brushArchive, findPictures, maskToRGBA, rgbaToMask };
  if (typeof document === 'undefined') return;   // (Node: only the core, for tests)

  // ================================================================ browser layer: pictures, brush records, open / save
  const canvasOf = (img) => { const c = document.createElement('canvas'); c.width = img.w; c.height = img.h; const g = c.getContext('2d'); const id = g.createImageData(img.w, img.h); id.data.set(img.rgba); g.putImageData(id, 0, 0); return c; };
  const pngOf = (img) => new Promise((ok) => canvasOf(img).toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
  async function imgOfBytes(bytes, type) { const bmp = await createImageBitmap(new Blob([bytes], { type: type === 'jpeg' ? 'image/jpeg' : type === 'bmp' ? 'image/bmp' : 'image/png' }));
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); return { w: c.width, h: c.height, rgba: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer) }; }
  // a round (or elliptical) tip as a picture: for computed brushes (Photoshop round, GIMP shaped, MyPaint, Krita auto)
  function roundTip(n = 128, hardness = 1, aspect = 1, angle = 0) { const o = new Uint8Array(n * n * 4), r = n / 2, ca = Math.cos(angle * Math.PI / 180), sa = Math.sin(angle * Math.PI / 180);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + 0.5 - r, dy = y + 0.5 - r, u = (dx * ca + dy * sa) / r, v = (-dx * sa + dy * ca) / (r * Math.max(0.05, aspect)), d = Math.hypot(u, v), h = Math.max(0.01, Math.min(1, hardness));
      o[(y * n + x) * 4 + 3] = d >= 1 ? 0 : d <= h ? 255 : Math.round(255 * (1 - (d - h) / (1 - h))); } return { w: n, h: n, rgba: o }; }
  // a brush record the same as abd-procreate.js gives (so ABD_brushlib.add() keeps it)
  async function record(set, name, o) { const img = o.img, png = img ? await pngOf(img) : null;
    let tip = null; if (png && window.ABD_procreate && ABD_procreate.trace) { try { tip = await ABD_procreate.trace(png, 256); } catch (e) { tip = null; } }
    const spacing = o.spacing ?? 0.25, spec = { pressure: 'even', deposit: 'solid', technique: o.jitter > 0.4 ? 'sketchy' : 'single', texture: 'none', medium: 'ink', size: Math.max(0.5, Math.min(3, o.size ?? 1)),
      stamp: { spacing: Math.max(0.05, Math.min(1.2, spacing * 4 + 0.05)), jitter: o.jitter || 0, scatter: 0, rot: 'fixed', angle: o.angle || 0, roundness: Math.max(0.15, o.roundness ?? 1), opacity: o.opacity ?? 1 }, from: o.from };
    if (!(tip && tip.d)) { Object.assign(spec, { art: 'fixed1', b: 5 }); delete spec.stamp; }
    return { id: o.id || (set + '/' + name), set, name, settings: o.settings || {}, shapePng: png, grainPng: o.grainPng || null, thumbPng: png, tip, spec, from: o.from }; }
  const pat = async (name, img, from) => ({ name, w: img.w, h: img.h, rgba: img.rgba, png: await pngOf(img), from });

  async function open(file, depth = 0) { const u8 = await u8of(file), name = file.name || 'brushes', e = ext(name), set = base(name), C = G.ABDG_brushfmt_core, res = { brushes: [], patterns: [], notes: [] };
    const sig = String.fromCharCode(...u8.subarray(0, 4));
    try {
      if ((e === 'brushset' || e === 'brush') && window.ABD_procreate) { res.brushes = await ABD_procreate.read(file instanceof Blob ? file : new Blob([u8]), { name: set }); for (const b of res.brushes) if (b.grainPng) try { res.patterns.push(await pat(b.name + ' grain', await imgOfBytes(b.grainPng), 'Procreate')); } catch (er) { /* */ } }
      else if (e === 'abr') { const A = C.readABR(u8); for (const b of A.brushes) res.brushes.push(await record(set, b.name, { img: b.img || (b.computed ? roundTip(128, b.computed.hardness, b.computed.roundness, b.computed.angle) : null), spacing: b.spacing, angle: b.computed?.angle, roundness: b.computed?.roundness, from: 'Photoshop ABR v' + A.ver }));
        for (const p of A.patterns) res.patterns.push(await pat(p.name, p.img, 'Photoshop ABR')); }
      else if (e === 'pat' && sig === '8BPT') for (const p of C.readPAT(u8)) res.patterns.push(await pat(p.name, p.img, 'Photoshop'));
      else if (e === 'pat') { const p = C.readGPAT(u8); res.patterns.push(await pat(p.name, p.img, 'GIMP')); }
      else if (e === 'gbr') { const b = C.readGBR(u8); res.brushes.push(await record(set, b.name, { img: b.img, spacing: b.spacing, from: 'GIMP' })); }
      else if (e === 'gih') { const H = C.readGIH(u8); for (const b of H.cells) res.brushes.push(await record(H.name || set, b.name, { img: b.img, spacing: b.spacing, from: 'GIMP hose' })); }
      else if (e === 'vbr') { const v = C.readVBR(td.decode(u8)); res.brushes.push(await record(set, v.name, { img: roundTip(128, v.hardness, 1 / Math.max(1, v.aspect), v.angle), spacing: v.spacing, angle: v.angle, from: 'GIMP shaped' })); }
      else if (e === 'myb') { const m = C.readMYB(td.decode(u8)); res.brushes.push(await record('MyPaint', set, { img: roundTip(128, m.hardness, 1 / Math.max(1, m.aspect), m.angle), spacing: m.spacing, opacity: m.opacity, jitter: m.jitter, size: m.radius / 4, settings: m.settings, from: 'MyPaint' })); }
      else if (e === 'kpp' || (e === 'png' && C.pngText(u8).preset)) { const k = C.kritaXML(await C.textOf(C.pngText(u8).preset)); res.brushes.push(await record('Krita', k.name || set, { img: roundTip(128, k.hfade, k.ratio, k.angle), spacing: k.spacing, opacity: k.opacity, size: k.diameter / 40, settings: { krita: k.paintop, tip: k.type, file: k.filename }, from: 'Krita preset' }));
        res.notes.push('Krita presets that use a picture tip name it; open the .bundle to get the tip itself'); }
      else if (e === 'sut') res.notes.push(...(await openSUT(u8, set, res)));
      else if (sig === 'PK\x03\x04' || e === 'zip' || e === 'bundle') { const Z = await C.unzip(u8); if (!Z) throw new Error('not a zip');
        for (const z of Z) { if (/(^|\/)(META-INF|__MACOSX)\//.test(z.name) || /\/\./.test(z.name)) continue; const ze = ext(z.name);
          if (!/^(abr|pat|gbr|gih|vbr|myb|kpp|png|jpg|jpeg|webp|bmp|brushset|brush|sut|zip)$/.test(ze) || depth > 2) continue; const data = await z.get(); if (!data) continue;
          if (/^(png|jpg|jpeg|webp|bmp)$/.test(ze) && !(ze === 'png' && C.pngText(data).preset)) { if (/thumb|preview|quicklook|author|signature/i.test(z.name)) continue; try { res.patterns.push(await pat(base(z.name), await imgOfBytes(data, ze === 'png' ? 'png' : ze === 'bmp' ? 'bmp' : 'jpeg'), set)); } catch (er) { /* */ } continue; }
          const sub = await open(Object.assign(new Blob([data]), { name: z.name.replace(/^.*\//, '') }), depth + 1); res.brushes.push(...sub.brushes); res.patterns.push(...sub.patterns); res.notes.push(...sub.notes); } }
      else if (/^(png|jpg|jpeg|webp|bmp)$/.test(e)) { const img = await imgOfBytes(u8, e === 'png' ? 'png' : e === 'bmp' ? 'bmp' : 'jpeg'); res.brushes.push(await record('Pictures', set, { img, from: 'picture' })); res.patterns.push(await pat(set, img, 'picture')); }
      else throw new Error('closed format');
    } catch (err) {   // anything we can't read properly: lift out the pictures inside
      const P = C.findPictures(u8); if (!P.length) { res.notes.push(name + ': ' + err.message + ' (and no pictures found inside)'); return res; }
      res.notes.push(name + ': ' + (err.message === 'closed format' ? 'a closed format' : err.message) + ', so ' + P.length + ' picture' + (P.length === 1 ? ' was' : 's were') + ' lifted out of it');
      let i = 0; for (const p of P) { try { const img = await imgOfBytes(p.bytes, p.type); if (img.w < 8 || img.h < 8) continue; i++; res.brushes.push(await record(set, set + ' ' + i, { img, from: 'picture finder' })); res.patterns.push(await pat(set + ' ' + i, img, 'picture finder')); } catch (er) { /* */ } } }
    return res; }
  // Clip Studio .sut: an SQLite file; the brush tips and textures are pictures inside its MaterialFile blobs (needs sql.js, loaded on demand)
  async function openSUT(u8, set, res) { const notes = [];
    try { if (!window.initSqlJs) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = SQLBASE + 'sql-wasm.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
      const SQL = await initSqlJs({ locateFile: (f) => SQLBASE + f }), db = new SQL.Database(u8); let name = set;
      try { const r = db.exec('SELECT NodeName FROM Node WHERE NodeName IS NOT NULL LIMIT 1'); if (r[0]) name = r[0].values[0][0] || set; } catch (e) { /* */ }
      const r = db.exec('SELECT FileData FROM MaterialFile'); let i = 0;
      for (const row of (r[0] ? r[0].values : [])) for (const p of G.ABDG_brushfmt_core.findPictures(row[0])) { try { const img = await imgOfBytes(p.bytes, p.type); i++; res.brushes.push(await record(name, name + ' ' + i, { img, from: 'Clip Studio' })); } catch (e) { /* */ } }
      notes.push(`Clip Studio: ${i} tip picture${i === 1 ? '' : 's'} read from “${name}” (its settings stay in Clip Studio)`); db.close(); }
    catch (e) { throw new Error('Clip Studio file could not be read (' + e.message + ')'); }
    return notes; }
  const SQLBASE = (document.currentScript?.src || location.href).replace(/[^/]*$/, '') + '../abdcraft/vendor/sqljs/';

  // ---- SAVE: our brushes (records from My brushes or open()) and patterns into any format we can write
  async function tipOf(b, n = 128) {   // a brush's tip picture: its PNG, or its traced vector tip drawn, or a round tip
    if (b.shapePng) try { return await imgOfBytes(b.shapePng, 'png'); } catch (e) { /* */ }
    if (b.img) return b.img;
    const d = b.tipD || (b.tip && b.tip.d); if (d) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(n / 256, n / 256); g.fill(new Path2D(d)); return { w: n, h: n, rgba: new Uint8Array(g.getImageData(0, 0, n, n).data.buffer) }; }
    const st = (b.spec && b.spec.stamp) || {}; return roundTip(n, 0.8, st.roundness ?? 1, st.angle || 0); }
  const spacingOf = (b) => { const st = (b.spec && b.spec.stamp) || {}; return st.spacing ? Math.max(0.01, (st.spacing - 0.05) / 4) : 0.1; };
  async function save(format, { brushes = [], patterns = [], name = 'ABDG brushes' } = {}) { const C = G.ABDG_brushfmt_core, f = String(format).toLowerCase(), safe = (s) => String(s || 'brush').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 60);
    const P = patterns.map((p) => ({ name: p.name, img: p.img || { w: p.w, h: p.h, rgba: p.rgba } }));
    if (!P.length && (f === 'pat' || f === 'gpat')) for (const b of brushes) P.push({ name: b.name, img: await tipOf(b, 256) });   // patterns from the brush tips
    if (f === 'gbr') return new Blob([C.writeGBR(brushes[0]?.name, await tipOf(brushes[0]), spacingOf(brushes[0]))]);
    if (f === 'gih') return new Blob([C.writeGIH(name, await Promise.all(brushes.map((b) => tipOf(b))), spacingOf(brushes[0] || {}))]);
    if (f === 'vbr') { const b = brushes[0] || {}, st = (b.spec && b.spec.stamp) || {}; return new Blob([C.writeVBR({ name: b.name || name, spacing: spacingOf(b), radius: 10 * ((b.spec && b.spec.size) || 1), hardness: 0.8, aspect: 1 / Math.max(0.05, st.roundness ?? 1), angle: st.angle || 0 })], { type: 'text/plain' }); }
    if (f === 'gpat') return new Blob([C.writeGPAT(P[0]?.name, P[0].img)]);
    if (f === 'pat') return new Blob([C.writePAT(P)]);
    if (f === 'abr') return new Blob([C.writeABR(await Promise.all(brushes.map(async (b) => ({ name: b.name, spacing: spacingOf(b), img: await tipOf(b) }))))]);
    if (f === 'myb') { const b = brushes[0] || {}, st = (b.spec && b.spec.stamp) || {}; return new Blob([C.writeMYB({ radius: 3 * ((b.spec && b.spec.size) || 1), spacing: spacingOf(b), opacity: st.opacity ?? 1, jitter: st.jitter || 0, angle: 90 + (st.angle || 0), aspect: 1 / Math.max(0.05, st.roundness ?? 1) })], { type: 'application/json' }); }
    if (f === 'bundle') { const files = [], man = [], used = new Set(); const uniq = (s) => { let n = safe(s), k = 2; while (used.has(n)) n = safe(s) + '-' + k++; used.add(n); return n; };
      for (const b of brushes) { const n = uniq(b.name), tip = await tipOf(b), png = await pngOf(tip); files.push({ name: `brushes/${n}.gbr`, data: C.writeGBR(b.name, tip, spacingOf(b)) }, { name: `paintoppresets/${n}.kpp`, data: C.writeKPP(png, { name: b.name, file: n + '.gbr', spacing: spacingOf(b), opacity: ((b.spec && b.spec.stamp) || {}).opacity ?? 1 }) });
        man.push(`<manifest:file-entry manifest:media-type="brushes" manifest:full-path="brushes/${n}.gbr"/>`, `<manifest:file-entry manifest:media-type="paintoppresets" manifest:full-path="paintoppresets/${n}.kpp"/>`); }
      for (const p of P) { const n = uniq(p.name); files.push({ name: `patterns/${n}.pat`, data: C.writeGPAT(p.name, p.img) }); man.push(`<manifest:file-entry manifest:media-type="patterns" manifest:full-path="patterns/${n}.pat"/>`); }
      files.unshift({ name: 'mimetype', data: 'application/x-krita-resourcebundle' }, { name: 'META-INF/manifest.xml', data: `<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">\n<manifest:file-entry manifest:media-type="application/x-krita-resourcebundle" manifest:full-path="/"/>\n${man.join('\n')}\n</manifest:manifest>\n` },
        { name: 'meta.xml', data: `<?xml version="1.0" encoding="UTF-8"?>\n<meta:meta xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1"><meta:generator>ABDGCraft</meta:generator><dc:title>${esc(name)}</dc:title><meta:bundle-version>1</meta:bundle-version></meta:meta>\n` });
      return new Blob([C.zip(files)], { type: 'application/zip' }); }
    if (f === 'brushset') { const files = [], ids = [];
      for (const b of brushes) { const id = crypto.randomUUID ? crypto.randomUUID().toUpperCase() : (Date.now().toString(16) + Math.random().toString(16).slice(2)).toUpperCase(), tip = await tipOf(b, 256), st = (b.spec && b.spec.stamp) || {};
        // Procreate tips are white paint on black
        const inv = { w: tip.w, h: tip.h, rgba: new Uint8Array(tip.rgba.length) }; for (let i = 0; i < tip.w * tip.h; i++) { const a = tip.rgba[i * 4 + 3]; inv.rgba[i * 4] = inv.rgba[i * 4 + 1] = inv.rgba[i * 4 + 2] = a; inv.rgba[i * 4 + 3] = 255; }
        files.push({ name: id + '/Shape.png', data: await pngOf(inv) }, { name: id + '/Brush.archive', data: C.brushArchive({ name: b.name, spacing: spacingOf(b), opacity: st.opacity ?? 1, angle: st.angle || 0, roundness: st.roundness ?? 1, size: Math.min(1, ((b.spec && b.spec.size) || 1) / 3), jitter: st.jitter || 0 }) });
        if (b.grainPng) files.push({ name: id + '/Grain.png', data: b.grainPng }); ids.push(id); }
      files.push({ name: 'brushset.plist', data: C.bplist({ name, brushes: ids }) }); return new Blob([C.zip(files)], { type: 'application/zip' }); }
    throw new Error('saving as .' + f + ' is not possible (that app keeps a closed format)'); }
  const SAVE_AS = [['brushset', 'Procreate (.brushset)'], ['abr', 'Photoshop brushes (.abr)'], ['pat', 'Photoshop patterns (.pat)'], ['gbr', 'GIMP brush (.gbr, the first brush)'], ['gih', 'GIMP picture hose (.gih, all brushes)'], ['vbr', 'GIMP shaped brush (.vbr)'], ['gpat', 'GIMP pattern (.pat)'], ['myb', 'MyPaint (.myb)'], ['bundle', 'Krita bundle (.bundle)']];
  const fileExt = (f) => (f === 'gpat' ? 'pat' : f);
  G.ABDG_brushfmt = { open, save, formats: FORMATS, saveAs: SAVE_AS, accept: ACCEPT, fileExt, roundTip, tipOf, core: G.ABDG_brushfmt_core };
})(typeof window !== 'undefined' ? window : globalThis);

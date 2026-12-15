// Pixelia — shared helpers: colors, random, storage and a tiny pixel "pen".
'use strict';
const U = (() => {
  function hex2rgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  // a < 0 darkens (with a slight cool shift, like hand-made pixel art), a > 0 lightens
  const shadeCache = new Map();
  function shade(h, a) {
    const key = h + a;
    let v = shadeCache.get(key);
    if (v) return v;
    const [r, g, b] = hex2rgb(h);
    if (a < 0) { const k = 1 + a; v = rgb2hex(r * k, g * k, b * k + (255 - b * k) * (-a) * 0.12); }
    else v = rgb2hex(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a);
    shadeCache.set(key, v);
    return v;
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function rng(seed) {
    let s = seed >>> 0;
    const f = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    return f;
  }
  function hash(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('pixelia.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('pixelia.' + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
  };

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return [c, x];
  }

  // Pixel pen: draws on whole pixels. ox/oy offset the origin; `by` is an extra
  // vertical offset (used for the avatar's walking bob).
  function pen(ctx, ox = 0, oy = 0) {
    const p = { ctx, ox, oy, by: 0 };
    p.R = (x, y, w, h, c) => {
      if (!c || w <= 0 || h <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x) + p.ox, Math.round(y) + p.oy + p.by, Math.round(w), Math.round(h));
    };
    p.P = (x, y, c) => p.R(x, y, 1, 1, c);
    p.oval = (cx, cy, rx, ry, c, clip) => {
      if (!c) return;
      ctx.fillStyle = c;
      const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
      const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
      for (let y = y0; y <= y1; y++) {
        const dy = (y + 0.5 - cy) / ry;
        for (let x = x0; x <= x1; x++) {
          const dx = (x + 0.5 - cx) / rx;
          if (dx * dx + dy * dy <= 1 && (!clip || clip(x, y))) ctx.fillRect(x + p.ox, y + p.oy + p.by, 1, 1);
        }
      }
    };
    p.ring = (cx, cy, rx, ry, t, c) => {
      ctx.fillStyle = c;
      const irx = rx - t, iry = ry - t;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const dx = (x + 0.5 - cx), dy = (y + 0.5 - cy);
          const o = (dx / rx) ** 2 + (dy / ry) ** 2, i = irx > 0 && iry > 0 ? (dx / irx) ** 2 + (dy / iry) ** 2 : 2;
          if (o <= 1 && i > 1) ctx.fillRect(x + p.ox, y + p.oy + p.by, 1, 1);
        }
    };
    p.poly = (pts, c) => {
      if (!c) return;
      ctx.fillStyle = c;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
        for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
          const px = x + 0.5, py = y + 0.5;
          let ins = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [xi, yi] = pts[i], [xj, yj] = pts[j];
            if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
          }
          if (ins) ctx.fillRect(x + p.ox, y + p.oy + p.by, 1, 1);
        }
    };
    p.line = (x0, y0, x1, y1, c) => {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy;
      for (let n = 0; n < 500; n++) {
        p.P(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    };
    // A tapered tube along a polyline (horns, tails, tentacles...). cb(i, x, y) runs on each sample.
    p.tube = (pts, r0, r1, c, cb) => {
      const lens = [];
      let L = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); L += l; }
      if (L === 0) return;
      let i = 0;
      for (let s = 0, k = 0; s <= L + 0.001; s += 0.5, k++) {
        let d = s, seg = 0;
        while (seg < lens.length - 1 && d > lens[seg]) { d -= lens[seg]; seg++; }
        const t = lens[seg] ? Math.min(1, d / lens[seg]) : 0;
        const x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * t;
        const y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * t;
        const r = r0 + (r1 - r0) * (s / L);
        if (r < 0.75) p.P(Math.floor(x), Math.floor(y), c); else p.oval(x, y, r, r, c);
        if (cb) cb(k, x, y, r);
        i++;
      }
    };
    return p;
  }

  // Adds a 1px "selective" outline (a darker version of the neighbouring colour) around opaque pixels.
  function outline(cv) {
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const id = c.getImageData(0, 0, W, H), d = id.data, o = new Uint8ClampedArray(d);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] > 60) continue;
      let n = -1;
      if (x > 0 && d[i - 1] > 120) n = i - 4;
      else if (x < W - 1 && d[i + 7] > 120) n = i + 4;
      else if (y > 0 && d[i - W * 4 + 3] > 120) n = i - W * 4;
      else if (y < H - 1 && d[i + W * 4 + 3] > 120) n = i + W * 4;
      if (n >= 0) { o[i] = d[n] * 0.32; o[i + 1] = d[n + 1] * 0.28; o[i + 2] = d[n + 2] * 0.36 + 12; o[i + 3] = 255; }
    }
    id.data.set(o);
    c.putImageData(id, 0, 0);
  }

  let actx = null;
  function beep(f, d = 0.08, type = 'square', vol = 0.05, slide = 0) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* no audio */ }
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  return { hex2rgb, rgb2hex, shade, mix, rng, hash, clamp, lerp, store, canvas, pen, outline, beep, esc };
})();

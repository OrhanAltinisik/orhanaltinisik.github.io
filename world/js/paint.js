// Pixelia — Paint Studio: a pixel-art painting app that lives inside one of the houses.
'use strict';
const Paint = (() => {
  const PAL = ['#000000', '#3b3b48', '#7a7a8c', '#c2c3c7', '#ffffff', '#5a3a26', '#8b5a2b', '#c98a3e',
    '#f2d27a', '#fff1b0', '#7a1f2e', '#e8505b', '#ff8fb1', '#ffccd9', '#ff7a3d', '#ffd166',
    '#2f6b2f', '#3fa66b', '#7bd389', '#c0ff6b', '#1d3b6b', '#3a6ea5', '#4cc9f0', '#b6f0ff',
    '#3b2a6b', '#6c5ce7', '#b388eb', '#e5ccff', '#40e0d0', '#f6cba5', '#e8b08a', '#a0663f'];
  const MAX_GALLERY = 5;
  let root, cv, ctx, N = 32, Z = 12, pix, color = '#e8505b', tool = 'pen', size = 1, mirror = false, grid = true;
  let undo = [], redo = [], drawing = false, lastCell = null, startCell = null, hover = null, onClose, cfg, raf = 0, fr = 0, tAcc = 0, tLast = 0;
  let keyH;

  function open(opts) {
    cfg = opts.cfg; onClose = opts.onClose;
    root = document.getElementById('paint');
    root.innerHTML = `
      <div class="pt-box">
        <div class="pt-head">
          <h2>🎨 Paint Studio</h2>
          <div class="pt-size">Canvas
            <button data-n="16">16</button><button data-n="32" class="on">32</button><button data-n="48">48</button><button data-n="64">64</button>
          </div>
          <button class="close" data-a="close">✕ Leave</button>
        </div>
        <div class="pt-main">
          <div class="pt-tools">
            <button data-t="pen" class="on" title="Pencil (B)">✏️<span>Pencil</span></button>
            <button data-t="eraser" title="Eraser (E)">🧽<span>Eraser</span></button>
            <button data-t="fill" title="Fill (G)">🪣<span>Fill</span></button>
            <button data-t="pick" title="Colour picker (I)">💧<span>Picker</span></button>
            <button data-t="line" title="Line (L)">📏<span>Line</span></button>
            <button data-t="rect" title="Rectangle (R)">⬛<span>Box</span></button>
            <button data-t="circle" title="Circle (C)">⚪<span>Circle</span></button>
            <div class="pt-sep"></div>
            <div class="pt-brush">Brush <button data-s="1" class="on">1</button><button data-s="2">2</button><button data-s="3">3</button></div>
            <button data-x="mirror" title="Mirror drawing (M)">🪞<span>Mirror</span></button>
            <button data-x="grid" class="on" title="Grid">#️⃣<span>Grid</span></button>
            <div class="pt-sep"></div>
            <button data-x="undo" title="Undo (Ctrl+Z)">↶<span>Undo</span></button>
            <button data-x="redo" title="Redo (Ctrl+Y)">↷<span>Redo</span></button>
            <button data-x="clear" title="Clear">🗑<span>Clear</span></button>
          </div>
          <div class="pt-canvas"><canvas id="ptCv"></canvas></div>
          <div class="pt-side">
            <div class="pt-cur"><i id="ptCur"></i><label class="pt-custom">Any colour <input type="color" id="ptColor"></label></div>
            <div class="pt-pal">${PAL.map(c => `<button data-c="${c}" style="background:${c}"></button>`).join('')}</div>
            <div class="pt-me"><canvas id="ptMe" width="80" height="92"></canvas><p>Paint anything you like — then hang it on the studio wall!</p></div>
            <button class="wide" data-x="stamp">🧍 Stamp my character</button>
            <button class="wide primary" data-x="hang">🖼 Hang on the wall</button>
            <button class="wide" data-x="png">💾 Download PNG</button>
            <div class="pt-gal-t">Your gallery <small>(click to keep painting)</small></div>
            <div class="pt-gal"></div>
          </div>
        </div>
        <div class="pt-toast"></div>
      </div>`;
    root.classList.add('show');
    cv = root.querySelector('#ptCv'); ctx = cv.getContext('2d');
    const saved = U.store.get('paint.wip', null);
    if (saved && saved.n && saved.pix) { N = saved.n; pix = saved.pix; } else newCanvas(32);
    root.querySelectorAll('.pt-size button').forEach(b => b.classList.toggle('on', +b.dataset.n === N));
    setColor(color);
    root.addEventListener('click', onClick);
    root.querySelector('#ptColor').addEventListener('input', e => setColor(e.target.value));
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { hover = null; draw(); });
    keyH = onKey; window.addEventListener('keydown', keyH, true);
    window.addEventListener('resize', fit);
    fit(); gallery();
    tLast = performance.now(); raf = requestAnimationFrame(anim);
  }
  function close() {
    save();
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', keyH, true);
    window.removeEventListener('resize', fit);
    root.removeEventListener('click', onClick);
    root.classList.remove('show'); root.innerHTML = '';
    onClose && onClose();
  }
  function save() { U.store.set('paint.wip', { n: N, pix }); }
  function newCanvas(n) { N = n; pix = new Array(N * N).fill(null); undo = []; redo = []; }
  function fit() {
    const wrap = root.querySelector('.pt-canvas'); if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    Z = Math.max(4, Math.floor(Math.min(r.width - 8, r.height - 8) / N));
    cv.width = N * Z; cv.height = N * Z;
    draw();
  }
  function snapshot() { undo.push(pix.slice()); if (undo.length > 60) undo.shift(); redo = []; }
  function cell(e) {
    const r = cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
    return { x: U.clamp(x, 0, N - 1), y: U.clamp(y, 0, N - 1) };
  }
  function put(x, y, c, target = pix) {
    const h = Math.floor((size - 1) / 2);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const px = x - h + i, py = y - h + j;
      if (px < 0 || py < 0 || px >= N || py >= N) continue;
      target[py * N + px] = c;
      if (mirror) target[py * N + (N - 1 - px)] = c;
    }
  }
  function lineCells(a, b, fn) {
    let x0 = a.x, y0 = a.y; const x1 = b.x, y1 = b.y;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let n = 0; n < 512; n++) {
      fn(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  function shape(a, b, c, target) {
    if (tool === 'line') lineCells(a, b, (x, y) => put(x, y, c, target));
    else if (tool === 'rect') {
      const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
      for (let x = x0; x <= x1; x++) { put(x, y0, c, target); put(x, y1, c, target); }
      for (let y = y0; y <= y1; y++) { put(x0, y, c, target); put(x1, y, c, target); }
    } else if (tool === 'circle') {
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2 + 0.5, ry = Math.abs(b.y - a.y) / 2 + 0.5;
      const steps = Math.max(24, Math.ceil((rx + ry) * 6));
      let prev = null;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps * Math.PI * 2;
        const p = { x: Math.round(cx + Math.cos(t) * (rx - 0.5)), y: Math.round(cy + Math.sin(t) * (ry - 0.5)) };
        if (prev) lineCells(prev, p, (x, y) => put(x, y, c, target)); prev = p;
      }
    }
  }
  function fill(x, y, c) {
    const from = pix[y * N + x];
    if (from === c) return;
    const st = [[x, y]];
    while (st.length) {
      const [px, py] = st.pop();
      if (px < 0 || py < 0 || px >= N || py >= N || pix[py * N + px] !== from) continue;
      pix[py * N + px] = c;
      st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
  }
  function down(e) {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const c = cell(e);
    if (tool === 'pick') { setColor(pix[c.y * N + c.x] || '#ffffff'); setTool('pen'); return; }
    snapshot();
    drawing = true; lastCell = c; startCell = c;
    if (tool === 'pen') put(c.x, c.y, color);
    else if (tool === 'eraser') put(c.x, c.y, null);
    else if (tool === 'fill') { fill(c.x, c.y, color); drawing = false; }
    draw();
  }
  function move(e) {
    const c = cell(e); hover = c;
    if (drawing && (tool === 'pen' || tool === 'eraser')) { lineCells(lastCell, c, (x, y) => put(x, y, tool === 'pen' ? color : null)); lastCell = c; }
    if (drawing) lastCell = c;
    draw();
  }
  function up() {
    if (drawing && ['line', 'rect', 'circle'].includes(tool) && startCell && lastCell) shape(startCell, lastCell, color, pix);
    drawing = false; draw(); save();
  }
  function draw() {
    if (!ctx) return;
    let show = pix;
    if (drawing && ['line', 'rect', 'circle'].includes(tool)) { show = pix.slice(); shape(startCell, lastCell, color, show); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = show[y * N + x];
      if (c) { ctx.fillStyle = c; ctx.fillRect(x * Z, y * Z, Z, Z); }
    }
    if (grid && Z >= 6) {
      ctx.fillStyle = 'rgba(0,0,0,.07)';
      for (let i = 1; i < N; i++) { ctx.fillRect(i * Z, 0, 1, cv.height); ctx.fillRect(0, i * Z, cv.width, 1); }
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      for (let i = 8; i < N; i += 8) { ctx.fillRect(i * Z, 0, 1, cv.height); ctx.fillRect(0, i * Z, cv.width, 1); }
    }
    if (mirror) { ctx.fillStyle = 'rgba(108,92,231,.5)'; ctx.fillRect(cv.width / 2 - 1, 0, 2, cv.height); }
    if (hover && !drawing && tool !== 'fill' && tool !== 'pick') {
      const h = Math.floor((size - 1) / 2);
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2;
      ctx.strokeRect((hover.x - h) * Z + 1, (hover.y - h) * Z + 1, size * Z - 2, size * Z - 2);
    }
  }
  function setColor(c) {
    color = c;
    const cur = root.querySelector('#ptCur'); if (cur) cur.style.background = c;
    const inp = root.querySelector('#ptColor'); if (inp && /^#[0-9a-f]{6}$/i.test(c)) inp.value = c;
    root.querySelectorAll('.pt-pal button').forEach(b => b.classList.toggle('on', b.dataset.c === c));
    if (tool === 'eraser' || tool === 'pick') setTool('pen');
  }
  function setTool(t) { tool = t; root.querySelectorAll('.pt-tools [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t)); draw(); }
  function toast(msg) {
    const t = root.querySelector('.pt-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1800);
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'close') return close();
    if (b.dataset.t) setTool(b.dataset.t);
    if (b.dataset.s) { size = +b.dataset.s; root.querySelectorAll('.pt-brush button').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.c) setColor(b.dataset.c);
    if (b.dataset.n) {
      const n = +b.dataset.n;
      if (n !== N) { const old = pix.slice(), empty = pix.every(v => !v); newCanvas(n); if (!empty) { undo.push(old); toast('New canvas — press Undo to get the old one back'); } root.querySelectorAll('.pt-size button').forEach(x => x.classList.toggle('on', x === b)); fit(); save(); }
    }
    const x = b.dataset.x;
    if (x === 'mirror') { mirror = !mirror; b.classList.toggle('on', mirror); draw(); }
    if (x === 'grid') { grid = !grid; b.classList.toggle('on', grid); draw(); }
    if (x === 'undo') doUndo();
    if (x === 'redo') doRedo();
    if (x === 'clear') { snapshot(); pix.fill(null); draw(); save(); }
    if (x === 'stamp') stamp();
    if (x === 'hang') hang();
    if (x === 'png') download();
  }
  function doUndo() { if (!undo.length) return; redo.push(pix.slice()); pix = undo.pop(); if (pix.length !== N * N) N = Math.round(Math.sqrt(pix.length)); fit(); save(); }
  function doRedo() { if (!redo.length) return; undo.push(pix.slice()); pix = redo.pop(); if (pix.length !== N * N) N = Math.round(Math.sqrt(pix.length)); fit(); save(); }
  function onKey(e) {
    if (!root.classList.contains('show')) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); }
    else if (k === 'escape') close();
    else if (k === 'b') setTool('pen'); else if (k === 'e') setTool('eraser'); else if (k === 'g') setTool('fill');
    else if (k === 'i') setTool('pick'); else if (k === 'l') setTool('line'); else if (k === 'r') setTool('rect'); else if (k === 'c') setTool('circle');
    else if (k === 'm') { mirror = !mirror; root.querySelector('[data-x=mirror]').classList.toggle('on', mirror); draw(); }
    else return;
    e.stopPropagation();
  }
  // copy the player's own sprite onto the canvas
  function stamp() {
    snapshot();
    const s = AV.sprite(cfg, 0, 0);
    const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data;
    let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
    for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3] > 100) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(1, (N - 2) / bw, (N - 2) / bh);
    const ow = Math.round(bw * k), oh = Math.round(bh * k), ox = Math.floor((N - ow) / 2), oy = N - oh - 1;
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      const sx = x0 + Math.floor(x / k), sy = y0 + Math.floor(y / k), i = (sy * s.width + sx) * 4;
      if (d[i + 3] > 100) pix[(oy + y) * N + ox + x] = U.rgb2hex(d[i], d[i + 1], d[i + 2]);
    }
    draw(); save(); toast('Stamped you onto the canvas!');
  }
  function toCanvas(scale = 1, bg = '#ffffff') {
    const [c, x] = U.canvas(N * scale, N * scale);
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const v = pix[y * N + i]; if (v) { x.fillStyle = v; x.fillRect(i * scale, y * scale, scale, scale); } }
    return c;
  }
  function hang() {
    if (pix.every(v => !v)) { toast('Paint something first!'); return; }
    const g = U.store.get('gallery', []);
    g.unshift({ n: N, pix: pix.slice(), t: Date.now() });
    while (g.length > MAX_GALLERY) g.pop();
    U.store.set('gallery', g);
    Paint.version++;
    gallery(); toast('Hung on the studio wall! 🖼');
  }
  function download() {
    const c = toCanvas(Math.max(1, Math.floor(512 / N)));
    const a = document.createElement('a');
    a.download = 'pixelia-painting.png'; a.href = c.toDataURL('image/png'); a.click();
  }
  function gallery() {
    const el = root.querySelector('.pt-gal'); if (!el) return;
    const g = U.store.get('gallery', []);
    el.innerHTML = g.length ? '' : '<small>Nothing hung yet.</small>';
    g.forEach((p, i) => {
      const b = document.createElement('button'); b.title = 'Load this painting';
      b.appendChild(thumb(p, 3));
      b.onclick = () => { snapshot(); N = p.n; pix = p.pix.slice(); root.querySelectorAll('.pt-size button').forEach(x => x.classList.toggle('on', +x.dataset.n === N)); fit(); save(); toast('Loaded painting ' + (i + 1)); };
      el.appendChild(b);
    });
  }
  // shared: turn a saved painting into a canvas (used by the studio's wall frames too)
  function thumb(p, scale = 1) {
    const [c, x] = U.canvas(p.n * scale, p.n * scale);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < p.n; y++) for (let i = 0; i < p.n; i++) { const v = p.pix[y * p.n + i]; if (v) { x.fillStyle = v; x.fillRect(i * scale, y * scale, scale, scale); } }
    return c;
  }
  function anim(now) {
    raf = requestAnimationFrame(anim);
    tAcc += now - tLast; tLast = now;
    if (tAcc > 500) { tAcc = 0; fr = (fr + 2) % 4; }
    const me = root.querySelector('#ptMe'); if (!me) return;
    const x = me.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 80, 92);
    AV.draw(x, cfg, 40, 82, 'down', drawing ? fr : 0, 2);
  }
  return { open, thumb, version: 0, isOpen: () => root && root.classList.contains('show') };
})();

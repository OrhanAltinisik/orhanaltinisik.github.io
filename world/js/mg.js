// Pixelia — mini-game host: one overlay that runs any small game object.
// A game is { title, W, H, keys, init(api), update(dt), render(ctx, now), key(k, down), click(button) }.
'use strict';
const MG = (() => {
  let root, game, api, raf = 0, last = 0, kd, ku, onClose;

  function open(g, opts) {
    game = g; onClose = opts.onClose;
    root = document.getElementById('mg');
    root.innerHTML = `
      <div class="mg-box ${g.cls || ''}">
        <div class="mg-head"><h2>${g.title}</h2><span class="mg-stats"></span><button data-mg="close">✕ Leave</button></div>
        <div class="mg-stage"><canvas width="${g.W}" height="${g.H}"></canvas><div class="mg-screen"></div></div>
        <div class="mg-ctrl"></div>
        <p class="mg-keys">${g.keys || ''}</p>
      </div>`;
    root.classList.add('show');
    const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    api = {
      root, cv, ctx, W: g.W, H: g.H, cfg: opts.cfg, season: opts.season || 'summer', earned: 0, keys: {},
      screen(html) { const s = root.querySelector('.mg-screen'); s.innerHTML = html || ''; s.classList.toggle('show', !!html); },
      stats(html) { root.querySelector('.mg-stats').innerHTML = html; },
      ctrl(html) { root.querySelector('.mg-ctrl').innerHTML = html; },
      beep: U.beep, close,
      best(key, score) { const b = U.store.get('best.' + key, 0); if (score > b) { U.store.set('best.' + key, score); return true; } return false; },
      getBest: key => U.store.get('best.' + key, 0),
    };
    kd = e => onKey(e, true); ku = e => onKey(e, false);
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    window.addEventListener('resize', fit);
    root.addEventListener('click', onClick);
    root.addEventListener('pointerdown', onPointer);
    g.init(api);
    fit();
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() {
    if (!game) return;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true);
    window.removeEventListener('resize', fit);
    root.removeEventListener('click', onClick);
    root.removeEventListener('pointerdown', onPointer);
    if (game.destroy) game.destroy(api);
    root.classList.remove('show'); root.innerHTML = '';
    const earned = api.earned; game = null;
    onClose && onClose(earned);
  }
  function fit() {
    const cv = root.querySelector('canvas'); if (!cv) return;
    const extra = root.querySelector('.mg-ctrl').offsetHeight + 130;
    const k = Math.max(1, Math.min((innerWidth - 24) / game.W, (innerHeight - extra) / game.H));
    const s = k >= 2 ? Math.floor(k) : k;
    cv.style.width = game.W * s + 'px'; cv.style.height = game.H * s + 'px';
  }
  function onKey(e, down) {
    if (!game) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    if (down && k === 'escape') { e.preventDefault(); e.stopPropagation(); if (game.onEsc && game.onEsc(api)) return; close(); return; }
    if (down && k === 'enter') { const b = root.querySelector('.mg-screen.show button.primary'); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); return; } }
    api.keys[k] = down;
    if (game.key && game.key(k, down, e) !== false) { e.preventDefault(); e.stopPropagation(); }
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !game) return;
    if (b.dataset.mg === 'close') return close();
    if (game.click) game.click(b, api);
  }
  function onPointer(e) {
    if (game && game.pointer && e.target.tagName === 'CANVAS') {
      const r = e.target.getBoundingClientRect();
      game.pointer((e.clientX - r.left) / r.width * game.W, (e.clientY - r.top) / r.height * game.H, api);
    }
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (game.update) game.update(dt, api);
    if (game && game.render) game.render(api.ctx, now, api);
  }
  return { open, close, isOpen: () => !!game };
})();

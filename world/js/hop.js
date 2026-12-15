// Pixelia — "Hop Quest": a side-scrolling platformer played in the Pixel Arcade.
// The hero is the player's own avatar.
'use strict';
const Hop = (() => {
  const T = 16, ROWS = 13, VW = 384, VH = ROWS * T;
  const GRAV = 1150, GRAV_HOLD = 600, JUMP = 325, WALK = 95, RUN = 150, ACC = 900, AIR = 650, FRIC = 1100, MAXFALL = 390;

  // --- level chunks: g = the two ground rows, r = other rows by index (0 = top)
  const CH = {
    start: { g: '############', r: { 8: '     ooo    ', 10: ' P          ' } },
    blocks: { g: '################', r: { 5: '      ?         ', 8: '    B?B?B       ', 10: '           S    ' } },
    gap: { g: '#####   ######', r: { 7: '     ooo      ' } },
    pyramid: { g: '################', r: { 6: '       oo       ', 7: '      XXXX      ', 8: '     XXXXXX     ', 9: '    XXXXXXXX    ', 10: '   XXXXXXXXXX   ' } },
    sky: { g: '###              ###', r: { 5: '         ooo        ', 6: '        =====       ', 8: '   ====        ==== ', 10: '             b      ' } },
    spikes: { g: '##################', r: { 8: '     ?     ?      ', 10: '  ^^    K    ^^   ' } },
    columns: { g: '##################', r: { 8: '     ooo          ', 9: '    XX      XX    ', 10: '    XX  S S XX    ' } },
    bricks: { g: '################', r: { 6: '     o  o  o    ', 7: '     BBB!BBB    ', 10: '        S       ' } },
    stones: { g: '###            ###', r: { 8: '      o    o      ', 9: '     XX   XX      ' } },
    parade: { g: '####################', r: { 8: '   ?B?B?            ', 10: '        S   S   S   ' } },
    check: { g: '########', r: { 10: '   C    ' } },
    climb: { g: '####  ##########', r: { 4: '          ooo   ', 5: '         XXXXX  ', 7: '      ===       ', 9: '  ===           ' } },
    bats: { g: '##################', r: { 5: '    b       b     ', 8: '   ?    B?B   ?   ' } },
    end: { g: '################', r: { 10: '          F     ' } },
  };
  const LEVELS = [
    { name: 'Meadow Run', chunks: ['start', 'blocks', 'gap', 'parade', 'pyramid', 'check', 'spikes', 'bricks', 'stones', 'end'] },
    { name: 'Sky Steps', chunks: ['start', 'sky', 'columns', 'gap', 'climb', 'check', 'spikes', 'stones', 'sky', 'bricks', 'end'] },
    { name: 'Bat Bridge', chunks: ['start', 'parade', 'bats', 'stones', 'sky', 'check', 'climb', 'columns', 'spikes', 'sky', 'gap', 'pyramid', 'bats', 'end'] },
  ];
  const SKY = { spring: ['#9fd8ff', '#e8f6ff', '#8fd18a', '#6cb86a'], summer: ['#5ec2ff', '#c8ecff', '#5aab45', '#3f8f3a'], autumn: ['#f7b977', '#ffe3c2', '#c98a3e', '#a8662f'], winter: ['#b9cfe6', '#eef4fb', '#dfe9f3', '#c3d3e4'] };

  let root, cv, ctx, raf = 0, last = 0, cfg, season, onClose, keys = {}, pressed = {}, state = 'menu';
  let grid, cols, ents, parts, p, cam, startPos, cp, goalX, lv, hearts, coins, score, time, earned = 0, flagAnim = 0, tiles, sfx;
  let kd, ku;

  // ------------------------------------------------------------------ audio
  function beep(f, d = 0.08, type = 'square', vol = 0.05, slide = 0) {
    try {
      sfx = sfx || new (window.AudioContext || window.webkitAudioContext)();
      const o = sfx.createOscillator(), g = sfx.createGain(), t = sfx.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(sfx.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* no audio */ }
  }

  // ------------------------------------------------------------------ open / close
  function open(opts) {
    cfg = opts.cfg; season = opts.season || 'summer'; onClose = opts.onClose; earned = 0;
    root = document.getElementById('hop');
    root.innerHTML = `
      <div class="hop-box">
        <div class="hop-hud">
          <span id="hpHearts"></span><span>🪙 <b id="hpCoins">0</b></span><span>⭐ <b id="hpScore">0</b></span><span>⏱ <b id="hpTime">0</b></span>
          <span id="hpLevel" class="lvl"></span>
          <button data-a="pause" title="Pause (P)">⏸</button><button data-a="quit" title="Leave the arcade machine">✕</button>
        </div>
        <div class="hop-stage"><canvas id="hpCv" width="${VW}" height="${VH}"></canvas><div class="hop-screen"></div></div>
        <div class="hop-touch">
          <div><button data-k="left">◀</button><button data-k="right">▶</button></div>
          <div><button data-k="run">RUN</button><button data-k="jump" class="big">JUMP</button></div>
        </div>
        <p class="hop-keys">← → / A D move · Space / ↑ / W jump · Shift run · P pause · Esc leave</p>
      </div>`;
    root.classList.add('show');
    cv = root.querySelector('#hpCv'); ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    tiles = makeTiles();
    root.addEventListener('click', onClick);
    kd = e => onKey(e, true); ku = e => onKey(e, false);
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    window.addEventListener('resize', fit);
    for (const b of root.querySelectorAll('.hop-touch button')) {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; pressed[k] = true; });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { keys[k] = false; });
    }
    fit(); menu();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function close() {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true);
    window.removeEventListener('resize', fit);
    root.removeEventListener('click', onClick);
    root.classList.remove('show'); root.innerHTML = '';
    keys = {};
    onClose && onClose(earned);
  }
  function fit() {
    const st = root.querySelector('.hop-stage'); if (!st) return;
    const maxW = Math.min(window.innerWidth - 24, 1400), maxH = window.innerHeight - 170;
    const k = Math.max(1, Math.min(maxW / VW, maxH / VH));
    const s = k >= 2 ? Math.floor(k) : k;
    cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px';
  }
  const KMAP = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'jump', arrowup: 'jump', w: 'jump', z: 'jump', shift: 'run', x: 'run' };
  function onKey(e, down) {
    if (!root.classList.contains('show')) return;
    const k = e.key.toLowerCase();
    if (down && k === 'escape') { e.preventDefault(); e.stopPropagation(); if (state === 'play') pause(); else close(); return; }
    if (down && k === 'p') { if (state === 'play') pause(); else if (state === 'pause') resume(); }
    if (down && k === 'enter') { const b = root.querySelector('.hop-screen button.primary'); if (b) b.click(); }
    const m = KMAP[k];
    if (m) { e.preventDefault(); e.stopPropagation(); if (down && !keys[m]) pressed[m] = true; keys[m] = down; }
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'quit') close();
    if (a === 'pause') state === 'play' ? pause() : state === 'pause' ? resume() : 0;
    if (a === 'resume') resume();
    if (a === 'menu') menu();
    if (a === 'level') startLevel(+b.dataset.i);
    if (a === 'retry') startLevel(lv);
    if (a === 'next') startLevel(lv + 1);
  }
  function screen(html) {
    const s = root.querySelector('.hop-screen');
    s.innerHTML = html || ''; s.classList.toggle('show', !!html);
  }
  function menu() {
    state = 'menu';
    const unlocked = U.store.get('hop.unlocked', 1), best = U.store.get('hop.best', {});
    screen(`<h2>HOP QUEST</h2><p>Run, jump and stomp your way to the flag — as <b>${esc(cfg.name)}</b>!</p>
      <div class="hop-levels">${LEVELS.map((L, i) => `<button data-a="level" data-i="${i}" ${i < unlocked ? '' : 'disabled'} class="${i === 0 ? 'primary' : ''}">
      <b>${i + 1}. ${L.name}</b><small>${i < unlocked ? (best[i] ? '⭐ best ' + best[i] : 'not cleared yet') : '🔒 clear level ' + i}</small></button>`).join('')}</div>
      <p class="tip">Coins you collect go to your wallet in the world.</p>`);
    buildLevel(0);
  }
  function pause() { state = 'pause'; screen(`<h2>Paused</h2><div class="row"><button class="primary" data-a="resume">▶ Resume</button><button data-a="menu">Levels</button><button data-a="quit">Leave</button></div>`); }
  function resume() { state = 'play'; screen(''); last = performance.now(); }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ------------------------------------------------------------------ level
  function buildLevel(i) {
    lv = i;
    const L = LEVELS[i];
    const rows = Array.from({ length: ROWS }, () => []);
    for (const name of L.chunks) {
      const c = CH[name], w = c.g.length;
      for (let r = 0; r < ROWS; r++) {
        const s = (r >= 11 ? c.g : (c.r[r] || '')).padEnd(w, ' ').slice(0, w);
        rows[r].push(...s);
      }
    }
    grid = rows; cols = rows[0].length; ents = []; parts = []; cp = null; goalX = (cols - 4) * T;
    for (let r = 0; r < ROWS; r++) for (let x = 0; x < cols; x++) {
      const ch = grid[r][x];
      if (ch === 'P') { startPos = { x: x * T + 2, y: (r + 1) * T }; grid[r][x] = ' '; }
      else if (ch === 'S' || ch === 'K') { ents.push({ t: ch, x: x * T + 1, y: (r + 1) * T - 12, w: 14, h: 12, vx: -32, vy: 0, alive: true, dead: 0, ph: Math.random() * 6 }); grid[r][x] = ' '; }
      else if (ch === 'b') { ents.push({ t: 'b', x0: x * T, y0: r * T, x: x * T, y: r * T, w: 14, h: 10, alive: true, dead: 0, ph: Math.random() * 6 }); grid[r][x] = ' '; }
      else if (ch === 'C') { cp = { x: x * T, y: (r + 1) * T, on: false }; grid[r][x] = ' '; }
      else if (ch === 'F') { goalX = x * T + 6; grid[r][x] = ' '; }
    }
    p = { x: startPos.x, y: startPos.y - 26, w: 12, h: 26, vx: 0, vy: 0, face: 1, ground: false, coy: 0, jb: 0, inv: 0, anim: 0, spawn: { x: startPos.x, y: startPos.y } };
    cam = 0; flagAnim = 0;
    root.querySelector('#hpLevel').textContent = (i + 1) + '. ' + L.name;
  }
  function startLevel(i) {
    if (i >= LEVELS.length) { menu(); return; }
    buildLevel(i);
    hearts = 3; coins = 0; score = 0; time = 0; pressed = {};
    state = 'play'; screen(''); hud(); last = performance.now();
    beep(523, 0.08); setTimeout(() => beep(784, 0.12), 90);
  }
  const solidCh = c => c === '#' || c === 'B' || c === '?' || c === '!' || c === 'X' || c === 'U';
  const at = (tx, ty) => (ty < 0 || ty >= ROWS || tx < 0 || tx >= cols) ? (tx < 0 ? '#' : ' ') : grid[ty][tx];
  const solid = (tx, ty) => solidCh(at(tx, ty));

  // ------------------------------------------------------------------ update
  function update(dt) {
    time += dt;
    const left = keys.left, right = keys.right, run = keys.run;
    const max = run ? RUN : WALK, acc = p.ground ? ACC : AIR;
    if (left && !right) { p.vx = Math.max(-max, p.vx - acc * dt); p.face = -1; }
    else if (right && !left) { p.vx = Math.min(max, p.vx + acc * dt); p.face = 1; }
    else if (p.ground) { const f = FRIC * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
    if (Math.abs(p.vx) > max) p.vx = Math.sign(p.vx) * Math.max(max, Math.abs(p.vx) - acc * dt);
    if (pressed.jump) p.jb = 0.13;
    p.jb -= dt; p.coy -= dt;
    if (p.jb > 0 && (p.ground || p.coy > 0)) { p.vy = -JUMP - Math.abs(p.vx) * 0.12; p.ground = false; p.coy = 0; p.jb = 0; beep(300, 0.12, 'square', 0.04, 300); }
    p.vy = Math.min(MAXFALL, p.vy + (p.vy < 0 && keys.jump ? GRAV_HOLD : GRAV) * dt);
    moveX(p, p.vx * dt, true);
    const wasGround = p.ground;
    moveY(p, p.vy * dt, true);
    if (wasGround && !p.ground && p.vy >= 0) p.coy = 0.1;
    if (p.x < cam) { p.x = cam; p.vx = Math.max(0, p.vx); }
    p.anim += Math.abs(p.vx) * dt;
    if (p.inv > 0) p.inv -= dt;

    // coins & spikes
    const tx0 = Math.floor(p.x / T), tx1 = Math.floor((p.x + p.w - 1) / T), ty0 = Math.floor(p.y / T), ty1 = Math.floor((p.y + p.h - 1) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const c = at(tx, ty);
      if (c === 'o') { grid[ty][tx] = ' '; getCoin(tx * T + 8, ty * T + 8); }
      if (c === '^' && p.y + p.h > ty * T + 8) hurt();
    }
    // checkpoint & goal
    if (cp && !cp.on && p.x > cp.x) { cp.on = true; p.spawn = { x: cp.x, y: cp.y }; beep(660, 0.1); setTimeout(() => beep(990, 0.15), 100); burst(cp.x + 8, cp.y - 30, '#7bd389', 12); }
    if (p.x + p.w >= goalX) return clear();
    if (p.y > VH + 30) fall();

    // enemies
    for (const e of ents) {
      if (!e.alive) { e.dead += dt; continue; }
      if (Math.abs(e.x - p.x) > VW * 1.2) continue;
      e.ph += dt;
      if (e.t === 'b') { e.x = e.x0 + Math.sin(e.ph * 1.3) * 36; e.y = e.y0 + Math.sin(e.ph * 3) * 10; }
      else {
        e.vy = Math.min(MAXFALL, e.vy + GRAV * dt);
        const hit = moveX(e, e.vx * dt);
        if (hit) e.vx = -e.vx;
        else if (e.t === 'K' && e.ground) {
          const fx = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
          if (!solid(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T))) e.vx = -e.vx;
        }
        moveY(e, e.vy * dt);
        if (e.y > VH + 40) e.alive = false;
      }
      if (overlap(p, e)) {
        if (e.t !== 'K' && p.vy > 0 && p.y + p.h - e.y < 11) {
          e.alive = false; e.dead = 0; p.vy = keys.jump ? -JUMP * 1.05 : -230; addScore(100, e.x + 7, e.y);
          burst(e.x + 7, e.y + 6, e.t === 'b' ? '#6c5ce7' : '#7bd389', 8); beep(200, 0.1, 'square', 0.05, -120);
        } else hurt(e);
      }
    }
    // items & particles
    for (const q of parts) {
      q.t += dt;
      if (q.kind === 'heart') {
        q.vy = Math.min(MAXFALL, q.vy + GRAV * 0.6 * dt);
        if (q.t > 0.35) { if (moveX(q, q.vx * dt)) q.vx = -q.vx; moveY(q, q.vy * dt); } else q.y -= 30 * dt;
        if (overlap(p, q)) { q.dead = true; hearts = Math.min(5, hearts + 1); hud(); beep(880, 0.08); setTimeout(() => beep(1320, 0.12), 80); burst(q.x + 6, q.y + 6, '#ff8fb1', 10); }
        if (q.y > VH + 20) q.dead = true;
      } else {
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt;
        if (q.t > q.life) q.dead = true;
      }
    }
    parts = parts.filter(q => !q.dead);
    cam = U.clamp(p.x - VW * 0.4, cam, cols * T - VW);
    pressed = {};
    hudTime();
  }
  function moveX(o, dx, isPlayer) {
    o.x += dx;
    const ty0 = Math.floor(o.y / T), ty1 = Math.floor((o.y + o.h - 1) / T);
    if (dx > 0) {
      const tx = Math.floor((o.x + o.w) / T);
      for (let ty = ty0; ty <= ty1; ty++) if (solid(tx, ty)) { o.x = tx * T - o.w - 0.01; if (isPlayer) o.vx = 0; return true; }
    } else if (dx < 0) {
      const tx = Math.floor(o.x / T);
      for (let ty = ty0; ty <= ty1; ty++) if (solid(tx, ty)) { o.x = (tx + 1) * T; if (isPlayer) o.vx = 0; return true; }
    }
    return false;
  }
  function moveY(o, dy, isPlayer) {
    const prevB = o.y + o.h;
    o.y += dy; o.ground = false;
    const tx0 = Math.floor(o.x / T), tx1 = Math.floor((o.x + o.w - 1) / T);
    if (dy > 0) {
      const ty = Math.floor((o.y + o.h) / T);
      for (let tx = tx0; tx <= tx1; tx++) if (solid(tx, ty) || (at(tx, ty) === '=' && prevB <= ty * T + 0.5)) { o.y = ty * T - o.h; o.vy = 0; o.ground = true; return; }
    } else if (dy < 0) {
      const ty = Math.floor(o.y / T);
      let best = -1, bd = 99;
      for (let tx = tx0; tx <= tx1; tx++) if (solid(tx, ty)) { const d = Math.abs(tx * T + 8 - (o.x + o.w / 2)); if (d < bd) { bd = d; best = tx; } }
      if (best >= 0) { o.y = (ty + 1) * T; o.vy = 0; if (isPlayer) bump(best, ty); }
    }
  }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function bump(tx, ty) {
    const c = grid[ty][tx];
    for (const e of ents) if (e.alive && e.t !== 'b' && Math.abs(e.x + 7 - (tx * T + 8)) < 14 && Math.abs(e.y + e.h - ty * T) < 3) { e.alive = false; addScore(100, e.x, e.y); }
    if (c === 'B') {
      grid[ty][tx] = ' '; addScore(50);
      for (let i = 0; i < 4; i++) parts.push({ kind: 'deb', x: tx * T + 4 + (i % 2) * 8, y: ty * T + 4 + (i >> 1) * 8, vx: (i % 2 ? 60 : -60), vy: -200 + (i >> 1) * 60, g: GRAV, t: 0, life: 1, c: '#c0603a' });
      beep(120, 0.12, 'square', 0.06, -60);
    } else if (c === '?') {
      grid[ty][tx] = 'U'; getCoin(tx * T + 8, ty * T - 8, true);
    } else if (c === '!') {
      grid[ty][tx] = 'U';
      parts.push({ kind: 'heart', x: tx * T + 2, y: ty * T - 2, w: 12, h: 12, vx: 50, vy: 0, t: 0 });
      beep(520, 0.15, 'triangle', 0.06, 400);
    } else beep(90, 0.05, 'square', 0.03);
  }
  function getCoin(x, y, pop) {
    coins++; earned++; addScore(10); hud();
    beep(988, 0.06, 'square', 0.04); setTimeout(() => beep(1319, 0.1, 'square', 0.04), 60);
    if (pop) parts.push({ kind: 'coin', x: x - 4, y, vx: 0, vy: -180, g: 600, t: 0, life: 0.5 });
  }
  function addScore(n, x, y) { score += n; if (x != null) parts.push({ kind: 'txt', s: '+' + n, x, y, vx: 0, vy: -40, t: 0, life: 0.8 }); hud(); }
  function burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 80; parts.push({ kind: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 200, t: 0, life: 0.5, c }); } }
  function hurt(e) {
    if (p.inv > 0) return;
    hearts--; hud(); p.inv = 1.6; p.vy = -220; p.vx = (e ? (p.x < e.x ? -1 : 1) : -p.face) * 130;
    beep(160, 0.25, 'sawtooth', 0.05, -100);
    if (hearts <= 0) gameOver();
  }
  function fall() {
    hearts--; hud(); beep(400, 0.4, 'triangle', 0.06, -350);
    if (hearts <= 0) return gameOver();
    p.x = p.spawn.x; p.y = p.spawn.y - p.h - 1; p.vx = 0; p.vy = 0; p.inv = 2;
    cam = U.clamp(p.x - VW * 0.4, 0, cols * T - VW);
  }
  function gameOver() {
    state = 'dead';
    screen(`<h2>Game over</h2><p>You collected 🪙 ${coins} coins (they're still yours!).</p><div class="row"><button class="primary" data-a="retry">↻ Try again</button><button data-a="menu">Levels</button><button data-a="quit">Leave</button></div>`);
  }
  function clear() {
    state = 'clear';
    const bonus = Math.max(0, Math.round(240 - time)) * 5 + hearts * 100;
    score += bonus;
    const best = U.store.get('hop.best', {});
    const rec = !best[lv] || score > best[lv];
    if (rec) { best[lv] = score; U.store.set('hop.best', best); }
    U.store.set('hop.unlocked', Math.max(U.store.get('hop.unlocked', 1), Math.min(LEVELS.length, lv + 2)));
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.14, 'square', 0.05), i * 110));
    const isLast = lv >= LEVELS.length - 1;
    screen(`<h2>${isLast ? 'You beat Hop Quest! 🏆' : 'Level clear! 🚩'}</h2>
      <p>🪙 ${coins} coins · ❤️ ${hearts} hearts · ⏱ ${time.toFixed(1)}s<br>Bonus +${bonus} · Score <b>${score}</b>${rec ? ' — new best!' : ''}</p>
      <div class="row">${isLast ? '' : '<button class="primary" data-a="next">Next level ▶</button>'}<button ${isLast ? 'class="primary"' : ''} data-a="menu">Levels</button><button data-a="quit">Leave</button></div>`);
    hud();
  }
  function hud() {
    const h = root.querySelector('#hpHearts'); if (!h) return;
    h.textContent = '❤️'.repeat(Math.max(0, hearts || 0)) + '🖤'.repeat(Math.max(0, 3 - (hearts || 0)));
    root.querySelector('#hpCoins').textContent = coins || 0;
    root.querySelector('#hpScore').textContent = score || 0;
  }
  let lastSec = -1;
  function hudTime() { const s = Math.floor(time); if (s !== lastSec) { lastSec = s; root.querySelector('#hpTime').textContent = s; } }

  // ------------------------------------------------------------------ drawing
  function makeTiles() {
    const S = WD.SP[season] || WD.SP.summer;
    const mk = fn => { const [c, x] = U.canvas(T, T); fn(U.pen(x)); return c; };
    const dirt = '#8a5a3a', dirt2 = '#74482d';
    const top = season === 'winter' ? ['#ffffff', '#dfe9f3'] : season === 'autumn' ? ['#b5a24a', '#8f8238'] : [S.grass, S.g2];
    return {
      top: mk(p => { p.R(0, 0, 16, 16, dirt); p.R(0, 0, 16, 5, top[0]); for (let x = 0; x < 16; x += 3) p.R(x, 5, 2, 1 + (x % 2), top[0]); p.R(0, 4, 16, 1, top[1]); p.P(4, 10, dirt2); p.P(11, 13, dirt2); if (season === 'autumn') { p.P(3, 1, '#de7a2c'); p.P(12, 2, '#c9452f'); } }),
      dirt: mk(p => { p.R(0, 0, 16, 16, dirt); p.P(4, 5, dirt2); p.P(11, 10, dirt2); p.P(7, 13, dirt2); p.P(13, 3, '#9a6a48'); }),
      B: mk(p => { p.R(0, 0, 16, 16, '#c0603a'); p.R(0, 0, 16, 1, '#e08a5a'); for (const y of [3, 7, 11, 15]) p.R(0, y, 16, 1, '#7a3a24'); for (let r = 0; r < 4; r++) for (let x = (r % 2) * 4; x < 16; x += 8) p.R(x, r * 4, 1, 3, '#7a3a24'); }),
      q: mk(p => { p.R(0, 0, 16, 16, '#f2b632'); p.R(0, 0, 16, 1, '#ffe08a'); p.R(0, 15, 16, 1, '#b07a1a'); p.R(15, 0, 1, 16, '#b07a1a'); for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) p.P(x, y, '#b07a1a'); p.R(6, 3, 4, 2, '#7a4a10'); p.R(9, 5, 2, 3, '#7a4a10'); p.R(7, 8, 2, 2, '#7a4a10'); p.R(7, 11, 2, 2, '#7a4a10'); }),
      h: mk(p => { p.R(0, 0, 16, 16, '#ff8fb1'); p.R(0, 0, 16, 1, '#ffd0de'); p.R(0, 15, 16, 1, '#c45a7a'); p.R(15, 0, 1, 16, '#c45a7a'); p.R(4, 5, 3, 2, '#fff'); p.R(9, 5, 3, 2, '#fff'); p.R(3, 6, 10, 3, '#fff'); p.R(5, 9, 6, 2, '#fff'); p.R(7, 11, 2, 1, '#fff'); }),
      U: mk(p => { p.R(0, 0, 16, 16, '#9a7a5a'); p.R(0, 0, 16, 1, '#b89a78'); p.R(0, 15, 16, 1, '#6a5038'); p.R(15, 0, 1, 16, '#6a5038'); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) p.P(x, y, '#6a5038'); }),
      X: mk(p => { p.R(0, 0, 16, 16, '#9a9aa8'); p.R(0, 0, 16, 2, '#c4c4cf'); p.R(0, 0, 2, 16, '#b4b4c0'); p.R(0, 14, 16, 2, '#6c6c7a'); p.R(14, 0, 2, 16, '#7c7c8a'); if (season === 'winter') p.R(0, 0, 16, 2, '#ffffff'); }),
      eq: mk(p => { p.R(0, 0, 16, 5, '#b27b47'); p.R(0, 0, 16, 1, '#d9a35a'); p.R(0, 4, 16, 1, '#7a5230'); p.R(3, 5, 2, 3, '#7a5230'); p.R(11, 5, 2, 3, '#7a5230'); if (season === 'winter') p.R(0, 0, 16, 1, '#ffffff'); }),
      sp: mk(p => { for (let i = 0; i < 4; i++) { p.poly([[i * 4, 16], [i * 4 + 2, 8], [i * 4 + 4, 16]], '#b4b4c0'); p.line(i * 4 + 2, 9, i * 4 + 2, 15, '#e4e4ec'); } }),
    };
  }
  function hills(par, color, amp, base, freq) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, VH);
    for (let x = 0; x <= VW; x += 4) {
      const wx = x + cam * par;
      ctx.lineTo(x, base - (Math.sin(wx * freq) * 0.6 + Math.sin(wx * freq * 2.3 + 1) * 0.4) * amp);
    }
    ctx.lineTo(VW, VH); ctx.fill();
  }
  function render(now) {
    const sk = SKY[season] || SKY.summer;
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 157 - cam * 0.1 + now * 0.004) % (VW + 80) + VW + 80) % (VW + 80) - 40, y = 18 + (i * 37) % 60;
      ctx.fillRect(x, y, 26, 6); ctx.fillRect(x + 5, y - 4, 14, 4); ctx.fillRect(x - 4, y + 2, 34, 4);
    }
    hills(0.2, sk[2] + '99', 26, 150, 0.012);
    hills(0.45, sk[3], 20, 175, 0.02);
    if (season === 'winter') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { const x = (i * 97 + now * 0.02 * (1 + i % 3)) % VW, y = (i * 53 + now * 0.03 * (1 + i % 2)) % VH; ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2)); } }
    const c0 = Math.floor(cam / T), c1 = Math.min(cols - 1, c0 + Math.ceil(VW / T) + 1), ox = -Math.round(cam);
    const spin = Math.abs(Math.sin(now / 180));
    for (let ty = 0; ty < ROWS; ty++) for (let tx = c0; tx <= c1; tx++) {
      const c = grid[ty][tx], x = tx * T + ox, y = ty * T;
      if (c === '#') ctx.drawImage(at(tx, ty - 1) === '#' ? tiles.dirt : tiles.top, x, y);
      else if (c === 'B') ctx.drawImage(tiles.B, x, y);
      else if (c === '?') { ctx.drawImage(tiles.q, x, y); if (Math.floor(now / 250) % 6 === tx % 6) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 2, y + 2, 3, 12); } }
      else if (c === '!') ctx.drawImage(tiles.h, x, y);
      else if (c === 'U') ctx.drawImage(tiles.U, x, y);
      else if (c === 'X') ctx.drawImage(tiles.X, x, y);
      else if (c === '=') ctx.drawImage(tiles.eq, x, y);
      else if (c === '^') ctx.drawImage(tiles.sp, x, y);
      else if (c === 'o') coin(x + 8, y + 8 + Math.sin(now / 300 + tx) * 1.5, spin);
    }
    // checkpoint + goal flag
    if (cp) { const x = cp.x + ox + 7; ctx.fillStyle = '#5a5a66'; ctx.fillRect(x, cp.y - 40, 2, 40); ctx.fillStyle = cp.on ? '#7bd389' : '#b4b4c0'; ctx.fillRect(x + 2, cp.y - 40 + (cp.on ? 0 : 22), 12, 8); }
    const gx = goalX + ox;
    if (gx > -40 && gx < VW + 40) {
      ctx.fillStyle = '#5a5a66'; ctx.fillRect(gx, 3 * T, 3, 8 * T); ctx.fillStyle = '#ffd166'; ctx.fillRect(gx - 2, 3 * T - 5, 7, 6);
      const wave = Math.sin(now / 150) * 2;
      ctx.fillStyle = '#e8505b'; ctx.beginPath(); ctx.moveTo(gx + 3, 3 * T + 2); ctx.lineTo(gx + 24, 3 * T + 8 + wave); ctx.lineTo(gx + 3, 3 * T + 16); ctx.fill();
      ctx.fillStyle = '#9a9aa8'; ctx.fillRect(gx - 5, 11 * T - 6, 13, 6);
    }
    for (const e of ents) {
      const x = Math.round(e.x + ox), y = Math.round(e.y);
      if (x < -30 || x > VW + 30) continue;
      if (!e.alive) { if (e.dead < 0.4 && e.t !== 'b') { ctx.fillStyle = e.t === 'S' ? '#5fbf4a' : '#8a5ad8'; ctx.fillRect(x, y + 8, 14, 4); } continue; }
      if (e.t === 'S') slime(x, y, now); else if (e.t === 'K') spiky(x, y, e.vx); else bat(x, y, now);
    }
    for (const q of parts) {
      const x = Math.round(q.x + ox), y = Math.round(q.y);
      if (q.kind === 'heart') { ctx.drawImage(tiles.h, 2, 4, 12, 9, x, y + 2, 12, 9); }
      else if (q.kind === 'coin') coin(x + 4, y, 1);
      else if (q.kind === 'deb') { ctx.fillStyle = q.c; ctx.fillRect(x, y, 5, 5); }
      else if (q.kind === 'dot') { ctx.fillStyle = q.c; ctx.fillRect(x, y, 2, 2); }
      else if (q.kind === 'txt') { ctx.font = 'bold 8px monospace'; ctx.fillStyle = '#1f1f2e'; ctx.fillText(q.s, x + 1, y + 1); ctx.fillStyle = '#fff'; ctx.fillText(q.s, x, y); }
    }
    if (!(p.inv > 0 && Math.floor(now / 80) % 2)) {
      const fr = !p.ground ? 1 : Math.abs(p.vx) > 5 ? [0, 1, 2, 3][Math.floor(p.anim / 9) % 4] : 0;
      AV.draw(ctx, cfg, Math.round(p.x + p.w / 2 + ox), Math.round(p.y + p.h), p.face < 0 ? 'left' : 'right', fr, 1);
    }
  }
  function coin(x, y, k) {
    const w = Math.max(1, Math.round(6 * k));
    ctx.fillStyle = '#b07a1a'; ctx.fillRect(x - w / 2 - 1, y - 6, w + 2, 12);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - w / 2, y - 5, w, 10);
    if (w > 3) { ctx.fillStyle = '#fff3c4'; ctx.fillRect(x - w / 2 + 1, y - 4, 1, 6); }
  }
  function slime(x, y, now) {
    const sq = Math.abs(Math.sin(now / 160)) * 2;
    ctx.fillStyle = '#2f7a2f'; ctx.fillRect(x, y + 3 + sq, 14, 9 - sq); ctx.fillRect(x + 2, y + 1 + sq, 10, 2);
    ctx.fillStyle = '#5fbf4a'; ctx.fillRect(x + 1, y + 4 + sq, 12, 7 - sq); ctx.fillRect(x + 3, y + 2 + sq, 8, 2);
    ctx.fillStyle = '#9be38a'; ctx.fillRect(x + 3, y + 4 + sq, 2, 2);
    ctx.fillStyle = '#1f1f2e'; ctx.fillRect(x + 4, y + 6 + sq, 2, 2); ctx.fillRect(x + 9, y + 6 + sq, 2, 2);
  }
  function spiky(x, y, vx) {
    ctx.fillStyle = '#4a2f7a'; ctx.fillRect(x, y + 4, 14, 8);
    ctx.fillStyle = '#8a5ad8'; ctx.fillRect(x + 1, y + 4, 12, 6);
    ctx.fillStyle = '#e4e4ec'; for (let i = 0; i < 4; i++) { ctx.fillRect(x + 1 + i * 3, y + 1, 2, 3); ctx.fillRect(x + 2 + i * 3, y, 1, 1); }
    ctx.fillStyle = '#ffd166'; ctx.fillRect(vx < 0 ? x + 1 : x + 10, y + 7, 3, 3);
    ctx.fillStyle = '#1f1f2e'; ctx.fillRect(vx < 0 ? x + 2 : x + 11, y + 8, 1, 1);
  }
  function bat(x, y, now) {
    const f = Math.floor(now / 120) % 2;
    ctx.fillStyle = '#3b2a6b'; ctx.fillRect(x + 4, y + 2, 6, 7);
    if (f) { ctx.fillRect(x, y, 4, 4); ctx.fillRect(x + 10, y, 4, 4); } else { ctx.fillRect(x, y + 5, 4, 3); ctx.fillRect(x + 10, y + 5, 4, 3); }
    ctx.fillStyle = '#6c5ce7'; ctx.fillRect(x + 5, y + 3, 4, 4);
    ctx.fillStyle = '#ff4f6b'; ctx.fillRect(x + 5, y + 4, 1, 1); ctx.fillRect(x + 8, y + 4, 1, 1);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (state === 'play') update(dt);
    render(now);
  }
  return { open, isOpen: () => root && root.classList.contains('show') };
})();

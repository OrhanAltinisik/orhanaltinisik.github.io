// Pixelia — "Coin Clash": 2 players on one keyboard. Grab more coins than your friend in 60 seconds.
// Dash into the other player to knock coins out of their pockets!
'use strict';
const Duel = (() => {
  const W = 320, H = 200, AR = { x: 12, y: 22, w: 296, h: 170 };
  let api, st, pl, coins, fx, time, spawnT, cfg2, rocks;
  const CTRL = [
    { up: 'w', down: 's', left: 'a', right: 'd', dash: 'f', name: 'P1', col: '#4cc9f0' },
    { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', dash: 'l', alt: 'shift', name: 'P2', col: '#ff6f91' },
  ];

  function mk(i, cfg) { return { i, cfg, x: i ? AR.x + AR.w - 40 : AR.x + 40, y: AR.y + AR.h / 2 + 10, vx: 0, vy: 0, dir: i ? 'left' : 'right', score: 0, dash: 0, cd: 0, stun: 0, walk: 0 }; }
  function start() {
    pl = [mk(0, api.cfg), mk(1, cfg2)]; coins = []; fx = []; time = 60; spawnT = 0; st = 'play';
    rocks = [[160, 80], [100, 150], [220, 150], [80, 60], [240, 60]].map(([x, y]) => ({ x, y }));
    for (let i = 0; i < 6; i++) spawn();
    api.screen('');
  }
  function free(x, y) { return !rocks.some(r => Math.hypot(r.x - x, r.y - y) < 18); }
  function spawn(x, y, big) {
    if (coins.length > 26) return;
    let tries = 0;
    if (x == null) do { x = AR.x + 10 + Math.random() * (AR.w - 20); y = AR.y + 16 + Math.random() * (AR.h - 22); } while (!free(x, y) && ++tries < 20);
    coins.push({ x, y, vx: 0, vy: 0, big: big || Math.random() < 0.1, t: 0 });
  }
  function menu() {
    st = 'menu';
    api.screen(`<h2>COIN CLASH</h2><p>Two players, one keyboard! Grab more coins than your friend in 60 seconds.<br>
      <b style="color:#4cc9f0">${U.esc(api.cfg.name)}</b>: WASD move · F dash &nbsp;&nbsp; <b style="color:#ff6f91">${U.esc(cfg2.name)}</b>: Arrows move · L or Right-Shift dash</p>
      <p class="tip">Dash into the other player to knock 3 coins out of them! Big coins = 5.</p>
      <div class="row"><button class="primary" data-a="go">▶ Start</button><button data-a="p2">🎲 New look for Player 2</button></div>`);
  }
  function end() {
    st = 'over';
    const [a, b] = pl, win = a.score === b.score ? null : a.score > b.score ? a : b;
    if (win === a) api.earned += 3; else if (!win) api.earned += 1;
    U.beep(523, 0.15, 'triangle'); setTimeout(() => U.beep(784, 0.25, 'triangle'), 150);
    api.screen(`<h2>${win ? `🏆 ${U.esc(win.cfg.name)} wins!` : '🤝 A tie!'}</h2><p><b style="color:#4cc9f0">${U.esc(a.cfg.name)}</b> ${a.score} — ${b.score} <b style="color:#ff6f91">${U.esc(b.cfg.name)}</b></p>
      <div class="row"><button class="primary" data-a="go">↻ Rematch</button><button data-a="menu">Menu</button><button data-mg="close">Leave</button></div>`);
  }
  function pop(x, y, t, c) { fx.push({ x, y, t, c, life: 0.8 }); }

  return {
    title: '⚔️ Coin Clash — 2 players', W, H,
    keys: 'P1: WASD + F dash · P2: Arrows + L / Right-Shift dash',
    init(a) {
      api = a; cfg2 = AV.sanitize(AV.random()); cfg2.name = 'Player 2';
      api.ctrl('');
      menu();
    },
    click(b) {
      const a = b.dataset.a;
      if (a === 'go') start(); else if (a === 'menu') menu();
      else if (a === 'p2') { cfg2 = AV.sanitize(AV.random()); cfg2.name = 'Player 2'; menu(); }
    },
    key(k, down, e) {
      if (st !== 'play') return false;
      const watched = CTRL.flatMap(c => [c.up, c.down, c.left, c.right, c.dash, c.alt]).filter(Boolean);
      if (!watched.includes(k)) return false;
      if (down && e && e.code === 'ShiftRight') api.keys['shift-r'] = true;
      if (!down && e && e.code === 'ShiftRight') api.keys['shift-r'] = false;
    },
    update(dt) {
      for (const f of fx) { f.life -= dt; f.y -= 20 * dt; }
      fx = fx.filter(f => f.life > 0);
      if (st !== 'play') return;
      time -= dt; if (time <= 0) { time = 0; end(); return; }
      spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = 0.9; }
      const K = api.keys;
      for (const p of pl) {
        const c = CTRL[p.i];
        p.cd = Math.max(0, p.cd - dt); p.stun = Math.max(0, p.stun - dt); p.dash = Math.max(0, p.dash - dt);
        let mx = 0, my = 0;
        if (!p.stun) { if (K[c.left]) mx--; if (K[c.right]) mx++; if (K[c.up]) my--; if (K[c.down]) my++; }
        const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
        if (mx < 0) p.dir = 'left'; else if (mx > 0) p.dir = 'right'; else if (my < 0) p.dir = 'up'; else if (my > 0) p.dir = 'down';
        const wantDash = K[c.dash] || (p.i === 1 && K['shift-r']);
        if (wantDash && !p.cd && !p.stun && (mx || my)) { p.dash = 0.18; p.cd = 1.1; p.vx = mx * 300; p.vy = my * 300; U.beep(300, 0.08, 'square', 0.04, 200); }
        if (!p.dash) { const sp = 95; p.vx = U.lerp(p.vx, mx * sp, Math.min(1, dt * 14)); p.vy = U.lerp(p.vy, my * sp, Math.min(1, dt * 14)); }
        const nx = U.clamp(p.x + p.vx * dt, AR.x + 8, AR.x + AR.w - 8), ny = U.clamp(p.y + p.vy * dt, AR.y + 14, AR.y + AR.h - 2);
        if (free(nx, ny - 4)) { p.x = nx; p.y = ny; } else { p.vx *= -0.4; p.vy *= -0.4; }
        if (Math.hypot(p.vx, p.vy) > 10) p.walk += dt * 10;
      }
      // bump
      const [a, b] = pl, d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 16) {
        const nx = (b.x - a.x) / (d || 1), ny = (b.y - a.y) / (d || 1);
        const hitter = a.dash > b.dash ? a : b.dash > a.dash ? b : null;
        if (hitter) {
          const victim = hitter === a ? b : a;
          if (!victim.stun) {
            victim.stun = 0.7; const lose = Math.min(3, victim.score); victim.score -= lose;
            for (let i = 0; i < lose; i++) { const ang = Math.random() * 6.28; coins.push({ x: victim.x, y: victim.y - 6, vx: Math.cos(ang) * 110, vy: Math.sin(ang) * 110, big: false, t: -0.4 }); }
            pop(victim.x, victim.y - 34, lose ? `-${lose}` : 'BONK', '#ff8a8a'); U.beep(160, 0.2, 'sawtooth', 0.05, -60);
          }
          hitter.dash = 0;
        }
        a.x -= nx * 3; a.y -= ny * 3; b.x += nx * 3; b.y += ny * 3;
      }
      // coins
      for (const c of coins) {
        c.t += dt;
        if (c.vx || c.vy) { c.x = U.clamp(c.x + c.vx * dt, AR.x + 6, AR.x + AR.w - 6); c.y = U.clamp(c.y + c.vy * dt, AR.y + 10, AR.y + AR.h - 4); c.vx *= 1 - dt * 4; c.vy *= 1 - dt * 4; if (Math.abs(c.vx) + Math.abs(c.vy) < 4) c.vx = c.vy = 0; }
        if (c.t < 0) continue;
        for (const p of pl) if (!c.got && Math.hypot(p.x - c.x, p.y - 6 - c.y) < 11) {
          c.got = true; const v = c.big ? 5 : 1; p.score += v;
          pop(c.x, c.y - 8, '+' + v, CTRL[p.i].col); U.beep(c.big ? 1320 : 988, 0.06, 'square', 0.035);
        }
      }
      coins = coins.filter(c => !c.got);
      api.stats(`<b style="color:#4cc9f0">${a.score}</b> : <b style="color:#ff6f91">${b.score}</b> · ⏱ ${Math.ceil(time)}`);
    },
    render(g, now) {
      g.fillStyle = '#2d2a4a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#3a3458'; g.fillRect(AR.x, AR.y, AR.w, AR.h);
      for (let x = AR.x; x < AR.x + AR.w; x += 16) for (let y = AR.y; y < AR.y + AR.h; y += 16) if (((x + y) / 16) % 2 === 0) { g.fillStyle = '#423b66'; g.fillRect(x, y, 16, 16); }
      g.strokeStyle = '#b388eb'; g.lineWidth = 2; g.strokeRect(AR.x - 1, AR.y - 1, AR.w + 2, AR.h + 2);
      for (const r of rocks) { g.fillStyle = '#1f1a36'; g.beginPath(); g.ellipse(r.x, r.y + 4, 11, 4, 0, 0, 7); g.fill(); g.fillStyle = '#7a7a9a'; g.beginPath(); g.ellipse(r.x, r.y - 2, 10, 8, 0, 0, 7); g.fill(); g.fillStyle = '#a0a0c0'; g.fillRect(r.x - 5, r.y - 7, 4, 3); }
      for (const c of coins) {
        const s = c.big ? 6 : 4, w = Math.abs(Math.cos(now / 200 + c.x)) * s + 1, bob = Math.sin(now / 250 + c.y) * 1.5;
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(c.x - s / 2, c.y + 3, s, 2);
        g.fillStyle = c.big ? '#ff9f1c' : '#e0a81a'; g.fillRect(c.x - w / 2, c.y - s + bob, w, s * 2);
        g.fillStyle = '#ffe680'; g.fillRect(c.x - w / 2 + 1, c.y - s + 1 + bob, Math.max(1, w - 2), s * 2 - 2);
      }
      if (pl) {
        [...pl].sort((p, q) => p.y - q.y).forEach(p => {
          g.fillStyle = CTRL[p.i].col; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(p.x, p.y, 9, 3.5, 0, 0, 7); g.fill(); g.globalAlpha = 1;
          if (p.dash) { g.globalAlpha = 0.3; AV.draw(g, p.cfg, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.dir, 1); g.globalAlpha = 1; }
          if (!p.stun || Math.floor(now / 80) % 2) AV.draw(g, p.cfg, p.x, p.y, p.dir, Math.hypot(p.vx, p.vy) > 10 ? Math.floor(p.walk) % 4 : 0);
          if (p.stun) { g.font = '9px sans-serif'; g.fillText('💫', p.x - 6, p.y - 40); }
          g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillStyle = CTRL[p.i].col; g.fillText(CTRL[p.i].name, p.x, p.y - 42); g.textAlign = 'left';
        });
      }
      for (const f of fx) { g.globalAlpha = Math.min(1, f.life * 2); g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillStyle = '#1f1a24'; g.fillText(f.t, f.x + 1, f.y + 1); g.fillStyle = f.c; g.fillText(f.t, f.x, f.y); g.textAlign = 'left'; g.globalAlpha = 1; }
      if (pl) {
        g.font = 'bold 12px monospace'; g.fillStyle = '#4cc9f0'; g.fillText(`${api.cfg.name}: ${pl[0].score}`, 14, 15);
        g.textAlign = 'right'; g.fillStyle = '#ff6f91'; g.fillText(`${cfg2.name}: ${pl[1].score}`, 306, 15);
        g.textAlign = 'center'; g.fillStyle = time < 10 ? '#ff8a8a' : '#fff'; g.fillText(Math.ceil(time), 160, 15); g.textAlign = 'left';
      }
    },
  };
})();

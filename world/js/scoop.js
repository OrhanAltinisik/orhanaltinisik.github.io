// Pixelia — "Scoop Shop" (Ice Cream Parlor): build each customer's order before they lose patience.
'use strict';
const Scoop = (() => {
  const FL = [['Vanilla', '#fff1d6'], ['Chocolate', '#7a4a2b'], ['Strawberry', '#ff8fb1'], ['Mint', '#9be3c8'], ['Blueberry', '#8fa8ff'], ['Mango', '#ffb347']];
  const TOPS = [['none', ''], ['Sprinkles', '🌈'], ['Cherry', '🍒'], ['Choco sauce', '🍫']];
  let api, st, cust, build, served, strikes, level, msg, msgT, popT;

  function drawTreat(g, x, y, o, k = 1) {
    // x,y = top of the cone / cup rim; k = scale
    if (o.base === 'cone') {
      g.fillStyle = '#c98a3e'; g.beginPath(); g.moveTo(x - 7 * k, y); g.lineTo(x + 7 * k, y); g.lineTo(x, y + 17 * k); g.fill();
      g.fillStyle = '#a8662f'; for (let i = -1; i <= 1; i++) { g.fillRect(x + i * 4 * k, y + 2 * k, 1 * k, 7 * k); } g.fillRect(x - 5 * k, y + 5 * k, 10 * k, 1 * k);
    } else if (o.base === 'cup') {
      g.fillStyle = '#e8505b'; g.beginPath(); g.moveTo(x - 8 * k, y); g.lineTo(x + 8 * k, y); g.lineTo(x + 6 * k, y + 11 * k); g.lineTo(x - 6 * k, y + 11 * k); g.fill();
      g.fillStyle = '#fff'; g.fillRect(x - 7 * k, y + 3 * k, 14 * k, 2 * k);
    }
    o.scoops.forEach((f, i) => {
      const cy = y - 3 * k - i * 7 * k, c = FL[f][1];
      g.fillStyle = U.shade(c, -0.2); g.beginPath(); g.arc(x, cy, 7 * k, 0, Math.PI * 2); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(x - 0.6 * k, cy - 0.8 * k, 6 * k, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 4 * k, cy - 4 * k, 2 * k, 2 * k);
    });
    const ty = y - 3 * k - Math.max(0, o.scoops.length - 1) * 7 * k - 6 * k;
    if (o.top === 1 && o.scoops.length) { const cs = ['#e8505b', '#ffd166', '#4cc9f0', '#7bd389', '#b388eb']; for (let i = 0; i < 7; i++) { g.fillStyle = cs[i % 5]; g.fillRect(x - 5 * k + (i * 3 % 10) * k, ty + 1 * k + (i % 3) * 2 * k, 2 * k, 1 * k); } }
    if (o.top === 2 && o.scoops.length) { g.fillStyle = '#c4192e'; g.beginPath(); g.arc(x, ty - 1 * k, 2.6 * k, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3f7a2f'; g.fillRect(x, ty - 7 * k, 1 * k, 5 * k); }
    if (o.top === 3 && o.scoops.length) { g.fillStyle = '#5a3018'; g.fillRect(x - 6 * k, ty + 1 * k, 12 * k, 2 * k); for (const dx of [-5, -1, 3]) g.fillRect(x + dx * k, ty + 3 * k, 2 * k, (3 + (dx & 3)) * k); }
  }
  function newCustomer() {
    const n = Math.min(4, 1 + Math.floor(Math.random() * (1.4 + level * 0.5)));
    const order = { base: Math.random() < 0.6 ? 'cone' : 'cup', scoops: Array.from({ length: n }, () => Math.floor(Math.random() * Math.min(6, 3 + level))), top: level < 1 ? 0 : Math.floor(Math.random() * 4) };
    const cfg = AV.sanitize(AV.random()); cfg.name = ['Lola', 'Ned', 'Ami', 'Rio', 'Tess', 'Omar', 'Ula', 'Fynn'][Math.floor(Math.random() * 8)];
    const pat = Math.max(8, 17 - level * 1.1) + n * 1.5;
    cust = { cfg, order, pat, max: pat, x: 360, state: 'in', mood: 0 };
    build = { base: null, scoops: [], top: 0 };
  }
  function say(t, c) { msg = { t, c }; msgT = 1.4; }
  function serve() {
    if (st !== 'play' || !cust || cust.state !== 'wait') return;
    const o = cust.order;
    const ok = build.base === o.base && build.top === o.top && build.scoops.length === o.scoops.length && build.scoops.every((f, i) => f === o.scoops[i]);
    if (ok) {
      const tip = cust.pat / cust.max > 0.5 ? 2 : 0, coins = 1 + o.scoops.length + tip;
      api.earned += coins; served++; cust.state = 'out'; cust.mood = 1;
      say(`+🪙 ${coins}${tip ? ' (fast tip!)' : ''}`, '#7bd389');
      [784, 988, 1175].forEach((f, i) => setTimeout(() => U.beep(f, 0.08, 'square', 0.04), i * 70));
      if (served % 3 === 0) { level++; say('Level up! More flavours!', '#ffd166'); }
    } else { strike('That is not what I ordered!'); }
    build = { base: null, scoops: [], top: 0 };
    stats();
  }
  function strike(t) {
    strikes++; cust.state = 'out'; cust.mood = -1; say(t, '#ff8a8a'); U.beep(180, 0.3, 'sawtooth', 0.05, -80);
    if (strikes >= 3) setTimeout(over, 600);
    stats();
  }
  function over() {
    st = 'over';
    const rec = api.best('scoop', served);
    api.screen(`<h2>Shop closed! 🍦</h2><p>You served <b>${served}</b> happy customers${rec ? ' — new best!' : ''}.<br>You earned 🪙 ${api.earned} today.</p>
      <div class="row"><button class="primary" data-a="go">↻ Open again</button><button data-mg="close">Leave</button></div>`);
  }
  function stats() { api.stats(`😊 <b>${served}</b> · ${'❌'.repeat(strikes)}${'⬜'.repeat(Math.max(0, 3 - strikes))} · 🪙 <b>${api.earned}</b>`); }
  function start() { served = 0; strikes = 0; level = 0; api.earned = api.earned || 0; st = 'play'; api.screen(''); newCustomer(); stats(); }
  function act(a) {
    if (st !== 'play') return;
    if (a === 'cone' || a === 'cup') { build.base = a; U.beep(440, 0.04); }
    else if (a.startsWith('f')) { if (!build.base) { say('Pick a cone or cup first!', '#ffd166'); return; } if (build.scoops.length < 4) { build.scoops.push(+a.slice(1)); U.beep(520 + build.scoops.length * 80, 0.05, 'triangle'); } }
    else if (a.startsWith('t')) { build.top = +a.slice(1); U.beep(660, 0.05, 'triangle'); }
    else if (a === 'trash') { build = { base: null, scoops: [], top: 0 }; U.beep(120, 0.08); }
    else if (a === 'serve') serve();
  }
  const KEYS = { q: 'cone', w: 'cup', 1: 'f0', 2: 'f1', 3: 'f2', 4: 'f3', 5: 'f4', 6: 'f5', z: 't1', x: 't2', c: 't3', v: 't0', backspace: 'trash', ' ': 'serve' };

  return {
    title: '🍦 Scoop Shop', W: 320, H: 200,
    debug: () => ({ cust, build, st }),
    keys: 'Q cone · W cup · 1-6 flavours · Z sprinkles · X cherry · C sauce · V no topping · Backspace trash · Space serve',
    init(a) {
      api = a; st = 'menu'; msg = null; msgT = 0; popT = 0;
      api.ctrl(`<div class="ic-row"><button data-a="cone">🍦 Cone <kbd>Q</kbd></button><button data-a="cup">🥤 Cup <kbd>W</kbd></button></div>
        <div class="ic-row">${FL.map((f, i) => `<button data-a="f${i}" class="flav" style="--c:${f[1]}"><i></i>${f[0]} <kbd>${i + 1}</kbd></button>`).join('')}</div>
        <div class="ic-row">${TOPS.slice(1).map((t, i) => `<button data-a="t${i + 1}">${t[1]} ${t[0]} <kbd>${'ZXC'[i]}</kbd></button>`).join('')}<button data-a="t0">No topping <kbd>V</kbd></button>
        <button data-a="trash">🗑 Trash</button><button data-a="serve" class="primary">🛎 Serve <kbd>Space</kbd></button></div>`);
      api.screen(`<h2>SCOOP SHOP</h2><p>Customers show their order in a speech bubble.<br>Build it exactly — base, scoops from bottom to top, then topping — and serve!</p>
        <p class="tip">Fast service earns tips. 3 mistakes and the shop closes. Best: ${api.getBest('scoop')} customers</p><div class="row"><button class="primary" data-a="go">🍦 Open the shop</button></div>`);
    },
    click(b) { const a = b.dataset.a; if (a === 'go') start(); else if (a) act(a); },
    key(k, down) { if (!down) return; if (KEYS[k] !== undefined) act(KEYS[k]); else if (k === 'enter' && st !== 'play') start(); else return false; },
    update(dt) {
      if (msgT > 0) msgT -= dt;
      if (st !== 'play' || !cust) return;
      if (cust.state === 'in') { cust.x -= 160 * dt; if (cust.x <= 70) { cust.x = 70; cust.state = 'wait'; } }
      else if (cust.state === 'wait') { cust.pat -= dt; if (cust.pat <= 0) strike('Too slow... I am leaving!'); }
      else if (cust.state === 'out') { cust.x -= 140 * dt; if (cust.x < -40 && strikes < 3) newCustomer(); }
    },
    render(g, now) {
      g.fillStyle = '#fde3ee'; g.fillRect(0, 0, 320, 200);
      for (let x = 0; x < 320; x += 20) { g.fillStyle = '#ffd6e3'; g.fillRect(x, 0, 10, 120); }
      g.fillStyle = '#7fd3c8'; g.fillRect(0, 112, 320, 8);
      g.fillStyle = '#cde9f6'; g.fillRect(200, 14, 100, 52); g.fillStyle = '#ffffff'; g.fillRect(200, 14, 100, 4);
      FL.forEach((f, i) => { g.fillStyle = f[1]; g.beginPath(); g.arc(212 + i * 15.5, 44, 6, Math.PI, 0); g.fill(); g.fillStyle = '#b9cadb'; g.fillRect(205 + i * 15.5, 44, 14, 12); });
      g.font = 'bold 9px monospace'; g.fillStyle = '#e8505b'; g.fillText('ICE CREAM', 224, 30);
      if (cust) {
        AV.draw(g, cust.cfg, Math.round(cust.x), 168, cust.state === 'wait' ? 'down' : 'left', cust.state === 'wait' ? 0 : Math.floor(now / 120) % 4, 2);
        if (cust.state === 'wait') {
          g.fillStyle = '#fffdf6'; g.strokeStyle = '#2a1e2c'; g.lineWidth = 2;
          g.beginPath(); g.roundRect(104, 8, 78, 96, 8); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(110, 70); g.lineTo(98, 84); g.lineTo(114, 78); g.fill();
          drawTreat(g, 143, 68, cust.order, 1.35);
          const k = cust.pat / cust.max; g.fillStyle = '#e9e2d4'; g.fillRect(112, 95, 62, 5); g.fillStyle = k > 0.5 ? '#7bd389' : k > 0.25 ? '#ffd166' : '#e8505b'; g.fillRect(112, 95, 62 * k, 5);
        } else if (cust.mood) { g.font = '18px sans-serif'; g.fillText(cust.mood > 0 ? '😋' : '😠', cust.x - 9, 80); }
      }
      // counter
      g.fillStyle = '#fff6ea'; g.fillRect(150, 140, 170, 60); g.fillStyle = '#ff8fb1'; g.fillRect(150, 136, 170, 6);
      for (let x = 154; x < 320; x += 12) { g.fillStyle = '#ffd6e3'; g.fillRect(x, 146, 6, 54); }
      AV.draw(g, api.cfg, 278, 150, 'down', 0, 2);
      drawTreat(g, 214, 110, build, 1.5);
      if (!build.base) { g.font = '9px monospace'; g.fillStyle = '#b07a8a'; g.textAlign = 'center'; g.fillText('build here', 206, 128); g.textAlign = 'left'; }
      if (msg && msgT > 0) { g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.fillStyle = '#2a1e2c'; g.fillText(msg.t, 161, 189); g.fillStyle = msg.c; g.fillText(msg.t, 160, 188); g.textAlign = 'left'; }
    },
  };
})();

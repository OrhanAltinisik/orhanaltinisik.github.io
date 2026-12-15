// Pixelia — "Timber Chop" (Woodcutter's cabin): chop the trunk from the left or right
// and dodge the branches before the timer runs out.
'use strict';
const Chop = {
  title: '🪓 Timber Chop', W: 192, H: 256, cls: 'tall',
  keys: '← / A chop from the left · → / D chop from the right · or tap the left / right half',
  init(api) {
    this.api = api; this.state = 'menu'; this.chips = []; this.logs = [];
    this.reset(); this.state = 'menu';
    api.ctrl('<div class="mg-touch"><button data-side="-1">◀ CHOP</button><button data-side="1">CHOP ▶</button></div>');
    this.menu();
  },
  menu() {
    this.api.screen(`<h2>TIMBER CHOP</h2><p>Chop from the left or the right side.<br>Don't let a branch land on your head!</p>
      <p class="tip">Best: ${this.api.getBest('chop')} logs · every 5 logs = 🪙 1</p><div class="row"><button class="primary" data-a="go">🪓 Start</button></div>`);
  },
  reset() {
    this.segs = [];
    for (let i = 0; i < 9; i++) this.segs.push({ b: i < 2 ? 0 : 0 });
    for (let i = 2; i < 9; i++) this.segs[i] = this.newSeg(this.segs[i - 1]);
    this.side = -1; this.score = 0; this.time = 1; this.swing = 0; this.dead = false;
    this.api.stats('🪵 <b>0</b>');
  },
  newSeg(last) {
    const r = Math.random();
    if (last.b !== 0) return { b: r < 0.55 ? 0 : last.b }; // never two opposite branches in a row
    return { b: r < 0.35 ? 0 : r < 0.675 ? -1 : 1 };
  },
  start() { this.reset(); this.state = 'play'; this.api.screen(''); },
  click(b) {
    if (b.dataset.a === 'go') this.start();
    if (b.dataset.side) this.chop(+b.dataset.side);
  },
  key(k, down) {
    if (!down) return;
    if (k === 'arrowleft' || k === 'a') this.chop(-1);
    else if (k === 'arrowright' || k === 'd') this.chop(1);
    else if (k === ' ' && this.state !== 'play') this.start();
    else return false;
  },
  pointer(x) { if (this.state === 'play') this.chop(x < this.W / 2 ? -1 : 1); },
  chop(s) {
    if (this.state !== 'play') return;
    this.side = s;
    if (this.segs[0].b === s) return this.die();
    const cut = this.segs.shift();
    this.segs.push(this.newSeg(this.segs[this.segs.length - 1]));
    this.logs.push({ x: 96, y: 200, vx: -s * 160, vy: -60, r: 0, b: cut.b, t: 0 });
    for (let i = 0; i < 6; i++) this.chips.push({ x: 96 - s * 14, y: 200 + Math.random() * 10, vx: -s * (40 + Math.random() * 90), vy: -60 - Math.random() * 90, t: 0 });
    this.swing = 1; this.score++; this.time = Math.min(1, this.time + 0.055);
    this.api.stats(`🪵 <b>${this.score}</b>`);
    this.api.beep(140 + Math.random() * 30, 0.06, 'square', 0.05, -40);
    if (this.score % 25 === 0) this.api.beep(880, 0.12, 'triangle', 0.05);
    if (this.segs[0].b === s) this.die();
  },
  die() {
    this.state = 'dead'; this.dead = true;
    this.api.beep(200, 0.4, 'sawtooth', 0.06, -150);
    const coins = Math.floor(this.score / 5);
    this.api.earned += coins;
    const rec = this.api.best('chop', this.score);
    setTimeout(() => this.api.screen(`<h2>${this.time <= 0 ? 'Too slow!' : 'Bonk! 🌿'}</h2><p>You chopped <b>${this.score}</b> logs${rec ? ' — new best!' : ''}<br>+🪙 ${coins}</p>
      <div class="row"><button class="primary" data-a="go">↻ Again</button><button data-mg="close">Leave</button></div>`), 350);
  },
  update(dt) {
    this.swing = Math.max(0, this.swing - dt * 7);
    if (this.state === 'play') { this.time -= dt * (0.2 + Math.min(0.5, this.score * 0.004)); if (this.time <= 0) { this.time = 0; this.die(); } }
    for (const l of this.logs) { l.t += dt; l.x += l.vx * dt; l.y += l.vy * dt; l.vy += 500 * dt; l.r += dt * 6 * Math.sign(l.vx); }
    this.logs = this.logs.filter(l => l.t < 1.2);
    for (const c of this.chips) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 400 * dt; }
    this.chips = this.chips.filter(c => c.t < 1);
  },
  render(g, now, api) {
    const S = WD.SP[api.season], W = this.W, H = this.H;
    const sky = { spring: ['#a8dcff', '#e8f6ff'], summer: ['#6cc6ff', '#d4f0ff'], autumn: ['#f5b97a', '#ffe8c8'], winter: ['#b9cfe6', '#f0f5fb'] }[api.season];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { const s = WD.sprite('pine', i % 3, api.season); g.drawImage(s, i * 30 - 10, 150 - (i % 2) * 8); }
    g.fillStyle = S.grass; g.fillRect(0, 222, W, 34); g.fillStyle = S.g2; for (let x = 0; x < W; x += 7) g.fillRect(x, 222, 3, 2);
    // trunk
    const bark = '#8a5a34', barkD = '#6b4426', barkL = '#a8703f';
    g.fillStyle = '#6b4426'; g.fillRect(80, 214, 32, 14); g.fillStyle = '#d9b27a'; g.fillRect(82, 212, 28, 4);
    let L = S.leaf, LD = S.leaf2;
    if (api.season === 'autumn') { L = '#e08a2c'; LD = '#b9502a'; } if (api.season === 'winter') { L = '#e9f0f6'; LD = '#b9cadb'; }
    this.segs.forEach((s, i) => {
      const y = 212 - (i + 1) * 26;
      g.fillStyle = bark; g.fillRect(84, y, 24, 26); g.fillStyle = barkD; g.fillRect(104, y, 4, 26); g.fillStyle = barkL; g.fillRect(86, y, 3, 26);
      g.fillStyle = barkD; g.fillRect(90 + (i * 7) % 10, y + 6, 2, 8); g.fillRect(84, y + 25, 24, 1);
      if (s.b) {
        const x0 = s.b < 0 ? 40 : 108;
        g.fillStyle = barkD; g.fillRect(x0, y + 9, 44, 6); g.fillStyle = bark; g.fillRect(x0, y + 9, 44, 4);
        const lx = s.b < 0 ? 44 : 146;
        g.fillStyle = LD; g.fillRect(lx - 8, y + 2, 20, 14); g.fillStyle = L; g.fillRect(lx - 6, y + 2, 16, 10); g.fillRect(lx - 2, y - 1, 8, 4);
      }
    });
    for (const l of this.logs) { g.save(); g.translate(l.x, l.y); g.rotate(l.r); g.fillStyle = bark; g.fillRect(-12, -13, 24, 26); g.fillStyle = '#d9b27a'; g.fillRect(-12, -13, 24, 3); g.restore(); }
    g.fillStyle = '#d9b27a'; for (const c of this.chips) g.fillRect(c.x, c.y, 2, 2);
    // the woodcutter (you)
    const px = 96 + this.side * 36, face = this.side < 0 ? 'right' : 'left';
    const dead = this.dead && this.state === 'dead';
    AV.draw(g, api.cfg, px, 230, dead ? 'down' : face, dead ? 0 : this.swing > 0.3 ? 1 : 0);
    if (!dead) { // axe
      const dir = -this.side, hx = px + dir * 6, hy = 214;
      const a = this.swing > 0 ? -0.2 + (1 - this.swing) * 1.6 : -1.1;
      g.save(); g.translate(hx, hy); g.scale(dir, 1); g.rotate(a);
      g.fillStyle = '#6b4a2b'; g.fillRect(-1, -16, 3, 18); g.fillStyle = '#b4b4c0'; g.fillRect(-1, -18, 9, 6); g.fillStyle = '#e4e4ec'; g.fillRect(6, -18, 2, 6);
      g.restore();
    } else { g.font = '12px sans-serif'; g.fillText('💫', px - 7, 196); }
    // timer
    g.fillStyle = 'rgba(31,26,36,.75)'; g.fillRect(46, 8, 100, 10);
    g.fillStyle = this.time > 0.3 ? '#7bd389' : '#e8505b'; g.fillRect(48, 10, 96 * this.time, 6);
    g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillStyle = '#1f1a24'; g.fillText(this.score, 97, 46); g.fillStyle = '#fff'; g.fillText(this.score, 96, 45); g.textAlign = 'left';
  },
};

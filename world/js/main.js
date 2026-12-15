// Pixelia — game engine: player, camera, day/night, seasons, NPCs, doors, travel and HUD.
'use strict';
(() => {
  const T = WD.T, G = WD.G;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  // ------------------------------------------------------------------ state
  const S = {
    cfg: U.store.get('avatar', null),
    season: U.store.get('season', 'spring'),
    t: U.store.get('time', 8.5 / 24),
    dayLen: U.store.get('dayLen', 600),
    locId: U.store.get('loc', 'maple'),
    coins: U.store.get('coins', 0),
    mini: U.store.get('mini', true),
    pet: U.store.get('pet', ''), pets: U.store.get('pets', []),
    scene: null, back: null, busy: true, started: false,
  };
  if (!WD.SEASONS.includes(S.season)) S.season = 'spring';
  if (!WD.LOCS.some(l => l.id === S.locId)) S.locId = 'maple';
  const P = { x: 0, y: 0, dir: 'down', fr: 0, dist: 0 };
  const cam = { x: 0, y: 0 };
  const keys = {};
  const joy = { x: 0, y: 0, on: false };
  const PET = { x: null, y: null, fr: 0, left: false };
  let target = null, banner = 0, lastSave = 0;
  if (!Pets.has(S.pet)) S.pet = '';

  // ------------------------------------------------------------------ canvases
  const screen = $('#game'), sctx = screen.getContext('2d');
  let buf, bctx, light, lctx, VW = 0, VH = 0, SCALE = 4, DPR = 1;
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    screen.width = Math.round(w * DPR); screen.height = Math.round(h * DPR);
    screen.style.width = w + 'px'; screen.style.height = h + 'px';
    SCALE = Math.max(2, Math.round(Math.min(w / 440, h / 270)));
    VW = Math.ceil(w / SCALE); VH = Math.ceil(h / SCALE);
    [buf, bctx] = U.canvas(VW, VH); [light, lctx] = U.canvas(VW, VH);
  }
  addEventListener('resize', resize); resize();

  // ------------------------------------------------------------------ NPCs
  const NAMES = ['Mira', 'Bix', 'Juniper', 'Oli', 'Pip', 'Sana', 'Theo', 'Luna', 'Kai', 'Rosa', 'Finn', 'Ivy', 'Milo', 'Nova', 'Ezra', 'Wren', 'Toby', 'Cleo', 'Remy', 'Zoe', 'Arlo', 'Hazel', 'Suki', 'Bo'];
  const LINES = {
    any: ['Have you tried the Paint Studio in Maple Town? Your paintings get hung on the wall!',
      'The Pixel Arcade has Hop Quest — and guess what, YOU are the hero in it.',
      'Press M (or the Travel button) to visit the other five places.',
      'Coins you win in the games go straight into your wallet.',
      'The Ice Cream Parlor in Seabreeze Harbor is hiring — they pay in coins!',
      'Bjorn the woodcutter in Pinewood Forest needs help chopping logs.',
      'The Cinema in Lumina City is showing three new films. You are in one of them!',
      'Have you been to the Pet Shop in Maple Town? The baby dragon is SO cute.',
      'Press 🌐 Online to see your friends walking around with you!',
      'Bring a friend to the arcade — Coin Clash is a 2-player game!',
      'You can change the season up in the corner. I like all four!',
      'Nice outfit! Did you get it from the Wardrobe?'],
    spring: ['The cherry trees are blooming! 🌸', 'Spring rain makes the flowers so happy.'],
    summer: ['Perfect weather for Seabreeze Harbor!', 'Have you seen the fireflies at night?'],
    autumn: ['I love the crunchy leaves this time of year. 🍂', 'Pumpkin season is the best season.'],
    winter: ['Brr! The water froze over — you can walk right across the ice!', 'Did you build that snowman? It looks great.'],
    night: ["It's late... the lamps look so pretty at night.", 'Shh, everyone is sleeping.'],
    maple: ['Welcome to Maple Town!', 'The fountain in the plaza is my favourite spot.'],
    harbor: ['The lighthouse keeper says the lamp never goes out.', 'Smell that sea air!'],
    pine: ["Don't get lost between the pines!", 'The campfire is warm — come sit for a while.'],
    frost: ['Mind the river, it is cold!', "The Hot Cocoa Hut opens soon, I hope."],
    oasis: ['Careful, cacti are prickly!', 'The oasis is the only shade for miles.'],
    lumina: ['The city never sleeps.', 'The park is a nice break from the busy streets.'],
    painter: ['Grab the easel and paint something! Every painting you hang shows up here.', 'Tip: the mirror tool makes symmetric drawings easy.', "Try the 'Stamp my character' button!"],
    scooper: ['Customers show their order in a bubble — build it bottom to top!', 'Fast service = tips!', 'Mint and chocolate is my favourite. Do not tell anyone.'],
    woodcutter: ['Chop from the side WITHOUT a branch above you.', 'Keep chopping or the timer runs out!', 'Five logs, one coin. Honest work!'],
    usher: ['Enjoy the show! 🍿 Press Space for popcorn.', 'The Red Balloon always makes me cry.', 'Captain Whiskers in Space is a family favourite.'],
    petkeeper: ['Every pet follows you around town!', 'Your friends can see your pet when you are online.', 'Earn coins in the arcade or the ice cream shop to adopt one.'],
    gamer: ['That middle cabinet is Hop Quest — you are the hero in it!', 'Stomp the green slimes, but NEVER the spiky ones.', 'Hold jump to jump higher. Shift to run!', 'Coin Clash is for 2 players on one keyboard — WASD vs arrows!'],
    owner: ["Make yourself at home! We'll have something fun here soon.", 'This place is still being set up. Come back later!'],
  };
  function spawnNPCs(m) {
    if (m.npcsMade) return;
    m.npcsMade = true;
    const r = U.rng(m.id.length * 977 + m.w);
    if (m.interior) {
      for (const [tx, ty, name, role] of m.npcSpots || []) {
        const n = mkNPC(r, (tx + 0.5) * T, (ty + 1) * T - 2, name || r.pick(NAMES), role);
        n.home = { x: n.x, y: n.y, r: 26 };
        m.npcs.push(n);
      }
      return;
    }
    let made = 0;
    for (let k = 0; k < 400 && made < 6; k++) {
      const tx = 2 + Math.floor(r() * (m.w - 4)), ty = 2 + Math.floor(r() * (m.h - 4));
      const g = m.g[ty * m.w + tx];
      if (![G.PATH, G.STONE].includes(g) || m.solid[ty * m.w + tx]) continue;
      const n = mkNPC(r, (tx + 0.5) * T, (ty + 1) * T - 2, r.pick(NAMES), m.id);
      n.home = { x: n.x, y: n.y, r: 90 };
      m.npcs.push(n); made++;
    }
  }
  function mkNPC(r, x, y, name, role) {
    const cfg = AV.sanitize(AV.random(r)); cfg.name = name;
    return { cfg, name, role, x, y, dir: 'down', fr: 0, dist: 0, tgt: null, wait: r() * 3, say: null };
  }
  function updateNPC(n, m, dt) {
    if (n.say && n.say.until < performance.now()) n.say = null;
    if (n.say) { n.fr = 0; return; }
    if (n.wait > 0) { n.wait -= dt; n.fr = 0; return; }
    if (!n.tgt) {
      const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * n.home.r;
      n.tgt = { x: n.home.x + Math.cos(a) * d, y: n.home.y + Math.sin(a) * d * 0.7 };
    }
    const dx = n.tgt.x - n.x, dy = n.tgt.y - n.y, L = Math.hypot(dx, dy);
    if (L < 2) { n.tgt = null; n.wait = 1 + Math.random() * 4; n.fr = 0; return; }
    const sp = 30 * dt, mx = dx / L * sp, my = dy / L * sp;
    const ok1 = tryMove(n, mx, 0, m), ok2 = tryMove(n, 0, my, m);
    if (!ok1 && !ok2) { n.tgt = null; n.wait = 0.5 + Math.random() * 2; }
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    n.dist += sp; n.fr = Math.floor(n.dist / 6) % 4;
  }
  function talk(n) {
    const pool = [].concat(LINES[n.role] || [], LINES.any, LINES[S.season] || [], night() > 0.3 ? LINES.night : []);
    let line = pool[Math.floor(Math.random() * pool.length)];
    if (n.role === 'owner' && S.scene.bld) line = `Welcome to ${S.scene.bld.name}! ` + line;
    if (LINES[n.role] && Math.random() < 0.6) line = LINES[n.role][Math.floor(Math.random() * LINES[n.role].length)];
    n.say = { text: line, until: performance.now() + 4200 };
    n.dir = Math.abs(P.x - n.x) > Math.abs(P.y - n.y) ? (P.x > n.x ? 'right' : 'left') : (P.y > n.y ? 'down' : 'up');
  }

  // ------------------------------------------------------------------ movement & collision
  function blocked(m, x, y) {
    const x0 = Math.floor((x - 5) / T), x1 = Math.floor((x + 5) / T), y0 = Math.floor((y - 6) / T), y1 = Math.floor((y - 1) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true;
      const s = m.solid[ty * m.w + tx];
      if (s === 1 || (s === 3 && S.season !== 'winter')) return true;
    }
    return false;
  }
  function tryMove(o, dx, dy, m) {
    if (!dx && !dy) return false;
    if (!blocked(m, o.x + dx, o.y + dy)) { o.x += dx; o.y += dy; return true; }
    return false;
  }

  // ------------------------------------------------------------------ time of day
  const KF = [[0, [14, 18, 52, 0.62]], [4.5, [14, 18, 52, 0.6]], [6, [255, 140, 100, 0.22]], [7.5, [255, 200, 150, 0]], [17, [255, 200, 150, 0]], [18.5, [255, 120, 60, 0.2]], [20, [40, 30, 90, 0.46]], [21.5, [14, 18, 52, 0.62]], [24, [14, 18, 52, 0.62]]];
  function tint() {
    const h = S.t * 24;
    for (let i = 0; i < KF.length - 1; i++) {
      const [h0, a] = KF[i], [h1, b] = KF[i + 1];
      if (h >= h0 && h <= h1) { const k = (h - h0) / (h1 - h0); return a.map((v, j) => v + (b[j] - v) * k); }
    }
    return KF[0][1];
  }
  const night = () => { const h = S.t * 24; return h >= 20 || h < 5 ? 1 : h >= 18.5 ? (h - 18.5) / 1.5 : h < 6.5 ? (6.5 - h) / 1.5 : 0; };
  function clockText() {
    const h = S.t * 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    const icon = h >= 21 || h < 5 ? '🌙' : h < 7.5 ? '🌅' : h >= 18 ? '🌇' : '☀️';
    return [icon, String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0')];
  }

  // ------------------------------------------------------------------ scenes
  function loadLocation(id, at) {
    S.locId = id;
    S.scene = WD.location(id);
    S.back = null;
    spawnNPCs(S.scene);
    const sp = at || S.scene.spawn;
    P.x = sp.x; P.y = sp.y; P.dir = 'down';
    if (blocked(S.scene, P.x, P.y)) { P.x = S.scene.spawn.x; P.y = S.scene.spawn.y; }
    U.store.set('loc', id);
    updateHUD(true);
  }
  function fade(fn) {
    const f = $('#fade');
    f.classList.add('on');
    S.busy = true;
    setTimeout(() => { fn(); f.classList.remove('on'); setTimeout(() => { if (!anyOverlay()) S.busy = false; }, 150); }, 260);
  }
  function enter(b) {
    fade(() => {
      S.back = { scene: S.scene, x: b.dx, y: b.dy + 14 };
      S.scene = WD.interior(b);
      spawnNPCs(S.scene);
      P.x = S.scene.spawn.x; P.y = S.scene.spawn.y - 6; P.dir = 'up';
      updateHUD(true);
    });
  }
  function exitHouse() {
    const bk = S.back; if (!bk) return;
    fade(() => {
      S.scene = bk.scene; S.back = null;
      P.x = bk.x; P.y = bk.y; P.dir = 'down';
      updateHUD(true);
    });
  }
  function travel(id) {
    closeTravel();
    fade(() => { loadLocation(id); showBanner(); savePos(); });
  }
  function showBanner() {
    const m = S.scene, el = $('#banner');
    el.innerHTML = `<b>${esc(m.name)}</b><small>${esc(m.sub || '')}</small>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }

  // ------------------------------------------------------------------ interaction
  function findTarget() {
    const m = S.scene;
    let best = null, bd = 1e9;
    const consider = (d, t) => { if (d < bd) { bd = d; best = t; } };
    if (!m.interior) for (const b of m.blds) {
      const d = Math.hypot(P.x - b.dx, (P.y - b.dy - 6) * 1.4);
      if (d < 26) consider(d, { kind: 'door', b, x: b.dx, y: b.dy - 22, label: b.kind === 'home' ? b.name : b.name + ' ★' });
    }
    for (const o of m.objs) if (o.act) {
      const d = Math.hypot(P.x - o.x, P.y - o.y - 4);
      if (d < 30) consider(d, { kind: 'obj', o, x: o.x, y: o.y - 34, label: o.act === 'travel' ? 'Travel map' : o.label });
    }
    for (const n of m.npcs) {
      const d = Math.hypot(P.x - n.x, P.y - n.y);
      if (d < 24) consider(d - 4, { kind: 'npc', n, x: n.x, y: n.y - 36, label: 'Talk to ' + n.name });
    }
    return best;
  }
  function interact() {
    const t = target; if (!t) return;
    if (t.kind === 'door') enter(t.b);
    else if (t.kind === 'npc') talk(t.n);
    else if (t.kind === 'obj') {
      const a = t.o.act;
      if (a === 'travel') openTravel();
      else if (a === 'paint') { S.busy = true; Paint.open({ cfg: S.cfg, onClose: () => { S.busy = false; } }); }
      else if (a === 'hop') {
        S.busy = true;
        Hop.open({ cfg: S.cfg, season: S.season, onClose: earned => { S.busy = false; if (earned > 0) { S.coins += earned; U.store.set('coins', S.coins); updateHUD(); toast(`+${earned} 🪙 from Hop Quest!`); } } });
      }
      else if (MINI[a]) playMini(a);
      else if (a === 'pets') openPetShop();
      else if (a === 'soon') toast(`${t.o.label.replace(' (coming soon)', '')} — coming soon!`);
      else if (a === 'note') dialog(`📜 ${esc(S.scene.name)}`, `<p>Welcome to <b>${esc(S.scene.name)}</b>!</p><p>There's nothing to do in here yet — the owners are still setting things up.</p><p>Fun places to visit: the <b>Paint Studio</b>, <b>Pixel Arcade</b> and <b>Pet Shop</b> in Maple Town, the <b>Ice Cream Parlor</b> in Seabreeze Harbor, the <b>Woodcutter</b> in Pinewood Forest and the <b>Cinema</b> in Lumina City.</p>`);
    }
  }

  const MINI = { icecream: [() => Scoop, 'the Ice Cream Parlor'], chop: [() => Chop, 'the woodcutter'], cinema: [() => Cinema, 'the cinema'], duel: [() => Duel, 'Coin Clash'] };
  function playMini(a) {
    const [game, where] = MINI[a];
    S.busy = true;
    MG.open(game(), { cfg: S.cfg, season: S.season, onClose: earned => { S.busy = false; if (earned > 0) addCoins(earned, `from ${where}!`); } });
  }
  function addCoins(n, why) { S.coins += n; U.store.set('coins', S.coins); updateHUD(); toast(`+${n} 🪙 ${why}`); }
  function openPetShop() {
    S.busy = true;
    Pets.openShop({
      coins: () => S.coins, owned: () => S.pets, current: () => S.pet,
      buy: p => { if (S.coins < p.price || S.pets.includes(p.id)) return false; S.coins -= p.price; S.pets.push(p.id); S.pet = p.id; PET.x = null; U.store.set('coins', S.coins); U.store.set('pets', S.pets); U.store.set('pet', S.pet); updateHUD(); toast(`${p.n} joined you! 🐾`); return true; },
      equip: id => { S.pet = id; PET.x = null; U.store.set('pet', id); },
      onClose: () => { S.busy = false; },
    });
  }

  // ------------------------------------------------------------------ online friends
  const DIRS4 = ['down', 'up', 'left', 'right'];
  function netMe() { return { name: S.cfg.name, cfg: S.cfg, sc: S.scene.id, x: P.x, y: P.y, dir: P.dir, fr: P.fr, pet: S.pet }; }
  function updatePeers(dt) {
    for (const p of Net.peers.values()) {
      if (p.rx == null || p.rsc !== p.sc) { p.rx = p.x; p.ry = p.y; p.rsc = p.sc; p.dist = 0; p.pt = { x: null }; }
      const dx = p.x - p.rx, dy = p.y - p.ry, d = Math.hypot(dx, dy);
      if (d > 120) { p.rx = p.x; p.ry = p.y; }
      else if (d > 0.4) { const sp = Math.min(d, Math.max(80, d * 6) * dt); p.rx += dx / d * sp; p.ry += dy / d * sp; p.dist += sp; p.rfr = Math.floor(p.dist / 7) % 4; }
      else p.rfr = 0;
      if (p.pet) Pets.follow(p.pt, { x: p.rx, y: p.ry, dir: p.dir }, dt);
      if (p.say && p.say.until < performance.now()) p.say = null;
      if (p.emote && p.emote.until < performance.now()) p.emote = null;
    }
  }
  const herePeers = () => [...Net.peers.values()].filter(p => p.cfg && p.sc === S.scene.id && p.rx != null);
  function placeName(sc) {
    if (!sc) return '…';
    const inside = sc.startsWith('in:'), loc = inside ? sc.split(':')[1] : sc;
    const L = WD.LOCS.find(l => l.id === loc); if (!L) return '…';
    if (!inside) return `${L.icon} ${L.name}`;
    const b = WD.location(loc).blds.find(b => 'in:' + b.id === sc);
    return `${L.icon} ${b ? b.name : 'a house'}, ${L.name}`;
  }

  // ------------------------------------------------------------------ update
  function update(dt) {
    S.t = (S.t + dt / S.dayLen) % 1;
    const m = S.scene;
    if (!S.busy) {
      let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joy.x, dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + joy.y;
      const L = Math.hypot(dx, dy);
      if (L > 0.15) {
        dx /= Math.max(1, L); dy /= Math.max(1, L);
        const sp = (keys.run || L > 1.6 ? 118 : 74) * dt;
        let moved = false;
        if (tryMove(P, dx * sp, 0, m)) moved = true;
        if (tryMove(P, 0, dy * sp, m)) moved = true;
        if (!moved && Math.abs(dy) > 0.5) for (const n of [4, -4, 8, -8]) if (!blocked(m, P.x + n, P.y + dy * sp)) { tryMove(P, Math.sign(n) * sp, 0, m); break; }
        P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        P.dist += sp; P.fr = Math.floor(P.dist / 7) % 4;
        // walk into a door
        if (!m.interior && dy < -0.5) for (const b of m.blds) if (Math.abs(P.x - b.dx) < 9 && P.y < b.dy + 11 && P.y >= b.dy) { enter(b); break; }
        if (m.interior && P.y > m.exitY) exitHouse();
      } else P.fr = 0;
      target = findTarget();
    } else target = null;
    for (const n of m.npcs) updateNPC(n, m, dt);
    if (S.pet) Pets.follow(PET, P, dt);
    if (P.say && P.say.until < performance.now()) P.say = null;
    if (P.emote && P.emote.until < performance.now()) P.emote = null;
    updatePeers(dt);
    updateWeather(dt);
    const now = performance.now();
    if (now - lastSave > 5000) { lastSave = now; U.store.set('time', S.t); savePos(); updateHUD(); }
  }
  function savePos() { if (!S.scene.interior) U.store.set('pos', { loc: S.locId, x: P.x, y: P.y }); }

  // ------------------------------------------------------------------ weather particles (screen space)
  let parts = [];
  function updateWeather(dt) {
    const want = S.scene.interior ? 0 : S.season === 'winter' ? 90 : S.season === 'autumn' ? 26 : S.season === 'spring' ? 30 : night() > 0.5 ? 26 : 0;
    while (parts.length < want) parts.push(newPart(true));
    if (parts.length > want) parts.length = want;
    for (const q of parts) {
      q.t += dt;
      if (q.k === 'fly') { q.x += Math.sin(q.t * q.f) * 12 * dt; q.y += Math.cos(q.t * q.f * 0.7) * 10 * dt; }
      else { q.x += (q.vx + Math.sin(q.t * q.f) * q.sw) * dt; q.y += q.vy * dt; }
      if (q.y > VH + 4 || q.x < -10 || q.x > VW + 10 || q.k !== S.season && !(q.k === 'fly' && S.season === 'summer')) Object.assign(q, newPart(false));
    }
  }
  function newPart(anywhere) {
    const s = S.season;
    const k = s === 'summer' ? 'fly' : s;
    return { k, x: Math.random() * VW, y: anywhere || k === 'fly' ? Math.random() * VH : -4, vx: s === 'spring' ? 10 + Math.random() * 8 : s === 'winter' ? -3 : 4, vy: s === 'winter' ? 14 + Math.random() * 14 : 12 + Math.random() * 10, f: 1 + Math.random() * 2, sw: s === 'winter' ? 6 : 14, t: Math.random() * 10, c: s === 'autumn' ? ['#de7a2c', '#c9452f', '#f0a83c'][Math.floor(Math.random() * 3)] : s === 'spring' ? ['#ffb7d5', '#ffd6e8', '#ffffff'][Math.floor(Math.random() * 3)] : '#ffffff', z: Math.random() < 0.3 ? 2 : 1 };
  }

  // ------------------------------------------------------------------ render
  function render(now) {
    const m = S.scene, W = m.w * T, H = m.h * T;
    cam.x = W <= VW ? -(VW - W) / 2 : U.clamp(P.x - VW / 2, 0, W - VW);
    cam.y = H <= VH ? -(VH - H) / 2 : U.clamp(P.y - 14 - VH / 2, 0, H - VH);
    const cx = Math.round(cam.x), cy = Math.round(cam.y);
    const b = bctx;
    b.fillStyle = m.interior ? '#140f1a' : '#1d261b'; b.fillRect(0, 0, VW, VH);
    b.drawImage(WD.ground(m, S.season), -cx, -cy);
    if (!m.interior && S.season !== 'winter') waterFx(m, cx, cy, now);
    if (m.frames) frames(m, cx, cy);
    // sort and draw everything that stands on the ground
    const list = [];
    for (const o of m.objs) {
      if (o.t === 'bld') { const bb = o.b; if ((bb.x + bb.w) * T + 4 < cx || bb.x * T - 4 > cx + VW || (bb.y + bb.h) * T < cy || bb.y * T - 60 > cy + VH) continue; }
      else if (o.x < cx - 40 || o.x > cx + VW + 40 || o.y < cy - 4 || o.y > cy + VH + 60) continue;
      list.push(o);
    }
    for (const n of m.npcs) list.push({ t: 'char', c: n, y: n.y });
    list.push({ t: 'char', c: P, y: P.y + 0.01, me: true });
    if (S.pet && PET.x != null) list.push({ t: 'pet', id: S.pet, c: PET, y: PET.y });
    for (const p of herePeers()) {
      list.push({ t: 'char', c: { x: p.rx, y: p.ry, dir: p.dir, fr: p.rfr || 0, cfg: p.cfg }, y: p.ry, peer: true });
      if (p.pet && p.pt.x != null) list.push({ t: 'pet', id: p.pet, c: p.pt, y: p.pt.y });
    }
    list.sort((a, c) => a.y - c.y);
    const nt = night();
    for (const o of list) drawObj(o, cx, cy, now, nt);
    // weather (before darkness so it gets tinted)
    if (!m.interior) for (const q of parts) if (q.k !== 'fly') { b.fillStyle = q.c; b.fillRect(Math.round(q.x), Math.round(q.y), q.z, q.k === 'winter' ? q.z : 1); }
    // lighting
    if (!m.interior) lighting(m, cx, cy, now);
    if (!m.interior && S.season === 'summer') {
      b.globalCompositeOperation = 'lighter';
      for (const q of parts) if (q.k === 'fly') { const a = 0.5 + 0.5 * Math.sin(q.t * 3 + q.f * 9); b.fillStyle = `rgba(200,255,120,${a * nt})`; b.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); b.fillStyle = `rgba(200,255,120,${a * 0.25 * nt})`; b.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3); }
      b.globalCompositeOperation = 'source-over';
    }
    // blit + crisp text on top
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(buf, 0, 0, VW * SCALE * DPR, VH * SCALE * DPR);
    labels(m, cx, cy, now);
    if (S.mini && !m.interior) drawMini(m);
  }
  function waterFx(m, cx, cy, now) {
    const x0 = Math.max(0, Math.floor(cx / T)), y0 = Math.max(0, Math.floor(cy / T)), x1 = Math.min(m.w - 1, Math.floor((cx + VW) / T)), y1 = Math.min(m.h - 1, Math.floor((cy + VH) / T));
    bctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (m.g[ty * m.w + tx] !== G.WATER) continue;
      const ph = (now / 650 + U.hash(tx, ty, 2) * 7) % 7;
      if (ph < 1.2) bctx.fillRect(tx * T + 3 + Math.round(ph * 6) - cx, ty * T + 5 + (tx % 3) * 3 - cy, 3, 1);
    }
  }
  let frameThumbs = null, frameVer = -1;
  function frames(m, cx, cy) {
    if (frameVer !== Paint.version || !frameThumbs) {
      frameVer = Paint.version;
      frameThumbs = U.store.get('gallery', []).map(p => Paint.thumb(p, 1));
    }
    for (const f of m.frames) {
      const big = f.big, w = big ? 30 : 22, x = Math.round(f.x - cx + (big ? 0 : -3)), y = Math.round(f.y - cy);
      bctx.fillStyle = '#5a3b25'; bctx.fillRect(x - 1, y - 1, w + 2, w + 2);
      bctx.fillStyle = '#c98a3e'; bctx.fillRect(x, y, w, w);
      const img = frameThumbs[f.i];
      if (img) bctx.drawImage(img, x + 2, y + 2, w - 4, w - 4);
      else { bctx.fillStyle = '#fffdf6'; bctx.fillRect(x + 2, y + 2, w - 4, w - 4); bctx.fillStyle = '#e8dccb'; bctx.fillRect(x + 4, y + w - 7, w - 8, 2); }
    }
  }
  function drawObj(o, cx, cy, now, nt) {
    const b = bctx;
    if (o.t === 'pet') { Pets.draw(b, o.id, Math.round(o.c.x - cx), Math.round(o.c.y - cy), o.c.left, o.c.fr); return; }
    if (o.t === 'char') {
      const c = o.c, x = Math.round(c.x - cx), y = Math.round(c.y - cy);
      if (o.peer) { b.fillStyle = 'rgba(120,220,255,.35)'; b.beginPath(); b.ellipse(x, y, 9, 3.5, 0, 0, Math.PI * 2); b.fill(); }
      b.fillStyle = 'rgba(0,0,0,.22)'; b.beginPath(); b.ellipse(x, y, 7, 2.5, 0, 0, Math.PI * 2); b.fill();
      AV.draw(b, o.me ? S.cfg : c.cfg, x, y, c.dir, c.fr);
      return;
    }
    if (o.t === 'bld') {
      const bb = o.b, spr = WD.bldSprite(bb, S.season), top = bb.style === 'lighthouse' ? 46 : 14;
      b.drawImage(spr, bb.x * T - 2 - cx, bb.y * T - top - cy);
      if (nt > 0.25 && bb.lights) {
        b.fillStyle = `rgba(255,214,120,${0.75 * nt})`;
        for (const l of bb.lights) if (l.r < 50) b.fillRect(l.x - 5 - cx, l.y - 5 - cy, 10, 10);
      }
      return;
    }
    const spr = WD.sprite(o.t, o.v, S.season);
    const x = Math.round(o.x - spr.width / 2 - cx), y = Math.round(o.y - spr.height - cy + 1);
    b.drawImage(spr, x, y);
    if (o.t === 'lamp' && nt > 0.25) { b.fillStyle = `rgba(255,240,170,${nt})`; b.fillRect(x + 4, y + 4, 4, 4); }
    else if (o.t === 'campfire') {
      for (let i = 0; i < 6; i++) { const ph = (now / 90 + i * 1.7) % 6; b.fillStyle = ['#ffd166', '#ff7a3d', '#e8505b'][i % 3]; b.fillRect(x + 7 + (i * 3) % 9, y + 10 - Math.round(ph), 2, 2); }
    } else if (o.t === 'easel') {
      const g = U.store.get('paint.wip', null);
      if (g && g.pix) { if (!drawObj.wip || drawObj.wipV !== JSON.stringify(g.pix).length + g.n) { drawObj.wip = Paint.thumb(g, 1); drawObj.wipV = JSON.stringify(g.pix).length + g.n; } b.drawImage(drawObj.wip, x + 5, y + 7, 20, 18); }
    } else if (o.t === 'arcade') {
      const t = Math.floor(now / 140);
      if (o.act === 'hop') {
        b.fillStyle = '#5ec2ff'; b.fillRect(x + 4, y + 9, 14, 11); b.fillStyle = '#5aab45'; b.fillRect(x + 4, y + 17, 14, 3);
        b.fillStyle = '#ffd166'; b.fillRect(x + 5 + (t % 10), y + 13 - (t % 4 === 1 ? 2 : 0), 2, 3);
        b.fillStyle = '#ff4fd8'; b.fillRect(x + 4, y + 3, 14, 3); b.fillStyle = '#fff'; for (let i = 0; i < 6; i++) if ((i + t) % 3) b.fillRect(x + 5 + i * 2, y + 4, 1, 1);
      } else if ((t + o.v) % 8 < 5) { b.fillStyle = ['#4cc9f0', '#7bd389', '#b388eb', '#ff7a3d', '#ffd166'][o.v % 5]; b.fillRect(x + 6 + (t + o.v) % 8, y + 12, 3, 3); }
    } else if (o.t === 'pen') {
      const ids = o.x < 100 ? ['bunny', 'duck'] : ['cat', 'dog'];
      ids.forEach((id, i) => { const ph = now / 1400 + i * 2 + o.x; const px = x + 14 + i * 20 + Math.sin(ph) * 6; Pets.draw(b, id, Math.round(px), y + 26, Math.cos(ph) < 0, Math.floor(now / 300 + i) % 2); });
    } else if (o.t === 'fountain' && S.season !== 'winter') {
      b.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 4; i++) { const ph = (now / 300 + i * 0.25) % 1; b.fillRect(x + 25 + Math.round((i % 2 ? 1 : -1) * ph * 10), y + 2 + Math.round(ph * ph * 20), 1, 2); }
    }
  }
  function lighting(m, cx, cy, now) {
    const [r, g, bb, a] = tint();
    if (a < 0.01) return;
    const L = lctx;
    L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, VW, VH);
    L.fillStyle = `rgba(${r | 0},${g | 0},${bb | 0},${a})`; L.fillRect(0, 0, VW, VH);
    const nt = night();
    const lights = [];
    if (nt > 0.05) {
      lights.push({ x: P.x, y: P.y - 12, r: 46, k: 0.55 });
      for (const o of m.lightSrc || []) lights.push({ x: o.x, y: o.y - (o.t === 'lamp' ? 26 : 8), r: o.light, k: 1, warm: 1 });
      for (const bd of m.blds) if (bd.lights) for (const l of bd.lights) lights.push({ x: l.x, y: l.y, r: l.r, k: 0.8, warm: 1 });
      L.globalCompositeOperation = 'destination-out';
      for (const l of lights) {
        const x = l.x - cx, y = l.y - cy;
        if (x < -l.r || y < -l.r || x > VW + l.r || y > VH + l.r) continue;
        const flick = l.warm ? 1 + Math.sin(now / 130 + l.x) * 0.03 : 1, rr = l.r * flick;
        const gr = L.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, `rgba(0,0,0,${l.k * nt})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        L.fillStyle = gr; L.beginPath(); L.arc(x, y, rr, 0, Math.PI * 2); L.fill();
      }
    }
    bctx.drawImage(light, 0, 0);
    if (nt > 0.05) {
      bctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        if (!l.warm) continue;
        const x = l.x - cx, y = l.y - cy;
        if (x < -l.r || y < -l.r || x > VW + l.r || y > VH + l.r) continue;
        const gr = bctx.createRadialGradient(x, y, 0, x, y, l.r * 0.6);
        gr.addColorStop(0, `rgba(255,190,110,${0.22 * nt})`); gr.addColorStop(1, 'rgba(255,190,110,0)');
        bctx.fillStyle = gr; bctx.beginPath(); bctx.arc(x, y, l.r * 0.6, 0, Math.PI * 2); bctx.fill();
      }
      bctx.globalCompositeOperation = 'source-over';
    }
  }
  function labels(m, cx, cy, now) {
    const k = SCALE * DPR, c = sctx;
    const tx = wx => (wx - cx) * k, ty = wy => (wy - cy) * k;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const fs = Math.round(Math.max(11, Math.min(15, 3 * SCALE)) * DPR);
    const tag = (text, x, y, col = '#fff', size = fs) => {
      c.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`;
      c.lineWidth = 3 * DPR; c.strokeStyle = 'rgba(20,16,28,.85)'; c.strokeText(text, x, y);
      c.fillStyle = col; c.fillText(text, x, y);
    };
    for (const n of m.npcs) {
      const near = Math.hypot(n.x - P.x, n.y - P.y) < 90;
      if (near) tag(n.name, tx(n.x), ty(n.y - 35), '#e8e2f5', Math.round(fs * 0.85));
      if (n.say) bubble(n.say.text, tx(n.x), ty(n.y - 40), fs);
    }
    tag(S.cfg.name, tx(P.x), ty(P.y - 35), '#ffe9a0');
    for (const p of herePeers()) {
      tag('🌐 ' + p.name, tx(p.rx), ty(p.ry - 35), '#8fe3ff');
      if (p.say) bubble(p.say.text, tx(p.rx), ty(p.ry - 40), fs);
      if (p.emote) emoteFx(p.emote, tx(p.rx), ty(p.ry - 46), fs);
    }
    if (P.say) bubble(P.say.text, tx(P.x), ty(P.y - 40), fs);
    if (P.emote) emoteFx(P.emote, tx(P.x), ty(P.y - 46), fs);
    if (target) {
      const key = TOUCH ? 'A' : 'E';
      const text = target.label;
      c.font = `700 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
      const w = c.measureText(text).width + fs * 2.6, h = fs * 2, x = tx(target.x), y = ty(target.y) - h / 2 + Math.sin(now / 250) * 2 * DPR;
      c.fillStyle = 'rgba(20,16,28,.85)'; roundRect(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
      c.fillStyle = '#ffd166'; roundRect(c, x - w / 2 + fs * 0.35, y - h / 2 + fs * 0.3, fs * 1.4, h - fs * 0.6, fs * 0.3); c.fill();
      c.fillStyle = '#1f1f2e'; c.fillText(key, x - w / 2 + fs * 1.05, y + 1);
      c.fillStyle = '#fff'; c.fillText(text, x + fs * 0.7, y + 1);
    }
  }
  function emoteFx(e, x, y, fs) {
    const k = (e.until - performance.now()) / 2600, c = sctx;
    c.globalAlpha = Math.min(1, k * 4); c.font = `${Math.round(fs * 2)}px system-ui, sans-serif`; c.textAlign = 'center';
    c.fillText(e.e, x, y - (1 - k) * 14 * DPR); c.globalAlpha = 1;
  }
  function bubble(text, x, y, fs) {
    const c = sctx, maxW = 220 * DPR;
    c.font = `600 ${Math.round(fs * 0.9)}px system-ui, sans-serif`;
    const words = text.split(' '), lines = [];
    let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    lines.push(line);
    const lh = fs * 1.15, w = Math.min(maxW, Math.max(...lines.map(l => c.measureText(l).width))) + fs * 1.4, h = lines.length * lh + fs * 0.9;
    const bx = x - w / 2, by = y - h - 8 * DPR;
    c.fillStyle = '#fffdf6'; roundRect(c, bx, by, w, h, 8 * DPR); c.fill();
    c.beginPath(); c.moveTo(x - 6 * DPR, by + h - 1); c.lineTo(x, by + h + 7 * DPR); c.lineTo(x + 6 * DPR, by + h - 1); c.fill();
    c.strokeStyle = '#2a1e2c'; c.lineWidth = 2 * DPR; roundRect(c, bx, by, w, h, 8 * DPR); c.stroke();
    c.fillStyle = '#2a1e2c'; c.textAlign = 'center';
    lines.forEach((l, i) => c.fillText(l, x, by + fs * 0.45 + lh * (i + 0.5)));
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  const mini = $('#mini'), mctx = mini.getContext('2d');
  function drawMini(m) {
    const img = WD.minimap(m, S.season);
    if (mini.width !== img.width || mini.height !== img.height) { mini.width = img.width; mini.height = img.height; }
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(img, 0, 0);
    mctx.strokeStyle = 'rgba(255,255,255,.7)'; mctx.lineWidth = 1;
    mctx.strokeRect(Math.round(cam.x / T * 2) + 0.5, Math.round(cam.y / T * 2) + 0.5, Math.round(VW / T * 2), Math.round(VH / T * 2));
    for (const n of m.npcs) { mctx.fillStyle = '#ffffff'; mctx.fillRect(Math.round(n.x / T * 2) - 1, Math.round(n.y / T * 2) - 1, 2, 2); }
    for (const p of herePeers()) { mctx.fillStyle = '#4cc9f0'; mctx.fillRect(Math.round(p.rx / T * 2) - 2, Math.round(p.ry / T * 2) - 2, 4, 4); }
    mctx.fillStyle = '#e8505b'; mctx.fillRect(Math.round(P.x / T * 2) - 2, Math.round(P.y / T * 2) - 2, 4, 4);
  }

  // ------------------------------------------------------------------ HUD / UI
  function updateHUD(full) {
    const [icon, time] = clockText();
    $('#clockIcon').textContent = icon; $('#clock').textContent = time;
    $('#coins').textContent = S.coins;
    if (full) {
      const m = S.scene;
      $('#locName').textContent = m.interior ? m.name : m.name;
      $('#locSub').textContent = m.interior ? 'in ' + (WD.LOCS.find(l => l.id === S.locId) || {}).name : (WD.LOCS.find(l => l.id === S.locId) || {}).icon + ' ' + (m.sub || '');
      document.querySelectorAll('#seasons button').forEach(b => b.classList.toggle('on', b.dataset.s === S.season));
      mini.style.display = S.mini && !m.interior ? '' : 'none';
      $('#dayLen').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.d === S.dayLen));
      $('#miniToggle').classList.toggle('on', S.mini);
    }
  }
  function setSeason(s) {
    if (s === S.season) return;
    S.season = s; U.store.set('season', s);
    parts = [];
    if (s !== 'winter' && blocked(S.scene, P.x, P.y)) { // standing on ice when it melts: hop to the nearest dry spot
      for (let r = 8; r < 200; r += 8) { let ok = false; for (let a = 0; a < 16 && !ok; a++) { const x = P.x + Math.cos(a / 16 * Math.PI * 2) * r, y = P.y + Math.sin(a / 16 * Math.PI * 2) * r; if (!blocked(S.scene, x, y)) { P.x = x; P.y = y; ok = true; } } if (ok) break; }
      toast('The ice melted — you hopped to the shore!');
    }
    for (const n of S.scene.npcs) if (blocked(S.scene, n.x, n.y)) { n.x = n.home.x; n.y = n.home.y; }
    updateHUD(true);
    toast(`${WD.SEASON_INFO[s].icon} It's ${WD.SEASON_INFO[s].label.toLowerCase()} now`);
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function dialog(title, html) {
    const d = $('#dialog');
    d.innerHTML = `<div class="dlg"><h3>${title}</h3>${html}<button class="primary" data-close>OK</button></div>`;
    d.classList.add('show'); S.busy = true;
    d.querySelector('[data-close]').onclick = () => { d.classList.remove('show'); S.busy = false; };
  }
  const anyOverlay = () => ['#travel', '#creator', '#paint', '#hop', '#dialog', '#title', '#mg', '#shop', '#online'].some(s => $(s).classList.contains('show'));

  function openTravel() {
    const el = $('#travel');
    el.innerHTML = `<div class="tv-box"><div class="tv-head"><h2>🗺 Where to?</h2><button data-close>✕</button></div><div class="tv-grid">${WD.LOCS.map(l => `
      <button class="tv-card${l.id === S.locId ? ' here' : ''}" data-id="${l.id}" style="--c:${l.color}">
        <canvas data-mini="${l.id}"></canvas>
        <b>${l.icon} ${esc(l.name)}</b><small>${esc(l.sub)}</small>
        <span class="go">${l.id === S.locId ? 'You are here' : 'Travel ▶'}</span>
      </button>`).join('')}</div></div>`;
    el.classList.add('show'); S.busy = true;
    el.querySelector('[data-close]').onclick = closeTravel;
    el.querySelectorAll('.tv-card').forEach(b => b.onclick = () => { if (b.dataset.id === S.locId && !S.scene.interior) { closeTravel(); return; } travel(b.dataset.id); });
    // draw the little map previews one per frame so the dialog opens instantly
    const cvs = [...el.querySelectorAll('canvas[data-mini]')];
    const step = () => {
      const cv = cvs.shift(); if (!cv || !el.classList.contains('show')) return;
      const img = WD.minimap(WD.location(cv.dataset.mini), S.season);
      cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function closeTravel() { $('#travel').classList.remove('show'); if (!anyOverlay()) S.busy = false; }
  function openWardrobe() {
    S.busy = true;
    Creator.open(S.cfg, c => { S.cfg = c; U.store.set('avatar', c); S.busy = false; toast('Looking good! ✨'); });
  }

  // HUD buttons
  $('#seasons').innerHTML = WD.SEASONS.map(s => `<button data-s="${s}" title="${WD.SEASON_INFO[s].label}">${WD.SEASON_INFO[s].icon}</button>`).join('');
  $('#seasons').onclick = e => { const b = e.target.closest('button'); if (b) setSeason(b.dataset.s); };
  $('#btnMap').onclick = () => { if (!S.busy) openTravel(); };
  $('#btnWard').onclick = () => { if (!S.busy) openWardrobe(); };
  $('#btnSet').onclick = e => { e.stopPropagation(); $('#settings').classList.toggle('show'); };
  document.addEventListener('click', e => { if (!e.target.closest('#settings') && !e.target.closest('#btnSet')) $('#settings').classList.remove('show'); });
  $('#dayLen').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.dayLen = +b.dataset.d; U.store.set('dayLen', S.dayLen); updateHUD(true); toast(`A full day now lasts ${S.dayLen / 60} minutes`); };
  $('#timeJump').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.t = +b.dataset.h / 24; U.store.set('time', S.t); updateHUD(); };
  $('#miniToggle').onclick = () => { S.mini = !S.mini; U.store.set('mini', S.mini); updateHUD(true); };
  $('#resetSave').onclick = () => {
    if (!confirm('Delete your character, paintings and coins and start over?')) return;
    Object.keys(localStorage).filter(k => k.startsWith('pixelia.')).forEach(k => localStorage.removeItem(k));
    location.reload();
  };

  // keyboard
  const KM = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', shift: 'run' };
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      if ($('#travel').classList.contains('show')) closeTravel();
      else if ($('#dialog').classList.contains('show')) { $('#dialog').classList.remove('show'); S.busy = false; }
      else if ($('#shop').classList.contains('show')) $('#shop [data-close]').click();
      else if ($('#online').classList.contains('show')) closeOnline();
      $('#settings').classList.remove('show');
      return;
    }
    if (Paint.isOpen() || Hop.isOpen() || MG.isOpen() || Creator.isOpen() || $('#title').classList.contains('show')) return;
    if (KM[k]) { keys[KM[k]] = true; e.preventDefault(); }
    if (S.busy) { if ((k === 'e' || k === ' ' || k === 'enter') && $('#dialog').classList.contains('show')) { $('#dialog').classList.remove('show'); S.busy = false; e.preventDefault(); } return; }
    if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); interact(); }
    if (k === 't' || k === '/') { e.preventDefault(); openChat(); }
    if (k === 'o') openOnline();
    if (k === 'm') openTravel();
    if (k === 'c') openWardrobe();
    if (k === 'n') { S.mini = !S.mini; U.store.set('mini', S.mini); updateHUD(true); }
    if (k >= '1' && k <= '4') setSeason(WD.SEASONS[+k - 1]);
  });
  addEventListener('keyup', e => { const k = KM[e.key.toLowerCase()]; if (k) keys[k] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // touch joystick + action button
  if (TOUCH) {
    document.body.classList.add('touch');
    const pad = $('#joy'), knob = pad.querySelector('i');
    let id = null, ox = 0, oy = 0;
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; joy.on = true; moveJoy(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === id) moveJoy(e); });
    const end = () => { id = null; joy.x = joy.y = 0; joy.on = false; knob.style.transform = ''; };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    function moveJoy(e) {
      let dx = e.clientX - ox, dy = e.clientY - oy; const L = Math.hypot(dx, dy), max = 46;
      if (L > max) { dx *= max / L; dy *= max / L; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joy.x = dx / max * (L > max * 0.95 ? 2 : 1); joy.y = dy / max * (L > max * 0.95 ? 2 : 1);
    }
    $('#actBtn').addEventListener('pointerdown', e => { e.preventDefault(); if (!S.busy) interact(); });
  }

  // ------------------------------------------------------------------ chat + online panel
  const chatLog = $('#chatLog'), chatIn = $('#chatIn');
  function chatLine(m) {
    const d = document.createElement('div');
    d.className = 'ch-line' + (m.sys ? ' sys' : m.mine ? ' mine' : '');
    d.innerHTML = m.sys ? esc(m.text) : `<b>${esc(m.name)}</b> ${esc(m.text)}`;
    chatLog.appendChild(d);
    while (chatLog.children.length > 40) chatLog.firstChild.remove();
    chatLog.scrollTop = chatLog.scrollHeight;
    d.dataset.t = Date.now();
    $('#chat').classList.add('fresh'); clearTimeout(chatLine.h); chatLine.h = setTimeout(() => $('#chat').classList.remove('fresh'), 8000);
  }
  Net.ev.chat = chatLine;
  Net.ev.change = () => {
    const st = Net.st.status, n = Net.peers.size;
    $('#btnNet').dataset.st = st;
    $('#netCount').textContent = st === 'online' ? (n + 1) : st === 'connecting' ? '…' : st === 'error' ? '!' : 'off';
    if ($('#online').classList.contains('show')) renderOnline();
  };
  Net.ev.change();
  function openChat() { $('#chat').classList.add('open'); chatIn.focus(); }
  function sendChat() {
    const v = chatIn.value.trim(); if (!v) { chatIn.blur(); return; }
    if (Net.say(v, S.cfg)) P.say = { text: v.slice(0, 160), until: performance.now() + 6000 };
    chatIn.value = '';
  }
  chatIn.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
    if (e.key === 'Escape') { chatIn.blur(); }
  });
  chatIn.addEventListener('focus', () => { $('#chat').classList.add('open'); for (const k in keys) keys[k] = false; });
  chatIn.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== chatIn) $('#chat').classList.remove('open'); }, 150));
  $('#chatSend').onclick = () => { sendChat(); chatIn.focus(); };
  $('#chatEmo').innerHTML = Net.EMOTES.map(e => `<button data-e="${e}">${e}</button>`).join('');
  $('#chatEmo').onpointerdown = e => e.preventDefault();
  $('#chatEmo').onclick = e => { const b = e.target.closest('button'); if (!b) return; Net.emote(b.dataset.e); P.emote = { e: b.dataset.e, until: performance.now() + 2600 }; };

  function openOnline() { if (S.busy && !$('#online').classList.contains('show')) return; S.busy = true; $('#online').classList.add('show'); renderOnline(); }
  function closeOnline() { $('#online').classList.remove('show'); if (!anyOverlay()) S.busy = false; }
  function inviteLink() { return location.origin + location.pathname + '?room=' + encodeURIComponent(Net.room()); }
  function renderOnline() {
    const el = $('#online'), st = Net.st.status, on = st !== 'off';
    const label = { online: '🟢 Online', connecting: '🟡 Connecting…', error: '🔴 Cannot reach the server — retrying…', off: '⚪ Offline' }[st];
    const peers = [...Net.peers.values()];
    const keepRoom = el.querySelector('#roomIn') && document.activeElement === el.querySelector('#roomIn') ? el.querySelector('#roomIn').value : null;
    el.innerHTML = `<div class="on-box"><div class="tv-head"><h2>🌐 Play online</h2><button data-close>✕</button></div>
      <p class="on-st">${label}${on && Net.st.broker ? ` <small>via ${esc(Net.st.broker)}</small>` : ''}</p>
      <label class="on-room">Room code <input id="roomIn" maxlength="24" value="${esc(keepRoom ?? Net.room())}" spellcheck="false" autocomplete="off"><button class="primary" data-a="join">${on ? 'Switch room' : 'Go online'}</button></label>
      <p class="on-tip">You and your friend must use the <b>same room code</b>. Send them the invite link, or tell them the code.</p>
      <div class="row"><button data-a="copy">📋 Copy invite link</button><button data-a="new">🎲 New private code</button>${on ? '<button data-a="off">Go offline</button>' : ''}</div>
      <h3>In this room (${on && st === 'online' ? peers.length + 1 : 0})</h3>
      <div class="on-list">${st === 'online' ? `<div class="on-p me"><b>${esc(S.cfg.name)}</b> (you)<small>${esc(placeName(S.scene.id))}</small></div>` + peers.map(p => {
        const loc = p.sc ? (p.sc.startsWith('in:') ? p.sc.split(':')[1] : p.sc) : '';
        return `<div class="on-p"><b>${esc(p.name)}</b><small>${esc(placeName(p.sc))}</small>${p.sc === S.scene.id ? '<em>here with you</em>' : WD.LOCS.some(l => l.id === loc) ? `<button data-go="${esc(loc)}">Travel there</button>` : ''}</div>`;
      }).join('') + (peers.length ? '' : '<p class="on-empty">Nobody else yet — send your friend the link!</p>') : '<p class="on-empty">Go online to see who is here.</p>'}</div>
      <p class="on-warn">⚠️ Rooms are not password-protected: anyone who knows the code can see your character, name and messages. Never share personal information.</p></div>`;
  }
  $('#online').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeOnline();
    const a = b.dataset.a;
    if (a === 'join') { const r = Net.cleanRoom($('#roomIn').value); Net.disconnect(); chatLog.innerHTML = ''; Net.connect(r); history.replaceState(null, '', '?room=' + encodeURIComponent(r)); renderOnline(); }
    if (a === 'off') { Net.disconnect(); renderOnline(); }
    if (a === 'new') { $('#roomIn').value = 'pix-' + Math.random().toString(36).slice(2, 8); $('#roomIn').focus(); }
    if (a === 'copy') { const l = inviteLink(); (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => toast('Invite link copied! 📋'), () => prompt('Copy this link:', l)); }
    if (b.dataset.go) { closeOnline(); fade(() => { loadLocation(b.dataset.go); showBanner(); savePos(); }); }
  });
  $('#online').addEventListener('keydown', e => { if (e.target.id === 'roomIn') { e.stopPropagation(); if (e.key === 'Enter') $('#online [data-a=join]').click(); } });
  $('#btnNet').onclick = () => openOnline();
  $('#btnChat').onclick = () => openChat();
  { // room from an invite link (?room=code), otherwise a private random code for this player
    const q = new URLSearchParams(location.search).get('room');
    if (q) { U.store.set('net.room', Net.cleanRoom(q)); U.store.set('net.on', true); }
    else if (!U.store.get('net.room', null)) U.store.set('net.room', 'pix-' + Math.random().toString(36).slice(2, 8));
  }

  // ------------------------------------------------------------------ title screen
  function title() {
    const el = $('#title'), has = !!S.cfg;
    el.innerHTML = `<div class="tt-box">
      <canvas id="ttParade" width="320" height="70"></canvas>
      <h1>PIXEL<em>IA</em></h1>
      <p>Make your own pixel character, explore six towns through the seasons and step inside the houses to play.</p>
      <div class="row">
        ${has ? '<button class="primary" data-a="play">▶ Continue</button><button data-a="new">👕 Change look</button>' : '<button class="primary" data-a="new">✨ Create your character</button>'}
      </div>
      <p class="keys">WASD / arrows move · Shift run · E talk &amp; enter · M travel · C wardrobe · T chat · O online · 1-4 seasons</p>
      <a class="home" href="../index.html">← back to the website</a>
    </div>`;
    el.classList.add('show');
    const crowd = Array.from({ length: 7 }, (_, i) => AV.sanitize(AV.random(U.rng(i * 77 + 5))));
    if (has) crowd[3] = S.cfg;
    const cv = el.querySelector('#ttParade'), c = cv.getContext('2d');
    let raf;
    const loop = now => {
      if (!el.classList.contains('show')) return;
      raf = requestAnimationFrame(loop);
      c.clearRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
      crowd.forEach((cf, i) => {
        const x = ((i * 50 + now * 0.025) % 370) - 25;
        AV.draw(c, cf, Math.round(x), 64, 'right', Math.floor(now / 140 + i) % 4);
      });
    };
    raf = requestAnimationFrame(loop);
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      cancelAnimationFrame(raf);
      el.classList.remove('show');
      if (b.dataset.a === 'play') begin();
      else Creator.open(S.cfg || AV.DEFAULT, c => { S.cfg = c; U.store.set('avatar', c); begin(); }, { first: !has });
    };
  }
  function begin() {
    const pos = U.store.get('pos', null);
    loadLocation(S.locId, pos && pos.loc === S.locId ? pos : null);
    S.busy = false; S.started = true;
    showBanner();
    $('#chat').classList.add('show');
    if (Net.wanted()) Net.connect(Net.room());
  }

  // ------------------------------------------------------------------ main loop
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!S.started) return;
    Net.tick(netMe());
    if (Hop.isOpen() || MG.isOpen()) { S.t = (S.t + dt / S.dayLen) % 1; return; } // a mini-game has the screen
    update(dt);
    render(now);
  }
  S.cfg = S.cfg ? AV.sanitize(S.cfg) : null;
  setInterval(() => { if (S.started && document.hidden) Net.tick(netMe()); }, 1000); // keep friends seeing you while the tab is in the background
  addEventListener('visibilitychange', () => { if (document.hidden && S.started) { U.store.set('time', S.t); savePos(); } });
  // draw a still of Maple Town behind the title screen
  S.scene = WD.location(S.locId); P.x = S.scene.spawn.x; P.y = S.scene.spawn.y;
  S.cfg = S.cfg || null;
  const tmpCfg = S.cfg;
  S.cfg = tmpCfg || AV.DEFAULT;
  render(performance.now());
  S.cfg = tmpCfg;
  title();
  window.PIXELIA = { S, P, keys }; // handy for debugging from the console
  requestAnimationFrame(frame);
})();

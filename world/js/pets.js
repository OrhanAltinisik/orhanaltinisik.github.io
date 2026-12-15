// Pixelia — pets: buy them with coins in the Pet Shop; your pet follows you around.
'use strict';
const Pets = (() => {
  const LIST = [
    { id: 'cat', n: 'Kitty', price: 10 }, { id: 'dog', n: 'Puppy', price: 15 }, { id: 'bunny', n: 'Bunny', price: 20 },
    { id: 'duck', n: 'Duckling', price: 25 }, { id: 'slime', n: 'Slime', price: 30 }, { id: 'fox', n: 'Fox Kit', price: 40 },
    { id: 'ghost', n: 'Ghosty', price: 60 }, { id: 'dragon', n: 'Baby Dragon', price: 100 },
  ];
  const cache = new Map();
  // 20x18 sprites facing right, feet at the bottom row; fr 0/1 = walk bob
  const DRAW = {
    cat: (p, f) => { const c = '#f2a65a', d = '#c9743a'; p.oval(9, 12, 6, 3.6, c); p.oval(14.5, 8.5, 3.6, 3.3, c); p.poly([[12, 6.5], [12.5, 3], [14.5, 5.5]], c); p.poly([[15.5, 5.5], [17, 3], [17.5, 6.8]], c); p.tube([[4, 11], [2, 8], [2.5, 5 + f]], 0.9, 0.8, c); p.R(5, 14, 2, 3 - f, d); p.R(11, 14, 2, 2 + f, d); p.P(15, 8, '#2a1e2c'); p.P(17, 8, '#2a1e2c'); p.R(7, 10, 2, 1, d); p.R(10, 10, 2, 1, d); },
    dog: (p, f) => { const c = '#c98a5a', d = '#8b5a2b'; p.oval(9, 12, 6.2, 3.6, c); p.oval(14.5, 8.5, 3.8, 3.4, c); p.oval(12.3, 9, 1.4, 3, d); p.oval(18, 9.5, 1.6, 1.2, c); p.P(19, 9, '#2a1e2c'); p.tube([[3.5, 10], [2, 7 - f]], 0.9, 0.7, c); p.R(5, 14, 2, 3 - f, d); p.R(11, 14, 2, 2 + f, d); p.P(15, 8, '#2a1e2c'); p.R(16, 11, 1, 2, '#ff7a90'); },
    bunny: (p, f) => { const c = '#f4f1ea', d = '#d4cfc4'; p.oval(9, 12.5, 5.6, 3.6, c); p.oval(14, 9, 3.4, 3.2, c); p.oval(13, 3.5, 1.1, 3.4, c); p.oval(15.5, 3.8, 1.1, 3.2, c); p.P(13, 3, '#ffc4dd'); p.oval(3.5, 11, 1.6, 1.6, '#ffffff'); p.R(6, 15, 3, 2 - f, d); p.R(11, 15, 3, 1 + f, d); p.P(15, 8, '#2a1e2c'); p.P(17, 10, '#ff8fb1'); },
    duck: (p, f) => { const c = '#ffd23f', d = '#e0a81a'; p.oval(9, 12, 5.6, 3.8, c); p.oval(13.5, 7, 3.2, 3, c); p.R(16, 7, 3, 2, '#ff7a3d'); p.P(14, 6, '#2a1e2c'); p.oval(7, 11, 3, 1.8, d); p.R(7, 15, 2, 2 - f, '#ff7a3d'); p.R(11, 15, 2, 1 + f, '#ff7a3d'); },
    slime: (p, f) => { const c = '#7bd389', d = '#3fa66b'; p.oval(10, 12 + f * 0.5, 7 + f * 0.6, 5 - f * 0.6, c, (x, y) => y < 17); p.R(4, 16, 13, 1, d); p.oval(7, 9.5, 1.6, 1, '#d8ffd8'); p.R(11, 11, 1, 2, '#1f1f2e'); p.R(14, 11, 1, 2, '#1f1f2e'); },
    fox: (p, f) => { const c = '#ff7a3d', d = '#c4501a'; p.oval(9, 12, 6, 3.4, c); p.oval(14.5, 8.5, 3.6, 3.2, c); p.poly([[12, 6.5], [12.5, 2.5], [14.5, 5.5]], c); p.poly([[15.5, 5.5], [17, 2.5], [17.5, 6.8]], c); p.poly([[15, 9], [19.5, 10], [15.5, 11.5]], '#fff1e0'); p.tube([[4, 11], [1.5, 8], [2, 5 - f]], 1.6, 2, c); p.oval(2, 4.5 - f, 1.5, 1.5, '#ffffff'); p.R(5, 14, 2, 3 - f, '#2a1e2c'); p.R(11, 14, 2, 2 + f, '#2a1e2c'); p.P(15, 8, '#2a1e2c'); },
    ghost: (p, f) => { const c = '#eef0ff'; p.oval(10, 8 - f, 6, 6, c); p.R(4, 8 - f, 12, 6, c); for (let x = 4; x < 16; x += 3) p.R(x, 14 - f, 2, 1 + (x % 2), c); p.R(8, 7 - f, 1, 2, '#2a1e2c'); p.R(12, 7 - f, 1, 2, '#2a1e2c'); p.R(9, 10 - f, 3, 1, '#b388eb'); },
    dragon: (p, f) => { const c = '#6c5ce7', d = '#4a3bb5'; p.oval(9, 12, 5.8, 3.8, c); p.oval(14.5, 8, 3.6, 3.2, c); p.R(17, 8, 2, 2, c); p.poly([[13, 5.5], [12.5, 2], [14.5, 5]], '#fff1b0'); p.poly([[6, 9], [9, 3 - f * 2], [11, 9]], '#b388eb'); p.tube([[4, 12], [1.5, 13], [0.8, 10]], 1.2, 0.5, c); p.R(5, 14, 2, 3 - f, d); p.R(11, 14, 2, 2 + f, d); p.P(15, 7, '#ffd166'); p.R(8, 13, 4, 1, '#b8a8ff'); },
  };
  function sprite(id, fr) {
    const k = id + fr;
    let s = cache.get(k);
    if (!s) { const [cv, ctx] = U.canvas(22, 20); const p = U.pen(ctx, 1, 1); DRAW[id](p, fr); U.outline(cv); s = cv; cache.set(k, s); }
    return s;
  }
  function draw(ctx, id, x, y, faceLeft, fr, scale = 1) {
    if (!DRAW[id]) return;
    const s = sprite(id, fr % 2), w = 22 * scale, h = 20 * scale;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y, 6 * scale, 2 * scale, 0, 0, Math.PI * 2); ctx.fill();
    if (faceLeft) { ctx.save(); ctx.translate(Math.round(x + w / 2), Math.round(y - h + scale)); ctx.scale(-1, 1); ctx.drawImage(s, 0, 0, w, h); ctx.restore(); }
    else ctx.drawImage(s, Math.round(x - w / 2), Math.round(y - h + scale), w, h);
  }
  // follower physics: trail a little behind the owner
  function follow(pet, owner, dt) {
    const back = { down: [0, -12], up: [0, 10], left: [14, -2], right: [-14, -2] }[owner.dir] || [0, -12];
    const tx = owner.x + back[0], ty = owner.y + back[1];
    if (pet.x == null) { pet.x = tx; pet.y = ty; }
    const dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy);
    if (d > 160) { pet.x = tx; pet.y = ty; }
    else if (d > 3) { const sp = Math.min(d, (d > 24 ? 140 : 70) * dt); pet.x += dx / d * sp; pet.y += dy / d * sp; pet.dist = (pet.dist || 0) + sp; if (Math.abs(dx) > 1) pet.left = dx < 0; }
    pet.fr = d > 3 ? Math.floor((pet.dist || 0) / 5) % 2 : Math.floor(performance.now() / 600) % 2;
  }

  function openShop(o) {
    const el = document.getElementById('shop');
    const render = () => {
      const owned = o.owned(), cur = o.current(), coins = o.coins();
      el.innerHTML = `<div class="shop-box"><div class="tv-head"><h2>🐾 Pet Shop</h2><span class="shop-coins">🪙 ${coins}</span><button data-close>✕</button></div>
        <p class="shop-tip">Adopt a buddy who follows you everywhere — online friends can see your pet too! Earn coins in the arcade, the ice cream shop and the woodcutter's cabin.</p>
        <div class="shop-grid">${LIST.map(p => {
          const has = owned.includes(p.id), on = cur === p.id;
          const btn = on ? '<button data-off>Put away</button>' : has ? `<button class="primary" data-eq="${p.id}">Walk with me</button>` : `<button data-buy="${p.id}" ${coins < p.price ? 'disabled' : ''}>Adopt · 🪙 ${p.price}</button>`;
          return `<div class="shop-card${on ? ' on' : ''}"><canvas data-pet="${p.id}" width="66" height="60"></canvas><b>${p.n}</b>${btn}</div>`;
        }).join('')}</div></div>`;
      el.querySelectorAll('canvas[data-pet]').forEach(cv => { const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; draw(c, cv.dataset.pet, 33, 58, false, 0, 3); });
    };
    render();
    el.classList.add('show');
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-close')) { el.classList.remove('show'); el.onclick = null; o.onClose(); return; }
      if (b.dataset.buy) { const p = LIST.find(x => x.id === b.dataset.buy); if (o.buy(p)) { U.beep(880, 0.1); setTimeout(() => U.beep(1320, 0.12), 90); } }
      if (b.dataset.eq) o.equip(b.dataset.eq);
      if (b.hasAttribute('data-off')) o.equip('');
      render();
    };
  }
  return { LIST, draw, follow, openShop, has: id => !!DRAW[id] };
})();

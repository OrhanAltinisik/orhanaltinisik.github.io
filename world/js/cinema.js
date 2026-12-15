// Pixelia — "Pixel Cinema" (Lumina City): three short animated films — you are the star.
'use strict';
const Cinema = (() => {
  const FW = 300, FH = 150;
  let api, film = null, t = 0, scene = 0, popcorn = 0, crowd = [], fcv, fg, crunch = 0;
  const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
  const skyG = (g, a, b) => { const gr = g.createLinearGradient(0, 0, 0, FH); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, FW, FH); };
  const stars = (g, n, a = 1) => { g.fillStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < n; i++) g.fillRect((i * 73) % FW, (i * 37) % 110, 1 + (i % 5 === 0), 1 + (i % 5 === 0)); };
  const cloud = (g, x, y, s = 1) => { g.fillStyle = '#ffffff'; g.fillRect(x, y, 30 * s, 8 * s); g.fillRect(x + 6 * s, y - 6 * s, 16 * s, 6 * s); g.fillRect(x - 5 * s, y + 3 * s, 40 * s, 5 * s); };
  const balloon = (g, x, y, sx, sy) => { g.strokeStyle = '#2a1e2c'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 9); g.quadraticCurveTo(x - 3, y + 18, sx, sy); g.stroke(); g.fillStyle = '#e8505b'; g.beginPath(); g.ellipse(x, y, 7, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ff9aa5'; g.fillRect(x - 4, y - 5, 2, 3); };
  const house = (g, x, y, w, h, roof, wall = '#f3e6cf') => { g.fillStyle = wall; g.fillRect(x, y, w, h); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + w / 2, y - h * 0.6); g.lineTo(x + w + 3, y); g.fill(); g.fillStyle = '#ffe9a0'; g.fillRect(x + 4, y + 5, 5, 5); g.fillRect(x + w - 9, y + 5, 5, 5); };
  const moon = (g, x, y, happy) => { g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill(); g.fillStyle = '#e8d9a0'; g.fillRect(x - 8, y - 9, 4, 3); g.fillRect(x + 6, y + 6, 3, 3); g.fillStyle = '#2a1e2c'; g.fillRect(x - 6, y - 2, 2, 2); g.fillRect(x + 4, y - 2, 2, 2); if (happy) { g.fillRect(x - 4, y + 5, 8, 1); g.fillRect(x - 5, y + 4, 1, 1); g.fillRect(x + 4, y + 4, 1, 1); } else g.fillRect(x - 3, y + 5, 6, 1); };
  const heart = (g, x, y, c = '#ff6f91') => { g.fillStyle = c; g.fillRect(x - 3, y - 2, 2, 2); g.fillRect(x + 1, y - 2, 2, 2); g.fillRect(x - 4, y - 1, 8, 2); g.fillRect(x - 3, y + 1, 6, 1); g.fillRect(x - 2, y + 2, 4, 1); g.fillRect(x - 1, y + 3, 2, 1); };
  const ground = (g, season, y = 120) => { const S = WD.SP[season]; g.fillStyle = S.grass; g.fillRect(0, y, FW, FH - y); g.fillStyle = S.g2; for (let x = 0; x < FW; x += 9) g.fillRect(x, y, 4, 2); };
  const rocket = (g, x, y, shake) => { x += shake ? Math.sin(t * 60) * 1.2 : 0; g.fillStyle = '#e9e9ee'; g.fillRect(x - 8, y - 30, 16, 34); g.fillStyle = '#e8505b'; g.beginPath(); g.moveTo(x - 8, y - 30); g.lineTo(x, y - 44); g.lineTo(x + 8, y - 30); g.fill(); g.fillRect(x - 14, y - 4, 6, 10); g.fillRect(x + 8, y - 4, 6, 10); g.fillStyle = '#4cc9f0'; g.beginPath(); g.arc(x, y - 18, 5, 0, Math.PI * 2); g.fill(); };
  const flame = (g, x, y) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#ffd166', '#ff7a3d', '#e8505b'][i % 3]; g.fillRect(x - 5 + Math.random() * 8, y + Math.random() * 14, 3, 3); } };

  // films: list of scenes { d: seconds, sub, draw(g, k = 0..1 through the scene) }
  const FILMS = [
    {
      title: 'The Red Balloon', len: '35s', icon: '🎈',
      scenes: [
        { d: 5, sub: n => `Starring ${n}... on a sunny day in the park.`, draw(g, k) { skyG(g, '#7cc6ff', '#d4f0ff'); cloud(g, 40 + k * 20, 28); cloud(g, 200 - k * 10, 18, 0.8); g.drawImage(WD.sprite('oak', 0, 'summer'), 220, 78, 68, 84); ground(g, 'summer'); AV.draw(g, api.cfg, 120, 140, 'down', 0, 1.5); balloon(g, 134, 76, 130, 120); } },
        { d: 4, sub: () => 'WHOOSH! A sudden gust of wind!', draw(g, k) { skyG(g, '#7cc6ff', '#d4f0ff'); g.drawImage(WD.sprite('oak', 0, 'summer'), 220 + Math.sin(k * 30) * 2, 78, 68, 84); ground(g, 'summer'); for (let i = 0; i < 8; i++) { g.fillStyle = '#ffffff99'; g.fillRect((i * 47 + k * 600) % FW, 30 + i * 9, 20, 1); } AV.draw(g, api.cfg, 120, 140, k > 0.5 ? 'up' : 'down', 0, 1.5); const by = 76 - ease((k - 0.4) / 0.6) * 90; balloon(g, 134 + ease(k) * 30, by, k < 0.4 ? 130 : 134 + ease(k) * 30, k < 0.4 ? 120 : by + 22); } },
        { d: 6, sub: () => 'Up, up and away over Maple Town...', draw(g, k) { skyG(g, U.mix('#7cc6ff', '#f5a06a', k), U.mix('#d4f0ff', '#ffd7a8', k)); const off = k * 60; ['#c8553d', '#8e6bd6', '#3a6ea5', '#e8a33a', '#3fa66b', '#ff8fb1'].forEach((c, i) => house(g, i * 52 + 6, 120 + off, 34, 26, c)); ground(g, 'summer', 146 + off); balloon(g, 150 + Math.sin(k * 8) * 10, 70 - k * 8, 150 + Math.sin(k * 8 - 1) * 10, 100); } },
        { d: 5, sub: () => 'Past the clouds and the sleepy birds.', draw(g, k) { skyG(g, '#f5a06a', '#ffd7a8'); for (let i = 0; i < 4; i++) cloud(g, ((i * 90 - k * 120) % 360 + 360) % 360 - 40, 40 + i * 22, 1.2); g.fillStyle = '#2a1e2c'; for (let i = 0; i < 3; i++) { const x = 260 - k * 220 + i * 16, y = 40 + i * 6, w = Math.floor(t * 8) % 2; g.fillRect(x, y, 3, 1); g.fillRect(x + 3, y + 1 - w, 3, 1); g.fillRect(x - 3, y + 1 - w, 3, 1); } balloon(g, 150, 70 + Math.sin(k * 6) * 4, 150, 100); } },
        { d: 7, sub: () => 'Night came. The Moon had always wanted a balloon.', draw(g, k) { skyG(g, '#141a40', '#2d2a6a'); stars(g, 60, ease(k * 2)); moon(g, 200, 50, k > 0.6); const bx = 150 + ease(k / 0.6) * 34, by = 110 - ease(k / 0.6) * 46; balloon(g, bx, by, bx - 2, by + 26); if (k > 0.6) for (let i = 0; i < 3; i++) heart(g, 214 + i * 10, 30 - ((t * 20 + i * 8) % 24)); } },
        { d: 6, sub: n => `And every night, the Moon waves back to ${n}.   ★ THE END ★`, draw(g, k) { skyG(g, '#141a40', '#2d2a6a'); stars(g, 70); moon(g, 220, 40, true); balloon(g, 238, 50, 230, 54); ground(g, 'summer'); g.fillStyle = 'rgba(10,14,40,.5)'; g.fillRect(0, 120, FW, 30); AV.draw(g, api.cfg, 110, 140, 'up', 0, 1.5); } },
      ],
    },
    {
      title: 'Captain Whiskers in Space', len: '32s', icon: '🚀',
      scenes: [
        { d: 5, sub: () => 'Captain Whiskers had one big dream...', draw(g, k) { skyG(g, '#2d2a6a', '#6c5ce7'); stars(g, 40); g.fillStyle = '#5a5a66'; g.fillRect(0, 128, FW, 22); rocket(g, 190, 126); Pets.draw(g, 'cat', 110, 132, false, Math.floor(t * 4) % 2, 2); if (k > 0.5) { g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.fillText('...the STARS!', 70, 70); } } },
        { d: 4, sub: () => '3... 2... 1... LIFT OFF!', draw(g, k) { skyG(g, '#2d2a6a', '#6c5ce7'); stars(g, 40); g.fillStyle = '#5a5a66'; g.fillRect(0, 128, FW, 22); const n = 3 - Math.floor(k * 3.2); g.fillStyle = '#ffd166'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.fillText(n > 0 ? n : 'GO!', 80, 90); g.textAlign = 'left'; rocket(g, 190, 126 - (k > 0.9 ? (k - 0.9) * 400 : 0), true); if (k > 0.85) flame(g, 190, 130 - (k - 0.9) * 400); } },
        { d: 5, sub: () => 'Faster than a shooting star!', draw(g, k) { g.fillStyle = '#0d0f2a'; g.fillRect(0, 0, FW, FH); g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const y = ((i * 41 + t * 300) % 170) - 10; g.fillRect((i * 67) % FW, y, 1, 8); } rocket(g, 150, 100, true); flame(g, 150, 104); Pets.draw(g, 'cat', 150, 88, false, 0, 1); } },
        { d: 6, sub: () => 'Past the ringed planet... and the red planet...', draw(g, k) { g.fillStyle = '#0d0f2a'; g.fillRect(0, 0, FW, FH); stars(g, 70); const px = 320 - k * 420; g.fillStyle = '#e8c170'; g.beginPath(); g.arc(px, 60, 26, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#b388eb'; g.lineWidth = 3; g.beginPath(); g.ellipse(px, 60, 44, 9, -0.2, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#e8505b'; g.beginPath(); g.arc(px + 260, 110, 18, 0, Math.PI * 2); g.fill(); g.save(); g.translate(90, 80); g.rotate(Math.PI / 2); rocket(g, 0, 0, true); g.restore(); flame(g, 50, 76); } },
        { d: 7, sub: () => 'Until he found... a planet made of FISH! 🐟', draw(g, k) { skyG(g, '#3b2a6b', '#b388eb'); stars(g, 30); g.fillStyle = '#4cc9f0'; g.beginPath(); g.arc(150, 260, 160, 0, Math.PI * 2); g.fill(); for (let i = 0; i < 9; i++) { const x = 40 + i * 28, y = 112 + Math.sin(i) * 6; g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(x, y, 7, 4, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + 11, y - 4); g.lineTo(x + 11, y + 4); g.fill(); } rocket(g, 240, 108); Pets.draw(g, 'cat', 150, 112 - Math.abs(Math.sin(t * 6)) * 10, Math.floor(t * 2) % 2 === 0, 0, 2); if (k > 0.3) heart(g, 150, 66 - (t * 10) % 14); } },
        { d: 5, sub: () => 'Best. Trip. Ever.   ★ THE END ★', draw(g) { g.fillStyle = '#0d0f2a'; g.fillRect(0, 0, FW, FH); stars(g, 80); g.fillStyle = '#ffd166'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText('THE END', 150, 70); g.textAlign = 'left'; Pets.draw(g, 'cat', 150, 120, false, Math.floor(t * 3) % 2, 2); } },
      ],
    },
    {
      title: 'A Year Under the Oak', len: '28s', icon: '🌳',
      scenes: ['spring', 'summer', 'autumn', 'winter'].map((s, i) => ({
        d: 6, sub: n => [`In spring, ${n} planted a little wish under the old oak.`, 'In summer, the oak gave the coolest shade.', 'In autumn, the leaves danced all the way down.', 'In winter, the oak slept under a blanket of snow.'][i],
        draw(g, k) {
          const sk = [['#a8dcff', '#e8f6ff'], ['#6cc6ff', '#d4f0ff'], ['#f5b97a', '#ffe8c8'], ['#b9cfe6', '#f0f5fb']][i];
          skyG(g, sk[0], sk[1]); ground(g, s); g.drawImage(WD.sprite(i === 0 ? 'cherry' : 'oak', 0, s), 100, 22, 102, 126);
          AV.draw(g, api.cfg, 70 + k * 20, 140, 'right', Math.floor(t * 6) % 4, 1.5);
          for (let j = 0; j < 18; j++) { const x = (j * 53 + t * (i === 3 ? 14 : 30)) % FW, y = (j * 29 + t * (i === 3 ? 24 : 18)) % FH; g.fillStyle = ['#ffb7d5', '#fff6b0', '#de7a2c', '#ffffff'][i]; if (i !== 1 || j < 6) g.fillRect(x, y, 2, i === 3 ? 2 : 1); }
        },
      })).concat([{ d: 5, sub: () => 'And next spring, it all began again.   ★ THE END ★', draw(g) { skyG(g, '#a8dcff', '#e8f6ff'); ground(g, 'spring'); g.drawImage(WD.sprite('cherry', 0, 'spring'), 100, 22, 102, 126); AV.draw(g, api.cfg, 160, 140, 'down', 0, 1.5); heart(g, 160, 74 - (t * 8) % 10); } }]),
    },
  ];

  function menu() {
    film = null;
    api.screen(`<h2>🎬 PIXEL CINEMA</h2><p>Now showing — starring <b>${U.esc(api.cfg.name)}</b>!</p>
      <div class="hop-levels">${FILMS.map((f, i) => `<button data-film="${i}" class="${i === 0 ? 'primary' : ''}"><b>${f.icon} ${f.title}</b><small>${f.len}</small></button>`).join('')}</div>
      <p class="tip">Press Space during the film to munch popcorn 🍿</p>`);
  }
  function play(i) { film = FILMS[i]; t = 0; scene = 0; popcorn = 0; api.screen(''); U.beep(392, 0.15, 'triangle', 0.04); }

  return {
    title: '🎬 Pixel Cinema', W: 320, H: 236, cls: 'cinema',
    keys: 'Space munch popcorn · Esc leave',
    init(a) {
      api = a;
      [fcv, fg] = U.canvas(FW, FH);
      crowd = Array.from({ length: 6 }, (_, i) => AV.sanitize(AV.random(U.rng(i * 13 + 3))));
      menu();
    },
    click(b) { if (b.dataset.film) play(+b.dataset.film); if (b.dataset.a === 'menu') menu(); },
    key(k, down) { if (down && k === ' ') { if (film) { popcorn++; crunch = 0.25; U.beep(900 + Math.random() * 400, 0.03, 'square', 0.02); } } else return false; },
    update(dt) {
      crunch = Math.max(0, crunch - dt);
      if (!film) return;
      t += dt;
      const sc = film.scenes[scene];
      if (t > sc.d) {
        t = 0; scene++;
        if (scene >= film.scenes.length) {
          api.earned += 2; film = null;
          api.screen(`<h2>👏 Bravo!</h2><p>What a show! You munched ${popcorn} popcorn.<br>+🪙 2 for watching</p><div class="row"><button class="primary" data-a="menu">🎞 Another film</button><button data-mg="close">Leave</button></div>`);
        }
      }
    },
    render(g, now) {
      g.fillStyle = '#1a0f16'; g.fillRect(0, 0, 320, 236);
      g.fillStyle = '#a8263a'; g.fillRect(0, 0, 12, 180); g.fillRect(308, 0, 12, 180);
      for (let y = 0; y < 180; y += 6) { g.fillStyle = '#7a1a2a'; g.fillRect(2, y, 3, 3); g.fillRect(313, y, 3, 3); }
      if (film) {
        const sc = film.scenes[scene];
        fg.save(); sc.draw(fg, Math.min(1, t / sc.d)); fg.restore();
        g.drawImage(fcv, 10, 8);
        const fade = Math.min(1, t * 3, (sc.d - t) * 3);
        if (fade < 1) { g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, fade)})`; g.fillRect(10, 8, FW, FH); }
        const text = sc.sub(api.cfg.name);
        g.font = 'bold 9px monospace'; g.textAlign = 'center';
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(10, 140, FW, 18);
        g.fillStyle = '#fff6d6'; g.fillText(text, 160, 152); g.textAlign = 'left';
      } else { g.fillStyle = '#f4f1ea'; g.fillRect(10, 8, FW, FH); g.fillStyle = '#d9d2c4'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText('PIXEL CINEMA', 160, 86); g.textAlign = 'left'; }
      // audience (seen from behind)
      g.fillStyle = '#2a1520'; g.fillRect(0, 180, 320, 56);
      const seats = [40, 80, 120, 200, 240, 280];
      seats.forEach((x, i) => AV.draw(g, crowd[i], x, 232, 'up', 0, 1));
      AV.draw(g, api.cfg, 160, 236, 'up', 0, 1);
      g.fillStyle = '#a8263a'; for (const x of [20, 60, 100, 140, 180, 220, 260, 300]) g.fillRect(x - 10, 216, 20, 20);
      g.fillStyle = '#e8505b'; g.fillRect(170, 214, 12, 14); g.fillStyle = '#fff'; g.fillRect(170, 216, 12, 2); g.fillRect(170, 220, 12, 2);
      g.fillStyle = '#fff6d6'; for (let i = 0; i < 5; i++) g.fillRect(170 + (i * 3) % 11, 210 + (i % 2) - (crunch > 0 ? 2 : 0), 3, 3);
    },
  };
})();

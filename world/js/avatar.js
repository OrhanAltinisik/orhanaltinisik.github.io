// Pixelia — pixel avatar: every body part, hair style and accessory is drawn in code,
// so each one can take any colour. Sprites are 40x46 px; dir 0=down 1=up 2=side(right).
'use strict';
const AV = (() => {
  const W = 40, H = 46;
  const sh = U.shade;
  let p, C, DIR, FR, hideEars = false;
  const mir = pts => pts.map(([x, y]) => [32 - x, y]);
  const both = (pts, c) => { p.poly(pts, c); p.poly(mir(pts), c); };
  const bothO = (cx, cy, rx, ry, c, clip) => { p.oval(cx, cy, rx, ry, c, clip); p.oval(32 - cx, cy, rx, ry, c, clip); };
  const bothT = (pts, r0, r1, c, cb) => { p.tube(pts, r0, r1, c, cb); p.tube(mir(pts), r0, r1, c, cb); };
  const bothL = (x0, y0, x1, y1, c) => { p.line(x0, y0, x1, y1, c); p.line(31 - x0, y0, 31 - x1, y1, c); };
  const bothR = (x, y, w, h, c) => { p.R(x, y, w, h, c); p.R(32 - x - w, y, w, h, c); };
  const sx = () => (DIR === 2 ? 1 : 0); // face shift when looking sideways
  const wig = () => [0, 1, 0, -1][FR];

  // ---------------------------------------------------------------- presets
  const SKINS = ['#ffe3cc', '#f6cba5', '#e8b08a', '#c98e62', '#a0663f', '#704428', '#4e2f1d',
    '#c8ecc9', '#a9c9f5', '#d6baf2', '#9be3d8', '#f5aabd', '#9aa3ad', '#ffffff'];
  const PALETTE = ['#1f1f2e', '#4a4a5a', '#8a8aa0', '#d4d6dd', '#ffffff', '#5a3a26', '#8b5a2b', '#c98a3e',
    '#e8c170', '#fff1b0', '#e8505b', '#ff8fb1', '#ff7a3d', '#ffd166', '#7bd389', '#2f9e5b',
    '#4cc9f0', '#3a6ea5', '#283b8a', '#6c5ce7', '#b388eb', '#7a2e5e', '#40e0d0', '#c0ff6b'];
  const HAIR_PAL = ['#1c1a22', '#3b2a22', '#5a3a26', '#7a4a2b', '#a8662f', '#d79a4a', '#f2d27a', '#f7ecd0',
    '#d9d9e0', '#8a8a96', '#c8443c', '#ff7a3d', '#ff8fb1', '#e55fa8', '#b388eb', '#6c5ce7',
    '#4cc9f0', '#3a6ea5', '#40e0d0', '#7bd389', '#2f9e5b', '#ffffff'];
  const TIE = '#ff6f91';
  const DARK = '#2a1e2c';

  // ---------------------------------------------------------------- body & face
  const BODIES = [{ n: 'Girl' }, { n: 'Boy' }];

  const EYES = ['Round', 'Sparkly', 'Happy', 'Sleepy', 'Cat', 'Dot', 'Starry', 'Wink'].map((n, i) => ({ n, i }));
  function eye(style, x) {
    const ec = C.eyeColor, lt = '#ffffff';
    switch (style) {
      case 1: p.R(x, 13, 2, 1, DARK); p.R(x, 14, 2, 3, ec); p.R(x, 16, 2, 1, sh(ec, -0.35)); p.P(x + 1, 14, lt); p.P(x, 15, lt); break;
      case 2: p.R(x, 14, 2, 1, DARK); p.P(x - 1, 15, DARK); p.P(x + 2, 15, DARK); break;
      case 3: p.R(x - 1, 15, 4, 1, DARK); p.R(x, 16, 2, 1, sh(C.skin, -0.18)); break;
      case 4: p.R(x, 14, 2, 3, ec); p.P(x + 1, 14, '#fffbe0'); p.R(x + (x < 16 ? 1 : 0), 14, 1, 3, DARK); p.R(x, 13, 2, 1, DARK); break;
      case 5: p.R(x, 15, 2, 2, DARK); p.P(x + 1, 15, lt); break;
      case 6: p.R(x, 14, 2, 3, ec); p.P(x, 14, lt); p.P(x + 1, 16, lt); p.P(x + 1, 15, sh(ec, 0.5)); p.R(x, 13, 2, 1, DARK); break;
      default: p.R(x, 14, 2, 1, DARK); p.P(x, 15, ec); p.P(x + 1, 15, lt); p.R(x, 16, 2, 1, sh(ec, -0.3));
    }
  }
  function face() {
    const s = sx(), L = 12 + s, Rr = 18 + s, st = C.eyes;
    if (st === 7) { eye(0, L); eye(2, Rr); } else { eye(st, L); eye(st, Rr); }
    if (C.body === 0 && st !== 2 && st !== 3 && st !== 5) { p.P(L - 1, 14, DARK); p.P(Rr + 2, 14, DARK); }
    if (C.body === 1 && st !== 3) { p.R(L, 12, 2, 1, sh(C.hairColor, -0.2)); p.R(Rr, 12, 2, 1, sh(C.hairColor, -0.2)); }
    if (C.blush) { p.R(10 + s, 17, 2, 1, '#f49aa8'); p.R(20 + s, 17, 2, 1, '#f49aa8'); }
    const m = 15 + s, mc = '#6b2e35';
    switch (C.mouth) {
      case 1: p.R(m - 1, 18, 4, 1, mc); p.R(m, 19, 2, 1, '#ffffff'); break;
      case 2: p.R(m, 18, 2, 1, mc); break;
      case 3: p.R(m, 18, 2, 2, mc); p.P(m, 19, '#e06a7a'); break;
      case 4: p.P(m - 1, 18, mc); p.P(m, 19, mc); p.P(m + 1, 18, mc); p.P(m + 2, 19, mc); break;
      case 5: p.P(m - 1, 17, mc); p.R(m, 18, 2, 1, mc); p.P(m + 2, 17, mc); p.P(m + 1, 19, '#ff7a90'); break;
      case 6: p.P(m - 1, 17, mc); p.R(m, 18, 2, 1, mc); p.P(m + 2, 17, mc); p.P(m + 1, 19, '#ffffff'); break;
      default: p.P(m - 1, 17, mc); p.R(m, 18, 2, 1, mc); p.P(m + 2, 17, mc);
    }
  }
  const MOUTHS = ['Smile', 'Grin', 'Calm', 'Open', 'Cat', 'Tongue', 'Fang'].map(n => ({ n }));

  function head() {
    const sk = C.skin, skd = sh(sk, -0.14);
    p.R(14, 19, 4, 3, skd);
    if (DIR !== 1 && !hideEars) { p.R(8, 14, 1, 3, sk); p.R(23, 14, 1, 3, sk); p.P(8, 15, skd); p.P(23, 15, skd); }
    p.oval(16, 14.5, 6.5, 6.2, sk);
    if (DIR !== 1) { p.P(21, 18, skd); p.P(10, 18, skd); }
  }

  // ---------------------------------------------------------------- legs, bottoms, shoes
  const BOTTOMS = [
    { n: 'Pants', leg: (x, l, c) => { p.R(x, 30, 3, 5 - l, c); p.P(x + 1, 31, sh(c, -0.15)); }, hip: c => p.R(11, 29, 10, 2, c) },
    { n: 'Shorts', leg: (x, l, c) => p.R(x, 30, 3, 2, c), hip: c => p.R(11, 29, 10, 2, c) },
    { n: 'Skirt', hip: c => { const d = sh(c, -0.22); p.R(11, 29, 10, 1, c); p.R(10, 30, 12, 2, c); p.R(9, 32, 14, 1, d); for (const x of [12, 15, 18]) p.R(x, 30, 1, 2, d); } },
    { n: 'Long Skirt', hip: c => { const d = sh(c, -0.22); p.R(11, 29, 10, 1, c); p.R(10, 30, 12, 3, c); p.R(9, 33, 14, 2, c); p.R(9, 35, 14, 1, d); for (const x of [12, 16, 19]) p.R(x, 31, 1, 4, d); } },
    { n: 'Striped', leg: (x, l, c) => { for (let y = 30; y < 35 - l; y++) p.R(x, y, 3, 1, y % 2 ? c : '#f4f1ea'); }, hip: c => p.R(11, 29, 10, 2, c) },
    { n: 'Cargo', leg: (x, l, c) => { p.R(x, 30, 3, 5 - l, c); p.R(x, 32, 3, 1, sh(c, -0.2)); }, hip: c => { p.R(11, 29, 10, 2, c); p.P(13, 29, sh(c, -0.25)); p.P(18, 29, sh(c, -0.25)); } },
    { n: 'Tutu', hip: c => { const l = sh(c, 0.3); p.R(10, 29, 12, 1, c); p.R(8, 30, 16, 2, l); for (let x = 8; x < 24; x += 2) p.P(x, 32, l); p.R(10, 30, 12, 1, c); } },
    { n: 'None', hip: () => {} },
  ];
  const SHOES = [
    { n: 'Sneakers', d: (x, y, c) => { p.R(x, y, 4, 1, c); p.R(x, y + 1, 4, 1, '#f4f1ea'); } },
    { n: 'Boots', d: (x, y, c, lx, l) => { p.R(lx, 32 - l, 3, 3, c); p.R(lx, 32 - l, 3, 1, sh(c, 0.2)); p.R(x, y, 4, 2, c); p.R(x, y + 1, 4, 1, sh(c, -0.35)); } },
    { n: 'Sandals', d: (x, y, c) => { p.R(x, y, 4, 2, C.skin); p.R(x, y + 1, 4, 1, sh(c, -0.2)); p.R(x + 1, y, 2, 1, c); } },
    { n: 'Barefoot', d: (x, y) => { p.R(x, y, 4, 2, C.skin); p.R(x, y + 1, 4, 1, sh(C.skin, -0.12)); } },
    { n: 'Mary Janes', d: (x, y, c) => { p.R(x, y, 4, 2, c); p.R(x + 1, y, 2, 1, C.skin); p.P(x + 1, y, c); p.P(x + 3, y + 1, sh(c, 0.4)); } },
    { n: 'Bunny Slippers', d: (x, y, c) => { p.R(x - 1 + (x > 16 ? 1 : 0), y, 5, 2, c); p.P(x + 1, y - 1, c); p.P(x + 3, y - 1, c); p.P(x + 2, y, '#2a1e2c'); } },
    { n: 'Roller Skates', d: (x, y, c) => { p.R(x, y - 1, 4, 2, c); p.R(x, y + 1, 4, 1, '#d4d6dd'); p.P(x, y + 2, '#2a1e2c'); p.P(x + 3, y + 2, '#2a1e2c'); } },
  ];
  function legs() {
    const sk = C.skin, skd = sh(sk, -0.14);
    const lift = [[0, 0], [1, 0], [0, 0], [0, 1]][FR];
    let dl = 0, dr = 0;
    if (DIR === 2) { if (FR === 1) { dl = -1; dr = 1; } if (FR === 3) { dl = 1; dr = -1; } }
    const B = BOTTOMS[C.bottom] || BOTTOMS[0];
    const S = SHOES[C.shoes] || SHOES[0];
    [[12 + dl, lift[0], 0], [17 + dr, lift[1], 1]].forEach(([x, l, i]) => {
      p.R(x, 30, 3, 6 - l, sk);
      p.R(i ? x : x + 2, 30, 1, 6 - l, skd);
      if (B.leg) B.leg(x, l, C.bottomColor);
      S.d(i ? x : x - 1, 35 - l, C.shoesColor, x, l);
    });
    B.hip(C.bottomColor);
  }

  // ---------------------------------------------------------------- tops
  function torso(c, back) {
    const d = sh(c, -0.2);
    p.R(12, 21, 8, 1, c); p.R(11, 22, 10, 8, c);
    p.R(20, 22, 1, 8, d); p.R(11, 29, 10, 1, d);
    if (!back) p.R(12, 22, 1, 5, sh(c, 0.12));
  }
  function arms(c, len, wide) {
    const sk = C.skin, skd = sh(sk, -0.15), d = sh(c, -0.2);
    const sw = FR === 1 ? 1 : FR === 3 ? -1 : 0;
    for (const s of [0, 1]) {
      const x = s ? 21 : 9, y = 22 + (DIR === 2 ? 0 : s ? sw : -sw);
      p.R(x, y, 2, 6, sk); p.R(s ? x + 1 : x, y, 1, 6, skd);
      if (len) { p.R(x, y, 2, len === 1 ? 3 : 6, c); p.R(s ? x + 1 : x, y, 1, len === 1 ? 3 : 6, d); }
      if (wide && len === 2) { p.R(s ? x : x - 1, y + 4, 3, 2, c); p.R(s ? x + 2 : x - 1, y + 4, 1, 2, d); }
      p.R(x, y + 6, 2, 2, sk); p.P(s ? x + 1 : x, y + 7, skd);
    }
  }
  const neckline = (w = 4) => p.R(16 - w / 2, 21, w, 1, C.skin);
  function skirtShape(c, y0, y1, w0, w1) {
    for (let y = y0; y <= y1; y++) { const hw = Math.round(w0 + (w1 - w0) * (y - y0) / Math.max(1, y1 - y0)); p.R(16 - hw, y, hw * 2, 1, c); }
    p.R(16 - w1, y1, w1 * 2, 1, sh(c, -0.25));
  }
  const TOPS = [
    { n: 'T-Shirt', d: (c, b) => { torso(c, b); arms(c, 1); if (!b) neckline(); } },
    { n: 'Tank Top', d: (c, b) => { torso(c, b); arms(c, 0); p.R(13, 21, 6, 1, C.skin); if (!b) p.R(14, 22, 4, 1, C.skin); } },
    {
      n: 'Hoodie', hood: (c, b) => { if (!b) p.R(10, 19, 12, 3, sh(c, -0.3)); },
      d: (c, b) => {
        const d = sh(c, -0.22); torso(c, b); arms(c, 2);
        if (!b) { p.R(13, 26, 6, 2, d); p.P(14, 22, '#f4f1ea'); p.P(14, 23, '#f4f1ea'); p.P(17, 22, '#f4f1ea'); p.P(17, 23, '#f4f1ea'); }
        else { p.oval(16, 22.5, 4.5, 2.6, d); }
      },
    },
    { n: 'Sweater', d: (c, b) => { const l = sh(c, 0.35); torso(c, b); arms(c, 2); p.R(9, 24, 14, 1, l); p.R(9, 27, 14, 1, l); if (!b) p.R(13, 21, 6, 1, sh(c, -0.2)); } },
    { n: 'Button Shirt', d: (c, b) => { torso(c, b); arms(c, 1); if (!b) { neckline(2); p.P(13, 21, '#fff'); p.P(14, 22, '#fff'); p.P(18, 21, '#fff'); p.P(17, 22, '#fff'); p.P(16, 24, sh(c, -0.35)); p.P(16, 27, sh(c, -0.35)); } } },
    { n: 'Jacket', d: (c, b) => { torso(c, b); arms(c, 2); if (!b) { p.R(14, 21, 4, 9, '#f1ede4'); p.P(14, 22, sh(c, -0.3)); p.P(17, 22, sh(c, -0.3)); p.R(13, 23, 1, 6, sh(c, -0.25)); p.R(18, 23, 1, 6, sh(c, -0.25)); } } },
    { n: 'Dress', hideB: true, d: (c, b) => { torso(c, b); arms(c, 1); if (!b) neckline(); p.R(11, 27, 10, 1, sh(c, -0.25)); skirtShape(c, 28, 33, 5, 8); for (const x of [12, 16, 19]) p.R(x, 30, 1, 3, sh(c, -0.15)); } },
    { n: 'Ball Gown', hideB: true, d: (c, b) => { torso(c, b); arms(c, 0); if (!b) { p.R(13, 21, 6, 1, C.skin); p.P(15, 22, C.skin); p.P(16, 22, C.skin); } skirtShape(c, 28, 36, 5, 10); for (let x = 7; x < 25; x += 3) p.P(x, 34, sh(c, 0.4)); p.R(11, 27, 10, 1, sh(c, 0.3)); } },
    {
      n: 'Kimono', d: (c, b) => {
        const s = sh(c, -0.45); torso(c, b); arms(c, 2, true); p.R(11, 29, 10, 4, c); p.R(20, 29, 1, 4, sh(c, -0.2));
        if (!b) { p.line(13, 21, 17, 26, sh(c, 0.4)); p.line(18, 21, 16, 23, sh(c, 0.4)); }
        p.R(11, 25, 10, 2, s); p.P(b ? 16 : 18, 27, s);
      },
    },
    { n: 'Sailor', d: (c, b) => { const w = '#f4f2ee'; torso(w, b); arms(w, 1); p.R(9, 24, 2, 1, c); p.R(21, 24, 2, 1, c); if (b) { p.R(11, 21, 10, 4, c); p.R(11, 24, 10, 1, '#fff'); } else { p.R(11, 21, 10, 1, c); p.R(12, 22, 2, 1, c); p.R(18, 22, 2, 1, c); p.R(15, 23, 2, 2, '#e2445c'); p.P(14, 24, '#e2445c'); p.P(17, 24, '#e2445c'); } } },
    { n: 'Armor', d: (c, b) => { const l = sh(c, 0.4), d = sh(c, -0.3); torso(c, b); arms(c, 2); bothO(10.5, 22.5, 2.6, 2, l); p.R(11, 28, 10, 1, '#6b4a2b'); if (!b) { p.R(15, 23, 2, 3, l); p.P(15, 24, '#e8505b'); p.R(11, 22, 10, 1, d); } } },
    { n: 'Wizard Robe', hideB: true, d: (c, b) => { torso(c, b); arms(c, 2, true); skirtShape(c, 29, 36, 5, 7); p.R(11, 28, 10, 1, '#f2c94c'); for (const [x, y] of [[13, 24], [18, 31], [12, 33], [19, 26]]) p.P(x, y, '#ffe680'); if (!b) neckline(2); } },
    { n: 'Vest', d: (c, b) => { torso('#f4f1ea', b); arms('#f4f1ea', 1); p.R(11, 22, 3, 8, c); p.R(18, 22, 3, 8, c); if (b) p.R(11, 22, 10, 8, c); else { neckline(2); p.P(13, 24, sh(c, 0.4)); p.P(13, 27, sh(c, 0.4)); } } },
    { n: 'Overalls', d: (c, b) => { torso('#f4f1ea', b); arms('#f4f1ea', 1); p.R(12, 24, 8, 6, c); p.R(12, 21, 1, 3, c); p.R(19, 21, 1, 3, c); if (!b) { p.P(12, 24, '#f2c94c'); p.P(19, 24, '#f2c94c'); p.R(14, 26, 4, 2, sh(c, -0.2)); } } },
    { n: 'Crop Top', d: (c, b) => { torso(C.skin, b); p.R(11, 22, 10, 4, c); p.R(12, 21, 8, 1, c); p.R(20, 22, 1, 4, sh(c, -0.2)); arms(c, 1); if (!b) { neckline(); p.P(16, 27, sh(C.skin, -0.2)); } } },
  ];

  // ---------------------------------------------------------------- neck / back
  const NECKS = [
    { n: 'None' },
    { n: 'Scarf', f: c => { const l = sh(c, 0.3); p.R(12, 20, 8, 3, c); p.R(12, 21, 8, 1, l); if (DIR !== 1) { p.R(17, 23, 2, 4, c); p.P(17, 27, l); p.P(18, 27, c); } else p.R(13, 23, 2, 5, c); } },
    {
      n: 'Cape', behind: c => p.poly([[11, 21], [21, 21], [25.5, 37], [6.5, 37]], sh(c, -0.12)),
      f: c => { if (DIR === 1) { p.poly([[11, 21], [21, 21], [25.5, 37], [6.5, 37]], c); for (const x of [12, 16, 20]) p.line(16, 22, x, 36, sh(c, -0.2)); } else { p.R(14, 21, 4, 1, c); p.R(15, 21, 2, 1, '#f2c94c'); } },
    },
    { n: 'Bow Tie', f: c => { if (DIR !== 1) { p.R(13, 21, 2, 3, c); p.R(17, 21, 2, 3, c); p.R(15, 22, 2, 1, sh(c, -0.25)); } } },
    { n: 'Necklace', f: c => { if (DIR !== 1) { p.P(13, 22, c); p.P(14, 23, c); p.P(17, 23, c); p.P(18, 22, c); p.R(15, 23, 2, 2, c); p.P(15, 23, '#ffffff'); } } },
    { n: 'Bell Collar', f: c => { p.R(12, 21, 8, 1, c); if (DIR !== 1) { p.oval(16, 23, 1.6, 1.5, '#f2c94c'); p.P(16, 23, '#fff6b0'); } } },
    { n: 'Backpack', f: c => { if (DIR === 1) { p.R(11, 22, 10, 8, c); p.R(11, 22, 10, 2, sh(c, -0.25)); p.R(13, 26, 6, 3, sh(c, 0.2)); } else { p.R(12, 22, 1, 6, c); p.R(19, 22, 1, 6, c); } } },
  ];

  // ---------------------------------------------------------------- hair
  // [name, fringe, back length 0-4, extras, side length]
  const HAIRS = [
    ['Bald', 'bald', 0], ['Buzz Cut', 'buzz', 0], ['Short Crop', 'none', 0, [], 13], ['Side Part', 'side', 0, [], 14],
    ['Spiky', 'spiky', 0, ['spikes'], 13], ['Mohawk', 'buzz', 0, ['mohawk']], ['Messy', 'messy', 0, [], 14], ['Curly', 'curly', 0, [], 14],
    ['Afro', 'curly', 0, ['afro'], 15], ['Pompadour', 'pomp', 0, ['pomp'], 13], ['Emo Swoop', 'swoop', 1, [], 17], ['Curtains', 'part', 1, [], 16],
    ['Bowl Cut', 'full', 0, [], 15], ['Bob', 'full', 1, [], 18], ['Wolf Cut', 'spiky', 2, [], 17], ['Shaggy', 'messy', 2, [], 17],
    ['Shoulder', 'part', 2, [], 17], ['Long Straight', 'full', 3, [], 18], ['Very Long', 'part', 4, [], 18], ['Wavy Long', 'part', 3, ['wavy'], 18],
    ['Princess', 'full', 4, ['hime'], 18], ['Ponytail', 'none', 0, ['pony'], 14], ['High Ponytail', 'full', 0, ['hipony'], 15], ['Side Ponytail', 'side', 0, ['sidepony'], 15],
    ['Twin Tails', 'full', 1, ['twin'], 16], ['Low Pigtails', 'part', 0, ['pig'], 15], ['Top Bun', 'none', 0, ['bun'], 13], ['Space Buns', 'full', 0, ['buns'], 15],
    ['Buns + Long', 'full', 3, ['buns'], 18], ['Side Braid', 'part', 1, ['braid'], 16], ['Twin Braids', 'full', 0, ['twinbraid'], 15], ['Drill Curls', 'full', 1, ['drills'], 16],
    ['Ahoge Bangs', 'full', 1, ['ahoge'], 17], ['Long Ponytail', 'full', 0, ['pony', 'long'], 15], ['Fluffy Cloud', 'curly', 2, ['fluff'], 17], ['Undercut', 'side', 0, ['undercut'], 11],
  ].map(([n, f, len, x = [], s]) => ({ n, f, len, x, s: s || (len ? 17 : 14) }));

  function fringeB(f, x) {
    const d = Math.abs(x + 0.5 - 16);
    switch (f) {
      case 'full': return 12 + ((x * 5) % 3 === 0 ? 1 : 0);
      case 'none': return 9 + Math.min(2, Math.floor(d / 2.4));
      case 'part': return Math.min(14, 10 + Math.floor(d * 0.65));
      case 'side': return Math.min(15, 10 + Math.floor((x - 9) * 0.42));
      case 'swoop': return x < 13 ? 10 : x < 15 ? 13 : 16;
      case 'spiky': return 11 + (x % 2) * 2;
      case 'messy': return 11 + Math.floor(U.hash(x, 3) * 3);
      case 'curly': return 11 + (x % 3 === 1 ? 1 : 0);
      case 'pomp': return 9 + Math.min(2, Math.floor(d / 2.5));
      default: return 9;
    }
  }
  const HX = {
    pony: {
      behind: (c, h) => p.tube([[21, 10], [24, 13], [25, 19], [24.5, h.x.includes('long') ? 31 : 24]], 2.4, 1.2, c),
      back: (c, h) => { p.tube([[16, 11], [16, 17], [16.5, h.x.includes('long') ? 32 : 26]], 2.5, 1.3, c); p.R(15, 11, 2, 1, TIE); },
    },
    hipony: {
      behind: c => p.tube([[18, 6], [22, 4], [25, 8], [26, 15], [25.5, 22]], 2.6, 1.2, c),
      front: () => { p.R(17, 6, 2, 2, TIE); },
      back: c => { p.tube([[16, 6], [16, 12], [16.5, 24]], 2.7, 1.4, c); p.R(15, 6, 2, 1, TIE); },
    },
    sidepony: {
      behind: c => p.tube([[10, 10], [6, 12], [4.5, 18], [5, 25]], 2.5, 1.2, c),
      front: () => p.R(8, 10, 2, 2, TIE),
      back: c => { p.tube(mir([[10, 10], [6, 12], [4.5, 18], [5, 25]]), 2.5, 1.2, c); p.R(22, 10, 2, 2, TIE); },
    },
    twin: {
      behind: c => bothT([[9.5, 9], [5, 11], [3.5, 17], [3.5, 27]], 2.6, 1.3, c),
      front: () => bothR(8, 9, 2, 2, TIE),
      back: c => { bothT([[9.5, 9], [5, 11], [3.5, 17], [3.5, 27]], 2.6, 1.3, c); bothR(8, 9, 2, 2, TIE); },
    },
    pig: {
      behind: c => bothT([[9.5, 16], [7, 19], [6.5, 25]], 2, 1, c),
      front: () => bothR(7, 17, 2, 1, TIE),
      back: c => { bothT([[9.5, 16], [7, 19], [6.5, 25]], 2, 1, c); bothR(7, 17, 2, 1, TIE); },
    },
    bun: { front: c => { p.oval(16, 6, 3.4, 2.8, c); p.R(15, 5, 2, 1, sh(c, 0.3)); }, back: c => p.oval(16, 6, 3.4, 2.8, c) },
    buns: { front: c => { bothO(10, 7.5, 2.8, 2.8, c); bothR(9, 6, 1, 1, sh(c, 0.3)); }, back: c => bothO(10, 7.5, 2.8, 2.8, c) },
    braid: {
      front: (c, h, dk) => { p.tube([[21.5, 13], [22, 19], [21.5, 26]], 1.8, 1.4, c, k => { if (k % 4 === 0) { } }); for (let y = 15; y < 26; y += 2) p.P(21, y, dk); p.R(21, 26, 2, 1, TIE); },
      back: (c, h, dk) => { p.tube([[16, 12], [16, 20], [16, 28]], 1.8, 1.4, c); for (let y = 15; y < 28; y += 2) p.P(15, y, dk); p.R(15, 28, 2, 1, TIE); },
    },
    twinbraid: {
      front: (c, h, dk) => { bothT([[9.5, 14], [9, 20], [9.5, 27]], 1.7, 1.3, c); for (let y = 16; y < 27; y += 2) { p.P(9, y, dk); p.P(22, y, dk); } bothR(9, 27, 2, 1, TIE); },
      back: (c, h, dk) => { bothT([[9.5, 14], [9, 20], [9.5, 27]], 1.7, 1.3, c); for (let y = 16; y < 27; y += 2) { p.P(9, y, dk); p.P(22, y, dk); } },
    },
    drills: {
      behind: (c, h, dk) => { bothT([[8.5, 12], [7.5, 18], [7.5, 27]], 2.5, 1.6, c); for (let y = 15; y < 27; y += 3) { p.line(6, y, 9, y + 1, dk); p.line(25, y, 22, y + 1, dk); } },
      back: (c, h, dk) => { bothT([[8.5, 12], [7.5, 18], [7.5, 27]], 2.5, 1.6, c); for (let y = 15; y < 27; y += 3) { p.line(6, y, 9, y + 1, dk); p.line(25, y, 22, y + 1, dk); } },
    },
    mohawk: {
      front: (c, h, dk) => { p.poly([[13.5, 10], [13, 2], [15, 0], [17, 0], [19, 2], [18.5, 10]], c); p.R(15, 1, 1, 7, sh(c, 0.3)); },
      back: c => p.poly([[13.5, 12], [13, 2], [15, 0], [17, 0], [19, 2], [18.5, 12]], c),
    },
    spikes: {
      front: c => { both([[8, 11], [4.5, 5.5], [11, 8]], c); both([[10, 9], [9.5, 2.5], [14, 7.5]], c); p.poly([[13, 8], [15.5, 0.5], [19, 8]], c); },
      back: c => { both([[8, 11], [4.5, 5.5], [11, 8]], c); both([[10, 9], [9.5, 2.5], [14, 7.5]], c); p.poly([[13, 8], [15.5, 0.5], [19, 8]], c); },
    },
    afro: {
      behind: (c, h, dk) => { p.oval(16, 12, 10.5, 9, c); for (let i = 0; i < 26; i++) p.P(6 + Math.floor(U.hash(i, 1) * 20), 4 + Math.floor(U.hash(i, 2) * 16), dk); },
      back: (c, h, dk) => { p.oval(16, 12, 10.5, 9, c); for (let i = 0; i < 30; i++) p.P(6 + Math.floor(U.hash(i, 1) * 20), 4 + Math.floor(U.hash(i, 2) * 16), dk); },
    },
    fluff: {
      behind: c => { p.oval(16, 13, 9.5, 8, c); for (let i = 0; i < 7; i++) p.oval(16 + Math.cos(i) * 8.5, 13 + Math.sin(i) * 7, 2.4, 2.4, c); },
      back: c => { p.oval(16, 13, 9.5, 8, c); for (let i = 0; i < 7; i++) p.oval(16 + Math.cos(i) * 8.5, 13 + Math.sin(i) * 7, 2.4, 2.4, c); },
    },
    pomp: { front: c => { p.oval(16, 6.5, 6.5, 3.2, c); p.R(13, 5, 4, 1, sh(c, 0.3)); }, back: c => p.oval(16, 6.5, 6.5, 3.2, c) },
    ahoge: { front: c => p.tube([[16, 8], [16.5, 4], [18.5, 2.5], [19.5, 4]], 0.7, 0.5, c), back: c => p.tube([[16, 8], [16.5, 4], [18.5, 2.5], [19.5, 4]], 0.7, 0.5, c) },
    undercut: { front: () => {}, back: () => {} },
  };
  function hairBehind() {
    const h = HAIRS[C.hair], c = C.hairColor, dk = sh(c, -0.28);
    if (h.len) hairLong(false);
    for (const k of h.x) if (HX[k] && HX[k].behind) HX[k].behind(c, h, dk);
  }
  function hairLong(over) {
    const h = HAIRS[C.hair], c = C.hairColor, dk = sh(c, -0.25), hl = sh(c, 0.22);
    if (!h.len) return;
    const end = [0, 20, 25, 31, 36][h.len], wavy = h.x.includes('wavy');
    for (let y = 10; y <= end; y++) {
      let x0 = y < 20 ? 8 : 7, x1 = y < 20 ? 23 : 24;
      if (wavy && y >= 20) { const w = (y >> 1) % 2; x0 += w; x1 += w; }
      if (y >= end - 1) { x0++; x1--; }
      p.R(x0, y, x1 - x0 + 1, 1, c); p.P(x0, y, dk); p.P(x1, y, dk);
    }
    for (let x = 9; x <= 22; x += 2) p.P(x, end + 1, c);
    if (over) { for (const x of [12, 16, 20]) p.R(x, 15, 1, end - 16, dk); p.R(11, 11, 3, 1, hl); }
  }
  function hairFront() {
    const h = HAIRS[C.hair], f = h.f, c = C.hairColor, dk = sh(c, -0.28), hl = sh(c, 0.28);
    if (f !== 'bald') {
      if (f === 'buzz') {
        p.oval(16, 14, 6.9, 6.7, sh(c, -0.05), (x, y) => y <= 10);
        p.R(12, 8, 3, 1, hl);
      } else {
        const und = h.x.includes('undercut');
        p.oval(16, 13.5, 7.6, 6.8, c, (x, y) => y <= 9);
        for (let x = 9; x <= 22; x++) { const b = fringeB(f, x); if (b >= 10) p.R(x, 10, 1, b - 9, c); if (b >= 11) p.P(x, b, dk); }
        const sb = h.s;
        if (und) { p.R(8, 10, 1, 3, sh(c, -0.4)); p.R(23, 10, 1, 3, sh(c, -0.4)); }
        else {
          p.R(8, 10, 1, sb - 9, c); p.R(23, 10, 1, sb - 9, c); p.P(8, sb, dk); p.P(23, sb, dk);
          p.R(9, 10, 1, Math.max(fringeB(f, 9), sb - 2) - 9, c); p.R(22, 10, 1, Math.max(fringeB(f, 22), sb - 2) - 9, c);
        }
        if (f === 'curly') for (let i = 0; i < 6; i++) p.oval(9.2 + i * 2.7, 8.2 - (i > 0 && i < 5 ? 0.8 : 0), 1.7, 1.7, c);
        p.R(11, 8, 3, 1, hl); p.P(10, 9, hl); p.P(14, 8, hl);
        if (h.len >= 2 && !h.x.includes('wavy') || h.x.includes('hime') || (h.len >= 2 && h.x.includes('wavy'))) {
          const hime = h.x.includes('hime');
          const lockEnd = hime ? 22 : h.len === 2 ? 24 : 27;
          for (const x of [8, 22]) {
            p.R(x, 15, 2, lockEnd - 15, c); if (lockEnd > 21) p.R(x === 8 ? 9 : 22, 21, 2, lockEnd - 21, c);
            p.P(x === 8 ? 8 : 23, lockEnd, dk); p.P(x === 8 ? 10 : 22, lockEnd, dk);
          }
        }
      }
    }
    for (const k of h.x) if (HX[k] && HX[k].front) HX[k].front(c, h, dk);
  }
  function hairBackView() {
    const h = HAIRS[C.hair], c = C.hairColor, dk = sh(c, -0.28), hl = sh(c, 0.25);
    if (h.f === 'buzz') p.oval(16, 14, 6.9, 6.7, sh(c, -0.05), (x, y) => y <= 17);
    else if (h.f !== 'bald') {
      p.oval(16, 13.8, 7.6, 7.2, c);
      if (h.x.includes('undercut')) p.R(9, 17, 14, 3, sh(c, -0.4));
      p.R(12, 9, 4, 1, hl); p.P(11, 10, hl);
      p.R(10, 20, 12, 1, dk);
    }
    hairLong(true);
    for (const k of h.x) if (HX[k] && HX[k].back) HX[k].back(c, h, dk);
  }

  // ---------------------------------------------------------------- ears
  const PINK = '#f7a8c0';
  const EARS = [
    { n: 'None' },
    { n: 'Cat', d: (c, b) => { both([[9, 11], [10, 3.5], [15, 9]], c); if (!b) both([[10.5, 9.5], [11, 6], [13.5, 9]], PINK); } },
    { n: 'Fox', d: (c, b) => { both([[8.5, 11], [9, 1.5], [15, 9]], c); both([[8.8, 4.5], [9, 1.5], [11.5, 3.6]], '#2a1e2c'); if (!b) both([[10.2, 9.5], [10.3, 5], [13.5, 9]], '#fff1e0'); } },
    { n: 'Bunny', d: (c, b) => { bothO(12, 2.5, 2, 6, c); if (!b) bothO(12, 3, 0.9, 4.5, PINK); } },
    { n: 'Lop Bunny', hide: true, d: (c, b) => { bothO(7.5, 15, 2.4, 5.5, c); if (!b) bothO(7.8, 15.5, 1, 3.8, PINK); } },
    { n: 'Bear', d: (c, b) => { bothO(10, 8.5, 2.7, 2.7, c); if (!b) bothO(10, 8.5, 1.3, 1.3, sh(c, -0.3)); } },
    { n: 'Mouse', d: (c, b) => { bothO(8.5, 8, 3.7, 3.7, c); if (!b) bothO(8.5, 8, 2.2, 2.2, PINK); } },
    { n: 'Puppy', hide: true, d: (c) => { both([[10.5, 8], [7, 8.5], [5.5, 15.5], [8, 16.5], [10.5, 11]], c); both([[7, 10], [6, 15], [7.5, 15.5]], sh(c, -0.2)); } },
    { n: 'Wolf', d: (c, b) => { both([[8.8, 11], [8, 1.5], [14.5, 8.5]], c); if (!b) both([[10, 9.5], [9.4, 4.5], [12.8, 8.6]], sh(c, 0.45)); } },
    { n: 'Elf', hide: true, d: (c) => { both([[9.5, 13], [2.5, 9.5], [9.5, 16.5]], c); both([[8.5, 13.5], [4.5, 11], [8.5, 15]], sh(c, -0.15)); } },
    { n: 'Bat', hide: true, d: (c) => { both([[9.5, 11], [1, 4], [3, 10], [1.5, 12], [9.5, 16]], c); both([[8.5, 12], [3.5, 7], [8.5, 14.5]], sh(c, -0.25)); } },
    { n: 'Deer', hide: true, d: (c, b) => { both([[9.5, 10.5], [2.5, 8.5], [3.5, 11.5], [9.5, 13]], c); if (!b) both([[8.5, 11], [4.5, 10], [8.5, 12]], PINK); } },
  ];

  // ---------------------------------------------------------------- horns
  const ridge = (dk) => (k, x, y) => { if (k % 5 === 4) p.P(Math.floor(x), Math.floor(y), dk); };
  const HORNS = [
    { n: 'None' },
    { n: 'Nubs', d: c => bothO(11.5, 7.5, 1.3, 1.7, c) },
    { n: 'Devil', d: c => bothT([[11.5, 8.5], [10, 5], [10.5, 2.5]], 1.7, 0.4, c) },
    { n: 'Ram', d: (c, dk) => bothT([[11, 9], [8, 6.5], [5.5, 8], [5, 11.5], [7, 13.5], [8.5, 12]], 2.1, 0.9, c, ridge(dk)) },
    { n: 'Unicorn', d: (c, dk) => { p.tube([[16, 8.5], [16, -2.5]], 1.7, 0.3, c); for (let y = 0; y < 8; y += 2) p.P(15 + (y % 4 ? 1 : 0), y, dk); } },
    { n: 'Oni', d: c => bothT([[12, 8.5], [11.5, 3.5]], 1.9, 0.5, c) },
    { n: 'Antelope', d: (c, dk) => bothT([[12, 8.5], [10, 2], [7.5, -2.5]], 1.3, 0.3, c, ridge(dk)) },
    { n: 'Antlers', d: c => { bothT([[11.5, 8.5], [9, 4], [6, 0.5]], 0.9, 0.5, c); bothT([[9.6, 5.2], [12, 2]], 0.7, 0.5, c); bothT([[7.6, 2.4], [6.8, -2]], 0.6, 0.5, c); bothT([[8.2, 3.4], [4.5, 3.6]], 0.6, 0.5, c); } },
    { n: 'Dragon', d: (c, dk) => bothT([[11, 9], [7, 7], [2.5, 6.5]], 1.8, 0.3, c, ridge(dk)) },
    { n: 'Bull', d: c => bothT([[10, 10.5], [5.5, 10], [3.5, 6.5], [4, 4]], 1.9, 0.4, c) },
    { n: 'Demon', d: c => bothT([[12, 8.5], [11.5, 4], [13.5, -1.5]], 1.9, 0.3, c) },
    { n: 'Crystal', d: c => { both([[10.5, 9], [9.5, 2.5], [12.8, 8.5]], c); both([[12, 9], [13.5, 5], [14.2, 9]], sh(c, 0.35)); both([[10, 6], [9.6, 3], [10.8, 6]], '#ffffff'); } },
  ];

  // ---------------------------------------------------------------- wings
  const WINGS = [
    { n: 'None' },
    {
      n: 'Angel', d: (c, wf) => {
        both([[12, 24], [8, 20 + wf], [3, 16 + wf], [-2, 15 + wf], [-3.5, 18 + wf], [-1, 20], [-3.5, 22.5], [-1, 24], [-2.5, 27], [1, 28], [1.5, 31], [6, 29.5], [10, 28]], c);
        const d = sh(c, -0.18); bothL(11, 24, -1, 20 + wf, d); bothL(11, 25, -1, 24, d); bothL(11, 26, 1, 28, d); bothL(11, 27, 5, 29, d);
        both([[10, 23], [4, 18 + wf], [0, 17 + wf], [5, 21]], sh(c, 0.3));
      },
    },
    {
      n: 'Bat', d: (c, wf) => {
        both([[12, 23], [7, 17 + wf], [2, 13 + wf], [-3.5, 12 + wf], [-2, 17], [-4, 21], [-1, 21], [-2, 26], [1, 24], [2, 28], [5, 25], [7, 28], [11, 26]], c);
        const d = sh(c, -0.3); bothL(12, 23, -3, 12 + wf, d); bothL(2, 13 + wf, -1, 21, d); bothL(4, 15 + wf, 1, 24, d); bothL(6, 16 + wf, 5, 25, d);
      },
    },
    {
      n: 'Fairy', d: (c, wf) => {
        const ctx = p.ctx, a = ctx.globalAlpha; ctx.globalAlpha = 0.85;
        bothO(5.5, 18.5 + wf, 5.6, 3.9, c); bothO(7.8, 26, 3.6, 2.6, c);
        bothO(5.5, 18.5 + wf, 3.6, 2, sh(c, 0.45)); ctx.globalAlpha = a;
        bothL(11, 23, 2, 17 + wf, sh(c, -0.15));
      },
    },
    {
      n: 'Butterfly', d: (c, wf) => {
        bothO(4.5, 17.5 + wf, 6.8, 5.2, sh(c, -0.35)); bothO(4.5, 17.5 + wf, 5.6, 4.2, c);
        bothO(6.5, 27, 4.6, 3.6, sh(c, -0.35)); bothO(6.5, 27, 3.6, 2.7, c);
        bothO(3, 16.5 + wf, 1.6, 1.6, '#ffffff'); bothO(6, 27, 1.2, 1.2, sh(c, 0.5)); bothO(1.5, 20 + wf, 1, 1, sh(c, -0.35));
      },
    },
    {
      n: 'Dragon', d: (c, wf) => {
        both([[12, 22], [6, 14 + wf], [0, 9 + wf], [-4, 10 + wf], [-2, 15], [-4, 19], [-1, 19], [-3, 25], [1, 23], [1, 29], [4, 25], [7, 29], [11, 25]], c);
        const d = sh(c, -0.32); bothL(12, 22, -4, 10 + wf, d); bothL(0, 9 + wf, -1, 19, d); bothL(3, 12 + wf, 1, 23, d); bothL(6, 14 + wf, 4, 25, d);
        bothR(-4, 9 + wf, 1, 1, '#f4f1ea');
      },
    },
    { n: 'Bird', d: (c, wf) => { both([[12, 23], [7, 20 + wf], [3, 21 + wf], [1.5, 24], [4.5, 26], [9, 27], [12, 26]], c); bothL(11, 24, 3, 23 + wf, sh(c, -0.2)); bothL(11, 25, 5, 26, sh(c, -0.2)); } },
    {
      n: 'Bee', d: (c, wf) => {
        const ctx = p.ctx, a = ctx.globalAlpha; ctx.globalAlpha = 0.8;
        bothO(7.5, 20.5 + wf, 3.8, 2.4, c); bothO(8.5, 24.5, 2.6, 1.7, c); ctx.globalAlpha = a; bothO(7, 20 + wf, 1.6, 0.8, '#ffffff');
      },
    },
    {
      n: 'Mech', d: (c, wf) => {
        const d = sh(c, -0.3), l = sh(c, 0.35);
        bothT([[12, 23], [6, 18 + wf], [-1, 15 + wf]], 1.2, 1, d);
        both([[5, 18 + wf], [-1, 15 + wf], [-3, 20 + wf], [4, 21]], c); both([[6, 21], [-1, 21], [-2, 25], [5, 24]], c); both([[7, 24], [1, 26], [1, 29], [7, 27]], c);
        bothR(0, 17 + wf, 1, 1, l); bothR(0, 22, 1, 1, l); bothR(2, 26, 1, 1, '#4cc9f0');
      },
    },
  ];

  // ---------------------------------------------------------------- tails
  const tailT = pts => DIR === 2 ? mir(pts) : DIR === 1 ? pts.map(([x, y]) => [x - 2, y]) : pts;
  const TAILS = [
    { n: 'None' },
    { n: 'Cat', d: (c, s) => p.tube(tailT([[18, 30], [23, 31], [26, 28], [26, 23], [27.5 + s, 20]]), 1.2, 1, c) },
    { n: 'Fox', d: (c, s) => { const t = tailT([[18, 30], [23, 32], [27, 29], [28, 24], [27 + s, 20]]); p.tube(t, 1.5, 3.4, c); const e = t[t.length - 1]; p.oval(e[0], e[1] - 0.5, 2.5, 2.5, '#fff6ea'); } },
    { n: 'Dragon', d: (c, s) => p.tube(tailT([[17, 31], [23, 35], [29, 36], [33, 33 + s]]), 2.6, 0.4, c, (k, x, y, r) => { if (k % 6 === 3) p.P(Math.floor(x), Math.floor(y - r - 1), sh(c, -0.35)); }) },
    { n: 'Devil', d: (c, s) => { const t = tailT([[18, 30], [23, 33], [27, 30], [27 + s, 24]]); p.tube(t, 0.7, 0.6, c); const sp = tailT([[27 + s, 20.5], [24.5 + s, 24.5], [27 + s, 23.6], [29.5 + s, 24.5]]); p.poly(sp, c); } },
    { n: 'Bunny', d: c => { if (DIR === 1) p.oval(16, 30, 2.7, 2.7, c); else { const t = tailT([[21.5, 31]]); p.oval(t[0][0], t[0][1], 2, 2, c); } } },
    { n: 'Wolf', d: (c, s) => { const t = tailT([[18, 29], [22, 31], [25 + s, 35.5]]); p.tube(t, 1.4, 2.7, c); const e = t[t.length - 1]; p.oval(e[0], e[1], 1.6, 1.6, sh(c, 0.35)); } },
    { n: 'Monkey', d: c => p.tube(tailT([[18, 30], [23, 32], [26, 29], [25.5, 25], [23, 24.5], [23, 26.5], [24.5, 27]]), 0.9, 0.7, c) },
    { n: 'Mermaid', d: (c, s) => { p.tube(tailT([[18, 31], [23, 34], [28, 33]]), 1.9, 0.9, c); p.poly(tailT([[27, 33], [31.5, 29 + s], [30, 33], [31.5, 37 - s]]), sh(c, 0.3)); } },
    { n: 'Squirrel', d: (c, s) => p.tube(tailT([[18, 30], [23, 29], [26, 24], [25.5 + s, 18], [22.5 + s, 15.5]]), 1.8, 3.4, c) },
    { n: 'Lion', d: (c, s) => { const t = tailT([[18, 30], [24, 32], [27, 29], [28 + s, 25]]); p.tube(t, 0.6, 0.6, c); const e = t[t.length - 1]; p.oval(e[0], e[1] - 0.5, 1.7, 1.7, sh(c, -0.35)); } },
  ];

  // ---------------------------------------------------------------- tentacles
  const suck = c => (k, x, y) => { if (k % 5 === 2) p.P(Math.floor(x), Math.floor(y), sh(c, 0.4)); };
  const TENTS = [
    { n: 'None' },
    { n: 'Back Pair', at: 'back', d: (c, w) => bothT([[13, 24], [7, 22], [2, 18 + w], [1, 12 + w], [3, 9 - w]], 1.9, 0.6, c, suck(c)) },
    { n: 'Back Four', at: 'back', d: (c, w) => { bothT([[13, 24], [7, 22], [2, 18 + w], [1, 12 + w], [3, 9 - w]], 1.9, 0.6, c, suck(c)); bothT([[13, 26], [6, 28], [2, 32 - w], [-1, 34], [-2, 31 + w]], 1.6, 0.5, c, suck(c)); } },
    {
      n: 'Octopus Legs', at: 'legs', d: (c, w) => {
        p.R(10, 28, 12, 3, c);
        for (let i = 0; i < 6; i++) { const bx = 11 + i * 2 + 0.5, s = bx < 16 ? -1 : 1; p.tube([[bx, 30], [bx + s, 33], [bx + s * 3, 35.5], [bx + s * 4.5, 34 + (i % 2 ? w : -w)]], 1.6, 0.6, i % 2 ? c : sh(c, -0.12), suck(c)); }
      },
    },
    { n: 'Head Tendrils', at: 'head', d: (c, w) => bothT([[10, 16], [9, 21], [10, 25], [9, 28 + w]], 1.5, 0.6, c, suck(c)) },
    { n: 'Wing Tentacles', at: 'back', d: (c, w) => bothT([[13, 24], [6, 20], [2.5, 12 + w], [4.5, 5], [8, 4 + w]], 1.9, 0.5, c, suck(c)) },
  ];

  // ---------------------------------------------------------------- headwear
  const HEADS = [
    { n: 'None' },
    { n: 'Crown', d: c => { p.poly([[10.5, 9.5], [10.5, 4.5], [13, 7], [16, 2.5], [19, 7], [21.5, 4.5], [21.5, 9.5]], c); p.R(11, 8, 10, 1, sh(c, -0.25)); if (DIR !== 1) { p.P(15, 6, '#e8505b'); p.P(16, 6, '#e8505b'); p.P(12, 8, '#4cc9f0'); p.P(19, 8, '#7bd389'); } } },
    { n: 'Tiara', d: c => { p.line(10, 9, 14, 7, c); p.line(22, 9, 18, 7, c); p.R(14, 6, 4, 2, c); p.R(15, 5, 2, 1, c); if (DIR !== 1) p.P(15, 7, '#ff8fb1'); } },
    { n: 'Flower Crown', d: c => { const cs = [c, '#fff1b0', '#ffffff', sh(c, 0.4)]; for (let i = 0; i < 7; i++) { const x = 9.5 + i * 2.15, y = 8.6 - Math.sin(i / 6 * Math.PI) * 1.2; p.oval(x, y, 1.3, 1.3, cs[i % 4]); } for (let i = 0; i < 6; i++) p.P(10 + i * 2 + 1, 9, '#5aa84a'); } },
    { n: 'Witch Hat', d: c => { const d = sh(c, -0.3); p.oval(16, 9, 11.5, 2, c); p.poly([[10, 9], [22, 9], [19, 1], [24, -3], [17, 0]], c); p.R(10, 7, 12, 2, sh(c, 0.35)); p.R(10, 9, 12, 1, d); } },
    { n: 'Cap', d: c => { const d = sh(c, -0.3); p.oval(16, 10, 7.8, 4.2, c, (x, y) => y <= 9); if (DIR === 1) p.R(14, 8, 4, 1, d); else if (DIR === 2) p.R(16, 8, 11, 2, d); else p.R(8, 8, 16, 2, d); p.R(15, 5, 2, 1, sh(c, 0.3)); } },
    { n: 'Beanie', d: c => { const d = sh(c, -0.25); p.oval(16, 10.5, 7.9, 5.4, c, (x, y) => y <= 10); p.R(8, 9, 16, 2, d); for (let x = 9; x < 23; x += 2) p.P(x, 9, c); p.oval(16, 4, 2.2, 2.2, sh(c, 0.45)); } },
    { n: 'Top Hat', d: c => { p.R(8, 8, 16, 2, c); p.R(10.5, -1, 11, 9, c); p.R(10.5, 5, 11, 2, '#e8505b'); p.R(11, 0, 1, 5, sh(c, 0.25)); } },
    { n: 'Big Bow', d: c => { const d = sh(c, -0.25); p.poly([[18.5, 6.5], [23, 3], [24, 9]], c); p.poly([[18.5, 6.5], [14, 3], [13, 9]], c); p.oval(18.5, 6.5, 1.5, 1.5, d); } },
    { n: 'Headphones', d: c => { p.tube([[8.5, 14], [9, 8], [12, 5], [20, 5], [23, 8], [23.5, 14]], 0.9, 0.9, c); bothO(8.5, 14.5, 1.9, 2.5, sh(c, -0.2)); bothR(7, 14, 1, 1, sh(c, 0.4)); } },
    { n: 'Antennae', d: c => { bothT([[13.5, 8], [12, 4], [10.5, 1]], 0.6, 0.6, c); bothO(10.5, 1, 1.5, 1.5, sh(c, 0.3)); } },
    { n: 'Party Hat', d: c => { p.poly([[11.5, 9], [20.5, 9], [16, -1]], c); p.line(13, 6, 18, 3, '#ffffff'); p.line(12, 8, 20, 6, '#ffffff'); p.oval(16, -1, 1.6, 1.6, '#ffd166'); } },
    { n: 'Flower Clip', d: c => { if (DIR === 1) return; for (const [dx, dy] of [[0, -1.5], [1.5, 0], [0, 1.5], [-1.5, 0]]) p.oval(20.5 + dx, 9.5 + dy, 1.2, 1.2, c); p.P(20, 9, '#ffd166'); } },
    { n: 'Star Clip', d: c => { if (DIR === 1) return; p.poly([[20.5, 6.5], [21.5, 8.7], [23.8, 9], [22, 10.4], [22.6, 12.7], [20.5, 11.4], [18.4, 12.7], [19, 10.4], [17.2, 9], [19.5, 8.7]], c); } },
  ];

  // ---------------------------------------------------------------- halos
  const HALOS = [
    { n: 'None' },
    { n: 'Halo', d: (c, y) => { p.ring(16, y, 6.2, 1.9, 1.1, c); p.R(12, y - 2, 3, 1, sh(c, 0.5)); } },
    { n: 'Double Halo', d: (c, y) => { p.ring(16, y, 6.2, 1.9, 1.1, c); p.ring(16, y - 3, 4.2, 1.3, 1, sh(c, 0.3)); } },
    { n: 'Sun Halo', d: (c, y) => { p.ring(16, y, 6, 1.8, 1.1, c); for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; p.P(Math.round(16 + Math.cos(a) * 8.5), Math.round(y + Math.sin(a) * 3.2), c); } } },
    { n: 'Broken Halo', d: (c, y) => { p.ring(16, y, 6.2, 1.9, 1.1, c); p.ctx.clearRect(17 + p.ox, y - 3 + p.oy + p.by, 2, 6); p.P(19, y - 3, c); } },
    { n: 'Heart Halo', d: (c, y) => { for (const x of [9, 15, 21]) { p.R(x, y - 1, 1, 1, c); p.R(x + 2, y - 1, 1, 1, c); p.R(x - 1, y, 5, 1, c); p.R(x, y + 1, 3, 1, c); p.P(x + 1, y + 2, c); } } },
    { n: 'Star Ring', d: (c, y) => { for (let i = 0; i < 5; i++) { const x = 9 + i * 3.5, yy = y + (i % 2 ? -1 : 0); p.P(x, yy, c); p.P(x - 1, yy, sh(c, -0.2)); p.P(x + 1, yy, sh(c, -0.2)); p.P(x, yy - 1, sh(c, -0.2)); p.P(x, yy + 1, sh(c, -0.2)); } } },
  ];

  // ---------------------------------------------------------------- face accessories
  const FACES = [
    { n: 'None' },
    { n: 'Glasses', d: (c, s) => { for (const x of [11 + s, 17 + s]) { p.R(x, 13, 4, 1, c); p.R(x, 17, 4, 1, c); p.R(x, 14, 1, 3, c); p.R(x + 3, 14, 1, 3, c); } p.R(15 + s, 14, 2, 1, c); } },
    { n: 'Sunglasses', d: (c, s) => { p.R(11 + s, 14, 4, 3, c); p.R(17 + s, 14, 4, 3, c); p.R(15 + s, 14, 2, 1, c); p.P(12 + s, 14, '#ffffff'); p.P(18 + s, 14, '#ffffff'); } },
    { n: 'Heart Shades', d: (c, s) => { for (const x of [11 + s, 17 + s]) { p.P(x, 14, c); p.P(x + 2, 14, c); p.R(x, 15, 4, 1, c); p.R(x + 1, 16, 2, 1, c); p.P(x + 3, 14, c); } p.R(15 + s, 14, 2, 1, c); } },
    { n: 'Monocle', d: (c, s) => { p.R(17 + s, 13, 4, 1, c); p.R(17 + s, 17, 4, 1, c); p.R(17 + s, 14, 1, 3, c); p.R(20 + s, 14, 1, 3, c); p.line(20 + s, 18, 21 + s, 22, c); } },
    { n: 'Eye Patch', d: (c, s) => { p.R(17 + s, 13, 4, 4, c); p.line(10, 11, 17 + s, 13, c); } },
    { n: 'Face Mask', d: (c, s) => { p.R(11 + s, 17, 10, 3, c); p.R(12 + s, 20, 8, 1, c); p.R(11 + s, 18, 10, 1, sh(c, -0.12)); } },
    { n: 'Freckles', d: (c, s) => { for (const [x, y] of [[11, 16], [12, 17], [10, 17], [20, 16], [19, 17], [21, 17]]) p.P(x + s, y, c); } },
    { n: 'Whiskers', d: (c, s) => { p.line(7 + s, 16, 11 + s, 17, c); p.line(7 + s, 19, 11 + s, 18, c); p.line(25 + s, 16, 21 + s, 17, c); p.line(25 + s, 19, 21 + s, 18, c); } },
    { n: 'Star Sticker', d: (c, s) => { p.P(20 + s, 17, c); p.P(19 + s, 18, c); p.P(20 + s, 18, c); p.P(21 + s, 18, c); p.P(20 + s, 19, c); } },
  ];

  // ---------------------------------------------------------------- build one sprite
  function build(cfg, dir, fr) {
    const [cv, ctx] = U.canvas(W, H);
    p = U.pen(ctx, 4, 4); C = cfg; DIR = dir; FR = fr;
    const bob = fr === 1 || fr === 3 ? 1 : 0;
    const T = TOPS[C.top] || TOPS[0];
    const E = EARS[C.ears] || EARS[0];
    hideEars = !!E.hide;
    const wf = [0, -1, 0, 1][fr], w = wig();
    const tent = TENTS[C.tent] || TENTS[0];
    const nk = NECKS[C.neck] || NECKS[0];
    const tail = TAILS[C.tail] || TAILS[0];
    const wing = WINGS[C.wings] || WINGS[0];
    const ears = () => E.d && E.d(C.earsColor, dir === 1);
    const horns = () => { const h = HORNS[C.horns]; if (h && h.d) h.d(C.hornsColor, sh(C.hornsColor, -0.3)); };
    const hat = () => { const h = HEADS[C.head]; if (h && h.d) h.d(C.headColor); };
    const halo = () => { const h = HALOS[C.halo]; if (h && h.d) h.d(C.haloColor, 2 + (fr === 1 || fr === 2 ? -1 : 0)); };
    const tentAt = at => { if (tent.d && tent.at === at) tent.d(C.tentColor, w); };
    if (dir !== 1) {
      p.by = bob;
      if (wing.d) wing.d(C.wingsColor, wf);
      tentAt('back');
      if (nk.behind) nk.behind(C.neckColor);
      if (tail.d) tail.d(C.tailColor, w);
      hairBehind();
      if (T.hood) T.hood(C.topColor, false);
      p.by = 0; legs();
      p.by = bob; T.d(C.topColor, false);
      if (nk.f) nk.f(C.neckColor);
      p.by = 0; tentAt('legs');
      p.by = bob;
      head(); face();
      const fa = FACES[C.face]; if (fa && fa.d) fa.d(C.faceColor, sx());
      hairFront(); ears(); horns(); hat(); halo(); tentAt('head');
    } else {
      p.by = 0; legs(); tentAt('legs');
      p.by = bob; T.d(C.topColor, true);
      if (nk.f) nk.f(C.neckColor);
      head(); hairBackView(); ears(); horns(); hat();
      if (tail.d) tail.d(C.tailColor, w);
      tentAt('back'); tentAt('head');
      if (wing.d) wing.d(C.wingsColor, wf);
      halo();
    }
    U.outline(cv);
    return cv;
  }

  const cache = new Map();
  function key(cfg) {
    let k = '';
    for (const f of KEYS) k += cfg[f] + '|';
    return k;
  }
  function sprite(cfg, dir, fr) {
    const k = key(cfg) + dir + fr;
    let s = cache.get(k);
    if (!s) {
      if (cache.size > 900) cache.clear();
      s = build(cfg, dir, fr);
      cache.set(k, s);
    }
    return s;
  }
  // draw a sprite with feet at (x, y). dir: 'down','up','left','right'
  function draw(ctx, cfg, x, y, dir, fr, scale = 1) {
    const d = dir === 'up' ? 1 : dir === 'down' ? 0 : 2;
    const s = sprite(cfg, d, fr);
    const dx = Math.round(x - 20 * scale), dy = Math.round(y - 41 * scale);
    if (dir === 'left') {
      ctx.save(); ctx.translate(dx + W * scale, dy); ctx.scale(-1, 1);
      ctx.drawImage(s, 0, 0, W * scale, H * scale); ctx.restore();
    } else ctx.drawImage(s, dx, dy, W * scale, H * scale);
  }

  const DEFAULT = {
    name: 'Player', body: 0, skin: '#f6cba5', blush: 1, eyes: 1, eyeColor: '#4a78c2', mouth: 0,
    hair: 24, hairColor: '#7a4a2b', top: 6, topColor: '#ff8fb1', bottom: 7, bottomColor: '#3a6ea5',
    shoes: 4, shoesColor: '#8b5a2b', neck: 0, neckColor: '#e8505b', ears: 1, earsColor: '#7a4a2b',
    horns: 0, hornsColor: '#fff1b0', wings: 0, wingsColor: '#ffffff', tail: 1, tailColor: '#7a4a2b',
    tent: 0, tentColor: '#b388eb', head: 0, headColor: '#ffd166', halo: 0, haloColor: '#ffd166',
    face: 0, faceColor: '#1f1f2e',
  };
  const KEYS = Object.keys(DEFAULT).filter(k => k !== 'name');

  // Creator categories: list = options, color = which colour key, pal = swatches
  const CATS = [
    { key: 'body', label: 'Body', icon: '🧍', list: BODIES, color: 'skin', pal: SKINS, colorLabel: 'Skin' },
    { key: 'eyes', label: 'Eyes', icon: '👀', list: EYES, color: 'eyeColor', pal: PALETTE },
    { key: 'mouth', label: 'Mouth', icon: '👄', list: MOUTHS },
    { key: 'hair', label: 'Hair', icon: '💇', list: HAIRS, color: 'hairColor', pal: HAIR_PAL },
    { key: 'top', label: 'Top', icon: '👕', list: TOPS, color: 'topColor', pal: PALETTE },
    { key: 'bottom', label: 'Bottom', icon: '👖', list: BOTTOMS, color: 'bottomColor', pal: PALETTE },
    { key: 'shoes', label: 'Shoes', icon: '👟', list: SHOES, color: 'shoesColor', pal: PALETTE },
    { key: 'neck', label: 'Neck & Back', icon: '🧣', list: NECKS, color: 'neckColor', pal: PALETTE },
    { key: 'ears', label: 'Ears', icon: '🐱', list: EARS, color: 'earsColor', pal: HAIR_PAL.concat(SKINS.slice(0, 4)) },
    { key: 'horns', label: 'Horns', icon: '🦄', list: HORNS, color: 'hornsColor', pal: PALETTE },
    { key: 'wings', label: 'Wings', icon: '🪽', list: WINGS, color: 'wingsColor', pal: PALETTE },
    { key: 'tail', label: 'Tail', icon: '🦊', list: TAILS, color: 'tailColor', pal: HAIR_PAL.concat(PALETTE.slice(14)) },
    { key: 'tent', label: 'Tentacles', icon: '🐙', list: TENTS, color: 'tentColor', pal: PALETTE },
    { key: 'head', label: 'Hats', icon: '👑', list: HEADS, color: 'headColor', pal: PALETTE },
    { key: 'halo', label: 'Halo', icon: '😇', list: HALOS, color: 'haloColor', pal: PALETTE },
    { key: 'face', label: 'Face', icon: '🕶️', list: FACES, color: 'faceColor', pal: PALETTE },
  ];

  function random(seedFn) {
    const r = seedFn || Math.random;
    const pick = a => a[Math.floor(r() * a.length)];
    const idx = (list, chance = 1) => r() < chance ? 1 + Math.floor(r() * (list.length - 1)) : 0;
    const body = r() < 0.5 ? 0 : 1;
    const skin = r() < 0.85 ? pick(SKINS.slice(0, 7)) : pick(SKINS.slice(7));
    const hairColor = pick(HAIR_PAL);
    const cfg = {
      name: 'Player', body, skin, blush: r() < 0.6 ? 1 : 0, eyes: Math.floor(r() * EYES.length), eyeColor: pick(PALETTE.slice(5)),
      mouth: Math.floor(r() * MOUTHS.length), hair: 1 + Math.floor(r() * (HAIRS.length - 1)), hairColor,
      top: Math.floor(r() * TOPS.length), topColor: pick(PALETTE), bottom: Math.floor(r() * (BOTTOMS.length - 1)), bottomColor: pick(PALETTE),
      shoes: Math.floor(r() * SHOES.length), shoesColor: pick(PALETTE),
      neck: idx(NECKS, 0.25), neckColor: pick(PALETTE),
      ears: idx(EARS, 0.35), earsColor: r() < 0.6 ? hairColor : pick(HAIR_PAL),
      horns: idx(HORNS, 0.15), hornsColor: pick(PALETTE),
      wings: idx(WINGS, 0.15), wingsColor: pick(PALETTE),
      tail: idx(TAILS, 0.3), tailColor: hairColor,
      tent: idx(TENTS, 0.06), tentColor: pick(PALETTE),
      head: idx(HEADS, 0.25), headColor: pick(PALETTE),
      halo: idx(HALOS, 0.08), haloColor: '#ffd166',
      face: idx(FACES, 0.2), faceColor: pick(PALETTE.slice(0, 6)),
    };
    return cfg;
  }
  function sanitize(cfg) {
    const out = Object.assign({}, DEFAULT, cfg || {});
    for (const c of CATS) if (!(Number.isInteger(out[c.key]) && out[c.key] >= 0 && out[c.key] < c.list.length)) out[c.key] = DEFAULT[c.key];
    for (const k of Object.keys(DEFAULT)) if ((k.endsWith('Color') || k === 'skin') && !/^#[0-9a-fA-F]{6}$/.test(String(out[k]))) out[k] = DEFAULT[k];
    out.blush = out.blush ? 1 : 0;
    for (const k of Object.keys(out)) if (!(k in DEFAULT)) delete out[k];
    out.name = String(out.name || 'Player').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 14) || 'Player';
    return out;
  }

  return { W, H, DEFAULT, CATS, PALETTE, SKINS, sprite, draw, random, sanitize, clear: () => cache.clear() };
})();

// Pixelia — world data: tiles, seasonal palettes, pixel sprites, buildings,
// the six locations and the house interiors.
'use strict';
const WD = (() => {
  const T = 16;
  const G = { GRASS: 0, PATH: 1, STONE: 2, WATER: 3, SAND: 4, BRIDGE: 5, FLOOR: 6, WALL: 7, CARPET: 8, DARK: 9, SOIL: 10, EDGE: 11, ROAD: 12 };
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const SEASON_INFO = {
    spring: { icon: '🌸', label: 'Spring' }, summer: { icon: '☀️', label: 'Summer' },
    autumn: { icon: '🍂', label: 'Autumn' }, winter: { icon: '❄️', label: 'Winter' },
  };
  const SP = {
    spring: { grass: '#7cc464', g2: '#68b052', g3: '#9bd87c', flowers: ['#ffc4dd', '#fff3a0', '#ffffff', '#c9a7ff'], fr: 0.16, leaf: '#6cc057', leaf2: '#4c9c45', leafL: '#9ade75', pine: ['#2f8a52', '#22663d', '#4caa66'], path: '#d4ae7c', path2: '#bf9566', stone: '#b5b0a6', water: '#4aa3df', foam: '#bfe6ff', sand: '#ecd8a0', sand2: '#dcc287' },
    summer: { grass: '#5aab45', g2: '#4a973a', g3: '#79c35c', flowers: ['#ffde59', '#ff7a7a', '#ffffff', '#ff9d4d'], fr: 0.1, leaf: '#3f9a3c', leaf2: '#2d7832', leafL: '#63b94f', pine: ['#2a7a48', '#1d5a36', '#3f9a5c'], path: '#d8b27a', path2: '#c39a62', stone: '#b8b2a6', water: '#3d9bdc', foam: '#b6e3ff', sand: '#f0da9a', sand2: '#e0c47f' },
    autumn: { grass: '#aaa14e', g2: '#968c41', g3: '#c2b763', flowers: ['#e8823a', '#d14b3a', '#f2c14e'], fr: 0.05, leaf: '#de7a2c', leaf2: '#b9502a', leafL: '#f0a83c', pine: ['#2f6e48', '#22543a', '#3f8455'], path: '#c9a06e', path2: '#b28758', stone: '#aca79e', water: '#3f8fc8', foam: '#b0d8f0', sand: '#e2cc92', sand2: '#cfb57a' },
    winter: { grass: '#eef4f9', g2: '#d6e2ee', g3: '#ffffff', flowers: ['#ffffff'], fr: 0, leaf: '#e9f0f6', leaf2: '#cbd8e6', leafL: '#ffffff', pine: ['#2f6e5a', '#21523f', '#3f8470'], path: '#d9d3cd', path2: '#c3bcb4', stone: '#c5c4c9', water: '#bfe3f2', foam: '#ffffff', sand: '#e8dfca', sand2: '#d8cdb4' },
  };

  // ======================================================================= ground tiles
  function renderGround(m, season) {
    const S = SP[season] || SP.spring;
    const [cv, ctx] = U.canvas(m.w * T, m.h * T);
    const at = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h) ? -1 : m.g[y * m.w + x];
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const t = at(tx, ty), X = tx * T, Y = ty * T;
      const f = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
      const hs = i => U.hash(tx * 7 + i, ty * 13 + i * 3, 5);
      const hx = i => Math.floor(hs(i) * 15), hy = i => Math.floor(hs(i + 50) * 15);
      const edgeGrass = (col, solidCol) => {
        const n = [at(tx, ty - 1), at(tx, ty + 1), at(tx - 1, ty), at(tx + 1, ty)];
        const isG = v => v === G.GRASS;
        for (let i = 0; i < 16; i++) {
          const k = U.hash(tx * 16 + i, ty, 9) < 0.5 ? 2 : 1;
          if (isG(n[0])) f(i, 0, 1, k, col);
          if (isG(n[1])) f(i, 16 - k, 1, k, col);
          if (isG(n[2])) f(0, i, k, 1, col);
          if (isG(n[3])) f(16 - k, i, k, 1, col);
        }
        if (solidCol) { /* reserved */ }
      };
      switch (t) {
        case G.GRASS: {
          f(0, 0, 16, 16, S.grass);
          for (let i = 0; i < 7; i++) f(hx(i), hy(i), 1, 1, i % 2 ? S.g2 : S.g3);
          if (hs(40) < 0.5) { const x = 1 + Math.floor(hs(41) * 12), y = 2 + Math.floor(hs(42) * 11); f(x, y, 1, 2, S.g2); f(x + 2, y, 1, 2, S.g2); f(x + 1, y + 1, 1, 1, S.g2); }
          if (S.fr && hs(43) < S.fr) {
            for (let k = 0; k < 3; k++) {
              const x = 2 + Math.floor(hs(44 + k) * 11), y = 2 + Math.floor(hs(47 + k) * 11), c = S.flowers[Math.floor(hs(52 + k) * S.flowers.length)];
              f(x, y - 1, 1, 1, c); f(x - 1, y, 3, 1, c); f(x, y + 1, 1, 1, c); f(x, y, 1, 1, '#ffe066');
            }
          }
          if (season === 'autumn' && hs(60) < 0.4) for (let k = 0; k < 4; k++) f(hx(61 + k), hy(61 + k), 2, 1, ['#de7a2c', '#c9452f', '#f0a83c'][k % 3]);
          if (season === 'winter' && hs(70) < 0.12) { const x = hx(71), y = hy(71); f(x, y, 1, 2, '#9fb59a'); f(x + 2, y + 1, 1, 1, '#9fb59a'); }
          break;
        }
        case G.PATH: {
          f(0, 0, 16, 16, S.path);
          for (let i = 0; i < 5; i++) f(hx(i), hy(i), i % 3 ? 1 : 2, 1, S.path2);
          for (let i = 5; i < 7; i++) f(hx(i), hy(i), 1, 1, U.shade(S.path, 0.25));
          edgeGrass(S.grass);
          break;
        }
        case G.STONE: {
          f(0, 0, 16, 16, U.shade(S.stone, -0.18));
          for (let cy = 0; cy < 2; cy++) for (let cx = 0; cx < 2; cx++) {
            const off = (ty % 2) * 4, x = cx * 8 + (cy ? off : 0), y = cy * 8;
            const c = U.shade(S.stone, (U.hash(tx * 2 + cx, ty * 2 + cy, 3) - 0.5) * 0.14);
            for (const xx of [x, x - 16]) { if (xx > 15 || xx + 7 < 0) continue; const x0 = Math.max(0, xx), x1 = Math.min(16, xx + 7); f(x0, y, x1 - x0, 7, c); if (xx >= 0) f(xx, y, 1, 1, U.shade(c, 0.25)); }
            if (season === 'winter' && U.hash(tx + cx, ty + cy, 8) < 0.35) f(x + 1, y + 1, 4, 2, '#f4f8fc');
          }
          break;
        }
        case G.ROAD: {
          f(0, 0, 16, 16, season === 'winter' ? '#5f6068' : '#4d4d58');
          for (let i = 0; i < 4; i++) f(hx(i), hy(i), 1, 1, '#5a5a66');
          const up = at(tx, ty - 1), dn = at(tx, ty + 1), lf = at(tx - 1, ty), rt = at(tx + 1, ty);
          if (up !== G.ROAD) f(0, 0, 16, 1, '#8d8d96');
          if (dn !== G.ROAD) f(0, 15, 16, 1, '#8d8d96');
          if (lf !== G.ROAD) f(0, 0, 1, 16, '#8d8d96');
          if (rt !== G.ROAD) f(15, 0, 1, 16, '#8d8d96');
          if (m.lane && m.lane[ty * m.w + tx] === 1 && tx % 2 === 0) f(2, 7, 12, 2, '#f2c94c');
          if (m.lane && m.lane[ty * m.w + tx] === 2 && ty % 2 === 0) f(7, 2, 2, 12, '#f2c94c');
          if (season === 'winter') { f(hx(9), 0, 3, 2, '#e8eef4'); f(0, hy(9), 2, 3, '#e8eef4'); }
          break;
        }
        case G.SAND: {
          f(0, 0, 16, 16, S.sand);
          for (let i = 0; i < 6; i++) f(hx(i), hy(i), 1, 1, S.sand2);
          if (hs(30) < 0.3) { const y = hy(31); f(hx(32) % 10, y, 4, 1, S.sand2); }
          if (season === 'winter' && hs(33) < 0.25) f(hx(34), hy(34), 3, 2, '#f8fbff');
          if (m.sandEdge) edgeGrass(S.grass);
          break;
        }
        case G.WATER: case G.BRIDGE: {
          const ice = season === 'winter';
          f(0, 0, 16, 16, S.water);
          if (ice) { if (hs(1) < 0.4) { p_line(f, hx(2), hy(2), 4, '#ffffff'); } if (hs(3) < 0.3) f(hx(4), hy(4), 2, 1, '#e6f6ff'); }
          else { if (hs(1) < 0.5) f(hx(2) % 12, hy(2), 4, 1, U.shade(S.water, 0.15)); }
          const land = v => v !== G.WATER && v !== G.BRIDGE && v !== -1;
          const fo = ice ? '#ffffff' : S.foam;
          if (land(at(tx, ty - 1))) { f(0, 0, 16, 2, fo); for (let i = 0; i < 16; i += 3) f(i, 2, 1, 1, fo); }
          if (land(at(tx, ty + 1))) f(0, 15, 16, 1, fo);
          if (land(at(tx - 1, ty))) f(0, 0, 1, 16, fo);
          if (land(at(tx + 1, ty))) f(15, 0, 1, 16, fo);
          if (t === G.BRIDGE) {
            const walk = v => v !== G.WATER && v !== -1;
            const L = at(tx - 1, ty), R = at(tx + 1, ty), Uu = at(tx, ty - 1), D = at(tx, ty + 1);
            const vert = !((walk(L) && walk(R)) || !(walk(Uu) && walk(D)));
            const pl = '#a8784c', pd = '#7d5534', rail = '#6b4a2b';
            if (vert) {
              for (let y = 0; y < 16; y += 4) { f(1, y, 14, 3, pl); f(1, y + 3, 14, 1, pd); }
              if (at(tx - 1, ty) !== G.BRIDGE) f(0, 0, 2, 16, rail);
              if (at(tx + 1, ty) !== G.BRIDGE) f(14, 0, 2, 16, rail);
            } else {
              for (let x = 0; x < 16; x += 4) { f(x, 1, 3, 14, pl); f(x + 3, 1, 1, 14, pd); }
              if (at(tx, ty - 1) !== G.BRIDGE) f(0, 0, 16, 2, rail);
              if (at(tx, ty + 1) !== G.BRIDGE) f(0, 14, 16, 2, rail);
            }
            if (ice) f(hx(5), hy(5) % 4, 3, 1, '#ffffff');
          }
          break;
        }
        case G.FLOOR: {
          const base = m.floor || '#c79a6a', d = U.shade(base, -0.18);
          f(0, 0, 16, 16, base);
          for (let y = 0; y < 16; y += 4) { f(0, y + 3, 16, 1, d); f(((tx * 5 + y) % 4) * 4 + 1, y, 1, 3, d); }
          f(hx(1), hy(1), 2, 1, U.shade(base, 0.12));
          break;
        }
        case G.WALL: {
          const c = m.wall || '#e9d8c4', d = U.shade(c, -0.1);
          f(0, 0, 16, 16, c);
          if (m.wallPattern === 'stripes') { f(2, 0, 3, 16, d); f(10, 0, 3, 16, d); }
          else if (m.wallPattern === 'dots') { f(3, 4, 1, 1, d); f(11, 4, 1, 1, d); f(7, 11, 1, 1, d); f(15, 11, 1, 1, d); }
          else if (m.wallPattern === 'neon') { f(0, 6, 16, 1, '#ff4fd8'); f(0, 9, 16, 1, '#4cc9f0'); }
          else { f(0, 8, 16, 1, d); }
          if (ty === 0) f(0, 0, 16, 3, U.shade(c, -0.35));
          if (at(tx, ty + 1) !== G.WALL) { f(0, 12, 16, 4, U.shade(c, -0.45)); f(0, 12, 16, 1, U.shade(c, -0.25)); }
          break;
        }
        case G.EDGE: f(0, 0, 16, 16, '#3b2f3a'); f(0, 0, 16, 2, '#54444f'); break;
        case G.CARPET: {
          const c = m.carpet || '#b85a6a';
          f(0, 0, 16, 16, c);
          const n = [at(tx, ty - 1), at(tx, ty + 1), at(tx - 1, ty), at(tx + 1, ty)], bd = U.shade(c, 0.3);
          if (n[0] !== G.CARPET) f(0, 1, 16, 1, bd);
          if (n[1] !== G.CARPET) f(0, 14, 16, 1, bd);
          if (n[2] !== G.CARPET) f(1, 0, 1, 16, bd);
          if (n[3] !== G.CARPET) f(14, 0, 1, 16, bd);
          if ((tx + ty) % 2) f(7, 7, 2, 2, U.shade(c, -0.2));
          break;
        }
        case G.DARK: {
          f(0, 0, 16, 16, '#262038'); f(0, 0, 16, 1, '#342c4e'); f(0, 0, 1, 16, '#342c4e');
          if (hs(1) < 0.15) f(hx(2), hy(2), 1, 1, ['#ff4fd8', '#4cc9f0', '#ffd166'][Math.floor(hs(3) * 3)]);
          break;
        }
        case G.SOIL: f(0, 0, 16, 16, '#8a5a3a'); f(0, 4, 16, 2, '#74482d'); f(0, 12, 16, 2, '#74482d'); break;
        default: f(0, 0, 16, 16, '#000');
      }
    }
    return cv;
  }
  function p_line(f, x, y, len, c) { for (let i = 0; i < len; i++) f(Math.min(15, x + i), Math.min(15, y + (i >> 1)), 1, 1, c); }

  // ======================================================================= sprites
  const sprCache = new Map();
  function mk(w, h, fn, ol = true) {
    const [cv, ctx] = U.canvas(w, h);
    fn(U.pen(ctx), ctx);
    if (ol) U.outline(cv);
    return cv;
  }
  const BARK = '#7a5233', BARKD = '#5a3b25', SNOW = '#ffffff';
  const SPR = {
    oak: (v, s, S) => mk(34, 42, p => {
      p.R(14, 27, 6, 14, BARK); p.R(18, 27, 2, 14, BARKD); p.R(13, 39, 8, 2, BARK);
      if (s === 'winter') {
        p.tube([[17, 32], [17, 16], [12, 8]], 1.8, 0.6, BARK); p.tube([[17, 23], [24, 14], [26, 8]], 1.5, 0.5, BARK);
        p.tube([[17, 19], [9, 14], [7, 10]], 1.1, 0.5, BARK); p.tube([[20, 17], [21, 9]], 1, 0.5, BARK);
        p.R(11, 7, 3, 1, SNOW); p.R(25, 7, 2, 1, SNOW); p.R(6, 9, 2, 1, SNOW); p.R(20, 8, 2, 1, SNOW); p.R(12, 40, 10, 1, SNOW);
        return;
      }
      let L = S.leaf, D = S.leaf2, H = S.leafL;
      if (s === 'autumn') [L, D, H] = [['#de7a2c', '#b9502a', '#f0a83c'], ['#e8b13a', '#c4802a', '#f7d36a'], ['#c9452f', '#93302a', '#e66a45']][v % 3];
      p.oval(17, 17, 14.5, 12, D); p.oval(16, 15, 13, 10.5, L); p.oval(11, 10, 6, 4.5, H);
      for (let i = 0; i < 9; i++) p.oval(5 + i * 3.2, 24 + (i % 2), 2.6, 2.2, D);
      p.oval(22, 11, 3.5, 2.5, H);
      if (s === 'spring' && v % 2 === 0) for (let i = 0; i < 16; i++) { const x = 5 + Math.floor(U.hash(i, v, 1) * 24), y = 6 + Math.floor(U.hash(i, v, 2) * 17); p.P(x, y, '#ffc4dd'); p.P(x + 1, y, '#ffffff'); }
      if (s === 'summer' && v === 2) for (let i = 0; i < 6; i++) { const x = 6 + Math.floor(U.hash(i, 4) * 22), y = 9 + Math.floor(U.hash(i, 5) * 13); p.R(x, y, 2, 2, '#e8505b'); }
    }),
    cherry: (v, s, S) => {
      if (s !== 'spring') return SPR.oak(v + 1, s, S);
      return mk(34, 42, p => {
        p.R(14, 27, 6, 14, '#6b3f3a'); p.R(18, 27, 2, 14, '#4e2c2a');
        p.oval(17, 17, 14.5, 12, '#f48fb9'); p.oval(16, 15, 13, 10.5, '#ffb7d5'); p.oval(11, 10, 6, 4.5, '#ffd9ea');
        for (let i = 0; i < 9; i++) p.oval(5 + i * 3.2, 24 + (i % 2), 2.6, 2.2, '#f48fb9');
        for (let i = 0; i < 10; i++) p.P(6 + Math.floor(U.hash(i, 7) * 22), 7 + Math.floor(U.hash(i, 8) * 16), '#ffffff');
      });
    },
    pine: (v, s, S) => mk(26, 46, p => {
      p.R(11, 36, 4, 9, '#6e4a2f'); p.R(13, 36, 2, 9, '#553722');
      const [L, D, H] = S.pine;
      for (const [y, hw, hh] of [[2, 5, 11], [10, 8, 12], [19, 11, 16]]) {
        p.poly([[13, y], [13 + hw + 0.5, y + hh], [13 - hw - 0.5, y + hh]], D);
        p.poly([[13, y + 1], [13 + hw - 1.5, y + hh - 1], [13 - hw + 0.5, y + hh - 1]], L);
        p.line(13, y + 2, 13 - hw + 2, y + hh - 2, H);
        if (s === 'winter') { p.poly([[13, y], [13 + hw * 0.55, y + hh * 0.5], [13 - hw * 0.55, y + hh * 0.5]], SNOW); p.R(13 - hw + 1, y + hh - 1, 3, 1, SNOW); p.R(13 + hw - 3, y + hh - 1, 3, 1, SNOW); }
      }
    }),
    palm: (v, s) => mk(38, 50, p => {
      p.tube([[18, 48], [19, 38], [17, 26], [19, 15]], 2.4, 2, '#9a6a3c', k => { if (k % 4 === 0) { } });
      for (let y = 18; y < 48; y += 3) p.R(16, y, 5, 1, '#7a5230');
      const fc = s === 'autumn' ? '#6f9a3c' : '#3f9a3c', fd = '#2d7832';
      for (const pts of [[[19, 14], [8, 11], [3, 18]], [[19, 14], [30, 10], [35, 17]], [[19, 13], [11, 4], [5, 6]], [[19, 13], [27, 3], [33, 5]], [[19, 13], [19, 3], [22, 0.5]]]) {
        p.tube(pts, 2, 0.6, fc); p.tube(pts, 0.6, 0.5, fd);
      }
      p.oval(17, 16, 1.6, 1.6, '#6b4a2b'); p.oval(21, 16, 1.6, 1.6, '#6b4a2b');
      if (s === 'winter') { p.R(7, 10, 3, 1, SNOW); p.R(28, 9, 3, 1, SNOW); }
    }),
    bush: (v, s, S) => mk(20, 16, p => {
      let L = S.leaf, D = S.leaf2, H = S.leafL;
      if (s === 'autumn') [L, D, H] = ['#c9452f', '#93302a', '#e66a45'];
      if (s === 'winter') [L, D, H] = ['#5a8a5a', '#406b45', '#7aa77a'];
      p.oval(10, 10, 8.5, 5.5, D); p.oval(9.5, 9, 7.5, 4.6, L); p.oval(7, 7.5, 3, 1.8, H);
      if (s === 'winter') { p.oval(10, 6.5, 7, 2.4, SNOW); }
      if (s === 'spring' && v % 2) for (const [x, y] of [[5, 9], [10, 7], [14, 10], [8, 12]]) p.P(x, y, '#ffffff');
      if (s === 'summer' && v % 2) for (const [x, y] of [[5, 9], [10, 7], [14, 10], [8, 12]]) p.P(x, y, '#e8505b');
    }),
    rock: (v, s) => mk(20, 15, p => {
      p.oval(10, 9.5, 8, 4.8, '#8b8b98'); p.oval(9, 8.5, 6.6, 3.8, '#a6a6b3'); p.R(6, 6, 3, 1, '#c4c4cf');
      if (s === 'winter') p.oval(9, 6.5, 6, 1.8, SNOW);
    }),
    boulder: (v, s) => mk(36, 32, p => {
      p.oval(18, 19, 16.5, 12, '#7c7c8a'); p.oval(16.5, 17, 14.5, 10.5, '#9a9aa8'); p.oval(12, 12, 6, 4, '#b4b4c0');
      p.line(20, 10, 23, 18, '#6c6c7a'); p.line(23, 18, 21, 24, '#6c6c7a');
      if (s === 'winter') p.oval(16, 10, 12, 4, SNOW);
    }),
    lamp: () => mk(12, 34, p => {
      p.R(5, 9, 2, 22, '#3b3b48'); p.R(4, 29, 4, 3, '#3b3b48'); p.R(3, 31, 6, 2, '#2e2e3a');
      p.R(2, 2, 8, 1, '#3b3b48'); p.R(3, 3, 6, 6, '#3b3b48'); p.R(4, 4, 4, 4, '#ffe9a0'); p.R(4, 4, 1, 1, '#ffffff'); p.R(5, 1, 2, 1, '#3b3b48');
    }),
    bench: () => mk(28, 18, p => {
      p.R(2, 3, 24, 3, '#9a6a3c'); p.R(2, 7, 24, 3, '#b27b47'); p.R(2, 10, 24, 1, '#7a5230');
      p.R(4, 10, 2, 6, '#3b3b48'); p.R(22, 10, 2, 6, '#3b3b48'); p.R(4, 2, 2, 8, '#3b3b48'); p.R(22, 2, 2, 8, '#3b3b48');
    }),
    sign: () => mk(24, 30, p => {
      p.R(11, 6, 3, 23, '#7a5233'); p.R(13, 6, 1, 23, '#5a3b25');
      p.poly([[3, 4], [19, 4], [22, 7.5], [19, 11], [3, 11]], '#d9a35a'); p.R(5, 7, 12, 1, '#8b5a2b');
      p.poly([[21, 13], [5, 13], [2, 16.5], [5, 20], [21, 20]], '#c27a4a'); p.R(7, 16, 12, 1, '#7a4a2b');
      p.oval(12, 3, 2.5, 2.5, '#e8505b'); p.P(11, 2, '#ffffff');
    }),
    fountain: (v, s, S) => mk(52, 40, p => {
      const st = '#c9c4bb', sd = '#9d978d', w = s === 'winter' ? '#d6effa' : S.water;
      p.oval(26, 27, 24, 11, sd); p.oval(26, 26, 23, 10, st); p.oval(26, 26, 19.5, 7.5, w);
      if (s !== 'winter') { p.oval(26, 26, 17, 5.5, U.shade(w, 0.12)); }
      p.R(23, 8, 6, 19, st); p.R(27, 8, 2, 19, sd); p.oval(26, 8, 7, 2.6, sd); p.oval(26, 7.5, 6, 2, w);
      p.R(25, 1, 2, 7, s === 'winter' ? '#ffffff' : '#9fd8ff');
      if (s === 'winter') { p.R(9, 23, 6, 1, '#ffffff'); p.R(33, 28, 7, 1, '#ffffff'); }
    }),
    well: (v, s) => mk(24, 30, p => {
      p.R(3, 16, 18, 12, '#9d978d'); p.R(3, 16, 18, 2, '#c9c4bb'); for (let x = 3; x < 21; x += 4) p.R(x, 20, 1, 8, '#7d776d');
      p.R(4, 6, 2, 10, '#7a5233'); p.R(18, 6, 2, 10, '#7a5233'); p.poly([[1, 7], [12, 0], [23, 7]], s === 'winter' ? '#ffffff' : '#b5483a'); p.R(11, 7, 2, 8, '#6b4a2b');
    }),
    cactus: (v, s) => mk(18, 26, p => {
      const c = '#4f9a4a', d = '#3a7a38';
      p.R(7, 4, 5, 21, c); p.R(10, 4, 2, 21, d); p.oval(9.5, 4.5, 2.5, 2.5, c);
      p.R(2, 11, 3, 6, c); p.R(2, 16, 6, 3, c); p.R(14, 8, 3, 6, c); p.R(11, 13, 6, 3, c);
      for (const [x, y] of [[8, 8], [9, 14], [8, 20], [3, 13], [15, 10]]) p.P(x, y, '#d8f0c0');
      if (s === 'spring') { p.oval(9.5, 2.5, 1.6, 1.4, '#ff6fa3'); }
      if (s === 'winter') { p.R(7, 2, 5, 1, SNOW); p.R(2, 10, 3, 1, SNOW); p.R(14, 7, 3, 1, SNOW); }
    }),
    boat: v => mk(36, 18, p => {
      const c = ['#b5483a', '#3a6ea5', '#f2c94c'][v % 3];
      p.poly([[2, 6], [34, 6], [29, 15], [7, 15]], '#8b5a2b'); p.R(3, 6, 30, 2, c); p.R(8, 9, 20, 1, '#6b4a2b'); p.R(17, 9, 2, 6, '#6b4a2b');
    }),
    log: (v, s) => mk(28, 14, p => { p.R(3, 4, 22, 8, BARK); p.R(3, 4, 22, 2, '#9a6a3c'); p.oval(24, 8, 2.5, 4, '#d9b27a'); p.P(24, 8, '#9a6a3c'); if (s === 'winter') p.R(4, 3, 20, 1, SNOW); }),
    stump: (v, s) => mk(16, 14, p => { p.R(3, 5, 10, 8, BARK); p.oval(8, 5, 5, 2.4, '#d9b27a'); p.ring(8, 5, 3, 1.4, 1, '#b48a56'); if (s === 'winter') p.oval(8, 4.6, 4.5, 2, SNOW); }),
    mushroom: v => mk(10, 10, p => { const c = v % 2 ? '#e8505b' : '#c98a3e'; p.R(4, 5, 2, 4, '#f4efe3'); p.oval(5, 4.5, 4, 2.8, c, (x, y) => y <= 5); p.P(3, 3, '#ffffff'); p.P(6, 2, '#ffffff'); }),
    fence: (v, s) => mk(18, 16, p => { p.R(2, 3, 2, 12, '#9a6a3c'); p.R(14, 3, 2, 12, '#9a6a3c'); p.R(0, 5, 18, 2, '#b27b47'); p.R(0, 10, 18, 2, '#b27b47'); if (s === 'winter') { p.R(2, 2, 2, 1, SNOW); p.R(14, 2, 2, 1, SNOW); p.R(0, 4, 18, 1, SNOW); } }),
    barrel: () => mk(14, 17, p => { p.R(2, 2, 10, 14, '#9a6a3c'); p.R(2, 4, 10, 1, '#5a5a66'); p.R(2, 12, 10, 1, '#5a5a66'); p.R(9, 2, 3, 14, '#7a5230'); p.oval(7, 2.5, 5, 1.5, '#b27b47'); }),
    crate: () => mk(16, 16, p => { p.R(2, 2, 12, 13, '#c08a50'); p.R(2, 2, 12, 2, '#d9a35a'); p.line(3, 4, 12, 13, '#8b5a2b'); p.R(2, 8, 12, 1, '#8b5a2b'); }),
    stall: v => mk(36, 34, p => {
      const c = ['#e8505b', '#3a6ea5', '#7bd389', '#ff7a3d', '#b388eb'][v % 5];
      p.R(4, 10, 2, 22, '#7a5233'); p.R(30, 10, 2, 22, '#7a5233');
      for (let x = 2; x < 34; x += 4) p.poly([[x, 2], [x + 4, 2], [x + 4, 11], [x + 2, 13], [x, 11]], (x / 4) % 2 ? c : '#fff6ea');
      p.R(3, 20, 30, 10, '#b27b47'); p.R(3, 20, 30, 2, '#d9a35a');
      for (let i = 0; i < 5; i++) p.oval(7 + i * 5.5, 18.5, 2, 1.8, ['#e8505b', '#ffd166', '#7bd389', '#ff7a3d', '#b388eb'][(i + v) % 5]);
    }),
    seasonal: (v, s) => mk(18, 26, p => {
      if (s === 'winter') { p.oval(9, 19, 6.5, 5.5, '#f4f8fc'); p.oval(9, 10.5, 4.6, 4.2, '#ffffff'); p.R(5, 3, 8, 2, '#2b2b33'); p.R(6, 0, 6, 3, '#2b2b33'); p.P(7, 10, '#2b2b33'); p.P(10, 10, '#2b2b33'); p.R(9, 11, 3, 1, '#ff7a3d'); p.R(5, 14, 8, 1, '#e8505b'); p.P(9, 18, '#2b2b33'); p.P(9, 21, '#2b2b33'); }
      else if (s === 'autumn') { p.oval(9, 20, 7, 5, '#e8822a'); p.line(6, 16, 6, 24, '#c4641a'); p.line(12, 16, 12, 24, '#c4641a'); p.R(8, 13, 2, 3, '#5a7a2a'); if (v % 2) { p.oval(14, 23, 3.4, 2.6, '#f2a03a'); } }
      else if (s === 'summer') { p.R(8, 9, 2, 16, '#4f9a4a'); p.R(5, 16, 3, 2, '#4f9a4a'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.oval(9 + Math.cos(a) * 4, 7 + Math.sin(a) * 4, 1.8, 1.8, '#ffd23f'); } p.oval(9, 7, 2.6, 2.6, '#7a4a2b'); }
      else { for (const [x, c] of [[4, '#ff6fa3'], [9, '#ffd166'], [14, '#e8505b']]) { p.R(x, 14, 1, 10, '#4f9a4a'); p.oval(x + 0.5, 12, 2, 2.4, c); p.P(x, 10, c); p.P(x - 1, 18, '#6cc057'); } }
    }),
    campfire: (v, s) => mk(22, 18, p => { for (const [x, y] of [[3, 12], [8, 14], [14, 14], [18, 12], [11, 15]]) p.oval(x, y, 2.6, 1.8, '#8b8b98'); p.line(5, 13, 17, 10, BARK); p.line(5, 10, 17, 13, BARKD); }),
    // ------------------------------------------------ interior furniture
    easel: () => mk(30, 40, p => {
      p.tube([[15, 4], [6, 38]], 1, 1, '#8b5a2b'); p.tube([[15, 4], [24, 38]], 1, 1, '#8b5a2b'); p.tube([[15, 8], [15, 38]], 0.8, 0.8, '#6b4a2b');
      p.R(4, 6, 22, 20, '#fffdf6'); p.R(3, 26, 24, 2, '#6b4a2b');
    }),
    arcade: v => mk(22, 40, p => {
      const c = ['#e8505b', '#3a6ea5', '#7bd389', '#b388eb', '#ff7a3d'][v % 5], d = U.shade(c, -0.35);
      p.R(2, 2, 18, 36, c); p.R(16, 2, 4, 36, d); p.R(2, 2, 18, 5, U.shade(c, 0.25)); p.R(4, 3, 14, 3, '#1f1f2e');
      p.R(4, 9, 14, 11, '#101018'); p.R(3, 20, 16, 5, d); p.oval(7, 22, 1.4, 1.4, '#1f1f2e'); p.R(7, 19, 1, 3, '#1f1f2e');
      p.P(12, 22, '#ffd166'); p.P(15, 22, '#4cc9f0'); p.R(5, 28, 12, 1, d);
    }),
    claw: () => mk(30, 44, p => {
      p.R(2, 24, 26, 18, '#e8505b'); p.R(2, 24, 26, 3, '#ff8fb1'); p.R(3, 4, 24, 20, '#cde9f6'); p.R(2, 2, 26, 3, '#e8505b');
      for (const [x, c] of [[7, '#ffd166'], [13, '#b388eb'], [19, '#7bd389'], [10, '#ff8fb1'], [22, '#4cc9f0']]) p.oval(x, 20 - (x % 3), 2.8, 2.4, c);
      p.R(14, 5, 1, 6, '#5a5a66'); p.R(12, 11, 5, 2, '#5a5a66'); p.R(8, 30, 6, 4, '#1f1f2e');
    }),
    bed: v => mk(34, 40, p => {
      const c = ['#ff8fb1', '#4cc9f0', '#7bd389', '#b388eb'][v % 4];
      p.R(2, 2, 30, 8, '#8b5a2b'); p.R(2, 8, 30, 28, '#f4efe3'); p.R(5, 10, 24, 7, '#ffffff'); p.R(2, 18, 30, 18, c); p.R(2, 18, 30, 2, U.shade(c, 0.3)); p.R(2, 34, 30, 3, '#8b5a2b');
    }),
    table: () => mk(34, 24, p => { p.R(2, 4, 30, 12, '#b27b47'); p.R(2, 4, 30, 2, '#d9a35a'); p.R(4, 16, 3, 7, '#7a5230'); p.R(27, 16, 3, 7, '#7a5230'); p.R(9, 1, 5, 4, '#ffffff'); p.R(20, 2, 4, 3, '#e8505b'); }),
    plant: () => mk(18, 26, p => { p.R(5, 16, 8, 9, '#c4641a'); p.R(5, 16, 8, 2, '#e8822a'); for (const pts of [[[9, 17], [4, 6]], [[9, 17], [14, 5]], [[9, 17], [9, 2]], [[9, 17], [2, 12]], [[9, 17], [16, 11]]]) p.tube(pts, 1.6, 0.6, '#4f9a4a'); }),
    shelf: () => mk(34, 40, p => {
      p.R(2, 2, 30, 36, '#8b5a2b'); p.R(4, 4, 26, 32, '#5a3b25');
      for (let r = 0; r < 3; r++) { p.R(4, 13 + r * 11, 26, 2, '#8b5a2b'); for (let i = 0; i < 8; i++) p.R(5 + i * 3, 5 + r * 11, 2, 8, ['#e8505b', '#3a6ea5', '#7bd389', '#ffd166', '#b388eb', '#ff7a3d'][(i + r * 3) % 6]); }
    }),
    paints: () => mk(34, 30, p => {
      p.R(2, 10, 30, 18, '#b27b47'); p.R(2, 10, 30, 2, '#d9a35a');
      ['#e8505b', '#ffd166', '#4cc9f0', '#7bd389', '#b388eb'].forEach((c, i) => { p.R(4 + i * 6, 3, 5, 7, '#e9e9ee'); p.R(4 + i * 6, 3, 5, 3, c); });
      p.tube([[6, 14], [12, 24]], 0.6, 0.6, '#7a5233'); p.R(12, 24, 2, 2, '#e8505b');
    }),
    sofa: v => mk(36, 24, p => { const c = ['#6c5ce7', '#e8505b', '#3fa66b'][v % 3]; p.R(2, 2, 32, 10, U.shade(c, -0.2)); p.R(2, 10, 32, 10, c); p.R(2, 8, 5, 13, U.shade(c, -0.3)); p.R(29, 8, 5, 13, U.shade(c, -0.3)); p.R(4, 20, 2, 3, '#3b3b48'); p.R(30, 20, 2, 3, '#3b3b48'); }),
    notice: () => mk(20, 26, p => { p.R(3, 2, 14, 14, '#b27b47'); p.R(5, 4, 10, 10, '#fff8e6'); p.R(6, 6, 8, 1, '#8a8aa0'); p.R(6, 8, 6, 1, '#8a8aa0'); p.R(6, 10, 7, 1, '#8a8aa0'); p.P(10, 4, '#e8505b'); p.R(9, 16, 2, 9, '#7a5233'); }),
    icecounter: () => mk(66, 34, p => {
      p.R(2, 10, 62, 22, '#fff6ea'); p.R(2, 10, 62, 3, '#ff8fb1'); for (let x = 2; x < 64; x += 6) p.R(x, 14, 3, 18, '#ffd6e3');
      p.R(4, 3, 58, 8, '#cde9f6'); ['#fff1d6', '#7a4a2b', '#ff8fb1', '#9be3c8', '#8fa8ff', '#ffb347'].forEach((c, i) => p.oval(10 + i * 9.5, 7, 3.4, 2.4, c));
    }),
    freezer: () => mk(34, 38, p => { p.R(2, 4, 30, 32, '#e9f4fb'); p.R(4, 6, 26, 14, '#9fd8ff'); p.R(4, 6, 26, 3, '#cde9f6'); p.R(2, 22, 30, 2, '#b9cadb'); p.R(14, 26, 6, 2, '#8a8aa0'); }),
    cafetable: () => mk(22, 22, p => { p.oval(11, 7, 9, 4, '#ff8fb1'); p.oval(11, 6.5, 8, 3, '#ffd6e3'); p.R(10, 9, 2, 10, '#8a8aa0'); p.R(6, 19, 10, 2, '#8a8aa0'); p.oval(9, 5, 1.5, 1.5, '#fff1d6'); }),
    chopblock: () => mk(34, 26, p => { p.R(6, 8, 22, 16, '#7a5233'); p.oval(17, 8, 11, 4, '#d9b27a'); p.ring(17, 8, 7, 2.6, 1, '#b48a56'); p.tube([[19, 8], [25, 0]], 0.9, 0.9, '#6b4a2b'); p.poly([[14, 4], [20, 2], [21, 8], [16, 9]], '#b4b4c0'); }),
    woodpile: (v, s) => mk(34, 26, p => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const x = 6 + i * 7 + r * 3.5, y = 20 - r * 6; p.oval(x, y, 3.6, 3.2, '#9a6a3c'); p.oval(x, y, 2.2, 1.9, '#d9b27a'); } }),
    fireplace: () => mk(38, 42, p => { p.R(2, 4, 34, 36, '#8b8b98'); p.R(2, 4, 34, 4, '#6c6c7a'); for (let y = 10; y < 40; y += 5) p.R(2, y, 34, 1, '#7c7c8a'); p.R(9, 18, 20, 20, '#2a1e2c'); p.poly([[11, 38], [15, 26], [19, 32], [23, 24], [27, 38]], '#ff7a3d'); p.poly([[14, 38], [19, 29], [24, 38]], '#ffd166'); }),
    screen: () => mk(130, 48, p => { p.R(2, 2, 126, 40, '#1f1f2e'); p.R(5, 5, 120, 34, '#f4f1ea'); p.R(0, 0, 8, 46, '#a8263a'); p.R(122, 0, 8, 46, '#a8263a'); for (let y = 2; y < 46; y += 4) { p.R(2, y, 4, 1, '#7a1a2a'); p.R(124, y, 4, 1, '#7a1a2a'); } }),
    seat: () => mk(18, 22, p => { p.R(2, 2, 14, 10, '#a8263a'); p.R(2, 2, 14, 2, '#d9475a'); p.R(1, 11, 16, 7, '#c23347'); p.R(2, 18, 2, 3, '#2a1e2c'); p.R(14, 18, 2, 3, '#2a1e2c'); }),
    pen: () => mk(50, 34, p => { for (let x = 1; x < 50; x += 6) p.R(x, 2, 2, 30, '#b27b47'); p.R(0, 6, 50, 2, '#d9a35a'); p.R(0, 24, 50, 2, '#d9a35a'); p.oval(25, 26, 10, 3, '#e9d8a4'); }),
    counter: () => mk(50, 26, p => { p.R(2, 4, 46, 20, '#9a6a3c'); p.R(2, 4, 46, 3, '#d9a35a'); p.R(8, 0, 8, 5, '#ffe3b0'); p.R(30, 1, 6, 4, '#c98a3e'); }),
  };
  function sprite(type, v, season) {
    const k = type + '|' + v + '|' + season;
    let s = sprCache.get(k);
    if (!s) { s = SPR[type](v, season, SP[season] || SP.spring); sprCache.set(k, s); }
    return s;
  }

  // object definitions: footprint (tiles), solid, light radius, sprite anchor
  const OBJ = {
    oak: { solid: 1 }, cherry: { solid: 1 }, pine: { solid: 1 }, palm: { solid: 1 }, bush: { solid: 1 }, rock: { solid: 1 },
    boulder: { solid: 1, fw: 2, fh: 2 }, lamp: { solid: 1, light: 60 }, bench: { solid: 1, fw: 2 }, sign: { solid: 1 },
    fountain: { solid: 1, fw: 3, fh: 2 }, well: { solid: 1 }, cactus: { solid: 1 }, boat: { solid: 0, fw: 2 },
    log: { solid: 1, fw: 2 }, stump: { solid: 1 }, mushroom: { solid: 0 }, fence: { solid: 1 }, barrel: { solid: 1 }, crate: { solid: 1 },
    stall: { solid: 1, fw: 2 }, seasonal: { solid: 0 }, campfire: { solid: 1, light: 90, warm: 1 },
    easel: { solid: 1, fw: 2 }, arcade: { solid: 1 }, claw: { solid: 1, fw: 2 }, bed: { solid: 1, fw: 2, fh: 2 }, table: { solid: 1, fw: 2 },
    plant: { solid: 1 }, shelf: { solid: 1, fw: 2 }, paints: { solid: 1, fw: 2 }, sofa: { solid: 1, fw: 2 }, notice: { solid: 1 }, counter: { solid: 1, fw: 3 },
    icecounter: { solid: 1, fw: 4 }, freezer: { solid: 1, fw: 2 }, cafetable: { solid: 1 }, chopblock: { solid: 1, fw: 2 }, woodpile: { solid: 1, fw: 2 }, fireplace: { solid: 1, fw: 2, fh: 1 },
    screen: { solid: 1, fw: 8 }, seat: { solid: 1 }, pen: { solid: 1, fw: 3, fh: 2 },
  };

  // ======================================================================= buildings
  const STYLES = {
    cottage: { wall: '#f3e6cf', roof: '#c8553d', mat: 'plank', roofType: 'gable' },
    studio: { wall: '#fbeede', roof: '#8e6bd6', mat: 'plank', roofType: 'gable' },
    arcade: { wall: '#3a3458', roof: '#e8505b', mat: 'neon', roofType: 'gable' },
    hall: { wall: '#e9e2d4', roof: '#3a6ea5', mat: 'brick', roofType: 'gable' },
    cabin: { wall: '#9a6a3c', roof: '#4a6b3a', mat: 'log', roofType: 'gable' },
    chalet: { wall: '#7a5233', roof: '#5a4a6a', mat: 'plank', roofType: 'steep' },
    adobe: { wall: '#e2b27a', roof: '#c98a50', mat: 'stucco', roofType: 'flat' },
    city: { wall: '#b5654a', roof: '#5a5a66', mat: 'brick', roofType: 'flat' },
    lighthouse: { wall: '#f4f1ea', roof: '#e8505b', mat: 'stripe', roofType: 'tower' },
  };
  function bldSprite(b, season) {
    const k = 'b|' + b.id + '|' + season;
    let s = sprCache.get(k);
    if (s) return s;
    const st = Object.assign({}, STYLES[b.style] || STYLES.cottage, b.colors || {});
    const W = b.w * T, top = b.style === 'lighthouse' ? 46 : 14, H = b.h * T + top;
    const winter = season === 'winter';
    s = mk(W + 4, H + 2, p => {
      p.ox = 2; p.oy = 0;
      const wallTop = b.style === 'lighthouse' ? 0 : st.roofType === 'flat' ? 10 : Math.round(H * (st.roofType === 'steep' ? 0.58 : 0.48));
      const wall = st.wall, wd = U.shade(wall, -0.16), wl = U.shade(wall, 0.12);
      if (b.style === 'lighthouse') {
        const cx = W / 2;
        p.poly([[cx - 11, H], [cx + 11, H], [cx + 8, 14], [cx - 8, 14]], wall);
        for (let y = 24; y < H; y += 16) p.poly([[cx - 11 + (H - y) * 0.06, y], [cx + 11 - (H - y) * 0.06, y], [cx + 11 - (H - y - 7) * 0.06, y + 7], [cx - 11 + (H - y - 7) * 0.06, y + 7]], '#e8505b');
        p.R(cx - 9, 10, 18, 4, '#3b3b48'); p.R(cx - 6, 3, 12, 8, '#ffe9a0'); p.R(cx - 6, 3, 2, 8, '#3b3b48'); p.R(cx + 4, 3, 2, 8, '#3b3b48');
        p.poly([[cx - 8, 3], [cx + 8, 3], [cx, -4]], st.roof); p.R(cx - 5, H - 18, 10, 18, '#6b4a2b'); p.R(cx - 4, H - 17, 8, 16, '#8b5a2b');
        b.lights = [{ x: b.x * T + cx, y: b.y * T - top + 7, r: 110 }];
        return;
      }
      // walls
      p.R(0, wallTop, W, H - wallTop, wall);
      if (st.mat === 'plank') for (let y = wallTop + 3; y < H; y += 4) p.R(0, y, W, 1, wd);
      if (st.mat === 'log') for (let y = wallTop + 1; y < H; y += 5) { p.R(0, y + 3, W, 1, U.shade(wall, -0.3)); p.R(0, y, W, 1, wl); }
      if (st.mat === 'brick') for (let y = wallTop + 2; y < H; y += 4) { p.R(0, y, W, 1, wd); for (let x = (y / 4 % 2) * 4; x < W; x += 8) p.R(x, y - 3, 1, 3, wd); }
      if (st.mat === 'stucco') for (let i = 0; i < W * 0.6; i++) p.P(Math.floor(U.hash(i, b.id.length, 2) * W), wallTop + Math.floor(U.hash(i, 7, 3) * (H - wallTop)), wd);
      if (st.mat === 'neon') { p.R(0, H - 10, W, 1, '#ff4fd8'); p.R(0, wallTop + 4, W, 1, '#4cc9f0'); }
      p.R(0, wallTop, 2, H - wallTop, wl); p.R(W - 2, wallTop, 2, H - wallTop, wd);
      p.R(0, H - 2, W, 2, U.shade(wall, -0.35));
      // roof
      const roof = st.roof, rd = U.shade(roof, -0.25), rl = U.shade(roof, 0.2);
      if (st.roofType === 'gable' || st.roofType === 'steep') {
        const inset = st.roofType === 'steep' ? W * 0.5 - 3 : Math.min(10, W * 0.18);
        p.poly([[-2, wallTop + 2], [W + 2, wallTop + 2], [W - inset, 0], [inset, 0]], roof);
        for (let y = 3; y < wallTop; y += 4) { const k = y / (wallTop + 2), x0 = -2 + (inset + 2) * (1 - k), x1 = W + 2 - (inset + 2) * (1 - k); p.R(x0, y, x1 - x0, 1, rd); for (let x = x0 + ((y / 4) % 2) * 3; x < x1; x += 6) p.P(x, y - 1, rd); }
        p.R(inset, 0, Math.max(1, W - inset * 2), 2, rl);
        p.R(-2, wallTop + 2, W + 4, 2, U.shade(wall, -0.45));
        if (b.chimney !== false && st.roofType === 'gable') { const cx = Math.round(W * 0.72); p.R(cx, 0, 6, wallTop * 0.5, '#8b5a4a'); p.R(cx - 1, 0, 8, 2, '#6b3f3a'); if (winter) p.R(cx - 1, -1 + 1, 8, 1, SNOW); }
        if (winter) {
          const sy = Math.round(wallTop * 0.4), sx0 = inset * 0.6, sx1 = W - inset * 0.6;
          p.poly([[inset - 1, 0], [W - inset + 1, 0], [sx1, sy], [sx0, sy]], '#eef5fb');
          p.R(sx0, sy, sx1 - sx0, 1, '#b9cadb');
          for (let x = Math.round(sx0) + 1; x < sx1 - 1; x += 3) p.R(x, sy + 1, 1, 1 + (x % 2), '#d6e4f0');
          for (let x = 0; x < W; x += 5) p.R(x, wallTop + 3, 1, 2, '#dff2ff');
        }
      } else {
        p.R(-1, wallTop - 4, W + 2, 6, roof); p.R(-1, wallTop - 4, W + 2, 1, rl); p.R(-1, wallTop + 1, W + 2, 1, rd);
        if (b.style === 'adobe') for (let x = 6; x < W - 4; x += 10) p.R(x, wallTop + 3, 3, 2, '#7a5233');
        if (winter) p.R(-1, wallTop - 5, W + 2, 2, SNOW);
      }
      // door
      const dw = 12, dh = b.style === 'city' || b.style === 'hall' ? 20 : 17;
      const dx = Math.floor(b.w / 2) * T + 2, dy = H - dh - 1;
      p.R(dx - 2, dy - 2, dw + 4, dh + 2, U.shade(wall, -0.4));
      p.R(dx, dy, dw, dh, b.style === 'arcade' ? '#1f1f2e' : '#8b5a2b'); p.R(dx + 1, dy + 1, dw / 2 - 1, dh - 2, b.style === 'arcade' ? '#2e2a48' : '#a8703c');
      p.R(dx + dw - 3, dy + dh / 2, 1, 2, '#f2c94c');
      if (b.style === 'arcade') { p.R(dx, dy, dw, 2, '#ff4fd8'); }
      // windows
      const lights = [];
      const winRow = (y, tiles) => {
        for (const tx of tiles) {
          if (tx < 0 || tx >= b.w) continue;
          const x = tx * T + 3;
          p.R(x - 1, y - 1, 12, 12, U.shade(wall, -0.4)); p.R(x, y, 10, 10, b.style === 'arcade' ? '#ff79e1' : '#8fd3f4');
          p.R(x, y, 10, 3, b.style === 'arcade' ? '#ffb3f0' : '#c4ecff'); p.R(x + 4, y, 1, 10, U.shade(wall, -0.4)); p.R(x, y + 5, 10, 1, U.shade(wall, -0.4));
          p.R(x - 2, y + 10, 14, 2, wl);
          if (season !== 'winter' && b.style !== 'city' && U.hash(tx, b.id.length) < 0.6) { for (let i = 0; i < 5; i++) p.P(x + 1 + i * 2, y + 9, ['#ff8fb1', '#ffd166', '#e8505b'][i % 3]); }
          lights.push({ x: b.x * T + x + 5, y: b.y * T - top + y + 5, r: 26 });
        }
      };
      const dTile = Math.floor(b.w / 2);
      const wy = H - dh + 1;
      winRow(wy, b.w >= 8 ? [dTile - 3, dTile - 2, dTile + 2, dTile + 3] : [dTile - 2, dTile + 2]);
      if (b.style === 'city') winRow(wallTop + 6, [0, 2, 4, 6]);
      b.lights = lights;
      // sign above the door
      const icon = b.icon;
      if (icon) {
        const sx = dx - 3, sy = dy - 13;
        p.R(sx, sy, 18, 10, '#5a3b25'); p.R(sx + 1, sy + 1, 16, 8, '#f4e6b0');
        if (icon === 'paint') { p.oval(sx + 9, sy + 5, 5, 3.4, '#d9a35a'); p.P(sx + 7, sy + 4, '#e8505b'); p.P(sx + 9, sy + 3, '#4cc9f0'); p.P(sx + 11, sy + 4, '#7bd389'); p.P(sx + 10, sy + 6, '#ffd166'); }
        else if (icon === 'arcade') { p.R(sx + 4, sy + 4, 10, 4, '#3a3458'); p.R(sx + 6, sy + 2, 1, 3, '#3a3458'); p.oval(sx + 6.5, sy + 2, 1.4, 1.4, '#e8505b'); p.P(sx + 11, sy + 5, '#ffd166'); }
        else if (icon === 'icecream') { p.poly([[sx + 6, sy + 5], [sx + 12, sy + 5], [sx + 9, sy + 9.5]], '#d9a35a'); p.oval(sx + 9, sy + 4, 3, 2.4, '#ff8fb1'); p.P(sx + 8, sy + 3, '#ffffff'); }
        else if (icon === 'chop') { p.R(sx + 8, sy + 2, 1, 7, '#8b5a2b'); p.R(sx + 9, sy + 2, 4, 3, '#9a9aa8'); p.R(sx + 4, sy + 7, 4, 2, '#b27b47'); }
        else if (icon === 'cinema') { p.R(sx + 4, sy + 2, 10, 7, '#2a1e2c'); for (let i = 0; i < 4; i++) { p.P(sx + 5 + i * 2.5, sy + 3, '#ffffff'); p.P(sx + 5 + i * 2.5, sy + 7, '#ffffff'); } p.R(sx + 6, sy + 4, 6, 3, '#ffd166'); }
        else if (icon === 'pets') { p.oval(sx + 9, sy + 6, 2.4, 2, '#8b5a2b'); for (const dx of [-3, -1, 1, 3]) p.P(sx + 9 + dx, sy + 3 - (Math.abs(dx) > 2 ? -1 : 0), '#8b5a2b'); }
        else { p.R(sx + 5, sy + 4, 8, 1, '#8b5a2b'); p.R(sx + 5, sy + 6, 6, 1, '#8b5a2b'); }
      }
    });
    sprCache.set(k, s);
    return s;
  }

  // ======================================================================= map building helpers
  function newMap(id, name, w, h, base) {
    return { id, name, w, h, g: new Uint8Array(w * h).fill(base), occ: new Uint8Array(w * h), objs: [], blds: [], npcs: [], spawn: { x: w * 8, y: h * 8 }, ground: {}, sub: '' };
  }
  const inb = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  const setT = (m, x, y, t) => { if (inb(m, x, y)) m.g[y * m.w + x] = t; };
  const getT = (m, x, y) => inb(m, x, y) ? m.g[y * m.w + x] : -1;
  function rect(m, x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setT(m, i, j, t); }
  function hline(m, x0, x1, y, t, wd = 2) { rect(m, Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, wd, t); }
  function vline(m, x, y0, y1, t, wd = 2) { rect(m, x, Math.min(y0, y1), wd, Math.abs(y1 - y0) + 1, t); }
  function blob(m, cx, cy, rx, ry, t, noise = 0.35, only) {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d < 1 + (U.hash(x, y, 9) - 0.5) * noise && (!only || only.includes(getT(m, x, y)))) setT(m, x, y, t);
    }
  }
  function occupied(m, x, y, w, h, allow, pad = 0) {
    for (let j = y - pad; j < y + h + pad; j++) for (let i = x - pad; i < x + w + pad; i++) {
      if (!inb(m, i, j)) return true;
      if (m.occ[j * m.w + i]) return true;
      if (j >= y && j < y + h && i >= x && i < x + w && allow && !allow.includes(m.g[j * m.w + i])) return true;
    }
    return false;
  }
  function obj(m, t, tx, ty, o = {}) {
    const d = OBJ[t] || {};
    const fw = d.fw || 1, fh = d.fh || 1;
    const ob = Object.assign({ t, tx, ty, x: (tx + fw / 2) * T, y: (ty + fh) * T, v: Math.floor(U.hash(tx, ty, 3) * 3), solid: d.solid, light: d.light }, o);
    if (t === 'boat') ob.y -= 2;
    m.objs.push(ob);
    for (let j = ty; j < ty + fh; j++) for (let i = tx; i < tx + fw; i++) if (inb(m, i, j)) m.occ[j * m.w + i] = d.solid ? 2 : 1;
    return ob;
  }
  function tryObj(m, t, tx, ty, allow = [G.GRASS], o, pad = 0) {
    const d = OBJ[t] || {};
    if (occupied(m, tx, ty, d.fw || 1, d.fh || 1, allow, pad)) return null;
    return obj(m, t, tx, ty, o);
  }
  function scatter(m, r, t, n, allow = [G.GRASS], area, opts = {}) {
    const a = area || [1, 1, m.w - 2, m.h - 2];
    let placed = 0;
    for (let k = 0; k < n * 25 && placed < n; k++) {
      const x = a[0] + Math.floor(r() * a[2]), y = a[1] + Math.floor(r() * a[3]);
      if (opts.awayFrom && near(m, x, y, opts.awayFrom, opts.dist || 1)) continue;
      if (tryObj(m, t, x, y, allow, { v: Math.floor(r() * 3) }, opts.pad || 0)) placed++;
    }
    return placed;
  }
  function near(m, x, y, types, dist) {
    for (let j = y - dist; j <= y + dist; j++) for (let i = x - dist; i <= x + dist; i++) if (types.includes(getT(m, i, j))) return true;
    return false;
  }
  function bld(m, x, y, w, h, style, name, kind = 'home', o = {}) {
    if (occupied(m, x, y, w, h, null, 0)) { console.warn('building overlaps', name); }
    const b = Object.assign({ id: m.id + ':' + m.blds.length, x, y, w, h, style, name, kind, icon: kind === 'home' ? 'plain' : kind }, o);
    b.door = { tx: x + Math.floor(w / 2), ty: y + h - 1 };
    b.dx = (b.door.tx + 0.5) * T; b.dy = (y + h) * T;
    m.blds.push(b);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) m.occ[j * m.w + i] = 3;
    for (let i = x - 1; i <= x + w; i++) if (inb(m, i, y - 1) && !m.occ[(y - 1) * m.w + i]) m.occ[(y - 1) * m.w + i] = 1;
    // keep the doorstep free, then lay a little path down to the street
    for (let k = 0; k < 2; k++) if (inb(m, b.door.tx, y + h + k) && !m.occ[(y + h + k) * m.w + b.door.tx]) m.occ[(y + h + k) * m.w + b.door.tx] = 1;
    for (let k = 0; k < 8; k++) {
      const ty = y + h + k, t = getT(m, b.door.tx, ty);
      if (t !== G.GRASS && t !== G.SAND) break;
      setT(m, b.door.tx, ty, m.doorPath != null ? m.doorPath : G.PATH);
      m.occ[ty * m.w + b.door.tx] = 1;
    }
    return b;
  }
  function lampsAlong(m, y, x0, x1, step, side = -1) {
    for (let x = x0; x <= x1; x += step) tryObj(m, 'lamp', x, side < 0 ? y - 1 : y, [G.GRASS, G.STONE, G.SAND]);
  }
  function borderTrees(m, r, types, depth = 2, allow = [G.GRASS]) {
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const d = Math.min(x, y, m.w - 1 - x, m.h - 1 - y);
      if (d < depth && r() < 0.75) tryObj(m, r.pick(types), x, y, allow, { v: Math.floor(r() * 3) });
    }
  }
  function finalize(m) {
    m.solid = new Uint8Array(m.w * m.h);
    for (let i = 0; i < m.w * m.h; i++) {
      const t = m.g[i];
      if (t === G.WATER) m.solid[i] = 3;
      if (t === G.WALL || t === G.EDGE) m.solid[i] = 1;
      if (m.occ[i] === 2 || m.occ[i] === 3) m.solid[i] = 1;
    }
    // objects with no solid flag (boats etc) shouldn't free water
    for (const o of m.objs) if (o.t === 'boat') { /* stays water */ }
    for (const b of m.blds) m.objs.push({ t: 'bld', b, x: (b.x + b.w / 2) * T, y: (b.y + b.h) * T - 1 });
    for (const o of m.objs) if (o.light) (m.lightSrc || (m.lightSrc = [])).push(o);
    return m;
  }

  // ======================================================================= the six locations
  const LOCS = [
    { id: 'maple', name: 'Maple Town', sub: 'A cozy village where every journey begins', color: '#7cc464', icon: '🍁' },
    { id: 'harbor', name: 'Seabreeze Harbor', sub: 'Salty air, wooden docks and a lighthouse', color: '#4aa3df', icon: '⚓' },
    { id: 'pine', name: 'Pinewood Hollow', sub: 'Cabins hidden deep in a whispering forest', color: '#2f8a52', icon: '🌲' },
    { id: 'frost', name: 'Frostpeak Village', sub: 'Chalets by a cold mountain river', color: '#9fc9e8', icon: '🏔️' },
    { id: 'oasis', name: 'Sunsand Oasis', sub: 'Palm trees and markets in the desert', color: '#e8c170', icon: '🌴' },
    { id: 'lumina', name: 'Lumina City', sub: 'Bright lights and busy streets', color: '#b388eb', icon: '🌃' },
  ];

  const BUILD = {
    maple(m, r) {
      hline(m, 3, 56, 10, G.PATH); hline(m, 3, 56, 22, G.PATH); hline(m, 3, 56, 34, G.PATH);
      vline(m, 6, 10, 35, G.PATH); vline(m, 29, 3, 41, G.PATH); vline(m, 52, 10, 35, G.PATH);
      rect(m, 23, 18, 14, 9, G.STONE);
      obj(m, 'fountain', 28, 20);
      obj(m, 'sign', 25, 25, { act: 'travel' });
      bld(m, 9, 17, 6, 4, 'cottage', 'Library', 'home', { colors: { roof: '#3a6ea5' } });
      bld(m, 15, 17, 7, 4, 'studio', 'Paint Studio', 'paint');
      bld(m, 38, 17, 7, 4, 'arcade', 'Pixel Arcade', 'arcade');
      bld(m, 46, 17, 5, 4, 'cottage', 'Bakery', 'home', { colors: { roof: '#e8a33a' } });
      bld(m, 9, 5, 6, 4, 'cottage', 'Rose Cottage', 'home', { colors: { roof: '#d46a8a' } });
      bld(m, 17, 5, 6, 4, 'cottage', 'Tailor', 'home', { colors: { roof: '#6c5ce7' } });
      bld(m, 33, 4, 8, 5, 'hall', 'Town Hall', 'home');
      bld(m, 44, 5, 6, 4, 'cottage', 'Old Mill', 'home', { colors: { roof: '#8b5a2b' } });
      bld(m, 9, 29, 6, 4, 'cottage', 'Flower Shop', 'home', { colors: { roof: '#ff8fb1' } });
      bld(m, 16, 29, 6, 4, 'cottage', 'Cozy Home', 'home', { colors: { roof: '#3fa66b' } });
      bld(m, 34, 29, 6, 4, 'cottage', 'Tea House', 'home', { colors: { roof: '#7a2e5e' } });
      bld(m, 42, 29, 6, 4, 'cottage', 'Pet Shop', 'pets', { colors: { roof: '#4cc9f0' } });
      blob(m, 46, 40.5, 6.5, 3, G.WATER);
      for (const [x, y] of [[23, 18], [36, 18], [23, 26], [36, 26]]) tryObj(m, 'lamp', x, y, [G.STONE]);
      for (const y of [10, 22, 34]) lampsAlong(m, y, 4, 55, 7);
      tryObj(m, 'bench', 31, 24, [G.STONE]); tryObj(m, 'bench', 25, 22, [G.STONE]);
      tryObj(m, 'bench', 40, 37); tryObj(m, 'well', 55, 25);
      borderTrees(m, r, ['oak', 'oak', 'cherry'], 2);
      for (const b of m.blds) { tryObj(m, 'seasonal', b.x - 1, b.y + b.h - 1); tryObj(m, 'bush', b.x + b.w, b.y + b.h - 1); }
      scatter(m, r, 'oak', 26, undefined, undefined, { awayFrom: [G.PATH, G.STONE], dist: 1 });
      scatter(m, r, 'cherry', 10, undefined, undefined, { awayFrom: [G.PATH, G.STONE], dist: 1 });
      scatter(m, r, 'bush', 16); scatter(m, r, 'rock', 6); scatter(m, r, 'seasonal', 8);
      for (let x = 3; x < 12; x++) tryObj(m, 'fence', x, 38);
      m.spawn = { x: 29.5 * T, y: 25.5 * T };
    },
    harbor(m, r) {
      rect(m, 0, 28, m.w, 6, G.SAND); rect(m, 0, 34, m.w, m.h - 34, G.WATER);
      for (let x = 0; x < m.w; x++) { const k = Math.floor(U.hash(x >> 2, 4) * 3) - 1; if (k > 0) setT(m, x, 34, G.SAND); if (k < 0) setT(m, x, 33, G.WATER); }
      m.sandEdge = true;
      hline(m, 4, 59, 12, G.PATH); hline(m, 4, 59, 24, G.PATH);
      vline(m, 10, 12, 30, G.PATH); vline(m, 32, 6, 30, G.PATH); vline(m, 54, 12, 30, G.PATH);
      bld(m, 13, 7, 6, 4, 'cottage', 'Fish Market', 'home', { colors: { roof: '#3a6ea5', wall: '#f4f1ea' } });
      bld(m, 21, 7, 6, 4, 'cottage', "Sailor's Inn", 'home', { colors: { roof: '#283b8a' } });
      bld(m, 36, 7, 6, 4, 'cottage', 'Shell Shop', 'home', { colors: { roof: '#ff8fb1', wall: '#fff6ea' } });
      bld(m, 44, 7, 6, 4, 'cottage', "Captain's House", 'home', { colors: { roof: '#e8505b', wall: '#e9f4fb' } });
      bld(m, 14, 19, 6, 4, 'cottage', 'Boat House', 'home', { colors: { roof: '#8b5a2b', wall: '#d9b27a' } });
      bld(m, 22, 19, 6, 4, 'cottage', 'Surf Shack', 'home', { colors: { roof: '#40e0d0', wall: '#fff1b0' } });
      bld(m, 37, 19, 6, 4, 'cottage', 'Ice Cream Parlor', 'icecream', { colors: { roof: '#ff8fb1', wall: '#fffdf6' } });
      bld(m, 45, 19, 6, 4, 'cottage', 'Net Maker', 'home', { colors: { roof: '#3fa66b' } });
      m.doorPath = G.SAND;
      bld(m, 57, 26, 3, 4, 'lighthouse', 'Lighthouse', 'home');
      m.doorPath = null;
      for (const dx of [15, 31, 47]) { vline(m, dx, 33, 41, G.BRIDGE); hline(m, dx - 2, dx + 3, 41, G.BRIDGE); }
      obj(m, 'boat', 12, 38, { v: 0 }); obj(m, 'boat', 28, 37, { v: 1 }); obj(m, 'boat', 50, 38, { v: 2 }); obj(m, 'boat', 34, 43, { v: 0 });
      obj(m, 'sign', 34, 26, { act: 'travel' });
      for (const y of [12, 24]) lampsAlong(m, y, 5, 58, 8);
      for (const dx of [15, 31, 47]) tryObj(m, 'lamp', dx - 1, 32, [G.SAND]);
      borderTrees(m, r, ['oak', 'palm'], 2);
      scatter(m, r, 'palm', 14, [G.SAND], [1, 28, m.w - 2, 6]); scatter(m, r, 'rock', 6, [G.SAND], [1, 28, m.w - 2, 6]);
      scatter(m, r, 'barrel', 5, [G.SAND, G.GRASS], [1, 25, m.w - 2, 8]); scatter(m, r, 'crate', 5, [G.SAND, G.GRASS], [1, 25, m.w - 2, 8]);
      scatter(m, r, 'oak', 18, undefined, [1, 1, m.w - 2, 26], { awayFrom: [G.PATH], dist: 1 }); scatter(m, r, 'bush', 12, undefined, [1, 1, m.w - 2, 26]);
      scatter(m, r, 'seasonal', 6, undefined, [1, 1, m.w - 2, 26]);
      m.spawn = { x: 33 * T, y: 28 * T };
    },
    pine(m, r) {
      hline(m, 22, 42, 24, G.PATH); hline(m, 22, 42, 34, G.PATH); vline(m, 22, 24, 35, G.PATH); vline(m, 41, 24, 35, G.PATH);
      vline(m, 31, 2, 24, G.PATH); vline(m, 31, 35, m.h - 2, G.PATH); hline(m, 2, 22, 29, G.PATH); hline(m, 42, m.w - 3, 29, G.PATH);
      blob(m, 51, 12, 7, 4.5, G.WATER); blob(m, 12, 42, 5, 3, G.WATER);
      bld(m, 24, 19, 6, 4, 'cabin', 'Ranger Cabin');
      bld(m, 34, 19, 6, 4, 'cabin', 'Herbalist', 'home', { colors: { roof: '#7a5a8a' } });
      bld(m, 25, 29, 5, 4, 'cabin', 'Woodcutter', 'chop', { colors: { roof: '#8b5a2b' } });
      bld(m, 34, 29, 5, 4, 'cabin', "Owl's Nest", 'home', { colors: { roof: '#3a4a6a' } });
      obj(m, 'campfire', 31, 27);
      obj(m, 'sign', 33, 36, { act: 'travel' });
      tryObj(m, 'log', 28, 26); tryObj(m, 'log', 34, 26); tryObj(m, 'stump', 30, 25);
      scatter(m, r, 'pine', 330, undefined, undefined, { awayFrom: [G.PATH, G.WATER], dist: 1 });
      scatter(m, r, 'oak', 20, undefined, undefined, { awayFrom: [G.PATH], dist: 1 });
      scatter(m, r, 'mushroom', 40); scatter(m, r, 'log', 8); scatter(m, r, 'stump', 12); scatter(m, r, 'rock', 12); scatter(m, r, 'bush', 20);
      scatter(m, r, 'seasonal', 6, undefined, [18, 18, 28, 20]);
      m.spawn = { x: 32 * T, y: 38 * T };
    },
    frost(m, r) {
      hline(m, 3, 56, 14, G.PATH); hline(m, 3, 56, 32, G.PATH); vline(m, 20, 6, 40, G.PATH);
      for (let y = 0; y < m.h; y++) {
        const cx = 40 + Math.round(Math.sin(y / 6) * 2);
        for (let x = cx - 1; x <= cx + 1; x++) setT(m, x, y, getT(m, x, y) === G.PATH ? G.BRIDGE : G.WATER);
      }
      bld(m, 6, 9, 6, 4, 'chalet', 'Ski Lodge');
      bld(m, 24, 9, 6, 4, 'chalet', 'Hot Cocoa Hut', 'home', { colors: { roof: '#b5483a' } });
      bld(m, 46, 9, 6, 4, 'chalet', 'Mountain Inn', 'home', { colors: { roof: '#3a6ea5' } });
      bld(m, 6, 27, 6, 4, 'chalet', 'Ice Sculptor', 'home', { colors: { roof: '#4cc9f0', wall: '#9a6a3c' } });
      bld(m, 24, 27, 6, 4, 'chalet', 'Blacksmith', 'home', { colors: { roof: '#3b3b48' } });
      bld(m, 46, 27, 6, 4, 'chalet', 'Sauna', 'home', { colors: { roof: '#8b5a2b' } });
      obj(m, 'sign', 22, 20, { act: 'travel' });
      for (const y of [14, 32]) lampsAlong(m, y, 4, 56, 8);
      for (let x = 0; x < m.w; x += 2) if (r() < 0.8) tryObj(m, 'boulder', x, 0, [G.GRASS, G.WATER]);
      borderTrees(m, r, ['pine'], 2);
      scatter(m, r, 'pine', 90, undefined, undefined, { awayFrom: [G.PATH, G.WATER], dist: 1 });
      scatter(m, r, 'boulder', 10, undefined, undefined, { awayFrom: [G.PATH], dist: 1 });
      scatter(m, r, 'rock', 25); scatter(m, r, 'bush', 10); scatter(m, r, 'seasonal', 6); scatter(m, r, 'log', 4);
      m.spawn = { x: 21 * T, y: 21 * T };
    },
    oasis(m, r) {
      blob(m, 32, 22, 10, 6.5, G.GRASS); blob(m, 32, 22, 5.5, 3.2, G.WATER, 0.2);
      m.sandEdge = true;
      hline(m, 4, 59, 10, G.PATH); hline(m, 4, 59, 36, G.PATH); vline(m, 10, 10, 37, G.PATH); vline(m, 54, 10, 37, G.PATH); vline(m, 32, 11, 15, G.PATH); vline(m, 32, 29, 36, G.PATH);
      bld(m, 14, 5, 6, 4, 'adobe', 'Spice Market');
      bld(m, 22, 5, 6, 4, 'adobe', 'Potter', 'home', { colors: { wall: '#d99c66' } });
      bld(m, 38, 5, 6, 4, 'adobe', 'Carpet Weaver', 'home', { colors: { wall: '#e8c18a' } });
      bld(m, 46, 5, 6, 4, 'adobe', 'Water Temple', 'home', { colors: { wall: '#f0dcb0', roof: '#4cc9f0' } });
      bld(m, 14, 31, 6, 4, 'adobe', 'Lamp Maker', 'home', { colors: { wall: '#d99c66' } });
      bld(m, 42, 31, 6, 4, 'adobe', 'Sand Gallery', 'home');
      for (const x of [22, 25, 35, 38]) tryObj(m, 'stall', x, 34, [G.SAND], { v: x });
      obj(m, 'sign', 34, 30, { act: 'travel' });
      for (const y of [10, 36]) lampsAlong(m, y, 6, 58, 9);
      scatter(m, r, 'palm', 12, [G.GRASS], [20, 14, 25, 17]);
      scatter(m, r, 'cactus', 40, [G.SAND], undefined, { awayFrom: [G.PATH], dist: 1 });
      scatter(m, r, 'rock', 16, [G.SAND]); scatter(m, r, 'palm', 8, [G.SAND], undefined, { awayFrom: [G.PATH], dist: 1 });
      scatter(m, r, 'barrel', 4, [G.SAND], [12, 30, 40, 8]); scatter(m, r, 'seasonal', 4, [G.GRASS]);
      m.spawn = { x: 33 * T, y: 31 * T };
    },
    lumina(m, r) {
      m.lane = new Uint8Array(m.w * m.h);
      for (const y of [12, 26, 40]) { hline(m, 0, m.w - 1, y, G.ROAD, 3); for (let x = 0; x < m.w; x++) m.lane[(y + 1) * m.w + x] = 1; }
      for (const x of [10, 33, 56]) { vline(m, x, 0, m.h - 1, G.ROAD, 3); for (let y = 0; y < m.h; y++) if (getT(m, x + 1, y) === G.ROAD && !m.lane[y * m.w + x + 1]) m.lane[y * m.w + x + 1] = 2; }
      for (const y of [12, 26, 40]) for (const x of [10, 33, 56]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m.lane[(y + j) * m.w + x + i] = 0;
      rect(m, 14, 30, 18, 9, G.GRASS);
      blob(m, 18, 35, 2.6, 1.8, G.WATER, 0.1);
      m.doorPath = G.STONE;
      const C = (x, y, n, roof, wall, kind = 'home') => bld(m, x, y, 7, 5, 'city', n, kind, { colors: { roof, wall } });
      C(14, 6, 'Museum', '#5a5a66', '#d8cfc0'); C(23, 6, 'Cinema', '#3b3b48', '#8a3b4a', 'cinema'); C(38, 6, 'Grand Hotel', '#3b3b48', '#c9a66b'); C(47, 6, 'Bookstore', '#5a4a3a', '#6b8a5a');
      C(14, 20, 'Cafe Lumi', '#5a5a66', '#e8b4a0'); C(23, 20, 'Music Hall', '#3b3b48', '#5a6bb5'); C(38, 20, 'Toy Store', '#5a5a66', '#e8c170'); C(47, 20, 'Bank', '#3b3b48', '#b5b0a6');
      C(38, 34, 'Gym', '#3b3b48', '#5a8a9a'); C(47, 34, 'Apartments', '#5a5a66', '#a0786a');
      C(0, 1, 'Station', '#3b3b48', '#7a8a9a');
      C(59, 20, 'Hospital', '#3b3b48', '#f4f1ea'); C(59, 34, 'School', '#5a3a2a', '#d07050');
      m.doorPath = null;
      obj(m, 'fountain', 24, 33);
      obj(m, 'sign', 37, 30, { act: 'travel' });
      for (const y of [12, 26, 40]) { lampsAlong(m, y, 1, m.w - 2, 5); lampsAlong(m, y + 3, 3, m.w - 2, 5, 1); }
      scatter(m, r, 'oak', 14, [G.GRASS]); scatter(m, r, 'bush', 10, [G.GRASS]);
      for (const [x, y] of [[20, 31], [28, 31], [20, 37], [28, 37]]) tryObj(m, 'bench', x, y, [G.GRASS]);
      scatter(m, r, 'oak', 12, [G.STONE], undefined, { awayFrom: [G.ROAD], dist: 1, pad: 1 });
      scatter(m, r, 'seasonal', 5, [G.GRASS]);
      m.spawn = { x: 37 * T, y: 32 * T };
    },
  };
  const SIZES = { maple: [60, 44, G.GRASS], harbor: [64, 46, G.GRASS], pine: [64, 50, G.GRASS], frost: [60, 46, G.GRASS], oasis: [64, 46, G.SAND], lumina: [66, 50, G.STONE] };
  const locCache = {};
  function location(id) {
    if (locCache[id]) return locCache[id];
    const info = LOCS.find(l => l.id === id) || LOCS[0];
    const [w, h, base] = SIZES[info.id];
    const m = newMap(info.id, info.name, w, h, base);
    m.sub = info.sub;
    const r = U.rng(info.id.length * 1013 + info.id.charCodeAt(0) * 7);
    BUILD[info.id](m, r);
    finalize(m);
    locCache[id] = m;
    return m;
  }

  // ======================================================================= interiors
  const inCache = {};
  function interior(b) {
    if (inCache[b.id]) return inCache[b.id];
    const w = 14, h = 11;
    const m = newMap('in:' + b.id, b.name, w, h, G.FLOOR);
    m.interior = true; m.kind = b.kind; m.bld = b;
    rect(m, 0, 0, w, 3, G.WALL);
    for (let y = 0; y < h; y++) { setT(m, 0, y, G.EDGE); setT(m, w - 1, y, G.EDGE); }
    hline(m, 0, w - 1, h - 1, G.EDGE, 1); setT(m, 6, h - 1, G.FLOOR); setT(m, 7, h - 1, G.FLOOR);
    for (let x = 0; x < w; x++) m.occ[3 * w + x] = 0;
    const r = U.rng(b.id.length * 31 + b.name.length);
    if (b.kind === 'paint') {
      m.wall = '#f6dfea'; m.wallPattern = 'stripes'; m.carpet = '#8e6bd6'; m.floor = '#d1a677';
      rect(m, 4, 5, 6, 4, G.CARPET);
      obj(m, 'easel', 6, 5, { act: 'paint', label: 'Paint a picture' });
      obj(m, 'paints', 1, 3); obj(m, 'plant', 12, 3); obj(m, 'table', 10, 7); obj(m, 'plant', 1, 8);
      m.frames = [[6.5, 0.6], [2, 1], [4, 1], [9, 1], [11, 1]].map(([x, y], i) => ({ x: x * T, y: y * T + 4, i, big: i === 0 }));
      m.npcSpots = [[11, 5, 'Mira', 'painter']];
    } else if (b.kind === 'arcade') {
      m.wall = '#2d2a4a'; m.wallPattern = 'neon'; m.floor = '#3a3458';
      rect(m, 1, 3, 12, 7, G.DARK); setT(m, 6, h - 1, G.DARK); setT(m, 7, h - 1, G.DARK);
      obj(m, 'arcade', 6, 3, { v: 0, act: 'hop', label: 'Play Hop Quest', marquee: 'HOP QUEST' });
      obj(m, 'arcade', 2, 3, { v: 1, act: 'soon', label: 'Space Blaster (coming soon)' });
      obj(m, 'arcade', 4, 3, { v: 2, act: 'soon', label: 'Puzzle Drop (coming soon)' });
      obj(m, 'arcade', 9, 3, { v: 3, act: 'duel', label: 'Coin Clash (2 players)' });
      obj(m, 'arcade', 11, 3, { v: 4, act: 'soon', label: 'Rhythm Pop (coming soon)' });
      obj(m, 'claw', 11, 7, { act: 'soon', label: 'Claw Machine (coming soon)' });
      obj(m, 'sofa', 2, 7);
      m.npcSpots = [[9, 6, 'Bix', 'gamer']];
    } else if (b.kind === 'icecream') {
      m.wall = '#fde3ee'; m.wallPattern = 'stripes'; m.floor = '#f3e2c6'; m.carpet = '#7fd3c8';
      rect(m, 1, 3, 12, 2, G.CARPET);
      obj(m, 'icecounter', 4, 3, { act: 'icecream', label: 'Work the ice cream counter' });
      obj(m, 'freezer', 1, 3); obj(m, 'plant', 12, 3);
      for (const [x, y] of [[2, 7], [10, 7]]) { obj(m, 'cafetable', x, y); }
      m.npcSpots = [[9, 6, 'Gigi', 'scooper']];
    } else if (b.kind === 'chop') {
      m.wall = '#9a6a3c'; m.wallPattern = 'plain'; m.floor = '#b27b47'; m.carpet = '#8a3b3b';
      rect(m, 4, 6, 5, 3, G.CARPET);
      obj(m, 'chopblock', 6, 4, { act: 'chop', label: 'Chop some wood' });
      obj(m, 'woodpile', 1, 3); obj(m, 'fireplace', 10, 3); obj(m, 'woodpile', 1, 8); obj(m, 'plant', 12, 8);
      m.npcSpots = [[10, 7, 'Bjorn', 'woodcutter']];
    } else if (b.kind === 'cinema') {
      m.wall = '#3a1f2a'; m.wallPattern = 'plain'; m.floor = '#5a2a35'; m.carpet = '#8a2b3a';
      rect(m, 1, 3, 12, 7, G.CARPET); setT(m, 6, h - 1, G.CARPET); setT(m, 7, h - 1, G.CARPET);
      obj(m, 'screen', 3, 3, { act: 'cinema', label: 'Watch a movie' });
      for (const y of [6, 8]) for (const x of [2, 3, 4, 9, 10, 11]) obj(m, 'seat', x, y, { v: y });
      m.npcSpots = [[8, 5, 'Rex', 'usher']];
    } else if (b.kind === 'pets') {
      m.wall = '#e3f4e0'; m.wallPattern = 'dots'; m.floor = '#d9c39a'; m.carpet = '#9ad38a';
      rect(m, 1, 6, 4, 3, G.CARPET); rect(m, 9, 6, 4, 3, G.CARPET);
      obj(m, 'counter', 5, 3, { act: 'pets', label: 'Adopt a pet' });
      obj(m, 'pen', 1, 6); obj(m, 'pen', 10, 6); obj(m, 'plant', 1, 3); obj(m, 'plant', 12, 3);
      m.npcSpots = [[9, 4, 'Paws', 'petkeeper']];
      m.petShow = true;
    } else {
      const walls = ['#e9d8c4', '#dfe9d8', '#d8e3ef', '#f0dce4', '#efe6c8'], carpets = ['#b85a6a', '#5a7ab8', '#6aa86a', '#b88a4a'];
      m.wall = walls[b.id.length % walls.length]; m.wallPattern = ['plain', 'dots', 'stripes'][b.name.length % 3];
      m.carpet = carpets[b.name.length % carpets.length];
      rect(m, 4, 5, 6, 3, G.CARPET);
      obj(m, 'shelf', 1, 3); obj(m, 'bed', 11, 3, { v: b.name.length }); obj(m, 'table', 5, 6); obj(m, 'plant', 9, 3); obj(m, 'sofa', 1, 8, { v: b.name.length });
      obj(m, 'notice', 7, 3, { act: 'note', label: 'Read the note' });
      m.npcSpots = [[10, 7, null, 'owner']];
    }
    m.spawn = { x: 7 * T, y: (h - 1) * T + 2 };
    m.exitY = (h - 1) * T + 10;
    finalize(m);
    inCache[b.id] = m;
    return m;
  }

  // ======================================================================= minimap
  const MINI = { [G.GRASS]: null, [G.PATH]: '#d8b27a', [G.STONE]: '#b5b0a6', [G.WATER]: '#3d9bdc', [G.SAND]: '#ecd8a0', [G.BRIDGE]: '#a8784c', [G.ROAD]: '#55555f' };
  function minimap(m, season) {
    const k = 'mini|' + m.id + '|' + season;
    let s = sprCache.get(k);
    if (s) return s;
    const S = SP[season];
    const [cv, ctx] = U.canvas(m.w * 2, m.h * 2);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = m.g[y * m.w + x];
      ctx.fillStyle = t === G.GRASS ? S.grass : t === G.WATER ? S.water : t === G.SAND ? S.sand : MINI[t] || '#888';
      ctx.fillRect(x * 2, y * 2, 2, 2);
    }
    for (const o of m.objs) {
      if (['oak', 'pine', 'palm', 'cherry'].includes(o.t)) { ctx.fillStyle = o.t === 'pine' ? S.pine[1] : season === 'winter' ? '#9aaab8' : S.leaf2; ctx.fillRect(o.tx * 2, o.ty * 2, 2, 2); }
    }
    for (const b of m.blds) {
      const st = Object.assign({}, STYLES[b.style], b.colors || {});
      ctx.fillStyle = st.roof; ctx.fillRect(b.x * 2, b.y * 2, b.w * 2, b.h * 2);
      if (b.kind !== 'home') { ctx.fillStyle = '#ffd166'; ctx.fillRect(b.door.tx * 2 - 1, (b.y + b.h) * 2 - 2, 4, 4); }
    }
    sprCache.set(k, cv);
    return cv;
  }

  function ground(m, season) {
    const key = m.interior ? 'in' : season;
    if (!m.ground[key]) m.ground[key] = renderGround(m, m.interior ? 'summer' : season);
    return m.ground[key];
  }
  function clearSeason() { for (const k of [...sprCache.keys()]) if (!k.startsWith('mini')) sprCache.delete(k); }

  return { T, G, SEASONS, SEASON_INFO, SP, LOCS, location, interior, sprite, bldSprite, ground, minimap, OBJ, clearSeason };
})();

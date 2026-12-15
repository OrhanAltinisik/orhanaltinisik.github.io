// Karakterler: oyundaki karakter seçme ekranı bu listeyi kullanır.
// Yeni karakter eklemek için: aşağıdaki KARAKTERLER listesine bir kayıt ekle.
// Her karakterin bir paleti (pal) ve kareleri (frames: front, idle, run[6], jump[6]) olmalı.
// Kareler 32x32, sağa bakar; her hücre palet anahtarı ya da null.
(function () {
"use strict";
// ---- Orhan: pixel-karakter-animasyon.html dosyasındaki çizim motoru ----
const PAL = {
  K:'#1a1210', H:'#3b2418', h:'#5a3826', S:'#e8b796', s:'#c99474', E:'#2a1a14', M:'#a8604e',
  T:'#7a6350', t:'#5e4a3a', L:'#3d3a3e', l:'#2c2a2d', B:'#0d0d0d',
  J:'#8d8a80', j:'#6a675f', q:'#55534c', X:'#1c1c1e'
};

const FRONT = [
  "................................",
  "............KKKKKKKK............",
  "..........KHhHHhHHhHHK..........",
  ".........KHHhHHHHHHhHHK.........",
  ".........KHHHhHHHHhHHHK.........",
  ".........KHHSSSSSSSSHHK.........",
  ".........KHHSESSSSESHHK.........",
  ".........KHHSSSSsSSSHHK.........",
  ".........KHHsSSMMSSsHHK.........",
  ".........KHHHsSSSSsHHHK.........",
  "..........KHHKsSSsKHHK..........",
  "........KTTTTTKSSKTTTTTK........",
  ".......KtTTTTTTttTTTTTTtK.......",
  "......KTTTtTTTTTTTTTTtTTTK......",
  "......KtttKTTTTTTTTTTKtttK......",
  "......KLLLKTTTTTTTTTTKLLLK......",
  "......KLLLKTTTTTTTTTTKLLLK......",
  "......KLLLKtTTTTTTTTtKLLLK......",
  "......KLLLKTTTTTTTTTTKLLLK......",
  "......KLLLKTTTTTTTTTTKLLLK......",
  "......KLLLKttttttttttKLLLK......",
  "......KBBBKJJJJJJJJJJKLLLK......",
  "......KSSSKJJJJJjJJJJKSSSK......",
  "......KsSsKJJJJjjJJJJKsSsK......",
  ".......KKKKJJJJjjJJJJKKKK.......",
  "..........KJJJjKKjJJJK..........",
  "..........KJJjJKKJjJJK..........",
  ".........KJJJJjKKjJJJJK.........",
  ".........KJjJJjKKjJJjJK.........",
  "........KjjjjjjKKjjjjjjK........",
  "........KXXXXXK..KXXXXXK........",
  "........KKKKKKK..KKKKKKK........"
];

const HEAD = [
  "...KKKKKKK...",
  "..KHHhHHHHHK.",
  ".KHhHHHHhHHHK",
  "KHHHHhHHHHHHK",
  "KHHhHHHSSSSHK",
  "KHHHHHSSSESSK",
  "KHHhHHsSSSSSS",
  "KHHHHHsSSSMSK",
  ".KHHHHHsSSSK.",
  ".KHHhHHKsSK..",
  "..KHHK.KsSK.."
];

const TORSO = [
  ".KKKKKKK.",
  "KtTTTTTTK",
  "KtTTTTTTK",
  "KtTTTTTTK",
  "KtTTTTTTK",
  "KtTTTTTTK",
  "KtTTTTTtK",
  "KtttttttK",
  "KKKKKKKKK"
];

const PELVIS = [
  ".KJJJJJJK",
  ".KJJJJJJK",
  ".KjJJJJJK"
];

function blank() { return Array.from({ length: 32 }, () => Array(32).fill(null)); }
function put(g, x, y, c) { if (x >= 0 && x < 32 && y >= 0 && y < 32) g[y][x] = c; }
function stamp(g, x, y, w, c) {
  x = Math.round(x); y = Math.round(y);
  const o = Math.floor((w - 1) / 2);
  for (let dy = 0; dy < w; dy++) for (let dx = 0; dx < w; dx++) put(g, x - o + dx, y - o + dy, c);
}
function seg(g, a, b, w, c, from = 0, to = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2));
  for (let i = Math.round(n * from); i <= Math.round(n * to); i++) {
    const k = i / n;
    stamp(g, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, w, c);
  }
}
function drawMap(g, map, ox, oy) {
  map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') put(g, ox + x, oy + y, ch); }));
}
const rad = d => d * Math.PI / 180;
const pt = (o, len, a) => [o[0] + Math.sin(rad(a)) * len, o[1] + Math.cos(rad(a)) * len];

function legPts(hip, p) { const k = pt(hip, 5, p[0]); return [hip, k, pt(k, 4, p[1])]; }
function armPts(sh, p) { const e = pt(sh, 4, p[0]); return [sh, e, pt(e, 4, p[1])]; }

function drawLeg(g, pts, back) {
  const [hip, knee, ank] = pts;
  const ax = Math.round(ank[0]), ay = Math.round(ank[1]);
  seg(g, hip, knee, 5, 'K'); seg(g, knee, ank, 5, 'K');
  for (let y = ay - 1; y <= ay + 2; y++) for (let x = ax - 2; x <= ax + 3; x++) put(g, x, y, 'K');
  const c = back ? 'j' : 'J', hem = back ? 'q' : 'j';
  seg(g, hip, knee, 3, c); seg(g, knee, ank, 3, c, 0, 0.6); seg(g, knee, ank, 3, hem, 0.6, 1);
  for (let y = ay; y <= ay + 1; y++) for (let x = ax - 1; x <= ax + 2; x++) put(g, x, y, 'X');
}

function drawArm(g, pts, back) {
  const [sh, el, hand] = pts;
  seg(g, sh, el, 4, 'K'); seg(g, el, hand, 4, 'K'); stamp(g, hand[0], hand[1], 4, 'K');
  const L = back ? 'l' : 'L';
  seg(g, sh, el, 2, L); seg(g, el, hand, 2, L);
  if (!back) seg(g, el, hand, 2, 'B', 0.75, 0.8);
  stamp(g, hand[0], hand[1], 2, back ? 's' : 'S');
  // kısa kollu tişört kolu
  seg(g, sh, el, 5, 'K', 0, 0.35); seg(g, sh, el, 3, back ? 't' : 'T', 0, 0.35);
}

// pose: {fl,bl:[uyluk,baldır], fa,ba:[üst kol,ön kol] açılar (derece, 0=aşağı, +=ileri), snap, dy, lean}
function drawSide(p) {
  const g = blank();
  let dy = p.dy || 0;
  if (p.snap) {
    const a = Math.max(legPts([15, 20], p.fl)[2][1], legPts([14, 20], p.bl)[2][1]);
    dy = 29 - Math.round(a);
  }
  const lean = p.lean || 0;
  drawArm(g, armPts([13 + lean, 13 + dy], p.ba), true);
  drawLeg(g, legPts([14, 20 + dy], p.bl), true);
  drawMap(g, PELVIS, 10, 19 + dy);
  drawMap(g, TORSO, 10 + lean, 11 + dy);
  drawLeg(g, legPts([15, 20 + dy], p.fl), false);
  drawMap(g, HEAD, 8 + lean * 2, 1 + dy);
  drawArm(g, armPts([15 + lean, 13 + dy], p.fa), false);
  return g;
}

function fromMap(map) { return map.map(r => [...r].map(c => (c === '.' ? null : c))); }

const RUN_LEGS = [[35, 10], [15, -10], [-10, -20], [-35, -30], [-10, -90], [25, -50]];
function runFrames() {
  return RUN_LEGS.map((fl, i) => {
    const bl = RUN_LEGS[(i + 3) % 6];
    const fa = [bl[0] * 0.9, bl[0] * 0.9 + 85];
    const ba = [fl[0] * 0.9, fl[0] * 0.9 + 85];
    return drawSide({ fl, bl, fa, ba, snap: true, lean: 1 });
  });
}

const JUMP_POSES = [
  { fl: [65, -20], bl: [55, -30], fa: [-55, -25], ba: [-45, -15], snap: true },  // çömelme
  { fl: [-5, -5], bl: [-20, -25], fa: [110, 135], ba: [100, 125], snap: true },   // kalkış
  { fl: [70, -10], bl: [30, -50], fa: [100, 125], ba: [90, 115], dy: -1 },        // yükseliş
  { fl: [85, 10], bl: [60, -30], fa: [80, 110], ba: [70, 100], dy: -2 },          // tepe
  { fl: [25, 10], bl: [0, -25], fa: [60, 95], ba: [50, 85], dy: 0 },              // düşüş
  { fl: [55, -15], bl: [45, -25], fa: [30, 70], ba: [20, 60], snap: true }        // iniş
];
const JUMP_ARC = [0, 0, -6, -9, -5, 0]; // sadece önizleme için dikey hareket

function allFrames() {
  return {
    front: fromMap(FRONT),
    idle: drawSide({ fl: [3, 0], bl: [-4, -2], fa: [8, 15], ba: [-8, 0], snap: true }),
    run: runFrames(),
    jump: JUMP_POSES.map(drawSide)
  };
}

const ORHAN = { pal: PAL, frames: allFrames() };

// ---- Karakter listesi ----
// Şimdilik hepsi aynı karakter. Yeni karakter yapınca ilgili satırda
// pal ve frames değerlerini değiştir (ve istersen hız/zıplama ayarlarını).
window.KARAKTERLER = [
  { id: "orhan",  ad: "Orhan",      renk: "#7a6350", ...ORHAN, hiz: 1.0, ziplama: 1.0 },
  { id: "k2",     ad: "Karakter 2", renk: "#6B8F5A", ...ORHAN, hiz: 1.0, ziplama: 1.0 },
  { id: "k3",     ad: "Karakter 3", renk: "#C9A66B", ...ORHAN, hiz: 1.0, ziplama: 1.0 },
  { id: "k4",     ad: "Karakter 4", renk: "#d9488e", ...ORHAN, hiz: 1.0, ziplama: 1.0 },
];
})();

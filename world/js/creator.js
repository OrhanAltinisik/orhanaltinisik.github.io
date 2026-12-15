// Pixelia — character creator / wardrobe.
'use strict';
const Creator = (() => {
  let root, cfg, start, onDone, catIdx = 3, dirIdx = 0, walking = true, raf = 0, fr = 0, acc = 0, last = 0, first = false;
  const DIRS = ['down', 'right', 'up', 'left'];
  const HEAD_CATS = ['hair', 'eyes', 'mouth', 'ears', 'horns', 'head', 'halo', 'face'];
  const BACK_CATS = ['wings', 'tail'];

  function open(initial, done, opts = {}) {
    root = document.getElementById('creator');
    cfg = AV.sanitize(JSON.parse(JSON.stringify(initial || AV.DEFAULT)));
    start = JSON.parse(JSON.stringify(cfg));
    onDone = done; first = !!opts.first;
    root.innerHTML = `
      <div class="cr-box">
        <div class="cr-head">
          <h2>${first ? 'Create your character' : 'Wardrobe'}</h2>
          <div class="cr-actions">
            <button data-a="random" title="Random look">🎲 Random</button>
            <button data-a="reset" title="Undo all changes">↺ Reset</button>
            <button class="primary" data-a="done">${first ? 'Start ▶' : '✓ Done'}</button>
          </div>
        </div>
        <div class="cr-main">
          <div class="cr-left">
            <canvas id="crPrev" width="240" height="276"></canvas>
            <div class="cr-rot">
              <button data-a="rotl" title="Turn">⟲</button>
              <button data-a="walk" class="on" title="Walk animation">🚶</button>
              <button data-a="rotr" title="Turn">⟳</button>
            </div>
            <label class="cr-name">Name <input id="crName" maxlength="14" autocomplete="off" spellcheck="false"></label>
          </div>
          <div class="cr-right">
            <div class="cr-tabs"></div>
            <div class="cr-colors"></div>
            <div class="cr-grid"></div>
          </div>
        </div>
      </div>`;
    root.classList.add('show');
    root.querySelector('#crName').value = cfg.name;
    root.querySelector('#crName').addEventListener('input', e => { cfg.name = e.target.value.slice(0, 14) || 'Player'; });
    root.querySelector('.cr-head').addEventListener('click', onAction);
    root.querySelector('.cr-rot').addEventListener('click', onAction);
    buildTabs(); buildPanel();
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() {
    cancelAnimationFrame(raf);
    root.classList.remove('show');
    root.innerHTML = '';
  }
  function onAction(e) {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'random') { const n = cfg.name; cfg = AV.sanitize(AV.random()); cfg.name = n; buildPanel(); }
    if (a === 'reset') { cfg = JSON.parse(JSON.stringify(start)); root.querySelector('#crName').value = cfg.name; buildPanel(); }
    if (a === 'done') { const c = AV.sanitize(cfg); close(); onDone && onDone(c); }
    if (a === 'rotl') dirIdx = (dirIdx + 3) % 4;
    if (a === 'rotr') dirIdx = (dirIdx + 1) % 4;
    if (a === 'walk') { walking = !walking; b.classList.toggle('on', walking); }
  }
  function buildTabs() {
    const el = root.querySelector('.cr-tabs');
    el.innerHTML = AV.CATS.map((c, i) => `<button data-i="${i}" class="${i === catIdx ? 'on' : ''}"><span>${c.icon}</span>${c.label}</button>`).join('');
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      catIdx = +b.dataset.i;
      el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      buildPanel();
      if (BACK_CATS.includes(AV.CATS[catIdx].key)) dirIdx = 2; else if (dirIdx === 2) dirIdx = 0;
    };
  }
  function buildPanel() { buildColors(); buildGrid(); }
  function buildColors() {
    const cat = AV.CATS[catIdx], el = root.querySelector('.cr-colors');
    if (!cat.color) { el.innerHTML = '<span class="cr-hint">No colour for this one — pick a style below.</span>'; return; }
    const cur = cfg[cat.color];
    let h = `<span class="cr-lbl">${cat.colorLabel || 'Colour'}</span>`;
    h += cat.pal.map(c => `<button class="sw${c.toLowerCase() === String(cur).toLowerCase() ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
    h += `<label class="sw custom" title="Any colour"><input type="color" value="${cur}"><span>+</span></label>`;
    if (cat.key === 'body') h += `<label class="cr-check"><input type="checkbox" ${cfg.blush ? 'checked' : ''} data-k="blush"> Blush</label>`;
    if (cat.key === 'hair') h += `<button class="mini" data-match="1" title="Use hair colour for ears & tail">Match ears/tail</button>`;
    el.innerHTML = h;
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.match) { cfg.earsColor = cfg.hairColor; cfg.tailColor = cfg.hairColor; buildGrid(); return; }
      setColor(cat, b.dataset.c);
    };
    const inp = el.querySelector('input[type=color]');
    inp.oninput = () => setColor(cat, inp.value, true);
    const chk = el.querySelector('input[type=checkbox]');
    if (chk) chk.onchange = () => { cfg.blush = chk.checked ? 1 : 0; buildGrid(); };
  }
  function setColor(cat, c, fromPicker) {
    cfg[cat.color] = c;
    root.querySelectorAll('.cr-colors .sw').forEach(s => s.classList.toggle('on', s.dataset.c && s.dataset.c.toLowerCase() === c.toLowerCase()));
    if (!fromPicker) { const inp = root.querySelector('.cr-colors input[type=color]'); if (inp) inp.value = c; }
    // when a hidden option is chosen, colouring it should show something: auto-pick the first style
    if (cat.list[cfg[cat.key]] && cat.list[cfg[cat.key]].n === 'None' && cat.list.length > 1) { cfg[cat.key] = 1; }
    buildGrid();
  }
  function buildGrid() {
    const cat = AV.CATS[catIdx], el = root.querySelector('.cr-grid');
    el.innerHTML = '';
    cat.list.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'opt' + (cfg[cat.key] === i ? ' on' : '');
      const cv = document.createElement('canvas'); cv.width = 80; cv.height = 92;
      const c = Object.assign({}, cfg, { [cat.key]: i });
      drawThumb(cv, c, cat);
      b.appendChild(cv);
      const s = document.createElement('span'); s.textContent = o.n; b.appendChild(s);
      b.onclick = () => { cfg[cat.key] = i; el.querySelectorAll('.opt').forEach(x => x.classList.toggle('on', x === b)); };
      el.appendChild(b);
    });
    const n = el.querySelector('.cr-count') || document.createElement('div');
    n.className = 'cr-count'; n.textContent = cat.list.length + ' styles';
    el.prepend(n);
  }
  function drawThumb(cv, c, cat) {
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const dir = BACK_CATS.includes(cat.key) ? 1 : 0;
    const s = AV.sprite(c, dir, 0);
    if (HEAD_CATS.includes(cat.key)) ctx.drawImage(s, 7, 0, 26, 30, 1, 1, 78, 90);
    else ctx.drawImage(s, 0, 0, 40, 46, 0, 0, 80, 92);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = now - last; last = now;
    acc += dt;
    if (acc > 160) { acc = 0; fr = walking ? (fr + 1) % 4 : 0; }
    const cv = root.querySelector('#crPrev'); if (!cv) return;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(120, 246, 54, 12, 0, 0, Math.PI * 2); ctx.fill();
    AV.draw(ctx, cfg, 120, 250, DIRS[dirIdx], fr, 6);
  }
  return { open, isOpen: () => root && root.classList.contains('show') };
})();

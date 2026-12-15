(() => {
  "use strict";

  /* ---------- Edit these to change the typed tagline ---------- */
  const TAGLINES = [
    "I build things for the web.",
    "I make little games with JavaScript.",
    "I like cats, code and pixel art.",
    "Welcome to my corner of the internet.",
  ];

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme (remembered between visits) ---------- */
  const saved = localStorage.getItem("theme");
  if (saved) root.dataset.theme = saved;
  else if (window.matchMedia("(prefers-color-scheme: light)").matches) root.dataset.theme = "light";

  document.getElementById("themeToggle").addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Typing effect ---------- */
  const typed = document.getElementById("typed");
  if (reduceMotion) {
    typed.textContent = TAGLINES[0];
  } else {
    let line = 0, char = 0, deleting = false;
    const tick = () => {
      const text = TAGLINES[line];
      char += deleting ? -1 : 1;
      typed.textContent = text.slice(0, char);
      let delay = deleting ? 35 : 70;
      if (!deleting && char === text.length) { deleting = true; delay = 1800; }
      else if (deleting && char === 0) { deleting = false; line = (line + 1) % TAGLINES.length; delay = 400; }
      setTimeout(tick, delay);
    };
    setTimeout(tick, 600);
  }

  /* ---------- Scroll: progress bar, nav shadow, active link ---------- */
  const progress = document.querySelector(".progress");
  const nav = document.querySelector(".nav");
  const navLinks = [...document.querySelectorAll(".nav nav a")];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute("href")));

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
    nav.classList.toggle("scrolled", scrollY > 20);
    let current = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
    navLinks.forEach((a, i) => a.classList.toggle("active", i === current));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll + skill bars ---------- */
  document.querySelectorAll(".skill").forEach(s => {
    s.querySelector("span").dataset.pct = s.dataset.level + "%";
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("visible");
      e.target.querySelectorAll(".skill").forEach(s => {
        s.querySelector(".bar i").style.width = s.dataset.level + "%";
      });
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  /* ---------- Cursor glow ---------- */
  const glow = document.querySelector(".glow");
  addEventListener("pointermove", e => {
    glow.style.left = e.clientX + "px";
    glow.style.top = e.clientY + "px";
  }, { passive: true });

  /* ---------- 3D tilt on project cards ---------- */
  if (!reduceMotion) {
    document.querySelectorAll(".tilt").forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------- Avatar easter egg: click it for a burst of confetti ---------- */
  const avatar = document.getElementById("avatar");
  avatar.addEventListener("click", e => burst(e.clientX, e.clientY));

  /* ---------- Firefly / particle background ---------- */
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");
  let W, H, dpr, flies = [], sparks = [];
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, (W * H) / 16000));
    flies = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.8 + 0.6,
      phase: Math.random() * Math.PI * 2,
    }));
  }
  addEventListener("resize", resize);
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  resize();

  function burst(x, y) {
    const colors = ["#A8C686", "#C9A66B", "#FF8FC4", "#F3EBDD"];
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 5 + 2;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 1, c: colors[i % colors.length] });
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const light = root.dataset.theme === "light";
    const lineRGB = light ? "107,143,90" : "168,198,134";

    for (const f of flies) {
      // gentle push away from the cursor
      const dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 120 * 120) { const d = Math.sqrt(d2) || 1; f.vx += (dx / d) * 0.05; f.vy += (dy / d) * 0.05; }
      f.vx *= 0.985; f.vy *= 0.985;
      f.vx += (Math.random() - 0.5) * 0.02; f.vy += (Math.random() - 0.5) * 0.02;
      f.x += f.vx; f.y += f.vy;
      if (f.x < -10) f.x = W + 10; if (f.x > W + 10) f.x = -10;
      if (f.y < -10) f.y = H + 10; if (f.y > H + 10) f.y = -10;

      const pulse = 0.5 + 0.5 * Math.sin(t / 900 + f.phase);
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 6);
      g.addColorStop(0, light ? `rgba(201,166,107,${0.55 * pulse + 0.2})` : `rgba(232,240,170,${0.7 * pulse + 0.2})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 6, 0, Math.PI * 2); ctx.fill();
    }

    // faint links between nearby fireflies
    ctx.lineWidth = 1;
    for (let i = 0; i < flies.length; i++) {
      for (let j = i + 1; j < flies.length; j++) {
        const a = flies[i], b = flies[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) {
          ctx.strokeStyle = `rgba(${lineRGB},${(1 - d / 110) * 0.12})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }

    // confetti sparks
    sparks = sparks.filter(s => s.life > 0);
    for (const s of sparks) {
      s.vy += 0.15; s.x += s.vx; s.y += s.vy; s.life -= 0.015;
      ctx.globalAlpha = Math.max(s.life, 0);
      ctx.fillStyle = s.c;
      ctx.fillRect(s.x, s.y, 5, 5);
    }
    ctx.globalAlpha = 1;

    if (!reduceMotion) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

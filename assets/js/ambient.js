/* Ambient hero background.
   Personal   [data-ambient="watercolour"]: tapered colour ribbons drift along a flow field over soft
              watercolour washes, then slowly fade, like a page that keeps repainting itself.
   It pauses off-screen and in background tabs. With reduced motion it draws one still frame. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  function setup(host, make) {
    const cv = document.createElement('canvas');
    cv.className = 'ambient'; cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    const ctx = cv.getContext('2d');
    const env = { cv, ctx, w: 0, h: 0, colors: {}, host };
    const readColors = () => {
      const cs = getComputedStyle(root);
      env.colors = { ink: cs.getPropertyValue('--ink').trim(), lav: cs.getPropertyValue('--lav').trim(), lavInk: cs.getPropertyValue('--lav-ink').trim() };
    };
    const sim = make(env);
    const size = () => {
      const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      env.w = r.width; env.h = r.height;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      readColors(); sim.reset();
      if (calm) sim.still();
    };
    size();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 150); });
    new MutationObserver(() => { readColors(); sim.reset(); if (calm) sim.still(); })
      .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (calm) return;

    let visible = true, raf = 0, last = performance.now();
    const loop = (now) => {
      const dt = Math.min(now - last, 50); last = now;
      sim.frame(now, dt);
      raf = requestAnimationFrame(loop);
    };
    const run = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? run() : stop(); }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
    if (sim.pointer) host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect(); sim.pointer(e.clientX - r.left, e.clientY - r.top);
    }, { passive: true });
    run();
  }

  /* Small seeded random, so the drawing starts the same way on every visit */
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- Personal page: drifting graphite ---------- */
  /* Colour ribbons over soft watercolour washes. The palette borrows from the wolf sketch
     (blue, green, yellow, red) plus lavender and rose. Each ribbon keeps a short tail that is
     redrawn every frame, thick in the middle and tapering at both ends like a brush stroke,
     so nothing builds up on the page. The washes are blurred shapes drifting in CSS. */
  const PALETTE = {
    light: ['#5b8def', '#3fae7a', '#f0b93a', '#e8644d', '#9b85e6', '#e58fb6'],
    dark: ['#7ea6ff', '#5fd09a', '#ffd166', '#ff8a70', '#b6a3f6', '#f5a3c7'],
  };
  const watercolour = (env) => {
    const { ctx, host } = env;
    const washes = [[4, 0.62, 0.18, 260], [0, 0.82, 0.65, 300], [5, 0.95, 0.12, 220], [2, 0.5, 0.85, 240]];
    washes.forEach(([c, x, y, s], i) => {
      const d = document.createElement('div');
      d.className = 'wash'; d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `--c:${c};left:${x * 100}%;top:${y * 100}%;width:${s}px;height:${s * 0.8}px;animation-delay:${-i * 5}s;animation-duration:${22 + i * 5}s`;
      host.prepend(d);
    });
    const paintWashes = () => host.querySelectorAll('.wash').forEach((d) => { d.style.background = `radial-gradient(closest-side, ${pal()[d.style.getPropertyValue('--c')]}, transparent)`; });

    let ribbons = [], r = rng(11);
    const TAIL = 150;
    const dark = () => root.dataset.theme === 'dark';
    const pal = () => PALETTE[dark() ? 'dark' : 'light'];
    const field = (x, y, t) =>
      (Math.sin(x * 0.0019 + t * 0.00005) + Math.cos(y * 0.0031 - t * 0.00004) + Math.sin((x - y) * 0.0009 + t * 0.00003)) * 1.1;
    const spawn = (p = {}) => Object.assign(p, {
      x: env.w * (0.35 + r() * 0.65), y: r() * env.h, pts: [], life: 520 + r() * 420, age: 0,
      w: 2 + r() * 3.5, c: Math.floor(r() * 6), speed: 0.9 + r() * 0.6,
    });
    const reset = () => {
      r = rng(11); paintWashes();
      const n = Math.round(Math.min(14, Math.max(5, env.w / 100)));
      ribbons = Array.from({ length: n }, () => spawn());
      ribbons.forEach((p) => { const k = Math.floor(r() * 200); for (let i = 0; i < k; i++) advance(p, i * 16); });
    };
    const advance = (p, t) => {
      if (p.age < p.life) {
        const a = field(p.x, p.y, t);
        p.x += Math.cos(a) * p.speed * 1.5; p.y += Math.sin(a) * p.speed * 1.5;
        p.pts.push(p.x, p.y);
      }
      if (p.pts.length > TAIL * 2 || (p.age >= p.life && p.pts.length)) p.pts.splice(0, p.age >= p.life ? 4 : 2);
      p.age++;
      if (p.age >= p.life && !p.pts.length) spawn(p);
    };
    const draw = () => {
      ctx.clearRect(0, 0, env.w, env.h);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const colours = pal(), a0 = dark() ? 0.5 : 0.42;
      for (const p of ribbons) {
        const n = p.pts.length / 2; if (n < 2) continue;
        const grow = Math.min(1, p.age / 60);
        ctx.strokeStyle = colours[p.c];
        for (let i = 1; i < n; i++) {
          const f = i / (n - 1), taper = Math.sin(Math.PI * f);        // thin at both ends
          ctx.globalAlpha = a0 * (0.25 + 0.75 * f) * grow;
          ctx.lineWidth = 0.4 + p.w * taper;
          ctx.beginPath(); ctx.moveTo(p.pts[2 * i - 2], p.pts[2 * i - 1]); ctx.lineTo(p.pts[2 * i], p.pts[2 * i + 1]); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    const frame = (now) => { for (const p of ribbons) advance(p, now); draw(); };
    const still = () => { reset(); draw(); };
    return { reset, frame, still };
  };

  const kinds = { watercolour };
  document.querySelectorAll('[data-ambient]').forEach((el) => kinds[el.dataset.ambient] && setup(el, kinds[el.dataset.ambient]));
})();

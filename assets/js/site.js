(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');

  /* Theme: saved choice, else system preference */
  const toggle = document.querySelector('.theme-toggle');
  const setTheme = (t) => {
    root.dataset.theme = t;
    // S² tab icon: dark tile on the light theme, lavender tile on the dark theme
    const fav = document.getElementById('favicon');
    if (fav) fav.href = `assets/favicon-${t === 'dark' ? 'dark' : 'light'}.svg?v=3`;
    if (toggle) toggle.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  };
  setTheme(root.dataset.theme || 'light');
  toggle?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* Entrance */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

  /* Header border once scrolled */
  const header = document.querySelector('.site-header');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* News: filters + show all */
  const news = document.querySelector('[data-news]');
  if (news) {
    const LIMIT = 6;
    const items = [...news.querySelectorAll('.news-item')];
    const years = [...news.querySelectorAll('.news-year')];
    const more = news.querySelector('[data-news-more]');
    const filters = [...news.querySelectorAll('.filter')];
    let type = 'all';
    let expanded = false;

    filters.forEach((btn) => {
      const t = btn.dataset.filter;
      const n = t === 'all' ? items.length : items.filter((i) => i.dataset.type === t).length;
      btn.querySelector('.count').textContent = n;
    });

    const render = (animateFrom = Infinity) => {
      const matching = items.filter((i) => type === 'all' || i.dataset.type === type);
      items.forEach((i) => { i.hidden = true; i.classList.remove('is-new'); });
      matching.forEach((i, idx) => {
        const show = expanded || idx < LIMIT;
        i.hidden = !show;
        if (show && idx >= animateFrom) { i.style.setProperty('--d', idx - animateFrom); i.classList.add('is-new'); }
      });
      years.forEach((y) => { y.hidden = !y.querySelector('.news-item:not([hidden])'); });
      const extra = matching.length - LIMIT;
      more.hidden = extra <= 0;
      more.setAttribute('aria-expanded', String(expanded));
      more.querySelector('span').textContent = expanded ? 'Show fewer' : `Show all (${matching.length})`;
    };

    filters.forEach((btn) => btn.addEventListener('click', () => {
      type = btn.dataset.filter;
      filters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      render(0);
    }));
    more.addEventListener('click', () => {
      expanded = !expanded;
      render(expanded ? LIMIT : Infinity);
      if (!expanded) news.closest('section')?.scrollIntoView({ block: 'start' });
    });
    render();
  }

  /* BibTeX copy */
  document.querySelectorAll('.copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.parentElement.querySelector('pre').textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
        btn.classList.add('done');
        setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1600);
      } catch (e) {
        btn.textContent = 'Select and copy';
      }
    });
  });

  /* Paper figure stacks: hover steps through, tap/click/Enter advances */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.slides').forEach((stack) => {
    const slides = [...stack.querySelectorAll('.slide')];
    const dots = [...stack.querySelectorAll('.dots i')];
    const n = slides.length;
    let i = 0, timer = null;
    const show = (k) => {
      i = (k + n) % n;
      slides.forEach((s, idx) => s.classList.toggle('is-active', idx === i));
      dots.forEach((d, idx) => d.classList.toggle('on', idx === i));
      stack.setAttribute('aria-label', `Figure ${i + 1} of ${n} from the ${stack.dataset.paper} paper: ${slides[i].alt} Show next figure.`);
    };
    show(0);
    if (n < 2) return;
    stack.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      slides.forEach((s) => { s.loading = 'eager'; });
      show(i + 1);
      if (!calm) timer = setInterval(() => show(i + 1), 1600);
    });
    stack.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearInterval(timer); timer = null;
      show(0);
    });
    stack.addEventListener('click', (e) => {
      if (e.pointerType === 'mouse' || (e.detail > 0 && timer)) { clearInterval(timer); timer = null; }
      show(i + 1);
    });
  });

  /* Cursor: a dot that sticks to the pointer and a springy ring that chases it, squashing and
     stretching with speed. It becomes a caret over text, swells over links, says "next"
     over figures and sketches, tugs buttons towards it, and pops a little burst on click.
     Mouse only; off under reduced motion, where the normal cursor stays. */
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !calm) {
    const cur = document.createElement('div');
    cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<div class="cursor-pos"><div class="cursor-stretch"><div class="cursor-ring"></div></div><span class="cursor-label"></span></div><div class="cursor-dot"></div>';
    const pencil = document.body.dataset.cursor === 'pencil';
    if (pencil) {
      cur.classList.add('is-pencil');
      cur.querySelector('.cursor-dot').innerHTML = `<svg class="pencil" viewBox="0 0 12 44" width="12" height="44">
        <rect x="1" y="0.5" width="10" height="6" rx="2" class="p-eraser"/>
        <rect x="1" y="6.5" width="10" height="3" class="p-ferrule"/>
        <path d="M1 9.5h10v22H1z" class="p-body"/><path d="M4.4 9.5h3.2v22H4.4z" class="p-stripe"/>
        <path d="M1 31.5h10L6 43.5z" class="p-wood"/><path d="M4.2 39.2h3.6L6 43.5z" class="p-tip"/>
      </svg>`;
    }
    document.body.append(cur);
    const pos = cur.querySelector('.cursor-pos'), stretch = cur.querySelector('.cursor-stretch');
    const dot = cur.querySelector('.cursor-dot'), label = cur.querySelector('.cursor-label');
    let x = -100, y = -100, vx = 0, vy = 0, tx = -100, ty = -100, running = false;
    const step = () => {
      vx = (vx + (tx - x) * 0.2) * 0.62; vy = (vy + (ty - y) * 0.2) * 0.62;   // spring with a little overshoot
      x += vx; y += vy;
      const speed = Math.hypot(vx, vy), still = cur.classList.contains('is-text') || cur.classList.contains('has-label');
      const s = still ? 0 : Math.min(speed / 45, 0.38);
      pos.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (pencil) dot.style.setProperty('--tilt', `${Math.max(-14, Math.min(14, vx * 1.2))}deg`);
      stretch.style.transform = still ? 'none' : `rotate(${Math.atan2(vy, vx)}rad) scale(${1 + s}, ${1 - s * 0.6})`;
      if (speed > 0.05 || Math.abs(tx - x) + Math.abs(ty - y) > 0.3) requestAnimationFrame(step); else running = false;
    };
    const wake = () => { if (!running) { running = true; requestAnimationFrame(step); } };

    const magnets = 'header nav a, .contact a, .theme-toggle, .btn-ghost, .filters button, .pub-links a, .pub-links button';
    let magnet = null;
    const release = () => { if (magnet) { magnet.style.translate = ''; magnet = null; } };

    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      if (!cur.classList.contains('is-on')) { x = tx; y = ty; cur.classList.add('is-on'); root.classList.add('has-cursor'); }
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
        magnet.style.translate = `${dx * 0.18}px ${dy * 0.28}px`;
      }
      wake();
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const text = t.closest('.slides') ? 'next' : '';
      const link = !text && t.closest('a, button, summary, label, [role="button"]');
      const reading = !text && !link && t.closest('p, h1, h2, h3, li, figcaption, time, .detail, .where, .what, .authors, .venue');
      cur.classList.toggle('has-label', !!text);
      cur.classList.toggle('is-link', !!link);
      cur.classList.toggle('is-text', !!reading);
      if (text) label.textContent = text;
      const m = t.closest(magnets);
      if (m !== magnet) { release(); magnet = m; }
    });
    document.documentElement.addEventListener('pointerleave', () => { cur.classList.remove('is-on'); release(); });

    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      cur.classList.add('is-down');
      const b = document.createElement('div'); // burst
      b.className = 'cursor-burst';
      b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
      b.innerHTML = '<i class="ripple"></i>' + Array.from({ length: 8 }, (_, i) => `<i class="spark" style="--a:${i * 45 + Math.random() * 20 - 10}deg;--d:${22 + Math.random() * 16}px"></i>`).join('');
      cur.append(b);
      setTimeout(() => b.remove(), 760);
    });
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
  }

  /* Personal page: a faint graphite line follows the pointer across the hero, then fades */
  const sketchHero = document.querySelector('[data-sketch-trail]');
  if (sketchHero && finePointer && !calm) {
    const cv = document.createElement('canvas');
    cv.className = 'sketch-trail'; cv.setAttribute('aria-hidden', 'true');
    sketchHero.prepend(cv);
    const ctx = cv.getContext('2d');
    const pts = []; const LIFE = 900; let drawing = false;
    const size = () => { const r = sketchHero.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
    const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1b1828';
    const draw = () => {
      const now = performance.now();
      while (pts.length && now - pts[0].t > LIFE) pts.shift();
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = ink(); ctx.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], age = (now - b.t) / LIFE;
        ctx.globalAlpha = 0.28 * (1 - age);
        ctx.lineWidth = 1.4 + b.w;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + b.j, b.y - b.j); ctx.stroke();
      }
      if (pts.length) requestAnimationFrame(draw); else drawing = false;
    };
    sketchHero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = sketchHero.getBoundingClientRect();
      pts.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), w: Math.random() * 0.8, j: (Math.random() - 0.5) * 0.8 });
      if (!drawing) { drawing = true; requestAnimationFrame(draw); }
    });
  }

  /* Gallery lightbox: an album on a ring. The sketches sit on an imaginary circle; "next" turns it,
     so the front sketch glides back and to the side while its neighbour swings forward. */
  const box = document.querySelector('.lightbox');
  if (box) {
    const ring = box.querySelector('.ring'), cap = box.querySelector('p'), count = box.querySelector('.count');
    const items = [...document.querySelectorAll('.art button')];
    const n = items.length;
    const cards = items.map((b, i) => {
      const src = b.querySelector('img'), card = document.createElement('div'), img = document.createElement('img');
      card.className = 'card'; img.alt = src.alt; card.dataset.full = src.dataset.full || ''; img.decoding = 'async';
      card.appendChild(img);
      card.addEventListener('click', (e) => { e.stopPropagation(); if (i !== at) show(i); });
      ring.appendChild(card); return card;
    });
    let at = 0;
    const narrow = () => innerWidth < 640;
    const place = () => {
      cards.forEach((img, i) => {
        let o = ((i - at) % n + n) % n; if (o > n / 2) o -= n;          // shortest way round the circle
        const d = Math.abs(o), s = Math.sign(o), step = narrow() ? 62 : 54;
        img.style.transform = `translate(-50%, -50%) translateX(${s * Math.min(d, 2) * step}%) translateZ(${-d * 380}px) rotateY(${-s * Math.min(d, 2) * 34}deg) scale(${d === 0 ? 1 : 0.8})`;
        img.style.opacity = d === 0 ? 1 : d === 1 ? (calm ? 0 : 0.18) : 0;   // side sketches sink into the dark
        img.style.zIndex = String(10 - d);
        img.style.pointerEvents = d <= 1 ? 'auto' : 'none';
        img.classList.toggle('is-front', d === 0);
        img.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      });
    };
    const load = (i) => { const c = cards[(i + n) % n], im = c.querySelector('img'), s = items[(i + n) % n].querySelector('img'); if (!im.getAttribute('src')) im.src = s.currentSrc || s.src; if (c.dataset.full) { const hi = new Image(); hi.onload = () => { im.src = hi.src; }; hi.src = c.dataset.full; c.dataset.full = ''; } };
    const show = (i) => {
      at = ((i % n) + n) % n;
      [at, at - 1, at + 1, at + 2, at - 2].forEach(load);
      place();
      cap.textContent = items[at].closest('figure').querySelector('figcaption')?.textContent.trim() || '';
      if (count) count.textContent = `${at + 1} / ${n}`;
    };
    items.forEach((b, i) => b.addEventListener('click', () => {
      cards.forEach((c) => { c.style.transition = 'none'; });           // open straight onto the clicked sketch
      show(i); box.showModal(); ring.offsetWidth; cards.forEach((c) => { c.style.transition = ''; });
      root.classList.add('album-open');   // the album sits in the top layer: use the normal pointer there
    }));
    box.querySelector('.prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.next').addEventListener('click', () => show(at + 1));
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(at - 1); }
    });
    addEventListener('resize', () => { if (box.open) place(); });
    let x0 = null;                                     // swipe on phones
    box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); x0 = null; });
    box.querySelector('.close').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box || e.target === ring) box.close(); });
    box.addEventListener('close', () => root.classList.remove('album-open'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.open) { e.preventDefault(); box.close(); } });
  }
})();

/* Tibet Snow · motion */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // Reduce Motion only drops smooth scrolling here; scroll-driven animation stays
  // because it follows the reader's own scrolling. ?static turns everything off.
  const forceStatic = new URLSearchParams(location.search).has('static');
  if (forceStatic || !window.gsap || !window.ScrollTrigger) {
    root.classList.add('no-motion');
    initCompare(false);
    return;
  }

  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // anchor links
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const el = id.length > 1 && $(id);
      if (!el) return;
      e.preventDefault();
      lenis ? lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // nav hides on the way down, returns on the way up
  const nav = $('#nav');
  let lastY = 0;
  const onScroll = (y) => {
    nav.classList.toggle('is-hidden', y > lastY && y > 240);
    lastY = y;
  };
  lenis ? lenis.on('scroll', (l) => onScroll(l.scroll)) : addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  initSnow();
  document.fonts.ready.then(init);

  function init() {
    hero();
    marquee();
    reveals();
    story();
    legacy();
    initCompare(true);
    identity();
    box();
    jar();
    generations();
    voices();
    campaign();
    footer();
    ScrollTrigger.refresh();
  }

  /* ---------- helpers ---------- */
  function drawable(path) {
    const len = path.getTotalLength();
    gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    return len;
  }
  function splitLines(el) {
    if (!window.SplitText) return [el];
    const s = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
    return s.lines;
  }

  /* ---------- hero ---------- */
  function hero() {
    const rings = $$('.hero-rings circle');
    rings.forEach(drawable);

    const tagChars = window.SplitText
      ? SplitText.create('.hero-tag', { type: 'chars', mask: 'chars' }).chars
      : [$('.hero-tag')];

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero-sun', { yPercent: 70, duration: 2.2, ease: 'power3.out' }, 0)
      .to(rings, { strokeDashoffset: 0, duration: 2.4, stagger: 0.18, ease: 'power2.inOut' }, 0)
      .from('.hero-hill', { yPercent: 60, duration: 1.8 }, 0.1)
      .from('.hero-mountain', { yPercent: 55, duration: 1.8 }, 0.25)
      .from('.hero-trees', { yPercent: 80, opacity: 0, duration: 1.4 }, 0.6)
      .from('.hero-logo', { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 12, scale: 1.08, duration: 1.6 }, 0.45)
      .from('.hero-kicker', { opacity: 0, y: 14, duration: 1 }, 0.9)
      .from(tagChars, { yPercent: 110, duration: 1, stagger: 0.025 }, 1.0)
      .from('.hero-sub', { opacity: 0, y: 14, duration: 1 }, 1.35)
      .from('.hero-stars .hs', { scale: 0, rotation: -90, duration: 1.2, stagger: 0.12, ease: 'back.out(2)' }, 1.2)
      .from('.scroll-cue', { opacity: 0, duration: 1 }, 1.6);

    // stars twinkle
    $$('.hero-stars .hs').forEach((s, i) => {
      gsap.to(s, { scale: 0.55, opacity: 0.6, duration: 1.4 + i * 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 2.5 + i * 0.3 });
    });

    const st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero-sun', { yPercent: 45, ease: 'none', scrollTrigger: st });
    gsap.to('.hero-rings', { rotation: 25, yPercent: 10, ease: 'none', scrollTrigger: st });
    gsap.to('.hero-copy', { yPercent: -22, opacity: 0.1, ease: 'none', scrollTrigger: st });
    gsap.to('.hero-mountain', { yPercent: -10, ease: 'none', scrollTrigger: st });
    gsap.to('.hero-hill', { yPercent: 8, ease: 'none', scrollTrigger: st });
  }

  /* ---------- snow ---------- */
  function initSnow() {
    const c = $('#snow');
    if (!c) return;
    const ctx = c.getContext('2d');
    let w, h, dpr, flakes = [], running = true, raf;
    const make = (fresh) => ({
      x: Math.random() * w,
      y: fresh ? Math.random() * h : -10,
      r: 0.6 + Math.random() * 2.2,
      s: 0.25 + Math.random() * 0.9,
      d: Math.random() * Math.PI * 2,
      a: 0.35 + Math.random() * 0.55,
    });
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(160, w / 9));
      flakes = Array.from({ length: n }, () => make(true));
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.d += 0.01;
        f.y += f.s;
        f.x += Math.sin(f.d) * 0.35;
        if (f.y > h + 5) Object.assign(f, make(false));
        ctx.globalAlpha = f.a;
        ctx.fillStyle = '#f8f0de';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(tick);
    };
    size();
    addEventListener('resize', size);
    new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (running) tick();
    }).observe(c);
  }

  /* ---------- marquee ---------- */
  function marquee() {
    const track = $('.marquee-track');
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    let boost = gsap.quickTo(loop, 'timeScale', { duration: 0.6, ease: 'power2.out' });
    ScrollTrigger.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onUpdate: (s) => {
        const v = s.getVelocity() / 300;
        boost(gsap.utils.clamp(-6, 6, 1 + Math.abs(v)) * (v < 0 ? -1 : 1));
      },
    });
    setInterval(() => boost(loop.timeScale() < 0 ? -1 : 1), 400);
  }

  /* ---------- generic reveals ---------- */
  function reveals() {
    $$('[data-reveal]').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('.split-in').forEach((el) => {
      const lines = splitLines(el);
      gsap.from(lines, { yPercent: 105, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    $$('[data-speed]').forEach((el) => {
      const sp = parseFloat(el.dataset.speed);
      gsap.to(el, { y: () => sp * -innerHeight, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    });
  }

  /* ---------- story ---------- */
  function story() {
    const ft = $('.fill-text');
    if (window.SplitText) {
      const s = SplitText.create(ft, { type: 'words', wordsClass: 'w' });
      gsap.to(s.words, {
        color: '#1a1d4d', stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: ft, start: 'top 80%', end: 'bottom 45%', scrub: true },
      });
    }
    gsap.to('.badge', { rotation: 300, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.gold-disc', { scale: 0.4, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.story-visual', start: 'top 80%' } });
    gsap.from('.story-visual .photo-frame', { rotation: -10, yPercent: 20, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.story-visual', start: 'top 80%' } });
    gsap.from('.story .st', { scale: 0, rotation: -120, duration: 1.2, stagger: 0.12, ease: 'back.out(2.2)', scrollTrigger: { trigger: '.story-visual', start: 'top 70%' } });
    gsap.from('.jingle span', { xPercent: -8, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.jingle', start: 'top 90%' } });
  }

  /* ---------- legacy: horizontal scroll ---------- */
  function legacy() {
    const sec = $('.legacy');
    const track = $('.legacy-track');
    const dist = () => track.scrollWidth - innerWidth;
    const bars = $$('.legacy-progress span');

    const h = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: sec, pin: true, scrub: 1, start: 'top top',
        end: () => '+=' + dist(),
        invalidateOnRefresh: true,
        onUpdate: (s) => {
          bars.forEach((b, i) => {
            const f = gsap.utils.clamp(0, 1, s.progress * bars.length - i) * 100;
            b.style.background = `linear-gradient(90deg, var(--c) ${f}%, transparent ${f}%)`;
          });
        },
      },
    });

    $$('.panel').forEach((p) => {
      const yb = $('.year-bg', p);
      if (yb) gsap.fromTo(yb, { xPercent: 20 }, { xPercent: -25, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: h, start: 'left right', end: 'right left', scrub: true } });
      $$('.ad', p).forEach((ad, i) => {
        gsap.from(ad, { yPercent: 30 + i * 12, rotation: (i % 2 ? 10 : -10), opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: p, containerAnimation: h, start: 'left 85%', end: 'left 25%', scrub: true } });
      });
      const copy = $('.panel-copy', p);
      if (copy) gsap.from(copy.children, { x: 80, opacity: 0, stagger: 0.08, ease: 'power2.out', scrollTrigger: { trigger: p, containerAnimation: h, start: 'left 75%', end: 'left 30%', scrub: true } });
    });
  }

  /* ---------- compare slider ---------- */
  function initCompare(animate) {
    const box = $('#compare');
    if (!box) return;
    let dragging = false;
    const set = (pct) => box.style.setProperty('--pos', pct + '%');
    const fromEvent = (e) => {
      const r = box.getBoundingClientRect();
      set(Math.min(97, Math.max(3, ((e.clientX - r.left) / r.width) * 100)));
    };
    box.addEventListener('pointerdown', (e) => { dragging = true; box.setPointerCapture(e.pointerId); fromEvent(e); });
    box.addEventListener('pointermove', (e) => dragging && fromEvent(e));
    box.addEventListener('pointerup', () => (dragging = false));
    box.addEventListener('pointercancel', () => (dragging = false));
    $('.compare-handle', box).addEventListener('keydown', (e) => {
      const cur = parseFloat(getComputedStyle(box).getPropertyValue('--pos')) || 50;
      if (e.key === 'ArrowLeft') set(Math.max(3, cur - 5));
      if (e.key === 'ArrowRight') set(Math.min(97, cur + 5));
    });
    if (animate) {
      const o = { p: 94 };
      set(94);
      gsap.to(o, {
        p: 50, duration: 2.2, ease: 'expo.inOut',
        onUpdate: () => !dragging && set(o.p),
        scrollTrigger: { trigger: box, start: 'top 70%' },
      });
    }
  }

  function identity() {
    gsap.from('.anatomy li', { y: 50, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.anatomy', start: 'top 88%' } });
  }

  /* ---------- the box ---------- */
  function box() {
    const b = $('#box3d');
    const steps = $$('.box-step');
    const OFF = -22;
    gsap.set(b, { rotationX: -12, rotationY: OFF });
    let cur = 0;
    const show = (i) => {
      if (i === cur) return;
      const prev = steps[cur], next = steps[i];
      const dir = i > cur ? 1 : -1;
      cur = i;
      gsap.killTweensOf([prev, next]);
      gsap.to(prev, { autoAlpha: 0, y: -30 * dir, duration: 0.35, ease: 'power2.in' });
      gsap.fromTo(next, { autoAlpha: 0, y: 40 * dir }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', delay: 0.15 });
      steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    };
    steps.forEach((s, k) => gsap.set(s, { autoAlpha: k === 0 ? 1 : 0 }));

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.boxsec', pin: '.box-stage', start: 'top top', end: '+=320%', scrub: 1,
        onUpdate: () => {
          const ry = gsap.getProperty(b, 'rotationY');
          const idx = gsap.utils.clamp(0, 3, Math.round((OFF - ry) / 90));
          show(idx);
        },
      },
    });
    tl.to({}, { duration: 0.4 });
    for (let i = 1; i <= 3; i++) {
      tl.to(b, { rotationY: OFF - 90 * i, duration: 1, ease: 'power2.inOut' })
        .to(b, { rotationX: i % 2 ? -18 : -8, duration: 0.5, ease: 'sine.inOut' }, '<')
        .to({}, { duration: 0.45 });
    }
    gsap.fromTo('.box-glow', { scale: 0.75 }, { scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.boxsec', start: 'top 80%', end: '+=320%', scrub: true } });
    gsap.to(b, { y: -14, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  /* ---------- jar ---------- */
  function jar() {
    gsap.from('.ingredients li', { scale: 0.6, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'back.out(2)', scrollTrigger: { trigger: '.ingredients', start: 'top 88%' } });
    $$('.count').forEach((el) => {
      const to = +el.dataset.to;
      const o = { v: to > 1000 ? 1900 : 0 };
      el.textContent = o.v;
      gsap.to(o, {
        v: to, duration: 1.8, ease: 'expo.out',
        onUpdate: () => (el.textContent = Math.round(o.v)),
        scrollTrigger: { trigger: el, start: 'top 92%' },
      });
    });
    gsap.from('.jar-disc', { scale: 0.3, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.jar-visual', start: 'top 80%' } });
    gsap.from('.jar-photo', { rotation: 14, yPercent: 25, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.jar-visual', start: 'top 80%' } });
    gsap.to('.sp1', { rotation: 180, scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.jar', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.value', {
      y: 120, rotation: (i) => [-5, 3, -2, 4][i], opacity: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: '.values', start: 'top 85%' },
    });
  }

  /* ---------- generations ---------- */
  function generations() {
    const waves = $$('.gens-waves path');
    waves.forEach(drawable);
    const items = $$('.gen-steps li');
    const mm = gsap.matchMedia();

    mm.add('(min-width: 861px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.gens', pin: true, start: 'top top', end: '+=180%', scrub: 1,
          onUpdate: (s) => items.forEach((li, i) => li.classList.toggle('is-on', s.progress > 0.22 + i * 0.22)),
        },
      });
      tl.to(waves, { strokeDashoffset: 0, duration: 1, stagger: 0.15, ease: 'none' }, 0)
        .from('.gens-portrait img', { scale: 0.82, rotation: -6, yPercent: 8, duration: 1, ease: 'power2.out' }, 0)
        .to('.gens-portrait img', { yPercent: -4, duration: 1 }, 1);
      return () => items.forEach((li) => li.classList.remove('is-on'));
    });
    mm.add('(max-width: 860px)', () => {
      gsap.to(waves, { strokeDashoffset: 0, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.gens', start: 'top 80%', end: 'bottom 60%', scrub: true } });
      gsap.from('.gens-portrait img', { scale: 0.8, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.gens-portrait', start: 'top 85%' } });
    });
  }

  /* ---------- voices ---------- */
  function voices() {
    $$('.bubble').forEach((bub, i) => {
      gsap.from(bub, {
        scale: 0.85, rotation: i % 2 ? 4 : -4, opacity: 0, duration: 1.2, ease: 'expo.out',
        transformOrigin: i % 2 ? '85% 100%' : '15% 100%',
        scrollTrigger: { trigger: bub, start: 'top 90%' },
      });
    });
  }

  /* ---------- campaign ---------- */
  function campaign() {
    gsap.fromTo('.hashtag span', { xPercent: 8 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: '.campaign', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.post', { y: 140, rotation: (i) => [-6, 2, 6][i], opacity: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.posts', start: 'top 85%' } });
  }

  /* ---------- footer ---------- */
  function footer() {
    gsap.from('.fl-mtn', { yPercent: 45, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.from('.fl-trees', { yPercent: 70, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    const lines = splitLines($('.foot-big'));
    gsap.from(lines, { yPercent: 105, stagger: 0.1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.foot-big', start: 'top 88%' } });
    gsap.from('.foot-palace', { rotation: 12, y: 80, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.foot-palace', start: 'top 90%' } });
  }
})();

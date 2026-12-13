/* Tibet Snow · motion */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // Reduce Motion only drops smooth scrolling here; scroll-driven animation stays
  // because it follows the reader's own scrolling. ?static turns everything off.
  const forceStatic = new URLSearchParams(location.search).has('static');
  const motion = !forceStatic && window.gsap && window.ScrollTrigger;
  if (!motion) {
    root.classList.add('no-motion');
    initCompare(false);
    initMenu(false);
    initOrder(false);
    initSpinBox(false);
    return;
  }

  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []));

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // same-page anchor links scroll smoothly; links to other pages navigate normally
  const samePage = (u) => u.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
  const goTo = (el, opts = {}) => (lenis ? lenis.scrollTo(el, { duration: 1.6, ...opts }) : el.scrollIntoView({ behavior: 'smooth' }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const u = new URL(a.href, location.href);
    if (!samePage(u) || u.hash.length < 2) return;
    const el = $(u.hash);
    if (!el) return;
    e.preventDefault();
    if (root.classList.contains('menu-open')) closeMenu(() => goTo(el, { immediate: false }));
    else goTo(el);
  });

  // nav hides on the way down, returns on the way up
  const nav = $('#nav');
  let lastY = 0;
  const onScroll = (y) => {
    if (!root.classList.contains('menu-open')) nav.classList.toggle('is-hidden', y > lastY && y > 240);
    lastY = y;
  };
  lenis ? lenis.on('scroll', (l) => onScroll(l.scroll)) : addEventListener('scroll', () => onScroll(scrollY), { passive: true });

  initSnow();
  document.fonts.ready.then(init);

  initMenu(true);
  initOrder(true);

  function init() {
    [hero, marquee, reveals, story, legacy, () => initCompare(true), identity, box, jar,
     generations, voices, campaign, ctaBand, product, () => initSpinBox(true), orderMotion, footer]
      .forEach((fn) => { try { fn(); } catch (err) { console.warn(err); } });
    ScrollTrigger.refresh();
    // arriving from another page with #section: jump there once pins are measured
    if (location.hash.length > 1 && $(location.hash)) {
      requestAnimationFrame(() => goTo($(location.hash), { immediate: true }));
    }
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
    if (!$('.hero')) return;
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
    $$('.marquee').forEach((m) => {
      const loop = gsap.to($('.marquee-track', m), { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      const boost = gsap.quickTo(loop, 'timeScale', { duration: 0.6, ease: 'power2.out' });
      ScrollTrigger.create({
        trigger: m, start: 'top bottom', end: 'bottom top',
        onUpdate: (s) => {
          const v = s.getVelocity() / 300;
          boost(gsap.utils.clamp(-6, 6, 1 + Math.abs(v)) * (v < 0 ? -1 : 1));
        },
      });
      setInterval(() => boost(loop.timeScale() < 0 ? -1 : 1), 400);
    });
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
    if (!$('.fill-text')) return;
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
    if (!sec) return;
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
    if (!$('.anatomy')) return;
    gsap.from('.anatomy li', { y: 50, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.anatomy', start: 'top 88%' } });
  }

  /* ---------- the box ---------- */
  function box() {
    const b = $('#box3d');
    if (!b) return;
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
    if (!$('.jar')) return;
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
    if (!$('.gens')) return;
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
    if (!$('.campaign')) return;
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
  /* =================================================================
     MENU (works with or without GSAP)
     ================================================================= */
  var menuEl, menuTl, menuBtn;
  function initMenu(withMotion) {
    menuBtn = $('.menu-btn');
    if (!menuBtn) return;
    const links = [
      ['index.html', 'Home'],
      ['product.html', 'The cream'],
      ['index.html#story', 'Our story'],
      ['index.html#legacy', 'Since 1956'],
      ['index.html#box', 'The box'],
      ['order.html', 'Order now', 'ml-order'],
    ];
    const here = location.pathname.split('/').pop() || 'index.html';
    menuEl = document.createElement('div');
    menuEl.className = 'menu';
    menuEl.id = 'menu';
    menuEl.setAttribute('aria-hidden', 'true');
    menuEl.innerHTML = `
      <div class="menu-bg"></div>
      <svg class="menu-rings" viewBox="0 0 800 800" aria-hidden="true"><circle cx="400" cy="400" r="390"/><circle cx="400" cy="400" r="300"/><circle cx="400" cy="400" r="210"/></svg>
      <div class="menu-inner">
        <nav aria-label="Menu"><ol class="menu-links">
          ${links.map(([href, label, cls], i) => `<li><a href="${href}" class="${cls || ''}${href === here ? ' is-current' : ''}"><b>0${i + 1}</b><span>${label}</span></a></li>`).join('')}
        </ol></nav>
        <aside class="menu-side">
          <img src="assets/lady.png" alt="">
          <p class="menu-tag">Bharosa har daur ka</p>
          <p class="menu-ur" lang="ur" dir="rtl">بھروسہ ہر دور کا</p>
          <p class="menu-meta">Kohinoor Chemical Co. · Karachi · Since 1956</p>
        </aside>
      </div>
      <img class="menu-mtn" src="assets/mountain-indigo.png" alt="" aria-hidden="true">`;
    document.body.appendChild(menuEl);

    if (withMotion) {
      menuTl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
        .set(menuEl, { visibility: 'visible' })
        .fromTo('.menu-bg', { clipPath: 'circle(0% at var(--mx) var(--my))' }, { clipPath: 'circle(150% at var(--mx) var(--my))', duration: 0.9, ease: 'power4.inOut' })
        .from('.menu-rings', { scale: 0.6, opacity: 0, duration: 1.2 }, 0.3)
        .fromTo('.menu-links a', { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.05 }, 0.38)
        .from('.menu-side > *', { y: 30, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.5)
        .from('.menu-mtn', { yPercent: 70, duration: 1.1 }, 0.4);
      menuTl.eventCallback('onReverseComplete', () => {
        gsap.set(menuEl, { visibility: 'hidden' });
        menuDone && menuDone();
        menuDone = null;
      });
    }

    menuBtn.addEventListener('click', () => (root.classList.contains('menu-open') ? closeMenu() : openMenu()));
    addEventListener('keydown', (e) => e.key === 'Escape' && root.classList.contains('menu-open') && closeMenu());
  }
  var menuDone = null;
  function openMenu() {
    const r = menuBtn.getBoundingClientRect();
    menuEl.style.setProperty('--mx', r.left + r.width / 2 + 'px');
    menuEl.style.setProperty('--my', r.top + r.height / 2 + 'px');
    root.classList.add('menu-open');
    $('#nav').classList.remove('is-hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
    $('.mb-label', menuBtn).textContent = 'Close';
    menuEl.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
    document.body.style.overflow = 'hidden';
    if (menuTl) menuTl.timeScale(1).play();
    else { menuEl.style.visibility = 'visible'; $('.menu-bg', menuEl).style.clipPath = 'none'; }
  }
  function closeMenu(after) {
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    $('.mb-label', menuBtn).textContent = 'Menu';
    menuEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lenis && lenis.start();
    if (menuTl) { menuDone = after || null; menuTl.timeScale(1.7).reverse(); }
    else { menuEl.style.visibility = 'hidden'; after && after(); }
  }

  /* ---------- CTA band ---------- */
  function ctaBand() {
    $$('.cta-band').forEach((band) => {
      gsap.from($$('.cta-star', band), { scale: 0, rotation: -140, duration: 1.4, stagger: 0.1, ease: 'back.out(1.8)', scrollTrigger: { trigger: band, start: 'top 75%' } });
      gsap.to($$('.cta-star', band), { rotation: '+=120', ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from($$('.cta-actions .btn', band), { y: 30, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: band, start: 'top 65%' } });
    });
  }

  /* =================================================================
     PRODUCT PAGE
     ================================================================= */
  function product() {
    if (!$('.p-hero')) return;
    const rings = $$('.p-rings circle');
    rings.forEach(drawable);
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.p-disc', { scale: 0.2, duration: 1.6 }, 0)
      .to(rings, { strokeDashoffset: 0, duration: 2.2, stagger: 0.15, ease: 'power2.inOut' }, 0)
      .from('.p-title .ln-w > span', { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.15)
      .from('.p-hero .label, .p-lede, .p-price, .p-ctas, .p-chips', { y: 30, opacity: 0, duration: 1, stagger: 0.07 }, 0.35)
      .from('#spinScene', { yPercent: -30, opacity: 0, duration: 1.4 }, 0.3)
      .from('.ph-star', { scale: 0, rotation: -120, duration: 1.2, stagger: 0.1, ease: 'back.out(2)' }, 0.8)
      .from('.drag-hint', { opacity: 0, y: 10, duration: 0.8 }, 1.2);
    gsap.to('.drag-hint span:first-child', { x: -6, repeat: -1, yoyo: true, duration: 0.8, ease: 'sine.inOut' });
    gsap.to('.drag-hint span:last-child', { x: 6, repeat: -1, yoyo: true, duration: 0.8, ease: 'sine.inOut' });
    gsap.to('.p-rings', { rotation: 30, ease: 'none', scrollTrigger: { trigger: '.p-hero', start: 'top top', end: 'bottom top', scrub: true } });

    gsap.from('.benefit', { y: 80, opacity: 0, duration: 1.1, stagger: { each: 0.08, grid: 'auto' }, ease: 'expo.out', scrollTrigger: { trigger: '.benefit-grid', start: 'top 82%' } });
    gsap.from('.use-steps li', { y: 70, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.use-steps', start: 'top 85%' } });
    gsap.from('.use-n', { scale: 0, rotation: -90, duration: 1, stagger: 0.12, ease: 'back.out(2)', scrollTrigger: { trigger: '.use-steps', start: 'top 85%' } });
    gsap.from('.ing-list > div', { x: 80, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.ing-list', start: 'top 80%' } });
    gsap.fromTo('.inside-photo', { rotation: -9 }, { rotation: 3, ease: 'none', scrollTrigger: { trigger: '.p-inside', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.pack', { y: 120, rotation: (i) => [-4, 2, 5][i], opacity: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.pack-grid', start: 'top 85%' } });
    $$('.pack').forEach((pk) => {
      const imgs = $$('.pack-vis img', pk);
      pk.addEventListener('mouseenter', () => gsap.to(imgs, { y: -12, stagger: 0.05, duration: 0.4, ease: 'back.out(3)' }));
      pk.addEventListener('mouseleave', () => gsap.to(imgs, { y: 0, duration: 0.5, ease: 'expo.out' }));
    });

    const row = $('.photo-row');
    gsap.to(row, { x: () => -(row.scrollWidth - innerWidth * 0.9), ease: 'none', scrollTrigger: { trigger: '.p-photos', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    gsap.from('.faq details', { y: 40, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.faq', start: 'top 85%' } });
    $$('.faq details').forEach((d) => d.addEventListener('toggle', () => d.open && gsap.from($('p', d), { y: -10, opacity: 0, duration: 0.5, ease: 'expo.out' })));

    ScrollTrigger.create({ trigger: '.p-hero', start: 'bottom 70%', endTrigger: '.cta-band', end: 'top bottom', toggleClass: { targets: '#buybar', className: 'is-on' } });
  }

  /* ---------- spinning, draggable box ---------- */
  function initSpinBox(withMotion) {
    const b = $('#spinBox');
    const scene = $('#spinScene');
    if (!b || !scene) return;
    let ry = -28, vel = 0.22, dragging = false, lastX = 0, visible = true;
    const apply = () => (b.style.transform = `rotateX(-14deg) rotateY(${ry}deg)`);
    apply();
    scene.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; scene.setPointerCapture(e.pointerId); });
    scene.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const d = e.clientX - lastX; lastX = e.clientX;
      ry += d * 0.6; vel = d * 0.6; apply();
    });
    const up = () => (dragging = false);
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);
    if (!withMotion) return;
    new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(scene);
    gsap.ticker.add(() => {
      if (dragging || !visible) return;
      vel += (0.22 - vel) * 0.03;
      ry += vel; apply();
    });
    gsap.to('#spinScene .box3d', { y: -14, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  /* =================================================================
     ORDER PAGE (dummy: nothing is stored or sent)
     ================================================================= */
  function initOrder(withMotion) {
    const form = $('#orderForm');
    if (!form) return;
    const radios = $$('input[name="pack"]', form);
    const qtyOut = $('#qty');
    let qty = 1;
    const fmt = (n) => 'Rs. ' + Math.round(n).toLocaleString('en-US');
    const want = new URLSearchParams(location.search).get('pack');
    (radios.find((r) => r.value === want) || radios[0]).checked = true;

    let shown = { total: 0 };
    function update(bump) {
      const r = radios.find((x) => x.checked);
      const unit = +r.dataset.price;
      const sub = unit * qty;
      const ship = sub > 999 ? 0 : 150;
      const total = sub + ship;
      $('#sumLabel').textContent = r.dataset.label;
      $('#sumQty').textContent = qty;
      $('#sumUnit').textContent = fmt(unit);
      $('#sumLine').textContent = fmt(sub);
      $('#sumSub').textContent = fmt(sub);
      $('#sumShip').textContent = ship ? fmt(ship) : 'Free';
      $('#shipHint').textContent = ship ? `Add ${fmt(1000 - sub)} more for free delivery.` : 'Free delivery unlocked.';
      qtyOut.textContent = qty;
      const setTotals = (v) => $$('.js-total').forEach((el) => (el.textContent = fmt(v)));
      if (withMotion) {
        gsap.to(shown, { total, duration: 0.7, ease: 'expo.out', onUpdate: () => setTotals(shown.total) });
        if (bump) gsap.fromTo('.sum-vis img', { y: -14, rotation: -12 }, { y: 0, rotation: 0, duration: 0.7, ease: 'back.out(3)' });
      } else setTotals(total);
      form.dataset.total = total;
    }
    radios.forEach((r) => r.addEventListener('change', () => update(true)));
    $$('.qty-btn', form).forEach((btn) => btn.addEventListener('click', () => {
      qty = Math.min(10, Math.max(1, qty + +btn.dataset.d));
      if (withMotion) gsap.fromTo(qtyOut, { scale: 1.4 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' });
      update(true);
    }));
    update(false);

    // validation
    const phoneOk = (v) => /^(\+92|0)3\d{2}-?\d{7}$/.test(v.replace(/\s/g, ''));
    const fields = [
      ['#fName', (v) => v.trim().length > 1],
      ['#fPhone', phoneOk],
      ['#fCity', (v) => !!v],
      ['#fAddr', (v) => v.trim().length > 5],
    ];
    const check = (sel, test) => {
      const el = $(sel), ok = test(el.value);
      el.closest('.field').classList.toggle('bad', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      return ok;
    };
    fields.forEach(([sel, test]) => {
      const el = $(sel);
      el.addEventListener('blur', () => el.value && check(sel, test));
      el.addEventListener('input', () => el.closest('.field').classList.contains('bad') && check(sel, test));
    });

    const confirmEl = $('#confirm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = fields.filter(([sel, test]) => !check(sel, test));
      if (bad.length) {
        const first = $(bad[0][0]);
        first.focus({ preventScroll: true });
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (withMotion) gsap.fromTo(first.closest('.o-card'), { x: -10 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
        return;
      }
      const r = radios.find((x) => x.checked);
      $('#cfNo').textContent = 'TS-56-' + String(Math.floor(1000 + Math.random() * 9000));
      $('#cfName').textContent = $('#fName').value.trim().split(/\s+/)[0];
      $('#cfPack').textContent = (qty > 1 ? qty + ' × ' : '') + r.dataset.label;
      $('#cfCity').textContent = $('#fCity').value;
      $('#cfTotal').textContent = fmt(+form.dataset.total);
      showConfirm();
    });
    function showConfirm() {
      confirmEl.setAttribute('aria-hidden', 'false');
      lenis && lenis.stop();
      if (withMotion) {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .set(confirmEl, { visibility: 'visible' })
          .fromTo(confirmEl, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none' })
          .fromTo('.cf-card', { y: 80, scale: 0.9 }, { y: 0, scale: 1, duration: 0.9 }, 0.05)
          .fromTo('.cf-box', { y: -260, rotation: -50 }, { y: 0, rotation: -6, duration: 1.1, ease: 'bounce.out' }, 0.15)
          .fromTo('.cf-s', { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: 1, stagger: 0.06, ease: 'back.out(2.5)' }, 0.5)
          .fromTo('.cf-card > :not(.cf-box):not(.cf-burst)', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.7 }, 0.35);
      } else confirmEl.style.visibility = 'visible';
      $('#cfAgain').focus({ preventScroll: true });
    }
    function hideConfirm() {
      confirmEl.setAttribute('aria-hidden', 'true');
      lenis && lenis.start();
      if (withMotion) gsap.to(confirmEl, { opacity: 0, duration: 0.3, onComplete: () => gsap.set(confirmEl, { visibility: 'hidden' }) });
      else confirmEl.style.visibility = 'hidden';
    }
    $('#cfAgain').addEventListener('click', () => {
      hideConfirm();
      form.reset();
      $$('.field', form).forEach((f) => f.classList.remove('bad'));
      qty = 1;
      radios[0].checked = true;
      update(false);
      lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' });
    });
    addEventListener('keydown', (e) => e.key === 'Escape' && confirmEl.getAttribute('aria-hidden') === 'false' && hideConfirm());
  }

  function orderMotion() {
    if (!$('.page-order')) return;
    gsap.from('.o-mtn', { yPercent: 60, duration: 1.6, ease: 'expo.out' });
    gsap.from('.o-ur', { opacity: 0, x: 40, duration: 1.2, ease: 'expo.out', delay: 0.2 });
    gsap.from('.demo-note', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', delay: 0.3 });
    gsap.from('.o-card', { y: 60, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out', delay: 0.35 });
    gsap.from('.sum-card', { x: 50, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.45 });
  }
})();

// Scroll choreography for the research site: the opening sequence, smooth weighted scrolling, the framed opening,
// the rising arch, drifting cut-outs, line and word reveals, the chapter counter and the menu.
// Plain JS, no libraries, so it works offline on a school computer.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const easeIO = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Parts hidden for now (class "later") take no space, so they mustn't count as chapters or colour zones.
  const shown = (el) => el.getClientRects().length > 0;
  const menu = $('#menu'), menuBtn = $('#menuBtn');

  // ---- Text set-up (the words themselves never change; they are only wrapped so they can move) -------------------

  // The title is set letter by letter, the same way on the curtain and in the opening, so they line up exactly.
  const letters = (el) => {
    const t = el.textContent.trim();
    el.innerHTML = [...t].map((c, i) => `<span class="c" style="--i:${i}">${esc(c)}</span>`).join('');
  };
  for (const el of $$('.giant, .curtain-giant, .curtain-eyebrow')) letters(el);

  // Headings rise word by word from behind a mask. Screen readers get the whole heading from aria-label.
  for (const h of $$('[data-split]')) {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  }

  // Large statements rise line by line. Lines are found by measuring, and found again if the width changes.
  const lineEls = reduce ? [] : $$('.statement, .ch-sub, .hero-sub, .keyquote p').filter((el) => !el.children.length);
  function splitLines(el) {
    if (!el.dataset.words) el.dataset.words = el.textContent.replace(/\s+/g, ' ').trim();
    const words = el.dataset.words.split(' ');
    el.innerHTML = words.map((w) => `<span class="lw">${esc(w)}</span>`).join(' ');
    const lines = [];
    let lastTop = null;
    for (const s of el.children) {
      if (lastTop === null || Math.abs(s.offsetTop - lastTop) > 3) { lines.push([]); lastTop = s.offsetTop; }
      lines[lines.length - 1].push(s.textContent);
    }
    el.innerHTML = lines.map((l, i) => `<span class="ln"><span style="--i:${i}">${esc(l.join(' '))} </span></span>`).join('');
  }
  for (const el of lineEls) { el.setAttribute('data-lines', ''); splitLines(el); }
  let lastW = innerWidth, relineTimer = 0;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(relineTimer);
    relineTimer = setTimeout(() => lineEls.forEach(splitLines), 160);
  });

  // Body text, lists and links fade up as they arrive; list rows one after another.
  if (!reduce) {
    const sel = '.prose > p, .prose > .list, .prose > .eq, .see3d, .disclaimer, .ch-q, .ch-meta, .qcols .label, .qlist > li';
    for (const el of $$(sel)) if (!el.closest('[data-reveal]')) el.setAttribute('data-reveal', '');
  }

  // Reveal on entering the viewport (once). Things arriving together are staggered.
  const io = new IntersectionObserver((entries) => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.style.setProperty('--d', n++);
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  const heroText = $$('.hero [data-lines]');
  for (const el of $$('[data-reveal], [data-split], [data-lines], .keyidea')) if (!heroText.includes(el)) io.observe(el);

  // ---- Smooth, weighted scrolling for mouse wheels and trackpads (in the spirit of Lenis) ------------------------
  // Touch, keys and the scrollbar stay native. The step runs inside the main frame loop, so every scroll effect
  // reads the same position in the same frame.
  const smooth = (() => {
    if (reduce || !matchMedia('(pointer: fine)').matches) return null;
    root.style.scrollBehavior = 'auto';
    let target = scrollY, cur = scrollY, on = false, tween = null, last = 0;
    const max = () => root.scrollHeight - innerHeight;
    const stop = () => { on = false; tween = null; target = cur = scrollY; };
    addEventListener('wheel', (e) => {
      if (e.defaultPrevented || e.ctrlKey || !menu.hidden || root.classList.contains('opening')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (!on) { target = cur = scrollY; last = 0; }
      tween = null;
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      target = clamp(target + e.deltaY * unit, 0, max());
      on = true;
    }, { passive: false });
    addEventListener('scroll', () => { if (!on) target = cur = scrollY; }, { passive: true });
    addEventListener('keydown', (e) => { if (on && !e.metaKey && !e.ctrlKey) stop(); });
    addEventListener('pointerdown', () => { if (on) stop(); }, { passive: true });
    return {
      step(now) {
        if (!on) return;
        if (tween) {
          const k = clamp((now - tween.t0) / tween.d, 0, 1);
          cur = tween.from + (tween.to - tween.from) * easeIO(k);
          if (k >= 1) { tween = null; target = cur; on = false; }
        } else {
          const dt = last ? Math.min(64, now - last) : 16.7;
          cur += (target - cur) * (1 - Math.exp(-dt * 0.0075));
          if (Math.abs(target - cur) < 0.5) { cur = target; on = false; }
        }
        last = now;
        scrollTo(0, cur);
      },
      to(y) {
        if (!on) cur = scrollY;
        const to = clamp(y, 0, max());
        tween = { from: cur, to, t0: performance.now(), d: clamp(600 + Math.abs(to - cur) * 0.22, 800, 1800) };
        target = to; on = true;
      },
    };
  })();

  // In-page links glide to their place.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !smooth || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1);
    const el = id && document.getElementById(id);
    if (!el || !shown(el)) return;
    e.preventDefault();
    smooth.to(id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY);
    if (e.detail === 0) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  });

  // ---- Opening sequence -----------------------------------------------------------------------------------------
  // The title is written on a wine curtain (frame, mark, small line, letters, a falling line), then an arch opens
  // from below onto the live molecule and grows until the curtain has gone. Any scroll, key or click hurries it on.
  const curtain = $('.curtain');
  const afterOpening = [];
  const whenOpened = (fn) => (root.classList.contains('opening') ? afterOpening.push(fn) : fn());
  if (curtain && root.classList.contains('opening')) {
    scrollTo(0, 0);
    let start = performance.now(), openAt = 2050, openFor = 1450, done = false;
    window.__heroAt = start + openAt + 380;   // the molecule starts assembling as the arch reaches it
    const hurry = (e) => {
      if (e && e.cancelable) e.preventDefault();
      const now = performance.now();
      if (now - start < openAt - 150) { start = now - openAt + 150; openFor = 1050; window.__heroAt = now + 420; }
    };
    const keys = new Set([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'End', 'Home', 'Enter', 'Escape']);
    const onKey = (e) => { if (keys.has(e.key)) hurry(e); };
    addEventListener('wheel', hurry, { passive: false });
    addEventListener('touchmove', hurry, { passive: false });
    addEventListener('keydown', onKey);
    curtain.addEventListener('pointerdown', () => hurry());
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('opening-run')));
    const tick = (now) => {
      if (done) return;
      const t = now - start;
      if (t >= openAt) {
        const k = clamp((t - openAt) / openFor, 0, 1);
        const R = Math.hypot(innerWidth / 2, innerHeight * 1.12) + 40;
        const r = easeIO(k) * R;
        curtain.style.setProperty('--r', `${r.toFixed(1)}px`);
        curtain.style.setProperty('--ro', Math.min(1, r / 40, (1 - k) * 4).toFixed(3));
        if (k >= 1) {
          done = true;
          removeEventListener('wheel', hurry);
          removeEventListener('touchmove', hurry);
          removeEventListener('keydown', onKey);
          curtain.remove();
          root.classList.remove('opening', 'opening-run');
          afterOpening.splice(0).forEach((fn) => fn());
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // The small text of the opening rises once the curtain has gone.
  whenOpened(() => setTimeout(() => heroText.forEach((el) => el.classList.add('is-in')), 120));

  // ---- Scroll-linked motion -------------------------------------------------------------------------------------
  // Cached layout, so scrolling never measures the page.
  const hero = $('.hero'), heroPin = $('.hero-pin'), arch = $('.arch'), dome = $('.arch-dome'), archMol = $('.arch-mol');
  const stagger = $('.stagger-head'), stLines = $$('.stagger-head .st');
  const badgeRing = $('.badge-ring'), count = $('#count'), countFill = $('#countFill');
  const chapters = $$('[data-chapter]').filter(shown);
  const themed = $$('[data-ui], main > section, .foot').filter(shown);
  const drifters = $$('[data-speed]');
  let L = {};
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    const vh = innerHeight, vw = innerWidth;
    const pinT = heroPin.style.transform; heroPin.style.transform = '';
    L = {
      vh, vw, vmax: Math.max(vh, vw),
      hero: { t: top(hero), h: hero.offsetHeight },
      arch: { t: top(arch), h: arch.offsetHeight, r: dome.offsetWidth / 2 },
      stagger: stagger ? { t: top(stagger), h: stagger.offsetHeight } : null,
      chapters: chapters.map((el) => ({ el, t: top(el), n: el.dataset.chapter })),
      themed: themed.map((el) => ({ el, t: top(el), h: el.offsetHeight, light: el.dataset.ui === 'light' })),
      drifters: drifters.map((el) => {
        const prev = el.style.transform; el.style.transform = 'none';
        const r = { el, c: top(el) + el.offsetHeight / 2, speed: +el.dataset.speed, spin: +(el.dataset.spin || 0) };
        el.style.transform = prev; return r;
      }),
      docH: root.scrollHeight,
    };
    heroPin.style.transform = pinT;
    dirty = true;
  }

  let dirty = true, lastY = -1;
  function frame(now) {
    requestAnimationFrame(frame);
    if (smooth) smooth.step(now);
    const y = scrollY;
    if (!dirty && y === lastY) return;
    dirty = false; lastY = y;
    const { vh } = L;

    // Opening: the wine frame opens, the title lifts, the molecule turns.
    const hp = reduce ? 1 : clamp((y - L.hero.t) / (L.hero.h - vh), 0, 1);
    hero.style.setProperty('--p', hp.toFixed(4));
    // Then it leaves upward a little slower than the page and dims, while the introduction slides over it.
    if (!reduce) {
      const ex = clamp((y - (L.hero.t + L.hero.h - vh)) / vh, 0, 1);
      heroPin.style.transform = ex > 0 ? `translate3d(0, ${(ex * vh * 0.45).toFixed(1)}px, 0)` : '';
      heroPin.style.setProperty('--exit', ex.toFixed(3));
    }

    // Arch: rises to show its curved title, then keeps rising until it fills the screen.
    const ap = clamp((y - L.arch.t) / (L.arch.h - vh), 0, 1);
    const a1 = ease(clamp(ap / 0.42, 0, 1)), a2 = ease(clamp((ap - 0.5) / 0.5, 0, 1));
    // It ends centred on the screen, scaled up if it is too small to cover it (narrow phones).
    const cover = Math.hypot(L.vw / 2, vh / 2) * 1.04, grow = Math.max(1, cover / L.arch.r);
    const rise1 = 0.46 * vh, riseAll = 0.5 * vh + L.arch.r;
    const k2 = reduce ? (ap > 0.5 ? 1 : 0) : a2, k1 = reduce ? 1 : a1;
    const rise = rise1 * k1 + (riseAll - rise1) * k2;
    dome.style.transform = `translate(-50%, ${(-rise).toFixed(1)}px) scale(${(1 + (grow - 1) * k2).toFixed(4)})`;
    if (!reduce) archMol.style.transform = `translateX(-50%) translateY(${(-ap * 18).toFixed(2)}vh) rotate(${(ap * 12).toFixed(2)}deg)`;

    // Making aspirin: the staggered title lines slide past each other.
    if (L.stagger && !reduce) {
      const sp = clamp((y + vh - L.stagger.t) / (L.stagger.h + vh), 0, 1) - 0.5;
      stLines.forEach((el, i) => { el.style.transform = `translateX(${(sp * (i % 2 ? -10 : 10)).toFixed(2)}vw)`; });
    }

    // Cut-out molecules drift slower or faster than the page and turn a little.
    if (!reduce) for (const d of L.drifters) {
      const off = y + vh / 2 - d.c;
      if (Math.abs(off) > vh * 1.6) continue;
      d.el.style.transform = `translate3d(0, ${(-off * d.speed).toFixed(1)}px, 0) rotate(${((off / vh) * d.spin).toFixed(2)}deg)`;
    }

    // Left rail: chapter number, progress, badge spin, and light or dark ink to suit what's behind it.
    let current = L.chapters[0];
    for (const c of L.chapters) if (c.t <= y + vh * 0.4) current = c;
    if (count.textContent !== current.n) count.textContent = current.n;
    countFill.style.setProperty('--fill', clamp(y / (L.docH - vh), 0, 1).toFixed(4));
    if (badgeRing && !reduce) badgeRing.style.transform = `rotate(${(y * 0.05).toFixed(2)}deg)`;
    const probe = y + 70;
    let light = false;
    for (const s of L.themed) if (probe >= s.t && probe < s.t + s.h) light = s.light;
    if (hp > 0 && y < L.hero.t + L.hero.h - vh) light = hp < 0.4;
    // On phones the wine bars are thin, so over the light opening the frame's ink stays dark.
    if (L.vw <= 900 && y < L.hero.t + L.hero.h - vh * 0.5) light = false;
    const ui = light ? 'light' : 'dark';
    if (document.body.dataset.ui !== ui) document.body.dataset.ui = ui;
    const bar = y > L.hero.t + L.hero.h - vh - 40 ? 'on' : 'off';
    if (document.body.dataset.bar !== bar) document.body.dataset.bar = bar;
  }

  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(() => { lineEls.forEach(splitLines); measure(); });
  new ResizeObserver(measure).observe(document.body);
  measure();
  requestAnimationFrame(frame);

  // ---- Chapter menu ---------------------------------------------------------------------------------------------
  const openMenu = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('a', menu).focus(); else menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => openMenu(true));
  $('#menuClose').addEventListener('click', () => openMenu(false));
  for (const a of $$('a', menu)) a.addEventListener('click', () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) openMenu(false); });

  // Hotspots: tap to show the label on touch screens.
  for (const s of $$('.spot')) s.addEventListener('click', () => {
    const on = !s.classList.contains('open');
    for (const o of $$('.spot')) o.classList.remove('open');
    s.classList.toggle('open', on);
  });
})();

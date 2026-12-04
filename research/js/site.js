// Scroll choreography for the research site: the framed opening, the rising arch, drifting cut-outs, word reveals,
// the chapter counter and the menu. Plain JS, no libraries, so it works offline on a school computer.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Headings rise word by word from behind a mask. Screen readers get the whole heading from aria-label.
  for (const h of $$('[data-split]')) {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  }

  // Reveal on entering the viewport (once).
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  for (const el of $$('[data-reveal], [data-split]')) io.observe(el);

  // Cached layout, so scrolling never measures the page.
  const hero = $('.hero'), arch = $('.arch'), dome = $('.arch-dome'), archMol = $('.arch-mol');
  const stagger = $('.stagger-head'), stLines = $$('.stagger-head .st');
  const badgeRing = $('.badge-ring'), count = $('#count'), countFill = $('#countFill');
  // Parts hidden for now (class "later") take no space, so they mustn't count as chapters or colour zones.
  const shown = (el) => el.getClientRects().length > 0;
  const chapters = $$('[data-chapter]').filter(shown);
  const themed = $$('[data-ui], main > section, .foot').filter(shown);
  const drifters = $$('[data-speed]');
  let L = {};
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  function measure() {
    const vh = innerHeight, vw = innerWidth;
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
      docH: document.documentElement.scrollHeight,
    };
    dirty = true;
  }

  let dirty = true, lastY = -1;
  function frame() {
    requestAnimationFrame(frame);
    const y = scrollY;
    if (!dirty && y === lastY) return;
    dirty = false; lastY = y;
    const { vh } = L;

    // Opening: the wine frame opens, the title lifts, the molecule turns.
    const hp = reduce ? 1 : clamp((y - L.hero.t) / (L.hero.h - vh), 0, 1);
    hero.style.setProperty('--p', hp.toFixed(4));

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
    const ui = light ? 'light' : 'dark';
    if (document.body.dataset.ui !== ui) document.body.dataset.ui = ui;
    const bar = y > L.hero.t + L.hero.h - vh - 40 ? 'on' : 'off';
    if (document.body.dataset.bar !== bar) document.body.dataset.bar = bar;
  }

  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
  requestAnimationFrame(frame);

  // Chapter menu.
  const menu = $('#menu'), menuBtn = $('#menuBtn');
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

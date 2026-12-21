/* Aixent motion: scroll progress, hero voice waves, split headlines, scrambled eyebrows, count-ups,
   3D tilt, magnetic buttons, staggered reveals and the nav menus. Everything calms down for
   visitors who ask for reduced motion. */
(function () {
  'use strict';

  /* ── page transitions: the app, log-in and sign-up pages opt out (they redirect on load), so skip the
        outgoing transition when heading there instead of letting the browser abort it ── */
  addEventListener('pageswap', function (e) {
    var vt = e.viewTransition, entry = e.activation && e.activation.entry;
    if (!vt || !entry) return;
    try { if (!/\/(app|login|signup)(\.html)?$/.test(new URL(entry.url).pathname)) return; } catch (err) { return; }
    vt.ready.catch(function () {}); vt.finished.catch(function () {}); vt.updateCallbackDone.catch(function () {});
    vt.skipTransition();
  });
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  /* ── nav: dropdown menus, scrolled shadow ── */
  var nav = $('.site-nav');
  if (nav) {
    $$('.nav-menu-btn', nav).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var li = b.parentNode, open = !li.classList.contains('open');
        $$('.nav-menu.open', nav).forEach(function (o) { o.classList.remove('open'); $('.nav-menu-btn', o).setAttribute('aria-expanded', 'false'); });
        li.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
      });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.nav-menu')) $$('.nav-menu.open', nav).forEach(function (o) { o.classList.remove('open'); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $$('.nav-menu.open', nav).forEach(function (o) { o.classList.remove('open'); }); });
  }

  /* ── scroll progress ── */
  var bar = document.createElement('div');
  bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    raf(function () {
      ticking = false;
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
      if (nav) nav.classList.toggle('scrolled', scrollY > 8);
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ── reveals: single elements and staggered grids ── */
  var GRIDS = '.how-grid,.metrics-grid,.pricing-grid,.testi-grid,.leak-grid,.ind-grid,.feat-grid,.trust-grid,.guide-grid,.int-cloud,.hero-social,.steps-v,.contact-ways,.roi-pair';
  $$(GRIDS).forEach(function (g) { g.classList.add('stagger'); });
  $$('.section-h2,.sec-head .section-p,.cmp-wrap,.roi,.faq-list,.cta-band').forEach(function (el) { if (!el.closest('.stagger,.reveal,.hero,.cta-final')) el.classList.add('reveal-scale'); });
  function settle(el) { // once revealed, hand transforms back to hover styles
    setTimeout(function () { el.classList.remove('stagger', 'reveal-scale'); if (!el.classList.contains('reveal')) el.classList.remove('visible'); }, 1500);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('visible'); io.unobserve(e.target);
        settle(e.target);
        if (e.target.matches('.section-eyebrow')) scramble(e.target);
        $$('[data-count],.m-num,.stat-val', e.target).concat(e.target.matches('[data-count],.m-num,.stat-val') ? [e.target] : []).forEach(countUp);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.stagger,.reveal-scale,.reveal,.section-eyebrow,.metrics-section,.hero-product-preview,[data-count]').forEach(function (el) { io.observe(el); });
  } else {
    $$('.stagger,.reveal-scale,.reveal').forEach(function (el) { el.classList.add('visible'); settle(el); });
  }

  /* ── scrambled eyebrow labels ── */
  var GLYPHS = '!<>-_\\/[]{}—=+*^?#01aixent';
  function scramble(el) {
    if (el.__scr || reduce) return; el.__scr = 1;
    var final = el.textContent, n = final.length, start = performance.now(), dur = 700;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), out = '';
      for (var i = 0; i < n; i++) {
        var ch = final[i];
        out += (ch === ' ' || i / n < p) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) raf(step); else el.textContent = final;
    })(start);
  }

  /* ── count-up numbers ("80%", "5d", "3x", "247") ── */
  function countUp(el) {
    if (el.__cnt) return; el.__cnt = 1;
    var txt = el.getAttribute('data-count') || el.textContent.trim();
    var m = txt.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
    if (!m || /\d\s*[/:]\s*\d/.test(txt) || reduce) return; // leave "24/7" and "2:14" alone
    var pre = m[1], num = parseFloat(m[2].replace(/,/g, '')), post = m[3], dec = (m[2].split('.')[1] || '').length;
    var start = performance.now(), dur = 1400 + Math.min(800, num);
    var fmt = function (v) { var s = v.toFixed(dec); return m[2].indexOf(',') > -1 ? Number(s).toLocaleString('en-IN') : s; };
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + fmt(num * e) + post;
      if (p < 1) raf(step); else el.textContent = txt;
    })(start);
  }

  if (reduce) return; // everything below is decorative motion

  /* ── split headline words ── */
  function splitWords(node, state) {
    Array.prototype.slice.call(node.childNodes).forEach(function (c) {
      if (c.nodeType === 3) {
        var parts = c.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          var s = document.createElement('span'); s.className = 'split-w'; s.textContent = p;
          s.style.animationDelay = (0.08 + state.i++ * 0.07) + 's';
          frag.appendChild(s);
        });
        node.replaceChild(frag, c);
      } else if (c.nodeType === 1 && c.tagName !== 'BR') splitWords(c, state);
    });
  }
  $$('.hero-h1,.page-hero h1,.auth-box h1').forEach(function (h) {
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    splitWords(h, { i: 0 }); h.classList.add('fx-split');
    $$('.split-w', h).forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
    // gradient text must sit on each word so background-clip keeps working
    $$('.grad .split-w', h).forEach(function (w) { w.classList.add('grad'); });
  });

  /* ── hero voice waves ── */
  var hero = $('.hero,.page-hero');
  if (hero) {
    var grid = document.createElement('div'); grid.className = 'hero-grid'; hero.insertBefore(grid, hero.firstChild);
    var cv = document.createElement('canvas'); cv.className = 'hero-canvas'; cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, hero.firstChild.nextSibling);
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), visible = true, mx = 0.5, my = 0.5, amp = 1, ampT = 1;
    var size = function () { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(hero);
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; ampT = 1.6; });
    hero.addEventListener('pointerleave', function () { ampT = 1; });
    var waves = [
      { c: 'rgba(91,79,232,.30)', a: 34, f: 1.6, s: .9, y: .56, w: 2 },
      { c: 'rgba(167,139,250,.28)', a: 26, f: 2.3, s: -1.2, y: .58, w: 1.5 },
      { c: 'rgba(96,165,250,.26)', a: 40, f: 1.1, s: .6, y: .6, w: 1.5 },
      { c: 'rgba(0,192,127,.18)', a: 20, f: 3.1, s: 1.6, y: .62, w: 1 }
    ];
    (function draw(t) {
      raf(draw);
      if (!visible || !W) return;
      t /= 1000; amp += (ampT - amp) * 0.04;
      ctx.clearRect(0, 0, W, H);
      waves.forEach(function (w) {
        ctx.beginPath(); ctx.strokeStyle = w.c; ctx.lineWidth = w.w;
        for (var x = 0; x <= W; x += 6) {
          var u = x / W, env = Math.sin(Math.PI * u) * (0.55 + 0.45 * Math.exp(-Math.pow((u - mx) * 3, 2)));
          var y = H * (w.y + (my - 0.5) * 0.06) + Math.sin(u * Math.PI * 2 * w.f + t * w.s * 2) * w.a * amp * env + Math.sin(u * 17 + t * 3) * 3 * env;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    })(0);
  }

  if (!fine) return; // pointer effects below need a mouse

  /* ── spotlight inside heroes ── */
  $$('.hero,.page-hero,.cta-final').forEach(function (h) {
    var s = document.createElement('div'); s.className = 'fx-spot'; s.style.position = 'absolute'; h.appendChild(s);
    h.addEventListener('pointermove', function (e) { var r = h.getBoundingClientRect(); s.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)'; s.classList.add('on'); });
    h.addEventListener('pointerleave', function () { s.classList.remove('on'); });
  });

  /* ── 3D tilt with glare ── */
  function tilt(el, max) {
    if (el.__tilt) return; el.__tilt = 1;
    el.classList.add('tilt');
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var g = document.createElement('div'); g.className = 'tilt-glare'; el.appendChild(g);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = 'perspective(1100px) rotateX(' + ((0.5 - y) * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * max).toFixed(2) + 'deg) translateY(-4px)';
      el.style.setProperty('--gx', (x * 100) + '%'); el.style.setProperty('--gy', (y * 100) + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  }
  $$('.price-card,.testi-card,.ind-card,.guide-card,[data-tilt]').forEach(function (el) { tilt(el, 7); });
  var chrome = $('.hero-product-preview .product-chrome');
  if (chrome) tilt(chrome, 4);

  /* ── magnetic buttons ── */
  $$('.btn-violet-lg,.btn-white,.btn-outline-lg,.btn-white-ghost,[data-magnetic]').forEach(function (b) {
    b.classList.add('magnetic');
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)'; });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* ── glow that follows the cursor on dark cards ── */
  $$('.leak-card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
  });
})();

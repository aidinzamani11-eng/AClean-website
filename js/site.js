/* AClean shared behaviour: nav, mobile menu, FAQ, quote form, before/after,
   video facades, lazy third-party widgets, mobile call bar. */
(function () {
  'use strict';
  var PHONE_HTML = '<a href="tel:+12364731857">(236) 473-1857</a>';

  /* ---------- desktop dropdowns ---------- */
  var menus = document.querySelectorAll('.nav-menu');
  function closeMenus(except) {
    menus.forEach(function (m) {
      if (m === except) return;
      m.classList.remove('open');
      m.querySelector('button').setAttribute('aria-expanded', 'false');
    });
  }
  menus.forEach(function (m) {
    var btn = m.querySelector('button');
    var timer;
    btn.addEventListener('click', function () {
      var open = !m.classList.contains('open');
      closeMenus(m);
      m.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    m.addEventListener('mouseenter', function () { clearTimeout(timer); closeMenus(m); m.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); });
    m.addEventListener('mouseleave', function () { timer = setTimeout(function () { m.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }, 150); });
    m.addEventListener('focusout', function (e) { if (!m.contains(e.relatedTarget)) { m.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelector('.nav-menu.open');
    if (open) { closeMenus(); open.querySelector('button').focus(); }
    if (document.body.classList.contains('menu-open')) toggleMobile(false);
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav-menu')) closeMenus(); });

  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var mobileNav = document.getElementById('mobile-nav');
  function toggleMobile(open) {
    if (!menuBtn || !mobileNav) return;
    mobileNav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menuBtn.innerHTML = open
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>';
    if (open) mobileNav.inert = false; else mobileNav.inert = true;
  }
  if (menuBtn && mobileNav) {
    mobileNav.inert = true;
    menuBtn.addEventListener('click', function () { toggleMobile(!mobileNav.classList.contains('open')); });
    mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) toggleMobile(false); });
  }

  /* ---------- FAQ ---------- */
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var a = document.getElementById(q.getAttribute('aria-controls'));
      var open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', String(!open));
      if (a) a.hidden = open;
    });
  });

  /* ---------- before / after ---------- */
  document.querySelectorAll('.ba-frame').forEach(function (frame) {
    var before = frame.querySelector('.ba-before');
    var line = frame.querySelector('.ba-line');
    var knob = frame.querySelector('.ba-knob');
    var range = frame.querySelector('.ba-range');
    function set(p) {
      p = Math.max(0, Math.min(100, p));
      before.style.clipPath = 'inset(0 ' + (100 - p) + '% 0 0)';
      line.style.left = p + '%';
      knob.style.left = p + '%';
    }
    range.addEventListener('input', function () { set(+range.value); });
    set(+range.value);
  });

  /* ---------- video facades (VSL + hero) ---------- */
  // A facade marked data-vsl-pending stays a plain photo until its video file exists,
  // so the page never shows a play button that leads nowhere.
  document.querySelectorAll('[data-vsl][data-vsl-pending]').forEach(function (btn) {
    fetch(btn.getAttribute('data-vsl'), { method: 'HEAD' }).then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (!r.ok || type.indexOf('video') !== 0) return;
      btn.removeAttribute('data-vsl-pending');
      btn.disabled = false;
      var play = btn.querySelector('.vsl-play'); if (play) play.hidden = false;
    }).catch(function () {});
  });
  document.querySelectorAll('[data-vsl]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.classList.contains('playing') || btn.hasAttribute('data-vsl-pending')) return;
      var v = document.createElement('video');
      v.src = btn.getAttribute('data-vsl');
      v.controls = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('playsinline', '');
      var poster = btn.querySelector('img');
      if (poster) v.poster = poster.currentSrc || poster.src;
      var cc = btn.getAttribute('data-captions');
      if (cc) {
        var t = document.createElement('track');
        t.kind = 'captions'; t.srclang = 'en'; t.label = 'English'; t.src = cc; t.default = true;
        v.appendChild(t);
      }
      if (poster) poster.replaceWith(v); else btn.prepend(v);
      btn.classList.add('playing');
      btn.removeAttribute('aria-label');
      v.play().catch(function () {});
      if (window.gtag) gtag('event', 'video_play', { video: btn.getAttribute('data-vsl-name') || 'vsl' });
    });
  });

  /* ---------- lazy third-party (reviews widget) ---------- */
  var lazy = document.querySelectorAll('[data-lazy-script]');
  if (lazy.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var s = document.createElement('script');
        s.src = en.target.getAttribute('data-lazy-script');
        s.defer = true;
        en.target.appendChild(s);
        io.unobserve(en.target);
      });
    }, { rootMargin: '400px 0px' });
    lazy.forEach(function (el) { io.observe(el); });
  }

  /* ---------- mobile call bar ---------- */
  var bar = document.querySelector('.callbar');
  if (bar) {
    var hideNear = document.querySelectorAll('.qform');
    var ticking = false;
    function update() {
      ticking = false;
      var past = window.scrollY > 520;
      var nearForm = false;
      hideNear.forEach(function (f) { var r = f.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) nearForm = true; });
      bar.classList.toggle('show', past && !nearForm);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- footer year ---------- */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- quote form ---------- */
  function gibberish(s) {
    var l = s.replace(/[^a-zA-Z]/g, '');
    if (!l.length) return false;
    if ((l.match(/[aeiou]/gi) || []).length / l.length < 0.15) return true;
    return /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(s);
  }
  var rules = {
    name: function (v) { v = v.trim(); return v.length >= 2 && !gibberish(v); },
    phone: function (v) { return v.replace(/\D/g, '').length >= 10; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
    address: function (v) { v = v.trim(); return v.length >= 3 && !gibberish(v); }
  };
  function validate(fields) {
    var first = null;
    fields.forEach(function (inp) {
      var rule = rules[inp.name];
      if (!rule) return;
      var ok = rule(inp.value);
      var f = inp.closest('.field');
      if (f) f.classList.toggle('has-error', !ok);
      inp.setAttribute('aria-invalid', String(!ok));
      if (!ok && !first) first = inp;
    });
    if (first) first.focus();
    return !first;
  }

  document.querySelectorAll('form.qf').forEach(function (form) {
    var steps = form.querySelectorAll('.qstep');
    var dots = form.querySelectorAll('.qsteps li');
    var current = 1;
    var total = steps.length || 1;

    form.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var f = inp.closest('.field');
        if (f && f.classList.contains('has-error') && rules[inp.name] && rules[inp.name](inp.value)) { f.classList.remove('has-error'); inp.setAttribute('aria-invalid', 'false'); }
      });
    });

    function go(n) {
      current = n;
      steps.forEach(function (s) { s.hidden = +s.dataset.step !== n; });
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i + 1 === n);
        d.classList.toggle('is-done', i + 1 < n);
        if (i + 1 === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      var target = form.querySelector('.qstep[data-step="' + n + '"]');
      if (target && n > 1) { var h = target.querySelector('legend, input'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
      var top = form.getBoundingClientRect().top;
      if (top < 80) window.scrollBy({ top: top - 96, behavior: 'smooth' });
    }
    function stepFields(n) {
      var s = form.querySelector('.qstep[data-step="' + n + '"]') || form;
      return Array.prototype.slice.call(s.querySelectorAll('input[name]'));
    }
    form.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { if (validate(stepFields(current))) go(current + 1); }); });
    form.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { go(current - 1); }); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (current < total) { if (validate(stepFields(current))) go(current + 1); return; }
      var all = Array.prototype.slice.call(form.querySelectorAll('input[name]'));
      if (!validate(all)) {
        var bad = form.querySelector('.has-error');
        var st = bad && bad.closest('.qstep');
        if (st) { go(+st.dataset.step); validate(stepFields(+st.dataset.step)); }
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending...';
      var old = form.querySelector('.qerror'); if (old) old.remove();

      var data = {};
      new FormData(form).forEach(function (v, k) {
        if (k === 'services') return;
        data[k] = v;
      });
      var svc = Array.prototype.map.call(form.querySelectorAll('input[name="services"]:checked'), function (c) { return c.value; });
      data.services = svc.length ? svc.join(', ') : 'Not specified';
      data.source = 'Website - ' + (form.getAttribute('data-source') || document.title);
      data.service_type = form.getAttribute('data-service') || 'Exterior Cleaning';
      data.tags = ['exterior-cleaning'];

      fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error('not delivered'); });
        })
        .then(function () {
          try { sessionStorage.setItem('aclean_lead', JSON.stringify({ name: (data.name || '').split(' ')[0], services: data.services })); } catch (x) {}
          window.location.href = '/thank-you/';
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = label === 'Sending...' ? 'Get my free quote' : 'Try again';
          var p = document.createElement('p');
          p.className = 'qerror'; p.setAttribute('role', 'alert');
          p.innerHTML = 'Your request didn\u2019t go through. Your details are still here, so try again, or call ' + PHONE_HTML + '.';
          btn.closest('.qnav').insertAdjacentElement('afterend', p);
        });
    });
  });
})();

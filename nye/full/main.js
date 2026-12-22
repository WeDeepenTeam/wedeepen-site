/* WeDeepen · New Year's at the Gatsby */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav shadow + phone sticky bar */
  var nav = document.getElementById('nav');
  var sticky = document.getElementById('sticky');
  var hero = document.querySelector('.hero');
  var finalSec = document.querySelector('.final');
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 40);
    var pastHero = y > hero.offsetHeight * 0.8;
    var atEnd = finalSec.getBoundingClientRect().top < window.innerHeight * 0.6;
    sticky.classList.toggle('on', pastHero && !atEnd);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* reveal */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* modalities */
  var mods = document.querySelectorAll('.mod');
  var box = document.getElementById('mod-desc');
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hint = document.querySelector('.mod-hint');
  if (canHover && hint) hint.textContent = 'Hover over any one to learn more.';
  function showMod(b) {
    mods.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
    b.setAttribute('aria-expanded', 'true');
    box.querySelector('h3').textContent = b.textContent;
    box.querySelector('p').textContent = b.getAttribute('data-desc');
    box.hidden = false;
  }
  mods.forEach(function (b) {
    if (canHover) { b.addEventListener('mouseenter', function () { showMod(b); }); b.addEventListener('focus', function () { showMod(b); }); }
    b.addEventListener('click', function () {
      if (!canHover && b.getAttribute('aria-expanded') === 'true') { b.setAttribute('aria-expanded', 'false'); box.hidden = true; return; }
      showMod(b);
    });
  });

  /* YouTube players */
  function embed(holder, id, start, vertical) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1' + (start ? '&start=' + start : '');
    f.title = vertical ? 'The vibe of the WeDeepen community' : 'ML 010: When your life falls apart, with Yossef Sagi';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    var old = holder.querySelector('iframe, .poster'); if (old) old.remove();
    holder.appendChild(f);
  }
  var pod = document.getElementById('pod');
  pod.querySelector('.poster').addEventListener('click', function () { embed(pod, 'c0ACC2CA4EI', 0); });
  function seek(t) { embed(pod, 'c0ACC2CA4EI', t); }
  document.querySelectorAll('.chap').forEach(function (c) {
    c.addEventListener('click', function () { seek(+c.getAttribute('data-t')); pod.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  });
  document.querySelectorAll('[data-seek]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); seek(+a.getAttribute('data-seek')); pod.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  });
  var vibe = document.getElementById('vibe');
  vibe.querySelector('.poster').addEventListener('click', function () { embed(vibe, '_7Zx-du47yM', 0, true); });

  /* tabs (itinerary days, bedroom floors) */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function pick(t, focus) {
      tabs.forEach(function (o) {
        var on = o === t;
        o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1;
        document.getElementById(o.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') pick(tabs[(i + 1) % tabs.length], true);
        if (e.key === 'ArrowLeft') pick(tabs[(i - 1 + tabs.length) % tabs.length], true);
      });
    });
  });

  /* bedroom photo row: arrows scroll one photo at a time */
  var row = document.querySelector('.room-row');
  function step(dir) {
    var w = row.firstElementChild.getBoundingClientRect().width + 16;
    row.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.querySelector('.row-nav .prev').addEventListener('click', function () { step(-1); });
  document.querySelector('.row-nav .next').addEventListener('click', function () { step(1); });

  /* FAQ: phones start closed, one open at a time */
  var dets = document.querySelectorAll('.faq details');
  dets.forEach(function (d) {
    d.addEventListener('toggle', function () { if (d.open) dets.forEach(function (o) { if (o !== d) o.open = false; }); });
  });

  /* agreements gate */
  var gate = document.getElementById('gate'), check = document.getElementById('gate-check'), go = document.getElementById('gate-go');
  if (gate) {
  function openGate() {
    if (typeof gate.showModal === 'function') gate.showModal(); else gate.setAttribute('open', '');
    gate.querySelector('.gate-in').scrollTop = 0;
  }
  document.querySelectorAll('.ag-trigger').forEach(function (b) { b.addEventListener('click', openGate); });
  gate.querySelector('.gate-x').addEventListener('click', function () { gate.close(); });
  gate.addEventListener('click', function (e) { if (e.target === gate) gate.close(); });
  check.addEventListener('change', function () {
    go.classList.toggle('is-off', !check.checked);
    go.setAttribute('aria-disabled', !check.checked);
  });
  go.addEventListener('click', function (e) { if (!check.checked) e.preventDefault(); });
  }

  /* stay in the loop (preview: checks the fields, sends nothing) */
  var form = document.getElementById('loop-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = form.querySelector('.form-msg');
    var name = form.firstname.value.trim(), mail = form.email.value.trim();
    msg.hidden = false;
    if (!name) { msg.textContent = 'Please add your first name.'; form.firstname.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { msg.textContent = 'Please add a valid email address.'; form.email.focus(); return; }
    msg.textContent = 'Preview only: on wedeepen.com this sends your Four Pillars guide.';
  });
})();

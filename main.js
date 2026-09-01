/* ==========================================================================
   Picasso Captions — shared behaviour
   Vanilla, no dependencies. Every page loads this same file so it caches once.
   ========================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- splash ------------------------------------------------------------ */
  var splash = document.getElementById('splash');
  if (splash) {
    var kill = function () { splash.classList.add('done'); };
    window.addEventListener('load', function () { setTimeout(kill, reduced ? 60 : 900); });
    // never let a slow image hold the page hostage
    setTimeout(kill, 3200);
  }

  /* ---- smart sticky header ----------------------------------------------- */
  var hdr = document.querySelector('.hdr');
  var nav = document.querySelector('.nav');
  var burger = document.querySelector('.burger');
  var lastY = window.pageYOffset;
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset;
    // reappears on any upward scroll, from anywhere on the page
    if (!nav || !nav.classList.contains('open')) {
      if (y > lastY && y > 140) hdr.classList.add('hide');
      else hdr.classList.remove('hide');
    }
    lastY = y;
    ticking = false;
  }
  if (hdr) {
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) hdr.classList.remove('hide');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---- scroll reveal ------------------------------------------------------ */
  var revealables = document.querySelectorAll('[data-reveal]');
  if (revealables.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(revealables, function (el) { el.classList.add('seen'); });
    } else {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var d = parseFloat(en.target.getAttribute('data-reveal')) || 0;
          setTimeout(function () { en.target.classList.add('seen'); }, d * 1000);
          ro.unobserve(en.target);
        });
      }, { rootMargin: '0px 0px -9% 0px', threshold: 0.08 });
      Array.prototype.forEach.call(revealables, function (el) { ro.observe(el); });
    }
  }

  /* ---- hero headline lift ------------------------------------------------- */
  var lines = document.querySelectorAll('.hero h1 .ln i');
  if (lines.length) {
    Array.prototype.forEach.call(lines, function (el, i) {
      if (reduced) { el.style.transform = 'none'; el.style.opacity = 1; return; }
      el.style.transition = 'transform .95s cubic-bezier(.22,.61,.36,1) ' + (0.12 + i * 0.11) +
                            's, opacity .95s ease ' + (0.12 + i * 0.11) + 's';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.style.transform = 'translateY(0)'; el.style.opacity = 1; });
      });
    });
  }

  /* ---- scroll-linked tilt on photo tiles ----------------------------------
     Portfolio build, so the flourish is doing real work. Kept under 1 degree,
     driven off a single rAF loop rather than a raw scroll listener, and off
     entirely for reduced-motion or narrow screens. */
  var tiltables = document.querySelectorAll('[data-tilt]');
  if (tiltables.length && !reduced && window.innerWidth >= 760) {
    var tPending = false;
    var applyTilt = function () {
      var h = window.innerHeight;
      Array.prototype.forEach.call(tiltables, function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > h + 80) return;
        var mid = (r.top + r.height / 2 - h / 2) / h;   // -0.5 .. 0.5
        var dir = el.getAttribute('data-tilt') === '-' ? -1 : 1;
        el.style.transform = 'rotate(' + (mid * 0.9 * dir).toFixed(3) + 'deg)';
      });
      tPending = false;
    };
    window.addEventListener('scroll', function () {
      if (!tPending) { tPending = true; requestAnimationFrame(applyTilt); }
    }, { passive: true });
    window.addEventListener('resize', applyTilt, { passive: true });
    applyTilt();
  }

  /* ---- reel: autoplay in view + custom sound toggle ------------------------ */
  var vid = document.querySelector('[data-reel]');
  if (vid) {
    vid.muted = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
          else vid.pause();
        });
      }, { threshold: 0.45 }).observe(vid);
    }
    var snd = document.querySelector('[data-sound]');
    if (snd) {
      var onIcon = snd.querySelector('[data-on]');
      var offIcon = snd.querySelector('[data-off]');
      var label = snd.querySelector('[data-label]');
      snd.addEventListener('click', function () {
        vid.muted = !vid.muted;
        if (!vid.muted) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
        snd.setAttribute('aria-pressed', vid.muted ? 'false' : 'true');
        if (label) label.textContent = vid.muted ? 'Sound off' : 'Sound on';
        if (onIcon) onIcon.style.display = vid.muted ? 'none' : '';
        if (offIcon) offIcon.style.display = vid.muted ? '' : 'none';
      });
    }
  }

  /* ---- lightbox ----------------------------------------------------------- */
  var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-full]'));
  var lb = document.getElementById('lb');
  if (tiles.length && lb) {
    var lbImg = lb.querySelector('[data-lb-img]');
    var lbTitle = lb.querySelector('[data-lb-title]');
    var lbNote = lb.querySelector('[data-lb-note]');
    var lbCount = lb.querySelector('[data-lb-count]');
    var idx = 0, opener = null;

    function show(n) {
      idx = (n + tiles.length) % tiles.length;
      var t = tiles[idx];
      lbImg.classList.remove('in');
      var next = new Image();
      next.onload = function () {
        lbImg.src = next.src;
        lbImg.alt = t.getAttribute('data-alt') || '';
        requestAnimationFrame(function () { lbImg.classList.add('in'); });
      };
      next.src = t.getAttribute('data-full');
      lbTitle.textContent = t.getAttribute('data-title') || '';
      lbNote.textContent = t.getAttribute('data-note') || '';
      lbCount.textContent = (idx + 1) + ' / ' + tiles.length;
      // warm the neighbours so prev/next feel instant
      [1, -1].forEach(function (d) {
        var nb = tiles[(idx + d + tiles.length) % tiles.length];
        var pre = new Image(); pre.src = nb.getAttribute('data-full');
      });
    }

    function open(n, from) {
      opener = from || null;
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(function () { lb.classList.add('shown'); });
      show(n);
      lb.querySelector('.lb-close').focus();
    }
    function close() {
      lb.classList.remove('shown');
      document.body.style.overflow = '';
      setTimeout(function () {
        lb.classList.remove('open');
        lbImg.classList.remove('in');
        if (opener) opener.focus();
      }, 300);
    }

    tiles.forEach(function (t, i) {
      t.addEventListener('click', function () { open(i, t); });
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-stage')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
    });

    // swipe on touch
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 55) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });
  }

  /* ---- year in footer ----------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

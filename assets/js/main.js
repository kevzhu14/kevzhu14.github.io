/* =========================================================================
   Kevin Zhu — site behaviour
   Vanilla JS, no dependencies. Everything here is progressive enhancement:
   with JS off the page is still complete and readable.
   ========================================================================= */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     Portrait: fall back to a monogram if the photo is missing
     --------------------------------------------------------------------- */

  function portraitFallback() {
    var img = document.getElementById('portrait');
    if (!img) return;

    function swap() {
      if (document.getElementById('portrait-fallback')) return;
      var div = document.createElement('div');
      div.id = 'portrait-fallback';
      div.className = 'portrait portrait--fallback';
      div.setAttribute('role', 'img');
      div.setAttribute('aria-label', 'Kevin Zhu');
      div.textContent = img.dataset.initials || 'KZ';
      img.replaceWith(div);
    }

    img.addEventListener('error', swap);
    // Covers a cached failure that fired before this script ran
    if (img.complete && img.naturalWidth === 0) swap();
  }

  /* ---------------------------------------------------------------------
     Scroll-spy: highlight the nav link for the section you are reading
     --------------------------------------------------------------------- */

  function scrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    var byId = {};
    var sections = [];

    links.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var section = document.getElementById(id);
      if (!section) return;
      byId[id] = link;
      sections.push(section);
    });

    var visible = {};

    function paint() {
      var current = null;
      sections.forEach(function (section) {
        if (visible[section.id]) current = current || section.id;
      });

      // Past the last section (in the footer), keep the last one lit
      if (!current) {
        var scrolled = window.scrollY + window.innerHeight;
        if (scrolled >= document.body.scrollHeight - 4) {
          current = sections[sections.length - 1].id;
        }
      }

      links.forEach(function (link) {
        var isCurrent = link.getAttribute('href') === '#' + current;
        if (isCurrent) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      paint();
    }, {
      // Trigger when a section crosses the middle-upper part of the viewport
      rootMargin: '-20% 0px -70% 0px',
      threshold: 0
    });

    sections.forEach(function (section) { observer.observe(section); });
    window.addEventListener('scroll', paint, { passive: true });
    paint();
  }

  /* ---------------------------------------------------------------------
     Sticky header state + reading progress hairline
     --------------------------------------------------------------------- */

  function headerProgress() {
    var header = document.getElementById('site-header');
    var bar = document.getElementById('progress');
    if (!header) return;

    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || 0;
      header.classList.toggle('is-stuck', y > 8);

      if (bar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });

    window.addEventListener('resize', update);
    update();
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------------- */

  function reveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    root.classList.add('reveal-on');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    items.forEach(function (el) { observer.observe(el); });

    // Anything already on screen at load shows immediately
    requestAnimationFrame(function () {
      items.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add('is-visible');
        }
      });
    });
  }

  /* ---------------------------------------------------------------------
     Topic / type filters
     --------------------------------------------------------------------- */

  function filters() {
    var groups = document.querySelectorAll('[data-filter-group]');

    Array.prototype.forEach.call(groups, function (group) {
      var lists = Array.prototype.slice.call(document.querySelectorAll(group.dataset.filterGroup));
      if (!lists.length) return;

      var chips = Array.prototype.slice.call(group.querySelectorAll('[data-filter]'));
      var empty = lists[0].parentNode.querySelector('.filter-empty');

      function apply(value) {
        var shown = 0;

        lists.forEach(function (list) {
          var listShown = 0;

          Array.prototype.forEach.call(list.children, function (item) {
            var tags = (item.dataset.tags || '').split(/\s+/);
            var match = value === 'all' || tags.indexOf(value) !== -1;
            item.hidden = !match;
            if (match) listShown++;
          });

          // A list's own heading (e.g. "Selected projects") hides with it
          var head = list.previousElementSibling;
          if (head && head.classList.contains('subhead')) head.hidden = listShown === 0;

          shown += listShown;
        });

        chips.forEach(function (chip) {
          chip.setAttribute('aria-pressed', String(chip.dataset.filter === value));
        });

        if (empty) empty.hidden = shown !== 0;
      }

      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          // Clicking the active chip clears back to "all"
          var next = chip.getAttribute('aria-pressed') === 'true' ? 'all' : chip.dataset.filter;
          apply(next);
        });
      });
    });
  }

  /* ---------------------------------------------------------------------
     Expand all / collapse all
     --------------------------------------------------------------------- */

  function expandAll() {
    var buttons = document.querySelectorAll('[data-expand-all]');

    Array.prototype.forEach.call(buttons, function (button) {
      var entries = Array.prototype.slice.call(document.querySelectorAll(
        button.dataset.expandAll.split(',').map(function (sel) { return sel.trim() + ' details'; }).join(', ')));
      if (!entries.length) return;

      function sync() {
        var allOpen = entries.every(function (d) { return d.open; });
        button.setAttribute('aria-expanded', String(allOpen));
        button.textContent = allOpen ? 'Collapse all' : 'Expand all';
      }

      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        entries.forEach(function (d) { d.open = open; });
        sync();
      });

      entries.forEach(function (d) { d.addEventListener('toggle', sync); });
      sync();
    });
  }

  /* ---------------------------------------------------------------------
     Smooth scrolling that also moves keyboard focus
     --------------------------------------------------------------------- */

  function anchorFocus() {
    document.addEventListener('click', function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link) return;

      var id = link.getAttribute('href').slice(1);
      var target = id ? document.getElementById(id) : null;
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });

      // Move focus without a second jump
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });

      if (history.replaceState) history.replaceState(null, '', '#' + id);
    });
  }

  /* ---------------------------------------------------------------------
     Gallery lightbox: opens the large photo in a <dialog>. Without JS
     (or <dialog> support) the links simply open the image file.
     --------------------------------------------------------------------- */

  function lightbox() {
    var dialog = document.querySelector('.lightbox');
    // Each group pages through its own photos with the arrow keys
    var groups = ['.gallery__link', '.awards__photo', '.pubs__art'].map(function (sel) {
      return Array.prototype.slice.call(document.querySelectorAll(sel));
    }).filter(function (group) { return group.length; });
    if (!dialog || !groups.length || typeof dialog.showModal !== 'function') return;

    var img = dialog.querySelector('.lightbox__img');
    var caption = dialog.querySelector('.lightbox__caption');
    var links = groups[0];
    var current = 0;

    function show(i) {
      current = (i + links.length) % links.length;
      var link = links[current];
      var thumb = link.querySelector('img');
      var cap = link.parentElement.querySelector('figcaption');
      var text = link.getAttribute('data-caption') || (cap ? cap.textContent : '');
      img.src = link.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      caption.textContent = text.replace(/\s+/g, ' ').trim();
    }

    groups.forEach(function (group) {
      group.forEach(function (link, i) {
        link.addEventListener('click', function (event) {
          event.preventDefault();
          links = group;
          show(i);
          dialog.showModal();
        });
      });
    });

    dialog.querySelector('.lightbox__close').addEventListener('click', function () { dialog.close(); });

    // Clicking the dark area around the photo closes it
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog || event.target.classList.contains('lightbox__figure')) dialog.close();
    });

    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') { show(current + 1); event.preventDefault(); }
      if (event.key === 'ArrowLeft') { show(current - 1); event.preventDefault(); }
    });

    dialog.addEventListener('close', function () {
      img.removeAttribute('src');
      if (links[current]) links[current].focus({ preventScroll: true });
    });
  }

  /* ---------------------------------------------------------------------
     Print: open every collapsed entry so nothing is lost on paper
     --------------------------------------------------------------------- */

  function printing() {
    var wasOpen = [];

    window.addEventListener('beforeprint', function () {
      wasOpen = [];
      Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) {
        wasOpen.push(d.open);
        d.open = true;
      });
    });

    window.addEventListener('afterprint', function () {
      Array.prototype.forEach.call(document.querySelectorAll('details'), function (d, i) {
        d.open = wasOpen[i];
      });
    });
  }

  /* ---------------------------------------------------------------------
     Clear out the old Jekyll theme's service worker and its caches
     --------------------------------------------------------------------- */

  function dropStaleServiceWorkers() {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) { registration.unregister(); });
    }).catch(function () { /* nothing we can do */ });

    if (window.caches && caches.keys) {
      caches.keys().then(function (names) {
        names.forEach(function (name) { caches.delete(name); });
      }).catch(function () { /* nothing we can do */ });
    }
  }

  /* ---------------------------------------------------------------------
     Engagement events for GoatCounter (no-op if the counter is blocked
     or hasn't loaded). Page views are counted by count.js itself.
     --------------------------------------------------------------------- */

  function analytics() {
    function track(path, title) {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count({ path: path, title: title || path, event: true });
      }
    }

    function slug(text) {
      return text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    document.addEventListener('click', function (event) {
      var el = event.target.closest('a, button, summary');
      if (!el) return;

      // Contact buttons in the hero
      if (el.matches('a.link-chip')) {
        var label = el.textContent.trim();
        track('contact/' + slug(label), 'Contact: ' + label);
        return;
      }

      // Publication links
      if (el.matches('a[href*="doi.org"]')) {
        track('doi/' + el.getAttribute('href').replace(/^https?:\/\/doi\.org\//, ''), 'DOI: CoSyER preprint');
        return;
      }

      // Topic / type filters
      if (el.matches('[data-filter]')) {
        var group = el.closest('[data-filter-group]');
        var list = group ? group.dataset.filterGroup.split(',')[0].trim().replace('#', '').replace('-list', '') : 'list';
        track('filter/' + list + '/' + el.dataset.filter, 'Filter ' + list + ': ' + el.textContent.trim());
        return;
      }

      // Expand all (count expanding only)
      if (el.matches('[data-expand-all]')) {
        if (el.getAttribute('aria-expanded') !== 'true') {
          var which = el.dataset.expandAll.split(',')[0].trim().replace('#', '').replace('-list', '');
          track('expand-all/' + which, 'Expand all: ' + which);
        }
        return;
      }

      // A single research or teaching card being opened (state is pre-toggle here)
      if (el.matches('summary.entry__summary')) {
        var details = el.parentElement;
        if (details && !details.open) {
          var role = el.querySelector('.entry__role');
          var name = role ? role.firstChild.textContent.trim() : el.textContent.trim();
          track('open/' + slug(name), 'Opened: ' + name);
        }
      }
    }, true);  // capture: read each control's state before its own handler changes it
  }

  /* ------------------------------------------------------------------- */

  function init() {
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    portraitFallback();
    headerProgress();
    reveal();
    scrollSpy();
    filters();
    expandAll();
    anchorFocus();
    lightbox();
    printing();
    dropStaleServiceWorkers();
    analytics();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

(function () {
  'use strict';

  if (window.__shantiHubLoaded) {
    if (typeof window.__shantiHubSync === 'function') window.__shantiHubSync();
    return;
  }
  window.__shantiHubLoaded = true;

  var lastUser = null;
  var navResizeObs = null;
  var circlesResizeObs = null;

  function isRailMode() {
    return Boolean(window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches);
  }

  function currentSection() {
    var p = (window.location.pathname || '').toLowerCase();
    if (/\/lists(\/|$)/.test(p)) return 'lists';
    if (/\/admin(\/|$)/.test(p)) return 'admin';
    if (/\/mail(\/|$)/.test(p)) return 'mail';
    if (/\/questions(\/|$)/.test(p)) return 'questions';
    if (/\/personal(\/|$)/.test(p)) return 'shifts';
    if (/\/profile(\/|$)/.test(p)) {
      var sp = new URLSearchParams(window.location.search || '');
      return (sp.get('u') && !sp.get('me')) ? '' : 'profile';
    }
    return '';
  }

  function resolveHubHref(targetPath) {
    var nav = document.querySelector('header.site-nav');
    if (nav) {
      var links = nav.querySelectorAll('a[href]');
      var targets = ['about', 'mission', 'team', 'news', 'member-benefits', 'login', 'personal', 'profile', 'admin', 'lists', 'mail'];
      for (var i = 0; i < links.length; i++) {
        var href = links[i].getAttribute('href') || '';
        for (var t = 0; t < targets.length; t++) {
          var re = new RegExp('(^|/)' + targets[t] + '/?(?:\\?.*)?$');
          if (re.test(href)) {
            var resolved = href.replace(re, '$1' + targetPath);
            try {
              var u = new URL(resolved, window.location.href);
              if (u.origin === window.location.origin) return u.pathname + u.search;
            } catch (_) {}
            return resolved;
          }
        }
      }
    }
    return '/' + targetPath;
  }

  function syncTopNavMetrics() {
    var header = document.querySelector('header.site-nav');
    var root = document.documentElement;
    if (!header || !root) return;
    if (isRailMode()) {
      root.style.setProperty('--shanti-top-nav-h', '0px');
    } else {
      var rect = header.getBoundingClientRect();
      var h = Math.max(0, Math.floor(rect.height));
      root.style.setProperty('--shanti-top-nav-h', h + 'px');
    }
    var frame = document.getElementById('shanti-personal-frame');
    if (!frame) return;
    var inner = frame.querySelector('.shanti-personal-frame-inner');
    if (!inner) return;
    if (isRailMode()) {
      inner.style.maxWidth = '';
      return;
    }
    var circles = header.querySelector('nav.circles');
    var w = circles ? circles.getBoundingClientRect().width : 0;
    inner.style.maxWidth = w > 0 ? Math.round(w) + 'px' : '';
  }

  function ensureObservers() {
    var header = document.querySelector('header.site-nav');
    if (!header || typeof window.ResizeObserver !== 'function') return;
    if (!navResizeObs) {
      navResizeObs = new ResizeObserver(syncTopNavMetrics);
      navResizeObs.observe(header);
    }
    var circles = header.querySelector('nav.circles');
    if (circles && !circlesResizeObs) {
      circlesResizeObs = new ResizeObserver(syncTopNavMetrics);
      circlesResizeObs.observe(circles);
    }
  }

  function removeFrame() {
    var frame = document.getElementById('shanti-personal-frame');
    if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
    var legacy = document.getElementById('personal-hub-bar');
    if (legacy && legacy.parentNode) legacy.parentNode.removeChild(legacy);
    if (document.body) document.body.classList.remove('has-personal-frame');
    var mount = document.getElementById('personal-hub-mount');
    if (mount) { mount.innerHTML = ''; mount.style.display = 'none'; }
  }

  function updateActivePill(frame, sec) {
    if (!frame) return;
    var pills = frame.querySelectorAll('.phub-pill[data-phub-key]');
    for (var i = 0; i < pills.length; i++) {
      var key = pills[i].getAttribute('data-phub-key');
      pills[i].classList.toggle('is-active', key === sec);
      if (key === sec) pills[i].setAttribute('aria-current', 'page');
      else pills[i].removeAttribute('aria-current');
    }
  }

  function renderHub(user) {
    if (!user) return;
    lastUser = user;

    var sec = currentSection();
    // Personal menu only on own hub pages (own profile, admin, lists, mail, shifts)
    if (!sec) {
      removeFrame();
      return;
    }

    var header = document.querySelector('header.site-nav');
    if (!header || !header.parentNode) return;

    var isAdmin = Boolean(user.is_admin || user.role === 'admin');
    var firstName = String(user.display_name || user.name || '').trim().split(/\s+/)[0];
    var uid = String(user.id != null ? user.id : (user.email || firstName || 'user'));
    var adminFlag = isAdmin ? '1' : '0';

    var mount = document.getElementById('personal-hub-mount');
    if (mount) { mount.innerHTML = ''; mount.style.display = 'none'; }

    // If the persistent frame is already mounted for this user, NEVER recreate it —
    // just update the active pill in place for zero-flicker, zero-reload switching.
    var existing = document.getElementById('shanti-personal-frame');
    if (
      existing &&
      existing.parentNode === document.body &&
      existing.getAttribute('data-uid') === uid &&
      existing.getAttribute('data-admin') === adminFlag &&
      existing.getAttribute('data-name') === firstName
    ) {
      if (header.nextSibling !== existing) {
        header.parentNode.insertBefore(existing, header.nextSibling);
      }
      document.body.classList.add('has-personal-frame');
      updateActivePill(existing, sec);
      ensureObservers();
      syncTopNavMetrics();
      return;
    }

    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var legacy = document.getElementById('personal-hub-bar');
    if (legacy && legacy.parentNode) legacy.parentNode.removeChild(legacy);

    var frame = document.createElement('section');
    frame.id = 'shanti-personal-frame';
    frame.className = 'shanti-personal-frame';
    frame.setAttribute('data-spa-keep', '1');
    frame.setAttribute('data-uid', uid);
    frame.setAttribute('data-admin', adminFlag);
    frame.setAttribute('data-name', firstName);
    frame.setAttribute('aria-label', 'Personal navigation');

    var inner = document.createElement('div');
    inner.className = 'shanti-personal-frame-inner';

    var p = document.createElement('p');
    p.className = 'phub-welcome';
    p.textContent = 'Welcome home' + (firstName ? ', ' + firstName : '') + '. Here is your personal menu:';
    inner.appendChild(p);

    var row = document.createElement('div');
    row.className = 'phub-row';

    function addLink(label, targetPath, key) {
      var a = document.createElement('a');
      a.className = 'phub-pill' + (sec === key ? ' is-active' : '');
      a.setAttribute('data-phub-key', key);
      if (sec === key) a.setAttribute('aria-current', 'page');
      a.href = resolveHubHref(targetPath);
      a.textContent = label;
      row.appendChild(a);
    }

    function addBtn(label, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'phub-pill';
      b.textContent = label;
      b.addEventListener('click', onClick);
      row.appendChild(b);
    }

    addLink('Profile', 'profile/?me=1', 'profile');

    if (isAdmin) {
      addLink('Admin', 'admin/', 'admin');
      addLink('Lists', 'lists/', 'lists');
      addLink('Mail', 'mail/', 'mail');
      addLink('Questions', 'questions/', 'questions');
    }
    addLink('Shifts', 'personal/', 'shifts');

    addBtn('Exit', function () {
      this.disabled = true;
      window.__shantiMe = null;
      lastUser = null;
      removeFrame();
      fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
        .catch(function () {})
        .finally(function () { window.location.href = resolveHubHref('about/'); });
    });

    inner.appendChild(row);
    frame.appendChild(inner);

    // Mount directly below the untouched top navigation header
    header.parentNode.insertBefore(frame, header.nextSibling);
    document.body.classList.add('has-personal-frame');
    ensureObservers();
    syncTopNavMetrics();
  }

  window.addEventListener('resize', syncTopNavMetrics);
  window.addEventListener('load', syncTopNavMetrics);

  window.__shantiHubRender = renderHub;

  // Called by top-menu.js on every SPA navigation / popstate:
  // keeps #shanti-personal-frame mounted without reload/flicker across personal links,
  // and removes it immediately on any non-personal link.
  function syncHub() {
    var sec = currentSection();
    if (!sec) {
      removeFrame();
      return;
    }
    var u = lastUser || window.__shantiMe;
    if (u) {
      renderHub(u);
      return;
    }
    fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (d) {
        if (d && d.authenticated && d.user) {
          window.__shantiMe = d.user;
          renderHub(d.user);
        }
      });
  }
  window.__shantiHubSync = syncHub;
  window.addEventListener('popstate', syncHub);

  function boot() {
    if (window.__shantiMe) { renderHub(window.__shantiMe); return; }
    fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (d) {
        if (d && d.authenticated && d.user) {
          window.__shantiMe = d.user;
          renderHub(d.user);
        }
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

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
    if (/\/hub\/testimonials(\/|$)/.test(p)) return 'testimonials';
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
      var targets = ['about', 'mission', 'team', 'news', 'member-benefits', 'login', 'personal', 'profile', 'admin', 'lists', 'mail', 'questions', 'hub/testimonials'];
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
    conceptSequence++;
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

  var reviewData = window.__shantiReviewData || null;
  var reviewSequence = 0;
  var reviewUser = null;

  function applyReviewPills() {
    var frame = document.getElementById('shanti-personal-frame');
    if (!frame) return;
    var row = frame.querySelector('.phub-row');
    if (!row) return;
    var old = row.querySelectorAll('[data-review-pill]');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    if (!lastUser || !reviewData || !reviewData.signed_in) return;

    var exit = null;
    for (var j = 0; j < row.children.length; j++) {
      if (row.children[j].tagName === 'BUTTON') exit = row.children[j];
    }
    function add(label, target, key) {
      var a = document.createElement('a');
      a.className = 'phub-pill';
      a.setAttribute('data-review-pill', key);
      a.setAttribute('data-phub-key', key);
      if (currentSection() === key) { a.classList.add('is-active'); a.setAttribute('aria-current', 'page'); }
      a.setAttribute('data-no-spa', '');
      var hashIndex = target.indexOf('#');
      var path = hashIndex < 0 ? target : target.slice(0, hashIndex);
      var hash = hashIndex < 0 ? '' : target.slice(hashIndex);
      a.href = resolveHubHref(path) + hash;
      a.textContent = label;
      row.insertBefore(a, exit);
    }
    var isAuthor = Boolean(reviewData.reviews && reviewData.reviews.length);
    var isInvitee = Boolean(reviewData.requests && reviewData.requests.length);
    if (reviewData.admin || isAuthor || isInvitee) {
      add('Testimonials', 'hub/testimonials/', 'testimonials');
    }
  }

  function refreshReviews(uid) {
    if (/(^|\.)github\.io$/i.test(window.location.hostname)) return;
    var seq = ++reviewSequence;
    fetch('/api/cat-routine/review-mine', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (seq !== reviewSequence || reviewUser !== uid || !lastUser || !d || !d.ok) return;
        reviewData = d;
        window.__shantiReviewData = d;
        applyReviewPills();
      }).catch(function () {});
  }

  window.addEventListener('shanti:reviews-change', function (e) {
    if (!e.detail || !e.detail.signed_in) return;
    reviewSequence++;
    reviewData = e.detail;
    applyReviewPills();
  });

  function syncReviews(uid) {
    if (reviewUser === uid) {
      applyReviewPills();
      refreshReviews(uid);
      return;
    }
    if (reviewUser !== null) {
      reviewData = null;
      window.__shantiReviewData = null;
    }
    reviewUser = uid;
    applyReviewPills();
    refreshReviews(uid);
  }

  var conceptSequence = 0;
  var hubScriptUrl = document.currentScript && document.currentScript.src;

  function conceptRelativeHref(target) {
    var page = window.location;
    var base;
    if (hubScriptUrl) {
      base = new URL('./', hubScriptUrl);
    } else {
      var resolved = new URL(resolveHubHref(target), page.href);
      base = new URL('../', resolved.href.endsWith('/') ? resolved.href : resolved.href + '/');
    }
    var dest = new URL(target, base);
    var from = page.pathname.split('/');
    from.pop();
    var to = dest.pathname.split('/');
    while (from.length && to.length && from[0] === to[0]) {
      from.shift();
      to.shift();
    }
    var rel = from.map(function () { return '..'; }).concat(to).join('/');
    return rel || './';
  }

  function clearConceptPills(frame) {
    var scope = frame || document;
    var old = scope.querySelectorAll('[data-concept-pill]');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
  }

  function refreshConceptPills(frame) {
    if (/(^|\.)github\.io$/i.test(window.location.hostname)) return;
    var seq = ++conceptSequence;
    var user = lastUser;
    if (!frame || !user) { clearConceptPills(frame); return; }
    if (!(user.is_admin || user.role === 'admin' || user.role === 'founder')) {
      clearConceptPills(frame);
      return;
    }
    var uid = frame.getAttribute('data-uid');
    function current() {
      return seq === conceptSequence && frame.isConnected &&
        document.getElementById('shanti-personal-frame') === frame &&
        lastUser && frame.getAttribute('data-uid') === uid;
    }
    fetch('/api/hub/concepts', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!current()) return;
        if (!d || d.allowed !== true || String(d.user_id) !== uid || !Array.isArray(d.links)) {
          clearConceptPills(frame);
          return;
        }
        var row = frame.querySelector('.phub-row');
        if (!row) return;
        clearConceptPills(frame);
        var before = row.querySelector('[data-phub-key="shifts"]') || row.querySelector('button');
        d.links.forEach(function (item) {
          var a = document.createElement('a');
          a.className = 'phub-pill';
          a.setAttribute('data-concept-pill', item.key);
          a.setAttribute('data-phub-key', item.key);
          a.setAttribute('data-no-spa', '');
          a.rel = 'nofollow';
          a.href = conceptRelativeHref(item.path);
          a.textContent = item.label;
          row.insertBefore(a, before);
        });
      }).catch(function () {
        if (current()) clearConceptPills(frame);
      });
  }

  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    clearConceptPills();
    var frame = document.getElementById('shanti-personal-frame');
    if (frame) refreshConceptPills(frame);
  });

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
      refreshConceptPills(existing);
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
      if (/^https:\/\//.test(targetPath)) {
        a.href = targetPath;
        a.target = '_blank';
        a.rel = 'noopener';
        a.setAttribute('data-no-spa', '');
      } else {
        a.href = resolveHubHref(targetPath);
      }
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
      addLink('Opendex', 'https://www.opendex.dj/dashboard/notifications', 'opendex-notifications');
      addLink('Questions', 'questions/', 'questions');
    }
    addLink('Shifts', 'personal/', 'shifts');

    addBtn('Exit', function () {
      this.disabled = true;
      window.__shantiMe = null;
      lastUser = null;
      reviewSequence++;
      reviewData = null;
      window.__shantiReviewData = null;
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
    refreshConceptPills(frame);
    syncReviews(uid);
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
      var before = document.getElementById('shanti-personal-frame');
      renderHub(u);
      if (before && before === document.getElementById('shanti-personal-frame') && reviewUser !== null) refreshReviews(reviewUser);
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

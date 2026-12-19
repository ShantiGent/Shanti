(function () {
  var nav = document.querySelector('header.site-nav');
  var btn = nav ? nav.querySelector('[data-menu-toggle]') : null;
  var drawer = nav ? nav.querySelector('#site-menu-drawer') : null;

  function setMenuOpen(open) {
    if (!drawer || !btn) return;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (nav && btn && drawer) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMenuOpen(drawer.hidden);
    });
    document.addEventListener('click', function (e) {
      if (!drawer.hidden && !nav.contains(e.target)) {
        setMenuOpen(false);
      }
    });
    drawer.querySelectorAll('a, button').forEach(function (el) {
      el.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });
  }

  // Inject shared Dance Guidelines modal once
  var modal = document.getElementById('dance-guidelines-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'dance-guidelines-modal';
    modal.className = 'guidelines-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'guidelines-modal-title');
    modal.innerHTML = [
      '<div class="guidelines-backdrop" data-guidelines-close></div>',
      '<div class="guidelines-card">',
      '  <button type="button" class="guidelines-close" data-guidelines-close aria-label="Close dance guidelines">&times;</button>',
      '  <p class="guidelines-eyebrow">Somatic Tribal Ecstatic Dance · Principles</p>',
      '  <h2 id="guidelines-modal-title" class="guidelines-title">Dance Guidelines</h2>',
      '  <div class="guidelines-divider"></div>',
      '  <div class="guidelines-group">',
      '    <h3>On the Dancefloor</h3>',
      '    <ul class="guidelines-list">',
      '      <li><strong>No drugs &amp; no alcohol</strong> — we gather in a completely substance-free space.</li>',
      '      <li><strong>No talking on the dancefloor</strong> — if you need to talk with somebody, please talk silently at the altar.</li>',
      '      <li><strong>We dance barefoot</strong> — there is a soft floor to dance, jump, and play.</li>',
      '      <li><strong>Consent first</strong> — if you want to dance with somebody, ask for consent.</li>',
      '    </ul>',
      '  </div>',
      '  <div class="guidelines-group">',
      '    <h3>Glow-in-the-Dark Bracelets</h3>',
      '    <div class="bracelet-row">',
      '      <div class="bracelet-pill"><strong><span class="bracelet-dot red" aria-hidden="true"></span>Red bracelet</strong><br>Wear around your wrist if you want to dance alone.</div>',
      '      <div class="bracelet-pill"><strong><span class="bracelet-dot green" aria-hidden="true"></span>Green bracelet</strong><br>Wear around your wrist if you are open to dance with everybody.</div>',
      '    </div>',
      '    <p class="guidelines-note">You can change bracelets anytime during the dance.</p>',
      '  </div>',
      '  <div class="guidelines-group">',
      '    <h3>In the Space</h3>',
      '    <ul class="guidelines-list">',
      '      <li>Water, fruits, and bracelets are on the counter.</li>',
      '      <li>The makeup station is to the left of the discobar / DJ.</li>',
      '      <li>The altar is to the right of the discobar / DJ — you can pick oracle cards there.</li>',
      '    </ul>',
      '  </div>',
      '</div>'
    ].join('\n');
    document.body.appendChild(modal);
  }

  var lastTrigger = null;
  function openGuidelines(trigger) {
    lastTrigger = trigger || document.activeElement;
    setMenuOpen(false);
    modal.hidden = false;
    var closeBtn = modal.querySelector('.guidelines-close');
    if (closeBtn) closeBtn.focus();
  }
  function closeGuidelines() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  document.addEventListener('click', function (e) {
    var openEl = e.target && e.target.closest ? e.target.closest('[data-guidelines-open]') : null;
    if (openEl) {
      e.preventDefault();
      openGuidelines(openEl);
      return;
    }
    var closeEl = e.target && e.target.closest ? e.target.closest('[data-guidelines-close]') : null;
    if (closeEl) {
      closeGuidelines();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modal && !modal.hidden) {
        closeGuidelines();
      } else if (drawer && !drawer.hidden) {
        setMenuOpen(false);
        if (btn) btn.focus();
      }
    }
  });

  // =========================================================================
  // Zero-reload SPA navigation: keep <header class="site-nav">, fonts.css,
  // and top-menu.css permanently mounted across all page switches.
  // =========================================================================
  var NON_HTML_EXT = /\.(pdf|jpe?g|png|gif|webp|svg|ico|mp3|wav|ogg|mp4|webm|zip|json|xml|txt|csv|woff2?|ttf|css|js)$/i;

  function isPersistentStylesheet(href) {
    if (!href) return false;
    var clean = href.split('?')[0].split('#')[0].toLowerCase();
    return /(?:^|\/)fonts\.css$/.test(clean) || /(?:^|\/)top-menu\.css$/.test(clean);
  }

  function isTopMenuScript(el) {
    var src = (el && el.getAttribute && el.getAttribute('src')) || '';
    return /(?:^|\/)top-menu\.js(?:\?|#|$)/i.test(src);
  }

  function normalizePath(pathname) {
    var p = (pathname || '/').replace(/\/index\.html$/i, '/');
    if (p.charAt(p.length - 1) !== '/') p += '/';
    return p;
  }

  // Convert mounted header's own <img src> and <a href> to absolute paths once
  // so it never breaks when navigating between /, /opendex/, /team/, /profile/, etc.
  function absolutizeHeader(headerEl) {
    if (!headerEl) return;
    headerEl.setAttribute('data-spa-keep', '1');
    headerEl.querySelectorAll('img[src]').forEach(function (img) {
      var raw = img.getAttribute('src');
      if (!raw || /^data:/i.test(raw)) return;
      try {
        var u = new URL(raw, window.location.href);
        if (u.origin === window.location.origin) {
          img.setAttribute('src', u.pathname + u.search + u.hash);
        }
      } catch (_) {}
    });
    headerEl.querySelectorAll('a[href]').forEach(function (a) {
      var raw = a.getAttribute('href');
      if (!raw || /^(mailto:|tel:|javascript:|#)/i.test(raw)) return;
      try {
        var u = new URL(raw, window.location.href);
        if (u.origin === window.location.origin) {
          a.setAttribute('href', u.pathname + u.search + u.hash);
        }
      } catch (_) {}
    });
  }

  // Mark initial stylesheets and styles so fonts.css & top-menu.css stay mounted forever
  function initHeadStyles() {
    document.head.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
      var href = link.getAttribute('href') || '';
      if (isPersistentStylesheet(href)) {
        try {
          var u = new URL(href, window.location.href);
          if (u.origin === window.location.origin) {
            link.setAttribute('href', u.pathname + u.search);
          }
        } catch (_) {}
        link.setAttribute('data-spa-keep', '1');
      } else {
        link.setAttribute('data-spa-page-style', '1');
      }
    });
    document.querySelectorAll('style').forEach(function (st) {
      if (!st.hasAttribute('data-spa-keep')) {
        st.setAttribute('data-spa-page-style', '1');
      }
    });
  }

  function updateActiveCircles(targetPathname) {
    if (!nav) return;
    var current = normalizePath(targetPathname || window.location.pathname);
    nav.querySelectorAll('.circles a[href]').forEach(function (a) {
      try {
        var u = new URL(a.getAttribute('href'), window.location.origin);
        a.classList.toggle('active', normalizePath(u.pathname) === current);
      } catch (_) {
        a.classList.remove('active');
      }
    });
  }

  // Warm-cache the 5 space logos after initial load so switching circles
  // paints the top logo instantaneously with zero download wait or shift.
  function warmSpaceLogos() {
    if (!nav) return;
    var firstCircle = nav.querySelector('.circles a[href]');
    if (!firstCircle) return;
    var base;
    try {
      base = new URL(firstCircle.getAttribute('href'), window.location.origin).href;
    } catch (_) {
      return;
    }
    var logos = [
      'carousel-assets/somatic-logo-wreath.png',
      'ecstatic-sundays/logo.png',
      'opendex/logo.png',
      'amara-village/logo.png',
      'waves-of-music/logo.png'
    ];
    var run = function () {
      logos.forEach(function (rel) {
        try {
          var img = new Image();
          img.decoding = 'async';
          img.src = new URL(rel, base).href;
        } catch (_) {}
      });
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 1500 });
    } else {
      setTimeout(run, 400);
    }
  }

  // Track listeners added by SPA-executed page scripts so navigating away
  // cleans them up and never double-fires click/change/keydown handlers.
  var pageCleanups = [];
  function cleanupPageListeners() {
    while (pageCleanups.length) {
      var fn = pageCleanups.pop();
      try { fn(); } catch (_) {}
    }
    if (typeof window.__shantiPageCleanup === 'function') {
      try { window.__shantiPageCleanup(); } catch (_) {}
      window.__shantiPageCleanup = null;
    }
    window.__shantiBeforeNavigate = null;
  }

  function executePageScripts(doc, targetHref) {
    var scripts = [];
    doc.querySelectorAll('script').forEach(function (s) {
      if (isTopMenuScript(s)) return;
      var t = (s.getAttribute('type') || '').trim().toLowerCase();
      if (t && t !== 'text/javascript' && t !== 'application/javascript' && t !== 'module') return;
      scripts.push(s);
    });
    if (!scripts.length) return;

    var origDocAdd = document.addEventListener;
    var origWinAdd = window.addEventListener;

    document.addEventListener = function (type, listener, options) {
      if (type === 'DOMContentLoaded' && typeof listener === 'function') {
        setTimeout(function () {
          try { listener.call(document, new Event('DOMContentLoaded')); } catch (err) { console.error('[spa dcl]', err); }
        }, 0);
        return;
      }
      origDocAdd.call(document, type, listener, options);
      pageCleanups.push(function () {
        document.removeEventListener(type, listener, options);
      });
    };

    window.addEventListener = function (type, listener, options) {
      origWinAdd.call(window, type, listener, options);
      pageCleanups.push(function () {
        window.removeEventListener(type, listener, options);
      });
    };

    try {
      scripts.forEach(function (orig) {
        var el = document.createElement('script');
        el.setAttribute('data-spa-page-script', '1');
        for (var i = 0; i < orig.attributes.length; i++) {
          var attr = orig.attributes[i];
          if (attr.name === 'src') {
            try {
              var su = new URL(attr.value, targetHref);
              el.setAttribute('src', su.href);
            } catch (_) {
              el.setAttribute('src', attr.value);
            }
          } else {
            el.setAttribute(attr.name, attr.value);
          }
        }
        if (!orig.hasAttribute('src')) {
          el.textContent = orig.textContent;
        }
        try {
          document.body.appendChild(el);
        } catch (err) {
          console.error('[spa script]', err);
        }
      });
    } finally {
      document.addEventListener = origDocAdd;
      window.addEventListener = origWinAdd;
    }
  }

  // HTML prefetch cache (reused on click for instant transitions)
  var htmlCache = typeof Map !== 'undefined' ? new Map() : null;
  function cacheKeyFor(u) {
    return u.pathname + u.search;
  }

  function fetchPageHtml(u) {
    var key = cacheKeyFor(u);
    if (htmlCache && htmlCache.has(key)) {
      return htmlCache.get(key);
    }
    var p = window.fetch(u.href, {
      credentials: 'same-origin',
      headers: { 'Accept': 'text/html' }
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var ct = (r.headers.get('content-type') || '').toLowerCase();
      if (ct && ct.indexOf('text/html') === -1 && ct.indexOf('application/xhtml') === -1) {
        throw new Error('Non-HTML content-type: ' + ct);
      }
      return r.text();
    }).catch(function (err) {
      if (htmlCache) htmlCache.delete(key);
      throw err;
    });
    if (htmlCache) htmlCache.set(key, p);
    return p;
  }

  function isInternalSpaUrl(u) {
    if (!u) return false;
    if (u.origin !== window.location.origin) return false;
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    if (u.pathname.indexOf('/api/') === 0) return false;
    if (NON_HTML_EXT.test(u.pathname)) return false;
    return true;
  }

  function getLinkTarget(a) {
    if (!a) return null;
    if (a.hasAttribute('download') || a.hasAttribute('data-no-spa') || a.hasAttribute('data-guidelines-open')) return null;
    var target = (a.getAttribute('target') || '').trim().toLowerCase();
    if (target && target !== '_self') return null;
    var raw = (a.getAttribute('href') || '').trim();
    if (!raw || raw.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(raw)) return null;
    try {
      var u = new URL(a.href, window.location.href);
      return isInternalSpaUrl(u) ? u : null;
    } catch (_) {
      return null;
    }
  }

  function prefetchUrl(u) {
    if (!u || !isInternalSpaUrl(u)) return;
    if (normalizePath(u.pathname) === normalizePath(window.location.pathname) && u.search === window.location.search) return;
    fetchPageHtml(u).catch(function () {});
  }

  var navSeq = 0;
  var lastSpaUrl = window.location.href;

  function runBeforeNavigateGuard(u, push, onProceed) {
    if (typeof window.__shantiBeforeNavigate !== 'function') {
      onProceed();
      return;
    }
    var restorePopUrl = function () {
      if (!push && window.history && window.history.pushState) {
        try { window.history.pushState({ spa: true, url: lastSpaUrl }, '', lastSpaUrl); } catch (_) {}
      }
    };
    try {
      var res = window.__shantiBeforeNavigate(u);
      if (res === false) {
        restorePopUrl();
        return;
      }
      if (res && typeof res.then === 'function') {
        res.then(function (allow) {
          if (allow) {
            onProceed();
          } else {
            restorePopUrl();
          }
        }).catch(function () {
          restorePopUrl();
        });
        return;
      }
      onProceed();
    } catch (_) {
      onProceed();
    }
  }
  function scrollForTarget(u) {
    if (u.hash) {
      var id = decodeURIComponent(u.hash.slice(1));
      var targetEl = id ? document.getElementById(id) : null;
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }

  function navigateTo(targetHref, opts) {
    opts = opts || {};
    var push = opts.push !== false;
    var u;
    try {
      u = new URL(targetHref, window.location.href);
    } catch (_) {
      window.location.href = targetHref;
      return;
    }
    if (!isInternalSpaUrl(u) || !nav || typeof window.DOMParser !== 'function' || !window.history || !window.history.pushState) {
      window.location.href = u.href;
      return;
    }

    runBeforeNavigateGuard(u, push, function () {
    var seq = ++navSeq;
    fetchPageHtml(u).then(function (html) {
      if (seq !== navSeq) return;
      var parser = new DOMParser();
      var doc = parser.parseFromString(html, 'text/html');
      if (!doc || !doc.body || !doc.querySelector('header.site-nav')) {
        window.location.href = u.href;
        return;
      }

      // 1. Clean up previous SPA page's document/window listeners
      cleanupPageListeners();

      // 2. Push URL BEFORE inserting styles & DOM so relative URLs resolve to targetHref
      if (push) {
        window.history.pushState({ spa: true, url: u.href }, '', u.href);
      }
      lastSpaUrl = u.href;

      // 3. Update title & meta description
      if (doc.title) document.title = doc.title;
      var nextDesc = doc.querySelector('meta[name="description"]');
      var curDesc = document.querySelector('meta[name="description"]');
      if (nextDesc && curDesc) {
        curDesc.setAttribute('content', nextDesc.getAttribute('content') || '');
      } else if (nextDesc && !curDesc) {
        var meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        meta.setAttribute('content', nextDesc.getAttribute('content') || '');
        document.head.appendChild(meta);
      }

      // 4. Swap page-specific styles while keeping fonts.css & top-menu.css permanently mounted
      document.querySelectorAll('[data-spa-page-style="1"]').forEach(function (el) {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
      doc.querySelectorAll('link[rel="stylesheet"], style').forEach(function (el) {
        if (el.tagName === 'LINK') {
          var href = el.getAttribute('href') || '';
          if (isPersistentStylesheet(href)) return;
          var link = document.createElement('link');
          link.setAttribute('rel', 'stylesheet');
          link.setAttribute('href', href);
          link.setAttribute('data-spa-page-style', '1');
          document.head.appendChild(link);
        } else if (el.tagName === 'STYLE') {
          var st = document.createElement('style');
          st.setAttribute('data-spa-page-style', '1');
          st.textContent = el.textContent;
          document.head.appendChild(st);
        }
      });

      // 5. Remove old non-persistent body children & insert new body content after header
      var toRemove = [];
      for (var i = 0; i < document.body.childNodes.length; i++) {
        var child = document.body.childNodes[i];
        if (child.nodeType === 1) {
          if (
            child === nav ||
            child === modal ||
            child.hasAttribute('data-spa-keep') ||
            isTopMenuScript(child)
          ) {
            continue;
          }
        }
        toRemove.push(child);
      }
      toRemove.forEach(function (n) {
        if (n.parentNode) n.parentNode.removeChild(n);
      });

      var frag = document.createDocumentFragment();
      for (var j = 0; j < doc.body.childNodes.length; j++) {
        var node = doc.body.childNodes[j];
        if (node.nodeType === 1) {
          if (node.matches && node.matches('header.site-nav')) continue;
          if (node.id === 'dance-guidelines-modal') continue;
          if (node.tagName === 'SCRIPT') continue;
          if (node.tagName === 'STYLE') continue;
        }
        var imported = document.importNode(node, true);
        if (imported.nodeType === 1 && !imported.hidden) {
          imported.classList.add('spa-fade-in');
        }
        frag.appendChild(imported);
      }
      if (nav.nextSibling) {
        document.body.insertBefore(frag, nav.nextSibling);
      } else {
        document.body.appendChild(frag);
      }

      // 6. Update active circle, close drawer/modal, scroll
      updateActiveCircles(u.pathname);
      setMenuOpen(false);
      closeGuidelines();
      scrollForTarget(u);

      // 7. Re-execute page-specific scripts
      executePageScripts(doc, u.href);
    }).catch(function () {
      if (seq !== navSeq) return;
      window.location.href = u.href;
    });
    });
  }

  // Boot SPA setup if header.site-nav is present
  if (nav && typeof window.fetch === 'function' && typeof window.DOMParser === 'function' && window.history && window.history.pushState) {
    absolutizeHeader(nav);
    if (modal) modal.setAttribute('data-spa-keep', '1');
    initHeadStyles();
    updateActiveCircles(window.location.pathname);
    warmSpaceLogos();

    try {
      window.history.replaceState({ spa: true, url: window.location.href }, '', window.location.href);
    } catch (_) {}

    // Hover & touchstart prefetching on all internal links
    var onPrefetchIntent = function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      var u = getLinkTarget(a);
      if (u) prefetchUrl(u);
    };
    document.addEventListener('mouseenter', onPrefetchIntent, true);
    document.addEventListener('touchstart', onPrefetchIntent, { capture: true, passive: true });

    // Intercept clicks on same-origin internal links
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      var u = getLinkTarget(a);
      if (!u) return;

      var sameDoc =
        normalizePath(u.pathname) === normalizePath(window.location.pathname) &&
        u.search === window.location.search;
      if (sameDoc) {
        if (!u.hash) {
          e.preventDefault();
          setMenuOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          setMenuOpen(false);
        }
        return;
      }

      e.preventDefault();
      setMenuOpen(false);
      navigateTo(u.href, { push: true });
    });

    // Handle browser Back / Forward
    window.addEventListener('popstate', function () {
      navigateTo(window.location.href, { push: false });
    });
  }

  function resolveMenuHref(targetPath) {
    if (!drawer) return '/' + targetPath;
    var links = drawer.querySelectorAll('.nav-drawer-list a[href]');
    var targets = ['about', 'mission', 'team', 'login', 'personal'];
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      for (var t = 0; t < targets.length; t++) {
        var re = new RegExp('(^|/)' + targets[t] + '/?$');
        if (re.test(href)) {
          return href.replace(re, '$1' + targetPath);
        }
      }
    }
    return '/' + targetPath;
  }

  function syncAdminMenuItem(isAdmin) {
    if (!drawer) return;
    var existing = drawer.querySelector('[data-admin-menu-item]');
    if (!isAdmin) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var firstList = drawer.querySelector('.nav-drawer-list');
    if (!firstList) return;
    var li = document.createElement('li');
    li.className = 'nav-drawer-admin';
    li.setAttribute('data-admin-menu-item', '1');
    var a = document.createElement('a');
    a.setAttribute('href', resolveMenuHref('admin/'));
    a.innerHTML = '<span>Administrator</span><span class="drawer-sub">Schedule DB</span>';
    a.addEventListener('click', function () {
      setMenuOpen(false);
    });
    li.appendChild(a);
    firstList.insertBefore(li, firstList.firstChild);
  }

  function syncMyProfileMenuItem(isAuthenticated) {
    if (!drawer) return;
    var existing = drawer.querySelector('[data-my-profile-menu-item]');
    if (!isAuthenticated) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    var firstList = drawer.querySelector('.nav-drawer-list');
    if (!firstList) return;
    var adminItem = firstList.querySelector('[data-admin-menu-item]');
    if (existing) {
      // Ensure it sits right after Administrator (if present) or at the top
      if (adminItem && adminItem.nextSibling !== existing) {
        firstList.insertBefore(existing, adminItem.nextSibling);
      } else if (!adminItem && firstList.firstChild !== existing) {
        firstList.insertBefore(existing, firstList.firstChild);
      }
      return;
    }
    var li = document.createElement('li');
    li.className = 'nav-drawer-my-profile';
    li.setAttribute('data-my-profile-menu-item', '1');
    var a = document.createElement('a');
    a.setAttribute('href', resolveMenuHref('profile/?me=1'));
    a.innerHTML = '<span>My Profile</span><span class="drawer-sub">Edit</span>';
    a.addEventListener('click', function () {
      setMenuOpen(false);
    });
    li.appendChild(a);
    if (adminItem) {
      firstList.insertBefore(li, adminItem.nextSibling);
    } else {
      firstList.insertBefore(li, firstList.firstChild);
    }
  }

// =========================================================================
  // Mini Retro Shanti TV slideshow (left of the TRIBE button)
  // Cycles through member profiles (public founders, plus all Tribe members
  // when signed in) and Latest News highlights. Click opens /news/.
  // =========================================================================
  var tvState = {
    el: null,
    screen: null,
    slides: [],
    index: 0,
    timer: null,
    tribeLoaded: false
  };

  function getInitials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'S';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function firstWordName(name) {
    var clean = String(name || '').split('(')[0].trim();
    var parts = clean.split(/\s+/).filter(Boolean);
    return parts[0] || clean || 'Tribe';
  }

  function buildDefaultTvSlides() {
    var newsSlides = [
      { kind: 'news', kicker: 'NEWS', label: '19 Dec' },
      { kind: 'news', kicker: 'NEW', label: 'Tribe Mode' },
      { kind: 'news', kicker: 'NEW', label: 'Admin DB' },
      { kind: 'news', kicker: 'LAUNCH', label: 'Shanti v1' }
    ];
    var founderSlides = [
      { kind: 'profile', name: 'Tim', photo: resolveMenuHref('team/photos/tim.jpg') },
      { kind: 'profile', name: 'Chris', photo: resolveMenuHref('team/photos/chris.jpg') },
      { kind: 'profile', name: 'Sander', photo: resolveMenuHref('team/photos/sander.jpg') }
    ];
    return interleaveTvSlides(founderSlides, newsSlides);
  }

  function interleaveTvSlides(profileSlides, newsSlides) {
    var out = [];
    var pi = 0;
    var ni = 0;
    while (pi < profileSlides.length || ni < newsSlides.length) {
      if (ni < newsSlides.length) out.push(newsSlides[ni++]);
      if (pi < profileSlides.length) out.push(profileSlides[pi++]);
      if (pi < profileSlides.length && ni >= newsSlides.length) {
        out.push(profileSlides[pi++]);
      }
    }
    return out;
  }

  function createTvSlideEl(slide) {
    var el = document.createElement('div');
    el.className = 'shanti-tv-slide ' + (slide.kind === 'news' ? 'is-news' : 'is-profile');
    if (slide.kind === 'profile') {
      if (slide.photo) {
        var img = document.createElement('img');
        img.className = 'shanti-tv-avatar';
        img.src = slide.photo;
        img.alt = '';
        img.loading = 'eager';
        img.decoding = 'async';
        img.onerror = function () {
          if (!img.parentNode) return;
          var fallback = document.createElement('span');
          fallback.className = 'shanti-tv-initials';
          fallback.textContent = getInitials(slide.name);
          img.parentNode.replaceChild(fallback, img);
        };
        el.appendChild(img);
      } else {
        var badge = document.createElement('span');
        badge.className = 'shanti-tv-initials';
        badge.textContent = getInitials(slide.name);
        el.appendChild(badge);
      }
      var textWrap = document.createElement('span');
      textWrap.className = 'shanti-tv-text';
      var lbl = document.createElement('span');
      lbl.className = 'shanti-tv-label';
      lbl.textContent = firstWordName(slide.name);
      textWrap.appendChild(lbl);
      el.appendChild(textWrap);
    } else {
      var nWrap = document.createElement('span');
      nWrap.className = 'shanti-tv-text';
      var kicker = document.createElement('span');
      kicker.className = 'shanti-tv-kicker';
      kicker.textContent = slide.kicker || 'NEWS';
      var nLbl = document.createElement('span');
      nLbl.className = 'shanti-tv-label';
      nLbl.textContent = slide.label || 'Latest';
      nWrap.appendChild(kicker);
      nWrap.appendChild(nLbl);
      el.appendChild(nWrap);
    }
    return el;
  }

  function renderTvSlides(slides) {
    if (!tvState.screen || !slides || !slides.length) return;
    tvState.slides = slides;
    tvState.index = 0;
    // Remove old slide nodes while preserving the live dot
    var oldSlides = tvState.screen.querySelectorAll('.shanti-tv-slide');
    for (var i = 0; i < oldSlides.length; i++) {
      oldSlides[i].parentNode.removeChild(oldSlides[i]);
    }
    for (var j = 0; j < slides.length; j++) {
      var node = createTvSlideEl(slides[j]);
      if (j === 0) node.classList.add('is-visible');
      tvState.screen.appendChild(node);
    }
    if (tvState.timer) clearInterval(tvState.timer);
    if (slides.length > 1) {
      tvState.timer = setInterval(function () {
        if (!tvState.screen) return;
        var nodes = tvState.screen.querySelectorAll('.shanti-tv-slide');
        if (nodes.length < 2) return;
        nodes[tvState.index % nodes.length].classList.remove('is-visible');
        tvState.index = (tvState.index + 1) % nodes.length;
        nodes[tvState.index].classList.add('is-visible');
      }, 3500);
    }
  }

  function mountMiniTv() {
    if (!nav) return;
    var rightGroup = nav.querySelector('.top-bar-right');
    var loginTarget = rightGroup ? rightGroup.querySelector('.nav-btn-login') : null;
    if (!rightGroup || !loginTarget) return;
    if (rightGroup.querySelector('[data-shanti-tv]')) return;

    var tvLink = document.createElement('a');
    tvLink.className = 'shanti-tv';
    tvLink.setAttribute('data-shanti-tv', '1');
    tvLink.setAttribute('href', resolveMenuHref('news/'));
    tvLink.setAttribute('aria-label', 'Shanti TV — Latest News & Tribe Slideshow');
    tvLink.setAttribute('title', 'Shanti TV · Latest News & Tribe');

    var screen = document.createElement('span');
    screen.className = 'shanti-tv-screen';
    screen.setAttribute('aria-hidden', 'true');

    var dot = document.createElement('span');
    dot.className = 'shanti-tv-dot';
    screen.appendChild(dot);

    tvLink.appendChild(screen);
    rightGroup.insertBefore(tvLink, loginTarget);

    tvState.el = tvLink;
    tvState.screen = screen;
    renderTvSlides(buildDefaultTvSlides());
  }

  function resolveTvPhotoUrl(rawUrl) {
    if (!rawUrl) return '';
    if (/^https?:\/\//i.test(rawUrl) || rawUrl.indexOf('/api/') === 0 || rawUrl.indexOf('/') === 0) {
      return rawUrl;
    }
    return resolveMenuHref('team/' + rawUrl.replace(/^\.\//, ''));
  }

  function loadTribeTvProfiles() {
    if (tvState.tribeLoaded || typeof window.fetch !== 'function') return;
    tvState.tribeLoaded = true;
    window.fetch('/api/profiles', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.profiles) || !data.profiles.length) return;
        var profileSlides = [];
        for (var i = 0; i < data.profiles.length && profileSlides.length < 12; i++) {
          var p = data.profiles[i];
          if (!p || !p.display_name) continue;
          profileSlides.push({
            kind: 'profile',
            name: p.display_name,
            photo: resolveTvPhotoUrl(p.photo_url || '')
          });
        }
        if (!profileSlides.length) return;
        var newsSlides = [
          { kind: 'news', kicker: 'NEWS', label: '19 Dec' },
          { kind: 'news', kicker: 'NEW', label: 'Tribe Mode' },
          { kind: 'news', kicker: 'NEW', label: 'Admin DB' },
          { kind: 'news', kicker: 'LAUNCH', label: 'Shanti v1' }
        ];
        renderTvSlides(interleaveTvSlides(profileSlides, newsSlides));
      })
      .catch(function () { /* Stay on default founder + news slides */ });
  }

  mountMiniTv();

  // Quietly check /api/me and update Login button + Administrator & My Profile menu items when authenticated
  var loginBtn = nav ? nav.querySelector('.nav-btn-login') : null;
  function refreshAuthStatus() {
    if (!nav || typeof window.fetch !== 'function') return;
    window.fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.authenticated || !data.user) {
          syncAdminMenuItem(false);
          syncMyProfileMenuItem(false);
          return;
        }
        var rawName = (data.user.display_name || data.user.name || '').trim();
        if (loginBtn) {
          loginBtn.classList.add('is-logged-in');
          var rightGroup = loginBtn.closest('.top-bar-right');
          if (rightGroup) rightGroup.classList.add('is-logged-in');
          var currentHref = loginBtn.getAttribute('href') || '';
          if (/\/login\/?$/.test(currentHref)) {
            loginBtn.setAttribute('href', currentHref.replace(/\/login\/?$/, '/personal/'));
          } else if (currentHref.indexOf('../') === 0 || currentHref === './') {
            loginBtn.setAttribute('href', '../personal/');
          } else if (currentHref.indexOf('/personal/') === -1) {
            loginBtn.setAttribute('href', './personal/');
          }
          loginBtn.setAttribute('title', 'Open your personal portal (' + (rawName || 'Member') + ')');
        }
        var isAdmin = Boolean(data.user.is_admin || data.user.role === 'admin');
        syncAdminMenuItem(isAdmin);
        syncMyProfileMenuItem(true);
        loadTribeTvProfiles();
      })
      .catch(function () { /* Static preview or offline — stay silent */ });
  }
  window.shantiRefreshAuth = refreshAuthStatus;
  refreshAuthStatus();
})();

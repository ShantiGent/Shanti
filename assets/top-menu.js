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
    var topNews = nav.querySelector('[data-top-news-btn]');
    if (topNews) {
      try {
        var nu = new URL(topNews.getAttribute('href'), window.location.origin);
        topNews.classList.toggle('is-active', normalizePath(nu.pathname) === current);
      } catch (_) {}
    }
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
      base = new URL('../', new URL(firstCircle.getAttribute('href'), window.location.href)).href;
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

      doc.body.querySelectorAll('header.site-nav').forEach(function (el) { el.remove(); });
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
    var existingMail = drawer.querySelector('[data-admin-mail-menu-item]');
    if (!isAdmin) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      if (existingMail && existingMail.parentNode) existingMail.parentNode.removeChild(existingMail);
      return;
    }
    var firstList = drawer.querySelector('.nav-drawer-list');
    if (!firstList) return;
    if (!existing) {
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
      existing = li;
    }
    if (!existingMail) {
      var mailLi = document.createElement('li');
      mailLi.className = 'nav-drawer-admin nav-drawer-mail';
      mailLi.setAttribute('data-admin-mail-menu-item', '1');
      var mailA = document.createElement('a');
      mailA.setAttribute('href', resolveMenuHref('mail/'));
      mailA.innerHTML = '<span>Shanti Mail</span><span class="drawer-sub">@shanti.gent</span>';
      mailA.addEventListener('click', function () {
        setMenuOpen(false);
      });
      mailLi.appendChild(mailA);
      firstList.insertBefore(mailLi, existing.nextSibling);
    } else if (existing.nextSibling !== existingMail) {
      firstList.insertBefore(existingMail, existing.nextSibling);
    }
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
    var adminItem = firstList.querySelector('[data-admin-mail-menu-item]') || firstList.querySelector('[data-admin-menu-item]');
    if (existing) {
      // Ensure it sits right after Administrator / Shanti Mail (if present) or at the top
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
  // Globe NEWS button (left of brand) + Mini Retro Shanti TV (right of brand)
  // Clicking the mini TV pops up a retro wooden-cabinet CRT television with
  // weird dancing legs, sparking rabbit-ear antennas, CH-/CH+ static burst,
  // member profiles + news channels, volume/mute, and vintage lounge music.
  // =========================================================================
  var tvState = {
    btn: null,
    screen: null,
    slides: [],
    index: 0,
    timer: null,
    tribeLoaded: false,
    channels: [],
    chIndex: 0,
    modal: null,
    isOpen: false,
    autoTimer: null,
    sparkTimer: null,
    staticTimer: null,
    volume: 0.55,
    muted: false,
    audio: null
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

  function resolveTvPhotoUrl(rawUrl) {
    if (!rawUrl) return '';
    if (/^https?:\/\//i.test(rawUrl) || rawUrl.indexOf('/api/') === 0 || rawUrl.indexOf('/') === 0) {
      return rawUrl;
    }
    return resolveMenuHref('team/' + rawUrl.replace(/^\.\//, ''));
  }

  function buildNewsChannels() {
    return [
      {
        kind: 'news',
        tag: 'LATEST NEWS',
        title: 'Tribe Mode & Schedule DB',
        role: 'Saturday, 19 December 2026',
        bio: 'TRIBE dual-LED button, dancing retro Shanti TV, Google & Facebook sign-in, Co-Founder Schedule DB, My Profile, and Tribe-only member privacy.',
        href: resolveMenuHref('news/#article-2026-12-19'),
        cta: 'Read Latest News'
      },
      {
        kind: 'news',
        tag: 'SHANTI ARCHIVE',
        title: 'Shanti.gent First Version',
        role: 'Wednesday, 2 December 2026',
        bio: 'The very first version of shanti.gent went live in Gent — opening with Christophe\u2019s note and blossoming into our five-circle sanctuary.',
        href: resolveMenuHref('news/#article-2026-12-02'),
        cta: 'Read Launch Story'
      }
    ];
  }

  function buildFounderChannels() {
    return [
      {
        kind: 'profile',
        tag: 'TRIBE · FOUNDER',
        slug: 'tim',
        name: 'Tim',
        title: 'Tim',
        role: 'Co-founder · shanti.gent vzw',
        bio: 'Co-founder and board member of shanti.gent vzw and co-organizer of weekly Thursday Somatic Tribal Ecstatic Dance in Ghent.',
        photo: resolveMenuHref('team/photos/tim.jpg'),
        href: resolveMenuHref('profile/?u=tim'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · FOUNDER',
        slug: 'chris',
        name: 'Chris',
        title: 'Chris',
        role: 'Co-founder · Architect & Composer',
        bio: 'Engineer-architect, composer, and community builder — from Ecstatic Dance in India and a Spanish burncamp to Amara Village and Shanti in Ghent.',
        photo: resolveMenuHref('team/photos/chris.jpg'),
        href: resolveMenuHref('profile/?u=chris'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · FOUNDER',
        slug: 'sander',
        name: 'Sander',
        title: 'Sander',
        role: 'Co-founder · Person / OpenDex',
        bio: 'Ghent DJ known as Person, founder of OpenDex, and co-founder of Ita Vero BV — building open, fair spaces where artists and dancefloors meet.',
        photo: resolveMenuHref('team/photos/sander.jpg'),
        href: resolveMenuHref('profile/?u=sander'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'iris',
        name: 'Iris',
        title: 'Iris',
        role: 'Shanti Host',
        bio: 'Warm-hearted Shanti host opening the Thursday circle and guiding dancers into embodied presence.',
        photo: resolveMenuHref('team/photos/iris.jpg'),
        href: resolveMenuHref('profile/?u=iris'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'igor',
        name: 'Igor',
        title: 'Igor',
        role: 'Shanti Host',
        bio: 'Dedicated Shanti host holding grounded somatic openings and caring for the Thursday dance floor.',
        photo: resolveMenuHref('team/photos/igor.jpg'),
        href: resolveMenuHref('profile/?u=igor'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'nancy',
        name: 'Nancy',
        title: 'Nancy',
        role: 'Shanti Host',
        bio: 'Shanti host bringing warmth, care, and luminous presence to our Ghent dance circles.',
        photo: resolveMenuHref('team/photos/nancy.jpg'),
        href: resolveMenuHref('profile/?u=nancy'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'sophia',
        name: 'Sophia',
        title: 'Sophia',
        role: 'Shanti Host',
        bio: 'Shanti host welcoming dancers and holding the Thursday circle in Ghent.',
        photo: '',
        href: resolveMenuHref('profile/?u=sophia'),
        cta: 'Open Profile'
      }
    ];
  }

  function interleaveTvSlides(profileSlides, newsSlides) {
    var out = [];
    var pi = 0;
    var ni = 0;
    while (pi < profileSlides.length || ni < newsSlides.length) {
      if (pi < profileSlides.length) out.push(profileSlides[pi++]);
      if (ni < newsSlides.length) out.push(newsSlides[ni++]);
      if (pi < profileSlides.length && ni >= newsSlides.length) out.push(profileSlides[pi++]);
    }
    return out;
  }

  function buildDefaultTvSlides() {
    var newsSlides = [
      { kind: 'news', kicker: 'SHANTI', label: 'TV' },
      { kind: 'news', kicker: 'NEWS', label: '19 Dec' },
      { kind: 'news', kicker: 'NEW', label: 'Tribe' },
      { kind: 'news', kicker: 'LIVE', label: 'Tune In' }
    ];
    var founderSlides = [
      { kind: 'profile', name: 'Tim', photo: resolveMenuHref('team/photos/tim.jpg') },
      { kind: 'profile', name: 'Chris', photo: resolveMenuHref('team/photos/chris.jpg') },
      { kind: 'profile', name: 'Sander', photo: resolveMenuHref('team/photos/sander.jpg') }
    ];
    return interleaveTvSlides(founderSlides, newsSlides);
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
      kicker.textContent = slide.kicker || 'TV';
      var nLbl = document.createElement('span');
      nLbl.className = 'shanti-tv-label';
      nLbl.textContent = slide.label || 'Shanti';
      nWrap.appendChild(kicker);
      nWrap.appendChild(nLbl);
      el.appendChild(nWrap);
    }
    return el;
  }

  function renderMiniTvSlides(slides) {
    if (!tvState.screen || !slides || !slides.length) return;
    tvState.slides = slides;
    tvState.index = 0;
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

  // Mount classic Globe-with-NEWS-banner SVG button on the LEFT of Shanti.gent VZW
  function mountTopNewsBtn() {
    if (!nav) return;
    var leftGroup = nav.querySelector('.top-bar-left');
    if (!leftGroup || leftGroup.querySelector('[data-top-news-btn]')) return;
    var a = document.createElement('a');
    a.className = 'nav-btn-news-globe';
    a.setAttribute('data-top-news-btn', '1');
    a.setAttribute('href', resolveMenuHref('news/'));
    a.setAttribute('aria-label', 'Latest News');
    a.setAttribute('title', 'Latest News & Shanti.gent Timeline');
    a.innerHTML = [
      '<svg viewBox="0 0 40 36" fill="none" aria-hidden="true">',
      '  <circle cx="20" cy="18" r="15.2" fill="#4a3525"/>',
      '  <ellipse cx="20" cy="18" rx="7.2" ry="15.2" stroke="#fbf6ee" stroke-width="1.35"/>',
      '  <line x1="20" y1="2.8" x2="20" y2="33.2" stroke="#fbf6ee" stroke-width="1.1"/>',
      '  <path d="M7.6 10.6C11.4 12.4 15.6 13.2 20 13.2C24.4 13.2 28.6 12.4 32.4 10.6" stroke="#fbf6ee" stroke-width="1.3" stroke-linecap="round"/>',
      '  <path d="M7.6 25.4C11.4 23.6 15.6 22.8 20 22.8C24.4 22.8 28.6 23.6 32.4 25.4" stroke="#fbf6ee" stroke-width="1.3" stroke-linecap="round"/>',
      '  <rect x="1.2" y="12.2" width="37.6" height="11.6" rx="2.6" fill="#fbf6ee" stroke="#4a3525" stroke-width="1.6"/>',
      '  <text x="20" y="20.7" text-anchor="middle" fill="#4a3525" font-family="Helvetica, Arial, sans-serif" font-size="8.6" font-weight="800" letter-spacing="0.6">NEWS</text>',
      '</svg>'
    ].join('');
    if (/\/news\/?$/i.test(window.location.pathname)) {
      a.classList.add('is-active');
    }
    leftGroup.appendChild(a);
  }

  // Procedural 1920s-50s Vintage Gramophone Lounge Synth (Web Audio API)
  function createVintageAudio() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    var ctx = new AudioCtx();
    var master = ctx.createGain();
    master.gain.value = tvState.muted ? 0 : tvState.volume * 0.45;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 145;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2350;
    lp.Q.value = 1.1;

    hp.connect(lp);
    lp.connect(master);
    master.connect(ctx.destination);

    // Subtle soft vinyl crackle
    var crackleLen = ctx.sampleRate * 3;
    var crackleBuf = ctx.createBuffer(1, crackleLen, ctx.sampleRate);
    var chData = crackleBuf.getChannelData(0);
    var lastOut = 0;
    for (var i = 0; i < crackleLen; i++) {
      var white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      var dust = Math.random() < 0.00055 ? (Math.random() * 0.35 - 0.175) : 0;
      chData[i] = lastOut * 0.22 + dust;
    }
    var crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = crackleBuf;
    crackleSrc.loop = true;
    var crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.065;
    crackleSrc.connect(crackleGain);
    crackleGain.connect(master);
    crackleSrc.start();

    var CHORDS = [
      { bass: 130.81, notes: [261.63, 329.63, 392.00, 493.88], mel: [659.25, 0, 587.33, 523.25] },
      { bass: 110.00, notes: [220.00, 261.63, 329.63, 392.00], mel: [493.88, 0, 523.25, 440.00] },
      { bass: 146.83, notes: [293.66, 349.23, 440.00, 523.25], mel: [587.33, 0, 659.25, 523.25] },
      { bass: 98.00,  notes: [246.94, 293.66, 349.23, 440.00], mel: [493.88, 440.00, 392.00, 0] },
      { bass: 164.81, notes: [246.94, 293.66, 392.00, 493.88], mel: [587.33, 0, 523.25, 493.88] },
      { bass: 110.00, notes: [220.00, 277.18, 329.63, 392.00], mel: [554.37, 0, 493.88, 440.00] },
      { bass: 146.83, notes: [261.63, 329.63, 349.23, 440.00], mel: [523.25, 587.33, 659.25, 0] },
      { bass: 98.00,  notes: [246.94, 329.63, 349.23, 440.00], mel: [523.25, 493.88, 440.00, 392.00] }
    ];

    var step = 0;
    var stepTimer = null;

    function playTone(freq, startTime, dur, vol, type, detuneCents) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      if (detuneCents) osc.detune.setValueAtTime(detuneCents, startTime);
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(vol, startTime + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      osc.connect(g);
      g.connect(hp);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.04);
    }

    function tick() {
      if (ctx.state !== 'running') return;
      var now = ctx.currentTime + 0.02;
      var bar = Math.floor(step / 4) % CHORDS.length;
      var beat = step % 4;
      var chord = CHORDS[bar];

      if (beat === 0) {
        playTone(chord.bass, now, 0.52, 0.24, 'sine', -3);
      } else if (beat === 2) {
        playTone(chord.bass * 1.498, now, 0.44, 0.18, 'sine', 2);
      }
      if (beat === 0 || beat === 2) {
        var cVol = beat === 0 ? 0.075 : 0.048;
        var cDur = beat === 0 ? 0.92 : 0.52;
        for (var n = 0; n < chord.notes.length; n++) {
          var wobble = ((step + n) % 2 === 0 ? 4 : -4);
          playTone(chord.notes[n], now + n * 0.012, cDur, cVol, 'triangle', wobble);
        }
      }
      var mFreq = chord.mel[beat];
      if (mFreq) {
        playTone(mFreq, now + 0.015, 0.46, 0.068, 'sine', 3);
      }
      step = (step + 1) % (CHORDS.length * 4);
    }

    function startLoop() {
      if (stepTimer) return;
      tick();
      stepTimer = setInterval(tick, 260);
    }

    function stopLoop() {
      if (stepTimer) {
        clearInterval(stepTimer);
        stepTimer = null;
      }
    }

    function playSoftWhoosh(durSec, startFreq, endFreq, vol) {
      if (tvState.muted || tvState.volume <= 0 || ctx.state !== 'running') return;
      var now = ctx.currentTime;
      var len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      var smooth = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        smooth = smooth * 0.88 + white * 0.12;
        var env = Math.sin(Math.PI * (i / len));
        d[i] = smooth * env;
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(startFreq, now);
      f.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + durSec);
      f.Q.value = 0.55;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol * tvState.volume, now + durSec * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      src.connect(f);
      f.connect(g);
      g.connect(ctx.destination);
      src.start(now);
    }

    return {
      ctx: ctx,
      setVolume: function (v, muted) {
        var target = muted ? 0 : Math.max(0, Math.min(1, v)) * 0.45;
        master.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
      },
      resume: function () {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        startLoop();
      },
      suspend: function () {
        stopLoop();
        if (ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      },
      staticSfx: function () {
        playSoftWhoosh(0.28, 620, 220, 0.055);
      },
      sparkSfx: function () {
        playSoftWhoosh(0.20, 760, 280, 0.036);
      }
    };
  }

  function ensureRetroTvModal() {
    var existing = document.getElementById('shanti-tv-modal');
    if (existing) {
      tvState.modal = existing;
      return existing;
    }

    var m = document.createElement('div');
    m.id = 'shanti-tv-modal';
    m.className = 'rtv-modal';
    m.hidden = true;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', 'Shanti Retro Television');
    m.setAttribute('data-spa-keep', '1');

    m.innerHTML = [
      '<div class="rtv-backdrop" data-rtv-close></div>',
      '<div class="rtv-shell">',
      '  <div class="rtv-body-wrap">',
      '    <div class="rtv-antennas" data-rtv-antennas aria-hidden="true">',
      '      <svg viewBox="0 0 170 54" fill="none">',
      '        <rect x="66" y="42" width="38" height="10" rx="5" fill="#2b1b11" stroke="#c59f6d" stroke-width="1.5"/>',
      '        <line x1="78" y1="44" x2="26" y2="8" stroke="#d9c3a3" stroke-width="2.6" stroke-linecap="round"/>',
      '        <line x1="92" y1="44" x2="144" y2="8" stroke="#d9c3a3" stroke-width="2.6" stroke-linecap="round"/>',
      '        <circle cx="26" cy="8" r="4.5" fill="#f3d9a8" stroke="#5b3b1c" stroke-width="1.2"/>',
      '        <circle cx="144" cy="8" r="4.5" fill="#f3d9a8" stroke="#5b3b1c" stroke-width="1.2"/>',
      '        <g class="rtv-spark-group">',
      '          <polyline points="30,9 52,16 68,5 88,18 106,6 124,15 140,9" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      '          <polyline points="30,9 52,16 68,5 88,18 106,6 124,15 140,9" stroke="#fde047" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>',
      '          <path d="M18 3 L23 7 M26 -1 L26 3 M14 11 L20 10 M152 3 L147 7 M144 -1 L144 3 M156 11 L150 10" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>',
      '        </g>',
      '      </svg>',
      '    </div>',
      '    <div class="rtv-cabinet">',
      '      <div class="rtv-screen-bezel">',
      '        <div class="rtv-screen" data-rtv-screen>',
      '          <div class="rtv-osd">',
      '            <span class="rtv-osd-ch"><span class="rtv-osd-dot"></span><span data-rtv-ch-num>CH 01</span></span>',
      '            <span class="rtv-osd-tag" data-rtv-ch-tag>TRIBE PROFILE</span>',
      '          </div>',
      '          <div class="rtv-channel-content" data-rtv-stage></div>',
      '          <div class="rtv-screen-foot">',
      '            <span data-rtv-foot-left>SHANTI·TV · GHENT</span>',
      '            <span data-rtv-foot-vol>VOL 55%</span>',
      '          </div>',
      '          <canvas class="rtv-static-canvas" data-rtv-static width="160" height="120" aria-hidden="true"></canvas>',
      '        </div>',
      '      </div>',
      '      <div class="rtv-panel">',
      '        <div class="rtv-badge">Shanti·TV</div>',
      '        <div class="rtv-grille" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>',
      '        <div class="rtv-ctrl-group">',
      '          <span class="rtv-ctrl-label">Channel</span>',
      '          <div class="rtv-ch-buttons">',
      '            <button type="button" class="rtv-btn" data-rtv-prev aria-label="Previous channel">CH &minus;</button>',
      '            <button type="button" class="rtv-btn" data-rtv-next aria-label="Next channel">CH +</button>',
      '          </div>',
      '        </div>',
      '        <div class="rtv-ctrl-group">',
      '          <span class="rtv-ctrl-label">Volume</span>',
      '          <div class="rtv-vol-row">',
      '            <input type="range" class="rtv-vol-slider" data-rtv-vol min="0" max="100" value="55" aria-label="Television volume">',
      '            <button type="button" class="rtv-btn rtv-btn-mute" data-rtv-mute>Sound On</button>',
      '          </div>',
      '        </div>',
      '        <button type="button" class="rtv-btn rtv-btn-power" data-rtv-close>&#x23FB; Power Off</button>',
      '      </div>',
      '    </div>',
      '    <div class="rtv-legs" aria-hidden="true">',
      '      <svg viewBox="0 0 240 82" fill="none">',
      '        <g class="rtv-leg-left">',
      '          <path d="M78 6 Q60 30 70 55" stroke="#231710" stroke-width="8" stroke-linecap="round"/>',
      '          <path d="M68 46 L71 54" stroke="#fbf6ee" stroke-width="7.5" stroke-linecap="round"/>',
      '          <path d="M69 49 L70 51" stroke="#e07c24" stroke-width="7.5" stroke-linecap="round"/>',
      '          <g class="rtv-shoe-left">',
      '            <path d="M73 54 C74 62 56 67 44 65 C37 64 36 57 44 55 C53 53 64 53 73 54 Z" fill="#6b341c" stroke="#c59f6d" stroke-width="1.6"/>',
      '            <ellipse cx="47" cy="58" rx="4" ry="2" fill="rgba(255,235,205,.38)"/>',
      '          </g>',
      '        </g>',
      '        <g class="rtv-leg-right">',
      '          <path d="M162 6 Q180 30 170 55" stroke="#231710" stroke-width="8" stroke-linecap="round"/>',
      '          <path d="M172 46 L169 54" stroke="#fbf6ee" stroke-width="7.5" stroke-linecap="round"/>',
      '          <path d="M171 49 L170 51" stroke="#e07c24" stroke-width="7.5" stroke-linecap="round"/>',
      '          <g class="rtv-shoe-right">',
      '            <path d="M167 54 C166 62 184 67 196 65 C203 64 204 57 196 55 C187 53 176 53 167 54 Z" fill="#6b341c" stroke="#c59f6d" stroke-width="1.6"/>',
      '            <ellipse cx="193" cy="58" rx="4" ry="2" fill="rgba(255,235,205,.38)"/>',
      '          </g>',
      '        </g>',
      '      </svg>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(m);
    tvState.modal = m;

    m.querySelectorAll('[data-rtv-close]').forEach(function (el) {
      el.addEventListener('click', function () { closeRetroTv(); });
    });
    var prevBtn = m.querySelector('[data-rtv-prev]');
    var nextBtn = m.querySelector('[data-rtv-next]');
    var volInput = m.querySelector('[data-rtv-vol]');
    var muteBtn = m.querySelector('[data-rtv-mute]');

    if (prevBtn) prevBtn.addEventListener('click', function () { switchTvChannel(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { switchTvChannel(1); });
    if (volInput) {
      volInput.addEventListener('input', function () {
        tvState.volume = Math.max(0, Math.min(1, Number(volInput.value) / 100));
        if (tvState.volume > 0 && tvState.muted) tvState.muted = false;
        syncTvAudioUi();
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        tvState.muted = !tvState.muted;
        if (!tvState.muted && tvState.volume === 0) {
          tvState.volume = 0.5;
          if (volInput) volInput.value = '50';
        }
        syncTvAudioUi();
      });
    }

    return m;
  }

  function syncTvAudioUi() {
    var m = tvState.modal;
    if (!m) return;
    var effectiveMuted = tvState.muted || tvState.volume <= 0;
    m.classList.toggle('is-muted', effectiveMuted);
    var muteBtn = m.querySelector('[data-rtv-mute]');
    if (muteBtn) {
      muteBtn.classList.toggle('is-muted', effectiveMuted);
      muteBtn.textContent = effectiveMuted ? 'Muted' : 'Sound On';
    }
    var footVol = m.querySelector('[data-rtv-foot-vol]');
    if (footVol) {
      footVol.textContent = effectiveMuted ? 'MUTE' : ('VOL ' + Math.round(tvState.volume * 100) + '%');
    }
    if (tvState.audio) {
      tvState.audio.setVolume(tvState.volume, effectiveMuted);
    }
  }

  function triggerAntennaSpark(withSound) {
    var m = tvState.modal;
    if (!m || !tvState.isOpen) return;
    var ant = m.querySelector('[data-rtv-antennas]');
    if (!ant) return;
    ant.classList.remove('is-sparking');
    void ant.offsetWidth;
    ant.classList.add('is-sparking');
    if (withSound && tvState.audio) tvState.audio.sparkSfx();
    setTimeout(function () {
      if (ant) ant.classList.remove('is-sparking');
    }, 320);
  }

  function scheduleNextSpark() {
    if (tvState.sparkTimer) clearTimeout(tvState.sparkTimer);
    if (!tvState.isOpen) return;
    var delay = 3600 + Math.floor(Math.random() * 4800);
    tvState.sparkTimer = setTimeout(function () {
      if (!tvState.isOpen) return;
      triggerAntennaSpark(true);
      scheduleNextSpark();
    }, delay);
  }

  function drawStaticSnow(durationMs) {
    var m = tvState.modal;
    if (!m) return;
    var screen = m.querySelector('[data-rtv-screen]');
    var canvas = m.querySelector('[data-rtv-static]');
    if (!screen || !canvas) return;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    screen.classList.add('is-static');
    var w = canvas.width;
    var h = canvas.height;
    var img = ctx.createImageData(w, h);
    var endAt = Date.now() + (durationMs || 180);

    function frame() {
      var data = img.data;
      for (var i = 0; i < data.length; i += 4) {
        var v = Math.floor(Math.random() * 235);
        data[i] = v;
        data[i + 1] = Math.floor(v * 0.96);
        data[i + 2] = Math.floor(v * 0.88);
        data[i + 3] = 245;
      }
      ctx.putImageData(img, 0, 0);
      if (Date.now() < endAt && tvState.isOpen) {
        tvState.staticTimer = setTimeout(frame, 36);
      } else {
        screen.classList.remove('is-static');
      }
    }
    if (tvState.staticTimer) clearTimeout(tvState.staticTimer);
    frame();
  }

  function renderTvChannel() {
    var m = tvState.modal;
    if (!m || !tvState.channels.length) return;
    var ch = tvState.channels[tvState.chIndex % tvState.channels.length];
    var chNumEl = m.querySelector('[data-rtv-ch-num]');
    var chTagEl = m.querySelector('[data-rtv-ch-tag]');
    var stageEl = m.querySelector('[data-rtv-stage]');
    var footLeft = m.querySelector('[data-rtv-foot-left]');

    var numStr = String((tvState.chIndex % tvState.channels.length) + 1);
    if (numStr.length < 2) numStr = '0' + numStr;
    if (chNumEl) chNumEl.textContent = 'CH ' + numStr;
    if (chTagEl) chTagEl.textContent = ch.tag || 'SHANTI·TV';
    var totalStr = String(tvState.channels.length);
    if (totalStr.length < 2) totalStr = '0' + totalStr;
    if (footLeft) footLeft.textContent = 'CH ' + numStr + '/' + totalStr + ' · SHANTI·TV';

    if (!stageEl) return;
    stageEl.innerHTML = '';

    if (ch.kind === 'profile') {
      var pWrap = document.createElement('div');
      pWrap.className = 'rtv-portrait-wrap';
      if (ch.photo) {
        var img = document.createElement('img');
        img.className = 'rtv-portrait';
        img.src = ch.photo;
        img.alt = ch.title || 'Tribe member';
        img.onerror = function () {
          if (!img.parentNode) return;
          var mono = document.createElement('div');
          mono.className = 'rtv-portrait-monogram';
          mono.textContent = getInitials(ch.title);
          img.parentNode.replaceChild(mono, img);
        };
        pWrap.appendChild(img);
      } else {
        var mono = document.createElement('div');
        mono.className = 'rtv-portrait-monogram';
        mono.textContent = getInitials(ch.title);
        pWrap.appendChild(mono);
      }
      stageEl.appendChild(pWrap);
    }

    var h3 = document.createElement('h3');
    h3.className = 'rtv-ch-title';
    h3.textContent = ch.title || 'Shanti Tribe';
    stageEl.appendChild(h3);

    if (ch.role) {
      var roleEl = document.createElement('div');
      roleEl.className = 'rtv-ch-role';
      roleEl.textContent = ch.role;
      stageEl.appendChild(roleEl);
    }

    if (ch.bio) {
      var bioEl = document.createElement('p');
      bioEl.className = 'rtv-ch-bio';
      bioEl.textContent = ch.bio.length > 155 ? ch.bio.slice(0, 152).trim() + '\u2026' : ch.bio;
      stageEl.appendChild(bioEl);
    }

    if (ch.href) {
      var link = document.createElement('a');
      link.className = 'rtv-ch-link';
      link.href = ch.href;
      link.textContent = (ch.cta || 'Open') + ' \u2192';
      link.addEventListener('click', function () {
        closeRetroTv();
      });
      stageEl.appendChild(link);
    }
  }

  function resetTvAutoAdvance() {
    if (tvState.autoTimer) clearInterval(tvState.autoTimer);
    if (!tvState.isOpen || tvState.channels.length < 2) return;
    tvState.autoTimer = setInterval(function () {
      if (!tvState.isOpen) return;
      switchTvChannel(1, { gentle: true });
    }, 9000);
  }

  function switchTvChannel(delta, opts) {
    if (!tvState.channels.length) return;
    opts = opts || {};
    var len = tvState.channels.length;
    tvState.chIndex = (tvState.chIndex + delta + len) % len;
    drawStaticSnow(180);
    if (tvState.audio) tvState.audio.staticSfx();
    if (!opts.gentle && Math.random() < 0.6) {
      triggerAntennaSpark(false);
    }
    setTimeout(function () {
      renderTvChannel();
    }, 85);
    resetTvAutoAdvance();
  }

  function openRetroTv() {
    setMenuOpen(false);
    if (!tvState.channels.length) {
      tvState.channels = buildFounderChannels().concat(buildNewsChannels());
    }
    loadTribeTvProfiles();
    var m = ensureRetroTvModal();
    tvState.isOpen = true;
    m.hidden = false;

    if (!tvState.audio) {
      tvState.audio = createVintageAudio();
    }
    if (tvState.audio) {
      tvState.audio.resume();
    }
    syncTvAudioUi();
    drawStaticSnow(200);
    if (tvState.audio) tvState.audio.staticSfx();
    renderTvChannel();
    resetTvAutoAdvance();
    setTimeout(function () { triggerAntennaSpark(true); }, 650);
    scheduleNextSpark();
  }

  function closeRetroTv() {
    tvState.isOpen = false;
    if (tvState.modal) tvState.modal.hidden = true;
    if (tvState.autoTimer) { clearInterval(tvState.autoTimer); tvState.autoTimer = null; }
    if (tvState.sparkTimer) { clearTimeout(tvState.sparkTimer); tvState.sparkTimer = null; }
    if (tvState.staticTimer) { clearTimeout(tvState.staticTimer); tvState.staticTimer = null; }
    if (tvState.audio) tvState.audio.suspend();
  }

  document.addEventListener('keydown', function (e) {
    if (!tvState.isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeRetroTv();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchTvChannel(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchTvChannel(1);
    }
  });

  function mountMiniTv() {
    if (!nav) return;
    var leftGroup = nav.querySelector('.top-bar-left');
    if (!leftGroup || leftGroup.querySelector('[data-shanti-tv]')) return;
    var newsTarget = leftGroup.querySelector('[data-top-news-btn]');

    var tvBtn = document.createElement('button');
    tvBtn.type = 'button';
    tvBtn.className = 'shanti-tv';
    tvBtn.setAttribute('data-shanti-tv', '1');
    tvBtn.setAttribute('aria-label', 'Open Shanti Retro TV — Tribe Profiles & Latest News');
    tvBtn.setAttribute('title', 'Open Shanti Retro TV');

    tvBtn.innerHTML = [
      '<svg viewBox="0 0 48 44" fill="none" aria-hidden="true">',
      '  <path d="M19.5 3.2L30.8 12.2L42.8 3.2" stroke="#4a3525" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '  <rect x="2.2" y="11.8" width="43.6" height="27.2" rx="4.2" fill="#4a3525"/>',
      '  <rect x="3.9" y="13.4" width="40.2" height="24" rx="2.9" stroke="#fbf6ee" stroke-width="1.35" fill="#4a3525"/>',
      '  <path d="M9.6 15.8C13.6 15 22.8 15 26.8 15.8C28.4 16.1 29.2 17 29.5 18.6C30.2 22 30.2 28.4 29.5 31.8C29.2 33.4 28.4 34.3 26.8 34.6C22.8 35.4 13.6 35.4 9.6 34.6C8 34.3 7.2 33.4 6.9 31.8C6.2 28.4 6.2 22 6.9 18.6C7.2 17 8 16.1 9.6 15.8Z" fill="#fbf6ee" stroke="#fbf6ee" stroke-width="0.6"/>',
      '  <path d="M10.4 17.1C14 16.4 22.4 16.4 26 17.1C27.2 17.3 27.9 18 28.1 19.3C28.7 22.3 28.7 28.1 28.1 31.1C27.9 32.4 27.2 33.1 26 33.3C22.4 34 14 34 10.4 33.3C9.2 33.1 8.5 32.4 8.3 31.1C7.7 28.1 7.7 22.3 8.3 19.3C8.5 18 9.2 17.3 10.4 17.1Z" fill="#fbf6ee" stroke="#4a3525" stroke-width="1.25"/>',
      '  <circle cx="37" cy="19.3" r="4.1" fill="#fbf6ee"/>',
      '  <circle cx="37" cy="19.3" r="2.9" stroke="#4a3525" stroke-width="0.9" fill="#fbf6ee"/>',
      '  <circle cx="37" cy="19.3" r="1.65" fill="#4a3525"/>',
      '  <rect x="32.6" y="25.2" width="8.8" height="5.6" rx="0.6" stroke="#fbf6ee" stroke-width="0.95" fill="#4a3525"/>',
      '  <line x1="33.6" y1="26.6" x2="40.4" y2="26.6" stroke="#fbf6ee" stroke-width="0.85"/>',
      '  <line x1="33.6" y1="28" x2="40.4" y2="28" stroke="#fbf6ee" stroke-width="0.85"/>',
      '  <line x1="33.6" y1="29.4" x2="40.4" y2="29.4" stroke="#fbf6ee" stroke-width="0.85"/>',
      '  <rect x="32.6" y="32.4" width="8.8" height="2.9" rx="0.5" stroke="#fbf6ee" stroke-width="0.95" fill="#4a3525"/>',
      '  <path d="M9 38.8L6.6 42.6H10.6L13.2 38.8H9Z" fill="#4a3525"/>',
      '  <path d="M39 38.8L41.4 42.6H37.4L34.8 38.8H39Z" fill="#4a3525"/>',
      '</svg>'
    ].join('');
    var screen = null;
    tvBtn.addEventListener('click', function (e) {
      e.preventDefault();
      openRetroTv();
    });

    if (newsTarget) {
      leftGroup.insertBefore(tvBtn, newsTarget);
    } else {
      leftGroup.appendChild(tvBtn);
    }

    tvState.btn = tvBtn;
    tvState.screen = screen;
    tvState.channels = buildFounderChannels().concat(buildNewsChannels());
    renderMiniTvSlides(buildDefaultTvSlides());
  }

  function loadTribeTvProfiles() {
    if (tvState.tribeLoaded || typeof window.fetch !== 'function') return;
    tvState.tribeLoaded = true;
    window.fetch('/api/profiles', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.profiles) || !data.profiles.length) return;
        var profileSlides = [];
        var profileChannels = [];
        var isAuthed = Boolean(data.authenticated);
        for (var i = 0; i < data.profiles.length; i++) {
          var p = data.profiles[i];
          if (!p || !p.display_name) continue;
          var isPublic = Boolean(p.is_public || p.is_public_founder || String(p.section || '').toLowerCase() === 'host');
          if (!isAuthed && !isPublic) continue;
          var photo = resolveTvPhotoUrl(p.photo_src || p.photo_url || '');
          if (profileSlides.length < 12) {
            profileSlides.push({ kind: 'profile', name: p.display_name, photo: photo });
          }
          var secLabel = p.section ? ('TRIBE · ' + String(p.section).toUpperCase()) : 'TRIBE PROFILE';
          profileChannels.push({
            kind: 'profile',
            tag: secLabel,
            slug: p.slug,
            name: p.display_name,
            title: p.display_name,
            role: p.role_label || (p.section ? (p.section.charAt(0).toUpperCase() + p.section.slice(1)) : 'Tribe Member'),
            bio: p.short_bio || p.full_bio || 'Member of the Shanti.gent community in Ghent.',
            photo: photo,
            href: resolveMenuHref('profile/?u=' + encodeURIComponent(p.slug)),
            cta: 'Open Profile'
          });
        }
        if (profileChannels.length) {
          tvState.channels = profileChannels.concat(buildNewsChannels());
          if (tvState.isOpen) renderTvChannel();
        }
        if (profileSlides.length) {
          var newsSlides = [
            { kind: 'news', kicker: 'SHANTI', label: 'TV' },
            { kind: 'news', kicker: 'NEWS', label: '19 Dec' },
            { kind: 'news', kicker: 'NEW', label: 'Tribe' },
            { kind: 'news', kicker: 'LIVE', label: 'Tune In' }
          ];
          renderMiniTvSlides(interleaveTvSlides(profileSlides, newsSlides));
        }
      })
      .catch(function () { /* Stay on default founder + news slides */ });
  }

  mountTopNewsBtn();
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

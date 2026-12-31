var RTV_CAST_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17a4 4 0 0 1 4 4M3 13a8 8 0 0 1 8 8M3 9a12 12 0 0 1 12 12"/><path d="M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4"/></svg>';
var RTV_FS_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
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
    if (/(?:^|\/)top-menu\.js(?:\?|#|$)/i.test(src)) return true;
    if (window.__shantiHubLoaded && /(?:^|\/)personal-hub\.js(?:\?|#|$)/i.test(src)) return true;
    return false;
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
      if (/(?:^|\/)cat-routine\/app\.js(?:\?|#|$)/i.test(new URL(s.getAttribute('src') || '', window.location.href).pathname)) return;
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

  function syncPersonalHub() {
    if (typeof window.__shantiHubSync === 'function') {
      try { window.__shantiHubSync(); return; } catch (_) {}
    }
    var frame = document.getElementById('shanti-personal-frame');
    if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
    var bar = document.getElementById('personal-hub-bar');
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    if (document.body) document.body.classList.remove('has-personal-frame');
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
      window.dispatchEvent(new Event('shanti:before-page-swap'));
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
      // 5b. Sync dedicated sticky personal frame (keeps it untouched on personal links, removes on public links)
      syncPersonalHub();

      // Insert swapped page content directly after #shanti-personal-frame (if mounted) or after header.site-nav
      var insertAnchor = nav;
      var personalFrame = document.getElementById('shanti-personal-frame');
      if (personalFrame && personalFrame.parentNode === document.body) {
        insertAnchor = personalFrame;
      }
      if (insertAnchor.nextSibling) {
        document.body.insertBefore(frag, insertAnchor.nextSibling);
      } else {
        document.body.appendChild(frag);
      }

      // 6. Update active circle, close drawer/modal, scroll
      updateActiveCircles(u.pathname);
      setMenuOpen(false);
      closeGuidelines();
      scrollForTarget(u);

      // 7. Re-execute page-specific scripts
      window.dispatchEvent(new Event('shanti:after-page-swap'));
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
      syncPersonalHub();
      navigateTo(window.location.href, { push: false });
    });
  }

  function resolveMenuHref(targetPath) {
    if (!drawer) return '/' + targetPath;
    var links = drawer.querySelectorAll('.nav-drawer-list a[href]');
    var targets = ['about', 'mission', 'team', 'news', 'member-benefits', 'login', 'personal'];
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

  function syncAccountMenu(isAuthenticated, isAdmin) {
    if (!drawer) return;
    var list = drawer.querySelector('[data-account-drawer-list]');
    if (!list) return;
    var old = list.querySelectorAll('[data-account-auth-item]');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var guest = list.querySelector('[data-auth-guest]');
    if (!isAuthenticated) {
      if (guest) guest.hidden = false;
      return;
    }
    if (guest) guest.hidden = true;
    // Community & Account = one single link: My Shanti Hub
    var items = [
      ['profile/?me=1', 'My Shanti Hub', 'Tribe', 'nav-drawer-my-profile']
    ];
    items.forEach(function (it) {
      var li = document.createElement('li');
      li.className = it[3];
      li.setAttribute('data-account-auth-item', '1');
      var a = document.createElement('a');
      a.setAttribute('href', resolveMenuHref(it[0]));
      a.innerHTML = '<span>' + it[1] + '</span><span class="drawer-sub">' + it[2] + '</span>';
      a.addEventListener('click', function () { setMenuOpen(false); });
      li.appendChild(a);
      list.appendChild(li);
    });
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
    animalAudio: null,
    lastCatIdx: -1,
    dialAngle: 0,
    catVideoActive: false,
    catSurgeTimer: null,
    pongActive: false,
    breakoutActive: false,
    catfishActive: false,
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
        favorite_feline: 'kitty',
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
        favorite_feline: 'lion',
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
        favorite_feline: 'lynx',
        name: 'Sander',
        title: 'Sander',
        role: 'Co-founder · Person / Opendex',
        bio: 'Ghent DJ known as Person, founder of Opendex, and co-founder of Ita Vero BV — building open, fair spaces where artists and dancefloors meet.',
        photo: resolveMenuHref('team/photos/sander.jpg'),
        href: resolveMenuHref('profile/?u=sander'),
        cta: 'Open Profile'
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'iris',
        favorite_feline: 'puma',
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
        favorite_feline: 'cat',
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
        favorite_feline: 'tiger',
        name: 'Nancy',
        title: 'Nancy',
        role: 'Shanti Host',
        bio: 'Shanti host bringing warmth, care, and luminous presence to our Ghent dance circles.',
        photo: resolveMenuHref('team/photos/nancy.jpg'),
        href: resolveMenuHref('profile/?u=nancy'),
        cta: 'Open Profile'
      }
    ];
  }

  // SHANTI TV test broadcast: sits right after the founders, before the other profiles
  function buildTestChannel() {
    return { kind: 'test', tag: 'TEST · SHANTI TV', title: 'SHANTI TV', photo: resolveMenuHref('assets/tv-test-card.jpg?v=20261221zb') };
  }
  function isFounderChannel(ch) {
    if (!ch || ch.kind !== 'profile') return false;
    if (/FOUNDER/i.test(String(ch.tag || ''))) return true;
    return ['tim', 'chris', 'sander'].indexOf(String(ch.slug || '').toLowerCase()) !== -1;
  }
  function withTestChannel(list) {
    var out = (list || []).filter(function (c) { return c && c.kind !== 'test'; });
    var at = 0;
    for (var i = 0; i < out.length; i++) { if (isFounderChannel(out[i])) at = i + 1; }
    out.splice(at, 0, buildTestChannel());
    return out;
  }
  function tvTestIndex() {
    for (var i = 0; i < tvState.channels.length; i++) { if (tvState.channels[i].kind === 'test') return i; }
    return -1;
  }
  function tvTestActive() {
    if (!tvState.isOpen || !tvState.channels.length || tvState.catVideoActive || tvState.pongActive || tvState.breakoutActive || tvState.catfishActive) return false;
    var ch = tvState.channels[tvState.chIndex % tvState.channels.length];
    return Boolean(ch && ch.kind === 'test');
  }
  // Keep cat sounds and sound effects well below the music (about -8 dB).
  var TV_CAT_LEVEL = 0.40;
  var TV_SFX_LEVEL = 0.40;
  var tvDirectEffectBuses = typeof WeakMap === 'function' ? new WeakMap() : null;
  function tvDirectEffectOut(ctx, isCat) {
    var buses = tvDirectEffectBuses && tvDirectEffectBuses.get(ctx);
    if (!buses) {
      buses = {};
      if (tvDirectEffectBuses) tvDirectEffectBuses.set(ctx, buses);
    }
    var key = isCat ? 'cats' : 'sfx';
    if (!buses[key]) {
      buses[key] = ctx.createGain();
      buses[key].gain.value = isCat ? TV_CAT_LEVEL : TV_SFX_LEVEL;
      buses[key].connect(ctx.destination);
    }
    return buses[key];
  }

  // Soft classic 1 kHz test tone (sine, low gain), follows VOL and Power
  function syncTestTone() {
    var want = tvTestActive() && !tvState.catSurgeTimer && !(tvState.muted || tvState.volume <= 0);
    var t = tvState.testTone;
    if (!want) {
      if (t) {
        try { t.gain.gain.setTargetAtTime(0, t.ctx.currentTime, 0.05); } catch (_) {}
        var old = t; tvState.testTone = null;
        setTimeout(function () { try { old.osc.stop(); old.osc.disconnect(); old.gain.disconnect(); } catch (_) {} }, 300);
      }
      return;
    }
    var ctx = (tvState.audio && tvState.audio.ctx) || null;
    if (!ctx) return;
    if (!t) {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 1000;
      var g = ctx.createGain();
      g.gain.value = 0;
      osc.connect(g); g.connect(tvSfxOut(ctx));
      osc.start();
      t = tvState.testTone = { ctx: ctx, osc: osc, gain: g };
    }
    if (ctx.state === 'suspended') { try { ctx.resume().catch(function () {}); } catch (_) {} }
    t.gain.gain.setTargetAtTime(0.06 * Math.max(0, Math.min(1, tvState.volume)), ctx.currentTime, 0.08);
  }
  function ensureTestCardCss() {
    if (document.getElementById('rtv-test-card-css')) return;
    var st = document.createElement('style');
    st.id = 'rtv-test-card-css';
    st.textContent = '.rtv-screen.is-test-card .rtv-channel-content[data-rtv-stage]{position:absolute !important;inset:0 !important;width:100% !important;height:100% !important;max-width:none !important;max-height:none !important;padding:0 !important;margin:0 !important;gap:0 !important;background:#000 !important;display:block !important;z-index:1 !important;border-radius:inherit !important;overflow:hidden !important;transform:none !important}' +
      '.rtv-screen.is-test-card .rtv-channel-content[data-rtv-stage] img.rtv-test-card-img{position:absolute !important;inset:0 !important;display:block !important;width:100% !important;height:100% !important;max-width:none !important;max-height:none !important;margin:0 !important;border:0 !important;border-radius:inherit !important;box-shadow:none !important;object-fit:cover !important;object-position:50% 50% !important;filter:contrast(1.04) saturate(1.05)}';
    document.head.appendChild(st);
  }

  function ensurePongCss() {
    if (document.getElementById('rtv-pong-css')) return;
    var st = document.createElement('style');
    st.id = 'rtv-pong-css';
    st.textContent = [
      /* Weird glued-on PONG button perched on top-right of the walnut TV cabinet */
      '.rtv-pong-btn{position:absolute;top:-55px;left:30px;right:auto;z-index:9;display:inline-flex;align-items:center;gap:6px;padding:4px 8px 5px 7px;border-radius:7px 7px 4px 4px;border:2px solid #4a3c28;background:linear-gradient(180deg,#ebe2c9 0%,#cfc19a 58%,#a99870 100%);box-shadow:0 4px 0 #4d3d28,0 6px 12px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,252,240,.85);transform:rotate(2.4deg);transform-origin:bottom center;cursor:pointer;font-family:"Courier New",Courier,monospace;line-height:1;transition:transform .1s ease,box-shadow .1s ease;-webkit-tap-highlight-color:transparent;}',
      /* Translucent glossy scotch tape strip across the left corner onto the TV */
      '.rtv-pong-btn::before{content:"";position:absolute;left:-10px;bottom:-6px;width:24px;height:11px;background:linear-gradient(135deg,rgba(255,252,235,.58) 0%,rgba(230,224,196,.34) 55%,rgba(255,255,245,.52) 100%);border:1px solid rgba(255,252,235,.32);border-radius:1px;transform:rotate(-24deg);pointer-events:none;box-shadow:0 1px 2px rgba(0,0,0,.22);}',
      /* Glossy dried hot-glue bead peeking underneath the base */
      '.rtv-pong-btn::after{content:"";position:absolute;left:10px;right:8px;bottom:-5px;height:6px;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,rgba(255,248,220,.72) 0%,rgba(220,206,162,.42) 55%,transparent 78%);pointer-events:none;filter:blur(.3px);}',
      '.rtv-pong-btn:hover,.rtv-pong-btn:focus-visible{transform:translateY(-1px) rotate(2.4deg);box-shadow:0 5px 0 #4d3d28,0 8px 14px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,252,240,.9);outline:none;}',
      '.rtv-pong-btn:active{transform:translateY(2px) rotate(3.6deg);box-shadow:0 2px 0 #4d3d28,0 3px 6px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,252,240,.7);}',
      '.rtv-pong-led{width:7px;height:7px;border-radius:50%;background:#5c2016;border:1px solid #35160e;box-shadow:inset 0 1px 1px rgba(255,255,255,.35);flex:0 0 auto;transition:background .15s ease,box-shadow .15s ease;}',
      '.rtv-pong-btn.is-pong-active .rtv-pong-led{background:#4ade80;border-color:#14532d;box-shadow:0 0 6px #4ade80,0 0 12px rgba(74,222,128,.85),inset 0 1px 1px #dcfce7;}',
      '.rtv-pong-cap{display:inline-flex;align-items:center;justify-content:center;padding:3px 7px 2px;border-radius:4px;background:linear-gradient(180deg,#f06a35 0%,#d14318 65%,#a72f0d 100%);border:1px solid #721e07;box-shadow:0 2px 0 #6c1e08,inset 0 1px 0 rgba(255,218,195,.55);color:#fff6e6;font-size:11px;font-weight:900;letter-spacing:.12em;text-shadow:0 1px 0 rgba(80,18,4,.75);}',
      '.rtv-pong-btn:active .rtv-pong-cap,.rtv-pong-btn.is-pong-active .rtv-pong-cap{box-shadow:0 1px 0 #6c1e08,inset 0 1px 3px rgba(60,12,2,.45);transform:translateY(1px);}',
      '.rtv-pong-btn.is-pong-active .rtv-pong-cap{background:linear-gradient(180deg,#ff7d47 0%,#dc4b1d 65%,#b1320d 100%);text-shadow:0 0 6px rgba(255,244,210,.9);}',
      '@media (max-width:560px){.rtv-pong-btn{top:-47px;left:15px;right:auto;padding:3px 7px 4px 6px;gap:5px;transform:rotate(2.2deg);}.rtv-pong-cap{font-size:10px;padding:2px 6px 2px;}.rtv-pong-led{width:6px;height:6px;}}',
      /* CRT Pong layer inside the TV screen */
      '.rtv-screen.is-pong{padding:0 !important;background:#041108 !important;}',
      '@media (min-width:561px){.rtv-screen.is-pong{height:100% !important;}}',
      '.rtv-screen.is-pong .rtv-osd,.rtv-screen.is-pong .rtv-cat-warning,.rtv-screen.is-pong .rtv-channel-content,.rtv-screen.is-pong .rtv-screen-foot{display:none !important;}',
      '.rtv-pong-layer{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 45%,#0b2413 0%,#051209 68%,#020905 100%);border-radius:inherit;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;}',
      '.rtv-pong-layer[hidden]{display:none !important;}',
      '.rtv-pong-canvas{width:100%;height:100%;display:block;image-rendering:pixelated;cursor:ns-resize;touch-action:none;}',
      '.rtv-pong-bar{position:absolute;left:0;right:0;bottom:6px;z-index:6;display:flex;align-items:center;justify-content:center;gap:6px;pointer-events:none;}',
      '.rtv-pong-mini-btn{pointer-events:auto;padding:3px 9px !important;font-size:11px !important;line-height:1.15;border-radius:5px;border:1px solid rgba(138,255,158,.42) !important;background:rgba(5,20,10,.78) !important;color:#c8ffd4 !important;text-shadow:0 0 6px rgba(110,255,145,.55);box-shadow:0 1px 4px rgba(0,0,0,.55);}',
      '.rtv-pong-mini-btn:hover,.rtv-pong-mini-btn:focus-visible{background:rgba(16,52,26,.92) !important;border-color:#8aff9e !important;color:#efffef !important;}',
      /* Weird glued-on BREAKOUT button perched on top-left of the walnut TV cabinet */
      '.rtv-breakout-btn{position:absolute;top:-27px;left:24px;z-index:8;display:inline-flex;align-items:center;gap:6px;padding:4px 7px 5px 8px;border-radius:7px 7px 4px 4px;border:2px solid #4a3c28;background:linear-gradient(180deg,#ebe2c9 0%,#cfc19a 58%,#a99870 100%);box-shadow:0 4px 0 #4d3d28,0 6px 12px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,252,240,.85);transform:rotate(-3.1deg);transform-origin:bottom center;cursor:pointer;font-family:"Courier New",Courier,monospace;line-height:1;transition:transform .1s ease,box-shadow .1s ease;-webkit-tap-highlight-color:transparent;}',
      '.rtv-breakout-btn::before{content:"";position:absolute;right:-10px;bottom:-6px;width:24px;height:11px;background:linear-gradient(225deg,rgba(255,252,235,.58) 0%,rgba(230,224,196,.34) 55%,rgba(255,255,245,.52) 100%);border:1px solid rgba(255,252,235,.32);border-radius:1px;transform:rotate(24deg);pointer-events:none;box-shadow:0 1px 2px rgba(0,0,0,.22);}',
      '.rtv-breakout-btn::after{content:"";position:absolute;left:8px;right:10px;bottom:-5px;height:6px;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,rgba(255,248,220,.72) 0%,rgba(220,206,162,.42) 55%,transparent 78%);pointer-events:none;filter:blur(.3px);}',
      '.rtv-breakout-btn:hover,.rtv-breakout-btn:focus-visible{transform:translateY(-1px) rotate(-2.3deg);box-shadow:0 5px 0 #4d3d28,0 8px 14px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,252,240,.9);outline:none;}',
      '.rtv-breakout-btn:active{transform:translateY(2px) rotate(-3.5deg);box-shadow:0 2px 0 #4d3d28,0 3px 6px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,252,240,.7);}',
      '.rtv-breakout-btn.is-breakout-active .rtv-pong-led{background:#38f8d6;border-color:#0f5148;box-shadow:0 0 6px #38f8d6,0 0 12px rgba(56,248,214,.85),inset 0 1px 1px #ccfbf1;}',
      '.rtv-breakout-cap{display:inline-flex;align-items:center;justify-content:center;padding:3px 7px 2px;border-radius:4px;background:linear-gradient(180deg,#29b8aa 0%,#15897e 65%,#0d6159 100%);border:1px solid #083d38;box-shadow:0 2px 0 #073833,inset 0 1px 0 rgba(196,255,248,.52);color:#f0fffd;font-size:11px;font-weight:900;letter-spacing:.09em;text-shadow:0 1px 0 rgba(4,42,38,.78);}',
      '.rtv-breakout-btn:active .rtv-breakout-cap,.rtv-breakout-btn.is-breakout-active .rtv-breakout-cap{box-shadow:0 1px 0 #073833,inset 0 1px 3px rgba(4,34,30,.45);transform:translateY(1px);}',
      '.rtv-breakout-btn.is-breakout-active .rtv-breakout-cap{background:linear-gradient(180deg,#34ccb9 0%,#18998d 65%,#0f6e65 100%);text-shadow:0 0 6px rgba(210,255,250,.92);}',
      '@media (max-width:560px){.rtv-breakout-btn{top:-24px;left:10px;padding:3px 6px 4px 6px;gap:4px;transform:rotate(-2.8deg);}.rtv-breakout-cap{font-size:9.5px;padding:2px 5px 2px;letter-spacing:.06em;}}',
      /* CRT Breakout layer inside the TV screen */
      '.rtv-screen.is-breakout{padding:0 !important;background:#050c12 !important;}',
      '@media (min-width:561px){.rtv-screen.is-breakout{height:100% !important;}}',
      '.rtv-screen.is-breakout .rtv-osd,.rtv-screen.is-breakout .rtv-cat-warning,.rtv-screen.is-breakout .rtv-channel-content,.rtv-screen.is-breakout .rtv-screen-foot{display:none !important;}',
      '.rtv-breakout-layer{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 42%,#0c1f29 0%,#061017 68%,#02070a 100%);border-radius:inherit;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;}',
      '.rtv-breakout-layer[hidden]{display:none !important;}',
      '.rtv-breakout-canvas{width:100%;height:100%;display:block;image-rendering:pixelated;cursor:ew-resize;touch-action:none;}',
      '.rtv-catfish-btn{position:absolute;top:-27px;right:24px;z-index:8;display:inline-flex;align-items:center;gap:6px;padding:4px 8px 5px 7px;border-radius:7px 7px 4px 4px;border:2px solid #4a3c28;background:linear-gradient(180deg,#ebe2c9 0%,#cfc19a 58%,#a99870 100%);box-shadow:0 4px 0 #4d3d28,0 6px 12px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,252,240,.85);transform:rotate(2.6deg);transform-origin:bottom center;cursor:pointer;font-family:"Courier New",Courier,monospace;line-height:1;transition:transform .1s ease,box-shadow .1s ease;-webkit-tap-highlight-color:transparent;}',
      '.rtv-catfish-btn::before{content:"";position:absolute;left:-10px;bottom:-6px;width:24px;height:11px;background:linear-gradient(135deg,rgba(255,252,235,.58) 0%,rgba(230,224,196,.34) 55%,rgba(255,255,245,.52) 100%);border:1px solid rgba(255,252,235,.32);border-radius:1px;transform:rotate(-24deg);pointer-events:none;box-shadow:0 1px 2px rgba(0,0,0,.22);}',
      '.rtv-catfish-btn::after{content:"";position:absolute;left:10px;right:8px;bottom:-5px;height:6px;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,rgba(255,248,220,.72) 0%,rgba(220,206,162,.42) 55%,transparent 78%);pointer-events:none;filter:blur(.3px);}',
      '.rtv-catfish-btn:hover,.rtv-catfish-btn:focus-visible{transform:translateY(-1px) rotate(1.9deg);box-shadow:0 5px 0 #4d3d28,0 8px 14px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,252,240,.9);outline:none;}',
      '.rtv-catfish-btn:active{transform:translateY(2px) rotate(3.1deg);box-shadow:0 2px 0 #4d3d28,0 3px 6px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,252,240,.7);}',
      '.rtv-catfish-btn.is-catfish-active .rtv-pong-led{background:#ffd93d;border-color:#784c04;box-shadow:0 0 6px #ffd93d,0 0 12px rgba(255,217,61,.9),inset 0 1px 1px #fef9c3;}',
      '.rtv-catfish-cap{display:inline-flex;align-items:center;justify-content:center;padding:3px 7px 2px;border-radius:4px;background:linear-gradient(180deg,#ff6fa8 0%,#d93678 65%,#9e1d52 100%);border:1px solid #6b0f35;box-shadow:0 2px 0 #620d30,inset 0 1px 0 rgba(255,212,232,.6);color:#fff6fb;font-size:11px;font-weight:900;letter-spacing:.1em;text-shadow:0 1px 0 rgba(78,10,38,.78);}',
      '.rtv-catfish-btn:active .rtv-catfish-cap,.rtv-catfish-btn.is-catfish-active .rtv-catfish-cap{box-shadow:0 1px 0 #620d30,inset 0 1px 3px rgba(58,8,28,.45);transform:translateY(1px);}',
      '.rtv-catfish-btn.is-catfish-active .rtv-catfish-cap{background:linear-gradient(180deg,#ff82b5 0%,#e54284 65%,#ad225b 100%);text-shadow:0 0 6px rgba(255,236,246,.95);}',
      '.rtv-originals-sign{position:absolute;bottom:calc(100% + 3px);right:-4px;padding:2px 7px 2px;border-radius:4px;border:1.5px solid #6e4a12;background:linear-gradient(180deg,#fff9db 0%,#fae08a 60%,#e3b448 100%);box-shadow:0 2px 0 #5b3b0e,0 4px 8px rgba(0,0,0,.44),inset 0 1px 0 rgba(255,255,255,.88);color:#4a2406;font-family:"Courier New",Courier,monospace;font-size:9.5px;font-weight:900;letter-spacing:.03em;white-space:nowrap;transform:rotate(-3.6deg);transform-origin:bottom right;pointer-events:none;text-shadow:0 1px 0 rgba(255,252,230,.75);}',
      '.rtv-originals-sign::after{content:"";position:absolute;left:50%;bottom:-4px;width:16px;height:6px;margin-left:-8px;background:rgba(255,252,232,.56);border:1px solid rgba(255,252,232,.36);border-radius:1px;transform:rotate(6deg);box-shadow:0 1px 2px rgba(0,0,0,.2);}',
      '@media (max-width:560px){.rtv-catfish-btn{top:-24px;right:12px;padding:3px 6px 4px 6px;gap:4px;transform:rotate(2.3deg);}.rtv-catfish-cap{font-size:9.5px;padding:2px 5px 2px;letter-spacing:.06em;}.rtv-originals-sign{font-size:8.5px;padding:1.5px 5px;right:-2px;bottom:calc(100% + 2px);}}',
      '.rtv-screen.is-catfish{padding:0 !important;background:#060a16 !important;}',
      '@media (min-width:561px){.rtv-screen.is-catfish{height:100% !important;}}',
      '.rtv-screen.is-catfish .rtv-osd,.rtv-screen.is-catfish .rtv-cat-warning,.rtv-screen.is-catfish .rtv-channel-content,.rtv-screen.is-catfish .rtv-screen-foot{display:none !important;}',
      '.rtv-catfish-layer{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 44%,#101730 0%,#070b18 72%,#03050b 100%);border-radius:inherit;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;}',
      '.rtv-catfish-layer[hidden]{display:none !important;}',
      '.rtv-visor-btn{position:absolute;top:3px;left:50%;transform:translateX(-50%);z-index:7;padding:3px 9px;border-radius:5px;border:1.5px solid #ffd93d;background:rgba(20,8,30,.9);color:#ffd93d;font:900 10px "Courier New",Courier,monospace;letter-spacing:.04em;white-space:nowrap;cursor:pointer;text-shadow:0 0 6px rgba(255,217,61,.8);box-shadow:0 0 8px rgba(255,111,168,.6);animation:rtvVisorFlash .7s steps(2,end) infinite;-webkit-tap-highlight-color:transparent;}',
      '@keyframes rtvVisorFlash{0%{border-color:#ffd93d;color:#ffd93d;box-shadow:0 0 10px #ff6fa8,0 0 18px rgba(255,217,61,.7);}50%{border-color:#ff6fa8;color:#fff;box-shadow:0 0 3px rgba(255,111,168,.4);}}',
      '.rtv-visor-btn.is-open{animation:none;border-color:#4de1ff;color:#bff6ff;text-shadow:0 0 6px rgba(77,225,255,.8);box-shadow:0 0 6px rgba(77,225,255,.5);}',
      '@media (max-width:560px){.rtv-visor-btn{font-size:8.5px;padding:2px 6px;}}',
      '.rtv-catfish-visor{display:block;margin:6px auto 0;border-radius:10px;border:2px solid rgba(77,225,255,.45);background:#060a16;box-shadow:inset 0 0 18px rgba(0,0,0,.8),0 0 10px rgba(77,225,255,.25);touch-action:none;user-select:none;-webkit-user-select:none;cursor:none;image-rendering:pixelated;}',
      '.rtv-catfish-visor[hidden]{display:none !important;}',
      '.rtv-visor-close{display:block;width:100%;max-width:100%;box-sizing:border-box;margin:5px 0 0;padding:5px 6px;border-radius:6px;border:1.5px solid #4de1ff;background:rgba(6,14,30,.92);color:#bff6ff;font:900 10px "Courier New",Courier,monospace;letter-spacing:.08em;cursor:pointer;text-shadow:0 0 6px rgba(77,225,255,.85);animation:rtvVisorCloseBlink .8s steps(2,end) infinite;-webkit-tap-highlight-color:transparent;}','.rtv-visor-close[hidden]{display:none !important;}','@keyframes rtvVisorCloseBlink{0%{box-shadow:0 0 10px #4de1ff,0 0 18px rgba(255,111,168,.6);border-color:#4de1ff;}50%{box-shadow:none;border-color:#ff6fa8;color:#ffd93d;}}',
      '.rtv-catfish-visor{width:100% !important;max-width:100% !important;box-sizing:border-box;}','.rtv-visor-hinges{width:100% !important;max-width:100%;}','.rtv-screen-bezel{min-width:0;max-width:100%;box-sizing:border-box;}','.rtv-screen.is-catfish{width:100% !important;max-width:100% !important;min-width:0 !important;box-sizing:border-box;}','.rtv-catfish-canvas{max-width:100%;}',
      '.rtv-catfish-visor{margin:0 auto 0 !important;transform-origin:top center;backface-visibility:hidden;}',
      '.rtv-catfish-visor.is-unfolding{animation:rtvVisorFold 1.25s cubic-bezier(.3,.05,.3,1) 1.1s both;}',
      '.rtv-catfish-visor.is-folding-up{animation:rtvVisorFoldUp .6s ease-in both;}',
      '@keyframes rtvVisorFold{0%{transform:perspective(900px) rotateX(-96deg);opacity:.85;}68%{transform:perspective(900px) rotateX(7deg);opacity:1;}84%{transform:perspective(900px) rotateX(-3deg);}93%{transform:perspective(900px) rotateX(1deg);}100%{transform:perspective(900px) rotateX(0deg);}}',
      '@keyframes rtvVisorFoldUp{0%{transform:perspective(900px) rotateX(0deg);}100%{transform:perspective(900px) rotateX(-96deg);opacity:.7;}}',
      '.rtv-visor-hinges{position:relative;height:18px;margin:0 auto;pointer-events:none;}',
      '.rtv-visor-hinges[hidden]{display:none !important;}',
      '.rtv-visor-hinge{position:absolute;top:-4px;width:34px;height:26px;border-radius:4px;background:linear-gradient(90deg,#5b4a2a 0%,#d8b46a 22%,#f5dfa0 38%,#b58b3e 55%,#e2c27c 72%,#6b5530 100%);border:1px solid #3a2c14;box-shadow:0 2px 4px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,244,210,.6);}',
      '.rtv-visor-hinge::before{content:"";position:absolute;left:-3px;right:-3px;top:9px;height:8px;border-radius:4px;background:linear-gradient(180deg,#9aa3ad,#3b434c 60%,#20262c);box-shadow:0 1px 2px rgba(0,0,0,.6);}',
      '.rtv-visor-hinge::after{content:"";position:absolute;left:5px;right:5px;top:2px;height:22px;background:radial-gradient(circle at 3px 3px,#2b2112 1.6px,transparent 2.2px) 0 0/20px 18px no-repeat,radial-gradient(circle at 3px 3px,#2b2112 1.6px,transparent 2.2px) 18px 0/20px 18px no-repeat,radial-gradient(circle at 3px 3px,#2b2112 1.6px,transparent 2.2px) 0 16px/20px 18px no-repeat,radial-gradient(circle at 3px 3px,#2b2112 1.6px,transparent 2.2px) 18px 16px/20px 18px no-repeat;}',
      '.rtv-visor-hinge.is-l{left:14%;}.rtv-visor-hinge.is-r{right:14%;}',
      '.rtv-screen.is-catfish.is-visor{height:auto !important;aspect-ratio:4/3;}',
      '.rtv-visor-line{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000;}',
      '.rtv-catfish-canvas{width:100%;height:100%;display:block;image-rendering:pixelated;cursor:none;touch-action:none;}',
      '.rtv-catfish-canvas.is-menu{cursor:pointer;}',
      '.rtv-catfish-bar{position:absolute;right:6px;bottom:5px;z-index:6;display:flex;align-items:center;justify-content:flex-end;gap:5px;pointer-events:none;}',
      '.rtv-catfish-bar .rtv-pong-mini-btn{border-color:rgba(255,133,192,.48) !important;background:rgba(16,8,24,.82) !important;color:#ffd8ec !important;text-shadow:0 0 6px rgba(255,111,168,.55);font-size:10px !important;padding:2.5px 7px !important;}',
      '.rtv-catfish-bar .rtv-pong-mini-btn:hover,.rtv-catfish-bar .rtv-pong-mini-btn:focus-visible{background:rgba(46,16,42,.92) !important;border-color:#ff85c0 !important;color:#fff !important;}',
    ].join('');
    document.head.appendChild(st);
  }

  // 5x7 retro pixel font for Pong scores (0-9)
  var PONG_DIGITS = {
    '0': ['11111','10001','10011','10101','11001','10001','11111'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['11111','00001','00001','11111','10000','10000','11111'],
    '3': ['11111','00001','00001','01111','00001','00001','11111'],
    '4': ['10001','10001','10001','11111','00001','00001','00001'],
    '5': ['11111','10000','10000','11111','00001','00001','11111'],
    '6': ['11111','10000','10000','11111','10001','10001','11111'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['11111','10001','10001','11111','10001','10001','11111'],
    '9': ['11111','10001','10001','11111','00001','00001','11111']
  };

  var pongState = {
    raf: 0,
    lastTs: 0,
    W: 480,
    H: 360,
    padW: 10,
    padH: 64,
    padMargin: 18,
    ballSize: 10,
    winScore: 7,
    leftY: 148,
    rightY: 148,
    ballX: 235,
    ballY: 175,
    vx: 245,
    vy: 80,
    speed: 255,
    trail: [],
    scoreL: 0,
    scoreR: 0,
    serveUntil: 0,
    serveDir: 1,
    winner: '',
    aiOffset: 0,
    keys: { up: false, down: false },
    hintAlpha: 1,
    playerMoved: false
  };

  function pongBleep(freq, durSec, wave, gainScale, delaySec) {
    if (!tvState.isOpen || !tvState.pongActive || tvState.muted || tvState.volume <= 0) return;
    if (!tvState.audio) tvState.audio = createVintageAudio();
    var ctx = tvState.audio && tvState.audio.ctx;
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
      var t0 = ctx.currentTime + (delaySec || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = wave || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      var peak = Math.max(0.01, Math.min(0.24, (gainScale || 0.14) * tvState.volume));
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
      osc.connect(g);
      g.connect(tvDirectEffectOut(ctx, false));
      osc.start(t0);
      osc.stop(t0 + durSec + 0.015);
    } catch (_) {}
  }

  function pongPlayWinFanfare(playerWon) {
    var notes = playerWon ? [523.25, 659.25, 783.99, 1046.5] : [330, 277.18, 220, 164.81];
    for (var i = 0; i < notes.length; i++) {
      pongBleep(notes[i], i === notes.length - 1 ? 0.28 : 0.11, 'square', 0.14, i * 0.11);
    }
  }

  function pongQueueServe(dir) {
    var p = pongState;
    p.ballX = (p.W - p.ballSize) / 2;
    p.ballY = (p.H - p.ballSize) / 2;
    p.trail = [];
    p.speed = 255;
    p.serveDir = dir || (Math.random() < 0.5 ? 1 : -1);
    var angle = (Math.random() * 0.56 - 0.28);
    p.vx = Math.cos(angle) * p.speed * p.serveDir;
    p.vy = Math.sin(angle) * p.speed;
    p.aiOffset = (Math.random() * 28) - 14;
    p.serveUntil = performance.now() + 700;
  }

  function resetPongGame() {
    var p = pongState;
    p.scoreL = 0;
    p.scoreR = 0;
    p.winner = '';
    p.leftY = (p.H - p.padH) / 2;
    p.rightY = (p.H - p.padH) / 2;
    p.keys.up = false;
    p.keys.down = false;
    p.hintAlpha = 1;
    p.playerMoved = false;
    pongQueueServe(Math.random() < 0.5 ? 1 : -1);
  }

  function pongMovePlayerToClientY(canvas, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.height <= 0) return;
    var p = pongState;
    var relY = ((clientY - rect.top) / rect.height) * p.H;
    p.leftY = Math.max(12, Math.min(p.H - 12 - p.padH, relY - p.padH / 2));
    p.playerMoved = true;
  }

  function pongDrawDigit(ctx, ch, x, y, px) {
    var rows = PONG_DIGITS[String(ch)] || PONG_DIGITS['0'];
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < rows[r].length; c++) {
        if (rows[r][c] === '1') {
          ctx.fillRect(x + c * px, y + r * px, px, px);
        }
      }
    }
  }

  function pongStep(dt, now) {
    var p = pongState;
    var topWall = 10;
    var botWall = p.H - 10;

    if (p.playerMoved && p.hintAlpha > 0) {
      p.hintAlpha = Math.max(0, p.hintAlpha - dt * 1.8);
    }

    // Keyboard paddle control
    var keySpeed = 340;
    if (p.keys.up) { p.leftY -= keySpeed * dt; p.playerMoved = true; }
    if (p.keys.down) { p.leftY += keySpeed * dt; p.playerMoved = true; }
    p.leftY = Math.max(topWall + 2, Math.min(botWall - 2 - p.padH, p.leftY));

    if (p.winner) return;

    // Gentle AI paddle tracking (fun, lively, beatable)
    var aiTargetY = (p.vx > 0)
      ? (p.ballY + p.ballSize / 2 - p.padH / 2 + p.aiOffset)
      : ((p.H - p.padH) / 2);
    var aiDiff = aiTargetY - p.rightY;
    var aiMaxStep = (p.vx > 0 ? 222 : 120) * dt;
    if (Math.abs(aiDiff) > 3) {
      p.rightY += Math.max(-aiMaxStep, Math.min(aiMaxStep, aiDiff));
    }
    p.rightY = Math.max(topWall + 2, Math.min(botWall - 2 - p.padH, p.rightY));

    if (now < p.serveUntil) return;

    // Record short phosphor trail
    p.trail.push({ x: p.ballX, y: p.ballY });
    if (p.trail.length > 4) p.trail.shift();

    p.ballX += p.vx * dt;
    p.ballY += p.vy * dt;

    // Top & bottom wall bounce
    if (p.ballY <= topWall) {
      p.ballY = topWall;
      p.vy = Math.abs(p.vy);
      pongBleep(220, 0.045, 'triangle', 0.13);
    } else if (p.ballY + p.ballSize >= botWall) {
      p.ballY = botWall - p.ballSize;
      p.vy = -Math.abs(p.vy);
      pongBleep(220, 0.045, 'triangle', 0.13);
    }

    // Left (player) paddle collision
    var lx = p.padMargin;
    if (
      p.vx < 0 &&
      p.ballX <= lx + p.padW &&
      p.ballX + p.ballSize >= lx &&
      p.ballY + p.ballSize >= p.leftY - 2 &&
      p.ballY <= p.leftY + p.padH + 2
    ) {
      p.ballX = lx + p.padW;
      var hitL = ((p.ballY + p.ballSize / 2) - (p.leftY + p.padH / 2)) / (p.padH / 2);
      hitL = Math.max(-1, Math.min(1, hitL));
      p.speed = Math.min(460, p.speed * 1.045);
      var angL = hitL * 0.92;
      p.vx = Math.cos(angL) * p.speed;
      p.vy = Math.sin(angL) * p.speed;
      p.aiOffset = (Math.random() * 34) - 17;
      pongBleep(440, 0.055, 'square', 0.14);
    }

    // Right (SHANTI AI) paddle collision
    var rx = p.W - p.padMargin - p.padW;
    if (
      p.vx > 0 &&
      p.ballX + p.ballSize >= rx &&
      p.ballX <= rx + p.padW &&
      p.ballY + p.ballSize >= p.rightY - 2 &&
      p.ballY <= p.rightY + p.padH + 2
    ) {
      p.ballX = rx - p.ballSize;
      var hitR = ((p.ballY + p.ballSize / 2) - (p.rightY + p.padH / 2)) / (p.padH / 2);
      hitR = Math.max(-1, Math.min(1, hitR));
      p.speed = Math.min(460, p.speed * 1.04);
      var angR = hitR * 0.88;
      p.vx = -Math.cos(angR) * p.speed;
      p.vy = Math.sin(angR) * p.speed;
      pongBleep(500, 0.055, 'square', 0.13);
    }

    // Scoring
    if (p.ballX + p.ballSize < 0) {
      p.scoreR += 1;
      if (p.scoreR >= p.winScore) {
        p.winner = 'ai';
        pongPlayWinFanfare(false);
      } else {
        pongBleep(180, 0.1, 'square', 0.14, 0);
        pongBleep(130, 0.14, 'square', 0.12, 0.09);
        pongQueueServe(-1);
      }
    } else if (p.ballX > p.W) {
      p.scoreL += 1;
      if (p.scoreL >= p.winScore) {
        p.winner = 'player';
        pongPlayWinFanfare(true);
      } else {
        pongBleep(440, 0.08, 'square', 0.13, 0);
        pongBleep(660, 0.12, 'square', 0.14, 0.08);
        pongQueueServe(1);
      }
    }
  }

  function pongDraw(canvas, now) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var p = pongState;
    var W = p.W, H = p.H;

    // Deep CRT phosphor green-black background
    var grad = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, W * 0.65);
    grad.addColorStop(0, '#0c2614');
    grad.addColorStop(0.7, '#051309');
    grad.addColorStop(1, '#020905');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle top & bottom court lines
    ctx.save();
    ctx.fillStyle = 'rgba(138, 255, 158, 0.28)';
    ctx.fillRect(10, 8, W - 20, 2);
    ctx.fillRect(10, H - 10, W - 20, 2);

    // Classic dashed center net
    ctx.fillStyle = 'rgba(138, 255, 158, 0.45)';
    for (var y = 16; y < H - 18; y += 18) {
      ctx.fillRect(W / 2 - 2, y, 4, 10);
    }

    // Phosphor glow for labels, scores, paddles, ball
    ctx.shadowColor = 'rgba(108, 255, 148, 0.72)';
    ctx.shadowBlur = 8;

    // Player / AI labels
    ctx.fillStyle = 'rgba(166, 255, 186, 0.72)';
    ctx.font = 'bold 12px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', W * 0.28, 28);
    ctx.fillText('SHANTI', W * 0.72, 28);

    // Chunky pixel-art score digits
    ctx.fillStyle = '#c8ffd4';
    pongDrawDigit(ctx, p.scoreL, Math.round(W * 0.28) - 12, 36, 5);
    pongDrawDigit(ctx, p.scoreR, Math.round(W * 0.72) - 12, 36, 5);

    // Paddles
    ctx.fillStyle = '#8aff9e';
    ctx.fillRect(p.padMargin, Math.round(p.leftY), p.padW, p.padH);
    ctx.fillRect(W - p.padMargin - p.padW, Math.round(p.rightY), p.padW, p.padH);

    // Ball phosphor afterimage trail
    if (!p.winner && now >= p.serveUntil) {
      for (var ti = 0; ti < p.trail.length; ti++) {
        var tr = p.trail[ti];
        ctx.fillStyle = 'rgba(138, 255, 158, ' + ((ti + 1) * 0.1).toFixed(2) + ')';
        ctx.fillRect(Math.round(tr.x), Math.round(tr.y), p.ballSize, p.ballSize);
      }
    }

    // Ball (blinks gently during serve pause)
    if (!p.winner) {
      var blinkOn = now >= p.serveUntil || Math.floor(now / 120) % 2 === 0;
      if (blinkOn) {
        ctx.fillStyle = '#e5ffea';
        ctx.fillRect(Math.round(p.ballX), Math.round(p.ballY), p.ballSize, p.ballSize);
      }
      if (now < p.serveUntil) {
        ctx.fillStyle = 'rgba(200, 255, 212, 0.85)';
        ctx.font = 'bold 13px "Courier New", Courier, monospace';
        ctx.fillText('READY', W / 2, H / 2 - 22);
      }
    }

    // Subtle drag hint before first move
    if (!p.winner && p.hintAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = p.hintAlpha * 0.75;
      ctx.fillStyle = '#b4ffc4';
      ctx.font = 'bold 12px "Courier New", Courier, monospace';
      ctx.fillText('DRAG FINGER OR MOUSE TO MOVE', W / 2, H - 38);
      ctx.restore();
    }

    // Win screen overlay
    if (p.winner) {
      ctx.fillStyle = 'rgba(2, 12, 5, 0.72)';
      ctx.fillRect(W * 0.14, H * 0.34, W * 0.72, H * 0.3);
      ctx.strokeStyle = 'rgba(138, 255, 158, 0.7)';
      ctx.lineWidth = 2;
      ctx.strokeRect(W * 0.14, H * 0.34, W * 0.72, H * 0.3);
      ctx.fillStyle = '#d8ffe0';
      ctx.font = 'bold 24px "Courier New", Courier, monospace';
      ctx.fillText(p.winner === 'player' ? 'YOU WIN!' : 'SHANTI TV WINS!', W / 2, H * 0.47);
      ctx.fillStyle = '#8aff9e';
      ctx.font = 'bold 13px "Courier New", Courier, monospace';
      ctx.fillText('TAP OR CLICK TO PLAY AGAIN', W / 2, H * 0.57);
    }

    ctx.restore();
  }

  function startPongLoop() {
    if (pongState.raf) cancelAnimationFrame(pongState.raf);
    pongState.lastTs = performance.now();
    function tick(now) {
      if (!tvState.isOpen || !tvState.pongActive) {
        pongState.raf = 0;
        return;
      }
      var m = tvState.modal;
      var canvas = m && m.querySelector('[data-rtv-pong-canvas]');
      if (!canvas) {
        pongState.raf = 0;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - pongState.lastTs) / 1000));
      pongState.lastTs = now;
      pongStep(dt, now);
      pongDraw(canvas, now);
      pongState.raf = requestAnimationFrame(tick);
    }
    pongState.raf = requestAnimationFrame(tick);
  }

  function enterPongMode() {
    var m = tvState.modal;
    if (!m || !tvState.isOpen) return;
    ensurePongCss();
    if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: false });
    if (tvState.catfishActive) exitCatfishMode({ restoreChannel: false });
    if (tvState.catVideoActive || tvState.catSurgeTimer) {
      exitCatRoutineMode({ restoreChannel: false });
    }
    if (tvState.autoTimer) {
      clearInterval(tvState.autoTimer);
      tvState.autoTimer = null;
    }
    stopTvAnimalSound();
    tvState.pongActive = true;
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-pong-layer]');
    var btn = m.querySelector('[data-rtv-pong-btn]');
    if (screen) {
      screen.classList.remove('is-test-card', 'is-werewolf-alert');
      screen.classList.add('is-pong');
    }
    if (layer) layer.hidden = false;
    if (btn) {
      btn.classList.add('is-pong-active');
      btn.setAttribute('aria-pressed', 'true');
    }
    syncTvAudioUi();
    drawStaticSnow(130);
    if (tvState.audio) tvState.audio.staticSfx();
    resetPongGame();
    startPongLoop();
  }

  function exitPongMode(opts) {
    opts = opts || {};
    if (pongState.raf) {
      cancelAnimationFrame(pongState.raf);
      pongState.raf = 0;
    }
    pongState.keys.up = false;
    pongState.keys.down = false;
    var wasActive = tvState.pongActive;
    tvState.pongActive = false;
    var m = tvState.modal;
    if (m) {
      var screen = m.querySelector('[data-rtv-screen]');
      var layer = m.querySelector('[data-rtv-pong-layer]');
      var btn = m.querySelector('[data-rtv-pong-btn]');
      if (layer) layer.hidden = true;
      if (screen) screen.classList.remove('is-pong');
      if (btn) {
        btn.classList.remove('is-pong-active');
        btn.setAttribute('aria-pressed', 'false');
      }
    }
    if (wasActive) syncTvAudioUi();
    if (opts.restoreChannel && tvState.isOpen) {
      drawStaticSnow(150);
      if (tvState.audio) tvState.audio.staticSfx();
      renderTvChannel();
      resetTvAutoAdvance();
    }
  }

  // =========================================================================
  // CRT Breakout game (launched from the glued-on top-left BREAKOUT button)
  // =========================================================================
  var BREAKOUT_ROWS = [
    { color: '#ff5c6c', hi: '#ff9ca6', pts: 50, freq: 660 },
    { color: '#ff9642', hi: '#ffc38c', pts: 40, freq: 587 },
    { color: '#ffe052', hi: '#fff1a6', pts: 30, freq: 523 },
    { color: '#6dff8e', hi: '#b5ffc6', pts: 20, freq: 440 },
    { color: '#4de8ff', hi: '#a8f4ff', pts: 10, freq: 370 }
  ];

  var breakoutState = {
    raf: 0,
    lastTs: 0,
    W: 480,
    H: 360,
    padW: 78,
    padH: 10,
    padY: 298,
    padX: 201,
    ballR: 5,
    ballX: 240,
    ballY: 288,
    vx: 140,
    vy: -210,
    baseSpeed: 248,
    speed: 248,
    trail: [],
    bricks: [],
    particles: [],
    score: 0,
    lives: 3,
    level: 1,
    serveUntil: 0,
    bannerText: '',
    bannerUntil: 0,
    gameOver: false,
    keys: { left: false, right: false },
    hintAlpha: 1,
    playerMoved: false
  };

  function breakoutBleep(freq, durSec, wave, gainScale, delaySec) {
    if (!tvState.isOpen || !tvState.breakoutActive || tvState.muted || tvState.volume <= 0) return;
    if (!tvState.audio) tvState.audio = createVintageAudio();
    var ctx = tvState.audio && tvState.audio.ctx;
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') { ctx.resume().catch(function () {}); }
      var t0 = ctx.currentTime + (delaySec || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = wave || 'square';
      osc.frequency.setValueAtTime(freq, t0);
      var peak = Math.max(0.01, Math.min(0.22, (gainScale || 0.13) * tvState.volume));
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
      osc.connect(g);
      g.connect(tvDirectEffectOut(ctx, false));
      osc.start(t0);
      osc.stop(t0 + durSec + 0.015);
    } catch (_) {}
  }

  function breakoutBuildBricks() {
    var b = breakoutState;
    var cols = 10;
    var rows = BREAKOUT_ROWS.length;
    var marginX = 16;
    var gapX = 5;
    var gapY = 5;
    var topY = 56;
    var brickH = 16;
    var brickW = Math.floor((b.W - marginX * 2 - gapX * (cols - 1)) / cols);
    var totalW = brickW * cols + gapX * (cols - 1);
    var startX = Math.floor((b.W - totalW) / 2);
    var list = [];
    for (var r = 0; r < rows; r++) {
      var meta = BREAKOUT_ROWS[r];
      for (var c = 0; c < cols; c++) {
        list.push({
          x: startX + c * (brickW + gapX),
          y: topY + r * (brickH + gapY),
          w: brickW,
          h: brickH,
          row: r,
          color: meta.color,
          hi: meta.hi,
          pts: meta.pts,
          freq: meta.freq,
          alive: true
        });
      }
    }
    b.bricks = list;
  }

  function breakoutQueueServe(delayMs) {
    var b = breakoutState;
    b.trail = [];
    b.speed = b.baseSpeed;
    b.ballX = b.padX + b.padW / 2;
    b.ballY = b.padY - b.ballR - 2;
    var ang = (Math.random() * 0.7 - 0.35);
    b.vx = Math.sin(ang) * b.speed;
    b.vy = -Math.cos(ang) * b.speed;
    b.serveUntil = performance.now() + (delayMs || 700);
  }

  function resetBreakoutGame() {
    var b = breakoutState;
    b.score = 0;
    b.lives = 3;
    b.level = 1;
    b.baseSpeed = 248;
    b.gameOver = false;
    b.particles = [];
    b.padX = (b.W - b.padW) / 2;
    b.keys.left = false;
    b.keys.right = false;
    b.hintAlpha = 1;
    b.playerMoved = false;
    b.bannerText = '';
    b.bannerUntil = 0;
    breakoutBuildBricks();
    breakoutQueueServe(700);
  }

  function breakoutNextLevel() {
    var b = breakoutState;
    b.level += 1;
    b.baseSpeed = Math.min(350, 248 + (b.level - 1) * 24);
    b.particles = [];
    breakoutBuildBricks();
    b.bannerText = 'LEVEL ' + b.level + '!';
    b.bannerUntil = performance.now() + 1350;
    breakoutQueueServe(1350);
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      breakoutBleep(notes[i], i === notes.length - 1 ? 0.24 : 0.1, 'square', 0.13, i * 0.09);
    }
  }

  function breakoutMovePlayerToClientX(canvas, clientX) {
    var rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    var b = breakoutState;
    var relX = ((clientX - rect.left) / rect.width) * b.W;
    b.padX = Math.max(12, Math.min(b.W - 12 - b.padW, relX - b.padW / 2));
    b.playerMoved = true;
  }

  function breakoutSpawnParticles(x, y, color) {
    var b = breakoutState;
    for (var i = 0; i < 7; i++) {
      var a = (Math.PI * 2 * i) / 7 + (Math.random() * 0.5 - 0.25);
      var sp = 55 + Math.random() * 95;
      b.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.32 + Math.random() * 0.16,
        maxLife: 0.48,
        color: color,
        size: 3 + Math.floor(Math.random() * 2)
      });
    }
    if (b.particles.length > 60) b.particles.splice(0, b.particles.length - 60);
  }

  function breakoutStep(dt, now) {
    var b = breakoutState;
    var leftWall = 10;
    var rightWall = b.W - 10;
    var topWall = 44;

    if (b.playerMoved && b.hintAlpha > 0) {
      b.hintAlpha = Math.max(0, b.hintAlpha - dt * 1.8);
    }

    // Update particles
    for (var pi = b.particles.length - 1; pi >= 0; pi--) {
      var pt = b.particles[pi];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 120 * dt;
      pt.life -= dt;
      if (pt.life <= 0) b.particles.splice(pi, 1);
    }

    // Keyboard paddle control
    var keySpeed = 380;
    if (b.keys.left) { b.padX -= keySpeed * dt; b.playerMoved = true; }
    if (b.keys.right) { b.padX += keySpeed * dt; b.playerMoved = true; }
    b.padX = Math.max(leftWall + 2, Math.min(rightWall - 2 - b.padW, b.padX));

    if (b.gameOver) return;

    if (now < b.serveUntil) {
      b.ballX = b.padX + b.padW / 2;
      b.ballY = b.padY - b.ballR - 2;
      return;
    }

    b.trail.push({ x: b.ballX, y: b.ballY });
    if (b.trail.length > 4) b.trail.shift();

    var prevX = b.ballX;
    var prevY = b.ballY;
    b.ballX += b.vx * dt;
    b.ballY += b.vy * dt;

    // Left / right / top wall bounce
    if (b.ballX - b.ballR <= leftWall) {
      b.ballX = leftWall + b.ballR;
      b.vx = Math.abs(b.vx);
      breakoutBleep(240, 0.04, 'triangle', 0.12);
    } else if (b.ballX + b.ballR >= rightWall) {
      b.ballX = rightWall - b.ballR;
      b.vx = -Math.abs(b.vx);
      breakoutBleep(240, 0.04, 'triangle', 0.12);
    }
    if (b.ballY - b.ballR <= topWall) {
      b.ballY = topWall + b.ballR;
      b.vy = Math.abs(b.vy);
      breakoutBleep(280, 0.04, 'triangle', 0.12);
    }

    // Paddle bounce
    if (
      b.vy > 0 &&
      b.ballY + b.ballR >= b.padY &&
      b.ballY - b.ballR <= b.padY + b.padH + 2 &&
      b.ballX + b.ballR >= b.padX - 2 &&
      b.ballX - b.ballR <= b.padX + b.padW + 2
    ) {
      b.ballY = b.padY - b.ballR;
      var hit = ((b.ballX) - (b.padX + b.padW / 2)) / (b.padW / 2);
      hit = Math.max(-1, Math.min(1, hit));
      var ang = hit * 1.02;
      b.vx = Math.sin(ang) * b.speed;
      b.vy = -Math.cos(ang) * b.speed;
      breakoutBleep(420, 0.055, 'square', 0.13);
    }

    // Brick collision
    var remaining = 0;
    var hitBrick = null;
    for (var i = 0; i < b.bricks.length; i++) {
      var br = b.bricks[i];
      if (!br.alive) continue;
      remaining++;
      if (
        !hitBrick &&
        b.ballX + b.ballR >= br.x &&
        b.ballX - b.ballR <= br.x + br.w &&
        b.ballY + b.ballR >= br.y &&
        b.ballY - b.ballR <= br.y + br.h
      ) {
        hitBrick = br;
      }
    }
    if (hitBrick) {
      hitBrick.alive = false;
      remaining--;
      b.score += hitBrick.pts;
      // Reflect along the side we approached from
      var wasLeft = prevX + b.ballR <= hitBrick.x + 2;
      var wasRight = prevX - b.ballR >= hitBrick.x + hitBrick.w - 2;
      if (wasLeft || wasRight) b.vx = -b.vx;
      else b.vy = -b.vy;
      // Gentle speed ramp as bricks clear
      b.speed = Math.min(430, b.speed + 2.4);
      var mag = Math.hypot(b.vx, b.vy) || 1;
      b.vx = (b.vx / mag) * b.speed;
      b.vy = (b.vy / mag) * b.speed;
      breakoutSpawnParticles(hitBrick.x + hitBrick.w / 2, hitBrick.y + hitBrick.h / 2, hitBrick.color);
      breakoutBleep(hitBrick.freq, 0.06, 'square', 0.14);
      if (remaining <= 0) {
        breakoutNextLevel();
        return;
      }
    }

    // Missed ball below bottom
    if (b.ballY - b.ballR > b.H) {
      b.lives -= 1;
      if (b.lives <= 0) {
        b.gameOver = true;
        var loseNotes = [311.13, 277.18, 233.08, 174.61];
        for (var li = 0; li < loseNotes.length; li++) {
          breakoutBleep(loseNotes[li], li === loseNotes.length - 1 ? 0.28 : 0.11, 'square', 0.13, li * 0.11);
        }
      } else {
        breakoutBleep(195, 0.1, 'square', 0.13, 0);
        breakoutBleep(140, 0.14, 'square', 0.12, 0.09);
        breakoutQueueServe(750);
      }
    }
  }

  function breakoutDrawNumber(ctx, num, x, y, px) {
    var s = String(Math.max(0, Math.floor(num)));
    for (var i = 0; i < s.length; i++) {
      pongDrawDigit(ctx, s[i], x + i * (px * 6), y, px);
    }
  }

  function breakoutDraw(canvas, now) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    var b = breakoutState;
    var W = b.W, H = b.H;

    // Deep CRT phosphor dark blue-green glass
    var grad = ctx.createRadialGradient(W * 0.5, H * 0.42, 24, W * 0.5, H * 0.5, W * 0.68);
    grad.addColorStop(0, '#0d222c');
    grad.addColorStop(0.68, '#061118');
    grad.addColorStop(1, '#02070a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    // Court frame lines
    ctx.fillStyle = 'rgba(110, 235, 255, 0.28)';
    ctx.fillRect(10, 42, W - 20, 2);
    ctx.fillRect(8, 42, 2, H - 52);
    ctx.fillRect(W - 10, 42, 2, H - 52);

    // HUD: SCORE (left), LVL (center), Lives (right)
    ctx.shadowColor = 'rgba(90, 230, 255, 0.65)';
    ctx.shadowBlur = 7;
    ctx.fillStyle = 'rgba(180, 248, 255, 0.78)';
    ctx.font = 'bold 11px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 16, 17);
    ctx.fillStyle = '#d8fbff';
    breakoutDrawNumber(ctx, b.score, 16, 21, 2.4);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#b4f8ff';
    ctx.font = 'bold 13px "Courier New", Courier, monospace';
    ctx.fillText('LVL ' + b.level, W / 2, 28);

    // Life ball icons on right
    for (var lv = 0; lv < 3; lv++) {
      var lx = W - 24 - lv * 16;
      var ly = 24;
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      if (lv < b.lives) {
        ctx.fillStyle = '#6dff8e';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(110, 235, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Glowing rainbow phosphor bricks
    for (var i = 0; i < b.bricks.length; i++) {
      var br = b.bricks[i];
      if (!br.alive) continue;
      ctx.shadowColor = br.color;
      ctx.shadowBlur = 6;
      ctx.fillStyle = br.color;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      ctx.shadowBlur = 0;
      ctx.fillStyle = br.hi;
      ctx.fillRect(br.x + 1, br.y + 1, br.w - 2, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(br.x + 1, br.y + br.h - 2, br.w - 2, 2);
    }

    // Smash particles
    for (var pi = 0; pi < b.particles.length; pi++) {
      var pt = b.particles[pi];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 6;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      ctx.restore();
    }

    // Paddle
    ctx.shadowColor = 'rgba(86, 255, 224, 0.78)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#5efce8';
    ctx.fillRect(Math.round(b.padX), b.padY, b.padW, b.padH);
    ctx.fillStyle = '#d8fffa';
    ctx.fillRect(Math.round(b.padX) + 2, b.padY + 1, b.padW - 4, 2);

    // Ball phosphor afterimage trail
    if (!b.gameOver && now >= b.serveUntil) {
      for (var ti = 0; ti < b.trail.length; ti++) {
        var tr = b.trail[ti];
        ctx.fillStyle = 'rgba(210, 255, 250, ' + ((ti + 1) * 0.1).toFixed(2) + ')';
        ctx.fillRect(Math.round(tr.x - b.ballR), Math.round(tr.y - b.ballR), b.ballR * 2, b.ballR * 2);
      }
    }

    // Ball
    if (!b.gameOver) {
      var blinkOn = now >= b.serveUntil || Math.floor(now / 120) % 2 === 0;
      if (blinkOn) {
        ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#f2fffe';
        ctx.fillRect(Math.round(b.ballX - b.ballR), Math.round(b.ballY - b.ballR), b.ballR * 2, b.ballR * 2);
      }
      if (now < b.serveUntil) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#d8fbff';
        ctx.font = 'bold 16px "Courier New", Courier, monospace';
        var msg = (b.bannerText && now < b.bannerUntil) ? b.bannerText : 'READY';
        ctx.fillText(msg, W / 2, H * 0.62);
      }
    }

    // Subtle drag hint before first move
    if (!b.gameOver && b.hintAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = b.hintAlpha * 0.78;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#b4f8ff';
      ctx.font = 'bold 12px "Courier New", Courier, monospace';
      ctx.fillText('DRAG FINGER OR MOUSE LEFT / RIGHT', W / 2, H * 0.72);
      ctx.restore();
    }

    // Game Over overlay
    if (b.gameOver) {
      ctx.fillStyle = 'rgba(2, 10, 16, 0.78)';
      ctx.fillRect(W * 0.14, H * 0.34, W * 0.72, H * 0.34);
      ctx.strokeStyle = 'rgba(94, 252, 232, 0.72)';
      ctx.lineWidth = 2;
      ctx.strokeRect(W * 0.14, H * 0.34, W * 0.72, H * 0.34);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff7b89';
      ctx.font = 'bold 24px "Courier New", Courier, monospace';
      ctx.fillText('GAME OVER', W / 2, H * 0.46);
      ctx.fillStyle = '#d8fbff';
      ctx.font = 'bold 14px "Courier New", Courier, monospace';
      ctx.fillText('SCORE ' + b.score + ' · LVL ' + b.level, W / 2, H * 0.545);
      ctx.fillStyle = '#6dff8e';
      ctx.font = 'bold 12px "Courier New", Courier, monospace';
      ctx.fillText('TAP OR CLICK TO PLAY AGAIN', W / 2, H * 0.63);
    }

    ctx.restore();
  }

  function startBreakoutLoop() {
    if (breakoutState.raf) cancelAnimationFrame(breakoutState.raf);
    breakoutState.lastTs = performance.now();
    function tick(now) {
      if (!tvState.isOpen || !tvState.breakoutActive) {
        breakoutState.raf = 0;
        return;
      }
      var m = tvState.modal;
      var canvas = m && m.querySelector('[data-rtv-breakout-canvas]');
      if (!canvas) {
        breakoutState.raf = 0;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - breakoutState.lastTs) / 1000));
      breakoutState.lastTs = now;
      breakoutStep(dt, now);
      breakoutDraw(canvas, now);
      breakoutState.raf = requestAnimationFrame(tick);
    }
    breakoutState.raf = requestAnimationFrame(tick);
  }

  function enterBreakoutMode() {
    var m = tvState.modal;
    if (!m || !tvState.isOpen) return;
    ensurePongCss();
    if (tvState.pongActive) exitPongMode({ restoreChannel: false });
    if (tvState.catfishActive) exitCatfishMode({ restoreChannel: false });
    if (tvState.catVideoActive || tvState.catSurgeTimer) {
      exitCatRoutineMode({ restoreChannel: false });
    }
    if (tvState.autoTimer) {
      clearInterval(tvState.autoTimer);
      tvState.autoTimer = null;
    }
    stopTvAnimalSound();
    tvState.breakoutActive = true;
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-breakout-layer]');
    var btn = m.querySelector('[data-rtv-breakout-btn],[data-rtv-catfish-btn],[data-rtv-visor-btn],[data-rtv-visor-close],[data-rtv-catfish-visor]');
    if (screen) {
      screen.classList.remove('is-test-card', 'is-werewolf-alert', 'is-pong');
      screen.classList.add('is-breakout');
    }
    if (layer) layer.hidden = false;
    if (btn) {
      btn.classList.add('is-breakout-active');
      btn.setAttribute('aria-pressed', 'true');
    }
    syncTvAudioUi();
    drawStaticSnow(130);
    if (tvState.audio) tvState.audio.staticSfx();
    resetBreakoutGame();
    startBreakoutLoop();
  }

  function exitBreakoutMode(opts) {
    opts = opts || {};
    if (breakoutState.raf) {
      cancelAnimationFrame(breakoutState.raf);
      breakoutState.raf = 0;
    }
    breakoutState.keys.left = false;
    breakoutState.keys.right = false;
    var wasActive = tvState.breakoutActive;
    tvState.breakoutActive = false;
    var m = tvState.modal;
    if (m) {
      var screen = m.querySelector('[data-rtv-screen]');
      var layer = m.querySelector('[data-rtv-breakout-layer]');
      var btn = m.querySelector('[data-rtv-breakout-btn]');
      if (layer) layer.hidden = true;
      if (screen) screen.classList.remove('is-breakout');
      if (btn) {
        btn.classList.remove('is-breakout-active');
        btn.setAttribute('aria-pressed', 'false');
      }
    }
    if (wasActive) syncTvAudioUi();
    if (opts.restoreChannel && tvState.isOpen) {
      drawStaticSnow(150);
      if (tvState.audio) tvState.audio.staticSfx();
      renderTvChannel();
      resetTvAutoAdvance();
    }
  }


  // =========================================================================
  // CRT CatFish game (Shanti Originals! - top-right glued button)
  // =========================================================================
  var CATFISH_W = 480;
  var CATFISH_H = 360;
  var CATFISH_BASKET = { x: 240, y: 325, w: 108, h: 42 };
  var CATFISH_MODES = {
    survival: { id: 'survival', label: 'SURVIVAL', shortLabel: 'SURVIVAL', maxEscapes: 0 },
    gather_easy: { id: 'gather_easy', label: 'GATHER · EASY', shortLabel: 'EASY (10)', maxEscapes: 10 },
    gather_medium: { id: 'gather_medium', label: 'GATHER · MED', shortLabel: 'MED (5)', maxEscapes: 5 },
    gather_hard: { id: 'gather_hard', label: 'GATHER · HARD', shortLabel: 'HARD (1)', maxEscapes: 1 }
  };
  var CATFISH_BREEDS = [
    { name: 'ginger', body: '#ff9f43', stripe: '#d96b1f', belly: '#ffe8c2', ear: '#ff85c0', eye: '#1a1b26' },
    { name: 'tuxedo', body: '#2d3142', stripe: '#1b1d29', belly: '#f8fafc', ear: '#ff9eb5', eye: '#ffd93d' },
    { name: 'calico', body: '#fff3e2', stripe: '#ff8c42', belly: '#3a3245', ear: '#ff9eb5', eye: '#22c55e' },
    { name: 'tabby', body: '#94a3b8', stripe: '#475569', belly: '#e2e8f0', ear: '#f9a8d4', eye: '#38bdf8' },
    { name: 'siamese', body: '#fde6b8', stripe: '#6b4423', belly: '#fff7e6', ear: '#5c3818', eye: '#38bdf8' },
    { name: 'arcade', body: '#f497da', stripe: '#c77dff', belly: '#ffe6f7', ear: '#ffd93d', eye: '#1e1b4b' }
  ];
  var CATFISH_FISH_SLOTS = [
    { x: 30, y: 332, w: 36, h: 30 },
    { x: 72, y: 332, w: 36, h: 30 },
    { x: 114, y: 332, w: 36, h: 30 }
  ];
  var catfishState = {
    raf: 0,
    lastTs: 0,
    phase: 'menu',
    level: 1,
    mode: 'survival',
    previewMode: 'survival',
    boneActive: false,
    boneX: 240,
    boneY: 165,
    rightMouseDown: false,
    boneKeyDown: false,
    dog: null,
    dogSpawnTimer: 3.2,
    dogsBanished: 0,
    cats: 1,
    saved: 0,
    escaped: 0,
    elapsed: 0,
    spawnTimer: 0.4,
    fishCharges: 3,
    fishTimer: 0,
    fishSirenAccum: 0,
    fishSirenToggle: false,
    fishMeowAccum: 0,
    brushX: 240,
    brushY: 165,
    brushMoved: false,
    kittens: [],
    particles: [],
    popups: [],
    edgeFlashes: [],
    mamaHappyTimer: 0,
    scoreSubmitted: false,
    isNewBest: false,
    lastScore: 0,
    authLoaded: false,
    authUser: null,
    serverScores: { survival: [], gather_easy: [], gather_medium: [], gather_hard: [], l2_survival: [], l2_gather_easy: [], l2_gather_medium: [], l2_gather_hard: [] },
    localBests: {},
    menuButtons: [],
    audioTimers: []
  };

  function catfishLoadLocalBests() {
    try {
      var raw = localStorage.getItem('rtvCatfishBestsV1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') catfishState.localBests = parsed;
      }
    } catch (_) {}
  }
  function catfishSaveLocalBest(mode, score) {
    var cur = Number(catfishState.localBests[mode]) || 0;
    if (score > cur) {
      catfishState.localBests[mode] = score;
      try { localStorage.setItem('rtvCatfishBestsV1', JSON.stringify(catfishState.localBests)); } catch (_) {}
      return true;
    }
    return false;
  }
  function catfishFormatScore(mode, score) {
    var s = Number(score) || 0;
    if (catfishBaseMode(mode) === 'survival') return s.toFixed(1) + 's';
    return Math.floor(s) + (Math.floor(s) === 1 ? ' cat' : ' cats');
  }
  function catfishFetchAuthAndScores() {
    catfishLoadLocalBests();
    try {
      fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          catfishState.authLoaded = true;
          if (d && d.authenticated && d.user) {
            catfishState.authUser = {
              name: String(d.user.display_name || d.user.name || 'Tribe Member')
            };
          } else {
            catfishState.authUser = null;
          }
        })
        .catch(function () { catfishState.authLoaded = true; });
    } catch (_) {}
    try {
      fetch('/api/catfish/scores', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.ok && d.scores) catfishState.serverScores = d.scores;
        })
        .catch(function () {});
    } catch (_) {}
  }
  function catfishSubmitScore(mode, score) {
    var cleanScore = catfishBaseMode(mode) === 'survival' ? Math.round(score * 10) / 10 : Math.floor(score);
    catfishState.lastScore = cleanScore;
    catfishState.isNewBest = catfishSaveLocalBest(mode, cleanScore);
    if (!catfishState.authUser || catfishState.scoreSubmitted) return;
    catfishState.scoreSubmitted = true;
    try {
      fetch('/api/catfish/scores', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ mode: mode, score: cleanScore })
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.ok) {
            if (d.scores) catfishState.serverScores = d.scores;
            if (d.isNewBest) catfishState.isNewBest = true;
          }
        })
        .catch(function () {});
    } catch (_) {}
  }
  function catfishClearAudioTimers() {
    for (var i = 0; i < catfishState.audioTimers.length; i++) {
      clearTimeout(catfishState.audioTimers[i]);
    }
    catfishState.audioTimers = [];
  }
  function catfishAudioCtx() {
    if (!tvState.isOpen || !tvState.catfishActive || tvState.muted || tvState.volume <= 0) return null;
    if (!tvState.audio) tvState.audio = createVintageAudio();
    if (!tvState.audio) return null;
    tvState.audio.resume();
    return tvState.audio.ctx;
  }
  function catfishPlayMeow(pitchScale, volScale) {
    var ctx = catfishAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var p = pitchScale || (0.85 + Math.random() * 0.45);
      var osc = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      var filter = ctx.createBiquadFilter();
      var g = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      var f0 = 520 * p;
      var fPeak = 840 * p;
      var fEnd = 430 * p;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(fPeak, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.24);
      osc2.frequency.setValueAtTime(f0 * 2, now);
      osc2.frequency.exponentialRampToValueAtTime(fPeak * 1.9, now + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.8, now + 0.24);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100 * p, now);
      filter.Q.value = 2.4;
      var amp = Math.max(0.015, Math.min(0.22, tvState.volume * 0.14 * (volScale || 1)));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(tvDirectEffectOut(ctx, true));
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.27);
      osc2.stop(now + 0.27);
    } catch (_) {}
  }
  function catfishPlayGrowl(pitchScale) {
    var ctx = catfishAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var p = pitchScale || (0.85 + Math.random() * 0.3);
      var osc = ctx.createOscillator();
      var lfo = ctx.createOscillator();
      var lfoGain = ctx.createGain();
      var filter = ctx.createBiquadFilter();
      var g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145 * p, now);
      osc.frequency.exponentialRampToValueAtTime(98 * p, now + 0.38);
      lfo.type = 'sine';
      lfo.frequency.value = 26;
      lfoGain.gain.value = 24;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420 * p, now);
      filter.Q.value = 1.8;
      var amp = Math.max(0.02, Math.min(0.24, tvState.volume * 0.16));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(filter);
      filter.connect(g);
      g.connect(tvDirectEffectOut(ctx, true));
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.44);
      lfo.stop(now + 0.44);
    } catch (_) {}
  }
  function catfishPlaySirenStep(high) {
    var ctx = catfishAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(high ? 960 : 660, now);
      var amp = Math.max(0.015, Math.min(0.16, tvState.volume * 0.1));
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(g);
      g.connect(tvDirectEffectOut(ctx, false));
      osc.start(now);
      osc.stop(now + 0.14);
    } catch (_) {}
  }
  function catfishPlayChime(notes, wave, ampScale) {
    var ctx = catfishAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      for (var i = 0; i < notes.length; i++) {
        var t0 = now + i * 0.065;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = wave || 'triangle';
        osc.frequency.setValueAtTime(notes[i], t0);
        var amp = Math.max(0.015, Math.min(0.2, tvState.volume * (ampScale || 0.13)));
        g.gain.setValueAtTime(amp, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        osc.connect(g);
        g.connect(tvDirectEffectOut(ctx, false));
        osc.start(t0);
        osc.stop(t0 + 0.15);
      }
    } catch (_) {}
  }
  function catfishSpawnParticles(x, y, color, count) {
    var n = count || 8;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      var spd = 35 + Math.random() * 85;
      catfishState.particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color: color,
        size: 3 + Math.floor(Math.random() * 2)
      });
    }
  }
  function catfishAddPopup(x, y, text, color) {
    catfishState.popups.push({ x: x, y: y, text: text, color: color || '#64f58d', life: 0.9, maxLife: 0.9 });
  }

  function catfishScoreKey(modeId, lvl) {
    var lv = lvl || catfishState.level || 1;
    var base = String(modeId || 'survival').replace(/^l2_/, '');
    return lv === 2 ? ('l2_' + base) : base;
  }
  function catfishBaseMode(modeKey) {
    return String(modeKey || 'survival').replace(/^l2_/, '');
  }
  function catfishPlayAudioFile(filename) {
    try {
      if (tvState.muted || tvState.volume <= 0) return;
      var sc = document.querySelector('script[src*="top-menu.js"]');
      var base = sc ? sc.src.replace(/top-menu\.js.*$/, '') : 'assets/';
      var a = new Audio(base + filename + '?v=20261222z14');
      a.volume = Math.max(0, Math.min(1, tvState.volume)) * TV_SFX_LEVEL;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (_) {}
  }
  function catfishPlayBark(pitchScale) {
    var ctx = catfishAudioCtx();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var p = pitchScale || (0.92 + Math.random() * 0.22);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 * p, now);
      osc.frequency.exponentialRampToValueAtTime(390 * p, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(150 * p, now + 0.14);
      var amp = Math.max(0.02, Math.min(0.22, tvState.volume * 0.15));
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(g);
      g.connect(tvDirectEffectOut(ctx, false));
      osc.start(now);
      osc.stop(now + 0.16);
    } catch (_) {}
  }
  function catfishSpawnDog() {
    var c = catfishState;
    if (c.level !== 2 || c.dog) return;
    var side = Math.random();
    var sx, sy, tx, ty;
    if (side < 0.34) {
      sx = 60 + Math.random() * (CATFISH_W - 120); sy = 14;
      tx = sx; ty = 78;
    } else if (side < 0.67) {
      sx = -20; sy = 70 + Math.random() * (CATFISH_H - 180);
      tx = 78; ty = sy;
    } else {
      sx = CATFISH_W + 20; sy = 70 + Math.random() * (CATFISH_H - 180);
      tx = CATFISH_W - 78; ty = sy;
    }
    c.dog = {
      x: sx, y: sy, vx: 0, vy: 0,
      tx: tx, ty: ty,
      state: 'entering',
      enterTime: 0,
      edgeTimer: 0,
      barkTimer: 2.2,
      walkPhase: 0,
      facing: tx >= sx ? 1 : -1,
      leaveVx: 0, leaveVy: 0
    };
    catfishPlayBark(1.0);
    catfishAddPopup(Math.max(44, Math.min(CATFISH_W - 44, tx)), Math.max(44, ty - 16), 'WOOF!', '#ff9f43');
  }
  function catfishDrawBone(ctx, x, y, now) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(Math.sin(now * 0.008) * 0.18 - 0.3);
    ctx.shadowColor = 'rgba(77, 225, 255, 0.85)';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#fff9eb';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-9, -3.2, 18, 6.4);
    var ends = [[-10, -3.8], [-10, 3.8], [10, -3.8], [10, 3.8]];
    for (var i = 0; i < ends.length; i++) {
      ctx.beginPath();
      ctx.arc(ends[i][0], ends[i][1], 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillRect(-9, -2.5, 18, 5);
    ctx.restore();
  }
  function catfishDrawDog(ctx, d, now) {
    var bob = Math.sin(d.walkPhase) * 2;
    var leg = Math.sin(d.walkPhase) * 3.5;
    ctx.save();
    ctx.translate(Math.round(d.x), Math.round(d.y));
    ctx.scale(d.facing, 1);
    ctx.shadowColor = 'rgba(255, 159, 67, 0.65)';
    ctx.shadowBlur = 8;
    // Wagging tail
    ctx.strokeStyle = '#a85a1c';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var wag = Math.sin(now * 0.022) * 5;
    ctx.moveTo(-13, -1);
    ctx.quadraticCurveTo(-21, -7 + wag, -18, -14 + wag * 0.6);
    ctx.stroke();
    // Legs
    ctx.fillStyle = '#b86824';
    ctx.fillRect(-9 + leg, 6, 4, 7);
    ctx.fillRect(5 - leg, 6, 4, 7);
    // Body
    ctx.fillStyle = '#e08a3c';
    ctx.beginPath();
    ctx.ellipse(-1, bob * 0.3, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spot
    ctx.fillStyle = '#8c4814';
    ctx.beginPath();
    ctx.ellipse(-4, -2 + bob * 0.3, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Red collar
    ctx.fillStyle = '#ff5f6d';
    ctx.fillRect(6, -6 + bob * 0.3, 4, 9);
    // Head + snout
    var hx = 12, hy = -6 + bob * 0.4;
    ctx.fillStyle = '#e08a3c';
    ctx.beginPath();
    ctx.arc(hx, hy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5c78e';
    ctx.beginPath();
    ctx.ellipse(hx + 6, hy + 2, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Floppy ear
    ctx.fillStyle = '#7c3c10';
    ctx.beginPath();
    ctx.ellipse(hx - 4, hy + 1, 3.8, 7.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Eye & nose
    ctx.fillStyle = '#111827';
    ctx.fillRect(hx + 1, hy - 3, 2.5, 2.5);
    ctx.fillRect(hx + 9.5, hy, 3, 2.4);
    ctx.restore();

    // Edge-banish countdown ring when held close to an edge!
    if (d.state === 'roaming' && d.edgeTimer > 0.08) {
      var frac = Math.min(1, d.edgeTimer / 3.0);
      ctx.save();
      ctx.strokeStyle = '#64f58d';
      ctx.shadowColor = '#64f58d';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(Math.round(d.x), Math.round(d.y), 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#64f58d';
      ctx.font = 'bold 10px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BYE ' + Math.max(0.1, 3.0 - d.edgeTimer).toFixed(1) + 's', Math.round(d.x), Math.round(d.y - 28));
      ctx.restore();
    }
  }
  function catfishDrawGhostDog(ctx, d, now) {
    var t = 'rgba(255,175,64,A)';
    ctx.save();
    ctx.translate(Math.round(d.x), Math.round(d.y));
    ctx.scale(d.facing, 1);
    ctx.fillStyle = t.replace('A', '0.22');
    ctx.strokeStyle = t.replace('A', '0.8');
    ctx.shadowColor = t.replace('A', '0.9');
    ctx.shadowBlur = 7;
    ctx.lineWidth = 1.4;
    var wag = Math.sin(now * 0.022) * 5;
    ctx.beginPath();
    ctx.moveTo(-13, -1);
    ctx.quadraticCurveTo(-21, -7 + wag, -18, -14 + wag * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, -6, 8.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(8, -5, 3.8, 7.2, 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    if (d.state === 'roaming' && d.edgeTimer > 0.08) {
      var frac = Math.min(1, d.edgeTimer / 3.0);
      ctx.save();
      ctx.strokeStyle = 'rgba(100,245,141,0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(Math.round(d.x), Math.round(d.y), 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function catfishSpawnKitten() {
    var c = catfishState;
    if (c.kittens.length >= 16) return;
    var sideRoll = Math.random();
    var sx, sy, tx, ty;
    var insetX = CATFISH_W * (0.09 + Math.random() * 0.03);
    var insetY = CATFISH_H * (0.09 + Math.random() * 0.03);
    if (sideRoll < 0.36) {
      sx = 34 + Math.random() * (CATFISH_W - 68);
      sy = 16;
      tx = sx + (Math.random() - 0.5) * 26;
      ty = 26 + insetY;
    } else if (sideRoll < 0.68) {
      sx = -14;
      sy = 44 + Math.random() * (CATFISH_H - 132);
      tx = insetX;
      ty = sy + (Math.random() - 0.5) * 24;
    } else {
      sx = CATFISH_W + 14;
      sy = 44 + Math.random() * (CATFISH_H - 132);
      tx = CATFISH_W - insetX;
      ty = sy + (Math.random() - 0.5) * 24;
    }
    var breed = CATFISH_BREEDS[Math.floor(Math.random() * CATFISH_BREEDS.length)];
    var pitch = 0.8 + Math.random() * 0.5;
    var dx = tx - sx;
    var dy = ty - sy;
    var dist = Math.hypot(dx, dy) || 1;
    var speedRamp = 1 + Math.min(0.5, c.elapsed * 0.0055);
    var baseSpeed = (46 + Math.random() * 18) * speedRamp;
    c.kittens.push({
      x: sx,
      y: sy,
      vx: (dx / dist) * (baseSpeed * 1.25),
      vy: (dy / dist) * (baseSpeed * 1.25),
      tx: tx,
      ty: ty,
      baseSpeed: baseSpeed,
      state: 'entering',
      enterTime: 0,
      wanderAngle: Math.atan2(dy, dx),
      wanderTimer: 0.8 + Math.random() * 1.4,
      breed: breed,
      pitch: pitch,
      mood: 'normal',
      angryTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      facing: dx >= 0 ? 1 : -1
    });
    catfishPlayMeow(pitch, 0.9);
  }
  function catfishActivateFish() {
    var c = catfishState;
    if (c.phase !== 'playing' || c.fishCharges <= 0 || c.fishTimer > 0) return false;
    c.fishCharges -= 1;
    c.fishTimer = 5.0;
    c.fishSirenAccum = 0;
    c.fishSirenToggle = false;
    c.fishMeowAccum = 0.55;
    catfishPlayChime([523, 659, 784, 1046], 'triangle', 0.14);
    catfishSpawnParticles(c.brushX, c.brushY, '#ffd93d', 12);
    catfishAddPopup(c.brushX, Math.max(46, c.brushY - 18), 'FISH POWER!', '#ffd93d');
    var maxChorus = Math.min(c.kittens.length, 6);
    for (var i = 0; i < maxChorus; i++) {
      (function (k, idx) {
        var tid = setTimeout(function () {
          if (tvState.catfishActive && catfishState.phase === 'playing') {
            catfishPlayMeow(k.pitch * 1.08, 0.78);
          }
        }, 70 + idx * 115);
        c.audioTimers.push(tid);
      })(c.kittens[i], i);
    }
    return true;
  }
  function catfishStartGame(modeId, forceLevel) {
    var c = catfishState;
    catfishClearAudioTimers();
    if (forceLevel === 1 || forceLevel === 2) c.level = forceLevel;
    var baseMode = catfishBaseMode(modeId);
    c.mode = CATFISH_MODES[baseMode] ? baseMode : 'survival';
    c.previewMode = catfishScoreKey(c.mode, c.level);
    c.dog = null;
    c.dogSpawnTimer = 3.2;
    c.dogsBanished = 0;
    c.boneActive = false;
    if (c.level === 2) catfishPlayAudioFile('catfish-level2-intro.mp3');
    c.phase = 'playing';
    c.cats = 1;
    c.saved = 0;
    c.escaped = 0;
    c.elapsed = 0;
    c.spawnTimer = 0.3;
    c.fishCharges = 3;
    c.fishTimer = 0;
    c.fishSirenAccum = 0;
    c.fishSirenToggle = false;
    c.fishMeowAccum = 0;
    c.kittens = [];
    c.particles = [];
    c.popups = [];
    c.edgeFlashes = [];
    c.mamaHappyTimer = 0;
    c.scoreSubmitted = false;
    c.isNewBest = false;
    c.lastScore = 0;
    c.brushX = CATFISH_W * 0.5;
    c.brushY = CATFISH_H * 0.45;
    var canvas = tvState.modal && tvState.modal.querySelector('[data-rtv-catfish-canvas]');
    if (canvas) canvas.classList.remove('is-menu');
    catfishPlayChime([440, 554, 659], 'square', 0.11);
  }
  function catfishShowMenu() {
    var c = catfishState;
    catfishClearAudioTimers();
    c.phase = 'menu';
    c.fishTimer = 0;
    var canvas = tvState.modal && tvState.modal.querySelector('[data-rtv-catfish-canvas]');
    if (canvas) canvas.classList.add('is-menu');
  }
  function catfishTriggerGameOver() {
    var c = catfishState;
    if (c.phase === 'gameover') return;
    catfishClearAudioTimers();
    c.phase = 'gameover';
    c.fishTimer = 0;
    var finalScore = c.mode === 'survival' ? c.elapsed : c.saved;
    catfishSubmitScore(catfishScoreKey(c.mode, c.level), finalScore);
    catfishPlayChime([392, 330, 262, 196], 'square', 0.13);
    var canvas = tvState.modal && tvState.modal.querySelector('[data-rtv-catfish-canvas]');
    if (canvas) canvas.classList.add('is-menu');
  }
  function catfishStep(dt) {
    var c = catfishState;
    if (c.phase !== 'playing') return;
    c.elapsed += dt;
    if (c.mamaHappyTimer > 0) c.mamaHappyTimer = Math.max(0, c.mamaHappyTimer - dt);

    c.spawnTimer -= dt;
    if (c.spawnTimer <= 0) {
      catfishSpawnKitten();
      var interval = Math.max(0.68, 2.35 - c.elapsed * 0.022);
      c.spawnTimer = interval * (0.8 + Math.random() * 0.4);
    }


    // Level 2: Dog spawning, bone luring, and edge-banish
    if (c.level === 2) {
      if (!c.dog) {
        c.dogSpawnTimer -= dt;
        if (c.dogSpawnTimer <= 0 && c.kittens.length > 0) {
          catfishSpawnDog();
        }
      } else {
        var d = c.dog;
        if (d.state === 'entering') {
          d.enterTime += dt;
          var ddx = d.tx - d.x, ddy = d.ty - d.y;
          var ddist = Math.hypot(ddx, ddy) || 1;
          if (ddist < 10 || d.enterTime > 1.3) {
            d.state = 'roaming';
          } else {
            d.vx = (ddx / ddist) * 86;
            d.vy = (ddy / ddist) * 86;
          }
        } else if (d.state === 'leaving') {
          d.vx = d.leaveVx;
          d.vy = d.leaveVy;
          if (d.x < -30 || d.x > CATFISH_W + 30 || d.y < -15 || d.y > CATFISH_H + 30) {
            c.dog = null;
            c.dogSpawnTimer = Math.max(5.5, 9.0 - c.dogsBanished * 0.45);
          }
        } else {
          // Roaming: chase Dog Bone if active, else chase nearest kitten!
          var targetX = CATFISH_W * 0.5, targetY = CATFISH_H * 0.45;
          var spd = 74;
          if (c.boneActive) {
            targetX = c.boneX;
            targetY = c.boneY;
            spd = 112;
          } else if (c.kittens.length > 0) {
            var bestK = c.kittens[0], bestD = 99999;
            for (var ki2 = 0; ki2 < c.kittens.length; ki2++) {
              var kd = Math.hypot(c.kittens[ki2].x - d.x, c.kittens[ki2].y - d.y);
              if (kd < bestD) { bestD = kd; bestK = c.kittens[ki2]; }
            }
            targetX = bestK.x;
            targetY = bestK.y;
          }
          var tdx = targetX - d.x, tdy = targetY - d.y;
          var tdist = Math.hypot(tdx, tdy) || 1;
          if (tdist > 14) {
            d.vx += ((tdx / tdist) * spd - d.vx) * Math.min(1, dt * 5.2);
            d.vy += ((tdy / tdist) * spd - d.vy) * Math.min(1, dt * 5.2);
          } else {
            d.vx *= 0.85; d.vy *= 0.85;
          }
          // Periodic playful bark
          d.barkTimer -= dt;
          if (d.barkTimer <= 0) {
            catfishPlayBark(c.boneActive ? 1.18 : 0.94);
            d.barkTimer = 2.8 + Math.random() * 2.2;
          }
          // Edge-banish: keep dog close to any edge for 3.0s!
          var nearLeft = d.x <= 62;
          var nearRight = d.x >= CATFISH_W - 62;
          var nearTop = d.y <= 68;
          var nearBottom = d.y >= CATFISH_H - 48;
          if (nearLeft || nearRight || nearTop || nearBottom) {
            d.edgeTimer += dt;
            if (d.edgeTimer >= 3.0) {
              d.state = 'leaving';
              c.dogsBanished += 1;
              catfishPlayBark(1.3);
              catfishPlayChime([523, 659, 784], 'triangle', 0.13);
              catfishSpawnParticles(d.x, d.y, '#64f58d', 12);
              catfishAddPopup(Math.max(48, Math.min(CATFISH_W - 48, d.x)), Math.max(44, d.y - 20), 'BYE DOGGY!', '#64f58d');
              if (nearLeft) { d.leaveVx = -140; d.leaveVy = 0; }
              else if (nearRight) { d.leaveVx = 140; d.leaveVy = 0; }
              else if (nearTop) { d.leaveVx = 0; d.leaveVy = -140; }
              else { d.leaveVx = 0; d.leaveVy = 140; }
            }
          } else if (d.edgeTimer > 0) {
            d.edgeTimer = Math.max(0, d.edgeTimer - dt * 0.65);
          }
        }
        if (c.dog) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.state === 'roaming') {
            d.x = Math.max(16, Math.min(CATFISH_W - 16, d.x));
            d.y = Math.max(36, Math.min(CATFISH_H - 18, d.y));
          }
          if (Math.abs(d.vx) > 4) d.facing = d.vx >= 0 ? 1 : -1;
          d.walkPhase += Math.hypot(d.vx, d.vy) * dt * 0.18;
        }
      }
    }

    var wasFishActive = c.fishTimer > 0;
    if (wasFishActive) {
      c.fishTimer -= dt;
      c.fishMeowAccum -= dt;
      if (c.fishMeowAccum <= 0 && c.kittens.length > 0 && c.fishTimer > 1.3) {
        var rk = c.kittens[Math.floor(Math.random() * c.kittens.length)];
        catfishPlayMeow(rk.pitch * 1.1, 0.72);
        c.fishMeowAccum = 0.55 + Math.random() * 0.35;
      }
      if (c.fishTimer <= 1.35 && c.fishTimer > 0) {
        c.fishSirenAccum -= dt;
        if (c.fishSirenAccum <= 0) {
          c.fishSirenToggle = !c.fishSirenToggle;
          catfishPlaySirenStep(c.fishSirenToggle);
          c.fishSirenAccum = 0.15;
        }
      }
      if (c.fishTimer <= 0) {
        c.fishTimer = 0;
        catfishPlayGrowl(1.0);
        if (c.kittens.length > 1) {
          var t2 = setTimeout(function () {
            if (tvState.catfishActive && catfishState.phase === 'playing') catfishPlayGrowl(1.22);
          }, 110);
          c.audioTimers.push(t2);
        }
        catfishAddPopup(c.brushX, Math.max(46, c.brushY - 18), 'GRRR!!', '#ff5f6d');
        for (var ai = 0; ai < c.kittens.length; ai++) {
          var ak = c.kittens[ai];
          ak.state = 'roaming';
          ak.angryTimer = 0.85;
          ak.mood = 'angry';
          var adx = ak.x - c.brushX;
          var ady = ak.y - c.brushY;
          var adist = Math.hypot(adx, ady) || 1;
          var fleeSpd = ak.baseSpeed * 1.85;
          ak.vx = (adx / adist) * fleeSpd;
          ak.vy = (ady / adist) * fleeSpd;
          ak.facing = ak.vx >= 0 ? 1 : -1;
        }
      }
    }

    var fishActive = c.fishTimer > 0;
    for (var i = c.kittens.length - 1; i >= 0; i--) {
      var k = c.kittens[i];
      if (k.angryTimer > 0) k.angryTimer = Math.max(0, k.angryTimer - dt);

      if (k.state === 'entering') {
        k.enterTime += dt;
        var edx = k.tx - k.x;
        var edy = k.ty - k.y;
        var edist = Math.hypot(edx, edy);
        if (edist < 10 || k.enterTime > 1.25 || fishActive) {
          k.state = 'roaming';
          k.wanderAngle = Math.atan2(k.vy, k.vx);
        } else {
          var espd = k.baseSpeed * 1.25;
          k.vx = (edx / edist) * espd;
          k.vy = (edy / edist) * espd;
        }
        k.mood = fishActive ? 'fish' : 'normal';
      } else {
        var bdx = k.x - c.brushX;
        var bdy = k.y - c.brushY;
        var bdist = Math.hypot(bdx, bdy) || 1;
        if (fishActive) {
          k.mood = 'fish';
          var pullSpd = k.baseSpeed * 1.48;
          if (bdist > 18) {
            var tvx = (-bdx / bdist) * pullSpd;
            var tvy = (-bdy / bdist) * pullSpd;
            k.vx += (tvx - k.vx) * Math.min(1, dt * 6.5);
            k.vy += (tvy - k.vy) * Math.min(1, dt * 6.5);
          } else {
            k.vx *= 0.88;
            k.vy *= 0.88;
          }
        } else if (k.angryTimer > 0) {
          k.mood = 'angry';
          var fleeV = k.baseSpeed * 1.75;
          var avx = (bdx / bdist) * fleeV;
          var avy = (bdy / bdist) * fleeV;
          k.vx += (avx - k.vx) * Math.min(1, dt * 5.5);
          k.vy += (avy - k.vy) * Math.min(1, dt * 5.5);
        } else if (c.dog && c.dog.state === 'roaming' && Math.hypot(k.x - c.dog.x, k.y - c.dog.y) < 118) {
          var ddx2 = k.x - c.dog.x, ddy2 = k.y - c.dog.y;
          var ddist2 = Math.hypot(ddx2, ddy2) || 1;
          k.mood = 'scared';
          var dfear = 1 - (ddist2 / 118);
          var drun = k.baseSpeed * (1.35 + dfear * 1.35);
          k.vx += ((ddx2 / ddist2) * drun - k.vx) * Math.min(1, dt * 9.5);
          k.vy += ((ddy2 / ddist2) * drun - k.vy) * Math.min(1, dt * 9.5);
        } else if (bdist < 112) {
          k.mood = 'scared';
          var fear = 1 - (bdist / 112);
          var runSpd = k.baseSpeed * (1.25 + fear * 1.35);
          var rvx = (bdx / bdist) * runSpd;
          var rvy = (bdy / bdist) * runSpd;
          k.vx += (rvx - k.vx) * Math.min(1, dt * 9.5);
          k.vy += (rvy - k.vy) * Math.min(1, dt * 9.5);
        } else {
          k.mood = 'normal';
          k.wanderTimer -= dt;
          if (k.wanderTimer <= 0) {
            k.wanderAngle += (Math.random() - 0.5) * 1.5;
            k.wanderTimer = 0.7 + Math.random() * 1.4;
          }
          var wvx = Math.cos(k.wanderAngle) * k.baseSpeed * 0.72;
          var wvy = Math.sin(k.wanderAngle) * k.baseSpeed * 0.72;
          k.vx += (wvx - k.vx) * Math.min(1, dt * 3.0);
          k.vy += (wvy - k.vy) * Math.min(1, dt * 3.0);
        }
      }

      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (Math.abs(k.vx) > 4) k.facing = k.vx >= 0 ? 1 : -1;
      k.walkPhase += Math.hypot(k.vx, k.vy) * dt * 0.22;

      if (Math.abs(k.x - CATFISH_BASKET.x) <= 50 && k.y >= CATFISH_BASKET.y - 24 && k.y <= CATFISH_BASKET.y + 24) {
        c.kittens.splice(i, 1);
        c.saved += 1;
        if (c.mode === 'survival') c.cats += 1;
        c.mamaHappyTimer = 0.65;
        catfishPlayChime([587, 880], 'triangle', 0.13);
        catfishSpawnParticles(CATFISH_BASKET.x, CATFISH_BASKET.y - 12, '#ff85c0', 9);
        catfishAddPopup(CATFISH_BASKET.x, CATFISH_BASKET.y - 28, '+1', '#64f58d');
        continue;
      }

      if (k.state !== 'entering') {
        var escapedEdge = '';
        if (k.x < -12) escapedEdge = 'left';
        else if (k.x > CATFISH_W + 12) escapedEdge = 'right';
        else if (k.y < 14) escapedEdge = 'top';
        else if (k.y > CATFISH_H + 12) escapedEdge = 'bottom';
        if (escapedEdge) {
          c.kittens.splice(i, 1);
          c.edgeFlashes.push({ edge: escapedEdge, life: 0.4, maxLife: 0.4 });
          catfishPlayChime([310, 210], 'sawtooth', 0.1);
          var px = Math.max(24, Math.min(CATFISH_W - 24, k.x));
          var py = Math.max(40, Math.min(CATFISH_H - 24, k.y));
          catfishAddPopup(px, py, '-1', '#ff5f6d');
          if (c.mode === 'survival') {
            c.cats -= 1;
            if (c.cats <= 0) {
              c.cats = 0;
              catfishTriggerGameOver();
              return;
            }
          } else {
            c.escaped += 1;
            var limit = CATFISH_MODES[c.mode].maxEscapes;
            if (c.escaped >= limit) {
              catfishTriggerGameOver();
              return;
            }
          }
        }
      }
    }

    for (var pi = c.particles.length - 1; pi >= 0; pi--) {
      var pt = c.particles[pi];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      pt.life -= dt;
      if (pt.life <= 0) c.particles.splice(pi, 1);
    }
    for (var ui = c.popups.length - 1; ui >= 0; ui--) {
      var pop = c.popups[ui];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) c.popups.splice(ui, 1);
    }
    for (var fi = c.edgeFlashes.length - 1; fi >= 0; fi--) {
      c.edgeFlashes[fi].life -= dt;
      if (c.edgeFlashes[fi].life <= 0) c.edgeFlashes.splice(fi, 1);
    }
  }
  function catfishDrawPixelFish(ctx, x, y, scale, bright, glow) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    if (glow) {
      ctx.shadowColor = '#4de1ff';
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = bright ? '#ff9f43' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-15, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = bright ? '#4de1ff' : '#475569';
    ctx.beginPath();
    ctx.ellipse(1, 0, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (bright) {
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(-3, -4, 3, 8);
      ctx.fillStyle = '#e0fbff';
      ctx.fillRect(1, -4, 4, 2);
    }
    ctx.fillStyle = bright ? '#090d1a' : '#1e293b';
    ctx.fillRect(5, -2.5, 2.5, 2.5);
    if (bright) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5.5, -2.5, 1, 1);
    }
    ctx.restore();
  }
  function catfishDrawBrush(ctx, x, y) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(-0.45);
    ctx.shadowColor = 'rgba(255, 133, 192, 0.7)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#d9984a';
    ctx.fillRect(-3, 7, 6, 15);
    ctx.fillStyle = '#f6c878';
    ctx.fillRect(-2, 8, 2, 13);
    ctx.fillStyle = '#ff5f6d';
    ctx.beginPath();
    ctx.ellipse(0, -1, 11, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd8ec';
    ctx.beginPath();
    ctx.ellipse(0, -1, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a1d36';
    for (var bx = -5; bx <= 5; bx += 3.3) {
      for (var by = -4; by <= 2; by += 3) {
        ctx.fillRect(bx - 0.7, by - 0.7, 1.5, 1.5);
      }
    }
    ctx.restore();
  }
  function catfishDrawBasket(ctx, now) {
    var c = catfishState;
    var bx = CATFISH_BASKET.x;
    var by = CATFISH_BASKET.y;
    var w = CATFISH_BASKET.w;
    var h = CATFISH_BASKET.h;
    var breath = Math.sin(now * 0.0032) * 1.2;

    ctx.save();
    ctx.shadowColor = c.mamaHappyTimer > 0 ? 'rgba(100, 245, 141, 0.85)' : 'rgba(255, 185, 95, 0.45)';
    ctx.shadowBlur = c.mamaHappyTimer > 0 ? 16 : 9;

    ctx.fillStyle = '#8b5723';
    ctx.beginPath();
    ctx.ellipse(bx, by - 10, w * 0.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath();
    ctx.ellipse(bx, by - 9, w * 0.44, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    var peekCount = c.mode === 'survival' ? Math.min(5, Math.max(0, c.cats)) : Math.min(5, 1 + c.saved);
    var peekOffsets = [-30, 30, -18, 19, 38];
    for (var pk = 0; pk < peekCount; pk++) {
      var br = CATFISH_BREEDS[pk % CATFISH_BREEDS.length];
      var kx = bx + peekOffsets[pk];
      var ky = by - 13 - (pk > 1 ? 2 : 0) + Math.sin(now * 0.005 + pk) * 0.9;
      ctx.shadowBlur = 0;
      ctx.fillStyle = br.body;
      ctx.beginPath();
      ctx.arc(kx, ky, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(kx - 5, ky - 3); ctx.lineTo(kx - 3, ky - 9); ctx.lineTo(kx - 1, ky - 4);
      ctx.moveTo(kx + 5, ky - 3); ctx.lineTo(kx + 3, ky - 9); ctx.lineTo(kx + 1, ky - 4);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(kx - 2.5, ky - 1, 1.5, 1.5);
      ctx.fillRect(kx + 1.2, ky - 1, 1.5, 1.5);
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by - 11 + breath * 0.5, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97222';
    ctx.fillRect(bx - 12, by - 18 + breath * 0.5, 3, 7);
    ctx.fillRect(bx - 5, by - 19 + breath * 0.5, 3, 8);
    var mx = bx + 6;
    var my = by - 18 + breath;
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx - 8, my - 5); ctx.lineTo(mx - 6, my - 15); ctx.lineTo(mx - 1, my - 8);
    ctx.moveTo(mx + 8, my - 5); ctx.lineTo(mx + 6, my - 15); ctx.lineTo(mx + 1, my - 8);
    ctx.fill();
    ctx.fillStyle = '#ff9eb5';
    ctx.fillRect(mx - 6, my - 11, 2.5, 3);
    ctx.fillRect(mx + 3.5, my - 11, 2.5, 3);
    ctx.strokeStyle = '#3b1d0a';
    ctx.lineWidth = 1.6;
    if (c.mamaHappyTimer > 0) {
      ctx.beginPath();
      ctx.arc(mx - 3.5, my - 1, 2.2, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx + 3.5, my - 1, 2.2, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(mx - 3.5, my - 1.5, 2.2, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx + 3.5, my - 1.5, 2.2, 0, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff5f6d';
    ctx.fillRect(mx - 1.2, my + 1, 2.4, 1.8);

    ctx.fillStyle = '#c88a42';
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.48, by - 8);
    ctx.lineTo(bx + w * 0.48, by - 8);
    ctx.lineTo(bx + w * 0.38, by + h * 0.45);
    ctx.lineTo(bx - w * 0.38, by + h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#996023';
    for (var wy = by - 3; wy < by + 15; wy += 6) {
      ctx.fillRect(bx - w * 0.4, wy, w * 0.8, 2);
    }
    for (var wx = bx - 36; wx <= bx + 36; wx += 14) {
      ctx.fillRect(wx, by - 7, 2, 24);
    }
    ctx.fillStyle = '#e7b168';
    ctx.fillRect(bx - w * 0.49, by - 10, w * 0.98, 4);

    var badgeCount = c.mode === 'survival' ? c.cats : c.saved;
    ctx.fillStyle = 'rgba(12, 16, 34, 0.85)';
    ctx.fillRect(bx - 18, by - 1, 36, 15);
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 18, by - 1, 36, 15);
    ctx.fillStyle = '#ffd93d';
    ctx.font = 'bold 11px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badgeCount), bx, by + 6.5);
    ctx.restore();
  }
  function catfishDrawKitten(ctx, k, now) {
    var b = k.breed;
    var bob = Math.sin(k.walkPhase) * 1.6;
    var legSwing = Math.sin(k.walkPhase) * 2.8;
    ctx.save();
    ctx.translate(Math.round(k.x), Math.round(k.y));
    ctx.scale(k.facing, 1);

    ctx.strokeStyle = b.stripe;
    ctx.lineWidth = k.mood === 'angry' ? 4.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var wag = Math.sin(now * 0.012 + k.walkPhase) * 3;
    ctx.moveTo(-8, 1);
    if (k.mood === 'angry') {
      ctx.quadraticCurveTo(-15, -10, -11, -15);
    } else {
      ctx.quadraticCurveTo(-15, -4 + wag, -13, -11 + wag * 0.5);
    }
    ctx.stroke();

    ctx.fillStyle = b.belly;
    ctx.fillRect(-6 + legSwing, 4, 3, 5);
    ctx.fillRect(3 - legSwing, 4, 3, 5);

    ctx.fillStyle = b.body;
    ctx.beginPath();
    ctx.ellipse(-1, (k.mood === 'angry' ? -1.5 : 0) + bob * 0.3, 9.5, k.mood === 'angry' ? 7 : 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.stripe;
    ctx.fillRect(-5, -5 + bob * 0.3, 2.2, 5);
    ctx.fillRect(-1, -5.5 + bob * 0.3, 2.2, 5.5);

    var hx = 7;
    var hy = -4 + bob * 0.4;
    ctx.fillStyle = b.body;
    ctx.beginPath();
    ctx.arc(hx, hy, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy - 3); ctx.lineTo(hx - 4, hy - 11); ctx.lineTo(hx, hy - 6);
    ctx.moveTo(hx + 5, hy - 3); ctx.lineTo(hx + 4, hy - 11); ctx.lineTo(hx + 1, hy - 6);
    ctx.fill();
    ctx.fillStyle = b.ear;
    ctx.fillRect(hx - 4, hy - 8.5, 2, 2.5);
    ctx.fillRect(hx + 2, hy - 8.5, 2, 2.5);

    if (k.mood === 'fish') {
      ctx.fillStyle = '#ff5f6d';
      ctx.fillRect(hx - 3, hy - 2, 2.4, 2.4);
      ctx.fillRect(hx + 1.4, hy - 2, 2.4, 2.4);
    } else if (k.mood === 'angry') {
      ctx.fillStyle = '#ff5f6d';
      ctx.fillRect(hx - 3, hy - 1, 2.2, 2.2);
      ctx.fillRect(hx + 1.5, hy - 1, 2.2, 2.2);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy - 3.5); ctx.lineTo(hx - 0.5, hy - 1.5);
      ctx.moveTo(hx + 4.5, hy - 3.5); ctx.lineTo(hx + 1, hy - 1.5);
      ctx.stroke();
    } else if (k.mood === 'scared') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx - 3.5, hy - 2.5, 3, 3);
      ctx.fillRect(hx + 1, hy - 2.5, 3, 3);
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(hx - 2.5, hy - 1.5, 1.4, 1.4);
      ctx.fillRect(hx + 2, hy - 1.5, 1.4, 1.4);
    } else {
      ctx.fillStyle = b.eye;
      ctx.fillRect(hx - 2.8, hy - 1.8, 2, 2);
      ctx.fillRect(hx + 1.5, hy - 1.8, 2, 2);
    }
    ctx.fillStyle = '#ff85c0';
    ctx.fillRect(hx - 0.5, hy + 1, 2, 1.4);
    ctx.restore();

    if (k.mood === 'angry') {
      ctx.fillStyle = '#ff5f6d';
      ctx.font = 'bold 10px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GRR!', Math.round(k.x), Math.round(k.y - 17));
    } else if (k.mood === 'fish' && Math.floor(now / 260 + k.walkPhase) % 2 === 0) {
      ctx.fillStyle = '#ff85c0';
      ctx.font = 'bold 9px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u2665', Math.round(k.x), Math.round(k.y - 16));
    }
  }
  function catfishDrawLeaderboard(ctx, modeId, x, y, w, h) {
    var c = catfishState;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 26, 0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(77, 225, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    var isL2Key = String(modeId || '').indexOf('l2_') === 0;
    var mInfo = CATFISH_MODES[catfishBaseMode(modeId)] || CATFISH_MODES.survival;
    ctx.fillStyle = '#ffd93d';
    ctx.font = 'bold 10px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('TOP SCORES \u00B7 ' + (isL2Key ? 'LVL2 ' : '') + mInfo.label, x + 8, y + 6);

    var list = (c.serverScores && c.serverScores[modeId] && c.serverScores[modeId].length)
      ? c.serverScores[modeId]
      : null;

    if (list && list.length) {
      for (var i = 0; i < Math.min(5, list.length); i++) {
        var row = list[i];
        var ry = y + 21 + i * 14;
        ctx.fillStyle = i === 0 ? '#ffd93d' : '#d8f3ff';
        ctx.font = 'bold 10px "Courier New", Courier, monospace';
        ctx.textAlign = 'left';
        ctx.fillText((i + 1) + '. ' + String(row.player_name || 'Player').slice(0, 18), x + 8, ry);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#64f58d';
        ctx.fillText(catfishFormatScore(modeId, row.score), x + w - 8, ry);
      }
    } else {
      var localBest = Number(c.localBests[modeId]) || 0;
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "Courier New", Courier, monospace';
      ctx.textAlign = 'left';
      if (localBest > 0) {
        ctx.fillText('Your local best: ' + catfishFormatScore(modeId, localBest), x + 8, y + 24);
      } else {
        ctx.fillText('No scores yet \u2014 be the first!', x + 8, y + 24);
      }
    }

    ctx.font = '9px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    if (c.authUser) {
      ctx.fillStyle = '#64f58d';
      ctx.fillText('Playing as ' + c.authUser.name.slice(0, 26), x + 8, y + h - 13);
    } else {
      ctx.fillStyle = '#f9a8d4';
      ctx.fillText('Sign in to save your name on the leaderboard', x + 8, y + h - 13);
    }
    ctx.restore();
  }

  // ---- Cat-o-Visor: second touchpad under the game field, synced cursor + connecting line ----
  var catfishVisor = { open: false, lineCanvas: null, lineAt: 0, foldTimer: 0 };
  function catfishVisorEls() {
    var m = tvState.modal;
    return {
      btn: m && m.querySelector('[data-rtv-visor-btn]'),
      pad: m && m.querySelector('[data-rtv-catfish-visor]'),
      game: m && m.querySelector('[data-rtv-catfish-canvas]'),
      screen: m && m.querySelector('[data-rtv-screen]'),
      hinges: m && m.querySelector('[data-rtv-visor-hinges]')
    };
  }
  var catfishVisorStoryIdx = 0;
  var catfishVisorAudio = null;
  function catfishStopVisorClip() {
    if (catfishVisorAudio) {
      try { catfishVisorAudio.pause(); catfishVisorAudio.currentTime = 0; } catch (_) {}
      catfishVisorAudio = null;
    }
  }
  var catfishVisorCloseAudio = null;
  function catfishPlayVisorCloseClip() {
    catfishStopVisorClip();
    try {
      if (catfishVisorCloseAudio) { catfishVisorCloseAudio.pause(); catfishVisorCloseAudio = null; }
      if (tvState.muted || tvState.volume <= 0) return;
      var sc = document.querySelector('script[src*="top-menu.js"]');
      var base = sc ? sc.src.replace(/top-menu\.js.*$/, '') : 'assets/';
      var a = new Audio(base + 'cat-o-visor-close.mp3?v=20261222z17');
      a.volume = Math.max(0, Math.min(1, tvState.volume)) * TV_SFX_LEVEL;
      catfishVisorCloseAudio = a;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (_) {}
  }
  function catfishStopAllVisorAudio() {
    catfishStopVisorClip();
    if (catfishVisorCloseAudio) { try { catfishVisorCloseAudio.pause(); } catch (_) {} catfishVisorCloseAudio = null; }
  }
  function catfishPlayVisorClip() {
    catfishStopVisorClip();
    try {
      if (tvState.muted || tvState.volume <= 0) return;
      var sc = document.querySelector('script[src*="top-menu.js"]');
      var base = sc ? sc.src.replace(/top-menu\.js.*$/, '') : 'assets/';
      var n = [1, 4, 3, 2][catfishVisorStoryIdx];
      catfishVisorStoryIdx = (catfishVisorStoryIdx + 1) % 4;
      var a = new Audio(base + 'cat-o-visor-open-' + (n === 1 ? '1-normal' : n) + '.mp3?v=20261222z27');
      a.volume = Math.max(0, Math.min(1, tvState.volume)) * TV_SFX_LEVEL;
      catfishVisorAudio = a;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (_) {}
  }
  function catfishSetVisor(open, opts) {
    catfishVisor.open = !!open;
    if (!catfishVisor.open) catfishStopVisorClip();
    var e = catfishVisorEls();
    if (e.btn) {
      e.btn.classList.toggle('is-open', catfishVisor.open);
      e.btn.textContent = catfishVisor.open ? 'Close the Cat-o-Visor' : 'Fingers too fat : open the Cat-o-Visor';
      e.btn.setAttribute('aria-pressed', catfishVisor.open ? 'true' : 'false');
    }
    if (e.screen) e.screen.classList.toggle('is-visor', catfishVisor.open);
    var vcb = tvState.modal && tvState.modal.querySelector('[data-rtv-visor-close]');
    if (vcb) vcb.hidden = !catfishVisor.open;
    if (catfishVisor.foldTimer) { clearTimeout(catfishVisor.foldTimer); catfishVisor.foldTimer = 0; }
    if (e.pad) {
      if (catfishVisor.open) {
        e.pad.hidden = false;
        if (e.hinges) e.hinges.hidden = false;
        e.pad.classList.remove('is-folding-up', 'is-unfolding');
        void e.pad.offsetWidth;
        e.pad.classList.add('is-unfolding');
        catfishVisor.lineAt = performance.now() + 2400;
        catfishSizeVisor();
        setTimeout(function () {
          try { e.pad.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
        }, 1300);
      } else if (!e.pad.hidden && opts && opts.animate) {
        e.pad.classList.remove('is-unfolding');
        e.pad.classList.add('is-folding-up');
        catfishVisor.foldTimer = setTimeout(function () {
          catfishVisor.foldTimer = 0;
          if (catfishVisor.open) return;
          e.pad.hidden = true;
          e.pad.classList.remove('is-folding-up');
          if (e.hinges) e.hinges.hidden = true;
        }, 620);
      } else {
        e.pad.hidden = true;
        e.pad.classList.remove('is-folding-up', 'is-unfolding');
        if (e.hinges) e.hinges.hidden = true;
      }
    }
    if (!catfishVisor.open) catfishClearVisorLine();
  }
  function catfishSizeVisor() {
    var e = catfishVisorEls();
    if (!e.pad || !e.screen) return;
    if (e.pad.style.width) e.pad.style.width = '';
    if (e.hinges && e.hinges.style.width) e.hinges.style.width = '';
    var sr = e.screen.getBoundingClientRect();
    var pw = e.pad.getBoundingClientRect().width || sr.width;
    if (!pw) return;
    var h = Math.round(Math.min(sr.height || pw * 0.75, pw * 0.75));
    if (e.pad.style.height !== h + 'px') e.pad.style.height = h + 'px';
  }
  function catfishClearVisorLine() {
    if (catfishVisor.lineCanvas) {
      var ctx = catfishVisor.lineCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, catfishVisor.lineCanvas.width, catfishVisor.lineCanvas.height);
      catfishVisor.lineCanvas.style.display = 'none';
    }
  }
  function catfishDrawVisorLine(now) {
    var e = catfishVisorEls();
    if (!e.game || !e.pad) return;
    var lc = catfishVisor.lineCanvas;
    if (!lc) {
      lc = document.createElement('canvas');
      lc.className = 'rtv-visor-line';
      lc.setAttribute('aria-hidden', 'true');
      document.body.appendChild(lc);
      catfishVisor.lineCanvas = lc;
    }
    lc.style.display = 'block';
    var vw = window.innerWidth, vh = window.innerHeight;
    if (lc.width !== vw) lc.width = vw;
    if (lc.height !== vh) lc.height = vh;
    var ctx = lc.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, vw, vh);
    var c = catfishState;
    if (c.phase !== 'playing' || now < catfishVisor.lineAt) return;
    var gr = e.game.getBoundingClientRect();
    var pr = e.pad.getBoundingClientRect();
    var nx = c.brushX / CATFISH_W, ny = c.brushY / CATFISH_H;
    var x1 = gr.left + nx * gr.width, y1 = gr.top + ny * gr.height;
    var x2 = pr.left + nx * pr.width, y2 = pr.top + ny * pr.height;
    var fish = c.fishTimer > 0;
    ctx.save();
    ctx.strokeStyle = fish ? 'rgba(255,217,61,.85)' : 'rgba(255,133,192,.85)';
    ctx.shadowColor = fish ? '#ffd93d' : '#ff6fa8';
    ctx.shadowBlur = 6;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.lineDashOffset = -(now / 40) % 9;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff85c0';
    ctx.beginPath(); ctx.arc(x1, y1, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x2, y2, 2.2, 0, Math.PI * 2); ctx.fill();
    if (c.level === 2 && c.boneActive) {
      var bnx = c.boneX / CATFISH_W, bny = c.boneY / CATFISH_H;
      var bx1 = gr.left + bnx * gr.width, by1 = gr.top + bny * gr.height;
      var bx2 = pr.left + bnx * pr.width, by2 = pr.top + bny * pr.height;
      ctx.strokeStyle = 'rgba(77,225,255,.88)';
      ctx.shadowColor = '#4de1ff';
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -(now / 36) % 8;
      ctx.beginPath(); ctx.moveTo(bx1, by1); ctx.lineTo(bx2, by2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#4de1ff';
      ctx.beginPath(); ctx.arc(bx1, by1, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx2, by2, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function catfishDrawCursor(ctx, now) {
    var c = catfishState;
    if (c.fishTimer > 0) {
      var warningPhase = c.fishTimer <= 1.35;
      var blinkOn = !warningPhase || (Math.floor(now / 110) % 2 === 0);
      if (warningPhase) {
        ctx.save();
        ctx.strokeStyle = blinkOn ? '#ff5f6d' : '#ffd93d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.brushX, c.brushY, 18 + Math.sin(now * 0.03) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (blinkOn) catfishDrawPixelFish(ctx, c.brushX, c.brushY, 1.35, true, true);
    } else {
      catfishDrawBrush(ctx, c.brushX, c.brushY);
    }
    if (c.level === 2 && c.boneActive) {
      catfishDrawBone(ctx, c.boneX, c.boneY, now);
    }
  }

  function catfishDrawGhostCat(ctx, x, y, facing, scale, tint, now, phase) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing * scale, scale);
    ctx.fillStyle = tint.replace('A', '0.22');
    ctx.strokeStyle = tint.replace('A', '0.75');
    ctx.shadowColor = tint.replace('A', '0.9');
    ctx.shadowBlur = 6;
    ctx.lineWidth = 1.2;
    var wag = Math.sin(now * 0.012 + phase) * 3;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.quadraticCurveTo(-15, -4 + wag, -13, -11 + wag * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-1, 0, 9.5, 6, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -4, 6.8, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -7); ctx.lineTo(3, -15); ctx.lineTo(7, -10);
    ctx.moveTo(12, -7); ctx.lineTo(11, -15); ctx.lineTo(8, -10);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function catfishDrawGhostMother(ctx, now) {
    var bx = CATFISH_BASKET.x, by = CATFISH_BASKET.y;
    var breath = Math.sin(now * 0.0032) * 1.2;
    var t = 'rgba(120,255,214,A)';
    ctx.save();
    ctx.fillStyle = t.replace('A', '0.18');
    ctx.strokeStyle = t.replace('A', '0.7');
    ctx.shadowColor = t.replace('A', '0.9');
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(bx - 2, by - 11 + breath * 0.5, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    var mx = bx + 6, my = by - 18 + breath;
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 8, my - 5); ctx.lineTo(mx - 6, my - 15); ctx.lineTo(mx - 1, my - 8);
    ctx.moveTo(mx + 8, my - 5); ctx.lineTo(mx + 6, my - 15); ctx.lineTo(mx + 1, my - 8);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx - 3.5, my - 1.5, 2.2, 0, Math.PI);
    ctx.moveTo(mx + 5.7, my - 1.5);
    ctx.arc(mx + 3.5, my - 1.5, 2.2, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  function catfishRenderVisor(now) {
    if (!catfishVisor.open) return;
    var e = catfishVisorEls();
    if (!e.pad) return;
    catfishSizeVisor();
    var ctx = e.pad.getContext('2d');
    if (!ctx) return;
    var W = CATFISH_W, H = CATFISH_H, c = catfishState;
    ctx.fillStyle = '#060b18';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(77,225,255,.10)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 24) { ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, H); ctx.stroke(); }
    for (var gy = 0; gy <= H; gy += 24) { ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    for (var sy = 0; sy < H; sy += 3) ctx.fillRect(0, sy, W, 1);
    // Ghost basket
    ctx.save();
    ctx.strokeStyle = 'rgba(255,179,92,.45)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(CATFISH_BASKET.x, CATFISH_BASKET.y - 6, CATFISH_BASKET.w * 0.5, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    catfishDrawGhostMother(ctx, now);
    if (c.level === 2 && c.dog) catfishDrawGhostDog(ctx, c.dog, now);
    for (var gk = 0; gk < c.kittens.length; gk++) {
      var kk = c.kittens[gk];
      var tint = kk.mood === 'angry' ? 'rgba(255,95,109,A)' : kk.mood === 'fish' ? 'rgba(255,217,61,A)' : kk.mood === 'scared' ? 'rgba(255,170,220,A)' : 'rgba(150,235,255,A)';
      catfishDrawGhostCat(ctx, kk.x, kk.y, kk.facing, 1, tint, now, kk.walkPhase);
    }
    // Ghost fish slots (tappable)
    for (var si = 0; si < CATFISH_FISH_SLOTS.length; si++) {
      var sl = CATFISH_FISH_SLOTS[si];
      var avail = si < c.fishCharges;
      ctx.strokeStyle = avail ? 'rgba(77,225,255,.7)' : 'rgba(100,116,139,.3)';
      ctx.strokeRect(sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, sl.h);
      catfishDrawPixelFish(ctx, sl.x, sl.y, 0.85, avail, false);
    }
    ctx.fillStyle = 'rgba(191,239,255,.55)';
    ctx.font = 'bold 11px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('CAT-O-VISOR \u00B7 STEER HERE, WATCH ABOVE', W / 2, 8);
    if (c.phase !== 'playing') {
      ctx.fillStyle = 'rgba(255,217,61,.7)';
      ctx.fillText('Tap a mode here or above to start', W / 2, H / 2 - 6);
    } else {
      catfishDrawCursor(ctx, now);
    }
    catfishDrawVisorLine(now);
  }

  function catfishRender(canvas, now) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var c = catfishState;
    var W = CATFISH_W;
    var H = CATFISH_H;

    var grad = ctx.createRadialGradient(W * 0.5, H * 0.44, 18, W * 0.5, H * 0.5, W * 0.65);
    grad.addColorStop(0, '#131d3b');
    grad.addColorStop(0.65, '#080e20');
    grad.addColorStop(1, '#03060d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (var sy = 0; sy < H; sy += 3) {
      ctx.fillRect(0, sy, W, 1);
    }

    ctx.strokeStyle = 'rgba(77, 225, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 26, W - 4, H - 28);

    for (var fi = 0; fi < c.edgeFlashes.length; fi++) {
      var ef = c.edgeFlashes[fi];
      ctx.save();
      ctx.globalAlpha = (ef.life / ef.maxLife) * 0.7;
      ctx.fillStyle = '#ff5f6d';
      if (ef.edge === 'left') ctx.fillRect(0, 26, 8, H - 26);
      else if (ef.edge === 'right') ctx.fillRect(W - 8, 26, 8, H - 26);
      else if (ef.edge === 'top') ctx.fillRect(0, 26, W, 8);
      else ctx.fillRect(0, H - 8, W, 8);
      ctx.restore();
    }

    catfishDrawBasket(ctx, now);

    ctx.save();
    ctx.fillStyle = 'rgba(77, 225, 255, 0.78)';
    ctx.font = 'bold 8.5px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(c.fishTimer > 0 ? ('FISH ' + c.fishTimer.toFixed(1) + 's!') : 'CLICK FISH (SPACE)', 14, 304);
    for (var si = 0; si < CATFISH_FISH_SLOTS.length; si++) {
      var sl = CATFISH_FISH_SLOTS[si];
      var avail = si < c.fishCharges;
      ctx.fillStyle = avail ? 'rgba(18, 34, 62, 0.85)' : 'rgba(10, 15, 28, 0.55)';
      ctx.fillRect(sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, sl.h);
      ctx.strokeStyle = avail ? (c.fishTimer > 0 ? '#ffd93d' : '#4de1ff') : 'rgba(100,116,139,0.35)';
      ctx.lineWidth = avail ? 1.5 : 1;
      ctx.strokeRect(sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, sl.h);
      catfishDrawPixelFish(ctx, sl.x, sl.y, 0.85, avail, avail && c.fishTimer <= 0);
    }
    ctx.restore();

    for (var ki = 0; ki < c.kittens.length; ki++) {
      catfishDrawKitten(ctx, c.kittens[ki], now);
    }
    if (c.level === 2 && c.dog) {
      catfishDrawDog(ctx, c.dog, now);
    }

    for (var pi = 0; pi < c.particles.length; pi++) {
      var pt = c.particles[pi];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      ctx.restore();
    }

    for (var ui = 0; ui < c.popups.length; ui++) {
      var pop = c.popups[ui];
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = 'bold 13px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 22, 0.9)';
    ctx.fillRect(0, 0, W, 25);
    ctx.fillStyle = '#ff85c0';
    ctx.fillRect(0, 24, W, 1.5);
    ctx.font = 'bold 11px "Courier New", Courier, monospace';
    ctx.textBaseline = 'middle';
    if (c.phase === 'playing') {
      ctx.textAlign = 'left';
      if (c.mode === 'survival') {
        ctx.fillStyle = '#ffd93d';
        ctx.fillText('CATS:' + c.cats, 10, 12.5);
        ctx.fillStyle = '#64f58d';
        ctx.fillText('TIME:' + c.elapsed.toFixed(1) + 's', 88, 12.5);
      } else {
        var lim = CATFISH_MODES[c.mode].maxEscapes;
        ctx.fillStyle = '#64f58d';
        ctx.fillText('SAVED:' + c.saved, 10, 12.5);
        ctx.fillStyle = c.escaped >= lim - 1 ? '#ff5f6d' : '#ff9f43';
        ctx.fillText('LOST:' + c.escaped + '/' + lim, 96, 12.5);
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = '#4de1ff';
      var sk = catfishScoreKey(c.mode, c.level);
      var bestVal = Number(c.localBests[sk]) || 0;
      ctx.fillText((c.level === 2 ? 'L2 ' : '') + 'BEST:' + catfishFormatScore(sk, bestVal), W - 10, 12.5);
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd93d';
      ctx.fillText('SHANTI ORIGINALS', 10, 12.5);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff85c0';
      ctx.fillText('CATFISH CRT', W - 10, 12.5);
    }
    ctx.restore();

    if (c.phase === 'playing') catfishDrawCursor(ctx, now);

    c.menuButtons = [];
    if (c.phase === 'menu') {
      ctx.save();
      ctx.fillStyle = 'rgba(5, 8, 20, 0.84)';
      ctx.fillRect(14, 30, W - 28, H - 40);
      ctx.strokeStyle = c.level === 2 ? '#ff9f43' : '#ff85c0';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 30, W - 28, H - 40);

      // Title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = c.level === 2 ? '#ff9f43' : '#ff6fa8';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffd93d';
      ctx.font = 'bold 20px "Courier New", Courier, monospace';
      ctx.fillText(c.level === 2 ? 'LVL 2: CATS & DOGS ✌️🤞' : 'CATFISH', W / 2, 36);
      ctx.shadowBlur = 0;

      // Level 1 / Level 2 toggle tabs
      var l1Tab = { id: 'set_lvl1', x: 34, y: 60, w: 198, h: 24, active: c.level === 1, color: '#ff85c0', label: 'LVL 1: CATFISH' };
      var l2Tab = { id: 'set_lvl2', x: 248, y: 60, w: 198, h: 24, active: c.level === 2, color: '#ff9f43', label: 'LVL 2: CATS & DOGS ✌️' };
      c.menuButtons.push(l1Tab, l2Tab);
      [l1Tab, l2Tab].forEach(function (tb) {
        ctx.fillStyle = tb.active ? 'rgba(60, 26, 56, 0.96)' : 'rgba(14, 20, 38, 0.85)';
        ctx.fillRect(tb.x, tb.y, tb.w, tb.h);
        ctx.strokeStyle = tb.active ? tb.color : 'rgba(148,163,184,0.35)';
        ctx.lineWidth = tb.active ? 2 : 1;
        ctx.strokeRect(tb.x, tb.y, tb.w, tb.h);
        ctx.fillStyle = tb.active ? '#ffffff' : '#94a3b8';
        ctx.font = 'bold 10.5px "Courier New", Courier, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(tb.label, tb.x + tb.w / 2, tb.y + tb.h / 2);
      });

      ctx.textBaseline = 'top';
      ctx.fillStyle = '#bfefff';
      ctx.font = '9.5px "Courier New", Courier, monospace';
      if (c.level === 2) {
        ctx.fillText('2nd finger = Dog Bone (Desktop: Right-click or B)! Lure dog to edge 3s!', W / 2, 89);
      } else {
        ctx.fillText('Herd kittens into Mama Cat\'s basket! Click a bottom fish for 5s Fish Power!', W / 2, 89);
      }

      // Mode 1: Survival
      var survBtn = { id: 'survival', x: 34, y: 105, w: W - 68, h: 28, color: '#64f58d', label: 'MODE 1: SURVIVAL  (Start 1 cat · Score = Time)' };
      c.menuButtons.push(survBtn);
      ctx.fillStyle = 'rgba(20, 62, 42, 0.9)';
      ctx.fillRect(survBtn.x, survBtn.y, survBtn.w, survBtn.h);
      ctx.strokeStyle = survBtn.color;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(survBtn.x, survBtn.y, survBtn.w, survBtn.h);
      ctx.fillStyle = '#e6ffef';
      ctx.font = 'bold 11px "Courier New", Courier, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(survBtn.label, W / 2, survBtn.y + survBtn.h / 2);

      // Mode 2: Gather
      ctx.fillStyle = '#ffd93d';
      ctx.font = 'bold 10px "Courier New", Courier, monospace';
      ctx.textBaseline = 'top';
      ctx.fillText('MODE 2: GATHER CATS BEFORE TOO MANY ESCAPE', W / 2, 138);

      var gBtns = [
        { id: 'gather_easy', x: 34, y: 152, w: 128, h: 27, bg: 'rgba(18,52,78,0.9)', color: '#4de1ff', label: 'EASY (10)' },
        { id: 'gather_medium', x: 176, y: 152, w: 128, h: 27, bg: 'rgba(72,46,16,0.9)', color: '#ff9f43', label: 'MEDIUM (5)' },
        { id: 'gather_hard', x: 318, y: 152, w: 128, h: 27, bg: 'rgba(78,18,38,0.9)', color: '#ff5f6d', label: 'HARD (1)' }
      ];
      for (var gi = 0; gi < gBtns.length; gi++) {
        var gb = gBtns[gi];
        c.menuButtons.push(gb);
        ctx.fillStyle = gb.bg;
        ctx.fillRect(gb.x, gb.y, gb.w, gb.h);
        ctx.strokeStyle = gb.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gb.x, gb.y, gb.w, gb.h);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10.5px "Courier New", Courier, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(gb.label, gb.x + gb.w / 2, gb.y + gb.h / 2);
      }

      // Opening Cat-o-Visor Robot Suggestion Banner (when closed)
      var lbY = 186;
      var lbH = 128;
      if (!catfishVisor.open) {
        var vBtn = { id: 'open_visor', x: 34, y: 185, w: W - 68, h: 26 };
        c.menuButtons.push(vBtn);
        var pulse = 0.65 + 0.35 * Math.sin(now * 0.008);
        ctx.fillStyle = 'rgba(18, 34, 64, 0.94)';
        ctx.fillRect(vBtn.x, vBtn.y, vBtn.w, vBtn.h);
        ctx.strokeStyle = 'rgba(77, 225, 255, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(vBtn.x, vBtn.y, vBtn.w, vBtn.h);
        ctx.fillStyle = '#bff6ff';
        ctx.font = 'bold 10px "Courier New", Courier, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('🤖 "Life is better with a Cat-o-Visor"', vBtn.x + 8, vBtn.y + 13);
        ctx.fillStyle = '#ffd93d';
        ctx.textAlign = 'right';
        ctx.fillText('[OPEN ▼]', vBtn.x + vBtn.w - 8, vBtn.y + 13);
        lbY = 216;
        lbH = 100;
      }

      catfishDrawLeaderboard(ctx, catfishScoreKey(c.previewMode, c.level), 34, lbY, W - 68, lbH);
      ctx.restore();
    } else if (c.phase === 'gameover') {
      ctx.save();
      ctx.fillStyle = 'rgba(5, 8, 20, 0.86)';
      ctx.fillRect(24, 32, W - 48, H - 44);
      ctx.strokeStyle = '#ff5f6d';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 32, W - 48, H - 44);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ff5f6d';
      ctx.font = 'bold 21px "Courier New", Courier, monospace';
      ctx.fillText('GAME OVER', W / 2, 40);

      ctx.fillStyle = '#ffd93d';
      ctx.font = 'bold 13px "Courier New", Courier, monospace';
      var mObj = CATFISH_MODES[c.mode] || CATFISH_MODES.survival;
      var sKey = catfishScoreKey(c.mode, c.level);
      ctx.fillText((c.level === 2 ? 'LVL 2 ' : '') + mObj.label + '  ·  SCORE: ' + catfishFormatScore(sKey, c.lastScore), W / 2, 66);

      if (c.isNewBest) {
        ctx.fillStyle = '#64f58d';
        ctx.font = 'bold 10.5px "Courier New", Courier, monospace';
        ctx.fillText('★ NEW PERSONAL BEST! ★', W / 2, 85);
      }

      catfishDrawLeaderboard(ctx, sKey, 42, 102, W - 84, 110);

      var btnY = c.level === 1 ? 220 : 234;
      var againBtn = { id: 'retry', x: 74, y: btnY, w: 154, h: 30, bg: 'rgba(20,62,42,0.92)', color: '#64f58d', label: 'PLAY AGAIN' };
      var modesBtn = { id: 'menu', x: 252, y: btnY, w: 154, h: 30, bg: 'rgba(42,24,62,0.92)', color: '#c77dff', label: 'ALL MODES' };
      c.menuButtons.push(againBtn, modesBtn);
      [againBtn, modesBtn].forEach(function (b) {
        ctx.fillStyle = b.bg;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11.5px "Courier New", Courier, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
      });

      if (c.level === 1) {
        var l2GoBtn = { id: 'play_lvl2', x: 74, y: 258, w: 332, h: 32, bg: 'rgba(84, 42, 14, 0.95)', color: '#ff9f43', label: '▶ PLAY LEVEL 2: CATS & DOGS ✌️🤞' };
        c.menuButtons.push(l2GoBtn);
        ctx.fillStyle = l2GoBtn.bg;
        ctx.fillRect(l2GoBtn.x, l2GoBtn.y, l2GoBtn.w, l2GoBtn.h);
        ctx.strokeStyle = l2GoBtn.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(l2GoBtn.x, l2GoBtn.y, l2GoBtn.w, l2GoBtn.h);
        ctx.fillStyle = '#fff7d6';
        ctx.font = 'bold 11.5px "Courier New", Courier, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(l2GoBtn.label, l2GoBtn.x + l2GoBtn.w / 2, l2GoBtn.y + l2GoBtn.h / 2);
      }
      ctx.restore();
    }
  }
  function catfishCanvasCoords(canvas, clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: CATFISH_W / 2, y: CATFISH_H / 2 };
    return {
      x: Math.max(0, Math.min(CATFISH_W, ((clientX - rect.left) / rect.width) * CATFISH_W)),
      y: Math.max(0, Math.min(CATFISH_H, ((clientY - rect.top) / rect.height) * CATFISH_H))
    };
  }
  function catfishHandleClick(canvas, clientX, clientY) {
    var c = catfishState;
    var pt = catfishCanvasCoords(canvas, clientX, clientY);
    if (c.phase === 'menu' || c.phase === 'gameover') {
      for (var i = 0; i < c.menuButtons.length; i++) {
        var b = c.menuButtons[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          if (b.id === 'retry') catfishStartGame(c.mode, c.level);
          else if (b.id === 'menu') catfishShowMenu();
          else if (b.id === 'set_lvl1') { c.level = 1; c.previewMode = catfishBaseMode(c.previewMode); }
          else if (b.id === 'set_lvl2') { c.level = 2; c.previewMode = catfishScoreKey(c.previewMode, 2); }
          else if (b.id === 'play_lvl2') catfishStartGame(c.mode, 2);
          else if (b.id === 'open_visor') { catfishPlayVisorClip(); catfishSetVisor(true, { animate: true }); }
          else catfishStartGame(b.id, c.level);
          return;
        }
      }
      return;
    }
    if (pt.x <= 145 && pt.y >= 302) {
      if (catfishActivateFish()) return;
    }
    c.brushX = pt.x;
    c.brushY = pt.y;
    c.brushMoved = true;
  }
  function catfishHandleMove(canvas, clientX, clientY) {
    var c = catfishState;
    var pt = catfishCanvasCoords(canvas, clientX, clientY);
    if (c.phase === 'menu') {
      for (var i = 0; i < c.menuButtons.length; i++) {
        var b = c.menuButtons[i];
        if (CATFISH_MODES[b.id] && pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          c.previewMode = b.id;
          break;
        }
      }
      return;
    }
    c.brushX = pt.x;
    c.brushY = pt.y;
    c.brushMoved = true;
  }
  function startCatfishLoop() {
    if (catfishState.raf) cancelAnimationFrame(catfishState.raf);
    catfishState.lastTs = performance.now();
    var tick = function (now) {
      if (!tvState.isOpen || !tvState.catfishActive) {
        catfishState.raf = 0;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - catfishState.lastTs) / 1000));
      catfishState.lastTs = now;
      catfishStep(dt);
      var m = tvState.modal;
      var canvas = m && m.querySelector('[data-rtv-catfish-canvas]');
      if (canvas) catfishRender(canvas, now);
      catfishRenderVisor(now);
      catfishState.raf = requestAnimationFrame(tick);
    };
    catfishState.raf = requestAnimationFrame(tick);
  }
  function enterCatfishMode() {
    var m = tvState.modal;
    if (!m || !tvState.isOpen) return;
    ensurePongCss();
    if (tvState.catVideoActive || tvState.catSurgeTimer) exitCatRoutineMode({ restoreChannel: false });
    if (tvState.pongActive) exitPongMode({ restoreChannel: false });
    if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: false });
    if (tvState.catfishActive) exitCatfishMode({ restoreChannel: false });
    if (tvState.autoTimer) {
      clearInterval(tvState.autoTimer);
      tvState.autoTimer = null;
    }
    stopTvAnimalSound();
    tvState.catfishActive = true;
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-catfish-layer]');
    var btn = m.querySelector('[data-rtv-catfish-btn]');
    if (screen) screen.classList.add('is-catfish');
    if (layer) layer.hidden = false;
    if (btn) {
      btn.classList.add('is-catfish-active');
      btn.setAttribute('aria-pressed', 'true');
    }
    syncTvAudioUi();
    if (typeof syncAutoWobble === 'function') syncAutoWobble();
    catfishFetchAuthAndScores();
    catfishShowMenu();
    catfishSetVisor(false);
    startCatfishLoop();
  }
  function exitCatfishMode(opts) {
    opts = opts || {};
    catfishSetVisor(false);
    catfishStopAllVisorAudio();
    if (catfishState.raf) {
      cancelAnimationFrame(catfishState.raf);
      catfishState.raf = 0;
    }
    catfishClearAudioTimers();
    catfishState.fishTimer = 0;
    var wasActive = tvState.catfishActive;
    tvState.catfishActive = false;
    var m = tvState.modal;
    if (m) {
      var screen = m.querySelector('[data-rtv-screen]');
      var layer = m.querySelector('[data-rtv-catfish-layer]');
      var btn = m.querySelector('[data-rtv-catfish-btn]');
      if (screen) screen.classList.remove('is-catfish');
      if (layer) layer.hidden = true;
      if (btn) {
        btn.classList.remove('is-catfish-active');
        btn.setAttribute('aria-pressed', 'false');
      }
    }
    if (wasActive && tvState.isOpen) {
      syncTvAudioUi();
      if (typeof syncAutoWobble === 'function') syncAutoWobble();
      if (opts.restoreChannel) {
        drawStaticSnow(150);
        if (tvState.audio) tvState.audio.staticSfx();
        renderTvChannel();
        resetTvAutoAdvance();
      }
    }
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

  // Sitting cat watching the retro TV (replaces the Globe NEWS button left of the brand; News stays inside ≡ MENU)
  function mountTopCatBtn() {
    if (!nav) return;
    var leftGroup = nav.querySelector('.top-bar-left');
    if (!leftGroup || leftGroup.querySelector('[data-top-cat-btn]')) return;
    var a = document.createElement('a');
    a.className = 'shanti-cat';
    a.setAttribute('data-top-cat-btn', '1');
    a.setAttribute('href', resolveMenuHref('cat-routine/'));
    a.setAttribute('aria-label', 'The Cat Routine');
    a.setAttribute('title', 'The Cat Routine');
    a.innerHTML = [
      '<svg class="ico-cat" viewBox="0 0 42 50" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">',
      '<path class="cat-tail" d="M30.2 41.2 C37.4 42.6 40.2 36.6 37.6 31.4 C36.2 28.6 32.8 28.2 32.2 30.8" stroke="#4a3525" stroke-width="2.7" stroke-linecap="round"/>',
      '<path d="',
      'M11.2 15.2',
      'C10.6 11.4 13.4 8.2 17.6 8.0',
      'C21.8 7.8 25.2 10.6 25.6 14.6',
      'C25.8 17.0 25.0 19.2 23.6 20.8',
      'C24.2 22.6 25.6 24.2 27.2 26.2',
      'C30.2 30.0 31.6 34.6 31.4 39.2',
      'C31.2 43.0 29.0 45.4 25.2 45.6',
      'L15.6 45.6',
      'C12.4 45.4 10.8 43.4 11.0 40.2',
      'C11.2 36.2 12.2 32.4 13.8 29.2',
      'C14.6 27.6 15.0 26.2 14.8 24.6',
      'C12.6 23.2 11.4 20.8 11.2 18.2',
      'Z" fill="#4a3525"/>',
      '<path class="cat-ear ear-back" d="M12.4 11.6 L10.6 3.8 L16.8 8.4 Z" fill="#4a3525" stroke="#4a3525" stroke-width=".6" stroke-linejoin="round"/>',
      '<path class="cat-ear ear-front" d="M20.2 8.2 L25.8 3.2 L25.6 10.6 Z" fill="#4a3525" stroke="#4a3525" stroke-width=".6" stroke-linejoin="round"/>',
      '<path d="M12.8 10.4 L11.8 6.2 L15.4 8.8 Z" fill="#e4c3a6"/>',
      '<path d="M21.4 8.4 L24.4 5.6 L24.3 9.8 Z" fill="#e4c3a6"/>',
      '<path d="M11.4 17.4 C9.2 17.6 7.6 18.8 8.0 20.2 C8.4 21.6 10.6 22.0 12.4 21.0 C13.4 20.4 13.6 19.0 13.0 18.0 Z" fill="#4a3525"/>',
      '<ellipse cx="14.0" cy="15.2" rx="1.7" ry="2.05" fill="#fbf6ee"/>',
      '<ellipse cx="13.45" cy="15.3" rx=".72" ry="1.2" fill="#3a291d"/>',
      '<path d="M8.15 19.15 L9.55 18.55 L9.6 19.75 Z" fill="#e8c4a8"/>',
      '<path d="M9.3 20.3 Q10.4 21.1 11.6 20.4" stroke="#fbf6ee" stroke-width=".55" stroke-linecap="round" fill="none" opacity=".8"/>',
      '<path d="M8.6 19.6 L3.2 18.2 M8.5 20.6 L3.0 21.4 M9.6 21.2 L5.2 23.4" stroke="#4a3525" stroke-width=".75" stroke-linecap="round"/>',
      '<path d="M16.6 34.6 C16.2 38.2 16.3 42.0 16.8 45.2" stroke="#fbf6ee" stroke-width=".85" stroke-linecap="round" opacity=".85"/>',
      '<path d="M20.6 35.4 C20.5 38.8 20.6 42.2 21.0 45.2" stroke="#fbf6ee" stroke-width=".8" stroke-linecap="round" opacity=".7"/>',
      '<path d="M24.6 32.4 C28.2 33.6 29.6 37.4 28.6 41.6" stroke="#fbf6ee" stroke-width=".8" stroke-linecap="round" opacity=".45" fill="none"/>',
      '</svg>'
    ].join('');
    leftGroup.appendChild(a);
  }

  function simplifyTopMenuBtn() {
    if (!nav) return;
    var button = nav.querySelector('.top-bar-left .nav-btn-menu');
    if (!button) return;
    button.setAttribute('aria-label', 'Menu');
    button.setAttribute('title', 'Menu');
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5.5h18M3 12h18M3 18.5h18"/></svg>';
  }

  // Original Globe-with-NEWS-banner SVG button, to the right of the sitting cat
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
      '  <defs>',
      '    <mask id="shanti-news-globe-mask">',
      '      <rect width="40" height="36" fill="white"/>',
      '      <ellipse cx="20" cy="18" rx="7.2" ry="15.2" stroke="black" stroke-width="1.45" fill="none"/>',
      '      <line x1="20" y1="2.8" x2="20" y2="33.2" stroke="black" stroke-width="1.2"/>',
      '      <path d="M7.6 10.6C11.4 12.4 15.6 13.2 20 13.2C24.4 13.2 28.6 12.4 32.4 10.6" stroke="black" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
      '      <path d="M7.6 25.4C11.4 23.6 15.6 22.8 20 22.8C24.4 22.8 28.6 23.6 32.4 25.4" stroke="black" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
      '      <rect x="0.8" y="11.6" width="38.4" height="12.8" rx="3" fill="black"/>',
      '    </mask>',
      '  </defs>',
      '  <circle cx="20" cy="18" r="15.2" fill="currentColor" mask="url(#shanti-news-globe-mask)"/>',
      '  <rect x="1.2" y="12.2" width="37.6" height="11.6" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      '  <text x="20" y="20.7" text-anchor="middle" fill="currentColor" font-family="Helvetica, Arial, sans-serif" font-size="8.6" font-weight="800" letter-spacing="0.6">NEWS</text>',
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
    var musicGate = ctx.createGain(); musicGate.connect(master);
    var sfxBus = ctx.createGain(); sfxBus.gain.value = TV_SFX_LEVEL; sfxBus.connect(ctx.destination);
    master.gain.value = tvState.muted ? 0 : tvState.volume * 0.45;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 145;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2350;
    lp.Q.value = 1.1;

    hp.connect(lp);
    lp.connect(musicGate);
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
    crackleGain.gain.value = 0.13;
    crackleSrc.connect(crackleGain);
    crackleGain.connect(musicGate);
    crackleSrc.start();

    // Audible vintage CRT electricity hum (50Hz mains + 100Hz/150Hz warm buzz)
    var humGain = ctx.createGain();
    humGain.gain.value = 0.065 * TV_SFX_LEVEL;
    var humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 260;
    humLp.connect(humGain);
    humGain.connect(master);
    [50, 100, 150].forEach(function (hz, idx) {
      var hOsc = ctx.createOscillator();
      var hG = ctx.createGain();
      hOsc.type = idx === 0 ? 'sine' : 'sawtooth';
      hOsc.frequency.value = hz;
      hG.gain.value = idx === 0 ? 0.55 : (idx === 1 ? 0.25 : 0.12);
      hOsc.connect(hG);
      hG.connect(humLp);
      hOsc.start();
    });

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
      g.connect(sfxBus);
      src.start(now);
    }

    var api = {
      ctx: ctx, musicGate: musicGate, sfxBus: sfxBus, humGain: humGain,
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
        if (tvState.muted || tvState.volume <= 0 || ctx.state !== 'running') return;
        var now = ctx.currentTime;
        var vol = tvState.volume;

        // 1. Punchy mechanical rotary channel-knob CLUNK
        var clunkOsc = ctx.createOscillator();
        var clunkGain = ctx.createGain();
        clunkOsc.type = 'triangle';
        clunkOsc.frequency.setValueAtTime(195, now);
        clunkOsc.frequency.exponentialRampToValueAtTime(52, now + 0.075);
        clunkGain.gain.setValueAtTime(0.001, now);
        clunkGain.gain.linearRampToValueAtTime(0.46 * vol, now + 0.008);
        clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        clunkOsc.connect(clunkGain);
        clunkGain.connect(sfxBus);
        clunkOsc.start(now);
        clunkOsc.stop(now + 0.095);

        // Crisp bakelite snap
        var snapLen = Math.floor(ctx.sampleRate * 0.03);
        var snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
        var sd = snapBuf.getChannelData(0);
        for (var si = 0; si < snapLen; si++) {
          sd[si] = (Math.random() * 2 - 1) * Math.pow(1 - si / snapLen, 2.2);
        }
        var snapSrc = ctx.createBufferSource();
        snapSrc.buffer = snapBuf;
        var snapBp = ctx.createBiquadFilter();
        snapBp.type = 'bandpass';
        snapBp.frequency.value = 1850;
        snapBp.Q.value = 1.4;
        var snapG = ctx.createGain();
        snapG.gain.value = 0.38 * vol;
        snapSrc.connect(snapBp);
        snapBp.connect(snapG);
        snapG.connect(sfxBus);
        snapSrc.start(now);

        // 2. Louder CRT static burst
        var dur = 0.28;
        var len = Math.floor(ctx.sampleRate * dur);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          var t = i / len;
          var env = t < 0.12 ? (t / 0.12) : Math.pow(1 - (t - 0.12) / 0.88, 1.35);
          d[i] = (Math.random() * 2 - 1) * env;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400, now + 0.02);
        bp.frequency.exponentialRampToValueAtTime(950, now + dur);
        bp.Q.value = 0.65;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.34 * vol, now + 0.015);
        src.connect(bp);
        bp.connect(g);
        g.connect(sfxBus);
        src.start(now + 0.015);
      },
      sparkSfx: function () {
        if (tvState.muted || tvState.volume <= 0 || ctx.state !== 'running') return;
        var now = ctx.currentTime;
        var vol = tvState.volume;

        // Louder high-voltage electric arc ZAP + crackling hiss
        var dur = 0.26;
        var len = Math.floor(ctx.sampleRate * dur);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          var t = i / len;
          var burst = (t < 0.28 || (t > 0.42 && t < 0.72)) ? 1 : 0.35;
          var spike = Math.random() < 0.18 ? 1.8 : 0.7;
          d[i] = (Math.random() * 2 - 1) * burst * spike * (1 - t * 0.65);
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var hpS = ctx.createBiquadFilter();
        hpS.type = 'highpass';
        hpS.frequency.value = 1300;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.32 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(hpS);
        hpS.connect(g);
        g.connect(sfxBus);
        src.start(now);

        // Electric 120Hz arc buzz
        var buzz = ctx.createOscillator();
        var buzzG = ctx.createGain();
        buzz.type = 'sawtooth';
        buzz.frequency.setValueAtTime(125, now);
        buzz.frequency.linearRampToValueAtTime(98, now + 0.22);
        buzzG.gain.setValueAtTime(0.18 * vol, now);
        buzzG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        buzz.connect(buzzG);
        buzzG.connect(sfxBus);
        buzz.start(now);
        buzz.stop(now + 0.24);
      },
      dialRotateSfx: function () {
        if (tvState.muted || tvState.volume <= 0 || ctx.state !== 'running') return;
        var now = ctx.currentTime;
        var vol = tvState.volume;
        // Mechanical vintage brass ratchet clicks + final lock detent
        var offsets = [0, 0.055, 0.115, 0.185, 0.265, 0.36, 0.47];
        for (var k = 0; k < offsets.length; k++) {
          var t = now + offsets[k];
          var isFinal = k === offsets.length - 1;
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = isFinal ? 'triangle' : 'square';
          osc.frequency.setValueAtTime(isFinal ? 290 : (620 + k * 45), t);
          osc.frequency.exponentialRampToValueAtTime(isFinal ? 95 : 220, t + (isFinal ? 0.065 : 0.025));
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime((isFinal ? 0.30 : 0.16) * vol, t + 0.003);
          g.gain.exponentialRampToValueAtTime(0.001, t + (isFinal ? 0.07 : 0.028));
          osc.connect(g);
          g.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 0.08);
        }
      },
      catSurgeSfx: function () {
        if (tvState.muted || tvState.volume <= 0 || ctx.state !== 'running') return;
        var now = ctx.currentTime;
        var vol = tvState.volume;
        var dur = 0.98;
        var len = Math.floor(ctx.sampleRate * dur);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          var t = i / len;
          var pulse = (Math.sin(t * Math.PI * 16) > -0.2) ? 1.0 : 0.3;
          var crackle = Math.random() < 0.14 ? 2.1 : 0.65;
          var env = t < 0.05 ? (t / 0.05) : (t > 0.82 ? (1 - t) / 0.18 : 1.0);
          d[i] = (Math.random() * 2 - 1) * pulse * crackle * env;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var hpS = ctx.createBiquadFilter();
        hpS.type = 'highpass';
        hpS.frequency.value = 1150;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.42 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(hpS);
        hpS.connect(g);
        g.connect(sfxBus);
        src.start(now);

        // Energized twin-oscillator transformer arc buzz
        [120, 244].forEach(function (baseHz, idx) {
          var osc = ctx.createOscillator();
          var og = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(baseHz, now);
          osc.frequency.linearRampToValueAtTime(baseHz * 1.45, now + 0.35);
          osc.frequency.linearRampToValueAtTime(baseHz * 0.82, now + dur);
          og.gain.setValueAtTime((idx === 0 ? 0.22 : 0.12) * vol, now);
          og.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(og);
          og.connect(sfxBus);
          osc.start(now);
          osc.stop(now + dur + 0.02);
        });
        return now + dur + 0.02;
      }
    };
    applyTvAudioPrefs(api);
    return api;
  }

  function ensureRetroTvModal() {
    var existing = document.getElementById('shanti-tv-modal');
    if (existing) {
      tvState.modal = existing;
      return existing;
    }

    ensurePongCss();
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
      '  <div class="rtv-weather" data-rtv-weather-layer aria-hidden="true"></div>',
      '  <div class="rtv-body-wrap" data-rtv-body-wrap>',
      '    <div class="rtv-surge-arcs" aria-hidden="true">',
      '      <svg viewBox="0 0 640 420" fill="none" preserveAspectRatio="none">',
      '        <polyline points="20,40 85,18 140,56 215,12 290,48 360,8 445,52 530,16 618,46" stroke="#bae6fd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
      '        <polyline points="20,40 85,18 140,56 215,12 290,48 360,8 445,52 530,16 618,46" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      '        <polyline points="12,115 58,150 22,205 64,265 18,330 62,380" stroke="#7dd3fc" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '        <polyline points="628,110 584,158 622,215 578,278 624,338 588,386" stroke="#fde047" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '        <polyline points="80,392 175,368 255,405 345,366 435,404 545,372" stroke="#bae6fd" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
      '        <polyline points="145,88 210,148 182,196 275,244 240,295 335,332" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
      '      </svg>',
      '    </div>',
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
      '      <button type="button" class="rtv-breakout-btn" data-rtv-breakout-btn aria-pressed="false" aria-label="Play CRT Breakout" title="Play CRT Breakout"><span class="rtv-breakout-cap">BREAKOUT</span><span class="rtv-pong-led" aria-hidden="true"></span></button>',
      '      <button type="button" class="rtv-pong-btn" data-rtv-pong-btn aria-pressed="false" aria-label="Play CRT Pong" title="Play CRT Pong"><span class="rtv-pong-led" aria-hidden="true"></span><span class="rtv-pong-cap">PONG</span></button>',
      '      <button type="button" class="rtv-catfish-btn" data-rtv-catfish-btn aria-pressed="false" aria-label="Play CatFish - Shanti Originals" title="Play CatFish (Shanti Originals!)"><span class="rtv-originals-sign" aria-hidden="true">Shanti Originals!</span><span class="rtv-pong-led" aria-hidden="true"></span><span class="rtv-catfish-cap">CATFISH</span></button>',
      '      <div class="rtv-screen-bezel">',
      '        <div class="rtv-screen" data-rtv-screen>',
      '          <div class="rtv-osd">',
      '            <span class="rtv-osd-ch"><span class="rtv-osd-dot"></span><span data-rtv-ch-num>CH 01</span></span>',
      '            <span class="rtv-osd-tag" data-rtv-ch-tag>TRIBE PROFILE</span>',
      '          </div>',
      '          <div class="rtv-cat-warning" data-rtv-cat-warning hidden role="alert">&#9888; WARNING: This person doesn&rsquo;t like cats</div>',
      '          <div class="rtv-channel-content" data-rtv-stage></div>',
      '          <div class="rtv-screen-foot">',
      '            <span data-rtv-foot-left>SHANTI·TV · GHENT</span>',
      '            <span data-rtv-foot-vol>VOL 55%</span>',
      '          </div>',
      '          <div class="rtv-cat-video-layer" data-rtv-cat-layer hidden>',
      '            <video class="rtv-cat-video" data-rtv-cat-video playsinline webkit-playsinline x-webkit-airplay="allow" preload="auto"></video>',
      '            <div class="rtv-cast-float" data-rtv-cast-float>',
      '              <button type="button" class="rtv-cast-fbtn" data-rtv-fs title="Fullscreen" aria-label="Fullscreen">' + RTV_FS_SVG + '</button>',
      '            </div>',
      '            <div class="rtv-cat-bar">',
      '              <div class="rtv-cat-ctrls">',
      '                <button type="button" class="rtv-cat-mini-btn" data-rtv-cat-toggle>Pause</button>',
      '                <button type="button" class="rtv-cat-mini-btn" data-rtv-cat-replay>Replay</button>',
      '                <button type="button" class="rtv-cat-mini-btn" data-rtv-cat-back>&larr; Tribe TV</button>',
      '                <a class="rtv-cat-mini-btn rtv-cat-icon-btn rtv-movie-link-btn" data-rtv-cat-link href="#" hidden title="Open movie page" aria-label="Open movie page"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></a>',
      '                <button type="button" class="rtv-cat-mini-btn rtv-cat-icon-btn" data-rtv-cast title="Cast / AirPlay" aria-label="Cast or AirPlay">' + RTV_CAST_SVG + '<span>Cast</span></button>',
      '                <button type="button" class="rtv-cat-mini-btn rtv-cat-icon-btn" data-rtv-fs title="Fullscreen" aria-label="Fullscreen">' + RTV_FS_SVG + '</button>',
      '              </div>',
      '            </div>',
      '          </div>',
      '          <div class="rtv-pong-layer" data-rtv-pong-layer hidden>',
      '            <canvas class="rtv-pong-canvas" data-rtv-pong-canvas width="480" height="360" aria-label="CRT Pong game"></canvas>',
      '            <div class="rtv-pong-bar">',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-pong-restart>Restart</button>',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-pong-back>&larr; Tribe TV</button>',
      '            </div>',
      '          </div>',
      '          <div class="rtv-breakout-layer" data-rtv-breakout-layer hidden>',
      '            <canvas class="rtv-breakout-canvas" data-rtv-breakout-canvas width="480" height="360" aria-label="CRT Breakout game"></canvas>',
      '            <div class="rtv-pong-bar">',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-breakout-restart>Restart</button>',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-breakout-back>&larr; Tribe TV</button>',
      '            </div>',
      '          </div>',
      '          <div class="rtv-catfish-layer" data-rtv-catfish-layer hidden>',
      '            <button type="button" class="rtv-visor-btn" data-rtv-visor-btn aria-pressed="false">Fingers too fat : open the Cat-o-Visor</button>',
      '            <canvas class="rtv-catfish-canvas is-menu" data-rtv-catfish-canvas width="480" height="360" aria-label="CRT CatFish game"></canvas>',
      '            <div class="rtv-catfish-bar">',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-catfish-restart>Modes</button>',
      '              <button type="button" class="rtv-cat-mini-btn rtv-pong-mini-btn" data-rtv-catfish-back>&larr; TV</button>',
      '            </div>',
      '          </div>',
      '          <canvas class="rtv-static-canvas" data-rtv-static width="160" height="120" aria-hidden="true"></canvas>',
      '        </div>',
      '        <div class="rtv-visor-hinges" data-rtv-visor-hinges hidden aria-hidden="true"><span class="rtv-visor-hinge is-l"></span><span class="rtv-visor-hinge is-r"></span></div>',
      '        <canvas class="rtv-catfish-visor" data-rtv-catfish-visor width="480" height="360" hidden aria-label="Cat-o-Visor touchpad"></canvas>',
      '        <button type="button" class="rtv-visor-close" data-rtv-visor-close hidden>&#9650; CLOSE CAT-O-VISOR &#9650;</button>',
      '      </div>',
      '      <div class="rtv-panel">',
      '        <div class="rtv-brand-row" style="flex-wrap:nowrap;min-width:0"><button type="button" class="rtv-wx-btn" data-rtv-weather="rain" aria-pressed="false" aria-label="Rain" title="Rain"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 13h10a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.4A2.9 2.9 0 0 0 7 13z"/><path d="M8 16l-1 3M12 16l-1 3M16 16l-1 3"/></svg></button><button type="button" class="rtv-wx-btn" data-rtv-weather="snow" aria-pressed="false" aria-label="Snow" title="Snow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 6l2.5-1.5M9.5 19.5L12 18l2.5 1.5"/></svg></button>',
      '        <div class="rtv-brand" aria-label="SHANTI.tv"><span class="rtv-brand-name">SHANTI.</span><span class="rtv-brand-tv">tv</span></div>',
      '        <button type="button" class="rtv-wx-btn" data-rtv-weather="cloudy" aria-pressed="false" aria-label="Cloudy with Santa" title="Cloudy with Santa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.6A3.3 3.3 0 0 0 7 16z"/></svg></button><button type="button" class="rtv-wx-btn" data-rtv-weather="windy" aria-pressed="false" aria-label="Hurricane" title="Hurricane"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg></button><button type="button" class="rtv-wx-btn rtv-joke-btn" data-rtv-joke-btn style="display:inline-flex;align-items:center;justify-content:center;padding:0;flex:0 0 auto" aria-label="Open CatFish with Cat-o-Visor" title="CatFish &amp; Cat-o-Visor jokes"><span style="font-size:14px;line-height:1">😂</span></button>' + '</div>',
      '        <div class="rtv-dial-pod" data-rtv-dial-pod aria-label="Favorite feline dial">',
      '          <div class="rtv-dial-head">',
      '            <div class="rtv-dial-title">Feline Dial</div>',
      '            <button type="button" class="rtv-cat-help-btn" data-rtv-cat-trigger aria-label="What\'s with the cats? Watch The Cat Routine" title="What\'s with the cats? Watch The Cat Routine">?</button>',
      '          </div>',
      '          <div class="rtv-mstack rtv-mstack-ch"><button type="button" class="rtv-btn rtv-mbtn" data-rtv-mch="1" aria-label="Next channel">CH +</button><button type="button" class="rtv-btn rtv-mbtn" data-rtv-mch="-1" aria-label="Previous channel">CH &minus;</button></div>',
      '          <div class="rtv-dial-housing is-clickable" data-rtv-cat-trigger role="button" tabindex="0" aria-label="Click the cat to watch The Cat Routine" title="Click the cat — The Cat Routine">',
      '            <div class="rtv-dial-pointer" aria-hidden="true"></div>',
      '            <div class="rtv-dial-ring">',
      '              <div class="rtv-dial-wheel" data-rtv-dial-wheel>',
      '                <img class="rtv-dial-img" data-rtv-dial-img src="" alt="Favorite animal">',
      '              </div>',
      '            </div>',
      '          </div>',
      '          <div class="rtv-dial-plate" data-rtv-dial-plate hidden aria-hidden="true">CAT</div>',
      '          <div class="rtv-mstack rtv-mstack-vol"><button type="button" class="rtv-btn rtv-mbtn" data-rtv-mvol="1" aria-label="Volume up">VOL +</button><button type="button" class="rtv-btn rtv-mbtn" data-rtv-mvol="-1" aria-label="Volume down">VOL &minus;</button></div>',
      '        </div>',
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
      '        <div class="rtv-music-pod" data-rtv-music-pod aria-label="TV Music selector">',
      '          <div class="rtv-music-head">',
      '            <span class="rtv-ctrl-label rtv-music-title">Music</span>',
      '            <span class="rtv-toggle-stack"><button type="button" class="rtv-sfx-btn rtv-cats-btn is-on" data-rtv-cats aria-pressed="true" aria-label="Toggle cat sounds" title="Cat sounds ON/OFF"><span class="rtv-sfx-led" aria-hidden="true"></span><span>CATS</span></button>' +
      '<button type="button" class="rtv-sfx-btn is-on" data-rtv-sfx aria-pressed="true" aria-label="Toggle TV sound effects" title="TV Sound Effects ON/OFF"><span class="rtv-sfx-led" aria-hidden="true"></span><span>SFX</span></button></span>',
      '          </div>',
      '          <div class="rtv-music-dial" data-rtv-music-dial>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="off" style="left:19.7%;top:84.5%" aria-label="Music Off" aria-pressed="false" title="Off">0</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="track2" style="left:14.3%;top:45.3%" aria-label="Select A Kiss from Paradise" aria-pressed="false" title="A Kiss from Paradise">1</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="track3" style="left:34.4%;top:14.9%" aria-label="Select Tomorrow Never Comes" aria-pressed="false" title="Tomorrow Never Comes">2</button>',
      '            <button type="button" class="rtv-music-stop is-active" data-rtv-music-stop="track4" style="left:65.6%;top:14.9%" aria-label="Select Starlight in Your Eyes" aria-pressed="true" title="Starlight in Your Eyes">3</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="piano" style="left:85.7%;top:45.3%" aria-label="Select Piano 1" aria-pressed="false" title="Piano 1">4</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="retro" style="left:80.3%;top:84.5%" aria-label="Select Retro" aria-pressed="false" title="Retro">R</button>',
      '            <button type="button" class="rtv-music-knob" data-rtv-music-knob aria-label="TV Music rotary selector" title="Click, scroll, or use arrow keys to turn music dial"><span class="rtv-music-knob-cap" aria-hidden="true" style="transform:rotate(25deg)"><span class="rtv-music-knob-notch"></span></span></button>',
      '          </div>',
      '          <div class="rtv-music-readout" data-rtv-music-readout aria-live="polite">STARLIGHT IN YOUR EYES</div>',
      '        </div>',
      '        <div class="rtv-power-group">',
      '          <div class="rtv-power-row">',
      '            <div class="rtv-wobble" role="group" aria-label="Wobble control">',
      '              <span class="rtv-wobble-label rtv-aw-label">Auto-Wobble <span class="rtv-aw-ind is-on" data-rtv-aw aria-live="polite"><span class="rtv-aw-led" aria-hidden="true"></span><span class="rtv-aw-txt" data-rtv-aw-txt>ON</span></span></span>',
      '              <button type="button" class="rtv-wobble-btn" data-rtv-wobble="0" aria-pressed="false" title="Wobble off">0</button>',
      '              <button type="button" class="rtv-wobble-btn" data-rtv-wobble="01" aria-pressed="false" title="Wobble ¼ (slow)" aria-label="Wobble ¼ (slow)">&frac14;</button>',
      '              <button type="button" class="rtv-wobble-btn" data-rtv-wobble="1" aria-pressed="false" title="Standard wobble">1</button>',
      '              <button type="button" class="rtv-wobble-btn" data-rtv-wobble="9" aria-pressed="false" title="Ridiculous wobble">9</button>',
      '            </div>',
      '          <button type="button" class="rtv-power-btn" data-rtv-close aria-label="Power off the television" title="Power off"><span class="rtv-power-led" aria-hidden="true"></span><span class="rtv-power-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0"/></svg></span></button>',
      '          <div class="rtv-movies" data-rtv-movies role="group" aria-label="Movies"><span class="rtv-wobble-label rtv-movies-label">Movies</span><div class="rtv-movies-row"><button type="button" class="rtv-wobble-btn rtv-mv-arrow" data-rtv-mv-prev aria-label="Previous movies" title="Previous">&#9664;</button><div class="rtv-movies-win" data-rtv-movies-win></div><button type="button" class="rtv-wobble-btn rtv-mv-arrow" data-rtv-mv-next aria-label="More movies" title="More">&#9654;</button></div></div>',
      '          </div>',
      '          <span class="rtv-ctrl-label rtv-power-label">Power</span>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="rtv-legs" aria-hidden="true">',
      '      <div class="rtv-ball" data-rtv-ball><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fbfbf7" stroke="#1b1b1b" stroke-width="1.2"/><path d="M12 7.2l3.6 2.6-1.4 4.2H9.8L8.4 9.8z" fill="#1b1b1b"/><path d="M12 7.2V2.2M15.6 9.8l4.6-1.6M14.2 14l2.8 4.2M9.8 14l-2.8 4.2M8.4 9.8L3.8 8.2" stroke="#1b1b1b" stroke-width="1.1"/><path d="M9 1.6l3 .6 3-.6M20.6 6.6l1 3-1 2.6M18.6 19.4l-3 1.8-2.2-.2M5.4 19.4l3 1.8 2.2-.2M3.4 6.6l-1 3 1 2.6" stroke="#1b1b1b" stroke-width="1.6" fill="none"/></svg></div>',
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
    mountTeamChannelStrip(m);
    m.addEventListener('click', function () { setTimeout(syncTeamChannelStrip, 60); setTimeout(syncTeamChannelStrip, 900); });

    // Horizontal TV (>=681px): Volume slider + Sound On live inside the Music section
    (function () {
      var volRow = m.querySelector('.rtv-vol-row');
      var volGroup = volRow && volRow.closest('.rtv-ctrl-group');
      var musicPod = m.querySelector('.rtv-music-pod');
      var panel = m.querySelector('.rtv-panel');
      if (!volGroup || !musicPod || !panel) return;
      var mq = window.matchMedia('(min-width: 681px)');
      function place() {
        if (mq.matches) {
          if (volGroup.parentNode !== musicPod) {
            var head = musicPod.querySelector('.rtv-music-head');
            musicPod.insertBefore(volGroup, head ? head.nextSibling : musicPod.firstChild);
          }
        } else if (volGroup.parentNode !== panel) {
          panel.insertBefore(volGroup, musicPod);
        }
      }
      place();
      if (mq.addEventListener) mq.addEventListener('change', place); else if (mq.addListener) mq.addListener(place);
    })();
    // Horizontal TV (>=681px): Movies bar lives inside the Channel group (one Channel box)
    (function () {
      var movies = m.querySelector('[data-rtv-movies]');
      var chBtn = m.querySelector('[data-rtv-prev]');
      var chGroup = chBtn && chBtn.closest('.rtv-ctrl-group');
      var powerRow = m.querySelector('.rtv-power-row');
      var powerBtn = powerRow && powerRow.querySelector('.rtv-power-btn');
      if (!movies || !chGroup || !powerRow) return;
      var mq2 = window.matchMedia('(min-width: 681px)');
      function placeMovies() {
        if (mq2.matches) {
          if (movies.parentNode !== chGroup) chGroup.appendChild(movies);
        } else if (movies.parentNode !== powerRow) {
          powerRow.insertBefore(movies, powerBtn ? powerBtn.nextSibling : null);
        }
      }
      placeMovies();
      if (mq2.addEventListener) mq2.addEventListener('change', placeMovies); else if (mq2.addListener) mq2.addListener(placeMovies);
    })();

    m.querySelectorAll('[data-rtv-close]').forEach(function (el) {
      el.addEventListener('click', function () { closeRetroTv(); });
    });
    var prevBtn = m.querySelector('[data-rtv-prev]');
    var nextBtn = m.querySelector('[data-rtv-next]');
    var volInput = m.querySelector('[data-rtv-vol]');
    var muteBtn = m.querySelector('[data-rtv-mute]');

    // Movie bar: 3 visible symbol buttons, arrows shift by 1 (wrap). Add movies to TV_MOVIE_BUTTONS.
    var TV_MOVIE_BUTTONS = [
      { id: 'filmdeck', title: 'FilmDeck & MovieIncubator', src: 'assets/tv-video/filmdeck-forest-tv.mp4?v=20261227runleft', link: 'filmdeck/', linkLabel: 'Open FilmDeck page', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 3v18M16 3v18M8 12h8"/><path d="M4 7h4M4 11h4M4 15h4M4 19h4M16 7h4M16 11h4M16 15h4M16 19h4" stroke-width="1.4"/></svg>' },
      { id: 'gmg', title: 'Ghent Makers Guild', src: 'assets/tv-video/gmg-guilds-tv.mp4?v=20261227runleft', link: 'GMG/', linkLabel: 'Open Ghent Makers Guild page', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/><path d="M12 2.5v19M4.3 10h15.4" stroke-width="1.5"/></svg>' },
      { id: 'cat', title: 'The Cat Routine', src: '', link: 'cat-routine/', linkLabel: 'Open Cat Routine page', svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l3.5 4.2h7L19 3v9.5c0 4.4-3.1 7.5-7 7.5s-7-3.1-7-7.5z"/><circle cx="9.3" cy="12" r="1.1" fill="#f3dfb6"/><circle cx="14.7" cy="12" r="1.1" fill="#f3dfb6"/></svg>' },
      { id: 'zender', title: 'Zender', src: 'assets/tv-video/zender-tv.mp4?v=20261221zb', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 10v11M8.5 21h7"/><circle cx="12" cy="9" r="1.6" fill="currentColor"/><path d="M8.3 5.3a5.2 5.2 0 0 0 0 7.4M15.7 5.3a5.2 5.2 0 0 1 0 7.4M5.5 2.5a9 9 0 0 0 0 13M18.5 2.5a9 9 0 0 1 0 13"/></svg>' }
    ];
    var mvWin = m.querySelector('[data-rtv-movies-win]');
    var mvStart = 0;
    var mvBtnEls = [];
    function mvPlaying(mv) {
      if (!tvState.catVideoActive && !tvState.catSurgeTimer) return false;
      var cur = tvState.catCustomSrc || '';
      return mv.src ? cur === mv.src : cur === '';
    }
    function mvSync() {
      mvBtnEls.forEach(function (b) {
        var mv = TV_MOVIE_BUTTONS[+b.getAttribute('data-rtv-movie')];
        var on = mvPlaying(mv);
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      mvSyncLink();
    }
    function mvSyncLink() {
      var el = m.querySelector('[data-rtv-cat-link]');
      if (!el) return;
      var cur = null;
      TV_MOVIE_BUTTONS.forEach(function (mv) { if (!cur && mv.link && mvPlaying(mv)) cur = mv; });
      if (cur) {
        el.setAttribute('href', resolveMenuHref(cur.link));
        var lbl = cur.linkLabel || ('Open ' + cur.title + ' page');
        el.setAttribute('title', lbl); el.setAttribute('aria-label', lbl);
        el.hidden = false; el.style.display = '';
      } else { el.hidden = true; el.style.display = 'none'; }
    }
    setInterval(function () { if (m.isConnected) mvSyncLink(); }, 500);
    function mvRender() {
      if (!mvWin) return;
      var n = TV_MOVIE_BUTTONS.length, h = '';
      for (var k = 0; k < Math.min(3, n); k++) {
        var idx = (mvStart + k) % n, mv = TV_MOVIE_BUTTONS[idx];
        h += '<button type="button" class="rtv-wobble-btn rtv-mv-btn rtv-mv-' + mv.id + '" data-rtv-movie="' + idx + '" aria-pressed="false" aria-label="' + mv.title.replace(/&/g, '&amp;') + '" title="' + mv.title.replace(/&/g, '&amp;') + '">' + mv.svg + '</button>';
      }
      mvWin.innerHTML = h;
      mvBtnEls = Array.prototype.slice.call(mvWin.querySelectorAll('[data-rtv-movie]'));
      mvBtnEls.forEach(function (b) {
        b.addEventListener('click', function () {
          var mv = TV_MOVIE_BUTTONS[+b.getAttribute('data-rtv-movie')];
          if (mvPlaying(mv)) exitCatRoutineMode({});
          else triggerCatRoutineEasterEgg(mv.src);
          setTimeout(mvSync, 60);
        });
      });
      var dis = n <= 3;
      m.querySelectorAll('[data-rtv-mv-prev],[data-rtv-mv-next]').forEach(function (a) { a.disabled = dis; });
      mvSync();
    }
    function mvShift(d) {
      var n = TV_MOVIE_BUTTONS.length;
      if (n <= 3) return;
      mvStart = (mvStart + d + n) % n;
      mvRender();
      if (mvWin) { mvWin.classList.remove('is-shift-l', 'is-shift-r'); void mvWin.offsetWidth; mvWin.classList.add(d > 0 ? 'is-shift-r' : 'is-shift-l'); }
      if (tvState.audio && typeof tvState.audio.dialRotateSfx === 'function') { try { tvState.audio.dialRotateSfx(); } catch (err) {} }
    }
    var mvPrev = m.querySelector('[data-rtv-mv-prev]');
    var mvNext = m.querySelector('[data-rtv-mv-next]');
    if (mvPrev) mvPrev.addEventListener('click', function () { mvShift(-1); });
    if (mvNext) mvNext.addEventListener('click', function () { mvShift(1); });
    mvRender();
    setInterval(function () { if (tvState.isOpen) mvSync(); }, 600);
    // Weather gimmicks: rain / snow / cloudy+Santa / windy hurricane+Santa in trouble
    var wxLayer = m.querySelector('[data-rtv-weather-layer]');
    var wxBtns = m.querySelectorAll('[data-rtv-weather]');
    var SANTA_SVG = '<svg viewBox="0 0 220 70" class="rtv-santa-svg"><g class="rtv-reins"><path d="M150 44 Q120 38 92 36 M150 44 Q100 40 40 34" stroke="#d8b26a" stroke-width="1.2" fill="none"/></g>' +
      ['g1', 'g2', 'g3'].map(function (c, i) { var x = 8 + i * 42; return '<g class="rtv-deer rtv-deer-' + c + '" transform="translate(' + x + ' 18)"><path d="M6 14 q10-6 22 0 v6 h-22z" fill="#8a5a2b"/><path d="M28 12 l6-6 l3 2 l-5 7z" fill="#8a5a2b"/><path d="M34 6 l-2-6 M35 6 l3-6 M33 2 l-3-1 M36 2 l3-1" stroke="#c9a46a" stroke-width="1.2"/><g class="rtv-deer-legs" stroke="#5b3a1c" stroke-width="2" stroke-linecap="round"><path d="M9 20 l-2 9"/><path d="M14 20 l1 9"/><path d="M22 20 l-1 9"/><path d="M26 20 l2 9"/></g>' + (i === 0 ? '<circle class="rtv-rudolph-nose" cx="38" cy="9" r="2.6" fill="#ff2a2a"/>' : '') + '</g>'; }).join('') +
      '<g class="rtv-sleigh" transform="translate(140 14)"><path d="M4 30 h60 q8 0 8-8" stroke="#e8c27a" stroke-width="2.5" fill="none"/><path d="M8 26 q-4-18 10-18 h34 q8 0 8 10 v8z" fill="#b3122a" stroke="#e8c27a" stroke-width="1.5"/><g class="rtv-santa"><circle cx="34" cy="2" r="7" fill="#f3d2b5"/><path d="M27 4 q7 11 14 0" fill="#fff"/><path class="rtv-santa-hat" d="M26 -2 q8-14 17 0z M41 -4 l7 4" fill="#c8102e" stroke="#fff" stroke-width="1.5"/><rect x="26" y="8" width="16" height="10" rx="3" fill="#c8102e"/></g><g class="rtv-gift"><rect x="44" y="10" width="9" height="9" fill="#2f8f4e" stroke="#f5c542"/><path d="M48.5 10v9" stroke="#f5c542"/></g></g></svg>';
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function buildWeather(kind) {
      var h = '';
      var i;
      if (kind === 'rain') {
        for (i = 0; i < 70; i++) h += '<i class="rtv-drop" style="left:' + rnd(-10, 105).toFixed(1) + '%;animation-delay:-' + rnd(0, 1).toFixed(2) + 's;animation-duration:' + rnd(.45, .8).toFixed(2) + 's;opacity:' + rnd(.35, .8).toFixed(2) + '"></i>';
        h += '<div class="rtv-wet"></div>';
      } else if (kind === 'snow') {
        for (i = 0; i < 60; i++) { var sz = rnd(3, 9).toFixed(1); h += '<i class="rtv-flake" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + sz + 'px;height:' + sz + 'px;animation-delay:-' + rnd(0, 9).toFixed(2) + 's,-' + rnd(0, 3).toFixed(2) + 's;animation-duration:' + rnd(6, 11).toFixed(1) + 's,' + rnd(2.5, 4).toFixed(1) + 's;opacity:' + rnd(.5, .95).toFixed(2) + '"></i>'; }
      } else if (kind === 'cloudy') {
        for (i = 0; i < 6; i++) h += '<div class="rtv-cloud" style="top:' + rnd(-5, 70).toFixed(0) + '%;animation-delay:-' + rnd(0, 26).toFixed(1) + 's;animation-duration:' + rnd(20, 32).toFixed(0) + 's;transform:scale(' + rnd(.7, 1.4).toFixed(2) + ')"></div>';
        h += '<div class="rtv-santa-fly">' + SANTA_SVG + '</div>';
      } else if (kind === 'windy') {
        for (i = 0; i < 28; i++) h += '<i class="rtv-gust" style="top:' + rnd(0, 100).toFixed(1) + '%;width:' + rnd(60, 220).toFixed(0) + 'px;animation-delay:-' + rnd(0, 1).toFixed(2) + 's;animation-duration:' + rnd(.4, .8).toFixed(2) + 's"></i>';
        for (i = 0; i < 14; i++) h += '<i class="rtv-leaf" style="top:' + rnd(0, 95).toFixed(1) + '%;animation-delay:-' + rnd(0, 2).toFixed(2) + 's;animation-duration:' + rnd(1.2, 2.2).toFixed(2) + 's;background:' + ['#c2571a', '#d9a428', '#8a3b12', '#6f8b2a'][i % 4] + '"></i>';
        h += '<div class="rtv-swirl"></div><div class="rtv-swirl rtv-swirl-2"></div>';
        h += '<div class="rtv-santa-storm">' + SANTA_SVG + '</div><i class="rtv-flying-hat"></i>';
      }
      wxLayer.innerHTML = h;
    }
    function setTvWeather(kind, withSound) {
      if (!wxLayer) return;
      m.classList.remove('rtv-wx-rain', 'rtv-wx-snow', 'rtv-wx-cloudy', 'rtv-wx-windy');
      wxBtns.forEach(function (b) {
        var on = b.getAttribute('data-rtv-weather') === kind;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      tvState.weather = kind || '';
      if (kind) { buildWeather(kind); m.classList.add('rtv-wx-' + kind); } else { wxLayer.innerHTML = ''; }
      if (withSound && tvState.audio && !tvState.muted && typeof tvState.audio.dialRotateSfx === 'function') {
        try { tvState.audio.dialRotateSfx(); } catch (err) {}
      }
    }
    wxBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-rtv-weather');
        setTvWeather(tvState.weather === k ? '' : k, true);
      });
    });
    tvState.clearWeather = function () { setTvWeather('', false); };
    var wobbleBtns = m.querySelectorAll('[data-rtv-wobble]');
    // Measured song tempos (BPM); wobble 1 grooves on the beat: cabinet sway = 2 beats, leg kick = 1 beat, shoe tap = 1/2 beat
    var TV_SONG_BPM = { track2: 87.6, track3: 84.8, track4: 99.4, piano: 84.9, retro: 115.4 };
    function syncWobbleBeat() {
      var bpm = m.classList.contains('rtv-wobble-1') ? TV_SONG_BPM[tvAudioPrefs.music] : 0;
      var beat = bpm ? (60 / bpm).toFixed(4) + 's' : '';
      if (m.style.getPropertyValue('--rtv-beat') === beat) return;
      if (beat) m.style.setProperty('--rtv-beat', beat); else m.style.removeProperty('--rtv-beat');
    }
    function setTvWobble(level, withSound) {
      var awOn = tvState.wobbleManual == null;
      var awEl = m.querySelector('[data-rtv-aw]'), awTxt = m.querySelector('[data-rtv-aw-txt]');
      if (awEl) { awEl.classList.toggle('is-on', awOn); awEl.setAttribute('title', 'Auto-Wobble ' + (awOn ? 'on' : 'off')); }
      if (awTxt) awTxt.textContent = awOn ? 'ON' : 'OFF';
      m.classList.remove('rtv-wobble-0', 'rtv-wobble-01', 'rtv-wobble-1', 'rtv-wobble-9');
      m.classList.add('rtv-wobble-' + level);
      wobbleBtns.forEach(function (b) {
        var on = tvState.wobbleManual != null && b.getAttribute('data-rtv-wobble') === tvState.wobbleManual;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      syncWobbleBeat();
      if (typeof tvState.restartGag === 'function') tvState.restartGag();
      if (withSound && tvState.audio && typeof tvState.audio.dialRotateSfx === 'function') {
        try { tvState.audio.dialRotateSfx(); } catch (err) {}
      }
    }
    // Wobble 0 gag: possessed right leg kicks a rolling football
    var gagTimers = [];
    function cancelGag() {
      gagTimers.forEach(function (t) { clearTimeout(t); });
      gagTimers = [];
      m.classList.remove('rtv-gag-tremble', 'rtv-gag-roll', 'rtv-gag-kick');
    }
    function gagLater(fn, ms) { gagTimers.push(setTimeout(fn, ms)); }
    function gagActive() { return tvState.isOpen && m.classList.contains('rtv-wobble-0'); }
    function runGag() {
      if (!gagActive()) return;
      m.classList.add('rtv-gag-tremble');
      gagLater(function () { if (gagActive()) m.classList.add('rtv-gag-roll'); }, 1400);
      gagLater(function () {
        if (!gagActive()) return;
        m.classList.remove('rtv-gag-tremble');
        m.classList.add('rtv-gag-kick');
        if (tvState.audio && !tvState.muted && tvState.volume > 0 && typeof tvState.audio.dialRotateSfx === 'function') {
          try { tvState.audio.dialRotateSfx(); } catch (err) {}
        }
      }, 2600);
      gagLater(function () {
        m.classList.remove('rtv-gag-roll', 'rtv-gag-kick');
        scheduleGag(14000 + Math.random() * 8000);
      }, 3500);
    }
    function scheduleGag(ms) {
      cancelGag();
      if (!gagActive()) return;
      gagLater(runGag, ms);
    }
    tvState.cancelGag = cancelGag;
    tvState.restartGag = function () { scheduleGag(250); };
    wobbleBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var lvl = b.getAttribute('data-rtv-wobble');
        if (tvState.wobbleManual === lvl) { tvState.wobbleManual = null; syncAutoWobble(true); }
        else { tvState.wobbleManual = lvl; setTvWobble(lvl, true); }
      });
    });
    // Auto-Wobble: games 0, movies 1/4, music on 1, music off 1/4 (manual press overrides)
    function autoWobbleLevel() {
      if (tvState.pongActive || tvState.breakoutActive || tvState.catfishActive) return '0';
      var movie = !!(tvState.catVideoActive || tvState.catSurgeTimer);
      if (movie) return '01';
      return (tvAudioPrefs.music && tvAudioPrefs.music !== 'off') ? '1' : '01';
    }
    function syncAutoWobble(force) {
      if (tvState.wobbleManual != null) return;
      var lvl = autoWobbleLevel();
      if (force || !m.classList.contains('rtv-wobble-' + lvl)) setTvWobble(lvl, false);
    }
    tvState.syncAutoWobble = syncAutoWobble;
    tvState.wobbleManual = null;
    syncAutoWobble(true);
    setInterval(function () { if (m.isConnected && tvState.isOpen) { syncAutoWobble(false); syncWobbleBeat(); } }, 250);
    if (prevBtn) prevBtn.addEventListener('click', function () { switchTvChannel(-1); });
    m.querySelectorAll('[data-rtv-mch]').forEach(function (b) {
      b.addEventListener('click', function () { switchTvChannel(Number(b.getAttribute('data-rtv-mch'))); });
    });
    m.querySelectorAll('[data-rtv-mvol]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = Number(b.getAttribute('data-rtv-mvol'));
        var v = Math.round((tvState.muted ? 0 : tvState.volume) * 100) + dir * 15;
        if (dir > 0 && tvState.muted) v = Math.max(15, Math.round(tvState.volume * 100));
        v = Math.max(0, Math.min(100, v));
        tvState.volume = v / 100;
        tvState.muted = v <= 0;
        if (volInput) volInput.value = String(v);
        syncTvAudioUi();
      });
    });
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

    m.querySelectorAll('[data-rtv-cat-trigger]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        triggerCatRoutineEasterEgg();
      });
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerCatRoutineEasterEgg();
          }
        });
      }
    });

    var catToggleBtn = m.querySelector('[data-rtv-cat-toggle]');
    var catReplayBtn = m.querySelector('[data-rtv-cat-replay]');
    var catBackBtn = m.querySelector('[data-rtv-cat-back]');
    var catLinkEl = m.querySelector('[data-rtv-cat-link]');
    var catVidEl = m.querySelector('[data-rtv-cat-video]');
    if (catVidEl) {
      catVidEl.setAttribute('x-webkit-airplay', 'allow');
      try { catVidEl.disableRemotePlayback = false; } catch (e) {}
      catVidEl.removeAttribute('disableremoteplayback');
      bindAirPlayListeners(catVidEl);
      catVidEl.addEventListener('play', function () { updateTvMediaSession(); });
      catVidEl.addEventListener('pause', function () { updateTvMediaSession(); });
    }
    function rtvEnterFullscreen(v) {
      if (!v) return;
      try {
        if (typeof v.webkitEnterFullscreen === 'function' && /iP(hone|ad|od)/.test(navigator.userAgent || '')) { v.webkitEnterFullscreen(); return; }
        var fp = v.requestFullscreen ? v.requestFullscreen() : (v.webkitRequestFullscreen ? v.webkitRequestFullscreen() : (v.webkitEnterFullscreen ? v.webkitEnterFullscreen() : null));
        if (fp && fp.catch) fp.catch(function () { if (typeof v.webkitEnterFullscreen === 'function') { try { v.webkitEnterFullscreen(); } catch (e2) {} } });
      } catch (e) {}
    }
    m.querySelectorAll('[data-rtv-cast]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); triggerTvCast({ preferVideo: true }); }); });
    m.querySelectorAll('[data-rtv-tv-cast]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); triggerTvCast({ preferVideo: !!tvState.catVideoActive }); }); });
    var musicKnobEl = m.querySelector('[data-rtv-music-knob]');
    var musicDialEl = m.querySelector('[data-rtv-music-dial]');
    if (musicKnobEl) {
      musicKnobEl.addEventListener('click', function (ev) { ev.stopPropagation(); stepTvMusicStop(1, true); });
      musicKnobEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); stepTvMusicStop(1, true); }
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') { ev.preventDefault(); ev.stopPropagation(); stepTvMusicStop(-1, true); }
      });
    }
    if (musicDialEl) {
      var lastWheelAt = 0;
      musicDialEl.addEventListener('wheel', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var now = Date.now();
        if (now - lastWheelAt < 90) return;
        lastWheelAt = now;
        stepTvMusicStop((ev.deltaY > 0 || ev.deltaX > 0) ? 1 : -1, true);
      }, { passive: false });
    }
    m.querySelectorAll('[data-rtv-music-stop]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        selectTvMusicStop(b.getAttribute('data-rtv-music-stop'), true);
      });
    });
    m.querySelectorAll('[data-rtv-sfx]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var nextSfx = !tvAudioPrefs.sfx;
        setTvAudioPrefs(null, nextSfx);
        if (nextSfx) playMusicKnobClick();
      });
    });
    renderTvAudioCtl();
    m.querySelectorAll('[data-rtv-cats]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setTvCatsOn(!tvCatsOn);
        if (tvAudioPrefs.sfx) playMusicKnobClick();
      });
    });
    renderTvCatsCtl();
    m.querySelectorAll('[data-rtv-fs]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.stopPropagation(); rtvEnterFullscreen(catVidEl); }); });
    if (catVidEl) catVidEl.addEventListener('click', function () {
      if (!m.classList.contains('rtv-film-clean')) return;
      if (catVidEl.paused) { var pp = catVidEl.play(); if (pp && pp.catch) pp.catch(function () {}); } else catVidEl.pause();
    });

    if (catLinkEl) {
      catLinkEl.addEventListener('click', function () {
        closeRetroTv();
      });
    }
    if (catToggleBtn && catVidEl) {
      catToggleBtn.addEventListener('click', function () {
        if (tvState.filmLeadActive) {
          var leadEl = m.querySelector('[data-rtv-film-lead]');
          if (!leadEl) return;
          if (leadEl.paused) { filmApplySound(leadEl); var lp = leadEl.play(); if (lp && lp.catch) lp.catch(function () {}); }
          else leadEl.pause();
          return;
        }
        if (tvState.filmOutroActive) { filmRestartSequence(); return; }
        if (catVidEl.paused) {
          var p = catVidEl.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } else {
          catVidEl.pause();
        }
      });
      catVidEl.addEventListener('play', function () { catToggleBtn.textContent = 'Pause'; });
      catVidEl.addEventListener('pause', function () { catToggleBtn.textContent = 'Play'; });
      catVidEl.addEventListener('ended', function () { catToggleBtn.textContent = 'Play'; filmOnMovieEnded(); });
    }
    if (catReplayBtn && catVidEl) {
      catReplayBtn.addEventListener('click', function () {
        if (filmLeaderList(tvState.catCustomSrc || '') && (tvState.catVideoActive || tvState.filmSeq)) { filmRestartSequence(); return; }
        filmHideOutro();
        catVidEl.currentTime = 0;
        catVidEl.muted = Boolean(tvState.muted || tvState.volume <= 0);
        catVidEl.volume = Math.max(0, Math.min(1, tvState.volume));
        var p = catVidEl.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      });
    }
    if (catBackBtn) {
      catBackBtn.addEventListener('click', function () {
        exitCatRoutineMode({ restoreChannel: true });
      });
    }

    var pongBtn = m.querySelector('[data-rtv-pong-btn]');
    var pongCanvas = m.querySelector('[data-rtv-pong-canvas]');
    var pongRestartBtn = m.querySelector('[data-rtv-pong-restart]');
    var pongBackBtn = m.querySelector('[data-rtv-pong-back]');
    if (pongBtn) {
      pongBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        if (tvState.pongActive) exitPongMode({ restoreChannel: true });
        else enterPongMode();
      });
    }
    if (pongRestartBtn) {
      pongRestartBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        resetPongGame();
      });
    }
    if (pongBackBtn) {
      pongBackBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exitPongMode({ restoreChannel: true });
      });
    }
    if (pongCanvas) {
      var onPongPointer = function (e) {
        if (!tvState.pongActive) return;
        if (e.type === 'pointerdown') {
          wakeTvAudio();
          if (pongState.winner) {
            resetPongGame();
            return;
          }
          try { pongCanvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (typeof e.clientY === 'number') {
          pongMovePlayerToClientY(pongCanvas, e.clientY);
        }
      };
      pongCanvas.addEventListener('pointerdown', onPongPointer);
      pongCanvas.addEventListener('pointermove', onPongPointer);
      pongCanvas.addEventListener('touchstart', function (e) {
        if (!tvState.pongActive) return;
        e.preventDefault();
        wakeTvAudio();
        if (pongState.winner) {
          resetPongGame();
          return;
        }
        if (e.touches && e.touches[0]) pongMovePlayerToClientY(pongCanvas, e.touches[0].clientY);
      }, { passive: false });
      pongCanvas.addEventListener('touchmove', function (e) {
        if (!tvState.pongActive) return;
        e.preventDefault();
        if (e.touches && e.touches[0]) pongMovePlayerToClientY(pongCanvas, e.touches[0].clientY);
      }, { passive: false });
    }

    var breakoutBtn = m.querySelector('[data-rtv-breakout-btn]');
    var breakoutCanvas = m.querySelector('[data-rtv-breakout-canvas]');
    var breakoutRestartBtn = m.querySelector('[data-rtv-breakout-restart]');
    var breakoutBackBtn = m.querySelector('[data-rtv-breakout-back]');
    if (breakoutBtn) {
      breakoutBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: true });
        else enterBreakoutMode();
      });
    }
    if (breakoutRestartBtn) {
      breakoutRestartBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        resetBreakoutGame();
      });
    }
    if (breakoutBackBtn) {
      breakoutBackBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exitBreakoutMode({ restoreChannel: true });
      });
    }
    if (breakoutCanvas) {
      var onBreakoutPointer = function (e) {
        if (!tvState.breakoutActive) return;
        if (e.type === 'pointerdown') {
          wakeTvAudio();
          if (breakoutState.gameOver) {
            resetBreakoutGame();
            return;
          }
          try { breakoutCanvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (typeof e.clientX === 'number') {
          breakoutMovePlayerToClientX(breakoutCanvas, e.clientX);
        }
      };
      breakoutCanvas.addEventListener('pointerdown', onBreakoutPointer);
      breakoutCanvas.addEventListener('pointermove', onBreakoutPointer);
      breakoutCanvas.addEventListener('touchstart', function (e) {
        if (!tvState.breakoutActive) return;
        e.preventDefault();
        wakeTvAudio();
        if (breakoutState.gameOver) {
          resetBreakoutGame();
          return;
        }
        if (e.touches && e.touches[0]) breakoutMovePlayerToClientX(breakoutCanvas, e.touches[0].clientX);
      }, { passive: false });
      breakoutCanvas.addEventListener('touchmove', function (e) {
        if (!tvState.breakoutActive) return;
        e.preventDefault();
        if (e.touches && e.touches[0]) breakoutMovePlayerToClientX(breakoutCanvas, e.touches[0].clientX);
      }, { passive: false });
    }

    var catfishBtn = m.querySelector('[data-rtv-catfish-btn]');
    var catfishCanvas = m.querySelector('[data-rtv-catfish-canvas]');
    var catfishRestartBtn = m.querySelector('[data-rtv-catfish-restart]');
    var catfishBackBtn = m.querySelector('[data-rtv-catfish-back]');
    if (catfishBtn) {
      catfishBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        if (tvState.catfishActive) exitCatfishMode({ restoreChannel: true });
        else { enterCatfishMode(); if (!catfishVisor.open) catfishPlayAudioFile('cat-o-visor-robot.mp3'); }
      });
    }
    var jokeBtn = m.querySelector('[data-rtv-joke-btn]');
    if (jokeBtn) {
      jokeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        if (!tvState.catfishActive) enterCatfishMode();
        if (!catfishVisor.open) catfishSetVisor(true);
        else catfishPlayVisorClip();
      });
    }
    if (catfishRestartBtn) {
      catfishRestartBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        catfishShowMenu();
      });
    }
    if (catfishBackBtn) {
      catfishBackBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        exitCatfishMode({ restoreChannel: true });
      });
    }
    function bindCatfishSurface(surf, isVisor) {
      if (!surf) return;
      surf.addEventListener('contextmenu', function (e) {
        if (tvState.catfishActive) e.preventDefault();
      });
      surf.addEventListener('pointerdown', function (e) {
        if (!tvState.catfishActive || (isVisor && !catfishVisor.open)) return;
        if (e.pointerType === 'touch') return;
        wakeTvAudio();
        if (catfishState.level === 2 && catfishState.phase === 'playing' && (e.button === 2 || catfishState.boneKeyDown)) {
          e.preventDefault();
          catfishState.rightMouseDown = (e.button === 2);
          var bp = catfishCanvasCoords(surf, e.clientX, e.clientY);
          catfishState.boneX = bp.x; catfishState.boneY = bp.y; catfishState.boneActive = true;
          return;
        }
        catfishHandleClick(surf, e.clientX, e.clientY);
      });
      surf.addEventListener('pointermove', function (e) {
        if (!tvState.catfishActive || (isVisor && !catfishVisor.open)) return;
        if (e.pointerType === 'touch') return;
        if (catfishState.level === 2 && catfishState.phase === 'playing' && (catfishState.rightMouseDown || (e.buttons & 2) || catfishState.boneKeyDown)) {
          var bp = catfishCanvasCoords(surf, e.clientX, e.clientY);
          catfishState.boneX = bp.x; catfishState.boneY = bp.y; catfishState.boneActive = true;
          return;
        }
        catfishHandleMove(surf, e.clientX, e.clientY);
      });
      surf.addEventListener('pointerup', function (e) {
        if (e.button === 2) {
          catfishState.rightMouseDown = false;
          if (!catfishState.boneKeyDown) catfishState.boneActive = false;
        }
      });
      surf.addEventListener('touchstart', function (e) {
        if (!tvState.catfishActive || (isVisor && !catfishVisor.open)) return;
        e.preventDefault();
        wakeTvAudio();
        if (e.touches && e.touches.length >= 2 && catfishState.level === 2 && catfishState.phase === 'playing') {
          var p0 = catfishCanvasCoords(surf, e.touches[0].clientX, e.touches[0].clientY);
          var p1 = catfishCanvasCoords(surf, e.touches[1].clientX, e.touches[1].clientY);
          catfishState.brushX = p0.x; catfishState.brushY = p0.y;
          catfishState.boneX = p1.x; catfishState.boneY = p1.y; catfishState.boneActive = true;
          return;
        }
        if (e.touches && e.touches[0]) catfishHandleClick(surf, e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      surf.addEventListener('touchmove', function (e) {
        if (!tvState.catfishActive || (isVisor && !catfishVisor.open)) return;
        e.preventDefault();
        if (e.touches && e.touches.length >= 2 && catfishState.level === 2 && catfishState.phase === 'playing') {
          var p0 = catfishCanvasCoords(surf, e.touches[0].clientX, e.touches[0].clientY);
          var p1 = catfishCanvasCoords(surf, e.touches[1].clientX, e.touches[1].clientY);
          catfishState.brushX = p0.x; catfishState.brushY = p0.y;
          catfishState.boneX = p1.x; catfishState.boneY = p1.y; catfishState.boneActive = true;
          return;
        }
        if (e.touches && e.touches[0]) catfishHandleMove(surf, e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: false });
      surf.addEventListener('touchend', function (e) {
        if (!e.touches || e.touches.length < 2) {
          if (!catfishState.rightMouseDown && !catfishState.boneKeyDown) catfishState.boneActive = false;
        }
      });
      surf.addEventListener('touchcancel', function () {
        if (!catfishState.rightMouseDown && !catfishState.boneKeyDown) catfishState.boneActive = false;
      });
    }
    bindCatfishSurface(catfishCanvas, false);
    var visorBtn = m.querySelector('[data-rtv-visor-btn]');
    var visorPad = m.querySelector('[data-rtv-catfish-visor]');
    if (visorBtn) {
      visorBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      visorBtn.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      visorBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        wakeTvAudio();
        var willOpen = !catfishVisor.open;
        if (willOpen) { if (catfishVisorCloseAudio) { try { catfishVisorCloseAudio.pause(); } catch (_) {} catfishVisorCloseAudio = null; } catfishPlayVisorClip(); }
        else catfishPlayVisorCloseClip();
        catfishSetVisor(willOpen, { animate: true });
      });
    }
    bindCatfishSurface(visorPad, true);
    var visorCloseBtn = m.querySelector('[data-rtv-visor-close]');
    if (visorCloseBtn) {
      visorCloseBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!catfishVisor.open) return;
        wakeTvAudio();
        catfishPlayVisorCloseClip();
        catfishSetVisor(false, { animate: true });
      });
    }
    window.addEventListener('keydown', function (e) {
      if (!tvState.isOpen || !tvState.catfishActive || catfishState.phase !== 'playing') return;
      if (e.code === 'Space' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        wakeTvAudio();
        catfishActivateFish();
      } else if (catfishState.level === 2 && (e.key === 'b' || e.key === 'B' || e.key === 'Shift')) {
        catfishState.boneKeyDown = true;
        catfishState.boneActive = true;
      }
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 'b' || e.key === 'B' || e.key === 'Shift') {
        catfishState.boneKeyDown = false;
        if (!catfishState.rightMouseDown) catfishState.boneActive = false;
      }
    });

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
      tvState.audio.setVolume(tvState.volume, effectiveMuted || tvState.catVideoActive || tvState.pongActive || tvState.breakoutActive || tvState.catfishActive || tvTestActive());
    }
    syncTestTone();
    if (false) {
    }
    if (tvState.animalAudio) {
      if (effectiveMuted) stopTvAnimalSound();
      else tvState.animalAudio.volume = Math.max(0, Math.min(1, tvState.volume * 0.85 * TV_CAT_LEVEL));
    }
    syncTvPiano(false);
    var catVid = m.querySelector('[data-rtv-cat-video]');
    if (catVid) {
      catVid.muted = effectiveMuted;
      catVid.volume = Math.max(0, Math.min(1, tvState.volume));
    }
    var filmLead = m.querySelector('[data-rtv-film-lead]');
    if (filmLead) {
      filmLead.muted = effectiveMuted;
      filmLead.volume = Math.max(0, Math.min(1, tvState.volume));
    }
    filmSyncOutroTone();
  }


  // ---- Retro TV music selector (4 Chris tracks | Retro | Off) + TV SFX toggle + AirPlay / Google Cast / Media Session ----
  var TV_MUSIC_TRACKS = [
    { id: 'track2', label: 'A Kiss from Paradise', title: 'A Kiss from Paradise', slug: 'track-2' },
    { id: 'track3', label: 'Tomorrow Never Comes', title: 'Tomorrow Never Comes', slug: 'track-3' },
    { id: 'track4', label: 'Starlight in Your Eyes', title: 'Starlight in Your Eyes', slug: 'track-4' },
    { id: 'piano', label: 'Piano 1', title: 'Piano 1', slug: 'piano-loop' }
  ];
  function findTvTrack(id) {
    for (var i = 0; i < TV_MUSIC_TRACKS.length; i++) {
      if (TV_MUSIC_TRACKS[i].id === id) return TV_MUSIC_TRACKS[i];
    }
    return null;
  }
  function isTrackMusic(id) { return !!findTvTrack(id); }
  function tvAbsUrl(u) {
    try { return new URL(u, location.href).href; } catch (_) { return u; }
  }
  var tvAudioPrefs = (function () {
    var p = { music: 'track4', sfx: true }; // Dial 3: Starlight in Your Eyes
    try {
      if (tvPianoEnabled()) {
        p.music = 'track4';
        p.sfx = true;
      }
    } catch (_) {}
    return p;
  })();
  function tvSfxOut(ctx) {
    return (tvState.audio && tvState.audio.ctx === ctx && tvState.audio.sfxBus) ? tvState.audio.sfxBus : ctx.destination;
  }
  // The movie surge (static + sparks) lasts 0.98 s; its oscillators stop at 1.00 s.
  var MOVIE_SFX_DELAY_MS = 1200;
  var movieSfxTimer = null;
  var movieSfxAudioEnd = 0;

  function cancelMovieSfxTimer() {
    if (movieSfxTimer !== null) {
      clearTimeout(movieSfxTimer);
      movieSfxTimer = null;
    }
  }

  function scheduleMovieSfxOff() {
    cancelMovieSfxTimer();
    if (!tvAudioPrefs.sfx) return;
    movieSfxAudioEnd = 0;
    var started = Date.now();
    function finish() {
      movieSfxTimer = null;
      if (!tvState.isOpen || !(tvState.catVideoActive || tvState.catSurgeTimer)) return;
      // If the audio clock started late, wait briefly for the actual sound to finish.
      var a = tvState.audio;
      if (a && a.ctx && a.ctx.state === 'running' && movieSfxAudioEnd > a.ctx.currentTime && Date.now() - started < 2500) {
        movieSfxTimer = setTimeout(finish, Math.max(20, Math.ceil((movieSfxAudioEnd - a.ctx.currentTime) * 1000)));
        return;
      }
      try { setTvAudioPrefs(null, false, true); } catch (err) {}
    }
    movieSfxTimer = setTimeout(finish, MOVIE_SFX_DELAY_MS);
    // Silence the continuous CRT hum now, while the one-shot transition SFX rings out.
    if (tvState.audio && tvState.audio.ctx) {
      try { tvState.audio.humGain.gain.setTargetAtTime(0, tvState.audio.ctx.currentTime, 0.04); } catch (_) {}
    }
  }

  function applyTvAudioPrefs(a, gentle) {
    a = a || tvState.audio;
    if (!a || !a.ctx || !tvAudioPrefs) return;
    try {
      var t = a.ctx.currentTime;
      a.musicGate.gain.setTargetAtTime(tvAudioPrefs.music === 'retro' ? 1 : 0, t, 0.04);
      // 40 ms time constant: smooth fade, essentially silent after 200 ms.
      a.sfxBus.gain.setTargetAtTime(tvAudioPrefs.sfx ? TV_SFX_LEVEL : 0, t, gentle === true ? 0.04 : 0.02);
      a.humGain.gain.setTargetAtTime(tvAudioPrefs.sfx && movieSfxTimer === null ? 0.065 * TV_SFX_LEVEL : 0, t, 0.04);
    } catch (_) {}
  }
  function setTvAudioPrefs(music, sfx, gentle) {
    var prevMusic = tvAudioPrefs.music;
    if (typeof sfx === 'boolean') cancelMovieSfxTimer();
    if (music) tvAudioPrefs.music = music;
    if (typeof sfx === 'boolean') tvAudioPrefs.sfx = sfx;
    try {
      if (tvPianoEnabled()) {
        localStorage.setItem('rtvMusicV2', tvAudioPrefs.music);
        localStorage.setItem('rtvSfxV2', tvAudioPrefs.sfx ? '1' : '0');
      }
    } catch (_) {}
    applyTvAudioPrefs(undefined, gentle === true);
    if (tvState.audio && tvState.audio.resume && tvAudioPrefs.music === 'retro') tvState.audio.resume();
    if (isTrackMusic(tvAudioPrefs.music)) {
      loadTvTrack(tvAudioPrefs.music);
      if (rtvCastState.gcastActive && !tvState.catVideoActive && prevMusic !== tvAudioPrefs.music) {
        rtvCastLoadActive();
      }
    }
    syncTvPiano(true);
    renderTvAudioCtl();
    updateTvMediaSession();
  }
  function stepTvTrack(delta) {
    var idx = 0;
    for (var i = 0; i < TV_MUSIC_TRACKS.length; i++) {
      if (TV_MUSIC_TRACKS[i].id === tvAudioPrefs.music) { idx = i; break; }
    }
    var next = TV_MUSIC_TRACKS[(idx + delta + TV_MUSIC_TRACKS.length) % TV_MUSIC_TRACKS.length];
    if (next) setTvAudioPrefs(next.id);
  }

  var rtvToastTimer = null;
  function showRtvToast(msg) {
    try {
      var el = document.getElementById('rtv-cast-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rtv-cast-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        el.style.cssText = 'position:fixed;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 48px);transform:translateX(-50%);z-index:2147483005;max-width:min(90vw,340px);padding:7px 13px;border-radius:999px;background:rgba(24,15,9,.94);color:#f6e4c4;border:1px solid rgba(214,174,114,.6);box-shadow:0 4px 16px rgba(0,0,0,.5);font:600 12px/1.3 Helvetica,Arial,sans-serif;text-align:center;pointer-events:none;transition:opacity .2s ease';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = '1';
      if (rtvToastTimer) clearTimeout(rtvToastTimer);
      rtvToastTimer = setTimeout(function () { if (el) el.style.opacity = '0'; }, 3000);
    } catch (_) {}
  }

  var TV_MUSIC_STOPS = [
    { id: 'off', short: '0', label: 'OFF', title: 'Off', deg: -125 },
    { id: 'track2', short: '1', label: 'A KISS FROM PARADISE', title: 'A Kiss from Paradise', deg: -75 },
    { id: 'track3', short: '2', label: 'TOMORROW NEVER COMES', title: 'Tomorrow Never Comes', deg: -25 },
    { id: 'track4', short: '3', label: 'STARLIGHT IN YOUR EYES', title: 'Starlight in Your Eyes', deg: 25 },
    { id: 'piano', short: '4', label: 'PIANO 1', title: 'Piano 1', deg: 75 },
    { id: 'retro', short: 'R', label: 'RETRO', title: 'Retro', deg: 125 }
  ];
  function findMusicStop(id) {
    for (var i = 0; i < TV_MUSIC_STOPS.length; i++) {
      if (TV_MUSIC_STOPS[i].id === id) return TV_MUSIC_STOPS[i];
    }
    return TV_MUSIC_STOPS[0];
  }
  function playMusicKnobClick() {
    if (!tvAudioPrefs || !tvAudioPrefs.sfx || tvState.muted || tvState.volume <= 0) return;
    try {
      if (!tvState.audio) tvState.audio = createVintageAudio();
      var a = tvState.audio;
      if (!a || !a.ctx) return;
      if (a.ctx.state === 'suspended') a.ctx.resume().catch(function () {});
      var ctx = a.ctx;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.022);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22 * Math.max(0.15, Math.min(1, tvState.volume)), now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.026);
      osc.connect(g);
      g.connect(tvSfxOut(ctx));
      osc.start(now);
      osc.stop(now + 0.03);
    } catch (_) {}
  }
  function selectTvMusicStop(id, withClick) {
    var st = findMusicStop(id);
    if (!st) return;
    if (withClick) playMusicKnobClick();
    setTvAudioPrefs(st.id);
  }
  function stepTvMusicStop(delta, withClick) {
    var idx = 0;
    for (var i = 0; i < TV_MUSIC_STOPS.length; i++) {
      if (TV_MUSIC_STOPS[i].id === tvAudioPrefs.music) { idx = i; break; }
    }
    var next = TV_MUSIC_STOPS[(idx + delta + TV_MUSIC_STOPS.length) % TV_MUSIC_STOPS.length];
    if (next) selectTvMusicStop(next.id, withClick);
  }

  function renderTvAudioCtl() {
    var m = tvState.modal;
    if (m) {
      var st = findMusicStop(tvAudioPrefs.music);
      var knob = m.querySelector('[data-rtv-music-knob]');
      if (knob) {
        var cap = knob.querySelector('.rtv-music-knob-cap');
        if (cap) {
          // Rotate the shortest way (0 -> 1 keeps turning forward instead of spinning back)
          var prevDeg = typeof tvState.knobDeg === 'number' ? tvState.knobDeg : st.deg;
          var dd = ((st.deg - prevDeg) % 360 + 540) % 360 - 180;
          tvState.knobDeg = prevDeg + dd;
          cap.style.transform = 'rotate(' + tvState.knobDeg + 'deg)';
        }
        knob.setAttribute('aria-label', 'TV Music rotary selector: ' + st.title + '. Click, scroll, or use arrow keys to change.');
        knob.setAttribute('title', 'Music: ' + st.title + ' (click or scroll to turn)');
      }
      var readout = m.querySelector('[data-rtv-music-readout]');
      if (readout && readout.textContent !== st.label) readout.textContent = st.label;
      m.querySelectorAll('[data-rtv-music-stop]').forEach(function (b) {
        var active = b.getAttribute('data-rtv-music-stop') === st.id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      m.querySelectorAll('[data-rtv-sfx]').forEach(function (sb) {
        sb.classList.toggle('is-on', !!tvAudioPrefs.sfx);
        sb.setAttribute('aria-pressed', tvAudioPrefs.sfx ? 'true' : 'false');
        sb.setAttribute('title', 'TV Sound Effects ' + (tvAudioPrefs.sfx ? 'ON' : 'OFF'));
      });
    }
    syncCastButtonsUi();
  }

  // ---- Multi-track audio element & AirPlay / Google Cast / Remote Playback / Media Session ----
  var tvPiano = { el: null, pill: null, blocked: false, timer: null, currentTrack: null };
  var rtvCastState = { airplayAvailable: false, airplayWireless: false, gcastReady: false, gcastActive: false, sdkInjected: false, mediaSessionBound: false };

  function tvPianoEnabled() {
    return true; // music selector, TV SFX toggle and Cast are always on for the Retro TV
  }
  function tvPianoBase() {
    var sc = document.querySelector('script[src*="top-menu.js"]');
    return sc ? sc.src.replace(/top-menu\.js.*$/, '') : '/assets/';
  }
  function tvTrackUrl(track, ext) {
    return tvAbsUrl(tvPianoBase() + 'tv-audio/' + track.slug + '.' + ext) + (track.slug === 'piano-loop' ? '?v=20261227music4' : '');
  }
  function syncCastButtonsUi() {
    var active = !!(rtvCastState.airplayWireless || rtvCastState.gcastActive);
    document.querySelectorAll('[data-rtv-cast],[data-rtv-tv-cast]').forEach(function (b) {
      b.classList.toggle('is-casting', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      var txt = b.querySelector('[data-rtv-cast-txt]');
      if (txt) txt.textContent = active ? 'Casting' : 'Cast';
    });
  }
  function bindAirPlayListeners(el) {
    if (!el || el._rtvAirPlayBound) return;
    el._rtvAirPlayBound = true;
    try {
      el.addEventListener('webkitplaybacktargetavailabilitychanged', function (ev) {
        if (ev && ev.availability === 'available') rtvCastState.airplayAvailable = true;
        syncCastButtonsUi();
      });
      el.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', function () {
        var catVid = tvState.modal ? tvState.modal.querySelector('[data-rtv-cat-video]') : null;
        var aWireless = !!(tvPiano.el && tvPiano.el.webkitCurrentPlaybackTargetIsWireless);
        var vWireless = !!(catVid && catVid.webkitCurrentPlaybackTargetIsWireless);
        rtvCastState.airplayWireless = aWireless || vWireless;
        syncCastButtonsUi();
      });
    } catch (_) {}
  }
  function tvPianoEl() {
    if (tvPiano.el) return tvPiano.el;
    var a = document.createElement('audio');
    a.loop = true;
    a.preload = 'metadata';
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    a.setAttribute('x-webkit-airplay', 'allow');
    try { a.disableRemotePlayback = false; } catch (_) {}
    a.removeAttribute('disableremoteplayback');
    a.setAttribute('data-rtv-piano', '');
    a.style.display = 'none';
    bindAirPlayListeners(a);
    a.addEventListener('play', function () { updateTvMediaSession(); });
    a.addEventListener('pause', function () { updateTvMediaSession(); });
    document.body.appendChild(a);
    tvPiano.el = a;
    loadTvTrack(isTrackMusic(tvAudioPrefs.music) ? tvAudioPrefs.music : 'piano');
    return a;
  }
  function loadTvTrack(trackId) {
    var tr = findTvTrack(trackId) || TV_MUSIC_TRACKS[0];
    var a = tvPiano.el || tvPianoEl();
    if (tvPiano.currentTrack === tr.id && a.src) return a;
    var preferM4a = false;
    try { preferM4a = !!(a.canPlayType && a.canPlayType('audio/mp4; codecs="mp4a.40.2"')); } catch (_) {}
    var url = tvTrackUrl(tr, preferM4a ? 'm4a' : 'mp3');
    tvPiano.currentTrack = tr.id;
    a.src = url;
    try { a.load(); } catch (_) {}
    return a;
  }
  function tvPianoShouldPlay() {
    return isTrackMusic(tvAudioPrefs.music) && tvState.isOpen && !tvState.catVideoActive && !tvState.catSurgeTimer && !rtvCastState.gcastActive;
  }
  function wakeAllTvSound() {
    var webAudioP = wakeTvAudio();
    var pianoP = Promise.resolve(true);
    if (tvPianoShouldPlay()) {
      tvPiano.blocked = false;
      var a = tvPianoEl();
      if (isTrackMusic(tvAudioPrefs.music)) loadTvTrack(tvAudioPrefs.music);
      a.volume = Math.max(0, Math.min(1, tvState.volume));
      a.muted = tvState.muted || tvState.volume <= 0;
      if (a.paused) {
        try {
          var playRes = a.play();
          if (playRes && typeof playRes.then === 'function') {
            pianoP = playRes.then(function () { tvPiano.blocked = false; updateTvMediaSession(); return true; }, function () { tvPiano.blocked = true; return false; });
          } else {
            pianoP = Promise.resolve(!a.paused);
          }
        } catch (_) { pianoP = Promise.resolve(false); }
      }
    }
    return Promise.all([Promise.resolve(webAudioP), pianoP]).then(function (res) {
      var audioOk = !!res[0];
      var pianoOk = !!res[1];
      return tvPianoShouldPlay() ? pianoOk : audioOk;
    });
  }
  function tvPianoPill(show) {
    if (!show) {
      if (rtvUnlock.pill && !tvState.catVideoActive && tvAudioRunning()) clearRtvUnlock();
      return;
    }
    if (!tvState.isOpen || tvState.catVideoActive) return;
    if (rtvUnlock.pill) return; // Never show a second Tap for sound pill
    showRtvUnlock('🔊 Tap for sound', false, wakeAllTvSound);
  }
  function syncTvPiano(fromGesture) {
    if (!tvPiano.el && !isTrackMusic(tvAudioPrefs.music)) return;
    var a = tvPianoEl();
    if (isTrackMusic(tvAudioPrefs.music)) loadTvTrack(tvAudioPrefs.music);
    var muted = tvState.muted || tvState.volume <= 0;
    a.volume = Math.max(0, Math.min(1, tvState.volume));
    a.muted = muted;
    if (!tvPianoShouldPlay()) { if (!a.paused) a.pause(); tvPianoPill(false); return; }
    if (!a.paused) { tvPianoPill(false); return; }
    if (tvPiano.blocked && !fromGesture) { tvPianoPill(true); return; }
    var p = a.play();
    if (p && typeof p.then === 'function') {
      p.then(function () { tvPiano.blocked = false; tvPianoPill(false); updateTvMediaSession(); }, function () { tvPiano.blocked = true; if (tvPianoShouldPlay()) tvPianoPill(true); });
    }
  }
  function initTvPiano() {
    if (tvPiano.timer) return;
    if (tvPianoEnabled() || isTrackMusic(tvAudioPrefs.music)) tvPianoEl();
    tvPiano.timer = setInterval(function () { syncTvPiano(false); renderTvAudioCtl(); }, 350);
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (t) {
      document.addEventListener(t, function () { if (tvPianoShouldPlay() && tvPiano.el && tvPiano.el.paused) syncTvPiano(true); }, true);
    });
  }

  function getActiveTvMedia(ensureTrack) {
    var artUrl = tvAbsUrl(tvPianoBase() + 'tv-test-card.jpg');
    var catVid = tvState.modal ? tvState.modal.querySelector('[data-rtv-cat-video]') : null;
    if (tvState.catVideoActive && catVid && (catVid.currentSrc || catVid.src)) {
      var raw = catVid.getAttribute('data-loaded-src') || catVid.currentSrc || catVid.src;
      var title = 'The Cat Routine';
      if (raw.indexOf('zender') !== -1) title = 'Zender TV';
      else if (raw.indexOf('filmdeck') !== -1) title = 'FilmDeck & the MovieIncubator';
      else if (raw.indexOf('gmg-guilds') !== -1) title = 'Ghent Makers Guild';
      var poster = catVid.getAttribute('poster') ? tvAbsUrl(catVid.getAttribute('poster')) : artUrl;
      return {
        kind: 'video',
        title: title,
        artist: 'Chris · Shanti.gent',
        album: 'Shanti Retro TV',
        url: tvAbsUrl(catVid.currentSrc || catVid.src),
        contentType: 'video/mp4',
        artwork: poster,
        el: catVid
      };
    }
    var tr = findTvTrack(tvAudioPrefs.music);
    if (!tr && ensureTrack) {
      setTvAudioPrefs('piano');
      tr = TV_MUSIC_TRACKS[0];
      showRtvToast('Switched to Piano 1 for casting');
    }
    if (!tr) return null;
    var a = loadTvTrack(tr.id);
    return {
      kind: 'audio',
      id: tr.id,
      title: tr.title,
      artist: 'Chris · Shanti.gent',
      album: 'Shanti Retro TV',
      url: tvTrackUrl(tr, 'mp3'),
      contentType: 'audio/mpeg',
      artwork: artUrl,
      el: a
    };
  }

  function updateTvMediaSession() {
    try {
      if (!navigator || !('mediaSession' in navigator)) return;
      if (!tvState.isOpen) {
        navigator.mediaSession.playbackState = 'none';
        return;
      }
      var info = getActiveTvMedia(false);
      if (info && typeof MediaMetadata === 'function') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: info.title,
          artist: info.artist,
          album: info.album,
          artwork: [{ src: info.artwork, sizes: '512x512', type: 'image/jpeg' }]
        });
        navigator.mediaSession.playbackState = (info.el && !info.el.paused) || rtvCastState.gcastActive ? 'playing' : 'paused';
      } else {
        navigator.mediaSession.playbackState = 'none';
      }
      if (!rtvCastState.mediaSessionBound) {
        rtvCastState.mediaSessionBound = true;
        var bind = function (act, fn) { try { navigator.mediaSession.setActionHandler(act, fn); } catch (_) {} };
        bind('play', function () {
          var m = getActiveTvMedia(false);
          if (m && m.el) { var p = m.el.play(); if (p && p.catch) p.catch(function () {}); }
        });
        bind('pause', function () {
          var m = getActiveTvMedia(false);
          if (m && m.el) m.el.pause();
        });
        bind('previoustrack', function () { if (!tvState.catVideoActive) stepTvTrack(-1); });
        bind('nexttrack', function () { if (!tvState.catVideoActive) stepTvTrack(1); });
      }
    } catch (_) {}
  }

  function rtvCastLoadActive() {
    try {
      if (!(window.cast && cast.framework && window.chrome && chrome.cast)) return;
      var ctx = cast.framework.CastContext.getInstance();
      var session = ctx.getCurrentSession();
      if (!session) return;
      var info = getActiveTvMedia(true);
      if (!info) return;
      var mediaInfo = new chrome.cast.media.MediaInfo(info.url, info.contentType);
      if (info.kind === 'video') {
        var vm = new chrome.cast.media.MovieMediaMetadata();
        vm.title = info.title;
        vm.subtitle = info.artist;
        vm.images = [new chrome.cast.Image(info.artwork)];
        mediaInfo.metadata = vm;
      } else {
        var am = new chrome.cast.media.MusicTrackMediaMetadata();
        am.title = info.title;
        am.artist = info.artist;
        am.albumName = info.album;
        am.images = [new chrome.cast.Image(info.artwork)];
        mediaInfo.metadata = am;
      }
      var req = new chrome.cast.media.LoadRequest(mediaInfo);
      req.autoplay = true;
      if (info.el && !isNaN(info.el.currentTime) && info.el.currentTime > 1) {
        req.currentTime = info.el.currentTime;
      }
      if (info.kind === 'audio' && info.el && !info.el.paused) info.el.pause();
      if (info.kind === 'video' && info.el && !info.el.paused) info.el.pause();
      session.loadMedia(req).then(function () {
        showRtvToast('Casting ' + info.title);
        updateTvMediaSession();
      }, function () {
        showRtvToast('Could not load ' + info.title + ' on Cast device');
      });
    } catch (_) {}
  }

  function ensureGCastLoaded() {
    if (rtvCastState.sdkInjected) return;
    rtvCastState.sdkInjected = true;
    var initCast = function (isAvailable) {
      if (!isAvailable || !(window.cast && cast.framework && window.chrome && chrome.cast)) return;
      try {
        var ctx = cast.framework.CastContext.getInstance();
        ctx.setOptions({
          receiverApplicationId: chrome.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
          autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
        });
        rtvCastState.gcastReady = true;
        ctx.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, function (ev) {
          var s = ev && ev.sessionState;
          var SS = cast.framework.SessionState;
          if (s === SS.SESSION_STARTED || s === SS.SESSION_RESUMED) {
            rtvCastState.gcastActive = true;
            syncCastButtonsUi();
            rtvCastLoadActive();
          } else if (s === SS.SESSION_ENDED || s === SS.SESSION_START_FAILED) {
            rtvCastState.gcastActive = false;
            syncCastButtonsUi();
            syncTvPiano(false);
            updateTvMediaSession();
          }
        });
        if (ctx.getCurrentSession()) {
          rtvCastState.gcastActive = true;
          syncCastButtonsUi();
        }
      } catch (_) {}
    };
    if (window.cast && cast.framework && window.chrome && chrome.cast) {
      initCast(true);
      return;
    }
    var prevCb = window.__onGCastApiAvailable;
    window.__onGCastApiAvailable = function (isAvailable) {
      if (typeof prevCb === 'function') { try { prevCb(isAvailable); } catch (_) {} }
      initCast(isAvailable);
    };
    if (!document.getElementById('rtv-gcast-sdk')) {
      var sc = document.createElement('script');
      sc.id = 'rtv-gcast-sdk';
      sc.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
      sc.async = true;
      document.head.appendChild(sc);
    }
  }

  function triggerTvCast(opts) {
    opts = opts || {};
    var info = getActiveTvMedia(true);
    if (!info || !info.el) {
      showRtvToast('Use your browser or device AirPlay/Cast menu to cast');
      return;
    }
    var mediaEl = info.el;
    // 1. Apple AirPlay (iOS / iPadOS / macOS Safari)
    try {
      if (typeof mediaEl.webkitShowPlaybackTargetPicker === 'function') {
        if (info.kind === 'audio' && mediaEl.paused) {
          var ap = mediaEl.play();
          if (ap && ap.catch) ap.catch(function () {});
        }
        mediaEl.webkitShowPlaybackTargetPicker();
        return;
      }
    } catch (_) {}
    // 2. Google Cast (Chrome desktop & Android)
    try {
      if (rtvCastState.gcastReady && window.cast && cast.framework && cast.framework.CastContext) {
        var ctx = cast.framework.CastContext.getInstance();
        if (ctx.getCurrentSession()) {
          rtvCastLoadActive();
          ctx.requestSession().catch(function () {});
          return;
        }
        ctx.requestSession().then(function () {
          rtvCastState.gcastActive = true;
          syncCastButtonsUi();
          rtvCastLoadActive();
        }, function (err) {
          if (err !== 'cancel' && err !== 'session_error') {
            showRtvToast('Use your browser or device AirPlay/Cast menu to cast');
          }
        });
        return;
      }
    } catch (_) {}
    // 3. W3C Remote Playback API fallback
    try {
      if (mediaEl.remote && typeof mediaEl.remote.prompt === 'function') {
        mediaEl.remote.prompt().catch(function () {
          showRtvToast('Use your browser or device AirPlay/Cast menu to cast');
        });
        return;
      }
    } catch (_) {}
    // 4. Helpful fallback toast
    showRtvToast('Use your browser or device AirPlay/Cast menu to cast');
  }

  function exitCatRoutineMode(opts) {
    opts = opts || {};
    if (movieSfxTimer !== null) {
      cancelMovieSfxTimer();
      // Left movie mode before SFX switched off: keep the current SFX state.
      applyTvAudioPrefs();
    }
    clearRtvUnlock();
    filmResetSequence();
    if (tvState.catSurgeTimer) {
      clearTimeout(tvState.catSurgeTimer);
      tvState.catSurgeTimer = null;
    }
    tvState.catVideoActive = false;
    setTimeout(function () { syncTvAudioUi(); updateTvMediaSession(); if (rtvCastState.gcastActive && isTrackMusic(tvAudioPrefs.music)) rtvCastLoadActive(); }, 0);
    var m = tvState.modal;
    if (!m) return;
    m.classList.remove('rtv-film-clean', 'rtv-film-mars');
    var wrap = m.querySelector('[data-rtv-body-wrap]');
    var ant = m.querySelector('[data-rtv-antennas]');
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-cat-layer]');
    var vid = m.querySelector('[data-rtv-cat-video]');
    if (wrap) wrap.classList.remove('is-cat-surge');
    if (ant) ant.classList.remove('is-sparking');
    if (vid) {
      try {
        vid.pause();
        vid.currentTime = 0;
      } catch (_) {}
    }
    if (layer) layer.hidden = true;
    if (screen) screen.classList.remove('is-cat-video');
    syncTvAudioUi();
    if (opts.restoreChannel && tvState.isOpen) {
      drawStaticSnow(160);
      if (tvState.audio) tvState.audio.staticSfx();
      renderTvChannel();
      resetTvAutoAdvance();
    }
  }

  // Autoplay unlock: browsers block sound on direct links until the first tap
  var rtvUnlock = { pill: null, handler: null, swallow: null };
  function clearRtvUnlock() {
    if (rtvUnlock.handler) {
      ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'click', 'keydown'].forEach(function (t) {
        document.removeEventListener(t, rtvUnlock.handler, true);
      });
    }
    if (rtvUnlock.swallow) {
      document.removeEventListener('click', rtvUnlock.swallow, true);
      rtvUnlock.swallow = null;
    }
    if (rtvUnlock.pill && rtvUnlock.pill.parentNode) rtvUnlock.pill.parentNode.removeChild(rtvUnlock.pill);
    rtvUnlock.pill = null;
    rtvUnlock.handler = null;
  }
  function ensureRtvUnlockStyle() {
    if (document.getElementById('rtv-unlock-style')) return;
    var st = document.createElement('style');
    st.id = 'rtv-unlock-style';
    st.textContent = '.rtv-unlock-pill{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:80;' +
      'display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:999px;cursor:pointer;' +
      'font:600 14px/1.1 Georgia,"Times New Roman",serif;letter-spacing:.04em;color:#fff3d6;white-space:nowrap;' +
      'background:rgba(38,24,12,.82);border:1px solid rgba(255,196,110,.85);pointer-events:auto;' +
      'box-shadow:0 0 10px rgba(255,170,70,.65),0 0 24px rgba(255,120,40,.35),inset 0 0 8px rgba(255,200,120,.25);' +
      'text-shadow:0 0 6px rgba(255,190,100,.8);animation:rtvUnlockGlow 1.6s ease-in-out infinite;}' +
      '.rtv-unlock-pill.is-center{top:50%;bottom:auto;transform:translate(-50%,-50%);font-size:16px;padding:11px 20px;}' +
      '@keyframes rtvUnlockGlow{0%,100%{box-shadow:0 0 8px rgba(255,170,70,.55),0 0 18px rgba(255,120,40,.25)}' +
      '50%{box-shadow:0 0 16px rgba(255,190,90,.95),0 0 34px rgba(255,120,40,.5)}}';
    document.head.appendChild(st);
  }
  // onTap() returns true/false or a Promise resolving to true when sound is unlocked
  function showRtvUnlock(label, center, onTap) {
    clearRtvUnlock();
    var m = tvState.modal;
    var screen = m && m.querySelector('[data-rtv-screen]');
    if (!screen) return;
    ensureRtvUnlockStyle();
    var pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'rtv-unlock-pill' + (center ? ' is-center' : '');
    pill.textContent = label;
    pill.setAttribute('aria-label', label);
    screen.appendChild(pill);
    rtvUnlock.pill = pill;
    var EVTS = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'click', 'keydown'];
    var BYPASS_SEL = '[data-rtv-joke-btn],[data-rtv-prev],[data-rtv-next],[data-rtv-mch],[data-rtv-close],[data-rtv-cat-back],[data-rtv-cat-link],[data-rtv-cast],[data-rtv-tv-cast],[data-rtv-music-knob],[data-rtv-music-stop],[data-rtv-sfx],[data-rtv-fs],[data-rtv-pong-btn],[data-rtv-breakout-btn],[data-rtv-movie],[data-rtv-mv-prev],[data-rtv-mv-next],[data-rtv-mute],[data-rtv-mvol],[data-rtv-vol]';
    var handler = function (e) {
      if (rtvUnlock.handler !== handler) return;
      var target = e.target;
      var onPill = !!(target && pill.contains(target));
      if (!onPill && target && typeof target.closest === 'function' && target.closest(BYPASS_SEL)) {
        // Never intercept CH+/CH-, Power, Tribe TV, Pong/Breakout, film buttons, or Volume controls
        return;
      }
      var inScreen = !!(target && screen.contains(target));
      // Never preventDefault touch events (iOS would then drop the click); only stop pill events reaching TV controls
      if (onPill) e.stopPropagation();
      if (onPill && e.type === 'click') e.preventDefault();
      // First tap on the screen/video must not pause the movie or toggle anything: swallow its click once (only inside screen!)
      if ((onPill || inScreen) && e.type !== 'click' && e.type !== 'keydown' && !rtvUnlock.swallow) {
        var sw = function (ce) {
          document.removeEventListener('click', sw, true);
          if (rtvUnlock.swallow === sw) rtvUnlock.swallow = null;
          if (ce.target && screen.contains(ce.target) && !(ce.target.closest && ce.target.closest(BYPASS_SEL))) {
            ce.preventDefault();
            ce.stopPropagation();
          }
        };
        rtvUnlock.swallow = sw;
        document.addEventListener('click', sw, true);
        setTimeout(function () { document.removeEventListener('click', sw, true); if (rtvUnlock.swallow === sw) rtvUnlock.swallow = null; }, 500);
      }
      // Retry on every gesture event (iOS only honours touchend/click); no lock, onTap is idempotent
      var res;
      try { res = onTap(); } catch (_) { res = false; }
      var done = function (ok) { if (ok && rtvUnlock.handler === handler) clearRtvUnlock(); };
      if (res && typeof res.then === 'function') res.then(done, function () { done(false); });
      else done(!!res);
    };
    rtvUnlock.handler = handler;
    EVTS.forEach(function (t) {
      document.addEventListener(t, handler, true);
    });
  }
  function wakeTvAudio() {
    if (!tvState.audio) tvState.audio = createVintageAudio();
    setTimeout(syncTestTone, 250);
    var a = tvState.audio;
    if (!a) return Promise.resolve(true);
    var ctx = a.ctx;
    var p = null;
    try {
      if (ctx && ctx.state !== 'running') {
        p = ctx.resume();
        // iOS/Safari unlock: play a 1-sample silent buffer inside the gesture
        var buf = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = buf; src.connect(ctx.destination); src.start(0);
      }
    } catch (_) {}
    a.resume();
    if (tvPianoShouldPlay() && tvPiano.el && tvPiano.el.paused) { tvPiano.blocked = false; syncTvPiano(true); }
    var check = function () { return !ctx || ctx.state === 'running'; };
    // resume() can stay pending forever outside a valid gesture: never wait on it longer than 600ms
    return Promise.race([
      Promise.resolve(p).then(check, check),
      new Promise(function (r) { setTimeout(function () { r(check()); }, 600); })
    ]);
  }
  function tvAudioRunning() {
    if (rtvCastState.gcastActive) return true;
    if (tvPianoShouldPlay()) return !!(tvPiano.el && !tvPiano.el.paused);
    if (tvPiano.el && !tvPiano.el.paused) return true;
    if (tvAudioPrefs && tvAudioPrefs.music === 'off' && !tvAudioPrefs.sfx) return true;
    return !!(tvState.audio && tvState.audio.ctx && tvState.audio.ctx.state === 'running');
  }
  function unmuteCatVideo(vid, restart) {
    wakeTvAudio();
    if (tvState.filmLeadActive) {
      var leadU = filmLayerEls().layer ? filmLayerEls().layer.querySelector('[data-rtv-film-lead]') : null;
      if (leadU) {
        leadU.muted = false;
        leadU.volume = Math.max(0, Math.min(1, tvState.volume));
        if (leadU.paused) { var lup = leadU.play(); if (lup && lup.catch) lup.catch(function () {}); }
      }
    }
    vid.muted = false;
    vid.volume = 1;
    // Never rewind a movie that is already playing; only start from 0 if it never started
    if (restart && vid.paused && vid.currentTime < 0.5) { try { vid.currentTime = 0; } catch (_) {} }
    var p = vid.play();
    if (p && typeof p.then === 'function') return p.then(function () { return !vid.muted; }, function () { return false; });
    return true;
  }

  // ---- Cats ON/OFF switch (above SFX) ----
  var tvCatsOn = true;
  function renderTvCatsCtl() {
    var m = tvState.modal;
    if (!m) return;
    m.querySelectorAll('[data-rtv-cats]').forEach(function (b) {
      b.classList.toggle('is-on', tvCatsOn);
      b.setAttribute('aria-pressed', tvCatsOn ? 'true' : 'false');
      b.setAttribute('title', tvCatsOn ? 'Cat sounds ON (click to mute cat sounds)' : 'Cat sounds OFF (click to turn cat sounds on)');
    });
  }
  function setTvCatsOn(on) {
    tvCatsOn = !!on;
    try { localStorage.setItem('rtvCatsV2', tvCatsOn ? '1' : '0'); } catch (_) {}
    if (!tvCatsOn) {
      stopTvAnimalSound();
    }
    renderTvCatsCtl();
  }
  // ---- Shanti TV studio intro + 3-2-1 countdown leaders, and 3 s test-card outro ----
  // Only The Cat Routine, Ghent Makers Guild and FilmDeck get these.
  // Each movie has one studio intro and one clean 3-2-1 countdown.
  var FILM_STUDIO_INTRO = 'assets/tv-video/shanti-studio-intro.mp4?v=20261227runleft';
  var FILM_LEADER_COUNTDOWN = {
    gmg: 'assets/tv-video/countdown-gmg.mp4?v=20261225c',
    filmdeck: 'assets/tv-video/countdown-filmdeck.mp4?v=20261225c'
  };
  var FILM_OUTRO_MS = 3000;
  function filmLeaderKey(customSrc) {
    var s = String(customSrc || '');
    if (!s) return 'cat';
    if (s.indexOf('gmg-guilds') !== -1) return 'gmg';
    if (s.indexOf('filmdeck') !== -1) return 'filmdeck';
    return '';
  }
  function filmLeaderList(customSrc) {
    // Leaders are stitched into the movie files themselves (one <video>), so the
    // separate overlay sequence stays off and the intro cannot play twice.
    // filmLeaderKey() still marks which movies get the end test card.
    return null;
  }
  function filmLayerEls() {
    var m = tvState.modal;
    if (!m) return {};
    return {
      layer: m.querySelector('[data-rtv-cat-layer]'),
      vid: m.querySelector('[data-rtv-cat-video]'),
      toggle: m.querySelector('[data-rtv-cat-toggle]')
    };
  }
  function filmEnsureLeadVideo() {
    var els = filmLayerEls();
    if (!els.layer) return null;
    var lead = els.layer.querySelector('[data-rtv-film-lead]');
    if (!lead) {
      lead = document.createElement('video');
      lead.className = 'rtv-film-lead';
      lead.setAttribute('data-rtv-film-lead', '');
      lead.setAttribute('playsinline', '');
      lead.setAttribute('webkit-playsinline', '');
      lead.playsInline = true;
      lead.preload = 'auto';
      lead.hidden = true;
      lead.addEventListener('ended', function () { filmLeadEnded(lead); });
      lead.addEventListener('play', function () { if (els.toggle && tvState.filmLeadActive) els.toggle.textContent = 'Pause'; });
      lead.addEventListener('pause', function () {
        if (els.toggle && tvState.filmLeadActive && !lead.ended) els.toggle.textContent = 'Play';
      });
      els.layer.insertBefore(lead, els.layer.firstChild);
    }
    return lead;
  }
  function filmEnsureOutroImg() {
    var els = filmLayerEls();
    if (!els.layer) return null;
    var img = els.layer.querySelector('[data-rtv-film-outro]');
    if (!img) {
      img = document.createElement('img');
      img.className = 'rtv-film-outro';
      img.setAttribute('data-rtv-film-outro', '');
      img.alt = 'SHANTI TV test card';
      img.hidden = true;
      els.layer.appendChild(img);
    }
    return img;
  }
  function filmApplySound(el) {
    if (!el) return;
    el.muted = Boolean(tvState.muted || tvState.volume <= 0);
    el.volume = Math.max(0, Math.min(1, tvState.volume));
  }
  // Called inside the user's tap so iOS lets the leader play with sound later
  function filmPrimeLead(customSrc) {
    if (!filmLeaderList(customSrc)) return;
    var lead = filmEnsureLeadVideo();
    if (!lead) return;
    var src = resolveMenuHref(FILM_STUDIO_INTRO);
    try {
      if (lead.getAttribute('data-loaded-src') !== src) {
        lead.src = src;
        lead.setAttribute('data-loaded-src', src);
        lead.setAttribute('poster', resolveMenuHref(FILM_STUDIO_INTRO.replace(/\.mp4(?:\?.*)?$/i, '.jpg')));
        lead.load();
      }
      filmApplySound(lead);
      var p = lead.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      lead.pause();
    } catch (_) {}
  }
  function filmPreloadNext(url) {
    try {
      var p = tvState.filmPreloader;
      if (!p) {
        p = document.createElement('video');
        p.preload = 'auto';
        p.muted = true;
        p.setAttribute('playsinline', '');
        tvState.filmPreloader = p;
      }
      var abs = /^\//.test(url) ? url : resolveMenuHref(url);
      if (p.getAttribute('data-src') !== abs) {
        p.src = abs;
        p.setAttribute('data-src', abs);
        p.load();
      }
    } catch (_) {}
  }
  function filmLoadLead(lead, url) {
    var abs = resolveMenuHref(url);
    lead.setAttribute('poster', resolveMenuHref(url.replace(/\.mp4(?:\?.*)?$/i, '.jpg')));
    if (lead.getAttribute('data-loaded-src') !== abs) {
      lead.src = abs;
      lead.setAttribute('data-loaded-src', abs);
      lead.load();
    }
    try { lead.currentTime = 0; } catch (_) {}
  }
  function filmPlayLeadClip(index) {
    var seq = tvState.filmSeq;
    var lead = filmEnsureLeadVideo();
    if (!seq || !lead) return;
    var token = seq.token;
    seq.index = index;
    tvState.filmLeadActive = true;
    filmLoadLead(lead, seq.list[index]);
    lead.hidden = false;
    filmApplySound(lead);
    var next = seq.list[index + 1] || seq.movieSrc;
    if (next) filmPreloadNext(next);
    var tryPlay = function (mutedFallback) {
      if (!tvState.filmSeq || tvState.filmSeq.token !== token || !tvState.isOpen) return;
      if (mutedFallback) lead.muted = true;
      var p = lead.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (!tvState.filmSeq || tvState.filmSeq.token !== token) return;
          if (mutedFallback && !(tvState.muted || tvState.volume <= 0)) {
            var els = filmLayerEls();
            showRtvUnlock('\uD83D\uDD0A Tap for sound', false, function () {
              filmApplySound(lead);
              if (tvState.filmLeadActive && lead.paused) { var q = lead.play(); if (q && q.catch) q.catch(function () {}); }
              return true;
            });
          }
        }, function () {
          if (!tvState.filmSeq || tvState.filmSeq.token !== token || !tvState.isOpen) return;
          if (!mutedFallback && !lead.muted) { tryPlay(true); return; }
          // Cannot play the leader at all: skip straight to the movie
          filmFinishLead();
        });
      }
    };
    tryPlay(false);
  }
  function filmLeadEnded(lead) {
    var seq = tvState.filmSeq;
    if (!seq || !tvState.filmLeadActive) return;
    if (seq.index + 1 < seq.list.length) {
      filmPlayLeadClip(seq.index + 1);
    } else {
      filmFinishLead();
    }
  }
  function filmFinishLead() {
    var seq = tvState.filmSeq;
    if (!seq) return;
    tvState.filmLeadActive = false;
    var lead = filmLayerEls().layer ? filmLayerEls().layer.querySelector('[data-rtv-film-lead]') : null;
    var els = filmLayerEls();
    var vid = els.vid;
    if (vid) {
      filmApplySound(vid);
      try { vid.currentTime = 0; } catch (_) {}
      var p = vid.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (els.toggle) els.toggle.textContent = 'Pause';
        }, function () {
          if (!tvState.isOpen || !tvState.catVideoActive) return;
          if (vid.muted || tvState.muted || tvState.volume <= 0) { if (els.toggle) els.toggle.textContent = 'Play'; return; }
          vid.muted = true;
          var q = vid.play();
          if (q && q.catch) q.catch(function () {});
          showRtvUnlock('\uD83D\uDD0A Tap for sound', false, function () { return unmuteCatVideo(vid, false); });
        });
      }
    }
    // Hide the leader only once the movie has a frame, so there is no black flash
    var hide = function () { if (lead && !tvState.filmLeadActive) lead.hidden = true; };
    if (vid && typeof vid.requestVideoFrameCallback === 'function') vid.requestVideoFrameCallback(function () { hide(); });
    else setTimeout(hide, 120);
    setTimeout(hide, 700);
  }
  function filmStartMovieDirect() {
    var els = filmLayerEls();
    var vid = els.vid;
    if (!vid) return;
    filmApplySound(vid);
    try { vid.currentTime = 0; } catch (_) {}
    var p = vid.play();
    if (p && typeof p.catch === 'function') p.catch(function () {});
  }
  // Outro: retro analog SHANTI TV test card + soft 1 kHz tone for 3 s
  function filmStopOutroTone() {
    var t = tvState.filmOutroTone;
    if (!t) return;
    tvState.filmOutroTone = null;
    try { t.gain.gain.cancelScheduledValues(t.ctx.currentTime); } catch (_) {}
    try { t.gain.gain.setTargetAtTime(0, t.ctx.currentTime, 0.03); } catch (_) {}
    setTimeout(function () { try { t.osc.stop(); } catch (_) {} try { t.osc.disconnect(); t.gain.disconnect(); } catch (_) {} }, 200);
  }
  function filmSyncOutroTone() {
    var t = tvState.filmOutroTone;
    if (!t) return;
    var silent = Boolean(tvState.muted || tvState.volume <= 0 || !tvState.isOpen);
    try { t.gain.gain.setTargetAtTime(silent ? 0 : 0.06 * TV_SFX_LEVEL * Math.max(0, Math.min(1, tvState.volume)), t.ctx.currentTime, 0.05); } catch (_) {}
  }
  function filmStartOutroTone() {
    filmStopOutroTone();
    var ctx = (tvState.audio && tvState.audio.ctx) || null;
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 1000;
      var g = ctx.createGain();
      g.gain.value = 0;
      osc.connect(g); g.connect(ctx.destination); // movies switch SFX off, so bypass the SFX bus
      osc.start();
      tvState.filmOutroTone = { ctx: ctx, osc: osc, gain: g };
      if (ctx.state === 'suspended') { try { ctx.resume().catch(function () {}); } catch (_) {} }
      filmSyncOutroTone();
    } catch (_) {}
  }
  function filmHideOutro() {
    if (tvState.filmOutroTimer) { clearTimeout(tvState.filmOutroTimer); tvState.filmOutroTimer = null; }
    filmStopOutroTone();
    tvState.filmOutroActive = false;
    var layer = filmLayerEls().layer;
    var img = layer ? layer.querySelector('[data-rtv-film-outro]') : null;
    if (img) img.hidden = true;
  }
  function filmShowOutro() {
    var img = filmEnsureOutroImg();
    if (!img) return;
    img.src = resolveMenuHref('assets/tv-test-card.jpg?v=20261221zb');
    img.hidden = false;
    tvState.filmOutroActive = true;
    filmStartOutroTone();
    if (tvState.filmOutroTimer) clearTimeout(tvState.filmOutroTimer);
    tvState.filmOutroTimer = setTimeout(function () {
      tvState.filmOutroTimer = null;
      filmStopOutroTone();
      // The test card stays on screen (silent) until another channel, Replay or Power
    }, FILM_OUTRO_MS);
  }
  function filmOnMovieEnded() {
    if (!tvState.catVideoActive || !tvState.isOpen) return;
    if (!filmLeaderKey(tvState.catCustomSrc || '')) return;
    if (tvState.filmLeadActive) return;
    filmShowOutro();
  }
  // Full reset of leaders + outro (channel switch, power off, other movie, games)
  function filmResetSequence() {
    tvState.filmSeqToken = (tvState.filmSeqToken || 0) + 1;
    tvState.filmSeq = null;
    tvState.filmLeadActive = false;
    var layer = filmLayerEls().layer;
    var lead = layer ? layer.querySelector('[data-rtv-film-lead]') : null;
    if (lead) {
      try { lead.pause(); } catch (_) {}
      lead.hidden = true;
      try { lead.currentTime = 0; } catch (_) {}
    }
    filmHideOutro();
  }
  function filmRestartSequence() {
    var els = filmLayerEls();
    filmHideOutro();
    var list = filmLeaderList(tvState.catCustomSrc || '');
    if (!list) { filmStartMovieDirect(); return; }
    tvState.filmSeqToken = (tvState.filmSeqToken || 0) + 1;
    tvState.filmSeq = { token: tvState.filmSeqToken, list: list, index: 0, movieSrc: els.vid ? els.vid.getAttribute('data-loaded-src') : '' };
    if (els.vid) { try { els.vid.pause(); els.vid.currentTime = 0; } catch (_) {} }
    filmPlayLeadClip(0);
  }

  function triggerCatRoutineEasterEgg(customSrc) {
    // Restart any pending SFX switch-off when changing movies.
    cancelMovieSfxTimer();
    if (typeof customSrc !== 'string') customSrc = '';
    tvState.catCustomSrc = customSrc;
    filmResetSequence();
    filmPrimeLead(customSrc);
    if (tvState.pongActive) exitPongMode({ restoreChannel: false });
    if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: false });
    clearRtvUnlock();
    if (tvState.modal) tvState.modal.classList.toggle('rtv-film-mars', customSrc.indexOf('zender') !== -1);
    var m = tvState.modal;
    if (!m || !tvState.isOpen) return;
    if (tvState.catSurgeTimer) {
      clearTimeout(tvState.catSurgeTimer);
      tvState.catSurgeTimer = null;
    }
    if (tvState.autoTimer) {
      clearInterval(tvState.autoTimer);
      tvState.autoTimer = null;
    }
    stopTvAnimalSound();

    if (!tvState.audio) tvState.audio = createVintageAudio();
    if (tvState.audio) tvState.audio.resume();
    // Movies play with SFX off (one-shot; user can switch SFX back on).
    // Let the transition static and sparks finish before switching SFX off.
    scheduleMovieSfxOff();

    var wrap = m.querySelector('[data-rtv-body-wrap]');
    var ant = m.querySelector('[data-rtv-antennas]');
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-cat-layer]');
    var vid = m.querySelector('[data-rtv-cat-video]');
    var catLink = m.querySelector('[data-rtv-cat-link]');
    var toggleBtn = m.querySelector('[data-rtv-cat-toggle]');

    // movie link href is synced by mvSyncLink

    // Map each TV film to its crisp JPEG poster so iOS Safari never shows a black screen
    var rawSrc = customSrc || 'assets/tv-video/cat-routine-tv.mp4?v=20261227runleft';
    var targetSrc = resolveMenuHref(rawSrc);
    var posterPath = rawSrc.replace(/\.mp4(?:\?.*)?$/i, '.jpg?v=20261221p');
    // Stitched movies open on the Shanti Productions intro, so use that poster.
    if (filmLeaderKey(customSrc)) posterPath = 'assets/tv-video/shanti-studio-intro.jpg?v=20261226cat';
    var posterSrc = resolveMenuHref(posterPath);
    if (vid) {
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.setAttribute('x-webkit-airplay', 'allow');
      try { vid.disableRemotePlayback = false; } catch (e) {}
      vid.setAttribute('poster', posterSrc);
      if (!vid.getAttribute('data-loaded-src') || vid.getAttribute('data-loaded-src') !== targetSrc) {
        vid.src = targetSrc;
        vid.setAttribute('data-loaded-src', targetSrc);
        vid.load();
      }
      // Synchronously unlock unmuted playback on iOS Safari inside the user tap gesture (zero audio during 1s surge)
      var wantSound = !Boolean(tvState.muted || tvState.volume <= 0);
      try {
        vid.muted = !wantSound;
        var primeP = vid.play();
        if (primeP && typeof primeP.catch === 'function') primeP.catch(function () {});
        vid.pause();
      } catch (_) {}
    }

    // Pause any currently showing video layer during the 1s electric surge
    if (layer) layer.hidden = true;
    if (screen) screen.classList.remove('is-cat-video');
    tvState.catVideoActive = false;
    setTimeout(function () { syncTvAudioUi(); }, 0);

    // 1-second wild electric sparks + vigorous TV shake
    if (wrap) {
      wrap.classList.remove('is-cat-surge');
      void wrap.offsetWidth;
      wrap.classList.add('is-cat-surge');
    }
    if (ant) {
      ant.classList.remove('is-sparking');
      void ant.offsetWidth;
      ant.classList.add('is-sparking');
    }
    drawStaticSnow(980);
    if (tvState.audio && typeof tvState.audio.catSurgeSfx === 'function') {
      movieSfxAudioEnd = tvState.audio.catSurgeSfx() || 0;
    }

    tvState.catSurgeTimer = setTimeout(function () {
      tvState.catSurgeTimer = null;
      if (wrap) wrap.classList.remove('is-cat-surge');
      if (ant) ant.classList.remove('is-sparking');
      if (!tvState.isOpen) return;

      tvState.catVideoActive = true;
      if (screen) screen.classList.add('is-cat-video');
      if (layer) layer.hidden = false;
      syncTvAudioUi();
      updateTvMediaSession();
      if (rtvCastState.gcastActive) { rtvCastLoadActive(); return; }

      var filmLeads = filmLeaderList(customSrc);
      if (filmLeads && vid) {
        tvState.filmSeqToken = (tvState.filmSeqToken || 0) + 1;
        tvState.filmSeq = { token: tvState.filmSeqToken, list: filmLeads, index: 0, movieSrc: targetSrc };
        try { vid.pause(); vid.currentTime = 0; } catch (_) {}
        filmPlayLeadClip(0);
        return;
      }

      if (vid) {
        var effectiveMuted = Boolean(tvState.muted || tvState.volume <= 0);
        var fallbackToMutedOrPoster = function () {
          if (!tvState.catVideoActive || !tvState.isOpen) return;
          if (effectiveMuted) { if (toggleBtn) toggleBtn.textContent = 'Play'; return; }
          // Unmuted playback blocked (direct link or iOS setTimeout gesture loss):
          // play muted immediately so the video is visible, and offer glowing Tap for sound pill (never restarts!)
          vid.muted = true;
          var mp = vid.play();
          var showPlay = function () {
            if (toggleBtn) toggleBtn.textContent = 'Play';
            if (!tvState.catVideoActive || !tvState.isOpen) return;
            showRtvUnlock('\u25B6 Tap to play with sound', true, function () { return unmuteCatVideo(vid, true); });
          };
          if (mp && typeof mp.then === 'function') {
            mp.then(function () {
              if (!tvState.catVideoActive || !tvState.isOpen) return;
              if (toggleBtn) toggleBtn.textContent = 'Pause';
              showRtvUnlock('\uD83D\uDD0A Tap for sound', false, function () { return unmuteCatVideo(vid, false); });
            }, showPlay);
          } else showPlay();
        };
        try { vid.currentTime = 0; } catch (_) {}
        vid.muted = effectiveMuted;
        vid.volume = Math.max(0, Math.min(1, tvState.volume));
        var playP = vid.play();
        if (playP && typeof playP.then === 'function') {
          playP.then(function () {
            if (!tvState.catVideoActive || !tvState.isOpen) return;
            if (toggleBtn) toggleBtn.textContent = 'Pause';
            // iOS Safari can silently pause or re-mute a video unmuted outside a synchronous gesture; verify after 180ms
            if (!effectiveMuted) {
              setTimeout(function () {
                if (!tvState.catVideoActive || !tvState.isOpen) return;
                if (vid.paused || vid.muted) fallbackToMutedOrPoster();
              }, 180);
            }
          }, fallbackToMutedOrPoster);
        }
      }
    }, 1000);
    // Stop background TV music and the test tone immediately for movie mode.
    syncTvPiano(false);
    syncTestTone();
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


  var TV_ANIMAL_META = {
    kitty: { label: 'KITTY', img: 'assets/tv-animals/kitty.jpg', sound: 'assets/tv-sounds/kitty.mp3', warn: false },
    cat: { label: 'CAT', img: 'assets/tv-animals/cat.jpg', sound: null, warn: false },
    lynx: { label: 'LYNX', img: 'assets/tv-animals/lynx.jpg', sound: 'assets/tv-sounds/lynx.mp3', warn: false },
    puma: { label: 'PUMA', img: 'assets/tv-animals/puma.jpg', sound: 'assets/tv-sounds/puma.mp3', warn: false },
    jaguar: { label: 'JAGUAR', img: 'assets/tv-animals/jaguar.jpg', sound: 'assets/tv-sounds/jaguar.mp3', warn: false },
    tiger: { label: 'TIGER', img: 'assets/tv-animals/tiger.jpg', sound: 'assets/tv-sounds/tiger.mp3', warn: false },
    lion: { label: 'LION', img: 'assets/tv-animals/lion.jpg', sound: 'assets/tv-sounds/lion.mp3', warn: false },
    not_a_cat_person: { label: 'WEREWOLF', img: 'assets/tv-animals/werewolf.jpg', sound: 'assets/tv-sounds/werewolf.mp3', warn: true }
  };
  var TV_CAT_POOL = [
    'assets/tv-sounds/cat-1.mp3',
    'assets/tv-sounds/cat-2.mp3',
    'assets/tv-sounds/cat-3.mp3',
    'assets/tv-sounds/cat-4.mp3'
  ];

  function stopTvAnimalSound() {
    if (tvState.animalAudio) {
      try {
        tvState.animalAudio.pause();
        tvState.animalAudio.currentTime = 0;
      } catch (_) {}
      tvState.animalAudio = null;
    }
  }

  function playTvAnimalSound(felineKey) {
    stopTvAnimalSound();
    if (!tvCatsOn) return;
    if (!tvState.isOpen || tvState.muted || tvState.volume <= 0) return;
    var key = (felineKey && TV_ANIMAL_META[felineKey]) ? felineKey : 'cat';
    var relPath;
    if (key === 'cat') {
      var nextIdx = (tvState.lastCatIdx + 1 + Math.floor(Math.random() * (TV_CAT_POOL.length - 1))) % TV_CAT_POOL.length;
      if (nextIdx === tvState.lastCatIdx) nextIdx = (tvState.lastCatIdx + 1) % TV_CAT_POOL.length;
      tvState.lastCatIdx = nextIdx;
      relPath = TV_CAT_POOL[nextIdx];
    } else {
      relPath = TV_ANIMAL_META[key].sound;
    }
    try {
      var audio = new Audio(resolveMenuHref(relPath));
      audio.volume = Math.max(0, Math.min(1, tvState.volume * (key === 'not_a_cat_person' ? 0.95 : 0.85) * TV_CAT_LEVEL));
      tvState.animalAudio = audio;
      var p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (_) {}
  }

  function rotateAnimalDial(felineKey, isProfile, withSound) {
    var m = tvState.modal;
    if (!m) return;
    var pod = m.querySelector('[data-rtv-dial-pod]');
    var wheel = m.querySelector('[data-rtv-dial-wheel]');
    var img = m.querySelector('[data-rtv-dial-img]');
    var plate = m.querySelector('[data-rtv-dial-plate]');
    if (!wheel || !img || !plate) return;

    var key = (felineKey && TV_ANIMAL_META[felineKey]) ? felineKey : 'cat';
    var meta = TV_ANIMAL_META[key];
    if (pod) pod.classList.toggle('is-werewolf', Boolean(isProfile && meta.warn));

    tvState.dialAngle += 360;
    wheel.style.transform = 'rotate(' + tvState.dialAngle + 'deg)';
    img.src = resolveMenuHref(meta.img);
    img.alt = meta.label;
    plate.textContent = isProfile ? meta.label : 'SHANTI';

    if (withSound && tvState.audio && typeof tvState.audio.dialRotateSfx === 'function') {
      tvState.audio.dialRotateSfx();
    }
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

    var screenEl = m.querySelector('[data-rtv-screen]');
    var warnEl = m.querySelector('[data-rtv-cat-warning]');
    var isNonCat = Boolean(ch.kind === 'profile' && ch.favorite_feline === 'not_a_cat_person');
    if (warnEl) warnEl.hidden = !isNonCat;
    if (screenEl) screenEl.classList.toggle('is-werewolf-alert', isNonCat);

    if (ch.kind === 'profile') {
      rotateAnimalDial(ch.favorite_feline || 'cat', true, true);
      setTimeout(function () {
        if (tvState.isOpen) playTvAnimalSound(ch.favorite_feline || 'cat');
      }, 240);
    } else {
      stopTvAnimalSound();
      rotateAnimalDial('cat', false, false);
    }

    if (!stageEl) return;
    stageEl.innerHTML = '';
    stageEl.classList.toggle('is-team', Boolean(ch.team));
    if (screenEl) screenEl.classList.toggle('is-team-ch', Boolean(ch.team));
    if (screenEl) screenEl.classList.toggle('is-test-card', ch.kind === 'test');
    if (ch.kind === 'test') {
      ensureTestCardCss();
      var tc = document.createElement('img');
      tc.className = 'rtv-test-card-img';
      tc.src = ch.photo;
      tc.alt = 'SHANTI TV test card';
      stageEl.appendChild(tc);
      syncTvAudioUi();
      if (typeof tvState.syncAutoWobble === 'function') tvState.syncAutoWobble(false);
      return;
    }
    syncTvAudioUi();
    if (typeof tvState.syncAutoWobble === 'function') tvState.syncAutoWobble(false);

    if (ch.kind === 'profile' && ch.team) {
      renderTeamBroadcast(stageEl, ch, numStr);
      renderTeamChannelStrip();
      return;
    }
    renderTeamChannelStrip();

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
    if (tvState.teamHold) return;
    // Every channel (profiles, SHANTI TV test screen, news) shows 3.5s
    var dwell = 3500;
    tvState.autoTimer = setInterval(function () {
      if (!tvState.isOpen) return;
      switchTvChannel(1, { gentle: true });
    }, dwell);
  }

  function switchTvChannel(delta, opts) {
    if (!tvState.channels.length) return;
    opts = opts || {};
    if (tvState.pongActive) {
      exitPongMode({ restoreChannel: false });
    }
    if (tvState.breakoutActive) {
      exitBreakoutMode({ restoreChannel: false });
    }
    if (tvState.catfishActive) {
      exitCatfishMode({ restoreChannel: false });
    }
    if (tvState.catVideoActive || tvState.catSurgeTimer) {
      exitCatRoutineMode({ restoreChannel: false });
    }
    tvState.teamHold = false;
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

var introTvReturnFocus = null;
  function openRetroTv() {
    cancelMovieSfxTimer();
    setMenuOpen(false);
    if (!tvState.channels.length) {
      tvState.channels = buildTeamTvChannels(buildTeamChannelsFromProfiles(TV_TEAM_STATIC, true));
    }
    loadTribeTvProfiles();
    var m = ensureRetroTvModal();
    tvState.isOpen = true;
    ensureGCastLoaded();
    initTvPiano();
    updateTvMediaSession();
    if (typeof tvState.restartGag === 'function') tvState.restartGag();
    m.hidden = false;

    if (!tvState.audio) {
      tvState.audio = createVintageAudio();
    }
    if (tvState.audio) {
      tvState.audio.resume();
    }
    setTvAudioPrefs('track4', true);
    if (typeof setTvCatsOn === 'function') setTvCatsOn(true);
    syncTvAudioUi();
    drawStaticSnow(200);
    if (tvState.audio) tvState.audio.staticSfx();
    renderTvChannel();
    resetTvAutoAdvance();
    setTimeout(function () { triggerAntennaSpark(true); }, 650);
    scheduleNextSpark();
  }

  function closeRetroTv() {
    cancelMovieSfxTimer();
    tvState.isOpen = false;
    syncTvPiano(false);
    updateTvMediaSession();
    syncTestTone();
    if (window.history && history.replaceState) {
      try {
        var sp = new URLSearchParams(location.search);
        var hadQ = sp.has('tv');
        var hadH = (location.hash || '').toLowerCase().indexOf('#tv') === 0;
        if (hadQ || hadH) {
          sp.delete('tv');
          var qs = sp.toString();
          history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + (hadH ? '' : location.hash));
        }
      } catch (_) {}
    }
    if (typeof tvState.cancelGag === 'function') tvState.cancelGag();
    if (typeof tvState.clearWeather === 'function') tvState.clearWeather();
    exitPongMode({ restoreChannel: false });
    exitBreakoutMode({ restoreChannel: false });
    exitCatfishMode({ restoreChannel: false });
    exitCatRoutineMode({ restoreChannel: false });
    if (tvState.modal) tvState.modal.hidden = true;
    if (tvState.autoTimer) { clearInterval(tvState.autoTimer); tvState.autoTimer = null; }
    if (tvState.sparkTimer) { clearTimeout(tvState.sparkTimer); tvState.sparkTimer = null; }
    if (tvState.staticTimer) { clearTimeout(tvState.staticTimer); tvState.staticTimer = null; }
    stopTvAnimalSound();
    if (tvState.audio) tvState.audio.suspend();
    clearRtvUnlock();
    if (introTvReturnFocus) {
      var focusBack = introTvReturnFocus;
      introTvReturnFocus = null;
      if (tvState.modal) {
        tvState.modal.querySelectorAll('video, audio').forEach(function (media) {
          try { media.pause(); } catch (_) {}
        });
      }
      if (focusBack.isConnected) {
        try { focusBack.focus({ preventScroll: true }); } catch (_) {}
      }
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!tvState.isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeRetroTv();
    } else if (tvState.pongActive && (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      pongState.keys.up = true;
    } else if (tvState.pongActive && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      pongState.keys.down = true;
    } else if (tvState.pongActive && pongState.winner && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      wakeTvAudio();
      resetPongGame();
    } else if (tvState.breakoutActive && (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')) {
      e.preventDefault();
      breakoutState.keys.left = true;
    } else if (tvState.breakoutActive && (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')) {
      e.preventDefault();
      breakoutState.keys.right = true;
    } else if (tvState.breakoutActive && breakoutState.gameOver && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      wakeTvAudio();
      resetBreakoutGame();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchTvChannel(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchTvChannel(1);
    }
  });
  document.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') pongState.keys.up = false;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') pongState.keys.down = false;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') breakoutState.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') breakoutState.keys.right = false;
  });

  function mountMiniTv() {
    if (!nav) return;
    var leftGroup = nav.querySelector('.top-bar-left');
    if (!leftGroup || leftGroup.querySelector('[data-shanti-tv]')) return;
    var newsTarget = leftGroup.querySelector('[data-top-cat-btn]');

    var tvBtn = document.createElement('button');
    tvBtn.type = 'button';
    tvBtn.className = 'shanti-tv';
    tvBtn.setAttribute('data-shanti-tv', '1');
    tvBtn.setAttribute('aria-label', 'Open Shanti Retro TV — Tribe Profiles & Latest News');
    tvBtn.setAttribute('title', 'Open Shanti Retro TV');

    tvBtn.innerHTML = [
      '<svg class="ico-tv" viewBox="0 0 58 50" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">',
      '<defs>',
      '<linearGradient id="shanti-tv-screen-glow" x1="0.1" y1="0" x2="0.9" y2="1">',
      '<stop offset="0" stop-color="#fff8ea"/>',
      '<stop offset=".6" stop-color="#ffe6bd"/>',
      '<stop offset="1" stop-color="#f6c98a"/>',
      '</linearGradient>',
      '</defs>',
      '<path d="M21.2 2.6 L33.0 12.4 L47.6 3.2" stroke="#4a3525" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
      '<!-- left cabinet side -->',
      '<path d="M3.6 18.2 L13.8 14.2 L13.8 40.5 L3.6 43.6 Z" fill="#3a291d"/>',
      '<!-- subtle side seam so the thickness reads -->',
      '<path d="M6.2 20.4 L11.4 18.3 L11.4 38.6 L6.2 40.4 Z" fill="#332418" opacity=".55"/>',
      '<!-- front -->',
      '<path d="M13.8 14.2 L54.8 15.8 Q57.0 15.9 56.9 18.1 L56.6 37.0 Q56.5 39.1 54.3 39.2 L13.8 40.5 Z" fill="#4a3525"/>',
      '<path d="M13.8 14.2 L13.8 40.5" stroke="#2c1e15" stroke-width=".7" opacity=".55"/>',
      '<path d="M16.0 16.4 L52.9 17.8 Q54.6 17.9 54.55 19.5 L54.3 35.5 Q54.25 37.0 52.6 37.1 L16.0 38.3 Z" fill="none" stroke="#fbf6ee" stroke-width="1.15" stroke-linejoin="round"/>',
      '<path class="tv-screen-glow" d="M19.6 19.7 C23.8 19.0 33.4 19.1 36.8 19.9 C38.2 20.2 38.9 21.1 39.1 22.5 C39.6 25.5 39.5 30.7 38.9 33.4 C38.6 34.7 37.8 35.3 36.4 35.5 C32.4 36.0 23.0 35.9 19.4 35.3 C18.0 35.1 17.3 34.3 17.1 33.1 C16.6 30.3 16.7 25.1 17.3 22.2 C17.6 20.7 18.3 20.0 19.6 19.7 Z" fill="url(#shanti-tv-screen-glow)"/>',
      '<path d="M19.6 19.7 C23.8 19.0 33.4 19.1 36.8 19.9 C38.2 20.2 38.9 21.1 39.1 22.5 C39.6 25.5 39.5 30.7 38.9 33.4 C38.6 34.7 37.8 35.3 36.4 35.5 C32.4 36.0 23.0 35.9 19.4 35.3 C18.0 35.1 17.3 34.3 17.1 33.1 C16.6 30.3 16.7 25.1 17.3 22.2 C17.6 20.7 18.3 20.0 19.6 19.7 Z" fill="none" stroke="#fbf6ee" stroke-width="1.15"/>',
      '<path d="M20.0 21.6 C23.0 20.8 27.4 20.8 30.0 21.3" stroke="#fffdf8" stroke-width="1.0" stroke-linecap="round"/>',
      '<circle cx="47.8" cy="22.5" r="3.55" fill="none" stroke="#fbf6ee" stroke-width="1.15"/>',
      '<circle cx="47.8" cy="22.5" r="1.45" fill="#fbf6ee"/>',
      '<rect x="43.7" y="27.4" width="8.3" height="5.0" rx=".7" fill="none" stroke="#fbf6ee" stroke-width="1.0"/>',
      '<path d="M44.8 28.7 H50.9 M44.8 29.9 H50.9 M44.8 31.1 H50.9" stroke="#fbf6ee" stroke-width=".8" stroke-linecap="round"/>',
      '<rect x="43.7" y="33.4" width="8.3" height="2.35" rx=".5" fill="none" stroke="#fbf6ee" stroke-width=".95"/>',
      '<path d="M6.8 42.4 L5.4 46.5 L8.6 46.5 L9.6 41.6 Z" fill="#3a291d"/>',
      '<path d="M18.8 40.4 L16.6 46.1 L20.4 46.1 L22.2 40.3 Z" fill="#4a3525"/>',
      '<path d="M49.2 39.4 L51.6 45.0 L47.8 45.0 L46.2 39.5 Z" fill="#4a3525"/>',
      '</svg>'
    ].join('');
    var screen = null;
    tvBtn.addEventListener('click', function (e) {
      e.preventDefault();
      openRetroTv();
    });

    // Direct links: #tv, #tv=cat|zender|launch, ?tv=1|true|cat|zender|launch
    function tvLinkRequest() {
      var h = (location.hash || '').toLowerCase();
      var q = '';
      try { q = (new URLSearchParams(location.search).get('tv') || '').toLowerCase(); } catch (_) {}
      if (h === '#tv') return 'open';
      if (h.indexOf('#tv=') === 0) { var hs = h.slice(4); if (hs === 'launch') return 'zender'; if (hs && ['cat', 'zender', 'filmdeck', 'gmg', 'test', 'pong', 'breakout', 'catfish'].indexOf(hs) === -1 && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(hs)) return 'team:' + hs; return hs || 'open'; }
      if (q === '1' || q === 'true') return 'open';
      if (q === 'launch') return 'zender';
      if (q === 'cat' || q === 'zender' || q === 'filmdeck' || q === 'gmg' || q === 'test' || q === 'pong' || q === 'breakout' || q === 'catfish') return q;
      if (q && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(q)) return 'team:' + q;
      if (q) return 'open';
      return '';
    }
    function openTvFromLink() {
      var req = tvLinkRequest();
      if (!req || tvState.isOpen) return;
      openRetroTv();
      if (req.indexOf('team:') === 0) {
        tvTeamPendingSlug = req.slice(5);
        if (TV_TEAM_TEST_SLUGS[tvTeamPendingSlug]) tvTeamPendingSlug = '';
        applyPendingTeamSlug();
        setTimeout(function () {
          if (!tvState.isOpen || tvAudioRunning()) return;
          showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 300);
        return;
      }
      var clips = { cat: '', zender: 'assets/tv-video/zender-tv.mp4?v=20261221zb', filmdeck: 'assets/tv-video/filmdeck-forest-tv.mp4?v=20261227runleft', gmg: 'assets/tv-video/gmg-guilds-tv.mp4?v=20261227runleft' };
      if (req === 'catfish') {
        setTimeout(function () {
          if (!tvState.isOpen) return;
          enterCatfishMode();
          if (!tvAudioRunning()) showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 260);
      } else if (req === 'breakout') {
        setTimeout(function () {
          if (!tvState.isOpen) return;
          enterBreakoutMode();
          if (!tvAudioRunning()) showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 260);
      } else if (req === 'pong') {
        setTimeout(function () {
          if (!tvState.isOpen) return;
          enterPongMode();
          if (!tvAudioRunning()) showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 260);
      } else if (req === 'test') {
        setTimeout(function () {
          var ti = tvTestIndex();
          if (!tvState.isOpen || ti < 0) return;
          tvState.chIndex = ti;
          renderTvChannel();
          if (!tvAudioRunning()) showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 300);
      } else if (Object.prototype.hasOwnProperty.call(clips, req)) {
        setTimeout(function () { if (tvState.isOpen) triggerCatRoutineEasterEgg(clips[req]); }, 700);
      } else {
        // Direct TV: AudioContext is suspended without a prior gesture -> tap-for-sound pill
        setTimeout(function () {
          if (!tvState.isOpen || tvState.catVideoActive || tvState.catSurgeTimer || tvAudioRunning()) return;
          showRtvUnlock('\uD83D\uDD0A Tap for sound', false, wakeTvAudio);
        }, 300);
      }
    }
    setTimeout(openTvFromLink, 60);
    window.addEventListener('hashchange', openTvFromLink);

    if (newsTarget) {
      leftGroup.insertBefore(tvBtn, newsTarget);
    } else {
      leftGroup.appendChild(tvBtn);
    }

    tvState.btn = tvBtn;
    tvState.screen = screen;
    tvState.channels = buildTeamTvChannels(buildTeamChannelsFromProfiles(TV_TEAM_STATIC, true));
    renderMiniTvSlides(buildDefaultTvSlides());
  }

  var TV_FELINE_ORDER = ['lion', 'tiger', 'jaguar', 'lynx', 'puma', 'cat', 'kitty'];
  var TV_FELINE_BY_SLUG = { tim: 'kitty', chris: 'lion', sander: 'lynx', iris: 'puma', igor: 'cat', nancy: 'tiger', tinai: 'puma' };
  function tvFallbackFeline(slug, idx) {
    var key = String(slug || '').toLowerCase();
    if (TV_FELINE_BY_SLUG[key]) return TV_FELINE_BY_SLUG[key];
    return TV_FELINE_ORDER[(idx || 0) % TV_FELINE_ORDER.length];
  }


  // =========================================================================
  // Team channels: every Shanti team member is a tunable Shanti TV channel.
  // Static fallback roster mirrors /team/index.html (public roles) so gh-pages
  // works without the API; on shanti.gent /api/profiles hydrates the live roster
  // (including Tribe Members / Ambassadors when the viewer is signed in).
  // =========================================================================
  var TV_TEAM_TEST_SLUGS = { teachertest: 1, 'tim-assistantubus': 1, 'tim-host': 1 };
  var TV_TEAM_ROLE_ORDER = ['founder', 'host', 'assistant', 'dj', 'teacher', 'ambassador', 'member'];
  var TV_TEAM_ROLE_NAMES = { founder: 'Founder', host: 'Host', assistant: 'Assistant', dj: 'DJ', teacher: 'Teacher', ambassador: 'Ambassador', member: 'Tribe Member' };
  var TV_TEAM_STATIC = [
    { slug: 'tim', display_name: 'Tim', section: 'founder', role_label: 'Co-founder', photo: 'team/photos/tim.jpg', favorite_feline: 'kitty', short_bio: 'Co-founder and board member of shanti.gent vzw and co-organizer of weekly Thursday Somatic Tribal Ecstatic Dance in Ghent.' },
    { slug: 'chris', display_name: 'Chris', section: 'founder', role_label: 'Co-founder', photo: 'team/photos/chris.jpg', favorite_feline: 'lion', short_bio: 'Engineer-architect, composer, and community builder — from Ecstatic Dance in India and a Spanish burncamp to Amara Village and Shanti in Ghent.' },
    { slug: 'sander', display_name: 'Sander', section: 'founder', role_label: 'Co-founder', photo: 'team/photos/sander.jpg', favorite_feline: 'cat', short_bio: 'Ghent DJ known as Person, founder of Opendex, and co-founder of Ita Vero BV — building open, fair spaces where artists and dancefloors meet.', external_url: 'https://opendex.dj/', external_label: 'Visit Opendex.dj' },
    { slug: 'iris', display_name: 'Iris', section: 'host', role_label: 'Host · Space Holder', photo: 'team/photos/iris.jpg', short_bio: 'Warm-hearted Shanti host opening the Thursday circle and guiding dancers into embodied presence.' },
    { slug: 'igor', display_name: 'Igor', section: 'host', role_label: 'Host · Space Holder', photo: 'team/photos/igor.jpg', favorite_feline: 'puma', short_bio: 'Dedicated Shanti host holding grounded somatic openings and caring for the Thursday dance floor.' },
    { slug: 'nancy', display_name: 'NancySunny', section: 'host', role_label: 'Host · Space Holder', photo: 'team/photos/nancy.jpg', favorite_feline: 'lynx', short_bio: 'Shanti host bringing warmth, care, and luminous presence to our Ghent dance circles.' },
    { slug: 'marieke', display_name: 'Marieke', section: 'host', role_label: 'Host · Space Holder', photo: '', short_bio: 'Shanti host opening the floor with gentle somatic awareness and joyful community spirit.' },
    { slug: 'daphne-sarpyener', display_name: 'Daphné Sarpyener', section: 'host', role_label: 'Host · Space Holder', photo: 'team/photos/daphne-sarpyener.jpg', favorite_feline: 'cat', short_bio: 'Authentic relating facilitator, holding space for conscious touch & consent, and anger & relationships coach in Gent and Brussels.' },
    { slug: 'gerardhoub', display_name: 'Gerard', section: 'host', role_label: 'Host · Space Holder / DJ', photo: 'team/photos/gerardhoub.jpg', favorite_feline: 'jaguar', short_bio: 'Hello folks. I bring unscripted/unexpected things.' },
    { slug: 'evelien-nevejans', display_name: 'Evelien Nevejans', section: 'host', role_label: 'Host · Space Holder', photo: '', short_bio: '' },
    { slug: 'michael', display_name: 'Michael', section: 'assistant', role_label: 'Assistant', photo: 'team/photos/michael.jpg', favorite_feline: 'lynx', short_bio: 'Beloved member of the Shanti tribe in Ghent, helping keep the community warm and alive.' },
    { slug: 'person', display_name: 'Person', section: 'dj', role_label: 'Resident DJ · Opendex Founder', photo: 'team/photos/sander.jpg', favorite_feline: 'cat', short_bio: 'Resident selector crafting deep, eclectic ecstatic journeys at Etage Tropical.', external_url: 'https://opendex.dj/', external_label: 'Listen on Opendex' },
    { slug: 'ojito', display_name: 'Ojito', section: 'dj', role_label: 'Resident DJ', photo: 'team/photos/ojito.jpg', short_bio: 'Resident selector bringing rhythmic warmth and playful sonic storytelling to the Thursday floor.' },
    { slug: 'floating-lola', display_name: 'Floating Lola', section: 'dj', role_label: 'Resident DJ', photo: 'team/photos/floating-lola.jpg', short_bio: 'Resident selector weaving hypnotic grooves, organic beats, and heart-opening waves.' },
    { slug: 'ikari', display_name: 'Ikari', section: 'dj', role_label: 'Resident DJ', photo: 'team/photos/ikari.jpg', favorite_feline: 'jaguar', short_bio: 'Resident selector known for dynamic waves, tribal rhythms, and crisp sound design.' },
    { slug: 'a-sar-u', display_name: 'A-Sar-U', section: 'dj', role_label: 'Resident DJ', photo: 'team/photos/a-sar-u.jpg', short_bio: 'Resident selector blending world rhythms, deep bass, and ceremonial dance-floor energy.' },
    { slug: 'laura-parmentier', display_name: 'Laura Parmentier', section: 'teacher', role_label: 'Shanti Teacher', photo: 'team/photos/laura-parmentier.jpg', is_teacher: true, short_bio: '', teacher_lessons: [{ slot: 1, name: 'Twerking', url: '/lesson/laura-parmentier/1/' }] }
  ];
  var tvTeamPendingSlug = '';

  function tvTeamRoleKey(p) {
    var s = String((p && p.section) || '').trim().toLowerCase();
    if (s === 'admin') return 'founder';
    if (s === 'helper') return 'assistant';
    if (s === 'tribe') return 'member';
    if (TV_TEAM_ROLE_ORDER.indexOf(s) !== -1) return s;
    if (p && p.is_teacher) return 'teacher';
    return 'member';
  }
  function tvTeamDefaultAvatar(roleKey) {
    var f = { host: 'default-host-yinyang.png', assistant: 'default-assistant-hand.png', teacher: 'default-teacher-lotus.png' }[roleKey];
    return f ? resolveMenuHref('team/photos/' + f) : '';
  }
  function tvTeamPhotoUrl(raw) {
    raw = String(raw || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw) || /^data:/i.test(raw)) return raw;
    if (raw.charAt(0) === '/') return resolveMenuHref(raw.replace(/^\/+/, ''));
    return resolveMenuHref('team/' + raw.replace(/^\.\//, '').replace(/^team\//, ''));
  }
  function tvTeamLessons(p) {
    var teacher = p.is_teacher === true || (p.is_teacher !== false && String(p.section || '').toLowerCase() === 'teacher');
    if (!teacher) return [];
    var out = [];
    if (Array.isArray(p.teacher_lessons)) {
      p.teacher_lessons.forEach(function (l, i) {
        if (!l || !l.name) return;
        var slot = Number(l.slot) || (i + 1);
        out.push({ slot: slot, name: String(l.name), url: resolveMenuHref('lesson/' + encodeURIComponent(p.slug) + '/' + slot + '/') });
      });
    }
    if (!out.length && p.lesson_name) out.push({ slot: 1, name: String(p.lesson_name).split(',')[0].trim(), url: resolveMenuHref('lesson/' + encodeURIComponent(p.slug) + '/1/') });
    return out;
  }
  function tvTeamLinkUrl(raw) {
    raw = String(raw || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (raw.charAt(0) === '/') return resolveMenuHref(raw.replace(/^\/+/, ''));
    return '';
  }
  function buildTeamChannel(p, idx) {
    var roleKey = tvTeamRoleKey(p);
    var roleName = TV_TEAM_ROLE_NAMES[roleKey] || 'Tribe Member';
    var photo = tvTeamPhotoUrl(p.photo_src || p.photo || p.photo_url || '');
    var fallback = tvTeamDefaultAvatar(roleKey);
    var roleLabel = String(p.role_label || '').replace(/helper/ig, 'Assistant').trim() || roleName;
    var tagRole = roleKey === 'founder' ? 'FOUNDER' : roleName.toUpperCase();
    return {
      kind: 'profile',
      team: true,
      slug: String(p.slug || '').toLowerCase(),
      teamRole: roleKey,
      tag: roleKey === 'member' ? 'TRIBE MEMBER' : ('TRIBE · ' + tagRole),
      callSign: 'SHANTI·TV ' + roleName.toUpperCase(),
      favorite_feline: p.favorite_feline || tvFallbackFeline(p.slug, idx),
      name: p.display_name,
      title: p.display_name,
      role: roleLabel,
      roleBadge: roleName,
      bio: p.short_bio || p.full_bio || '',
      photo: photo || fallback,
      fallbackPhoto: fallback,
      lessons: tvTeamLessons(p),
      external_url: tvTeamLinkUrl(p.external_url),
      external_label: String(p.external_label || '').trim(),
      href: resolveMenuHref('profile/?u=' + encodeURIComponent(p.slug)),
      cta: 'Open Profile'
    };
  }
  function buildTeamChannelsFromProfiles(list, isAuthed) {
    var rows = [];
    var seen = {};
    (list || []).forEach(function (p, i) {
      if (!p || !p.display_name || !p.slug) return;
      var slug = String(p.slug).toLowerCase();
      if (TV_TEAM_TEST_SLUGS[slug] || seen[slug]) return;
      var isPublic = Boolean(p.is_public || p.is_public_founder || String(p.section || '').toLowerCase() === 'host');
      if (!isAuthed && !isPublic) return;
      seen[slug] = 1;
      rows.push({ p: p, i: i, rank: TV_TEAM_ROLE_ORDER.indexOf(tvTeamRoleKey(p)) });
    });
    rows.sort(function (a, b) { return (a.rank - b.rank) || (a.i - b.i); });
    return rows.map(function (r, idx) { return buildTeamChannel(r.p, idx); });
  }
  function buildStaticTeamChannels() {
    return buildTeamChannelsFromProfiles(TV_TEAM_STATIC, false);
  }
  function buildTeamTvChannels(teamChannels) {
    return withTestChannel(teamChannels && teamChannels.length ? teamChannels : buildStaticTeamChannels()).concat(buildNewsChannels());
  }
  function tvTeamIndexOfSlug(slug) {
    slug = String(slug || '').toLowerCase();
    if (!slug) return -1;
    for (var i = 0; i < tvState.channels.length; i++) {
      var c = tvState.channels[i];
      if (c && c.team && c.slug === slug) return i;
    }
    return -1;
  }

  function ensureTeamChannelsCss() {
    if (document.getElementById('rtv-team-css')) return;
    var st = document.createElement('style');
    st.id = 'rtv-team-css';
    st.textContent = [
      '.rtv-team{position:relative;z-index:4;width:100%;box-sizing:border-box;margin-top:4px;padding:10px 12px 11px;border-radius:16px;border:2px solid #a67747;background:repeating-linear-gradient(90deg,rgba(255,224,180,.035) 0 2px,rgba(20,10,4,.06) 2px 7px),linear-gradient(155deg,#6d4526 0%,#4f2f18 50%,#33200f 100%);box-shadow:inset 0 2px 1px rgba(255,228,186,.3),0 12px 30px rgba(12,7,4,.55);color:#f7e6c8;font-family:Helvetica,Arial,sans-serif}',
      '.rtv-team-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 7px}',
      '.rtv-team-title{font-family:Cinzel,Georgia,serif;font-size:.74rem;letter-spacing:.2em;text-transform:uppercase;color:#f6d9a6;text-shadow:0 1px 2px rgba(0,0,0,.5)}',
      '.rtv-team-now{font-size:.6rem;letter-spacing:.12em;text-transform:uppercase;color:#e8c48e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
      '.rtv-team-scroll{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;padding:3px 2px 12px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#c89a62 rgba(0,0,0,.25)}',
      '.rtv-team-group{display:flex;flex-direction:column;gap:4px;flex:0 0 auto;scroll-snap-align:start}',
      '.rtv-team-group + .rtv-team-group{padding-left:10px;border-left:1px solid rgba(246,217,166,.22)}',
      '.rtv-team-glabel{font-size:.52rem;letter-spacing:.18em;text-transform:uppercase;color:#e2b97c;padding-left:2px}',
      '.rtv-team-row{display:flex;gap:5px}',
      '.rtv-team-btn{flex:0 0 auto;width:58px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px 4px;border-radius:10px;border:1px solid rgba(246,217,166,.18);background:rgba(20,10,4,.28);color:#f4e2c4;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease,background .15s ease,border-color .15s ease,box-shadow .15s ease}',
      '.rtv-team-btn:hover,.rtv-team-btn:focus-visible{transform:translateY(-1px);background:rgba(255,226,180,.12);border-color:rgba(246,217,166,.55);outline:none}',
      '.rtv-team-btn.is-active{background:rgba(255,206,130,.2);border-color:#f6c97a;box-shadow:0 0 0 1px rgba(246,201,122,.6),0 0 12px rgba(246,190,100,.45)}',
      '.rtv-team-ava{width:40px;height:40px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#5e412f,#2b1b12);border:1.5px solid #d9ad70;box-sizing:border-box;color:#fae5c2;font-family:Cinzel,Georgia,serif;font-size:.72rem}',
      '.rtv-team-btn.is-active .rtv-team-ava{border-color:#ffe0a3;box-shadow:0 0 8px rgba(255,214,140,.7)}',
      '.rtv-team-ava img{width:100%;height:100%;object-fit:cover;object-position:center 22%;display:block;filter:sepia(.12) contrast(1.03)}',
      '.rtv-team-name{max-width:54px;font-size:.56rem;line-height:1.5;padding-bottom:1px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rtv-screen .rtv-channel-content.is-team{gap:5px;padding:8px 10px 4px;justify-content:center;min-height:0}.rtv-screen .rtv-channel-content.is-team > *{flex-shrink:0 !important}',
      '.rtv-screen.is-team-ch .rtv-osd{visibility:hidden}',
      '.rtv-team-call{font-family:"Courier New",Courier,monospace;font-size:.58rem;letter-spacing:.2em;color:#9be7b0;text-shadow:0 0 6px rgba(120,230,150,.45);text-transform:uppercase}',
      '.rtv-screen .rtv-channel-content.is-team .rtv-portrait-wrap{width:84px;height:84px}',
      '.rtv-screen .rtv-channel-content.is-team .rtv-ch-title{font-size:1.14rem}',
      '.rtv-team-badges{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:100%}',
      '.rtv-team-badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.56rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;background:rgba(246,217,166,.16);border:1px solid rgba(246,217,166,.45);color:#f6d9a6}',
      '.rtv-team-badge.is-assistant{background:rgba(170,215,150,.16);border-color:rgba(170,215,150,.5);color:#cdeabf}',
      '.rtv-team-badge.is-teacher{background:rgba(180,170,240,.18);border-color:rgba(180,170,240,.5);color:#d6d0fa}',
      '.rtv-team-badge.is-ambassador{background:rgba(251,190,130,.18);border-color:rgba(251,190,130,.55);color:#fbd0a4}',
      'a.rtv-team-badge.is-lesson{background:rgba(180,170,240,.22);border-color:rgba(200,190,250,.6);color:#e2ddff;text-decoration:none;position:relative;z-index:6}',
      'a.rtv-team-badge.is-lesson:hover{background:rgba(200,190,250,.36)}',
      '.rtv-screen .rtv-channel-content.is-team .rtv-ch-role{margin-top:0;font-size:.6rem}',
      '.rtv-screen .rtv-channel-content.is-team .rtv-ch-bio{font-size:.78rem;line-height:1.42;max-width:46ch;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
      '.rtv-team-links{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;position:relative;z-index:6}',
      '.rtv-screen .rtv-channel-content.is-team .rtv-ch-link{margin-top:0;padding:.3rem .74rem;font-size:.6rem}',
      '.rtv-team-links .rtv-ch-link.is-ext{border-color:rgba(160,220,190,.5);color:#d4f3e2}',
      '@media (max-width:680px){.rtv-screen .rtv-channel-content.is-team{gap:3px !important;padding:0 8px 24px !important;justify-content:center !important}.rtv-screen .rtv-channel-content.is-team .rtv-ch-role{display:none !important}.rtv-screen .rtv-channel-content.is-team .rtv-portrait-wrap{width:42px !important;height:42px !important;padding:2px !important}.rtv-screen .rtv-channel-content.is-team .rtv-ch-title{font-size:.98rem !important;line-height:1.1}.rtv-screen .rtv-channel-content.is-team .rtv-ch-bio{-webkit-line-clamp:2 !important;font-size:.68rem !important;line-height:1.3 !important}.rtv-screen .rtv-channel-content.is-team .rtv-ch-link{padding:.22rem .6rem !important}.rtv-team{margin-top:2px;padding:8px 8px 9px;border-radius:13px}.rtv-team-btn{width:52px}.rtv-team-ava{width:36px;height:36px}.rtv-screen .rtv-channel-content.is-team .rtv-portrait-wrap{width:62px;height:62px}.rtv-screen .rtv-channel-content.is-team .rtv-ch-bio{-webkit-line-clamp:3;font-size:.72rem}}'
    ].join('');
    document.head.appendChild(st);
  }

  function tvTeamAvatarNode(ch, cls) {
    var box = document.createElement('span');
    box.className = cls;
    function mono() {
      box.textContent = getInitials(ch.title);
    }
    if (ch.photo) {
      var img = document.createElement('img');
      img.src = ch.photo;
      img.alt = '';
      img.loading = 'lazy';
      img.onerror = function () {
        img.onerror = null;
        if (ch.fallbackPhoto && img.src.indexOf(ch.fallbackPhoto) === -1) { img.src = ch.fallbackPhoto; img.onerror = function () { if (img.parentNode) { img.parentNode.removeChild(img); mono(); } }; return; }
        if (img.parentNode) img.parentNode.removeChild(img);
        mono();
      };
      box.appendChild(img);
    } else mono();
    return box;
  }

  function exitTvSpecialModes() {
    if (tvState.pongActive) exitPongMode({ restoreChannel: false });
    if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: false });
    if (tvState.catfishActive) exitCatfishMode({ restoreChannel: false });
    if (tvState.catVideoActive || tvState.catSurgeTimer) exitCatRoutineMode({ restoreChannel: false });
  }

  function tuneTvTeamChannel(slug, opts) {
    var idx = tvTeamIndexOfSlug(slug);
    if (idx < 0) return false;
    opts = opts || {};
    exitTvSpecialModes();
    tvState.chIndex = idx;
    tvState.teamHold = true;
    if (!opts.silent) {
      drawStaticSnow(180);
      if (tvState.audio && typeof tvState.audio.staticSfx === 'function') { try { tvState.audio.staticSfx(); } catch (e) {} }
    }
    renderTvChannel();
    resetTvAutoAdvance();
    return true;
  }

  function renderTeamChannelStrip() {
    var m = tvState.modal;
    if (!m) return;
    var strip = m.querySelector('[data-rtv-team]');
    if (!strip) return;
    var list = strip.querySelector('[data-rtv-team-list]');
    var team = tvState.channels.filter(function (c) { return c && c.team; });
    var sig = team.map(function (c) { return c.slug + ':' + c.photo; }).join('|');
    if (strip.getAttribute('data-sig') !== sig) {
      strip.setAttribute('data-sig', sig);
      list.innerHTML = '';
      var groups = {};
      TV_TEAM_ROLE_ORDER.forEach(function (k) { groups[k] = []; });
      team.forEach(function (c) { (groups[c.teamRole] || groups.member).push(c); });
      TV_TEAM_ROLE_ORDER.forEach(function (k) {
        if (!groups[k].length) return;
        var g = document.createElement('div');
        g.className = 'rtv-team-group';
        g.setAttribute('data-team-role', k);
        var lab = document.createElement('div');
        lab.className = 'rtv-team-glabel';
        var plural = { founder: 'Founders', host: 'Hosts', assistant: 'Assistants', dj: 'DJs', teacher: 'Teachers', ambassador: 'Ambassadors', member: 'Tribe Members' }[k];
        lab.textContent = plural;
        g.appendChild(lab);
        var row = document.createElement('div');
        row.className = 'rtv-team-row';
        groups[k].forEach(function (c) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'rtv-team-btn';
          b.setAttribute('data-rtv-team-slug', c.slug);
          b.setAttribute('aria-label', 'Tune to ' + c.title + ' · ' + (TV_TEAM_ROLE_NAMES[c.teamRole] || ''));
          b.title = c.title + ' · ' + (TV_TEAM_ROLE_NAMES[c.teamRole] || '');
          b.appendChild(tvTeamAvatarNode(c, 'rtv-team-ava'));
          var nm = document.createElement('span');
          nm.className = 'rtv-team-name';
          nm.textContent = firstWordName(c.title);
          b.appendChild(nm);
          b.addEventListener('click', function () { tuneTvTeamChannel(c.slug); });
          row.appendChild(b);
        });
        g.appendChild(row);
        list.appendChild(g);
      });
    }
    syncTeamChannelStrip();
  }

  function syncTeamChannelStrip() {
    var m = tvState.modal;
    if (!m) return;
    var strip = m.querySelector('[data-rtv-team]');
    if (!strip) return;
    var ch = tvState.channels.length ? tvState.channels[tvState.chIndex % tvState.channels.length] : null;
    var special = tvState.pongActive || tvState.breakoutActive || tvState.catfishActive || tvState.catVideoActive;
    var activeSlug = (!special && ch && ch.team) ? ch.slug : '';
    var activeBtn = null;
    strip.querySelectorAll('[data-rtv-team-slug]').forEach(function (b) {
      var on = b.getAttribute('data-rtv-team-slug') === activeSlug;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) activeBtn = b;
    });
    var now = strip.querySelector('[data-rtv-team-now]');
    if (now) now.textContent = activeSlug ? ('On air · ' + ch.title) : '';
    if (activeBtn) {
      var sc = strip.querySelector('[data-rtv-team-list]');
      var bl = activeBtn.offsetLeft - sc.offsetLeft;
      // offsetLeft is relative to group; compute via bounding rects instead
      var br = activeBtn.getBoundingClientRect();
      var sr = sc.getBoundingClientRect();
      if (br.left < sr.left || br.right > sr.right) {
        sc.scrollLeft += (br.left - sr.left) - (sr.width - br.width) / 2;
      }
    }
  }

  function mountTeamChannelStrip(m) {
    if (!m || m.querySelector('[data-rtv-team]')) return;
    ensureTeamChannelsCss();
    var shell = m.querySelector('.rtv-shell');
    if (!shell) return;
    var strip = document.createElement('div');
    strip.className = 'rtv-team';
    strip.setAttribute('data-rtv-team', '');
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Shanti team channels');
    strip.innerHTML = '<div class="rtv-team-head"><span class="rtv-team-title">Team Channels</span><span class="rtv-team-now" data-rtv-team-now></span></div><div class="rtv-team-scroll" data-rtv-team-list></div>';
    shell.appendChild(strip);
    renderTeamChannelStrip();
  }

  function renderTeamBroadcast(stageEl, ch, numStr) {
    stageEl.classList.add('is-team');
    var call = document.createElement('div');
    call.className = 'rtv-team-call';
    call.textContent = 'CH ' + numStr + ' · ' + (ch.callSign || 'SHANTI·TV');
    stageEl.appendChild(call);

    var pWrap = document.createElement('div');
    pWrap.className = 'rtv-portrait-wrap';
    var ava = tvTeamAvatarNode(ch, 'rtv-team-portrait');
    // reuse portrait styling: move children into wrap
    if (ava.firstChild && ava.firstChild.tagName === 'IMG') {
      var im = ava.firstChild;
      im.className = 'rtv-portrait';
      im.alt = ch.title || 'Shanti team';
      pWrap.appendChild(im);
    } else {
      var mono = document.createElement('div');
      mono.className = 'rtv-portrait-monogram';
      mono.textContent = getInitials(ch.title);
      pWrap.appendChild(mono);
    }
    stageEl.appendChild(pWrap);

    var h3 = document.createElement('h3');
    h3.className = 'rtv-ch-title';
    h3.textContent = ch.title || 'Shanti Tribe';
    stageEl.appendChild(h3);

    var badges = document.createElement('div');
    badges.className = 'rtv-team-badges';
    var rb = document.createElement('span');
    rb.className = 'rtv-team-badge is-' + ch.teamRole;
    rb.textContent = ch.roleBadge || 'Tribe Member';
    badges.appendChild(rb);
    (ch.lessons || []).forEach(function (l) {
      var a = document.createElement('a');
      a.className = 'rtv-team-badge is-lesson';
      a.href = l.url;
      a.textContent = l.name;
      a.addEventListener('click', function () { closeRetroTv(); });
      badges.appendChild(a);
    });
    stageEl.appendChild(badges);

    if (ch.role && ch.role.toLowerCase() !== String(ch.roleBadge || '').toLowerCase()) {
      var roleEl = document.createElement('div');
      roleEl.className = 'rtv-ch-role';
      roleEl.textContent = ch.role;
      stageEl.appendChild(roleEl);
    }
    if (ch.bio) {
      var bioEl = document.createElement('p');
      bioEl.className = 'rtv-ch-bio';
      bioEl.textContent = ch.bio.length > 220 ? ch.bio.slice(0, 217).trim() + '\u2026' : ch.bio;
      stageEl.appendChild(bioEl);
    }
    var links = document.createElement('div');
    links.className = 'rtv-team-links';
    if (ch.href) {
      var link = document.createElement('a');
      link.className = 'rtv-ch-link';
      link.href = ch.href;
      link.textContent = 'Open Profile \u2192';
      link.addEventListener('click', function () { closeRetroTv(); });
      links.appendChild(link);
    }
    if (ch.external_url) {
      var ext = document.createElement('a');
      ext.className = 'rtv-ch-link is-ext';
      ext.href = ch.external_url;
      if (/^https?:\/\//i.test(ch.external_url)) { ext.target = '_blank'; ext.rel = 'noopener noreferrer'; }
      var lab = ch.external_label || '';
      if (!lab || /^https?:\/\//i.test(lab)) {
        try { lab = new URL(ch.external_url).hostname.replace(/^www\./, ''); } catch (e) { lab = 'Website'; }
      }
      ext.textContent = lab + ' \u2197';
      links.appendChild(ext);
    }
    stageEl.appendChild(links);
  }

  function applyPendingTeamSlug() {
    if (!tvTeamPendingSlug || !tvState.isOpen) return;
    if (tvTeamIndexOfSlug(tvTeamPendingSlug) >= 0) {
      var s = tvTeamPendingSlug;
      tvTeamPendingSlug = '';
      tuneTvTeamChannel(s, { silent: true });
    }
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
        var teamProfiles = [];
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
          if (TV_TEAM_TEST_SLUGS[String(p.slug || '').toLowerCase()]) continue;
          teamProfiles.push(p);
          profileChannels.push({
            kind: 'profile',
            tag: secLabel,
            slug: p.slug,
            name: p.display_name,
            title: p.display_name,
            role: p.role_label || (p.section ? (p.section.charAt(0).toUpperCase() + p.section.slice(1)) : 'Tribe Member'),
            bio: p.short_bio || p.full_bio || 'Member of the Shanti.gent community in Ghent.',
            photo: photo,
            favorite_feline: p.favorite_feline || tvFallbackFeline(p.slug, profileChannels.length),
            href: resolveMenuHref('profile/?u=' + encodeURIComponent(p.slug)),
            cta: 'Open Profile'
          });
        }
        if (teamProfiles.length) {
          var prevCh = tvState.channels.length ? tvState.channels[tvState.chIndex % tvState.channels.length] : null;
          tvState.channels = buildTeamTvChannels(buildTeamChannelsFromProfiles(teamProfiles, isAuthed));
          if (prevCh && !tvTeamPendingSlug) {
            for (var pi = 0; pi < tvState.channels.length; pi++) {
              var pc = tvState.channels[pi];
              if ((prevCh.team && pc.team && pc.slug === prevCh.slug) || (prevCh.kind === 'test' && pc.kind === 'test') || (prevCh.kind === 'news' && pc.kind === 'news' && pc.title === prevCh.title)) { tvState.chIndex = pi; break; }
            }
          }
          if (tvState.chIndex >= tvState.channels.length) tvState.chIndex = 0;
          renderTeamChannelStrip();
          if (tvState.isOpen) renderTvChannel();
          applyPendingTeamSlug();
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


  // Cat Routine introduction: play the same movie in the existing TV overlay.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var target = e.target;
    if (target && target.nodeType !== 1) target = target.parentElement;
    var link = target && target.closest ? target.closest('.cat-title-tv a[data-tv-open="cat"]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    e.preventDefault();
    introTvReturnFocus = link;
    try {
      openRetroTv();
      triggerCatRoutineEasterEgg('');
    } catch (err) {
      introTvReturnFocus = null;
      try { closeRetroTv(); } catch (_) {}
      window.location.href = link.href;
      return;
    }
    if (!tvState.isOpen) {
      introTvReturnFocus = null;
      window.location.href = link.href;
    }
  }, true);

  window.addEventListener('shanti:before-page-swap', function () {
    if (!introTvReturnFocus) return;
    introTvReturnFocus = null;
    closeRetroTv();
    if (tvState.modal) {
      tvState.modal.querySelectorAll('video, audio').forEach(function (media) {
        try { media.pause(); } catch (_) {}
      });
    }
  });
  window.addEventListener('pagehide', function () {
    if (!introTvReturnFocus) return;
    closeRetroTv();
  });


  simplifyTopMenuBtn();
  mountTopCatBtn();
  mountMiniTv();
  mountTopNewsBtn();

  // Quietly check /api/me and update Login button + Administrator & My Profile menu items when authenticated
  var loginBtn = nav ? nav.querySelector('.nav-btn-login') : null;
  function refreshAuthStatus() {
    if (!nav || typeof window.fetch !== 'function') return;
    window.fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.authenticated || !data.user) {
          window.__shantiMe = null;
          syncAccountMenu(false, false);
          syncPersonalHub();
          return;
        }
        window.__shantiMe = data.user;
        var rawName = (data.user.display_name || data.user.name || '').trim();
        if (loginBtn) {
          loginBtn.classList.add('is-logged-in');
          var rightGroup = loginBtn.closest('.top-bar-right');
          if (rightGroup) rightGroup.classList.add('is-logged-in');
          // TRIBE button -> the member's own personal profile hub (edit profile + login-specific menu)
          loginBtn.setAttribute('href', resolveMenuHref('profile/?me=1'));
          loginBtn.setAttribute('title', 'Open your personal page (' + (rawName || 'Member') + ')');
        }
        var isAdmin = Boolean(data.user.is_admin || data.user.role === 'admin');
        syncAccountMenu(true, isAdmin);
        syncPersonalHub();
        loadTribeTvProfiles();
      })
      .catch(function () { /* Static preview or offline — stay silent */ });
  }
  window.shantiRefreshAuth = refreshAuthStatus;
  refreshAuthStatus();
})();

// Load the Cat Routine install UI from every page, including in-page navigation.
(function () {
  if (window.__catRoutineLoader) return;
  window.__catRoutineLoader = true;
  var self = document.currentScript || document.querySelector('script[src*="assets/top-menu.js"]');
  if (!self || !self.src) return;
  var root = new URL('../cat-routine/', self.src);
  window.__catRoutineRoot = root.href;
  window.__catPersistentAdd = window.addEventListener;
  var loading = false;

  function inCat() {
    return location.pathname === root.pathname.slice(0, -1) || location.pathname.indexOf(root.pathname) === 0;
  }

  function ensure() {
    if (window.__catRoutineApp && typeof window.__catRoutineApp.restore === 'function') {
      window.__catRoutineApp.restore();
      return;
    }
    if (!inCat() || loading) return;
    loading = true;
    var script = document.createElement('script');
    script.src = new URL('app.js?v=20261231install2', root).href;
    script.async = true;
    script.setAttribute('data-spa-keep', '1');
    script.onload = function () {
      loading = false;
      if (window.__catRoutineApp && typeof window.__catRoutineApp.restore === 'function') window.__catRoutineApp.restore();
    };
    script.onerror = function () {
      loading = false;
      script.remove();
    };
    (document.head || document.body || document.documentElement).appendChild(script);
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    if (!inCat()) return;
    event.preventDefault();
    window.__catInstallPrompt = event;
    ensure();
  });
  window.addEventListener('shanti:after-page-swap', function () { setTimeout(ensure, 0); });
  window.addEventListener('pageshow', ensure);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
})();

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
      },
      {
        kind: 'profile',
        tag: 'TRIBE · HOST',
        slug: 'sophia',
        favorite_feline: 'jaguar',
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
    if (!tvState.isOpen || !tvState.channels.length || tvState.catVideoActive || tvState.pongActive || tvState.breakoutActive) return false;
    var ch = tvState.channels[tvState.chIndex % tvState.channels.length];
    return Boolean(ch && ch.kind === 'test');
  }
  // Soft classic 1 kHz test tone (sine, low gain), follows VOL and Power
  function syncTestTone() {
    var want = tvTestActive() && !(tvState.muted || tvState.volume <= 0);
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
      '.rtv-pong-btn{position:absolute;top:-27px;right:24px;z-index:8;display:inline-flex;align-items:center;gap:6px;padding:4px 8px 5px 7px;border-radius:7px 7px 4px 4px;border:2px solid #4a3c28;background:linear-gradient(180deg,#ebe2c9 0%,#cfc19a 58%,#a99870 100%);box-shadow:0 4px 0 #4d3d28,0 6px 12px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,252,240,.85);transform:rotate(3.2deg);transform-origin:bottom center;cursor:pointer;font-family:"Courier New",Courier,monospace;line-height:1;transition:transform .1s ease,box-shadow .1s ease;-webkit-tap-highlight-color:transparent;}',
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
      '@media (max-width:560px){.rtv-pong-btn{top:-24px;right:14px;padding:3px 7px 4px 6px;gap:5px;transform:rotate(3deg);}.rtv-pong-cap{font-size:10px;padding:2px 6px 2px;}.rtv-pong-led{width:6px;height:6px;}}',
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
      g.connect(tvSfxOut(ctx));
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
      g.connect(tvSfxOut(ctx));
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
    var btn = m.querySelector('[data-rtv-breakout-btn]');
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
    var sfxBus = ctx.createGain(); sfxBus.connect(ctx.destination);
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
    humGain.gain.value = 0.065;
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
      '          <canvas class="rtv-static-canvas" data-rtv-static width="160" height="120" aria-hidden="true"></canvas>',
      '        </div>',
      '      </div>',
      '      <div class="rtv-panel">',
      '        <div class="rtv-brand-row"><button type="button" class="rtv-wx-btn" data-rtv-weather="rain" aria-pressed="false" aria-label="Rain" title="Rain"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 13h10a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.4A2.9 2.9 0 0 0 7 13z"/><path d="M8 16l-1 3M12 16l-1 3M16 16l-1 3"/></svg></button><button type="button" class="rtv-wx-btn" data-rtv-weather="snow" aria-pressed="false" aria-label="Snow" title="Snow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 6l2.5-1.5M9.5 19.5L12 18l2.5 1.5"/></svg></button>',
      '        <div class="rtv-brand" aria-label="SHANTI.tv"><span class="rtv-brand-name">SHANTI.</span><span class="rtv-brand-tv">tv</span></div>',
      '        <button type="button" class="rtv-wx-btn" data-rtv-weather="cloudy" aria-pressed="false" aria-label="Cloudy with Santa" title="Cloudy with Santa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4 1.6A3.3 3.3 0 0 0 7 16z"/></svg></button><button type="button" class="rtv-wx-btn" data-rtv-weather="windy" aria-pressed="false" aria-label="Hurricane" title="Hurricane"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg></button>' + '</div>',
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
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="track2" style="left:19.7%;top:84.5%" aria-label="Select A Kiss from Paradise" aria-pressed="false" title="A Kiss from Paradise">1</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="track3" style="left:14.3%;top:45.3%" aria-label="Select Tomorrow Never Comes" aria-pressed="false" title="Tomorrow Never Comes">2</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="track4" style="left:34.4%;top:14.9%" aria-label="Select Starlight in Your Eyes" aria-pressed="false" title="Starlight in Your Eyes">3</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="piano" style="left:65.6%;top:14.9%" aria-label="Select Piano 1" aria-pressed="false" title="Piano 1">4</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="retro" style="left:85.7%;top:45.3%" aria-label="Select Retro" aria-pressed="false" title="Retro">R</button>',
      '            <button type="button" class="rtv-music-stop" data-rtv-music-stop="off" style="left:80.3%;top:84.5%" aria-label="Music Off" aria-pressed="false" title="Off">0</button>',
      '            <button type="button" class="rtv-music-knob" data-rtv-music-knob aria-label="TV Music rotary selector" title="Click, scroll, or use arrow keys to turn music dial"><span class="rtv-music-knob-cap" aria-hidden="true"><span class="rtv-music-knob-notch"></span></span></button>',
      '          </div>',
      '          <div class="rtv-music-readout" data-rtv-music-readout aria-live="polite">PIANO 1</div>',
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

    m.querySelectorAll('[data-rtv-close]').forEach(function (el) {
      el.addEventListener('click', function () { closeRetroTv(); });
    });
    var prevBtn = m.querySelector('[data-rtv-prev]');
    var nextBtn = m.querySelector('[data-rtv-next]');
    var volInput = m.querySelector('[data-rtv-vol]');
    var muteBtn = m.querySelector('[data-rtv-mute]');

    // Movie bar: 3 visible symbol buttons, arrows shift by 1 (wrap). Add movies to TV_MOVIE_BUTTONS.
    var TV_MOVIE_BUTTONS = [
      { id: 'filmdeck', title: 'FilmDeck & MovieIncubator', src: 'assets/tv-video/filmdeck-forest-tv.mp4?v=20261222f', link: 'filmdeck/', linkLabel: 'Open FilmDeck page', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 3v18M16 3v18M8 12h8"/><path d="M4 7h4M4 11h4M4 15h4M4 19h4M16 7h4M16 11h4M16 15h4M16 19h4" stroke-width="1.4"/></svg>' },
      { id: 'superman', title: 'Superman', src: 'assets/tv-video/superman-cat-tv.mp4?v=20261221s', svg: '<svg viewBox="0 0 40 34"><path d="M8 1h24l7 9-19 23L1 10z" fill="#c8102e" stroke="#f5c542" stroke-width="2.2" stroke-linejoin="round"/><path d="M27.5 8.5H15c-3.2 0-4.6 3.9-1.6 5.6 2.6 1.4 8.6 1.6 9 4.2.3 2.3-4.2 3.2-9.4 1.7l-1 3c5.5 2 12.6 1 13.6-3.6.9-4.1-5.6-5.2-9.4-6.1-1.6-.4-1.3-1.8.4-1.8h9.4z" fill="#f5c542"/></svg>' },
      { id: 'mars', title: 'Mars', src: 'assets/tv-video/mars-landing-tv.mp4?v=20261221m', svg: '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="14" r="6" fill="#b5462a" stroke="#7a2a12" stroke-width="1.6"/><path d="M14.3 9.7L20 4M15 4h5v5" stroke="#7a2a12" stroke-width="2.2"/></svg>' },
      { id: 'gmg', title: 'Ghent Makers Guild', src: 'assets/tv-video/gmg-guilds-tv.mp4?v=20261222o', link: 'GMG/', linkLabel: 'Open Ghent Makers Guild page', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/><path d="M12 2.5v19M4.3 10h15.4" stroke-width="1.5"/></svg>' },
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
      if (tvState.pongActive || tvState.breakoutActive) return '0';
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
        if (catVidEl.paused) {
          var p = catVidEl.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } else {
          catVidEl.pause();
        }
      });
      catVidEl.addEventListener('play', function () { catToggleBtn.textContent = 'Pause'; });
      catVidEl.addEventListener('pause', function () { catToggleBtn.textContent = 'Play'; });
      catVidEl.addEventListener('ended', function () { catToggleBtn.textContent = 'Play'; });
    }
    if (catReplayBtn && catVidEl) {
      catReplayBtn.addEventListener('click', function () {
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
      tvState.audio.setVolume(tvState.volume, effectiveMuted || tvState.catVideoActive || tvState.pongActive || tvState.breakoutActive || tvTestActive());
    }
    syncTestTone();
    if (false) {
    }
    if (tvState.animalAudio) {
      if (effectiveMuted) stopTvAnimalSound();
      else tvState.animalAudio.volume = Math.max(0, Math.min(1, tvState.volume * 0.85));
    }
    syncTvPiano(false);
    var catVid = m.querySelector('[data-rtv-cat-video]');
    if (catVid) {
      catVid.muted = effectiveMuted;
      catVid.volume = Math.max(0, Math.min(1, tvState.volume));
    }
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
    var p = { music: 'retro', sfx: true };
    try {
      if (tvPianoEnabled()) {
        p.music = 'retro';
        var sm = localStorage.getItem('rtvMusicV2');
        if (sm === 'retro' || sm === 'off' || isTrackMusic(sm)) p.music = sm;
        if (localStorage.getItem('rtvSfxV2') === '0') p.sfx = false;
      }
    } catch (_) {}
    return p;
  })();
  function tvSfxOut(ctx) {
    return (tvState.audio && tvState.audio.ctx === ctx && tvState.audio.sfxBus) ? tvState.audio.sfxBus : ctx.destination;
  }
  function applyTvAudioPrefs(a) {
    a = a || tvState.audio;
    if (!a || !a.ctx || !tvAudioPrefs) return;
    try {
      var t = a.ctx.currentTime;
      a.musicGate.gain.setTargetAtTime(tvAudioPrefs.music === 'retro' ? 1 : 0, t, 0.04);
      a.sfxBus.gain.setTargetAtTime(tvAudioPrefs.sfx ? 1 : 0, t, 0.02);
      a.humGain.gain.setTargetAtTime(tvAudioPrefs.sfx ? 0.065 : 0, t, 0.04);
    } catch (_) {}
  }
  function setTvAudioPrefs(music, sfx) {
    var prevMusic = tvAudioPrefs.music;
    if (music) tvAudioPrefs.music = music;
    if (typeof sfx === 'boolean') tvAudioPrefs.sfx = sfx;
    try {
      if (tvPianoEnabled()) {
        localStorage.setItem('rtvMusicV2', tvAudioPrefs.music);
        localStorage.setItem('rtvSfxV2', tvAudioPrefs.sfx ? '1' : '0');
      }
    } catch (_) {}
    applyTvAudioPrefs();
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
    { id: 'track2', short: '1', label: 'A KISS FROM PARADISE', title: 'A Kiss from Paradise', deg: -125 },
    { id: 'track3', short: '2', label: 'TOMORROW NEVER COMES', title: 'Tomorrow Never Comes', deg: -75 },
    { id: 'track4', short: '3', label: 'STARLIGHT IN YOUR EYES', title: 'Starlight in Your Eyes', deg: -25 },
    { id: 'piano', short: '4', label: 'PIANO 1', title: 'Piano 1', deg: 25 },
    { id: 'retro', short: 'R', label: 'RETRO', title: 'Retro', deg: 75 },
    { id: 'off', short: '0', label: 'OFF', title: 'Off', deg: 125 }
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
    return tvAbsUrl(tvPianoBase() + 'tv-audio/' + track.slug + '.' + ext) + (track.slug === 'piano-loop' ? '?v=20261222loop' : '');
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
      if (raw.indexOf('superman') !== -1) title = 'Superman & the Cat Routine';
      else if (raw.indexOf('mars') !== -1) title = '2030: First Human Lands on Mars';
      else if (raw.indexOf('zender') !== -1) title = 'Zender TV';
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
    clearRtvUnlock();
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
    var BYPASS_SEL = '[data-rtv-prev],[data-rtv-next],[data-rtv-mch],[data-rtv-close],[data-rtv-cat-back],[data-rtv-cat-link],[data-rtv-cast],[data-rtv-tv-cast],[data-rtv-music-knob],[data-rtv-music-stop],[data-rtv-sfx],[data-rtv-fs],[data-rtv-pong-btn],[data-rtv-breakout-btn],[data-rtv-superman],[data-rtv-mars],[data-rtv-movie],[data-rtv-mv-prev],[data-rtv-mv-next],[data-rtv-mute],[data-rtv-mvol],[data-rtv-vol]';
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
    vid.muted = false;
    vid.volume = 1;
    // Never rewind a movie that is already playing; only start from 0 if it never started
    if (restart && vid.paused && vid.currentTime < 0.5) { try { vid.currentTime = 0; } catch (_) {} }
    var p = vid.play();
    if (p && typeof p.then === 'function') return p.then(function () { return !vid.muted; }, function () { return false; });
    return true;
  }

  // ---- Cats ON/OFF switch (above SFX) ----
  var tvCatsOn = (function () { try { return localStorage.getItem('rtvCatsV2') !== '0'; } catch (_) { return true; } })();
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
  function triggerCatRoutineEasterEgg(customSrc) {
    // Movies play with SFX off (one-shot; user can switch SFX back on)
    if (tvAudioPrefs.sfx) { try { setTvAudioPrefs(null, false); } catch (err) {} }
    if (typeof customSrc !== 'string') customSrc = '';
    tvState.catCustomSrc = customSrc;
    if (tvState.pongActive) exitPongMode({ restoreChannel: false });
    if (tvState.breakoutActive) exitBreakoutMode({ restoreChannel: false });
    clearRtvUnlock();
    if (tvState.modal) tvState.modal.classList.toggle('rtv-film-clean', customSrc.indexOf('superman') !== -1);
    if (tvState.modal) tvState.modal.classList.toggle('rtv-film-mars', (customSrc.indexOf('mars') !== -1 || customSrc.indexOf('zender') !== -1));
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

    var wrap = m.querySelector('[data-rtv-body-wrap]');
    var ant = m.querySelector('[data-rtv-antennas]');
    var screen = m.querySelector('[data-rtv-screen]');
    var layer = m.querySelector('[data-rtv-cat-layer]');
    var vid = m.querySelector('[data-rtv-cat-video]');
    var catLink = m.querySelector('[data-rtv-cat-link]');
    var toggleBtn = m.querySelector('[data-rtv-cat-toggle]');

    // movie link href is synced by mvSyncLink

    // Map each TV film to its crisp JPEG poster so iOS Safari never shows a black screen
    var rawSrc = customSrc || 'assets/tv-video/cat-routine-tv.mp4?v=20261221y';
    var targetSrc = resolveMenuHref(rawSrc);
    var posterPath = rawSrc.replace(/\.mp4(?:\?.*)?$/i, '.jpg?v=20261221p');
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
      tvState.audio.catSurgeSfx();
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
      audio.volume = Math.max(0, Math.min(1, tvState.volume * (key === 'not_a_cat_person' ? 0.95 : 0.85)));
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
    if (tvState.catVideoActive || tvState.catSurgeTimer) {
      exitCatRoutineMode({ restoreChannel: false });
    }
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
      tvState.channels = withTestChannel(buildFounderChannels()).concat(buildNewsChannels());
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
    exitCatRoutineMode({ restoreChannel: false });
    if (tvState.modal) tvState.modal.hidden = true;
    if (tvState.autoTimer) { clearInterval(tvState.autoTimer); tvState.autoTimer = null; }
    if (tvState.sparkTimer) { clearTimeout(tvState.sparkTimer); tvState.sparkTimer = null; }
    if (tvState.staticTimer) { clearTimeout(tvState.staticTimer); tvState.staticTimer = null; }
    stopTvAnimalSound();
    if (tvState.audio) tvState.audio.suspend();
    clearRtvUnlock();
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
    var newsTarget = leftGroup.querySelector('[data-top-news-btn]');

    var tvBtn = document.createElement('button');
    tvBtn.type = 'button';
    tvBtn.className = 'shanti-tv';
    tvBtn.setAttribute('data-shanti-tv', '1');
    tvBtn.setAttribute('aria-label', 'Open Shanti Retro TV — Tribe Profiles & Latest News');
    tvBtn.setAttribute('title', 'Open Shanti Retro TV');

    tvBtn.innerHTML = [
      '<svg viewBox="0 0 48 44" fill="none" aria-hidden="true">',
      '  <defs>',
      '    <mask id="shanti-tv-cutout-mask">',
      '      <rect width="48" height="44" fill="white"/>',
      '      <rect x="3.9" y="13.4" width="40.2" height="24" rx="2.9" stroke="black" stroke-width="1.35" fill="none"/>',
      '      <path d="M9.6 15.8C13.6 15 22.8 15 26.8 15.8C28.4 16.1 29.2 17 29.5 18.6C30.2 22 30.2 28.4 29.5 31.8C29.2 33.4 28.4 34.3 26.8 34.6C22.8 35.4 13.6 35.4 9.6 34.6C8 34.3 7.2 33.4 6.9 31.8C6.2 28.4 6.2 22 6.9 18.6C7.2 17 8 16.1 9.6 15.8Z" fill="black"/>',
      '      <circle cx="37" cy="19.3" r="4.1" fill="black"/>',
      '      <rect x="32.6" y="25.2" width="8.8" height="5.6" rx="0.6" stroke="black" stroke-width="0.95" fill="none"/>',
      '      <line x1="33.6" y1="26.6" x2="40.4" y2="26.6" stroke="black" stroke-width="0.85"/>',
      '      <line x1="33.6" y1="28" x2="40.4" y2="28" stroke="black" stroke-width="0.85"/>',
      '      <line x1="33.6" y1="29.4" x2="40.4" y2="29.4" stroke="black" stroke-width="0.85"/>',
      '      <rect x="32.6" y="32.4" width="8.8" height="2.9" rx="0.5" stroke="black" stroke-width="0.95" fill="none"/>',
      '    </mask>',
      '  </defs>',
      '  <path d="M19.5 3.2L30.8 12.2L42.8 3.2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
      '  <rect x="2.2" y="11.8" width="43.6" height="27.2" rx="4.2" fill="currentColor" mask="url(#shanti-tv-cutout-mask)"/>',
      '  <path d="M10.4 17.1C14 16.4 22.4 16.4 26 17.1C27.2 17.3 27.9 18 28.1 19.3C28.7 22.3 28.7 28.1 28.1 31.1C27.9 32.4 27.2 33.1 26 33.3C22.4 34 14 34 10.4 33.3C9.2 33.1 8.5 32.4 8.3 31.1C7.7 28.1 7.7 22.3 8.3 19.3C8.5 18 9.2 17.3 10.4 17.1Z" fill="none" stroke="currentColor" stroke-width="1.25"/>',
      '  <circle cx="37" cy="19.3" r="2.9" stroke="currentColor" stroke-width="0.9" fill="none"/>',
      '  <circle cx="37" cy="19.3" r="1.65" fill="currentColor"/>',
      '  <path d="M9 38.8L6.6 42.6H10.6L13.2 38.8H9Z" fill="currentColor"/>',
      '  <path d="M39 38.8L41.4 42.6H37.4L34.8 38.8H39Z" fill="currentColor"/>',
      '</svg>'
    ].join('');
    var screen = null;
    tvBtn.addEventListener('click', function (e) {
      e.preventDefault();
      openRetroTv();
    });

    // Direct links: #tv, #tv=cat|superman|mars|zender|launch, ?tv=1|true|cat|superman|mars|zender|launch
    function tvLinkRequest() {
      var h = (location.hash || '').toLowerCase();
      var q = '';
      try { q = (new URLSearchParams(location.search).get('tv') || '').toLowerCase(); } catch (_) {}
      if (h === '#tv') return 'open';
      if (h.indexOf('#tv=') === 0) { var hs = h.slice(4); return hs === 'launch' ? 'zender' : (hs || 'open'); }
      if (q === '1' || q === 'true') return 'open';
      if (q === 'launch') return 'zender';
      if (q === 'cat' || q === 'superman' || q === 'mars' || q === 'zender' || q === 'filmdeck' || q === 'gmg' || q === 'test' || q === 'pong' || q === 'breakout') return q;
      if (q) return 'open';
      return '';
    }
    function openTvFromLink() {
      var req = tvLinkRequest();
      if (!req || tvState.isOpen) return;
      openRetroTv();
      var clips = { cat: '', superman: 'assets/tv-video/superman-cat-tv.mp4?v=20261221s', mars: 'assets/tv-video/mars-landing-tv.mp4?v=20261221m', zender: 'assets/tv-video/zender-tv.mp4?v=20261221zb', filmdeck: 'assets/tv-video/filmdeck-forest-tv.mp4?v=20261222f', gmg: 'assets/tv-video/gmg-guilds-tv.mp4?v=20261222o' };
      if (req === 'breakout') {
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
    tvState.channels = withTestChannel(buildFounderChannels()).concat(buildNewsChannels());
    renderMiniTvSlides(buildDefaultTvSlides());
  }

  var TV_FELINE_ORDER = ['lion', 'tiger', 'jaguar', 'lynx', 'puma', 'cat', 'kitty'];
  var TV_FELINE_BY_SLUG = { tim: 'kitty', chris: 'lion', sander: 'lynx', iris: 'puma', igor: 'cat', nancy: 'tiger', tinai: 'puma', sophia: 'jaguar' };
  function tvFallbackFeline(slug, idx) {
    var key = String(slug || '').toLowerCase();
    if (TV_FELINE_BY_SLUG[key]) return TV_FELINE_BY_SLUG[key];
    return TV_FELINE_ORDER[(idx || 0) % TV_FELINE_ORDER.length];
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
            favorite_feline: p.favorite_feline || tvFallbackFeline(p.slug, profileChannels.length),
            href: resolveMenuHref('profile/?u=' + encodeURIComponent(p.slug)),
            cta: 'Open Profile'
          });
        }
        if (profileChannels.length) {
          tvState.channels = withTestChannel(profileChannels).concat(buildNewsChannels());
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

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
    if (modal.hidden) return;
    modal.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  document.addEventListener('click', function (e) {
    var openEl = e.target.closest ? e.target.closest('[data-guidelines-open]') : null;
    if (openEl) {
      e.preventDefault();
      openGuidelines(openEl);
      return;
    }
    var closeEl = e.target.closest ? e.target.closest('[data-guidelines-close]') : null;
    if (closeEl) {
      closeGuidelines();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modal.hidden) {
        closeGuidelines();
      } else if (drawer && !drawer.hidden) {
        setMenuOpen(false);
        if (btn) btn.focus();
      }
    }
  });

  // Lightweight hover/touch prefetch for same-origin nav links
  var prefetched = typeof Set !== 'undefined' ? new Set() : null;
  function prefetchUrl(href) {
    if (!href || !prefetched) return;
    try {
      var u = new URL(href, window.location.href);
      if (u.origin !== window.location.origin) return;
      if (u.pathname === window.location.pathname && u.search === window.location.search) return;
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
      var key = u.pathname + u.search;
      if (prefetched.has(key)) return;
      prefetched.add(key);
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = u.href;
      document.head.appendChild(link);
    } catch (_) {}
  }

  if (nav) {
    var onPrefetchIntent = function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return;
      prefetchUrl(a.href);
    };
    nav.addEventListener('mouseenter', onPrefetchIntent, true);
    nav.addEventListener('touchstart', onPrefetchIntent, { capture: true, passive: true });
  }

  // Quietly check /api/me and update Login button when authenticated
  var loginBtn = nav ? nav.querySelector('.nav-btn-login') : null;
  if (loginBtn && typeof window.fetch === 'function') {
    window.fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.authenticated || !data.user) return;
        var rawName = (data.user.display_name || data.user.name || '').trim();
        var firstName = rawName ? rawName.split(/\s+/)[0].slice(0, 18) : 'Portal';
        loginBtn.textContent = firstName || 'Portal';
        var currentHref = loginBtn.getAttribute('href') || '';
        if (currentHref.indexOf('../') === 0 || currentHref === './') {
          loginBtn.setAttribute('href', '../personal/');
        } else {
          loginBtn.setAttribute('href', './personal/');
        }
        loginBtn.setAttribute('title', 'Open your personal portal (' + (rawName || 'Member') + ')');
      })
      .catch(function () { /* Static preview or offline — stay silent */ });
  }
})();

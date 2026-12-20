(function () {
  'use strict';

  function injectCss() {
    if (document.getElementById('personal-hub-css')) return;
    var st = document.createElement('style');
    st.id = 'personal-hub-css';
    st.textContent =
      'header.site-nav{position:sticky;top:0;z-index:200}' +
      'html,body{overflow-x:clip}' +
      '.phub-bar{box-sizing:border-box;width:100%;margin:0 auto;padding:8px 0 2px;background:none;border:0;border-radius:0;box-shadow:none;text-align:center}' +
      'header.site-nav .phub-bar.is-docked{margin:.45rem auto 0;border-top:1px solid rgba(155,69,9,.14);padding-top:.5rem}' +
      '.phub-bar.is-inpage{margin:0 auto 14px}' +
      '.phub-welcome{margin:0 0 6px;font-family:Helvetica,Arial,sans-serif;font-size:.8rem;line-height:1.35;color:#7a4f25;text-align:center}' +
      '.phub-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center}' +
      '.phub-pill{display:inline-flex;align-items:center;justify-content:center;padding:4px 12px;border-radius:999px;background:#fff;border:1px solid rgba(155,69,9,.28);color:#7d3a0c;text-decoration:none;font-family:Helvetica,Arial,sans-serif;font-size:.78rem;font-weight:600;line-height:1.25;white-space:nowrap;cursor:pointer;transition:background .15s ease,transform .15s ease,border-color .15s ease}' +
      '.phub-pill:hover{background:#fce7d2;border-color:#b46017;transform:translateY(-1px)}' +
      '.phub-pill.is-active{background:#9e4720;color:#fff;border-color:#9e4720}' +
      '.phub-pill.is-active:hover{background:#873b19;border-color:#873b19}' +
      '@media (max-width:600px){.phub-welcome{font-size:.74rem;margin-bottom:5px}.phub-row{gap:4px}.phub-pill{padding:3px 9px;font-size:.72rem}}';
    document.head.appendChild(st);
  }

  function currentSection() {
    var p = (window.location.pathname || '').toLowerCase();
    if (/\/lists(\/|$)/.test(p)) return 'lists';
    if (/\/admin(\/|$)/.test(p)) return 'admin';
    if (/\/mail(\/|$)/.test(p)) return 'mail';
    if (/\/personal(\/|$)/.test(p)) return 'shifts';
    if (/\/profile(\/|$)/.test(p)) {
      var sp = new URLSearchParams(window.location.search || '');
      return (sp.get('u') && !sp.get('me')) ? '' : 'profile';
    }
    return '';
  }

  function renderHub(user) {
    if (!user) return;
    injectCss();
    var existing = document.getElementById('personal-hub-bar');
    if (existing) existing.remove();

    var mount = document.getElementById('personal-hub-mount');
    if (mount) mount.innerHTML = '';
    var main = document.querySelector('main');
    var header = document.querySelector('header.site-nav');
    var circles = header && header.querySelector('nav.circles');
    var dock = Boolean(circles) && !isRailMode();
    if (!dock && !mount && !main) return;

    var sec = currentSection();
    // Personal menu only on own hub pages (own profile, admin, lists, mail, shifts)
    if (!sec) { if (mount) mount.style.display = 'none'; return; }
    var isAdmin = Boolean(user.is_admin || user.role === 'admin');
    var firstName = String(user.display_name || user.name || '').trim().split(/\s+/)[0];

    var bar = document.createElement('section');
    bar.id = 'personal-hub-bar';
    bar.className = 'phub-bar';
    bar.setAttribute('aria-label', 'Personal navigation');

    var p = document.createElement('p');
    p.className = 'phub-welcome';
    p.textContent = 'Welcome home' + (firstName ? ', ' + firstName : '') + '. Here is your personal menu:';
    bar.appendChild(p);

    var row = document.createElement('div');
    row.className = 'phub-row';

    function addLink(label, href, key) {
      var a = document.createElement('a');
      a.className = 'phub-pill' + (sec === key ? ' is-active' : '');
      a.href = href;
      a.textContent = label;
      row.appendChild(a);
    }

    function addBtn(label, key, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'phub-pill' + (sec === key ? ' is-active' : '');
      b.textContent = label;
      b.addEventListener('click', onClick);
      row.appendChild(b);
    }

    addLink('Edit profile', '../profile/?me=1', 'profile');

    if (isAdmin) {
      addLink('Admin', '../admin/', 'admin');
      addLink('Lists', '../lists/', 'lists');
      addLink('Mail', '../mail/', 'mail');
    }
    addLink('Shifts', '../personal/', 'shifts');

    addBtn('Sign out', '', function () {
      this.disabled = true;
      fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
        .catch(function () {})
        .finally(function () { window.location.href = '../about/'; });
    });

    bar.appendChild(row);
    if (dock) {
      bar.className += ' is-docked';
      circles.parentNode.insertBefore(bar, circles.nextSibling);
      syncWidth();
    } else {
      bar.className += ' is-inpage';
      if (mount) mount.appendChild(bar);
      else main.insertBefore(bar, main.firstChild);
    }
    lastUser = user;
  }

  var lastUser = null;
  function isRailMode() {
    return Boolean(window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches);
  }
  function syncWidth() {
    var bar = document.getElementById('personal-hub-bar');
    var circles = document.querySelector('header.site-nav nav.circles');
    if (!bar || !circles || !bar.classList.contains('is-docked')) return;
    var w = circles.getBoundingClientRect().width;
    bar.style.maxWidth = w > 0 ? Math.round(w) + 'px' : '';
  }
  var wasRail = null;
  window.addEventListener('resize', function () {
    var rail = isRailMode();
    if (lastUser && wasRail !== null && rail !== wasRail) renderHub(lastUser);
    wasRail = rail;
    syncWidth();
  });
  wasRail = isRailMode();
  window.addEventListener('load', syncWidth);

  window.__shantiHubRender = renderHub;

  // Called by top-menu.js on every SPA navigation / popstate: the header is persistent,
  // so the docked bar must be removed when leaving a personal page and re-rendered when returning.
  function syncHub() {
    var sec = currentSection();
    var mount = document.getElementById('personal-hub-mount');
    if (!sec) {
      var bar = document.getElementById('personal-hub-bar');
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      if (mount) { mount.innerHTML = ''; mount.style.display = 'none'; }
      return;
    }
    var u = lastUser || window.__shantiMe;
    if (u) { if (mount) mount.style.display = ''; renderHub(u); }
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

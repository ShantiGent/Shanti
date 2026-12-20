(function () {
  'use strict';

  function injectCss() {
    if (document.getElementById('personal-hub-css')) return;
    var st = document.createElement('style');
    st.id = 'personal-hub-css';
    st.textContent =
      '.phub-bar{margin:0 auto 16px;padding:10px 14px;border-radius:14px;background:linear-gradient(135deg,#fff9f0,#fbead5);border:1px solid rgba(155,69,9,.22);box-shadow:0 4px 14px rgba(90,42,8,.05);box-sizing:border-box;width:100%;max-width:100%}' +
      '.phub-welcome{margin:0 0 8px;font-family:Helvetica,Arial,sans-serif;font-size:.8rem;line-height:1.35;color:#7a4f25}' +
      '.phub-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
      '.phub-pill{display:inline-flex;align-items:center;justify-content:center;padding:5px 12px;border-radius:999px;background:#fff;border:1px solid rgba(155,69,9,.28);color:#7d3a0c;text-decoration:none;font-family:Helvetica,Arial,sans-serif;font-size:.79rem;font-weight:600;line-height:1.25;white-space:nowrap;cursor:pointer;transition:background .15s ease,transform .15s ease,border-color .15s ease}' +
      '.phub-pill:hover{background:#fce7d2;border-color:#b46017;transform:translateY(-1px)}' +
      '.phub-pill.is-active{background:#9e4720;color:#fff;border-color:#9e4720}' +
      '.phub-pill.is-active:hover{background:#873b19;border-color:#873b19}' +
      '@media (max-width:600px){.phub-bar{padding:9px 10px;margin-bottom:12px}.phub-pill{padding:5px 10px;font-size:.76rem}}';
    document.head.appendChild(st);
  }

  function currentSection() {
    var p = (window.location.pathname || '').toLowerCase();
    if (/\/lists(\/|$)/.test(p)) return 'lists';
    if (/\/admin(\/|$)/.test(p)) return 'admin';
    if (/\/mail(\/|$)/.test(p)) return 'mail';
    if (/\/personal(\/|$)/.test(p)) return 'shifts';
    if (/\/profile(\/|$)/.test(p)) return 'profile';
    return '';
  }

  function renderHub(user) {
    if (!user) return;
    injectCss();
    var existing = document.getElementById('personal-hub-bar');
    if (existing) existing.remove();

    var mount = document.getElementById('personal-hub-mount');
    var main = document.querySelector('main');
    var host = mount || main;
    if (!host) return;

    var sec = currentSection();
    var isAdmin = Boolean(user.is_admin || user.role === 'admin');
    var firstName = String(user.display_name || user.name || '').trim().split(/\s+/)[0];

    var bar = document.createElement('section');
    bar.id = 'personal-hub-bar';
    bar.className = 'phub-bar';
    bar.setAttribute('aria-label', 'Personal navigation');

    var p = document.createElement('p');
    p.className = 'phub-welcome';
    p.textContent = 'Welcome home' + (firstName ? ', ' + firstName : '') + ' — your personal shortcuts, only visible to you.';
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

    if (sec === 'profile' && typeof window.__openProfileEdit === 'function') {
      addBtn('Edit profile', 'profile', function () { window.__openProfileEdit(); });
    } else {
      addLink('Edit profile', '../profile/?me=1&edit=1', 'profile');
    }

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
    if (mount) {
      mount.innerHTML = '';
      mount.appendChild(bar);
    } else {
      host.insertBefore(bar, host.firstChild);
    }
  }

  window.__shantiHubRender = renderHub;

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

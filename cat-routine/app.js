(function () {
  'use strict';

  if (window.__catRoutineApp) {
    if (typeof window.__catRoutineApp.restore === 'function') window.__catRoutineApp.restore();
    return;
  }

  var LEGACY_DISMISS_KEY = 'cat-routine-install-dismissed';
  var deferredPrompt = window.__catInstallPrompt || null;
  var pill = null;
  var sheet = null;
  var sheetText = null;
  var installed = false;
  var observerPending = false;

  // Earlier versions permanently hid the install pill after "Not now".
  try { localStorage.removeItem(LEGACY_DISMISS_KEY); } catch (e) {}

  var initialScript = document.currentScript || document.querySelector('script[src*="cat-routine/app.js"]');
  var menuScript = document.querySelector('script[src*="assets/top-menu.js"]');
  var ROOT = window.__catRoutineRoot ? new URL(window.__catRoutineRoot) :
    initialScript && initialScript.src ? new URL('./', initialScript.src) :
    menuScript && menuScript.src ? new URL('../cat-routine/', menuScript.src) :
    new URL('/cat-routine/', location.href);

  function catRoot() { return ROOT; }

  function inCat() {
    var p = location.pathname;
    return p === ROOT.pathname.slice(0, -1) || p.indexOf(ROOT.pathname) === 0;
  }

  function standalone() {
    var nav = window.navigator;
    if (nav.standalone === true) return true;
    return ['fullscreen', 'standalone', 'minimal-ui'].some(function (mode) {
      try {
        return window.matchMedia && window.matchMedia('(display-mode: ' + mode + ')').matches;
      } catch (e) { return false; }
    });
  }

  function isIos() {
    var ua = navigator.userAgent || '';
    var platform = navigator.platform || '';
    if (/iPad|iPhone|iPod/i.test(ua) || /iPad|iPhone|iPod/i.test(platform)) return true;
    if ((platform === 'MacIntel' || /Macintosh|Mac OS X/i.test(ua)) && navigator.maxTouchPoints > 1) return true;
    return typeof navigator.standalone === 'boolean';
  }

  function isAndroid() {
    return /Android/i.test(navigator.userAgent || '');
  }

  function registerWorker() {
    if (!('serviceWorker' in navigator) || registerWorker.done) return;
    registerWorker.done = true;
    var root = catRoot();
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname, updateViaCache: 'none' }).then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
        });
      });
      return reg.update();
    }).catch(function () {});

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) {
        hadController = true;
        return;
      }
      showUpdate();
    });
  }

  var updateShown = false;
  function showUpdate() {
    if (updateShown) return;
    updateShown = true;
    var bar = document.createElement('div');
    bar.id = 'cat-app-update';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:flex;gap:8px;align-items:center;padding:8px 10px 8px 14px;border-radius:999px;background:#4A3525;color:#fbf6ee;font:600 13px/1.2 Helvetica,Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)';
    var text = document.createElement('span');
    text.textContent = 'New version';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Reload';
    btn.style.cssText = 'border:0;border-radius:999px;padding:5px 10px;background:#fbf6ee;color:#4A3525;font:600 13px Helvetica,Arial,sans-serif;cursor:pointer';
    btn.addEventListener('click', function () { location.reload(); });
    bar.appendChild(text);
    bar.appendChild(btn);
    if (document.body) document.body.appendChild(bar);
  }

  var metadataAdded = [];

  function ensureMetadata() {
    if (!document.head) return;
    var links = [
      { selector: 'link[rel~="manifest"]', rel: 'manifest', href: new URL('manifest.webmanifest', ROOT).href },
      { selector: 'link[rel="apple-touch-icon"]', rel: 'apple-touch-icon', href: new URL('icons/apple-touch-icon.png', ROOT).href }
    ];
    links.forEach(function (item) {
      var el = document.head.querySelector(item.selector);
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', item.rel);
        el.setAttribute('href', item.href);
        document.head.appendChild(el);
        metadataAdded.push(el);
      } else if (el.getAttribute('href') !== item.href) {
        el.setAttribute('href', item.href);
      }
    });
    [
      ['apple-mobile-web-app-capable', 'yes'],
      ['mobile-web-app-capable', 'yes'],
      ['apple-mobile-web-app-status-bar-style', 'black-translucent'],
      ['apple-mobile-web-app-title', 'Cat Routine'],
      ['theme-color', '#4A3525']
    ].forEach(function (item) {
      if (document.head.querySelector('meta[name="' + item[0] + '"]')) return;
      var el = document.createElement('meta');
      el.setAttribute('name', item[0]);
      el.setAttribute('content', item[1]);
      document.head.appendChild(el);
      metadataAdded.push(el);
    });
  }

  function setVisible(el, visible, display) {
    if (!el) return;
    if (el.hidden !== !visible) el.hidden = !visible;
    var value = visible ? display : 'none';
    if (el.style.getPropertyValue('display') !== value || el.style.getPropertyPriority('display') !== 'important') {
      el.style.setProperty('display', value, 'important');
    }
  }

  function hideInstall() {
    if (pill) {
      setVisible(pill, false, 'inline-flex');
      setVisible(pill.wrap, false, 'flex');
    }
    if (sheet) setVisible(sheet, false, 'block');
  }

  function findMenu() {
    var menus = document.querySelectorAll('nav.cat-menu, .cat-menu, nav[aria-label="The Cat Routine"]');
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      if (!m.hidden && getComputedStyle(m).display !== 'none') return m;
    }
    return menus[0] || null;
  }

  function makePill(menu) {
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.id = 'cat-app-install';
      pill.textContent = 'Install the app';
      pill.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin:8px auto 0;border:1px solid rgba(251,246,238,.35);border-radius:999px;padding:6px 12px;background:#4A3525;color:#fbf6ee;font:600 12px/1 Helvetica,Arial,sans-serif;letter-spacing:.02em;cursor:pointer';
      pill.addEventListener('click', onInstallClick);
      var wrap = document.createElement('div');
      wrap.id = 'cat-app-install-wrap';
      wrap.style.cssText = 'display:flex;justify-content:center;padding:2px 12px 0;position:relative;z-index:2';
      wrap.appendChild(pill);
      pill.wrap = wrap;
    }
    if (menu.parentNode && menu.nextElementSibling !== pill.wrap) {
      menu.parentNode.insertBefore(pill.wrap, menu.nextSibling);
    }
    document.querySelectorAll('#cat-app-install-wrap').forEach(function (el) {
      if (el !== pill.wrap) el.remove();
    });
    return pill;
  }

  function showSheet(android) {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'cat-app-ios-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', 'Install the app');
      sheet.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(148px + env(safe-area-inset-bottom,0px));z-index:2147483100;max-width:360px;margin:0 auto;padding:14px 16px 12px;border-radius:16px;background:#fffaf3;color:#4A3525;border:1px solid rgba(74,53,37,.18);box-shadow:0 8px 28px rgba(42,28,18,.18);font:500 14px/1.4 Helvetica,Arial,sans-serif';
      sheetText = document.createElement('p');
      sheetText.style.cssText = 'margin:0 0 10px';
      sheet.appendChild(sheetText);
      var close = document.createElement('button');
      close.type = 'button';
      close.textContent = 'Not now';
      close.style.cssText = 'border:0;background:transparent;color:#6b5a48;font:600 13px Helvetica,Arial,sans-serif;padding:0;cursor:pointer';
      close.addEventListener('click', function () {
        setVisible(sheet, false, 'block');
      });
      sheet.appendChild(close);
    }
    sheetText.textContent = android ? 'Open your browser menu, then tap Install app or Add to Home screen' : 'Tap Share, then Add to Home Screen';
    if (!sheet.isConnected) document.body.appendChild(sheet);
    setVisible(sheet, true, 'block');
  }

  function onInstallClick() {
    deferredPrompt = deferredPrompt || window.__catInstallPrompt || null;
    if (deferredPrompt && !isIos()) {
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      window.__catInstallPrompt = null;
      try {
        var result = promptEvent.prompt();
        Promise.resolve(result).then(function () {
          return promptEvent.userChoice;
        }).then(function (choice) {
          if (choice && choice.outcome === 'accepted') {
            installed = true;
            hideInstall();
          }
        }).catch(function () {});
      } catch (e) {
        showSheet(isAndroid());
      }
      return;
    }
    if (isIos()) showSheet(false);
    else if (isAndroid()) showSheet(true);
  }

  function restore() {
    if (!document.body) return;
    if (!inCat()) {
      hideInstall();
      if (pill && pill.wrap && pill.wrap.isConnected) pill.wrap.remove();
      metadataAdded.forEach(function (el) { el.remove(); });
      metadataAdded = [];
      return;
    }

    var isStandalone = standalone();
    if (isStandalone) document.documentElement.classList.add('cat-standalone');
    ensureMetadata();
    registerWorker();

    deferredPrompt = deferredPrompt || window.__catInstallPrompt || null;
    if (isStandalone || installed) {
      hideInstall();
      return;
    }
    if (!isIos() && !isAndroid() && !deferredPrompt) {
      hideInstall();
      return;
    }
    var menu = findMenu();
    if (!menu) {
      hideInstall();
      return;
    }
    // Fullscreen intentionally hides elements outside the video.
    if (document.documentElement.classList.contains('cat-pseudo-fs') && pill && pill.wrap.isConnected) return;
    var b = makePill(menu);
    setVisible(b, true, 'inline-flex');
    setVisible(b.wrap, true, 'flex');
  }

  // Keep persistent listeners outside the site's per-page cleanup.
  var addWindowListener = window.__catPersistentAdd || window.addEventListener;
  addWindowListener.call(window, 'beforeinstallprompt', function (event) {
    if (!inCat()) return;
    event.preventDefault();
    deferredPrompt = event;
    window.__catInstallPrompt = event;
    restore();
  });

  addWindowListener.call(window, 'appinstalled', function () {
    deferredPrompt = null;
    window.__catInstallPrompt = null;
    installed = true;
    hideInstall();
  });

  function boot() {
    restore();
    if (window.MutationObserver && !window.__catRoutineObserver) {
      var observer = new MutationObserver(function (records) {
        if (observerPending) return;
        var relevant = records.some(function (r) {
          var target = r.target;
          if (target === document.body || target === document.head) return true;
          var changed = Array.prototype.slice.call(r.addedNodes).concat(Array.prototype.slice.call(r.removedNodes));
          return changed.some(function (n) {
            if (n.nodeType !== 1) return false;
            if (pill && n === pill.wrap) return false;
            return n.matches('.cat-menu, nav[aria-label="The Cat Routine"], #cat-app-install-wrap') || !!n.querySelector('.cat-menu');
          });
        });
        if (!relevant) return;
        observerPending = true;
        setTimeout(function () {
          observerPending = false;
          restore();
        }, 100);
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
      window.__catRoutineObserver = observer;
    }
  }

  window.__catRoutineApp = { restore: restore };
  addWindowListener.call(window, 'shanti:after-page-swap', function () { setTimeout(restore, 0); });
  addWindowListener.call(window, 'pageshow', restore);
  addWindowListener.call(window, 'load', restore);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') restore();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

(function () {
  'use strict';

  var DISMISS_KEY = 'cat-routine-install-dismissed';
  var deferredPrompt = null;
  var pill = null;
  var sheet = null;

  function standalone() {
    var nav = window.navigator;
    if (nav.standalone === true) return true;
    return ['fullscreen', 'standalone', 'minimal-ui'].some(function (mode) {
      return window.matchMedia && window.matchMedia('(display-mode: ' + mode + ')').matches;
    });
  }

  function dismissed() {
    try { return localStorage.getItem(DISMISS_KEY) === '1'; } catch (e) { return false; }
  }

  function rememberDismiss() {
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e) {}
  }

  function isIosSafari() {
    var ua = navigator.userAgent || '';
    var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var webkit = /WebKit/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    return iOS && webkit;
  }

  function catRoot() {
    var script = document.currentScript || document.querySelector('script[src*="cat-routine/app.js"]');
    if (script && script.src) return new URL('./', script.src);
    return new URL('/cat-routine/', location.href);
  }

  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    var root = catRoot();
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname }).then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
        });
      });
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
    document.body.appendChild(bar);
  }

  function hideInstall() {
    if (pill) { pill.hidden = true; if (pill.wrap) pill.wrap.hidden = true; }
    if (sheet) sheet.hidden = true;
  }

  function makePill() {
    if (pill) return pill;
    pill = document.createElement('button');
    pill.type = 'button';
    pill.id = 'cat-app-install';
    pill.textContent = 'Install the app';
    pill.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin:8px auto 0;border:1px solid rgba(251,246,238,.35);border-radius:999px;padding:6px 12px;background:#4A3525;color:#fbf6ee;font:600 12px/1 Helvetica,Arial,sans-serif;letter-spacing:.02em;cursor:pointer';
    pill.addEventListener('click', onInstallClick);
    var wrap=document.createElement('div');
    wrap.id='cat-app-install-wrap';
    wrap.style.cssText='display:flex;justify-content:center;padding:2px 12px 0';
    wrap.appendChild(pill);
    var menu=document.querySelector('nav.cat-menu');
    if(menu&&menu.parentNode) menu.parentNode.insertBefore(wrap, menu.nextSibling);
    else document.body.appendChild(wrap);
    pill.wrap=wrap;
    return pill;
  }

  function showPill() {
    if (standalone() || dismissed()) return;
    var b=makePill(); b.hidden=false; if(b.wrap) b.wrap.hidden=false;
  }

  function showIosSheet() {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'cat-app-ios-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', 'Install the app');
      sheet.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(148px + env(safe-area-inset-bottom,0px));z-index:2147483100;max-width:360px;margin:0 auto;padding:14px 16px 12px;border-radius:16px;background:#fffaf3;color:#4A3525;border:1px solid rgba(74,53,37,.18);box-shadow:0 8px 28px rgba(42,28,18,.18);font:500 14px/1.4 Helvetica,Arial,sans-serif';
      sheet.innerHTML = '<p style="margin:0 0 10px">Tap Share, then Add to Home Screen</p>';
      var close = document.createElement('button');
      close.type = 'button';
      close.textContent = 'Not now';
      close.style.cssText = 'border:0;background:transparent;color:#6b5a48;font:600 13px Helvetica,Arial,sans-serif;padding:0;cursor:pointer';
      close.addEventListener('click', function () {
        rememberDismiss();
        hideInstall();
      });
      sheet.appendChild(close);
      document.body.appendChild(sheet);
    }
    sheet.hidden = false;
  }

  function onInstallClick() {
    if (deferredPrompt) {
      var promptEvent = deferredPrompt;
      deferredPrompt = null;
      promptEvent.prompt();
      Promise.resolve(promptEvent.userChoice).then(function (choice) {
        if (choice && choice.outcome === 'accepted') hideInstall();
        else {
          rememberDismiss();
          hideInstall();
        }
      }).catch(function () { hideInstall(); });
      return;
    }
    if (isIosSafari()) showIosSheet();
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    showPill();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    hideInstall();
  });

  function boot() {
    if (standalone()) document.documentElement.classList.add('cat-standalone');
    registerWorker();
    if (!standalone() && !dismissed() && isIosSafari()) showPill();
  }

  function restore() {
    if (standalone()) document.documentElement.classList.add('cat-standalone');
    if (pill && pill.wrap && !pill.wrap.isConnected) { var menu=document.querySelector('nav.cat-menu'); if(menu&&menu.parentNode) menu.parentNode.insertBefore(pill.wrap, menu.nextSibling); else document.body.appendChild(pill.wrap); }
    if (sheet && !sheet.isConnected) document.body.appendChild(sheet);
    if (!standalone() && !dismissed() && (deferredPrompt || isIosSafari())) showPill();
  }

  if (!window.__catRoutineApp) {
    window.__catRoutineApp = true;
    window.addEventListener('shanti:after-page-swap', function () { setTimeout(restore, 0); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    restore();
  }
})();

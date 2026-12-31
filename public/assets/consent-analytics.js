(function () {
  'use strict';

  var GA_MEASUREMENT_ID = 'G-QZHC9VVR39';
  var META_PIXEL_ID = '1710497117134064'; // Fill in the numeric Meta Pixel ID to enable the pixel after consent.

  var script = document.currentScript;
  var root = script && script.src ? new URL('../', script.src) : new URL('/', location.href);
  var path = location.pathname;
  if (path.indexOf(root.pathname) === 0) path = '/' + path.slice(root.pathname.length);

  if (/^\/(?:GMG|admin|filmdeck|lists|mail|questions|personal|profile|hub|role-choice|cat-routine\/(?:interests|dev)|private|dev|options|v2|tv-piano-test)(?:\/|$)/i.test(path)) return;
  if (window.__shantiConsentInitialized) return;
  window.__shantiConsentInitialized = true;

  var STORAGE_KEY = 'shanti-cookie-consent-v1';
  var privacyURL = new URL('privacy/', root).href;
  var choice = readChoice();
  var loaded = false;
  var host = null;
  var shadow = null;
  var returnFocus = null;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var gtag = window.gtag;

  function consentState(granted) {
    var value = granted ? 'granted' : 'denied';
    return {
      analytics_storage: value,
      ad_storage: value,
      ad_user_data: value,
      ad_personalization: value
    };
  }

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'denied',
    personalization_storage: 'denied',
    security_storage: 'denied'
  });
  gtag('set', 'ads_data_redaction', true);
  window['ga-disable-' + GA_MEASUREMENT_ID] = true;

  function readChoice() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return value === 'accepted' || value === 'declined' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function saveChoice(value) {
    choice = value;
    try { window.localStorage.setItem(STORAGE_KEY, value); } catch (e) {}
  }

  function cleanURL(value) {
    try {
      var u = new URL(value);
      var clean = new URL(u.origin + u.pathname);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (key) {
        if (u.searchParams.has(key)) clean.searchParams.set(key, u.searchParams.get(key));
      });
      return clean.href;
    } catch (e) {
      return '';
    }
  }

  function addScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function loadTrackers() {
    if (choice !== 'accepted' || loaded) return;
    loaded = true;
    window['ga-disable-' + GA_MEASUREMENT_ID] = false;
    gtag('consent', 'update', consentState(true));
    gtag('set', 'ads_data_redaction', false);
    gtag('js', new Date());
    var config = {
      page_location: cleanURL(location.href),
      page_referrer: cleanURL(document.referrer)
    };
    gtag('set', config);
    gtag('config', GA_MEASUREMENT_ID, config);
    addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID));

    var pixel = String(META_PIXEL_ID || '').trim();
    // Invitation links contain private tokens, which the Meta Pixel would otherwise collect.
    var hasInvite = new URLSearchParams(location.search).has('invite');
    try {
      if (document.referrer && new URL(document.referrer).searchParams.has('invite')) hasInvite = true;
    } catch (e) {}
    if (pixel && /^\d+$/.test(pixel) && !hasInvite) {
      if (!window.fbq) {
        var n = window.fbq = function () {
          if (n.callMethod) n.callMethod.apply(n, arguments);
          else n.queue.push(arguments);
        };
        if (!window._fbq) window._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        addScript('https://connect.facebook.net/en_US/fbevents.js');
      }
      window.fbq('consent', 'grant');
      window.fbq('set', 'autoConfig', false, pixel);
      window.fbq('init', pixel);
      window.fbq('track', 'PageView');
    }
  }

  function removeTrackingCookies() {
    var hostName = location.hostname;
    var domains = [''];
    var parts = hostName.split('.');
    for (var i = 0; i < parts.length - 1; i++) {
      var domain = parts.slice(i).join('.');
      domains.push(domain, '.' + domain);
    }
    try {
      document.cookie.split(';').forEach(function (entry) {
        var name = entry.split('=')[0].trim();
        if (!/^(?:_ga(?:_|$)|_gid$|_gat(?:_|$)|_gcl_|_fbp$|_fbc$)/.test(name)) return;
        var paths = ['/'];
        var segments = location.pathname.split('/');
        for (var j = 1; j < segments.length; j++) {
          var p = segments.slice(0, j + 1).join('/');
          if (p && paths.indexOf(p) === -1) paths.push(p);
        }
        domains.forEach(function (domain) {
          paths.forEach(function (p) {
            document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + p +
              (domain ? '; domain=' + domain : '') + '; SameSite=Lax';
          });
        });
      });
    } catch (e) {}
  }

  function stopTrackers(reload) {
    gtag('consent', 'update', consentState(false));
    gtag('set', 'ads_data_redaction', true);
    window['ga-disable-' + GA_MEASUREMENT_ID] = true;
    if (typeof window.fbq === 'function') {
      try { window.fbq('consent', 'revoke'); } catch (e) {}
    }
    removeTrackingCookies();
    if (loaded && reload) location.reload();
  }

  function hideBanner() {
    if (host) host.hidden = true;
    if (returnFocus && typeof returnFocus.focus === 'function') {
      try { returnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    returnFocus = null;
  }

  function decide(value) {
    saveChoice(value);
    hideBanner();
    if (value === 'accepted') loadTrackers();
    else stopTrackers(true);
  }

  function createBanner() {
    if (host) return;
    host = document.createElement('div');
    host.id = 'shanti-cookie-consent';
    host.setAttribute('style', 'all:initial!important;position:fixed!important;left:12px!important;right:12px!important;bottom:calc(12px + env(safe-area-inset-bottom,0px))!important;z-index:2147483000!important;display:flex!important;justify-content:center!important;pointer-events:none!important;color-scheme:only light!important;');
    shadow = host.attachShadow({ mode: 'open' });

    var style = document.createElement('style');
    style.textContent =
      ':host{color-scheme:only light}' +
      '*{box-sizing:border-box;color-scheme:only light}' +
      '.panel{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 16px;' +
      'width:auto;max-width:min(100%,760px);max-height:calc(100vh - 24px);overflow:auto;margin:0;padding:9px 14px;' +
      'background:#fbf6ee;color:#4A3525;border:1px solid rgba(74,53,37,.2);border-radius:18px;' +
      'box-shadow:0 4px 18px rgba(74,53,37,.12);font-family:Montserrat,Georgia,Arial,sans-serif;' +
      'font-size:13px;font-weight:400;line-height:1.4;text-align:left;letter-spacing:normal}' +
      '.text{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:0 8px;margin:0}' +
      'p{margin:0;padding:0;font:inherit;color:inherit}' +
      'a{color:#4A3525;text-decoration:underline;text-underline-offset:2px;font:inherit;white-space:nowrap}' +
      '.actions{display:flex;align-items:center;justify-content:center;gap:12px;flex:none}' +
      'button{font-family:Montserrat,Georgia,Arial,sans-serif;font-size:12.5px;line-height:1.2;cursor:pointer;' +
      'margin:0;min-height:32px;padding:6px 10px;border:0;border-radius:999px;box-shadow:none}' +
      '.accept{background:#4A3525;color:#fffaf2;padding:6px 18px;font-weight:500}' +
      '.accept:hover{background:#342319}' +
      '.decline{background:transparent;color:#4A3525;text-decoration:underline;text-underline-offset:2px}' +
      'button:focus-visible,a:focus-visible{outline:2px solid #4A3525;outline-offset:3px}' +
      '@media(max-width:600px){.panel{width:100%;padding:9px 12px 8px;border-radius:14px}' +
      '.text,.actions{display:contents}.text p{flex:0 0 100%;text-align:center;text-wrap:balance}.text a{order:3}.accept{order:1}.decline{order:2}.panel{gap:5px 14px}}' +
      '@media print{.panel{display:none}}';
    shadow.appendChild(style);

    var panel = document.createElement('section');
    panel.className = 'panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Cookie consent');

    var text = document.createElement('div');
    text.className = 'text';
    var message = document.createElement('p');
    message.textContent = 'We use cookies to understand visits and improve Shanti. OK?';
    var privacy = document.createElement('a');
    privacy.href = privacyURL;
    privacy.textContent = 'Privacy Policy';
    text.appendChild(message);
    text.appendChild(privacy);

    var actions = document.createElement('div');
    actions.className = 'actions';
    var accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'accept';
    accept.textContent = 'Accept';
    accept.addEventListener('click', function () { decide('accepted'); });
    var decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'decline';
    decline.textContent = 'Decline';
    decline.addEventListener('click', function () { decide('declined'); });
    actions.appendChild(accept);
    actions.appendChild(decline);
    panel.appendChild(text);
    panel.appendChild(actions);
    shadow.appendChild(panel);

    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && choice) {
        e.preventDefault();
        hideBanner();
      }
    });

    var printStyle = document.createElement('style');
    printStyle.textContent = '@media print{#shanti-cookie-consent{display:none!important}}';
    document.head.appendChild(printStyle);
    document.body.appendChild(host);
  }

  function showBanner(moveFocus) {
    if (!document.body) return;
    createBanner();
    host.hidden = false;
    host.style.setProperty('display', 'flex', 'important');
    if (moveFocus) {
      var first = shadow.querySelector('.decline');
      if (first) first.focus({ preventScroll: true });
    }
  }

  function openSettings(e) {
    if (e) e.preventDefault();
    returnFocus = e ? (e.currentTarget || document.activeElement) : document.activeElement;
    showBanner(true);
  }

  function makeSettingsLink() {
    var link = document.createElement('a');
    link.href = privacyURL + '#analytics-and-advertising';
    link.textContent = 'Cookie settings';
    link.className = 'shanti-cookie-settings';
    link.setAttribute('aria-haspopup', 'true');
    link.style.color = 'inherit';
    link.style.font = 'inherit';
    link.style.textDecoration = 'underline';
    link.style.whiteSpace = 'nowrap';
    link.addEventListener('click', openSettings);
    return link;
  }

  function addSettingsLinks() {
    var footers = document.querySelectorAll('footer');
    var added = false;
    footers.forEach(function (footer) {
      if (footer.querySelector('.shanti-cookie-settings')) {
        added = true;
        return;
      }
      var links = footer.querySelectorAll('a');
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        if (a.textContent.trim() !== 'Privacy Policy') continue;
        var parent = a.parentNode;
        parent.insertBefore(document.createTextNode(' · '), a.nextSibling);
        parent.insertBefore(makeSettingsLink(), a.nextSibling.nextSibling);
        if (parent.nodeType === 1 && getComputedStyle(parent).whiteSpace === 'nowrap') {
          parent.style.whiteSpace = 'normal';
        }
        added = true;
        break;
      }
    });

    if (!added && footers.length) {
      var footer = footers[footers.length - 1];
      var p = document.createElement('div');
      p.style.marginTop = '6px';
      var privacy = document.createElement('a');
      privacy.href = privacyURL;
      privacy.textContent = 'Privacy Policy';
      privacy.style.color = 'inherit';
      p.appendChild(privacy);
      p.appendChild(document.createTextNode(' · '));
      p.appendChild(makeSettingsLink());
      footer.appendChild(p);
    }

    document.querySelectorAll('[data-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', openSettings);
    });
  }

  function hideCorrectly() {
    if (host && host.hidden) host.style.setProperty('display', 'none', 'important');
  }

  var originalHide = hideBanner;
  hideBanner = function () {
    originalHide();
    hideCorrectly();
  };

  window.ShantiCookieConsent = {
    open: function () { openSettings(); }
  };

  function syncChoice() {
    var current;
    try {
      current = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return;
    }
    if (current !== 'accepted' && current !== 'declined') current = null;
    if (current === choice) return;
    choice = current;
    if (current === 'accepted') {
      if (host) {
        host.hidden = true;
        hideCorrectly();
      }
      loadTrackers();
    } else {
      var wasLoaded = loaded;
      stopTrackers(true);
      if (!wasLoaded && !current) showBanner(false);
      if (!wasLoaded && current && host) {
        host.hidden = true;
        hideCorrectly();
      }
    }
  }

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY || e.key === null) syncChoice();
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) syncChoice();
  });

  function init() {
    addSettingsLinks();
    if (!choice) showBanner(false);
  }

  if (choice === 'accepted') loadTrackers();
  else if (choice === 'declined') removeTrackingCookies();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

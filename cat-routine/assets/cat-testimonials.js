/* Cat Routine testimonials visibility. */
(function(){
  'use strict';
  var staticHost = /(^|\.)github\.io$/i.test(location.hostname);
  var menu = document.querySelector('nav.cat-menu');
  if (!menu) return;

  function get(path){
    var remote = staticHost && path === '/api/cat-routine/reviews-count';
    return fetch((remote ? 'https://www.shanti.gent' : '') + path, {
      credentials: remote ? 'omit' : 'same-origin',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    }).then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function count(){
    return get('/api/cat-routine/reviews-count').then(function(d){
      if (!d || !d.ok) throw new Error('Unavailable');
      return d.live === true ? 1 : 0;
    });
  }

  var sequence = 0;
  function apply(n, admin){
    if (!document.documentElement.contains(menu)) return;
    var published = n > 0;
    var visible = published || admin;
    var label = published ? 'Testimonials' : 'DEV Testimonials';
    var changed = false;
    menu.querySelectorAll('[data-cat-testimonials-tab]').forEach(function(li){
      var a = li.querySelector('a');
      if (li.hidden === visible) changed = true;
      li.hidden = !visible;
      if (a && a.textContent !== label) { a.textContent = label; changed = true; }
      if (a) {
        if (!published && admin) a.setAttribute('data-no-spa', '');
        else a.removeAttribute('data-no-spa');
      }
    });
    document.querySelectorAll('[data-cat-testimonials-pager]').forEach(function(a){
      if (a.getAttribute('rel') === 'prev') {
        a.setAttribute('href', published ? '../testimonials/' : '../science/');
        a.setAttribute('aria-label', 'Previous page: ' + (published ? 'Testimonials' : 'Science'));
        a.textContent = '\u2190 ' + (published ? 'Testimonials' : 'Science');
        a.hidden = false;
      } else {
        a.hidden = !published;
      }
    });
    var devHeading = document.getElementById('cat-dev-testimonials-title');
    if (devHeading) devHeading.textContent = label;
    var devStatus = document.getElementById('cat-dev-testimonials-status');
    if (devStatus) devStatus.textContent = published
      ? 'Testimonials are visible on the Cat Routine site.'
      : 'Not online yet. Testimonials will appear publicly when the first review is published.';
    if (changed) window.dispatchEvent(new Event('shanti:cat-testimonials-change'));
  }

  function refresh(){
    var seq = ++sequence;
    var adminPromise = staticHost ? Promise.resolve(false) :
      get('/api/cat-routine/dev-access').then(function(d){ return Boolean(d && d.allowed); }).catch(function(){ return false; });
    return Promise.all([count().catch(function(){ return 0; }), adminPromise]).then(function(v){
      if (seq !== sequence) return;
      apply(v[0], v[1]);
    });
  }

  window.__catTestimonialsRefresh = refresh;
  refresh();
  window.addEventListener('pageshow', function(e){ if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'visible' && document.documentElement.contains(menu)) refresh();
  });
})();

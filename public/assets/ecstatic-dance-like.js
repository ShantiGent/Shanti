/* Like checkboxes on the Ecstatic Dance, AmaraVillage and Waves of Music pages. */
(function(){
  'use strict';
  var config = document.querySelector('[data-ecstatic-dance-like]');
  var INTEREST = config && config.getAttribute('data-interest') || 'Ecstatic Dances';
  var PARAM = config && config.getAttribute('data-interest-param') || 'ecstatic-dance';
  var PENDING_SIGNIN = 'shanti_pending_dance_like';
  function key(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function hasInterest(list){ return Array.isArray(list) && list.some(function(s){ return key(s) === key(INTEREST); }); }
  function siteRoot(){
    var p = location.pathname;
    var m = /\/(somatic-tribal-ecstatic-dance|ecstatic-sundays|amara-village|waves-of-music)(?=\/|$)/.exec(p);
    return m ? p.slice(0, m.index) : '';
  }
  var ROOT = siteRoot();
  function url(path){ return ROOT + path; }
  function json(r){ return r.json().catch(function(){ return null; }).then(function(d){ return { status: r.status, ok: r.ok, d: d }; }); }
  function saveInterests(list){
    return fetch(url('/api/me'), {
      method:'PATCH', credentials:'same-origin',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({interests:list})
    }).then(json);
  }
  function take(name){
    try {
      var value = JSON.parse(localStorage.getItem(name) || 'null');
      if (value) localStorage.removeItem(name);
      if (!value || (value.at && Date.now() - Number(value.at) > 2 * 60 * 60 * 1000)) return null;
      return value;
    } catch (_) { return null; }
  }
  function applyPending(me){
    if (!me) return Promise.resolve(me);
    var pending = take('shanti_pending_interests');
    var signIn = take(PENDING_SIGNIN);
    var next = null;
    if (pending && Array.isArray(pending.interests) && pending.interests.length) {
      next = pending.interests.slice();
    }
    if (signIn) {
      var wanted = signIn.interest || INTEREST;
      var current = next || (Array.isArray(me.interests) ? me.interests.slice() : []);
      if (!current.some(function(x){ return key(x) === key(wanted); })) current.push(wanted);
      next = current;
    }
    if (!next) return Promise.resolve(me);
    return saveInterests(next).then(function(r){
      if (r.ok && r.d && r.d.user) return r.d.user;
      // Keep unsaved choices so a later visit can retry.
      try {
        if (pending) localStorage.setItem('shanti_pending_interests', JSON.stringify(pending));
        if (signIn) localStorage.setItem(PENDING_SIGNIN, JSON.stringify(signIn));
      } catch (_) {}
      return me;
    }).catch(function(){
      try {
        if (pending) localStorage.setItem('shanti_pending_interests', JSON.stringify(pending));
        if (signIn) localStorage.setItem(PENDING_SIGNIN, JSON.stringify(signIn));
      } catch (_) {}
      return me;
    });
  }
  function getMe(){
    var fetchUrl = url('/api/me');
    return fetch(fetchUrl, {credentials:'same-origin', headers:{'Accept':'application/json'}, cache:'no-store'})
      .then(json)
      .then(function(r){
        var user = r.d && r.d.authenticated ? r.d.user : null;
        return applyPending(user);
      })
      .catch(function(){ return null; });
  }
  function joinUrl(){
    var next = location.pathname + location.search + location.hash;
    return url('/login/') + '?interest=' + encodeURIComponent(PARAM) + '&next=' + encodeURIComponent(next) + '#join';
  }
  function init(){
    var box = document.querySelector('[data-ecstatic-dance-like]');
    if (!box || box.getAttribute('data-ready') === '1') return;
    box.setAttribute('data-ready','1');
    var input = box.querySelector('input[type="checkbox"]');
    var status = document.getElementById('ed-like-status');
    var state = {user:null, loaded:false, busy:false};
    function say(text){
      if (!status) return;
      status.textContent = text || '';
      status.hidden = !text;
    }
    function paint(){
      var liked = Boolean(state.user && hasInterest(state.user.interests));
      input.checked = liked;
      box.classList.toggle('is-liked', liked);
    }
    getMe().then(function(user){ state.user=user; state.loaded=true; paint(); });
    input.addEventListener('click', function(e){
      if (!state.loaded) { e.preventDefault(); return; }
      if (!state.user) {
        e.preventDefault();
        input.checked = false;
        location.href = joinUrl();
        return;
      }
      if (state.busy) { e.preventDefault(); return; }
      var want = input.checked;
      var current = Array.isArray(state.user.interests) ? state.user.interests.slice() : [];
      var next = want ? (hasInterest(current) ? current : current.concat([INTEREST])) :
        current.filter(function(x){ return key(x) !== key(INTEREST); });
      state.busy = true;
      box.classList.add('is-busy');
      say('');
      saveInterests(next).then(function(r){
        state.busy = false;
        box.classList.remove('is-busy');
        if (r.status === 401) { location.href = joinUrl(); return; }
        if (!r.ok || !r.d || !r.d.user) {
          paint();
          say((r.d && r.d.error) || 'Could not save. Please try again.');
          return;
        }
        state.user = r.d.user;
        paint();
      }).catch(function(){
        state.busy = false;
        box.classList.remove('is-busy');
        paint();
        say('Could not save. Please try again.');
      });
    });
    window.addEventListener('pageshow', function(e){
      if (!e.persisted) return;
      getMe().then(function(user){ state.user=user; state.loaded=true; paint(); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

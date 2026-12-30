/* Cat Routine "I like the Cat Routine" checkbox + interests/invite page. */
(function(){
  'use strict';
  var CAT = 'The Cat Routine';
  function key(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function isCat(s){ var k = key(s); return k === 'the cat routine' || k === 'cat routine'; }
  function hasCat(list){ return Array.isArray(list) && list.some(isCat); }
  function siteRoot(){
    var p = location.pathname;
    var i = p.indexOf('/cat-routine');
    return i >= 0 ? p.slice(0, i) : '';
  }
  var ROOT = siteRoot();
  function url(path){ return ROOT + path; }

  function json(r){ return r.json().catch(function(){ return null; }).then(function(d){ return { status: r.status, ok: r.ok, d: d }; }); }

  // Google/Facebook sign-ups keep the chosen interests in localStorage until the profile page
  // applies them. When the join flow returns to the Cat Routine instead, apply them here.
  function applyPendingInterests(me){
    var pending = null;
    try { pending = JSON.parse(localStorage.getItem('shanti_pending_interests') || 'null'); } catch (_) { pending = null; }
    if (!pending || !Array.isArray(pending.interests) || !pending.interests.length || !me) return Promise.resolve(me);
    try { localStorage.removeItem('shanti_pending_interests'); } catch (_) {}
    if (pending.at && Date.now() - Number(pending.at) > 2 * 60 * 60 * 1000) return Promise.resolve(me);
    return fetch(url('/api/me'), {
      method: 'PATCH', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interests: pending.interests })
    }).then(json).then(function(r){ return r.ok && r.d && r.d.user ? r.d.user : me; }).catch(function(){ return me; });
  }

  function getMe(){
    return fetch(url('/api/me'), { credentials: 'same-origin', headers: { 'Accept': 'application/json' }, cache: 'no-store' })
      .then(json)
      .then(function(r){
        if (r.status === 404) return { live: false, user: null };
        var user = r.d && r.d.authenticated ? r.d.user : null;
        return applyPendingInterests(user).then(function(u){ return { live: true, user: u }; });
      })
      .catch(function(){ return { live: false, user: null }; });
  }

  function saveInterests(list){
    return fetch(url('/api/me'), {
      method: 'PATCH', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interests: list })
    }).then(json);
  }

  function joinUrl(){
    var next = location.pathname + location.search + location.hash;
    return url('/login/') + '?interest=cat-routine&next=' + encodeURIComponent(next) + '#join';
  }

  // ---------- Checkbox in the Cat Routine menu ----------
  function initCheckbox(){
    var box = document.querySelector('[data-cat-like]');
    if (!box || box.getAttribute('data-cat-like-ready') === '1') return;
    box.setAttribute('data-cat-like-ready', '1');
    var input = box.querySelector('input[type="checkbox"]');
    var state = { user: null, live: false, loaded: false, busy: false };
    function paint(){
      var liked = Boolean(state.user && hasCat(state.user.interests));
      input.checked = liked;
      box.classList.toggle('is-liked', liked);
    }
    getMe().then(function(me){
      state.user = me.user; state.live = me.live; state.loaded = true;
      paint();
    });
    input.addEventListener('click', function(e){
      // Decide from the known sign-in state; the box is repainted afterwards.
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
      var nextList = want ? (hasCat(current) ? current : current.concat([CAT])) : current.filter(function(x){ return !isCat(x); });
      state.busy = true;
      box.classList.add('is-busy');
      saveInterests(nextList).then(function(r){
        state.busy = false;
        box.classList.remove('is-busy');
        if (r.status === 401) { location.href = joinUrl(); return; }
        if (!r.ok || !r.d || !r.d.user) { paint(); return; }
        state.user = r.d.user;
        if (want) { location.href = url('/cat-routine/interests/') + '?from=' + encodeURIComponent(location.pathname); return; }
        paint();
      }).catch(function(){
        state.busy = false;
        box.classList.remove('is-busy');
        paint();
      });
    });
    window.addEventListener('pageshow', function(e){
      if (!e.persisted) return;
      getMe().then(function(me){ state.user = me.user; state.live = me.live; state.loaded = true; paint(); });
    });
  }

  // ---------- Interests + invite page ----------
  function initInterestsPage(){
    var page = document.getElementById('cat-interests-page');
    if (!page || page.getAttribute('data-ready') === '1') return;
    page.setAttribute('data-ready', '1');
    var loading = document.getElementById('ci-loading');
    var guest = document.getElementById('ci-guest');
    var content = document.getElementById('ci-content');
    var pills = document.getElementById('ci-pills');
    var status = document.getElementById('ci-status');
    var user = null;
    var options = { before: [], lessons: [], after: [] };
    var saving = Promise.resolve();

    var guestLink = document.getElementById('ci-guest-join');
    if (guestLink) guestLink.href = url('/login/') + '?interest=cat-routine&next=' + encodeURIComponent(url('/cat-routine/interests/')) + '#join';

    function setStatus(text, kind){
      status.textContent = text || '';
      status.className = 'ci-status' + (kind ? ' ' + kind : '');
    }

    function selected(name){
      var list = user && Array.isArray(user.interests) ? user.interests : [];
      var k = key(name);
      return list.some(function(x){ return key(x) === k || (isCat(name) && isCat(x)); });
    }

    function renderPills(){
      var known = {};
      var order = [];
      function add(n, lesson){
        var k = key(n);
        if (!k || known[k]) return;
        known[k] = true;
        order.push({ name: n, lesson: lesson });
      }
      options.before.forEach(function(n){ add(n, false); });
      options.lessons.forEach(function(n){ add(n, true); });
      options.after.forEach(function(n){ add(n, false); });
      ((user && user.interests) || []).forEach(function(n){ add(n, false); });
      pills.textContent = '';
      order.forEach(function(o){
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'interest-pill' + (o.lesson ? ' is-lesson' : '');
        b.setAttribute('data-interest', o.name);
        b.setAttribute('aria-pressed', selected(o.name) ? 'true' : 'false');
        b.textContent = o.name;
        b.addEventListener('click', function(){ toggle(o.name); });
        pills.appendChild(b);
      });
    }

    function toggle(name){
      var list = (user && Array.isArray(user.interests) ? user.interests : []).slice();
      var on = selected(name);
      var next;
      if (on) next = list.filter(function(x){ return !(key(x) === key(name) || (isCat(name) && isCat(x))); });
      else next = list.concat([name]);
      setStatus('Saving…');
      saving = saving.then(function(){ return saveInterests(next); }).then(function(r){
        if (r.status === 401) { location.href = guestLink ? guestLink.href : url('/login/'); return; }
        if (!r.ok || !r.d || !r.d.user) { setStatus((r.d && r.d.error) || 'Could not save. Please try again.', 'error'); renderPills(); return; }
        user = r.d.user;
        renderPills();
        setStatus(hasCat(user.interests) ? 'Saved. The Cat Routine is one of your interests.' : 'Saved.', 'ok');
      }).catch(function(){ setStatus('Could not save. Please try again.', 'error'); renderPills(); });
    }

    function loadOptions(){
      return fetch(url('/api/interest-options'), { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(d){
          var before = ['Ecstatic Dances', 'Somatic Workshops', 'Conscious Clubbing', 'Helping Out on Events', 'Kundalini', 'Yoga'];
          var after = [CAT, 'Co-creative Projects by the Tribe', 'Retreats', 'Spanish burn (WoM)'];
          if (d && Array.isArray(d.base) && d.base.length) {
            var idx = d.base.indexOf(CAT);
            if (idx >= 0) { before = d.base.slice(0, idx); after = d.base.slice(idx); }
          }
          options.before = before;
          options.after = after;
          options.lessons = d && Array.isArray(d.teacher_lessons) ? d.teacher_lessons : [];
        })
        .catch(function(){});
    }

    Promise.all([getMe(), loadOptions()]).then(function(res){
      var me = res[0];
      loading.hidden = true;
      if (!me.user) { guest.hidden = false; return; }
      user = me.user;
      content.hidden = false;
      renderPills();
      var hello = document.getElementById('ci-hello');
      if (hello) hello.textContent = 'Your interests' + (user.display_name || user.name ? ' · ' + (user.display_name || user.name) : '');
    });

    var form = document.getElementById('ci-invite-form');
    var emailEl = document.getElementById('ci-invite-email');
    var letterEl = document.getElementById('ci-invite-letter');
    var btn = document.getElementById('ci-invite-send');
    var msg = document.getElementById('ci-invite-msg');
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var email = emailEl.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.className = 'ci-status error';
        msg.textContent = 'Please enter a valid email address.';
        emailEl.focus();
        return;
      }
      btn.disabled = true;
      msg.className = 'ci-status';
      msg.textContent = 'Sending…';
      fetch(url('/api/cat-routine/invite'), {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, message: letterEl.value })
      }).then(json).then(function(r){
        btn.disabled = false;
        if (r.ok && r.d && r.d.ok) {
          msg.className = 'ci-status ok';
          msg.textContent = 'Invitation sent to ' + email + '.';
          emailEl.value = '';
        } else {
          msg.className = 'ci-status error';
          msg.textContent = (r.d && r.d.error) || 'Could not send the invitation. Please try again.';
        }
      }).catch(function(){
        btn.disabled = false;
        msg.className = 'ci-status error';
        msg.textContent = 'Connection error. Please try again.';
      });
    });
  }


  // ---------- Copy / share the Cat Routine link ----------
  function shareLink(){
    var params = new URLSearchParams(location.search);
    var raw = params.get('from') || params.get('next') || '';
    var path = '/cat-routine/';
    if (raw) {
      try {
        var u = new URL(raw, 'https://shanti.gent/');
        var p = u.pathname || '';
        var i = p.indexOf('/cat-routine');
        if (i >= 0 && (u.hostname === 'shanti.gent' || u.hostname === 'www.shanti.gent' || u.hostname === location.hostname)) {
          p = p.slice(i);
          if (/^\/cat-routine\/interests\/?$/.test(p)) p = '/cat-routine/';
          if (/^\/cat-routine(\/|$)/.test(p) && !/[<>"']/.test(p)) path = p;
        }
      } catch (_) {}
    }
    if (path.charAt(path.length - 1) !== '/' && !/\.[a-z0-9]+$/i.test(path)) path += '/';
    return 'https://shanti.gent' + path;
  }

  function initShare(){
    var copyBtn = document.getElementById('ci-copy-link');
    if (!copyBtn || copyBtn.getAttribute('data-ready') === '1') return;
    copyBtn.setAttribute('data-ready', '1');
    var link = shareLink();
    var shown = document.getElementById('ci-share-url');
    if (shown) shown.textContent = link;
    var msg = document.getElementById('ci-share-msg');
    function say(text, kind){
      if (!msg) return;
      msg.textContent = text || '';
      msg.className = 'ci-status' + (kind ? ' ' + kind : '');
    }
    function fallbackCopy(){
      var ta = document.createElement('textarea');
      ta.value = link;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
      return ok;
    }
    copyBtn.addEventListener('click', function(){
      function done(ok){ say(ok ? 'Link copied' : 'Copy this link: ' + link, ok ? 'ok' : ''); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function(){ done(true); }).catch(function(){ done(fallbackCopy()); });
      } else {
        done(fallbackCopy());
      }
    });
    var shareBtn = document.getElementById('ci-share-native');
    if (shareBtn && typeof navigator.share === 'function') {
      shareBtn.hidden = false;
      shareBtn.addEventListener('click', function(){
        navigator.share({
          title: 'The Cat Routine',
          text: 'The Cat Routine: about a minute a day to gently strengthen your back.',
          url: link
        }).catch(function(){});
      });
    }
  }

  // ---------- Keep the Cat Routine menu within the width of the five circles ----------
  function initMenuWidth(){
    var nav = document.querySelector('nav.cat-menu');
    if (!nav) return;
    var fit = nav.querySelector('.cat-menu-fit');
    var list = fit && fit.querySelector('ul.primary');
    var top = fit && fit.querySelector('.cat-menu-top');
    if (!fit || !list || !top || fit.getAttribute('data-menu-width') === '1') return;
    fit.setAttribute('data-menu-width', '1');
    var desktop = window.matchMedia('(min-width:601px)');
    var scheduled = false;

    function textRect(el){
      var r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect();
    }
    function items(){
      return Array.prototype.filter.call(list.children, function(li){
        return !li.classList.contains('cat-menu-break') && li.querySelector('a') && getComputedStyle(li).display !== 'none';
      });
    }
    function sum(ws, from, to, gap){
      var total = 0;
      for (var i = from; i < to; i++) total += ws[i];
      return total + Math.max(0, to - from - 1) * gap;
    }
    function layout(){
      scheduled = false;
      var br = list.querySelector(':scope > .cat-menu-break');
      if (list.hasAttribute('data-cat-mobile-fit')) {
        ['width','max-width','margin-left','margin-right','column-gap'].forEach(function(prop){list.style.removeProperty(prop);});
        list.removeAttribute('data-cat-mobile-fit');
        if (br) {br.remove(); br=null;}
      }
      list.querySelectorAll('a[data-cat-mobile-fit]').forEach(function(anchor){
        ['font-size','padding-left','padding-right'].forEach(function(prop){anchor.style.removeProperty(prop);});
        anchor.removeAttribute('data-cat-mobile-fit');
      });
      list.querySelectorAll('[data-cat-spread-pill]').forEach(function(anchor){
        anchor.style.removeProperty('padding-left');
        anchor.style.removeProperty('padding-right');
        anchor.removeAttribute('data-cat-spread-pill');
      });
      list.querySelectorAll('[data-cat-spread]').forEach(function(li){
        li.style.removeProperty('margin-right');
        li.style.removeProperty('margin-left');
        li.removeAttribute('data-cat-spread');
      });
      function fitSingleLine(maxWidth) {
        var tabs = items();
        if (!tabs.length || !maxWidth) return false;
        var anchors = tabs.map(function(li){return li.querySelector('a');});
        var base = getComputedStyle(anchors[0]);
        var font = parseFloat(base.fontSize);
        var pad = parseFloat(base.paddingLeft);
        var gap = parseFloat(getComputedStyle(list).columnGap) || 0;
        function width() {
          var g = parseFloat(getComputedStyle(list).columnGap) || 0;
          return sum(anchors.map(function(a){return a.getBoundingClientRect().width;}),0,anchors.length,g);
        }
        function reset() {
          list.style.removeProperty('column-gap');
          anchors.forEach(function(a){
            ['font-size','padding-left','padding-right'].forEach(function(prop){a.style.removeProperty(prop);});
            a.removeAttribute('data-cat-mobile-fit');
          });
        }
        if (width() > maxWidth + 0.5) {
          var fitted = false;
          for (var step=1;step<=20;step++) {
            var compact = Math.min(1,step/5);
            var scale = step<=5 ? 1 : 1-(step-5)*0.025;
            list.style.setProperty('column-gap',(gap+(Math.min(gap,2)-gap)*compact)+'px');
            anchors.forEach(function(a){
              var padding=pad+(Math.min(pad,5)-pad)*compact;
              a.style.setProperty('font-size',Math.max(Math.min(font,10),font*scale)+'px');
              a.style.setProperty('padding-left',padding+'px');
              a.style.setProperty('padding-right',padding+'px');
              a.setAttribute('data-cat-mobile-fit','1');
            });
            if (width() <= maxWidth) {fitted=true;break;}
          }
          if (!fitted) {reset();return false;}
        }
        if (br) {br.remove();br=null;}
        list.style.setProperty('width','100%');
        list.style.setProperty('max-width','100%');
        list.style.setProperty('margin-left','auto');
        list.style.setProperty('margin-right','auto');
        list.setAttribute('data-cat-mobile-fit','1');
        return true;
      }

      var singleCircles = document.querySelector('header.site-nav nav.circles') || document.querySelector('nav.circles');
      var singleWidth = singleCircles ? singleCircles.getBoundingClientRect().width : 0;
      var navStyle = getComputedStyle(nav);
      var navWidth = nav.clientWidth - (parseFloat(navStyle.paddingLeft)||0) - (parseFloat(navStyle.paddingRight)||0);
      if (desktop.matches) {
        singleWidth = singleWidth || 576;
        if (fit.parentElement) singleWidth=Math.min(singleWidth,fit.parentElement.clientWidth||singleWidth);
      } else {
        if (singleCircles && singleWidth) {
          var circleImages=Array.prototype.map.call(singleCircles.querySelectorAll('img'),function(im){return im.getBoundingClientRect();}).filter(function(r){return r.width>0;});
          if(circleImages.length)singleWidth=Math.min(singleWidth,Math.max.apply(null,circleImages.map(function(r){return r.right;}))-Math.min.apply(null,circleImages.map(function(r){return r.left;})));
        }
        singleWidth=Math.min(singleWidth||navWidth,fit.clientWidth||navWidth);
      }
      var singleLine=fitSingleLine(singleWidth);
      if (!singleLine && !desktop.matches && navWidth>singleWidth) {
        singleLine=fitSingleLine(navWidth);
      }
      if (singleLine) {
        if (desktop.matches) {
          fit.style.maxWidth=singleWidth+'px';
          fit.style.width=singleWidth+'px';
          top.style.paddingLeft='0px';
          top.style.paddingRight='0px';
        } else {
          fit.style.removeProperty('width');
          fit.style.removeProperty('max-width');
          top.style.removeProperty('padding-left');
          top.style.removeProperty('padding-right');
          if(singleCircles && singleCircles.getBoundingClientRect().width){
            top.style.width=Math.min(singleCircles.getBoundingClientRect().width,fit.clientWidth)+'px';
            if(top.scrollWidth>top.clientWidth+1)top.style.removeProperty('width');
          }
        }
        return;
      }

      if (!desktop.matches) {
        if (br) br.remove();
        fit.style.removeProperty('width');
        fit.style.removeProperty('max-width');
        top.style.removeProperty('padding-left');
        top.style.removeProperty('padding-right');
        var mobileCircles = document.querySelector('header.site-nav nav.circles') || document.querySelector('nav.circles');
        if (mobileCircles && mobileCircles.getBoundingClientRect().width) {
          var imgs = Array.prototype.map.call(mobileCircles.querySelectorAll('img'), function(im){ return im.getBoundingClientRect(); }).filter(function(r){ return r.width > 0; });
          var available = mobileCircles.getBoundingClientRect().width;
          if (imgs.length) available = Math.min(available, Math.max.apply(null, imgs.map(function(r){return r.right;})) - Math.min.apply(null, imgs.map(function(r){return r.left;})));
          available = Math.min(available, fit.clientWidth || available);
          var mtabs = items();
          function widestRow(){
            var rows = [];
            mtabs.forEach(function(li){
              var r = li.querySelector('a').getBoundingClientRect();
              var row = rows.find(function(x){return Math.abs(x.top-r.top)<3;});
              if (!row) rows.push({top:r.top,left:r.left,right:r.right});
              else {row.left=Math.min(row.left,r.left);row.right=Math.max(row.right,r.right);}
            });
            return Math.max.apply(null,[0].concat(rows.map(function(x){return x.right-x.left;})));
          }
          if (mtabs.length && (widestRow() > available + 0.5 || new Set(mtabs.map(function(li){return Math.round(li.getBoundingClientRect().top);})).size > 2)) {
            var mb = br || document.createElement('li');
            mb.className = 'cat-menu-break';
            mb.setAttribute('aria-hidden','true');
            mb.style.cssText = 'display:block;flex:0 0 100%;width:100%;height:0;margin:-2px 0;padding:0;border:0;';
            var anchors = mtabs.map(function(li){return li.querySelector('a');});
            var base = getComputedStyle(anchors[0]);
            var font = parseFloat(base.fontSize);
            var pad = parseFloat(base.paddingLeft);
            var msplit = 0;
            function trySplit(scale){
              list.style.setProperty('width',available+'px');
              list.style.setProperty('max-width','100%');
              list.style.setProperty('margin-left','auto');
              list.style.setProperty('margin-right','auto');
              list.setAttribute('data-cat-mobile-fit','1');
              if (scale < 1) {
                list.style.setProperty('column-gap',Math.max(2,4*scale)+'px');
                anchors.forEach(function(a){
                  a.style.setProperty('font-size',(font*scale)+'px');
                  a.style.setProperty('padding-left',Math.max(2,pad*scale)+'px');
                  a.style.setProperty('padding-right',Math.max(2,pad*scale)+'px');
                  a.setAttribute('data-cat-mobile-fit','1');
                });
              }
              var gapNow=parseFloat(getComputedStyle(list).columnGap)||0;
              var ws=anchors.map(function(a){return a.getBoundingClientRect().width;});
              var bestM=Infinity;
              msplit=0;
              for(var j=1;j<mtabs.length;j++){
                var scoreM=Math.max(sum(ws,0,j,gapNow),sum(ws,j,mtabs.length,gapNow));
                if(scoreM<bestM){bestM=scoreM;msplit=j;}
              }
              if(msplit)list.insertBefore(mb,mtabs[msplit]);
              return bestM<=available;
            }
            var fitted=false;
            for(var step=0;step<=12;step++){
              if(trySplit(1-step*.025)){fitted=true;break;}
            }
            if(!fitted){
              mb.remove();
            }
          }
        }
        if (mobileCircles && mobileCircles.getBoundingClientRect().width) {
          var cw = mobileCircles.getBoundingClientRect().width;
          // Keep both labels on one line; fall back to the available menu width
          // only if the labels cannot fit within the circles' width.
          top.style.width = Math.min(cw, fit.clientWidth) + 'px';
          if (top.scrollWidth > top.clientWidth + 1) top.style.removeProperty('width');
        }
        return;
      }
      top.style.removeProperty('width');
      var circles = document.querySelector('header.site-nav nav.circles') || document.querySelector('nav.circles');
      var max = circles && circles.getBoundingClientRect().width;
      if (!max) max = 576;
      var row = fit.parentElement;
      if (row) max = Math.min(max, row.clientWidth || max);
      fit.style.maxWidth = max + 'px';

      var tabs = items();
      if (!tabs.length) return;
      var gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      var widths = tabs.map(function(li){
        var a = li.querySelector('a');
        return a.getBoundingClientRect().width;
      });
      var single = sum(widths, 0, tabs.length, gap);
      var split = 0;
      var target = single;
      if (single > max + 0.5 && tabs.length > 1) {
        var best = Infinity;
        for (var k = 1; k < tabs.length; k++) {
          var first = sum(widths, 0, k, gap);
          var second = sum(widths, k, tabs.length, gap);
          var score = Math.max(first, second);
          if (first > max) score += 10000;
          if (second > max) score += 10000;
          if (score < best) { best = score; split = k; target = score; }
        }
      }
      if (split) {
        if (!br) {
          br = document.createElement('li');
          br.className = 'cat-menu-break';
          br.setAttribute('aria-hidden', 'true');
        }
        if (br.nextElementSibling !== tabs[split]) list.insertBefore(br, tabs[split]);
      } else if (br) {
        br.remove();
      }

      // Measure the welcome row at its natural width by checking its two contents.
      var welcome = top.querySelector('.cat-menu-welcome');
      var like = top.querySelector('.cat-like');
      var needed = 0;
      if (welcome && like) {
        var a0 = tabs[0].querySelector('a');
        var inset = 13;
        var cs = getComputedStyle(a0);
        inset = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.borderLeftWidth) || 0);
        needed = textRect(welcome).width + like.getBoundingClientRect().width + 12 + inset * 2;
      }
      // Always use the width of the five-circle row. Each line of tabs stays
      // centered with the natural pill widths and the standard gap.
      fit.style.width = max + 'px';
      top.style.paddingLeft = '0px';
      top.style.paddingRight = '0px';
    }
    function schedule(){
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(layout);
    }
    layout();
    window.addEventListener('resize', schedule);
    window.addEventListener('shanti:cat-testimonials-change', schedule);
    if (window.MutationObserver) {
      new MutationObserver(function(records){
        var relevant = records.some(function(rec){
          return Array.prototype.some.call(rec.addedNodes, function(n){ return !(n.classList && n.classList.contains('cat-menu-break')); }) ||
                 Array.prototype.some.call(rec.removedNodes, function(n){ return !(n.classList && n.classList.contains('cat-menu-break')); });
        });
        if (relevant) schedule();
      }).observe(list, { childList: true });
    }
    var circlesNav = document.querySelector('header.site-nav nav.circles') || document.querySelector('nav.circles');
    if (window.ResizeObserver && circlesNav) {
      var last = circlesNav.getBoundingClientRect().width;
      new ResizeObserver(function(){
        var now = circlesNav.getBoundingClientRect().width;
        if (Math.abs(now - last) > 0.1) { last = now; schedule(); }
      }).observe(circlesNav);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    window.addEventListener('pageshow', schedule);
  }

  function boot(){ initCheckbox(); initInterestsPage(); initShare(); initMenuWidth(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

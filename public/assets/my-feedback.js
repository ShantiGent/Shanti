(function () {
  'use strict';
  var mount = document.getElementById('my-feedback-testimonials');
  if (!mount) return;
  var params = new URLSearchParams(location.search);
  var suggestionsOnly = mount.getAttribute('data-view') === 'suggestions';
  var ownHub = !params.get('u') || params.get('me') === '1' || params.get('me') === 'true';
  if (!ownHub || /(^|\.)github\.io$/i.test(location.hostname)) return;

  var subjects = {
    'cat-routine': 'The Cat Routine',
    somatic: 'Somatic Tribal Ecstatic Dance',
    sundays: 'Ecstatic Sundays'
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function api(path, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    opts.cache = 'no-store';
    opts.headers = Object.assign({ Accept: 'application/json' }, opts.body ? { 'Content-Type': 'application/json' } : {});
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok || !data.ok) {
          var e = new Error(data.error || 'Could not load or save your entries. Please try again.');
          e.status = r.status;
          throw e;
        }
        return data;
      });
    });
  }
  function date(d) {
    var t = new Date(d);
    return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Brussels' });
  }

  function entry(item, kind, live) {
    var feedback = kind === 'feedback';
    var box = el('article', 'myft-entry');
    box.setAttribute('data-kind', kind);
    box.setAttribute('data-id', item.id);
    var title = el('h4', 'myft-kind ' + (feedback ? 'myft-feedback' : 'myft-testimonial'),
      (feedback ? 'Suggestion: ' : 'Review: ') + (item.subject === 'cat-routine' ? 'Cat Routine' : (subjects[item.subject] || 'Cat Routine')));
    box.appendChild(title);
    var status = '';
    if (!feedback) {
      if (item.pending_approval) status = 'Awaiting approval';
      else if (item.hidden) status = 'Hidden from the public page';
      else if (!live[item.subject]) status = 'Not live yet';
      else status = 'Public';
    }
    var meta = [date(item.created_at), status].filter(Boolean).join(' · ');
    if (meta) box.appendChild(el('p', 'myft-meta', meta));
    var body = el('div', 'myft-body', item.body || '');
    box.appendChild(body);
    var actions = el('div', 'myft-actions');
    var edit = el('button', '', 'Edit');
    edit.type = 'button';
    actions.appendChild(edit);
    box.appendChild(actions);

    edit.addEventListener('click', function () {
      var form = el('form', 'myft-form');
      var label = el('label', '', feedback ? 'Edit your private suggestion' : 'Edit your review');
      var ta = el('textarea');
      ta.id = 'myft-' + kind + '-' + item.id;
      label.htmlFor = ta.id;
      ta.value = item.body || '';
      ta.required = true;
      ta.minLength = 2;
      ta.maxLength = feedback ? 3000 : 2000;
      ta.rows = Math.min(18, Math.max(5, ta.value.split('\n').length + Math.ceil(ta.value.length / 300)));
      form.appendChild(label);
      form.appendChild(ta);
      form.appendChild(el('p', 'myft-meta', feedback
        ? 'Your suggestions remain private and are shared only with the Shanti co-founders.'
        : (item.self_submitted ? 'Your changes will be public only after another review, and only while reviews are live.' : 'Your review follows the existing visibility settings.')));
      var msg = el('p', 'myft-error');
      msg.setAttribute('role', 'alert');
      msg.hidden = true;
      form.appendChild(msg);
      var row = el('div', 'myft-actions');
      var save = el('button', 'myft-primary', 'Save changes');
      save.type = 'submit';
      var cancel = el('button', '', 'Cancel');
      cancel.type = 'button';
      row.appendChild(save);
      row.appendChild(cancel);
      form.appendChild(row);
      body.hidden = true;
      actions.hidden = true;
      box.appendChild(form);
      ta.focus();

      function error(text) {
        msg.textContent = text;
        msg.hidden = false;
      }
      cancel.addEventListener('click', function () {
        form.remove();
        body.hidden = false;
        actions.hidden = false;
        edit.focus();
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        msg.hidden = true;
        if (ta.value.trim().length < 2) { error('Please write a few words.'); return; }
        save.disabled = true;
        cancel.disabled = true;
        var path = feedback ? '/api/cat-routine/review-feedback/' + item.id : '/api/cat-routine/reviews/' + item.id;
        var payload = feedback ? { body: ta.value, expected_body: item.body } : { body: ta.value };
        api(path, { method: 'PATCH', body: JSON.stringify(payload) }).then(function () {
          return load('Changes saved.');
        }).catch(function (err) {
          save.disabled = false;
          cancel.disabled = false;
          error(err.message || 'Could not save your changes.');
        });
      });
    });
    return box;
  }

  function load(saved) {
    return api('/api/cat-routine/review-mine').then(function (mine) {
      if (!mine.signed_in) { mount.hidden = true; mount.textContent = ''; return; }
      return api('/api/cat-routine/review-feedback').then(function (fb) {
        var frag = document.createDocumentFragment();
        var notice = el('p', 'myft-saved', saved || '');
        notice.setAttribute('role', 'status');
        notice.hidden = !saved;
        frag.appendChild(notice);

        function card(title, description, items, kind, live, empty) {
          var c = el('div', 'myft-card');
          var h = el('h2', '', title);
          h.id = kind === 'testimonial' || suggestionsOnly ? 'my-feedback-title' : 'my-suggestions-title';
          c.appendChild(h);
          c.setAttribute('data-hub-entry', kind === 'testimonial' ? 'reviews' : 'suggestions');
          c.appendChild(el('p', 'myft-description', description));
          if (!suggestionsOnly) {
            var actions = el('div', 'myft-actions');
            var link = el('a', 'myft-link', kind === 'testimonial' ? 'Open Reviews' : 'Open Suggestions');
            link.href = '../hub/testimonials/' + (kind === 'testimonial' ? '' : '?view=suggestions');
            link.setAttribute('data-no-spa', '');
            actions.appendChild(link);
            c.appendChild(actions);
          }
          if (!items.length) c.appendChild(el('p', 'myft-meta myft-empty', empty));
          items.forEach(function (item) { c.appendChild(entry(item, kind, live)); });
          frag.appendChild(c);
        }
        if (!suggestionsOnly) {
          card('Reviews', 'Your reviews can appear publicly according to their approval and visibility settings.',
            mine.reviews || [], 'testimonial', mine.live || {}, 'You have not written a review yet.');
        }
        card('Suggestions', 'Private. Only you and the Shanti co-founders can see these suggestions.',
          fb.feedback || [], 'feedback', {}, 'You have not given any suggestions yet.');
        mount.textContent = '';
        mount.appendChild(frag);
        mount.hidden = false;
        if (location.hash === '#my-feedback-testimonials' && !saved) mount.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    });
  }
  var requested = false;
  function refresh() {
    requested = true;
    load().catch(function () { mount.hidden = true; });
  }
  if (suggestionsOnly) {
    if (params.get('view') === 'suggestions') {
      window.addEventListener('shanti:suggestions-load', refresh);
      // The Hub page may already have confirmed the signed-in user.
      var compose = document.getElementById('t-compose');
      if (compose && !compose.hidden && !requested) refresh();
    }
  } else refresh();
  window.addEventListener('shanti:submission-saved', function (e) {
    if (e.detail && (!suggestionsOnly || e.detail.kind === 'feedback')) refresh();
  });
})();

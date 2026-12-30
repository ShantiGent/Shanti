(function () {
  'use strict';
  var subjects = {
    'cat-routine': 'The Cat Routine',
    somatic: 'Somatic Tribal Ecstatic Dance',
    sundays: 'Ecstatic Sundays'
  };
  var counter = 0;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function bind(trigger) {
    if (trigger.getAttribute('data-tf-bound') === '1') return;
    trigger.setAttribute('data-tf-bound', '1');
    var subject = trigger.getAttribute('data-tf-subject');
    var fixedKind = trigger.getAttribute('data-tf-kind');
    if (!Object.prototype.hasOwnProperty.call(subjects, subject)) return;
    var dialog = null;
    var sending = false;

    function open() {
      if (dialog && dialog.open) return;
      var uid = 'tf-' + (++counter) + '-';
      dialog = el('dialog', 'tf-dialog' + (subject === 'somatic' ? ' tf-somatic' : ''));
      dialog.setAttribute('aria-labelledby', uid + 'title');
      var d = dialog;
      var close = el('button', 'tf-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close');
      var content = el('div');
      d.appendChild(close);
      d.appendChild(content);
      document.body.appendChild(d);

      var profile = { name: '', email: '' };
      var drafts = { feedback: '', testimonial: '' };
      var current = null;
      var identity = { name: '', email: '' };
      var touched = { name: false, email: false };
      var fields = null;
      var previousOverflow = document.documentElement.style.overflow;

      function heading(title) {
        content.textContent = '';
        content.appendChild(el('p', 'tf-subject', subjects[subject]));
        var h = el('h2', '', title);
        h.id = uid + 'title';
        h.tabIndex = -1;
        h.style.outline = 'none';
        content.appendChild(h);
        return h;
      }
      function saveCurrent() {
        if (current && fields) {
          drafts[current] = fields.body.value;
          identity.name = fields.name.value;
          identity.email = fields.email.value;
        }
      }
      function finishClose() {
        if (sending) return;
        d.close();
      }
      close.addEventListener('click', finishClose);
      d.addEventListener('cancel', function (e) {
        if (sending) e.preventDefault();
      });
      d.addEventListener('close', function () {
        document.documentElement.style.overflow = previousOverflow;
        d.remove();
        dialog = null;
        if (document.contains(trigger)) trigger.focus({ preventScroll: true });
      });
      d.addEventListener('click', function (e) {
        if (e.target !== d) return;
        var r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) finishClose();
      });
      // Keep page shortcuts from switching pages while this dialog is open.
      d.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') e.stopPropagation();
      });

      function choice() {
        saveCurrent();
        current = null;
        fields = null;
        var h = heading('Help us make this even better');
        content.appendChild(el('p', '', 'We would love to hear about your experience. Tell us what you enjoy, or share an idea for making it even more wonderful.'));
        var choices = el('div', 'tf-choices');
        [
          ['feedback', 'Give a suggestion', 'Private. Only the Shanti co-founders will read your suggestions.'],
          ['testimonial', 'Write a review', 'Public after review. Your review and the name you enter can appear on the website once we have approved it.']
        ].forEach(function (c) {
          var b = el('button', 'tf-choice');
          b.type = 'button';
          b.appendChild(el('strong', '', c[1]));
          b.appendChild(el('span', '', c[2]));
          b.addEventListener('click', function () { form(c[0]); });
          choices.appendChild(b);
        });
        content.appendChild(choices);
        h.focus({ preventScroll: true });
      }

      function field(formEl, key, label, optional) {
        var wrap = el('label');
        wrap.appendChild(document.createTextNode(label + ' '));
        if (optional) wrap.appendChild(el('small', '', '(optional)'));
        var input = el(key === 'body' ? 'textarea' : 'input');
        input.name = key;
        input.id = uid + key;
        wrap.htmlFor = input.id;
        wrap.appendChild(input);
        formEl.appendChild(wrap);
        return input;
      }

      function form(kind) {
        current = kind;
        fields = null;
        var feedback = kind === 'feedback';
        var h = heading(feedback ? 'Give a suggestion' : 'Write a review');
        content.appendChild(el('p', '', feedback
          ? 'Your suggestions are private and go only to the Shanti co-founders. What do you love, and what could we improve?'
          : 'Your review will be public after review. We will show it with the name you enter, and only after we have approved it. Your email address is never published.'));
        var f = el('form');
        var body = field(f, 'body', feedback ? 'Your suggestion' : 'Your review');
        body.required = true;
        body.minLength = 2;
        body.maxLength = feedback ? 3000 : 2000;
        body.placeholder = feedback ? 'Share your thoughts and ideas…' : 'Share what this experience means to you…';
        body.value = drafts[kind];
        var name = field(f, 'name', feedback ? 'Your name' : 'Name to show with your review');
        name.type = 'text';
        name.required = true;
        name.maxLength = 120;
        name.autocomplete = 'name';
        name.value = identity.name || (touched.name ? '' : profile.name);
        var email = field(f, 'email', 'Email address', true);
        email.type = 'email';
        email.maxLength = 254;
        email.autocomplete = 'email';
        email.value = identity.email || (touched.email ? '' : profile.email);
        name.addEventListener('input', function () { touched.name = true; });
        email.addEventListener('input', function () { touched.email = true; });
        fields = { body: body, name: name, email: email };

        var honey = el('div', 'tf-honey');
        honey.setAttribute('aria-hidden', 'true');
        var hp = el('input');
        hp.name = 'website';
        hp.tabIndex = -1;
        hp.autocomplete = 'off';
        honey.appendChild(hp);
        f.appendChild(honey);

        var error = el('p', 'tf-error');
        error.setAttribute('role', 'alert');
        error.hidden = true;
        f.appendChild(error);

        var actions = el('div', 'tf-actions');
        var back = el('button', 'tf-secondary', fixedKind ? 'Cancel' : 'Back');
        back.type = 'button';
        back.addEventListener('click', fixedKind ? finishClose : choice);
        var send = el('button', 'tf-primary', feedback ? 'Send private suggestion' : 'Send review for approval');
        send.type = 'submit';
        actions.appendChild(back);
        actions.appendChild(send);
        f.appendChild(actions);
        content.appendChild(f);

        function showError(message) {
          error.textContent = message;
          error.hidden = false;
        }
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (sending) return;
          saveCurrent();
          error.hidden = true;
          if (body.value.trim().length < 2) { showError('Please write a few words.'); body.focus(); return; }
          if (!name.value.trim()) { showError('Please enter your name.'); name.focus(); return; }

          var base = '';
          sending = true;
          send.disabled = true;
          back.disabled = true;
          close.disabled = true;
          send.textContent = 'Sending…';
          var opts = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: base ? 'omit' : 'same-origin',
            body: JSON.stringify({
              kind: kind,
              subject: subject,
              name: name.value.trim(),
              email: email.value.trim(),
              body: body.value.trim(),
              website: hp.value
            })
          };
          fetch(base + '/api/cat-routine/review-submit', opts)
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (data) {
                if (!res.ok || !data.ok) {
                  var err = new Error(data.error || 'Your message could not be sent. Please try again.');
                  err.friendly = Boolean(data.error);
                  throw err;
                }
                return data;
              });
            })
            .then(function () {
              sending = false;
              current = null;
              fields = null;
              window.dispatchEvent(new CustomEvent('shanti:submission-saved', { detail: { kind: kind, subject: subject } }));
              var done = heading('Thank you!');
              content.appendChild(el('p', '', feedback
                ? 'Your private suggestion has been sent to the Shanti co-founders. We appreciate you helping us make this better.'
                : 'Your review has been received. It will only become public after we have reviewed and approved it, and when the reviews for this subject are live.'));
              var end = el('button', 'tf-primary', 'Close');
              end.type = 'button';
              end.addEventListener('click', finishClose);
              content.appendChild(end);
              done.focus({ preventScroll: true });
            })
            .catch(function (err) {
              sending = false;
              send.disabled = false;
              back.disabled = false;
              close.disabled = false;
              send.textContent = feedback ? 'Send private suggestion' : 'Send review for approval';
              showError(err && err.friendly ? err.message : 'Your message could not be sent. Please check your connection and try again.');
            })
            .then(function () { close.disabled = false; });
        });
        h.focus({ preventScroll: true });
      }

      document.documentElement.style.overflow = 'hidden';
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      if (fixedKind === 'feedback' || fixedKind === 'testimonial') form(fixedKind);
      else choice();

      fetch('/api/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !data.user || !document.contains(d)) return;
          var u = data.user;
          profile.name = String(u.display_name || u.name || '').slice(0, 120);
          profile.email = String(u.email || '');
          if (fields) {
            if (!touched.name && !fields.name.value) fields.name.value = profile.name;
            if (!touched.email && !fields.email.value) fields.email.value = profile.email;
          }
        })
        .catch(function () {});
    }
    trigger.addEventListener('click', open);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tf-subject]'), bind);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

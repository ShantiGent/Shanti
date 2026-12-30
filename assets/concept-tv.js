(function () {
  'use strict';
  if (window.__shantiConceptTv) return;
  window.__shantiConceptTv = true;

  var dialog = null, video = null, opener = null;
  var previousOverflow = '';

  function close() {
    if (dialog && dialog.open) dialog.close();
  }

  function cleanup() {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    document.documentElement.style.overflow = previousOverflow;
    if (opener && opener.isConnected) {
      try { opener.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function open(link) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'concept-tv-dialog';
      dialog.setAttribute('aria-labelledby', 'concept-tv-title');
      var head = document.createElement('div');
      head.className = 'concept-tv-head';
      var title = document.createElement('span');
      title.id = 'concept-tv-title';
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'concept-tv-close';
      button.textContent = 'Close';
      button.setAttribute('aria-label', 'Close Shanti TV video');
      button.addEventListener('click', close);
      head.appendChild(title);
      head.appendChild(button);
      video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.preload = 'metadata';
      dialog.appendChild(head);
      dialog.appendChild(video);
      dialog.addEventListener('click', function (e) {
        if (e.target !== dialog) return;
        var r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
      });
      dialog.addEventListener('close', cleanup);
      document.body.appendChild(dialog);
    }
    opener = link;
    var heading = dialog.querySelector('#concept-tv-title');
    heading.textContent = 'Shanti TV · ' + link.getAttribute('data-title');
    video.setAttribute('aria-label', heading.textContent);
    video.setAttribute('poster', link.getAttribute('data-poster'));
    video.setAttribute('src', link.getAttribute('href'));
    previousOverflow = document.documentElement.style.overflow;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    dialog.querySelector('.concept-tv-close').focus({ preventScroll: true });
    var playing = video.play();
    if (playing && typeof playing.catch === 'function') {
      playing.catch(function (err) {
        if (!dialog.open || (err && err.name === 'AbortError')) return;
        video.muted = true;
        var retry = video.play();
        if (retry && typeof retry.catch === 'function') retry.catch(function () {});
      });
    }
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var target = e.target;
    if (target && target.nodeType !== 1) target = target.parentElement;
    var link = target && target.closest ? target.closest('a[data-concept-tv]') : null;
    if (!link || !window.HTMLDialogElement || typeof HTMLDialogElement.prototype.showModal !== 'function') return;
    e.preventDefault();
    open(link);
  });
  window.addEventListener('pagehide', close);
  window.addEventListener('shanti:before-page-swap', close);
})();

(function () {
  var nav = document.querySelector('header.site-nav');
  if (!nav) return;
  var btn = nav.querySelector('[data-menu-toggle]');
  var drawer = nav.querySelector('#site-menu-drawer');
  if (!btn || !drawer) return;

  function setOpen(open) {
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(drawer.hidden);
  });

  document.addEventListener('click', function (e) {
    if (!drawer.hidden && !nav.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !drawer.hidden) {
      setOpen(false);
      btn.focus();
    }
  });

  drawer.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      setOpen(false);
    });
  });
})();

/* Navbar component: sticky glass state, scroll progress, mobile menu, active-section highlighting, back-to-top. */
(function (S) {
  S.components.navbar = function () {
    var nav = document.querySelector('.navbar');
    if (!nav) return;
    var toggle = nav.querySelector('.navbar__toggle');
    var menu = document.getElementById('nav-menu');
    var progress = nav.querySelector('.scroll-progress');
    var toTop = document.querySelector('.back-to-top');
    var ticking = false;

    function onScroll() {
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      nav.classList.toggle('is-scrolled', y > 20);
      if (progress) progress.style.setProperty('--scroll', max > 0 ? (y / max).toFixed(4) : 0);
      if (toTop) toTop.classList.toggle('is-visible', y > window.innerHeight * 0.8);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('is-open', open);
    }
    if (toggle && menu) {
      toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
      menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
      });
      document.addEventListener('click', function (e) {
        if (menu.classList.contains('is-open') && !nav.contains(e.target)) setOpen(false);
      });
    }

    // Highlight the nav link of the section currently in view
    var links = Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]:not(.btn)'));
    if (!('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        // Sections without a nav link (e.g. the hero) clear the highlight
        var link = map[entry.target.id];
        links.forEach(function (l) { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
        if (!link) return;
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section[id]').forEach(function (el) { io.observe(el); });
  };
})(window.Kridashala);

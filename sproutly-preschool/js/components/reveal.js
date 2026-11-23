/* Reveal component: scroll-triggered entrance animations + lazy image fade-in. */
(function (S) {
  S.components.reveal = function () {
    var pending = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    function show(el) { el.classList.add('is-visible'); }

    if (!('IntersectionObserver' in window) || S.reducedMotion) {
      pending.forEach(show);
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      pending.forEach(function (el) { io.observe(el); });

      // Fallback for fast flings / anchor jumps: anything already scrolled past is revealed too
      var raf = null;
      function sweep() {
        raf = null;
        var limit = window.innerHeight;
        pending = pending.filter(function (el) {
          if (el.classList.contains('is-visible')) return false;
          if (el.getBoundingClientRect().top < limit) { show(el); io.unobserve(el); return false; }
          return true;
        });
        if (!pending.length) window.removeEventListener('scroll', onScroll);
      }
      function onScroll() { if (!raf) raf = requestAnimationFrame(sweep); }
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('load', sweep);
    }

    document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
      function done() { img.classList.add('is-loaded'); }
      if (img.complete && img.naturalWidth) done();
      else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
    });
  };
})(window.Kridashala);

/* Counter component: animates [data-count] numbers when they enter the viewport. */
(function (S) {
  S.components.counters = function () {
    var els = document.querySelectorAll('[data-count]');
    var fmt = new Intl.NumberFormat();
    function run(el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (S.reducedMotion) { el.textContent = fmt.format(target); return; }
      var duration = 1800, start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt.format(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.textContent = el.getAttribute('data-count'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  };
})(window.Kridashala);

/* Timeline component: scroll-linked progress line and active step highlighting. */
(function (S) {
  S.components.timeline = function () {
    var tl = document.querySelector('.timeline');
    if (!tl) return;
    var items = Array.prototype.slice.call(tl.querySelectorAll('.timeline__item'));
    var raf = null;

    function update() {
      raf = null;
      var r = tl.getBoundingClientRect();
      var anchor = window.innerHeight * 0.6;
      var p = Math.min(Math.max((anchor - r.top) / r.height, 0), 1);
      tl.style.setProperty('--progress', p.toFixed(4));
      items.forEach(function (item) {
        var dot = item.querySelector('.timeline__dot').getBoundingClientRect();
        item.classList.toggle('is-active', dot.top + dot.height / 2 <= anchor);
      });
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  };
})(window.Kridashala);

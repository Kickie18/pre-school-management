/* Parallax component: pointer-driven depth for floating shapes and scroll parallax for hero media. */
(function (S) {
  S.components.parallax = function () {
    var hero = document.querySelector('.hero');
    if (!hero || S.reducedMotion) return;
    var shapes = hero.querySelectorAll('[data-depth]');
    var layers = hero.querySelectorAll('[data-parallax]');
    var mx = 0, my = 0, raf = null;

    function render() {
      raf = null;
      var y = window.scrollY;
      if (y < hero.offsetHeight * 1.2) {
        layers.forEach(function (el) {
          el.style.transform = 'translate3d(0,' + (y * parseFloat(el.dataset.parallax)).toFixed(1) + 'px,0)';
        });
      }
      shapes.forEach(function (el) {
        var d = parseFloat(el.dataset.depth);
        el.style.setProperty('--px', (mx * d * 40).toFixed(1) + 'px');
        el.style.setProperty('--py', (my * d * 40 + y * d * -0.3).toFixed(1) + 'px');
      });
    }
    function queue() { if (!raf) raf = requestAnimationFrame(render); }

    if (window.matchMedia('(pointer: fine)').matches) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width - 0.5;
        my = (e.clientY - r.top) / r.height - 0.5;
        queue();
      });
    }
    window.addEventListener('scroll', queue, { passive: true });
    render();
  };
})(window.Kridashala);

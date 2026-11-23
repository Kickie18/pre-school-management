/* Carousel component: responsive slides-per-view, dots, autoplay with pause, keyboard + swipe. */
(function (S) {
  S.components.carousel = function () {
    document.querySelectorAll('.carousel').forEach(function (root) {
      var track = root.querySelector('.carousel__track');
      var slides = Array.prototype.slice.call(track.children);
      var dotsWrap = root.querySelector('.carousel__dots');
      var prev = root.querySelector('.carousel__prev');
      var next = root.querySelector('.carousel__next');
      var pauseBtn = root.querySelector('.carousel__pause');
      var index = 0, timer = null, userPaused = S.reducedMotion, hoverPaused = false;
      var INTERVAL = 6000;

      function perView() { return parseInt(getComputedStyle(root).getPropertyValue('--per-view'), 10) || 1; }
      function maxIndex() { return Math.max(slides.length - perView(), 0); }

      function buildDots() {
        dotsWrap.innerHTML = '';
        for (var i = 0; i <= maxIndex(); i++) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Show testimonial ' + (i + 1));
          b.addEventListener('click', go.bind(null, i, true));
          dotsWrap.appendChild(b);
        }
      }

      function go(i, fromUser) {
        var m = maxIndex();
        index = i > m ? 0 : i < 0 ? m : i;
        var pv = perView();
        track.style.transform = 'translateX(' + (-index * (100 / pv)) + '%)';
        slides.forEach(function (s, n) {
          var visible = n >= index && n < index + pv;
          s.classList.toggle('is-current', visible);
          s.setAttribute('aria-hidden', String(!visible));
        });
        Array.prototype.forEach.call(dotsWrap.children, function (d, n) {
          if (n === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
        if (fromUser) restart();
      }

      function start() { stop(); if (!userPaused && !hoverPaused) timer = setInterval(function () { go(index + 1); }, INTERVAL); }
      function stop() { if (timer) clearInterval(timer); timer = null; }
      function restart() { start(); }

      prev.addEventListener('click', function () { go(index - 1, true); });
      next.addEventListener('click', function () { go(index + 1, true); });
      pauseBtn.addEventListener('click', function () {
        userPaused = !userPaused;
        pauseBtn.setAttribute('aria-pressed', String(userPaused));
        pauseBtn.setAttribute('aria-label', userPaused ? 'Start automatic rotation' : 'Pause automatic rotation');
        start();
      });
      if (userPaused) { pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.setAttribute('aria-label', 'Start automatic rotation'); }

      root.addEventListener('mouseenter', function () { hoverPaused = true; stop(); });
      root.addEventListener('mouseleave', function () { hoverPaused = false; start(); });
      root.addEventListener('focusin', function () { hoverPaused = true; stop(); });
      root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { hoverPaused = false; start(); } });
      root.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1, true); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1, true); }
      });

      var x0 = null;
      track.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      window.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1), true);
      });

      var lastPv = perView();
      window.addEventListener('resize', function () {
        if (perView() !== lastPv) { lastPv = perView(); buildDots(); go(Math.min(index, maxIndex())); }
      });

      buildDots();
      go(0);
      start();
    });
  };
})(window.Kridashala);

/* Journey component: accessible tabs (WAI-ARIA tabs pattern) for the About milestone timeline. */
(function (S) {
  S.components.journey = function () {
    document.querySelectorAll('[data-component="journey"]').forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
      var fill = root.querySelector('.journey__fill');

      function select(i, focus) {
        tabs.forEach(function (t, n) {
          var on = n === i;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
        if (fill) fill.style.setProperty('--fill', (tabs.length > 1 ? (i / (tabs.length - 1)) * 100 : 100) + '%');
        if (focus) tabs[i].focus();
      }

      tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () { select(i); });
        tab.addEventListener('keydown', function (e) {
          var k = e.key, n = null;
          if (k === 'ArrowRight') n = (i + 1) % tabs.length;
          else if (k === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
          else if (k === 'Home') n = 0;
          else if (k === 'End') n = tabs.length - 1;
          if (n !== null) { e.preventDefault(); select(n, true); }
        });
      });
      select(0);
    });
  };
})(window.Kridashala);

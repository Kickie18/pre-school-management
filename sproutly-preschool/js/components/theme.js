/* Theme component: light/dark toggle persisted to localStorage, follows OS until user chooses. */
(function (S) {
  var KEY = 'kridashala-theme';
  S.components.theme = function () {
    var root = document.documentElement;
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    var mq = window.matchMedia('(prefers-color-scheme: dark)');

    function apply(theme) {
      root.setAttribute('data-theme', theme);
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
    apply(root.getAttribute('data-theme') || 'light');

    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) { /* storage unavailable */ }
    });

    mq.addEventListener && mq.addEventListener('change', function (e) {
      var stored = null;
      try { stored = localStorage.getItem(KEY); } catch (err) { /* ignore */ }
      if (!stored) apply(e.matches ? 'dark' : 'light');
    });
  };
})(window.Kridashala);

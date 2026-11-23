/* App bootstrap: a11y polish for decorative icons, then initialise every registered component. */
(function (S) {
  document.querySelectorAll('svg.icon, .float-shape svg').forEach(function (svg) {
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
  });
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  ['theme', 'navbar', 'reveal', 'counters', 'parallax', 'journey', 'timeline', 'carousel', 'gallery', 'countdown', 'accordion', 'forms']
    .forEach(function (name) {
      var init = S.components[name];
      if (typeof init !== 'function') return;
      try { init(); } catch (err) { console.error('[Kridashala] ' + name + ' failed to initialise', err); }
    });
})(window.Kridashala);

/* Gallery component: category filtering with aria-pressed buttons and live result count. */
(function (S) {
  S.components.gallery = function () {
    var root = document.querySelector('[data-component="gallery"]');
    if (!root) return;
    var buttons = root.querySelectorAll('.filter');
    var pins = root.querySelectorAll('.pin');
    var status = document.getElementById('gallery-status');

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        buttons.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        var shown = 0;
        pins.forEach(function (pin) {
          var match = f === 'all' || pin.getAttribute('data-cat') === f;
          pin.classList.toggle('is-hidden', !match);
          if (match) {
            shown++;
            // restart entrance animation for a smooth re-layout
            pin.style.animation = 'none'; void pin.offsetWidth; pin.style.animation = '';
          }
        });
        if (status) status.textContent = 'Showing ' + shown + ' photos' + (f === 'all' ? '' : ' in ' + btn.textContent);
      });
    });
  };
})(window.Kridashala);

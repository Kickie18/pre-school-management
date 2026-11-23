/* Accordion component: one panel open at a time, animated via CSS grid rows. */
(function (S) {
  S.components.accordion = function () {
    document.querySelectorAll('.accordion').forEach(function (acc) {
      var items = Array.prototype.slice.call(acc.querySelectorAll('.accordion__item'));
      function set(item, open) {
        item.classList.toggle('is-open', open);
        item.querySelector('.accordion__btn').setAttribute('aria-expanded', String(open));
      }
      items.forEach(function (item) {
        item.querySelector('.accordion__btn').addEventListener('click', function () {
          var willOpen = !item.classList.contains('is-open');
          items.forEach(function (other) { set(other, false); });
          set(item, willOpen);
        });
      });
      if (items[0]) set(items[0], true);
    });
  };
})(window.Kridashala);

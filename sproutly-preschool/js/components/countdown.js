/* Countdown component: live days/hours/minutes/seconds until each event's data-date. */
(function (S) {
  S.components.countdown = function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.event-card[data-date]'));
    if (!cards.length) return;
    var labels = ['Days', 'Hrs', 'Min', 'Sec'];

    cards.forEach(function (card) {
      var box = card.querySelector('.countdown');
      box.setAttribute('role', 'timer');
      box.innerHTML = labels.map(function (l) {
        return '<div class="countdown__unit"><strong>00</strong><span>' + l + '</span></div>';
      }).join('');
      card._units = box.querySelectorAll('strong');
      card._target = new Date(card.getAttribute('data-date')).getTime();
      card._box = box;
    });

    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function tick() {
      var now = Date.now();
      cards.forEach(function (card) {
        var diff = card._target - now;
        if (diff <= 0) {
          if (!card._done) { card._box.innerHTML = '<p class="countdown__done">This event has taken place — see you next time!</p>'; card._done = true; }
          return;
        }
        var s = Math.floor(diff / 1000);
        var vals = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
        vals.forEach(function (v, i) { card._units[i].textContent = pad(v); });
      });
    }
    tick();
    setInterval(tick, 1000);
  };
})(window.Kridashala);

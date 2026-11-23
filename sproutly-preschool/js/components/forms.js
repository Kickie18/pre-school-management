/* Forms component: accessible client-side validation for the inquiry + newsletter forms. */
(function (S) {
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function message(field) {
    var v = field.value.trim();
    if (field.required && !v) return 'This field is required.';
    if (field.type === 'email' && v && !EMAIL.test(v)) return 'Please enter a valid email address.';
    if (field.pattern && v && !new RegExp('^(?:' + field.pattern + ')$').test(v)) return 'Please enter a valid phone number.';
    return '';
  }

  function validate(field) {
    var msg = message(field);
    var err = document.getElementById(field.getAttribute('aria-describedby'));
    field.setAttribute('aria-invalid', String(!!msg));
    if (err) err.textContent = msg;
    return !msg;
  }

  S.components.forms = function () {
    var form = document.querySelector('.contact .form');
    if (form) {
      var fields = form.querySelectorAll('input[aria-describedby], select[aria-describedby]');
      var status = form.querySelector('.form__status');
      fields.forEach(function (f) {
        f.addEventListener('blur', function () { validate(f); });
        f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') validate(f); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var firstBad = null;
        fields.forEach(function (f) { if (!validate(f) && !firstBad) firstBad = f; });
        status.className = 'form__status';
        if (firstBad) {
          status.classList.add('is-error');
          status.textContent = 'Please fix the highlighted fields.';
          firstBad.focus();
          return;
        }
        var btn = form.querySelector('[type="submit"]');
        btn.disabled = true;
        form.setAttribute('aria-busy', 'true');
        status.textContent = 'Sending…';

        var data = {};
        new FormData(form).forEach(function (value, key) { data[key] = value; });
        data.tour = form.elements.tour.checked ? 'Yes' : 'No';
        data._replyto = data.email;

        // FormSubmit's AJAX endpoint mirrors the form action: /ajax/<recipient>
        var endpoint = form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/');
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(data)
        })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (body) {
              if (!res.ok || String(body.success) === 'false') throw new Error(body.message || 'HTTP ' + res.status);
            });
          })
          .then(function () {
            var name = data.parent.trim().split(' ')[0];
            status.classList.add('is-success');
            status.textContent = 'Thank you, ' + name + '! Our admissions team will contact you within one working day.';
            form.reset();
            fields.forEach(function (f) { f.removeAttribute('aria-invalid'); });
          })
          .catch(function (err) {
            console.error('[Kridashala] inquiry failed', err);
            // Never dead-end the parent: offer a pre-filled email as a fallback (e.g. when the service is blocked by a network filter)
            var to = decodeURIComponent(form.action.split('/').pop());
            var lines = [
              'Parent name: ' + data.parent,
              'Email: ' + data.email,
              'Phone: ' + (data.phone || '-'),
              "Child's age: " + data.age,
              'Program: ' + (data.program || 'Not sure yet'),
              'Campus tour: ' + data.tour,
              '',
              data.message || ''
            ];
            var mailto = 'mailto:' + to + '?subject=' + encodeURIComponent(data._subject) + '&body=' + encodeURIComponent(lines.join('\n'));
            status.classList.add('is-error');
            status.textContent = 'Sorry, we couldn\'t send your inquiry online. ';
            var link = document.createElement('a');
            link.href = mailto;
            link.textContent = 'Send it by email instead';
            status.appendChild(link);
            status.appendChild(document.createTextNode(' or call us directly.'));
          })
          .then(function () {
            btn.disabled = false;
            form.removeAttribute('aria-busy');
          });
      });

      // Program CTA buttons pre-select the program in the inquiry form
      document.querySelectorAll('[data-program]').forEach(function (a) {
        a.addEventListener('click', function () {
          var sel = form.elements.program;
          if (sel) sel.value = a.getAttribute('data-program');
        });
      });
    }

    document.querySelectorAll('.newsletter').forEach(function (nl) {
      nl.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = nl.querySelector('input[type="email"]');
        var out = nl.querySelector('.newsletter__status');
        var ok = EMAIL.test(input.value.trim());
        input.setAttribute('aria-invalid', String(!ok));
        out.className = 'newsletter__status ' + (ok ? 'is-success' : 'is-error');
        out.textContent = ok ? 'You\'re subscribed — welcome to the Kridashala family!' : 'Please enter a valid email address.';
        if (ok) nl.reset(); else input.focus();
      });
    });
  };
})(window.Kridashala);

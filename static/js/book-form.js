// Whitespace-only and trimmed-length checks, kept from Phase 2.
(function () {
  'use strict';

  var form = document.getElementById('book-form');
  var fields = ['id_title', 'id_author', 'id_description'].map(function (id) {
    return document.getElementById(id);
  });

  function check(field) {
    var raw = field.value;
    var trimmed = raw.trim();
    clearError(field);

    if (raw !== '' && trimmed === '') {
      setError(field, 'This field cannot contain only spaces.');
    } else if (raw !== trimmed && field.minLength > 0 && trimmed.length < field.minLength) {
      setError(field, 'Please enter at least ' + field.minLength + ' non-space characters.');
    }
  }

  fields.forEach(function (field) {
    field.addEventListener('input', function () { check(field); });
    field.addEventListener('change', function () { check(field); });
  });
  form.addEventListener('submit', function () { fields.forEach(check); });

  // The cover is optional, but it must be 2 MB or smaller.
  var cover = document.getElementById('id_cover');
  cover.addEventListener('change', function () {
    var file = cover.files[0];
    clearError(cover);
    if (file && file.size > 2 * 1024 * 1024) {
      setError(cover, 'The picture must be 2 MB or smaller.');
    }
  });
})();

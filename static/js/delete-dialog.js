// Opens a Cancel / Delete dialog before a delete form is sent.
// Without JavaScript the form still posts and the server still checks permissions.
(function () {
  'use strict';

  var dialog = document.getElementById('delete-dialog');
  var pendingForm = null;

  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      pendingForm = form;
      document.getElementById('delete-name').textContent = form.dataset.confirm;
      dialog.showModal();
    });
  });

  document.getElementById('delete-cancel').addEventListener('click', function () {
    dialog.close();
  });

  document.getElementById('delete-ok').addEventListener('click', function () {
    pendingForm.submit(); // does not fire the submit event again
  });
})();

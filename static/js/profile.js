// Client-side check for the email form on the profile page.
(function () {
  'use strict';

  var form = document.getElementById('email-form');
  var email = document.getElementById('id_email');

  attachServerCheck(email, form.dataset.emailUrl,
    'This email is already registered.', onlySpacesMessage);
})();

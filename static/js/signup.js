// Client-side checks for the sign-up form. The server checks everything again.
(function () {
  'use strict';

  var form = document.getElementById('signup-form');
  var username = document.getElementById('id_username');
  var email = document.getElementById('id_email');
  var password = document.getElementById('id_password1');
  var confirmPassword = document.getElementById('id_password2');

  attachServerCheck(username, form.dataset.usernameUrl,
    'This username is already taken.', onlySpacesMessage);
  attachServerCheck(email, form.dataset.emailUrl,
    'This email is already registered.', onlySpacesMessage);

  function checkPasswords() {
    clearError(password);
    clearError(confirmPassword);
    if (onlySpacesMessage(password.value)) {
      setError(password, 'Password cannot contain only spaces.');
    }
    if (confirmPassword.value !== '' && confirmPassword.value !== password.value) {
      setError(confirmPassword, 'Passwords do not match.');
    }
  }

  [password, confirmPassword].forEach(function (field) {
    field.addEventListener('input', checkPasswords);
    field.addEventListener('change', checkPasswords);
  });
  form.addEventListener('submit', checkPasswords);
})();

(function () {
  var ROLE_LABELS = { user: 'User', admin: 'Administrator' };
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  var currentUser = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function renderSummary() {
    byId('summary-username').textContent = currentUser.username;
    byId('summary-email').textContent = currentUser.email;
    byId('summary-role').textContent = ROLE_LABELS[currentUser.role] || currentUser.role;
  }

  function renderBorrowed() {
    var books = find('books', function (book) {
      return String(book.borrowedBy) === String(currentUser.id);
    });
    var count = books.length;
    byId('borrowed-count').textContent = count + (count === 1 ? ' book' : ' books');

    var list = byId('borrowed-list');
    list.textContent = '';
    byId('borrowed-empty').hidden = count !== 0;
    list.hidden = count === 0;

    books.forEach(function (book) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.className = 'text-link';
      link.href = 'book-details.html?id=' + encodeURIComponent(book.id);
      link.textContent = book.title;
      li.appendChild(link);
      if (book.author) li.appendChild(document.createTextNode(' — ' + book.author));
      list.appendChild(li);
    });
  }

  function checkEmail(value) {
    if (value === '') return 'Email is required.';
    if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address.';
    var lower = value.toLowerCase();
    var taken = find('users', function (user) {
      return String(user.id) !== String(currentUser.id) &&
        String(user.email).trim().toLowerCase() === lower;
    });
    return taken.length > 0 ? 'This email is already registered.' : '';
  }

  function setupEmailForm() {
    var form = byId('email-form');
    var field = byId('email');
    field.value = currentUser.email;
    var validate = attachValidation(field, checkEmail);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearMessage('form-message');
      trimValue(field);
      if (!validate()) return;

      var updated = update('users', currentUser.id, { email: field.value });
      if (!updated) {
        showError('form-message', 'Could not save your changes. Please try again.');
        return;
      }
      currentUser = updated;
      renderSummary();
      showSuccess('form-message', 'Your email was updated.');
    });
  }

  function init() {
    requireLogin();
    var session = getSession();
    if (!session) return;

    currentUser = getById('users', session.id);
    if (!currentUser) {
      clearSession();
      window.location.href = 'login.html';
      return;
    }

    renderSummary();
    renderBorrowed();
    setupEmailForm();
    byId('main').hidden = false;
  }

  document.addEventListener('DOMContentLoaded', init);
})();

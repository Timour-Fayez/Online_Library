/* My Borrowed Books: shared storage + Timour's reusable card component. */
(function () {
  'use strict';
  function init() {
    if (typeof requireRole !== 'function' || typeof getSession !== 'function' ||
        typeof getAll !== 'function' || typeof update !== 'function' ||
        typeof createBookCard !== 'function') {
      var err = document.getElementById('page-error');
      err.textContent = 'This page cannot start because a shared project script is missing.';
      err.hidden = false;
      return;
    }
    requireRole('user');
    var user = getSession();
    if (!user || user.role !== 'user') return;
    var main = document.getElementById('main');
    var grid = document.getElementById('borrowed-grid');
    var empty = document.getElementById('empty-state');
    var count = document.getElementById('results-count');
    var message = document.getElementById('page-message');

    function render() {
      var books = getAll('books').filter(function (b) {
        return b.status === 'Borrowed' && String(b.borrowedBy) === String(user.id);
      });
      grid.replaceChildren();
      count.textContent = books.length + (books.length === 1 ? ' book borrowed' : ' books borrowed');
      empty.hidden = books.length !== 0;
      books.forEach(function (book) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-outline btn-sm';
        button.textContent = 'Return book';
        button.addEventListener('click', function () {
          var latest = getById('books', book.id);
          if (!latest || latest.status !== 'Borrowed' || String(latest.borrowedBy) !== String(user.id)) {
            message.textContent = 'This book is no longer borrowed by your account.';
            message.hidden = false;
            render();
            return;
          }
          var result = update('books', book.id, { status: 'Available', borrowedBy: null, borrowDate: null });
          if (!result) {
            message.textContent = 'The book could not be returned. Please try again.';
            message.hidden = false;
            return;
          }
          message.textContent = 'Book returned successfully.';
          message.hidden = false;
          render();
        });
        var card = createBookCard(book, { showStatus: true, actions: [button] });
        if (card) grid.appendChild(card);
      });
    }
    main.hidden = false;
    render();
    window.addEventListener('storage', render);
  }
  document.addEventListener('DOMContentLoaded', init);
})();

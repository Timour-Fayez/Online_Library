/* Shared delete confirmation used by Admin Books. Borrowed books cannot be deleted. */
(function () {
  'use strict';

  window.confirmDelete = function (book, onDone) {
    var session = typeof getSession === 'function' ? getSession() : null;
    if (!session || session.role !== 'admin') {
      window.alert('You do not have permission to delete books.');
      return false;
    }

    if (!book || book.id == null) return false;

    // Re-check latest record from storage at action time
    var latest = typeof getById === 'function' ? getById('books', book.id) : book;
    if (!latest) {
      window.alert('This book no longer exists.');
      if (typeof onDone === 'function') onDone();
      return false;
    }

    if (latest.status === 'Borrowed') {
      window.alert('Cannot delete "' + latest.title + '" because it is currently borrowed. It must be returned first.');
      return false;
    }

    var title = String(latest.title || 'this book');
    var confirmed = window.confirm(
      'Delete the book "' + title + '"? This data will be deleted permanently and this action cannot be undone.'
    );
    if (!confirmed) return false;

    var removed = remove('books', latest.id);
    if (!removed) {
      window.alert('The book could not be deleted. Please refresh and try again.');
      return false;
    }

    if (typeof onDone === 'function') onDone();
    return true;
  };
})();
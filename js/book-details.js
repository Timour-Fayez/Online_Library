/* book-details.js — Book Details + Borrow / Return (User only)
 * Depends on: storage.js (getById, update), auth.js (getSession, requireRole)
 * Storage table: 'books'. Status values: 'Available' | 'Borrowed'.
 */
(function () {
  'use strict';

  var TABLE = 'books';
  var STATUS_AVAILABLE = 'Available';
  var STATUS_BORROWED = 'Borrowed';

  var els = {};
  var session = null;
  var bookId = null;

  function $(id) { return document.getElementById(id); }

  function showMessage(text, type) {
    els.message.textContent = text;
    els.message.className = type === 'error' ? 'message error' : 'message success';
    els.message.hidden = false;
  }

  function clearMessage() {
    els.message.textContent = '';
    els.message.hidden = true;
  }

  function showNotFound(text) {
    els.details.hidden = true;
    els.notFound.hidden = false;
    if (text) { els.notFoundText.textContent = text; }
  }

  // Fresh read from storage (used on render AND at click time)
  function loadBook() {
    try {
      return getById(TABLE, bookId) || null;
    } catch (e) {
      return null;
    }
  }

  function isBorrowedByMe(book) {
    return book.status === STATUS_BORROWED &&
      book.borrowedBy !== null && book.borrowedBy !== undefined &&
      Number(book.borrowedBy) === Number(session.id);
  }

  function formatDate(value) {
    var d = new Date(value);
    return isNaN(d.getTime()) ? String(value) : d.toLocaleDateString();
  }
  function coverVariant(category, title) {
    var t = String(title || '').toLowerCase();
    var c = String(category || '').toLowerCase();

    if (t.includes('pride')) return 'cover--bus';
    if (t.includes('gatsby')) return 'cover--hum';
    if (t.includes('physics')) return 'cover--eng';
    if (t.includes('clean code')) return 'cover--cs';

    if (/computer|math|program|software/.test(c)) return 'cover--cs';
    if (/science|engineer|physic/.test(c)) return 'cover--eng';
    if (/fiction|novel|business|econom|finance/.test(c)) return 'cover--bus';
    if (/literature|humanit|history/.test(c)) return 'cover--hum';
    return '';
  }

  function render(book) {
    els.notFound.hidden = true;
    els.details.hidden = false;

    els.title.textContent = book.title;
    els.author.textContent = book.author;
    els.category.textContent = book.category;
    els.description.textContent = book.description;
    if (els.cover) {
      var variant = coverVariant(book.category, book.title);
      els.cover.className = variant ? 'book-cover ' + variant : 'book-cover';
      els.cover.replaceChildren();

      var coverTitle = document.createElement('span');
      coverTitle.className = 'cover__title';
      coverTitle.textContent = book.title;

      var coverAuthor = document.createElement('span');
      coverAuthor.className = 'cover__author';
      coverAuthor.textContent = book.author;

      els.cover.appendChild(coverTitle);
      els.cover.appendChild(coverAuthor);
    }

    var borrowed = book.status === STATUS_BORROWED;
    els.status.textContent = borrowed ? STATUS_BORROWED : STATUS_AVAILABLE;
    els.status.className = 'badge ' + (borrowed ? 'badge-borrowed' : 'badge-available');

    // Borrow info line
    if (borrowed) {
      var info = isBorrowedByMe(book)
        ? 'You borrowed this book'
        : 'This book is currently borrowed by another user';
      if (book.borrowDate) { info += ' on ' + formatDate(book.borrowDate); }
      els.borrowInfo.textContent = info + '.';
      els.borrowInfo.hidden = false;
    } else {
      els.borrowInfo.textContent = '';
      els.borrowInfo.hidden = true;
    }

    // Action button: Borrow (only if Available) / Return (only for the borrower)
    if (isBorrowedByMe(book)) {
      els.action.textContent = 'Return';
      els.action.dataset.mode = 'return';
      els.action.disabled = false;
    } else {
      els.action.textContent = 'Borrow';
      els.action.dataset.mode = 'borrow';
      els.action.disabled = borrowed; // disabled when borrowed by someone else
    }
  }

  function onBorrow() {
    // Re-check at click time, not only at render time
    var book = loadBook();
    if (!book) { showNotFound('This book was removed.'); return; }

    if (book.status !== STATUS_AVAILABLE) {
      showMessage('Sorry, this book is no longer available.', 'error');
      render(book);
      return;
    }

    var updated = update(TABLE, book.id, {
      status: STATUS_BORROWED,
      borrowedBy: session.id,
      borrowDate: new Date().toISOString()
    });
    if (!updated) {
      showMessage('The book could not be borrowed. Please try again.', 'error');
      render(loadBook() || book);
      return;
    }

    render(updated);
    showMessage('You have borrowed this book successfully.', 'success');
  }

  function onReturn() {
    var book = loadBook();
    if (!book) { showNotFound('This book was removed.'); return; }

    // Only the same user who borrowed it may return it
    if (!isBorrowedByMe(book)) {
      showMessage('You can only return a book that you borrowed.', 'error');
      render(book);
      return;
    }

    var updated = update(TABLE, book.id, {
      status: STATUS_AVAILABLE,
      borrowedBy: null,
      borrowDate: null
    });
    if (!updated) {
      showMessage('The book could not be returned. Please try again.', 'error');
      render(loadBook() || book);
      return;
    }

    render(updated);
    showMessage('The book was returned successfully.', 'success');
  }

  function onActionClick() {
    clearMessage();
    if (els.action.dataset.mode === 'return') { onReturn(); } else { onBorrow(); }
  }

  function init() {
    els = {
      page: $('page'),
      message: $('message'),
      notFound: $('not-found'),
      notFoundText: $('not-found-text'),
      details: $('book-details'),
      cover: $('book-cover'),
      title: $('book-title'),
      author: $('book-author'),
      category: $('book-category'),
      status: $('book-status'),
      borrowInfo: $('borrow-info'),
      description: $('book-description'),
      action: $('action-btn')
    };

    // Guard: regular users only. Page stays hidden until it passes.
    requireRole('user');
    session = getSession();
    if (!session || session.role !== 'user') { return; }
    els.page.hidden = false;

    // Read ?id= from the URL
    var raw = new URLSearchParams(window.location.search).get('id');
    var parsed = Number(raw);
    if (raw === null || raw.trim() === '' || !Number.isInteger(parsed) || parsed < 1) {
      showNotFound('No valid book id was provided.');
      return;
    }
    bookId = parsed;

    var book = loadBook();
    if (!book) { showNotFound(); return; }

    els.action.addEventListener('click', onActionClick);
    render(book);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

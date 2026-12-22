/*
 * admin-books.js  (Phase 2, Abdelrahman Gamal)
 * Admin Book List: renders every book from storage, shows the borrower's
 * username, filters the list, and hands Delete over to the shared dialog.
 *
 * Shared dependencies (loaded before this file, see admin-books.html):
 *   storage.js        -> getAll(table), getById(table, id)
 *   auth.js           -> requireRole(role), getSession()
 *   delete-dialog.js  -> confirmDelete(book, onDone)   (Ahmed Rizq)
 * No localStorage access here; everything goes through storage.js.
 */
(function () {
  'use strict';

  const BOOKS = 'books';
  const USERS = 'users';
  const FORM_PAGE = 'book-form.html';

  // Messages for the ?msg=... flag set by book-form.js after a save.
  // Fixed text only: the URL value is a key, never printed.
  const FLASH_MESSAGES = {
    added: 'Book added successfully.',
    updated: 'Book updated successfully.',
  };

  const el = {
    main: document.getElementById('main'),
    guardMessage: document.getElementById('guard-message'),
    notice: document.getElementById('page-notice'),
    toolbar: document.getElementById('toolbar'),
    filterForm: document.getElementById('filter-form'),
    search: document.getElementById('search'),
    category: document.getElementById('filter-category'),
    status: document.getElementById('filter-status'),
    clear: document.getElementById('clear-filters'),
    count: document.getElementById('result-count'),
    emptyState: document.getElementById('empty-state'),
    noResults: document.getElementById('no-results'),
    card: document.getElementById('books-card'),
    body: document.getElementById('books-body'),
  };

  // ---------- startup & guard ----------

  function missingFunctions(names) {
    return names.filter(function (name) {
      return typeof window[name] !== 'function';
    });
  }

  function isAdminSession() {
    const session = getSession();
    return Boolean(session) && session.role === 'admin';
  }

  function showGuardMessage(text) {
    el.guardMessage.textContent = text;
    el.guardMessage.hidden = false;
  }

  function init() {
    const missing = missingFunctions(['getAll', 'getById', 'requireRole', 'getSession']);
    if (missing.length > 0) {
      showGuardMessage('This page cannot start. Missing shared functions: ' + missing.join(', ') +
        '. Check that js/storage.js and js/auth.js are present.');
      return;
    }

    // requireRole() redirects guests and non-admins. The session is checked
    // again here so the page content stays hidden unless this is an admin.
    requireRole('admin');
    if (!isAdminSession()) {
      return;
    }

    el.main.hidden = false;
    showFlashMessage();
    bindEvents();
    render();
  }

  // ---------- data helpers ----------

  function readTable(table) {
    try {
      const rows = getAll(table);
      return Array.isArray(rows) ? rows : [];
    } catch (error) {
      console.error('Could not read table "' + table + '":', error);
      return [];
    }
  }

  // Map of user id -> username, so each row can show who borrowed the book.
  function buildUsernameLookup() {
    const lookup = new Map();
    readTable(USERS).forEach(function (user) {
      lookup.set(String(user.id), user.username);
    });
    return lookup;
  }

  function borrowerLabel(book, usernames) {
    if (book.status !== 'Borrowed') {
      return { text: '—', missing: false };
    }
    const hasBorrower = book.borrowedBy !== null && book.borrowedBy !== undefined && book.borrowedBy !== '';
    const username = hasBorrower ? usernames.get(String(book.borrowedBy)) : undefined;
    if (username) {
      return { text: username, missing: false };
    }
    // Borrowed, but the user record is gone or was never set.
    return { text: 'Unknown user', missing: true };
  }

  // ---------- filtering ----------

  function getFilters() {
    return {
      text: el.search.value.trim().toLowerCase(),
      category: el.category.value.trim().toLowerCase(),
      status: el.status.value.trim().toLowerCase(),
    };
  }

  function bookMatches(book, filters) {
    const title = String(book.title || '').toLowerCase();
    const author = String(book.author || '').toLowerCase();
    // The ID matches exactly, with or without "#" and "BK-" (so "5", "#5" and "BK-5" find book 5).
    const idQuery = filters.text.replace(/^#/, '').replace(/^bk-/, '');

    // Every filled-in filter must match (they combine).
    if (filters.text) {
      const textMatches = title.includes(filters.text) || author.includes(filters.text) ||
        idQuery === String(book.id);
      if (!textMatches) {
        return false;
      }
    }
    if (filters.category && String(book.category || '').toLowerCase() !== filters.category) {
      return false;
    }
    if (filters.status && String(book.status || '').toLowerCase() !== filters.status) {
      return false;
    }
    return true;
  }

  // ---------- rendering ----------

  function createCell(label) {
    const cell = document.createElement('td');
    cell.setAttribute('data-label', label);
    return cell;
  }

  function createTextCell(label, text) {
    const cell = createCell(label);
    cell.textContent = text;
    return cell;
  }

  function createStatusCell(book) {
    const cell = createCell('Status');
    const badge = document.createElement('span');
    const borrowed = book.status === 'Borrowed';
    badge.className = 'badge ' + (borrowed ? 'badge--borrowed' : 'badge--available');
    badge.textContent = borrowed ? 'Borrowed' : 'Available';
    cell.appendChild(badge);
    return cell;
  }

  function createBorrowerCell(book, usernames) {
    const cell = createCell('Borrowed By');
    const info = borrowerLabel(book, usernames);
    if (info.missing) {
      const span = document.createElement('span');
      span.className = 'muted';
      span.textContent = info.text;
      cell.appendChild(span);
    } else {
      cell.textContent = info.text;
    }
    return cell;
  }

  function createActionsCell(book) {
    const cell = createCell('Actions');
    const wrap = document.createElement('div');
    wrap.className = 'actions';

    const edit = document.createElement('a');
    edit.className = 'btn btn--edit btn--sm';
    edit.href = FORM_PAGE + '?id=' + encodeURIComponent(book.id);
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', 'Edit ' + String(book.title));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--delete btn--sm';
    del.textContent = 'Delete';
    del.dataset.action = 'delete';
    del.dataset.bookId = String(book.id);
    del.setAttribute('aria-label', 'Delete ' + String(book.title));

    wrap.appendChild(edit);
    wrap.appendChild(del);
    cell.appendChild(wrap);
    return cell;
  }

  function createRow(book, usernames) {
    const row = document.createElement('tr');
    const idCell = createCell('Book ID');
    const strong = document.createElement('strong');
    strong.textContent = '#BK-' + book.id;
    idCell.appendChild(strong);

    row.appendChild(idCell);
    row.appendChild(createTextCell('Title', String(book.title)));
    row.appendChild(createTextCell('Author', String(book.author)));
    row.appendChild(createTextCell('Category', String(book.category)));
    row.appendChild(createStatusCell(book));
    row.appendChild(createBorrowerCell(book, usernames));
    row.appendChild(createActionsCell(book));
    return row;
  }

  function render() {
    const allBooks = readTable(BOOKS);
    const usernames = buildUsernameLookup();
    const filters = getFilters();
    const visible = allBooks.filter(function (book) {
      return bookMatches(book, filters);
    });

    const hasBooks = allBooks.length > 0;
    el.emptyState.hidden = hasBooks;
    el.toolbar.hidden = !hasBooks;
    el.count.hidden = !hasBooks;
    el.noResults.hidden = !(hasBooks && visible.length === 0);
    el.card.hidden = visible.length === 0;

    el.body.replaceChildren();
    visible.forEach(function (book) {
      el.body.appendChild(createRow(book, usernames));
    });

    el.count.textContent = 'Showing ' + visible.length + ' of ' + allBooks.length +
      (allBooks.length === 1 ? ' book' : ' books');
  }

  // ---------- notices ----------

  function showNotice(text, kind) {
    el.notice.className = 'notice notice--' + kind;
    el.notice.textContent = text;
    el.notice.hidden = false;
  }

  // Shows the message sent by book-form.js, then removes ?msg= so a refresh doesn't repeat it.
  function showFlashMessage() {
    const params = new URLSearchParams(window.location.search);
    const key = params.get('msg');
    if (key && Object.prototype.hasOwnProperty.call(FLASH_MESSAGES, key)) {
      showNotice(FLASH_MESSAGES[key], 'success');
    }
    if (params.has('msg')) {
      params.delete('msg');
      const query = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : ''));
    }
  }

  // ---------- delete (delegated to the shared dialog) ----------

  function handleDeleteClick(bookId) {
    if (typeof confirmDelete !== 'function') {
      // Do not pretend deletion works: the shared piece is not loaded.
      showNotice('Delete is not available: js/delete-dialog.js (confirmDelete) was not found.', 'error');
      return;
    }

    // Always hand over the freshest copy from storage, not what was drawn earlier.
    let book = null;
    try {
      book = getById(BOOKS, Number(bookId));
    } catch (error) {
      console.error(error);
    }
    if (!book) {
      showNotice('That book no longer exists. The list has been refreshed.', 'error');
      render();
      return;
    }

    // The shared dialog decides everything about deleting (including refusing
    // Borrowed books). We only refresh the list once it reports it is done.
    // Supports both a callback and a returned Promise.
    const result = confirmDelete(book, render);
    if (result && typeof result.then === 'function') {
      result.then(render).catch(function (error) {
        console.error(error);
      });
    }
  }

  // ---------- events ----------

  function bindEvents() {
    // One delegated listener for all Delete buttons (rows are rebuilt on every render).
    el.body.addEventListener('click', function (event) {
      const button = event.target.closest('button[data-action="delete"]');
      if (button) {
        handleDeleteClick(button.dataset.bookId);
      }
    });

    el.filterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      render();
    });
    el.search.addEventListener('input', render);
    el.category.addEventListener('change', render);
    el.status.addEventListener('change', render);
    el.clear.addEventListener('click', function () {
      el.filterForm.reset();
      render();
      el.search.focus();
    });

    // Coming back with the Back button should show current data.
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && isAdminSession()) {
        render();
      }
    });
  }

  init();
})();

/*
 * catalogue.js  (Timour Fayez)
 * ---------------------------------------------------------------
 * Catalogue page: lists every book from storage and filters them by
 * title, author and category (all filled filters must match = AND).
 *
 * Depends on (loaded before this file, see catalogue.html):
 *   storage.js    getAll(table), find(table, predicate)
 *   auth.js       requireRole(role), getSession()
 *   book-card.js  createBookCard(book)
 */
(function () {
  'use strict';

  const BOOKS_TABLE = 'books'; // table name used by the team's storage.js

  let els = {};

  // ---------- helpers ----------

  // Trim + lower-case so matching ignores case and stray spaces.
  function norm(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
  }

  function readFilters() {
    return {
      title: norm(els.title.value),
      author: norm(els.author.value),
      category: norm(els.category.value)
    };
  }

  function hasActiveFilter(f) {
    return f.title !== '' || f.author !== '' || f.category !== '';
  }

  // A book matches when EVERY filled filter matches.
  // Empty filters always pass, so no filters = whole catalogue.
  function matches(book, f) {
    if (f.title && !norm(book.title).includes(f.title)) return false;
    if (f.author && !norm(book.author).includes(f.author)) return false;
    if (f.category && norm(book.category) !== f.category) return false;
    return true;
  }

  function showMessage(text) {
    els.emptyText.textContent = text;
    els.empty.hidden = false;
  }

  // ---------- category select ----------

  // Options come from the categories actually used by stored books, so the
  // list always agrees with the Add/Edit Book form whatever it contains.
  function populateCategories(books) {
    const previous = els.category.value;
    const seen = new Map(); // normalised -> original label
    books.forEach(function (b) {
      const label = String(b.category == null ? '' : b.category).trim();
      if (label && !seen.has(norm(label))) seen.set(norm(label), label);
    });
    const labels = Array.from(seen.values()).sort(function (a, b) {
      return a.localeCompare(b);
    });

    els.category.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = 'All categories';
    els.category.appendChild(all);
    labels.forEach(function (label) {
      const opt = document.createElement('option');
      opt.value = label;
      opt.textContent = label;
      els.category.appendChild(opt);
    });

    // Keep the user's choice if that category still exists.
    if (previous && seen.has(norm(previous))) els.category.value = seen.get(norm(previous));
  }

  // ---------- rendering ----------

  function render() {
    const all = getAll(BOOKS_TABLE);
    const total = Array.isArray(all) ? all.length : 0;
    const filters = readFilters();
    const filtered = hasActiveFilter(filters);

    // find() from storage.js does the filtering over the stored records.
    const found = find(BOOKS_TABLE, function (book) { return matches(book, filters); });
    const results = Array.isArray(found) ? found : [];

    els.grid.replaceChildren();
    els.empty.hidden = true;
    els.title_h.textContent = filtered ? 'Search results' : 'All books';

    if (total === 0) {
      els.count.textContent = '0 books';
      showMessage('The library has no books yet. Please check back later.');
      return;
    }

    els.count.textContent = filtered
      ? results.length + (results.length === 1 ? ' book found' : ' books found') + ' (out of ' + total + ')'
      : total + (total === 1 ? ' book' : ' books');

    if (results.length === 0) {
      showMessage('No books match your search. Try different words or clear the filters.');
      return;
    }

    const fragment = document.createDocumentFragment();
    results.forEach(function (book) {
      const card = createBookCard(book);
      if (card) fragment.appendChild(card);
    });
    els.grid.appendChild(fragment);
  }

  // Re-read the categories, then redraw.
  function refresh() {
    populateCategories(getAll(BOOKS_TABLE));
    render();
  }

  // ---------- start-up ----------

  function init() {
    els = {
      main: document.getElementById('main'),
      form: document.getElementById('filters-form'),
      title: document.getElementById('filter-title'),
      author: document.getElementById('filter-author'),
      category: document.getElementById('filter-category'),
      clear: document.getElementById('clear-filters'),
      title_h: document.getElementById('results-title'),
      count: document.getElementById('results-count'),
      empty: document.getElementById('empty-state'),
      emptyText: document.getElementById('empty-state-text'),
      grid: document.getElementById('books-grid')
    };

    // A missing shared file must not leave a blank page without explanation.
    const needed = ['getAll', 'find', 'requireRole', 'getSession', 'createBookCard'];
    const missing = needed.filter(function (name) { return typeof window[name] !== 'function'; });
    if (missing.length > 0) {
      els.main.hidden = false;
      showMessage('Cannot load the catalogue: missing shared script(s) providing ' + missing.join(', ') + '.');
      return;
    }

    // Page guard: users only. auth.js redirects anyone else; the session is
    // checked again so the content stays hidden whatever the guard returns.
    requireRole('user');
    const session = getSession();
    if (!session || session.role !== 'user') return;
    els.main.hidden = false;

    refresh();

    // Live filtering, no page reload.
    els.title.addEventListener('input', render);
    els.author.addEventListener('input', render);
    els.category.addEventListener('change', render);

    els.form.addEventListener('submit', function (event) {
      event.preventDefault();
      render();
    });

    els.clear.addEventListener('click', function () {
      els.form.reset();
      render();
      els.title.focus();
    });

    // Another tab borrowed/returned/added a book: keep this list current.
    window.addEventListener('storage', refresh);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

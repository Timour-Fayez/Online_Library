(function () {
  'use strict';

  const TABLE = 'books';
  const LIST_PAGE = 'admin-books.html';

  const el = {
    main: document.getElementById('main'),
    guardMessage: document.getElementById('guard-message'),
    title: document.getElementById('form-title'),
    subtitle: document.getElementById('form-subtitle'),
    notFound: document.getElementById('not-found'),
    formCard: document.getElementById('form-card'),
    message: document.getElementById('form-message'),
    statusNote: document.getElementById('status-note'),
    form: document.getElementById('book-form'),
    submit: document.getElementById('submit-btn'),
  };

  const textFields = [
    document.getElementById('title'),
    document.getElementById('author'),
    document.getElementById('description'),
  ];
  const categoryField = document.getElementById('category');

  let editId = null;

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
    const missing = missingFunctions(['getById', 'insert', 'update', 'requireRole', 'getSession']);
    if (missing.length > 0) {
      showGuardMessage('This page cannot start. Missing shared functions: ' + missing.join(', ') + '.');
      return;
    }

    requireRole('admin');
    if (!isAdminSession()) return;
    el.main.hidden = false;

    const params = new URLSearchParams(window.location.search);
    if (params.has('id')) {
      startEditMode(params.get('id'));
    } else {
      startAddMode();
    }
  }

  function startAddMode() {
    editId = null;
    document.title = 'Add New Book | Online Library Admin';
    el.title.textContent = 'Add New Book';
    el.submit.textContent = 'Add Book';
    bindForm();
  }

  function startEditMode(rawId) {
    const id = /^\d+$/.test(rawId) ? Number(rawId) : null;
    const book = id === null ? null : findBook(id);
    if (!book) {
      showNotFound();
      return;
    }

    editId = id;
    document.title = 'Edit Book | Online Library Admin';
    el.title.textContent = 'Edit Book';
    el.subtitle.textContent = 'Update the details below. Fields marked with * are required.';
    el.submit.textContent = 'Save Changes';
    fillForm(book);
    showStatusNote(book);
    bindForm();
  }

  function findBook(id) {
    try {
      return getById(TABLE, id) || null;
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  function showNotFound() {
    el.title.textContent = 'Edit Book';
    el.subtitle.hidden = true;
    el.formCard.hidden = true;
    el.notFound.hidden = false;
  }

  function fillForm(book) {
    el.form.elements.title.value = book.title || '';
    el.form.elements.author.value = book.author || '';
    el.form.elements.category.value = book.category || '';
    el.form.elements.description.value = book.description || '';
    textFields.forEach(checkWhitespace);
  }

  function showStatusNote(book) {
    const borrowed = book.status === 'Borrowed';
    el.statusNote.textContent = 'Current status: ' + (borrowed ? 'Borrowed' : 'Available') +
      '. Status and borrower are managed by Borrow and Return only.';
    el.statusNote.hidden = false;
  }

  function reportError(field, message) {
    if (message) {
      if (typeof setError === 'function') setError(field, message);
      else field.setCustomValidity(message);
    } else if (typeof clearError === 'function') {
      clearError(field);
    } else {
      field.setCustomValidity('');
    }
  }

  // JS validation: whitespace-only & trimmed length check
  function checkWhitespace(field) {
    const raw = field.value;
    const trimmed = raw.trim();
    let message = '';

    if (raw !== '' && trimmed === '') {
      message = 'This field cannot contain only spaces.';
    } else if (raw !== trimmed && field.minLength > 0 && trimmed.length < field.minLength) {
      message = 'Please enter at least ' + field.minLength + ' non-space characters.';
    }
    reportError(field, message);
  }

  function bindForm() {
    textFields.forEach(function (field) {
      field.addEventListener('input', function () { checkWhitespace(field); });
      field.addEventListener('change', function () { checkWhitespace(field); });
    });
    el.form.addEventListener('submit', handleSubmit);
  }

  function handleSubmit(event) {
    event.preventDefault();
    textFields.forEach(checkWhitespace);

    if (!el.form.checkValidity()) {
      el.form.reportValidity();
      return;
    }
    saveBook();
  }

  function readValues() {
    return {
      title: el.form.elements.title.value.trim(),
      author: el.form.elements.author.value.trim(),
      category: categoryField.value,
      description: el.form.elements.description.value.trim(),
    };
  }

  function showFormMessage(text) {
    el.message.textContent = text;
    el.message.hidden = false;
    el.submit.disabled = false;
  }

  function goToList(flag) {
    window.location.href = LIST_PAGE + '?msg=' + flag;
  }

  function saveBook() {
    if (!isAdminSession()) {
      showFormMessage('You do not have permission to change books.');
      return;
    }

    el.message.hidden = true;
    el.submit.disabled = true;
    const values = readValues();

    try {
      if (editId === null) {
        const created = insert(TABLE, {
          title: values.title,
          author: values.author,
          category: values.category,
          description: values.description,
          status: 'Available',
          borrowedBy: null,
          borrowDate: null,
        });
        if (!created) throw new Error('insert() failed');
        goToList('added');
      } else {
        if (!findBook(editId)) {
          showNotFound();
          return;
        }
        const updated = update(TABLE, editId, values);
        if (!updated) throw new Error('update() failed');
        goToList('updated');
      }
    } catch (error) {
      console.error('Saving the book failed:', error);
      showFormMessage('The book could not be saved. Please try again.');
    }
  }

  init();
})();
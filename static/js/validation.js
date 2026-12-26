function trimValue(field) {
  var value = field.value.trim();
  if (field.value !== value) field.value = value;
  return value;
}

function requireNonEmpty(field, message) {
  if (trimValue(field) === '') {
    setError(field, message || 'This field is required.');
    return false;
  }
  return true;
}

function _errorElement(field, create) {
  var id = (field.id || field.name) + '-error';
  var el = document.getElementById(id);
  if (!el && create) {
    el = document.createElement('p');
    el.id = id;
    el.className = 'error';
    el.setAttribute('role', 'alert');
    field.insertAdjacentElement('afterend', el);
  }
  return el;
}

function setError(field, message) {
  field.setCustomValidity(message);
  field.setAttribute('aria-invalid', 'true');
  var el = _errorElement(field, true);
  el.textContent = message;
  el.hidden = false;
  field.setAttribute('aria-describedby', el.id);
}

function clearError(field) {
  field.setCustomValidity('');
  field.removeAttribute('aria-invalid');
  var el = _errorElement(field, false);
  if (el) {
    el.textContent = '';
    el.hidden = true;
  }
}

function attachValidation(field, check) {
  function validate() {
    clearError(field);
    var message = check(field.value.trim());
    if (message) {
      setError(field, message);
      return false;
    }
    return true;
  }
  field.addEventListener('input', validate);
  field.addEventListener('change', validate);
  if (field.form) {
    field.form.addEventListener('submit', function (event) {
      if (!validate()) {
        event.preventDefault();
        field.reportValidity();
      }
    });
  }
  return validate;
}

function _showMessage(container, message, kind) {
  var target = typeof container === 'string' ? document.getElementById(container) : container;
  if (!target) return;
  target.textContent = '';
  var box = document.createElement('p');
  box.className = 'notice notice--' + kind;
  box.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  box.textContent = message;
  target.appendChild(box);
  target.hidden = false;
}

function showSuccess(container, message) {
  _showMessage(container, message, 'success');
}

function showError(container, message) {
  _showMessage(container, message, 'error');
}

function clearMessage(container) {
  var target = typeof container === 'string' ? document.getElementById(container) : container;
  if (target) {
    target.textContent = '';
    target.hidden = true;
  }
}

/*
 * Asks the server {"taken": true/false} while the user types and reports the
 * answer with setCustomValidity. `check` returns a local error message or ''.
 */
function attachServerCheck(field, url, takenMessage, check) {
  function validate() {
    clearError(field);
    var value = field.value.trim();
    var message = check ? check(field.value) : '';
    if (message) {
      setError(field, message);
      return;
    }
    if (value === '') return;

    fetch(url + '?value=' + encodeURIComponent(value))
      .then(function (response) { return response.json(); })
      .then(function (data) {
        // Ignore an old answer if the user has typed something else since.
        if (field.value.trim() === value && data.taken) setError(field, takenMessage);
      })
      .catch(function () { /* the server checks again on submit */ });
  }

  field.addEventListener('input', validate);
  field.addEventListener('change', validate);
}

function onlySpacesMessage(value) {
  return value !== '' && value.trim() === '' ? 'This field cannot contain only spaces.' : '';
}

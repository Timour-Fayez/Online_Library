/* Shared navbar renderer built safely from session role. */
(function () {
  'use strict';

  function createNavItem(href, label, isActive) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    if (isActive) {
      a.className = 'active';
      a.setAttribute('aria-current', 'page');
    }
    li.appendChild(a);
    return li;
  }

  function render() {
    var header = document.querySelector('header.navbar, #navbar');
    if (!header) return;

    var session = typeof getSession === 'function' ? getSession() : null;
    var role = session ? String(session.role || '').toLowerCase() : '';
    var page = window.location.pathname.split('/').pop() || 'home.html';

    header.className = 'navbar';
    header.replaceChildren();

    var inner = document.createElement('div');
    inner.className = 'navbar__inner';

    // Brand logo
    var logo = document.createElement('a');
    logo.href = 'home.html';
    logo.className = 'navbar__logo';
    logo.setAttribute('aria-label', 'Online Library home');

    var logoIcon = document.createElement('span');
    logoIcon.className = 'navbar__logo-icon';
    logoIcon.setAttribute('aria-hidden', 'true');
    logoIcon.textContent = '📚';

    var logoText = document.createElement('span');
    logoText.appendChild(document.createTextNode('Online'));
    var strong = document.createElement('strong');
    strong.textContent = 'Library';
    logoText.appendChild(strong);

    logo.appendChild(logoIcon);
    logo.appendChild(logoText);
    inner.appendChild(logo);

    // Mobile toggle
    var toggleInput = document.createElement('input');
    toggleInput.type = 'checkbox';
    toggleInput.id = 'nav-toggle';
    toggleInput.className = 'navbar__toggle-input';

    var toggleLabel = document.createElement('label');
    toggleLabel.htmlFor = 'nav-toggle';
    toggleLabel.className = 'navbar__toggle-label';
    toggleLabel.setAttribute('aria-label', 'Toggle navigation menu');
    toggleLabel.appendChild(document.createElement('span'));
    toggleLabel.appendChild(document.createElement('span'));
    toggleLabel.appendChild(document.createElement('span'));

    inner.appendChild(toggleInput);
    inner.appendChild(toggleLabel);

    // Menu & role-specific links
    var nav = document.createElement('nav');
    nav.className = 'navbar__menu';
    nav.setAttribute('aria-label', 'Main navigation');

    var ul = document.createElement('ul');
    ul.className = 'navbar__links';

    ul.appendChild(createNavItem('home.html', 'Home', page === 'home.html'));

    if (role === 'user') {
      ul.appendChild(createNavItem('catalogue.html', 'Catalog', page === 'catalogue.html'));
      ul.appendChild(createNavItem('my-borrowed-books.html', 'My Borrowed Books', page === 'my-borrowed-books.html'));
      ul.appendChild(createNavItem('user-profile.html', 'Profile', page === 'user-profile.html'));
    } else if (role === 'admin') {
      ul.appendChild(createNavItem('admin-books.html', 'Admin Dashboard', page === 'admin-books.html'));
      ul.appendChild(createNavItem('book-form.html', 'Add Book', page === 'book-form.html'));
      ul.appendChild(createNavItem('user-profile.html', 'Profile', page === 'user-profile.html'));
    }

    nav.appendChild(ul);

    if (session) {
      var userBadge = document.createElement('span');
      userBadge.className = 'navbar__username';
      userBadge.textContent = session.username;
      nav.appendChild(userBadge);

      var logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.id = 'logout-button';
      logoutBtn.className = 'btn btn--outline btn--sm';
      logoutBtn.textContent = 'Log out';
      logoutBtn.addEventListener('click', function () {
        if (typeof clearSession === 'function') clearSession();
        window.location.href = 'login.html';
      });
      nav.appendChild(logoutBtn);
    } else {
      var loginLink = document.createElement('a');
      loginLink.href = 'login.html';
      loginLink.className = 'btn btn--outline btn--sm';
      loginLink.textContent = 'Login';

      var signupLink = document.createElement('a');
      signupLink.href = 'signup.html';
      signupLink.className = 'btn btn--primary btn--sm';
      signupLink.textContent = 'Sign Up';

      nav.appendChild(loginLink);
      nav.appendChild(signupLink);
    }

    inner.appendChild(nav);
    header.appendChild(inner);
  }

  document.addEventListener('DOMContentLoaded', render);
})();
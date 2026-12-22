(function () {
    'use strict';

    var BOOKS_TABLE = 'books';
    var FEATURED_LIMIT = 3;

    function renderHeroCta() {
        var cta = document.querySelector('.hero-section a.btn, .hero a.btn');
        if (!cta || typeof getSession !== 'function') return;

        var session = getSession();
        if (!session) {
            cta.href = 'login.html';
            cta.textContent = 'Login to Explore Library';
        } else if (session.role === 'admin') {
            cta.href = 'admin-books.html';
            cta.textContent = 'Manage Library Books';
        } else {
            cta.href = 'catalogue.html';
            cta.textContent = 'Browse & Borrow Books';
        }
    }

    function renderFeaturedBooks() {
        var container = document.getElementById('featured-books') || document.querySelector('main .grid');
        if (!container) return;

        if (typeof getAll !== 'function' || typeof createBookCard !== 'function') {
            return;
        }

        var books = getAll(BOOKS_TABLE);
        if (!Array.isArray(books) || books.length === 0) {
            container.replaceChildren();
            var empty = document.createElement('p');
            empty.className = 'muted';
            empty.textContent = 'No books are currently available in the library.';
            container.appendChild(empty);
            return;
        }

        var available = books.filter(function (b) { return b.status === 'Available'; });
        var pool = available.length >= FEATURED_LIMIT ? available : books;
        var featured = pool.slice(0, FEATURED_LIMIT);

        container.replaceChildren();
        var fragment = document.createDocumentFragment();
        featured.forEach(function (book) {
            var card = createBookCard(book);
            if (card) fragment.appendChild(card);
        });
        container.appendChild(fragment);
    }

    function init() {
        renderHeroCta();
        renderFeaturedBooks();
        window.addEventListener('storage', renderFeaturedBooks);
    }

    document.addEventListener('DOMContentLoaded', init);
})();
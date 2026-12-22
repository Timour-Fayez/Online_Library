

(function () {
  'use strict';

  // Phase 1 cover colour variants, picked from the category text.
  function coverVariant(category, title) {
    const t = String(title || '').toLowerCase();
    const c = String(category || '').toLowerCase();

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

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createBookCard(book, options) {
    if (!book || typeof book !== 'object') return null;

    const opts = options || {};
    const showStatus = opts.showStatus !== false;

    // Fallbacks so one incomplete record never breaks the page.
    const title = String(book.title || '').trim() || 'Untitled book';
    const author = String(book.author || '').trim() || 'Unknown author';
    const category = String(book.category || '').trim() || 'Uncategorised';
    const detailsUrl = 'book-details.html?id=' + encodeURIComponent(book.id);

    const article = makeEl('article', 'book');
    article.dataset.bookId = String(book.id);

    // --- Cover (decorative: title and author are repeated as real text below)
    const variant = coverVariant(category, title);
    const cover = makeEl('div', variant ? 'cover ' + variant : 'cover');
    cover.setAttribute('aria-hidden', 'true');

    // Optional image. The Phase 2 schema has no image field, so this only
    // appears if a record happens to carry one; a broken URL falls back to
    // the text cover.
    if (typeof book.image === 'string' && book.image.trim() !== '') {
      const img = document.createElement('img');
      img.src = book.image.trim();
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', function () { img.remove(); });
      cover.appendChild(img);
    }
    cover.appendChild(makeEl('span', 'cover__title', title));
    cover.appendChild(makeEl('span', 'cover__author', author));
    article.appendChild(cover);

    // --- Body
    const body = makeEl('div', 'book-body');

    const heading = makeEl('h3', 'book__title');
    const titleLink = makeEl('a', '', title);
    titleLink.href = detailsUrl;
    heading.appendChild(titleLink);
    body.appendChild(heading);

    const meta = makeEl('dl', 'meta-list');
    meta.style.gridTemplateColumns = '1fr'; // same as the Phase 1 markup
    meta.appendChild(makeEl('dd', '', 'Author: ' + author));
    meta.appendChild(makeEl('dd', '', 'Category: ' + category));
    body.appendChild(meta);

    if (showStatus) {
      const status = String(book.status || '').trim();
      const key = status.toLowerCase();
      let cls = 'badge';
      if (key === 'available') cls += ' badge-available';
      else if (key === 'borrowed') cls += ' badge-borrowed';
      body.appendChild(makeEl('p', cls, status || 'Unknown'));
    }

    const actions = makeEl('div', 'book__actions actions mt-4');
    const viewLink = makeEl('a', 'btn btn-outline btn-sm', 'View details');
    viewLink.href = detailsUrl;
    actions.appendChild(viewLink);
    if (Array.isArray(opts.actions)) {
      opts.actions.forEach(function (node) {
        if (node instanceof Node) actions.appendChild(node);
      });
    }
    body.appendChild(actions);

    article.appendChild(body);
    return article;
  }

  window.createBookCard = createBookCard;
})();

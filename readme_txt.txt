================================================================================
IS231 - Web Technology | Phase 2 (2026-2027, 1st Semester)
Project 2: Online Library
Faculty of Computing & Artificial Intelligence, Cairo University
================================================================================

1. STORAGE KEYS & RECORD SCHEMAS
--------------------------------------------------------------------------------
All persistent records are stored in browser localStorage as JSON arrays, with
auto-incrementing numeric IDs managed via dedicated counter keys (so deleted IDs
are never reused). All page scripts access storage exclusively through
js/storage.js.

A) Users Table (localStorage)
   - Data Key:    users_onlineLibrary
   - Counter Key: nextId_users_onlineLibrary
   - Fields:
       * id       (Number)  - System-generated unique user ID
       * username (String)  - Unique username (3-20 letters, digits, underscores)
       * email    (String)  - Unique email address (stored lowercase)
       * password (String)  - SHA-256 hex digest of the user's password
       * role     (String)  - "user" or "admin"

B) Books Table (localStorage)
   - Data Key:    books_onlineLibrary
   - Counter Key: nextId_books_onlineLibrary
   - Fields:
       * id          (Number)      - System-generated unique book copy ID
       * title       (String)      - Book title (2-100 characters)
       * author      (String)      - Author name (letters, spaces, dots, hyphens)
       * category    (String)      - Book category (Computer Science, History,
                                     Fiction, Science, Literature)
       * description (String)      - Book summary (20-500 characters)
       * status      (String)      - "Available" or "Borrowed"
       * borrowedBy  (Number|null) - User ID of borrower (null when Available)
       * borrowDate  (String|null) - ISO timestamp of borrow date (null when Available)

C) Active Login Session (sessionStorage)
   - Session Key: onlineLibrary_session
   - Fields:
       * id       (Number) - Logged-in user's ID
       * username (String) - Logged-in user's username
       * role     (String) - "user" or "admin" (password is never stored in session)


2. FORM VALIDATION RULES (HTML5 vs. JAVASCRIPT)
--------------------------------------------------------------------------------
All forms keep native HTML5 validation enabled (no novalidate) and report custom
JavaScript validation errors using field.setCustomValidity(). All stored text is
rendered via textContent (never innerHTML) to prevent XSS.

A) Sign-Up Form (signup.html / js/signup.js)
   - HTML5 Attributes:
       * username:         required, minlength="3", maxlength="20",
                           pattern="[A-Za-z0-9_]+", title explaining format
       * email:            type="email", required
       * password:         required, minlength="8",
                           pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}",
                           title explaining complexity rules
       * confirm-password: type="password", required
       * role:             required <select> with User ("user") and Administrator ("admin")
   - JavaScript Checks:
       * Rejects whitespace-only values across all text inputs.
       * Verifies username uniqueness (case-insensitive) against stored users.
       * Verifies email uniqueness (case-insensitive) against stored users.
       * Verifies confirm-password matches password on input/change of either field.

B) Login Form (login.html / js/login.js)
   - HTML5 Attributes:
       * login-username: required
       * login-password: required
   - JavaScript Checks:
       * Verifies credentials against stored users using SHA-256 password hash
         comparison and displays a single generic message ("Invalid username or
         password") on failure without revealing which field was incorrect.
       * Redirects already logged-in users away from login/signup to their home page.

C) Add / Edit Book Form (book-form.html / js/book-form.js)
   - HTML5 Attributes:
       * title:       required, minlength="2", maxlength="100"
       * author:      required, pattern="[A-Za-z .-]+", title explaining format
       * category:    required <select> with 5 categories and an empty default option
       * description: required, minlength="20", maxlength="500"
   - JavaScript Checks:
       * Rejects whitespace-only values and ensures trimmed text meets minimum length.
       * Status is not a form field; new books are automatically set to "Available".
       * In Edit mode (?id=), preserves the book's ID, status, and borrower info.

D) Search & Filter Forms (catalogue.html / admin-books.html)
   - HTML5 Attributes:
       * type="search" for text inputs and <select> elements for category/status.
   - JavaScript Checks:
       * Trims search queries, ignores case, matches substrings, combines all active
         filters (AND logic), and shows all books when filters are empty.

E) Profile Email Update Form (user-profile.html / js/profile.js)
   - HTML5 Attributes:
       * email: type="email", required
   - JavaScript Checks:
       * Trims input and verifies email uniqueness excluding the current user's ID.


3. ASSUMPTIONS
--------------------------------------------------------------------------------
- Empty Search Behavior: Leaving search/filter inputs empty displays the entire
  book list.
- Multiple Book Copies: Each book record in storage represents a single physical
  borrowable copy with its own unique numeric ID; multiple copies of the same
  title are stored as separate records.
- Demo Accounts & Data: No accounts or books are hard-coded. A brand-new site
  loads cleanly with empty-state messages; all demo admin/user accounts and books
  are created through the Sign-Up and Add Book forms.
- Book Cover Images: Cover images are mapped automatically from the book's title
  or category using the Phase 1 CSS cover classes.
- Phase 1 Baseline Pages: All Phase 1 HTML pages are preserved. Book deletion is
  performed via the confirmation dialog on admin-books.html (blocking deletion of
  Borrowed books), while delete-book.html directs admins back to admin-books.html.


4. PASSWORD SECURITY NOTE (LOCALSTORAGE LIMITATIONS)
--------------------------------------------------------------------------------
Passwords in this Phase 2 prototype are hashed with the built-in Web Crypto API
(SHA-256) before being saved in localStorage, and hashes are compared at login.
However, client-side browser storage is unsafe for real production credentials:
anyone with access to the browser's Developer Tools (or any injected script on
the same origin) can inspect localStorage, read stored hashes, or tamper with
records. Client-side hashing also lacks server-side secret salting, proper
key-stretching, and rate limiting. In Phase 3, authentication and password
storage will be handled properly on a secure backend server.
================================================================================
================================================================================
IS231 - Web Technology | Phase 3 (2026-2027, 1st Semester)
Project 2: Online Library | Team 31
Faculty of Computing & Artificial Intelligence, Cairo University
================================================================================

Django 5.2 LTS + SQLite (db.sqlite3). No third-party Django packages, no CSS or
JavaScript frameworks.

1. HOW TO RUN FROM A CLEAN COPY
--------------------------------------------------------------------------------
Needs Python 3.10 or newer. Open a terminal inside the project folder.

  Windows:
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

  macOS / Linux:
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

Then open http://127.0.0.1:8000/   (Django admin: http://127.0.0.1:8000/admin/)


2. DEMO LOGINS (stored in db.sqlite3)
--------------------------------------------------------------------------------
  Role                Username      Password
  Django superuser    superadmin    Super1234
  Library admin       admin1        Admin1234
  Library user        student1      Student1234

The demo books and their covers were added through the Add Book and Edit Book
pages.


3. PROJECT LAYOUT
--------------------------------------------------------------------------------
  config/      settings and root URLs
  accounts/    custom User, sign-up, login, logout, profile, role_required
  library/     Book model, forms, views, search helpers, admin
  templates/   base.html, _navbar.html, _field.html and one template per page
  static/      css, images (Phase 1), js (validation and interface only)

The Phase 2 files storage.js, auth.js and nav.js are retired. book-card.js
became templates/library/_book_card.html.


4. MODELS
--------------------------------------------------------------------------------
accounts.User (extends AbstractUser, AUTH_USER_MODEL)
  id           system-generated primary key
  username     CharField(20), unique ignoring case
  email        EmailField, unique ignoring case, saved in lowercase
  password     hashed by Django
  role         'user' (User) or 'admin' (Administrator)

library.Book (one row = one borrowable copy)
  id           system-generated primary key
  title        CharField(100)
  author       CharField(100)
  category     Computer Science, History, Fiction, Science, Literature
  description  TextField(500)
  cover        FileField, optional uploaded picture (media/covers/)
  status       Available (default) or Borrowed
  borrowed_by  ForeignKey(User), empty when Available, on_delete=PROTECT
  borrow_date  DateTimeField, empty when Available

Relationship: one User can borrow many Books; a Book has at most one borrower.

on_delete=PROTECT on borrowed_by: a user who still holds a book cannot be
deleted. CASCADE would delete the library's book, and SET_NULL would leave a
Borrowed book with no borrower.

Database constraints: unique username and email ignoring case; a CheckConstraint
that an Available book has no borrower and no date, and a Borrowed book has both.


5. URLS
--------------------------------------------------------------------------------
  URL                           Name                      Who
  /                             home                      everyone
  /accounts/signup/             accounts:signup           guests
  /accounts/login/              accounts:login            guests
  /accounts/logout/             accounts:logout           POST only
  /accounts/profile/            accounts:profile          logged in
  /accounts/check-username/     accounts:check_username   JSON yes/no
  /accounts/check-email/        accounts:check_email      JSON yes/no
  /books/                       library:catalogue         user
  /books/<pk>/                  library:book_detail       user
  /books/<pk>/borrow/           library:borrow            user, POST only
  /books/<pk>/return/           library:return            user, POST only
  /my-books/                    library:my_books          user
  /manage/books/                library:manage_list       admin
  /manage/books/new/            library:book_add          admin
  /manage/books/<pk>/edit/      library:book_edit         admin
  /manage/books/<pk>/delete/    library:book_delete       admin (deletes on POST)
  /admin/                       Django admin              superuser

A guest who opens a protected page is sent to login. A wrong role gets 403. An
unknown book id gives 404.


6. VALIDATION RULES
--------------------------------------------------------------------------------
No form uses novalidate. The server checks every rule again.

SIGN-UP (accounts/forms.py SignUpForm, static/js/signup.js)
  Field     Client (HTML5 / JavaScript)             Server (where)
  username  required, minlength 3, maxlength 20,    max_length, MinLengthValidator,
            pattern [A-Za-z0-9_]+                   RegexValidator (model field);
            JS: only spaces, taken (fetch)          clean_username (ignoring case)
  email     type=email, required                    EmailField (model);
            JS: only spaces, taken (fetch)          clean_email (ignoring case)
  password  required, minlength 8, pattern for      ComplexPasswordValidator
            upper + lower + digit                   (AUTH_PASSWORD_VALIDATORS)
            JS: only spaces
  confirm   required; JS: passwords match           UserCreationForm
  role      required select                         ChoiceField, 2 choices only

LOGIN (LoginForm = AuthenticationForm)
  Client: both required. Server: credentials checked; one generic message.
  The username is not case sensitive.

ADD / EDIT BOOK (library/forms.py BookForm, static/js/book-form.js)
  title        required, minlength 2, maxlength 100  MaxLength + MinLengthValidator
  author       required, pattern [A-Za-z .-]+        RegexValidator (model)
  category     required select                       model choices
  description  required, minlength 20, maxlength 500 form min/max_length and model
                                                     validators
  cover        optional, accept jpg/png/webp;          FileExtensionValidator and
               JS: 2 MB or smaller                   validate_cover (content, size)
  all text     JS: only spaces / trimmed length      CharField strips spaces
  status, borrowed_by and borrow_date are not form fields.

PROFILE EMAIL (EmailForm, static/js/profile.js)
  Client: type=email, required; JS: taken (fetch).
  Server: EmailField; clean_email (ignoring case, skips the current user).

SEARCH (CatalogueSearchForm, ManageSearchForm)
  All fields optional, max_length 100; selects accept only their choices.

ACTIONS (borrow, return, delete)
  POST + CSRF. The id must exist, the role must match and the state is checked:
  - borrow: one conditional update (status='Available'), so two users clicking
    together cannot both get the book.
  - return: only the row borrowed_by the current user can change.
  - delete: only an Available book is deleted; a Borrowed one shows the reason.


7. ASSUMPTIONS
--------------------------------------------------------------------------------
- All administrators share one catalogue and can edit any book.
- Several copies of one title are separate rows.
- Empty search fields show all books.
- Search runs when the form is submitted (GET), replacing Phase 2's live filter.
- The home page shows up to ten Available books to everyone.
- A Light / Dark button saves the choice in a "theme" cookie (POST
  /accounts/theme/). No localStorage and no JavaScript are used for it.
- The Phase 2 profile page is kept in addition to the eight project pages.
- delete-book.html became the delete confirmation page, used when JavaScript is
  off; with JavaScript a Cancel / Delete dialog is shown.
- An admin may upload a cover picture (optional, JPG/PNG/WEBP up to 2 MB).
  Replaced or deleted pictures stay in media/covers/.
- Without an upload, a book gets a Phase 1 cover picture only when its title matches one;
  other books show a plain cover with the title.
- DEBUG = True and the development SECRET_KEY are for the course only.

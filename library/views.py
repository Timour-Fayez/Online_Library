from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from accounts.decorators import role_required
from accounts.models import User

from .forms import BookForm, CatalogueSearchForm, ManageSearchForm
from .models import Book
from .search import search_catalogue, search_managed

FEATURED_LIMIT = 10


def home(request):
    books = Book.objects.filter(status=Book.Status.AVAILABLE)[:FEATURED_LIMIT]
    return render(request, 'library/home.html', {'books': books})


# ---------- user pages ----------

@role_required(User.Role.USER)
def catalogue(request):
    form = CatalogueSearchForm(request.GET)
    form.is_valid()  # an invalid field is left out of cleaned_data and shows its error
    books = search_catalogue(Book.objects.all(), form.cleaned_data)
    return render(request, 'library/catalogue.html', {
        'form': form,
        'books': books,
        'filtered': any(form.cleaned_data.values()),
    })


@role_required(User.Role.USER)
def book_detail(request, pk):
    book = get_object_or_404(Book, pk=pk)
    return render(request, 'library/book_detail.html', {'book': book})


@role_required(User.Role.USER)
def my_books(request):
    books = request.user.borrowed_books.all()
    return render(request, 'library/my_books.html', {'books': books})


def redirect_back(request, fallback, *args):
    """Return to the page the button was on, but never to another site."""
    target = request.POST.get('next', '')
    if url_has_allowed_host_and_scheme(target, allowed_hosts={request.get_host()},
                                       require_https=request.is_secure()):
        return redirect(target)
    return redirect(fallback, *args)


@role_required(User.Role.USER)
@require_POST
def borrow_book(request, pk):
    get_object_or_404(Book, pk=pk)
    # One conditional UPDATE: if two users click together, only one changes the row.
    changed = Book.objects.filter(pk=pk, status=Book.Status.AVAILABLE).update(
        status=Book.Status.BORROWED,
        borrowed_by=request.user,
        borrow_date=timezone.now(),
    )
    if changed:
        messages.success(request, 'You have borrowed this book successfully.')
    else:
        messages.error(request, 'Sorry, this book is already borrowed.')
    return redirect_back(request, 'library:book_detail', pk)


@role_required(User.Role.USER)
@require_POST
def return_book(request, pk):
    get_object_or_404(Book, pk=pk)
    # Only the borrower's own row can match.
    changed = Book.objects.filter(pk=pk, borrowed_by=request.user).update(
        status=Book.Status.AVAILABLE,
        borrowed_by=None,
        borrow_date=None,
    )
    if changed:
        messages.success(request, 'The book was returned successfully.')
    else:
        messages.error(request, 'You can only return a book that you borrowed.')
    return redirect_back(request, 'library:book_detail', pk)


# ---------- admin pages ----------

@role_required(User.Role.ADMIN)
def manage_list(request):
    form = ManageSearchForm(request.GET)
    form.is_valid()
    books = search_managed(Book.objects.select_related('borrowed_by'), form.cleaned_data)
    return render(request, 'library/manage/list.html', {
        'form': form,
        'books': books,
        'total': Book.objects.count(),
        'filtered': any(form.cleaned_data.values()),
    })


@role_required(User.Role.ADMIN)
def book_add(request):
    form = BookForm(request.POST or None, request.FILES or None)
    if request.method == 'POST' and form.is_valid():
        form.save()  # status defaults to Available
        messages.success(request, 'Book added successfully.')
        return redirect('library:manage_list')
    return render(request, 'library/manage/form.html', {'form': form, 'book': None})


@role_required(User.Role.ADMIN)
def book_edit(request, pk):
    book = get_object_or_404(Book, pk=pk)
    # The form gets its own copy, so the page keeps showing the saved values.
    form = BookForm(request.POST or None, request.FILES or None, instance=get_object_or_404(Book, pk=pk))
    if request.method == 'POST' and form.is_valid():
        # Save only the form's fields, so a borrow made meanwhile is not overwritten.
        form.save(commit=False).save(update_fields=BookForm.Meta.fields)
        messages.success(request, 'Book updated successfully.')
        return redirect('library:manage_list')
    return render(request, 'library/manage/form.html', {'form': form, 'book': book})


@role_required(User.Role.ADMIN)
def book_delete(request, pk):
    """GET shows the confirmation page. Only POST deletes."""
    book = get_object_or_404(Book, pk=pk)
    refusal = (f'"{book.title}" cannot be deleted because it is currently borrowed. '
               'It must be returned first.')

    if request.method == 'POST':
        deleted, _ = Book.objects.filter(pk=pk, status=Book.Status.AVAILABLE).delete()
        if deleted:
            messages.success(request, f'"{book.title}" was deleted.')
        else:
            messages.error(request, refusal)
        return redirect('library:manage_list')

    if not book.is_available:
        messages.error(request, refusal)
        return redirect('library:manage_list')
    return render(request, 'library/manage/confirm_delete.html', {'book': book})

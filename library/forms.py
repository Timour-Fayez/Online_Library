from django import forms

from .models import Book


class TextAreaField(forms.CharField):
    """Counts a new line as one character, the same way the browser does."""

    def to_python(self, value):
        return super().to_python(value).replace('\r\n', '\n')


class BookForm(forms.ModelForm):
    """status, borrowed_by and borrow_date are left out on purpose."""

    description = TextAreaField(
        min_length=20,
        max_length=500,
        widget=forms.Textarea(attrs={
            'rows': 4,
            'placeholder': 'Write a summary of the book (at least 20 characters)...',
        }),
    )

    class Meta:
        model = Book
        fields = ['title', 'author', 'category', 'description', 'cover']
        labels = {'title': 'Book Title', 'author': 'Author Name', 'cover': 'Book Cover'}
        widgets = {
            'cover': forms.ClearableFileInput(attrs={'accept': '.jpg,.jpeg,.png,.webp'}),
            'title': forms.TextInput(attrs={'minlength': 2, 'placeholder': 'e.g. Clean Code'}),
            'author': forms.TextInput(attrs={
                'pattern': '[A-Za-z .-]+',
                'title': 'Letters, spaces, dots, and hyphens only.',
                'placeholder': 'e.g. Robert C. Martin',
            }),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['category'].choices = [('', 'Select a category'), *Book.Category.choices]


ALL_CATEGORIES = [('', 'All categories'), *Book.Category.choices]


class CatalogueSearchForm(forms.Form):
    title = forms.CharField(
        required=False, max_length=100,
        widget=forms.TextInput(attrs={'type': 'search', 'placeholder': 'Search by title...'}))
    author = forms.CharField(
        required=False, max_length=100,
        widget=forms.TextInput(attrs={'type': 'search', 'placeholder': 'Search by author...'}))
    category = forms.ChoiceField(required=False, choices=ALL_CATEGORIES)


class ManageSearchForm(forms.Form):
    search = forms.CharField(
        required=False, max_length=100,
        widget=forms.TextInput(attrs={
            'type': 'search', 'placeholder': 'Search by title, author or ID...'}))
    category = forms.ChoiceField(required=False, choices=ALL_CATEGORIES)
    status = forms.ChoiceField(
        required=False, choices=[('', 'All statuses'), *Book.Status.choices])

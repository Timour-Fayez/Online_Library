from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import (FileExtensionValidator, MaxLengthValidator,
                                    MinLengthValidator, RegexValidator)
from django.db import models
from django.db.models import Q

author_characters = RegexValidator(
    r'^[A-Za-z .\-]+\Z',
    'Use letters, spaces, dots, and hyphens only.',
)

MAX_COVER_BYTES = 2 * 1024 * 1024


def validate_cover(file):
    """Checks the size and that the content really is a JPG, PNG or WEBP picture."""
    if file.size > MAX_COVER_BYTES:
        raise ValidationError('The picture must be 2 MB or smaller.')
    file.seek(0)
    start = file.read(12)
    file.seek(0)
    is_picture = (start.startswith(b'\xff\xd8\xff')                  # JPG
                  or start.startswith(b'\x89PNG\r\n\x1a\n')           # PNG
                  or (start[:4] == b'RIFF' and start[8:12] == b'WEBP'))
    if not is_picture:
        raise ValidationError('Choose a JPG, PNG or WEBP picture.')


class Book(models.Model):
    """One row is one borrowable copy."""

    class Category(models.TextChoices):
        COMPUTER_SCIENCE = 'Computer Science'
        HISTORY = 'History'
        FICTION = 'Fiction'
        SCIENCE = 'Science'
        LITERATURE = 'Literature'

    class Status(models.TextChoices):
        AVAILABLE = 'Available'
        BORROWED = 'Borrowed'

    title = models.CharField(max_length=100, validators=[MinLengthValidator(2)])
    author = models.CharField(max_length=100, validators=[author_characters])
    category = models.CharField(max_length=20, choices=Category.choices)
    description = models.TextField(
        max_length=500,
        validators=[MinLengthValidator(20), MaxLengthValidator(500)])
    # FileField, not ImageField, so no extra library (Pillow) is needed.
    cover = models.FileField(
        upload_to='covers/', blank=True,
        validators=[FileExtensionValidator(['jpg', 'jpeg', 'png', 'webp']), validate_cover])
    status = models.CharField(max_length=9, choices=Status.choices, default=Status.AVAILABLE)
    # PROTECT: a user who still holds a book cannot be deleted; return it first.
    borrowed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT,
        null=True, blank=True, related_name='borrowed_books')
    borrow_date = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['id']
        constraints = [
            # An Available book has no borrower and no date; a Borrowed one has both.
            models.CheckConstraint(
                condition=(
                    Q(status='Available', borrowed_by__isnull=True, borrow_date__isnull=True)
                    | Q(status='Borrowed', borrowed_by__isnull=False, borrow_date__isnull=False)
                ),
                name='status_matches_borrower',
                violation_error_message=(
                    'A Borrowed book needs a borrower and a date; an Available book has neither.'),
            ),
        ]

    def __str__(self):
        return f'{self.title} (#{self.pk})'

    @property
    def is_available(self):
        return self.status == self.Status.AVAILABLE

    @property
    def cover_class(self):
        """CSS class of the Phase 1 cover picture. A book without its own picture
        gets '', which shows the plain cover with its title."""
        title = self.title.lower()
        for word, css in (('pride', 'cover--bus'), ('gatsby', 'cover--hum'),
                          ('physics', 'cover--eng'), ('clean code', 'cover--cs')):
            if word in title:
                return css
        return ''

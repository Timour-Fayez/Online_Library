from django.contrib.auth.models import AbstractUser, UserManager
from django.core.validators import MinLengthValidator
from django.db import models
from django.db.models.functions import Lower

from .validators import username_characters


class CaseInsensitiveUserManager(UserManager):
    """Lets "Omar" and "omar" log in to the same account."""

    def get_by_natural_key(self, username):
        return self.get(username__iexact=username)


class User(AbstractUser):
    class Role(models.TextChoices):
        USER = 'user', 'User'
        ADMIN = 'admin', 'Administrator'

    username = models.CharField(
        max_length=20,
        unique=True,
        validators=[MinLengthValidator(3), username_characters],
        error_messages={'unique': 'This username is already taken.'},
    )
    email = models.EmailField(
        unique=True,
        error_messages={'unique': 'This email is already registered.'},
    )
    role = models.CharField(max_length=5, choices=Role.choices, default=Role.USER)

    objects = CaseInsensitiveUserManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                Lower('username'), name='unique_username_ignoring_case',
                violation_error_message='This username is already taken.'),
            models.UniqueConstraint(
                Lower('email'), name='unique_email_ignoring_case',
                violation_error_message='This email is already registered.'),
        ]

    def __str__(self):
        return self.username

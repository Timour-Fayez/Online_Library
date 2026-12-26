from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator

username_characters = RegexValidator(
    r'^[A-Za-z0-9_]+\Z',
    'Use letters, digits and underscores only.',
)


class ComplexPasswordValidator:
    """At least 8 characters with an uppercase letter, a lowercase letter and a digit."""

    message = ('At least 8 characters, including an uppercase letter, '
               'a lowercase letter, and a digit.')

    def validate(self, password, user=None):
        if (len(password) < 8
                or not any(c.isupper() for c in password)
                or not any(c.islower() for c in password)
                or not any(c.isdigit() for c in password)):
            raise ValidationError(self.message, code='password_too_simple')

    def get_help_text(self):
        return self.message

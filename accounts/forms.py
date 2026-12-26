from django import forms
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm

from .models import User
from .validators import ComplexPasswordValidator

# Same HTML5 rules the Phase 2 pages had.
PASSWORD_ATTRS = {
    'minlength': 8,
    'pattern': r'(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}',
    'title': ComplexPasswordValidator.message,
    'placeholder': 'At least 8 characters',
}


class SignUpForm(UserCreationForm):
    role = forms.ChoiceField(
        label='Account Role',
        choices=[('', 'Select your role'), *User.Role.choices],
    )

    class Meta:
        model = User
        fields = ['username', 'email', 'role']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['username'].help_text = ''
        self.fields['username'].widget.attrs.update({
            'minlength': 3,
            'pattern': '[A-Za-z0-9_]+',
            'title': '3 to 20 characters: letters, digits, and underscores only.',
            'placeholder': 'e.g. omar_hassan',
        })
        self.fields['email'].widget.attrs['placeholder'] = 'e.g. student@example.edu'
        self.fields['password1'].help_text = ''
        self.fields['password1'].widget.attrs.update(PASSWORD_ATTRS)
        self.fields['password2'].label = 'Confirm Password'
        self.fields['password2'].help_text = ''
        self.fields['password2'].widget.attrs['placeholder'] = 'Re-enter your password'

    def clean_username(self):
        username = self.cleaned_data['username']
        if User.objects.filter(username__iexact=username).exists():
            raise forms.ValidationError('This username is already taken.')
        return username

    def clean_email(self):
        email = self.cleaned_data['email'].lower()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError('This email is already registered.')
        return email


class LoginForm(AuthenticationForm):
    error_messages = {
        'invalid_login': 'Invalid username or password.',
        'inactive': 'Invalid username or password.',
    }


class EmailForm(forms.ModelForm):
    class Meta:
        model = User
        fields = ['email']
        labels = {'email': 'Email Address'}

    def clean_email(self):
        email = self.cleaned_data['email'].lower()
        others = User.objects.exclude(pk=self.instance.pk)
        if others.filter(email__iexact=email).exists():
            raise forms.ValidationError('This email is already registered.')
        return email

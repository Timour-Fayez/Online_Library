from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_GET, require_POST

from .forms import EmailForm, LoginForm, SignUpForm
from .models import User


def home_url_for(user):
    """The main page of each role."""
    if user.role == User.Role.ADMIN:
        return reverse('library:manage_list')
    return reverse('library:catalogue')


def signup(request):
    if request.user.is_authenticated:
        return redirect(home_url_for(request.user))

    form = SignUpForm(request.POST or None)
    if request.method == 'POST' and form.is_valid():
        form.save()
        messages.success(request, 'Account created successfully. You can log in now.')
        return redirect('accounts:login')
    return render(request, 'accounts/signup.html', {'form': form})


class RoleLoginView(LoginView):
    template_name = 'accounts/login.html'
    authentication_form = LoginForm
    redirect_authenticated_user = True

    def get_success_url(self):
        return self.get_redirect_url() or home_url_for(self.request.user)


@login_required
def profile(request):
    # A separate copy, so a rejected email does not show up as the current one.
    user = User.objects.get(pk=request.user.pk)
    form = EmailForm(request.POST or None, instance=user)
    if request.method == 'POST' and form.is_valid():
        form.save()
        messages.success(request, 'Your email was updated.')
        return redirect('accounts:profile')
    borrowed = request.user.borrowed_books.all()
    return render(request, 'accounts/profile.html', {'form': form, 'borrowed': borrowed})


# Used by the JavaScript while the user types. They answer only yes or no.

@require_GET
def check_username(request):
    value = request.GET.get('value', '').strip()
    taken = User.objects.filter(username__iexact=value).exists()
    return JsonResponse({'taken': taken})


@require_GET
def check_email(request):
    value = request.GET.get('value', '').strip()
    users = User.objects.filter(email__iexact=value)
    if request.user.is_authenticated:
        users = users.exclude(pk=request.user.pk)
    return JsonResponse({'taken': users.exists()})


@require_POST
def toggle_theme(request):
    """Switches light / dark. The choice is a display preference kept in a cookie."""
    target = request.POST.get('next', '')
    if not url_has_allowed_host_and_scheme(target, allowed_hosts={request.get_host()},
                                           require_https=request.is_secure()):
        target = reverse('home')
    response = redirect(target)
    theme = 'light' if request.COOKIES.get('theme') == 'dark' else 'dark'
    response.set_cookie('theme', theme, max_age=60 * 60 * 24 * 365, samesite='Lax')
    return response

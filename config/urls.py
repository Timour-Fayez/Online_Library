from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from library import views as library_views

urlpatterns = [
    path('', library_views.home, name='home'),
    path('accounts/', include('accounts.urls')),
    path('', include('library.urls')),
    path('admin/', admin.site.urls),
]

# Django serves uploaded files itself only while DEBUG is True.
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

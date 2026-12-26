from django.contrib import admin

from .models import Book


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'author', 'category', 'status', 'borrowed_by', 'borrow_date']
    list_filter = ['status', 'category']
    search_fields = ['title', 'author']

    # A Borrowed book cannot be deleted from the Django admin either.
    def has_delete_permission(self, request, obj=None):
        if obj and not obj.is_available:
            return False
        return super().has_delete_permission(request, obj)

    def get_actions(self, request):
        actions = super().get_actions(request)
        actions.pop('delete_selected', None)
        return actions

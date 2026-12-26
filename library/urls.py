from django.urls import path

from . import views

app_name = 'library'

urlpatterns = [
    path('books/', views.catalogue, name='catalogue'),
    path('books/<int:pk>/', views.book_detail, name='book_detail'),
    path('books/<int:pk>/borrow/', views.borrow_book, name='borrow'),
    path('books/<int:pk>/return/', views.return_book, name='return'),
    path('my-books/', views.my_books, name='my_books'),
    path('manage/books/', views.manage_list, name='manage_list'),
    path('manage/books/new/', views.book_add, name='book_add'),
    path('manage/books/<int:pk>/edit/', views.book_edit, name='book_edit'),
    path('manage/books/<int:pk>/delete/', views.book_delete, name='book_delete'),
]

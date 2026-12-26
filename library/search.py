"""Search logic. Every filled field adds one more .filter(), so the criteria combine."""
from django.db.models import Q


def search_catalogue(books, data):
    if data.get('title'):
        books = books.filter(title__icontains=data['title'])
    if data.get('author'):
        books = books.filter(author__icontains=data['author'])
    if data.get('category'):
        books = books.filter(category=data['category'])
    return books


def search_managed(books, data):
    text = data.get('search')
    if text:
        match = Q(title__icontains=text) | Q(author__icontains=text)
        # "5", "#5" and "BK-5" also find book number 5.
        number = text.lower().removeprefix('#').removeprefix('bk-')
        if number.isascii() and number.isdigit() and len(number) <= 9:
            match |= Q(pk=int(number))
        books = books.filter(match)
    if data.get('category'):
        books = books.filter(category=data['category'])
    if data.get('status'):
        books = books.filter(status=data['status'])
    return books

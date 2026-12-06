from django.urls import path

from .views import (
    AlbumListCreateView,
    AlbumDetailView,
    AlbumPageListCreateView,
    AlbumPageDetailView
)


urlpatterns = [

    # Список альбомов и создание альбома
    path(
        '',
        AlbumListCreateView.as_view(),
        name='album-list'
    ),

    # Работа с конкретным альбомом
    path(
        '<uuid:album_id>/',
        AlbumDetailView.as_view(),
        name='album-detail'
    ),

    # Список страниц и создание страницы
    path(
        '<uuid:album_id>/pages/',
        AlbumPageListCreateView.as_view(),
        name='album-page-list'
    ),

    # Работа с конкретной страницей
    path(
        '<uuid:album_id>/pages/<uuid:page_id>/',
        AlbumPageDetailView.as_view(),
        name='album-page-detail'
    ),
]
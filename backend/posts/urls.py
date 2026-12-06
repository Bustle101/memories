from django.urls import path
from .views import PagePostListCreateView, AlbumPostListView, PostDetailView, PostMediaView

urlpatterns = [
    path('pages/<uuid:page_id>/posts/', PagePostListCreateView.as_view(), name='page-post-list'),
    path('albums/<uuid:album_id>/posts/', AlbumPostListView.as_view(), name='album-post-list'),
    path('posts/<uuid:post_id>/', PostDetailView.as_view(), name='post-detail'),
    path('posts/<uuid:post_id>/media/<uuid:media_id>/', PostMediaView.as_view(), name='post-media'),
]

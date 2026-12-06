from django.core.files.storage import default_storage
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from albums.models import Album, AlbumPage
from .models import Post, MediaFile
from .serializers import PostSerializer, PostWriteSerializer
from .services import CONTENT_TYPES, media_transaction, save_post


class PostBaseView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser]

    def get_posts(self):
        return Post.objects.filter(page__album__user=self.request.user)

    def get_page(self, page_id, lock=False):
        pages = AlbumPage.objects.filter(album__user=self.request.user)
        if lock:
            pages = pages.select_for_update(of=('self',))
        return get_object_or_404(pages, id=page_id)

    def serialize_posts(self, posts):
        posts = posts.select_related('page').prefetch_related('media_files').order_by('-created_at', '-id')
        return Response(PostSerializer(posts, many=True).data)


class PagePostListCreateView(PostBaseView):
    def get(self, request, page_id):
        page = self.get_page(page_id)
        return self.serialize_posts(self.get_posts().filter(page=page))

    def post(self, request, page_id):
        with media_transaction() as paths:
            page = self.get_page(page_id, lock=True)
            serializer = PostWriteSerializer(data=request.data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            post = save_post(serializer, paths, page=page)
            return Response(PostSerializer(post).data, status=status.HTTP_201_CREATED)


class AlbumPostListView(PostBaseView):
    def get(self, request, album_id):
        album = get_object_or_404(Album, id=album_id, user=request.user)
        return self.serialize_posts(self.get_posts().filter(page__album=album))


class PostDetailView(PostBaseView):
    def get(self, request, post_id):
        post = get_object_or_404(self.get_posts(), id=post_id)
        return Response(PostSerializer(post).data)

    def patch(self, request, post_id):
        with media_transaction() as paths:
            post = get_object_or_404(self.get_posts().select_for_update(of=('self',)), id=post_id)
            serializer = PostWriteSerializer(post, data=request.data, partial=True, context={'request': request})
            serializer.is_valid(raise_exception=True)
            post = save_post(serializer, paths)
            return Response(PostSerializer(post).data)

    def delete(self, request, post_id):
        with media_transaction():
            post = get_object_or_404(self.get_posts().select_for_update(of=('self',)), id=post_id)
            post.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PostMediaView(PostBaseView):
    def get(self, request, post_id, media_id):
        media = get_object_or_404(
            MediaFile, id=media_id, post_id=post_id,
            post__page__album__user=request.user,
        )
        try:
            file = default_storage.open(media.file_path, 'rb')
        except FileNotFoundError:
            raise Http404('Файл не найден')
        extension = media.file_path.rsplit('.', 1)[-1]
        response = FileResponse(file, content_type=CONTENT_TYPES.get(extension, 'application/octet-stream'))
        response['Cache-Control'] = 'private, no-store'
        response['X-Content-Type-Options'] = 'nosniff'
        return response

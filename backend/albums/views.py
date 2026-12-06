import re

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Album
from .serializers import AlbumSerializer, AlbumPageSerializer


# Список альбомов и создание альбома
class AlbumListCreateView(generics.ListCreateAPIView):

    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticated]

    # Получение альбомов текущего пользователя
    def get_queryset(self):

        return Album.objects.filter(
            user=self.request.user
        ).prefetch_related(
            'pages'
        ).order_by(
            '-year',
            '-month_from',
            '-created_at'
        )

    # Создание альбома текущего пользователя
    def perform_create(self, serializer):

        serializer.save(user=self.request.user)


# Получение, изменение и удаление альбома
class AlbumDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = AlbumSerializer
    permission_classes = [IsAuthenticated]

    lookup_url_kwarg = 'album_id'

    http_method_names = [
        'get',
        'patch',
        'delete',
        'head',
        'options'
    ]

    def get_queryset(self):

        return Album.objects.filter(
            user=self.request.user
        ).prefetch_related('pages')


# Общая логика работы со страницами
class AlbumPageMixin:

    serializer_class = AlbumPageSerializer
    permission_classes = [IsAuthenticated]

    # Получение альбома текущего пользователя
    def get_album(self, lock=False):

        queryset = Album.objects.filter(
            user=self.request.user
        )

        if lock:
            queryset = queryset.select_for_update()

        return get_object_or_404(
            queryset,
            id=self.kwargs['album_id']
        )

    # Получение страниц альбома
    def get_queryset(self):

        album = self.get_album()

        return album.pages.all()


# Получение списка страниц и создание страницы
class AlbumPageListCreateView(
    AlbumPageMixin,
    generics.ListCreateAPIView
):

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        # Блокируем альбом на время создания страницы
        album = self.get_album(lock=True)

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        # Определяем последнюю позицию
        last_page = album.pages.order_by(
            '-position'
        ).first()

        position = (
            last_page.position + 1
            if last_page
            else 1
        )

        # Определяем номер для названия новой страницы
        max_page_number = 0

        for page_title in album.pages.values_list(
            'title',
            flat=True
        ):

            match = re.fullmatch(
                r'Страница (\d+)',
                page_title
            )

            if match:
                max_page_number = max(
                    max_page_number,
                    int(match.group(1))
                )

        # Используем переданное или стандартное название
        title = serializer.validated_data.get(
            'title',
            f'Страница {max_page_number + 1}'
        )

        serializer.save(
            album=album,
            title=title,
            position=position
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


# Получение, изменение и удаление страницы
class AlbumPageDetailView(
    AlbumPageMixin,
    generics.RetrieveUpdateDestroyAPIView
):

    lookup_url_kwarg = 'page_id'

    http_method_names = [
        'get',
        'patch',
        'delete',
        'head',
        'options'
    ]

    # Удаление страницы
    @transaction.atomic
    def destroy(self, request, *args, **kwargs):

        # Блокируем альбом на время удаления страницы
        self.get_album(lock=True)

        page = self.get_object()

        # Первую страницу нельзя удалить
        if page.position == 1:

            return Response(
                {
                    'detail':
                        'Первую страницу альбома нельзя удалить'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        self.perform_destroy(page)

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )
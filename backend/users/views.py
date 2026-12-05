from django.shortcuts import render
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .serializers import RegisterSerializer

from django.contrib.auth import login
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET

from django.contrib.auth import logout
from rest_framework.permissions import IsAuthenticated

from .serializers import LoginSerializer

import uuid

from django.contrib.auth import update_session_auth_hash
from django.http import FileResponse
from django.db import transaction

from rest_framework.parsers import MultiPartParser, FormParser

from .serializers import ( UserSerializer, ChangePasswordSerializer, AvatarSerializer, AVATAR_FORMATS )

# Регистрация пользователя
class RegisterView(generics.CreateAPIView):
    # Выбираем сериализатор 
    serializer_class = RegisterSerializer

    # запросы может отправлять незарегистрированный пользователь
    permission_classes = [AllowAny]


# Проверка логина и пароля, создание сессии
@method_decorator(csrf_protect, name='dispatch')
class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']

        # Создание сессии пользователя
        login(request._request, user)

        return Response(
            UserSerializer(user).data,
            status=status.HTTP_200_OK
        )

# Получение токена для защиты от CSRF-атак
@require_GET
@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        'csrfToken': get_token(request)
    })


# Завершение сессии пользователя
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request._request)

        return Response(status=status.HTTP_204_NO_CONTENT)

# Получения данных аутентифицированного пользователя 
class MeView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)

        return Response(serializer.data)

# Изменение пароля пользователя
class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        user = request.user

        # Хеширование и сохранение нового пароля
        user.set_password(
            serializer.validated_data['new_password']
        )

        user.save(update_fields=['password'])

        # Обновление текущей сессии
        update_session_auth_hash(request._request, user)

        return Response({
            'message': 'Пароль успешно изменён'
        })

# Работа с фотографией профиля
class AvatarView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser
    ]

    # Получение фотографии
    def get(self, request):

        avatar = request.user.avatar

        if not avatar:
            return Response(
                {'detail': 'Фотография не установлена'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            file = avatar.open('rb')

        except FileNotFoundError:
            return Response(
                {'detail': 'Фотография не найдена'},
                status=status.HTTP_404_NOT_FOUND
            )

        content_types = {
            'jpg': 'image/jpeg',
            'png': 'image/png',
            'webp': 'image/webp'
        }

        extension = avatar.name.rsplit('.', 1)[-1]

        response = FileResponse(
            file,
            content_type=content_types.get(
                extension,
                'application/octet-stream'
            )
        )

        response['Cache-Control'] = 'private, no-store'

        return response

    # Загрузка новой фотографии
    def post(self, request):

        serializer = AvatarSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        user = request.user
        avatar = serializer.validated_data['avatar']

        # Запоминаем предыдущую фотографию
        old_avatar = user.avatar.name
        storage = user.avatar.storage

        # Формируем уникальное имя файла
        extension = AVATAR_FORMATS[avatar.image.format]

        avatar.name = f'{uuid.uuid4().hex}.{extension}'

        # Сохраняем новую фотографию
        user.avatar = avatar
        user.save(update_fields=['avatar'])

        # Удаляем предыдущую фотографию после сохранения
        if old_avatar and old_avatar != user.avatar.name:
            transaction.on_commit(
                lambda: storage.delete(old_avatar),
                robust=True
            )

        return Response(
            UserSerializer(user).data,
            status=status.HTTP_200_OK
        )
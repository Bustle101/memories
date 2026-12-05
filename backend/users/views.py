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
            {
                'id': str(user.id),
                'username': user.username,
                'email': user.email,
            },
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
        user = request.user

        return Response({
            'id': str(user.id),
            'username': user.username,
            'email': user.email,
        })
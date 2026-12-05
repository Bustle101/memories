from django.urls import path

from .views import (
    RegisterView,
    LogoutView,
    MeView,
    LoginView,
    ChangePasswordView,
    AvatarView,
    csrf_token
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('csrf/', csrf_token, name='csrf'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('avatar/', AvatarView.as_view(), name='avatar'),
]
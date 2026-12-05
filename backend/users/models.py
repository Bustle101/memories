import uuid

from django.db import models
from django.contrib.auth.models import AbstractUser
from django.contrib.auth.validators import UnicodeUsernameValidator

# Пользователь
class User(AbstractUser):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    username = models.CharField(
        max_length=50,
        unique=True,
        db_column='login',
        validators=[UnicodeUsernameValidator()]
    )

    email = models.EmailField(
        max_length=255,
        unique=True
    )

    password = models.CharField(
        max_length=255,
        db_column='password_hash'
    )

    avatar = models.ImageField(
        upload_to='avatars/',
        blank=True,
        max_length=255
    )

    first_name = None
    last_name = None

    REQUIRED_FIELDS = ['email']

    class Meta:
        db_table = 'users'
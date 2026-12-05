from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):

    # Столбцы в списке пользователей
    list_display = (
        'username',
        'email',
        'is_staff',
        'is_active',
        'date_joined',
        'last_login',
    )

    # Поля для поиска
    search_fields = ('username', 'email')

    # Фильтрация пользователей
    list_filter = ('is_staff', 'is_superuser', 'is_active')

    # Сортировка по дате регистрации
    ordering = ('-date_joined',)

    # Поля, доступные только для чтения
    readonly_fields = ('id', 'last_login', 'date_joined')

    # Поля при редактировании пользователя
    fieldsets = (
        (None, {
            'fields': ('id', 'username', 'email', 'password')
        }),
        ('Права доступа', {
            'fields': (
                'is_active',
                'is_staff',
                'is_superuser',
                'groups',
                'user_permissions',
            )
        }),
        ('Даты', {
            'fields': ('last_login', 'date_joined')
        }),
    )

    # Поля при создании пользователя
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'username',
                'email',
                'password1',
                'password2',
            )
        }),
    )
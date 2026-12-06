from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from .models import Album, AlbumPage


# Страница альбома
class AlbumPageSerializer(serializers.ModelSerializer):

    class Meta:
        model = AlbumPage

        fields = (
            'id',
            'title',
            'position',
        )

        read_only_fields = (
            'id',
            'position',
        )

        extra_kwargs = {
            'title': {
                'required': False,
                'allow_blank': False,
                'trim_whitespace': True,
            }
        }


# Альбом пользователя
class AlbumSerializer(serializers.ModelSerializer):

    pages = AlbumPageSerializer(
        many=True,
        read_only=True
    )

    month_from = serializers.IntegerField(
        min_value=1,
        max_value=12
    )

    month_to = serializers.IntegerField(
        min_value=1,
        max_value=12,
        required=False,
        allow_null=True,
        default=None
    )

    class Meta:
        model = Album

        fields = (
            'id',
            'title',
            'year',
            'month_from',
            'month_to',
            'created_at',
            'pages',
        )

        read_only_fields = (
            'id',
            'created_at',
            'pages',
        )

    # Проверка года
    def validate_year(self, year):

        current_year = timezone.localdate().year
        min_year = current_year - 100

        if not min_year <= year <= current_year:
            raise serializers.ValidationError(
                f'Год должен быть от {min_year} '
                f'до {current_year}'
            )

        return year

    # Проверка периода
    def validate(self, attrs):

        month_from = attrs.get(
            'month_from',
            getattr(self.instance, 'month_from', None)
        )

        month_to = attrs.get(
            'month_to',
            getattr(self.instance, 'month_to', None)
        )

        if month_to is not None and month_to <= month_from:
            raise serializers.ValidationError({
                'month_to':
                    'Второй месяц должен быть больше первого'
            })

        return attrs

    # Создание альбома
    @transaction.atomic
    def create(self, validated_data):

        album = Album.objects.create(
            **validated_data
        )

        # Автоматическое создание первой страницы
        AlbumPage.objects.create(
            album=album,
            title='Страница 1',
            position=1
        )

        return album
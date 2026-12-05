
# Create your models here.
import uuid

from django.db import models
from django.conf import settings

# Альбом
class Album(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='albums'
    )

    title = models.CharField(max_length=255)
    year = models.IntegerField()
    month_from = models.SmallIntegerField()
    month_to = models.SmallIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # Для работы с месяцами
    class Meta:
        db_table = 'albums'

        constraints = [
            models.CheckConstraint(
                condition=models.Q(month_from__gte=1, month_from__lte=12),
                name='album_month_from_range'
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(month_to__isnull=True) |
                    models.Q(month_to__gte=1, month_to__lte=12)
                ),
                name='album_month_to_range'
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(month_to__isnull=True) |
                    models.Q(month_to__gt=models.F('month_from'))
                ),
                name='album_month_order'
            ),
        ]

# Страница альбома
class AlbumPage(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    album = models.ForeignKey(
        Album,
        on_delete=models.CASCADE,
        related_name='pages'
    )

    title = models.CharField(max_length=100)
    position = models.IntegerField()

    # Правила работы со страницами
    class Meta:
        db_table = 'album_pages'

        ordering = ['position']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(position__gte=1),
                name='album_page_position_min'
            ),
            models.UniqueConstraint(
                fields=['album', 'position'],
                name='album_page_position_unique'
            ),
        ]
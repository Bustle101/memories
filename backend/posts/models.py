
import uuid

from django.db import models
from albums.models import AlbumPage
from maps.models import Place

# Посты на странице альбома
class Post(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    page = models.ForeignKey(
        AlbumPage,
        on_delete=models.CASCADE,
        related_name='posts'
    )

    place = models.ForeignKey(
        Place,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='posts'
    )

    text = models.CharField(max_length=600, null=True, blank=True)
    post_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'posts'

# Медиафайлы
class MediaFile(models.Model):

    # Допустимые типы медиафайлов
    class MediaType(models.TextChoices):
        IMAGE = 'image', 'Фотография'
        VIDEO = 'video', 'Видео'
        GIF = 'gif', 'GIF-анимация'

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='media_files'
    )

    file_name = models.CharField(max_length=255)
    caption = models.CharField(max_length=50, blank=True, default='')
    file_path = models.TextField()

    media_type = models.CharField(
        max_length=20,
        choices=MediaType.choices
    )

    file_size = models.PositiveBigIntegerField()
    position = models.IntegerField()

    class Meta:
        db_table = 'media_files'

        ordering = ['position']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(position__gte=1),
                name='media_file_position_min'
            ),
            models.UniqueConstraint(
                fields=['post', 'position'],
                name='media_file_position_unique'
            ),
            models.CheckConstraint(
                condition=models.Q(
                    media_type__in=['image', 'video', 'gif']
                ),
                name='media_file_type_valid'
            ),
            models.CheckConstraint(
                condition=models.Q(file_size__gt=0),
                name='media_file_size_positive'
            ),
        ]
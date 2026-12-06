import uuid
from contextlib import contextmanager

from PIL import Image, UnidentifiedImageError
from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from .models import Post, MediaFile

IMAGE_FORMATS = {
    'JPEG': ('jpg', 'image'),
    'PNG': ('png', 'image'),
    'WEBP': ('webp', 'image'),
    'GIF': ('gif', 'gif'),
}
CONTENT_TYPES = {
    'jpg': 'image/jpeg', 'png': 'image/png',
    'webp': 'image/webp', 'gif': 'image/gif',
    'mp4': 'video/mp4', 'webm': 'video/webm',
}


def validate_media(file):
    if not 0 < file.size <= 50 * 1024 * 1024:
        raise ValidationError('Размер файла должен быть от 1 байта до 50 МБ')
    try:
        with Image.open(file) as image:
            if image.format not in IMAGE_FORMATS:
                raise ValidationError('Недопустимый формат изображения')
            if file.size > 10 * 1024 * 1024:
                raise ValidationError('Изображение не должно превышать 10 МБ')
            if image.width * image.height > 25_000_000:
                raise ValidationError('Слишком большое разрешение изображения')
            result = IMAGE_FORMATS[image.format]
            image.verify()
            return result
    except UnidentifiedImageError:
        pass
    except (OSError, ValueError, Image.DecompressionBombError):
        raise ValidationError('Некорректное изображение')
    finally:
        file.seek(0)

    # Базовая проверка заголовка видеоконтейнера (не декодирование).
    header = file.read(16)
    file.seek(0)
    if header[4:8] == b'ftyp' and file.name.lower().endswith('.mp4'):
        return 'mp4', 'video'
    if header.startswith(b'\x1a\x45\xdf\xa3') and file.name.lower().endswith('.webm'):
        return 'webm', 'video'
    raise ValidationError('Допустимые форматы: JPG, PNG, WEBP, GIF, MP4, WEBM')


@contextmanager
def media_transaction():
    # При откате БД удаляем файлы, созданные этим запросом.
    paths = []
    try:
        with transaction.atomic():
            yield paths
    except Exception:
        for path in paths:
            default_storage.delete(path)
        raise


def save_post(serializer, paths, page=None):
    data = dict(serializer.validated_data)
    attachments = data.pop('attachments', None)
    post = serializer.instance
    if post is None:
        post = Post.objects.create(page=page, **data)
    else:
        for field, value in data.items():
            setattr(post, field, value)
        if data:
            post.save(update_fields=list(data))

    # Если attachments не передан, состав вложений не меняется.
    if attachments is None:
        return post

    retained_ids = [item['existing'].id for item in attachments if 'existing' in item]
    post.media_files.exclude(id__in=retained_ids).delete()

    # Временно сдвигаем позиции, чтобы избежать нарушения UniqueConstraint.
    offset = max(post.media_files.values_list('position', flat=True), default=0) + 4
    post.media_files.update(position=F('position') + offset)

    for position, item in enumerate(attachments, start=1):
        if 'existing' in item:
            media = item['existing']
            media.position = position
            media.caption = item.get('caption', media.caption)
            media.save(update_fields=['position', 'caption'])
        else:
            file = item['file']
            extension, media_type = item['format']
            path = default_storage.save(f'posts/{uuid.uuid4().hex}.{extension}', file)
            paths.append(path)
            MediaFile.objects.create(
                post=post,
                file_name=file.name,
                file_path=path,
                media_type=media_type,
                file_size=file.size,
                position=position,
                caption=item.get('caption', ''),
            )
    return post

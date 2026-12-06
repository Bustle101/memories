from django.urls import reverse
from django.utils import timezone
from rest_framework import serializers

from .models import Post, MediaFile
from .services import validate_media


class MediaFileSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = MediaFile
        fields = ('id', 'file_name', 'media_type', 'file_size', 'position', 'caption', 'url')

    def get_url(self, media):
        return reverse('post-media', args=[media.post_id, media.id])


class PostSerializer(serializers.ModelSerializer):
    page_id = serializers.UUIDField(read_only=True)
    album_id = serializers.UUIDField(source='page.album_id', read_only=True)
    attachments = MediaFileSerializer(source='media_files', many=True, read_only=True)

    class Meta:
        model = Post
        fields = ('id', 'page_id', 'album_id', 'text', 'post_date', 'created_at', 'attachments')


class AttachmentInputSerializer(serializers.Serializer):
    id = serializers.UUIDField(required=False)
    caption = serializers.CharField(max_length=50, allow_blank=True, required=False)


class PostWriteSerializer(serializers.ModelSerializer):
    attachments = serializers.JSONField(required=False)

    class Meta:
        model = Post
        fields = ('text', 'post_date', 'attachments')

    def validate_post_date(self, value):
        year = timezone.localdate().year
        if not year - 100 <= value.year <= year:
            raise serializers.ValidationError('Год выходит за допустимый диапазон')
        return value

    def validate(self, attrs):
        post = self.instance
        files = self.context['request'].FILES
        existing = {media.id: media for media in post.media_files.all()} if post else {}
        text = attrs.get('text', post.text if post else '')

        if 'attachments' not in attrs:
            if files:
                raise serializers.ValidationError({'attachments': 'Не передан список вложений'})
            count = len(existing)
        else:
            manifest = attrs['attachments']
            if not isinstance(manifest, list) or len(manifest) > 4:
                raise serializers.ValidationError({'attachments': 'Допустимо не более 4 вложений'})
            serializer = AttachmentInputSerializer(data=manifest, many=True)
            serializer.is_valid(raise_exception=True)
            items = []
            seen = set()
            expected_files = set()

            for index, item in enumerate(serializer.validated_data):
                item = dict(item)
                if 'id' in item:
                    media_id = item.pop('id')
                    if media_id not in existing or media_id in seen:
                        raise serializers.ValidationError({'attachments': 'Недопустимый ID вложения'})
                    seen.add(media_id)
                    item['existing'] = existing[media_id]
                else:
                    key = f'file_{index}'
                    expected_files.add(key)
                    if len(files.getlist(key)) != 1:
                        raise serializers.ValidationError({'attachments': f'Ожидается один файл {key}'})
                    file = files[key]
                    item['file'] = file
                    item['format'] = validate_media(file)
                items.append(item)

            if set(files.keys()) != expected_files:
                raise serializers.ValidationError({'attachments': 'Переданы лишние файлы'})
            attrs['attachments'] = items
            count = len(items)

        if not (text or '').strip() and count == 0:
            raise serializers.ValidationError('Добавьте текст или хотя бы одно вложение')
        return attrs

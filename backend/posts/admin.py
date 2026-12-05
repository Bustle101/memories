from django.contrib import admin

from .models import Post, MediaFile


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('id', 'page', 'place', 'post_date', 'created_at')
    search_fields = ('text', 'page__title')
    list_filter = ('post_date',)
    readonly_fields = ('id', 'created_at')


@admin.register(MediaFile)
class MediaFileAdmin(admin.ModelAdmin):
    list_display = (
        'file_name',
        'post',
        'media_type',
        'file_size',
        'position',
    )

    search_fields = ('file_name',)
    list_filter = ('media_type',)
    readonly_fields = ('id',)
    ordering = ('post', 'position')
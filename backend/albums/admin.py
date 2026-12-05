from django.contrib import admin

from .models import Album, AlbumPage


@admin.register(Album)
class AlbumAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'user',
        'year',
        'month_from',
        'month_to',
        'created_at',
    )

    search_fields = ('title', 'user__username')
    list_filter = ('year',)
    readonly_fields = ('id', 'created_at')


@admin.register(AlbumPage)
class AlbumPageAdmin(admin.ModelAdmin):
    list_display = ('title', 'album', 'position')
    search_fields = ('title', 'album__title')
    readonly_fields = ('id',)
    ordering = ('album', 'position')
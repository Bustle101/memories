from django.contrib import admin

from .models import Map, Place, Route, RoutePoint


@admin.register(Map)
class MapAdmin(admin.ModelAdmin):
    list_display = ('id', 'page')
    search_fields = ('page__title',)
    readonly_fields = ('id',)


@admin.register(Place)
class PlaceAdmin(admin.ModelAdmin):
    list_display = ('name', 'map', 'latitude', 'longitude')
    search_fields = ('name', 'description')
    readonly_fields = ('id',)


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ('id', 'map')
    readonly_fields = ('id',)


@admin.register(RoutePoint)
class RoutePointAdmin(admin.ModelAdmin):
    list_display = ('route', 'place', 'position')
    search_fields = ('place__name',)
    readonly_fields = ('id',)
    ordering = ('route', 'position')
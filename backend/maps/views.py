from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404

from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from albums.models import AlbumPage
from .models import Map, Place, Route, RoutePoint
from .serializers import MapSerializer, PlaceSerializer


def serialize_map(album_map):
    if album_map is None:
        return {
            'places': [],
            'route': [],
            'view': {'center': [30, 0], 'zoom': 2}
        }

    places = album_map.places.order_by('id')

    route_ids = RoutePoint.objects.filter(
        route__map=album_map
    ).order_by('position').values_list('place_id', flat=True)

    return {
        'places': PlaceSerializer(places, many=True).data,
        'route': [str(place_id) for place_id in route_ids],
        'view': {
            'center': [album_map.center_latitude, album_map.center_longitude],
            'zoom': album_map.zoom
        }
    }


class PageMapView(APIView):
    permission_classes = [IsAuthenticated]

    def get_page(self, page_id, lock=False):
        queryset = AlbumPage.objects.filter(album__user=self.request.user)

        if lock:
            queryset = queryset.select_for_update(of=('self',))

        return get_object_or_404(queryset, pk=page_id)

    def get(self, request, page_id):
        page = self.get_page(page_id)
        album_map = Map.objects.filter(page=page).first()

        return Response(serialize_map(album_map))

    def put(self, request, page_id):
        try:
            with transaction.atomic():
                page = self.get_page(page_id, lock=True)
                serializer = MapSerializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                result = self.save_map(page, serializer.validated_data)
        except IntegrityError:
            raise serializers.ValidationError({
                'detail': 'Не удалось сохранить карту из-за конфликта данных'
            })

        return Response(result)

    def save_map(self, page, data):
        center = data['view']['center']
        zoom = data['view']['zoom']

        album_map, _ = Map.objects.get_or_create(page=page)
        place_ids = [place['id'] for place in data['places']]

        # UUID метки не должен принадлежать другой карте
        if Place.objects.filter(pk__in=place_ids).exclude(map=album_map).exists():
            raise serializers.ValidationError({
                'places': 'Недопустимый идентификатор метки'
            })

        album_map.center_latitude = center[0]
        album_map.center_longitude = center[1]
        album_map.zoom = zoom
        album_map.save(update_fields=[
            'center_latitude', 'center_longitude', 'zoom'
        ])

        # Удаление предыдущих точек маршрута
        RoutePoint.objects.filter(route__map=album_map).delete()

        # Удаляем отсутствующие в запросе места
        album_map.places.exclude(pk__in=place_ids).delete()

        # Сохраняем новые места и обновляем существующие
        for place in data['places']:
            fields = {key: value for key, value in place.items() if key != 'id'}
            album_map.places.update_or_create(pk=place['id'], defaults=fields)

        # Восстанавливаем порядок маршрута
        if data['route']:
            route, _ = Route.objects.get_or_create(map=album_map)

            RoutePoint.objects.bulk_create([
                RoutePoint(route=route, place_id=place_id, position=position)
                for position, place_id in enumerate(data['route'], start=1)
            ])
        else:
            Route.objects.filter(map=album_map).delete()

        return serialize_map(album_map)

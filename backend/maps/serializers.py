import math

from rest_framework import serializers


# Проверка конечности координат, включая NaN
class CoordinateField(serializers.FloatField):

    def to_internal_value(self, data):
        value = super().to_internal_value(data)

        if not math.isfinite(value):
            raise serializers.ValidationError('Некорректная координата')

        return value


class PlaceSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField(max_length=255)
    latitude = CoordinateField(min_value=-90, max_value=90)
    longitude = CoordinateField(min_value=-180, max_value=180)
    description = serializers.CharField(
        required=False, allow_blank=True, default=''
    )


class MapViewSerializer(serializers.Serializer):
    center = serializers.ListField(
        child=CoordinateField(), min_length=2, max_length=2
    )
    zoom = serializers.IntegerField(min_value=2, max_value=19)

    def validate_center(self, center):
        latitude, longitude = center

        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            raise serializers.ValidationError('Некорректный центр карты')

        return center


class MapSerializer(serializers.Serializer):
    places = PlaceSerializer(many=True)
    route = serializers.ListField(child=serializers.UUIDField())
    view = MapViewSerializer()

    def validate(self, attrs):
        place_ids = [place['id'] for place in attrs['places']]
        route = attrs['route']

        if len(place_ids) != len(set(place_ids)):
            raise serializers.ValidationError({
                'places': 'UUID меток не должны повторяться'
            })

        if len(route) != len(set(route)):
            raise serializers.ValidationError({
                'route': 'Точки маршрута не должны повторяться'
            })

        if not set(route).issubset(set(place_ids)):
            raise serializers.ValidationError({
                'route': 'Маршрут содержит отсутствующие на карте места'
            })

        return attrs

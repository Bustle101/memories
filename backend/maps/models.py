import uuid

from django.db import models
from albums.models import AlbumPage

# Карта на каждой странице
class Map(models.Model):

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    page = models.OneToOneField(
        AlbumPage,
        on_delete=models.CASCADE,
        related_name='map'
    )

    # Центр карты
    center_latitude = models.FloatField(default=30.0)
    center_longitude = models.FloatField(default=0.0)

    # Масштаб карты
    zoom = models.PositiveSmallIntegerField(default=2)

    class Meta:
        db_table = 'maps'

# Места на карте
class Place(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    map = models.ForeignKey(
        Map,
        on_delete=models.CASCADE,
        related_name='places'
    )

    name = models.CharField(max_length=255)
    latitude = models.FloatField()
    longitude = models.FloatField()
    description = models.TextField(blank=True, default='')

    class Meta:
        db_table = 'places'

        constraints = [
            models.CheckConstraint(
                condition=models.Q(latitude__gte=-90, latitude__lte=90),
                name='place_latitude_range'
            ),
            models.CheckConstraint(
                condition=models.Q(longitude__gte=-180, longitude__lte=180),
                name='place_longitude_range'
            ),
        ]

# Маршруты
class Route(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    map = models.OneToOneField(
        Map,
        on_delete=models.CASCADE,
        related_name='route'
    )

    class Meta:
        db_table = 'routes'

# Хранение точек маршрута
class RoutePoint(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    route = models.ForeignKey(
        Route,
        on_delete=models.CASCADE,
        related_name='points'
    )

    place = models.ForeignKey(
        Place,
        on_delete=models.CASCADE,
        related_name='route_points'
    )

    position = models.IntegerField()

    class Meta:
        db_table = 'route_points'

        ordering = ['position']

        constraints = [
            models.CheckConstraint(
                condition=models.Q(position__gte=1),
                name='route_point_position_min'
            ),
            models.UniqueConstraint(
                fields=['route', 'position'],
                name='route_point_position_unique'
            ),
            models.UniqueConstraint(
                fields=['route', 'place'],
                name='route_point_place_unique'
            ),
        ]
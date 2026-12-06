from django.urls import path
from .views import PageMapView

urlpatterns = [
    path('pages/<uuid:page_id>/map/', PageMapView.as_view(), name='page-map'),
]

from django.urls import path
from apps.places.views import PlaceListView

urlpatterns = [
    path("places/", PlaceListView.as_view(), name="places-list"),
]

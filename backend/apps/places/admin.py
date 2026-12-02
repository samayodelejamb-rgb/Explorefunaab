from django.contrib import admin
from apps.places.models import CampusPlace, PlaceCategory

admin.site.register(PlaceCategory)
admin.site.register(CampusPlace)

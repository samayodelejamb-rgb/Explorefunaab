from django.core.cache import cache
from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.places.models import CampusPlace, PlaceCategory


class PlaceCategorySerializer(serializers.ModelSerializer):
    place_count = serializers.IntegerField(source="places.count", read_only=True)

    class Meta:
        model = PlaceCategory
        fields = ["id", "name", "place_count"]


class CampusPlaceSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = CampusPlace
        fields = ["id", "name", "category", "note", "latitude", "longitude", "image_key"]


class PlaceListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CampusPlaceSerializer
    pagination_class = None

    def list(self, request, *args, **kwargs):
        category = (request.query_params.get("category") or "").strip()
        cache_key = f"places:list:{category or 'all'}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        qs = CampusPlace.objects.select_related("category").all()
        if category:
            qs = qs.filter(category__name__iexact=category)
        data = CampusPlaceSerializer(qs, many=True).data
        cache.set(cache_key, data, timeout=3600)
        return Response(data)

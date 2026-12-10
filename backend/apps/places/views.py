from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.places.models import CampusPlace, PlaceCategory
from core.cache import PublicCacheMixin, hot_get, hot_set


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


class PlaceListView(PublicCacheMixin, generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CampusPlaceSerializer
    pagination_class = None
    cache_max_age = 300
    cache_s_maxage = 3600
    cache_swr = 86400

    def list(self, request, *args, **kwargs):
        category = (request.query_params.get("category") or "").strip()
        cache_key = f"places:list:{category or 'all'}"
        cached = hot_get(cache_key, hot_ttl=300)
        if cached is not None:
            return Response(cached)
        qs = CampusPlace.objects.select_related("category").all()
        if category:
            qs = qs.filter(category__name__iexact=category)
        data = CampusPlaceSerializer(qs, many=True).data
        hot_set(cache_key, data, hot_ttl=300, db_ttl=3600)
        return Response(data)

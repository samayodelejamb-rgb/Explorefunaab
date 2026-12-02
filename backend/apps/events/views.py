from django.core.cache import cache
from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.events.models import Announcement, CampusEvent


class CampusEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CampusEvent
        fields = [
            "id",
            "title",
            "category",
            "date_label",
            "venue",
            "price_label",
            "interested_count",
            "description",
            "image_key",
        ]


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = ["id", "title", "source", "tag", "body", "verified", "created_at"]


class EventListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CampusEventSerializer

    def list(self, request, *args, **kwargs):
        category = (request.query_params.get("category") or "").strip()
        cache_key = f"events:list:{category or 'all'}"
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        qs = CampusEvent.objects.all()
        if category and category != "All":
            qs = qs.filter(category__iexact=category)
        data = CampusEventSerializer(qs, many=True).data
        cache.set(cache_key, data, timeout=600)
        return Response(data)


class AnnouncementListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = AnnouncementSerializer
    queryset = Announcement.objects.all()

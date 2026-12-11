from django.db.models import F, Q
from django.utils import timezone
from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.events.models import Announcement, CampusEvent
from core.cache import PublicCacheMixin, hot_get, hot_set


class CampusEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CampusEvent
        fields = [
            "id",
            "title",
            "category",
            "date_label",
            "event_date",
            "venue",
            "price_label",
            "contact_phone",
            "interested_count",
            "description",
            "image_key",
        ]


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = ["id", "title", "source", "tag", "body", "verified", "created_at"]


class EventListView(PublicCacheMixin, generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CampusEventSerializer
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def list(self, request, *args, **kwargs):
        category = (request.query_params.get("category") or "").strip()
        today = timezone.localdate()
        cache_key = f"events:list:{today.isoformat()}:{category or 'all'}"
        cached = hot_get(cache_key, hot_ttl=30)
        if cached is not None:
            return Response(cached)
        qs = CampusEvent.objects.filter(Q(event_date__isnull=True) | Q(event_date__gte=today)).order_by(
            F("event_date").asc(nulls_last=True), "-created_at"
        )
        if category and category != "All":
            qs = qs.filter(category__iexact=category)
        data = CampusEventSerializer(qs, many=True).data
        hot_set(cache_key, data, hot_ttl=30, db_ttl=600)
        return Response(data)


class AnnouncementListView(PublicCacheMixin, generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = AnnouncementSerializer
    queryset = Announcement.objects.all()
    cache_max_age = 30
    cache_s_maxage = 180
    cache_swr = 900

    def list(self, request, *args, **kwargs):
        page_size = (request.query_params.get("page_size") or "20").strip()
        page = (request.query_params.get("page") or "1").strip()
        cache_key = f"announcements:list:{page}:{page_size}"
        cached = hot_get(cache_key, hot_ttl=20)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        hot_set(cache_key, response.data, hot_ttl=20, db_ttl=300)
        return response

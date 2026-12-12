from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from core.cache import apply_public_cache


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes([])
def health_view(request):
    return apply_public_cache(
        Response({"status": "ok", "service": "explore-funaab-api"}),
        max_age=30,
        s_maxage=120,
        swr=300,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
@throttle_classes([])
def features_view(request):
    return apply_public_cache(Response(settings.FEATURES), max_age=60, s_maxage=600, swr=3600)


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_view, name="health"),
    path("api/v1/features/", features_view, name="features"),
    path("api/v1/", include("apps.accounts.urls")),
    path("api/v1/", include("apps.academics.urls")),
    path("api/v1/", include("apps.marketplace.urls")),
    path("api/v1/", include("apps.places.urls")),
    path("api/v1/", include("apps.events.urls")),
    path("api/v1/", include("apps.moderation.urls")),
    path("api/v1/ticketing/", include("apps.ticketing.urls")),
]

if settings.DEBUG:
    urlpatterns += [
        path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
        path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    ]

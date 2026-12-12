from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import Count, Min, Prefetch, Q
from django.http import Http404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from apps.accounts.models import UserProfile
from apps.accounts.permissions import IsApprovedBusinessOwner, IsPlatformAdmin
from apps.marketplace.models import Business, Product, StudentListing
from apps.marketplace.serializers import (
    AdminBusinessStatusSerializer,
    BusinessApplySerializer,
    BusinessMediaUploadUrlSerializer,
    BusinessSerializer,
    ProductSerializer,
    PublicProductCatalogSerializer,
    StudentListingSerializer,
)
from core.audit import record_audit_log
from core.cache import PublicCacheMixin, hot_get, hot_set
from core.storage import generate_presigned_upload, get_public_object_url

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MKT_VER_KEY = "mkt:cache_version"


def _get_mkt_version() -> int:
    val = hot_get(MKT_VER_KEY, hot_ttl=5)
    if val is None:
        val = 1
        hot_set(MKT_VER_KEY, val, hot_ttl=5, db_ttl=86400)
    return int(val)


def _bump_mkt_version() -> None:
    next_ver = int(cache.get(MKT_VER_KEY) or 1) + 1
    hot_set(MKT_VER_KEY, next_ver, hot_ttl=5, db_ttl=86400)


def _get_owned_business(user: UserProfile) -> Business:
    biz = Business.objects.filter(owner=user).order_by("-submitted_at").first()
    if not biz:
        raise Http404("Business profile not found.")
    return biz


class PublicBusinessListView(PublicCacheMixin, generics.ListAPIView):
    """Lists approved campus businesses with prefetched available product previews."""

    permission_classes = [AllowAny]
    serializer_class = BusinessSerializer
    filterset_fields = ["category", "verified"]
    search_fields = ["name", "category", "location", "description", "products__name", "products__category"]
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get_queryset(self):
        return (
            Business.objects.filter(status=Business.Status.APPROVED)
            .annotate(
                available_products_count=Count("products", filter=Q(products__is_available=True), distinct=True),
                min_available_price_kobo=Min("products__price_kobo", filter=Q(products__is_available=True)),
            )
            .prefetch_related(
                Prefetch(
                    "products",
                    queryset=Product.objects.filter(is_available=True).order_by("-created_at", "price_kobo", "name"),
                )
            )
            .order_by("-verified", "-available_products_count", "-submitted_at")
        )

    def filter_queryset(self, queryset):
        # Searching across reverse FK `products__name` can produce duplicate businesses without distinct().
        return super().filter_queryset(queryset).distinct()

    def list(self, request, *args, **kwargs):
        if (request.query_params.get("search") or "").strip():
            return super().list(request, *args, **kwargs)
        ver = _get_mkt_version()
        page = (request.query_params.get("page") or "1").strip()
        page_size = (request.query_params.get("page_size") or "20").strip()
        category = (request.query_params.get("category") or "").strip().lower()
        verified = (request.query_params.get("verified") or "").strip().lower()
        key = f"mkt:v{ver}:biz:{page}:{page_size}:{category}:{verified}"
        cached = hot_get(key, hot_ttl=15)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        hot_set(key, response.data, hot_ttl=15, db_ttl=180)
        return response


class PublicBusinessDetailView(PublicCacheMixin, APIView):
    """Returns a single approved business together with all currently available products."""

    permission_classes = [AllowAny]
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get(self, request, pk):
        key = f"mkt:v{_get_mkt_version()}:biz_detail:{pk}"
        cached = hot_get(key, hot_ttl=15)
        if cached is not None:
            return Response(cached)
        biz = generics.get_object_or_404(Business, pk=pk, status=Business.Status.APPROVED)
        data = BusinessSerializer(biz).data
        data["products"] = ProductSerializer(
            biz.products.filter(is_available=True).order_by("-created_at", "price_kobo", "name"),
            many=True,
        ).data
        hot_set(key, data, hot_ttl=15, db_ttl=180)
        return Response(data)


class PublicProductListView(PublicCacheMixin, generics.ListAPIView):
    """Public product and menu catalog across all approved campus businesses."""

    permission_classes = [AllowAny]
    serializer_class = PublicProductCatalogSerializer
    filterset_fields = ["business", "business__category", "category"]
    search_fields = ["name", "category", "description", "business__name", "business__location"]
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get_queryset(self):
        return (
            Product.objects.select_related("business")
            .filter(is_available=True, business__status=Business.Status.APPROVED)
            .order_by("-business__verified", "-created_at", "price_kobo", "name")
        )

    def list(self, request, *args, **kwargs):
        if (request.query_params.get("search") or "").strip():
            return super().list(request, *args, **kwargs)
        ver = _get_mkt_version()
        page = (request.query_params.get("page") or "1").strip()
        page_size = (request.query_params.get("page_size") or "20").strip()
        biz = (request.query_params.get("business") or "").strip()
        biz_cat = (request.query_params.get("business__category") or "").strip().lower()
        cat = (request.query_params.get("category") or "").strip().lower()
        key = f"mkt:v{ver}:prods:{page}:{page_size}:{biz}:{biz_cat}:{cat}"
        cached = hot_get(key, hot_ttl=15)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        hot_set(key, response.data, hot_ttl=15, db_ttl=180)
        return response


class BusinessApplyView(APIView):
    """Creates a pending Business application for a signed-in user."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "sensitive"

    @transaction.atomic
    def post(self, request):
        serializer = BusinessApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile = request.user
        if profile.role in {UserProfile.Role.ADMIN, UserProfile.Role.COLLEGE_PRESIDENT}:
            return Response(
                {"error": "Admins and College Presidents cannot apply for a business account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Business.objects.filter(
            owner=profile, status__in=[Business.Status.PENDING, Business.Status.APPROVED]
        ).exists():
            return Response(
                {"error": "You already have an active or pending business application."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if profile.role == UserProfile.Role.STUDENT:
            profile.role = UserProfile.Role.BUSINESS
            profile.status = UserProfile.Status.PENDING
            profile.save(update_fields=["role", "status", "updated_at"])

        business = Business.objects.create(
            owner=profile,
            name=data["name"].strip(),
            category=data["category"].strip(),
            phone=data["phone"].strip(),
            location=data["location"].strip(),
            status=Business.Status.PENDING,
        )
        return Response(BusinessSerializer(business).data, status=status.HTTP_201_CREATED)


class StudentListingListCreateView(PublicCacheMixin, generics.ListCreateAPIView):
    serializer_class = StudentListingSerializer
    filterset_fields = ["category"]
    search_fields = ["title", "location"]
    cache_max_age = 30
    cache_s_maxage = 180
    cache_swr = 900
    throttle_scope = "sensitive"

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated()]
        return [AllowAny()]

    def get_throttles(self):
        if self.request.method == "POST":
            return [ScopedRateThrottle()]
        return super().get_throttles()

    def get_queryset(self):
        return StudentListing.objects.filter(status=StudentListing.Status.ACTIVE)

    def list(self, request, *args, **kwargs):
        if (request.query_params.get("search") or "").strip():
            return super().list(request, *args, **kwargs)
        ver = _get_mkt_version()
        page = (request.query_params.get("page") or "1").strip()
        page_size = (request.query_params.get("page_size") or "20").strip()
        cat = (request.query_params.get("category") or "").strip().lower()
        key = f"mkt:v{ver}:listings:{page}:{page_size}:{cat}"
        cached = hot_get(key, hot_ttl=15)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        hot_set(key, response.data, hot_ttl=15, db_ttl=120)
        return response

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user, seller_name=self.request.user.full_name)
        _bump_mkt_version()


class BusinessPortalProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsApprovedBusinessOwner]
    serializer_class = BusinessSerializer

    def get_object(self):
        return _get_owned_business(self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        biz = serializer.save()
        if biz.owner and biz.name and biz.owner.full_name != biz.name:
            biz.owner.full_name = biz.name
            biz.owner.save(update_fields=["full_name", "updated_at"])
        _bump_mkt_version()
        record_audit_log(
            actor=self.request.user,
            action="Updated store profile for",
            target=f"Business: {biz.name}",
            request=self.request,
        )


class BusinessPortalProductListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsApprovedBusinessOwner]
    serializer_class = ProductSerializer
    pagination_class = None

    def get_queryset(self):
        biz = _get_owned_business(self.request.user)
        return Product.objects.filter(business=biz)

    @transaction.atomic
    def perform_create(self, serializer):
        biz = _get_owned_business(self.request.user)
        product = serializer.save(business=biz)
        _bump_mkt_version()
        record_audit_log(
            actor=self.request.user,
            action="Added product",
            target=f"{biz.name} — {product.name}",
            request=self.request,
        )


class BusinessPortalProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsApprovedBusinessOwner]
    serializer_class = ProductSerializer

    def get_queryset(self):
        return Product.objects.filter(business__owner=self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        product = serializer.save()
        _bump_mkt_version()
        record_audit_log(
            actor=self.request.user,
            action="Updated product",
            target=f"{product.business.name} — {product.name}",
            request=self.request,
        )

    @transaction.atomic
    def perform_destroy(self, instance):
        _bump_mkt_version()
        record_audit_log(
            actor=self.request.user,
            action="Removed product",
            target=f"{instance.business.name} — {instance.name}",
            request=self.request,
        )
        instance.delete()


class BusinessMediaUploadUrlView(APIView):
    """Generates a 120s presigned POST URL to Neon Object Storage (funaab-public)."""

    permission_classes = [IsApprovedBusinessOwner]

    def post(self, request):
        serializer = BusinessMediaUploadUrlSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        biz = _get_owned_business(request.user)
        presigned = generate_presigned_upload(
            bucket=settings.NEON_PUBLIC_BUCKET,
            prefix=f"uploads/businesses/{biz.id}",
            filename=data["filename"],
            content_type=data["content_type"],
            max_bytes=MAX_IMAGE_BYTES,
        )
        presigned["public_url"] = get_public_object_url(presigned["key"])
        return Response(presigned, status=status.HTTP_200_OK)


class AdminBusinessListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = BusinessSerializer
    filterset_fields = ["status", "category"]
    search_fields = ["name", "location"]
    queryset = Business.objects.all()


class AdminBusinessDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsPlatformAdmin]
    queryset = Business.objects.all()
    serializer_class = BusinessSerializer

    @transaction.atomic
    def patch(self, request, *args, **kwargs):
        biz = self.get_object()
        serializer = AdminBusinessStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        next_status = serializer.validated_data["status"]

        biz.status = next_status
        biz.verified = next_status == Business.Status.APPROVED
        biz.save(update_fields=["status", "verified"])
        _bump_mkt_version()

        if biz.owner and biz.owner.role == UserProfile.Role.BUSINESS:
            biz.owner.status = (
                UserProfile.Status.APPROVED
                if next_status == Business.Status.APPROVED
                else UserProfile.Status.SUSPENDED
                if next_status == Business.Status.SUSPENDED
                else UserProfile.Status.PENDING
            )
            biz.owner.save(update_fields=["status", "updated_at"])

        record_audit_log(
            actor=request.user,
            action=f"Set business status ({next_status}) for",
            target=f"Business: {biz.name}",
            request=request,
        )
        return Response(BusinessSerializer(biz).data)

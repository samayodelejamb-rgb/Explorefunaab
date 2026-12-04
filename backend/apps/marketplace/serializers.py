from rest_framework import serializers
from apps.marketplace.models import Business, Product, StudentListing
from core.storage import ALLOWED_IMAGE_MIME_TYPES, get_public_object_url


def resolve_marketplace_image_url(image_key: str) -> str:
    if not image_key:
        return ""
    if image_key.startswith("uploads/") or image_key.startswith("http"):
        return get_public_object_url(image_key)
    return ""


class ProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "category",
            "description",
            "price_kobo",
            "stock_quantity",
            "is_available",
            "image_key",
            "image_url",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_image_url(self, obj):
        return resolve_marketplace_image_url(obj.image_key)

    def validate_price_kobo(self, value):
        if value < 0:
            raise serializers.ValidationError("Price must be zero or positive.")
        return value


class PublicProductCatalogSerializer(ProductSerializer):
    business_id = serializers.UUIDField(source="business.id", read_only=True)
    business_name = serializers.CharField(source="business.name", read_only=True)
    business_category = serializers.CharField(source="business.category", read_only=True)
    business_location = serializers.CharField(source="business.location", read_only=True)
    business_phone = serializers.CharField(source="business.phone", read_only=True)
    business_hours = serializers.CharField(source="business.hours", read_only=True)
    business_is_open = serializers.BooleanField(source="business.is_open", read_only=True)
    business_verified = serializers.BooleanField(source="business.verified", read_only=True)
    business_image_key = serializers.CharField(source="business.image_key", read_only=True)
    business_image_url = serializers.SerializerMethodField()

    class Meta(ProductSerializer.Meta):
        fields = ProductSerializer.Meta.fields + [
            "business_id",
            "business_name",
            "business_category",
            "business_location",
            "business_phone",
            "business_hours",
            "business_is_open",
            "business_verified",
            "business_image_key",
            "business_image_url",
        ]

    def get_business_image_url(self, obj):
        return resolve_marketplace_image_url(obj.business.image_key)


class BusinessSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    products_count = serializers.SerializerMethodField()
    min_price_kobo = serializers.SerializerMethodField()
    preview_products = serializers.SerializerMethodField()

    class Meta:
        model = Business
        fields = [
            "id",
            "name",
            "category",
            "description",
            "phone",
            "location",
            "website",
            "hours",
            "is_open",
            "verified",
            "status",
            "image_key",
            "image_url",
            "products_count",
            "min_price_kobo",
            "preview_products",
            "submitted_at",
        ]
        read_only_fields = ["id", "verified", "status", "submitted_at"]

    def _get_available_products(self, obj):
        cache_attr = "_cached_available_products"
        cached = getattr(obj, cache_attr, None)
        if cached is not None:
            return cached
        prefetched = getattr(obj, "_prefetched_objects_cache", {})
        if "products" in prefetched:
            items = [p for p in obj.products.all() if p.is_available]
        else:
            items = list(obj.products.filter(is_available=True).order_by("-created_at", "price_kobo", "name"))
        setattr(obj, cache_attr, items)
        return items

    def get_image_url(self, obj):
        return resolve_marketplace_image_url(obj.image_key)

    def get_products_count(self, obj):
        if hasattr(obj, "available_products_count"):
            return obj.available_products_count
        return len(self._get_available_products(obj))

    def get_min_price_kobo(self, obj):
        annotated = getattr(obj, "min_available_price_kobo", None)
        if annotated is not None:
            return annotated
        items = self._get_available_products(obj)
        return min((p.price_kobo for p in items), default=None)

    def get_preview_products(self, obj):
        items = self._get_available_products(obj)[:4]
        return ProductSerializer(items, many=True).data


class BusinessApplySerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    category = serializers.CharField(max_length=50)
    phone = serializers.CharField(max_length=30)
    location = serializers.CharField(max_length=200)


class AdminBusinessStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Business.Status.choices)


class BusinessMediaUploadUrlSerializer(serializers.Serializer):
    filename = serializers.CharField(max_length=200)
    content_type = serializers.ChoiceField(choices=sorted(ALLOWED_IMAGE_MIME_TYPES))


class StudentListingSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentListing
        fields = [
            "id",
            "seller_name",
            "title",
            "category",
            "price_kobo",
            "phone",
            "location",
            "condition",
            "image_key",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "seller_name", "status", "created_at"]

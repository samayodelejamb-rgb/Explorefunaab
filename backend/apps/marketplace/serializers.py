from rest_framework import serializers
from apps.marketplace.models import Business, Product, StudentListing
from core.storage import ALLOWED_IMAGE_MIME_TYPES, get_public_object_url


def resolve_marketplace_image_url(image_key: str) -> str:
    if not image_key:
        return ""
    if image_key.startswith("uploads/") or image_key.startswith("http"):
        return get_public_object_url(image_key)
    return ""


class BusinessSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    products_count = serializers.SerializerMethodField()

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
            "submitted_at",
        ]
        read_only_fields = ["id", "verified", "status", "submitted_at"]

    def get_image_url(self, obj):
        return resolve_marketplace_image_url(obj.image_key)

    def get_products_count(self, obj):
        if hasattr(obj, "available_products_count"):
            return obj.available_products_count
        return obj.products.filter(is_available=True).count()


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

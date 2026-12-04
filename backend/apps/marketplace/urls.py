from django.urls import path
from apps.marketplace.views import (
    AdminBusinessDetailView,
    AdminBusinessListView,
    BusinessApplyView,
    BusinessMediaUploadUrlView,
    BusinessPortalProductDetailView,
    BusinessPortalProductListCreateView,
    BusinessPortalProfileView,
    PublicBusinessDetailView,
    PublicBusinessListView,
    PublicProductListView,
    StudentListingListCreateView,
)

urlpatterns = [
    path("marketplace/businesses/", PublicBusinessListView.as_view(), name="marketplace-businesses"),
    path("marketplace/businesses/apply/", BusinessApplyView.as_view(), name="marketplace-business-apply"),
    path("marketplace/businesses/<uuid:pk>/", PublicBusinessDetailView.as_view(), name="marketplace-business-detail"),
    path("marketplace/products/", PublicProductListView.as_view(), name="marketplace-products"),
    path("marketplace/listings/", StudentListingListCreateView.as_view(), name="marketplace-listings"),
    path("business/profile/", BusinessPortalProfileView.as_view(), name="business-profile"),
    path("business/products/", BusinessPortalProductListCreateView.as_view(), name="business-products"),
    path("business/products/<uuid:pk>/", BusinessPortalProductDetailView.as_view(), name="business-product-detail"),
    path("business/upload-url/", BusinessMediaUploadUrlView.as_view(), name="business-upload-url"),
    path("admin/businesses/", AdminBusinessListView.as_view(), name="admin-businesses"),
    path("admin/businesses/<uuid:pk>/", AdminBusinessDetailView.as_view(), name="admin-business-detail"),
]

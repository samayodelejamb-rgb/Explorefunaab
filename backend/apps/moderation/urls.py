from django.urls import path
from apps.moderation.views import (
    AdminAuditLogListView,
    AdminModerationListView,
    AdminModerationResolveView,
    AdminReportListView,
    AdminReportResolveView,
    ReportCreateView,
)

urlpatterns = [
    path("reports/", ReportCreateView.as_view(), name="reports-create"),
    path("admin/reports/", AdminReportListView.as_view(), name="admin-reports-list"),
    path("admin/reports/<uuid:pk>/resolve/", AdminReportResolveView.as_view(), name="admin-reports-resolve"),
    path("admin/moderation/", AdminModerationListView.as_view(), name="admin-moderation-list"),
    path("admin/moderation/<uuid:pk>/resolve/", AdminModerationResolveView.as_view(), name="admin-moderation-resolve"),
    path("admin/audit-logs/", AdminAuditLogListView.as_view(), name="admin-audit-logs"),
]

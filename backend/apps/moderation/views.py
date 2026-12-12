from django.db import transaction
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from apps.accounts.permissions import IsPlatformAdmin
from apps.moderation.models import ModerationItem, Report
from core.audit import record_audit_log
from core.models import AuditLog


class ReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ["id", "target", "reason", "reported_by", "status", "created_at", "resolved_at"]
        read_only_fields = ["id", "reported_by", "status", "created_at", "resolved_at"]


class ModerationItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModerationItem
        fields = ["id", "item_type", "title", "reason", "reported_by", "created_at"]


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = ["id", "actor_name", "action", "target", "created_at"]


class ReportCreateView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "sensitive"
    serializer_class = ReportSerializer

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user, reported_by=self.request.user.full_name)


class AdminReportListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = ReportSerializer
    filterset_fields = ["status"]
    queryset = Report.objects.all()


class AdminReportResolveView(APIView):
    permission_classes = [IsPlatformAdmin]

    @transaction.atomic
    def patch(self, request, pk):
        report = generics.get_object_or_404(Report, pk=pk)
        report.status = Report.Status.RESOLVED
        report.resolved_by = request.user
        report.resolved_at = timezone.now()
        report.save(update_fields=["status", "resolved_by", "resolved_at"])
        record_audit_log(
            actor=request.user,
            action="Resolved report on",
            target=report.target,
            request=request,
        )
        return Response(ReportSerializer(report).data)


class AdminModerationListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = ModerationItemSerializer
    queryset = ModerationItem.objects.all()


class AdminModerationResolveView(APIView):
    permission_classes = [IsPlatformAdmin]

    @transaction.atomic
    def post(self, request, pk):
        item = generics.get_object_or_404(ModerationItem, pk=pk)
        action_label = request.data.get("action", "Resolved")
        record_audit_log(
            actor=request.user,
            action=action_label,
            target=f"{item.item_type}: {item.title}",
            request=request,
        )
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminAuditLogListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = AuditLogSerializer
    queryset = AuditLog.objects.all()

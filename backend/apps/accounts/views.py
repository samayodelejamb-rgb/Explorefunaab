from django.db import transaction
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from apps.accounts.models import UserProfile
from apps.accounts.permissions import IsPlatformAdmin
from apps.marketplace.models import StudentListing
from apps.accounts.serializers import (
    AdminCollegePresidentDecisionSerializer,
    AdminUserStatusSerializer,
    CollegePresidentApplySerializer,
    UserProfileSerializer,
)
from core.audit import record_audit_log


class MeView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the currently signed-in user's app profile."""

    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        return self.request.user

    @transaction.atomic
    def perform_update(self, serializer):
        profile = self.get_object()
        prev_name = profile.full_name
        extra = {}
        # Approved College Presidents keep their approved college/position locked.
        if profile.role == UserProfile.Role.COLLEGE_PRESIDENT and profile.status == UserProfile.Status.APPROVED:
            extra["college_id"] = profile.college_id
            extra["position"] = profile.position

        updated = serializer.save(**extra)
        if updated.full_name != prev_name:
            StudentListing.objects.filter(seller=updated).update(seller_name=updated.full_name)


class CollegePresidentApplyView(APIView):
    """Submits a student leader's College President application for one-time Admin approval."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "sensitive"

    def post(self, request):
        serializer = CollegePresidentApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile = request.user
        if profile.role in {UserProfile.Role.ADMIN, UserProfile.Role.BUSINESS}:
            return Response(
                {"error": "Business and Admin accounts cannot apply as College Presidents."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if profile.role == UserProfile.Role.COLLEGE_PRESIDENT and profile.status == UserProfile.Status.APPROVED:
            return Response(
                {"error": "Your College President account is already approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile.full_name = data.get("full_name", profile.full_name).strip() or profile.full_name
        profile.role = UserProfile.Role.COLLEGE_PRESIDENT
        profile.status = UserProfile.Status.PENDING
        profile.college_id = data["college_id"]
        profile.position = data["position"].strip()
        profile.review_note = ""
        profile.save()

        return Response(UserProfileSerializer(profile).data, status=status.HTTP_200_OK)


class AdminCollegePresidentListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = UserProfileSerializer
    filterset_fields = ["status", "college_id"]

    def get_queryset(self):
        return UserProfile.objects.filter(role=UserProfile.Role.COLLEGE_PRESIDENT)


class AdminCollegePresidentDecisionView(APIView):
    permission_classes = [IsPlatformAdmin]

    @transaction.atomic
    def patch(self, request, pk):
        profile = generics.get_object_or_404(
            UserProfile,
            pk=pk,
            role=UserProfile.Role.COLLEGE_PRESIDENT,
        )
        serializer = AdminCollegePresidentDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        next_status = serializer.validated_data["status"]
        note = serializer.validated_data.get("review_note", "").strip()

        profile.status = next_status
        profile.review_note = note
        profile.reviewed_at = timezone.now()
        profile.save(update_fields=["status", "review_note", "reviewed_at", "updated_at"])

        label = (
            "Approved College President application:"
            if next_status == UserProfile.Status.APPROVED
            else "Declined/Revoked College President access:"
        )
        record_audit_log(
            actor=request.user,
            action=label,
            target=f"{profile.full_name} ({profile.college_id})",
            request=request,
        )
        return Response(UserProfileSerializer(profile).data)


class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    serializer_class = UserProfileSerializer
    filterset_fields = ["role", "status"]
    search_fields = ["full_name", "email"]

    def get_queryset(self):
        return UserProfile.objects.all()


class AdminUserStatusView(APIView):
    permission_classes = [IsPlatformAdmin]

    @transaction.atomic
    def patch(self, request, pk):
        profile = generics.get_object_or_404(UserProfile, pk=pk)
        serializer = AdminUserStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        next_status = serializer.validated_data["status"]
        profile.status = next_status
        profile.save(update_fields=["status", "updated_at"])

        action = "Suspended" if next_status == UserProfile.Status.SUSPENDED else "Activated"
        record_audit_log(
            actor=request.user,
            action=action,
            target=f"User: {profile.full_name}",
            request=request,
        )
        return Response(UserProfileSerializer(profile).data)

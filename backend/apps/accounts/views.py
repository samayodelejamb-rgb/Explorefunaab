from django.db import transaction
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from apps.accounts.models import PushSubscription, UserProfile
from apps.accounts.permissions import IsApprovedCollegePresidentOrAdmin, IsPlatformAdmin
from apps.accounts.push import _dispatch_async, get_vapid_keys, send_user_push
from apps.marketplace.models import StudentListing
from apps.accounts.serializers import (
    AdminCollegePresidentDecisionSerializer,
    AdminUserStatusSerializer,
    CollegePresidentApplySerializer,
    CollegePresidentCourseRepDecisionSerializer,
    CourseRepApplySerializer,
    PushSubscribeSerializer,
    PushUnsubscribeSerializer,
    UserProfileSerializer,
)
from core.audit import record_audit_log
from core.cache import PublicCacheMixin, hot_delete, hot_get, hot_set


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
        # Approved College Presidents and Course Reps keep their approved academic scope locked.
        if profile.role == UserProfile.Role.COLLEGE_PRESIDENT and profile.status == UserProfile.Status.APPROVED:
            extra["college_id"] = profile.college_id
            extra["position"] = profile.position
        elif profile.role == UserProfile.Role.COURSE_REP and profile.status == UserProfile.Status.APPROVED:
            extra["college_id"] = profile.college_id
            extra["department"] = profile.department
            extra["level"] = profile.level
            extra["position"] = profile.position

        updated = serializer.save(**extra)
        if updated.full_name != prev_name:
            StudentListing.objects.filter(seller=updated).update(seller_name=updated.full_name)
        PushSubscription.objects.filter(user=updated).update(
            college_id=(updated.college_id or "").strip().upper(),
            department=(updated.department or "").strip(),
            level=(updated.level or "").strip().upper(),
        )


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
        if profile.role in {UserProfile.Role.ADMIN, UserProfile.Role.BUSINESS, UserProfile.Role.COURSE_REP}:
            return Response(
                {"error": "Business, Course Rep, and Admin accounts cannot apply as College Presidents."},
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


class CourseRepApplyView(APIView):
    """Submits a student's application to be the 1 Main Course Rep for their (College, Dept, Level)."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "sensitive"

    def post(self, request):
        serializer = CourseRepApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile = request.user
        if profile.role in {UserProfile.Role.ADMIN, UserProfile.Role.BUSINESS, UserProfile.Role.COLLEGE_PRESIDENT}:
            return Response(
                {"error": "Admin, Business, and College President accounts cannot apply as Course Reps."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if profile.role == UserProfile.Role.COURSE_REP and profile.status == UserProfile.Status.APPROVED:
            return Response(
                {"error": "Your Course Rep account is already approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile.full_name = data.get("full_name", profile.full_name).strip() or profile.full_name
        profile.role = UserProfile.Role.COURSE_REP
        profile.status = UserProfile.Status.PENDING
        profile.college_id = data["college_id"]
        profile.department = data["department"]
        profile.level = data["level"]
        profile.position = f"{profile.level} {profile.department} Course Rep"
        profile.review_note = ""
        profile.save()

        return Response(UserProfileSerializer(profile).data, status=status.HTTP_200_OK)


class CollegePresidentCourseRepListView(generics.ListAPIView):
    """Lists Course Rep applications/holders for the College President's own college."""

    permission_classes = [IsApprovedCollegePresidentOrAdmin]
    serializer_class = UserProfileSerializer
    filterset_fields = ["status", "department", "level"]

    def get_queryset(self):
        qs = UserProfile.objects.filter(role=UserProfile.Role.COURSE_REP)
        if self.request.user.role == UserProfile.Role.COLLEGE_PRESIDENT:
            qs = qs.filter(college_id=self.request.user.college_id)
        return qs


class CollegePresidentCourseRepDecisionView(APIView):
    """
    Allows an approved College President (or Admin) to approve, replace, reject,
    or revoke a Course Rep in their college. Enforces strictly 1 Main Rep per (college, dept, level).
    """

    permission_classes = [IsApprovedCollegePresidentOrAdmin]

    @transaction.atomic
    def patch(self, request, pk):
        profile = generics.get_object_or_404(
            UserProfile,
            pk=pk,
            role=UserProfile.Role.COURSE_REP,
        )
        if request.user.role == UserProfile.Role.COLLEGE_PRESIDENT and profile.college_id != request.user.college_id:
            return Response(
                {"error": "You can only manage Course Reps in your own college."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = CollegePresidentCourseRepDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        action = serializer.validated_data["action"]
        note = serializer.validated_data.get("review_note", "").strip()

        if action == "approve":
            # Enforce strictly 1 Main Rep per (college, department, level): demote any prior holder.
            prior_reps = UserProfile.objects.filter(
                role=UserProfile.Role.COURSE_REP,
                status=UserProfile.Status.APPROVED,
                college_id=profile.college_id,
                department__iexact=profile.department,
                level__iexact=profile.level,
            ).exclude(pk=profile.pk)
            for old_rep in prior_reps:
                old_rep.role = UserProfile.Role.STUDENT
                old_rep.status = UserProfile.Status.ACTIVE
                old_rep.position = ""
                old_rep.review_note = f"Replaced as {profile.level} {profile.department} Course Rep."
                old_rep.reviewed_at = timezone.now()
                old_rep.save(update_fields=["role", "status", "position", "review_note", "reviewed_at", "updated_at"])

            profile.status = UserProfile.Status.APPROVED
            profile.review_note = note
            profile.reviewed_at = timezone.now()
            profile.save(update_fields=["status", "review_note", "reviewed_at", "updated_at"])
            log_action = "Approved Course Rep:"
            transaction.on_commit(
                lambda uid=profile.id, lvl=profile.level, dept=profile.department: send_user_push(
                    uid,
                    title="Course Rep Approved",
                    body=f"You're now the verified {lvl} {dept} Course Rep. Open your workspace to post updates.",
                    url="/course-rep",
                    tag="course-rep-approved",
                )
            )
        elif action == "revoke":
            profile.role = UserProfile.Role.STUDENT
            profile.status = UserProfile.Status.ACTIVE
            profile.position = ""
            profile.review_note = note or "Course Rep access revoked by College President."
            profile.reviewed_at = timezone.now()
            profile.save(update_fields=["role", "status", "position", "review_note", "reviewed_at", "updated_at"])
            log_action = "Revoked Course Rep:"
        else:
            profile.status = UserProfile.Status.REJECTED
            profile.review_note = note
            profile.reviewed_at = timezone.now()
            profile.save(update_fields=["status", "review_note", "reviewed_at", "updated_at"])
            log_action = "Declined Course Rep:"

        dept_slug = (profile.department or "").strip().lower().replace(" ", "_")
        hot_delete(
            f"accounts:cohort_rep:{(profile.college_id or '').strip().upper()}:{dept_slug}:{(profile.level or '').strip().upper()}"
        )
        record_audit_log(
            actor=request.user,
            action=log_action,
            target=f"{profile.full_name} ({profile.college_id} · {profile.department} · {profile.level})",
            request=request,
        )
        return Response(UserProfileSerializer(profile).data)


class CohortRepStatusView(PublicCacheMixin, APIView):
    """Returns whether a (college_id, department, level) cohort has a verified Main Course Rep."""

    permission_classes = [AllowAny]
    cache_max_age = 30
    cache_s_maxage = 60
    cache_swr = 300

    def get(self, request):
        college_id = (request.query_params.get("college_id") or "").strip().upper()
        department = (request.query_params.get("department") or "").strip()
        level = (request.query_params.get("level") or "").strip().upper()
        if level.isdigit():
            level = f"{level}L"

        if not (college_id and department and level):
            return Response({"has_rep": False, "rep_name": "", "rep_id": None})

        dept_slug = department.lower().replace(" ", "_")
        cache_key = f"accounts:cohort_rep:{college_id}:{dept_slug}:{level}"
        cached = hot_get(cache_key, hot_ttl=30)
        if cached is not None:
            return Response(cached)

        rep = (
            UserProfile.objects.filter(
                role=UserProfile.Role.COURSE_REP,
                status=UserProfile.Status.APPROVED,
                college_id=college_id,
                department__iexact=department,
                level__iexact=level,
            )
            .only("id", "full_name")
            .first()
        )
        payload = {
            "has_rep": bool(rep),
            "rep_name": rep.full_name if rep else "",
            "rep_id": str(rep.id) if rep else None,
        }
        hot_set(cache_key, payload, hot_ttl=30, db_ttl=300)
        return Response(payload)


class VapidPublicKeyView(PublicCacheMixin, APIView):
    """Returns the VAPID public key needed by mobile browsers to subscribe to Web Push."""

    permission_classes = [AllowAny]
    cache_max_age = 300
    cache_s_maxage = 3600
    cache_swr = 86400

    def get(self, request):
        cached = hot_get("notifications:vapid_public_key", hot_ttl=3600)
        if cached:
            return Response({"public_key": cached})
        public_key, _ = get_vapid_keys()
        hot_set("notifications:vapid_public_key", public_key, hot_ttl=3600, db_ttl=86400)
        return Response({"public_key": public_key})


class PushSubscribeView(APIView):
    """Registers or refreshes a student's mobile/desktop Web Push subscription."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PushSubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user
        lvl = (user.level or "").strip().upper()
        if lvl.isdigit():
            lvl = f"{lvl}L"

        existing = PushSubscription.objects.filter(endpoint=data["endpoint"]).only("id", "is_active").first()
        was_inactive = existing is None or not existing.is_active

        sub, _ = PushSubscription.objects.update_or_create(
            endpoint=data["endpoint"],
            defaults={
                "user": user,
                "p256dh": data["p256dh"],
                "auth": data["auth"],
                "college_id": (user.college_id or "").strip().upper(),
                "department": (user.department or "").strip(),
                "level": lvl,
                "user_agent": (request.META.get("HTTP_USER_AGENT") or "")[:255],
                "is_active": True,
            },
        )
        if was_inactive and "test" not in __import__("sys").argv:
            cohort = " ".join(p for p in [lvl, (user.department or "").strip()] if p) or "your classes"
            _dispatch_async(
                [{"id": sub.id, "endpoint": sub.endpoint, "p256dh": sub.p256dh, "auth": sub.auth}],
                {
                    "title": "Explore FUNAAB Alerts On",
                    "body": f"You'll receive class updates and past questions for {cohort} right here.",
                    "url": "/academics",
                    "tag": "funaab-welcome",
                },
            )
        return Response({"ok": True, "id": str(sub.id)}, status=status.HTTP_200_OK)


class PushUnsubscribeView(APIView):
    """Deactivates a device's Web Push subscription."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PushUnsubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        PushSubscription.objects.filter(
            user=request.user,
            endpoint=serializer.validated_data["endpoint"],
        ).update(is_active=False)
        return Response({"ok": True}, status=status.HTTP_200_OK)


class PushTestView(APIView):
    """Sends a real Web Push test notification to the signed-in user's subscribed devices."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "sensitive"

    def post(self, request):
        user = request.user
        cohort = " ".join(p for p in [user.level, user.department] if p) or "your campus account"
        result = send_user_push(
            user.id,
            title="Explore FUNAAB Alerts Active",
            body=f"Real-time class updates & past question alerts are active for {cohort}.",
            url="/academics",
            tag="funaab-test",
        )
        if result["sent"] == 0 and result["failed"] == 0 and result.get("removed", 0) == 0:
            return Response(
                {"error": "No active push subscription found for this device yet."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if result["sent"] == 0:
            return Response(
                {"error": result.get("last_error") or "Push subscription expired. Tap Mute and Enable again."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response({"ok": True, **result}, status=status.HTTP_200_OK)

from rest_framework.permissions import BasePermission
from apps.accounts.models import UserProfile


def is_profile_user(user) -> bool:
    return isinstance(user, UserProfile) and getattr(user, "is_authenticated", False)


class IsPlatformAdmin(BasePermission):
    """Restricts access to active Platform Admins."""

    def has_permission(self, request, view):
        user = request.user
        return (
            is_profile_user(user)
            and user.role == UserProfile.Role.ADMIN
            and user.status == UserProfile.Status.ACTIVE
        )


class IsApprovedCollegePresidentOrAdmin(BasePermission):
    """
    Allows Platform Admins (any college) or approved College Presidents
    (strictly scoped to their own assigned college).
    """

    def has_permission(self, request, view):
        user = request.user
        if not is_profile_user(user):
            return False
        if user.role == UserProfile.Role.ADMIN and user.status == UserProfile.Status.ACTIVE:
            return True
        return (
            user.role == UserProfile.Role.COLLEGE_PRESIDENT
            and user.status == UserProfile.Status.APPROVED
        )

    def has_object_permission(self, request, view, obj):
        if request.user.role == UserProfile.Role.ADMIN:
            return True
        obj_college = getattr(obj, "college_id", None)
        return bool(obj_college and obj_college == request.user.college_id)


class IsApprovedBusinessOwner(BasePermission):
    """Allows approved business owners (or Admins)."""

    def has_permission(self, request, view):
        user = request.user
        if not is_profile_user(user):
            return False
        if user.role == UserProfile.Role.ADMIN:
            return True
        return user.role == UserProfile.Role.BUSINESS and user.status in {
            UserProfile.Status.ACTIVE,
            UserProfile.Status.APPROVED,
        }


def _norm_level(val: str) -> str:
    s = (val or "").strip().upper()
    if s.isdigit():
        return f"{s}L"
    return s


class IsApprovedCourseRep(BasePermission):
    """
    Allows approved Course Reps strictly scoped to their own
    (college_id, department, level) cohort.
    """

    def has_permission(self, request, view):
        user = request.user
        return (
            is_profile_user(user)
            and user.role == UserProfile.Role.COURSE_REP
            and user.status == UserProfile.Status.APPROVED
            and bool((user.college_id or "").strip())
            and bool((user.department or "").strip())
            and bool((user.level or "").strip())
        )

    def has_object_permission(self, request, view, obj):
        user = request.user
        obj_college = (getattr(obj, "college_id", "") or "").strip().upper()
        obj_dept = (getattr(obj, "department", "") or "").strip().lower()
        obj_level = _norm_level(getattr(obj, "level", ""))
        return (
            obj_college == (user.college_id or "").strip().upper()
            and obj_dept == (user.department or "").strip().lower()
            and obj_level == _norm_level(user.level)
        )


class IsApprovedCourseRepOrCollegeModerator(BasePermission):
    """
    Allows an approved Course Rep (for their own cohort) or an approved
    College President (for their college) / Platform Admin (anywhere).
    """

    def has_permission(self, request, view):
        return (
            IsApprovedCourseRep().has_permission(request, view)
            or IsApprovedCollegePresidentOrAdmin().has_permission(request, view)
        )

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not is_profile_user(user):
            return False
        if user.role == UserProfile.Role.ADMIN and user.status == UserProfile.Status.ACTIVE:
            return True
        if user.role == UserProfile.Role.COLLEGE_PRESIDENT and user.status == UserProfile.Status.APPROVED:
            return IsApprovedCollegePresidentOrAdmin().has_object_permission(request, view, obj)
        if user.role == UserProfile.Role.COURSE_REP and user.status == UserProfile.Status.APPROVED:
            return IsApprovedCourseRep().has_object_permission(request, view, obj)
        return False

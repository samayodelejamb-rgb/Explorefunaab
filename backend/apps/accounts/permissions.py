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

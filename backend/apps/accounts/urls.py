from django.urls import path
from apps.accounts.views import (
    AdminCollegePresidentDecisionView,
    AdminCollegePresidentListView,
    AdminUserListView,
    AdminUserStatusView,
    CollegePresidentApplyView,
    MeView,
)

urlpatterns = [
    path("me/", MeView.as_view(), name="me"),
    path("college-presidents/apply/", CollegePresidentApplyView.as_view(), name="cp-apply"),
    path("admin/college-presidents/", AdminCollegePresidentListView.as_view(), name="admin-cp-list"),
    path("admin/college-presidents/<uuid:pk>/", AdminCollegePresidentDecisionView.as_view(), name="admin-cp-decision"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("admin/users/<uuid:pk>/", AdminUserStatusView.as_view(), name="admin-users-status"),
]

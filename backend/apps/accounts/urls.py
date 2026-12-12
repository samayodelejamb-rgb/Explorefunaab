from django.urls import path
from apps.accounts.views import (
    AdminCollegePresidentDecisionView,
    AdminCollegePresidentListView,
    AdminUserListView,
    AdminUserStatusView,
    CohortRepStatusView,
    CollegePresidentApplyView,
    CollegePresidentCourseRepDecisionView,
    CollegePresidentCourseRepListView,
    CourseRepApplyView,
    MeView,
    PushSubscribeView,
    PushTestView,
    PushUnsubscribeView,
    VapidPublicKeyView,
)

urlpatterns = [
    path("me/", MeView.as_view(), name="me"),
    path("notifications/vapid-key/", VapidPublicKeyView.as_view(), name="notifications-vapid-key"),
    path("notifications/subscribe/", PushSubscribeView.as_view(), name="notifications-subscribe"),
    path("notifications/unsubscribe/", PushUnsubscribeView.as_view(), name="notifications-unsubscribe"),
    path("notifications/test/", PushTestView.as_view(), name="notifications-test"),
    path("college-presidents/apply/", CollegePresidentApplyView.as_view(), name="cp-apply"),
    path("course-reps/apply/", CourseRepApplyView.as_view(), name="course-rep-apply"),
    path("academics/cohort-rep/", CohortRepStatusView.as_view(), name="cohort-rep-status"),
    path("college-president/course-reps/", CollegePresidentCourseRepListView.as_view(), name="cp-course-reps"),
    path(
        "college-president/course-reps/<uuid:pk>/",
        CollegePresidentCourseRepDecisionView.as_view(),
        name="cp-course-rep-decision",
    ),
    path("admin/college-presidents/", AdminCollegePresidentListView.as_view(), name="admin-cp-list"),
    path("admin/college-presidents/<uuid:pk>/", AdminCollegePresidentDecisionView.as_view(), name="admin-cp-decision"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users-list"),
    path("admin/users/<uuid:pk>/", AdminUserStatusView.as_view(), name="admin-users-status"),
]

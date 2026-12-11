from django.urls import path
from apps.academics.views import (
    ActiveTimetableView,
    AssistantContextView,
    AssistantQuotaView,
    AssistantThreadDetailView,
    AssistantThreadListCreateView,
    CollegeListView,
    CourseMaterialDetailView,
    CourseMaterialDownloadView,
    CourseMaterialExtractView,
    CourseMaterialListCreateView,
    MasterTimetableView,
    MaterialUploadUrlView,
    TimetableDetailView,
    TimetablePublishListView,
)

urlpatterns = [
    path("academics/colleges/", CollegeListView.as_view(), name="academics-colleges"),
    path("academics/timtec/", MasterTimetableView.as_view(), name="academics-timtec-master"),
    path("academics/assistant-context/", AssistantContextView.as_view(), name="academics-assistant-context"),
    path("academics/assistant-quota/", AssistantQuotaView.as_view(), name="academics-assistant-quota"),
    path("academics/assistant-threads/", AssistantThreadListCreateView.as_view(), name="academics-assistant-threads"),
    path(
        "academics/assistant-threads/<uuid:pk>/",
        AssistantThreadDetailView.as_view(),
        name="academics-assistant-thread-detail",
    ),
    path("academics/timetable/", ActiveTimetableView.as_view(), name="academics-active-timetable"),
    path("academics/timetables/", TimetablePublishListView.as_view(), name="academics-timetables"),
    path("academics/timetables/<uuid:pk>/", TimetableDetailView.as_view(), name="academics-timetable-detail"),
    path("academics/materials/upload-url/", MaterialUploadUrlView.as_view(), name="academics-material-upload-url"),
    path("academics/materials/", CourseMaterialListCreateView.as_view(), name="academics-materials"),
    path("academics/materials/<uuid:pk>/", CourseMaterialDetailView.as_view(), name="academics-material-detail"),
    path("academics/materials/<uuid:pk>/download/", CourseMaterialDownloadView.as_view(), name="academics-material-download"),
    path("academics/materials/<uuid:pk>/extract/", CourseMaterialExtractView.as_view(), name="academics-material-extract"),
]

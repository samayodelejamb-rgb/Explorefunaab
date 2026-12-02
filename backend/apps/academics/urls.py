from django.urls import path
from apps.academics.views import (
    ActiveTimetableView,
    CollegeListView,
    CourseMaterialDetailView,
    CourseMaterialDownloadView,
    CourseMaterialListCreateView,
    MaterialUploadUrlView,
    TimetableDetailView,
    TimetablePublishListView,
)

urlpatterns = [
    path("academics/colleges/", CollegeListView.as_view(), name="academics-colleges"),
    path("academics/timetable/", ActiveTimetableView.as_view(), name="academics-active-timetable"),
    path("academics/timetables/", TimetablePublishListView.as_view(), name="academics-timetables"),
    path("academics/timetables/<uuid:pk>/", TimetableDetailView.as_view(), name="academics-timetable-detail"),
    path("academics/materials/upload-url/", MaterialUploadUrlView.as_view(), name="academics-material-upload-url"),
    path("academics/materials/", CourseMaterialListCreateView.as_view(), name="academics-materials"),
    path("academics/materials/<uuid:pk>/", CourseMaterialDetailView.as_view(), name="academics-material-detail"),
    path("academics/materials/<uuid:pk>/download/", CourseMaterialDownloadView.as_view(), name="academics-material-download"),
]

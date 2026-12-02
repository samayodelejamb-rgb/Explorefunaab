from django.urls import path
from apps.events.views import AnnouncementListView, EventListView

urlpatterns = [
    path("events/", EventListView.as_view(), name="events-list"),
    path("announcements/", AnnouncementListView.as_view(), name="announcements-list"),
]

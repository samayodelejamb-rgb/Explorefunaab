from django.contrib import admin
from apps.events.models import Announcement, CampusEvent

admin.site.register(CampusEvent)
admin.site.register(Announcement)

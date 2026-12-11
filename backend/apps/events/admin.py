from django.contrib import admin
from apps.events.models import Announcement, CampusEvent


@admin.register(CampusEvent)
class CampusEventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "date_label", "event_date", "venue", "contact_phone")
    list_filter = ("category",)
    search_fields = ("title", "venue", "contact_phone")


admin.site.register(Announcement)

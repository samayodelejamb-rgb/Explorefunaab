from django.contrib import admin
from apps.moderation.models import ModerationItem, Report

admin.site.register(Report)
admin.site.register(ModerationItem)

from django.contrib import admin
from apps.accounts.models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "email", "role", "status", "college_id", "created_at")
    list_filter = ("role", "status", "college_id")
    search_fields = ("full_name", "email")

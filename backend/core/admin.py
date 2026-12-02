from django.contrib import admin
from core.models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("actor_name", "action", "target", "created_at")
    search_fields = ("actor_name", "action", "target")
    readonly_fields = ("id", "actor_id", "actor_name", "action", "target", "ip_address", "metadata", "created_at")

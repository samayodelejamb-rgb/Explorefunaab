from core.models import AuditLog


def get_client_ip(request):
    if not request:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def record_audit_log(*, actor=None, actor_name="System", action, target, request=None, metadata=None):
    return AuditLog.objects.create(
        actor_id=getattr(actor, "id", None),
        actor_name=getattr(actor, "full_name", None) or actor_name,
        action=action,
        target=target,
        ip_address=get_client_ip(request),
        metadata=metadata or {},
    )

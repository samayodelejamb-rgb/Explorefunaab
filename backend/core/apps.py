from django.apps import AppConfig
from django.db.models.signals import post_delete, post_save


def _on_tracked_model_change(sender, **kwargs):
    from core.auto_backup import schedule_auto_backup

    schedule_auto_backup()


class CoreConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "core"

    def ready(self):
        from django.apps import apps as django_apps
        from core.auto_backup import TRACKED_MODEL_LABELS

        for label in TRACKED_MODEL_LABELS:
            model_cls = django_apps.get_model(label)
            uid_base = f"explorefunaab_auto_backup_{label}"
            post_save.connect(
                _on_tracked_model_change,
                sender=model_cls,
                dispatch_uid=f"{uid_base}_save",
                weak=False,
            )
            post_delete.connect(
                _on_tracked_model_change,
                sender=model_cls,
                dispatch_uid=f"{uid_base}_delete",
                weak=False,
            )

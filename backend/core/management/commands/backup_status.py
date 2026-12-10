import os

from django.conf import settings
from django.core.management.base import BaseCommand

from core.backups import BackupError, DEFAULT_BACKUP_DIR, list_s3_backups


class Command(BaseCommand):
    help = "Inspect automatic cloud backup configuration, Neon Private Storage snapshots, and local backups."

    def handle(self, *args, **options):
        has_s3 = bool(
            getattr(settings, "AWS_ENDPOINT_URL_S3", "")
            and getattr(settings, "AWS_ACCESS_KEY_ID", "")
            and getattr(settings, "AWS_SECRET_ACCESS_KEY", "")
            and getattr(settings, "NEON_PRIVATE_BUCKET", "")
        )
        web_auto_enabled = os.getenv("AUTO_BACKUP_ENABLED", "True").strip().lower() == "true" and has_s3
        has_encryption_key = bool(getattr(settings, "BACKUP_ENCRYPTION_KEY", ""))

        self.stdout.write(
            f"Web auto-backup sync enabled: {web_auto_enabled} "
            f"(env={os.getenv('AUTO_BACKUP_ENABLED', 'True')}, "
            f"debounce={getattr(settings, 'AUTO_BACKUP_DEBOUNCE_SECONDS', 12)}s, "
            f"cooldown={getattr(settings, 'AUTO_BACKUP_COOLDOWN_SECONDS', 120)}s)"
        )
        self.stdout.write(
            f"Neon Private Object Storage: configured={has_s3}, bucket={getattr(settings, 'NEON_PRIVATE_BUCKET', '')}, "
            f"fernet_encryption_enabled={has_encryption_key}"
        )

        if has_s3:
            try:
                cloud_items = list_s3_backups(prefix="backups/")
            except BackupError as exc:
                self.stdout.write(self.style.WARNING(f"Cloud listing failed: {exc}"))
            else:
                self.stdout.write(f"Cloud backups in s3://{settings.NEON_PRIVATE_BUCKET}/backups/: {len(cloud_items)}")
                for item in cloud_items[:15]:
                    modified = item["last_modified"].isoformat() if item["last_modified"] else "unknown"
                    self.stdout.write(f"  {item['key']} ({item['size']} bytes, updated {modified})")

        local_items = (
            sorted(DEFAULT_BACKUP_DIR.glob("*.backup.*"), key=lambda p: p.stat().st_mtime, reverse=True)
            if DEFAULT_BACKUP_DIR.is_dir()
            else []
        )
        self.stdout.write(f"Local backups in {DEFAULT_BACKUP_DIR}: {len(local_items)}")
        for path in local_items[:10]:
            self.stdout.write(f"  {path.name} ({path.stat().st_size} bytes)")

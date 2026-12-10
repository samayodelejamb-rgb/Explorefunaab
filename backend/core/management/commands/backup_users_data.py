from datetime import datetime, timedelta, timezone
import os
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from core.auto_backup import sync_backup_to_s3_now
from core.backups import (
    BackupError,
    DEFAULT_BACKUP_DIR,
    create_backup_bundle,
    serialize_backup_bytes,
    upload_backup_to_s3,
)


def _prune_old_backups(backup_dir: Path, retention_days: int) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    removed = 0
    for entry in backup_dir.glob("explorefunaab-*.backup.*"):
        if not entry.is_file():
            continue
        modified = datetime.fromtimestamp(entry.stat().st_mtime, tz=timezone.utc)
        if modified < cutoff:
            entry.unlink()
            removed += 1
    return removed


class Command(BaseCommand):
    help = "Export portable, checksum-verified backups of Neon Auth identities and Django user data."

    def add_arguments(self, parser):
        parser.add_argument(
            "--scope",
            choices=["users", "full"],
            default="users",
            help="'users' exports Neon Auth + user profiles/owned data; 'full' adds campus catalog tables.",
        )
        parser.add_argument(
            "--output",
            type=str,
            default="",
            help="Explicit file path for the backup artifact (defaults to backend/backups/).",
        )
        parser.add_argument(
            "--no-gzip",
            action="store_true",
            help="Write uncompressed JSON instead of gzip (.gz).",
        )
        parser.add_argument(
            "--encrypt",
            action="store_true",
            help="Encrypt the backup with Fernet using --encryption-key or BACKUP_ENCRYPTION_KEY.",
        )
        parser.add_argument(
            "--encryption-key",
            type=str,
            default="",
            help="Explicit Fernet encryption key (otherwise reads BACKUP_ENCRYPTION_KEY).",
        )
        parser.add_argument(
            "--include-sessions",
            action="store_true",
            help="Include ephemeral neon_auth.session and verification records.",
        )
        parser.add_argument(
            "--redact-credentials",
            action="store_true",
            help="Replace password hashes and OAuth tokens with [REDACTED] (non-migration export).",
        )
        parser.add_argument(
            "--upload-s3",
            action="store_true",
            help="Also upload the serialized backup artifact to Neon Private Object Storage.",
        )
        parser.add_argument(
            "--sync-cloud",
            action="store_true",
            help="Update rolling backups/latest and today's daily snapshot in Neon Private Object Storage.",
        )
        parser.add_argument(
            "--s3-key",
            type=str,
            default="",
            help="Override S3 object key when --upload-s3 is set.",
        )
        parser.add_argument(
            "--retention-days",
            type=int,
            default=0,
            help="Delete local backups in the output directory older than N days (0 keeps all).",
        )

    def handle(self, *args, **options):
        scope = options["scope"]
        compress = not options["no_gzip"]
        encrypt = options["encrypt"]
        encryption_key = (options["encryption_key"] or os.getenv("BACKUP_ENCRYPTION_KEY", "")).strip()

        if encrypt and not encryption_key:
            raise CommandError(
                "Encryption requested but no key provided. Set BACKUP_ENCRYPTION_KEY or pass "
                '--encryption-key (generate one with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())").'
            )

        try:
            bundle = create_backup_bundle(
                scope=scope,
                include_sessions=options["include_sessions"],
                redact_credentials=options["redact_credentials"],
            )
            payload_bytes = serialize_backup_bytes(
                bundle,
                compress=compress,
                encryption_key=encryption_key if encrypt else "",
            )
        except BackupError as exc:
            raise CommandError(str(exc)) from exc

        timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        ext = ".backup.json"
        if compress and not encrypt:
            ext += ".gz"
        if encrypt:
            ext += ".enc"

        output_arg = options["output"].strip()
        output_path = Path(output_arg) if output_arg else (DEFAULT_BACKUP_DIR / f"explorefunaab-{scope}-{timestamp}{ext}")
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_bytes(payload_bytes)

        meta = bundle["meta"]
        self.stdout.write(
            self.style.SUCCESS(
                f"Backup created: {output_path} ({len(payload_bytes)} bytes, scope={scope}, "
                f"encrypted={encrypt}, compressed={compress})"
            )
        )
        self.stdout.write(f"Payload SHA-256: {meta['payload_sha256']}")

        for table, count in meta["counts"]["neon_auth"].items():
            self.stdout.write(f"  neon_auth.{table}: {count}")
        for label, count in meta["counts"]["django"].items():
            if count:
                self.stdout.write(f"  {label}: {count}")

        if options["upload_s3"]:
            object_key = options["s3_key"].strip() or f"backups/{output_path.name}"
            try:
                bucket, uploaded_key = upload_backup_to_s3(payload_bytes, object_key=object_key)
            except (BackupError, Exception) as exc:
                raise CommandError(f"Local backup saved at {output_path}, but S3 upload failed: {exc}") from exc
            self.stdout.write(self.style.SUCCESS(f"Uploaded to Neon Private Storage: s3://{bucket}/{uploaded_key}"))

        if options["sync_cloud"]:
            try:
                cloud_result = sync_backup_to_s3_now(
                    force_daily=True,
                    encryption_key=encryption_key if encrypt else "",
                )
            except (BackupError, Exception) as exc:
                raise CommandError(f"Local backup saved at {output_path}, but cloud sync failed: {exc}") from exc
            self.stdout.write(
                self.style.SUCCESS(
                    f"Synced rolling snapshot: s3://{cloud_result['bucket']}/{cloud_result['latest_key']} "
                    f"(daily={cloud_result['daily_key']}, {cloud_result['bytes']} bytes)"
                )
            )

        retention_days = options["retention_days"]
        if retention_days > 0:
            pruned = _prune_old_backups(output_path.parent, retention_days)
            self.stdout.write(f"Pruned {pruned} old backup file(s) older than {retention_days} day(s).")

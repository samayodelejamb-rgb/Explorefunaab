import os
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from core.auto_backup import suppress_auto_backup
from core.backups import (
    BackupError,
    download_backup_from_s3,
    load_backup_bundle,
    restore_backup_bundle,
)


class Command(BaseCommand):
    help = "Verify and atomically restore a portable Explore FUNAAB user/database backup."

    def add_arguments(self, parser):
        parser.add_argument(
            "backup_path",
            nargs="?",
            default="",
            type=str,
            help="Local path to a .backup.json, .backup.json.gz, or .enc file (omit when using --from-s3).",
        )
        parser.add_argument(
            "--from-s3",
            type=str,
            default="",
            help="Download and restore directly from Neon Private Object Storage (pass 'latest' or an S3 key).",
        )
        parser.add_argument(
            "--save-local",
            type=str,
            default="",
            help="When using --from-s3, also write the downloaded backup bytes to this local path.",
        )
        parser.add_argument(
            "--verify-only",
            action="store_true",
            help="Validate decryption, decompression, and SHA-256 integrity without touching the database.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Simulate restore inside a rolled-back transaction and report affected row counts.",
        )
        parser.add_argument(
            "--neon-auth",
            choices=["auto", "skip", "strict"],
            default="auto",
            help=(
                "'auto' upserts neon_auth tables if present on target DB (skips cleanly if absent); "
                "'skip' ignores neon_auth; 'strict' fails if neon_auth tables are missing."
            ),
        )
        parser.add_argument(
            "--create-neon-auth-tables",
            action="store_true",
            help="Provision the neon_auth schema and tables on a fresh target PostgreSQL database before restore.",
        )
        parser.add_argument(
            "--encryption-key",
            type=str,
            default="",
            help="Fernet key for encrypted backups (otherwise reads BACKUP_ENCRYPTION_KEY).",
        )
        parser.add_argument(
            "--allow-redacted",
            action="store_true",
            help="Permit restoring a credential-redacted backup (passwords will remain invalidated).",
        )

    def handle(self, *args, **options):
        local_arg = (options["backup_path"] or "").strip()
        s3_arg = (options["from_s3"] or "").strip()

        if bool(local_arg) == bool(s3_arg):
            raise CommandError("Specify either a local backup_path OR --from-s3 <latest|s3-key> (not both).")

        if s3_arg:
            try:
                bucket, resolved_key, raw_bytes = download_backup_from_s3(object_key=s3_arg)
            except BackupError as exc:
                raise CommandError(str(exc)) from exc
            self.stdout.write(f"Downloaded cloud backup: s3://{bucket}/{resolved_key} ({len(raw_bytes)} bytes)")
            save_local = (options["save_local"] or "").strip()
            if save_local:
                save_path = Path(save_local)
                save_path.parent.mkdir(parents=True, exist_ok=True)
                save_path.write_bytes(raw_bytes)
                self.stdout.write(f"Saved local copy: {save_path}")
        else:
            backup_path = Path(local_arg)
            if not backup_path.is_file():
                raise CommandError(f"Backup file not found: {backup_path}")
            raw_bytes = backup_path.read_bytes()

        encryption_key = (options["encryption_key"] or os.getenv("BACKUP_ENCRYPTION_KEY", "")).strip()
        try:
            bundle = load_backup_bundle(raw_bytes, encryption_key=encryption_key)
        except BackupError as exc:
            raise CommandError(str(exc)) from exc

        meta = bundle["meta"]
        self.stdout.write(
            f"Verified backup (scope={meta['scope']}, exported_at={meta['exported_at']}, "
            f"sha256={meta['payload_sha256'][:12]}...)"
        )

        if options["verify_only"]:
            self.stdout.write(self.style.SUCCESS("Verification succeeded cleanly (database untouched)."))
            return

        try:
            with suppress_auto_backup():
                report = restore_backup_bundle(
                    bundle,
                    neon_auth_mode=options["neon_auth"],
                    create_neon_auth_tables=options["create_neon_auth_tables"],
                    allow_redacted=options["allow_redacted"],
                    dry_run=options["dry_run"],
                )
        except BackupError as exc:
            raise CommandError(str(exc)) from exc

        prefix = "[DRY RUN] " if options["dry_run"] else ""
        self.stdout.write(f"{prefix}neon_auth status: {report['neon_auth']['status']}")
        for table, counts in report["neon_auth"]["tables"].items():
            self.stdout.write(f"  neon_auth.{table}: {counts}")
        for label, counts in report["django"].items():
            self.stdout.write(f"  {label}: created={counts['created']}, updated={counts['updated']}")

        self.stdout.write(
            self.style.SUCCESS(
                f"{prefix}Restore complete." if not options["dry_run"] else f"{prefix}Dry run finished (rolled back)."
            )
        )

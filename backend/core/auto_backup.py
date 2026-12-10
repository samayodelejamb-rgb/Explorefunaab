"""Automatic event-driven backup sync to Neon Private Object Storage ($0 extra infra).

Whenever user profiles or user-owned records commit to Postgres, marks a dirty
flag in Django's shared cache and spawns at most one trailing-edge background worker
to upload an updated compressed (and optionally Fernet-encrypted) snapshot plus one
daily point-in-time archive per UTC day.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
import logging
import os
import threading
import time

from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections, transaction

from core.backups import (
    BackupError,
    create_backup_bundle,
    serialize_backup_bytes,
    upload_backup_to_s3,
)

logger = logging.getLogger(__name__)

AUTO_BACKUP_DIRTY_KEY = "explorefunaab:auto_backup:dirty"
AUTO_BACKUP_LOCK_KEY = "explorefunaab:auto_backup:lock"
AUTO_BACKUP_DAILY_KEY_PREFIX = "explorefunaab:auto_backup:daily:"

# Track models whose changes represent real user onboarding, details, or content.
TRACKED_MODEL_LABELS = (
    "accounts.UserProfile",
    "marketplace.Business",
    "marketplace.Product",
    "marketplace.StudentListing",
    "academics.TimetablePackage",
    "academics.CourseMaterial",
    "academics.AssistantThread",
    "moderation.Report",
)

_thread_state = threading.local()


def _is_suppressed() -> bool:
    return bool(getattr(_thread_state, "suppressed", False))


@contextmanager
def suppress_auto_backup():
    """Temporarily disable signal-driven auto-backups on the current thread."""
    prev = _is_suppressed()
    _thread_state.suppressed = True
    try:
        yield
    finally:
        _thread_state.suppressed = prev


def is_auto_backup_enabled() -> bool:
    if _is_suppressed():
        return False
    if not getattr(settings, "AUTO_BACKUP_ENABLED", False):
        return False
    return bool(
        getattr(settings, "AWS_ENDPOINT_URL_S3", "")
        and getattr(settings, "AWS_ACCESS_KEY_ID", "")
        and getattr(settings, "AWS_SECRET_ACCESS_KEY", "")
        and getattr(settings, "NEON_PRIVATE_BUCKET", "")
    )


def sync_backup_to_s3_now(*, force_daily: bool = False, encryption_key: str = "") -> dict:
    """Export a full portable backup and upload rolling latest + daily S3 copies."""
    resolved_key = (
        encryption_key
        or getattr(settings, "BACKUP_ENCRYPTION_KEY", "")
        or os.getenv("BACKUP_ENCRYPTION_KEY", "")
    ).strip()
    encrypted = bool(resolved_key)
    ext = ".backup.json.gz.enc" if encrypted else ".backup.json.gz"

    bundle = create_backup_bundle(scope="full")
    payload_bytes = serialize_backup_bytes(
        bundle,
        compress=True,
        encryption_key=resolved_key,
    )

    latest_key = f"backups/latest{ext}"
    bucket, uploaded_latest = upload_backup_to_s3(payload_bytes, object_key=latest_key)

    today_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    daily_cache_key = f"{AUTO_BACKUP_DAILY_KEY_PREFIX}{today_utc}{ext}"
    uploaded_daily = None
    if force_daily or not cache.get(daily_cache_key):
        daily_key = f"backups/daily/explorefunaab-{today_utc}{ext}"
        _, uploaded_daily = upload_backup_to_s3(payload_bytes, object_key=daily_key)
        cache.set(daily_cache_key, True, timeout=60 * 60 * 26)

    return {
        "bucket": bucket,
        "latest_key": uploaded_latest,
        "daily_key": uploaded_daily,
        "bytes": len(payload_bytes),
        "encrypted": encrypted,
        "sha256": bundle["meta"]["payload_sha256"],
    }


def _run_debounced_worker(debounce_seconds: float, cooldown_seconds: float) -> None:
    try:
        close_old_connections()
        if debounce_seconds > 0:
            time.sleep(debounce_seconds)

        for pass_index in range(3):
            if not cache.get(AUTO_BACKUP_DIRTY_KEY):
                break
            cache.delete(AUTO_BACKUP_DIRTY_KEY)
            try:
                result = sync_backup_to_s3_now()
                logger.info(
                    "Auto-backup synced %s bytes to s3://%s/%s (daily=%s, encrypted=%s)",
                    result["bytes"],
                    result["bucket"],
                    result["latest_key"],
                    result["daily_key"],
                    result["encrypted"],
                )
            except (BackupError, OSError, Exception) as exc:
                logger.warning("Auto-backup upload skipped/failed: %s", exc)
                break

            if not cache.get(AUTO_BACKUP_DIRTY_KEY):
                break
            if cooldown_seconds > 0 and pass_index < 2:
                time.sleep(cooldown_seconds)
    finally:
        close_old_connections()
        try:
            cache.delete(AUTO_BACKUP_LOCK_KEY)
        except Exception:
            pass


def _enqueue_after_commit() -> None:
    if not is_auto_backup_enabled():
        return

    debounce_seconds = float(getattr(settings, "AUTO_BACKUP_DEBOUNCE_SECONDS", 12))
    cooldown_seconds = float(getattr(settings, "AUTO_BACKUP_COOLDOWN_SECONDS", 120))
    lock_ttl = max(int(debounce_seconds + cooldown_seconds + 120), 60)

    cache.set(AUTO_BACKUP_DIRTY_KEY, int(time.time()), timeout=3600)
    if not cache.add(AUTO_BACKUP_LOCK_KEY, True, timeout=lock_ttl):
        return

    worker = threading.Thread(
        target=_run_debounced_worker,
        args=(debounce_seconds, cooldown_seconds),
        name="explorefunaab-auto-backup",
        daemon=True,
    )
    worker.start()


def schedule_auto_backup() -> None:
    """Schedule a debounced background S3 backup once the current transaction commits."""
    if not is_auto_backup_enabled():
        return
    transaction.on_commit(_enqueue_after_commit)

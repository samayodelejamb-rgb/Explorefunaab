"""Portable backup, integrity verification, encryption, and restore helpers.

Captures both identity records stored in Neon Auth (`neon_auth` schema) and
application/user-owned tables managed by Django (`public` schema or SQLite)
into a self-verifying JSON bundle that can be restored across database hosts.
"""

from datetime import datetime, timezone
import gzip
import hashlib
import json
from pathlib import Path
from typing import Iterable

from botocore.exceptions import ClientError
from cryptography.fernet import Fernet, InvalidToken
from django.apps import apps
from django.conf import settings
from django.core import serializers
from django.core.management.color import no_style
from django.db import connection, transaction

from core.storage import get_neon_s3_client

BACKUP_FORMAT = "explore-funaab-backup"
BACKUP_VERSION = 1
ENCRYPTED_ENVELOPE_FORMAT = "explore-funaab-encrypted-backup"
LATEST_S3_BACKUP_KEYS = (
    "backups/latest.backup.json.gz.enc",
    "backups/latest.backup.json.gz",
)

DEFAULT_BACKUP_DIR = Path(settings.BASE_DIR) / "backups"

# Ordered topologically so foreign-key parents are always restored before children.
USER_SCOPE_MODEL_LABELS = (
    "academics.College",
    "academics.Department",
    "auth.User",
    "accounts.UserProfile",
    "marketplace.Business",
    "marketplace.Product",
    "marketplace.StudentListing",
    "academics.TimetablePackage",
    "academics.Course",
    "academics.TimetableSlot",
    "academics.CourseMaterial",
    "academics.AssistantThread",
    "moderation.Report",
    "moderation.ModerationItem",
    "core.AuditLog",
)

FULL_SCOPE_EXTRA_MODEL_LABELS = (
    "places.PlaceCategory",
    "places.CampusPlace",
    "events.CampusEvent",
    "events.Announcement",
)

NEON_AUTH_CORE_TABLES = (
    "user",
    "organization",
    "account",
    "member",
    "invitation",
)

NEON_AUTH_SESSION_TABLES = (
    "verification",
    "session",
)

REDACTED_VALUE = "[REDACTED]"
NEON_AUTH_REDACTED_COLUMNS = {
    "account": ("password", "accessToken", "refreshToken", "idToken"),
    "session": ("token",),
    "verification": ("value",),
}

# Standard Better Auth / Neon Auth DDL used only when migrating to a fresh Postgres
# instance that does not already have Neon Managed Auth tables provisioned.
NEON_AUTH_POSTGRES_DDL = (
    'CREATE SCHEMA IF NOT EXISTS "neon_auth"',
    """
    CREATE TABLE IF NOT EXISTS "neon_auth"."user" (
        "id" uuid PRIMARY KEY,
        "name" text NOT NULL,
        "email" text NOT NULL UNIQUE,
        "emailVerified" boolean NOT NULL DEFAULT false,
        "image" text NULL,
        "createdAt" timestamp with time zone NOT NULL,
        "updatedAt" timestamp with time zone NOT NULL,
        "role" text NULL,
        "banned" boolean NULL,
        "banReason" text NULL,
        "banExpires" timestamp with time zone NULL
    )
    """.strip(),
    """
    CREATE TABLE IF NOT EXISTS "neon_auth"."organization" (
        "id" uuid PRIMARY KEY,
        "name" text NOT NULL,
        "slug" text NOT NULL UNIQUE,
        "logo" text NULL,
        "createdAt" timestamp with time zone NOT NULL,
        "metadata" text NULL
    )
    """.strip(),
    """
    CREATE TABLE IF NOT EXISTS "neon_auth"."account" (
        "id" uuid PRIMARY KEY,
        "accountId" text NOT NULL,
        "providerId" text NOT NULL,
        "userId" uuid NOT NULL REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE,
        "accessToken" text NULL,
        "refreshToken" text NULL,
        "idToken" text NULL,
        "accessTokenExpiresAt" timestamp with time zone NULL,
        "refreshTokenExpiresAt" timestamp with time zone NULL,
        "scope" text NULL,
        "password" text NULL,
        "createdAt" timestamp with time zone NOT NULL,
        "updatedAt" timestamp with time zone NOT NULL
    )
    """.strip(),
    """
    CREATE TABLE IF NOT EXISTS "neon_auth"."member" (
        "id" uuid PRIMARY KEY,
        "organizationId" uuid NOT NULL REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE,
        "userId" uuid NOT NULL REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE,
        "role" text NOT NULL,
        "createdAt" timestamp with time zone NOT NULL
    )
    """.strip(),
    """
    CREATE TABLE IF NOT EXISTS "neon_auth"."invitation" (
        "id" uuid PRIMARY KEY,
        "organizationId" uuid NOT NULL REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE,
        "email" text NOT NULL,
        "role" text NULL,
        "status" text NOT NULL,
        "expiresAt" timestamp with time zone NOT NULL,
        "createdAt" timestamp with time zone NOT NULL,
        "inviterId" uuid NOT NULL REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE
    )
    """.strip(),
)


class BackupError(Exception):
    """Raised when creating, validating, decrypting, or restoring a backup fails."""


def generate_encryption_key() -> str:
    """Return a URL-safe base64 Fernet encryption key as UTF-8 text."""
    return Fernet.generate_key().decode("ascii")


def get_model_labels(scope: str) -> tuple[str, ...]:
    """Return ordered Django app.Model labels for the requested backup scope."""
    if scope == "users":
        return USER_SCOPE_MODEL_LABELS
    if scope == "full":
        return USER_SCOPE_MODEL_LABELS + FULL_SCOPE_EXTRA_MODEL_LABELS
    raise BackupError(f"Unsupported backup scope '{scope}'. Expected 'users' or 'full'.")


def _json_safe(value):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, (bytes, bytearray, memoryview)):
        return bytes(value).hex()
    return str(value)


def compute_payload_sha256(payload_body: dict) -> str:
    """Compute a deterministic SHA-256 digest over the payload data sections."""
    encoded = json.dumps(
        payload_body,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _quote_ident(name: str) -> str:
    return connection.ops.quote_name(name)


def _qualified_table(schema: str, table: str) -> str:
    return f"{_quote_ident(schema)}.{_quote_ident(table)}"


def _list_schema_tables(schema: str) -> list[str]:
    with connection.cursor() as cursor:
        if connection.vendor == "postgresql":
            cursor.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = %s
                ORDER BY table_name
                """,
                [schema],
            )
            return [row[0] for row in cursor.fetchall()]

        if connection.vendor == "sqlite":
            cursor.execute("PRAGMA database_list")
            attached_dbs = [row[1] for row in cursor.fetchall()]
            if schema not in attached_dbs:
                return []
            cursor.execute(
                f"SELECT name FROM {_quote_ident(schema)}.sqlite_master WHERE type='table' ORDER BY name"
            )
            return [row[0] for row in cursor.fetchall()]

    return []


def _get_table_columns(schema: str, table: str) -> list[str]:
    with connection.cursor() as cursor:
        if connection.vendor == "postgresql":
            cursor.execute(
                """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = %s AND table_name = %s
                ORDER BY ordinal_position
                """,
                [schema, table],
            )
            return [row[0] for row in cursor.fetchall()]

        if connection.vendor == "sqlite":
            cursor.execute(f"PRAGMA {_quote_ident(schema)}.table_info({_quote_ident(table)})")
            return [row[1] for row in cursor.fetchall()]

    return []


def _export_neon_auth_tables(include_sessions: bool, redact_credentials: bool) -> dict:
    available = set(_list_schema_tables("neon_auth"))
    if not available:
        return {"present": False, "tables": {}}

    target_tables = list(NEON_AUTH_CORE_TABLES)
    if include_sessions:
        target_tables.extend(NEON_AUTH_SESSION_TABLES)

    exported_tables = {}
    with connection.cursor() as cursor:
        for table in target_tables:
            if table not in available:
                continue
            columns = _get_table_columns("neon_auth", table)
            if not columns:
                continue

            col_sql = ", ".join(_quote_ident(c) for c in columns)
            order_col = '"createdAt", "id"' if "createdAt" in columns and "id" in columns else _quote_ident(columns[0])
            cursor.execute(
                f"SELECT {col_sql} FROM {_qualified_table('neon_auth', table)} ORDER BY {order_col}"
            )
            redacted_cols = set(NEON_AUTH_REDACTED_COLUMNS.get(table, ())) if redact_credentials else set()
            rows = []
            for raw_row in cursor.fetchall():
                record = {}
                for col_name, val in zip(columns, raw_row):
                    if col_name in redacted_cols and val is not None:
                        record[col_name] = REDACTED_VALUE
                    else:
                        record[col_name] = _json_safe(val)
                rows.append(record)

            exported_tables[table] = {
                "columns": columns,
                "rows": rows,
            }

    return {"present": True, "tables": exported_tables}


def _export_django_models(model_labels: Iterable[str], redact_credentials: bool) -> dict:
    exported = {}
    for label in model_labels:
        model_cls = apps.get_model(label)
        pk_name = model_cls._meta.pk.attname
        queryset = model_cls.objects.all().order_by(pk_name)
        serialized_items = json.loads(serializers.serialize("json", queryset))
        if redact_credentials and label == "auth.User":
            for item in serialized_items:
                if "password" in item.get("fields", {}):
                    item["fields"]["password"] = "!"
        exported[label] = serialized_items
    return exported


def create_backup_bundle(
    *,
    scope: str = "users",
    include_sessions: bool = False,
    redact_credentials: bool = False,
) -> dict:
    """Build an in-memory portable backup bundle for user data or full catalog."""
    model_labels = get_model_labels(scope)
    neon_auth_section = _export_neon_auth_tables(
        include_sessions=include_sessions,
        redact_credentials=redact_credentials,
    )
    django_section = _export_django_models(
        model_labels=model_labels,
        redact_credentials=redact_credentials,
    )

    body = {
        "neon_auth": neon_auth_section,
        "django": django_section,
    }
    counts = {
        "neon_auth": {
            table: len(info.get("rows", []))
            for table, info in neon_auth_section.get("tables", {}).items()
        },
        "django": {
            label: len(rows)
            for label, rows in django_section.items()
        },
    }

    return {
        "meta": {
            "format": BACKUP_FORMAT,
            "version": BACKUP_VERSION,
            "scope": scope,
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "database_vendor": connection.vendor,
            "has_neon_auth": bool(neon_auth_section.get("present")),
            "include_sessions": bool(include_sessions),
            "redact_credentials": bool(redact_credentials),
            "object_storage_buckets": {
                "private": getattr(settings, "NEON_PRIVATE_BUCKET", ""),
                "public": getattr(settings, "NEON_PUBLIC_BUCKET", ""),
            },
            "counts": counts,
            "payload_sha256": compute_payload_sha256(body),
        },
        **body,
    }


def serialize_backup_bytes(
    bundle: dict,
    *,
    compress: bool = True,
    encryption_key: str = "",
) -> bytes:
    """Encode, optionally gzip-compress, and optionally Fernet-encrypt a backup."""
    raw = json.dumps(bundle, indent=2, ensure_ascii=False).encode("utf-8")
    if compress:
        raw = gzip.compress(raw, compresslevel=6)

    if encryption_key:
        try:
            fernet = Fernet(encryption_key.encode("ascii"))
        except (ValueError, UnicodeEncodeError) as exc:
            raise BackupError(f"Invalid Fernet encryption key: {exc}") from exc
        token = fernet.encrypt(raw).decode("ascii")
        envelope = {
            "format": ENCRYPTED_ENVELOPE_FORMAT,
            "version": BACKUP_VERSION,
            "cipher": "fernet",
            "compressed": bool(compress),
            "created_at": bundle.get("meta", {}).get("exported_at", ""),
            "ciphertext": token,
        }
        return json.dumps(envelope, indent=2).encode("utf-8")

    return raw


def load_backup_bundle(raw_bytes: bytes, *, encryption_key: str = "") -> dict:
    """Decode, optionally decrypt and decompress, and verify SHA-256 of a backup."""
    data = raw_bytes
    if not data:
        raise BackupError("Backup payload is empty.")

    # Check whether the outer payload is an encrypted JSON envelope.
    if data[:2] != b"\x1f\x8b":
        try:
            maybe_json = json.loads(data.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise BackupError(f"Backup file is neither valid JSON nor gzip: {exc}") from exc

        if maybe_json.get("format") == ENCRYPTED_ENVELOPE_FORMAT:
            if not encryption_key:
                raise BackupError(
                    "Backup is encrypted. Supply --encryption-key or set BACKUP_ENCRYPTION_KEY."
                )
            try:
                fernet = Fernet(encryption_key.encode("ascii"))
                data = fernet.decrypt(maybe_json["ciphertext"].encode("ascii"))
            except (InvalidToken, KeyError, ValueError, UnicodeEncodeError) as exc:
                raise BackupError("Failed to decrypt backup: invalid key or corrupted ciphertext.") from exc

    if data[:2] == b"\x1f\x8b":
        try:
            data = gzip.decompress(data)
        except OSError as exc:
            raise BackupError(f"Failed to decompress gzipped backup: {exc}") from exc

    try:
        bundle = json.loads(data.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise BackupError(f"Backup JSON payload is invalid: {exc}") from exc

    verify_backup_bundle(bundle)
    return bundle


def verify_backup_bundle(bundle: dict) -> None:
    """Validate envelope format, sections, and payload SHA-256 digest."""
    if not isinstance(bundle, dict):
        raise BackupError("Backup root must be a JSON object.")
    meta = bundle.get("meta") or {}
    if meta.get("format") != BACKUP_FORMAT:
        raise BackupError(f"Unexpected backup format: {meta.get('format')!r}.")
    if meta.get("version") != BACKUP_VERSION:
        raise BackupError(f"Unsupported backup version: {meta.get('version')!r}.")
    if "neon_auth" not in bundle or "django" not in bundle:
        raise BackupError("Backup payload is missing required 'neon_auth' or 'django' sections.")

    expected_sha = meta.get("payload_sha256")
    actual_sha = compute_payload_sha256(
        {"neon_auth": bundle["neon_auth"], "django": bundle["django"]}
    )
    if expected_sha != actual_sha:
        raise BackupError(
            "Backup integrity check failed (payload SHA-256 mismatch). File may be corrupted or modified."
        )


def _auto_timestamp_fields(model_cls) -> list[str]:
    fields = []
    for field in model_cls._meta.concrete_fields:
        if getattr(field, "auto_now", False) or getattr(field, "auto_now_add", False):
            fields.append(field.attname)
    return fields


def _upsert_django_section(django_data: dict, *, dry_run: bool) -> dict[str, dict[str, int]]:
    stats = {}
    ordered_labels = list(USER_SCOPE_MODEL_LABELS + FULL_SCOPE_EXTRA_MODEL_LABELS)
    extra_labels = [lbl for lbl in django_data.keys() if lbl not in ordered_labels]

    for label in ordered_labels + extra_labels:
        records = django_data.get(label)
        if not records:
            continue

        model_cls = apps.get_model(label)
        pk_attname = model_cls._meta.pk.attname
        auto_ts_fields = _auto_timestamp_fields(model_cls)
        deserialized = list(serializers.deserialize("json", json.dumps(records), ignorenonexistent=True))

        created_count = 0
        updated_count = 0
        existing_pks = set(
            model_cls.objects.filter(
                pk__in=[d.object.pk for d in deserialized]
            ).values_list("pk", flat=True)
        )

        if dry_run:
            for item in deserialized:
                if item.object.pk in existing_pks:
                    updated_count += 1
                else:
                    created_count += 1
            stats[label] = {"created": created_count, "updated": updated_count}
            continue

        for item in deserialized:
            obj = item.object
            pk = obj.pk
            defaults = {
                field.attname: getattr(obj, field.attname)
                for field in model_cls._meta.concrete_fields
                if field.attname != pk_attname
            }
            _, created = model_cls.objects.update_or_create(pk=pk, defaults=defaults)
            if auto_ts_fields:
                ts_updates = {f: getattr(obj, f) for f in auto_ts_fields}
                model_cls.objects.filter(pk=pk).update(**ts_updates)
            if created:
                created_count += 1
            else:
                updated_count += 1

        stats[label] = {"created": created_count, "updated": updated_count}

    if not dry_run and connection.vendor == "postgresql":
        models_with_data = [apps.get_model(label) for label, rows in django_data.items() if rows]
        seq_sql = connection.ops.sequence_reset_sql(no_style(), models_with_data)
        if seq_sql:
            with connection.cursor() as cursor:
                for sql in seq_sql:
                    cursor.execute(sql)

    return stats


def _ensure_neon_auth_schema_postgres() -> None:
    if connection.vendor != "postgresql":
        raise BackupError("--create-neon-auth-tables is only supported on PostgreSQL targets.")
    with connection.cursor() as cursor:
        for stmt in NEON_AUTH_POSTGRES_DDL:
            cursor.execute(stmt)


def _upsert_neon_auth_section(
    neon_auth_data: dict,
    *,
    mode: str,
    create_tables: bool,
    dry_run: bool,
) -> dict:
    if mode not in {"auto", "skip", "strict"}:
        raise BackupError(f"Unsupported neon_auth mode '{mode}'. Use 'auto', 'skip', or 'strict'.")

    tables_payload = (neon_auth_data or {}).get("tables") or {}
    if mode == "skip" or not neon_auth_data.get("present"):
        return {"status": "skipped", "tables": {}}

    if create_tables and not dry_run:
        _ensure_neon_auth_schema_postgres()

    target_tables = set(_list_schema_tables("neon_auth"))
    if not target_tables:
        if mode == "strict":
            raise BackupError(
                "Target database has no 'neon_auth' tables. Re-run with --neon-auth skip or --create-neon-auth-tables."
            )
        return {"status": "skipped_missing_target_schema", "tables": {}}

    restore_order = list(NEON_AUTH_CORE_TABLES + NEON_AUTH_SESSION_TABLES)
    table_stats = {}

    with connection.cursor() as cursor:
        for table in restore_order:
            table_data = tables_payload.get(table)
            if not table_data or not table_data.get("rows"):
                continue
            if table not in target_tables:
                if mode == "strict":
                    raise BackupError(f"Missing target table neon_auth.{table}.")
                table_stats[table] = {"skipped": len(table_data["rows"])}
                continue

            target_cols = _get_table_columns("neon_auth", table)
            shared_cols = [c for c in table_data.get("columns", []) if c in target_cols]
            if "id" not in shared_cols:
                raise BackupError(f"Table neon_auth.{table} cannot be upserted without an 'id' column.")

            rows = table_data["rows"]
            if dry_run:
                table_stats[table] = {"upserted": len(rows)}
                continue

            placeholders = ", ".join(["%s"] * len(shared_cols))
            cols_sql = ", ".join(_quote_ident(c) for c in shared_cols)
            update_cols = [c for c in shared_cols if c != "id"]
            if update_cols:
                update_sql = ", ".join(f"{_quote_ident(c)} = EXCLUDED.{_quote_ident(c)}" for c in update_cols)
                conflict_sql = f'ON CONFLICT ({_quote_ident("id")}) DO UPDATE SET {update_sql}'
            else:
                conflict_sql = f'ON CONFLICT ({_quote_ident("id")}) DO NOTHING'

            sql = f"INSERT INTO {_qualified_table('neon_auth', table)} ({cols_sql}) VALUES ({placeholders}) {conflict_sql}"
            upserted = 0
            for row in rows:
                params = [row.get(col) for col in shared_cols]
                cursor.execute(sql, params)
                upserted += 1

            table_stats[table] = {"upserted": upserted}

    return {"status": "restored" if not dry_run else "dry_run", "tables": table_stats}


def restore_backup_bundle(
    bundle: dict,
    *,
    neon_auth_mode: str = "auto",
    create_neon_auth_tables: bool = False,
    allow_redacted: bool = False,
    dry_run: bool = False,
) -> dict:
    """Restore validated backup bundle atomically into the configured database."""
    verify_backup_bundle(bundle)
    meta = bundle.get("meta") or {}
    if meta.get("redact_credentials") and not allow_redacted:
        raise BackupError(
            "Refusing to restore a credential-redacted backup over live accounts. "
            "Use an unredacted backup for migrations, or pass --allow-redacted explicitly."
        )

    with transaction.atomic():
        neon_auth_report = _upsert_neon_auth_section(
            bundle.get("neon_auth") or {},
            mode=neon_auth_mode,
            create_tables=create_neon_auth_tables,
            dry_run=dry_run,
        )
        django_report = _upsert_django_section(
            bundle.get("django") or {},
            dry_run=dry_run,
        )
        if dry_run:
            transaction.set_rollback(True)

    return {
        "meta": bundle.get("meta", {}),
        "dry_run": dry_run,
        "neon_auth": neon_auth_report,
        "django": django_report,
    }


def _require_s3_bucket(bucket: str | None = None) -> str:
    target_bucket = bucket or getattr(settings, "NEON_PRIVATE_BUCKET", "")
    if not getattr(settings, "AWS_ENDPOINT_URL_S3", "") or not target_bucket:
        raise BackupError(
            "Neon Object Storage is not configured (AWS_ENDPOINT_URL_S3 and NEON_PRIVATE_BUCKET required)."
        )
    return target_bucket


def upload_backup_to_s3(payload_bytes: bytes, *, object_key: str, bucket: str | None = None) -> tuple[str, str]:
    """Upload serialized backup bytes to private Neon Object Storage."""
    target_bucket = _require_s3_bucket(bucket)
    s3 = get_neon_s3_client()
    content_type = "application/gzip" if payload_bytes[:2] == b"\x1f\x8b" else "application/json"
    s3.put_object(
        Bucket=target_bucket,
        Key=object_key,
        Body=payload_bytes,
        ContentType=content_type,
    )
    return target_bucket, object_key


def list_s3_backups(*, prefix: str = "backups/", bucket: str | None = None) -> list[dict]:
    """List backup objects in private Neon Object Storage sorted newest first."""
    target_bucket = _require_s3_bucket(bucket)
    s3 = get_neon_s3_client()
    items = []
    continuation_token = None

    while True:
        kwargs = {"Bucket": target_bucket, "Prefix": prefix}
        if continuation_token:
            kwargs["ContinuationToken"] = continuation_token
        try:
            resp = s3.list_objects_v2(**kwargs)
        except (ClientError, OSError) as exc:
            raise BackupError(f"Failed to list backups in s3://{target_bucket}/{prefix}: {exc}") from exc

        for obj in resp.get("Contents") or []:
            key = obj.get("Key", "")
            if not key:
                continue
            items.append(
                {
                    "key": key,
                    "size": int(obj.get("Size") or 0),
                    "last_modified": obj.get("LastModified"),
                }
            )

        if not resp.get("IsTruncated"):
            break
        continuation_token = resp.get("NextContinuationToken")

    items.sort(
        key=lambda item: item["last_modified"].timestamp() if item["last_modified"] else 0.0,
        reverse=True,
    )
    return items


def resolve_latest_s3_backup_key(*, bucket: str | None = None) -> str:
    """Resolve the newest backup object key stored under backups/ in private storage."""
    items = list_s3_backups(prefix="backups/", bucket=bucket)
    if not items:
        raise BackupError("No backup objects found under backups/ in Neon Private Object Storage.")

    latest_candidates = [item for item in items if item["key"] in LATEST_S3_BACKUP_KEYS]
    if latest_candidates:
        return latest_candidates[0]["key"]
    return items[0]["key"]


def download_backup_from_s3(*, object_key: str = "latest", bucket: str | None = None) -> tuple[str, str, bytes]:
    """Download a backup object (or 'latest') from private Neon Object Storage."""
    target_bucket = _require_s3_bucket(bucket)
    resolved_key = resolve_latest_s3_backup_key(bucket=target_bucket) if object_key == "latest" else object_key
    s3 = get_neon_s3_client()
    try:
        resp = s3.get_object(Bucket=target_bucket, Key=resolved_key)
        raw_bytes = resp["Body"].read()
    except (ClientError, OSError, KeyError) as exc:
        raise BackupError(f"Failed to download s3://{target_bucket}/{resolved_key}: {exc}") from exc
    return target_bucket, resolved_key, raw_bytes

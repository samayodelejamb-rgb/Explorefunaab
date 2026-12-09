# Explore FUNAAB Database Backup & Migration Guide

Explore FUNAAB currently runs **Lakebase Postgres on Neon** (`Explorefunab`, region `aws-us-east-2`) across two schemas plus S3-compatible Neon Object Storage:

- **`neon_auth` schema** (Neon Managed Better Auth): stores user authentication identities (`user`), password hashes & OAuth links (`account`), organizations/members/invitations, and sessions.
- **`public` schema** (Django / DRF models): stores `accounts.UserProfile` (linked via `auth_user_id`), Django `auth.User`, businesses, products, student listings, timetables, course materials, moderation reports, audit logs, events, and campus places.
- **Neon Object Storage**: `explorefunaab` (private course materials) and `funaab-public` (images).

> **Important Neon Free-plan limit:** History retention for built-in Neon Instant Restore is **6 hours** (`history_retention_seconds = 21600`). Always take a portable backup or branch snapshot before risky schema changes, data imports, or migrating database providers.

---

## 1. Quick Portable Backup (Recommended Before Every Migration)

All local backups default to `backend/backups/` (ignored by Git via `.gitignore` and `backend/.gitignore` so PII and password hashes are never committed). Management commands automatically select `DIRECT_DATABASE_URL` (unpooled) when configured.

From `backend/`:

```bash
# Back up all user identities (neon_auth), profiles, and user-linked data (gzipped JSON + SHA-256)
python manage.py backup_users_data

# Full database bundle (users + all campus places, events, announcements, colleges/departments)
python manage.py backup_users_data --scope full
```

### Encrypted & Cloud Backups

```bash
# 1. Generate a reusable Fernet key (store it in your password manager / secrets vault, NOT in Git)
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

# 2. Export an encrypted + gzipped backup locally and upload to Neon Private Object Storage
export BACKUP_ENCRYPTION_KEY="<your-fernet-key>"
python manage.py backup_users_data --scope full --encrypt --upload-s3
```

### Prune Old Local Backups

```bash
# Keep the last 14 days of local backups in backend/backups/
python manage.py backup_users_data --retention-days 14
```

### Non-Sensitive (Redacted) Snapshots

If you need to inspect counts or structure locally without saving live password hashes or OAuth tokens:

```bash
python manage.py backup_users_data --redact-credentials
```

> Redacted backups cannot be restored over live accounts unless `--allow-redacted` is passed explicitly.

---

## 2. Instant Copy-on-Write Snapshot Inside Neon

When making schema changes inside Neon (beyond the 6-hour history window), create an instant Neon snapshot branch first:

```bash
neon branches create --name backup-$(date +%Y-%m-%d)
```

---

## 3. Verifying & Restoring a Backup

Always verify integrity and run a transactional dry-run before writing to a target database:

```bash
cd backend

# Check file decryption, decompression, and payload SHA-256 without touching any DB
python manage.py restore_users_data backups/<filename> --verify-only

# Simulate restore inside a rolled-back transaction and inspect created/updated counts
python manage.py restore_users_data backups/<filename> --dry-run

# Execute atomic restore
python manage.py restore_users_data backups/<filename>
```

---

## 4. Migrating to Another Database in the Future

1. **Freeze or drain writes briefly** (optional for strict consistency), then take a fresh unredacted backup from the current production DB:
   ```bash
   python manage.py backup_users_data --scope full --encrypt
   ```
2. **Prepare the new database**:
   - Point `DATABASE_URL` and `DIRECT_DATABASE_URL` in `backend/.env` (or staging shell) to the **new** PostgreSQL database.
   - Apply Django schema migrations first:
     ```bash
     python manage.py migrate --noinput
     ```
3. **Choose the `neon_auth` restore mode based on your new architecture**:
   - **Moving to a new Neon project (with Neon Auth enabled)** -> ensure `neon_auth` exists on the target Neon branch and run:
     ```bash
     python manage.py restore_users_data backups/<filename> --neon-auth strict
     ```
   - **Moving to external Postgres (Render Postgres, Supabase Postgres, Railway, AWS RDS) while keeping Better Auth / `neon_auth` user tables + password hashes**:
     ```bash
     python manage.py restore_users_data backups/<filename> --create-neon-auth-tables --neon-auth strict
     ```
   - **Moving to a new Postgres DB & switching to a completely new Auth provider** (restores Django `UserProfile` + all user businesses, products, listings, timetables, materials, reports, and audit logs cleanly while skipping `neon_auth`):
     ```bash
     python manage.py restore_users_data backups/<filename> --neon-auth skip
     ```
4. **Sync uploaded media & documents** (if also leaving Neon Object Storage): copy objects from `explorefunaab` (private bucket) and `funaab-public` (public bucket) using an S3 sync tool preserving exact `file_key` / `image_key` paths, and update `AWS_ENDPOINT_URL_S3` / `NEON_*_BUCKET`.
5. **Cut over environment variables** (`DATABASE_URL`, `DIRECT_DATABASE_URL`, and `NEON_AUTH_*` if changed) on Render and Vercel, then verify `/api/v1/health/`, user login, and `/profile`.

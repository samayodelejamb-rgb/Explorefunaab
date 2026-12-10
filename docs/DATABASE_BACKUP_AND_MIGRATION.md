# Explore FUNAAB Database Backup & Migration Guide

Explore FUNAAB currently runs **Lakebase Postgres on Neon** (`Explorefunab`, region `aws-us-east-2`) across two schemas plus S3-compatible Neon Object Storage:

- **`neon_auth` schema** (Neon Managed Better Auth): stores user authentication identities (`user`), password hashes & OAuth links (`account`), organizations/members/invitations, and sessions.
- **`public` schema** (Django / DRF models): stores `accounts.UserProfile` (linked via `auth_user_id`), Django `auth.User`, businesses, products, student listings, timetables, course materials, moderation reports, audit logs, events, and campus places.
- **Neon Object Storage**: `explorefunaab` (private course materials & rolling database backups) and `funaab-public` (images).

> **Important Neon Free-plan limit:** History retention for built-in Neon Instant Restore is **6 hours** (`history_retention_seconds = 21600`). Always keep off-database backups before schema changes or migrating providers.

---

## 1. Automatic Free Cloud Backup (Live Sync on User Writes)

Whenever a user signs up (`UserProfile` provisioned), edits their profile, applies as a College President or Business, posts a product or student listing, uploads a course material, publishes a timetable, or files a report:

1. After the PostgreSQL transaction commits (`transaction.on_commit`), Django marks a dirty flag in `django_cache_table`.
2. A single debounced background worker waits **12 seconds** (`AUTO_BACKUP_DEBOUNCE_SECONDS`) so rapid multi-step onboarding writes (e.g. signup + profile save) batch cleanly into one snapshot, then uploads a full portable bundle (covering both `neon_auth` and Django models) to **Neon Private Object Storage (`explorefunaab` bucket)** at **\$0 extra infrastructure cost**:
   - **Rolling latest snapshot**: `backups/latest.backup.json.gz` (or `.enc` when `BACKUP_ENCRYPTION_KEY` is set)
   - **Daily archive**: `backups/daily/explorefunaab-YYYY-MM-DD.backup.json.gz` (written once per UTC day for multi-day rollback history beyond Neon's 6-hour limit)

Check current cloud & local backups at any time from `backend/`:

```bash
python manage.py backup_status
```

---

## 2. Manual Local & Cloud Backups (CLI)

Local backups default to `backend/backups/` (ignored by Git via `.gitignore` and `backend/.gitignore` so PII and password hashes are never committed). Management commands automatically select `DIRECT_DATABASE_URL` (unpooled) when configured.

From `backend/`:

```bash
# Export user identities + profiles + user-linked records locally (gzipped JSON + SHA-256)
python manage.py backup_users_data

# Full database bundle (users + all campus places, events, announcements, colleges/departments)
python manage.py backup_users_data --scope full

# Sync the rolling latest + daily cloud backups immediately
python manage.py backup_users_data --scope full --sync-cloud
```

### Encrypted Cloud Backups (Optional Client-Side Key)

```bash
# 1. Generate a reusable Fernet key (store it in Render env vars & a password manager, NOT in Git)
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

# 2. Export locally encrypted + push encrypted snapshot to Neon Private Storage
export BACKUP_ENCRYPTION_KEY="<your-fernet-key>"
python manage.py backup_users_data --scope full --encrypt --sync-cloud
```

### Non-Sensitive (Redacted) Snapshots & Retention

```bash
# Strip password hashes & OAuth tokens for safe local inspection (cannot restore over live accounts)
python manage.py backup_users_data --redact-credentials

# Keep the last 14 days of local backups in backend/backups/
python manage.py backup_users_data --retention-days 14
```

---

## 3. Instant Copy-on-Write Snapshot Inside Neon

When testing schema changes inside Neon itself, you can also fork an instant copy-on-write snapshot branch:

```bash
neon branches create --name backup-$(date +%Y-%m-%d)
```

---

## 4. Verifying & Restoring From Cloud (`--from-s3`) or Local Disk

Always verify integrity and run a transactional dry-run before writing to any database:

```bash
cd backend

# Verify the latest automatic cloud backup (or pass a local file path)
python manage.py restore_users_data --from-s3 latest --verify-only

# Download a local copy of the latest cloud backup too
python manage.py restore_users_data --from-s3 latest --save-local backups/downloaded.backup.json.gz --verify-only

# Simulate restore inside a rolled-back transaction
python manage.py restore_users_data --from-s3 latest --dry-run

# Execute atomic restore
python manage.py restore_users_data --from-s3 latest
```

---

## 5. Migrating to Another Database in the Future

1. **Pull a fresh snapshot** before cutover:
   ```bash
   python manage.py backup_users_data --scope full --sync-cloud
   ```
   *(Save a local copy via `python manage.py restore_users_data --from-s3 latest --save-local backups/pre-migration.backup.json.gz --verify-only`.)*
2. **Prepare the new database**:
   - Point `DATABASE_URL` and `DIRECT_DATABASE_URL` in `backend/.env` (or target server env) to the **new** PostgreSQL database.
   - Apply Django schema migrations first:
     ```bash
     python manage.py migrate --noinput
     ```
3. **Choose the `neon_auth` restore mode based on your new architecture**:
   - **Moving to a new Neon project (with Neon Auth enabled)**:
     ```bash
     python manage.py restore_users_data backups/pre-migration.backup.json.gz --neon-auth strict
     ```
   - **Moving to external Postgres (Render Postgres, Supabase Postgres, Railway, AWS RDS) while keeping Better Auth / `neon_auth` tables + password hashes**:
     ```bash
     python manage.py restore_users_data backups/pre-migration.backup.json.gz --create-neon-auth-tables --neon-auth strict
     ```
   - **Moving to a new Postgres DB & switching to a completely new Auth provider** (restores Django `UserProfile` + all user businesses, products, listings, timetables, materials, reports, and audit logs cleanly while skipping `neon_auth`):
     ```bash
     python manage.py restore_users_data backups/pre-migration.backup.json.gz --neon-auth skip
     ```
4. **Sync uploaded media & documents** (if also leaving Neon Object Storage): copy objects from `explorefunaab` (private bucket) and `funaab-public` (public bucket) using an S3 sync tool preserving exact `file_key` / `image_key` paths, and update `AWS_ENDPOINT_URL_S3` / `NEON_*_BUCKET`.
5. **Cut over environment variables** (`DATABASE_URL`, `DIRECT_DATABASE_URL`, and `NEON_AUTH_*` if changed) on Render and Vercel, then verify `/api/v1/health/`, user login, and `/profile`.

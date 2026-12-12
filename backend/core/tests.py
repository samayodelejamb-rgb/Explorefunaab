from datetime import datetime, timezone
from io import StringIO
import json
from pathlib import Path
import tempfile
from unittest.mock import MagicMock, patch
import uuid

from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import connection, transaction
from django.test import TestCase, TransactionTestCase, override_settings

from apps.academics.models import (
    College,
    Course,
    CourseMaterial,
    Department,
    TimetablePackage,
    TimetableSlot,
)
from apps.accounts.models import UserProfile
from apps.events.models import Announcement, CampusEvent
from apps.marketplace.models import Business, Product, StudentListing
from apps.moderation.models import ModerationItem, Report
from apps.places.models import CampusPlace, PlaceCategory
from core.auto_backup import suppress_auto_backup
from core.backups import BackupError, generate_encryption_key, load_backup_bundle
from core.models import AuditLog


def _attach_sqlite_neon_auth(cursor):
    cursor.execute("ATTACH DATABASE ':memory:' AS neon_auth")
    cursor.execute(
        """
        CREATE TABLE neon_auth."user" (
            "id" TEXT PRIMARY KEY,
            "name" TEXT NOT NULL,
            "email" TEXT NOT NULL UNIQUE,
            "emailVerified" INTEGER NOT NULL DEFAULT 1,
            "image" TEXT NULL,
            "createdAt" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE neon_auth."account" (
            "id" TEXT PRIMARY KEY,
            "accountId" TEXT NOT NULL,
            "providerId" TEXT NOT NULL,
            "userId" TEXT NOT NULL,
            "accessToken" TEXT NULL,
            "refreshToken" TEXT NULL,
            "idToken" TEXT NULL,
            "password" TEXT NULL,
            "createdAt" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE neon_auth."session" (
            "id" TEXT PRIMARY KEY,
            "expiresAt" TEXT NOT NULL,
            "token" TEXT NOT NULL,
            "userId" TEXT NOT NULL
        )
        """
    )


def _detach_sqlite_neon_auth(cursor):
    cursor.execute("PRAGMA database_list")
    if any(row[1] == "neon_auth" for row in cursor.fetchall()):
        cursor.execute("DETACH DATABASE neon_auth")


class BackupAndRestoreTests(TestCase):
    def setUp(self):
        self.college = College.objects.create(id="COLCOMPS", name="College of Computing Sciences")
        self.dept = Department.objects.create(college=self.college, name="Computer Science")
        self.student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="student1@funaab.edu.ng",
            full_name="Adaeze Student",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
            college_id="COLCOMPS",
            department="Computer Science",
            level="300",
            phone="08030001111",
            bio="CS 300L",
        )
        self.fixed_ts = datetime(2026, 6, 15, 10, 30, 0, tzinfo=timezone.utc)
        UserProfile.objects.filter(pk=self.student.pk).update(created_at=self.fixed_ts)

        self.business = Business.objects.create(
            owner=self.student,
            name="Delightsome Kitchen",
            category="Food",
            phone="08030002222",
            location="Harmony Estate Gate",
            verified=True,
            status=Business.Status.APPROVED,
        )
        self.product = Product.objects.create(
            business=self.business,
            name="Jollof Rice Plate",
            category="Meals",
            price_kobo=180000,
            stock_quantity=10,
        )
        self.listing = StudentListing.objects.create(
            seller=self.student,
            seller_name=self.student.full_name,
            title="Casio Scientific Calculator",
            price_kobo=850000,
            phone="08030001111",
            location="Camp Gate",
        )
        self.package = TimetablePackage.objects.create(
            college=self.college,
            semester_label="First Semester 2026",
            author=self.student,
            author_name=self.student.full_name,
            author_role="College President",
        )
        self.course = Course.objects.create(
            package=self.package,
            code="CSC 301",
            title="Data Structures",
            units=3,
            department="Computer Science",
            level="300",
        )
        self.slot = TimetableSlot.objects.create(
            package=self.package,
            day="Monday",
            time="8:00 AM - 10:00 AM",
            course="CSC 301",
            venue="COLCOMPS Hall A",
            department="Computer Science",
            level="300",
        )
        self.material = CourseMaterial.objects.create(
            college=self.college,
            department="Computer Science",
            level="300",
            course_code="CSC 301",
            course_title="Data Structures",
            title="Trees & Graphs Notes",
            session="2025/2026",
            file_key="materials/csc301.pdf",
            uploader=self.student,
            uploaded_by=self.student.full_name,
        )
        self.report = Report.objects.create(
            target="Listing: Casio Scientific Calculator",
            reason="Test report",
            reporter=self.student,
            reported_by=self.student.full_name,
        )
        self.moderation = ModerationItem.objects.create(
            item_type="listing",
            title="Test moderation item",
            reason="Sample",
            reported_by=self.student.full_name,
        )
        self.audit = AuditLog.objects.create(
            actor_id=self.student.id,
            actor_name=self.student.full_name,
            action="Updated profile",
            target=self.student.email,
        )
        self.place_cat = PlaceCategory.objects.create(id="food", name="Food")
        self.place = CampusPlace.objects.create(
            id="sub-cafeteria",
            name="SUB Cafeteria",
            category=self.place_cat,
            note="Main student cafeteria",
        )
        CampusEvent.objects.all().delete()
        self.event = CampusEvent.objects.create(
            title="SUG Tech Summit",
            category="Tech",
            date_label="Fri, Oct 10",
            venue="Green Chamber",
        )
        self.announcement = Announcement.objects.create(
            title="Matriculation Update",
            source="Registry",
            tag="Official",
        )

    def _wipe_all(self):
        ModerationItem.objects.all().delete()
        Report.objects.all().delete()
        AuditLog.objects.all().delete()
        CourseMaterial.objects.all().delete()
        TimetableSlot.objects.all().delete()
        Course.objects.all().delete()
        TimetablePackage.objects.all().delete()
        StudentListing.objects.all().delete()
        Product.objects.all().delete()
        Business.objects.all().delete()
        UserProfile.objects.all().delete()
        Department.objects.all().delete()
        College.objects.all().delete()
        CampusPlace.objects.all().delete()
        PlaceCategory.objects.all().delete()
        CampusEvent.objects.all().delete()
        Announcement.objects.all().delete()

    def test_users_scope_backup_and_restore_preserves_data_and_timestamps(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            backup_file = Path(tmpdir) / "users.backup.json.gz"
            call_command("backup_users_data", "--scope", "users", "--output", str(backup_file), stdout=StringIO())
            self.assertTrue(backup_file.is_file())

            self._wipe_all()
            self.assertEqual(UserProfile.objects.count(), 0)

            call_command("restore_users_data", str(backup_file), "--dry-run", stdout=StringIO())
            self.assertEqual(UserProfile.objects.count(), 0)

            call_command("restore_users_data", str(backup_file), stdout=StringIO())

            restored = UserProfile.objects.get(pk=self.student.pk)
            self.assertEqual(restored.email, "student1@funaab.edu.ng")
            self.assertEqual(restored.phone, "08030001111")
            self.assertEqual(restored.created_at, self.fixed_ts)
            self.assertEqual(Business.objects.get(pk=self.business.pk).owner_id, self.student.pk)
            self.assertEqual(Product.objects.count(), 1)
            self.assertEqual(StudentListing.objects.count(), 1)
            self.assertEqual(TimetablePackage.objects.count(), 1)
            self.assertEqual(CourseMaterial.objects.count(), 1)
            self.assertEqual(AuditLog.objects.count(), 1)

    def test_full_scope_encrypted_backup_round_trip(self):
        key = generate_encryption_key()
        with tempfile.TemporaryDirectory() as tmpdir:
            backup_file = Path(tmpdir) / "full.backup.json.enc"
            call_command(
                "backup_users_data",
                "--scope",
                "full",
                "--encrypt",
                "--encryption-key",
                key,
                "--output",
                str(backup_file),
                stdout=StringIO(),
            )

            with self.assertRaises(CommandError):
                call_command("restore_users_data", str(backup_file), "--verify-only", stdout=StringIO())

            with self.assertRaises(CommandError):
                call_command(
                    "restore_users_data",
                    str(backup_file),
                    "--verify-only",
                    "--encryption-key",
                    generate_encryption_key(),
                    stdout=StringIO(),
                )

            self._wipe_all()
            call_command(
                "restore_users_data",
                str(backup_file),
                "--encryption-key",
                key,
                stdout=StringIO(),
            )
            self.assertEqual(CampusPlace.objects.count(), 1)
            self.assertEqual(CampusEvent.objects.count(), 1)
            self.assertEqual(Announcement.objects.count(), 1)

    def test_checksum_tampering_aborts_restore_without_writing(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            backup_file = Path(tmpdir) / "plain.backup.json"
            call_command(
                "backup_users_data",
                "--no-gzip",
                "--output",
                str(backup_file),
                stdout=StringIO(),
            )
            payload = json.loads(backup_file.read_text(encoding="utf-8"))
            payload["django"]["accounts.UserProfile"][0]["fields"]["bio"] = "Tampered"
            backup_file.write_text(json.dumps(payload), encoding="utf-8")

            with self.assertRaises(BackupError):
                load_backup_bundle(backup_file.read_bytes())

            with self.assertRaises(CommandError):
                call_command("restore_users_data", str(backup_file), stdout=StringIO())

    @override_settings(
        AWS_ENDPOINT_URL_S3="https://storage.example.neon.tech",
        NEON_PRIVATE_BUCKET="explorefunaab",
    )
    @patch("core.backups.get_neon_s3_client")
    def test_upload_s3_flag_uploads_to_private_bucket(self, mock_s3_factory):
        mock_client = MagicMock()
        mock_s3_factory.return_value = mock_client

        with tempfile.TemporaryDirectory() as tmpdir:
            out_path = Path(tmpdir) / "cloud.backup.json.gz"
            call_command(
                "backup_users_data",
                "--upload-s3",
                "--s3-key",
                "backups/test.backup.json.gz",
                "--output",
                str(out_path),
                stdout=StringIO(),
            )

        mock_client.put_object.assert_called_once()
        kwargs = mock_client.put_object.call_args.kwargs
        self.assertEqual(kwargs["Bucket"], "explorefunaab")
        self.assertEqual(kwargs["Key"], "backups/test.backup.json.gz")
        self.assertEqual(kwargs["ContentType"], "application/gzip")


class NeonAuthSqlBackupTests(TransactionTestCase):
    def setUp(self):
        self.college = College.objects.create(id="COLCOMPS", name="College of Computing Sciences")
        self.student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="student1@funaab.edu.ng",
            full_name="Adaeze Student",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
            college_id="COLCOMPS",
        )

    def test_neon_auth_round_trip_and_redaction_guard(self):
        uid = str(self.student.auth_user_id)
        acct_id = str(uuid.uuid4())
        now_iso = "2026-12-09T20:00:00+00:00"

        with connection.cursor() as cursor:
            _attach_sqlite_neon_auth(cursor)
            try:
                cursor.execute(
                    'INSERT INTO neon_auth."user" ("id","name","email","emailVerified","image","createdAt","updatedAt") '
                    "VALUES (%s,%s,%s,%s,%s,%s,%s)",
                    [uid, "Adaeze Student", "student1@funaab.edu.ng", 1, None, now_iso, now_iso],
                )
                cursor.execute(
                    'INSERT INTO neon_auth."account" ("id","accountId","providerId","userId","password","createdAt","updatedAt") '
                    "VALUES (%s,%s,%s,%s,%s,%s,%s)",
                    [acct_id, uid, "credential", uid, "scrypt$secret_hash", now_iso, now_iso],
                )
                cursor.execute(
                    'INSERT INTO neon_auth."session" ("id","expiresAt","token","userId") VALUES (%s,%s,%s,%s)',
                    [str(uuid.uuid4()), now_iso, "ephemeral_token", uid],
                )

                with tempfile.TemporaryDirectory() as tmpdir:
                    full_backup = Path(tmpdir) / "with_auth.backup.json"
                    redacted_backup = Path(tmpdir) / "redacted.backup.json"

                    call_command("backup_users_data", "--no-gzip", "--output", str(full_backup), stdout=StringIO())
                    call_command(
                        "backup_users_data",
                        "--no-gzip",
                        "--redact-credentials",
                        "--output",
                        str(redacted_backup),
                        stdout=StringIO(),
                    )

                    bundle = load_backup_bundle(full_backup.read_bytes())
                    self.assertTrue(bundle["neon_auth"]["present"])
                    self.assertNotIn("session", bundle["neon_auth"]["tables"])
                    self.assertEqual(
                        bundle["neon_auth"]["tables"]["account"]["rows"][0]["password"],
                        "scrypt$secret_hash",
                    )

                    redacted_bundle = load_backup_bundle(redacted_backup.read_bytes())
                    self.assertEqual(
                        redacted_bundle["neon_auth"]["tables"]["account"]["rows"][0]["password"],
                        "[REDACTED]",
                    )

                    with self.assertRaises(CommandError):
                        call_command("restore_users_data", str(redacted_backup), stdout=StringIO())

                    cursor.execute('DELETE FROM neon_auth."account"')
                    cursor.execute('DELETE FROM neon_auth."user"')
                    UserProfile.objects.all().delete()
                    College.objects.all().delete()

                    call_command("restore_users_data", str(full_backup), stdout=StringIO())
                    cursor.execute('SELECT "password" FROM neon_auth."account" WHERE "id" = %s', [acct_id])
                    self.assertEqual(cursor.fetchone()[0], "scrypt$secret_hash")
                    self.assertEqual(UserProfile.objects.count(), 1)
            finally:
                _detach_sqlite_neon_auth(cursor)

        with tempfile.TemporaryDirectory() as tmpdir:
            src_bundle_path = Path(tmpdir) / "without_target_schema.backup.json"
            with connection.cursor() as cursor:
                _attach_sqlite_neon_auth(cursor)
                try:
                    cursor.execute(
                        'INSERT INTO neon_auth."user" ("id","name","email","emailVerified","image","createdAt","updatedAt") '
                        "VALUES (%s,%s,%s,%s,%s,%s,%s)",
                        [uid, "Adaeze Student", "student1@funaab.edu.ng", 1, None, now_iso, now_iso],
                    )
                    call_command("backup_users_data", "--no-gzip", "--output", str(src_bundle_path), stdout=StringIO())
                finally:
                    _detach_sqlite_neon_auth(cursor)

            with self.assertRaises(CommandError):
                call_command(
                    "restore_users_data",
                    str(src_bundle_path),
                    "--neon-auth",
                    "strict",
                    stdout=StringIO(),
                )

            call_command(
                "restore_users_data",
                str(src_bundle_path),
                "--neon-auth",
                "auto",
                stdout=StringIO(),
            )


class CloudSyncAndAutoBackupTests(TransactionTestCase):
    def setUp(self):
        cache.clear()
        self.s3_objects = {}
        self.clock = 0

    def _make_fake_s3(self):
        test_case = self

        def put_object(*, Bucket, Key, Body, ContentType):
            test_case.clock += 1
            test_case.s3_objects[Key] = {
                "body": Body,
                "size": len(Body),
                "last_modified": datetime(2026, 12, 10, 5, min(test_case.clock, 59), 0, tzinfo=timezone.utc),
            }

        def list_objects_v2(*, Bucket, Prefix="", ContinuationToken=None):
            matching = [
                {
                    "Key": key,
                    "Size": item["size"],
                    "LastModified": item["last_modified"],
                }
                for key, item in test_case.s3_objects.items()
                if key.startswith(Prefix)
            ]
            return {"Contents": matching, "IsTruncated": False}

        def get_object(*, Bucket, Key):
            body_bytes = test_case.s3_objects[Key]["body"]
            body_mock = MagicMock()
            body_mock.read.return_value = body_bytes
            return {"Body": body_mock}

        client = MagicMock()
        client.put_object.side_effect = put_object
        client.list_objects_v2.side_effect = list_objects_v2
        client.get_object.side_effect = get_object
        return client

    @override_settings(
        AWS_ENDPOINT_URL_S3="https://storage.example.neon.tech",
        AWS_ACCESS_KEY_ID="test-access-key",
        AWS_SECRET_ACCESS_KEY="test-secret-key",
        NEON_PRIVATE_BUCKET="explorefunaab",
        AUTO_BACKUP_ENABLED=True,
        AUTO_BACKUP_DEBOUNCE_SECONDS=0,
        AUTO_BACKUP_COOLDOWN_SECONDS=0,
    )
    @patch("core.backups.get_neon_s3_client")
    @patch("core.auto_backup.threading.Thread")
    def test_profile_commit_triggers_cloud_sync_and_s3_restore(self, mock_thread_cls, mock_s3_factory):
        fake_client = self._make_fake_s3()
        mock_s3_factory.return_value = fake_client

        # Run worker inline when started by on_commit so SQLite test stays deterministic.
        def sync_thread(*, target, args=(), **kwargs):
            handle = MagicMock()
            handle.start.side_effect = lambda: target(*args)
            return handle

        mock_thread_cls.side_effect = sync_thread

        # Rolled-back writes must never trigger an auto-backup upload.
        with self.assertRaises(RuntimeError):
            with transaction.atomic():
                UserProfile.objects.create(
                    auth_user_id=uuid.uuid4(),
                    email="rolledback@funaab.edu.ng",
                    full_name="Rolled Back User",
                )
                raise RuntimeError("abort")
        self.assertEqual(self.s3_objects, {})

        # Committed write triggers rolling latest + today's daily snapshot cleanly.
        profile = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="freshuser@funaab.edu.ng",
            full_name="Fresh FUNAAB User",
        )
        today_key = f"backups/daily/explorefunaab-{datetime.now(timezone.utc).strftime('%Y-%m-%d')}.backup.json.gz"
        self.assertIn("backups/latest.backup.json.gz", self.s3_objects)
        self.assertIn(today_key, self.s3_objects)
        latest_calls_after_first = fake_client.put_object.call_count
        self.assertEqual(latest_calls_after_first, 2)

        # Second write same UTC day updates rolling latest without re-uploading daily snapshot.
        profile.bio = "Updated campus bio"
        profile.save(update_fields=["bio", "updated_at"])
        self.assertEqual(fake_client.put_object.call_count, 3)

        # Verify backup_status + restore_users_data --from-s3 latest work end to end.
        status_out = StringIO()
        call_command("backup_status", stdout=status_out)
        self.assertIn("backups/latest.backup.json.gz", status_out.getvalue())

        with suppress_auto_backup():
            UserProfile.objects.all().delete()
        with tempfile.TemporaryDirectory() as tmpdir:
            downloaded = Path(tmpdir) / "pulled.backup.json.gz"
            call_command(
                "restore_users_data",
                "--from-s3",
                "latest",
                "--save-local",
                str(downloaded),
                stdout=StringIO(),
            )
            self.assertTrue(downloaded.is_file())

        restored = UserProfile.objects.get(pk=profile.pk)
        self.assertEqual(restored.bio, "Updated campus bio")


class EdgeCacheAndHeadersTests(TestCase):
    def setUp(self):
        cache.clear()
        self.college = College.objects.create(id="COLCOMPS", name="College of Computing")

    def test_public_endpoints_emit_edge_cache_headers(self):
        endpoints = [
            "/api/v1/health/",
            "/api/v1/features/",
            "/api/v1/academics/colleges/",
            "/api/v1/academics/timetable/?college=COLCOMPS&department=Computer%20Science&level=200L",
            "/api/v1/places/",
            "/api/v1/events/",
            "/api/v1/announcements/",
            "/api/v1/marketplace/businesses/",
            "/api/v1/marketplace/products/",
            "/api/v1/marketplace/listings/",
        ]
        for url in endpoints:
            res = self.client.get(url)
            self.assertEqual(res.status_code, 200, url)
            cc = res.get("Cache-Control", "")
            self.assertIn("public", cc, url)
            self.assertIn("s-maxage=", cc, url)
            self.assertIn("stale-while-revalidate=", cc, url)

    def test_events_endpoint_excludes_past_event_date(self):
        from datetime import timedelta
        from django.utils import timezone

        today = timezone.localdate()
        CampusEvent.objects.create(
            title="Old Past Event",
            category="Academic",
            date_label="Past",
            event_date=today - timedelta(days=2),
            venue="ACAD",
        )
        CampusEvent.objects.create(
            title="Upcoming Campus Event",
            category="Academic",
            date_label="Next Week",
            event_date=today + timedelta(days=5),
            venue="Main Auditorium",
        )
        res = self.client.get("/api/v1/events/")
        self.assertEqual(res.status_code, 200)
        titles = [item["title"] for item in res.json()]
        self.assertNotIn("Old Past Event", titles)
        self.assertIn("Upcoming Campus Event", titles)

    def test_assistant_quota_enforces_burst_and_daily_limits(self):
        from unittest.mock import patch
        from rest_framework.test import APIClient

        user = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="quota@funaab.edu.ng",
            full_name="Quota Tester",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
        )
        api = APIClient()
        api.force_authenticate(user=user)
        with patch.dict("os.environ", {"AI_BURST_PER_MIN": "2", "AI_DAILY_USER_LIMIT": "5", "AI_DAILY_GLOBAL_LIMIT": "10"}):
            r1 = api.post("/api/v1/academics/assistant-quota/")
            self.assertEqual(r1.status_code, 200)
            self.assertTrue(r1.json()["allowed"])
            self.assertEqual(r1.json()["user_remaining"], 4)

            r2 = api.post("/api/v1/academics/assistant-quota/")
            self.assertEqual(r2.status_code, 200)

            r3 = api.post("/api/v1/academics/assistant-quota/")
            self.assertEqual(r3.status_code, 429)
            self.assertEqual(r3.json()["reason"], "burst")

    def test_public_reads_bypass_anon_throttle_burst(self):
        # Simulate Vercel Edge CDN / campus NAT burst beyond anon rate limit (180/min)
        for _ in range(190):
            res = self.client.get("/api/v1/marketplace/businesses/")
            self.assertEqual(res.status_code, 200)
        health = self.client.get("/api/v1/health/")
        self.assertEqual(health.status_code, 200)

    def test_marketplace_cache_refreshes_immediately_after_listing_create(self):
        from rest_framework.test import APIClient

        before = self.client.get("/api/v1/marketplace/listings/")
        self.assertEqual(before.status_code, 200)
        self.assertEqual(len(before.json()["results"]), 0)

        student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="seller@funaab.edu.ng",
            full_name="Student Seller",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
        )
        api = APIClient()
        api.force_authenticate(user=student)
        created = api.post(
            "/api/v1/marketplace/listings/",
            {
                "title": "Surge Check Study Lamp",
                "category": "Electronics",
                "price_kobo": 500000,
                "location": "Camp Gate",
                "phone": "08012345678",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)

        after = self.client.get("/api/v1/marketplace/listings/")
        self.assertEqual(after.status_code, 200)
        titles = [item["title"] for item in after.json()["results"]]
        self.assertIn("Surge Check Study Lamp", titles)

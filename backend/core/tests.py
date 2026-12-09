from datetime import datetime, timezone
from io import StringIO
import json
from pathlib import Path
import tempfile
from unittest.mock import MagicMock, patch
import uuid

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import connection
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

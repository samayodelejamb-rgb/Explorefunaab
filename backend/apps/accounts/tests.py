import datetime
from types import SimpleNamespace
import uuid
from unittest.mock import patch
from cryptography.hazmat.primitives.asymmetric import ed25519
from django.test import TestCase, override_settings
import jwt
from rest_framework.test import APIClient
from apps.academics.models import College, CourseMaterial, Department, TimetablePackage
from apps.accounts.models import UserProfile
from apps.marketplace.models import Business, Product, StudentListing


class ExploreFunaabBackendTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.colamrud = College.objects.create(id="COLAMRUD", name="College of Agric Management")
        self.coleng = College.objects.create(id="COLENG", name="College of Engineering")
        Department.objects.create(college=self.colamrud, name="Agricultural Economics")

        self.admin = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="admin@funaab.edu.ng",
            full_name="Yusuf Admin",
            role=UserProfile.Role.ADMIN,
            status=UserProfile.Status.ACTIVE,
        )
        self.student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="student@funaab.edu.ng",
            full_name="Kehinde Student",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
            college_id="COLAMRUD",
        )
        self.president = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="pres@funaab.edu.ng",
            full_name="Tunde President",
            role=UserProfile.Role.COLLEGE_PRESIDENT,
            status=UserProfile.Status.PENDING,
            college_id="COLAMRUD",
            position="President, COLAMRUD",
        )

    def test_ticketing_placeholder_returns_503(self):
        res = self.client.get("/api/v1/ticketing/tickets/")
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.data["error"]["code"], "FEATURE_DISABLED")

    def test_pending_president_cannot_publish_until_admin_approves(self):
        self.client.force_authenticate(user=self.president)
        payload = {
            "semester_label": "2026/2027 First Semester",
            "note": "Initial draft",
            "courses": [{"code": "AEC 301", "title": "Farm Mgmt", "units": 3, "lecturer": "Dr. A", "department": "Agricultural Economics"}],
            "timetable": [{"day": "Monday", "time": "9:00 - 11:00", "course": "AEC 301", "venue": "LT 1", "department": "Agricultural Economics"}],
        }
        res = self.client.post("/api/v1/academics/timetables/", payload, format="json")
        self.assertEqual(res.status_code, 403)

        # Admin approves president once
        self.client.force_authenticate(user=self.admin)
        approve_res = self.client.patch(
            f"/api/v1/admin/college-presidents/{self.president.id}/",
            {"status": "approved"},
            format="json",
        )
        self.assertEqual(approve_res.status_code, 200)

        # Approved president publishes directly — locked to COLAMRUD even if COLENG is passed
        self.president.refresh_from_db()
        self.client.force_authenticate(user=self.president)
        payload["college_id"] = "COLENG"
        pub_res = self.client.post("/api/v1/academics/timetables/", payload, format="json")
        self.assertEqual(pub_res.status_code, 201)
        self.assertEqual(pub_res.data["college_id"], "COLAMRUD")
        self.assertEqual(TimetablePackage.objects.filter(college_id="COLENG").count(), 0)

    def test_approved_course_rep_can_upload_material_for_own_cohort_only(self):
        rep = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="rep@funaab.edu.ng",
            full_name="Adebayo Rep",
            role=UserProfile.Role.COURSE_REP,
            status=UserProfile.Status.APPROVED,
            college_id="COLAMRUD",
            department="Agricultural Economics",
            level="300L",
        )
        # College Presidents no longer upload materials directly (403)
        self.president.status = UserProfile.Status.APPROVED
        self.president.save()
        self.client.force_authenticate(user=self.president)
        cp_res = self.client.post(
            "/api/v1/academics/materials/",
            {"course_code": "AEC 301", "course_title": "Farm Mgmt", "title": "Notes", "kind": "Lecture notes", "session": "2025/2026"},
            format="json",
        )
        self.assertEqual(cp_res.status_code, 403)

        # Approved Course Rep uploads strictly for their own cohort even if another college/level is passed
        self.client.force_authenticate(user=rep)
        res = self.client.post(
            "/api/v1/academics/materials/",
            {
                "college_id": "COLENG",
                "department": "Civil Engineering",
                "level": "500L",
                "course_code": "aec 301",
                "course_title": "Farm Management",
                "title": "Week 1 Lecture Notes",
                "kind": "Lecture notes",
                "session": "2025/2026",
                "format": "PDF",
                "size_label": "1.8 MB",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["college_id"], "COLAMRUD")
        self.assertEqual(res.data["department"], "Agricultural Economics")
        self.assertEqual(res.data["level"], "300L")
        self.assertEqual(res.data["course_code"], "AEC 301")
        self.assertTrue(CourseMaterial.objects.filter(college_id="COLAMRUD").exists())

    def test_neon_jwt_authentication_accepts_origin_issuer_and_provisions_profile(self):
        priv = ed25519.Ed25519PrivateKey.generate()
        pub = priv.public_key()
        auth_uid = str(uuid.uuid4())
        token = jwt.encode(
            {
                "sub": auth_uid,
                "email": "student2@funaab.edu.ng",
                "name": "Student Two",
                "iss": "https://example.neonauth.neon.tech",
                "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5),
            },
            priv,
            algorithm="EdDSA",
        )
        fake_jwks_client = SimpleNamespace(
            get_signing_key_from_jwt=lambda _tok: SimpleNamespace(key=pub)
        )
        with (
            override_settings(
                NEON_AUTH_JWKS_URL="https://example.neonauth.neon.tech/neondb/auth/.well-known/jwks.json",
                NEON_AUTH_ISSUER=[
                    "https://example.neonauth.neon.tech",
                    "https://example.neonauth.neon.tech/neondb/auth",
                ],
            ),
            patch("apps.accounts.authentication.get_jwks_client", return_value=fake_jwks_client),
        ):
            res = self.client.get("/api/v1/me/", HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["email"], "student2@funaab.edu.ng")
        self.assertTrue(UserProfile.objects.filter(auth_user_id=auth_uid).exists())

    def test_neon_jwt_authentication_returns_401_without_credentials_or_bad_issuer(self):
        unauth_res = self.client.get("/api/v1/me/")
        self.assertEqual(unauth_res.status_code, 401)

        priv = ed25519.Ed25519PrivateKey.generate()
        pub = priv.public_key()
        bad_token = jwt.encode(
            {
                "sub": str(uuid.uuid4()),
                "email": "bad@funaab.edu.ng",
                "iss": "https://attacker.example",
                "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=5),
            },
            priv,
            algorithm="EdDSA",
        )
        fake_jwks_client = SimpleNamespace(
            get_signing_key_from_jwt=lambda _tok: SimpleNamespace(key=pub)
        )
        with (
            override_settings(
                NEON_AUTH_JWKS_URL="https://example.neonauth.neon.tech/neondb/auth/.well-known/jwks.json",
                NEON_AUTH_ISSUER=["https://example.neonauth.neon.tech"],
            ),
            patch("apps.accounts.authentication.get_jwks_client", return_value=fake_jwks_client),
        ):
            bad_res = self.client.get("/api/v1/me/", HTTP_AUTHORIZATION=f"Bearer {bad_token}")
        self.assertEqual(bad_res.status_code, 401)

    def test_timetable_and_materials_are_scoped_by_department_and_level(self):
        self.president.status = UserProfile.Status.APPROVED
        self.president.save()
        self.client.force_authenticate(user=self.president)

        # Publish 300L package first, then 200L package separately — neither should erase the other
        pkg_300 = {
            "semester_label": "2026/2027 First Semester",
            "note": "300L schedule",
            "courses": [
                {"code": "AEC 301", "title": "Farm Management", "units": 3, "lecturer": "Prof. K", "department": "Agricultural Economics", "level": "300L"}
            ],
            "timetable": [
                {"day": "Monday", "time": "9:00 - 11:00", "course": "AEC 301", "venue": "LT 1", "department": "Agricultural Economics", "level": "300L"}
            ],
        }
        pkg_200 = {
            "semester_label": "2026/2027 First Semester",
            "note": "200L schedule",
            "courses": [
                {"code": "AEC 201", "title": "Intro Agric Economics", "units": 2, "lecturer": "Dr. B", "department": "Agricultural Economics", "level": "200L"}
            ],
            "timetable": [
                {"day": "Tuesday", "time": "11:00 - 1:00", "course": "AEC 201", "venue": "LT 2", "department": "Agricultural Economics", "level": "200L"}
            ],
        }
        self.assertEqual(self.client.post("/api/v1/academics/timetables/", pkg_300, format="json").status_code, 201)
        self.assertEqual(self.client.post("/api/v1/academics/timetables/", pkg_200, format="json").status_code, 201)

        res_300 = self.client.get(
            "/api/v1/academics/timetable/?college=COLAMRUD&department=Agricultural+Economics&level=300L"
        )
        res_200 = self.client.get(
            "/api/v1/academics/timetable/?college=COLAMRUD&department=Agricultural+Economics&level=200L"
        )
        self.assertEqual(res_300.status_code, 200)
        self.assertEqual([c["code"] for c in res_300.data["courses"]], ["AEC 301"])
        self.assertEqual([s["course"] for s in res_300.data["timetable"]], ["AEC 301"])
        self.assertEqual(res_200.status_code, 200)
        self.assertEqual([c["code"] for c in res_200.data["courses"]], ["AEC 201"])
        self.assertEqual([s["course"] for s in res_200.data["timetable"]], ["AEC 201"])

        # Approved 200L Course Rep uploads materials tagged to their own department and level
        rep_200 = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="rep200@funaab.edu.ng",
            full_name="200L Agric Rep",
            role=UserProfile.Role.COURSE_REP,
            status=UserProfile.Status.APPROVED,
            college_id="COLAMRUD",
            department="Agricultural Economics",
            level="200L",
        )
        self.client.force_authenticate(user=rep_200)
        m_200 = self.client.post(
            "/api/v1/academics/materials/",
            {
                "course_code": "AEC 201",
                "course_title": "Intro Agric Economics",
                "title": "200L Week 1 Notes",
                "kind": "Lecture notes",
                "session": "2025/2026",
            },
            format="json",
        )
        self.assertEqual(m_200.status_code, 201)
        self.assertEqual(m_200.data["department"], "Agricultural Economics")
        self.assertEqual(m_200.data["level"], "200L")

        filtered = self.client.get("/api/v1/academics/materials/?department=Agricultural+Economics&level=200L")
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual([m["course_code"] for m in filtered.data["results"]], ["AEC 201"])

    def test_course_material_upload_with_file_key_verifies_inline(self):
        rep_300 = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="rep300@funaab.edu.ng",
            full_name="300L Agric Rep",
            role=UserProfile.Role.COURSE_REP,
            status=UserProfile.Status.APPROVED,
            college_id="COLAMRUD",
            department="Agricultural Economics",
            level="300L",
        )
        self.client.force_authenticate(user=rep_300)

        with (
            override_settings(AWS_ENDPOINT_URL_S3="https://storage.example"),
            patch("apps.academics.views.verify_uploaded_material") as mock_verify,
        ):
            res = self.client.post(
                "/api/v1/academics/materials/",
                {
                    "department": "Agricultural Economics",
                    "level": "300L",
                    "course_code": "AEC 301",
                    "course_title": "Farm Management",
                    "title": "Uploaded Lecture PDF",
                    "kind": "Lecture notes",
                    "session": "2025/2026",
                    "file_key": "materials/COLAMRUD/AEC301/test.pdf",
                    "format": "PDF",
                },
                format="json",
            )
        self.assertEqual(res.status_code, 201)
        mock_verify.assert_called_once()

    def test_business_portal_requires_approval_and_isolates_products(self):
        biz_owner = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="vendor1@funaab.edu.ng",
            full_name="Boripe's Kitchen",
            role=UserProfile.Role.BUSINESS,
            status=UserProfile.Status.PENDING,
        )
        other_owner = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="vendor2@funaab.edu.ng",
            full_name="Suya King",
            role=UserProfile.Role.BUSINESS,
            status=UserProfile.Status.APPROVED,
        )
        biz1 = Business.objects.create(
            owner=biz_owner,
            name="Boripe's Kitchen",
            category="Food",
            phone="08030001111",
            location="Camp Gate",
            status=Business.Status.PENDING,
        )
        biz2 = Business.objects.create(
            owner=other_owner,
            name="Suya King",
            category="Food",
            phone="08030002222",
            location="Behind SUB",
            status=Business.Status.APPROVED,
            verified=True,
        )
        other_product = Product.objects.create(business=biz2, name="Beef Suya", price_kobo=150000, stock_quantity=12)

        # Pending owner is blocked (403)
        self.client.force_authenticate(user=biz_owner)
        self.assertEqual(self.client.get("/api/v1/business/profile/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/business/products/").status_code, 403)

        # Admin approves Boripe's Kitchen
        self.client.force_authenticate(user=self.admin)
        approve = self.client.patch(f"/api/v1/admin/businesses/{biz1.id}/", {"status": "approved"}, format="json")
        self.assertEqual(approve.status_code, 200)

        # Approved owner updates profile, adds 2 products (1 paused), and cannot edit Suya King's product
        biz_owner.refresh_from_db()
        self.client.force_authenticate(user=biz_owner)
        prof_patch = self.client.patch(
            "/api/v1/business/profile/",
            {"description": "Hot jollof & small chops", "is_open": False, "hours": "9:00 AM - 9:00 PM"},
            format="json",
        )
        self.assertEqual(prof_patch.status_code, 200)
        self.assertFalse(prof_patch.data["is_open"])

        p1 = self.client.post(
            "/api/v1/business/products/",
            {"name": "Jollof Rice Bowl", "category": "Mains", "price_kobo": 250000, "stock_quantity": 20, "is_available": True},
            format="json",
        )
        p2 = self.client.post(
            "/api/v1/business/products/",
            {"name": "Sold Out Tray", "category": "Trays", "price_kobo": 800000, "stock_quantity": 0, "is_available": False},
            format="json",
        )
        self.assertEqual(p1.status_code, 201)
        self.assertEqual(p2.status_code, 201)

        # Cross-vendor isolation check
        self.assertEqual(
            self.client.patch(f"/api/v1/business/products/{other_product.id}/", {"price_kobo": 100}, format="json").status_code,
            404,
        )

        # Public marketplace detail returns only available products for the approved store
        self.client.force_authenticate(user=None)
        detail = self.client.get(f"/api/v1/marketplace/businesses/{biz1.id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data["description"], "Hot jollof & small chops")
        self.assertEqual([p["name"] for p in detail.data["products"]], ["Jollof Rice Bowl"])

    def test_jwks_client_error_returns_401_json_not_500(self):
        with override_settings(NEON_AUTH_JWKS_URL="https://example.invalid/.well-known/jwks.json"):
            with patch("apps.accounts.authentication.get_jwks_client") as mock_get_client:
                mock_get_client.return_value.get_signing_key_from_jwt.side_effect = jwt.PyJWKClientConnectionError(
                    "Fail to fetch data from the url"
                )
                res = self.client.get("/api/v1/me/", HTTP_AUTHORIZATION="Bearer dummy.jwt.token")
        self.assertEqual(res.status_code, 401)
        self.assertFalse(res.data["success"])
        self.assertIn("Authentication verification error", res.data["error"]["message"])

    def test_profile_patch_updates_student_fields_and_syncs_listings(self):
        listing = StudentListing.objects.create(
            seller=self.student,
            seller_name=self.student.full_name,
            title="Engineering Calculator",
            price_kobo=450000,
        )
        self.client.force_authenticate(user=self.student)
        res = self.client.patch(
            "/api/v1/me/",
            {
                "full_name": "Kehinde O. Adewale",
                "college_id": "COLENG",
                "department": "Civil Engineering",
                "level": "400L",
                "phone": "0803 555 0199",
                "bio": "400L Civil Eng student around Camp",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["full_name"], "Kehinde O. Adewale")
        self.assertEqual(res.data["college_id"], "COLENG")
        self.assertEqual(res.data["department"], "Civil Engineering")
        self.assertEqual(res.data["level"], "400L")
        self.assertEqual(res.data["phone"], "0803 555 0199")
        self.assertEqual(res.data["bio"], "400L Civil Eng student around Camp")
        listing.refresh_from_db()
        self.assertEqual(listing.seller_name, "Kehinde O. Adewale")

        bad_blank = self.client.patch("/api/v1/me/", {"full_name": "   "}, format="json")
        self.assertEqual(bad_blank.status_code, 400)

        bad_col = self.client.patch("/api/v1/me/", {"college_id": "UNKNOWN"}, format="json")
        self.assertEqual(bad_col.status_code, 400)

    def test_approved_president_college_stays_locked_on_profile_patch(self):
        self.president.status = UserProfile.Status.APPROVED
        self.president.save()
        self.client.force_authenticate(user=self.president)
        res = self.client.patch(
            "/api/v1/me/",
            {"full_name": "Tunde Updated", "college_id": "COLENG", "bio": "COLAMRUD Lead"},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["full_name"], "Tunde Updated")
        self.assertEqual(res.data["college_id"], "COLAMRUD")
        self.assertEqual(res.data["bio"], "COLAMRUD Lead")

    def test_course_rep_apply_cp_governance_replace_and_class_updates(self):
        self.president.status = UserProfile.Status.APPROVED
        self.president.save()

        # Student 1 applies as 300L Agricultural Economics Course Rep
        self.client.force_authenticate(user=self.student)
        apply1 = self.client.post(
            "/api/v1/course-reps/apply/",
            {"full_name": "First Rep", "college_id": "COLAMRUD", "department": "Agricultural Economics", "level": "300L"},
            format="json",
        )
        self.assertEqual(apply1.status_code, 200)
        self.assertEqual(apply1.data["role"], "course_rep")
        self.assertEqual(apply1.data["status"], "pending")

        # Pending rep cannot parse or publish class updates yet
        self.assertEqual(
            self.client.post("/api/v1/academics/class-updates/parse/", {"raw_text": "No AEC 301 today"}, format="json").status_code,
            403,
        )

        # College President approves Student 1
        self.client.force_authenticate(user=self.president)
        approve1 = self.client.patch(
            f"/api/v1/college-president/course-reps/{self.student.id}/",
            {"action": "approve"},
            format="json",
        )
        self.assertEqual(approve1.status_code, 200)
        self.assertEqual(approve1.data["status"], "approved")

        # Cohort status shows Verified Rep
        self.client.force_authenticate(user=None)
        cohort = self.client.get(
            "/api/v1/academics/cohort-rep/?college_id=COLAMRUD&department=Agricultural+Economics&level=300L"
        )
        self.assertEqual(cohort.status_code, 200)
        self.assertTrue(cohort.data["has_rep"])
        self.assertEqual(cohort.data["rep_name"], "First Rep")

        # Approved Rep parses + publishes a Text-to-Template ClassUpdate (high confidence -> no review needed)
        self.student.refresh_from_db()
        self.client.force_authenticate(user=self.student)
        parsed = self.client.post(
            "/api/v1/academics/class-updates/parse/",
            {"raw_text": "Guys AEC 301 moved to MP 01 by 2pm tomorrow, bring your note"},
            format="json",
        )
        self.assertEqual(parsed.status_code, 200)
        self.assertEqual(parsed.data["course_code"], "AEC 301")
        self.assertEqual(parsed.data["status_type"], "moved")
        self.assertEqual(parsed.data["new_venue"], "MP 01")
        self.assertEqual(parsed.data["expiry_scope"], "tomorrow")
        self.assertFalse(parsed.data["needs_review"])
        self.assertEqual(parsed.data["confidence"], "high")
        self.assertTrue(parsed.data["note"].startswith("AEC 301"))

        # Ambiguous deadline wording should flag needs_review=True so rep confirms context
        ambiguous = self.client.post(
            "/api/v1/academics/class-updates/parse/",
            {"raw_text": "Submit AEC 301 assignment before 2pm, class might hold later"},
            format="json",
        )
        self.assertEqual(ambiguous.status_code, 200)
        self.assertTrue(ambiguous.data["needs_review"])

        created = self.client.post("/api/v1/academics/class-updates/", parsed.data, format="json")
        self.assertEqual(created.status_code, 201)
        update_id = created.data["id"]

        # College President can delete via 1-tap kill-switch
        self.client.force_authenticate(user=self.president)
        killed = self.client.delete(f"/api/v1/academics/class-updates/{update_id}/")
        self.assertEqual(killed.status_code, 204)

        # Student 2 applies for the same (COLAMRUD, Agricultural Economics, 300L) slot and CP approves & replaces Student 1
        student2 = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="rep2@funaab.edu.ng",
            full_name="Second Rep",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
        )
        self.client.force_authenticate(user=student2)
        self.assertEqual(
            self.client.post(
                "/api/v1/course-reps/apply/",
                {"college_id": "COLAMRUD", "department": "Agricultural Economics", "level": "300L"},
                format="json",
            ).status_code,
            200,
        )
        self.client.force_authenticate(user=self.president)
        self.assertEqual(
            self.client.patch(
                f"/api/v1/college-president/course-reps/{student2.id}/",
                {"action": "approve"},
                format="json",
            ).status_code,
            200,
        )
        self.student.refresh_from_db()
        student2.refresh_from_db()
        self.assertEqual(self.student.role, UserProfile.Role.STUDENT)
        self.assertEqual(student2.role, UserProfile.Role.COURSE_REP)
        self.assertEqual(student2.status, UserProfile.Status.APPROVED)

    def test_web_push_subscribe_vapid_and_cohort_dispatch(self):
        import base64
        import os
        from cryptography.hazmat.primitives.asymmetric import ec
        from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

        # VAPID key endpoint works out of the box without manual env setup
        key_res = self.client.get("/api/v1/notifications/vapid-key/")
        self.assertEqual(key_res.status_code, 200)
        self.assertTrue(len(key_res.data["public_key"]) >= 80)

        # Student subscribes with real-format ECDH P-256 mobile Web Push credentials
        self.student.college_id = "COLAMRUD"
        self.student.department = "Agricultural Economics"
        self.student.level = "300L"
        self.student.save()

        client_pub = ec.generate_private_key(ec.SECP256R1()).public_key().public_bytes(
            Encoding.X962, PublicFormat.UncompressedPoint
        )
        p256dh = base64.urlsafe_b64encode(client_pub).rstrip(b"=").decode("ascii")
        auth_secret = base64.urlsafe_b64encode(os.urandom(16)).rstrip(b"=").decode("ascii")

        self.client.force_authenticate(user=self.student)
        sub_res = self.client.post(
            "/api/v1/notifications/subscribe/",
            {
                "endpoint": "https://fcm.googleapis.com/fcm/send/test-device-1",
                "p256dh": p256dh,
                "auth": auth_secret,
            },
            format="json",
        )
        self.assertEqual(sub_res.status_code, 200)

        # Approved Course Rep in the same cohort posts a ClassUpdate -> runs full real pywebpush encryption + VAPID signing
        rep = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="pushrep@funaab.edu.ng",
            full_name="Push Rep",
            role=UserProfile.Role.COURSE_REP,
            status=UserProfile.Status.APPROVED,
            college_id="COLAMRUD",
            department="Agricultural Economics",
            level="300L",
        )
        self.client.force_authenticate(user=rep)
        fake_resp = SimpleNamespace(status_code=201, reason="Created", text="", headers={})
        with (
            patch("requests.post", return_value=fake_resp) as mock_http_post,
            self.captureOnCommitCallbacks(execute=True),
        ):
            post_res = self.client.post(
                "/api/v1/academics/class-updates/",
                {
                    "course_code": "AEC 301",
                    "status_type": "moved",
                    "expiry_scope": "today",
                    "new_venue": "MP 01",
                    "new_time": "2:00 PM",
                    "note": "AEC 301 moved to MP 01 at 2:00 PM.",
                },
                format="json",
            )
            self.assertEqual(post_res.status_code, 201)
        mock_http_post.assert_called_once()
        sent_headers = mock_http_post.call_args.kwargs.get("headers", {})
        self.assertIn("authorization", {k.lower() for k in sent_headers.keys()})

        # Student can unsubscribe cleanly
        self.client.force_authenticate(user=self.student)
        unsub = self.client.post(
            "/api/v1/notifications/unsubscribe/",
            {"endpoint": "https://fcm.googleapis.com/fcm/send/test-device-1"},
            format="json",
        )
        self.assertEqual(unsub.status_code, 200)

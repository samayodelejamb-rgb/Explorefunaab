import io
import uuid
from unittest.mock import MagicMock, patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.academics.models import College, Course, CourseMaterial, TimetablePackage, TimetableSlot
from apps.accounts.models import UserProfile


def _build_minimal_pdf_bytes(text: str) -> bytes:
    """Create a valid single-page uncompressed PDF containing searchable text."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT\n/F1 12 Tf\n72 720 Td\n({escaped}) Tj\nET\n".encode("latin-1")
    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n",
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        f"5 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("latin-1") + stream + b"endstream\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1"))
    for off in offsets:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("latin-1")
    )
    return bytes(out)


class AcademicsAssistantTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.college = College.objects.create(id="COLCOMPS", name="College of Computing Sciences")
        self.student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="student@funaab.edu.ng",
            full_name="Tolu Student",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
            college_id="COLCOMPS",
            department="Computer Science",
            level="300",
        )
        self.pkg = TimetablePackage.objects.create(
            college=self.college,
            semester_label="Harmattan 2026",
            author=self.student,
            author_name="COLCOMPS Rep",
        )
        Course.objects.create(
            package=self.pkg,
            code="CSC 301",
            title="Data Structures & Algorithms",
            units=3,
            lecturer="Dr. Adewale",
            department="Computer Science",
            level="300",
        )
        TimetableSlot.objects.create(
            package=self.pkg,
            day="Monday",
            time="8:00 AM - 10:00 AM",
            course="CSC 301",
            venue="COLCOMPS Auditorium",
            department="Computer Science",
            level="300",
        )
        self.material = CourseMaterial.objects.create(
            college=self.college,
            department="Computer Science",
            level="300",
            course_code="CSC 301",
            course_title="Data Structures & Algorithms",
            title="Dijkstra Shortest Path Notes",
            kind=CourseMaterial.Kind.LECTURE_NOTES,
            session="2025/2026",
            file_key="materials/COLCOMPS/CSC301/notes.pdf",
            format="PDF",
            uploaded_by="COLCOMPS Rep",
            scan_status=CourseMaterial.ScanStatus.CLEAN,
        )

    def test_assistant_endpoints_require_authentication(self):
        self.assertEqual(self.client.get("/api/v1/academics/assistant-context/").status_code, 401)
        self.assertEqual(
            self.client.get(f"/api/v1/academics/materials/{self.material.id}/extract/").status_code,
            401,
        )

    @override_settings(
        AWS_ENDPOINT_URL_S3="https://storage.example.neon.tech",
        NEON_PRIVATE_BUCKET="explorefunaab",
    )
    @patch("apps.academics.assistant.get_neon_s3_client")
    def test_extract_material_parses_pdf_and_caches(self, mock_s3_factory):
        pdf_bytes = _build_minimal_pdf_bytes(
            "Binary trees and Dijkstra shortest path complexity O(E log V) in CSC 301."
        )
        fake_client = MagicMock()
        fake_client.get_object.return_value = {"Body": io.BytesIO(pdf_bytes)}
        mock_s3_factory.return_value = fake_client

        self.client.force_authenticate(user=self.student)
        res = self.client.get(
            f"/api/v1/academics/materials/{self.material.id}/extract/",
            {"q": "Dijkstra"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["source"], "pdf")
        self.assertEqual(res.data["total_pages"], 1)
        self.assertIn("Dijkstra shortest path", res.data["excerpt"])
        fake_client.get_object.assert_called_once()

        # Second query hits cache instead of fetching S3 again.
        res2 = self.client.get(
            f"/api/v1/academics/materials/{self.material.id}/extract/",
            {"q": "Binary trees"},
        )
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(fake_client.get_object.call_count, 1)

        # Assistant context combines student timetable and material match.
        ctx_res = self.client.get("/api/v1/academics/assistant-context/", {"q": "CSC 301"})
        self.assertEqual(ctx_res.status_code, 200)
        self.assertEqual(ctx_res.data["profile"]["college_id"], "COLCOMPS")
        self.assertEqual(len(ctx_res.data["timetable"]["courses"]), 1)
        self.assertEqual(len(ctx_res.data["materials"]), 1)
        self.assertIn("Dijkstra shortest path", ctx_res.data["materials"][0]["excerpt"])

        # Stop-words like "for" must not match unrelated courses containing "for".
        miss_res = self.client.get("/api/v1/academics/assistant-context/", {"q": "find notes for MTH 999"})
        self.assertEqual(miss_res.status_code, 200)
        self.assertEqual(miss_res.data["materials"], [])

        # Generic course-matching prompt with punctuation falls back cleanly to student's scoped materials.
        generic_res = self.client.get(
            "/api/v1/academics/assistant-context/",
            {"q": "Find lecture notes and past questions matching my courses."},
        )
        self.assertEqual(generic_res.status_code, 200)
        self.assertEqual(len(generic_res.data["materials"]), 1)
        self.assertEqual(generic_res.data["materials"][0]["course_code"], "CSC 301")

    def test_assistant_threads_require_auth_and_isolate_per_user(self):
        thread_id = str(uuid.uuid4())
        self.assertEqual(self.client.get("/api/v1/academics/assistant-threads/").status_code, 401)

        self.client.force_authenticate(user=self.student)
        messages_payload = [
            {"id": "m1", "role": "user", "parts": [{"type": "text", "text": "Where is JAO 2?"}]},
            {"id": "m2", "role": "assistant", "parts": [{"type": "text", "text": "Alight at JAO / Library Axis."}]},
        ]
        put_res = self.client.put(
            f"/api/v1/academics/assistant-threads/{thread_id}/",
            {"messages": messages_payload},
            format="json",
        )
        self.assertEqual(put_res.status_code, 201)
        self.assertEqual(put_res.data["title"], "Where is JAO 2?")
        self.assertEqual(len(put_res.data["messages"]), 2)

        list_res = self.client.get("/api/v1/academics/assistant-threads/", {"include_latest": "1"})
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.data["threads"]), 1)
        self.assertEqual(list_res.data["active_thread"]["id"], thread_id)

        # Another student cannot read, overwrite, or delete someone else's thread UUID.
        other_student = UserProfile.objects.create(
            auth_user_id=uuid.uuid4(),
            email="other@funaab.edu.ng",
            full_name="Other Student",
            role=UserProfile.Role.STUDENT,
            status=UserProfile.Status.ACTIVE,
        )
        self.client.force_authenticate(user=other_student)
        self.assertEqual(
            self.client.get(f"/api/v1/academics/assistant-threads/{thread_id}/").status_code,
            404,
        )
        self.assertEqual(
            self.client.put(
                f"/api/v1/academics/assistant-threads/{thread_id}/",
                {"messages": []},
                format="json",
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.delete(f"/api/v1/academics/assistant-threads/{thread_id}/").status_code,
            404,
        )

        # Original owner can delete cleanly.
        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.delete(f"/api/v1/academics/assistant-threads/{thread_id}/").status_code,
            204,
        )
        after_res = self.client.get("/api/v1/academics/assistant-threads/", {"include_latest": "1"})
        self.assertEqual(after_res.data["threads"], [])
        self.assertIsNone(after_res.data["active_thread"])

    def test_master_timtec_endpoint_returns_enriched_slots_and_venues(self):
        self.client.force_authenticate(user=None)
        res = self.client.get("/api/v1/academics/timtec/", {"q": "CSC 209"})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["version"], "4.0")
        self.assertEqual(res.data["semester_label"], "2026/2027 First Semester")
        self.assertGreaterEqual(res.data["total_slots"], 1300)
        self.assertEqual(res.data["slots"][0]["course"], "CSC 209")
        self.assertEqual(res.data["slots"][0]["venue"], "MP 02")
        self.assertEqual(res.data["slots"][0]["venue_meta"]["capacity"], 400)
        self.assertIn("Oyebade Lipede", res.data["slots"][0]["venue_meta"]["building"])

        r205_res = self.client.get("/api/v1/academics/timtec/", {"venue": "R 205", "limit": 5})
        self.assertEqual(r205_res.status_code, 200)
        self.assertGreaterEqual(len(r205_res.data["slots"]), 1)
        self.assertEqual(r205_res.data["slots"][0]["venue_meta"]["building"], "COLPLANT")
        self.assertEqual(r205_res.data["slots"][0]["venue_meta"]["floor"], "1st Floor")

        unspaced_res = self.client.get("/api/v1/academics/timtec/", {"q": "Gns111"})
        self.assertEqual(unspaced_res.status_code, 200)
        self.assertGreaterEqual(len(unspaced_res.data["slots"]), 1)
        self.assertEqual(unspaced_res.data["slots"][0]["course"], "GNS 111")

    def test_department_curriculum_sorting_across_colleges(self):
        from collections import defaultdict
        from apps.academics.timtec import (
            FUNAAB_COLLEGES,
            build_college_timetable_rows,
            enrich_venue_info,
            get_timtec_data,
        )

        data = get_timtec_data()
        for slot in data["slots"]:
            self.assertIsNotNone(enrich_venue_info(slot["venue"]), f"Missing venue metadata: {slot['venue']}")

        rows_by_col = build_college_timetable_rows(FUNAAB_COLLEGES)

        def courses_for(col_id, dept, lvl):
            return {r[2] for r in rows_by_col[col_id] if r[0] == dept and r[1] == lvl}

        # Non-life-science cohorts must never receive BIO 101/103/107 or PCP 191
        csc_100 = courses_for("COLCOMPS", "Computer Science", "100L")
        self.assertIn("CSC 101/COS 101", csc_100)
        self.assertTrue(all(not c.startswith(("BIO ", "PCP ")) for c in csc_100))

        mce_100 = courses_for("COLENG", "Mechanical Engineering", "100L")
        self.assertIn("MEE 101", mce_100)
        self.assertTrue(all(not c.startswith(("BIO ", "PCP ")) for c in mce_100))

        # Computing 200L gets CCMAS shared core + department specialization
        csc_200 = courses_for("COLCOMPS", "Computer Science", "200L")
        self.assertTrue({"COS 201", "CSC 209", "IFT 211", "SEN 201"}.issubset(csc_200))
        cyb_200 = courses_for("COLCOMPS", "Cyber Security and Data Science", "200L")
        self.assertTrue({"COS 201", "CYB 201", "DTS 203", "SEN 201"}.issubset(cyb_200))
        self.assertNotIn("CSC 209", cyb_200)

        # Same department at different levels sees distinct level-appropriate courses
        csc_300 = courses_for("COLCOMPS", "Computer Science", "300L")
        self.assertTrue(csc_100.isdisjoint(csc_200))
        self.assertTrue(csc_200.isdisjoint(csc_300))

        # Mechatronics 300L receives hybrid ELE + MCE courses (no empty 300L)
        mte_300 = courses_for("COLENG", "Mechatronics Engineering", "300L")
        self.assertGreaterEqual(len(mte_300), 10)
        self.assertIn("ELE 301", mte_300)
        self.assertIn("MCE 321", mte_300)

        # Soil Science 300L gets B.Agric common core courses
        sos_300 = courses_for("COLPLANT", "Soil Science and Land Management", "300L")
        self.assertGreaterEqual(len(sos_300), 10)
        self.assertIn("AEM 301", sos_300)

        # Geology 200L takes Earth/Physical Sciences instead of Agriculture
        gly_200 = courses_for("COLERM", "Geology", "200L")
        self.assertIn("GLY 201", gly_200)
        self.assertTrue(all(not c.startswith("AGR ") for c in gly_200))

        # COLVET covers full DVM schedule across 100L-600L without 300L/600L gaps
        for lvl in ("100L", "200L", "300L", "400L", "500L", "600L"):
            self.assertGreaterEqual(len(courses_for("COLVET", "Veterinary Medicine", lvl)), 6)

        # Biochemistry 200L includes Chemistry & Microbiology crossovers
        bch_200 = courses_for("COLBIOS", "Biochemistry", "200L")
        self.assertTrue({"BCH 201", "CHM 211", "MCB 201"}.issubset(bch_200))

        # Animal Nutrition does not receive Hospitality courses
        ann_200 = courses_for("COLANIM", "Animal Nutrition", "200L")
        self.assertNotIn("HLM 201", ann_200)

        # Ensure 100L 11 AM - 2 PM labs never collide inside any department
        for col_id, _cname, depts in FUNAAB_COLLEGES:
            for dept in depts:
                slots_11_2 = defaultdict(list)
                for r in rows_by_col[col_id]:
                    if r[0] == dept and r[1] == "100L" and r[7] == "11:00 AM - 2:00 PM":
                        slots_11_2[r[6]].append(r[2])
                for day, day_courses in slots_11_2.items():
                    self.assertLessEqual(len(set(day_courses)), 1, f"Lab clash in {col_id}/{dept} on {day}: {day_courses}")

        # Verify ActiveTimetableView resolves identically with ?level=200 and ?level=200L
        from django.core.management import call_command
        call_command("seed_funaab", "--timetables-only")
        res_l = self.client.get("/api/v1/academics/timetable/", {"college": "COLCOMPS", "department": "Computer Science", "level": "200L"})
        res_plain = self.client.get("/api/v1/academics/timetable/", {"college": "COLCOMPS", "department": "Computer Science", "level": "200"})
        self.assertEqual(res_l.status_code, 200)
        self.assertEqual(res_plain.status_code, 200)
        self.assertGreaterEqual(len(res_l.data["timetable"]), 20)
        self.assertEqual(len(res_l.data["timetable"]), len(res_plain.data["timetable"]))

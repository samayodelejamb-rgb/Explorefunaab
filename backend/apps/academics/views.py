import os
import re
from zoneinfo import ZoneInfo
from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.models import UserProfile
from apps.accounts.permissions import (
    IsApprovedCollegePresidentOrAdmin,
    IsApprovedCourseRep,
    IsApprovedCourseRepOrCollegeModerator,
)
from apps.accounts.push import send_cohort_push
from apps.academics.assistant import extract_material_content
from apps.academics.models import (
    AssistantThread,
    ClassUpdate,
    College,
    Course,
    CourseMaterial,
    TimetablePackage,
    TimetableSlot,
)
from apps.academics.parser import compute_expiry_datetime, parse_class_update_text
from apps.academics.timtec import search_master_timetable
from apps.academics.serializers import (
    AssistantThreadDetailSerializer,
    AssistantThreadSummarySerializer,
    ClassUpdateParseSerializer,
    ClassUpdateSerializer,
    CollegeSerializer,
    CourseMaterialSerializer,
    MaterialUploadUrlSerializer,
    TimetablePackageSerializer,
    TimetablePublishSerializer,
    derive_thread_title,
    normalize_level,
)
from apps.academics.tasks import verify_uploaded_material
from core.audit import record_audit_log
from core.cache import PublicCacheMixin, hot_delete, hot_get, hot_set
from core.storage import ALLOWED_MATERIAL_MIME_TYPES, generate_presigned_download, generate_presigned_upload


MAX_MATERIAL_BYTES = 25 * 1024 * 1024  # 25 MB


class CollegeListView(PublicCacheMixin, generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CollegeSerializer
    pagination_class = None
    cache_max_age = 300
    cache_s_maxage = 3600
    cache_swr = 86400

    def list(self, request, *args, **kwargs):
        cached = hot_get("academics:colleges", hot_ttl=300)
        if cached is not None:
            return Response(cached)
        data = CollegeSerializer(College.objects.prefetch_related("departments").all(), many=True).data
        hot_set("academics:colleges", data, hot_ttl=300, db_ttl=3600)
        return Response(data)


def _row_matches_scope(row: dict, department: str, level: str) -> bool:
    if department and (row.get("department") or "").strip().lower() != department.lower():
        return False
    target_level = normalize_level(level)
    if target_level:
        row_level = normalize_level(row.get("level") or "")
        if row_level and row_level != target_level:
            return False
    return True


def _resolve_active_timetable(college_id: str, department: str = "", level: str = "") -> dict:
    clean_college = (college_id or "COLAMRUD").strip().upper()
    clean_dept = (department or "").strip()
    clean_level = normalize_level(level)

    cache_key = f"academics:timetables:{clean_college}"
    packages = hot_get(cache_key, hot_ttl=20)
    if packages is None:
        qs = (
            TimetablePackage.objects.filter(college_id=clean_college, is_published=True)
            .prefetch_related("courses", "timetable")[:25]
        )
        packages = TimetablePackageSerializer(qs, many=True).data
        hot_set(cache_key, packages, hot_ttl=20, db_ttl=1800)

    if not packages:
        return {"package": None, "courses": [], "timetable": []}

    selected = None
    if clean_dept or clean_level:
        for pkg in packages:
            if any(_row_matches_scope(c, clean_dept, clean_level) for c in pkg["courses"]) or any(
                _row_matches_scope(s, clean_dept, clean_level) for s in pkg["timetable"]
            ):
                selected = pkg
                break
    else:
        selected = packages[0]

    if not selected:
        return {"package": None, "courses": [], "timetable": []}

    courses = [c for c in selected["courses"] if _row_matches_scope(c, clean_dept, clean_level)]
    slots = [s for s in selected["timetable"] if _row_matches_scope(s, clean_dept, clean_level)]
    return {
        "package": {
            "id": selected["id"],
            "college_id": selected["college_id"],
            "semester_label": selected["semester_label"],
            "note": selected["note"],
            "author_name": selected["author_name"],
            "author_role": selected["author_role"],
            "published_at": selected["published_at"],
        },
        "courses": courses,
        "timetable": slots,
    }


class ActiveTimetableView(PublicCacheMixin, APIView):
    """Returns the newest published timetable package for a college (optionally filtered by department and level)."""

    permission_classes = [AllowAny]
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get(self, request):
        college_id = request.query_params.get("college") or "COLAMRUD"
        department = request.query_params.get("department") or ""
        level = request.query_params.get("level") or ""
        return Response(_resolve_active_timetable(college_id, department, level))


class MasterTimetableView(PublicCacheMixin, APIView):
    """Searchable official 2026/2027 First Semester TIMTEC v4.0 timetable and venue directory."""

    permission_classes = [AllowAny]
    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get(self, request):
        try:
            limit = int(request.query_params.get("limit") or 40)
        except (TypeError, ValueError):
            limit = 40
        limit = max(1, min(limit, 250))

        return Response(
            search_master_timetable(
                query=request.query_params.get("q") or "",
                day=request.query_params.get("day") or "",
                level=request.query_params.get("level") or "",
                college=request.query_params.get("college") or "",
                venue=request.query_params.get("venue") or "",
                limit=limit,
            )
        )


class TimetablePublishListView(PublicCacheMixin, generics.ListCreateAPIView):
    """List published packages or publish a new package (Admin or approved College President)."""

    serializer_class = TimetablePackageSerializer
    cache_max_age = 15
    cache_s_maxage = 120
    cache_swr = 900

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsApprovedCourseRepOrCollegeModerator()]
        return [AllowAny()]

    def get_queryset(self):
        qs = TimetablePackage.objects.filter(is_published=True).prefetch_related("courses", "timetable")
        college = self.request.query_params.get("college")
        if college:
            qs = qs.filter(college_id=college.strip().upper())
        return qs

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = TimetablePublishSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user
        # Scope Course Reps strictly to their (college, department, level) and College Presidents to their college
        if user.role == UserProfile.Role.COURSE_REP:
            college_id = user.college_id
            author_role = "Course Rep"
        elif user.role == UserProfile.Role.COLLEGE_PRESIDENT:
            college_id = user.college_id
            author_role = "College President"
        else:
            college_id = (data.get("college_id") or "").strip().upper()
            author_role = "Admin"

        college = generics.get_object_or_404(College, id=college_id)

        package = TimetablePackage.objects.create(
            college=college,
            semester_label=data["semester_label"],
            note=data.get("note", ""),
            author=user,
            author_name=user.full_name,
            author_role=author_role,
        )

        courses_payload = []
        for c in data.get("courses", []):
            row = dict(c)
            if user.role == UserProfile.Role.COURSE_REP:
                row["department"] = user.department
                row["level"] = normalize_level(user.level)
            courses_payload.append(Course(package=package, **row))

        slots_payload = []
        for s in data.get("timetable", []):
            row = dict(s)
            if user.role == UserProfile.Role.COURSE_REP:
                row["department"] = user.department
                row["level"] = normalize_level(user.level)
            slots_payload.append(TimetableSlot(package=package, **row))

        Course.objects.bulk_create(courses_payload)
        TimetableSlot.objects.bulk_create(slots_payload)

        hot_delete(f"academics:timetables:{college.id}")
        record_audit_log(
            actor=user,
            action="Published timetable update for",
            target=f"{college.id} — {package.semester_label}",
            request=request,
        )
        return Response(TimetablePackageSerializer(package).data, status=status.HTTP_201_CREATED)


class TimetableDetailView(generics.DestroyAPIView):
    permission_classes = [IsApprovedCourseRepOrCollegeModerator]
    queryset = TimetablePackage.objects.all()

    def get_object(self):
        obj = super().get_object()
        if self.request.user.role == UserProfile.Role.COURSE_REP and obj.author_id != self.request.user.id:
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied("You can only remove timetable packages you published.")
        return obj

    @transaction.atomic
    def perform_destroy(self, instance):
        hot_delete(f"academics:timetables:{instance.college_id}")
        record_audit_log(
            actor=self.request.user,
            action="Removed timetable update for",
            target=f"{instance.college_id} — {instance.semester_label}",
            request=self.request,
        )
        instance.delete()


class MaterialUploadUrlView(APIView):
    """Generates a 120s presigned POST URL to Neon Object Storage (funaab-private) for Course Reps."""

    permission_classes = [IsApprovedCourseRep]

    def post(self, request):
        serializer = MaterialUploadUrlSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        college_id = request.user.college_id
        prefix = f"materials/{college_id}/{data['course_code'].strip().upper().replace(' ', '')}"
        presigned = generate_presigned_upload(
            bucket=settings.NEON_PRIVATE_BUCKET,
            prefix=prefix,
            filename=data["filename"],
            content_type=data["content_type"],
            max_bytes=MAX_MATERIAL_BYTES,
        )
        return Response(presigned, status=status.HTTP_200_OK)


class CourseMaterialListCreateView(PublicCacheMixin, generics.ListCreateAPIView):
    serializer_class = CourseMaterialSerializer
    filterset_fields = ["college_id", "department", "level", "course_code", "kind", "session"]
    search_fields = ["title", "course_code", "course_title", "department"]
    cache_max_age = 30
    cache_s_maxage = 180
    cache_swr = 1800

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsApprovedCourseRep()]
        return [AllowAny()]

    def get_queryset(self):
        return CourseMaterial.objects.exclude(scan_status=CourseMaterial.ScanStatus.REJECTED)

    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        serializer.validated_data.pop("college_id", None)
        college = College.objects.filter(id=user.college_id).first()
        mime = serializer.validated_data.get("mime_type", "application/pdf")
        fmt = serializer.validated_data.get("format") or ALLOWED_MATERIAL_MIME_TYPES.get(mime, "PDF")

        material = serializer.save(
            college=college,
            department=user.department,
            level=normalize_level(user.level),
            course_code=serializer.validated_data["course_code"].strip().upper(),
            format=fmt,
            uploader=user,
            uploaded_by=user.full_name,
            uploader_role="Course Rep",
            verified=True,
            scan_status=CourseMaterial.ScanStatus.CLEAN if not settings.AWS_ENDPOINT_URL_S3 else CourseMaterial.ScanStatus.PENDING,
        )
        if material.file_key and settings.AWS_ENDPOINT_URL_S3:
            verify_uploaded_material(str(material.id))
            material.refresh_from_db()
            if material.scan_status == CourseMaterial.ScanStatus.REJECTED:
                raise ValidationError("Uploaded file contents do not match the selected file format.")

        record_audit_log(
            actor=user,
            action="Uploaded course material:",
            target=f"{material.course_code} — {material.title}",
            request=self.request,
        )
        dept = user.department
        lvl = normalize_level(user.level)
        col_id = user.college_id
        transaction.on_commit(
            lambda: send_cohort_push(
                col_id,
                dept,
                lvl,
                title=f"New {material.course_code} {material.kind}",
                body=f"{material.title} uploaded by {user.full_name}",
                url="/academics/materials",
                tag=f"material-{material.id}",
                exclude_user_id=user.id,
            )
        )


class CourseMaterialDetailView(generics.DestroyAPIView):
    permission_classes = [IsApprovedCourseRepOrCollegeModerator]
    queryset = CourseMaterial.objects.all()

    @transaction.atomic
    def perform_destroy(self, instance):
        record_audit_log(
            actor=self.request.user,
            action="Removed course material:",
            target=f"{instance.course_code} — {instance.title}",
            request=self.request,
        )
        instance.delete()


class CourseMaterialDownloadView(APIView):
    """Increments download count and returns a 5-min presigned GET URL from Neon Object Storage."""

    permission_classes = [AllowAny]

    def get(self, request, pk):
        material = generics.get_object_or_404(CourseMaterial, pk=pk)
        CourseMaterial.objects.filter(pk=pk).update(download_count=F("download_count") + 1)
        url = (
            generate_presigned_download(material.file_key)
            if material.file_key and settings.AWS_ENDPOINT_URL_S3
            else None
        )
        return Response(
            {
                "id": str(material.id),
                "title": material.title,
                "course_code": material.course_code,
                "download_url": url,
            }
        )


class CourseMaterialExtractView(APIView):
    """Extracts cached PDF text excerpts from a verified course material for AI study assistance."""

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        material = generics.get_object_or_404(
            CourseMaterial.objects.exclude(scan_status=CourseMaterial.ScanStatus.REJECTED),
            pk=pk,
        )
        query = (request.query_params.get("q") or "").strip()
        return Response(extract_material_content(material, query=query))


class AssistantContextView(APIView):
    """Returns the signed-in student's academic context, timetable, and matching material excerpts."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        query = (request.query_params.get("q") or "").strip()

        timetable_data = (
            _resolve_active_timetable(user.college_id, user.department, user.level)
            if user.college_id
            else {"package": None, "courses": [], "timetable": []}
        )

        qs = CourseMaterial.objects.exclude(scan_status=CourseMaterial.ScanStatus.REJECTED)
        stop_words = {
            "a", "about", "an", "and", "any", "are", "can", "class", "classes",
            "course", "courses", "cram", "do", "exam", "exams", "example", "explain",
            "file", "files", "find", "for", "from", "get", "give", "handout", "help",
            "how", "i", "in", "is", "kets", "lecture", "let", "lets", "matching",
            "material", "materials", "me", "my", "night", "nightclass", "note", "notes",
            "of", "on", "past", "pastquestion", "pastquestions", "pdf", "please", "pq",
            "pqs", "prep", "prepare", "question", "questions", "quiz", "quizzes", "read",
            "reading", "relevant", "revise", "revision", "semester", "show", "slide",
            "slides", "study", "summarize", "summary", "teach", "test", "tests", "the",
            "to", "together", "topic", "topics", "tutor", "what", "with",
        }
        explicit_codes = re.findall(r"\b([A-Za-z]{2,4})\s*-?\s*(\d{3})\b", query)
        raw_terms = [t for t in re.findall(r"[A-Za-z0-9]+", query) if len(t) >= 3]
        terms = [t for t in raw_terms if t.lower() not in stop_words]

        if explicit_codes:
            code_filter = Q()
            for dept, num in explicit_codes[:3]:
                code_filter |= (Q(course_code__icontains=dept) & Q(course_code__icontains=num)) | (
                    Q(title__icontains=dept) & Q(title__icontains=num)
                )
            qs = qs.filter(code_filter)
        elif terms:
            term_filter = Q()
            for term in terms[:5]:
                term_filter |= (
                    Q(course_code__icontains=term)
                    | Q(course_title__icontains=term)
                    | Q(title__icontains=term)
                    | Q(kind__icontains=term)
                    | Q(department__icontains=term)
                )
            qs = qs.filter(term_filter)
        elif user.college_id:
            scoped = qs.filter(college_id=user.college_id)
            if user.department:
                dept_scoped = scoped.filter(Q(department__iexact=user.department) | Q(department=""))
                if dept_scoped.exists():
                    scoped = dept_scoped
            if scoped.exists():
                qs = scoped

        matched = list(qs[:3])
        materials_out = []
        for idx, mat in enumerate(matched):
            if query and idx < 2 and mat.file_key:
                materials_out.append(extract_material_content(mat, query=query))
            else:
                materials_out.append(
                    {
                        "id": str(mat.id),
                        "course_code": mat.course_code,
                        "course_title": mat.course_title,
                        "title": mat.title,
                        "kind": mat.kind,
                        "session": mat.session,
                        "department": mat.department,
                        "level": mat.level,
                        "format": mat.format,
                        "uploaded_by": mat.uploaded_by,
                        "has_download": bool(mat.file_key),
                        "source": "summary",
                        "excerpt": f"{mat.course_code} — {mat.course_title}: {mat.title} ({mat.kind}, {mat.session}).",
                    }
                )

        active_updates = []
        if user.college_id:
            updates_qs = ClassUpdate.objects.filter(
                college_id=user.college_id,
                is_active=True,
                expires_at__gte=timezone.now(),
            )
            if user.department:
                updates_qs = updates_qs.filter(department__iexact=user.department)
            if user.level:
                updates_qs = updates_qs.filter(level__iexact=normalize_level(user.level))
            active_updates = ClassUpdateSerializer(updates_qs[:12], many=True).data

        return Response(
            {
                "profile": {
                    "full_name": user.full_name,
                    "role": user.role,
                    "college_id": user.college_id,
                    "department": user.department,
                    "level": user.level,
                },
                "timetable": timetable_data,
                "class_updates": active_updates,
                "materials": materials_out,
            }
        )


MAX_USER_ASSISTANT_THREADS = 30


def _prune_old_threads(user):
    stale_ids = list(
        AssistantThread.objects.filter(user=user)
        .order_by("-updated_at")
        .values_list("id", flat=True)[MAX_USER_ASSISTANT_THREADS:]
    )
    if stale_ids:
        AssistantThread.objects.filter(id__in=stale_ids).delete()


class AssistantThreadListCreateView(APIView):
    """List or create persisted AI assistant conversation threads for the signed-in user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        threads = list(AssistantThread.objects.filter(user=request.user)[:MAX_USER_ASSISTANT_THREADS])
        include_latest = request.query_params.get("include_latest") in {"1", "true", "yes"}
        payload = {
            "threads": AssistantThreadSummarySerializer(threads, many=True).data,
        }
        if include_latest:
            payload["active_thread"] = (
                AssistantThreadDetailSerializer(threads[0]).data if threads else None
            )
        return Response(payload)

    def post(self, request):
        serializer = AssistantThreadDetailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        thread_id = data.get("id")
        if thread_id and AssistantThread.objects.filter(id=thread_id).exclude(user=request.user).exists():
            return Response({"detail": "Thread not found."}, status=status.HTTP_404_NOT_FOUND)

        messages = data.get("messages", [])
        raw_title = data.get("title", "New chat")
        resolved_title = (
            derive_thread_title(messages, raw_title) if raw_title == "New chat" else raw_title
        )
        if thread_id:
            thread, _ = AssistantThread.objects.update_or_create(
                id=thread_id,
                user=request.user,
                defaults={"title": resolved_title, "messages": messages},
            )
        else:
            thread = AssistantThread.objects.create(
                user=request.user,
                title=resolved_title,
                messages=messages,
            )
        _prune_old_threads(request.user)
        return Response(AssistantThreadDetailSerializer(thread).data, status=status.HTTP_201_CREATED)


class AssistantThreadDetailView(APIView):
    """Fetch, idempotently upsert, or delete a single user-owned assistant conversation."""

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        thread = generics.get_object_or_404(AssistantThread, id=pk, user=request.user)
        return Response(AssistantThreadDetailSerializer(thread).data)

    def put(self, request, pk):
        existing_other = AssistantThread.objects.filter(id=pk).exclude(user=request.user).exists()
        if existing_other:
            return Response({"detail": "Thread not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = AssistantThreadDetailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        messages = data.get("messages", [])
        raw_title = data.get("title", "New chat")
        resolved_title = (
            derive_thread_title(messages, raw_title) if raw_title == "New chat" else raw_title
        )
        thread, created = AssistantThread.objects.update_or_create(
            id=pk,
            user=request.user,
            defaults={"title": resolved_title, "messages": messages},
        )
        if created:
            _prune_old_threads(request.user)
        return Response(
            AssistantThreadDetailSerializer(thread).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        thread = generics.get_object_or_404(AssistantThread, id=pk, user=request.user)
        thread.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def _bump_counter(key: str, ttl_seconds: int) -> int:
    if cache.add(key, 1, timeout=ttl_seconds):
        return 1
    try:
        return cache.incr(key)
    except ValueError:
        current = int(cache.get(key) or 0) + 1
        cache.set(key, current, timeout=ttl_seconds)
        return current


class AssistantQuotaView(APIView):
    """Enforce per-student burst/daily limits and a global daily LLM cap in shared cache."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        burst_limit = max(1, int(os.environ.get("AI_BURST_PER_MIN", 8)))
        daily_user_limit = max(1, int(os.environ.get("AI_DAILY_USER_LIMIT", 40)))
        daily_global_limit = max(1, int(os.environ.get("AI_DAILY_GLOBAL_LIMIT", 1200)))

        today_lagos = timezone.now().astimezone(ZoneInfo("Africa/Lagos")).date().isoformat()
        uid = str(request.user.id)

        burst_count = _bump_counter(f"ai_quota:burst:{uid}", 60)
        if burst_count > burst_limit:
            return Response(
                {
                    "allowed": False,
                    "reason": "burst",
                    "retry_after": 30,
                    "user_remaining": 0,
                    "daily_limit": daily_user_limit,
                    "detail": "You're sending messages too fast — wait a few seconds before asking again.",
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        user_key = f"ai_quota:day:{today_lagos}:{uid}"
        user_count = _bump_counter(user_key, 86400)
        if user_count > daily_user_limit:
            return Response(
                {
                    "allowed": False,
                    "reason": "daily_user",
                    "retry_after": 3600,
                    "user_remaining": 0,
                    "daily_limit": daily_user_limit,
                    "detail": (
                        f"You've reached today's {daily_user_limit}-message FUNAAB AI limit. "
                        "It resets tomorrow — you can still browse My Schedule, Halls, and Marketplace."
                    ),
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        global_count = _bump_counter(f"ai_quota:global:{today_lagos}", 86400)
        return Response(
            {
                "allowed": True,
                "user_remaining": max(0, daily_user_limit - user_count),
                "daily_limit": daily_user_limit,
                "llm_allowed": global_count <= daily_global_limit,
            },
            status=status.HTTP_200_OK,
        )


class ClassUpdateParseView(APIView):
    """Parses a Course Rep's natural-language WhatsApp message into a preview ClassUpdate template."""

    permission_classes = [IsApprovedCourseRep]

    def post(self, request):
        serializer = ClassUpdateParseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        parsed = parse_class_update_text(serializer.validated_data["raw_text"])
        return Response(parsed, status=status.HTTP_200_OK)


class ClassUpdateListCreateView(PublicCacheMixin, generics.ListCreateAPIView):
    """
    Lightweight, short-cached live ClassUpdate endpoint merged on top of base timetables.
    POST is strictly scoped to the approved Course Rep's own (College, Dept, Level).
    """

    serializer_class = ClassUpdateSerializer
    pagination_class = None
    cache_max_age = 15
    cache_s_maxage = 30
    cache_swr = 60

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsApprovedCourseRep()]
        return [AllowAny()]

    def list(self, request, *args, **kwargs):
        college = (request.query_params.get("college") or "").strip().upper()
        department = (request.query_params.get("department") or "").strip()
        level = normalize_level(request.query_params.get("level") or "")

        dept_slug = department.lower().replace(" ", "_") or "all"
        cache_key = f"academics:class-updates:{college or 'all'}:{dept_slug}:{level or 'all'}"
        cached = hot_get(cache_key, hot_ttl=15)
        if cached is not None:
            return Response(cached)

        qs = ClassUpdate.objects.filter(is_active=True, expires_at__gte=timezone.now())
        if college:
            qs = qs.filter(college_id=college)
        if department:
            qs = qs.filter(department__iexact=department)
        if level:
            qs = qs.filter(level__iexact=level)

        data = ClassUpdateSerializer(qs[:40], many=True).data
        hot_set(cache_key, data, hot_ttl=15, db_ttl=30)
        return Response(data)

    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        college = generics.get_object_or_404(College, id=user.college_id)
        level = normalize_level(user.level)
        expiry_scope = serializer.validated_data.get("expiry_scope") or ClassUpdate.ExpiryScope.TODAY
        update = serializer.save(
            college=college,
            department=user.department,
            level=level,
            expires_at=compute_expiry_datetime(expiry_scope),
            posted_by=user,
            posted_by_name=user.full_name,
        )
        hot_delete(f"academics:class-updates:{college.id}:{user.department.lower().replace(' ', '_')}:{level}")
        hot_delete(f"academics:class-updates:{college.id}:all:all")
        hot_delete("academics:class-updates:all:all:all")
        record_audit_log(
            actor=user,
            action="Posted live class update:",
            target=f"{update.course_code or 'Class'} ({update.status_type}) · {level} {user.department}",
            request=self.request,
        )
        status_labels = {
            "cancelled": "Cancelled",
            "moved": "Moved Venue",
            "rescheduled": "Rescheduled",
            "notice": "Class Notice",
        }
        headline_parts = [update.course_code or "Class Alert", status_labels.get(update.status_type, "Update")]
        loc_parts = [p for p in [update.new_venue, update.new_time] if p]
        body_text = f"{' · '.join(loc_parts)} — {update.note}" if loc_parts else update.note
        dept = user.department
        transaction.on_commit(
            lambda: send_cohort_push(
                college.id,
                dept,
                level,
                title=" · ".join(headline_parts),
                body=body_text,
                url="/academics",
                tag=f"class-update-{update.id}",
                exclude_user_id=user.id,
            )
        )


class ClassUpdateDetailView(generics.DestroyAPIView):
    """Allows the cohort's Course Rep or their College President (1-tap kill-switch) to remove an update."""

    permission_classes = [IsApprovedCourseRepOrCollegeModerator]
    queryset = ClassUpdate.objects.all()

    @transaction.atomic
    def perform_destroy(self, instance):
        hot_delete(
            f"academics:class-updates:{instance.college_id}:{instance.department.lower().replace(' ', '_')}:{normalize_level(instance.level)}"
        )
        hot_delete(f"academics:class-updates:{instance.college_id}:all:all")
        hot_delete("academics:class-updates:all:all:all")
        record_audit_log(
            actor=self.request.user,
            action="Removed class update:",
            target=f"{instance.course_code or 'Class'} · {instance.level} {instance.department}",
            request=self.request,
        )
        instance.delete()

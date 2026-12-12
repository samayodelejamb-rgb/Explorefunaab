import uuid
from django.db import models
from apps.accounts.models import UserProfile


class College(models.Model):
    id = models.CharField(max_length=20, primary_key=True)  # e.g. COLAMRUD, COLENG
    name = models.CharField(max_length=200)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.id} — {self.name}"


class Department(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="departments")
    name = models.CharField(max_length=150)

    class Meta:
        unique_together = ("college", "name")
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.college_id})"


class TimetablePackage(models.Model):
    """Semester-level course + timetable update published by Admin or an approved College President."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="timetable_packages")
    semester_label = models.CharField(max_length=100)
    note = models.TextField(blank=True, default="")
    author = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="published_timetables",
    )
    author_name = models.CharField(max_length=150, blank=True, default="")
    author_role = models.CharField(max_length=40, blank=True, default="Admin")
    is_published = models.BooleanField(default=True, db_index=True)
    published_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-published_at"]
        indexes = [
            models.Index(fields=["college", "is_published", "-published_at"]),
        ]

    def __str__(self):
        return f"{self.college_id} — {self.semester_label}"


class Course(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    package = models.ForeignKey(TimetablePackage, on_delete=models.CASCADE, related_name="courses")
    code = models.CharField(max_length=20)
    title = models.CharField(max_length=200)
    units = models.PositiveSmallIntegerField(default=2)
    lecturer = models.CharField(max_length=150, blank=True, default="")
    department = models.CharField(max_length=150, db_index=True)
    level = models.CharField(max_length=10, blank=True, default="", db_index=True)

    class Meta:
        ordering = ["code"]


class TimetableSlot(models.Model):
    DAYS = [
        ("Monday", "Monday"),
        ("Tuesday", "Tuesday"),
        ("Wednesday", "Wednesday"),
        ("Thursday", "Thursday"),
        ("Friday", "Friday"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    package = models.ForeignKey(TimetablePackage, on_delete=models.CASCADE, related_name="timetable")
    day = models.CharField(max_length=15, choices=DAYS, db_index=True)
    time = models.CharField(max_length=50)
    course = models.CharField(max_length=30)
    venue = models.CharField(max_length=150)
    department = models.CharField(max_length=150, db_index=True)
    level = models.CharField(max_length=10, blank=True, default="", db_index=True)


class CourseMaterial(models.Model):
    class Kind(models.TextChoices):
        LECTURE_NOTES = "Lecture notes", "Lecture notes"
        SLIDES = "Slides", "Slides"
        PAST_QUESTIONS = "Past questions", "Past questions"
        ASSIGNMENT = "Assignment", "Assignment"
        TEMPLATE = "Template", "Template"

    class ScanStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        CLEAN = "clean", "Clean"
        REJECTED = "rejected", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    college = models.ForeignKey(College, on_delete=models.SET_NULL, null=True, blank=True, related_name="materials")
    department = models.CharField(max_length=150, blank=True, default="", db_index=True)
    level = models.CharField(max_length=10, blank=True, default="", db_index=True)
    course_code = models.CharField(max_length=20, db_index=True)
    course_title = models.CharField(max_length=200)
    title = models.CharField(max_length=200)
    kind = models.CharField(max_length=30, choices=Kind.choices, default=Kind.LECTURE_NOTES, db_index=True)
    session = models.CharField(max_length=20, db_index=True)
    file_key = models.CharField(max_length=500, blank=True, default="")
    format = models.CharField(max_length=12, default="PDF")
    file_size_bytes = models.BigIntegerField(default=0)
    size_label = models.CharField(max_length=30, blank=True, default="")
    mime_type = models.CharField(max_length=120, default="application/pdf")
    uploader = models.ForeignKey(UserProfile, on_delete=models.SET_NULL, null=True, blank=True)
    uploaded_by = models.CharField(max_length=150)
    uploader_role = models.CharField(max_length=40, default="College President")
    verified = models.BooleanField(default=True)
    scan_status = models.CharField(max_length=20, choices=ScanStatus.choices, default=ScanStatus.PENDING)
    download_count = models.PositiveIntegerField(default=0)
    added_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-added_at"]


class AssistantThread(models.Model):
    """Persisted AI assistant conversation synced cross-device per user."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="assistant_threads")
    title = models.CharField(max_length=120, default="New chat")
    messages = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        ordering = ["-updated_at"]
        indexes = [
            models.Index(fields=["user", "-updated_at"]),
        ]

    def __str__(self):
        return f"{self.title} ({self.user_id})"


class ClassUpdate(models.Model):
    """Momentary Course Rep update (venue swap, cancellation, reschedule) scoped to one (College, Dept, Level)."""

    class StatusType(models.TextChoices):
        CANCELLED = "cancelled", "Cancelled"
        MOVED = "moved", "Moved Venue"
        RESCHEDULED = "rescheduled", "Rescheduled"
        NOTICE = "notice", "Class Notice"

    class ExpiryScope(models.TextChoices):
        TODAY = "today", "Today only"
        TOMORROW = "tomorrow", "Through tomorrow"
        THIS_WEEK = "this_week", "This week"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name="class_updates")
    department = models.CharField(max_length=150, db_index=True)
    level = models.CharField(max_length=10, db_index=True)
    course_code = models.CharField(max_length=30, blank=True, default="", db_index=True)
    status_type = models.CharField(max_length=20, choices=StatusType.choices, default=StatusType.NOTICE)
    expiry_scope = models.CharField(max_length=20, choices=ExpiryScope.choices, default=ExpiryScope.TODAY)
    new_time = models.CharField(max_length=80, blank=True, default="")
    new_venue = models.CharField(max_length=150, blank=True, default="")
    note = models.TextField(blank=True, default="")
    raw_text = models.TextField(blank=True, default="")
    expires_at = models.DateTimeField(db_index=True)
    posted_by = models.ForeignKey(
        UserProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="posted_class_updates",
    )
    posted_by_name = models.CharField(max_length=150, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["college", "department", "level", "is_active", "expires_at"]),
        ]

    def __str__(self):
        return f"{self.course_code or 'Class'} ({self.status_type}) — {self.level} {self.department}"

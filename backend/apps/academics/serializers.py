import re
from rest_framework import serializers
from apps.academics.models import (
    AssistantThread,
    ClassUpdate,
    College,
    Course,
    CourseMaterial,
    Department,
    TimetablePackage,
    TimetableSlot,
)
from apps.academics.timtec import enrich_venue_info
from core.storage import ALLOWED_MATERIAL_MIME_TYPES


def normalize_level(value: str) -> str:
    clean = (value or "").strip().upper()
    if clean in {"", "ALL", "ALL LEVELS"}:
        return ""
    match = re.match(r"^([1-9]\d{2})\s*L?$", clean)
    return f"{match.group(1)}L" if match else clean


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ["id", "name"]


class CollegeSerializer(serializers.ModelSerializer):
    departments = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")

    class Meta:
        model = College
        fields = ["id", "name", "departments"]


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ["id", "code", "title", "units", "lecturer", "department", "level"]

    def validate_level(self, value):
        return normalize_level(value)


class TimetableSlotSerializer(serializers.ModelSerializer):
    venue_meta = serializers.SerializerMethodField()

    class Meta:
        model = TimetableSlot
        fields = ["id", "day", "time", "course", "venue", "venue_meta", "department", "level"]

    def get_venue_meta(self, obj):
        return enrich_venue_info(obj.venue)

    def validate_level(self, value):
        return normalize_level(value)


class TimetablePackageSerializer(serializers.ModelSerializer):
    courses = CourseSerializer(many=True)
    timetable = TimetableSlotSerializer(many=True)

    class Meta:
        model = TimetablePackage
        fields = [
            "id",
            "college_id",
            "semester_label",
            "note",
            "author_name",
            "author_role",
            "published_at",
            "courses",
            "timetable",
        ]
        read_only_fields = ["id", "author_name", "author_role", "published_at"]


class TimetablePublishSerializer(serializers.Serializer):
    college_id = serializers.CharField(max_length=20, required=False)
    semester_label = serializers.CharField(max_length=100)
    note = serializers.CharField(required=False, allow_blank=True, default="")
    courses = CourseSerializer(many=True)
    timetable = TimetableSlotSerializer(many=True)


class MaterialUploadUrlSerializer(serializers.Serializer):
    filename = serializers.CharField(max_length=200)
    content_type = serializers.ChoiceField(choices=list(ALLOWED_MATERIAL_MIME_TYPES.keys()))
    course_code = serializers.CharField(max_length=20)


class CourseMaterialSerializer(serializers.ModelSerializer):
    college_id = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = CourseMaterial
        fields = [
            "id",
            "college_id",
            "department",
            "level",
            "course_code",
            "course_title",
            "title",
            "kind",
            "session",
            "file_key",
            "format",
            "file_size_bytes",
            "size_label",
            "mime_type",
            "uploaded_by",
            "uploader_role",
            "verified",
            "scan_status",
            "download_count",
            "added_at",
        ]
        read_only_fields = [
            "id",
            "uploaded_by",
            "uploader_role",
            "verified",
            "scan_status",
            "download_count",
            "added_at",
        ]

    def validate_level(self, value):
        return normalize_level(value)


MAX_THREAD_MESSAGES = 80


def derive_thread_title(messages, fallback="New chat") -> str:
    """Build a readable concise thread title from the first user prompt."""
    for msg in messages or []:
        if not isinstance(msg, dict) or msg.get("role") != "user":
            continue
        text = ""
        parts = msg.get("parts")
        if isinstance(parts, list):
            text = " ".join(
                p.get("text", "")
                for p in parts
                if isinstance(p, dict) and p.get("type") == "text" and isinstance(p.get("text"), str)
            ).strip()
        elif isinstance(msg.get("content"), str):
            text = msg["content"].strip()
        if text:
            compact = " ".join(text.split())
            return f"{compact[:57]}..." if len(compact) > 60 else compact
    return (fallback or "New chat")[:120]


class AssistantThreadSummarySerializer(serializers.ModelSerializer):
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = AssistantThread
        fields = ["id", "title", "message_count", "created_at", "updated_at"]

    def get_message_count(self, obj):
        return len(obj.messages or [])


class AssistantThreadDetailSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(required=False)

    class Meta:
        model = AssistantThread
        fields = ["id", "title", "messages", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]

    def validate_title(self, value):
        clean = " ".join((value or "").split()).strip()
        return (clean or "New chat")[:120]

    def validate_messages(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("messages must be a list.")
        sanitized = []
        for item in value[-MAX_THREAD_MESSAGES:]:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Each message must be an object.")
            role = item.get("role")
            if role not in {"user", "assistant", "system"}:
                raise serializers.ValidationError("Invalid message role.")
            parts = item.get("parts")
            content = item.get("content")
            if parts is not None and not isinstance(parts, list):
                raise serializers.ValidationError("Message parts must be a list.")
            if parts is None and not isinstance(content, str):
                raise serializers.ValidationError("Message must include parts or text content.")
            sanitized.append(item)
        return sanitized


class ClassUpdateParseSerializer(serializers.Serializer):
    raw_text = serializers.CharField(max_length=600)


class ClassUpdateSerializer(serializers.ModelSerializer):
    college_id = serializers.CharField(read_only=True)
    venue_info = serializers.SerializerMethodField()

    class Meta:
        model = ClassUpdate
        fields = [
            "id",
            "college_id",
            "department",
            "level",
            "course_code",
            "status_type",
            "expiry_scope",
            "new_time",
            "new_venue",
            "venue_info",
            "note",
            "raw_text",
            "expires_at",
            "posted_by_name",
            "is_active",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "college_id",
            "department",
            "level",
            "expires_at",
            "posted_by_name",
            "is_active",
            "created_at",
        ]

    def get_venue_info(self, obj):
        return enrich_venue_info(obj.new_venue) if obj.new_venue else None

    def validate_course_code(self, value):
        return " ".join((value or "").upper().split())[:30]

    def validate_new_time(self, value):
        return " ".join((value or "").split())[:80]

    def validate_new_venue(self, value):
        return " ".join((value or "").split())[:150]

    def validate_note(self, value):
        clean = " ".join((value or "").split()).strip()
        if not clean:
            raise serializers.ValidationError("Please include a short note for students.")
        return clean[:600]

from rest_framework import serializers
from apps.academics.models import College, Course, CourseMaterial, Department, TimetablePackage, TimetableSlot
from core.storage import ALLOWED_MATERIAL_MIME_TYPES


def normalize_level(value: str) -> str:
    clean = (value or "").strip().upper()
    if clean in {"", "ALL"}:
        return ""
    return clean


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
    class Meta:
        model = TimetableSlot
        fields = ["id", "day", "time", "course", "venue", "department", "level"]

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

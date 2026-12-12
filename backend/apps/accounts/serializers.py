from rest_framework import serializers
from apps.accounts.models import UserProfile
from apps.academics.models import College


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "id",
            "auth_user_id",
            "email",
            "full_name",
            "role",
            "status",
            "college_id",
            "department",
            "level",
            "phone",
            "bio",
            "position",
            "review_note",
            "reviewed_at",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "auth_user_id",
            "email",
            "role",
            "status",
            "review_note",
            "reviewed_at",
            "created_at",
        ]

    def validate_full_name(self, value):
        clean = value.strip()
        if not clean:
            raise serializers.ValidationError("Full name cannot be blank.")
        return clean

    def validate_college_id(self, value):
        code = value.strip().upper()
        if code and College.objects.exists() and not College.objects.filter(id=code).exists():
            raise serializers.ValidationError("Please select a valid FUNAAB college.")
        return code

    def validate_department(self, value):
        return value.strip()

    def validate_level(self, value):
        return value.strip()

    def validate_phone(self, value):
        return value.strip()

    def validate_bio(self, value):
        return value.strip()


class CollegePresidentApplySerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False)
    college_id = serializers.CharField(max_length=20)
    position = serializers.CharField(max_length=200)

    def validate_college_id(self, value):
        code = value.strip().upper()
        if not College.objects.filter(id=code).exists():
            raise serializers.ValidationError("Please select a valid FUNAAB college.")
        return code


class AdminCollegePresidentDecisionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[UserProfile.Status.APPROVED, UserProfile.Status.REJECTED])
    review_note = serializers.CharField(required=False, allow_blank=True, default="")


class AdminUserStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[UserProfile.Status.ACTIVE, UserProfile.Status.SUSPENDED])


class CourseRepApplySerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False)
    college_id = serializers.CharField(max_length=20)
    department = serializers.CharField(max_length=150)
    level = serializers.CharField(max_length=10)

    def validate_college_id(self, value):
        code = value.strip().upper()
        if not College.objects.filter(id=code).exists():
            raise serializers.ValidationError("Please select a valid FUNAAB college.")
        return code

    def validate_department(self, value):
        clean = value.strip()
        if not clean:
            raise serializers.ValidationError("Please select or enter your department.")
        return clean

    def validate_level(self, value):
        clean = value.strip().upper()
        if clean.isdigit():
            clean = f"{clean}L"
        if clean not in {"100L", "200L", "300L", "400L", "500L", "600L"}:
            raise serializers.ValidationError("Please select a valid level (100L - 600L).")
        return clean


class CollegePresidentCourseRepDecisionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["approve", "reject", "revoke"])
    review_note = serializers.CharField(required=False, allow_blank=True, default="")


class PushSubscribeSerializer(serializers.Serializer):
    endpoint = serializers.URLField(max_length=1500)
    p256dh = serializers.CharField(max_length=255)
    auth = serializers.CharField(max_length=255)


class PushUnsubscribeSerializer(serializers.Serializer):
    endpoint = serializers.URLField(max_length=1500)

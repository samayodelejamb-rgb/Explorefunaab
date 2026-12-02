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

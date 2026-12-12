import uuid
from django.db import models


class UserProfile(models.Model):
    """App-level user profile mapped to Neon Auth (neon_auth.user) via auth_user_id."""

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        BUSINESS = "business", "Business"
        COURSE_REP = "course_rep", "Course Rep"
        COLLEGE_PRESIDENT = "college_president", "College President"
        ADMIN = "admin", "Platform Admin"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        SUSPENDED = "suspended", "Suspended"
        REJECTED = "rejected", "Rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Soft reference to neon_auth.user.id (no cross-schema FK into Neon-owned schema)
    auth_user_id = models.UUIDField(unique=True, db_index=True)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=32, choices=Role.choices, default=Role.STUDENT, db_index=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)

    # Student & College President fields
    college_id = models.CharField(max_length=20, blank=True, default="", db_index=True)
    department = models.CharField(max_length=150, blank=True, default="")
    level = models.CharField(max_length=10, blank=True, default="")
    phone = models.CharField(max_length=30, blank=True, default="")
    bio = models.CharField(max_length=240, blank=True, default="")
    position = models.CharField(max_length=200, blank=True, default="")
    review_note = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __str__(self):
        return f"{self.full_name} ({self.role})"


class PushVapidConfig(models.Model):
    """Singleton VAPID keypair used for W3C Web Push when env vars are not explicitly set."""

    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    public_key = models.CharField(max_length=255)
    private_pem = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class PushSubscription(models.Model):
    """Web Push subscription for a student's mobile or desktop browser/PWA/TWA."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="push_subscriptions")
    endpoint = models.TextField(unique=True)
    p256dh = models.CharField(max_length=255)
    auth = models.CharField(max_length=255)
    college_id = models.CharField(max_length=20, blank=True, default="", db_index=True)
    department = models.CharField(max_length=150, blank=True, default="", db_index=True)
    level = models.CharField(max_length=10, blank=True, default="", db_index=True)
    user_agent = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["college_id", "department", "level", "is_active"]),
        ]

    def __str__(self):
        return f"PushSub({self.user_id}, active={self.is_active})"

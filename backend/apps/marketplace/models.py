import uuid
from django.db import models
from apps.accounts.models import UserProfile


class Business(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        APPROVED = "approved", "Approved"
        SUSPENDED = "suspended", "Suspended"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="businesses", null=True, blank=True)
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=50, db_index=True)
    description = models.TextField(blank=True, default="")
    phone = models.CharField(max_length=30)
    location = models.CharField(max_length=200)
    website = models.CharField(max_length=200, blank=True, default="")
    hours = models.CharField(max_length=100, blank=True, default="Opens 8:00 AM")
    is_open = models.BooleanField(default=True)
    verified = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    image_key = models.CharField(max_length=500, blank=True, default="")
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-submitted_at"]

    def __str__(self):
        return self.name


class Product(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name="products")
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=80, blank=True, default="")
    description = models.TextField(blank=True, default="")
    price_kobo = models.BigIntegerField()
    stock_quantity = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)
    image_key = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class StudentListing(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SOLD = "sold", "Sold"
        REMOVED = "removed", "Removed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    seller = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name="student_listings", null=True, blank=True)
    seller_name = models.CharField(max_length=150)
    title = models.CharField(max_length=150)
    category = models.CharField(max_length=50, default="Student to Student")
    price_kobo = models.BigIntegerField()
    phone = models.CharField(max_length=30, blank=True, default="")
    location = models.CharField(max_length=150, blank=True, default="")
    condition = models.CharField(max_length=50, blank=True, default="Used")
    image_key = models.CharField(max_length=500, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

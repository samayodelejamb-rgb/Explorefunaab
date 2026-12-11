import uuid
from django.db import models


class CampusEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=60, db_index=True)
    date_label = models.CharField(max_length=50)
    event_date = models.DateField(null=True, blank=True, db_index=True)
    venue = models.CharField(max_length=150)
    price_label = models.CharField(max_length=40, default="Free")
    contact_phone = models.CharField(max_length=30, blank=True, default="")
    interested_count = models.PositiveIntegerField(default=0)
    description = models.TextField(blank=True, default="")
    image_key = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class Announcement(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    source = models.CharField(max_length=150)
    tag = models.CharField(max_length=40, default="General")
    body = models.TextField(blank=True, default="")
    verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

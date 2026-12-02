from django.db import models


class PlaceCategory(models.Model):
    id = models.SlugField(max_length=50, primary_key=True)
    name = models.CharField(max_length=100)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class CampusPlace(models.Model):
    id = models.SlugField(max_length=100, primary_key=True)
    name = models.CharField(max_length=150)
    category = models.ForeignKey(PlaceCategory, on_delete=models.PROTECT, related_name="places")
    note = models.TextField(blank=True, default="")
    latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    image_key = models.CharField(max_length=500, blank=True, default="")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

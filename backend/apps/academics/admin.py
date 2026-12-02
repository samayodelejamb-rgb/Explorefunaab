from django.contrib import admin
from apps.academics.models import College, Course, CourseMaterial, Department, TimetablePackage, TimetableSlot


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = ("id", "name")


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("name", "college")
    list_filter = ("college",)


@admin.register(TimetablePackage)
class TimetablePackageAdmin(admin.ModelAdmin):
    list_display = ("college", "semester_label", "author_name", "author_role", "is_published", "published_at")
    list_filter = ("college", "is_published")


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("code", "title", "department", "level", "units", "package")
    list_filter = ("level", "department")


@admin.register(TimetableSlot)
class TimetableSlotAdmin(admin.ModelAdmin):
    list_display = ("day", "time", "course", "venue", "department", "level")
    list_filter = ("day", "level", "department")


@admin.register(CourseMaterial)
class CourseMaterialAdmin(admin.ModelAdmin):
    list_display = ("course_code", "title", "college", "department", "level", "kind", "session", "uploaded_by", "verified", "scan_status", "download_count")
    list_filter = ("kind", "level", "verified", "scan_status", "college", "department")

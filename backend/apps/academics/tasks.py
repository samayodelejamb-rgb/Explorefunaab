from django.conf import settings
from apps.academics.models import CourseMaterial
from core.storage import get_neon_s3_client, verify_magic_bytes


def verify_uploaded_material(material_id: str) -> None:
    """Verifies the uploaded object's magic bytes in Neon Object Storage inline."""
    material = CourseMaterial.objects.filter(pk=material_id).first()
    if not material or not material.file_key or not settings.AWS_ENDPOINT_URL_S3:
        return

    s3 = get_neon_s3_client()
    try:
        res = s3.get_object(Bucket=settings.NEON_PRIVATE_BUCKET, Key=material.file_key, Range="bytes=0-16")
        header = res["Body"].read(16)
        is_valid = verify_magic_bytes(header, material.format)
        material.scan_status = CourseMaterial.ScanStatus.CLEAN if is_valid else CourseMaterial.ScanStatus.REJECTED
    except Exception:
        material.scan_status = CourseMaterial.ScanStatus.PENDING
    material.save(update_fields=["scan_status"])

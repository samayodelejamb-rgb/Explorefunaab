import uuid
import boto3
from botocore.config import Config
from django.conf import settings


ALLOWED_MATERIAL_MIME_TYPES = {
    "application/pdf": "PDF",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": "PPTX",
    "application/vnd.ms-powerpoint": "PPT",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
    "application/msword": "DOC",
}

ALLOWED_IMAGE_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


def get_neon_s3_client():
    """Creates a boto3 S3 client configured for Neon Object Storage (path-style + SigV4)."""
    return boto3.client(
        "s3",
        endpoint_url=settings.AWS_ENDPOINT_URL_S3,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
        ),
    )


def generate_presigned_upload(*, bucket: str, prefix: str, filename: str, content_type: str, max_bytes: int):
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "bin"
    safe_prefix = prefix.strip("/")
    key = f"{safe_prefix}/{uuid.uuid4().hex}.{ext}"
    s3 = get_neon_s3_client()

    post = s3.generate_presigned_post(
        Bucket=bucket,
        Key=key,
        Fields={"Content-Type": content_type},
        Conditions=[
            {"Content-Type": content_type},
            ["content-length-range", 1, max_bytes],
        ],
        ExpiresIn=120,
    )
    return {"key": key, "upload": post}


def generate_presigned_download(key: str, *, bucket: str | None = None, expires_in: int = 300) -> str:
    s3 = get_neon_s3_client()
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket or settings.NEON_PRIVATE_BUCKET, "Key": key},
        ExpiresIn=expires_in,
    )


def get_public_object_url(key: str) -> str:
    """Resolves a Neon public bucket key (uploads/...) to its direct HTTPS URL."""
    if not key:
        return ""
    if key.startswith("http://") or key.startswith("https://"):
        return key
    if not settings.AWS_ENDPOINT_URL_S3:
        return ""
    return f"{settings.AWS_ENDPOINT_URL_S3.rstrip('/')}/{settings.NEON_PUBLIC_BUCKET}/{key.lstrip('/')}"


def verify_magic_bytes(header: bytes, expected_format: str) -> bool:
    """Checks file header magic bytes without requiring native libmagic binaries."""
    fmt = (expected_format or "").upper()
    if fmt == "PDF":
        return header.startswith(b"%PDF-")
    if fmt in {"PPTX", "DOCX"}:
        return header.startswith(b"PK\x03\x04")
    if fmt in {"PPT", "DOC"}:
        return header.startswith(b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1")
    return False

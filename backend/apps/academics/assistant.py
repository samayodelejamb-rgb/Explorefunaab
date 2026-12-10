"""Helpers to extract and excerpt uploaded PDF course materials for FUNAAB AI."""

import io
import re

from django.conf import settings
from django.core.cache import cache
from pypdf import PdfReader

from apps.academics.models import CourseMaterial
from core.storage import get_neon_s3_client

MAX_EXTRACTED_PAGES = 10
MAX_CACHED_CHARS = 12000
MAX_EXCERPT_CHARS = 2400
CACHE_TTL_SECONDS = 60 * 60 * 24


def _clean_whitespace(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def _select_query_excerpt(full_text: str, query: str) -> str:
    if not full_text:
        return ""
    tokens = [tok for tok in re.findall(r"[a-z0-9]{2,}", (query or "").lower()) if len(tok) >= 2]
    if not tokens:
        return full_text[:MAX_EXCERPT_CHARS]

    lower = full_text.lower()
    best_pos = -1
    best_hits = 0
    step = 200
    window = MAX_EXCERPT_CHARS

    for start in range(0, len(full_text), step):
        chunk = lower[start : start + window]
        hits = sum(1 for tok in tokens if tok in chunk)
        if hits > best_hits:
            best_hits = hits
            best_pos = start

    if best_pos < 0:
        return full_text[:MAX_EXCERPT_CHARS]

    slice_start = max(0, best_pos - 120)
    excerpt = full_text[slice_start : slice_start + MAX_EXCERPT_CHARS].strip()
    if slice_start > 0:
        excerpt = f"...{excerpt}"
    return excerpt


def extract_material_content(material: CourseMaterial, *, query: str = "") -> dict:
    """Return cached PDF text excerpts (or metadata fallback) for a CourseMaterial."""
    base = {
        "id": str(material.id),
        "course_code": material.course_code,
        "course_title": material.course_title,
        "title": material.title,
        "kind": material.kind,
        "session": material.session,
        "department": material.department,
        "level": material.level,
        "format": material.format,
        "uploaded_by": material.uploaded_by,
        "has_download": bool(material.file_key),
    }

    cache_key = f"academics:material_text:{material.id}"
    cached = cache.get(cache_key)

    if cached is None:
        if (
            not material.file_key
            or not settings.AWS_ENDPOINT_URL_S3
            or (material.format or "").upper() != "PDF"
        ):
            return {
                **base,
                "source": "metadata_only",
                "total_pages": 0,
                "pages_read": 0,
                "excerpt": (
                    f"{material.course_code} — {material.course_title}: {material.title} "
                    f"({material.kind}, {material.session})."
                ),
            }

        try:
            s3 = get_neon_s3_client()
            resp = s3.get_object(Bucket=settings.NEON_PRIVATE_BUCKET, Key=material.file_key)
            raw_bytes = resp["Body"].read()
            reader = PdfReader(io.BytesIO(raw_bytes))
            total_pages = len(reader.pages)
            pages_to_read = min(total_pages, MAX_EXTRACTED_PAGES)
            parts = []
            for idx in range(pages_to_read):
                page_text = _clean_whitespace(reader.pages[idx].extract_text() or "")
                if page_text:
                    parts.append(f"[Page {idx + 1}] {page_text}")
                if sum(len(p) for p in parts) >= MAX_CACHED_CHARS:
                    break
            full_text = "\n\n".join(parts)[:MAX_CACHED_CHARS]
            cached = {
                "source": "pdf" if full_text else "pdf_no_text",
                "total_pages": total_pages,
                "pages_read": pages_to_read,
                "text": full_text,
            }
            cache.set(cache_key, cached, timeout=CACHE_TTL_SECONDS)
        except Exception:
            return {
                **base,
                "source": "metadata_only",
                "total_pages": 0,
                "pages_read": 0,
                "excerpt": (
                    f"{material.course_code} — {material.course_title}: {material.title} "
                    f"({material.kind}, {material.session})."
                ),
            }

    excerpt = _select_query_excerpt(cached.get("text", ""), query)
    if not excerpt:
        excerpt = f"{material.course_code} — {material.course_title}: {material.title} ({material.kind}, {material.session})."

    return {
        **base,
        "source": cached.get("source", "metadata_only"),
        "total_pages": cached.get("total_pages", 0),
        "pages_read": cached.get("pages_read", 0),
        "excerpt": excerpt,
    }

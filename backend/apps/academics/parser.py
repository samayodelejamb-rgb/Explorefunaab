from datetime import datetime, time, timedelta
import re
from zoneinfo import ZoneInfo
from django.utils import timezone
from apps.academics.timtec import get_timtec_data
from apps.places.models import CampusPlace

LAGOS_TZ = ZoneInfo("Africa/Lagos")

COURSE_CODE_RE = re.compile(r"\b([A-Za-z]{2,4})\s*-?\s*(\d{3})\b")
TIME_RE = re.compile(
    r"\b((?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm)(?:\s*[-–to]+\s*(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm))?|"
    r"(?:[01]?\d|2[0-3]):[0-5]\d)\b",
    re.IGNORECASE,
)

CANCEL_KEYWORDS = (
    "no class",
    "no lecture",
    "cancel",
    "cancelled",
    "canceled",
    "won't hold",
    "wont hold",
    "not holding",
    "no more holding",
    "off today",
    "lecturer traveling",
    "lecturer travelled",
    "postponed",
)
MOVED_KEYWORDS = (
    "moved to",
    "shifted to",
    "relocated",
    "holding at",
    "holding in",
    "now at",
    "now in",
    "venue",
    "changed to",
)
RESCHEDULE_KEYWORDS = (
    "rescheduled",
    "fix-up",
    "fixup",
    "make-up",
    "makeup",
    "shifted",
    "instead of",
)


def compute_expiry_datetime(expiry_scope: str) -> datetime:
    """Computes an Africa/Lagos end-of-day expiry timestamp for momentary class updates."""
    now_lagos = timezone.now().astimezone(LAGOS_TZ)
    today = now_lagos.date()

    if expiry_scope == "tomorrow":
        target_date = today + timedelta(days=1)
    elif expiry_scope == "this_week":
        # End of Sunday (weekday 6) of the current week
        days_until_sunday = max(0, 6 - today.weekday())
        target_date = today + timedelta(days=days_until_sunday)
    else:
        target_date = today

    return datetime.combine(target_date, time(23, 59, 59), tzinfo=LAGOS_TZ)


def _match_campus_venue(text: str) -> str:
    """Matches known FUNAAB TIMTEC venue codes or CampusPlace names inside raw rep text."""
    clean_lower = f" {text.lower()} "
    candidates = []

    timtec_venues = get_timtec_data().get("venues", {})
    for code in timtec_venues.keys():
        if code:
            candidates.append((len(code), code.strip().lower(), code))
            compact = code.replace(" ", "").strip().lower()
            if compact != code.strip().lower():
                candidates.append((len(compact), compact, code))

    for place_name in CampusPlace.objects.values_list("name", flat=True):
        if place_name:
            candidates.append((len(place_name), place_name.strip().lower(), place_name))

    # Prefer longest match first so "MP 01" beats "MP"
    candidates.sort(key=lambda item: item[0], reverse=True)

    for _, needle, label in candidates:
        escaped = re.escape(needle)
        if escaped and re.search(rf"(?<![a-z0-9]){escaped}(?![a-z0-9])", clean_lower):
            return label

    # Fallback regex for common FUNAAB hall abbreviations not yet in directory
    hall_match = re.search(
        r"\b((?:MP|JAO|NLT|SLT|COLENG|COLPHYS|COLBIOS|COLPLANT|COLAMRUD|COLANIM|COLMAS|COLFHEC|COLERM|COBFAS|VET|LAB)\s*[-]?\s*\d{0,2}[A-Za-z]?)\b",
        text,
        re.IGNORECASE,
    )
    if hall_match:
        return " ".join(hall_match.group(1).upper().split())
    return ""


def parse_class_update_text(raw_text: str) -> dict:
    """
    Deterministically parses a Course Rep's natural WhatsApp-style update into
    a structured ClassUpdate preview template in milliseconds.
    """
    cleaned = " ".join((raw_text or "").split()).strip()
    lower = cleaned.lower()

    course_code = ""
    code_match = COURSE_CODE_RE.search(cleaned)
    if code_match:
        course_code = f"{code_match.group(1).upper()} {code_match.group(2)}"

    time_match = TIME_RE.search(cleaned)
    new_time = " ".join(time_match.group(1).split()).upper() if time_match else ""
    new_venue = _match_campus_venue(cleaned)

    if any(kw in lower for kw in CANCEL_KEYWORDS):
        status_type = "cancelled"
    elif new_venue and any(kw in lower for kw in MOVED_KEYWORDS):
        status_type = "moved"
    elif new_time and any(kw in lower for kw in (*RESCHEDULE_KEYWORDS, *MOVED_KEYWORDS)):
        status_type = "rescheduled"
    elif new_venue:
        status_type = "moved"
    elif new_time:
        status_type = "rescheduled"
    else:
        status_type = "notice"

    if any(tok in lower for tok in ("tomorrow", "tmrw", "2mrw", "next class tomorrow")):
        expiry_scope = "tomorrow"
    elif any(
        tok in lower
        for tok in ("this week", "rest of the week", "friday", "saturday", "thursday", "wednesday", "tuesday")
    ):
        expiry_scope = "this_week"
    else:
        expiry_scope = "today"

    return {
        "course_code": course_code,
        "status_type": status_type,
        "new_time": new_time,
        "new_venue": new_venue,
        "expiry_scope": expiry_scope,
        "note": cleaned,
    }

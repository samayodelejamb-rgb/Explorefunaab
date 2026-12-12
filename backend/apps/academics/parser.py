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
    r"(?:1[0-2]|0?[1-9])\s*[-–]\s*(?:1[0-2]|0?[1-9])\s*(?:am|pm)|"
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
    "no dey hold",
    "no go hold",
    "class is off",
    "off today",
    "lecturer traveling",
    "lecturer travelled",
    "postponed",
)
MOVED_KEYWORDS = (
    "moved to",
    "move to",
    "move reach",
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

AMBIGUOUS_CONTEXT_MARKERS = (
    "submit",
    "assignment",
    "deadline",
    "before ",
    "maybe",
    "might ",
    "if ",
    "unless ",
    "either ",
    " or ",
    "instead of",
)

CHAT_NOISE_PREFIX_RE = re.compile(
    r"^(?:good\s+(?:morning|afternoon|evening)|hello|hi|hey|guys+|everyone|class|abeg|pls|please|fyi|announcement|update|attention)\b[\s,!.:;-]*",
    re.IGNORECASE,
)


def compute_expiry_datetime(expiry_scope: str) -> datetime:
    """Computes an Africa/Lagos end-of-day expiry timestamp for momentary class updates."""
    now_lagos = timezone.now().astimezone(LAGOS_TZ)
    today = now_lagos.date()

    if expiry_scope == "tomorrow":
        target_date = today + timedelta(days=1)
    elif expiry_scope == "this_week":
        days_until_sunday = max(0, 6 - today.weekday())
        target_date = today + timedelta(days=days_until_sunday)
    else:
        target_date = today

    return datetime.combine(target_date, time(23, 59, 59), tzinfo=LAGOS_TZ)


def _clean_student_note(raw_text: str) -> str:
    """Strips conversational WhatsApp greetings/fillers into a crisp student-facing summary."""
    text = " ".join((raw_text or "").split()).strip()
    for _ in range(3):
        stripped = CHAT_NOISE_PREFIX_RE.sub("", text).strip()
        if stripped == text or not stripped:
            break
        text = stripped
    if text:
        text = text[0].upper() + text[1:]
    return text[:600]


def _normalize_venue_shorthand(token: str) -> str:
    clean = " ".join(token.upper().split())
    mp_match = re.match(r"^MP\s*-?\s*0?([1-9])$", clean)
    if mp_match:
        return f"MP 0{mp_match.group(1)}"
    return clean


def _match_campus_venues(text: str) -> list[str]:
    """Matches known FUNAAB TIMTEC venue codes or CampusPlace names inside raw rep text."""
    clean_lower = f" {text.lower()} "
    candidates = []

    timtec_venues = get_timtec_data().get("venues", {})
    for code in timtec_venues.keys():
        if not code:
            continue
        low = code.strip().lower()
        candidates.append((len(low), low, code))
        compact = low.replace(" ", "")
        if compact != low:
            candidates.append((len(compact), compact, code))
        # Also match MP1 / MP 1 shorthand for MP 01..09
        mp_short = re.match(r"^mp\s*0([1-9])$", low)
        if mp_short:
            n = mp_short.group(1)
            candidates.append((len(f"mp {n}"), f"mp {n}", code))
            candidates.append((len(f"mp{n}"), f"mp{n}", code))

    for place_name in CampusPlace.objects.values_list("name", flat=True):
        if place_name:
            candidates.append((len(place_name), place_name.strip().lower(), place_name))

    candidates.sort(key=lambda item: item[0], reverse=True)

    found = []
    seen = set()
    for _, needle, label in candidates:
        escaped = re.escape(needle)
        if escaped and re.search(rf"(?<![a-z0-9]){escaped}(?![a-z0-9])", clean_lower):
            norm = label.strip().upper()
            if norm not in seen:
                seen.add(norm)
                found.append(label)

    if not found:
        for hall_match in re.finditer(
            r"\b((?:MP|JAO|NLT|SLT|COLENG|COLPHYS|COLBIOS|COLPLANT|COLAMRUD|COLANIM|COLMAS|COLFHEC|COLERM|COBFAS|VET|LAB)\s*[-]?\s*\d{0,2}[A-Za-z]?)\b",
            text,
            re.IGNORECASE,
        ):
            normalized = _normalize_venue_shorthand(hall_match.group(1))
            if normalized not in seen:
                seen.add(normalized)
                found.append(normalized)

    return found


def parse_class_update_text(raw_text: str) -> dict:
    """
    Deterministically parses a Course Rep's natural WhatsApp-style update into
    a structured ClassUpdate template and decides whether human review is needed.
    """
    cleaned = " ".join((raw_text or "").split()).strip()
    lower = cleaned.lower()

    codes = []
    seen_codes = set()
    for dept, num in COURSE_CODE_RE.findall(cleaned):
        formatted = f"{dept.upper()} {num}"
        if formatted not in seen_codes:
            seen_codes.add(formatted)
            codes.append(formatted)
    course_code = codes[0] if codes else ""

    times = [" ".join(m.split()).upper() for m in TIME_RE.findall(cleaned)]
    new_time = times[0] if times else ""

    venues = _match_campus_venues(cleaned)
    new_venue = venues[0] if venues else ""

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

    review_reason = ""
    if len(codes) > 1:
        review_reason = "Multiple course codes found — confirm which course this alert belongs to."
    elif len(times) > 1 or len(venues) > 1:
        review_reason = "Multiple times or venues mentioned — confirm the final venue/time."
    elif any(marker in lower for marker in AMBIGUOUS_CONTEXT_MARKERS):
        review_reason = "Conditional or deadline wording detected — confirm the details before posting."
    elif not course_code:
        review_reason = "Course code wasn't explicitly detected — add it or post as a general notice."
    elif status_type == "notice":
        review_reason = "General notice detected — review summary before publishing."
    elif status_type == "moved" and not new_venue:
        review_reason = "Venue change detected without a clear hall name — confirm destination."

    needs_review = bool(review_reason)
    if not needs_review:
        confidence = "high"
    elif course_code and status_type != "notice":
        confidence = "medium"
    else:
        confidence = "low"

    return {
        "course_code": course_code,
        "status_type": status_type,
        "new_time": new_time,
        "new_venue": new_venue,
        "expiry_scope": expiry_scope,
        "note": _clean_student_note(cleaned),
        "confidence": confidence,
        "needs_review": needs_review,
        "review_reason": review_reason,
    }

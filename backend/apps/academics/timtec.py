"""Loader and query helpers for the official 2026/2027 FUNAAB TIMTEC v4.0 timetable."""

from functools import lru_cache
import json
from pathlib import Path
import re

TIMTEC_JSON_PATH = Path(__file__).resolve().parent / "timtec_v4.json"

COURSE_DESCRIPTIONS = {
    "AAD": ("Agricultural Administration", 2),
    "ABE": ("Agricultural & Bio-Resources Engineering", 3),
    "ABG": ("Animal Breeding & Genetics", 3),
    "ACC": ("Accounting Principles & Practice", 3),
    "AEM": ("Agricultural Economics & Farm Management", 3),
    "AER": ("Agribusiness & Extension Methods", 2),
    "AGE": ("Agricultural Engineering Fundamentals", 2),
    "AGR": ("General Agriculture & Farm Practice", 2),
    "AGX": ("Agricultural Practice & Extension", 2),
    "AGY": ("Applied Genetics & Animal Yield", 3),
    "ANA": ("Human & Comparative Anatomy", 3),
    "ANN": ("Animal Nutrition", 3),
    "ANP": ("Animal Production & Health", 3),
    "ANS": ("Animal Science & Husbandry", 3),
    "APH": ("Animal Physiology", 3),
    "ARD": ("Agricultural Extension & Rural Development", 3),
    "BAM": ("Business Administration & Management", 3),
    "BCH": ("Biochemistry", 3),
    "BFN": ("Banking & Finance", 3),
    "BIO": ("General & Applied Biology", 3),
    "BOT": ("Pure & Applied Botany", 3),
    "BUA": ("Business Analysis & Operations", 2),
    "CBS": ("Biological Sciences Module", 2),
    "CEE": ("Entrepreneurship & Cooperative Studies", 2),
    "CHM": ("Chemistry", 3),
    "CLT": ("Clothing & Textile Design", 2),
    "CMS": ("Communication & Media Studies", 2),
    "COS": ("Computing & Programming Fundamentals", 3),
    "CPS": ("Crop Production & Pest Studies", 2),
    "CPT": ("Crop Protection", 3),
    "CRD": ("Cooperative & Rural Development", 2),
    "CSA": ("Climate-Smart Agriculture", 2),
    "CSC": ("Computer Science", 3),
    "CVE": ("Civil Engineering", 3),
    "CYB": ("Cyber Security", 3),
    "DES": ("Development Economics", 2),
    "DTS": ("Data Science & Analytics", 3),
    "ECO": ("Economics", 3),
    "EEE": ("Electrical & Electronics Engineering", 3),
    "ELE": ("Electrical Engineering", 3),
    "EMT": ("Environmental Management & Toxicology", 3),
    "ENT": ("Entrepreneurship Studies", 2),
    "ETS": ("Entrepreneurial Theory & Practice", 3),
    "FAA": ("Landscape & Floral Horticulture", 2),
    "FCS": ("Food & Consumer Sciences", 2),
    "FIN": ("Corporate Finance", 3),
    "FIS": ("Aquaculture & Fisheries Management", 3),
    "FRM": ("Forestry Resources Management", 3),
    "FST": ("Food Science & Technology", 3),
    "FWM": ("Forestry & Wildlife Management", 3),
    "FWP": ("Wood & Forest Products", 3),
    "GET": ("General Engineering & Workshop", 2),
    "GEY": ("Engineering Geology", 2),
    "GLR": ("Applied Geology", 3),
    "GLY": ("Geology", 3),
    "GNS": ("General Studies", 2),
    "GST": ("General Studies & Communication", 2),
    "HLM": ("Hospitality & Lodging Management", 2),
    "HRT": ("Horticulture", 3),
    "HSM": ("Home Science & Management", 3),
    "HTM": ("Hospitality & Tourism Management", 3),
    "HWM": ("Hazardous Waste & Environmental Management", 2),
    "ICH": ("Industrial Chemistry", 3),
    "ICT": ("Information & Communication Technology", 3),
    "IFT": ("Information Technology", 3),
    "INS": ("Information Systems", 3),
    "LIS": ("Library & Information Science", 3),
    "MCB": ("Microbiology", 3),
    "MCE": ("Mechanical Engineering", 3),
    "MEE": ("Engineering Drawing & Mechanics", 2),
    "MGS": ("Management & Organizational Studies", 2),
    "MTE": ("Mechatronics Engineering", 3),
    "MTH": ("Mathematics", 3),
    "MTS": ("Mathematical Sciences", 3),
    "NTD": ("Nutrition & Dietetics", 3),
    "NUT": ("Human Nutrition", 2),
    "PBS": ("Plant Breeding & Seed Technology", 3),
    "PCP": ("Plant Physiology & Crop Production", 3),
    "PHS": ("Physical & Geophysics", 3),
    "PHY": ("Physics", 3),
    "PIO": ("Human Physiology", 3),
    "POI": ("Political Economy & Policy", 2),
    "POL": ("Government & Public Policy", 2),
    "PRM": ("Pasture & Range Management", 3),
    "PRS": ("Forage & Rangeland Practical", 2),
    "SEN": ("Software Engineering", 3),
    "SOC": ("Sociology & Industrial Relations", 2),
    "SOS": ("Soil Science & Land Management", 3),
    "STA": ("Statistics", 3),
    "STS": ("Applied Statistics", 3),
    "VAN": ("Veterinary Anatomy", 3),
    "VBA": ("Veterinary Applied Anatomy", 3),
    "VBB": ("Veterinary Bacteriology", 3),
    "VBC": ("Veterinary Biochemistry", 3),
    "VBM": ("Veterinary Microbiology", 3),
    "VBP": ("Veterinary Parasitology", 3),
    "VCC": ("Veterinary Clinical Practice", 3),
    "VCH": ("Veterinary Pharmacology Lab", 2),
    "VCM": ("Veterinary Clinical Medicine", 3),
    "VCS": ("Veterinary Surgery", 3),
    "VCT": ("Veterinary Theriogenology", 3),
    "VHM": ("Veterinary Public Health", 3),
    "VMD": ("Veterinary Medicine", 3),
    "VPC": ("Veterinary Pathology Clinic", 3),
    "VPM": ("Veterinary Preventive Medicine", 3),
    "VPR": ("Veterinary Pharmacology", 3),
    "VPT": ("Veterinary Pathology", 3),
    "VPY": ("Veterinary Physiology", 3),
    "WMA": ("Water Resources & Agrometeorology", 3),
    "WRM": ("Water Resources Management", 3),
    "WSH": ("Watershed Hydrology", 2),
    "ZOO": ("Pure & Applied Zoology", 3),
}

# Foundational university-wide & multi-college 100L/200L TIMTEC courses.
# For multi-section courses (A-G), we map the lead hall cleanly per student's timetable
# while keeping every section searchable in the master TIMTEC view.
SHARED_100L_SCIENCES_PREFIXES = (
    "CHM 101 (A)", "CHM 103 (A)", "CHM 107", "CHM 191",
    "PHY 101/PHS 101 (A)", "PHY 101/PHS 101 [A]", "PHY 103/PHY 105 (A)", "PHY 103/PHY 105(A)", "PHS 191/PHY 107",
    "MTS 101 (A)", "MTS 103", "MTS 105 (A)", "MTH 101",
    "BIO 101 [A]", "BIO 103", "BIO 107/191", "CSC 101/COS 101",
    "GST 111 (A)", "GST 112", "GNS 101", "GNS 111", "ENT 101", "PCP 191",
)
SHARED_100L_COLENDS_PREFIXES = (
    "GST 111 (E)", "GST 112", "GNS 101", "GNS 111", "ENT 101", "ENT 103", "ENT 105",
)
SHARED_200L_AGRIC_PREFIXES = ("AGR 201(A)", "AGR 203(A)", "AGR 205/FIS 201", "GNS 201 (A)", "GNS 203(A)", "ENT 211")
SHARED_200L_GENERAL_PREFIXES = ("GNS 201 (A)", "GNS 203(A)", "GNS 204", "ENT 211")

SCIENCE_COLLEGES = {
    "COLAMRUD", "COLANIM", "COLPLANT", "COLERM", "COLFHEC", "COLBIOS", "COLPHYS", "COLCOMPS", "COLENG", "COLVET"
}
AGRIC_COLLEGES = {"COLAMRUD", "COLANIM", "COLPLANT", "COLERM", "COLFHEC"}


@lru_cache(maxsize=1)
def get_timtec_data() -> dict:
    with TIMTEC_JSON_PATH.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    # Build uppercase alias lookup for quick venue metadata enrichment
    venues = data.get("venues", {})
    alias_map = {}
    for k, meta in venues.items():
        alias_map[k.upper()] = {**meta, "code": k}
        alias_map[k.upper().replace(" ", "")] = {**meta, "code": k}
    data["_venue_lookup"] = alias_map
    return data


def enrich_venue_info(venue_text: str) -> dict | None:
    """Resolve official building, floor, seat capacity, and landmark for any TIMTEC venue string."""
    if not venue_text:
        return None
    data = get_timtec_data()
    lookup = data["_venue_lookup"]
    clean = " ".join(str(venue_text).upper().split())
    clean = clean.replace("4OO", "400").replace("CI-C3", "C1-C3").replace("MAMHOOD", "MAHMOOD").replace("CENT AUD", "CENTS AUD")
    clean = re.sub(r"\b1000CAP\b", "1000 CAP", clean)

    candidates = [p.strip() for p in re.split(r"[/,]", clean) if p.strip() and p.strip() != "VIRTUAL"]
    candidates.insert(0, clean)

    for cand in candidates:
        if cand in lookup:
            return lookup[cand]
        compact = cand.replace(" ", "")
        if compact in lookup:
            return lookup[compact]
        # Partial match longest key first
        for key in sorted(lookup.keys(), key=len, reverse=True):
            if len(key) >= 3 and key in cand:
                return lookup[key]
    return None


def search_master_timetable(
    *,
    query: str = "",
    day: str = "",
    level: str = "",
    college: str = "",
    venue: str = "",
    limit: int = 50,
) -> dict:
    data = get_timtec_data()
    slots = data.get("slots", [])

    q_clean = (query or "").strip().lower()
    q_tokens = [t for t in re.findall(r"[a-z0-9]+", q_clean) if len(t) >= 2]
    day_clean = (day or "").strip().lower()
    level_clean = (level or "").strip().upper()
    if level_clean == "ALL":
        level_clean = ""
    college_clean = (college or "").strip().upper()
    venue_clean = (venue or "").strip().lower()

    matched = []
    for slot in slots:
        if day_clean and slot["day"].lower() != day_clean:
            continue
        if level_clean and slot.get("level") != level_clean:
            continue
        if college_clean and not any(col == college_clean for col, _ in slot.get("scopes", [])):
            continue
        if venue_clean and venue_clean not in slot["venue"].lower():
            continue

        if q_tokens:
            meta = enrich_venue_info(slot["venue"])
            hay = " ".join([
                slot["course"],
                slot["venue"],
                slot["day"],
                slot.get("level") or "",
                meta["building"] if meta else "",
                meta.get("landmark", "") if meta else "",
                " ".join(f"{c} {d}" for c, d in slot.get("scopes", [])),
            ]).lower()
            if not all(tok in hay for tok in q_tokens):
                continue

        matched.append({
            **slot,
            "venue_meta": enrich_venue_info(slot["venue"]),
        })
        if len(matched) >= limit:
            break

    return {
        "semester_label": data["semester_label"],
        "version": data["version"],
        "source": data["source"],
        "wednesday_sports": data["wednesday_sports"],
        "total_slots": len(slots),
        "filtered_count": len(matched),
        "venues": data["venues"],
        "slots": matched,
    }


def _describe_course(code: str) -> tuple[str, int]:
    clean = " ".join(code.split())
    m = re.match(r"^([A-Z]{2,4})\b", clean)
    prefix = m.group(1) if m else ""
    subject, units = COURSE_DESCRIPTIONS.get(prefix, ("University Course", 2))
    if "(P)" in clean.upper():
        return f"{subject} Practical ({clean})", 1
    return f"{subject} ({clean})", units


def build_college_timetable_rows(colleges: list) -> dict[str, list[tuple]]:
    """Build per-college (dept, level, code, title, units, lecturer, day, time, venue) rows from TIMTEC v4.0."""
    data = get_timtec_data()
    all_slots = data["slots"]

    shared_100l_science = [
        s for s in all_slots if any(s["course"].startswith(pfx) for pfx in SHARED_100L_SCIENCES_PREFIXES)
    ]
    shared_100l_colends = [
        s for s in all_slots if any(s["course"].startswith(pfx) for pfx in SHARED_100L_COLENDS_PREFIXES)
    ]
    shared_200l_agric = [
        s for s in all_slots if any(s["course"].startswith(pfx) for pfx in SHARED_200L_AGRIC_PREFIXES)
    ]
    shared_200l_general = [
        s for s in all_slots if any(s["course"].startswith(pfx) for pfx in SHARED_200L_GENERAL_PREFIXES)
    ]

    by_college_dept = {cid: [] for cid, _cname, _depts in colleges}
    seen_per_college = {cid: set() for cid, _cname, _depts in colleges}

    def add_row(cid: str, dept: str, slot: dict):
        level = slot.get("level") or ""
        course_code = slot["course"]
        key = (dept, level, course_code, slot["day"], slot["time"], slot["venue"])
        if key in seen_per_college[cid]:
            return
        seen_per_college[cid].add(key)
        title, units = _describe_course(course_code)
        lecturer = f"{cid} TIMTEC Schedule"
        by_college_dept[cid].append(
            (dept, level, course_code, title, units, lecturer, slot["day"], slot["time"], slot["venue"])
        )

    for slot in all_slots:
        for cid, dept in slot.get("scopes", []):
            if cid in by_college_dept:
                add_row(cid, dept, slot)

    for cid, _cname, depts in colleges:
        for dept in depts:
            if cid in SCIENCE_COLLEGES:
                for slot in shared_100l_science:
                    add_row(cid, dept, slot)
            elif cid == "COLENDS":
                for slot in shared_100l_colends:
                    add_row(cid, dept, slot)

            if cid in AGRIC_COLLEGES:
                for slot in shared_200l_agric:
                    add_row(cid, dept, slot)
            else:
                for slot in shared_200l_general:
                    add_row(cid, dept, slot)

    return by_college_dept

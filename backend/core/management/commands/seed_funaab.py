from django.core.management.base import BaseCommand
from django.db import transaction
from apps.academics.models import College, Course, CourseMaterial, Department, TimetablePackage, TimetableSlot
from apps.events.models import Announcement, CampusEvent
from apps.marketplace.models import Business, StudentListing
from apps.moderation.models import ModerationItem, Report
from apps.places.models import CampusPlace, PlaceCategory

COLLEGES = [
    ("COLAMRUD", "College of Agricultural Management and Rural Development", [
        "Agricultural Administration",
        "Agricultural Economics and Farm Management",
        "Agricultural Extension and Rural Development",
    ]),
    ("COLANIM", "College of Animal Science and Livestock Production", [
        "Animal Breeding and Genetics",
        "Animal Nutrition",
        "Animal Physiology",
        "Animal Production and Health",
        "Pasture and Range Management",
    ]),
    ("COLPLANT", "College of Plant Science and Crop Production", [
        "Crop Protection",
        "Horticulture",
        "Plant Breeding and Seed Technology",
        "Plant Physiology and Crop Production",
        "Soil Science and Land Management",
    ]),
    ("COLERM", "College of Environmental Resources Management", [
        "Aquaculture and Fisheries Management",
        "Environmental Management and Toxicology",
        "Forestry and Wildlife Management",
        "Water Resources Management and Agrometeorology",
        "Geology",
    ]),
    ("COLFHEC", "College of Food Science and Human Ecology", [
        "Food Science and Technology",
        "Home Science and Management (including Clothing and Textile)",
        "Hospitality and Tourism",
        "Nutrition and Dietetics",
    ]),
    ("COLBIOS", "College of Biosciences", [
        "Biochemistry",
        "Microbiology",
        "Pure and Applied Botany",
        "Pure and Applied Zoology",
        "Biotechnology, Public Health, and Medical Laboratory Science Programmes",
    ]),
    ("COLPHYS", "College of Physical Sciences", [
        "Chemistry (and Industrial Chemistry)",
        "Mathematics",
        "Physics (and Geophysics)",
        "Statistics",
    ]),
    ("COLCOMPS", "College of Computing Sciences", [
        "Computer Science",
        "Information Technology and ICT",
        "Software Engineering and Information Systems",
        "Cyber Security and Data Science",
    ]),
    ("COLENG", "College of Engineering", [
        "Agricultural and Bio-Resources Engineering",
        "Civil Engineering",
        "Electrical and Electronics Engineering",
        "Mechanical Engineering",
        "Mechatronics Engineering",
    ]),
    ("COLENDS", "College of Entrepreneurial and Development Studies", [
        "Accounting",
        "Banking and Finance",
        "Business Administration",
        "Economics",
        "Entrepreneurial Studies",
        "Library and Information Science",
    ]),
    ("COLVET", "College of Veterinary Medicine", [
        "Veterinary Anatomy",
        "Veterinary Medicine",
        "Veterinary Microbiology",
        "Veterinary Parasitology and Entomology",
        "Veterinary Pathology",
        "Veterinary Pharmacology and Toxicology",
        "Veterinary Physiology and Biochemistry",
        "Veterinary Public Health and Preventive Medicine",
        "Veterinary Surgery and Theriogenology",
    ]),
]

PLACE_CATEGORIES = [
    ("lecture-halls", "Lecture halls"),
    ("cbt-centres", "CBT centres"),
    ("food", "Food"),
    ("hangouts", "Hangouts"),
    ("sports", "Sports"),
    ("services", "Services"),
]

PLACES = [
    ("colamrud-lt-1", "COLAMRUD LT 1", "lecture-halls", "Used for AEC 301 on Thursdays"),
    ("colamrud-lt-2", "COLAMRUD LT 2", "lecture-halls", "Used for AEC 301 on Wednesdays"),
    ("new-lecture-theatre", "New Lecture Theatre", "lecture-halls", "Used for STA 205"),
    ("engineering-lecture-theatre", "Engineering Lecture Theatre", "lecture-halls", "Used for EEE 201"),
    ("julius-okojie-auditorium", "Julius Okojie Auditorium", "lecture-halls", "Used for GNS 301 on Fridays"),
    ("main-auditorium", "Main Auditorium", "lecture-halls", "Hosts big events such as TechFest"),
    ("ict-centre", "ICT Centre", "cbt-centres", "Hosts ICT events and CBT exams"),
    ("iya-kudi-suya-spot", "Iya Kudi Suya Spot", "food", "Popular after dark"),
    ("mama-t-s-kitchen", "Mama T's Kitchen", "food", "Best jollof on campus"),
    ("camp-gate-grill", "Camp Gate Grill", "food", "Quick bites"),
    ("student-centre-lounge", "Student Centre Lounge", "hangouts", "Good wifi"),
    ("coleng-courtyard", "COLENG Courtyard", "hangouts", "Quiet and shaded"),
    ("sports-complex", "Sports Complex", "sports", "Football, courts, gym"),
    ("university-library", "University Library", "services", "Extended hours ahead of exams"),
    ("camp-gate", "Camp Gate", "services", "Shuttle stop"),
]

VENDORS = [
    ("Mama T's Kitchen", "Food", "0803 555 0142", "Behind Student Centre, FUNAAB Camp", "Closes 10:00 PM", True, True, Business.Status.APPROVED, "vendors/mama-t-s-kitchen.jpg"),
    ("The Sneaker Plug", "Fashion", "0806 221 9034", "Shop 4, Camp Gate Complex", "Closes 9:00 PM", True, True, Business.Status.APPROVED, "vendors/the-sneaker-plug.jpg"),
    ("FUNAAB Tech Hub", "Electronics", "0809 341 2211", "Student Centre Annex", "Closes 7:00 PM", True, True, Business.Status.APPROVED, "vendors/funaab-tech-hub.jpg"),
    ("Glow & Style", "Fashion", "0811 223 4455", "Camp Gate Plaza", "Closes 8:00 PM", True, True, Business.Status.APPROVED, "vendors/glow-and-style.jpg"),
    ("Iya Kudi Suya Spot", "Food", "0805 667 8899", "Behind SUB", "Closes 11:00 PM", True, True, Business.Status.APPROVED, "vendors/iya-kudi-suya-spot.jpg"),
    ("CampusPrint Hub", "Services", "0802 998 7766", "Opposite COLENG", "Closes 6:00 PM", True, True, Business.Status.APPROVED, "vendors/campusprint-hub.jpg"),
    ("QuickFix Phone Repairs", "Services", "0815 330 9982", "Camp Gate Complex", "Opens 9:00 AM", False, False, Business.Status.APPROVED, "vendors/quickfix-phone-repairs.jpg"),
    ("GadgetZone Abeokuta", "Electronics", "0708 112 3344", "Isolu Road", "Closes 7:30 PM", True, False, Business.Status.APPROVED, "vendors/gadgetzone-abeokuta.jpg"),
    ("Naija Bites Express", "Food", "0812 440 7761", "Amosun Hall Frontage", "Opens 8:00 AM", True, False, Business.Status.PENDING, ""),
    ("PixelWorks Design Studio", "Services", "0701 998 2213", "Off Idi-Aba Road", "Opens 9:00 AM", True, False, Business.Status.PENDING, ""),
]

LISTINGS = [
    ("Reading table + chair, barely used", 1200000, "Femi O.", "listings/reading-table-chair-barely-used.jpg"),
    ("Used HP EliteBook, 8GB RAM", 18500000, "Chidera A.", "listings/used-hp-elitebook-8gb-ram.jpg"),
    ("MTH 101-301 textbook bundle", 850000, "Blessing N.", "listings/mth-101-301-textbook-bundle.jpg"),
    ("Mini fridge, works perfectly", 2500000, "Emeka U.", "listings/mini-fridge-works-perfectly.jpg"),
]

EVENTS = [
    ("TechFest 2026", "Entertainment", "Fri, 6 Nov", "Main Auditorium", "NGN 1,500", 2400, "A full day of tech talks, product demos, and live coding battles.", "events/techfest-2026.jpg"),
    ("Food Festival", "Food Festival", "Sun, 8 Nov", "Student Centre", "NGN 500", 1800, "Campus vendors and local food businesses set up stalls across the Student Centre grounds.", "events/food-festival.jpg"),
    ("Inter-College Football", "Sports", "Tue, 10 Nov", "Sports Complex", "Free", 1200, "Group-stage matches in this semester's Inter-College football tournament.", "events/inter-college-football.jpg"),
    ("Career Fair 2026", "Career", "Fri, 13 Nov", "ICT Centre", "Free", 986, "Meet recruiters from agribusiness, tech, and finance employers.", "events/career-fair-2026.jpg"),
    ("Hall Week: Amosun Hall", "Entertainment", "Sun, 15 Nov", "Amosun Hall Grounds", "NGN 1,000", 631, "A week of games, music, and inter-room competitions.", "events/hall-week-amosun-hall.jpg"),
    ("Agric Economics Dept Dinner", "Academic", "Mon, 16 Nov", "Conference Hotel, Abeokuta", "NGN 3,500", 158, "End-of-session dinner and awards night.", "events/agric-economics-dept-dinner.jpg"),
]

MATERIALS = [
    ("COLAMRUD", "Agricultural Economics", "300L", "AEC 301", "Farm Management", "Farm Management: lecture notes, weeks 1 to 6", CourseMaterial.Kind.LECTURE_NOTES, "2025/2026", "PDF", "2.4 MB", "Prof. K. Sowunmi", "Lecturer"),
    ("COLAMRUD", "Agricultural Economics", "300L", "AEC 301", "Farm Management", "Farm Management past questions", CourseMaterial.Kind.PAST_QUESTIONS, "2023/2024", "PDF", "1.1 MB", "300L class rep", "Class rep"),
    ("COLAMRUD", "Agricultural Economics", "300L", "STA 205", "Statistics for Agric", "Probability basics: slides", CourseMaterial.Kind.SLIDES, "2025/2026", "PPTX", "5.2 MB", "Dr. F. Ogundele", "Lecturer"),
    ("COLAMRUD", "Agricultural Economics", "300L", "GNS 301", "Entrepreneurship Studies", "Business plan template", CourseMaterial.Kind.TEMPLATE, "2025/2026", "DOCX", "120 KB", "Explore FUNAAB admin", "Admin"),
]


class Command(BaseCommand):
    help = "Seeds FUNAAB colleges, departments, places, timetables, materials, vendors, listings, and events."

    @transaction.atomic
    def handle(self, *args, **options):
        valid_college_ids = [cid for cid, _, _ in COLLEGES]
        for cid, cname, depts in COLLEGES:
            college, _ = College.objects.update_or_create(id=cid, defaults={"name": cname})
            Department.objects.filter(college=college).exclude(name__in=depts).delete()
            for dname in depts:
                Department.objects.get_or_create(college=college, name=dname)
        Department.objects.exclude(college_id__in=valid_college_ids).delete()
        College.objects.exclude(id__in=valid_college_ids).delete()

        for slug, name in PLACE_CATEGORIES:
            PlaceCategory.objects.update_or_create(id=slug, defaults={"name": name})

        for slug, name, cat_slug, note in PLACES:
            cat = PlaceCategory.objects.get(id=cat_slug)
            CampusPlace.objects.update_or_create(
                id=slug,
                defaults={"name": name, "category": cat, "note": note, "image_key": f"places/{slug}.jpg"},
            )

        if not TimetablePackage.objects.exists():
            colamrud = College.objects.get(id="COLAMRUD")
            pkg = TimetablePackage.objects.create(
                college=colamrud,
                semester_label="2026/2027 First Semester",
                note="Venue changes for AEC 301 and STA 205, plus a new elective (GNS 301).",
                author_name="Platform Admin",
                author_role="Admin",
            )
            Course.objects.bulk_create([
                Course(package=pkg, code="AEC 301", title="Farm Management", units=3, lecturer="Prof. K. Sowunmi", department="Agricultural Economics", level="300L"),
                Course(package=pkg, code="STA 205", title="Statistics for Agric", units=2, lecturer="Dr. F. Ogundele", department="Agricultural Economics", level="300L"),
                Course(package=pkg, code="GNS 301", title="Entrepreneurship Studies", units=2, lecturer="Dr. A. Yusuf", department="Agricultural Economics", level="300L"),
            ])
            TimetableSlot.objects.bulk_create([
                TimetableSlot(package=pkg, day="Monday", time="9:00 - 11:00", course="AEC 301", venue="COLAMRUD LT 1", department="Agricultural Economics", level="300L"),
                TimetableSlot(package=pkg, day="Tuesday", time="11:00 - 1:00", course="STA 205", venue="New Lecture Theatre", department="Agricultural Economics", level="300L"),
                TimetableSlot(package=pkg, day="Friday", time="10:00 - 12:00", course="GNS 301", venue="Julius Okojie Auditorium", department="Agricultural Economics", level="300L"),
            ])

        for cid, dept, lvl, code, ctitle, title, kind, sess, fmt, size_lbl, up_by, up_role in MATERIALS:
            col = College.objects.get(id=cid)
            CourseMaterial.objects.update_or_create(
                course_code=code,
                title=title,
                defaults={
                    "college": col,
                    "department": dept,
                    "level": lvl,
                    "course_title": ctitle,
                    "kind": kind,
                    "session": sess,
                    "format": fmt,
                    "size_label": size_lbl,
                    "uploaded_by": up_by,
                    "uploader_role": up_role,
                    "verified": True,
                    "scan_status": CourseMaterial.ScanStatus.CLEAN,
                },
            )

        for title, cat, date_lbl, venue, price_lbl, interested, desc, img in EVENTS:
            CampusEvent.objects.get_or_create(
                title=title,
                defaults={
                    "category": cat,
                    "date_label": date_lbl,
                    "venue": venue,
                    "price_label": price_lbl,
                    "interested_count": interested,
                    "description": desc,
                    "image_key": img,
                },
            )

        if not Announcement.objects.exists():
            Announcement.objects.bulk_create([
                Announcement(title="First Semester Timetable Update", source="Senate Academic Office", tag="Academic"),
                Announcement(title="2025/2026 School Fees Update", source="Bursary Department", tag="Important"),
                Announcement(title="Hackers Secret 4.0 Recap", source="FUNAAB Tech Community", tag="Event"),
                Announcement(title="Library Extended Hours", source="Library Services", tag="Notice"),
            ])

        for name, cat, phone, loc, hrs, is_open, verified, b_status, img in VENDORS:
            Business.objects.get_or_create(
                name=name,
                defaults={
                    "category": cat,
                    "phone": phone,
                    "location": loc,
                    "hours": hrs,
                    "is_open": is_open,
                    "verified": verified,
                    "status": b_status,
                    "image_key": img,
                },
            )

        for title, price_kobo, seller, img in LISTINGS:
            StudentListing.objects.get_or_create(
                title=title,
                defaults={
                    "seller_name": seller,
                    "price_kobo": price_kobo,
                    "location": "Camp",
                    "condition": "Used",
                    "image_key": img,
                },
            )

        if not ModerationItem.objects.exists():
            ModerationItem.objects.bulk_create([
                ModerationItem(item_type="Listing", title="Used HP EliteBook, 8GB RAM", reason="Suspected duplicate listing", reported_by="System"),
                ModerationItem(item_type="Event", title="Off-Campus Party — Free Entry", reason="Unverified organizer, no venue confirmation", reported_by="2 students"),
            ])

        if not Report.objects.exists():
            Report.objects.bulk_create([
                Report(target="Listing: iPhone 14 Pro — Too Good Deal", reason="Seller asking for payment before meeting in person", reported_by="Anonymous"),
                Report(target="Business: QuickFix Phone Repairs", reason="Multiple complaints about undelivered repairs", reported_by="3 students"),
            ])

        self.stdout.write(self.style.SUCCESS("Seeded Explore FUNAAB complete dataset successfully."))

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
    ("COLAMRUD", "Agricultural Economics and Farm Management", "300L", "AEC 301", "Farm Management & Production Economics", "Farm Management: lecture notes, weeks 1 to 6", CourseMaterial.Kind.LECTURE_NOTES, "2025/2026", "PDF", "2.4 MB", "Prof. K. Sowunmi", "Lecturer"),
    ("COLAMRUD", "Agricultural Economics and Farm Management", "300L", "AEC 301", "Farm Management & Production Economics", "Farm Management past questions", CourseMaterial.Kind.PAST_QUESTIONS, "2023/2024", "PDF", "1.1 MB", "300L class rep", "Class rep"),
    ("COLAMRUD", "Agricultural Economics and Farm Management", "300L", "STA 205", "Statistics for Agric", "Probability basics: slides", CourseMaterial.Kind.SLIDES, "2025/2026", "PPTX", "5.2 MB", "Dr. F. Ogundele", "Lecturer"),
    ("COLAMRUD", "Agricultural Economics and Farm Management", "300L", "GNS 301", "Entrepreneurship Studies", "Business plan template", CourseMaterial.Kind.TEMPLATE, "2025/2026", "DOCX", "120 KB", "Explore FUNAAB admin", "Admin"),
]

MONDAY_SCHEDULES_BY_COLLEGE = {
    "COLAMRUD": [
        ("Agricultural Administration", "AAD 201", "Principles of Agricultural Administration", 2, "Dr. A. Ogunleye", "8:00 - 10:00", "COLAMRUD RC 101"),
        ("Agricultural Administration", "AAD 305", "Agricultural Policy & Institutional Governance", 3, "Prof. K. Sowunmi", "12:00 - 2:00", "COLAMRUD RC 201"),
        ("Agricultural Economics and Farm Management", "AEC 301", "Farm Management & Production Economics", 3, "Prof. K. Sowunmi", "9:00 - 11:00", "COLAMRUD RC 102"),
        ("Agricultural Economics and Farm Management", "AEC 315", "Agribusiness & Value Chain Analysis", 3, "Dr. O. Fashina", "1:00 - 3:00", "JAO 1"),
        ("Agricultural Extension and Rural Development", "AEX 301", "Diffusion & Adoption of Agricultural Innovations", 2, "Dr. T. Balogun", "10:00 - 12:00", "COLAMRUD RC 202"),
        ("Agricultural Extension and Rural Development", "AEX 307", "Rural Community Development & Communication", 3, "Prof. B. Adeokun", "2:00 - 4:00", "COLAMRUD RC 203"),
    ],
    "COLANIM": [
        ("Animal Breeding and Genetics", "ABG 301", "Principles of Quantitative & Molecular Genetics", 3, "Prof. M. Ozoje", "8:00 - 10:00", "CAD Auditorium"),
        ("Animal Breeding and Genetics", "ABG 311", "Livestock Breeding Plans & Selection Systems", 2, "Dr. S. Wheto", "12:00 - 2:00", "CAD LR 1"),
        ("Animal Nutrition", "ANN 202", "Nutritional Biochemistry & Feedstuff Analysis", 3, "Dr. F. Ogunwole", "9:00 - 11:00", "CAD LR 2"),
        ("Animal Nutrition", "ANN 305", "Ruminant & Monogastric Ration Formulation", 3, "Prof. A. Bamgbose", "1:00 - 3:00", "CAD Auditorium"),
        ("Animal Physiology", "ANP 201", "Comparative Anatomy & Neuro-Endocrine Physiology", 3, "Dr. T. Daramola", "8:00 - 10:00", "MP 01"),
        ("Animal Physiology", "ANP 304", "Environmental & Reproductive Physiology", 2, "Prof. O. Abioja", "11:00 - 1:00", "CAD LR 1"),
        ("Animal Production and Health", "APH 202", "Foundations of Sustainable Livestock Husbandry", 3, "Dr. I. Adeyinka", "10:00 - 12:00", "ANE 1"),
        ("Animal Production and Health", "APH 309", "Herd Biosecurity & Preventive Herd Health", 3, "Prof. M. Adekunle", "2:00 - 4:00", "CAD LR 2"),
        ("Pasture and Range Management", "PRM 301", "Forage Agronomy & Seed Production", 3, "Dr. O. Dele", "8:00 - 10:00", "CAD LR 2"),
        ("Pasture and Range Management", "PRM 306", "Rangeland Ecology & Grazing Systems", 2, "Dr. A. Jolaosho", "12:00 - 2:00", "COLANIM Pasture Plot Hall"),
    ],
    "COLPLANT": [
        ("Crop Protection", "CPT 301", "Agricultural Entomology & Integrated Pest Management", 3, "Prof. S. Pitan", "8:00 - 10:00", "CPL Auditorium"),
        ("Crop Protection", "CPT 305", "Plant Pathology & Mycological Diagnostics", 3, "Dr. O. Enikuomehin", "12:00 - 2:00", "COLPLANT R 205"),
        ("Horticulture", "HRT 203", "Principles of Pomology & Olericulture", 3, "Dr. T. Bodunde", "9:00 - 11:00", "COLPLANT R 206"),
        ("Horticulture", "HRT 307", "Floriculture & Landscape Design Studio", 2, "Dr. A. Olubode", "1:00 - 3:00", "CPL Auditorium"),
        ("Plant Breeding and Seed Technology", "PBT 302", "Cytogenetics & Crop Improvement Methods", 3, "Prof. C. Ojo", "10:00 - 12:00", "COLPLANT R 205"),
        ("Plant Breeding and Seed Technology", "PBT 308", "Commercial Seed Certification & Storage Tech", 2, "Dr. R. Adebisi", "2:00 - 4:00", "COLPLANT R 206"),
        ("Plant Physiology and Crop Production", "PCP 201", "Principles of Crop Physiology & Agronomy", 3, "Prof. J. Adigbo", "8:00 - 10:00", "ANE 2"),
        ("Plant Physiology and Crop Production", "PCP 304", "Farming Systems & Arable Crop Ecology", 3, "Dr. O. Okeleye", "12:00 - 2:00", "CPL Auditorium"),
        ("Soil Science and Land Management", "SOS 211", "Pedology & Principles of Soil Chemistry", 3, "Dr. G. Adejuyigbe", "9:00 - 11:00", "JAO 2"),
        ("Soil Science and Land Management", "SOS 306", "Soil Fertility Management & Land Evaluation", 3, "Prof. M. Busari", "1:00 - 3:00", "COLPLANT R 205"),
    ],
    "COLERM": [
        ("Aquaculture and Fisheries Management", "AQF 201", "Ichthyology & Freshwater Aquaculture Systems", 3, "Prof. W. Alegbeleye", "8:00 - 10:00", "COLERM LR 1"),
        ("Aquaculture and Fisheries Management", "AQF 305", "Fish Nutrition, Hatchery & Pond Engineering", 3, "Dr. O. Agbebi", "12:00 - 2:00", "COLERM Hatchery Hall"),
        ("Environmental Management and Toxicology", "EMT 301", "Environmental Impact Assessment & Auditing", 3, "Prof. O. Bada", "9:00 - 11:00", "COLERM Seminar Room"),
        ("Environmental Management and Toxicology", "EMT 307", "Ecotoxicology & Industrial Pollution Control", 3, "Dr. B. Ufoegbune", "1:00 - 3:00", "COLERM LR 2"),
        ("Forestry and Wildlife Management", "FWM 203", "Dendrology, Silviculture & Forest Mensuration", 3, "Dr. M. Onadeko", "10:00 - 12:00", "COLERM LR 1"),
        ("Forestry and Wildlife Management", "FWM 308", "Wildlife Ecology & Protected Area Conservation", 2, "Prof. O. Akinyemi", "2:00 - 4:00", "COLERM LR 2"),
        ("Water Resources Management and Agrometeorology", "WRM 301", "Surface Hydrology & Watershed Management", 3, "Prof. A. Martins", "8:00 - 10:00", "COLERM LR 2"),
        ("Water Resources Management and Agrometeorology", "WRM 304", "Applied Agrometeorology & Climate Modelling", 2, "Dr. S. Eruola", "11:00 - 1:00", "COLERM Seminar Room"),
        ("Geology", "GLY 201", "Mineralogy, Petrology & Structural Geology", 3, "Dr. T. Bayewu", "9:00 - 11:00", "MP 02"),
        ("Geology", "GLY 305", "Hydrogeology & Environmental Geophysics", 3, "Dr. O. Oloruntola", "1:00 - 3:00", "COLERM LR 1"),
    ],
    "COLFHEC": [
        ("Food Science and Technology", "FST 201", "Introduction to Food Processing & Preservation", 3, "Prof. L. Sanni", "8:00 - 10:00", "JAO 3"),
        ("Food Science and Technology", "FST 305", "Food Chemistry, Enzymology & Quality Control", 3, "Dr. O. Adebowale", "12:00 - 2:00", "Food Processing Lab"),
        ("Home Science and Management (including Clothing and Textile)", "HSM 201", "Textile Science, Apparel Design & Fibre Testing", 3, "Dr. F. Oguntona", "9:00 - 11:00", "COLFHEC LR 1"),
        ("Home Science and Management (including Clothing and Textile)", "HSM 304", "Family Resource Management & Interior Ergonomics", 2, "Dr. C. Alaba", "1:00 - 3:00", "COLFHEC LR 2"),
        ("Hospitality and Tourism", "HTM 202", "Hotel Operations & Sustainable Ecotourism", 3, "Dr. E. Kukoyi", "10:00 - 12:00", "COLFHEC LR 2"),
        ("Hospitality and Tourism", "HTM 306", "Culinary Arts, Events & Resort Management", 3, "Dr. S. Banjo", "2:00 - 4:00", "COLFHEC Hospitality Studio"),
        ("Nutrition and Dietetics", "NTD 201", "Macronutrients, Metabolism & Human Nutrition", 3, "Prof. I. Olayiwola", "8:00 - 10:00", "COLFHEC LR 1"),
        ("Nutrition and Dietetics", "NTD 305", "Clinical Dietetics & Community Nutritional Assessment", 3, "Dr. O. Onabanjo", "11:00 - 1:00", "COLFHEC Nutrition Lab"),
    ],
    "COLBIOS": [
        ("Biochemistry", "BCH 201", "Chemistry & Metabolism of Biomolecules", 3, "Prof. O. Adeosun", "8:00 - 10:00", "Prof. Olusola Oyewole LT"),
        ("Biochemistry", "BCH 303", "Enzymology, Bioenergetics & Molecular Biology", 3, "Dr. E. Somorin", "12:00 - 2:00", "COLBIOS Lab 1"),
        ("Microbiology", "MCB 201", "General Microbiology & Microbial Taxonomy", 3, "Prof. O. Ojo", "9:00 - 11:00", "JAO 1"),
        ("Microbiology", "MCB 304", "Industrial & Food Biotechnology Microbiology", 3, "Dr. A. Bankole", "1:00 - 3:00", "COLBIOS LR 2"),
        ("Pure and Applied Botany", "BOT 201", "Plant Anatomy, Lower Plants & Bryology", 3, "Dr. D. Kadiri", "10:00 - 12:00", "COLBIOS LR 2"),
        ("Pure and Applied Botany", "BOT 305", "Economic Botany & Phytomedicinal Taxonomy", 2, "Prof. O. Oyelakin", "2:00 - 4:00", "COLBIOS Herbarium Studio"),
        ("Pure and Applied Zoology", "ZOO 201", "Chordate Diversity & Comparative Anatomy", 3, "Prof. O. Idowu", "8:00 - 10:00", "ANE 1"),
        ("Pure and Applied Zoology", "ZOO 306", "Vector Biology & Applied Parasitology", 3, "Dr. H. Sam-Wobo", "12:00 - 2:00", "COLBIOS Zoology Lab"),
        ("Biotechnology, Public Health, and Medical Laboratory Science Programmes", "BTH 301", "Recombinant DNA Tech & Molecular Diagnostics", 3, "Dr. A. Popoola", "9:00 - 11:00", "Central Biotech Lab"),
        ("Biotechnology, Public Health, and Medical Laboratory Science Programmes", "MLS 304", "Clinical Haematology & Public Health Epidemiology", 3, "Dr. T. Akinsinde", "1:00 - 3:00", "MP 03"),
    ],
    "COLPHYS": [
        ("Chemistry (and Industrial Chemistry)", "CHM 201", "Organic Stereochemistry & Reaction Mechanisms", 3, "Prof. O. Bamkole", "8:00 - 10:00", "COLPHYS LT 1"),
        ("Chemistry (and Industrial Chemistry)", "CHM 305", "Industrial Process Chemistry & Spectroscopy", 3, "Dr. F. Adekunle", "12:00 - 2:00", "COLPHYS Chemistry Lab"),
        ("Mathematics", "MTS 211", "Real Analysis & Multivariable Vector Calculus", 3, "Prof. J. Oyesanya", "9:00 - 11:00", "COLPHYS LT 2"),
        ("Mathematics", "MTS 303", "Differential Equations & Numerical Linear Algebra", 3, "Dr. A. Lozano", "1:00 - 3:00", "Science Complex Room 104"),
        ("Physics (and Geophysics)", "PHS 201", "Electromagnetism, Optics & Wave Mechanics", 3, "Dr. S. Bamidele", "10:00 - 12:00", "COLPHYS LT 1"),
        ("Physics (and Geophysics)", "PHS 306", "Exploration Geophysics & Quantum Physics", 3, "Prof. B. Alabi", "2:00 - 4:00", "COLPHYS Physics Lab"),
        ("Statistics", "STS 201", "Probability Distributions & Statistical Inference", 3, "Dr. F. Ogundele", "8:00 - 10:00", "MP 02"),
        ("Statistics", "STS 304", "Experimental Design & Stochastic Processes", 3, "Prof. G. Dawodu", "11:00 - 1:00", "COLPHYS LT 2"),
    ],
    "COLCOMPS": [
        ("Computer Science", "CSC 301", "Data Structures & Algorithm Design", 3, "Dr. O. Fashina", "8:00 - 10:00", "COLCOMPS Lab A"),
        ("Computer Science", "CSC 305", "Operating Systems & Distributed Architecture", 3, "Prof. A. Sodiya", "12:00 - 2:00", "ICT Innovation Hub"),
        ("Information Technology and ICT", "IFT 201", "Enterprise Networking & Cloud Infrastructure", 3, "Dr. K. Aborisade", "9:00 - 11:00", "COLCOMPS Lab B"),
        ("Information Technology and ICT", "IFT 304", "Human-Computer Interaction & Web Systems", 3, "Dr. M. Arogundade", "1:00 - 3:00", "MPL"),
        ("Software Engineering and Information Systems", "SEN 301", "Software Architecture, UML & Agile Methods", 3, "Dr. O. Akinwale", "10:00 - 12:00", "ICT Innovation Hub"),
        ("Software Engineering and Information Systems", "SEN 308", "Database Systems & Software Quality Assurance", 3, "Dr. T. Folorunso", "2:00 - 4:00", "COLCOMPS Lab A"),
        ("Cyber Security and Data Science", "CYS 301", "Applied Cryptography & Network Defense", 3, "Prof. A. Sodiya", "8:00 - 10:00", "COLCOMPS Lab B"),
        ("Cyber Security and Data Science", "DSC 304", "Statistical Machine Learning & Data Mining", 3, "Dr. Y. Vincent", "11:00 - 1:00", "COLCOMPS Security Lab"),
    ],
    "COLENG": [
        ("Agricultural and Bio-Resources Engineering", "ABE 301", "Soil & Water Conservation Engineering", 3, "Prof. B. Adewumi", "8:00 - 10:00", "Obasanjo Building ABE LR"),
        ("Agricultural and Bio-Resources Engineering", "ABE 307", "Farm Power Machinery & Post-Harvest Systems", 3, "Dr. O. Sobukola", "12:00 - 2:00", "ENG-AUD"),
        ("Civil Engineering", "CVE 301", "Structural Mechanics & Strength of Materials", 3, "Engr. Prof. O. Badejo", "9:00 - 11:00", "Civil Design Studio"),
        ("Civil Engineering", "CVE 305", "Geotechnical Engineering & Surveying", 3, "Dr. K. Olufayo", "1:00 - 3:00", "ENG-AUD"),
        ("Electrical and Electronics Engineering", "EEE 201", "Circuit Theory & Network Analysis", 3, "Engr. T. Bakare", "10:00 - 12:00", "EEE Circuit Lab"),
        ("Electrical and Electronics Engineering", "EEE 304", "Signals, Systems & Power Electronics", 3, "Prof. I. Amusa", "2:00 - 4:00", "Obasanjo Building EEE LR"),
        ("Mechanical Engineering", "MCE 301", "Engineering Thermodynamics & Fluid Mechanics", 3, "Dr. A. Ismaila", "8:00 - 10:00", "Obasanjo Building MCE LR"),
        ("Mechanical Engineering", "MCE 306", "Kinematics of Machines & CAD Manufacturing", 3, "Engr. O. Lawal", "12:00 - 2:00", "COLENG Thermofluids Lab"),
        ("Mechatronics Engineering", "MTE 301", "Embedded Microcontrollers & Sensor Interfacing", 3, "Dr. O. Olowu", "9:00 - 11:00", "ENG-AUD"),
        ("Mechatronics Engineering", "MTE 305", "Control Systems & Industrial Robotics", 3, "Engr. S. Adesina", "1:00 - 3:00", "Obasanjo Building MCE LR"),
    ],
    "COLENDS": [
        ("Accounting", "ACC 201", "Financial Accounting & IFRS Reporting", 3, "Prof. F. Okpala", "8:00 - 10:00", "COLENDS Auditorium"),
        ("Accounting", "ACC 305", "Auditing, Assurance & Nigerian Taxation", 3, "Dr. O. Egbide", "12:00 - 2:00", "COLENDS LR 101"),
        ("Banking and Finance", "BFN 207", "Money, Banking & Financial Markets", 3, "Dr. A. Olowofeso", "9:00 - 11:00", "COLENDS LR 202"),
        ("Banking and Finance", "BFN 301", "Corporate Finance & Investment Portfolio Theory", 3, "Prof. R. Adebayo", "1:00 - 3:00", "COLENDS Auditorium"),
        ("Business Administration", "BAM 205", "Principles of Management & Organisational Behaviour", 3, "Dr. C. Agwu", "10:00 - 12:00", "COLENDS LR 101"),
        ("Business Administration", "BAM 304", "Operations Strategy & Supply Chain Logistics", 3, "Dr. O. Akindipe", "2:00 - 4:00", "JAO 2"),
        ("Economics", "ECO 201", "Intermediate Microeconomic Theory", 3, "Prof. I. Akpan", "8:00 - 10:00", "JAO 2"),
        ("Economics", "ECO 306", "Econometrics & Development Economics", 3, "Dr. S. Oseni", "12:00 - 2:00", "COLENDS LR 202"),
        ("Entrepreneurial Studies", "ETS 201", "Venture Creation, Ideation & Feasibility Studies", 2, "Dr. A. Yusuf", "9:00 - 11:00", "Enterprise Studio"),
        ("Entrepreneurial Studies", "ETS 305", "Social Innovation & SME Financial Growth", 3, "Dr. M. Adebisi", "1:00 - 3:00", "MP 01"),
        ("Library and Information Science", "LIS 201", "Knowledge Organisation, Cataloguing & Classification", 3, "Dr. O. Salaam", "10:00 - 12:00", "Nimbe Adedipe Library Hall"),
        ("Library and Information Science", "LIS 304", "Digital Repositories & Metadata Standards", 2, "Dr. R. Onifade", "2:00 - 4:00", "Enterprise Studio"),
    ],
    "COLVET": [
        ("Veterinary Anatomy", "VAN 201", "Gross Comparative Anatomy of Domestic Animals", 3, "Prof. O. Olopade", "8:00 - 10:00", "VET 200 LT"),
        ("Veterinary Anatomy", "VAN 204", "Veterinary Histology & Developmental Embryology", 3, "Dr. A. Omirinde", "12:00 - 2:00", "COLVET Anatomy Lab"),
        ("Veterinary Medicine", "VTM 401", "Large Animal Internal Medicine & Diagnostics", 3, "Prof. M. Otesile", "9:00 - 11:00", "VET 400 Clinic"),
        ("Veterinary Medicine", "VTM 502", "Small Animal Companion Medicine & Cardiology", 3, "Dr. A. Adebiyi", "1:00 - 3:00", "VET-AUD"),
        ("Veterinary Microbiology", "VMB 301", "Veterinary Bacteriology & Mycology", 3, "Prof. B. Ojo", "10:00 - 12:00", "VET 300 LT"),
        ("Veterinary Microbiology", "VMB 305", "Veterinary Virology & Immunology", 3, "Dr. O. Oluwayelu", "2:00 - 4:00", "COLVET Micro Lab"),
        ("Veterinary Parasitology and Entomology", "VPE 301", "Veterinary Helminthology & Protozoology", 3, "Prof. O. Takeet", "8:00 - 10:00", "VET 300 LT"),
        ("Veterinary Parasitology and Entomology", "VPE 304", "Acarology, Veterinary Entomology & Vector Control", 2, "Dr. B. Adeyemi", "11:00 - 1:00", "COLVET Parasitology Lab"),
        ("Veterinary Pathology", "VPT 302", "General & Systemic Veterinary Pathology", 3, "Prof. A. Oluwole", "9:00 - 11:00", "VET-AUD"),
        ("Veterinary Pathology", "VPT 403", "Clinical Pathology & Necropsy Diagnostics", 3, "Dr. T. Adebayo", "1:00 - 3:00", "VET Necropsy Hall"),
        ("Veterinary Pharmacology and Toxicology", "VPX 301", "Autonomic & Antimicrobial Veterinary Pharmacology", 3, "Prof. S. Saba", "8:00 - 10:00", "COLVET Pharma Theatre"),
        ("Veterinary Pharmacology and Toxicology", "VPX 305", "Veterinary Toxicology & Drug Residue Safety", 2, "Dr. O. Oyagbemi", "12:00 - 2:00", "VET 300 LT"),
        ("Veterinary Physiology and Biochemistry", "VPB 201", "Systemic Veterinary Physiology & Hematology", 3, "Prof. T. Oyewopo", "10:00 - 12:00", "VET 200 LT"),
        ("Veterinary Physiology and Biochemistry", "VPB 205", "Veterinary Clinical Biochemistry & Endocrinology", 3, "Dr. A. Olatunji", "2:00 - 4:00", "VET Physiology Lab"),
        ("Veterinary Public Health and Preventive Medicine", "VPH 401", "Zoonoses, Meat Hygiene & Food Safety Inspection", 3, "Prof. O. Cadmus", "8:00 - 10:00", "VET-AUD"),
        ("Veterinary Public Health and Preventive Medicine", "VPH 406", "Veterinary Epidemiology & One Health Surveillance", 3, "Dr. S. Awosanya", "12:00 - 2:00", "VET 400 Clinic"),
        ("Veterinary Surgery and Theriogenology", "VST 501", "Soft Tissue, Orthopaedic Surgery & Anaesthesia", 3, "Prof. A. Akinrinmade", "9:00 - 11:00", "VET 500 Clinical Theatre"),
        ("Veterinary Surgery and Theriogenology", "VST 504", "Theriogenology, Obstetrics & Assisted Reproduction", 3, "Dr. O. Leigh", "1:00 - 3:00", "COLVET Teaching Hospital"),
    ],
}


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

        for cid, rows in MONDAY_SCHEDULES_BY_COLLEGE.items():
            college = College.objects.get(id=cid)
            pkg = TimetablePackage.objects.filter(college=college, semester_label="2026/2027 First Semester").first()
            if pkg:
                pkg.courses.all().delete()
                pkg.timetable.all().delete()
                pkg.note = f"Monday departmental mock timetable covering all departments in {cid}."
                pkg.save(update_fields=["note"])
            else:
                pkg = TimetablePackage.objects.create(
                    college=college,
                    semester_label="2026/2027 First Semester",
                    note=f"Monday departmental mock timetable covering all departments in {cid}.",
                    author_name="Platform Admin",
                    author_role="Admin",
                )
            Course.objects.bulk_create([
                Course(
                    package=pkg,
                    code=code,
                    title=title,
                    units=units,
                    lecturer=lecturer,
                    department=dept,
                    level="",
                )
                for dept, code, title, units, lecturer, _time, _venue in rows
            ])
            TimetableSlot.objects.bulk_create([
                TimetableSlot(
                    package=pkg,
                    day="Monday",
                    time=slot_time,
                    course=code,
                    venue=venue,
                    department=dept,
                    level="",
                )
                for dept, code, _title, _units, _lecturer, slot_time, venue in rows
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

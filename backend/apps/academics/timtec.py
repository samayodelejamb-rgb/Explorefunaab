"""Curriculum sorter, venue enricher, and query helpers for FUNAAB 2026/2027 TIMTEC v4.0."""

from functools import lru_cache
import json
from pathlib import Path
import re

TIMTEC_JSON_PATH = Path(__file__).resolve().parent / "timtec_v4.json"

FUNAAB_COLLEGES = [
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

COURSE_DESCRIPTIONS = {
    "AAD": ("Agricultural Administration", 2),
    "ABE": ("Agricultural & Bio-Resources Engineering", 3),
    "ABG": ("Animal Breeding & Genetics", 3),
    "ACC": ("Accounting Principles & Practice", 3),
    "AEM": ("Agricultural Economics & Farm Management", 3),
    "AER": ("Agribusiness & Extension Methods", 2),
    "AGE": ("Agricultural Engineering Fundamentals", 2),
    "AGR": ("General Agriculture & Farm Practice", 2),
    "AGX": ("Agricultural Extension & Rural Sociology", 2),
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
    "BUA": ("Business Administration Studies", 2),
    "CBS": ("Biosciences Interdisciplinary Core", 2),
    "CEE": ("Cooperative & Entrepreneurial Education", 2),
    "CHM": ("Chemistry", 3),
    "CLT": ("Clothing & Textile Design", 2),
    "CMS": ("Communication & Extension Media Studies", 2),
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
    "GEY": ("Introductory & Applied Geology", 2),
    "GLY": ("Geology", 3),
    "GNS": ("General Studies", 2),
    "GST": ("General Studies & Communication", 2),
    "HLM": ("Hospitality & Lodging Management", 2),
    "HRT": ("Horticulture", 3),
    "HSM": ("Home Science & Management", 3),
    "HTM": ("Hospitality & Tourism Management", 3),
    "HWM": ("Hydrology & Water Resources Management", 2),
    "ICH": ("Industrial Chemistry", 3),
    "ICT": ("Information & Communication Technology", 3),
    "IFT": ("Information Technology", 3),
    "INS": ("Information Systems", 3),
    "LIS": ("Library & Information Science", 3),
    "MCB": ("Microbiology", 3),
    "MCE": ("Mechanical Engineering", 3),
    "MEE": ("Engineering Drawing & Mechanics", 2),
    "MGS": ("Management Sciences Foundation", 2),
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
    "WSH": ("Water, Sanitation & Hygiene", 2),
    "ZOO": ("Pure & Applied Zoology", 3),
}

# Verified titles for major shared & foundational FUNAAB courses.
COURSE_EXACT_TITLES = {
    "GST 111": ("Communication in English I", 2),
    "GST 112": ("Nigerian Peoples & Culture", 2),
    "GNS 101": ("Use of English", 2),
    "GNS 105": ("Introduction to French / Philosophy", 2),
    "GNS 107": ("Introduction to Psychology", 2),
    "GNS 108": ("Communication in French", 2),
    "GNS 111": ("Use of Library & Study Skills", 1),
    "GNS 201": ("Writing & Literary Appreciation", 1),
    "GNS 202": ("Elements of Politics & Government", 2),
    "GNS 203": ("History & Philosophy of Science", 2),
    "GNS 204": ("Logic & Scientific Reasoning", 2),
    "ENT 101": ("Introduction to Entrepreneurship Studies", 2),
    "ENT 211": ("Entrepreneurship & Innovation", 2),
    "MTH 101": ("Elementary Mathematics I", 3),
    "MTS 101": ("Algebra", 3),
    "MTS 103": ("Vectors, Geometry & Mechanics", 3),
    "MTS 105": ("Algebra & Trigonometry (Life Sciences)", 2),
    "MTS 201": ("Mathematical Foundations I", 3),
    "MTH 201": ("Mathematical Methods I", 2),
    "MTS 211": ("Abstract Algebra I", 2),
    "STA 111": ("Descriptive Statistics", 3),
    "STA 121": ("Introduction to Probability", 2),
    "CHM 101": ("Introductory Physical Chemistry I", 3),
    "CHM 103": ("Introductory Organic Chemistry I", 2),
    "CHM 107": ("General Chemistry Practical I", 1),
    "CHM 191": ("Practical Chemistry I", 1),
    "CHM 211": ("Basic Inorganic Chemistry I", 2),
    "CHM 221": ("Basic Organic Chemistry I", 2),
    "CHM 231": ("Basic Physical Chemistry I", 2),
    "PHY 101": ("General Physics I", 2),
    "PHY 103": ("Heat, Thermodynamics & Properties of Matter", 2),
    "PHS 191": ("Physics Laboratory I", 1),
    "BIO 101": ("General Biology I", 2),
    "BIO 103": ("Introductory Physiology & Cell Biology", 2),
    "BIO 107": ("General Biology Practical I", 1),
    "BIO 201": ("Genetics & Cellular Organization", 2),
    "BCH 201": ("General Biochemistry I", 3),
    "MCB 201": ("General Microbiology I", 3),
    "CSC 101": ("Introduction to Computing Science", 2),
    "COS 201": ("Computer Programming I", 3),
    "CSC 201": ("Structured Computer Programming I", 3),
    "CSC 203": ("Discrete Structures", 2),
    "CSC 209": ("Computer Architecture & Organization", 3),
    "CSC 301": ("Data Structures & Algorithms", 3),
    "CSC 309": ("Artificial Intelligence", 2),
    "IFT 211": ("Digital Logic Design", 2),
    "SEN 201": ("Introduction to Software Engineering", 2),
    "CYB 201": ("Introduction to Cybersecurity & Strategy", 2),
    "GET 201": ("Applied Electricity I", 3),
    "GET 203": ("Engineering Graphics & Solid Modelling II", 3),
    "GET 207": ("Applied Mechanics I", 3),
    "GET 209": ("Engineering Mathematics I", 3),
    "GET 211": ("Computing & Software Engineering", 3),
    "AGR 201": ("General Agriculture", 3),
    "AGR 203": ("Introduction to Agricultural Biotechnology", 2),
    "AGR 205": ("Introduction to Fisheries & Forestry", 2),
    "PCP 191": ("Basic Plant Physiology Practical", 1),
    "PCP 211": ("Principles of Crop Production", 2),
    "SOS 211": ("Principles of Soil Science", 2),
    "AEM 201": ("Principles of Agricultural Economics", 2),
    "AEM 301": ("Principles of Production Economics", 2),
    "ANN 303": ("Principles of Animal Nutrition", 3),
    "ACC 201": ("Financial Accounting I", 3),
    "ECO 201": ("Intermediate Microeconomics I", 3),
}

# Fallback metadata for teaching labs & specialized rooms mentioned in TIMTEC v4.0 slots.
EXTRA_VENUE_META = {
    "AC 101": {"building": "ACAD / A 101 Hall", "floor": "Main Hall", "capacity": 300, "landmark": "Central Academic Corridor"},
    "A 203": {"building": "COLERM", "floor": "1st Floor", "capacity": 50, "landmark": "COLERM Building"},
    "RC 101": {"building": "COLAMRUD", "floor": "Ground Floor", "capacity": 100, "landmark": "COLAMRUD Wing"},
    "ICGNS LR": {"building": "ICGNS / CENTS Building", "floor": "Lecture Room", "capacity": 100, "landmark": "SUB / CENTS Axis"},
    "LIS LR": {"building": "COLENDS", "floor": "LIS Lecture Room", "capacity": 100, "landmark": "COLENDS Building"},
    "COLMAS RM 2": {"building": "COLENDS", "floor": "Room 2", "capacity": 100, "landmark": "COLENDS / COLMAS Building"},
    "TETFUND PHY LAB": {"building": "Central Laboratory / TETFund", "floor": "Physics Wing", "capacity": 300, "landmark": "Central Lab Complex"},
    "TETFUND LAB": {"building": "Central Laboratory / TETFund", "floor": "Bio / Sci Wing", "capacity": 300, "landmark": "Central Lab Complex"},
    "CSC LAB": {"building": "COLCOMPS / ICT Centre", "floor": "Computing Lab", "capacity": 200, "landmark": "ICT / Senate Axis"},
    "STS LAB": {"building": "COLPHYS", "floor": "Statistics Lab", "capacity": 80, "landmark": "Physical Sciences Wing"},
    "PHY LAB": {"building": "Central Laboratory", "floor": "Physics Wing", "capacity": 300, "landmark": "Central Lab Complex"},
    "PAB LAB": {"building": "COLBIOS", "floor": "Botany Lab", "capacity": 80, "landmark": "Biosciences Wing"},
    "PAZ LAB": {"building": "COLBIOS", "floor": "Zoology Lab", "capacity": 80, "landmark": "Biosciences Wing"},
    "ZOO LAB": {"building": "COLBIOS", "floor": "Zoology Lab", "capacity": 80, "landmark": "Biosciences Wing"},
    "BIO-M": {"building": "COLBIOS", "floor": "Biosciences Lab", "capacity": 120, "landmark": "Biosciences Wing"},
    "MCB LAB": {"building": "COLBIOS", "floor": "Microbiology Lab", "capacity": 80, "landmark": "Biosciences Wing"},
    "BCH LAB": {"building": "COLBIOS", "floor": "Biochemistry Lab", "capacity": 80, "landmark": "Biosciences Wing"},
    "ABE LAB": {"building": "COLENG / Obasanjo Complex", "floor": "ABE Wing", "capacity": 80, "landmark": "COLENG Axis"},
    "CVE LAB": {"building": "COLENG / Civil Building", "floor": "CVE Wing", "capacity": 80, "landmark": "COLENG Axis"},
    "CVE STUDIO": {"building": "COLENG / Civil Building", "floor": "Studio", "capacity": 80, "landmark": "COLENG Axis"},
    "ELE LAB": {"building": "COLENG / EEE Wing", "floor": "ELE Lab", "capacity": 80, "landmark": "COLENG Axis"},
    "MCE LAB": {"building": "COLENG / Mechanical Wing", "floor": "MCE Lab", "capacity": 80, "landmark": "COLENG Axis"},
    "MTE LAB": {"building": "COLENG / Mechatronics Wing", "floor": "MTE Lab", "capacity": 80, "landmark": "COLENG Axis"},
    "NEW ENGR LAB": {"building": "COLENG", "floor": "New Engineering Lab", "capacity": 100, "landmark": "COLENG Axis"},
    "ABG LAB": {"building": "COLANIM", "floor": "Genetics Lab", "capacity": 80, "landmark": "Animal Science Corridor"},
    "ANN LAB": {"building": "COLANIM", "floor": "Nutrition Lab", "capacity": 80, "landmark": "Animal Science Corridor"},
    "ANP LAB": {"building": "COLANIM", "floor": "Production Lab", "capacity": 80, "landmark": "Animal Science Corridor"},
    "APH LAB": {"building": "COLANIM", "floor": "Physiology Lab", "capacity": 80, "landmark": "Animal Science Corridor"},
    "PRM LAB": {"building": "COLANIM", "floor": "Pasture Lab", "capacity": 80, "landmark": "Animal Science Corridor"},
    "COLANIM FARM": {"building": "COLANIM", "floor": "Teaching & Research Farm", "capacity": 150, "landmark": "Animal Science Farm Axis"},
    "CPT LAB": {"building": "COLPLANT", "floor": "Crop Protection Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "HRT LAB": {"building": "COLPLANT", "floor": "Horticulture Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "PBS LAB": {"building": "COLPLANT", "floor": "Plant Breeding Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "PBST LAB": {"building": "COLPLANT", "floor": "Plant Breeding Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "PPCP LAB": {"building": "COLPLANT", "floor": "PPCP Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "SOS LAB": {"building": "COLPLANT", "floor": "Soil Science Lab", "capacity": 80, "landmark": "Plant Science Corridor"},
    "COLPLANT FARM": {"building": "COLPLANT", "floor": "Research Farm", "capacity": 150, "landmark": "Plant Science Farm Axis"},
    "FIELD": {"building": "University Research Farm", "floor": "Field Site", "capacity": 150, "landmark": "Campus Teaching Farm"},
    "FARM LAB": {"building": "University Research Farm", "floor": "Farm Practical Unit", "capacity": 150, "landmark": "Campus Teaching Farm"},
    "FIS LAB": {"building": "COLERM", "floor": "Fisheries Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "FISH FARM": {"building": "COLERM", "floor": "Aquaculture Ponds", "capacity": 100, "landmark": "FUNAAB Fisheries Unit"},
    "FRM LAB": {"building": "COLERM", "floor": "Forestry Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "FWM LAB": {"building": "COLERM", "floor": "Wildlife Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "WOOD LAB": {"building": "COLERM", "floor": "Wood Utilization Lab", "capacity": 60, "landmark": "Environmental Resources Wing"},
    "EMT LAB": {"building": "COLERM", "floor": "Environmental Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "WMA LAB": {"building": "COLERM", "floor": "Agromet Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "WRM LAB": {"building": "COLERM", "floor": "Water Resources Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "WATER LAB": {"building": "COLERM", "floor": "Water Analysis Lab", "capacity": 80, "landmark": "Environmental Resources Wing"},
    "FST LAB": {"building": "COLFHEC", "floor": "Food Tech Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "HTM LAB": {"building": "COLFHEC", "floor": "Hospitality Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "NTD LAB": {"building": "COLFHEC", "floor": "Nutrition Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "NUD LAB": {"building": "COLFHEC", "floor": "Dietetics Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "HSM LAB": {"building": "COLFHEC", "floor": "Home Science Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "HSM EXT LAB": {"building": "COLFHEC", "floor": "Extension Lab", "capacity": 60, "landmark": "Food Science & Ecology Wing"},
    "CLOTHING LAB": {"building": "COLFHEC", "floor": "Clothing & Textile Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "TEXTILE LAB": {"building": "COLFHEC", "floor": "Clothing & Textile Lab", "capacity": 80, "landmark": "Food Science & Ecology Wing"},
    "PATTERN DRAFTING LAB": {"building": "COLFHEC", "floor": "Clothing & Textile Lab", "capacity": 60, "landmark": "Food Science & Ecology Wing"},
    "VTH": {"building": "Veterinary Teaching Hospital", "floor": "Clinical Wing", "capacity": 120, "landmark": "COLVET Complex"},
    "VET ANAT LAB": {"building": "COLVET", "floor": "Anatomy Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "ANAT LAB": {"building": "COLVET", "floor": "Anatomy Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "VET PHYSIO LAB": {"building": "COLVET", "floor": "Physiology Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "PHYSIO LAB": {"building": "COLVET", "floor": "Physiology Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "PATH LAB": {"building": "COLVET", "floor": "Pathology Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "PARA LAB": {"building": "COLVET", "floor": "Parasitology Lab", "capacity": 50, "landmark": "COLVET Complex"},
    "MICRO LAB": {"building": "COLVET", "floor": "Microbiology Lab", "capacity": 50, "landmark": "COLVET Complex"},
}

# Canonical department sets by college track
B_AGRIC_COLLEGES = {"COLAMRUD", "COLANIM", "COLPLANT"}
SCIENCES_100L_CHM = {
    "COLAMRUD", "COLANIM", "COLPLANT", "COLERM", "COLFHEC", "COLBIOS", "COLPHYS", "COLENG", "COLVET"
}

# 100L practical day rotations across colleges (11:00 AM - 2:00 PM) so students never get 4 overlapping labs.
PRACTICAL_DAY_MAP = {
    "PHS 191/PHY 107": {
        "Monday": lambda col, dept: col in {"COLCOMPS", "COLPHYS", "COLBIOS"} or (col == "COLERM" and dept == "Geology"),
        "Tuesday": lambda col, dept: col in {"COLFHEC", "COLVET"} or (col == "COLERM" and dept != "Geology"),
        "Wednesday": lambda col, dept: col in {"COLENG", "COLPLANT"},
        "Thursday": lambda col, dept: col in {"COLAMRUD", "COLANIM"},
    },
    "CHM 191": {
        "Monday": lambda col, dept: col in {"COLENG", "COLVET"},
        "Tuesday": lambda col, dept: col in {"COLAMRUD", "COLANIM"},
        "Wednesday": lambda col, dept: (col == "COLPHYS" and dept in {"Chemistry (and Industrial Chemistry)", "Physics (and Geophysics)"}) or (col == "COLERM" and dept == "Geology"),
        "Thursday": lambda col, dept: col in {"COLBIOS", "COLPLANT", "COLFHEC"} or (col == "COLERM" and dept != "Geology"),
    },
    "BIO 107/191": {
        "Monday": lambda col, dept: col == "COLPLANT",
        "Tuesday": lambda col, dept: col == "COLBIOS" or (col == "COLPHYS" and dept == "Chemistry (and Industrial Chemistry)"),
        "Wednesday": lambda col, dept: col in {"COLAMRUD", "COLANIM", "COLFHEC"} or (col == "COLERM" and dept != "Geology"),
        "Thursday": lambda col, dept: col == "COLVET",
    },
    "PCP 191": {
        "Monday": lambda col, dept: col in {"COLAMRUD", "COLANIM"},
        "Tuesday": lambda col, dept: col == "COLPLANT",
    },
}

# Direct departmental prefixes (course code prefix -> set of matching (col, dept) pairs or rules)
DEPT_OWNED_PREFIXES = {
    # COLAMRUD
    "AAD": {("COLAMRUD", "Agricultural Administration")},
    "AEM": {("COLAMRUD", "Agricultural Economics and Farm Management")},
    "AER": {("COLAMRUD", "Agricultural Economics and Farm Management")},
    "CRD": {("COLAMRUD", "Agricultural Economics and Farm Management")},
    "ARD": {("COLAMRUD", "Agricultural Extension and Rural Development")},
    "CMS": {("COLAMRUD", "Agricultural Extension and Rural Development"), ("COLENDS", "Library and Information Science")},
    # COLANIM
    "ABG": {("COLANIM", "Animal Breeding and Genetics")},
    "ANN": {("COLANIM", "Animal Nutrition")},
    "APH": {("COLANIM", "Animal Physiology")},
    "ANP": {("COLANIM", "Animal Production and Health")},
    "ANS": {
        ("COLANIM", "Animal Breeding and Genetics"),
        ("COLANIM", "Animal Nutrition"),
        ("COLANIM", "Animal Physiology"),
        ("COLANIM", "Animal Production and Health"),
        ("COLANIM", "Pasture and Range Management"),
    },
    "PRM": {("COLANIM", "Pasture and Range Management")},
    "PRS": {("COLANIM", "Pasture and Range Management")},
    # COLPLANT
    "CPS": {
        ("COLPLANT", "Crop Protection"),
        ("COLPLANT", "Horticulture"),
        ("COLPLANT", "Plant Physiology and Crop Production"),
    },
    "CSA": {
        ("COLPLANT", "Plant Physiology and Crop Production"),
        ("COLPLANT", "Soil Science and Land Management"),
        ("COLERM", "Water Resources Management and Agrometeorology"),
    },
    "CPT": {("COLPLANT", "Crop Protection")},
    "HRT": {("COLPLANT", "Horticulture")},
    "FAA": {("COLPLANT", "Horticulture")},
    "PBS": {("COLPLANT", "Plant Breeding and Seed Technology")},
    "PCP": {("COLPLANT", "Plant Physiology and Crop Production")},
    "SOS": {("COLPLANT", "Soil Science and Land Management")},
    # COLERM
    "FIS": {("COLERM", "Aquaculture and Fisheries Management")},
    "EMT": {("COLERM", "Environmental Management and Toxicology")},
    "FRM": {("COLERM", "Forestry and Wildlife Management")},
    "FWM": {("COLERM", "Forestry and Wildlife Management")},
    "FWP": {("COLERM", "Forestry and Wildlife Management")},
    "WMA": {("COLERM", "Water Resources Management and Agrometeorology")},
    "WRM": {("COLERM", "Water Resources Management and Agrometeorology")},
    "WSH": {("COLERM", "Water Resources Management and Agrometeorology")},
    "HWM": {
        ("COLERM", "Water Resources Management and Agrometeorology"),
        ("COLERM", "Environmental Management and Toxicology"),
    },
    "GLY": {("COLERM", "Geology")},
    "GEY": {("COLERM", "Geology")},
    # COLFHEC
    "FST": {("COLFHEC", "Food Science and Technology")},
    "HSM": {("COLFHEC", "Home Science and Management (including Clothing and Textile)")},
    "CLT": {("COLFHEC", "Home Science and Management (including Clothing and Textile)")},
    "HTM": {("COLFHEC", "Hospitality and Tourism")},
    "HLM": {("COLFHEC", "Hospitality and Tourism")},
    "NTD": {("COLFHEC", "Nutrition and Dietetics")},
    "NUT": {("COLFHEC", "Nutrition and Dietetics")},
    # COLBIOS
    "BCH": {("COLBIOS", "Biochemistry")},
    "MCB": {("COLBIOS", "Microbiology")},
    "BOT": {("COLBIOS", "Pure and Applied Botany")},
    "ZOO": {("COLBIOS", "Pure and Applied Zoology")},
    "ANA": {("COLBIOS", "Biotechnology, Public Health, and Medical Laboratory Science Programmes")},
    "PIO": {("COLBIOS", "Biotechnology, Public Health, and Medical Laboratory Science Programmes")},
    # COLPHYS
    "CHM": {("COLPHYS", "Chemistry (and Industrial Chemistry)")},
    "ICH": {("COLPHYS", "Chemistry (and Industrial Chemistry)")},
    "MTS": {("COLPHYS", "Mathematics")},
    "PHS": {("COLPHYS", "Physics (and Geophysics)")},
    "PHY": {("COLPHYS", "Physics (and Geophysics)")},
    "STA": {("COLPHYS", "Statistics")},
    "STS": {("COLPHYS", "Statistics")},
    # COLCOMPS
    "CSC": {("COLCOMPS", "Computer Science")},
    "ICT": {("COLCOMPS", "Information Technology and ICT")},
    "IFT": {("COLCOMPS", "Information Technology and ICT")},
    "SEN": {("COLCOMPS", "Software Engineering and Information Systems")},
    "INS": {("COLCOMPS", "Software Engineering and Information Systems")},
    "CYB": {("COLCOMPS", "Cyber Security and Data Science")},
    "DTS": {("COLCOMPS", "Cyber Security and Data Science")},
    # COLENG
    "ABE": {("COLENG", "Agricultural and Bio-Resources Engineering")},
    "CVE": {("COLENG", "Civil Engineering")},
    "ELE": {("COLENG", "Electrical and Electronics Engineering")},
    "EEE": {("COLENG", "Electrical and Electronics Engineering"), ("COLENG", "Mechatronics Engineering")},
    "MCE": {("COLENG", "Mechanical Engineering")},
    "MTE": {("COLENG", "Mechatronics Engineering")},
    # COLENDS
    "ACC": {("COLENDS", "Accounting")},
    "BFN": {("COLENDS", "Banking and Finance")},
    "FIN": {("COLENDS", "Banking and Finance")},
    "BAM": {("COLENDS", "Business Administration")},
    "BUA": {("COLENDS", "Business Administration")},
    "ECO": {("COLENDS", "Economics")},
    "DES": {("COLENDS", "Economics")},
    "POL": {("COLENDS", "Economics")},
    "POI": {("COLENDS", "Economics")},
    "ETS": {("COLENDS", "Entrepreneurial Studies")},
    "ENT": {("COLENDS", "Entrepreneurial Studies")},
    "CEE": {("COLENDS", "Entrepreneurial Studies")},
    "LIS": {("COLENDS", "Library and Information Science")},
}


def canonicalize_course_code(code: str) -> str:
    """Normalize PDF spacing/punctuation variants inside a TIMTEC course code."""
    clean = " ".join(str(code or "").split())
    clean = re.sub(r"\s*/\s*", "/", clean)
    clean = clean.replace("[P]", "(P)")
    clean = re.sub(r"\s*\(\s*P\s*\)", " (P)", clean)
    clean = clean.replace("(C )", "(C)").replace("(C.)", "(C)")
    return clean.strip()


def _base_prefix_num(canon_code: str) -> tuple[str, str]:
    m = re.match(r"^([A-Z]{2,4})(?:/[A-Z]{2,4})?\s*(\d{3})", canon_code)
    if m:
        return m.group(1), m.group(2)
    return canon_code.split()[0], ""


def _course_key(canon_code: str) -> str:
    pfx, num = _base_prefix_num(canon_code)
    return f"{pfx} {num}".strip()


def _is_biotech_dept(col: str, dept: str) -> bool:
    return col == "COLBIOS" and dept.startswith("Biotechnology")


def _is_non_geology_colerm(col: str, dept: str) -> bool:
    return col == "COLERM" and dept != "Geology"


def _departments_for_slot(slot: dict, colleges: list) -> list[list[str]]:
    """Return sorted [[college_id, department_name], ...] that actually offer this TIMTEC slot."""
    raw_code = str(slot.get("course") or "")
    canon = canonicalize_course_code(raw_code)
    pfx, num = _base_prefix_num(canon)
    ckey = _course_key(canon)
    level = slot.get("level") or ""
    day = slot.get("day") or ""

    matched: set[tuple[str, str]] = set()

    def add_col(cid: str, exclude_depts: set[str] | None = None):
        for col_id, _cname, depts in colleges:
            if col_id == cid:
                for d in depts:
                    if not exclude_depts or d not in exclude_depts:
                        matched.add((col_id, d))

    def add_all(exclude_cols: set[str] | None = None):
        for col_id, _cname, depts in colleges:
            if not exclude_cols or col_id not in exclude_cols:
                for d in depts:
                    matched.add((col_id, d))

    # 1. Rotated 100L 11 AM - 2 PM Practical Labs (1 non-clashing day per college!)
    if raw_code in PRACTICAL_DAY_MAP or canon in PRACTICAL_DAY_MAP:
        day_rules = PRACTICAL_DAY_MAP.get(canon) or PRACTICAL_DAY_MAP.get(raw_code)
        rule_fn = day_rules.get(day)
        if rule_fn:
            for col_id, _cname, depts in colleges:
                for d in depts:
                    if rule_fn(col_id, d):
                        matched.add((col_id, d))
        return sorted([list(p) for p in matched])

    # 2. General Studies & University-Wide CCMAS Core (GST / GNS / ENT)
    if ckey == "GST 111":
        section_cols = {
            "(A)": {"COLCOMPS", "COLPHYS"},
            "(B)": {"COLENG"},
            "(C)": {"COLBIOS"},
            "(D)": {"COLPLANT", "COLAMRUD"},
            "(E)": {"COLENDS"},
            "(F)": {"COLANIM", "COLVET"},
            "(G)": {"COLERM", "COLFHEC"},
        }
        for tag, cids in section_cols.items():
            if tag in canon:
                for cid in cids:
                    add_col(cid)
                break
        return sorted([list(p) for p in matched])

    if ckey in {"GST 112", "GNS 111", "ENT 101"}:
        add_all()
        return sorted([list(p) for p in matched])

    if ckey == "GNS 101":
        # Legacy/DE English taken alongside General Studies where needed
        add_all()
        return sorted([list(p) for p in matched])

    if ckey in {"GNS 105", "GNS 107", "GNS 108"}:
        add_col("COLENDS")
        return sorted([list(p) for p in matched])

    if ckey == "ENT 211":
        add_all()
        return sorted([list(p) for p in matched])

    if ckey in {"GNS 201", "GNS 203"}:
        is_a = "(A)" in canon
        is_b = "(B)" in canon
        a_cols = {"COLCOMPS", "COLPHYS", "COLBIOS", "COLENG", "COLENDS", "COLVET"}
        b_cols = {"COLAMRUD", "COLANIM", "COLPLANT", "COLFHEC"}
        for col_id, _cname, depts in colleges:
            for d in depts:
                if is_a and (col_id in a_cols or (col_id == "COLERM" and d == "Geology")):
                    matched.add((col_id, d))
                elif is_b and (col_id in b_cols or _is_non_geology_colerm(col_id, d)):
                    matched.add((col_id, d))
        return sorted([list(p) for p in matched])

    if ckey == "GNS 204":
        add_all()
        return sorted([list(p) for p in matched])

    if ckey in {"GNS 202", "GST 201", "GST 203", "GST 217", "SOC 101", "MGS 101", "ENT 103", "ENT 105"}:
        add_col("COLENDS")
        return sorted([list(p) for p in matched])

    # 3. 100L Shared Computing, Mathematics, Statistics, Physics, Chemistry, Biology
    if canon == "CSC 101/COS 101":
        add_all()
        return sorted([list(p) for p in matched])

    if ckey == "MTS 101":
        if "(A)" in canon:
            add_col("COLCOMPS")
            add_col("COLPHYS")
            matched.add(("COLERM", "Geology"))
        elif "(B)" in canon:
            add_col("COLENG")
        return sorted([list(p) for p in matched])

    if canon == "MTH 101":
        add_col("COLENG")
        matched.add(("COLPHYS", "Mathematics"))
        matched.add(("COLPHYS", "Physics (and Geophysics)"))
        matched.add(("COLERM", "Geology"))
        return sorted([list(p) for p in matched])

    if canon == "MTS 103":
        add_col("COLENG")
        add_col("COLCOMPS")
        matched.update({
            ("COLPHYS", "Mathematics"),
            ("COLPHYS", "Physics (and Geophysics)"),
            ("COLPHYS", "Statistics"),
            ("COLERM", "Geology"),
        })
        return sorted([list(p) for p in matched])

    if ckey == "MTS 105":
        if "(A)" in canon:
            add_col("COLBIOS")
        elif "(B)" in canon:
            add_col("COLAMRUD")
            add_col("COLANIM")
            add_col("COLPLANT")
        elif "(C)" in canon:
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
            add_col("COLVET")
        return sorted([list(p) for p in matched])

    if ckey == "STA 111":
        add_col("COLCOMPS")
        add_col("COLENDS")
        matched.update({("COLPHYS", "Statistics"), ("COLPHYS", "Mathematics")})
        return sorted([list(p) for p in matched])

    if canon in {"STA 121", "STS 181"}:
        matched.update({("COLPHYS", "Statistics"), ("COLCOMPS", "Cyber Security and Data Science")})
        return sorted([list(p) for p in matched])

    if ckey == "CHM 101":
        if "(A)" in canon:
            add_col("COLPHYS")
            add_col("COLENG")
            matched.add(("COLERM", "Geology"))
        elif "(B)" in canon:
            add_col("COLBIOS")
            add_col("COLPLANT")
            add_col("COLAMRUD")
        elif "(C)" in canon:
            add_col("COLANIM")
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
            add_col("COLVET")
        return sorted([list(p) for p in matched])

    if ckey == "CHM 103":
        if "(A)" in canon:
            add_col("COLENG")
            matched.update({
                ("COLPHYS", "Chemistry (and Industrial Chemistry)"),
                ("COLPHYS", "Physics (and Geophysics)"),
                ("COLERM", "Geology"),
            })
        elif "(B)" in canon:
            add_col("COLBIOS")
            add_col("COLPLANT")
            add_col("COLAMRUD")
        elif "(C)" in canon:
            add_col("COLANIM")
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
            add_col("COLVET")
        return sorted([list(p) for p in matched])

    if canon == "CHM 107":
        for cid in SCIENCES_100L_CHM:
            if cid == "COLPHYS":
                matched.update({
                    ("COLPHYS", "Chemistry (and Industrial Chemistry)"),
                    ("COLPHYS", "Physics (and Geophysics)"),
                })
            else:
                add_col(cid)
        return sorted([list(p) for p in matched])

    if canon.startswith("PHY 101/PHS 101"):
        if "(A)" in canon or "[A]" in canon:
            add_col("COLCOMPS")
            add_col("COLPHYS")
            add_col("COLENG")
            matched.add(("COLERM", "Geology"))
        elif "(B)" in canon or "[B]" in canon:
            add_col("COLBIOS")
            add_col("COLPLANT")
            add_col("COLAMRUD")
        elif "(C)" in canon or "[C]" in canon:
            add_col("COLANIM")
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
            add_col("COLVET")
        return sorted([list(p) for p in matched])

    if canon.startswith("PHY 103/PHY 105"):
        if "(A)" in canon:
            add_col("COLPHYS", exclude_depts={"Statistics"})
            add_col("COLENG")
            matched.add(("COLERM", "Geology"))
        elif "(B)" in canon:
            add_col("COLBIOS")
            add_col("COLPLANT")
            add_col("COLAMRUD")
        elif "(C)" in canon:
            add_col("COLANIM")
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
            add_col("COLVET")
        return sorted([list(p) for p in matched])

    # General Biology 100L (strictly EXCLUDING COLCOMPS, COLENG, Geology, COLENDS, Math/Phys/Stats!)
    if canon == "BIO 101 [A]":
        add_col("COLBIOS")
        add_col("COLERM", exclude_depts={"Geology"})
        matched.add(("COLPHYS", "Chemistry (and Industrial Chemistry)"))
        return sorted([list(p) for p in matched])

    if canon == "BIO 101[B]" or canon == "BIO 101 [B]":
        add_col("COLFHEC")
        add_col("COLVET")
        return sorted([list(p) for p in matched])

    if canon == "PCP 101/BIO 101":
        add_col("COLPLANT")
        add_col("COLAMRUD")
        return sorted([list(p) for p in matched])

    if canon == "ANP 101/BIO 101":
        add_col("COLANIM")
        return sorted([list(p) for p in matched])

    if canon == "BIO 103":
        for cid in ("COLBIOS", "COLAMRUD", "COLANIM", "COLPLANT", "COLFHEC", "COLVET"):
            add_col(cid)
        add_col("COLERM", exclude_depts={"Geology"})
        return sorted([list(p) for p in matched])

    if canon == "BIO 101 (OLD)":
        # Keep carryover slot in master TIMTEC view; skip cluttering active 100L cohorts.
        return []

    # 4. Engineering 100L & 200L Shared Core + Mechatronics 300L Hybrid Core
    if pfx in {"MEE"} or canon in {"MCE 101", "MCE 103", "MCE 107"}:
        add_col("COLENG")
        return sorted([list(p) for p in matched])

    if pfx == "GET" or canon in {"CVE 201/GET 101", "ELE 203/GET 111", "ELE 291/GET 201 (P)", "MCE 201", "MCE 203", "MCE 205/GET 205", "MCE 205/GET 205 (P)"}:
        add_col("COLENG")
        return sorted([list(p) for p in matched])

    if canon in {"MTS 201/241", "MTS 203"}:
        add_col("COLENG")
        add_col("COLPHYS")
        add_col("COLCOMPS")
        matched.add(("COLERM", "Geology"))
        return sorted([list(p) for p in matched])

    if canon == "MTH 201":
        add_col("COLCOMPS")
        matched.update({("COLPHYS", "Mathematics"), ("COLPHYS", "Physics (and Geophysics)"), ("COLPHYS", "Statistics")})
        return sorted([list(p) for p in matched])

    # 5. Computing 200L/300L Cross-Department Core
    if canon == "COS 201":
        add_col("COLCOMPS")
        matched.update({("COLPHYS", "Mathematics"), ("COLPHYS", "Statistics"), ("COLENDS", "Library and Information Science")})
        return sorted([list(p) for p in matched])

    if canon == "CSC 201 (A)":
        add_col("COLCOMPS")
        return sorted([list(p) for p in matched])

    if canon == "CSC 201 (B)":
        add_col("COLPHYS")
        return sorted([list(p) for p in matched])

    if ckey == "CSC 203":
        add_col("COLCOMPS")
        matched.add(("COLPHYS", "Mathematics"))
        return sorted([list(p) for p in matched])

    if canon in {"IFT 211", "SEN 201", "CSC 301"}:
        add_col("COLCOMPS")
        return sorted([list(p) for p in matched])

    if canon == "CSC 221":
        # Computer Application in Agriculture & Biosciences
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        add_col("COLCOMPS")
        return sorted([list(p) for p in matched])

    if canon == "MTS 211":
        matched.update({
            ("COLPHYS", "Mathematics"),
            ("COLCOMPS", "Computer Science"),
            ("COLCOMPS", "Software Engineering and Information Systems"),
            ("COLCOMPS", "Cyber Security and Data Science"),
        })
        return sorted([list(p) for p in matched])

    if canon == "MTS 213/205":
        matched.update({("COLPHYS", "Mathematics"), ("COLPHYS", "Physics (and Geophysics)")})
        return sorted([list(p) for p in matched])

    if canon == "MTS 223/207":
        matched.update({("COLPHYS", "Mathematics"), ("COLPHYS", "Statistics")})
        return sorted([list(p) for p in matched])

    if canon.startswith("STA/STS 201"):
        if "(A)" in canon:
            add_col("COLPHYS")
            add_col("COLCOMPS")
        elif "(B)" in canon:
            add_col("COLBIOS")
            add_col("COLENDS", exclude_depts={"Library and Information Science"})
        elif "(C)" in canon:
            add_col("COLAMRUD")
            add_col("COLANIM")
            add_col("COLPLANT")
            add_col("COLERM", exclude_depts={"Geology"})
            add_col("COLFHEC")
        return sorted([list(p) for p in matched])

    # 6. COLBIOS Cross-Department 200L/300L/400L Core
    if pfx == "CBS" or ckey == "CBS 301":
        add_col("COLBIOS")
        return sorted([list(p) for p in matched])

    if canon in {"BIO 201", "BIO 201 (P)", "BIO 203", "BIO 205"}:
        add_col("COLBIOS")
        return sorted([list(p) for p in matched])

    if canon in {"BIO 405", "BIO 405 (P)"}:
        matched.update({
            ("COLBIOS", "Pure and Applied Botany"),
            ("COLBIOS", "Pure and Applied Zoology"),
            ("COLBIOS", "Biotechnology, Public Health, and Medical Laboratory Science Programmes"),
        })
        return sorted([list(p) for p in matched])

    if canon == "BCH 201":
        add_col("COLBIOS")
        matched.update({
            ("COLFHEC", "Food Science and Technology"),
            ("COLFHEC", "Nutrition and Dietetics"),
            ("COLERM", "Environmental Management and Toxicology"),
        })
        return sorted([list(p) for p in matched])

    if canon == "MCB 201":
        add_col("COLBIOS")
        matched.update({
            ("COLFHEC", "Food Science and Technology"),
            ("COLFHEC", "Nutrition and Dietetics"),
            ("COLERM", "Environmental Management and Toxicology"),
        })
        return sorted([list(p) for p in matched])

    if canon in {"CHM 211", "CHM 221", "CHM 231"}:
        matched.update({
            ("COLPHYS", "Chemistry (and Industrial Chemistry)"),
            ("COLBIOS", "Biochemistry"),
        })
        if canon in {"CHM 211", "CHM 221"}:
            matched.add(("COLBIOS", "Microbiology"))
        return sorted([list(p) for p in matched])

    # 7. Agriculture (B.Agric 100L/200L/300L/400L Common Core + COLERM/COLFHEC General Agric)
    if canon in {"AGR 201(A)", "AGR 203(A)", "AGR 205/FIS 201"}:
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        if canon == "AGR 205/FIS 201":
            add_col("COLERM", exclude_depts={"Geology"})
        return sorted([list(p) for p in matched])

    if canon in {"AGR 201(B)", "AGR 203(B)"}:
        add_col("COLERM", exclude_depts={"Geology"})
        add_col("COLFHEC")
        return sorted([list(p) for p in matched])

    if canon in {"AGX 101", "AGX 113", "ANS 101", "CPS 101", "SOS 101/211"}:
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        return sorted([list(p) for p in matched])

    if canon in {"AGX 201", "AGX 211", "AEM 201", "ARD 201/211", "ANS 201", "CPS 203", "ANP 201", "PCP 211/201 (A)", "PCP 211/201 (P)", "SOS 211/101 (P)"}:
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        if ckey in {"AEM 201", "AGX 201", "SOS 211", "PCP 211"}:
            matched.update({
                ("COLERM", "Aquaculture and Fisheries Management"),
                ("COLERM", "Forestry and Wildlife Management"),
            })
        return sorted([list(p) for p in matched])

    if ckey == "HRT 301":
        if "(A)" in canon:
            add_col("COLPLANT")
        elif "(B)" in canon:
            add_col("COLANIM")
        elif "(C)" in canon:
            add_col("COLAMRUD")
        return sorted([list(p) for p in matched])

    if canon in {"AEM 301", "AEM 303", "ARD 301", "ABG 321", "ANN 303/313", "ANN 303/313 (P)", "ANS 303", "APH 311 [A][B]", "APH 311 (P)", "CPS 303", "CPS 303 (P)", "PCP 311/301", "PCP 311/301 (P)"}:
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        return sorted([list(p) for p in matched])

    if canon == "ARD 401":
        add_col("COLAMRUD")
        add_col("COLANIM")
        add_col("COLPLANT")
        return sorted([list(p) for p in matched])

    # 8. COLFHEC Shared 100L/200L Foundation
    if pfx == "FCS":
        add_col("COLFHEC")
        return sorted([list(p) for p in matched])

    if canon == "NTD 103":
        matched.update({
            ("COLFHEC", "Nutrition and Dietetics"),
            ("COLFHEC", "Home Science and Management (including Clothing and Textile)"),
            ("COLFHEC", "Food Science and Technology"),
        })
        return sorted([list(p) for p in matched])

    if canon == "NUT 201":
        matched.update({
            ("COLFHEC", "Nutrition and Dietetics"),
            ("COLFHEC", "Food Science and Technology"),
        })
        return sorted([list(p) for p in matched])

    # 9. COLENDS Shared 100L Foundation + 200L Crossovers
    if canon in {"ACC 101", "BFN 101", "BAM 101", "BUA 101", "ECO 101"}:
        add_col("COLENDS", exclude_depts={"Library and Information Science"})
        return sorted([list(p) for p in matched])

    if canon == "ACC 201":
        add_col("COLENDS", exclude_depts={"Library and Information Science"})
        return sorted([list(p) for p in matched])

    if canon in {"ECO 201/251", "ECO 203/253"}:
        matched.update({
            ("COLENDS", "Economics"),
            ("COLENDS", "Accounting"),
            ("COLENDS", "Banking and Finance"),
            ("COLENDS", "Business Administration"),
        })
        return sorted([list(p) for p in matched])

    if canon == "BFN 203":
        matched.update({
            ("COLENDS", "Banking and Finance"),
            ("COLENDS", "Accounting"),
        })
        return sorted([list(p) for p in matched])

    if canon == "BAM 201":
        matched.update({
            ("COLENDS", "Business Administration"),
            ("COLENDS", "Accounting"),
            ("COLENDS", "Banking and Finance"),
            ("COLENDS", "Entrepreneurial Studies"),
        })
        return sorted([list(p) for p in matched])

    # 10. COLVET Unified DVM Curriculum (every DVM level across all COLVET units)
    if pfx.startswith("V") and pfx in DEPT_OWNED_PREFIXES or (pfx.startswith("V") and len(pfx) == 3):
        add_col("COLVET")
        return sorted([list(p) for p in matched])

    # 11. Standard Department-Owned Courses (+ targeted cross-registrations)
    if pfx in DEPT_OWNED_PREFIXES:
        for pair in DEPT_OWNED_PREFIXES[pfx]:
            matched.add(pair)

    # Extra cross-registrations for upper/specialized tracks
    if ckey in {"ELE 301", "ELE 305", "ELE 307", "ELE 309", "ELE 311", "ELE 391", "MCE 313", "MCE 317", "MCE 321", "MCE 323", "MCE 387"}:
        matched.add(("COLENG", "Mechatronics Engineering"))

    if canon in {"AGE 203", "CVE 301"}:
        matched.add(("COLENG", "Agricultural and Bio-Resources Engineering"))
        if canon == "AGE 203":
            add_col("COLAMRUD")

    if canon in {"GLY 101", "GEY 101", "GEY 203", "GLY 201"}:
        matched.add(("COLPHYS", "Physics (and Geophysics)"))
        if canon in {"GLY 101", "GEY 101", "GEY 203"}:
            matched.add(("COLERM", "Water Resources Management and Agrometeorology"))

    if canon in {"BCH 301", "BCH 401", "MCB 301", "MCB 307", "MCB 401", "MCB 403"}:
        matched.add(("COLBIOS", "Biotechnology, Public Health, and Medical Laboratory Science Programmes"))

    if canon in {"CSC 309", "STS 203", "STS 341"}:
        matched.add(("COLCOMPS", "Cyber Security and Data Science"))

    if canon == "AAD 511 [A]":
        matched.add(("COLAMRUD", "Agricultural Administration"))
    elif canon == "AAD 511 [B]":
        # Alternate section kept in master TIMTEC search without duplicating departmental card
        matched.discard(("COLAMRUD", "Agricultural Administration"))

    return sorted([list(p) for p in matched])


DAY_ORDER = {"Monday": 0, "Tuesday": 1, "Wednesday": 2, "Thursday": 3, "Friday": 4}


def canonicalize_level(raw_level: str, canon_code: str = "") -> str:
    """Normalize level strings cleanly to canonical '100L'..'600L' using the course code digit when available."""
    clean = str(raw_level or "").strip().upper()
    if clean in {"", "ALL", "ALL LEVELS"}:
        clean = ""
    if canon_code:
        _pfx, num = _base_prefix_num(canon_code)
        if num and num[0].isdigit() and num[0] != "0":
            return f"{num[0]}00L"
    m = re.match(r"^([1-9]\d{2})\s*L?$", clean)
    return f"{m.group(1)}L" if m else clean


def _slot_start_minutes(time_label: str) -> int:
    m = re.search(r"(\d{1,2}):(\d{2})\s*(AM|PM)", str(time_label or ""), re.IGNORECASE)
    if not m:
        return 9999
    hours = int(m.group(1)) % 12
    mins = int(m.group(2))
    if m.group(3).upper() == "PM":
        hours += 12
    return hours * 60 + mins


@lru_cache(maxsize=1)
def get_timtec_data() -> dict:
    with TIMTEC_JSON_PATH.open("r", encoding="utf-8") as fh:
        data = json.load(fh)

    venues = {**data.get("venues", {}), **EXTRA_VENUE_META}
    alias_map = {}
    for k, meta in venues.items():
        alias_map[k.upper()] = {**meta, "code": k}
        alias_map[k.upper().replace(" ", "")] = {**meta, "code": k}
    data["venues"] = venues
    data["_venue_lookup"] = alias_map

    # Recompute canonical level ('100L'..'600L') and exact departmental scopes across all 1,375 slots
    enriched_slots = []
    for slot in data.get("slots", []):
        canon = canonicalize_course_code(slot.get("course", ""))
        lvl = canonicalize_level(slot.get("level") or "", canon)
        updated = {**slot, "course": canon, "level": lvl}
        updated["scopes"] = _departments_for_slot(updated, FUNAAB_COLLEGES)
        enriched_slots.append(updated)
    data["slots"] = enriched_slots
    return data


def enrich_venue_info(venue_text: str) -> dict | None:
    """Resolve official building, floor, seat capacity, and landmark for any TIMTEC venue string."""
    if not venue_text:
        return None
    data = get_timtec_data()
    lookup = data["_venue_lookup"]
    clean = " ".join(str(venue_text).upper().split())
    clean = (
        clean.replace("4OO", "400")
        .replace("CI-C3", "C1-C3")
        .replace("MAMHOOD", "MAHMOOD")
        .replace("CENT AUD", "CENTS AUD")
        .replace("AGRIC LABS I & II", "AGRIC LAB 1")
        .replace("AGRIC LABS I,II", "AGRIC LAB 1")
        .replace("AGRIC LAB I", "AGRIC LAB 1")
        .replace("AGRIC LAB II", "AGRIC LAB 2")
        .replace("LAB II", "LAB")
        .replace("LAB I", "LAB")
    )
    clean = re.sub(r"\b1000CAP\b", "1000 CAP", clean)

    candidates = [p.strip() for p in re.split(r"[/,]", clean) if p.strip() and p.strip() != "VIRTUAL"]
    candidates.insert(0, clean)

    for cand in candidates:
        if cand in lookup:
            return lookup[cand]
        compact = cand.replace(" ", "")
        if compact in lookup:
            return lookup[compact]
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

    q_clean = re.sub(r"\b([a-z]{2,4})-?(\d{3})\b", r"\1 \2", (query or "").strip().lower())
    q_tokens = [t for t in re.findall(r"[a-z0-9]+", q_clean) if len(t) >= 2]
    day_clean = (day or "").strip().lower()
    level_clean = canonicalize_level(level)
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
    clean = canonicalize_course_code(code)
    ckey = _course_key(clean)
    is_practical = "(P)" in clean.upper()
    if not is_practical and ckey in COURSE_EXACT_TITLES:
        title, units = COURSE_EXACT_TITLES[ckey]
        return f"{title} ({clean})", units

    pfx, _num = _base_prefix_num(clean)
    subject, units = COURSE_DESCRIPTIONS.get(pfx, ("University Course", 2))
    if is_practical:
        if ckey in COURSE_EXACT_TITLES:
            return f"{COURSE_EXACT_TITLES[ckey][0]} Practical ({clean})", 1
        return f"{subject} Practical ({clean})", 1
    return f"{subject} ({clean})", units


def build_college_timetable_rows(colleges: list) -> dict[str, list[tuple]]:
    """Build per-college (dept, level, code, title, units, lecturer, day, time, venue) rows from TIMTEC v4.0."""
    data = get_timtec_data()
    by_college_dept = {cid: [] for cid, _cname, _depts in colleges}
    seen_per_college = {cid: set() for cid, _cname, _depts in colleges}

    for slot in data["slots"]:
        level = slot.get("level") or ""
        course_code = slot["course"]
        title, units = _describe_course(course_code)
        for cid, dept in slot.get("scopes", []):
            if cid not in by_college_dept:
                continue
            key = (dept, level, course_code, slot["day"], slot["time"], slot["venue"])
            if key in seen_per_college[cid]:
                continue
            seen_per_college[cid].add(key)
            by_college_dept[cid].append(
                (dept, level, course_code, title, units, f"{cid} TIMTEC Schedule", slot["day"], slot["time"], slot["venue"])
            )

    for cid in by_college_dept:
        by_college_dept[cid].sort(
            key=lambda r: (r[0], r[1], DAY_ORDER.get(r[6], 9), _slot_start_minutes(r[7]), r[2])
        )
    return by_college_dept

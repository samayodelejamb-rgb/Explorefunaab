from django.core.cache import cache
from django.core.management.base import BaseCommand
from django.db import transaction
from apps.academics.models import College, Course, CourseMaterial, Department, TimetablePackage, TimetableSlot
from apps.academics.timtec import build_college_timetable_rows
from apps.events.models import Announcement, CampusEvent
from apps.marketplace.models import Business, Product, StudentListing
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
    (
        "acad-building",
        "ACAD (Prof. Kolawole Salako Academic Building)",
        "lecture-halls",
        "Official halls: ACAD A3/A5/B3/B5 (80 cap) & C1-C3/C4-C6 (120 cap). Drop at Senate/ACAD stop.",
        None,
        None,
    ),
    (
        "colamrud-lt-1",
        "COLAMRUD Wing (RC 102, RC 202 & RC 203)",
        "lecture-halls",
        "RC 102 (Ground Floor, 117 cap) and RC 202 (117) / RC 203 (200) on 1st Floor inside COLAMRUD.",
        None,
        None,
    ),
    (
        "colamrud-lt-2",
        "COLAMRUD LT 2",
        "lecture-halls",
        "COLAMRUD complex adjacent to RC 102/202/203 wings along the main academic road.",
        None,
        None,
    ),
    (
        "new-lecture-theatre",
        "New Lecture Theatre (NLT)",
        "lecture-halls",
        "Large central lecture complex near the academic core for faculty-wide lectures.",
        None,
        None,
    ),
    (
        "engineering-lecture-theatre",
        "COLENG & Obasanjo Engineering Complex (ELT / ENG-AUD)",
        "lecture-halls",
        "ENG-AUD (480), CVE UP/DOWN (50 each), plus Obasanjo Building GLR I-III (100), ABE LR & MCE LR (80).",
        7.2300400,
        3.4347200,
    ),
    (
        "julius-okojie-auditorium",
        "Julius Okojie Auditorium (JAO 1, JAO 2 & JAO 3)",
        "lecture-halls",
        "JAO 1 (500 cap), JAO 2 (500 cap), JAO 3 (1,140 cap) east of COLENG & Nimbe Adedipe Library.",
        None,
        None,
    ),
    (
        "prof-olusola-oyewole-lt",
        "Prof. Oyewole 1000 Cap Lecture Theatre",
        "lecture-halls",
        "1,000-capacity central lecture theatre for large 100L/200L science & general studies classes.",
        None,
        None,
    ),
    (
        "oba-lipede-multipurpose",
        "Oyebade Lipede Multipurpose Building (MP 01–04 / MPL)",
        "lecture-halls",
        "MP 01 (800 cap), MP 02 (400), MP 03/04 (250), MPL (200) directly adjacent to SUB.",
        None,
        None,
    ),
    (
        "colbios-auditorium",
        "COLBIOS Auditorium (A 101)",
        "lecture-halls",
        "300-capacity College of Biosciences auditorium (Hall A 101) along the central sciences corridor.",
        None,
        None,
    ),
    (
        "colanim-auditorium",
        "COLANIM Auditorium (CAD)",
        "lecture-halls",
        "500-capacity College of Animal Science auditorium (CAD) in the agricultural sciences wing.",
        None,
        None,
    ),
    (
        "colplant-block",
        "COLPLANT Complex (CPL, R 205/206 & Lecture Rooms)",
        "lecture-halls",
        "CPL Auditorium (200), R 205/206 (1st Floor, 80 each), PPCP/PBST/HRT/CPT/SSLM LRs (120 each).",
        None,
        None,
    ),
    (
        "chief-tony-anenih-lt",
        "Chief Tony Anenih Multipurpose (ANE I & ANE II)",
        "lecture-halls",
        "Twin 300-capacity lecture theatres (ANE I & ANE II) along the central academic corridor.",
        None,
        None,
    ),
    (
        "colerm-phase-2",
        "COLERM Building (A 105, A110, A201, A215 & GLY LR 1–3)",
        "lecture-halls",
        "A 105 (100) & A110 (110) Ground Floor; A201 & A215 (50 each) 1st Floor; GLY LR 1-3 Phase 2 (50).",
        None,
        None,
    ),
    (
        "pisad-auditorium",
        "Prof. Israel Adu Building (PISAD AUD)",
        "lecture-halls",
        "260-capacity lecture auditorium serving life sciences, nutrition, and engineering classes.",
        None,
        None,
    ),
    (
        "elias-bogoro-hall",
        "Elias Bogoro Lecture Hall (ELBOG I & II)",
        "lecture-halls",
        "260-capacity lecture halls (ELBOG I / II) for 100L/200L sciences, computing, and economics classes.",
        None,
        None,
    ),
    (
        "mahmood-lecture-theatre",
        "Mahmood Lecture Theatre (1500 Cap)",
        "lecture-halls",
        "1,500-capacity auditorium for large 100L GST, GNS, MTS, PHY, and CHM cohorts.",
        None,
        None,
    ),
    (
        "auditoriums-i-ii-iii",
        "Auditoriums I, II & III (AUD I / AUD II / AUD III)",
        "lecture-halls",
        "Each 260 cap: AUD I opp. Civil Eng Building, AUD II opp. COLVET Building, AUD III at SUB behind CENTS.",
        None,
        None,
    ),
    (
        "colphys-lecture-complex",
        "Central Laboratory & COLPHYS Complex (PHS/CHM/BIO LAB)",
        "lecture-halls",
        "Central Lab hosts PHS LAB, CHM LAB, and BIO LAB (300 cap each) for 100L–400L practicals.",
        None,
        None,
    ),
    (
        "colcomps-ict-hub",
        "500 Seater Computer Lab & COLCOMPS Hub",
        "lecture-halls",
        "500-capacity Computer Lab (500 COMP LAB) and College of Computing Sciences instructional corridor.",
        None,
        None,
    ),
    (
        "colends-auditorium",
        "COLENDS Block (LR 1–2 & 400L Rooms)",
        "lecture-halls",
        "COLENDS LR 1–2 and BAM/ETS/BFN/ECO/ACCT 400 Lecture Rooms (100 capacity each).",
        None,
        None,
    ),
    (
        "cents-complex",
        "CENTS Auditorium (Centre for Entrepreneur Studies)",
        "lecture-halls",
        "240-capacity entrepreneurship auditorium near SUB Area & AUD III.",
        None,
        None,
    ),
    (
        "main-auditorium",
        "Main Auditorium",
        "lecture-halls",
        "Ceremonial & TechFest auditorium along the main Senate/academic axis.",
        None,
        None,
    ),
    (
        "ict-centre",
        "ICT / CBT Centre",
        "cbt-centres",
        "University CBT exam centre and ICT hub along the main shuttle corridor past Motion Ground.",
        None,
        None,
    ),
    (
        "iya-kudi-suya-spot",
        "Iya Kudi Suya Spot",
        "food",
        "Popular evening suya & grill spot around student off-campus / gate axis.",
        None,
        None,
    ),
    (
        "mama-t-s-kitchen",
        "Mama T's Kitchen",
        "food",
        "Campus food spot near student hangout corridor.",
        None,
        None,
    ),
    (
        "camp-gate-grill",
        "Camp Gate Grill",
        "food",
        "Quick bites just outside FUNAAB Main Gate (Alabata Road).",
        None,
        None,
    ),
    (
        "motion-ground",
        "The Motion Ground",
        "hangouts",
        "Central open-air campus hub connecting shuttle route to Senate, Library, JAO, and SUB.",
        None,
        None,
    ),
    (
        "student-centre-lounge",
        "Student Centre Lounge (SUB)",
        "hangouts",
        "Student Union Building near Oba Lipede Multipurpose Halls (MPB); campus shuttle stop.",
        None,
        None,
    ),
    (
        "coleng-courtyard",
        "COLENG Courtyard",
        "hangouts",
        "Shaded courtyard inside College of Engineering (Obasanjo Building / COLENG corridor).",
        7.2300400,
        3.4347200,
    ),
    (
        "sports-complex",
        "Sports Complex",
        "sports",
        "Football pitch, courts, and gym complex along the main campus road.",
        None,
        None,
    ),
    (
        "university-library",
        "Nimbe Adedipe University Library",
        "services",
        "Central library north of COLENG and west of JAO complex; drop at Library shuttle stop.",
        7.2308000,
        3.4365500,
    ),
    (
        "camp-gate",
        "FUNAAB Main Gate (Camp Gate)",
        "services",
        "Main Alabata Road entrance & campus shuttle / keke loading bay.",
        None,
        None,
    ),
]

VENDORS = [
    (
        "Delightsome Foodville & More",
        "Food",
        "0803 555 0101",
        "1 Omolaja Street, Harmony Estate Road, FUNAAB Gate",
        "Closes 9:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/delightsome-foodville.jpg",
        "Student-favourite fast-food kitchen serving fresh jollof, fried rice, swallow bowls, protein combos, and cold drinks right by FUNAAB Gate.",
    ),
    (
        "Sans Buka (San's Food)",
        "Food",
        "0803 555 0102",
        "Shop 4, opp. Glory Shopping Mall, Harmony Estate",
        "Closes 10:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/sans-buka.jpg",
        "Home-style Nigerian & continental plates with an open hangout lounge in Harmony Estate.",
    ),
    (
        "Tudeetop Foods",
        "Food",
        "0803 555 0103",
        "Harmony Estate Road, Camp – FUNAAB",
        "Closes 9:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/tudeetop-foods.jpg",
        "Popular Harmony branch serving pounded yam, village fried rice, swallow bowls, and peppered proteins.",
    ),
    (
        "G-Place Food & Lounge",
        "Food",
        "0803 555 0104",
        "Ilupeju Junction, FUNAAB Road, Camp",
        "Closes 11:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/g-place-lounge.jpg",
        "Camp fast-food restaurant and hangout lounge offering shawarma, pastries, grills, and chilled drinks.",
    ),
    (
        "College of Noodles",
        "Food",
        "0803 555 0105",
        "Isolu Bus Stop, Alabata Road, Isolu",
        "Closes 10:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/college-of-noodles.jpg",
        "Quick, filling student noodle platters, egg sauce combos, plantain, and grilled proteins at Isolu.",
    ),
    (
        "Iya Waris Canteen",
        "Food",
        "0803 555 0106",
        "Near FUNAAB Health Centre, Alabata Campus",
        "Closes 6:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/iya-waris-canteen.jpg",
        "Campus staple buka beside FUNAAB Health Services known for ewa agoyin, amala, jollof rice, and stews.",
    ),
    (
        "FUNAAB Bakery & Agro-Mart",
        "Food",
        "0803 555 0107",
        "3rd Gate / FUNAAB Enterprises, Alabata",
        "Closes 5:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/funaab-bakery-agro-mart.jpg",
        "Official campus bakery and Agro-Mart outlet for bromate-free loaves, fresh palm oil, wildflower honey, and garri.",
    ),
    (
        "Spot5 Grills & Cuisine",
        "Food",
        "0803 555 0108",
        "Alabata Road, FUNAAB Axis",
        "Closes 10:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/spot5-grills.jpg",
        "Evening grill house around Alabata serving charcoal suya platters, BBQ fish, and small chops boxes.",
    ),
    (
        "Dalish Restaurant",
        "Food",
        "0803 555 0109",
        "Mancot Bus Station, Alabata Road",
        "Closes 9:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/dalish-restaurant.jpg",
        "Dine-in and takeaway restaurant along Alabata Road featuring native rice dishes, swallows, and fruit parfaits.",
    ),
    (
        "Cakeville Patisserie",
        "Food",
        "0803 555 0110",
        "Cooperative Shopping Plaza, FUNAAB Campus",
        "Closes 6:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/cakeville-patisserie.jpg",
        "Campus cake studio and pastry counter at Cooperative Shopping Plaza for bento cakes, doughnuts, and meat pies.",
    ),
    (
        "Beckie's Place Fashion Studio",
        "Fashion",
        "0806 555 0111",
        "Cooperative Shopping Plaza, FUNAAB Campus",
        "Closes 6:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/beckies-place.jpg",
        "Bespoke campus tailoring, corporate shirts, and fast uniform/outfit alterations inside Cooperative Shopping Plaza.",
    ),
    (
        "FUNAAB Bookshop",
        "Services",
        "0802 555 0112",
        "Beside Directorate of Public Relations, FUNAAB Campus",
        "Closes 4:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/funaab-bookshop.jpg",
        "One-stop campus store for lab coats, engineering drawing sets, notebooks, and official FUNAAB branded apparel.",
    ),
    (
        "Thekaris Campus Provisions",
        "Services",
        "0805 555 0113",
        "Opposite FUNAAB Gate, Alabata Road",
        "Closes 9:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/thekaris-provisions.jpg",
        "Student convenience mini-mart opposite FUNAAB Gate stocking cereals, milk packs, noodles, and hostel essentials.",
    ),
    (
        "HoneyVille Pharmacy & Mart",
        "Services",
        "0809 555 0114",
        "Alabata – Adigbe Link Road, Abeokuta",
        "Closes 9:30 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/honeyville-pharmacy.jpg",
        "Licensed pharmacy and personal care mart carrying first-aid kits, vitamins, pain relief, and hygiene supplies.",
    ),
    (
        "Mama T's Kitchen",
        "Food",
        "0803 555 0142",
        "Behind Student Centre, FUNAAB Camp",
        "Closes 10:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/mama-t-s-kitchen.jpg",
        "Home-style Nigerian meals — smoky party jollof, swallow, grilled platters, and chilled drinks — made fresh daily.",
    ),
    (
        "The Sneaker Plug",
        "Fashion",
        "0806 221 9034",
        "Shop 4, Camp Gate Complex",
        "Closes 9:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/the-sneaker-plug.jpg",
        "Campus footwear stop for clean low-top sneakers, running trainers, ankle socks, and shoe care kits.",
    ),
    (
        "FUNAAB Tech Hub",
        "Electronics",
        "0809 341 2211",
        "Student Centre Annex",
        "Closes 7:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/funaab-tech-hub.jpg",
        "Trusted student gadget plug for power banks, fast Type-C laptop chargers, wireless earbuds, and cooling stands.",
    ),
    (
        "Glow & Style",
        "Fashion",
        "0811 223 4455",
        "Camp Gate Plaza",
        "Closes 8:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/glow-and-style.jpg",
        "Student beauty and everyday accessories store for skincare serums, lip care, body mists, and tote bags.",
    ),
    (
        "Iya Kudi Suya Spot",
        "Food",
        "0805 667 8899",
        "Behind SUB, FUNAAB Campus",
        "Closes 11:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/iya-kudi-suya-spot.jpg",
        "Late-evening charcoal grill spot behind SUB famous for spicy beef suya, ram suya, and gizzard skewers.",
    ),
    (
        "CampusPrint Hub",
        "Services",
        "0802 998 7766",
        "Opposite COLENG, FUNAAB Campus",
        "Closes 6:00 PM",
        True,
        True,
        Business.Status.APPROVED,
        "vendors/campusprint-hub.jpg",
        "Print center opposite COLENG for thesis binding, lecture manuals, passport photos, and past-question packs.",
    ),
    (
        "QuickFix Phone Repairs",
        "Services",
        "0815 330 9982",
        "Camp Gate Complex",
        "Opens 9:00 AM",
        False,
        False,
        Business.Status.APPROVED,
        "vendors/quickfix-phone-repairs.jpg",
        "Quick campus diagnostics, screen replacement, charging-port repairs, and laptop OS servicing.",
    ),
    (
        "GadgetZone Abeokuta",
        "Electronics",
        "0708 112 3344",
        "Isolu Road, Near FUNAAB",
        "Closes 7:30 PM",
        True,
        False,
        Business.Status.APPROVED,
        "vendors/gadgetzone-abeokuta.jpg",
        "Study-desk lamps, surge extension strips, wireless mice, and protective phone cases along Isolu Road.",
    ),
    (
        "Naija Bites Express",
        "Food",
        "0812 440 7761",
        "Amosun Hall Frontage",
        "Opens 8:00 AM",
        True,
        False,
        Business.Status.PENDING,
        "",
        "Quick rice packs and pastries by Amosun Hall.",
    ),
    (
        "PixelWorks Design Studio",
        "Services",
        "0701 998 2213",
        "Off Idi-Aba Road",
        "Opens 9:00 AM",
        True,
        False,
        Business.Status.PENDING,
        "",
        "Student graphics, event flyers, and departmental jersey branding.",
    ),
]

# Real menu & product catalogs keyed by business name:
# (product_name, product_category, description, price_kobo, stock_quantity)
VENDOR_PRODUCTS = {
    "Delightsome Foodville & More": [
        ("Jollof Rice (Plate)", "Rice Dishes", "Smoky party-style jollof rice served hot with seasoned garnish.", 180000, 40),
        ("Fried Rice (Plate)", "Rice Dishes", "Classic Nigerian mixed-vegetable fried rice.", 180000, 35),
        ("White Rice & Stew (Plate)", "Rice Dishes", "Steamed white rice with rich tomato pepper stew.", 180000, 30),
        ("Rice + Protein Combo", "Combos", "Your choice of Jollof, Fried, or White Rice paired with chicken, beef, or fish.", 220000, 32),
        ("Rice + Protein + Drink", "Combos", "Full student meal combo with rice, protein, and a chilled pet drink.", 270000, 28),
        ("Swallow & Soup Combo", "Swallows", "Eba, Amala, or Semovita with rich Egusi/Ewedu soup and assorted protein.", 320000, 20),
    ],
    "Sans Buka (San's Food)": [
        ("Ofada Rice & Ayamase Sauce", "Local Dishes", "Local Ofada rice with green pepper designer stew and boiled egg.", 250000, 22),
        ("Smoky Party Jollof & Beef", "Rice Dishes", "Firewood-style jollof plate with tender peppered beef.", 220000, 30),
        ("Amala, Gbegiri & Ewedu Bowl", "Swallows", "Smooth brown amala served with abula soup and meat.", 240000, 25),
        ("Peppered Catfish & Fries", "Lounge Grills", "Whole spicy grilled catfish served with crispy yam fries.", 450000, 12),
        ("Chilled Hibiscus Zobo (75cl)", "Drinks", "Freshly brewed spiced pineapple zobo bottle.", 60000, 50),
    ],
    "Tudeetop Foods": [
        ("Student Value Jollof Pack", "Combos", "Generous jollof portion with turkey wing or fried beef.", 160000, 45),
        ("Eba & Okra Seafood Bowl", "Swallows", "Freshly drawn okra soup with dry fish, Titus, and eba.", 250000, 18),
        ("Village Fried Rice & Turkey", "Rice Dishes", "Smoky native palm-oil fried rice with grilled turkey.", 260000, 20),
        ("Pounded Yam & Egusi Soup", "Swallows", "Smooth pounded yam with melon seed soup and beef.", 280000, 20),
        ("Peppered Goat Meat Pack", "Proteins", "Spicy slow-braised goat meat side portion.", 200000, 15),
    ],
    "G-Place Food & Lounge": [
        ("Fresh Bakery Meat Pie", "Pastries", "Flaky golden crust filled with minced beef and potato.", 90000, 40),
        ("1L Special Fresh Chapman", "Drinks", "Chilled citrus-cucumber house chapman pitcher bottle.", 220000, 25),
        ("Special Beef Shawarma", "Grills & Shawarma", "Toasted wrap stuffed with spiced beef strips, sausage, and creamy slaw.", 300000, 30),
        ("Double Chicken Shawarma", "Grills & Shawarma", "Extra-loaded grilled chicken wrap with double sausage.", 350000, 24),
        ("Grilled Chicken & Yam Chips", "Lounge Grills", "Flame-grilled quarter chicken with seasoned yam chips.", 380000, 16),
    ],
    "College of Noodles": [
        ("Classic Noodles & Boiled Egg", "Noodles", "Quick spiced stir-fry noodles with boiled egg.", 120000, 50),
        ("Peppered Grilled Titus Fish", "Sides", "Spicy roasted Titus mackerel side cut.", 140000, 25),
        ("Egg Sauce & Sliced Bread", "Quick Bites", "Rich tomato-onion scrambled egg sauce paired with fresh sliced bread.", 150000, 28),
        ("Special Noodles, Two Eggs & Sardine", "Noodles", "Double-pack noodles tossed with veggies, two eggs, and Titus sardine.", 170000, 35),
        ("Stir-Fry Noodles, Plantain & Gizzard", "Noodles", "House signature noodles topped with dodo and peppered gizzard.", 230000, 22),
    ],
    "Iya Waris Canteen": [
        ("Stewed Fried Fish (Panla)", "Proteins", "Crispy seasoned panla fish simmered in ata-rodo stew.", 90000, 35),
        ("Ewa Agoyin & Fried Plantain", "Beans & Grills", "Soft mashed honey beans with dark agoyin pepper sauce and sweet dodo.", 130000, 40),
        ("Rice, Beans & Dodo Combo", "Rice & Beans", "Full campus-favourite mix with stew and fried plantain.", 160000, 45),
        ("Eba & Rich Egusi Soup", "Swallows", "Hot yellow or white garri eba with chunky egusi soup and beef.", 170000, 30),
        ("Amala & Ewedu with Assorted Meat", "Swallows", "Steaming amala with ewedu, gbegiri, and assorted meat.", 210000, 25),
    ],
    "FUNAAB Bakery & Agro-Mart": [
        ("FUNAAB Sweet Butter Loaf (Medium)", "Bakery", "Soft NAFDAC-registered campus butter bread baked fresh daily.", 95000, 60),
        ("FUNAAB Bromate-Free Family Loaf", "Bakery", "Jumbo sliced bromate-free family bread loaf from FUNAAB Bakery.", 120000, 50),
        ("FUCONS Bottled Water (12-Pack)", "Beverages", "Clean table water pack bottled by FUNAAB Enterprises.", 180000, 40),
        ("Yellow Ijebu Garri (2kg Pack)", "Agro-Mart", "Crispy sour yellow garri processed on campus.", 220000, 35),
        ("Fresh FUNAAB Red Palm Oil (1L)", "Agro-Mart", "Pure unadulterated red palm oil from the University farm mill.", 250000, 28),
        ("Pure Campus Wildflower Honey (500ml)", "Agro-Mart", "Raw organic honey harvested from FUNAAB apiary.", 380000, 20),
    ],
    "Spot5 Grills & Cuisine": [
        ("Jollof Spaghetti & Turkey Wing", "Quick Meals", "Smoky spiced jollof spaghetti served with fried turkey.", 240000, 24),
        ("Small Chops Party Box", "Snacks & Platter", "Puff-puff, spring rolls, samosa, mosa, and peppered gizzard box.", 320000, 18),
        ("Charcoal Chicken Suya Platter", "Grills", "Sliced yaji-spiced grilled chicken with red onions, tomatoes, and suya spice.", 380000, 15),
        ("BBQ Croaker Fish & Yam Fries", "Grills", "Foil-roasted croaker fish glazed with pepper sauce and yam fries.", 450000, 10),
    ],
    "Dalish Restaurant": [
        ("Fresh Fruit Parfait Cup", "Desserts", "Layered Greek-style yogurt, granola, pineapple, and watermelon.", 180000, 20),
        ("Native Jollof & Roasted Plantain", "Meals", "Local palm-oil rice with dry fish, locust beans, and bole.", 210000, 25),
        ("Semovita & Vegetable (Efo Riro)", "Swallows", "Smooth semovita paired with rich spinach efo riro and beef.", 240000, 18),
        ("Basmati Coconut Rice & Chicken", "Specials", "Fragrant coconut basmati rice with grilled chicken thigh.", 320000, 14),
    ],
    "Cakeville Patisserie": [
        ("Chicken Pie & Sausage Roll Combo", "Pastries", "Two warm savory pastries straight from the Plaza oven.", 150000, 30),
        ("Box of 6 Glazed Doughnuts", "Pastries", "Soft ring doughnuts dipped in chocolate, vanilla, and strawberry glaze.", 300000, 16),
        ("Bento Cake (Chocolate / Vanilla)", "Bento Cakes", "Custom 4-inch celebration mini-cake with custom frosting message.", 650000, 12),
        ("6-Inch Campus Celebration Cake", "Cakes", "Two-layer whipped-cream sponge cake for birthdays and sign-outs.", 1250000, 8),
    ],
    "Beckie's Place Fashion Studio": [
        ("Express Hemming & Zip Alteration", "Alterations", "Same-day trouser hemming, waist fitting, or zipper replacement.", 150000, 40),
        ("Tailored Corporate Shirt (Campus Fit)", "Corporate Wear", "Crisp cotton long-sleeve corporate shirt cut to measurement.", 950000, 15),
        ("Senator Kaftan Sewing Service", "Tailoring", "Cleanly stitched native kaftan top and trouser package.", 1500000, 10),
        ("Custom Ankara Two-Piece Set", "Bespoke Wear", "Ready-to-wear or bespoke Ankara top and trouser/skirt set.", 1850000, 12),
    ],
    "FUNAAB Bookshop": [
        ("200-Leaf Hardcover Lab Notebook", "Stationery", "Ruled hardcover notebook for field and lab practical reports.", 220000, 80),
        ("White Cotton Lab Coat (COLBIOS/COLENG)", "Lab Gear", "Knee-length thick white laboratory coat in sizes S–XXL.", 650000, 45),
        ("FUNAAB Crested Polo Shirt", "Campus Merch", "Official forest-green collared polo with embroidered FUNAAB crest.", 750000, 30),
        ("Engineering Drawing & Tee-Square Set", "Art & Stationery", "Complete A2 drawing instruments, French curves, and tee-square set.", 820000, 22),
        ("FUNAAB Branded Hoodie (Emerald)", "Campus Merch", "Heavyweight fleece campus hoodie with chest crest.", 1400000, 20),
    ],
    "Thekaris Campus Provisions": [
        ("Bottle Water 6-Pack (75cl)", "Drinks", "Chilled or room-temp table water six-pack for hostel stock-up.", 140000, 50),
        ("Milo Chocolate Refill (400g)", "Provisions", "Nestle Milo resealable chocolate malt pouch.", 320000, 32),
        ("Golden Morn Cereal Family Pack", "Provisions", "900g maize & soya breakfast cereal pack.", 360000, 28),
        ("Peak Evaporated Milk (6-Tin Pack)", "Provisions", "Six standard tins of creamy Peak evaporated milk.", 480000, 25),
        ("Indomie Onion Chicken (Half Carton)", "Provisions", "20 packs of quick-cook Onion Chicken noodles.", 600000, 20),
        ("Student Toiletries Essential Bundle", "Toiletries", "Tissue rolls, bathing soap, toothpaste, and roll-on value bundle.", 550000, 24),
    ],
    "HoneyVille Pharmacy & Mart": [
        ("Pain Relief & Fever Caplets (Pack)", "Over-the-Counter", "Fast relief caplets and hydration sachets for busy exam weeks.", 120000, 60),
        ("Hand Sanitizer & Wet Wipes Duo", "Hygiene", "Pocket gel sanitizer plus antibacterial wipes pack.", 200000, 45),
        ("Antiseptic Disinfectant Liquid (500ml)", "Hygiene", "Trusted household & personal care antiseptic bottle.", 280000, 35),
        ("Vitamin C 1000mg Chewables (30s)", "Supplements", "Daily citrus Vitamin C immune-support tablets.", 350000, 40),
        ("Student First-Aid & Plaster Kit", "Health Kits", "Bandages, alcohol swabs, plasters, and sterile gauze pouch.", 420000, 25),
    ],
    "Mama T's Kitchen": [
        ("Jollof Rice & Chicken Combo", "Meals", "Party jollof served with fried chicken and sweet plantain.", 150000, 24),
        ("Pounded Yam & Egusi", "Meals", "Warm pounded yam with melon seed soup and beef.", 180000, 12),
        ("Chapman (1L)", "Drinks", "Chilled fruit-infused campus chapman.", 200000, 30),
        ("Fried Rice & Turkey", "Meals", "Seasoned fried rice with crispy grilled turkey.", 200000, 16),
        ("Suya Platter (Large)", "Grills", "Spiced beef suya platter with onions and cabbage.", 400000, 10),
    ],
    "The Sneaker Plug": [
        ("Heavyweight Ankle Socks (3-Pack)", "Accessories", "Breathable cotton athletic socks in black and white.", 450000, 40),
        ("Foaming Sneaker Cleaning Kit", "Shoe Care", "Gentle foam cleaner, soft brush, and microfiber towel.", 600000, 25),
        ("Classic White Campus Low-Tops", "Footwear", "Clean everyday leather low-top sneakers (EU 39–45).", 2800000, 14),
        ("Running Mesh Sneakers", "Footwear", "Lightweight cushioned trainers built for long campus walks.", 3200000, 10),
    ],
    "FUNAAB Tech Hub": [
        ("64GB USB-C OTG Flash Drive", "Storage", "Dual USB-A and Type-C flash drive for phone-to-PC transfers.", 850000, 25),
        ("Laptop Cooling Pad & Aluminium Stand", "Accessories", "Foldable ergonomic desk stand for 13–16 inch laptops.", 1250000, 18),
        ("Wireless Bluetooth Noise-Isolating Pods", "Audio", "Low-latency TWS earbuds with 24hr charging case.", 1400000, 20),
        ("Type-C 65W Laptop & Phone Charger", "Power", "Fast PD GaN wall brick and braided USB-C cable.", 1650000, 15),
        ("Oraimo 20,000mAh Fast Power Bank", "Power", "Dual-output fast charging backup for outage-proof study days.", 2450000, 22),
    ],
    "Glow & Style": [
        ("Daily Hydrating Lip Gloss Duo", "Beauty", "Non-sticky clear and tinted vitamin-E gloss pack.", 450000, 30),
        ("24hr Hold Oud Body Mist", "Fragrance", "Warm floral-oud long-lasting campus mist (250ml).", 650000, 22),
        ("Botanical Vitamin C Serum (30ml)", "Skincare", "Brightening daily facial serum for glowing skin.", 850000, 18),
        ("Soft Canvas Lecture Tote Bag", "Bags", "Zippered campus tote roomy enough for a 14-inch laptop & handouts.", 900000, 20),
    ],
    "Iya Kudi Suya Spot": [
        ("Peppered Gizzard Skewer", "Grills", "Charcoal-grilled chicken gizzard dusted with house yaji.", 180000, 35),
        ("Special Beef Suya Wrap", "Grills", "Warm flatbread filled with sliced beef suya and fresh onions.", 250000, 30),
        ("Spicy Masa & Suya Combo", "Night Combos", "Four fluffy fermented rice cakes served alongside hot suya.", 280000, 22),
        ("Ram Suya Loaded Pack", "Grills", "Generous ram meat suya foil pack with extra pepper spice.", 400000, 16),
    ],
    "CampusPrint Hub": [
        ("Course Manual Spiral Binding (A4)", "Binding", "Clean plastic comb binding with acetate cover & card backing.", 80000, 100),
        ("Passport Photograph Instant Pack (8 pcs)", "Photography", "Instant biometric passport prints on glossy paper.", 150000, 60),
        ("300L–500L Past Questions Bound Pack", "Academic Print", "High-contrast crisp photocopy and bound exam pack.", 200000, 45),
        ("Full-Color Thesis / Project Printing", "Thesis Print", "Laser color printing per chapter & hardcover thesis finishing.", 350000, 40),
    ],
    "QuickFix Phone Repairs": [
        ("Laptop OS & Software Diagnostics", "Software", "Clean OS setup, driver updates, and thermal paste servicing.", 600000, 20),
        ("Charging Port & Flex Servicing", "Phone Repair", "USB-C / Lightning port cleaning or sub-board replacement.", 750000, 25),
        ("Battery Replacement (Verified Cell)", "Phone Repair", "Fresh battery swap with 30-day warranty check.", 1800000, 15),
        ("iPhone / Android Screen Replacement", "Phone Repair", "Same-day OLED/LCD display assembly swap at Camp Gate.", 2800000, 10),
    ],
    "GadgetZone Abeokuta": [
        ("Tempered Glass & MagSafe Case Pack", "Protection", "Edge-to-edge screen protector and clear shockproof case.", 650000, 35),
        ("Wireless Silent Study Mouse", "Accessories", "Rechargeable 2.4GHz silent-click mouse for library sessions.", 750000, 24),
        ("Rechargeable Desk Reading Lamp (USB)", "Study Gear", "3-level warm/cool LED foldable study lamp with battery backup.", 950000, 28),
        ("Extension Box with Surge & 4 USB Ports", "Power", "Heavy-duty 3m 4-way extension strip built for hostel rooms.", 1100000, 20),
    ],
}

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

class Command(BaseCommand):
    help = "Seeds FUNAAB colleges, departments, places, timetables, materials, vendors, listings, and events."

    def add_arguments(self, parser):
        parser.add_argument(
            "--marketplace-only",
            action="store_true",
            help="Seed only marketplace businesses, products, and student listings.",
        )
        parser.add_argument(
            "--places-only",
            action="store_true",
            help="Seed only campus places and clear places caches.",
        )
        parser.add_argument(
            "--timetables-only",
            action="store_true",
            help="Seed only official 2026/2027 TIMTEC v4.0 timetables and places.",
        )

    def _seed_places(self):
        for slug, name in PLACE_CATEGORIES:
            PlaceCategory.objects.update_or_create(id=slug, defaults={"name": name})

        for slug, name, cat_slug, note, lat, lng in PLACES:
            cat = PlaceCategory.objects.get(id=cat_slug)
            CampusPlace.objects.update_or_create(
                id=slug,
                defaults={
                    "name": name,
                    "category": cat,
                    "note": note,
                    "latitude": lat,
                    "longitude": lng,
                    "image_key": f"places/{slug}.jpg",
                },
            )
        cache.delete_many(["places:list:all"] + [f"places:list:{name}" for _, name in PLACE_CATEGORIES])

    def _seed_timetables(self):
        schedules_by_college = build_college_timetable_rows(COLLEGES)
        for cid, rows in schedules_by_college.items():
            with transaction.atomic():
                college = College.objects.get(id=cid)
                pkg = TimetablePackage.objects.filter(
                    college=college, semester_label="2026/2027 First Semester"
                ).first()
                note = f"Official 2026/2027 First Semester TIMTEC v4.0 Monday–Friday schedule for {cid}."
                if pkg:
                    pkg.courses.all().delete()
                    pkg.timetable.all().delete()
                    pkg.note = note
                    pkg.save(update_fields=["note"])
                else:
                    pkg = TimetablePackage.objects.create(
                        college=college,
                        semester_label="2026/2027 First Semester",
                        note=note,
                        author_name="Platform Admin",
                        author_role="Admin",
                    )

                seen_courses = set()
                unique_courses = []
                slot_objs = []
                for dept, level, code, title, units, lecturer, day, slot_time, venue in rows:
                    c_key = (dept, level, code[:20])
                    if c_key not in seen_courses:
                        seen_courses.add(c_key)
                        unique_courses.append(
                            Course(
                                package=pkg,
                                code=code[:20],
                                title=title[:200],
                                units=units,
                                lecturer=lecturer[:150],
                                department=dept,
                                level=level,
                            )
                        )
                    slot_objs.append(
                        TimetableSlot(
                            package=pkg,
                            day=day,
                            time=slot_time[:50],
                            course=code[:30],
                            venue=venue[:150],
                            department=dept,
                            level=level,
                        )
                    )

                Course.objects.bulk_create(unique_courses, batch_size=500)
                TimetableSlot.objects.bulk_create(slot_objs, batch_size=500)
            cache.delete(f"academics:timetables:{cid}")
            self.stdout.write(f"  -> {cid}: {len(unique_courses)} courses, {len(slot_objs)} slots")

    def _seed_marketplace(self):
        existing = {
            biz.name: biz
            for biz in Business.objects.prefetch_related("products").filter(name__in=[v[0] for v in VENDORS])
        }
        to_update = []
        new_products = []

        for name, cat, phone, loc, hrs, is_open, verified, b_status, img, desc in VENDORS:
            biz = existing.get(name)
            if biz is None:
                biz = Business.objects.create(
                    name=name,
                    category=cat,
                    description=desc,
                    phone=phone,
                    location=loc,
                    hours=hrs,
                    is_open=is_open,
                    verified=verified,
                    status=b_status,
                    image_key=img,
                )
                has_products = False
            else:
                has_products = len(biz.products.all()) > 0
                if biz.owner_id is None:
                    biz.category = cat
                    biz.description = desc
                    biz.phone = phone
                    biz.location = loc
                    biz.hours = hrs
                    biz.is_open = is_open
                    biz.verified = verified
                    biz.status = b_status
                    if not biz.image_key:
                        biz.image_key = img
                    to_update.append(biz)

            catalog = VENDOR_PRODUCTS.get(name, [])
            if catalog and not has_products:
                new_products.extend([
                    Product(
                        business=biz,
                        name=pname,
                        category=pcat,
                        description=pdesc,
                        price_kobo=price_kobo,
                        stock_quantity=stock,
                        is_available=True,
                    )
                    for pname, pcat, pdesc, price_kobo, stock in catalog
                ])

        if to_update:
            Business.objects.bulk_update(
                to_update,
                ["category", "description", "phone", "location", "hours", "is_open", "verified", "status", "image_key"],
            )
        if new_products:
            Product.objects.bulk_create(new_products)

        existing_listings = set(
            StudentListing.objects.filter(title__in=[t for t, _, _, _ in LISTINGS]).values_list("title", flat=True)
        )
        new_listings = [
            StudentListing(
                title=title,
                seller_name=seller,
                price_kobo=price_kobo,
                location="Camp",
                condition="Used",
                image_key=img,
            )
            for title, price_kobo, seller, img in LISTINGS
            if title not in existing_listings
        ]
        if new_listings:
            StudentListing.objects.bulk_create(new_listings)

    def handle(self, *args, **options):
        if options.get("marketplace_only"):
            with transaction.atomic():
                self._seed_marketplace()
            self.stdout.write(self.style.SUCCESS("Seeded Explore FUNAAB marketplace businesses and products successfully."))
            return

        if options.get("places_only"):
            with transaction.atomic():
                self._seed_places()
            self.stdout.write(self.style.SUCCESS("Seeded Explore FUNAAB campus places successfully."))
            return

        with transaction.atomic():
            valid_college_ids = [cid for cid, _, _ in COLLEGES]
            for cid, cname, depts in COLLEGES:
                college, _ = College.objects.update_or_create(id=cid, defaults={"name": cname})
                Department.objects.filter(college=college).exclude(name__in=depts).delete()
                for dname in depts:
                    Department.objects.get_or_create(college=college, name=dname)
            Department.objects.exclude(college_id__in=valid_college_ids).delete()
            College.objects.exclude(id__in=valid_college_ids).delete()

        with transaction.atomic():
            self._seed_places()
        self._seed_timetables()

        if options.get("timetables_only"):
            self.stdout.write(self.style.SUCCESS("Seeded Explore FUNAAB 2026/2027 TIMTEC timetables & places successfully."))
            return

        with transaction.atomic():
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

            self._seed_marketplace()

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

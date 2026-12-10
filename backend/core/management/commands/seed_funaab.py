from django.core.management.base import BaseCommand
from django.db import transaction
from apps.academics.models import College, Course, CourseMaterial, Department, TimetablePackage, TimetableSlot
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
        "Multi-departmental lecture rooms (ACAD A/C wings). Drop at Senate/ACAD stop after Motion Ground.",
        None,
        None,
    ),
    (
        "colamrud-lt-1",
        "COLAMRUD LT 1",
        "lecture-halls",
        "Inside COLAMRUD block along the main campus avenue (used for AEC & COLAMRUD lectures).",
        None,
        None,
    ),
    (
        "colamrud-lt-2",
        "COLAMRUD LT 2",
        "lecture-halls",
        "Inside COLAMRUD block adjacent to COLAMRUD LT 1; RC-prefixed rooms sit in the same wing.",
        None,
        None,
    ),
    (
        "new-lecture-theatre",
        "New Lecture Theatre (NLT)",
        "lecture-halls",
        "Large central lecture complex near the academic core (used for STA 205 and faculty-wide classes).",
        None,
        None,
    ),
    (
        "engineering-lecture-theatre",
        "Engineering Lecture Theatre (ELT / ENG-AUD)",
        "lecture-halls",
        "COLENG / Obasanjo Building area (~2 mins southwest of Nimbe Adedipe Library). Drop at COLENG stop.",
        7.2300400,
        3.4347200,
    ),
    (
        "julius-okojie-auditorium",
        "Julius Okojie Auditorium (JAO 1-3 / JJA)",
        "lecture-halls",
        "Julius Amioba Okojie Lecture Theatre Complex in the central academic core east of COLENG & Library.",
        None,
        None,
    ),
    (
        "prof-olusola-oyewole-lt",
        "Prof. Olusola Oyewole Lecture Theatre",
        "lecture-halls",
        "Sciences/Biosciences lecture theatre in the central academic zone near COLBIOS.",
        None,
        None,
    ),
    (
        "oba-lipede-multipurpose",
        "Oba Lipede Multipurpose Building (MPB / MP 01-03 / MPL)",
        "lecture-halls",
        "Near Student Union Building (SUB) / Student Centre. Drop at SUB / MPB shuttle stop.",
        None,
        None,
    ),
    (
        "colphys-lecture-complex",
        "COLPHYS & Science Complex (LT 1-2 / Room 104)",
        "lecture-halls",
        "College of Physical Sciences lecture complex along the central sciences corridor.",
        None,
        None,
    ),
    (
        "colcomps-ict-hub",
        "COLCOMPS & ICT Innovation Hub (Lab A/B)",
        "lecture-halls",
        "College of Computing Sciences labs and ICT hub near the central ICT/academic corridor.",
        None,
        None,
    ),
    (
        "colends-auditorium",
        "COLENDS Auditorium & Enterprise Studio (LR 101/202)",
        "lecture-halls",
        "College of Entrepreneurial & Development Studies lecture halls and studio.",
        None,
        None,
    ),
    (
        "cents-complex",
        "CENTS (Centre for Entrepreneurial Studies)",
        "lecture-halls",
        "Mandatory entrepreneurship lecture and practical training complex on main campus.",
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

MONDAY_LEVELS = ["100L", "200L", "300L", "400L", "500L"]
FUNAAB_TIME_PAIRS = [
    ("9:00 – 11:00", "2:00 – 4:00"),
    ("11:00 – 1:00", "4:00 – 6:00"),
    ("9:00 – 11:00", "4:00 – 6:00"),
    ("11:00 – 1:00", "2:00 – 4:00"),
]
CENTRAL_100L_VENUES = [
    ("JAO 1", "MP 01"),
    ("JAO 2", "ANE 1"),
    ("JAO 3", "MP 02"),
    ("Prof. Olusola Oyewole LT", "ANE 2"),
    ("MPL", "MP 03"),
]

MONDAY_DEPARTMENT_SPECS = {
    "COLAMRUD": [
        ("Agricultural Administration", "AAD", "AAD", "COLAMRUD RC 101", "COLAMRUD RC 201", "Dr. A. Ogunleye", "Prof. K. Sowunmi", [
            ("Introduction to Agricultural Administration", "Foundations of Public Sector Management"),
            ("Principles of Agricultural Administration", "Organisational Theory in Agribusiness"),
            ("Agricultural Policy & Institutional Governance", "Rural Development Planning & Leadership"),
            ("Agricultural Extension Administration Field Practicum", "Public Budgeting & Project Appraisal"),
            ("Strategic Governance in Agricultural Systems", "Capstone Seminar in Agricultural Policy"),
        ]),
        ("Agricultural Economics and Farm Management", "AEC", "AEC", "COLAMRUD RC 102", "JAO 1", "Prof. K. Sowunmi", "Dr. O. Fashina", [
            ("Introduction to Agricultural Economics", "Foundations of Microeconomics for Agriculture"),
            ("Quantitative Methods in Farm Economics", "Principles of Agricultural Marketing"),
            ("Farm Management & Production Economics", "Agribusiness & Value Chain Analysis"),
            ("Agricultural Cooperatives & Rural Credit Practicum", "Farm Financial Accounting & Record Analysis"),
            ("Agricultural Econometrics & Price Analysis", "Natural Resource & Climate Economics"),
        ]),
        ("Agricultural Extension and Rural Development", "AEX", "AEX", "COLAMRUD RC 202", "COLAMRUD RC 203", "Dr. T. Balogun", "Prof. B. Adeokun", [
            ("Introduction to Agricultural Extension", "Elements of Rural Sociology"),
            ("Extension Teaching & Audio-Visual Methods", "Rural Youth & Women in Agriculture"),
            ("Diffusion & Adoption of Agricultural Innovations", "Rural Community Development & Communication"),
            ("Supervised Village Extension Field Immersion", "Participatory Rural Appraisal Practicum"),
            ("Extension Programme Planning & Evaluation", "Digital Advisory & Innovation Systems"),
        ]),
    ],
    "COLANIM": [
        ("Animal Breeding and Genetics", "ABG", "ABG", "CAD Auditorium", "CAD LR 1", "Prof. M. Ozoje", "Dr. S. Wheto", [
            ("Introduction to Animal Biology & Genetics", "Foundations of Mendelian Inheritance"),
            ("Cytogenetics & Introductory Biometry", "Population & Ecological Genetics"),
            ("Principles of Quantitative & Molecular Genetics", "Livestock Breeding Plans & Selection Systems"),
            ("Artificial Insemination & Farm Breeding Practicum", "Biotechnical Herd Recording Internship"),
            ("Genomic Selection & Animal Biotechnology", "Conserving Indigenous Livestock Genetic Resources"),
        ]),
        ("Animal Nutrition", "ANN", "ANN", "CAD LR 2", "CAD Auditorium", "Dr. F. Ogunwole", "Prof. A. Bamgbose", [
            ("Introduction to Animal Nutrition Science", "Basic Organic Feed Chemistry"),
            ("Nutritional Biochemistry & Feedstuff Analysis", "Forage & Concentrate Composition"),
            ("Ruminant & Monogastric Ration Formulation", "Digestive Physiology & Nutrient Metabolism"),
            ("Commercial Feed Mill & Ration Assay Practicum", "Non-Ruminant Nutrition Field Trials"),
            ("Clinical & Precision Livestock Nutrition", "Alternative Protein & Feed Additives Seminar"),
        ]),
        ("Animal Physiology", "ANP", "ANP", "MP 01", "CAD LR 1", "Dr. T. Daramola", "Prof. O. Abioja", [
            ("Introduction to Animal Anatomy & Physiology", "Cellular & Tissue Physiology Foundations"),
            ("Comparative Anatomy & Neuro-Endocrine Physiology", "Cardiovascular & Respiratory Animal Physiology"),
            ("Environmental & Reproductive Physiology", "Lactation & Growth Endocrinology"),
            ("Climate Stress & Physiological Field Monitoring", "Reproductive Hormone Assay Practicum"),
            ("Applied Molecular & Reproductive Biotechnology", "Thermoregulation & Stress Physiology Seminar"),
        ]),
        ("Animal Production and Health", "APH", "APH", "ANE 1", "CAD LR 2", "Dr. I. Adeyinka", "Prof. M. Adekunle", [
            ("Introduction to Livestock Production Systems", "Principles of Animal Husbandry & Welfare"),
            ("Foundations of Sustainable Livestock Husbandry", "Poultry & Swine Management Systems"),
            ("Herd Biosecurity & Preventive Herd Health", "Beef, Dairy & Small Ruminant Production"),
            ("Livestock Farm Management & Hatchery Practice", "Abattoir Hygiene & Herd Health Internship"),
            ("Commercial Agribusiness in Animal Production", "Precision Livestock Farming & Disease Control"),
        ]),
        ("Pasture and Range Management", "PRM", "PRM", "CAD LR 2", "COLANIM Pasture Plot Hall", "Dr. O. Dele", "Dr. A. Jolaosho", [
            ("Introduction to Forage Botany & Grasslands", "Soil-Plant-Animal Relationships"),
            ("Tropical Grass & Legume Taxonomy", "Pasture Establishment & Nursery Practice"),
            ("Forage Agronomy & Seed Production", "Rangeland Ecology & Grazing Systems"),
            ("Range Inventory & Silvopastoral Fieldwork", "Forage Conservation, Hay & Silage Practicum"),
            ("Integrated Crop-Livestock Grassland Systems", "Climate-Resilient Rangeland Restoration"),
        ]),
    ],
    "COLPLANT": [
        ("Crop Protection", "CPT", "CPT", "CPL Auditorium", "COLPLANT R 205", "Prof. S. Pitan", "Dr. O. Enikuomehin", [
            ("Introduction to Crop Pests & Plant Health", "Biology of Agricultural Microorganisms"),
            ("Principles of Agricultural Entomology", "Introduction to Plant Pathology & Weeds"),
            ("Agricultural Entomology & Integrated Pest Management", "Plant Pathology & Mycological Diagnostics"),
            ("Crop Field Scouting & Pest Clinic Practicum", "Herbicide Application & Phytosanitary Trials"),
            ("Biological Control & Resistance Breeding", "Quarantine Regulations & Post-Harvest Protection"),
        ]),
        ("Horticulture", "HRT", "HRT", "COLPLANT R 206", "CPL Auditorium", "Dr. T. Bodunde", "Dr. A. Olubode", [
            ("Introduction to Horticultural Science", "Plant Propagation & Nursery Principles"),
            ("Principles of Pomology & Olericulture", "Ornamental Plants & Turfgrass Management"),
            ("Floriculture & Landscape Design Studio", "Protected Cultivation & Greenhouse Systems"),
            ("Orchard Management & Botanical Garden Practicum", "Post-Harvest Handling of Fruits & Vegetables"),
            ("Commercial Urban Horticulture & Floristry", "Landscape Architecture & Park Conservation"),
        ]),
        ("Plant Breeding and Seed Technology", "PBT", "PBT", "COLPLANT R 205", "COLPLANT R 206", "Prof. C. Ojo", "Dr. R. Adebisi", [
            ("Introduction to Plant Genetics", "Botanical Reproductive Biology"),
            ("Biometrical Methods in Plant Science", "Principles of Crop Breeding & Selection"),
            ("Cytogenetics & Crop Improvement Methods", "Commercial Seed Certification & Storage Tech"),
            ("Hybridization & Field Plot Trial Practicum", "Seed Viability Testing & Quarantine Lab"),
            ("Molecular Marker-Assisted Crop Breeding", "National Seed Enterprise & Variety Release"),
        ]),
        ("Plant Physiology and Crop Production", "PCP", "PCP", "ANE 2", "CPL Auditorium", "Prof. J. Adigbo", "Dr. O. Okeleye", [
            ("Introduction to Crop Botany & Agronomy", "Principles of Photosynthesis & Growth"),
            ("Principles of Crop Physiology & Agronomy", "Root & Tuber Crops Production"),
            ("Farming Systems & Arable Crop Ecology", "Cereal & Legume Physiology"),
            ("Field Agronomy & Experimental Plot Management", "Farm Practical Year: Arable Crop Operations"),
            ("Stress Crop Physiology & Climate Adaptation", "Sustainable Cropping Systems Seminar"),
        ]),
        ("Soil Science and Land Management", "SOS", "SOS", "JAO 2", "COLPLANT R 205", "Dr. G. Adejuyigbe", "Prof. M. Busari", [
            ("Introduction to Soil Science & Earth Materials", "Weathering & Soil Formation Principles"),
            ("Pedology & Principles of Soil Chemistry", "Soil Physics & Moisture Dynamics"),
            ("Soil Fertility Management & Land Evaluation", "Soil Microbiology & Nutrient Cycling"),
            ("Soil Survey, Mapping & GIS Field Practicum", "Soil & Plant Tissue Laboratory Analysis"),
            ("Soil Conservation & Watershed Remediation", "Precision Fertilizer & Land-Use Planning"),
        ]),
    ],
    "COLERM": [
        ("Aquaculture and Fisheries Management", "AQF", "AQF", "COLERM LR 1", "COLERM Hatchery Hall", "Prof. W. Alegbeleye", "Dr. O. Agbebi", [
            ("Introduction to Fisheries & Aquatic Biology", "Freshwater Ecology & Limnology Basics"),
            ("Ichthyology & Freshwater Aquaculture Systems", "Fishery Biology & Population Assessment"),
            ("Fish Nutrition, Hatchery & Pond Engineering", "Fish Diseases & Water Quality Management"),
            ("Hatchery Spawning & Pond Farm Internship", "Artisanal Gear Technology & Stock Fieldwork"),
            ("Mariculture & Recirculating Aquaculture Tech", "Fisheries Economics & Seafood Value Chains"),
        ]),
        ("Environmental Management and Toxicology", "EMT", "EMT", "COLERM Seminar Room", "COLERM LR 2", "Prof. O. Bada", "Dr. B. Ufoegbune", [
            ("Introduction to Environmental Science", "Human Ecology & Natural Resource Ethics"),
            ("Environmental Chemistry & Pollution Sources", "Waste Management & Sanitation Principles"),
            ("Environmental Impact Assessment & Auditing", "Ecotoxicology & Industrial Pollution Control"),
            ("Environmental Sampling & Lab Monitoring SIWES", "EIA Baseline Field Survey Practicum"),
            ("Environmental Law, Treaties & Risk Assessment", "Remediation & Bioremediation Engineering"),
        ]),
        ("Forestry and Wildlife Management", "FWM", "FWM", "COLERM LR 1", "COLERM LR 2", "Dr. M. Onadeko", "Prof. O. Akinyemi", [
            ("Introduction to Forestry & Wildlife Conservation", "Botany of Nigerian Timber Trees"),
            ("Dendrology, Silviculture & Forest Mensuration", "Wood Anatomy & Forest Biometrics"),
            ("Wildlife Ecology & Protected Area Conservation", "Forest Policy, Law & Agroforestry"),
            ("Forest Inventory & Game Park Field Practicum", "Nursery Silviculture & Sawmilling Internship"),
            ("Remote Sensing for Forest & Carbon Monitoring", "Biodiversity Management & Ecotourism Policy"),
        ]),
        ("Water Resources Management and Agrometeorology", "WRM", "WRM", "COLERM LR 2", "COLERM Seminar Room", "Prof. A. Martins", "Dr. S. Eruola", [
            ("Introduction to Hydrology & Weather Observation", "Elements of Climatology & Atmospheric Physics"),
            ("Hydrological Cycle & Open-Channel Flow", "Meteorological Instrumentation & Synoptics"),
            ("Surface Hydrology & Watershed Management", "Applied Agrometeorology & Climate Modelling"),
            ("Stream Gauging & Weather Station Practicum", "Groundwater Recharge & Irrigation Fieldwork"),
            ("Flood Forecasting & Urban Drainage Systems", "Climate Risk & Integrated Water Governance"),
        ]),
        ("Geology", "GLY", "GLY", "MP 02", "COLERM LR 1", "Dr. T. Bayewu", "Dr. O. Oloruntola", [
            ("Introduction to Physical Geology & Earth History", "Crystallography & Optical Mineralogy Basics"),
            ("Mineralogy, Petrology & Structural Geology", "Stratigraphy & Invertebrate Palaeontology"),
            ("Hydrogeology & Environmental Geophysics", "Igneous & Metamorphic Petrogenesis"),
            ("Geological Field Mapping & Core Logging", "Borehole Geophysics & Exploration Practicum"),
            ("Petroleum, Mineral Exploration & Basin Analysis", "Engineering Geology & Geohazards Seminar"),
        ]),
    ],
    "COLFHEC": [
        ("Food Science and Technology", "FST", "FST", "JAO 3", "Food Processing Lab", "Prof. L. Sanni", "Dr. O. Adebowale", [
            ("Introduction to Food Science & Agro-Processing", "General Food Microbiology Foundations"),
            ("Introduction to Food Processing & Preservation", "Unit Operations & Food Engineering I"),
            ("Food Chemistry, Enzymology & Quality Control", "Cereal, Root & Legume Processing Tech"),
            ("Pilot Plant & Food Industry SIWES Attachment", "Food Sensory & HACCP Inspection Practicum"),
            ("Food Product Development & Packaging Systems", "Advanced Food Biotechnology & Safety"),
        ]),
        ("Home Science and Management (including Clothing and Textile)", "HSM", "HSM", "COLFHEC LR 1", "COLFHEC LR 2", "Dr. F. Oguntona", "Dr. C. Alaba", [
            ("Introduction to Home Science & Human Ecology", "Fundamentals of Clothing & Textile Studies"),
            ("Textile Science, Apparel Design & Fibre Testing", "Child Development & Family Studies"),
            ("Family Resource Management & Interior Ergonomics", "Pattern Drafting & Garment Construction"),
            ("Fashion Merchandising & Studio Production", "Community Home Management Practicum"),
            ("Entrepreneurship in Apparel & Interior Design", "Consumer Economics & Housing Studies"),
        ]),
        ("Hospitality and Tourism", "HTM", "HTM", "COLFHEC LR 2", "COLFHEC Hospitality Studio", "Dr. E. Kukoyi", "Dr. S. Banjo", [
            ("Introduction to Hospitality & Tourism Industry", "Principles of Food & Beverage Service"),
            ("Hotel Operations & Sustainable Ecotourism", "Front Office & Housekeeping Management"),
            ("Culinary Arts, Events & Resort Management", "Tourism Geography & Heritage Conservation"),
            ("Hotel & Catering Industry SIWES Placement", "Event Production & Tour Packaging Practicum"),
            ("Strategic Hospitality Revenue Management", "Destination Marketing & Policy Seminar"),
        ]),
        ("Nutrition and Dietetics", "NTD", "NTD", "COLFHEC LR 1", "COLFHEC Nutrition Lab", "Prof. I. Olayiwola", "Dr. O. Onabanjo", [
            ("Introduction to Human Nutrition & Health", "Food Composition & Meal Planning Basics"),
            ("Macronutrients, Metabolism & Human Nutrition", "Micronutrients & Nutritional Biochemistry"),
            ("Clinical Dietetics & Community Nutritional Assessment", "Maternal & Child Nutrition Programmes"),
            ("Hospital Dietetic Ward Posting & Field Survey", "Therapeutic Meal Preparation Practicum"),
            ("Public Health Nutrition Policy & Planning", "Sports, Geriatric & Critical Care Dietetics"),
        ]),
    ],
    "COLBIOS": [
        ("Biochemistry", "BCH", "BCH", "Prof. Olusola Oyewole LT", "COLBIOS Lab 1", "Prof. O. Adeosun", "Dr. E. Somorin", [
            ("Introduction to Biological Chemistry", "Cell Structure & Bio-Organic Molecules"),
            ("Chemistry & Metabolism of Biomolecules", "pH, Buffers & Bio-Analytical Techniques"),
            ("Enzymology, Bioenergetics & Molecular Biology", "Intermediary Carbohydrate & Lipid Metabolism"),
            ("Clinical & Biochemical Assay SIWES Practicum", "Protein Purification & Chromatography Lab"),
            ("Biochemical Toxicology & Neurochemistry", "Gene Expression & Proteomics Seminar"),
        ]),
        ("Microbiology", "MCB", "MCB", "JAO 1", "COLBIOS LR 2", "Prof. O. Ojo", "Dr. A. Bankole", [
            ("Introduction to Microbiology & Microscopy", "History & Diversity of Microbial Life"),
            ("General Microbiology & Microbial Taxonomy", "Sterilization, Culture & Staining Lab"),
            ("Industrial & Food Biotechnology Microbiology", "Pathogenic Bacteriology & Immunology"),
            ("Diagnostic Laboratory & Fermentation SIWES", "Water & Soil Microbial Quality Practicum"),
            ("Molecular Virology & Microbial Genetics", "Antimicrobial Resistance & Vaccine Seminar"),
        ]),
        ("Pure and Applied Botany", "BOT", "BOT", "COLBIOS LR 2", "COLBIOS Herbarium Studio", "Dr. D. Kadiri", "Prof. O. Oyelakin", [
            ("Introduction to Plant Kingdom & Cryptogams", "Basic Plant Cell & Tissue Biology"),
            ("Plant Anatomy, Lower Plants & Bryology", "Seedless & Vascular Plant Morphology"),
            ("Economic Botany & Phytomedicinal Taxonomy", "Plant Water Relations & Mineral Nutrition"),
            ("Herbarium Curation & Botanical Survey Practicum", "Plant Tissue Culture & Bioassay Training"),
            ("Ethnobotany & Phytochemical Drug Discovery", "Conservation Biology of Nigerian Flora"),
        ]),
        ("Pure and Applied Zoology", "ZOO", "ZOO", "ANE 1", "COLBIOS Zoology Lab", "Prof. O. Idowu", "Dr. H. Sam-Wobo", [
            ("Introduction to Animal Diversity & Invertebrates", "Principles of Evolutionary Biology"),
            ("Chordate Diversity & Comparative Anatomy", "Arthropod Biology & Functional Morphology"),
            ("Vector Biology & Applied Parasitology", "Animal Histology & Developmental Biology"),
            ("Field Wildlife & Museum Taxonomy Practicum", "Parasitological Diagnostics & SIWES"),
            ("Tropical Disease Ecology & Vector Control", "Vertebrate Ecophysiology & Conservation"),
        ]),
        ("Biotechnology, Public Health, and Medical Laboratory Science Programmes", "BTH", "MLS", "Central Biotech Lab", "MP 03", "Dr. A. Popoola", "Dr. T. Akinsinde", [
            ("Introduction to Biotechnology & Biosafety", "Foundations of Public Health & Lab Science"),
            ("Cell Culture & Biomolecular Lab Methods", "Anatomical & Clinical Pathology Foundations"),
            ("Recombinant DNA Tech & Molecular Diagnostics", "Clinical Haematology & Public Health Epidemiology"),
            ("Biotech Bioprocess & Hospital Lab Posting", "Genomic Sequencing & Disease Surveillance"),
            ("Biopharmaceuticals & CRISPR Gene Editing", "Health Systems Management & Bioethics"),
        ]),
    ],
    "COLPHYS": [
        ("Chemistry (and Industrial Chemistry)", "CHM", "CHM", "COLPHYS LT 1", "COLPHYS Chemistry Lab", "Prof. O. Bamkole", "Dr. F. Adekunle", [
            ("General Physical & Inorganic Chemistry", "Foundations of Organic Chemistry & Bonding"),
            ("Organic Stereochemistry & Reaction Mechanisms", "Chemical Thermodynamics & Electrochemistry"),
            ("Industrial Process Chemistry & Spectroscopy", "Coordination & Transition Metal Chemistry"),
            ("Analytical Instrumentation & Chemical SIWES", "Polymer & Petrochemical Synthesis Lab"),
            ("Quantum Chemistry & Catalysis Design", "Medicinal & Green Industrial Chemistry"),
        ]),
        ("Mathematics", "MTS", "MTS", "COLPHYS LT 2", "Science Complex Room 104", "Prof. J. Oyesanya", "Dr. A. Lozano", [
            ("Algebra, Trigonometry & Elementary Calculus", "Vectors, Coordinate Geometry & Logic"),
            ("Real Analysis & Multivariable Vector Calculus", "Linear Algebra & Abstract Group Theory"),
            ("Differential Equations & Numerical Linear Algebra", "Complex Analysis & Metric Topology"),
            ("Mathematical Modelling & Computation Practicum", "Operations Research & Optimization SIWES"),
            ("Partial Differential Equations & Fluid Theory", "Functional Analysis & Stochastic Calculus"),
        ]),
        ("Physics (and Geophysics)", "PHS", "PHS", "COLPHYS LT 1", "COLPHYS Physics Lab", "Dr. S. Bamidele", "Prof. B. Alabi", [
            ("Mechanics, Properties of Matter & Heat", "Electricity, Magnetism & Geometrical Optics"),
            ("Electromagnetism, Optics & Wave Mechanics", "Modern Physics & Atomic Structure"),
            ("Exploration Geophysics & Quantum Physics", "Thermal Statistical Mechanics & Solid State"),
            ("Seismic, Gravity & Electronics Lab SIWES", "Instrumentation & Vacuum Physics Practicum"),
            ("Condensed Matter Physics & Solar Photonics", "Applied Well Logging & Seismology"),
        ]),
        ("Statistics", "STS", "STS", "MP 02", "COLPHYS LT 2", "Dr. F. Ogundele", "Prof. G. Dawodu", [
            ("Descriptive Statistics & Exploratory Data", "Elementary Probability & Combinatorics"),
            ("Probability Distributions & Statistical Inference", "Sampling Techniques & Demography"),
            ("Experimental Design & Stochastic Processes", "Regression Modelling & Time Series Analysis"),
            ("Biostatistics & Official Data Agency SIWES", "Statistical Computing with R & Python"),
            ("Multivariate Data Analysis & Econometrics", "Bayesian Decision Theory & Survival Models"),
        ]),
    ],
    "COLCOMPS": [
        ("Computer Science", "CSC", "CSC", "COLCOMPS Lab A", "ICT Innovation Hub", "Dr. O. Fashina", "Prof. A. Sodiya", [
            ("Introduction to Computer Science", "Problem Solving & Structured Programming"),
            ("Object-Oriented Programming & Discrete Math", "Computer Organisation & Assembly Logic"),
            ("Data Structures & Algorithm Design", "Operating Systems & Distributed Architecture"),
            ("Industry Software Attachment (SIWES)", "Compiler Construction & Networks Lab"),
            ("Artificial Intelligence & Neural Systems", "Cloud Computing & High-Performance Systems"),
        ]),
        ("Information Technology and ICT", "IFT", "IFT", "COLCOMPS Lab B", "MPL", "Dr. K. Aborisade", "Dr. M. Arogundade", [
            ("Foundations of Information Technology", "Digital Productivity & Web Fundamentals"),
            ("Enterprise Networking & Cloud Infrastructure", "IT Systems Administration & Linux Basics"),
            ("Human-Computer Interaction & Web Systems", "Enterprise Database & IT Service Management"),
            ("Network Operations & Cloud Support SIWES", "DevOps Automation & Systems Integration"),
            ("IT Governance, Risk & Digital Transformation", "Mobile Computing & Ubiquitous IoT Systems"),
        ]),
        ("Software Engineering and Information Systems", "SEN", "SEN", "ICT Innovation Hub", "COLCOMPS Lab A", "Dr. O. Akinwale", "Dr. T. Folorunso", [
            ("Introduction to Software Engineering", "Foundations of Information Systems"),
            ("Software Requirements & Process Modelling", "Data Modelling & Full-Stack Web Basics"),
            ("Software Architecture, UML & Agile Methods", "Database Systems & Software Quality Assurance"),
            ("Enterprise Product Engineering SIWES", "Automated Testing & CI/CD Studio Practicum"),
            ("Software Reliability, Maintenance & Scale", "Enterprise Architecture & Capstone Project"),
        ]),
        ("Cyber Security and Data Science", "CYS", "DSC", "COLCOMPS Lab B", "COLCOMPS Security Lab", "Prof. A. Sodiya", "Dr. Y. Vincent", [
            ("Introduction to Cybersecurity & Privacy", "Foundations of Data Science & Python"),
            ("System Security, OS Hardening & Forensics", "Data Wrangling, Visualization & SQL Analytics"),
            ("Applied Cryptography & Network Defense", "Statistical Machine Learning & Data Mining"),
            ("SOC Penetration Testing & Analytics SIWES", "Threat Intelligence & Big Data Pipeline Lab"),
            ("Cloud Security Governance & Ethical Hacking", "Deep Learning, NLP & Responsible AI"),
        ]),
    ],
    "COLENG": [
        ("Agricultural and Bio-Resources Engineering", "ABE", "ABE", "Obasanjo Building ABE LR", "ENG-AUD", "Prof. B. Adewumi", "Dr. O. Sobukola", [
            ("Introduction to Agricultural Engineering", "Engineering Drawing & Workshop Practice"),
            ("Engineering Mechanics, Statics & Dynamics", "Thermodynamics for Bio-Resources Engineers"),
            ("Soil & Water Conservation Engineering", "Farm Power Machinery & Post-Harvest Systems"),
            ("Irrigation Hydraulics & Mechanization SWEP", "Agro-Processing Plant Design SIWES"),
            ("Precision Agricultural Robotics & Drones", "Renewable Bio-Energy & Storage Systems"),
        ]),
        ("Civil Engineering", "CVE", "CVE", "Civil Design Studio", "ENG-AUD", "Engr. Prof. O. Badejo", "Dr. K. Olufayo", [
            ("Introduction to Civil & Structural Engineering", "Engineering Graphics & CAD Foundations"),
            ("Fluid Mechanics & Surveying I", "Civil Engineering Materials & Concrete Lab"),
            ("Structural Mechanics & Strength of Materials", "Geotechnical Engineering & Surveying"),
            ("Highway, Bridge & Site Construction SIWES", "Reinforced Concrete Design Studio"),
            ("Foundation Engineering & Transportation Systems", "Water Supply & Environmental Hydraulics"),
        ]),
        ("Electrical and Electronics Engineering", "EEE", "EEE", "EEE Circuit Lab", "Obasanjo Building EEE LR", "Engr. T. Bakare", "Prof. I. Amusa", [
            ("Introduction to Electrical Engineering", "Applied Electricity & Magnetism Lab"),
            ("Circuit Theory & Network Analysis", "Analogue Electronics & Semiconductor Devices"),
            ("Signals, Systems & Power Electronics", "Digital Logic Design & Microprocessors"),
            ("Substation, Grid & Telecoms Industry SIWES", "Electrical Machine Winding & Control Lab"),
            ("High-Voltage Power Systems & Smart Grids", "Wireless Communications & VLSI Design"),
        ]),
        ("Mechanical Engineering", "MCE", "MCE", "Obasanjo Building MCE LR", "COLENG Thermofluids Lab", "Dr. A. Ismaila", "Engr. O. Lawal", [
            ("Introduction to Mechanical Engineering", "Workshop Technology & Metrology"),
            ("Engineering Materials & Manufacturing Processes", "Applied Mechanics & Dynamics"),
            ("Engineering Thermodynamics & Fluid Mechanics", "Kinematics of Machines & CAD Manufacturing"),
            ("Automotive, Foundry & Plant Maintenance SIWES", "Machine Elements Design Studio"),
            ("Heat Transfer, Refrigeration & HVAC Systems", "Vibration Analysis & Turbomachinery"),
        ]),
        ("Mechatronics Engineering", "MTE", "MTE", "ENG-AUD", "Obasanjo Building MCE LR", "Dr. O. Olowu", "Engr. S. Adesina", [
            ("Introduction to Mechatronics Systems", "Digital Electronics & C Programming Basics"),
            ("Sensors, Actuators & Instrumentation", "Linear Circuits & Mechanisms Lab"),
            ("Embedded Microcontrollers & Sensor Interfacing", "Control Systems & Industrial Robotics"),
            ("Industrial Automation & PLC Programming SIWES", "Autonomous Mobile Robot Build Practicum"),
            ("Intelligent Mechatronic Product Design", "Computer Vision & Real-Time Embedded RTOS"),
        ]),
    ],
    "COLENDS": [
        ("Accounting", "ACC", "ACC", "COLENDS Auditorium", "COLENDS LR 101", "Prof. F. Okpala", "Dr. O. Egbide", [
            ("Introduction to Financial Accounting", "Business Mathematics & Quantitative Methods"),
            ("Financial Accounting & IFRS Reporting", "Cost Accounting & Management Controls"),
            ("Auditing, Assurance & Nigerian Taxation", "Public Sector & Forensic Accounting"),
            ("Corporate Reporting & Accounting Practice", "Audit Engagement & Tax Filing Practicum"),
            ("Advanced Financial Theory & International Accounting", "Corporate Restructuring & Valuation"),
        ]),
        ("Banking and Finance", "BFN", "BFN", "COLENDS LR 202", "COLENDS Auditorium", "Dr. A. Olowofeso", "Prof. R. Adebayo", [
            ("Introduction to Banking & Finance", "Elements of Financial Institutions"),
            ("Money, Banking & Financial Markets", "Quantitative Finance & Financial Math"),
            ("Corporate Finance & Investment Portfolio Theory", "Bank Lending, Credit & Risk Management"),
            ("Commercial Banking & Capital Market Practice", "FinTech Payments & Treasury Operations"),
            ("International Finance & Derivatives Pricing", "Central Banking & Monetary Policy Seminar"),
        ]),
        ("Business Administration", "BAM", "BAM", "COLENDS LR 101", "JAO 2", "Dr. C. Agwu", "Dr. O. Akindipe", [
            ("Introduction to Business & Management", "Elements of Marketing & Consumer Insights"),
            ("Principles of Management & Organisational Behaviour", "Business Law & Commercial Ethics"),
            ("Operations Strategy & Supply Chain Logistics", "Human Resource Management & Industrial Relations"),
            ("Management Consulting & Retail Ops Practicum", "Corporate Strategy Case Analysis"),
            ("Strategic Management & Global Competitiveness", "Corporate Governance & Innovation Policy"),
        ]),
        ("Economics", "ECO", "ECO", "JAO 2", "COLENDS LR 202", "Prof. I. Akpan", "Dr. S. Oseni", [
            ("Principles of Microeconomics", "Principles of Macroeconomics"),
            ("Intermediate Microeconomic Theory", "Mathematics & Statistics for Economists"),
            ("Econometrics & Development Economics", "Monetary Economics & Public Finance"),
            ("Applied Economic Policy Research Practicum", "International Trade & Balance of Payments"),
            ("Advanced Econometric Modelling & Forecasting", "Nigerian Economic Policy & Growth Seminar"),
        ]),
        ("Entrepreneurial Studies", "ETS", "ETS", "Enterprise Studio", "MP 01", "Dr. A. Yusuf", "Dr. M. Adebisi", [
            ("Introduction to Entrepreneurship & Innovation", "Creativity & Opportunity Recognition"),
            ("Venture Creation, Ideation & Feasibility Studies", "Small Business Bookkeeping & Pricing"),
            ("Social Innovation & SME Financial Growth", "E-Commerce, Brand Positioning & Sales"),
            ("Campus Venture Incubation & Pitch Practicum", "Agri-Tech & SME Field Shadowing"),
            ("Venture Capital, Scaling & Exit Strategy", "Corporate Intrapreneurship & Capstone Demo"),
        ]),
        ("Library and Information Science", "LIS", "LIS", "Nimbe Adedipe Library Hall", "Enterprise Studio", "Dr. O. Salaam", "Dr. R. Onifade", [
            ("Introduction to Library & Information Science", "History of Books, Printing & Libraries"),
            ("Knowledge Organisation, Cataloguing & Classification", "Reference Services & Information Literacy"),
            ("Digital Repositories & Metadata Standards", "Collection Development & Serials Management"),
            ("Academic Library & Archives Field Practicum", "Library Automation & KOHA Systems Lab"),
            ("Knowledge Management & Scholarly Communication", "Information Policy, Copyright & Data Curation"),
        ]),
    ],
    "COLVET": [
        ("Veterinary Anatomy", "VAN", "VAN", "VET 200 LT", "COLVET Anatomy Lab", "Prof. O. Olopade", "Dr. A. Omirinde", [
            ("Introduction to Animal Cell & Tissue Biology", "Foundations of Comparative Zoology"),
            ("Gross Comparative Anatomy of Domestic Animals", "Veterinary Histology & Developmental Embryology"),
            ("Applied Neuroanatomy & Ruminant Topographic Anatomy", "Avian & Wildlife Comparative Anatomy"),
            ("Diagnostic Imaging & Radiographic Anatomy", "Surgical & Applied Regional Anatomy"),
            ("Advanced Morphometrics & Neuro-Anatomy Seminar", "Comparative Reproductive Histomorphology"),
        ]),
        ("Veterinary Medicine", "VTM", "VTM", "VET 400 Clinic", "VET-AUD", "Prof. M. Otesile", "Dr. A. Adebiyi", [
            ("Introduction to Veterinary Profession & Ethics", "Animal Restraint & Clinical Observation"),
            ("Clinical Propaedeutics & Physical Examination", "Principles of Herd Health Management"),
            ("Infectious Diseases of Food Animals", "Diagnostic Clinical Pathology Basics"),
            ("Large Animal Internal Medicine & Diagnostics", "Porcine, Equine & Avian Internal Medicine"),
            ("Small Animal Companion Medicine & Cardiology", "Veterinary Teaching Hospital Clinical Rotations"),
        ]),
        ("Veterinary Microbiology", "VMB", "VMB", "VET 300 LT", "COLVET Micro Lab", "Prof. B. Ojo", "Dr. O. Oluwayelu", [
            ("Introduction to Veterinary Microorganisms", "Biosafety & Sterilization Foundations"),
            ("General Veterinary Bacteriology Foundations", "Principles of Veterinary Immunology"),
            ("Veterinary Bacteriology & Mycology", "Veterinary Virology & Vaccine Principles"),
            ("Diagnostic Culture, Serology & PCR Practicum", "Transboundary Animal Disease Surveillance"),
            ("Emerging Zoonotic Viruses & Molecular Diagnostics", "Antimicrobial Stewardship in Veterinary Medicine"),
        ]),
        ("Veterinary Parasitology and Entomology", "VPE", "VPE", "VET 300 LT", "COLVET Parasitology Lab", "Prof. O. Takeet", "Dr. B. Adeyemi", [
            ("Introduction to Parasitism & Vector Biology", "Invertebrate Biology for Veterinary Students"),
            ("Introductory Helminth & Protozoan Morphology", "Livestock Ectoparasite Taxonomy"),
            ("Veterinary Helminthology & Protozoology", "Acarology, Veterinary Entomology & Vector Control"),
            ("Coprological & Blood Smear Diagnostics Lab", "Tick-Borne & Trypanosomiasis Control Fieldwork"),
            ("Molecular Parasitology & Anthelmintic Resistance", "Integrated Livestock Vector Management Seminar"),
        ]),
        ("Veterinary Pathology", "VPT", "VPT", "VET-AUD", "VET Necropsy Hall", "Prof. A. Oluwole", "Dr. T. Adebayo", [
            ("Introduction to Cellular Injury & Inflammation", "Principles of Animal Disease Mechanisms"),
            ("General Veterinary Pathology & Haemodynamics", "Veterinary Immunopathology Basics"),
            ("Systemic Organ Pathology of Domestic Animals", "Avian & Fish Diagnostic Pathology"),
            ("Clinical Pathology & Necropsy Diagnostics", "Histopathology Biopsy & Cytology Practicum"),
            ("Forensic Veterinary Pathology & Case Conferences", "Toxicologic Pathology & Oncology Seminar"),
        ]),
        ("Veterinary Pharmacology and Toxicology", "VPX", "VPX", "COLVET Pharma Theatre", "VET 300 LT", "Prof. S. Saba", "Dr. O. Oyagbemi", [
            ("Introduction to Pharmacognosy & Drug Sources", "Principles of Veterinary Posology & Calculations"),
            ("Pharmacokinetics & Receptor Dynamics", "Autonomic Nervous System Drug Actions"),
            ("Autonomic & Antimicrobial Veterinary Pharmacology", "Veterinary Toxicology & Drug Residue Safety"),
            ("Veterinary Pharmacy Dispensing & Assay Lab", "Poisonous Plants & Mycotoxicosis Diagnostics"),
            ("Clinical Chemotherapy & Anaesthetic Pharmacology", "Food-Animal Drug Withdrawal & MRL Regulation"),
        ]),
        ("Veterinary Physiology and Biochemistry", "VPB", "VPB", "VET 200 LT", "VET Physiology Lab", "Prof. T. Oyewopo", "Dr. A. Olatunji", [
            ("Foundations of Bio-Molecules & Cell Physiology", "General Acid-Base & Enzyme Kinetics"),
            ("Systemic Veterinary Physiology & Hematology", "Veterinary Clinical Biochemistry & Endocrinology"),
            ("Rumen Biochemistry, Digestion & Renal Function", "Cardiopulmonary & Exercise Physiology"),
            ("Haematological & Biochemical Diagnostics Lab", "Metabolic Profile Testing in Production Animals"),
            ("Reproductive Neuro-Endocrinology Seminar", "Comparative Environmental Stress Physiology"),
        ]),
        ("Veterinary Public Health and Preventive Medicine", "VPH", "VPH", "VET-AUD", "VET 400 Clinic", "Prof. O. Cadmus", "Dr. S. Awosanya", [
            ("Introduction to Public Health & One Health", "Sanitation & Rural Hygiene Fundamentals"),
            ("Biostatistics & Veterinary Preventive Principles", "Environmental Hazards in Livestock Production"),
            ("Milk, Dairy & Food Processing Hygiene", "Animal Welfare & Quarantine Regulations"),
            ("Zoonoses, Meat Hygiene & Food Safety Inspection", "Veterinary Epidemiology & One Health Surveillance"),
            ("Abattoir Inspection & Outbreak Investigation", "National Veterinary Public Health Policy"),
        ]),
        ("Veterinary Surgery and Theriogenology", "VST", "VST", "VET 500 Clinical Theatre", "COLVET Teaching Hospital", "Prof. A. Akinrinmade", "Dr. O. Leigh", [
            ("Introduction to Asepsis & Surgical Instruments", "Foundations of Animal Reproduction"),
            ("Suture Materials, Wound Healing & Bandaging", "Functional Male & Female Reproductive Anatomy"),
            ("Principles of Veterinary Anaesthesia & Radiology", "Reproductive Endocrinology & Pregnancy Diagnosis"),
            ("Orthopaedic Fixation & Operative Practice", "Breeding Soundness & Artificial Insemination"),
            ("Soft Tissue, Orthopaedic Surgery & Anaesthesia", "Theriogenology, Obstetrics & Assisted Reproduction"),
        ]),
    ],
}


def build_monday_schedules():
    schedules = {}
    for col_idx, (college_id, depts) in enumerate(MONDAY_DEPARTMENT_SPECS.items()):
        rows = []
        for dept_idx, (dept, p1, p2, hall_m, hall_a, lec1, lec2, level_pairs) in enumerate(depts):
            t_m, t_a = FUNAAB_TIME_PAIRS[(col_idx + dept_idx) % len(FUNAAB_TIME_PAIRS)]
            v100_m, v100_a = CENTRAL_100L_VENUES[(col_idx + dept_idx) % len(CENTRAL_100L_VENUES)]
            for lvl_idx, (title1, title2) in enumerate(level_pairs):
                level = MONDAY_LEVELS[lvl_idx]
                d = lvl_idx + 1
                code1 = f"{p1} {d}01"
                code2 = f"{p2} {d}{'02' if d == 1 else '05' if d == 3 else '04'}"
                v1 = v100_m if d == 1 else hall_m
                v2 = v100_a if d == 1 else hall_a
                rows.append((dept, level, code1, title1, 2 if d == 1 else 3, lec1, t_m, v1))
                rows.append((dept, level, code2, title2, 3 if d == 5 else 2, lec2, t_a, v2))
        schedules[college_id] = rows
    return schedules


MONDAY_SCHEDULES_BY_COLLEGE = build_monday_schedules()


class Command(BaseCommand):
    help = "Seeds FUNAAB colleges, departments, places, timetables, materials, vendors, listings, and events."

    def add_arguments(self, parser):
        parser.add_argument(
            "--marketplace-only",
            action="store_true",
            help="Seed only marketplace businesses, products, and student listings.",
        )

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

    @transaction.atomic
    def handle(self, *args, **options):
        if options.get("marketplace_only"):
            self._seed_marketplace()
            self.stdout.write(self.style.SUCCESS("Seeded Explore FUNAAB marketplace businesses and products successfully."))
            return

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

        for cid, rows in MONDAY_SCHEDULES_BY_COLLEGE.items():
            college = College.objects.get(id=cid)
            pkg = TimetablePackage.objects.filter(college=college, semester_label="2026/2027 First Semester").first()
            note = f"Monday level-aligned mock timetable (100L–500L) across all departments in {cid}."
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
            Course.objects.bulk_create([
                Course(
                    package=pkg,
                    code=code,
                    title=title,
                    units=units,
                    lecturer=lecturer,
                    department=dept,
                    level=level,
                )
                for dept, level, code, title, units, lecturer, _time, _venue in rows
            ])
            TimetableSlot.objects.bulk_create([
                TimetableSlot(
                    package=pkg,
                    day="Monday",
                    time=slot_time,
                    course=code,
                    venue=venue,
                    department=dept,
                    level=level,
                )
                for dept, level, code, _title, _units, _lecturer, slot_time, venue in rows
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

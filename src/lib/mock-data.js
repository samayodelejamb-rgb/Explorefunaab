// Mock data for the Student Platform home screen.
// Every shape here mirrors what Phase 2's real tables will return, so
// swapping this for a live Supabase query later should be a drop-in change
// per section, not a rewrite.

// Photo slots. Each item points at where its picture goes, without an
// extension: drop e.g. public/images/events/techfest-2026.jpg in and the app
// shows it; until then a designed fallback is drawn. See public/images/README.md
// for the full shot list.
const photo = (folder, name) =>
  `/images/${folder}/${name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;

export const currentStudent = {
  firstName: "Kehinde",
  fullName: "Kehinde Adewale",
  level: "300L",
  department: "Agricultural Economics and Farm Management",
  college: "COLAMRUD",
  email: "kehinde.adewale@funaab.edu.ng",
  bio: "Agric Economics student · FUNAAB Tech Community organizer · occasional suya reviewer.",
  verified: true,
  joinedAt: "September 2023",
};

export const levels = ["100L", "200L", "300L", "400L", "500L"];

export const colleges = [
  {
    id: "COLAMRUD",
    name: "College of Agricultural Management and Rural Development",
    departments: [
      "Agricultural Administration",
      "Agricultural Economics and Farm Management",
      "Agricultural Extension and Rural Development",
    ],
  },
  {
    id: "COLANIM",
    name: "College of Animal Science and Livestock Production",
    departments: [
      "Animal Breeding and Genetics",
      "Animal Nutrition",
      "Animal Physiology",
      "Animal Production and Health",
      "Pasture and Range Management",
    ],
  },
  {
    id: "COLPLANT",
    name: "College of Plant Science and Crop Production",
    departments: [
      "Crop Protection",
      "Horticulture",
      "Plant Breeding and Seed Technology",
      "Plant Physiology and Crop Production",
      "Soil Science and Land Management",
    ],
  },
  {
    id: "COLERM",
    name: "College of Environmental Resources Management",
    departments: [
      "Aquaculture and Fisheries Management",
      "Environmental Management and Toxicology",
      "Forestry and Wildlife Management",
      "Water Resources Management and Agrometeorology",
      "Geology",
    ],
  },
  {
    id: "COLFHEC",
    name: "College of Food Science and Human Ecology",
    departments: [
      "Food Science and Technology",
      "Home Science and Management (including Clothing and Textile)",
      "Hospitality and Tourism",
      "Nutrition and Dietetics",
    ],
  },
  {
    id: "COLBIOS",
    name: "College of Biosciences",
    departments: [
      "Biochemistry",
      "Microbiology",
      "Pure and Applied Botany",
      "Pure and Applied Zoology",
      "Biotechnology, Public Health, and Medical Laboratory Science Programmes",
    ],
  },
  {
    id: "COLPHYS",
    name: "College of Physical Sciences",
    departments: [
      "Chemistry (and Industrial Chemistry)",
      "Mathematics",
      "Physics (and Geophysics)",
      "Statistics",
    ],
  },
  {
    id: "COLCOMPS",
    name: "College of Computing Sciences",
    departments: [
      "Computer Science",
      "Information Technology and ICT",
      "Software Engineering and Information Systems",
      "Cyber Security and Data Science",
    ],
  },
  {
    id: "COLENG",
    name: "College of Engineering",
    departments: [
      "Agricultural and Bio-Resources Engineering",
      "Civil Engineering",
      "Electrical and Electronics Engineering",
      "Mechanical Engineering",
      "Mechatronics Engineering",
    ],
  },
  {
    id: "COLENDS",
    name: "College of Entrepreneurial and Development Studies",
    departments: [
      "Accounting",
      "Banking and Finance",
      "Business Administration",
      "Economics",
      "Entrepreneurial Studies",
      "Library and Information Science",
    ],
  },
  {
    id: "COLVET",
    name: "College of Veterinary Medicine",
    departments: [
      "Veterinary Anatomy",
      "Veterinary Medicine",
      "Veterinary Microbiology",
      "Veterinary Parasitology and Entomology",
      "Veterinary Pathology",
      "Veterinary Pharmacology and Toxicology",
      "Veterinary Physiology and Biochemistry",
      "Veterinary Public Health and Preventive Medicine",
      "Veterinary Surgery and Theriogenology",
    ],
  },
];

// Administrative timetable/course updates. Each college package holds distinct
// Monday mock courses and lecture slots for every department across all 11 colleges.
const MONDAY_SCHEDULES_BY_COLLEGE = {
  COLAMRUD: [
    ["Agricultural Administration", "AAD 201", "Principles of Agricultural Administration", 2, "Dr. A. Ogunleye", "8:00 – 10:00", "COLAMRUD RC 101"],
    ["Agricultural Administration", "AAD 305", "Agricultural Policy & Institutional Governance", 3, "Prof. K. Sowunmi", "12:00 – 2:00", "COLAMRUD RC 201"],
    ["Agricultural Economics and Farm Management", "AEC 301", "Farm Management & Production Economics", 3, "Prof. K. Sowunmi", "9:00 – 11:00", "COLAMRUD RC 102"],
    ["Agricultural Economics and Farm Management", "AEC 315", "Agribusiness & Value Chain Analysis", 3, "Dr. O. Fashina", "1:00 – 3:00", "JAO 1"],
    ["Agricultural Extension and Rural Development", "AEX 301", "Diffusion & Adoption of Agricultural Innovations", 2, "Dr. T. Balogun", "10:00 – 12:00", "COLAMRUD RC 202"],
    ["Agricultural Extension and Rural Development", "AEX 307", "Rural Community Development & Communication", 3, "Prof. B. Adeokun", "2:00 – 4:00", "COLAMRUD RC 203"],
  ],
  COLANIM: [
    ["Animal Breeding and Genetics", "ABG 301", "Principles of Quantitative & Molecular Genetics", 3, "Prof. M. Ozoje", "8:00 – 10:00", "CAD Auditorium"],
    ["Animal Breeding and Genetics", "ABG 311", "Livestock Breeding Plans & Selection Systems", 2, "Dr. S. Wheto", "12:00 – 2:00", "CAD LR 1"],
    ["Animal Nutrition", "ANN 202", "Nutritional Biochemistry & Feedstuff Analysis", 3, "Dr. F. Ogunwole", "9:00 – 11:00", "CAD LR 2"],
    ["Animal Nutrition", "ANN 305", "Ruminant & Monogastric Ration Formulation", 3, "Prof. A. Bamgbose", "1:00 – 3:00", "CAD Auditorium"],
    ["Animal Physiology", "ANP 201", "Comparative Anatomy & Neuro-Endocrine Physiology", 3, "Dr. T. Daramola", "8:00 – 10:00", "MP 01"],
    ["Animal Physiology", "ANP 304", "Environmental & Reproductive Physiology", 2, "Prof. O. Abioja", "11:00 – 1:00", "CAD LR 1"],
    ["Animal Production and Health", "APH 202", "Foundations of Sustainable Livestock Husbandry", 3, "Dr. I. Adeyinka", "10:00 – 12:00", "ANE 1"],
    ["Animal Production and Health", "APH 309", "Herd Biosecurity & Preventive Herd Health", 3, "Prof. M. Adekunle", "2:00 – 4:00", "CAD LR 2"],
    ["Pasture and Range Management", "PRM 301", "Forage Agronomy & Seed Production", 3, "Dr. O. Dele", "8:00 – 10:00", "CAD LR 2"],
    ["Pasture and Range Management", "PRM 306", "Rangeland Ecology & Grazing Systems", 2, "Dr. A. Jolaosho", "12:00 – 2:00", "COLANIM Pasture Plot Hall"],
  ],
  COLPLANT: [
    ["Crop Protection", "CPT 301", "Agricultural Entomology & Integrated Pest Management", 3, "Prof. S. Pitan", "8:00 – 10:00", "CPL Auditorium"],
    ["Crop Protection", "CPT 305", "Plant Pathology & Mycological Diagnostics", 3, "Dr. O. Enikuomehin", "12:00 – 2:00", "COLPLANT R 205"],
    ["Horticulture", "HRT 203", "Principles of Pomology & Olericulture", 3, "Dr. T. Bodunde", "9:00 – 11:00", "COLPLANT R 206"],
    ["Horticulture", "HRT 307", "Floriculture & Landscape Design Studio", 2, "Dr. A. Olubode", "1:00 – 3:00", "CPL Auditorium"],
    ["Plant Breeding and Seed Technology", "PBT 302", "Cytogenetics & Crop Improvement Methods", 3, "Prof. C. Ojo", "10:00 – 12:00", "COLPLANT R 205"],
    ["Plant Breeding and Seed Technology", "PBT 308", "Commercial Seed Certification & Storage Tech", 2, "Dr. R. Adebisi", "2:00 – 4:00", "COLPLANT R 206"],
    ["Plant Physiology and Crop Production", "PCP 201", "Principles of Crop Physiology & Agronomy", 3, "Prof. J. Adigbo", "8:00 – 10:00", "ANE 2"],
    ["Plant Physiology and Crop Production", "PCP 304", "Farming Systems & Arable Crop Ecology", 3, "Dr. O. Okeleye", "12:00 – 2:00", "CPL Auditorium"],
    ["Soil Science and Land Management", "SOS 211", "Pedology & Principles of Soil Chemistry", 3, "Dr. G. Adejuyigbe", "9:00 – 11:00", "JAO 2"],
    ["Soil Science and Land Management", "SOS 306", "Soil Fertility Management & Land Evaluation", 3, "Prof. M. Busari", "1:00 – 3:00", "COLPLANT R 205"],
  ],
  COLERM: [
    ["Aquaculture and Fisheries Management", "AQF 201", "Ichthyology & Freshwater Aquaculture Systems", 3, "Prof. W. Alegbeleye", "8:00 – 10:00", "COLERM LR 1"],
    ["Aquaculture and Fisheries Management", "AQF 305", "Fish Nutrition, Hatchery & Pond Engineering", 3, "Dr. O. Agbebi", "12:00 – 2:00", "COLERM Hatchery Hall"],
    ["Environmental Management and Toxicology", "EMT 301", "Environmental Impact Assessment & Auditing", 3, "Prof. O. Bada", "9:00 – 11:00", "COLERM Seminar Room"],
    ["Environmental Management and Toxicology", "EMT 307", "Ecotoxicology & Industrial Pollution Control", 3, "Dr. B. Ufoegbune", "1:00 – 3:00", "COLERM LR 2"],
    ["Forestry and Wildlife Management", "FWM 203", "Dendrology, Silviculture & Forest Mensuration", 3, "Dr. M. Onadeko", "10:00 – 12:00", "COLERM LR 1"],
    ["Forestry and Wildlife Management", "FWM 308", "Wildlife Ecology & Protected Area Conservation", 2, "Prof. O. Akinyemi", "2:00 – 4:00", "COLERM LR 2"],
    ["Water Resources Management and Agrometeorology", "WRM 301", "Surface Hydrology & Watershed Management", 3, "Prof. A. Martins", "8:00 – 10:00", "COLERM LR 2"],
    ["Water Resources Management and Agrometeorology", "WRM 304", "Applied Agrometeorology & Climate Modelling", 2, "Dr. S. Eruola", "11:00 – 1:00", "COLERM Seminar Room"],
    ["Geology", "GLY 201", "Mineralogy, Petrology & Structural Geology", 3, "Dr. T. Bayewu", "9:00 – 11:00", "MP 02"],
    ["Geology", "GLY 305", "Hydrogeology & Environmental Geophysics", 3, "Dr. O. Oloruntola", "1:00 – 3:00", "COLERM LR 1"],
  ],
  COLFHEC: [
    ["Food Science and Technology", "FST 201", "Introduction to Food Processing & Preservation", 3, "Prof. L. Sanni", "8:00 – 10:00", "JAO 3"],
    ["Food Science and Technology", "FST 305", "Food Chemistry, Enzymology & Quality Control", 3, "Dr. O. Adebowale", "12:00 – 2:00", "Food Processing Lab"],
    ["Home Science and Management (including Clothing and Textile)", "HSM 201", "Textile Science, Apparel Design & Fibre Testing", 3, "Dr. F. Oguntona", "9:00 – 11:00", "COLFHEC LR 1"],
    ["Home Science and Management (including Clothing and Textile)", "HSM 304", "Family Resource Management & Interior Ergonomics", 2, "Dr. C. Alaba", "1:00 – 3:00", "COLFHEC LR 2"],
    ["Hospitality and Tourism", "HTM 202", "Hotel Operations & Sustainable Ecotourism", 3, "Dr. E. Kukoyi", "10:00 – 12:00", "COLFHEC LR 2"],
    ["Hospitality and Tourism", "HTM 306", "Culinary Arts, Events & Resort Management", 3, "Dr. S. Banjo", "2:00 – 4:00", "COLFHEC Hospitality Studio"],
    ["Nutrition and Dietetics", "NTD 201", "Macronutrients, Metabolism & Human Nutrition", 3, "Prof. I. Olayiwola", "8:00 – 10:00", "COLFHEC LR 1"],
    ["Nutrition and Dietetics", "NTD 305", "Clinical Dietetics & Community Nutritional Assessment", 3, "Dr. O. Onabanjo", "11:00 – 1:00", "COLFHEC Nutrition Lab"],
  ],
  COLBIOS: [
    ["Biochemistry", "BCH 201", "Chemistry & Metabolism of Biomolecules", 3, "Prof. O. Adeosun", "8:00 – 10:00", "Prof. Olusola Oyewole LT"],
    ["Biochemistry", "BCH 303", "Enzymology, Bioenergetics & Molecular Biology", 3, "Dr. E. Somorin", "12:00 – 2:00", "COLBIOS Lab 1"],
    ["Microbiology", "MCB 201", "General Microbiology & Microbial Taxonomy", 3, "Prof. O. Ojo", "9:00 – 11:00", "JAO 1"],
    ["Microbiology", "MCB 304", "Industrial & Food Biotechnology Microbiology", 3, "Dr. A. Bankole", "1:00 – 3:00", "COLBIOS LR 2"],
    ["Pure and Applied Botany", "BOT 201", "Plant Anatomy, Lower Plants & Bryology", 3, "Dr. D. Kadiri", "10:00 – 12:00", "COLBIOS LR 2"],
    ["Pure and Applied Botany", "BOT 305", "Economic Botany & Phytomedicinal Taxonomy", 2, "Prof. O. Oyelakin", "2:00 – 4:00", "COLBIOS Herbarium Studio"],
    ["Pure and Applied Zoology", "ZOO 201", "Chordate Diversity & Comparative Anatomy", 3, "Prof. O. Idowu", "8:00 – 10:00", "ANE 1"],
    ["Pure and Applied Zoology", "ZOO 306", "Vector Biology & Applied Parasitology", 3, "Dr. H. Sam-Wobo", "12:00 – 2:00", "COLBIOS Zoology Lab"],
    ["Biotechnology, Public Health, and Medical Laboratory Science Programmes", "BTH 301", "Recombinant DNA Tech & Molecular Diagnostics", 3, "Dr. A. Popoola", "9:00 – 11:00", "Central Biotech Lab"],
    ["Biotechnology, Public Health, and Medical Laboratory Science Programmes", "MLS 304", "Clinical Haematology & Public Health Epidemiology", 3, "Dr. T. Akinsinde", "1:00 – 3:00", "MP 03"],
  ],
  COLPHYS: [
    ["Chemistry (and Industrial Chemistry)", "CHM 201", "Organic Stereochemistry & Reaction Mechanisms", 3, "Prof. O. Bamkole", "8:00 – 10:00", "COLPHYS LT 1"],
    ["Chemistry (and Industrial Chemistry)", "CHM 305", "Industrial Process Chemistry & Spectroscopy", 3, "Dr. F. Adekunle", "12:00 – 2:00", "COLPHYS Chemistry Lab"],
    ["Mathematics", "MTS 211", "Real Analysis & Multivariable Vector Calculus", 3, "Prof. J. Oyesanya", "9:00 – 11:00", "COLPHYS LT 2"],
    ["Mathematics", "MTS 303", "Differential Equations & Numerical Linear Algebra", 3, "Dr. A. Lozano", "1:00 – 3:00", "Science Complex Room 104"],
    ["Physics (and Geophysics)", "PHS 201", "Electromagnetism, Optics & Wave Mechanics", 3, "Dr. S. Bamidele", "10:00 – 12:00", "COLPHYS LT 1"],
    ["Physics (and Geophysics)", "PHS 306", "Exploration Geophysics & Quantum Physics", 3, "Prof. B. Alabi", "2:00 – 4:00", "COLPHYS Physics Lab"],
    ["Statistics", "STS 201", "Probability Distributions & Statistical Inference", 3, "Dr. F. Ogundele", "8:00 – 10:00", "MP 02"],
    ["Statistics", "STS 304", "Experimental Design & Stochastic Processes", 3, "Prof. G. Dawodu", "11:00 – 1:00", "COLPHYS LT 2"],
  ],
  COLCOMPS: [
    ["Computer Science", "CSC 301", "Data Structures & Algorithm Design", 3, "Dr. O. Fashina", "8:00 – 10:00", "COLCOMPS Lab A"],
    ["Computer Science", "CSC 305", "Operating Systems & Distributed Architecture", 3, "Prof. A. Sodiya", "12:00 – 2:00", "ICT Innovation Hub"],
    ["Information Technology and ICT", "IFT 201", "Enterprise Networking & Cloud Infrastructure", 3, "Dr. K. Aborisade", "9:00 – 11:00", "COLCOMPS Lab B"],
    ["Information Technology and ICT", "IFT 304", "Human-Computer Interaction & Web Systems", 3, "Dr. M. Arogundade", "1:00 – 3:00", "MPL"],
    ["Software Engineering and Information Systems", "SEN 301", "Software Architecture, UML & Agile Methods", 3, "Dr. O. Akinwale", "10:00 – 12:00", "ICT Innovation Hub"],
    ["Software Engineering and Information Systems", "SEN 308", "Database Systems & Software Quality Assurance", 3, "Dr. T. Folorunso", "2:00 – 4:00", "COLCOMPS Lab A"],
    ["Cyber Security and Data Science", "CYS 301", "Applied Cryptography & Network Defense", 3, "Prof. A. Sodiya", "8:00 – 10:00", "COLCOMPS Lab B"],
    ["Cyber Security and Data Science", "DSC 304", "Statistical Machine Learning & Data Mining", 3, "Dr. Y. Vincent", "11:00 – 1:00", "COLCOMPS Security Lab"],
  ],
  COLENG: [
    ["Agricultural and Bio-Resources Engineering", "ABE 301", "Soil & Water Conservation Engineering", 3, "Prof. B. Adewumi", "8:00 – 10:00", "Obasanjo Building ABE LR"],
    ["Agricultural and Bio-Resources Engineering", "ABE 307", "Farm Power Machinery & Post-Harvest Systems", 3, "Dr. O. Sobukola", "12:00 – 2:00", "ENG-AUD"],
    ["Civil Engineering", "CVE 301", "Structural Mechanics & Strength of Materials", 3, "Engr. Prof. O. Badejo", "9:00 – 11:00", "Civil Design Studio"],
    ["Civil Engineering", "CVE 305", "Geotechnical Engineering & Surveying", 3, "Dr. K. Olufayo", "1:00 – 3:00", "ENG-AUD"],
    ["Electrical and Electronics Engineering", "EEE 201", "Circuit Theory & Network Analysis", 3, "Engr. T. Bakare", "10:00 – 12:00", "EEE Circuit Lab"],
    ["Electrical and Electronics Engineering", "EEE 304", "Signals, Systems & Power Electronics", 3, "Prof. I. Amusa", "2:00 – 4:00", "Obasanjo Building EEE LR"],
    ["Mechanical Engineering", "MCE 301", "Engineering Thermodynamics & Fluid Mechanics", 3, "Dr. A. Ismaila", "8:00 – 10:00", "Obasanjo Building MCE LR"],
    ["Mechanical Engineering", "MCE 306", "Kinematics of Machines & CAD Manufacturing", 3, "Engr. O. Lawal", "12:00 – 2:00", "COLENG Thermofluids Lab"],
    ["Mechatronics Engineering", "MTE 301", "Embedded Microcontrollers & Sensor Interfacing", 3, "Dr. O. Olowu", "9:00 – 11:00", "ENG-AUD"],
    ["Mechatronics Engineering", "MTE 305", "Control Systems & Industrial Robotics", 3, "Engr. S. Adesina", "1:00 – 3:00", "Obasanjo Building MCE LR"],
  ],
  COLENDS: [
    ["Accounting", "ACC 201", "Financial Accounting & IFRS Reporting", 3, "Prof. F. Okpala", "8:00 – 10:00", "COLENDS Auditorium"],
    ["Accounting", "ACC 305", "Auditing, Assurance & Nigerian Taxation", 3, "Dr. O. Egbide", "12:00 – 2:00", "COLENDS LR 101"],
    ["Banking and Finance", "BFN 207", "Money, Banking & Financial Markets", 3, "Dr. A. Olowofeso", "9:00 – 11:00", "COLENDS LR 202"],
    ["Banking and Finance", "BFN 301", "Corporate Finance & Investment Portfolio Theory", 3, "Prof. R. Adebayo", "1:00 – 3:00", "COLENDS Auditorium"],
    ["Business Administration", "BAM 205", "Principles of Management & Organisational Behaviour", 3, "Dr. C. Agwu", "10:00 – 12:00", "COLENDS LR 101"],
    ["Business Administration", "BAM 304", "Operations Strategy & Supply Chain Logistics", 3, "Dr. O. Akindipe", "2:00 – 4:00", "JAO 2"],
    ["Economics", "ECO 201", "Intermediate Microeconomic Theory", 3, "Prof. I. Akpan", "8:00 – 10:00", "JAO 2"],
    ["Economics", "ECO 306", "Econometrics & Development Economics", 3, "Dr. S. Oseni", "12:00 – 2:00", "COLENDS LR 202"],
    ["Entrepreneurial Studies", "ETS 201", "Venture Creation, Ideation & Feasibility Studies", 2, "Dr. A. Yusuf", "9:00 – 11:00", "Enterprise Studio"],
    ["Entrepreneurial Studies", "ETS 305", "Social Innovation & SME Financial Growth", 3, "Dr. M. Adebisi", "1:00 – 3:00", "MP 01"],
    ["Library and Information Science", "LIS 201", "Knowledge Organisation, Cataloguing & Classification", 3, "Dr. O. Salaam", "10:00 – 12:00", "Nimbe Adedipe Library Hall"],
    ["Library and Information Science", "LIS 304", "Digital Repositories & Metadata Standards", 2, "Dr. R. Onifade", "2:00 – 4:00", "Enterprise Studio"],
  ],
  COLVET: [
    ["Veterinary Anatomy", "VAN 201", "Gross Comparative Anatomy of Domestic Animals", 3, "Prof. O. Olopade", "8:00 – 10:00", "VET 200 LT"],
    ["Veterinary Anatomy", "VAN 204", "Veterinary Histology & Developmental Embryology", 3, "Dr. A. Omirinde", "12:00 – 2:00", "COLVET Anatomy Lab"],
    ["Veterinary Medicine", "VTM 401", "Large Animal Internal Medicine & Diagnostics", 3, "Prof. M. Otesile", "9:00 – 11:00", "VET 400 Clinic"],
    ["Veterinary Medicine", "VTM 502", "Small Animal Companion Medicine & Cardiology", 3, "Dr. A. Adebiyi", "1:00 – 3:00", "VET-AUD"],
    ["Veterinary Microbiology", "VMB 301", "Veterinary Bacteriology & Mycology", 3, "Prof. B. Ojo", "10:00 – 12:00", "VET 300 LT"],
    ["Veterinary Microbiology", "VMB 305", "Veterinary Virology & Immunology", 3, "Dr. O. Oluwayelu", "2:00 – 4:00", "COLVET Micro Lab"],
    ["Veterinary Parasitology and Entomology", "VPE 301", "Veterinary Helminthology & Protozoology", 3, "Prof. O. Takeet", "8:00 – 10:00", "VET 300 LT"],
    ["Veterinary Parasitology and Entomology", "VPE 304", "Acarology, Veterinary Entomology & Vector Control", 2, "Dr. B. Adeyemi", "11:00 – 1:00", "COLVET Parasitology Lab"],
    ["Veterinary Pathology", "VPT 302", "General & Systemic Veterinary Pathology", 3, "Prof. A. Oluwole", "9:00 – 11:00", "VET-AUD"],
    ["Veterinary Pathology", "VPT 403", "Clinical Pathology & Necropsy Diagnostics", 3, "Dr. T. Adebayo", "1:00 – 3:00", "VET Necropsy Hall"],
    ["Veterinary Pharmacology and Toxicology", "VPX 301", "Autonomic & Antimicrobial Veterinary Pharmacology", 3, "Prof. S. Saba", "8:00 – 10:00", "COLVET Pharma Theatre"],
    ["Veterinary Pharmacology and Toxicology", "VPX 305", "Veterinary Toxicology & Drug Residue Safety", 2, "Dr. O. Oyagbemi", "12:00 – 2:00", "VET 300 LT"],
    ["Veterinary Physiology and Biochemistry", "VPB 201", "Systemic Veterinary Physiology & Hematology", 3, "Prof. T. Oyewopo", "10:00 – 12:00", "VET 200 LT"],
    ["Veterinary Physiology and Biochemistry", "VPB 205", "Veterinary Clinical Biochemistry & Endocrinology", 3, "Dr. A. Olatunji", "2:00 – 4:00", "VET Physiology Lab"],
    ["Veterinary Public Health and Preventive Medicine", "VPH 401", "Zoonoses, Meat Hygiene & Food Safety Inspection", 3, "Prof. O. Cadmus", "8:00 – 10:00", "VET-AUD"],
    ["Veterinary Public Health and Preventive Medicine", "VPH 406", "Veterinary Epidemiology & One Health Surveillance", 3, "Dr. S. Awosanya", "12:00 – 2:00", "VET 400 Clinic"],
    ["Veterinary Surgery and Theriogenology", "VST 501", "Soft Tissue, Orthopaedic Surgery & Anaesthesia", 3, "Prof. A. Akinrinmade", "9:00 – 11:00", "VET 500 Clinical Theatre"],
    ["Veterinary Surgery and Theriogenology", "VST 504", "Theriogenology, Obstetrics & Assisted Reproduction", 3, "Dr. O. Leigh", "1:00 – 3:00", "COLVET Teaching Hospital"],
  ],
};

export const timetableUpdates = Object.entries(MONDAY_SCHEDULES_BY_COLLEGE).map(
  ([collegeId, rows], idx) => ({
    id: `tu-mon-${collegeId.toLowerCase()}`,
    college: collegeId,
    semesterLabel: "2026/2027 First Semester",
    note: `Monday departmental mock timetable covering all departments in ${collegeId}.`,
    publishedAt: "Just now",
    courses: rows.map(([department, code, title, units, lecturer], rowIdx) => ({
      id: `tuc-${idx + 1}-${rowIdx + 1}`,
      code,
      title,
      units,
      lecturer,
      department,
      level: "",
    })),
    timetable: rows.map(([department, code, _title, _units, _lecturer, time, venue], rowIdx) => ({
      id: `tut-${idx + 1}-${rowIdx + 1}`,
      day: "Monday",
      time,
      course: code,
      venue,
      department,
      level: "",
    })),
  })
);

export const profileStats = [
  { label: "Communities", value: 2 },
  { label: "Listings", value: 1 },
  { label: "Events Attending", value: 3 },
];

export const notifications = [
  {
    id: "ntf1",
    title: "New announcement: School Resumption Date",
    body: "FUNAAB Management posted an update about next week's resumption.",
    time: "2h ago",
    read: false,
    tag: "Academic",
  },
  {
    id: "ntf2",
    title: "Course Registration Deadline is tomorrow",
    body: "Don't forget to complete registration before 11:59 PM.",
    time: "5h ago",
    read: false,
    tag: "Important",
  },
  {
    id: "ntf3",
    title: "Freshers Hangout starts at 6:00 PM",
    body: "Main Auditorium — see you there!",
    time: "1d ago",
    read: false,
    tag: "Event",
  },
  {
    id: "ntf4",
    title: "Library Extended Hours begin this week",
    body: "Open until midnight through exam week.",
    time: "1d ago",
    read: true,
    tag: "Notice",
  },
];

export const weather = {
  location: "Abeokuta, Ogun State",
  condition: "Partly Cloudy",
  tempC: 28,
  feelsLikeC: 31,
  highC: 32,
  lowC: 24,
};

export const quickActions = [
  { id: "qa1", href: "/academics", label: "Academics", blurb: "Courses, timetable, materials & more", tone: "amber" },
  { id: "qa2", href: "/events", label: "Events", blurb: "Happenings, parties, seminars & more", tone: "brand" },
  { id: "qa3", href: "/marketplace", label: "Marketplace", blurb: "Food, fashion, services & student listings", tone: "amber" },
  { id: "qa4", href: "/explore", label: "Explore", blurb: "Food, hangouts, date spots & more", tone: "brand" },
  { id: "qa5", href: "/communities", label: "Communities", blurb: "Join groups, start discussions", tone: "violet" },
];

export const todaysClasses = [
  { id: "c1", course: "CSC 301", venue: "Lecture Hall 2", time: "8:00 – 10:00" },
  { id: "c2", course: "MTH 221", venue: "Lecture Hall 4", time: "11:00 – 1:00" },
  { id: "c3", course: "EEE 201", venue: "Engineering Lecture Theatre", time: "3:00 – 5:00" },
];

export const registeredCourses = [
  { id: "co1", code: "CSC 301", title: "Data Structures & Algorithms", units: 3, lecturer: "Dr. O. Fashina" },
  { id: "co2", code: "MTH 221", title: "Linear Algebra II", units: 3, lecturer: "Dr. B. Adegoke" },
  { id: "co3", code: "EEE 201", title: "Circuit Theory", units: 2, lecturer: "Engr. T. Bakare" },
  { id: "co4", code: "AEC 301", title: "Farm Management", units: 3, lecturer: "Prof. K. Sowunmi" },
  { id: "co5", code: "STA 205", title: "Statistics for Agric", units: 2, lecturer: "Dr. F. Ogundele" },
  { id: "co6", code: "GNS 301", title: "Entrepreneurship Studies", units: 2, lecturer: "Dr. A. Yusuf" },
];

// One entry per class per day; timetable UI groups these by day.
export const weeklyTimetable = [
  { id: "tt1", day: "Monday", time: "8:00 – 10:00", course: "CSC 301", venue: "Lecture Hall 2" },
  { id: "tt2", day: "Monday", time: "11:00 – 1:00", course: "MTH 221", venue: "Lecture Hall 4" },
  { id: "tt3", day: "Tuesday", time: "8:00 – 10:00", course: "CSC 301", venue: "Lecture Hall 2" },
  { id: "tt4", day: "Tuesday", time: "11:00 – 1:00", course: "MTH 221", venue: "Lecture Hall 4" },
  { id: "tt5", day: "Tuesday", time: "3:00 – 5:00", course: "EEE 201", venue: "Engineering Lecture Theatre" },
  { id: "tt6", day: "Wednesday", time: "9:00 – 11:00", course: "AEC 301", venue: "COLAMRUD LT 2" },
  { id: "tt7", day: "Wednesday", time: "11:00 – 1:00", course: "STA 205", venue: "New Lecture Theatre" },
  { id: "tt8", day: "Thursday", time: "2:00 – 4:00", course: "AEC 301", venue: "COLAMRUD LT 1" },
  { id: "tt9", day: "Friday", time: "10:00 – 12:00", course: "GNS 301", venue: "Julius Okojie Auditorium" },
];

export const allDeadlines = [
  { id: "d4", title: "STA 205 CA test", course: "STA 205", due: "Mon, 2 Nov · 10:00 AM" },
  { id: "d1", title: "Course Registration Deadline", course: "General", due: "Fri, 6 Nov · 11:59 PM" },
  { id: "d5", title: "GNS 301 business plan draft", course: "GNS 301", due: "Wed, 11 Nov" },
  { id: "d2", title: "AEC 301 term paper submission", course: "AEC 301", due: "Fri, 13 Nov · 11:59 PM" },
  { id: "d3", title: "Hostel rent balance payment", course: "General", due: "Fri, 20 Nov" },
];

export const upcomingDeadlines = allDeadlines.slice(0, 1);

// Notices say WHO posted them and whether that source is verified. Students
// said they can't tell which information to trust (survey, Oct 2026), so the
// UI shows the source on every notice. `kind` flags class/venue changes.
export const NOTICE_KINDS = ["Class change", "Venue change", "General"];

export const allNotices = [
  {
    id: "n1",
    kind: "Class change",
    text: "The STA 205 CA test holds on Monday 2 Nov at 10:00 AM in the New Lecture Theatre. Bring your student ID.",
    source: "Dept. of Agricultural Economics",
    sourceRole: "Department",
    verified: true,
    postedAt: "Today",
  },
  {
    id: "n2",
    kind: "Venue change",
    text: "Wednesday's AEC 301 lecture has moved from COLAMRUD LT 2 to COLAMRUD LT 1.",
    source: "300L class rep",
    sourceRole: "Class rep",
    verified: false,
    postedAt: "Yesterday",
  },
  {
    id: "n3",
    kind: "General",
    text: "Library extended hours begin this week ahead of exams.",
    source: "University Library",
    sourceRole: "Admin",
    verified: true,
    postedAt: "3 days ago",
  },
  {
    id: "n4",
    kind: "General",
    text: "The shuttle route to Camp Gate is temporarily diverted for construction work.",
    source: "Explore FUNAAB admin",
    sourceRole: "Admin",
    verified: true,
    postedAt: "4 days ago",
  },
];

// ---------------------------------------------------------------------------
// Course materials. Stored PER COURSE (not per class set), so a course's notes
// and past questions stay available to every new set. `verified` means a
// lecturer, department or admin has confirmed the file; student uploads start
// unverified. SAMPLE DATA — real files arrive with the backend (file storage).
// ---------------------------------------------------------------------------
export const MATERIAL_KINDS = ["Lecture notes", "Slides", "Past questions", "Assignment", "Template"];

export const courseMaterials = [
  { id: "m1", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "AEC 301", courseTitle: "Farm Management", title: "Farm Management: lecture notes, weeks 1 to 6", kind: "Lecture notes", session: "2025/2026", uploadedBy: "Prof. K. Sowunmi", uploaderRole: "Lecturer", verified: true, format: "PDF", size: "2.4 MB", addedAt: "12 Oct 2026" },
  { id: "m2", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "AEC 301", courseTitle: "Farm Management", title: "Farm Management past questions", kind: "Past questions", session: "2023/2024", uploadedBy: "300L class rep", uploaderRole: "Class rep", verified: true, format: "PDF", size: "1.1 MB", addedAt: "3 Oct 2026" },
  { id: "m3", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "AEC 301", courseTitle: "Farm Management", title: "Term paper guidelines and marking scheme", kind: "Assignment", session: "2025/2026", uploadedBy: "Prof. K. Sowunmi", uploaderRole: "Lecturer", verified: true, format: "PDF", size: "340 KB", addedAt: "20 Oct 2026" },
  { id: "m4", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "AEC 301", courseTitle: "Farm Management", title: "Farm Management notes, 2024/2025 set", kind: "Lecture notes", session: "2024/2025", uploadedBy: "A. Bello", uploaderRole: "Student", verified: false, format: "PDF", size: "3.0 MB", addedAt: "28 Sep 2026" },
  { id: "m5", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "STA 205", courseTitle: "Statistics for Agric", title: "Probability basics: slides", kind: "Slides", session: "2025/2026", uploadedBy: "Dr. F. Ogundele", uploaderRole: "Lecturer", verified: true, format: "PPTX", size: "5.2 MB", addedAt: "14 Oct 2026" },
  { id: "m6", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "STA 205", courseTitle: "Statistics for Agric", title: "STA 205 CA past questions", kind: "Past questions", session: "2024/2025", uploadedBy: "300L class rep", uploaderRole: "Class rep", verified: true, format: "PDF", size: "780 KB", addedAt: "1 Oct 2026" },
  { id: "m7", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "GNS 301", courseTitle: "Entrepreneurship Studies", title: "Business plan template", kind: "Template", session: "2025/2026", uploadedBy: "Explore FUNAAB admin", uploaderRole: "Admin", verified: true, format: "DOCX", size: "120 KB", addedAt: "9 Oct 2026" },
  { id: "m8", college: "COLAMRUD", department: "Agricultural Economics", level: "300L", courseCode: "GNS 301", courseTitle: "Entrepreneurship Studies", title: "Entrepreneurship Studies past questions", kind: "Past questions", session: "2023/2024", uploadedBy: "T. Adeyemi", uploaderRole: "Student", verified: false, format: "PDF", size: "950 KB", addedAt: "30 Sep 2026" },
  { id: "m9", college: "COLPHYS", department: "Computer Science", level: "300L", courseCode: "CSC 301", courseTitle: "Data Structures & Algorithms", title: "Stacks and queues: lecture notes", kind: "Lecture notes", session: "2025/2026", uploadedBy: "Dr. O. Fashina", uploaderRole: "Lecturer", verified: true, format: "PDF", size: "1.8 MB", addedAt: "16 Oct 2026" },
  { id: "m10", college: "COLPHYS", department: "Computer Science", level: "300L", courseCode: "CSC 301", courseTitle: "Data Structures & Algorithms", title: "CSC 301 past questions", kind: "Past questions", session: "2023/2024", uploadedBy: "300L class rep", uploaderRole: "Class rep", verified: true, format: "PDF", size: "1.3 MB", addedAt: "2 Oct 2026" },
  { id: "m11", college: "COLPHYS", department: "Mathematics", level: "200L", courseCode: "MTH 221", courseTitle: "Linear Algebra II", title: "Tutorial sheet 3: eigenvalues", kind: "Assignment", session: "2025/2026", uploadedBy: "Dr. B. Adegoke", uploaderRole: "Lecturer", verified: true, format: "PDF", size: "410 KB", addedAt: "18 Oct 2026" },
  { id: "m12", college: "COLENG", department: "Electrical/Electronics Engineering", level: "200L", courseCode: "EEE 201", courseTitle: "Circuit Theory", title: "Circuit Theory slides: Thevenin and Norton", kind: "Slides", session: "2025/2026", uploadedBy: "Engr. T. Bakare", uploaderRole: "Lecturer", verified: true, format: "PPTX", size: "4.6 MB", addedAt: "15 Oct 2026" },
];

export const importantNotice = allNotices[0];

export const todaysEvents = [
  { id: "e1", title: "FUNAAB Tech Talk", venue: "ICT Centre", time: "10:00 AM" },
  { id: "e2", title: "Freshers Hangout", venue: "Main Auditorium", time: "6:00 PM" },
];

export const announcements = [
  {
    id: "a1",
    title: "School Resumption Date",
    source: "FUNAAB Management",
    postedAt: "2h ago",
    tag: "Academic",
  },
  {
    id: "a2",
    title: "2025/2026 School Fees Update",
    source: "Bursary Department",
    postedAt: "5h ago",
    tag: "Important",
  },
  {
    id: "a3",
    title: "Hackers Secret 4.0 Recap",
    source: "FUNAAB Tech Community",
    postedAt: "1d ago",
    tag: "Event",
  },
  {
    id: "a4",
    title: "Library Extended Hours",
    source: "Library Services",
    postedAt: "1d ago",
    tag: "Notice",
  },
];

export const eventCategories = ["All", "Entertainment", "Food Festival", "Sports", "Career", "Academic"];

export const popularEvents = [
  {
    id: "ev1",
    title: "TechFest 2026",
    category: "Entertainment",
    day: "06",
    month: "NOV",
    date: "Fri, 6 Nov",
    venue: "Main Auditorium",
    interested: "2.4k",
    price: "₦1,500",
    description:
      "A full day of tech talks, product demos, and live coding battles hosted by the FUNAAB Tech Community.",
  },
  {
    id: "ev2",
    title: "Food Festival",
    category: "Food Festival",
    day: "08",
    month: "NOV",
    date: "Sun, 8 Nov",
    venue: "Student Centre",
    interested: "1.8k",
    price: "₦500",
    description:
      "Campus vendors and local food businesses set up stalls across the Student Centre grounds.",
  },
  {
    id: "ev3",
    title: "Inter-College Football",
    category: "Sports",
    day: "10",
    month: "NOV",
    date: "Tue, 10 Nov",
    venue: "Sports Complex",
    interested: "1.2k",
    price: "Free",
    description: "Group-stage matches in this semester's Inter-College football tournament.",
  },
  {
    id: "ev4",
    title: "Career Fair 2026",
    category: "Career",
    day: "13",
    month: "NOV",
    date: "Fri, 13 Nov",
    venue: "ICT Centre",
    interested: "986",
    price: "Free",
    description:
      "Meet recruiters from agribusiness, tech, and finance employers hiring FUNAAB graduates and interns.",
  },
  {
    id: "ev5",
    title: "Hall Week: Amosun Hall",
    category: "Entertainment",
    day: "15",
    month: "NOV",
    date: "Sun, 15 Nov",
    venue: "Amosun Hall Grounds",
    interested: "631",
    price: "₦1,000",
    description: "A week of games, music, and inter-room competitions closing with a live concert.",
  },
  {
    id: "ev6",
    title: "Agric Economics Dept Dinner",
    category: "Academic",
    day: "16",
    month: "NOV",
    date: "Mon, 16 Nov",
    venue: "Conference Hotel, Abeokuta",
    interested: "158",
    price: "₦3,500",
    description: "End-of-session dinner and awards night for the Department of Agricultural Economics.",
  },
];
popularEvents.forEach((e) => { e.image = photo("events", e.title); });

export const marketplaceCategories = ["Food", "Fashion", "Electronics", "Services", "Student to Student"];

export const marketplaceItems = [
  {
    id: "m1",
    title: "Mama T's Kitchen",
    category: "Food",
    rating: 4.8,
    ratingCount: "1.2k",
    status: "Open",
    hours: "Closes 10:00 PM",
    cta: "View Menu",
    verified: true,
  },
  {
    id: "m2",
    title: "The Sneaker Plug",
    category: "Fashion",
    rating: 4.6,
    ratingCount: "856",
    status: "Open",
    hours: "Closes 9:00 PM",
    cta: "View Products",
    verified: true,
  },
  {
    id: "m3",
    title: "FUNAAB Tech Hub",
    category: "Electronics",
    rating: 4.7,
    ratingCount: "643",
    status: "Open",
    hours: "Closes 7:00 PM",
    cta: "View Products",
    verified: true,
  },
  {
    id: "m4",
    title: "Glow & Style",
    category: "Fashion",
    rating: 4.5,
    ratingCount: "492",
    status: "Open",
    hours: "Closes 8:00 PM",
    cta: "View Products",
    verified: true,
  },
  {
    id: "m5",
    title: "Iya Kudi Suya Spot",
    category: "Food",
    rating: 4.9,
    ratingCount: "2.1k",
    status: "Open",
    hours: "Closes 11:00 PM",
    cta: "View Menu",
    verified: true,
  },
  {
    id: "m6",
    title: "CampusPrint Hub",
    category: "Services",
    rating: 4.4,
    ratingCount: "312",
    status: "Open",
    hours: "Closes 6:00 PM",
    cta: "View Products",
    verified: true,
  },
  {
    id: "m7",
    title: "QuickFix Phone Repairs",
    category: "Services",
    rating: 4.3,
    ratingCount: "201",
    status: "Closed",
    hours: "Opens 9:00 AM",
    cta: "View Products",
    verified: false,
  },
  {
    id: "m8",
    title: "GadgetZone Abeokuta",
    category: "Electronics",
    rating: 4.5,
    ratingCount: "378",
    status: "Open",
    hours: "Closes 7:30 PM",
    cta: "View Products",
    verified: false,
  },
];
marketplaceItems.forEach((m) => { m.image = photo("vendors", m.title); });

export const studentListings = [
  {
    id: "sl1",
    title: "Reading table + chair, barely used",
    category: "Student to Student",
    price: "₦12,000",
    seller: "Femi O.",
    postedAgo: "5 hours ago",
  },
  {
    id: "sl2",
    title: "Used HP EliteBook, 8GB RAM",
    category: "Student to Student",
    price: "₦185,000",
    seller: "Chidera A.",
    postedAgo: "3 days ago",
  },
  {
    id: "sl3",
    title: "MTH 101–301 textbook bundle",
    category: "Student to Student",
    price: "₦8,500",
    seller: "Blessing N.",
    postedAgo: "1 day ago",
  },
  {
    id: "sl4",
    title: "Mini fridge, works perfectly",
    category: "Student to Student",
    price: "₦25,000",
    seller: "Emeka U.",
    postedAgo: "2 days ago",
  },
];
studentListings.forEach((l) => { l.image = photo("listings", l.title); });

export const trending = {
  Events: [
    { id: "t-ev1", title: "FUNAAB Tech Talk", meta: "ICT Centre · 10:00 AM", interested: "1.2k" },
    { id: "t-ev2", title: "Freshers Hangout", meta: "Main Auditorium · 6:00 PM", interested: "856" },
    { id: "t-ev3", title: "Comedy Night", meta: "Main Auditorium · 7:00 PM", interested: "642" },
    { id: "t-ev4", title: "Inter-Departmental Football Tournament", meta: "Sports Complex · 9:00 AM", interested: "523" },
  ],
  Vendors: [
    { id: "t-v1", title: "Mama T's Kitchen", meta: "Food · Verified", interested: "1.2k" },
    { id: "t-v2", title: "FUNAAB Tech Hub", meta: "Electronics · Verified", interested: "643" },
    { id: "t-v3", title: "The Sneaker Plug", meta: "Fashion · Verified", interested: "856" },
  ],
  Places: [
    { id: "t-p1", title: "Main Library", meta: "Extended hours this week", interested: "912" },
    { id: "t-p2", title: "Sports Complex", meta: "Hosting Inter-College Football", interested: "1.1k" },
    { id: "t-p3", title: "Student Centre", meta: "Hosting Food Festival", interested: "780" },
  ],
  Listings: [
    { id: "t-l1", title: "Reading table + chair", meta: "₦12,000", interested: "64" },
    { id: "t-l2", title: "Used HP EliteBook", meta: "₦185,000", interested: "121" },
    { id: "t-l3", title: "Ankara sew-on-request", meta: "From ₦6,000", interested: "48" },
  ],
};

// ---------------------------------------------------------------------------
// Campus places. SAMPLE DATA: names are the venues already used by the
// timetable and events. Coordinates are left null on purpose: until the team
// collects real ones, "Get directions" searches Google Maps by name. Once a
// place has lat/lng it opens an exact pin instead. Lecture halls and CBT
// centres are here because students asked for them in the survey.
// ---------------------------------------------------------------------------
export const PLACE_CATEGORIES = ["Lecture halls", "CBT centres", "Food", "Hangouts", "Sports", "Services"];

export const campusPlaces = [
  { id: "pl1", name: "COLAMRUD LT 1", category: "Lecture halls", note: "Used for AEC 301 on Thursdays", lat: null, lng: null },
  { id: "pl2", name: "COLAMRUD LT 2", category: "Lecture halls", note: "Used for AEC 301 on Wednesdays", lat: null, lng: null },
  { id: "pl3", name: "New Lecture Theatre", category: "Lecture halls", note: "Used for STA 205", lat: null, lng: null },
  { id: "pl4", name: "Engineering Lecture Theatre", category: "Lecture halls", note: "Used for EEE 201", lat: null, lng: null },
  { id: "pl5", name: "Julius Okojie Auditorium", category: "Lecture halls", note: "Used for GNS 301 on Fridays", lat: null, lng: null },
  { id: "pl6", name: "Main Auditorium", category: "Lecture halls", note: "Hosts big events such as TechFest", lat: null, lng: null },
  { id: "pl7", name: "ICT Centre", category: "CBT centres", note: "Hosts ICT events. Check your exam notice for your exact CBT venue.", lat: null, lng: null },
  { id: "pl8", name: "Iya Kudi Suya Spot", category: "Food", note: "Popular after dark", lat: null, lng: null },
  { id: "pl9", name: "Mama T's Kitchen", category: "Food", note: "Best jollof on campus", lat: null, lng: null },
  { id: "pl10", name: "Camp Gate Grill", category: "Food", note: "Quick bites", lat: null, lng: null },
  { id: "pl11", name: "Student Centre Lounge", category: "Hangouts", note: "Good wifi", lat: null, lng: null },
  { id: "pl12", name: "COLENG Courtyard", category: "Hangouts", note: "Quiet and shaded", lat: null, lng: null },
  { id: "pl13", name: "Sports Complex", category: "Sports", note: "Football, courts, gym", lat: null, lng: null },
  { id: "pl14", name: "University Library", category: "Services", note: "Extended hours ahead of exams", lat: null, lng: null },
  { id: "pl15", name: "Camp Gate", category: "Services", note: "Shuttle stop. The route is diverted for now, see notices.", lat: null, lng: null },
];
campusPlaces.forEach((p) => { p.image = photo("places", p.name); });

// Category tiles for the home screen, with real counts (no invented numbers).
export const explorePlaces = PLACE_CATEGORIES.map((label, i) => {
  const n = campusPlaces.filter((p) => p.category === label).length;
  return { id: `pc${i + 1}`, label, count: `${n} ${n === 1 ? "place" : "places"}` };
});
explorePlaces.forEach((c) => { c.image = photo("categories", c.label); });

export const communities = [
  {
    id: "cm1",
    name: "Agric Economics Class of 2027",
    category: "Department",
    members: 214,
    description: "Official group for 300L Agricultural Economics students — announcements and study groups.",
    joined: true,
  },
  {
    id: "cm2",
    name: "FUNAAB Tech Community",
    category: "Club",
    members: 1189,
    description: "Coding, hackathons, and tech talks for students across all departments.",
    joined: true,
  },
  {
    id: "cm3",
    name: "Amosun Hall Residents",
    category: "Hall",
    members: 842,
    description: "Hall announcements, maintenance requests, and Hall Week planning.",
    joined: false,
  },
  {
    id: "cm4",
    name: "FUNAAB Entrepreneurs Network",
    category: "Club",
    members: 356,
    description: "Student founders and side-hustlers sharing resources and finding co-founders.",
    joined: false,
  },
  {
    id: "cm5",
    name: "Debate & Public Speaking Society",
    category: "Club",
    members: 128,
    description: "Weekly debates, public speaking workshops, and inter-university competitions.",
    joined: false,
  },
  {
    id: "cm6",
    name: "Sports Science Class of 2026",
    category: "Department",
    members: 97,
    description: "Course updates, practicals scheduling, and past questions for Sports Science majors.",
    joined: false,
  },
];

// ---------------------------------------------------------------------
// Business Portal (vendor-facing) mock data
// ---------------------------------------------------------------------

export const businessProfile = {
  name: "Mama T's Kitchen",
  category: "Food",
  status: "approved", // "pending" | "approved" | "suspended" — per the brief's onboarding rules
  phone: "0803 555 0142",
  location: "Behind Student Centre, FUNAAB Camp",
  description: "Home-style Nigerian meals — jollof, swallow, and grilled sides — made fresh daily.",
  website: "mamatskitchen.ng",
  operatingHours: "8:00 AM – 10:00 PM, Mon–Sat",
  ownerName: "Titilayo Adeyemi",
  joinedAt: "March 2024",
  email: "titilayo@mamatskitchen.ng",
};

export const businessStats = [
  { label: "Orders this month", value: "312", change: "+18%" },
  { label: "Revenue this month", value: "₦486,000", change: "+9%" },
  { label: "Active Products", value: "14", change: null },
  { label: "Avg. Rating", value: "4.8", change: null },
];

export const businessProducts = [
  {
    id: "bp1",
    name: "Jollof Rice & Chicken Combo",
    category: "Meals",
    price: "₦1,500",
    stock: 24,
    available: true,
    variants: "Regular / Large",
    updatedAgo: "2 days ago",
  },
  {
    id: "bp2",
    name: "Pounded Yam & Egusi",
    category: "Meals",
    price: "₦1,800",
    stock: 12,
    available: true,
    variants: "—",
    updatedAgo: "1 day ago",
  },
  {
    id: "bp3",
    name: "Suya Platter (Large)",
    category: "Grills",
    price: "₦4,000",
    stock: 0,
    available: false,
    variants: "Beef / Chicken",
    updatedAgo: "6 hours ago",
  },
  {
    id: "bp4",
    name: "Chapman (1L)",
    category: "Drinks",
    price: "₦2,000",
    stock: 30,
    available: true,
    variants: "—",
    updatedAgo: "5 days ago",
  },
  {
    id: "bp5",
    name: "Fried Rice & Turkey",
    category: "Meals",
    price: "₦2,000",
    stock: 8,
    available: true,
    variants: "Regular / Large",
    updatedAgo: "3 days ago",
  },
];

export const businessOrders = [
  { id: "bo1", customer: "Kehinde A.", item: "Jollof Rice & Chicken Combo ×2", total: "₦3,000", status: "Pending", placedAt: "10 mins ago" },
  { id: "bo2", customer: "Ngozi E.", item: "Suya Platter (Large)", total: "₦4,000", status: "Confirmed", placedAt: "1 hour ago" },
  { id: "bo3", customer: "Femi O.", item: "Pounded Yam & Egusi ×1, Chapman ×1", total: "₦3,800", status: "Completed", placedAt: "Yesterday" },
  { id: "bo4", customer: "Blessing N.", item: "Fried Rice & Turkey", total: "₦2,000", status: "Completed", placedAt: "Yesterday" },
  { id: "bo5", customer: "Emeka U.", item: "Jollof Rice & Chicken Combo ×1", total: "₦1,500", status: "Cancelled", placedAt: "2 days ago" },
];

export const businessPromotions = [
  {
    id: "promo1",
    title: "Freshers Week Discount",
    description: "15% off all combo meals for new students",
    discount: "15%",
    active: true,
    expiresAt: "30 Sep, 2026",
  },
  {
    id: "promo2",
    title: "Buy 1 Get 1 — Chapman",
    description: "Applies to any meal order above ₦3,000",
    discount: "BOGO",
    active: true,
    expiresAt: "15 Oct, 2026",
  },
  {
    id: "promo3",
    title: "End of Semester Bundle",
    description: "20% off orders above ₦5,000",
    discount: "20%",
    active: false,
    expiresAt: "Ended",
  },
];

export const businessReviews = [
  {
    id: "rev1",
    reviewer: "Chidera A.",
    rating: 5,
    comment: "Best jollof on campus, hands down. Always fresh and hot.",
    date: "3 days ago",
    reply: null,
  },
  {
    id: "rev2",
    reviewer: "Tolu S.",
    rating: 4,
    comment: "Great food but the suya sold out before I could order.",
    date: "5 days ago",
    reply: "Thank you! We've increased our suya stock for the weekend 🙏",
  },
  {
    id: "rev3",
    reviewer: "Femi O.",
    rating: 5,
    comment: "Delivery was quick and the portion size is generous.",
    date: "1 week ago",
    reply: null,
  },
];

export const revenueByDay = [
  { day: "Mon", revenue: 52000 },
  { day: "Tue", revenue: 61000 },
  { day: "Wed", revenue: 48000 },
  { day: "Thu", revenue: 73000 },
  { day: "Fri", revenue: 95000 },
  { day: "Sat", revenue: 88000 },
  { day: "Sun", revenue: 69000 },
];

export const ordersByDay = [
  { day: "Mon", orders: 34 },
  { day: "Tue", orders: 41 },
  { day: "Wed", orders: 29 },
  { day: "Thu", orders: 47 },
  { day: "Fri", orders: 58 },
  { day: "Sat", orders: 55 },
  { day: "Sun", orders: 44 },
];

export const topProducts = [
  { id: "tp1", name: "Jollof Rice & Chicken Combo", orders: 128 },
  { id: "tp2", name: "Suya Platter (Large)", orders: 96 },
  { id: "tp3", name: "Pounded Yam & Egusi", orders: 74 },
  { id: "tp4", name: "Fried Rice & Turkey", orders: 51 },
];

// ---------------------------------------------------------------------
// Admin Platform mock data
// ---------------------------------------------------------------------

export const currentAdmin = {
  name: "Yusuf Abdullahi",
  email: "admin.yusuf@funaab.edu.ng",
  password: "demo1234",
  role: "Platform Admin",
};

export const adminStats = [
  { label: "Pending Approvals", value: "4" },
  { label: "Total Users", value: "6,842" },
  { label: "Total Businesses", value: "218" },
  { label: "Open Reports", value: "3" },
];

export const adminBusinesses = [
  {
    id: "ab1",
    name: "Mama T's Kitchen",
    category: "Food",
    phone: "0803 555 0142",
    location: "Behind Student Centre, FUNAAB Camp",
    submittedAt: "March 2024",
    status: "approved",
  },
  {
    id: "ab2",
    name: "The Sneaker Plug",
    category: "Fashion",
    phone: "0806 221 9034",
    location: "Shop 4, Camp Gate Complex",
    submittedAt: "January 2025",
    status: "approved",
  },
  {
    id: "ab3",
    name: "Naija Bites Express",
    category: "Food",
    phone: "0812 440 7761",
    location: "Amosun Hall Frontage",
    submittedAt: "2 days ago",
    status: "pending",
  },
  {
    id: "ab4",
    name: "PixelWorks Design Studio",
    category: "Services",
    phone: "0701 998 2213",
    location: "Off Idi-Aba Road",
    submittedAt: "5 hours ago",
    status: "pending",
  },
  {
    id: "ab5",
    name: "Fresh Cuts Barbing Salon",
    category: "Services",
    phone: "0909 112 6650",
    location: "Student Centre Annex",
    submittedAt: "1 day ago",
    status: "pending",
  },
  {
    id: "ab6",
    name: "QuickFix Phone Repairs",
    category: "Electronics",
    phone: "0815 330 9982",
    location: "Camp Gate Complex",
    submittedAt: "9 months ago",
    status: "suspended",
  },
];

export const adminUsers = [
  { id: "au1", name: "Kehinde Adewale", email: "kehinde.adewale@funaab.edu.ng", role: "student", status: "active", joinedAt: "Sep 2023" },
  { id: "au2", name: "Titilayo Adeyemi", email: "titilayo@mamatskitchen.ng", role: "business", status: "active", joinedAt: "Mar 2024" },
  { id: "au3", name: "Blessing Nwachukwu", email: "blessing.n@funaab.edu.ng", role: "student", status: "active", joinedAt: "Oct 2022" },
  { id: "au4", name: "Emeka Uzoma", email: "emeka.u@funaab.edu.ng", role: "student", status: "suspended", joinedAt: "Feb 2023" },
  { id: "au5", name: "Yusuf Abdullahi", email: "admin.yusuf@funaab.edu.ng", role: "admin", status: "active", joinedAt: "Jan 2022" },
  { id: "au6", name: "Chidera Anyanwu", email: "chidera.a@funaab.edu.ng", role: "student", status: "active", joinedAt: "Sep 2024" },
];

export const moderationQueue = [
  {
    id: "mq1",
    type: "Listing",
    title: "Used HP EliteBook, 8GB RAM",
    reason: "Suspected duplicate listing",
    reportedBy: "System",
    reportedAt: "3 hours ago",
  },
  {
    id: "mq2",
    type: "Event",
    title: "Off-Campus Party — Free Entry",
    reason: "Unverified organizer, no venue confirmation",
    reportedBy: "2 students",
    reportedAt: "1 day ago",
  },
  {
    id: "mq3",
    type: "Listing",
    title: "iPhone 14 Pro — Too Good Deal",
    reason: "Price flagged as potential scam",
    reportedBy: "1 student",
    reportedAt: "2 days ago",
  },
];

export const reports = [
  {
    id: "rp1",
    target: "Listing: iPhone 14 Pro — Too Good Deal",
    reason: "Seller asking for payment before meeting in person",
    reportedBy: "Anonymous",
    reportedAt: "2 days ago",
    status: "open",
  },
  {
    id: "rp2",
    target: "User: @quickcash_deals",
    reason: "Repeatedly messaging students off-platform",
    reportedBy: "Femi O.",
    reportedAt: "3 days ago",
    status: "open",
  },
  {
    id: "rp3",
    target: "Business: QuickFix Phone Repairs",
    reason: "Multiple complaints about undelivered repairs",
    reportedBy: "3 students",
    reportedAt: "1 week ago",
    status: "open",
  },
  {
    id: "rp4",
    target: "Event: Hall Week: Amosun Hall",
    reason: "Wrong venue listed",
    reportedBy: "Blessing N.",
    reportedAt: "2 weeks ago",
    status: "resolved",
  },
];

export const signupsByWeek = [
  { week: "W1", students: 82, businesses: 3 },
  { week: "W2", students: 104, businesses: 5 },
  { week: "W3", students: 96, businesses: 2 },
  { week: "W4", students: 128, businesses: 6 },
  { week: "W5", students: 141, businesses: 4 },
  { week: "W6", students: 119, businesses: 7 },
];

export const platformCategoryBreakdown = [
  { category: "Food", count: 86 },
  { category: "Fashion", count: 44 },
  { category: "Services", count: 51 },
  { category: "Electronics", count: 22 },
  { category: "Student to Student", count: 15 },
];

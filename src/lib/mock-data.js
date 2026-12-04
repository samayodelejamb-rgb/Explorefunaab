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

// Administrative timetable/course updates. Each college package holds distinct,
// level-aligned (100L–500L) Monday mock courses and FUNAAB lecture slots
// (9:00–11:00, 11:00–1:00, 2:00–4:00, 4:00–6:00) for every department.
const MONDAY_LEVELS = ["100L", "200L", "300L", "400L", "500L"];
const FUNAAB_TIME_PAIRS = [
  ["9:00 – 11:00", "2:00 – 4:00"],
  ["11:00 – 1:00", "4:00 – 6:00"],
  ["9:00 – 11:00", "4:00 – 6:00"],
  ["11:00 – 1:00", "2:00 – 4:00"],
];
const CENTRAL_100L_VENUES = [
  ["JAO 1", "MP 01"],
  ["JAO 2", "ANE 1"],
  ["JAO 3", "MP 02"],
  ["Prof. Olusola Oyewole LT", "ANE 2"],
  ["MPL", "MP 03"],
];

// [department, prefix1, prefix2, hallMorning, hallAfternoon, lecturer1, lecturer2, levelPairs]
// levelPairs: 5 entries (100L..500L), each [title1, title2]
const MONDAY_DEPARTMENT_SPECS = {
  COLAMRUD: [
    ["Agricultural Administration", "AAD", "AAD", "COLAMRUD RC 101", "COLAMRUD RC 201", "Dr. A. Ogunleye", "Prof. K. Sowunmi", [
      ["Introduction to Agricultural Administration", "Foundations of Public Sector Management"],
      ["Principles of Agricultural Administration", "Organisational Theory in Agribusiness"],
      ["Agricultural Policy & Institutional Governance", "Rural Development Planning & Leadership"],
      ["Agricultural Extension Administration Field Practicum", "Public Budgeting & Project Appraisal"],
      ["Strategic Governance in Agricultural Systems", "Capstone Seminar in Agricultural Policy"],
    ]],
    ["Agricultural Economics and Farm Management", "AEC", "AEC", "COLAMRUD RC 102", "JAO 1", "Prof. K. Sowunmi", "Dr. O. Fashina", [
      ["Introduction to Agricultural Economics", "Foundations of Microeconomics for Agriculture"],
      ["Quantitative Methods in Farm Economics", "Principles of Agricultural Marketing"],
      ["Farm Management & Production Economics", "Agribusiness & Value Chain Analysis"],
      ["Agricultural Cooperatives & Rural Credit Practicum", "Farm Financial Accounting & Record Analysis"],
      ["Agricultural Econometrics & Price Analysis", "Natural Resource & Climate Economics"],
    ]],
    ["Agricultural Extension and Rural Development", "AEX", "AEX", "COLAMRUD RC 202", "COLAMRUD RC 203", "Dr. T. Balogun", "Prof. B. Adeokun", [
      ["Introduction to Agricultural Extension", "Elements of Rural Sociology"],
      ["Extension Teaching & Audio-Visual Methods", "Rural Youth & Women in Agriculture"],
      ["Diffusion & Adoption of Agricultural Innovations", "Rural Community Development & Communication"],
      ["Supervised Village Extension Field Immersion", "Participatory Rural Appraisal Practicum"],
      ["Extension Programme Planning & Evaluation", "Digital Advisory & Innovation Systems"],
    ]],
  ],
  COLANIM: [
    ["Animal Breeding and Genetics", "ABG", "ABG", "CAD Auditorium", "CAD LR 1", "Prof. M. Ozoje", "Dr. S. Wheto", [
      ["Introduction to Animal Biology & Genetics", "Foundations of Mendelian Inheritance"],
      ["Cytogenetics & Introductory Biometry", "Population & Ecological Genetics"],
      ["Principles of Quantitative & Molecular Genetics", "Livestock Breeding Plans & Selection Systems"],
      ["Artificial Insemination & Farm Breeding Practicum", "Biotechnical Herd Recording Internship"],
      ["Genomic Selection & Animal Biotechnology", "Conserving Indigenous Livestock Genetic Resources"],
    ]],
    ["Animal Nutrition", "ANN", "ANN", "CAD LR 2", "CAD Auditorium", "Dr. F. Ogunwole", "Prof. A. Bamgbose", [
      ["Introduction to Animal Nutrition Science", "Basic Organic Feed Chemistry"],
      ["Nutritional Biochemistry & Feedstuff Analysis", "Forage & Concentrate Composition"],
      ["Ruminant & Monogastric Ration Formulation", "Digestive Physiology & Nutrient Metabolism"],
      ["Commercial Feed Mill & Ration Assay Practicum", "Non-Ruminant Nutrition Field Trials"],
      ["Clinical & Precision Livestock Nutrition", "Alternative Protein & Feed Additives Seminar"],
    ]],
    ["Animal Physiology", "ANP", "ANP", "MP 01", "CAD LR 1", "Dr. T. Daramola", "Prof. O. Abioja", [
      ["Introduction to Animal Anatomy & Physiology", "Cellular & Tissue Physiology Foundations"],
      ["Comparative Anatomy & Neuro-Endocrine Physiology", "Cardiovascular & Respiratory Animal Physiology"],
      ["Environmental & Reproductive Physiology", "Lactation & Growth Endocrinology"],
      ["Climate Stress & Physiological Field Monitoring", "Reproductive Hormone Assay Practicum"],
      ["Applied Molecular & Reproductive Biotechnology", "Thermoregulation & Stress Physiology Seminar"],
    ]],
    ["Animal Production and Health", "APH", "APH", "ANE 1", "CAD LR 2", "Dr. I. Adeyinka", "Prof. M. Adekunle", [
      ["Introduction to Livestock Production Systems", "Principles of Animal Husbandry & Welfare"],
      ["Foundations of Sustainable Livestock Husbandry", "Poultry & Swine Management Systems"],
      ["Herd Biosecurity & Preventive Herd Health", "Beef, Dairy & Small Ruminant Production"],
      ["Livestock Farm Management & Hatchery Practice", "Abattoir Hygiene & Herd Health Internship"],
      ["Commercial Agribusiness in Animal Production", "Precision Livestock Farming & Disease Control"],
    ]],
    ["Pasture and Range Management", "PRM", "PRM", "CAD LR 2", "COLANIM Pasture Plot Hall", "Dr. O. Dele", "Dr. A. Jolaosho", [
      ["Introduction to Forage Botany & Grasslands", "Soil-Plant-Animal Relationships"],
      ["Tropical Grass & Legume Taxonomy", "Pasture Establishment & Nursery Practice"],
      ["Forage Agronomy & Seed Production", "Rangeland Ecology & Grazing Systems"],
      ["Range Inventory & Silvopastoral Fieldwork", "Forage Conservation, Hay & Silage Practicum"],
      ["Integrated Crop-Livestock Grassland Systems", "Climate-Resilient Rangeland Restoration"],
    ]],
  ],
  COLPLANT: [
    ["Crop Protection", "CPT", "CPT", "CPL Auditorium", "COLPLANT R 205", "Prof. S. Pitan", "Dr. O. Enikuomehin", [
      ["Introduction to Crop Pests & Plant Health", "Biology of Agricultural Microorganisms"],
      ["Principles of Agricultural Entomology", "Introduction to Plant Pathology & Weeds"],
      ["Agricultural Entomology & Integrated Pest Management", "Plant Pathology & Mycological Diagnostics"],
      ["Crop Field Scouting & Pest Clinic Practicum", "Herbicide Application & Phytosanitary Trials"],
      ["Biological Control & Resistance Breeding", "Quarantine Regulations & Post-Harvest Protection"],
    ]],
    ["Horticulture", "HRT", "HRT", "COLPLANT R 206", "CPL Auditorium", "Dr. T. Bodunde", "Dr. A. Olubode", [
      ["Introduction to Horticultural Science", "Plant Propagation & Nursery Principles"],
      ["Principles of Pomology & Olericulture", "Ornamental Plants & Turfgrass Management"],
      ["Floriculture & Landscape Design Studio", "Protected Cultivation & Greenhouse Systems"],
      ["Orchard Management & Botanical Garden Practicum", "Post-Harvest Handling of Fruits & Vegetables"],
      ["Commercial Urban Horticulture & Floristry", "Landscape Architecture & Park Conservation"],
    ]],
    ["Plant Breeding and Seed Technology", "PBT", "PBT", "COLPLANT R 205", "COLPLANT R 206", "Prof. C. Ojo", "Dr. R. Adebisi", [
      ["Introduction to Plant Genetics", "Botanical Reproductive Biology"],
      ["Biometrical Methods in Plant Science", "Principles of Crop Breeding & Selection"],
      ["Cytogenetics & Crop Improvement Methods", "Commercial Seed Certification & Storage Tech"],
      ["Hybridization & Field Plot Trial Practicum", "Seed Viability Testing & Quarantine Lab"],
      ["Molecular Marker-Assisted Crop Breeding", "National Seed Enterprise & Variety Release"],
    ]],
    ["Plant Physiology and Crop Production", "PCP", "PCP", "ANE 2", "CPL Auditorium", "Prof. J. Adigbo", "Dr. O. Okeleye", [
      ["Introduction to Crop Botany & Agronomy", "Principles of Photosynthesis & Growth"],
      ["Principles of Crop Physiology & Agronomy", "Root & Tuber Crops Production"],
      ["Farming Systems & Arable Crop Ecology", "Cereal & Legume Physiology"],
      ["Field Agronomy & Experimental Plot Management", "Farm Practical Year: Arable Crop Operations"],
      ["Stress Crop Physiology & Climate Adaptation", "Sustainable Cropping Systems Seminar"],
    ]],
    ["Soil Science and Land Management", "SOS", "SOS", "JAO 2", "COLPLANT R 205", "Dr. G. Adejuyigbe", "Prof. M. Busari", [
      ["Introduction to Soil Science & Earth Materials", "Weathering & Soil Formation Principles"],
      ["Pedology & Principles of Soil Chemistry", "Soil Physics & Moisture Dynamics"],
      ["Soil Fertility Management & Land Evaluation", "Soil Microbiology & Nutrient Cycling"],
      ["Soil Survey, Mapping & GIS Field Practicum", "Soil & Plant Tissue Laboratory Analysis"],
      ["Soil Conservation & Watershed Remediation", "Precision Fertilizer & Land-Use Planning"],
    ]],
  ],
  COLERM: [
    ["Aquaculture and Fisheries Management", "AQF", "AQF", "COLERM LR 1", "COLERM Hatchery Hall", "Prof. W. Alegbeleye", "Dr. O. Agbebi", [
      ["Introduction to Fisheries & Aquatic Biology", "Freshwater Ecology & Limnology Basics"],
      ["Ichthyology & Freshwater Aquaculture Systems", "Fishery Biology & Population Assessment"],
      ["Fish Nutrition, Hatchery & Pond Engineering", "Fish Diseases & Water Quality Management"],
      ["Hatchery Spawning & Pond Farm Internship", "Artisanal Gear Technology & Stock Fieldwork"],
      ["Mariculture & Recirculating Aquaculture Tech", "Fisheries Economics & Seafood Value Chains"],
    ]],
    ["Environmental Management and Toxicology", "EMT", "EMT", "COLERM Seminar Room", "COLERM LR 2", "Prof. O. Bada", "Dr. B. Ufoegbune", [
      ["Introduction to Environmental Science", "Human Ecology & Natural Resource Ethics"],
      ["Environmental Chemistry & Pollution Sources", "Waste Management & Sanitation Principles"],
      ["Environmental Impact Assessment & Auditing", "Ecotoxicology & Industrial Pollution Control"],
      ["Environmental Sampling & Lab Monitoring SIWES", "EIA Baseline Field Survey Practicum"],
      ["Environmental Law, Treaties & Risk Assessment", "Remediation & Bioremediation Engineering"],
    ]],
    ["Forestry and Wildlife Management", "FWM", "FWM", "COLERM LR 1", "COLERM LR 2", "Dr. M. Onadeko", "Prof. O. Akinyemi", [
      ["Introduction to Forestry & Wildlife Conservation", "Botany of Nigerian Timber Trees"],
      ["Dendrology, Silviculture & Forest Mensuration", "Wood Anatomy & Forest Biometrics"],
      ["Wildlife Ecology & Protected Area Conservation", "Forest Policy, Law & Agroforestry"],
      ["Forest Inventory & Game Park Field Practicum", "Nursery Silviculture & Sawmilling Internship"],
      ["Remote Sensing for Forest & Carbon Monitoring", "Biodiversity Management & Ecotourism Policy"],
    ]],
    ["Water Resources Management and Agrometeorology", "WRM", "WRM", "COLERM LR 2", "COLERM Seminar Room", "Prof. A. Martins", "Dr. S. Eruola", [
      ["Introduction to Hydrology & Weather Observation", "Elements of Climatology & Atmospheric Physics"],
      ["Hydrological Cycle & Open-Channel Flow", "Meteorological Instrumentation & Synoptics"],
      ["Surface Hydrology & Watershed Management", "Applied Agrometeorology & Climate Modelling"],
      ["Stream Gauging & Weather Station Practicum", "Groundwater Recharge & Irrigation Fieldwork"],
      ["Flood Forecasting & Urban Drainage Systems", "Climate Risk & Integrated Water Governance"],
    ]],
    ["Geology", "GLY", "GLY", "MP 02", "COLERM LR 1", "Dr. T. Bayewu", "Dr. O. Oloruntola", [
      ["Introduction to Physical Geology & Earth History", "Crystallography & Optical Mineralogy Basics"],
      ["Mineralogy, Petrology & Structural Geology", "Stratigraphy & Invertebrate Palaeontology"],
      ["Hydrogeology & Environmental Geophysics", "Igneous & Metamorphic Petrogenesis"],
      ["Geological Field Mapping & Core Logging", "Borehole Geophysics & Exploration Practicum"],
      ["Petroleum, Mineral Exploration & Basin Analysis", "Engineering Geology & Geohazards Seminar"],
    ]],
  ],
  COLFHEC: [
    ["Food Science and Technology", "FST", "FST", "JAO 3", "Food Processing Lab", "Prof. L. Sanni", "Dr. O. Adebowale", [
      ["Introduction to Food Science & Agro-Processing", "General Food Microbiology Foundations"],
      ["Introduction to Food Processing & Preservation", "Unit Operations & Food Engineering I"],
      ["Food Chemistry, Enzymology & Quality Control", "Cereal, Root & Legume Processing Tech"],
      ["Pilot Plant & Food Industry SIWES Attachment", "Food Sensory & HACCP Inspection Practicum"],
      ["Food Product Development & Packaging Systems", "Advanced Food Biotechnology & Safety"],
    ]],
    ["Home Science and Management (including Clothing and Textile)", "HSM", "HSM", "COLFHEC LR 1", "COLFHEC LR 2", "Dr. F. Oguntona", "Dr. C. Alaba", [
      ["Introduction to Home Science & Human Ecology", "Fundamentals of Clothing & Textile Studies"],
      ["Textile Science, Apparel Design & Fibre Testing", "Child Development & Family Studies"],
      ["Family Resource Management & Interior Ergonomics", "Pattern Drafting & Garment Construction"],
      ["Fashion Merchandising & Studio Production", "Community Home Management Practicum"],
      ["Entrepreneurship in Apparel & Interior Design", "Consumer Economics & Housing Studies"],
    ]],
    ["Hospitality and Tourism", "HTM", "HTM", "COLFHEC LR 2", "COLFHEC Hospitality Studio", "Dr. E. Kukoyi", "Dr. S. Banjo", [
      ["Introduction to Hospitality & Tourism Industry", "Principles of Food & Beverage Service"],
      ["Hotel Operations & Sustainable Ecotourism", "Front Office & Housekeeping Management"],
      ["Culinary Arts, Events & Resort Management", "Tourism Geography & Heritage Conservation"],
      ["Hotel & Catering Industry SIWES Placement", "Event Production & Tour Packaging Practicum"],
      ["Strategic Hospitality Revenue Management", "Destination Marketing & Policy Seminar"],
    ]],
    ["Nutrition and Dietetics", "NTD", "NTD", "COLFHEC LR 1", "COLFHEC Nutrition Lab", "Prof. I. Olayiwola", "Dr. O. Onabanjo", [
      ["Introduction to Human Nutrition & Health", "Food Composition & Meal Planning Basics"],
      ["Macronutrients, Metabolism & Human Nutrition", "Micronutrients & Nutritional Biochemistry"],
      ["Clinical Dietetics & Community Nutritional Assessment", "Maternal & Child Nutrition Programmes"],
      ["Hospital Dietetic Ward Posting & Field Survey", "Therapeutic Meal Preparation Practicum"],
      ["Public Health Nutrition Policy & Planning", "Sports, Geriatric & Critical Care Dietetics"],
    ]],
  ],
  COLBIOS: [
    ["Biochemistry", "BCH", "BCH", "Prof. Olusola Oyewole LT", "COLBIOS Lab 1", "Prof. O. Adeosun", "Dr. E. Somorin", [
      ["Introduction to Biological Chemistry", "Cell Structure & Bio-Organic Molecules"],
      ["Chemistry & Metabolism of Biomolecules", "pH, Buffers & Bio-Analytical Techniques"],
      ["Enzymology, Bioenergetics & Molecular Biology", "Intermediary Carbohydrate & Lipid Metabolism"],
      ["Clinical & Biochemical Assay SIWES Practicum", "Protein Purification & Chromatography Lab"],
      ["Biochemical Toxicology & Neurochemistry", "Gene Expression & Proteomics Seminar"],
    ]],
    ["Microbiology", "MCB", "MCB", "JAO 1", "COLBIOS LR 2", "Prof. O. Ojo", "Dr. A. Bankole", [
      ["Introduction to Microbiology & Microscopy", "History & Diversity of Microbial Life"],
      ["General Microbiology & Microbial Taxonomy", "Sterilization, Culture & Staining Lab"],
      ["Industrial & Food Biotechnology Microbiology", "Pathogenic Bacteriology & Immunology"],
      ["Diagnostic Laboratory & Fermentation SIWES", "Water & Soil Microbial Quality Practicum"],
      ["Molecular Virology & Microbial Genetics", "Antimicrobial Resistance & Vaccine Seminar"],
    ]],
    ["Pure and Applied Botany", "BOT", "BOT", "COLBIOS LR 2", "COLBIOS Herbarium Studio", "Dr. D. Kadiri", "Prof. O. Oyelakin", [
      ["Introduction to Plant Kingdom & Cryptogams", "Basic Plant Cell & Tissue Biology"],
      ["Plant Anatomy, Lower Plants & Bryology", "Seedless & Vascular Plant Morphology"],
      ["Economic Botany & Phytomedicinal Taxonomy", "Plant Water Relations & Mineral Nutrition"],
      ["Herbarium Curation & Botanical Survey Practicum", "Plant Tissue Culture & Bioassay Training"],
      ["Ethnobotany & Phytochemical Drug Discovery", "Conservation Biology of Nigerian Flora"],
    ]],
    ["Pure and Applied Zoology", "ZOO", "ZOO", "ANE 1", "COLBIOS Zoology Lab", "Prof. O. Idowu", "Dr. H. Sam-Wobo", [
      ["Introduction to Animal Diversity & Invertebrates", "Principles of Evolutionary Biology"],
      ["Chordate Diversity & Comparative Anatomy", "Arthropod Biology & Functional Morphology"],
      ["Vector Biology & Applied Parasitology", "Animal Histology & Developmental Biology"],
      ["Field Wildlife & Museum Taxonomy Practicum", "Parasitological Diagnostics & SIWES"],
      ["Tropical Disease Ecology & Vector Control", "Vertebrate Ecophysiology & Conservation"],
    ]],
    ["Biotechnology, Public Health, and Medical Laboratory Science Programmes", "BTH", "MLS", "Central Biotech Lab", "MP 03", "Dr. A. Popoola", "Dr. T. Akinsinde", [
      ["Introduction to Biotechnology & Biosafety", "Foundations of Public Health & Lab Science"],
      ["Cell Culture & Biomolecular Lab Methods", "Anatomical & Clinical Pathology Foundations"],
      ["Recombinant DNA Tech & Molecular Diagnostics", "Clinical Haematology & Public Health Epidemiology"],
      ["Biotech Bioprocess & Hospital Lab Posting", "Genomic Sequencing & Disease Surveillance"],
      ["Biopharmaceuticals & CRISPR Gene Editing", "Health Systems Management & Bioethics"],
    ]],
  ],
  COLPHYS: [
    ["Chemistry (and Industrial Chemistry)", "CHM", "CHM", "COLPHYS LT 1", "COLPHYS Chemistry Lab", "Prof. O. Bamkole", "Dr. F. Adekunle", [
      ["General Physical & Inorganic Chemistry", "Foundations of Organic Chemistry & Bonding"],
      ["Organic Stereochemistry & Reaction Mechanisms", "Chemical Thermodynamics & Electrochemistry"],
      ["Industrial Process Chemistry & Spectroscopy", "Coordination & Transition Metal Chemistry"],
      ["Analytical Instrumentation & Chemical SIWES", "Polymer & Petrochemical Synthesis Lab"],
      ["Quantum Chemistry & Catalysis Design", "Medicinal & Green Industrial Chemistry"],
    ]],
    ["Mathematics", "MTS", "MTS", "COLPHYS LT 2", "Science Complex Room 104", "Prof. J. Oyesanya", "Dr. A. Lozano", [
      ["Algebra, Trigonometry & Elementary Calculus", "Vectors, Coordinate Geometry & Logic"],
      ["Real Analysis & Multivariable Vector Calculus", "Linear Algebra & Abstract Group Theory"],
      ["Differential Equations & Numerical Linear Algebra", "Complex Analysis & Metric Topology"],
      ["Mathematical Modelling & Computation Practicum", "Operations Research & Optimization SIWES"],
      ["Partial Differential Equations & Fluid Theory", "Functional Analysis & Stochastic Calculus"],
    ]],
    ["Physics (and Geophysics)", "PHS", "PHS", "COLPHYS LT 1", "COLPHYS Physics Lab", "Dr. S. Bamidele", "Prof. B. Alabi", [
      ["Mechanics, Properties of Matter & Heat", "Electricity, Magnetism & Geometrical Optics"],
      ["Electromagnetism, Optics & Wave Mechanics", "Modern Physics & Atomic Structure"],
      ["Exploration Geophysics & Quantum Physics", "Thermal Statistical Mechanics & Solid State"],
      ["Seismic, Gravity & Electronics Lab SIWES", "Instrumentation & Vacuum Physics Practicum"],
      ["Condensed Matter Physics & Solar Photonics", "Applied Well Logging & Seismology"],
    ]],
    ["Statistics", "STS", "STS", "MP 02", "COLPHYS LT 2", "Dr. F. Ogundele", "Prof. G. Dawodu", [
      ["Descriptive Statistics & Exploratory Data", "Elementary Probability & Combinatorics"],
      ["Probability Distributions & Statistical Inference", "Sampling Techniques & Demography"],
      ["Experimental Design & Stochastic Processes", "Regression Modelling & Time Series Analysis"],
      ["Biostatistics & Official Data Agency SIWES", "Statistical Computing with R & Python"],
      ["Multivariate Data Analysis & Econometrics", "Bayesian Decision Theory & Survival Models"],
    ]],
  ],
  COLCOMPS: [
    ["Computer Science", "CSC", "CSC", "COLCOMPS Lab A", "ICT Innovation Hub", "Dr. O. Fashina", "Prof. A. Sodiya", [
      ["Introduction to Computer Science", "Problem Solving & Structured Programming"],
      ["Object-Oriented Programming & Discrete Math", "Computer Organisation & Assembly Logic"],
      ["Data Structures & Algorithm Design", "Operating Systems & Distributed Architecture"],
      ["Industry Software Attachment (SIWES)", "Compiler Construction & Networks Lab"],
      ["Artificial Intelligence & Neural Systems", "Cloud Computing & High-Performance Systems"],
    ]],
    ["Information Technology and ICT", "IFT", "IFT", "COLCOMPS Lab B", "MPL", "Dr. K. Aborisade", "Dr. M. Arogundade", [
      ["Foundations of Information Technology", "Digital Productivity & Web Fundamentals"],
      ["Enterprise Networking & Cloud Infrastructure", "IT Systems Administration & Linux Basics"],
      ["Human-Computer Interaction & Web Systems", "Enterprise Database & IT Service Management"],
      ["Network Operations & Cloud Support SIWES", "DevOps Automation & Systems Integration"],
      ["IT Governance, Risk & Digital Transformation", "Mobile Computing & Ubiquitous IoT Systems"],
    ]],
    ["Software Engineering and Information Systems", "SEN", "SEN", "ICT Innovation Hub", "COLCOMPS Lab A", "Dr. O. Akinwale", "Dr. T. Folorunso", [
      ["Introduction to Software Engineering", "Foundations of Information Systems"],
      ["Software Requirements & Process Modelling", "Data Modelling & Full-Stack Web Basics"],
      ["Software Architecture, UML & Agile Methods", "Database Systems & Software Quality Assurance"],
      ["Enterprise Product Engineering SIWES", "Automated Testing & CI/CD Studio Practicum"],
      ["Software Reliability, Maintenance & Scale", "Enterprise Architecture & Capstone Project"],
    ]],
    ["Cyber Security and Data Science", "CYS", "DSC", "COLCOMPS Lab B", "COLCOMPS Security Lab", "Prof. A. Sodiya", "Dr. Y. Vincent", [
      ["Introduction to Cybersecurity & Privacy", "Foundations of Data Science & Python"],
      ["System Security, OS Hardening & Forensics", "Data Wrangling, Visualization & SQL Analytics"],
      ["Applied Cryptography & Network Defense", "Statistical Machine Learning & Data Mining"],
      ["SOC Penetration Testing & Analytics SIWES", "Threat Intelligence & Big Data Pipeline Lab"],
      ["Cloud Security Governance & Ethical Hacking", "Deep Learning, NLP & Responsible AI"],
    ]],
  ],
  COLENG: [
    ["Agricultural and Bio-Resources Engineering", "ABE", "ABE", "Obasanjo Building ABE LR", "ENG-AUD", "Prof. B. Adewumi", "Dr. O. Sobukola", [
      ["Introduction to Agricultural Engineering", "Engineering Drawing & Workshop Practice"],
      ["Engineering Mechanics, Statics & Dynamics", "Thermodynamics for Bio-Resources Engineers"],
      ["Soil & Water Conservation Engineering", "Farm Power Machinery & Post-Harvest Systems"],
      ["Irrigation Hydraulics & Mechanization SWEP", "Agro-Processing Plant Design SIWES"],
      ["Precision Agricultural Robotics & Drones", "Renewable Bio-Energy & Storage Systems"],
    ]],
    ["Civil Engineering", "CVE", "CVE", "Civil Design Studio", "ENG-AUD", "Engr. Prof. O. Badejo", "Dr. K. Olufayo", [
      ["Introduction to Civil & Structural Engineering", "Engineering Graphics & CAD Foundations"],
      ["Fluid Mechanics & Surveying I", "Civil Engineering Materials & Concrete Lab"],
      ["Structural Mechanics & Strength of Materials", "Geotechnical Engineering & Surveying"],
      ["Highway, Bridge & Site Construction SIWES", "Reinforced Concrete Design Studio"],
      ["Foundation Engineering & Transportation Systems", "Water Supply & Environmental Hydraulics"],
    ]],
    ["Electrical and Electronics Engineering", "EEE", "EEE", "EEE Circuit Lab", "Obasanjo Building EEE LR", "Engr. T. Bakare", "Prof. I. Amusa", [
      ["Introduction to Electrical Engineering", "Applied Electricity & Magnetism Lab"],
      ["Circuit Theory & Network Analysis", "Analogue Electronics & Semiconductor Devices"],
      ["Signals, Systems & Power Electronics", "Digital Logic Design & Microprocessors"],
      ["Substation, Grid & Telecoms Industry SIWES", "Electrical Machine Winding & Control Lab"],
      ["High-Voltage Power Systems & Smart Grids", "Wireless Communications & VLSI Design"],
    ]],
    ["Mechanical Engineering", "MCE", "MCE", "Obasanjo Building MCE LR", "COLENG Thermofluids Lab", "Dr. A. Ismaila", "Engr. O. Lawal", [
      ["Introduction to Mechanical Engineering", "Workshop Technology & Metrology"],
      ["Engineering Materials & Manufacturing Processes", "Applied Mechanics & Dynamics"],
      ["Engineering Thermodynamics & Fluid Mechanics", "Kinematics of Machines & CAD Manufacturing"],
      ["Automotive, Foundry & Plant Maintenance SIWES", "Machine Elements Design Studio"],
      ["Heat Transfer, Refrigeration & HVAC Systems", "Vibration Analysis & Turbomachinery"],
    ]],
    ["Mechatronics Engineering", "MTE", "MTE", "ENG-AUD", "Obasanjo Building MCE LR", "Dr. O. Olowu", "Engr. S. Adesina", [
      ["Introduction to Mechatronics Systems", "Digital Electronics & C Programming Basics"],
      ["Sensors, Actuators & Instrumentation", "Linear Circuits & Mechanisms Lab"],
      ["Embedded Microcontrollers & Sensor Interfacing", "Control Systems & Industrial Robotics"],
      ["Industrial Automation & PLC Programming SIWES", "Autonomous Mobile Robot Build Practicum"],
      ["Intelligent Mechatronic Product Design", "Computer Vision & Real-Time Embedded RTOS"],
    ]],
  ],
  COLENDS: [
    ["Accounting", "ACC", "ACC", "COLENDS Auditorium", "COLENDS LR 101", "Prof. F. Okpala", "Dr. O. Egbide", [
      ["Introduction to Financial Accounting", "Business Mathematics & Quantitative Methods"],
      ["Financial Accounting & IFRS Reporting", "Cost Accounting & Management Controls"],
      ["Auditing, Assurance & Nigerian Taxation", "Public Sector & Forensic Accounting"],
      ["Corporate Reporting & Accounting Practice", "Audit Engagement & Tax Filing Practicum"],
      ["Advanced Financial Theory & International Accounting", "Corporate Restructuring & Valuation"],
    ]],
    ["Banking and Finance", "BFN", "BFN", "COLENDS LR 202", "COLENDS Auditorium", "Dr. A. Olowofeso", "Prof. R. Adebayo", [
      ["Introduction to Banking & Finance", "Elements of Financial Institutions"],
      ["Money, Banking & Financial Markets", "Quantitative Finance & Financial Math"],
      ["Corporate Finance & Investment Portfolio Theory", "Bank Lending, Credit & Risk Management"],
      ["Commercial Banking & Capital Market Practice", "FinTech Payments & Treasury Operations"],
      ["International Finance & Derivatives Pricing", "Central Banking & Monetary Policy Seminar"],
    ]],
    ["Business Administration", "BAM", "BAM", "COLENDS LR 101", "JAO 2", "Dr. C. Agwu", "Dr. O. Akindipe", [
      ["Introduction to Business & Management", "Elements of Marketing & Consumer Insights"],
      ["Principles of Management & Organisational Behaviour", "Business Law & Commercial Ethics"],
      ["Operations Strategy & Supply Chain Logistics", "Human Resource Management & Industrial Relations"],
      ["Management Consulting & Retail Ops Practicum", "Corporate Strategy Case Analysis"],
      ["Strategic Management & Global Competitiveness", "Corporate Governance & Innovation Policy"],
    ]],
    ["Economics", "ECO", "ECO", "JAO 2", "COLENDS LR 202", "Prof. I. Akpan", "Dr. S. Oseni", [
      ["Principles of Microeconomics", "Principles of Macroeconomics"],
      ["Intermediate Microeconomic Theory", "Mathematics & Statistics for Economists"],
      ["Econometrics & Development Economics", "Monetary Economics & Public Finance"],
      ["Applied Economic Policy Research Practicum", "International Trade & Balance of Payments"],
      ["Advanced Econometric Modelling & Forecasting", "Nigerian Economic Policy & Growth Seminar"],
    ]],
    ["Entrepreneurial Studies", "ETS", "ETS", "Enterprise Studio", "MP 01", "Dr. A. Yusuf", "Dr. M. Adebisi", [
      ["Introduction to Entrepreneurship & Innovation", "Creativity & Opportunity Recognition"],
      ["Venture Creation, Ideation & Feasibility Studies", "Small Business Bookkeeping & Pricing"],
      ["Social Innovation & SME Financial Growth", "E-Commerce, Brand Positioning & Sales"],
      ["Campus Venture Incubation & Pitch Practicum", "Agri-Tech & SME Field Shadowing"],
      ["Venture Capital, Scaling & Exit Strategy", "Corporate Intrapreneurship & Capstone Demo"],
    ]],
    ["Library and Information Science", "LIS", "LIS", "Nimbe Adedipe Library Hall", "Enterprise Studio", "Dr. O. Salaam", "Dr. R. Onifade", [
      ["Introduction to Library & Information Science", "History of Books, Printing & Libraries"],
      ["Knowledge Organisation, Cataloguing & Classification", "Reference Services & Information Literacy"],
      ["Digital Repositories & Metadata Standards", "Collection Development & Serials Management"],
      ["Academic Library & Archives Field Practicum", "Library Automation & KOHA Systems Lab"],
      ["Knowledge Management & Scholarly Communication", "Information Policy, Copyright & Data Curation"],
    ]],
  ],
  COLVET: [
    ["Veterinary Anatomy", "VAN", "VAN", "VET 200 LT", "COLVET Anatomy Lab", "Prof. O. Olopade", "Dr. A. Omirinde", [
      ["Introduction to Animal Cell & Tissue Biology", "Foundations of Comparative Zoology"],
      ["Gross Comparative Anatomy of Domestic Animals", "Veterinary Histology & Developmental Embryology"],
      ["Applied Neuroanatomy & Ruminant Topographic Anatomy", "Avian & Wildlife Comparative Anatomy"],
      ["Diagnostic Imaging & Radiographic Anatomy", "Surgical & Applied Regional Anatomy"],
      ["Advanced Morphometrics & Neuro-Anatomy Seminar", "Comparative Reproductive Histomorphology"],
    ]],
    ["Veterinary Medicine", "VTM", "VTM", "VET 400 Clinic", "VET-AUD", "Prof. M. Otesile", "Dr. A. Adebiyi", [
      ["Introduction to Veterinary Profession & Ethics", "Animal Restraint & Clinical Observation"],
      ["Clinical Propaedeutics & Physical Examination", "Principles of Herd Health Management"],
      ["Infectious Diseases of Food Animals", "Diagnostic Clinical Pathology Basics"],
      ["Large Animal Internal Medicine & Diagnostics", "Porcine, Equine & Avian Internal Medicine"],
      ["Small Animal Companion Medicine & Cardiology", "Veterinary Teaching Hospital Clinical Rotations"],
    ]],
    ["Veterinary Microbiology", "VMB", "VMB", "VET 300 LT", "COLVET Micro Lab", "Prof. B. Ojo", "Dr. O. Oluwayelu", [
      ["Introduction to Veterinary Microorganisms", "Biosafety & Sterilization Foundations"],
      ["General Veterinary Bacteriology Foundations", "Principles of Veterinary Immunology"],
      ["Veterinary Bacteriology & Mycology", "Veterinary Virology & Vaccine Principles"],
      ["Diagnostic Culture, Serology & PCR Practicum", "Transboundary Animal Disease Surveillance"],
      ["Emerging Zoonotic Viruses & Molecular Diagnostics", "Antimicrobial Stewardship in Veterinary Medicine"],
    ]],
    ["Veterinary Parasitology and Entomology", "VPE", "VPE", "VET 300 LT", "COLVET Parasitology Lab", "Prof. O. Takeet", "Dr. B. Adeyemi", [
      ["Introduction to Parasitism & Vector Biology", "Invertebrate Biology for Veterinary Students"],
      ["Introductory Helminth & Protozoan Morphology", "Livestock Ectoparasite Taxonomy"],
      ["Veterinary Helminthology & Protozoology", "Acarology, Veterinary Entomology & Vector Control"],
      ["Coprological & Blood Smear Diagnostics Lab", "Tick-Borne & Trypanosomiasis Control Fieldwork"],
      ["Molecular Parasitology & Anthelmintic Resistance", "Integrated Livestock Vector Management Seminar"],
    ]],
    ["Veterinary Pathology", "VPT", "VPT", "VET-AUD", "VET Necropsy Hall", "Prof. A. Oluwole", "Dr. T. Adebayo", [
      ["Introduction to Cellular Injury & Inflammation", "Principles of Animal Disease Mechanisms"],
      ["General Veterinary Pathology & Haemodynamics", "Veterinary Immunopathology Basics"],
      ["Systemic Organ Pathology of Domestic Animals", "Avian & Fish Diagnostic Pathology"],
      ["Clinical Pathology & Necropsy Diagnostics", "Histopathology Biopsy & Cytology Practicum"],
      ["Forensic Veterinary Pathology & Case Conferences", "Toxicologic Pathology & Oncology Seminar"],
    ]],
    ["Veterinary Pharmacology and Toxicology", "VPX", "VPX", "COLVET Pharma Theatre", "VET 300 LT", "Prof. S. Saba", "Dr. O. Oyagbemi", [
      ["Introduction to Pharmacognosy & Drug Sources", "Principles of Veterinary Posology & Calculations"],
      ["Pharmacokinetics & Receptor Dynamics", "Autonomic Nervous System Drug Actions"],
      ["Autonomic & Antimicrobial Veterinary Pharmacology", "Veterinary Toxicology & Drug Residue Safety"],
      ["Veterinary Pharmacy Dispensing & Assay Lab", "Poisonous Plants & Mycotoxicosis Diagnostics"],
      ["Clinical Chemotherapy & Anaesthetic Pharmacology", "Food-Animal Drug Withdrawal & MRL Regulation"],
    ]],
    ["Veterinary Physiology and Biochemistry", "VPB", "VPB", "VET 200 LT", "VET Physiology Lab", "Prof. T. Oyewopo", "Dr. A. Olatunji", [
      ["Foundations of Bio-Molecules & Cell Physiology", "General Acid-Base & Enzyme Kinetics"],
      ["Systemic Veterinary Physiology & Hematology", "Veterinary Clinical Biochemistry & Endocrinology"],
      ["Rumen Biochemistry, Digestion & Renal Function", "Cardiopulmonary & Exercise Physiology"],
      ["Haematological & Biochemical Diagnostics Lab", "Metabolic Profile Testing in Production Animals"],
      ["Reproductive Neuro-Endocrinology Seminar", "Comparative Environmental Stress Physiology"],
    ]],
    ["Veterinary Public Health and Preventive Medicine", "VPH", "VPH", "VET-AUD", "VET 400 Clinic", "Prof. O. Cadmus", "Dr. S. Awosanya", [
      ["Introduction to Public Health & One Health", "Sanitation & Rural Hygiene Fundamentals"],
      ["Biostatistics & Veterinary Preventive Principles", "Environmental Hazards in Livestock Production"],
      ["Milk, Dairy & Food Processing Hygiene", "Animal Welfare & Quarantine Regulations"],
      ["Zoonoses, Meat Hygiene & Food Safety Inspection", "Veterinary Epidemiology & One Health Surveillance"],
      ["Abattoir Inspection & Outbreak Investigation", "National Veterinary Public Health Policy"],
    ]],
    ["Veterinary Surgery and Theriogenology", "VST", "VST", "VET 500 Clinical Theatre", "COLVET Teaching Hospital", "Prof. A. Akinrinmade", "Dr. O. Leigh", [
      ["Introduction to Asepsis & Surgical Instruments", "Foundations of Animal Reproduction"],
      ["Suture Materials, Wound Healing & Bandaging", "Functional Male & Female Reproductive Anatomy"],
      ["Principles of Veterinary Anaesthesia & Radiology", "Reproductive Endocrinology & Pregnancy Diagnosis"],
      ["Orthopaedic Fixation & Operative Practice", "Breeding Soundness & Artificial Insemination"],
      ["Soft Tissue, Orthopaedic Surgery & Anaesthesia", "Theriogenology, Obstetrics & Assisted Reproduction"],
    ]],
  ],
};

export const timetableUpdates = Object.entries(MONDAY_DEPARTMENT_SPECS).map(
  ([collegeId, depts], colIdx) => {
    const courses = [];
    const timetable = [];
    depts.forEach(([department, prefix1, prefix2, hallMorning, hallAfternoon, lec1, lec2, levelPairs], deptIdx) => {
      const [morningTime, afternoonTime] = FUNAAB_TIME_PAIRS[(colIdx + deptIdx) % FUNAAB_TIME_PAIRS.length];
      const [v100M, v100A] = CENTRAL_100L_VENUES[(colIdx + deptIdx) % CENTRAL_100L_VENUES.length];

      levelPairs.forEach(([title1, title2], lvlIdx) => {
        const level = MONDAY_LEVELS[lvlIdx];
        const lvlDigit = lvlIdx + 1;
        const code1 = `${prefix1} ${lvlDigit}01`;
        const code2 = `${prefix2} ${lvlDigit}${lvlDigit === 1 ? "02" : lvlDigit === 3 ? "05" : "04"}`;
        const venue1 = lvlDigit === 1 ? v100M : hallMorning;
        const venue2 = lvlDigit === 1 ? v100A : hallAfternoon;
        const idSuffix = `${colIdx + 1}-${deptIdx + 1}-${lvlDigit}`;

        courses.push(
          { id: `tuc-${idSuffix}-1`, code: code1, title: title1, units: lvlDigit === 1 ? 2 : 3, lecturer: lec1, department, level },
          { id: `tuc-${idSuffix}-2`, code: code2, title: title2, units: lvlDigit === 5 ? 3 : 2, lecturer: lec2, department, level }
        );
        timetable.push(
          { id: `tut-${idSuffix}-1`, day: "Monday", time: morningTime, course: code1, venue: venue1, department, level },
          { id: `tut-${idSuffix}-2`, day: "Monday", time: afternoonTime, course: code2, venue: venue2, department, level }
        );
      });
    });
    return {
      id: `tu-mon-${collegeId.toLowerCase()}`,
      college: collegeId,
      semesterLabel: "2026/2027 First Semester",
      note: `Monday level-aligned mock timetable (100L–500L) across all departments in ${collegeId}.`,
      publishedAt: "Just now",
      courses,
      timetable,
    };
  }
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
  { id: "c1", course: "CSC 301", venue: "COLCOMPS Lab A", time: "9:00 – 11:00" },
  { id: "c2", course: "MTH 221", venue: "COLPHYS LT 2", time: "11:00 – 1:00" },
  { id: "c3", course: "EEE 201", venue: "EEE Circuit Lab", time: "2:00 – 4:00" },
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
  { id: "tt1", day: "Monday", time: "9:00 – 11:00", course: "CSC 301", venue: "COLCOMPS Lab A" },
  { id: "tt2", day: "Monday", time: "11:00 – 1:00", course: "MTH 221", venue: "COLPHYS LT 2" },
  { id: "tt3", day: "Tuesday", time: "9:00 – 11:00", course: "CSC 301", venue: "COLCOMPS Lab A" },
  { id: "tt4", day: "Tuesday", time: "11:00 – 1:00", course: "MTH 221", venue: "COLPHYS LT 2" },
  { id: "tt5", day: "Tuesday", time: "4:00 – 6:00", course: "EEE 201", venue: "EEE Circuit Lab" },
  { id: "tt6", day: "Wednesday", time: "9:00 – 11:00", course: "AEC 301", venue: "COLAMRUD RC 102" },
  { id: "tt7", day: "Wednesday", time: "11:00 – 1:00", course: "STA 205", venue: "JAO 1" },
  { id: "tt8", day: "Thursday", time: "2:00 – 4:00", course: "AEC 301", venue: "COLAMRUD RC 101" },
  { id: "tt9", day: "Friday", time: "2:00 – 4:00", course: "GNS 301", venue: "Julius Okojie Auditorium" },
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

/**
 * Static reference catalogs and configuration constants shared across the app.
 *
 * Live operational data (timetables, course materials, marketplace businesses,
 * products, student listings, events, places, announcements, and admin moderation)
 * is fetched from the Django API. The small arrays at the bottom (`communities`,
 * `signupsByWeek`, `platformCategoryBreakdown`) remain behind feature flags in
 * `src/lib/features.js` until those surfaces launch.
 */

export const levels = ["100L", "200L", "300L", "400L", "500L", "600L"];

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

export const MATERIAL_KINDS = ["Lecture notes", "Slides", "Past questions", "Assignment", "Template"];

export const eventCategories = ["All", "Entertainment", "Food Festival", "Sports", "Career", "Academic"];

export const marketplaceCategories = ["Food", "Fashion", "Electronics", "Services", "Student to Student"];

export const PLACE_CATEGORIES = ["Lecture halls", "CBT centres", "Food", "Hangouts", "Sports", "Services"];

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

// Feature-flagged placeholders (FEATURES.communities / FEATURES.adminAnalytics)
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

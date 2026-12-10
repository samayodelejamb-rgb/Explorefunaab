/**
 * FUNAAB Alabata campus lecture hall directory, abbreviation resolver, room-code
 * decoder, and Google Maps link generator shared across AI tools and fallback mode.
 */

const CORE_STOP_WORDS = new Set([
  "how", "do", "does", "did", "can", "could", "would", "should", "will",
  "i", "me", "my", "we", "our", "you", "your", "they", "them",
  "please", "help", "get", "go", "going", "find", "show", "tell",
  "where", "what", "when", "which", "who", "is", "are", "am", "was", "were",
  "the", "a", "an", "to", "from", "at", "in", "on", "for", "of", "with", "about",
  "and", "or", "by", "around", "near", "right", "now", "today", "todays",
  "tomorrow", "next", "there", "that", "this", "it", "any", "some",
  "want", "need", "have", "has", "give", "funaab", "campus", "alabata",
]);

const NAV_STOP_WORDS = new Set([
  ...CORE_STOP_WORDS,
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "hold", "holds", "holding", "meet", "meets",
  "reach", "locate", "navigate", "navigation", "direct", "direction", "directions",
  "route", "routes", "way", "walk", "walking", "take", "class", "classes",
  "lecture", "lectures", "hall", "halls", "room", "rooms", "venue", "venues",
  "building", "map",
]);

/**
 * Split natural-language user queries into meaningful lowercase search terms.
 */
export function extractQueryTerms(text, extraStopWords = []) {
  const blocked = extraStopWords.length
    ? new Set([...CORE_STOP_WORDS, ...extraStopWords.map((w) => w.toLowerCase())])
    : CORE_STOP_WORDS;
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 2 && !blocked.has(tok));
}

export const FUNAAB_HALL_DIRECTORY = [
  {
    id: "acad-building",
    name: "ACAD (Prof. Kolawole Salako Academic Building)",
    category: "Lecture halls",
    zone: "Central Academic Corridor",
    shuttleStop: "Senate / ACAD Shuttle Stop (past Motion Ground)",
    aliases: ["acad", "acad a3", "acad a5", "acad b3", "acad b5", "acad c1", "acad c4", "salako", "academic building"],
    steps: [
      "Board a shuttle from Camp Gate past Motion Ground to the Senate / ACAD stop.",
      "ACAD Wings: A3, A5, B3, B5 hold 80 seats each; C1–C3 and C4–C6 hold 120 seats each.",
    ],
  },
  {
    id: "julius-okojie-auditorium",
    name: "Julius Okojie Auditorium (JAO 1, JAO 2 & JAO 3)",
    category: "Lecture halls",
    zone: "Central Academic Core",
    shuttleStop: "JAO / Library Axis (past Motion Ground)",
    aliases: ["jao", "jja", "jao 1", "jao 2", "jao 3", "julius", "okojie", "amioba"],
    steps: [
      "Take a campus shuttle from Camp Gate past Motion Ground, COLENG, and Nimbe Adedipe Library.",
      "Sub-halls inside the Julius Amioba Okojie complex: JAO 1 (500 cap), JAO 2 (500 cap), JAO 3 (1,140 cap).",
    ],
  },
  {
    id: "engineering-lecture-theatre",
    name: "COLENG & Obasanjo Engineering Complex (ENG-AUD / GLR)",
    category: "Lecture halls",
    zone: "COLENG / Obasanjo Building Axis",
    shuttleStop: "COLENG / Library Stop",
    latitude: 7.23004,
    longitude: 3.43472,
    aliases: [
      "elt",
      "eng-aud",
      "eng aud",
      "engr aud",
      "coleng",
      "engineering",
      "obasanjo",
      "glr",
      "glr i",
      "glr ii",
      "glr iii",
      "glr 1",
      "glr 2",
      "glr 3",
      "abe lr",
      "eee lr",
      "mce lr",
      "cve up",
      "cve down",
      "cve studio",
      "new engr lab",
    ],
    steps: [
      "Take a shuttle from Camp Gate toward Nimbe Adedipe Library / COLENG Junction (~2 mins SW of Library).",
      "ENG-AUD (480 cap) & CVE UP/DOWN (50 each) sit in COLENG; Obasanjo Building houses GLR I–III (100 each), ABE LR (80), and MCE LR (80).",
    ],
  },
  {
    id: "oba-lipede-multipurpose",
    name: "Oyebade Lipede Multipurpose Building (MP 01–04 / MPL)",
    category: "Lecture halls",
    zone: "SUB / Student Centre Axis",
    shuttleStop: "SUB / MPB Stop",
    aliases: ["mpb", "mpl", "mp 01", "mp 02", "mp 03", "mp03", "mp 04", "mp01", "mp02", "lipede", "oyebade", "multipurpose"],
    steps: [
      "Take a campus shuttle from Camp Gate and alight at the Student Union Building (SUB) / MPB stop.",
      "Sits directly beside SUB: MP 01 (800 cap), MP 02 (400 cap), MP 03/04 (250 cap), and MPL (200 cap).",
    ],
  },
  {
    id: "prof-olusola-oyewole-lt",
    name: "Prof. Olusola Oyewole 1000 Cap LT",
    category: "Lecture halls",
    zone: "Central Lecture Belt",
    shuttleStop: "1000 Cap / Central Academic Stop",
    aliases: ["1000 cap", "1000cap", "1000 capacity", "oyewole"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground into the central academic core.",
      "1,000-capacity lecture theatre used heavily for 100L/200L MTS, PHY, CHM, GNS, and AGR cohorts.",
    ],
  },
  {
    id: "mahmood-lecture-theatre",
    name: "Mahmood Lecture Theatre (1500 Cap)",
    category: "Lecture halls",
    zone: "ICT / Central Core",
    shuttleStop: "Mahmood / ICT Stop",
    aliases: ["mahmood", "mamhood", "mahmoud", "1500 cap"],
    steps: [
      "Board an inward shuttle from Camp Gate past Motion Ground and ask for Mahmood (ICT axis).",
      "FUNAAB's 1,500-capacity hall for large 100L general courses (MTS, PHY, CHM, GST).",
    ],
  },
  {
    id: "colbios-auditorium",
    name: "COLBIOS Auditorium (Hall A 101)",
    category: "Lecture halls",
    zone: "Biosciences Corridor",
    shuttleStop: "COLBIOS Stop",
    aliases: ["a 101", "a101", "ac 101", "colbios", "bch", "mcb", "pab lab", "paz lab"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground to the Biosciences (COLBIOS) wing.",
      "Hall A 101 (300 capacity) is the main COLBIOS Auditorium.",
    ],
  },
  {
    id: "colanim-auditorium",
    name: "COLANIM Auditorium (CAD)",
    category: "Lecture halls",
    zone: "Animal Science Corridor",
    shuttleStop: "COLANIM Stop",
    aliases: ["cad", "colanim", "ann lab", "anp lab", "aph lab", "prm lab"],
    steps: [
      "Take a shuttle from Camp Gate along the central agricultural colleges road to COLANIM.",
      "CAD (500 capacity) is the main College of Animal Science auditorium.",
    ],
  },
  {
    id: "colplant-block",
    name: "COLPLANT Complex (CPL, R 205/206 & LRs)",
    category: "Lecture halls",
    zone: "Plant Science Corridor",
    shuttleStop: "COLPLANT Stop",
    aliases: ["colplant", "cpl", "r 205", "r205", "r 206", "r206", "ppcp lr", "pbst lr", "hrt lr", "cpt lr", "sslm lr"],
    steps: [
      "Take a shuttle from Camp Gate inward along the main agricultural colleges loop to COLPLANT.",
      "CPL Auditorium (200 cap), R 205 & R 206 (1st Floor, 80 each), and PPCP/PBST/HRT/CPT/SSLM LRs (120 each).",
    ],
  },
  {
    id: "chief-tony-anenih-lt",
    name: "Chief Tony Anenih Multipurpose (ANE I & II)",
    category: "Lecture halls",
    zone: "Central Lecture Belt",
    shuttleStop: "ANE / Central Academic Stop",
    aliases: ["ane", "ane i", "ane ii", "ane 1", "ane 2", "anenih", "tony anenih"],
    steps: [
      "Board a shuttle from Camp Gate past Motion Ground along the central lecture belt.",
      "ANE I and ANE II are twin 300-capacity lecture theatres side-by-side.",
    ],
  },
  {
    id: "colamrud-lt-1",
    name: "COLAMRUD Wing (RC 102, RC 202 & RC 203)",
    category: "Lecture halls",
    zone: "COLAMRUD Building",
    shuttleStop: "COLAMRUD Stop",
    aliases: ["colamrud", "rc 101", "rc 102", "rc 201", "rc 202", "rc 203", "lt 1", "lt 2"],
    steps: [
      "Take a shuttle from Camp Gate inward along the main campus road and alight at COLAMRUD.",
      "RC 102 (117 cap) sits on the Ground Floor; RC 202 (117 cap) and RC 203 (200 cap) are on the 1st Floor.",
    ],
  },
  {
    id: "colerm-block",
    name: "COLERM Building (A 105, A110, A201, A203, A215 & GLY LR 1–3)",
    category: "Lecture halls",
    zone: "Environmental Resources Wing",
    shuttleStop: "COLERM Stop",
    aliases: ["colerm", "a 105", "a105", "a 110", "a110", "a 201", "a201", "a 203", "a203", "a 215", "a215", "gly lr", "gly lr 1", "gly lr 2", "gly lr 3"],
    steps: [
      "Take a shuttle from Camp Gate along the college loop past Motion Ground and alight at COLERM.",
      "Ground Floor: A 105 (100) & A110 (110); 1st Floor: A201 & A215 (50 each); Phase 2: GLY LR 1–3 (50 each).",
    ],
  },
  {
    id: "pisad-auditorium",
    name: "Prof. Israel Adu Building (PISAD AUD)",
    category: "Lecture halls",
    zone: "Central Academic Corridor",
    shuttleStop: "PISAD / Central College Stop",
    aliases: ["pisad", "pisad aud", "israel adu"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground into the central academic corridor.",
      "PISAD AUD is the 260-capacity auditorium inside the Prof. Israel Adu Building.",
    ],
  },
  {
    id: "elias-bogoro-hall",
    name: "Elias Bogoro Lecture Hall (ELBOG I & II)",
    category: "Lecture halls",
    zone: "Central Lecture Belt",
    shuttleStop: "ELBOG / Central Academic Stop",
    aliases: ["elbog", "elbog i", "elbog ii", "bogoro", "elias bogoro"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground toward the central lecture corridor.",
      "ELBOG I & II provide 260-capacity seating for 100L/200L computing, sciences, and economics lectures.",
    ],
  },
  {
    id: "auditorium-i",
    name: "Auditorium I (AUD I)",
    category: "Lecture halls",
    zone: "COLENG Opposite Wing",
    shuttleStop: "COLENG / AUD I Stop",
    aliases: ["aud i", "aud 1", "auditorium i", "auditorium 1"],
    steps: [
      "Take a shuttle from Camp Gate toward COLENG / Nimbe Adedipe Library Junction.",
      "Auditorium I (260 cap) sits directly opposite the Civil Engineering Building.",
    ],
  },
  {
    id: "auditorium-ii",
    name: "Auditorium II (AUD II)",
    category: "Lecture halls",
    zone: "COLVET Opposite Wing",
    shuttleStop: "COLVET / AUD II Stop",
    aliases: ["aud ii", "aud 2", "auditorium ii", "auditorium 2"],
    steps: [
      "Board an inward shuttle from Camp Gate heading past Motion Ground toward COLVET.",
      "Auditorium II (260 cap) sits directly opposite the COLVET Building.",
    ],
  },
  {
    id: "auditorium-iii",
    name: "Auditorium III (AUD III)",
    category: "Lecture halls",
    zone: "SUB / CENTS Area",
    shuttleStop: "SUB / CENTS / AUD III Stop",
    aliases: ["aud iii", "aud 3", "auditorium iii", "auditorium 3"],
    steps: [
      "Take a shuttle from Camp Gate and alight at the SUB / CENTS shuttle stop.",
      "Auditorium III (260 cap) sits in the SUB area directly behind CENTS AUD.",
    ],
  },
  {
    id: "colcomps-ict-hub",
    name: "500 Computer Lab & COLCOMPS Hub",
    category: "Lecture halls",
    zone: "Computing & ICT Corridor",
    shuttleStop: "ICT / COLCOMPS Stop",
    aliases: ["colcomps", "500 comp lab", "500 seater", "500 computer lab", "csc lab", "ict", "csc"],
    steps: [
      "Board a shuttle from Camp Gate past Motion Ground toward the ICT / Senate axis.",
      "Home to the 500-seater Computer Lab (500 COMP LAB) and COLCOMPS programming labs.",
    ],
  },
  {
    id: "colphys-lecture-complex",
    name: "Central Lab & Agric Labs (PHS / CHM / BIO / AGRIC LAB 1–2)",
    category: "Lecture halls",
    zone: "Central Laboratory Complex",
    shuttleStop: "Central Lab Stop",
    aliases: ["colphys", "central lab", "phs lab", "chm lab", "bio lab", "new chm lab", "old chm lab", "tetfund", "agric lab", "agric labs"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground and drop at the Central Laboratory axis.",
      "Central Lab houses PHS LAB, CHM LAB, & BIO LAB (300 each); nearby AGRIC LABS 1 & 2 hold 200 each (used for 100L practicals 11 AM–2 PM).",
    ],
  },
  {
    id: "colfhec-block",
    name: "COLFHEC Complex (COLFHEC 1, 2 & 3)",
    category: "Lecture halls",
    zone: "Food Science & Human Ecology Wing",
    shuttleStop: "COLFHEC Stop",
    aliases: ["colfhec", "colfhec 1", "colfhec 2", "colfhec 3", "fst lab", "hsm lab", "htm lab", "ntd lab", "textile lab", "clothing lab"],
    steps: [
      "Board a shuttle from Camp Gate along the college loop road and alight at COLFHEC.",
      "COLFHEC 1, 2, and 3 hold 120 students each alongside the Food, Nutrition, & Clothing Labs.",
    ],
  },
  {
    id: "colends-auditorium",
    name: "COLENDS Block (LR 1–2 & 400L Rooms)",
    category: "Lecture halls",
    zone: "Entrepreneurial Studies Wing",
    shuttleStop: "COLENDS / Enterprise Stop",
    aliases: ["colends", "colends lr 1", "colends lr 2", "bam 400", "ets 400", "bfn 400", "eco 400", "acc 400", "acct 400", "lis lr", "colmas", "colmas rm 2"],
    steps: [
      "Board a shuttle from Camp Gate inward along the campus avenue to COLENDS.",
      "Houses COLENDS LR 1 & 2 plus BAM/ETS/BFN/ECO/ACCT 400 Lecture Rooms (100 capacity each).",
    ],
  },
  {
    id: "colvet-complex",
    name: "COLVET (VET 200–600, VET LAB & VET-AUD)",
    category: "Lecture halls",
    zone: "Veterinary Complex",
    shuttleStop: "COLVET Stop",
    aliases: ["colvet", "vet 200", "vet 300", "vet 400", "vet 500", "vet 600", "vet lab", "vet aud", "vet-aud", "vth", "anat lab", "physio lab", "para lab", "path lab", "micro lab"],
    steps: [
      "Board a shuttle from Camp Gate past Motion Ground toward the Veterinary complex.",
      "Capacities: VET-AUD (280), VET 200 (180), VET 300/400 (160), VET 500/600 (120), VET LAB (50).",
    ],
  },
  {
    id: "cents-complex",
    name: "CENTS Auditorium (Centre for Entrepreneur Studies)",
    category: "Lecture halls",
    zone: "SUB / CENTS Area",
    shuttleStop: "SUB / CENTS Stop",
    aliases: ["cents", "cents aud", "cent aud", "icgns", "icgns lr"],
    steps: [
      "Take a shuttle from Camp Gate to the SUB / CENTS stop.",
      "CENTS AUD holds 240 capacity right beside Auditorium III in the SUB axis.",
    ],
  },
  {
    id: "new-lecture-theatre",
    name: "New Lecture Theatre (NLT)",
    category: "Lecture halls",
    zone: "Central Lecture Belt",
    shuttleStop: "Central Academic / Motion Ground Stop",
    aliases: ["nlt", "new lecture", "new lt"],
    steps: [
      "Board a shuttle from Camp Gate beyond Motion Ground along the main lecture belt.",
      "Ask the shuttle driver for NLT near the central academic halls.",
    ],
  },
  {
    id: "university-library",
    name: "Nimbe Adedipe University Library",
    category: "Services",
    zone: "Central Academic Core",
    shuttleStop: "Library Stop",
    latitude: 7.2308,
    longitude: 3.43655,
    aliases: ["library", "nimbe", "adedipe", "nal"],
    steps: [
      "Take a shuttle from Camp Gate past Motion Ground to the Library stop.",
      "Sits just northeast of COLENG and west of Julius Okojie Auditorium (JAO).",
    ],
  },
  {
    id: "motion-ground",
    name: "The Motion Ground",
    category: "Hangouts",
    zone: "Central Campus Hub",
    shuttleStop: "Motion Ground Stop",
    aliases: ["motion ground", "motion"],
    steps: [
      "Take any inward shuttle from Camp Gate along the main avenue.",
      "Central convergence landmark before Senate, ACAD, Library, and JAO.",
    ],
  },
  {
    id: "student-centre-lounge",
    name: "Student Union Building (SUB) / Student Centre",
    category: "Hangouts",
    zone: "SUB Axis",
    shuttleStop: "SUB / MPB Stop",
    aliases: ["sub", "student centre", "student union", "lounge"],
    steps: [
      "Take an inward shuttle from Camp Gate and alight at SUB.",
      "Directly adjacent to MP 01–04 / MPL, CENTS AUD, and AUD III.",
    ],
  },
  {
    id: "camp-gate",
    name: "FUNAAB Main Gate (Camp Gate)",
    category: "Services",
    zone: "Alabata Road Entrance",
    shuttleStop: "Camp Gate Shuttle Terminal",
    aliases: ["camp gate", "main gate", "gate", "shuttle", "alabata"],
    steps: [
      "Main university entrance along Alabata Road.",
      "Board campus shuttles or keke here to Motion Ground, SUB/MPB, Library, COLENG, or JAO.",
    ],
  },
];

export function buildDirectionsUrl(name, latitude, longitude) {
  if (latitude != null && longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${name}, FUNAAB Alabata, Abeokuta`
  )}`;
}

export function getHallDirectionsUrl(venueText, venueMeta = null) {
  const raw = String(venueText || "").trim();
  const queryLower = raw.toLowerCase();
  const dirMatch = FUNAAB_HALL_DIRECTORY.find((entry) =>
    [entry.name, ...(entry.aliases || [])].some((a) => hasPhraseMatch(queryLower, a.toLowerCase()))
  );
  if (dirMatch) {
    return buildDirectionsUrl(dirMatch.name, dirMatch.latitude, dirMatch.longitude);
  }
  const label =
    venueMeta?.building && venueMeta.building.toUpperCase() !== raw.toUpperCase()
      ? `${raw}, ${venueMeta.building}`
      : raw || venueMeta?.building || "FUNAAB Campus";
  return buildDirectionsUrl(label, null, null);
}

export function decodeRoomCode(query) {
  const raw = String(query || "").toUpperCase();
  const hints = [];

  const rcMatch = raw.match(/\bRC\s*-?(102|202|203|\d{3})\b/);
  if (rcMatch) {
    const num = rcMatch[1];
    const details =
      num === "102"
        ? "Ground Floor, 117 capacity"
        : num === "202"
          ? "1st Floor, 117 capacity"
          : num === "203"
            ? "1st Floor, 200 capacity"
            : num.startsWith("1")
              ? "Ground Floor"
              : "1st Floor";
    hints.push(`Room ${rcMatch[0]} is inside COLAMRUD (${details}).`);
  }

  const rRoomMatch = raw.match(/\bR\s*-?(205|206)\b/);
  if (rRoomMatch) {
    hints.push(`Room R ${rRoomMatch[1]} is on COLPLANT 1st Floor (80 capacity).`);
  }

  const aRoomMatch = raw.match(/\bA\s*-?(101|105|110|201|215|\d{3})\b/);
  if (aRoomMatch) {
    const num = aRoomMatch[1];
    if (num === "101") {
      hints.push("A 101 is the COLBIOS Auditorium (300 capacity).");
    } else if (num === "105" || num === "110") {
      const cap = num === "105" ? "100" : "110";
      hints.push(`Room A ${num} is on COLERM Ground Floor (${cap} capacity).`);
    } else if (num === "201" || num === "215") {
      hints.push(`Room A${num} is on COLERM 1st Floor (50 capacity).`);
    } else {
      const floor = num.startsWith("1") ? "ground floor" : "1st floor";
      hints.push(`TIMTEC room A ${num} sits in the COLERM/Sciences wing (${floor}).`);
    }
  }

  const audMatch = raw.match(/\bAUD\s*(I{1,3}|[123])\b/);
  if (audMatch) {
    const roman = audMatch[1].replace("1", "I").replace("2", "II").replace("3", "III");
    const loc =
      roman === "I"
        ? "opposite the Civil Engineering Building"
        : roman === "II"
          ? "opposite the COLVET Building"
          : "in the SUB Area behind CENTS AUD";
    hints.push(`AUD ${roman} (260 capacity) sits ${loc}.`);
  }

  const jaoMatch = raw.match(/\b(?:JAO|JJA)\s*([123]|I)\b/);
  if (jaoMatch) {
    const sub = jaoMatch[1] === "I" ? "1" : jaoMatch[1];
    const cap = sub === "3" ? "1,140" : "500";
    hints.push(`JAO ${sub} (${cap} capacity) is inside the Julius Amioba Okojie Lecture Theatre.`);
  }

  const mpMatch = raw.match(/\b(?:MP\s*0?([1-4](?:\/04)?)|MPL|MPB)\b/);
  if (mpMatch) {
    hints.push(`Oyebade Lipede Multipurpose (${mpMatch[0]}) sits beside SUB (MP 01: 800, MP 02: 400, MP 03/04: 250, MPL: 200 cap).`);
  }

  if (/\bGLR\s*(?:I{1,3}|[123])\b|\b(?:ABE|MCE)\s*LR\b/.test(raw)) {
    hints.push("GLR I–III (100 cap), ABE LR (80 cap), and MCE LR (80 cap) are inside the Chief Dr. Olusegun Obasanjo Engineering Building.");
  }

  return hints;
}

export function extractRouteEndpoints(query) {
  const match = String(query || "").match(
    /\bfrom\s+([a-z0-9\s\-/]{2,40}?)\s+(?:to|towards?)\s+([a-z0-9\s\-/]{2,45})(?:[?.!,]|$)/i
  );
  if (!match) return null;
  return {
    origin: match[1].trim(),
    destination: match[2].trim(),
  };
}

export function cleanNavigationTokens(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 2 && !NAV_STOP_WORDS.has(tok));
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasPhraseMatch(textLower, phraseLower) {
  if (!phraseLower) return false;
  return new RegExp(`(?:^|[^a-z0-9])${escapeRegex(phraseLower)}(?:$|[^a-z0-9])`).test(textLower);
}

function matchEntryScore(textLower, tokens, entry) {
  let score = 0;
  const nameLower = String(entry.name || "").toLowerCase();
  const haystack = `${nameLower} ${String(entry.category || "").toLowerCase()} ${String(entry.zone || "").toLowerCase()} ${String(entry.note || "").toLowerCase()} ${(entry.aliases || []).join(" ").toLowerCase()}`;

  if (nameLower === textLower || (entry.aliases || []).some((a) => a.toLowerCase() === textLower)) {
    score += 12;
  } else if (nameLower && hasPhraseMatch(textLower, nameLower)) {
    score += 8;
  }

  for (const alias of entry.aliases || []) {
    if (hasPhraseMatch(textLower, alias.toLowerCase())) {
      score += alias.includes(" ") ? 5 : 4;
    }
  }
  for (const tok of tokens) {
    if (haystack.includes(tok)) {
      score += 2;
    }
  }

  if (score > 0 && entry.category === "Lecture halls") {
    score += 2;
  }
  return score;
}

function selectFocusedMatches({ merged, query, searchLower, combinedLower, targetTokens, tokens, venueTerms }) {
  const isBroadList = /\b(list|all|every|available\s+(?:lecture\s+)?halls|campus\s+buildings)\b/i.test(query);

  if (venueTerms.length > 0 && targetTokens.length === 0) {
    const picked = [];
    const usedIds = new Set();
    for (const venue of venueTerms) {
      const vLower = String(venue).toLowerCase();
      const vTokens = cleanNavigationTokens(venue);
      const best = merged
        .map((entry) => ({ entry, score: matchEntryScore(vLower, vTokens, entry) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)[0];
      if (best && !usedIds.has(best.entry.id)) {
        usedIds.add(best.entry.id);
        picked.push(best);
      }
      if (picked.length >= 3) break;
    }
    if (picked.length) return picked;
  }

  let ranked = merged
    .map((entry) => ({
      entry,
      score: matchEntryScore(combinedLower, tokens, entry),
    }))
    .filter((item) => (tokens.length ? item.score > 0 : true))
    .sort((a, b) => b.score - a.score);

  if (!ranked.length && /\b(lecture|hall|halls|theatre|class|classes|navigate|directions?)\b/i.test(query)) {
    return merged
      .filter((e) => e.category === "Lecture halls")
      .slice(0, 3)
      .map((entry) => ({ entry, score: 1 }));
  }

  if (!ranked.length) return [];
  if (isBroadList) return ranked.slice(0, 4);

  const topScore = ranked[0].score;
  const asksMultiple = /,|\bor\b|\band\b/i.test(searchLower);
  if (asksMultiple) {
    return ranked
      .filter((item) => item.score >= Math.max(4, topScore * 0.45))
      .slice(0, 3);
  }

  if (topScore < 8 && ranked[1] && ranked[1].score >= topScore * 0.8) {
    return ranked.slice(0, 2);
  }
  return ranked.slice(0, 1);
}

function pickVenueMeta(entry, combinedLower, venueMetaList, idx) {
  if (!venueMetaList.length) return null;
  const entryHay = `${entry.name} ${(entry.aliases || []).join(" ")}`.toLowerCase();
  const matchesEntry = (m) => m?.code && hasPhraseMatch(entryHay, String(m.code).toLowerCase());
  const matchesQuery = (m) => m?.code && hasPhraseMatch(combinedLower, String(m.code).toLowerCase());

  return (
    venueMetaList.find((m) => matchesEntry(m) && matchesQuery(m)) ||
    venueMetaList.find(matchesEntry) ||
    venueMetaList.find(matchesQuery) ||
    venueMetaList[idx] ||
    null
  );
}

/**
 * Resolve navigation guidance across both live Postgres `CampusPlace` rows and
 * the curated FUNAAB lecture hall directory. Never drops directions links.
 */
export function resolveCampusNavigation({
  query,
  dbPlaces = [],
  timetableVenues = [],
  venueMetaList = [],
}) {
  const route = extractRouteEndpoints(query);
  const rawSearchTarget = route ? route.destination : query;
  const venueTerms = timetableVenues.filter(Boolean);
  const searchTarget = venueTerms.length
    ? String(rawSearchTarget || "").replace(/\b[a-z]{2,4}\s*\d{3}(?:\s*\([a-g]\))?\b/gi, " ")
    : rawSearchTarget;
  const searchLower = String(searchTarget || "").toLowerCase();
  const combinedQuery = venueTerms.length ? `${searchTarget} ${venueTerms.join(" ")}` : searchTarget;
  const targetTokens = cleanNavigationTokens(searchTarget);
  const tokens = cleanNavigationTokens(combinedQuery);
  const combinedLower = `${searchLower} ${venueTerms.join(" ").toLowerCase()}`.trim();

  // Merge DB places + directory entries by matching id/name strictly without alias bleed.
  const merged = [];
  const seenIds = new Set();

  for (const dbPlace of dbPlaces) {
    const dbNameLower = String(dbPlace.name || "").trim().toLowerCase();
    const dirMatch = FUNAAB_HALL_DIRECTORY.find(
      (d) => d.id === dbPlace.id || d.name.toLowerCase() === dbNameLower
    );
    const mergedEntry = {
      id: dbPlace.id,
      name: dbPlace.name,
      category: dbPlace.category,
      note: dbPlace.note || "",
      latitude: dbPlace.latitude ?? dirMatch?.latitude ?? null,
      longitude: dbPlace.longitude ?? dirMatch?.longitude ?? null,
      zone: dirMatch?.zone || "FUNAAB Alabata Campus",
      shuttleStop: dirMatch?.shuttleStop || "Campus Shuttle Route",
      steps: dirMatch?.steps || (dbPlace.note ? [dbPlace.note] : []),
      aliases: dirMatch?.aliases || [],
    };
    seenIds.add(dbPlace.id);
    if (dirMatch) seenIds.add(dirMatch.id);
    merged.push(mergedEntry);
  }

  for (const dirEntry of FUNAAB_HALL_DIRECTORY) {
    if (!seenIds.has(dirEntry.id)) {
      merged.push({ ...dirEntry, note: dirEntry.steps?.[0] || "" });
    }
  }

  const selected = selectFocusedMatches({
    merged,
    query,
    searchLower,
    combinedLower,
    targetTokens,
    tokens,
    venueTerms,
  });

  const originMatch = route
    ? merged
        .map((entry) => ({
          entry,
          score: matchEntryScore(route.origin.toLowerCase(), cleanNavigationTokens(route.origin), entry),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)[0]?.entry || null
    : null;

  const places = selected.map(({ entry }, idx) => {
    const mapsUrl = buildDirectionsUrl(entry.name, entry.latitude, entry.longitude);
    const routePrefix = originMatch && originMatch.id !== entry.id
      ? [`Start near ${originMatch.name} (${originMatch.shuttleStop}).`]
      : [];
    const matchedMeta = pickVenueMeta(entry, combinedLower, venueMetaList, idx);

    return {
      id: entry.id,
      name: entry.name,
      category: entry.category,
      note: entry.note,
      zone: entry.zone,
      shuttleStop: entry.shuttleStop,
      steps: [...routePrefix, ...(entry.steps || [])].slice(0, 3),
      latitude: entry.latitude ?? null,
      longitude: entry.longitude ?? null,
      venueMeta: matchedMeta
        ? {
            building: matchedMeta.building,
            floor: matchedMeta.floor || null,
            capacity: matchedMeta.capacity ?? null,
            landmark: matchedMeta.landmark || null,
          }
        : null,
      mapsUrl,
    };
  });

  return {
    query,
    route,
    originName: originMatch?.name || route?.origin || null,
    roomHints: decodeRoomCode(combinedQuery),
    places,
  };
}

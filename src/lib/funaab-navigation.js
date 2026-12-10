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
    aliases: ["acad", "acad a", "acad c", "salako", "academic building"],
    steps: [
      "Board a campus shuttle at Camp Gate heading inward past the Motion Ground.",
      "Alight at the Senate / ACAD corridor stop near the central administrative block.",
      "Look for the Prof. Kolawole Salako Academic Building wings (ACAD A, C1–C3).",
    ],
  },
  {
    id: "julius-okojie-auditorium",
    name: "Julius Okojie Auditorium (JAO 1–3 / JJA)",
    category: "Lecture halls",
    zone: "Central Academic Core",
    shuttleStop: "JAO / Library Axis (past Motion Ground)",
    aliases: ["jao", "jja", "jao 1", "jao 2", "jao 3", "julius", "okojie", "amioba"],
    steps: [
      "Take a campus shuttle from Camp Gate inward past the Motion Ground.",
      "Stay along the main academic route eastward past the COLENG & Nimbe Adedipe Library axis.",
      "Enter the Julius Amioba Okojie Lecture Theatre Complex (sub-halls JAO 1, JAO 2, JAO 3).",
    ],
  },
  {
    id: "engineering-lecture-theatre",
    name: "Engineering Lecture Theatre / COLENG (ELT / ENG-AUD)",
    category: "Lecture halls",
    zone: "COLENG / Obasanjo Building Axis",
    shuttleStop: "COLENG / Library Stop",
    latitude: 7.23004,
    longitude: 3.43472,
    aliases: [
      "elt",
      "eng-aud",
      "eng aud",
      "coleng",
      "engineering",
      "obasanjo",
      "abe lr",
      "eee lr",
      "mce lr",
      "civil design",
      "circuit lab",
      "thermofluids",
    ],
    steps: [
      "Board a campus shuttle from Camp Gate along the main avenue toward the central academic core.",
      "Alight near Nimbe Adedipe Library / COLENG Junction (COLENG sits ~2 minutes southwest of the Library).",
      "Walk into the Obasanjo / College of Engineering complex for ENG-AUD, ELT, ABE, EEE, MCE, and CVE rooms.",
    ],
  },
  {
    id: "new-lecture-theatre",
    name: "New Lecture Theatre (NLT)",
    category: "Lecture halls",
    zone: "Central Lecture Belt",
    shuttleStop: "Central Academic / Motion Ground Stop",
    aliases: ["nlt", "new lecture", "new lt", "sta 205"],
    steps: [
      "Board a shuttle from Camp Gate toward the central academic hub beyond the Motion Ground.",
      "Ask the shuttle driver for NLT (New Lecture Theatre) along the main lecture theatre belt.",
    ],
  },
  {
    id: "oba-lipede-multipurpose",
    name: "Oba Lipede Multipurpose Building (MPB / MP 01–03 / MPL)",
    category: "Lecture halls",
    zone: "SUB / Student Centre Axis",
    shuttleStop: "SUB / MPB Stop",
    aliases: ["mpb", "mpl", "mp 01", "mp 02", "mp 03", "mp01", "mp02", "mp03", "lipede", "multipurpose"],
    steps: [
      "Take a campus shuttle from Camp Gate along the campus loop road.",
      "Alight directly at the Student Union Building (SUB) / Student Centre stop.",
      "The Oba Lipede Multipurpose Halls (MP 01, MP 02, MP 03, MPL) sit right beside SUB.",
    ],
  },
  {
    id: "colamrud-lt-1",
    name: "COLAMRUD Complex (LT 1, LT 2 & RC Rooms)",
    category: "Lecture halls",
    zone: "COLAMRUD Wing",
    shuttleStop: "COLAMRUD Stop",
    aliases: ["colamrud", "lt 1", "lt 2", "aec 301", "rc 101", "rc 102", "rc 201"],
    steps: [
      "Take a shuttle from Camp Gate inward along the main academic road.",
      "Alight at the COLAMRUD college building stop (near LT 1 & LT 2).",
      "For RC-prefixed rooms (e.g. RC 101/201), follow the ground/first floor corridor inside COLAMRUD.",
    ],
  },
  {
    id: "prof-olusola-oyewole-lt",
    name: "Prof. Olusola Oyewole LT & COLBIOS (ANE 1 / Biotech)",
    category: "Lecture halls",
    zone: "Biosciences Academic Corridor",
    shuttleStop: "COLBIOS / Central Academic Stop",
    aliases: ["oyewole", "colbios", "ane 1", "biotech", "zoology", "bch", "mcb"],
    steps: [
      "Ride a campus shuttle from Camp Gate past Motion Ground toward the central sciences/biosciences wing.",
      "Ask for COLBIOS / Prof. Olusola Oyewole Lecture Theatre (adjacent to COLBIOS labs & ANE 1).",
    ],
  },
  {
    id: "colcomps-ict-hub",
    name: "COLCOMPS & ICT Innovation Hub (Lab A / Lab B)",
    category: "Lecture halls",
    zone: "Computing & ICT Corridor",
    shuttleStop: "ICT / COLCOMPS Stop",
    aliases: ["colcomps", "lab a", "lab b", "innovation hub", "security lab", "computer science", "csc", "sen", "ift", "cys"],
    steps: [
      "Board a campus shuttle from Camp Gate heading past Motion Ground toward the ICT / Senate axis.",
      "Walk from the ICT Centre corridor into the College of Computing Sciences (COLCOMPS Labs A & B / Innovation Hub).",
    ],
  },
  {
    id: "colphys-lecture-complex",
    name: "COLPHYS & Science Complex (LT 1–2 / Room 104)",
    category: "Lecture halls",
    zone: "Physical Sciences Corridor",
    shuttleStop: "COLPHYS / Science Complex Stop",
    aliases: ["colphys", "science complex", "room 104", "phs", "mts", "chm"],
    steps: [
      "Take a campus shuttle from Camp Gate past Motion Ground toward the Physical Sciences block.",
      "Follow signage inside Science Complex for COLPHYS LT 1, LT 2, and departmental laboratories.",
    ],
  },
  {
    id: "colerm-block",
    name: "COLERM Complex (LR 1, LR 2 & Seminar Rooms)",
    category: "Lecture halls",
    zone: "Environmental Resources Wing",
    shuttleStop: "COLERM / Central College Loop",
    aliases: ["colerm", "hatchery", "emt", "aqf", "fwm", "wrm", "a101", "a201"],
    steps: [
      "Take a shuttle from Camp Gate along the college loop route past Motion Ground.",
      "Ask to drop near COLERM (for LR 1, LR 2, Hatchery Hall, and A-prefixed lecture rooms).",
    ],
  },
  {
    id: "colplant-colanim",
    name: "COLPLANT & COLANIM Lecture Blocks",
    category: "Lecture halls",
    zone: "Agricultural Sciences Wing",
    shuttleStop: "COLPLANT / COLANIM Stop",
    aliases: ["colplant", "colanim"],
    steps: [
      "Take a campus shuttle from Camp Gate along the central college road.",
      "Alight at the Plant/Animal Science college blocks past the central academic junction.",
    ],
  },
  {
    id: "colfhec-block",
    name: "COLFHEC Complex (LR 1, LR 2 & Food Studios)",
    category: "Lecture halls",
    zone: "Food Science & Human Ecology Wing",
    shuttleStop: "COLFHEC Stop",
    aliases: ["colfhec", "hospitality studio", "nutrition lab", "food processing", "fst", "hsm", "ntd"],
    steps: [
      "Board a shuttle from Camp Gate inward toward the college loop road.",
      "Drop at the COLFHEC complex near Food Processing Lab & Hospitality Studio.",
    ],
  },
  {
    id: "colends-auditorium",
    name: "COLENDS Auditorium & Enterprise Studio (LR 101/202)",
    category: "Lecture halls",
    zone: "Entrepreneurial Studies Wing",
    shuttleStop: "COLENDS / Enterprise Stop",
    aliases: ["colends", "enterprise studio", "lr 101", "lr 202", "acc", "bfn", "bam", "eco"],
    steps: [
      "Board a shuttle from Camp Gate inward along the campus road.",
      "Drop near COLENDS for COLENDS Auditorium, LR 101/202, and Enterprise Studio.",
    ],
  },
  {
    id: "colvet-complex",
    name: "COLVET (College of Veterinary Medicine)",
    category: "Lecture halls",
    zone: "Veterinary Complex",
    shuttleStop: "COLVET Stop",
    aliases: ["colvet", "veterinary", "vet"],
    steps: [
      "Board a shuttle from Camp Gate heading toward the Veterinary Medicine complex.",
      "Ask the driver to drop at COLVET.",
    ],
  },
  {
    id: "cents-complex",
    name: "CENTS (Centre for Entrepreneurial Studies)",
    category: "Lecture halls",
    zone: "Entrepreneurship Training Complex",
    shuttleStop: "CENTS Stop",
    aliases: ["cents", "entrepreneurial studies", "ets practical"],
    steps: [
      "Take a campus shuttle from Camp Gate along the main road and ask for CENTS.",
      "Used for general GST/ETS practical sessions and entrepreneurship lectures.",
    ],
  },
  {
    id: "ict-centre",
    name: "ICT / CBT Centre",
    category: "CBT centres",
    zone: "Central ICT Corridor",
    shuttleStop: "ICT / CBT Stop",
    aliases: ["ict", "cbt", "mahmood", "mahmoud", "yakubu"],
    steps: [
      "Take a shuttle from Camp Gate inward past the Motion Ground.",
      "Drop right at the ICT / CBT exam complex.",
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
      "Take a campus shuttle from Camp Gate past Motion Ground to the Library stop.",
      "Nimbe Adedipe Library sits just northeast of COLENG and west of JAO.",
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
      "Take any inward shuttle from Camp Gate along the main campus avenue.",
      "The Motion Ground is the central convergence landmark before the Senate, Library, and JAO axis.",
    ],
  },
  {
    id: "student-centre-lounge",
    name: "Student Union Building (SUB) / Student Centre Lounge",
    category: "Hangouts",
    zone: "SUB Axis",
    shuttleStop: "SUB / MPB Stop",
    aliases: ["sub", "student centre", "student union", "lounge"],
    steps: [
      "Board an inward shuttle from Camp Gate and ask to stop at SUB.",
      "Sits directly adjacent to Oba Lipede Multipurpose Halls (MP 01–03, MPL).",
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
      "Board intra-campus shuttles or keke here to reach Motion Ground, SUB/MPB, Library, COLENG, or JAO.",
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

export function decodeRoomCode(query) {
  const raw = String(query || "").toUpperCase();
  const hints = [];

  const rcMatch = raw.match(/\bRC\s*-?(\d{3})\b/);
  if (rcMatch) {
    const floor = rcMatch[1].startsWith("1")
      ? "ground floor"
      : rcMatch[1].startsWith("2")
        ? "first floor"
        : rcMatch[1].startsWith("3")
          ? "second floor"
          : `level ${rcMatch[1][0]} floor`;
    hints.push(`Room ${rcMatch[0]} is an RC-coded room inside the COLAMRUD wing (${floor}).`);
  }

  const aRoomMatch = raw.match(/\bA\s*(\d{3})\b/);
  if (aRoomMatch) {
    const floor = aRoomMatch[1].startsWith("1")
      ? "ground floor"
      : aRoomMatch[1].startsWith("2")
        ? "first floor"
        : "upper floor";
    hints.push(
      `TIMTEC room ${aRoomMatch[0]} sits in the Science/Academic wing (COLERM/COLBIOS/COLPHYS area), typically on the ${floor}.`
    );
  }

  const jaoMatch = raw.match(/\b(?:JAO|JJA)\s*(\d)\b/);
  if (jaoMatch) {
    hints.push(`Hall ${jaoMatch[0]} is inside the Julius Amioba Okojie (JAO) Lecture Theatre Complex.`);
  }

  const mpMatch = raw.match(/\b(?:MP\s*0?(\d)|MPL|MPB)\b/);
  if (mpMatch) {
    hints.push(`Oba Lipede Multipurpose Hall (${mpMatch[0]}) sits directly next to the Student Union Building (SUB).`);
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

function matchEntryScore(textLower, tokens, entry) {
  let score = 0;
  const nameLower = String(entry.name || "").toLowerCase();
  const haystack = `${nameLower} ${String(entry.category || "").toLowerCase()} ${String(entry.zone || "").toLowerCase()} ${String(entry.note || "").toLowerCase()} ${(entry.aliases || []).join(" ").toLowerCase()}`;

  if (nameLower === textLower || (entry.aliases || []).some((a) => a.toLowerCase() === textLower)) {
    score += 12;
  } else if (nameLower && textLower.includes(nameLower)) {
    score += 8;
  }

  for (const alias of entry.aliases || []) {
    if (textLower.includes(alias.toLowerCase())) {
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

function selectFocusedMatches({ merged, query, searchLower, combinedLower, tokens, venueTerms }) {
  const isBroadList = /\b(list|all|every|available\s+(?:lecture\s+)?halls|campus\s+buildings)\b/i.test(query);

  if (venueTerms.length > 0 && tokens.length === 0) {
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

/**
 * Resolve navigation guidance across both live Postgres `CampusPlace` rows and
 * the curated FUNAAB lecture hall directory. Never drops directions links.
 */
export function resolveCampusNavigation({ query, dbPlaces = [], timetableVenues = [] }) {
  const route = extractRouteEndpoints(query);
  const searchTarget = route ? route.destination : query;
  const searchLower = String(searchTarget || "").toLowerCase();
  const venueTerms = timetableVenues.filter(Boolean);
  const combinedQuery = venueTerms.length ? `${searchTarget} ${venueTerms.join(" ")}` : searchTarget;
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

  const places = selected.map(({ entry }) => {
    const mapsUrl = buildDirectionsUrl(entry.name, entry.latitude, entry.longitude);
    const routePrefix = originMatch && originMatch.id !== entry.id
      ? [`Start near ${originMatch.name} (${originMatch.shuttleStop}).`]
      : [];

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

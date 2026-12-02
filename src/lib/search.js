import { FEATURES } from "@/lib/features";

function matches(query, ...fields) {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return fields.some((f) => f && String(f).toLowerCase().includes(q));
}

export function searchAll(query, data = {}) {
  if (!query || !query.trim()) {
    return { query: "", totalCount: 0, sections: [] };
  }

  const eventsPool = data.events ?? [];
  const businessesPool = data.businesses ?? [];
  const listingsPool = data.listings ?? [];
  const coursesPool = data.courses ?? [];
  const groupsPool = data.communities ?? [];
  const placesPool = data.places ?? [];
  const materialsPool = data.materials ?? [];
  const postsPool = data.posts ?? [];

  const events = eventsPool.filter((e) => matches(query, e.title, e.category, e.venue, e.description));
  const businesses = businessesPool.filter((m) => matches(query, m.title, m.category, m.location));
  const listings = listingsPool.filter((l) => matches(query, l.title, l.category, l.seller, l.location));
  const courses = coursesPool.filter((c) => matches(query, c.code, c.title, c.lecturer));
  const groups = groupsPool.filter((c) => matches(query, c.name, c.category, c.description));
  const places = placesPool.filter((p) => matches(query, p.name, p.category, p.note));
  const materials = materialsPool.filter((m) =>
    matches(query, m.title, m.courseCode, m.courseTitle, m.kind, m.department, m.level)
  );
  const posts = postsPool.filter((a) => matches(query, a.title, a.source, a.tag, a.body));

  const sections = [
    { key: "events", label: "Events", href: "/events", items: events },
    { key: "businesses", label: "Marketplace", href: "/marketplace", items: businesses },
    { key: "listings", label: "Student Listings", href: "/marketplace", items: listings },
    { key: "courses", label: "Courses", href: "/academics", items: courses },
    ...(FEATURES.communities ? [{ key: "groups", label: "Communities", href: "/communities", items: groups }] : []),
    { key: "materials", label: "Course materials", href: "/academics/materials", items: materials },
    { key: "places", label: "Places", href: "/explore", items: places },
    { key: "posts", label: "Announcements", href: "/academics", items: posts },
  ];

  const totalCount = sections.reduce((sum, s) => sum + s.items.length, 0);

  return { query, totalCount, sections };
}

export const ROLE_HOME = {
  student: "/",
  business: "/business",
  course_rep: "/course-rep",
  college_president: "/college-president",
  admin: "/admin",
};

const PORTAL_PREFIX = {
  business: "/business",
  college_president: "/college-president",
  admin: "/admin",
  course_rep: "/course-rep",
};

/**
 * Resolve post-login destination safely per role:
 * - External portals (business, college_president, admin) only honor ?next= inside their own portal.
 * - Course reps can visit shared student study/campus routes (e.g. /academics),
 *   but never default or bounce to the student home page ("/").
 */
export function resolveLoginDestination(role, nextDestination) {
  const defaultHome = ROLE_HOME[role] ?? "/";
  if (!nextDestination) return defaultHome;

  if (role === "business" || role === "college_president" || role === "admin") {
    const prefix = PORTAL_PREFIX[role];
    return nextDestination === prefix || nextDestination.startsWith(`${prefix}/`)
      ? nextDestination
      : defaultHome;
  }

  if (role === "course_rep") {
    return nextDestination === "/" ? defaultHome : nextDestination;
  }

  return nextDestination;
}

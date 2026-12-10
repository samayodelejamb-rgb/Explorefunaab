/**
 * Shared helpers for matching timetables, courses, and course materials
 * against a student's college, department, and level (100L-600L).
 */

export function normalizeLevel(value) {
  const clean = String(value ?? "").trim().toUpperCase();
  if (!clean || clean === "ALL" || clean === "ALL LEVELS") return "";
  const match = clean.match(/^([1-9]\d{2})\s*L?$/);
  return match ? `${match[1]}L` : clean;
}

export function parseSlotStartMinutes(timeLabel) {
  const m = String(timeLabel || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return 9999;
  let hours = Number(m[1]) % 12;
  const mins = Number(m[2]);
  if (m[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + mins;
}

export function sortSlotsChronologically(slots = []) {
  return [...slots].sort(
    (a, b) =>
      parseSlotStartMinutes(a.time) - parseSlotStartMinutes(b.time) ||
      String(a.course || "").localeCompare(String(b.course || ""))
  );
}

export function rowMatchesScope(row, department, level) {
  if (!row) return false;
  if (department && (row.department || "").trim().toLowerCase() !== department.trim().toLowerCase()) {
    return false;
  }
  const targetLevel = normalizeLevel(level);
  const rowLevel = normalizeLevel(row.level);
  if (!targetLevel) return true;
  return !rowLevel || rowLevel === targetLevel;
}

export function materialMatchesScope(material, { college, department, level, registeredCourseCodes = [] }) {
  if (!material) return false;
  const targetLevel = normalizeLevel(level);
  const matLevel = normalizeLevel(material.level);
  if (targetLevel && matLevel && matLevel !== targetLevel) {
    return false;
  }

  const codeMatch = registeredCourseCodes.includes(material.courseCode);
  const collegeMatch = !material.college || !college || material.college === college;
  const deptMatch =
    !material.department ||
    !department ||
    material.department.trim().toLowerCase() === department.trim().toLowerCase();

  if (material.department) {
    return collegeMatch && deptMatch && (codeMatch || !targetLevel || matLevel === targetLevel);
  }
  return codeMatch;
}

export function formatScopeLabel(department, level) {
  const cleanDept = (department || "").trim();
  const cleanLevel = normalizeLevel(level);
  if (cleanDept && cleanLevel) return `${cleanDept} · ${cleanLevel}`;
  return cleanDept || cleanLevel || "All departments";
}

/**
 * Shared helpers for matching timetables, courses, and course materials
 * against a student's college, department, and level (100L-500L).
 */

export function normalizeLevel(value) {
  const clean = String(value ?? "").trim().toUpperCase();
  if (!clean || clean === "ALL" || clean === "ALL LEVELS") return "";
  return clean;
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

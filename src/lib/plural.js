// plural(1, "course") -> "1 course", plural(3, "course") -> "3 courses"
export function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

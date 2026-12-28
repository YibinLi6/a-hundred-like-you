// A message as JSON, set so that people can read it. Every sign of it is there. Only the lines break
// where an entry ends, and a long text that comes twice is written out once.

const WIDTH = 58; // signs in a line
const LONG = 100; // signs

/** Stands where a long text comes again. JSON has nothing that looks like it. */
export const AGAIN = "(the same text again)";

/** What is short stays on one line, and short entries share one. */
export function json(value, indent = "", written = new Set()) {
  const flat = JSON.stringify(value),
    inner = `${indent}  `;
  if (typeof value === "string" && flat.length >= LONG) {
    if (written.has(value)) return AGAIN;
    written.add(value);
  }
  if (indent && (value === null || typeof value !== "object" || Array.isArray(value) || flat.length < LONG))
    return flat;
  const lines = [];
  for (const [key, entry] of Object.entries(value)) {
    const next = `${JSON.stringify(key)}: ${json(entry, inner, written)}`,
      last = lines.at(-1);
    if (last && last.length + next.length < WIDTH) lines[lines.length - 1] = `${last}, ${next}`;
    else lines.push(next);
  }
  return `{\n${lines.map((line) => inner + line).join(",\n")}\n${indent}}`;
}

/** The second half of a line is moved in a little further than its first. */
export const belowEntry = (line) => line.search(/\S/) + 2;

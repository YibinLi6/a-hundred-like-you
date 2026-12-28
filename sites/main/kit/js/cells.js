// The squares. A hidden table holds numbers from 0 to 65,535, and each is one square. Its colour says
// in which eighth of that range the number lies. Counts of people are tiny on this scale, so they all
// fall in the lowest eighth, the quiet one.

const FULL = 65_536;
const STEPS = ["#E78FA8", "#4A1638", "#8F1D22", "#D7301F", "#F0703A", "#F9C22E", "#FFF1CC", "#FFFFFF"];

export const QUIET = STEPS[0];
export const colourOf = (value) => STEPS[Math.floor((value * STEPS.length) / FULL)];

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** A colour on the way from one to another. */
export function blend(from, to, t) {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const [a, b] = [rgb(from), rgb(to)];
  return `rgb(${a.map((part, i) => Math.round(part + (b[i] - part) * t)).join(" ")})`;
}

/** Where square number `cell` lies in a table that begins at `box` and has squares every `pitch`. */
export const cellIn = (box, cell) => ({
  x: box.x + (cell % box.columns) * box.pitch,
  y: box.y + Math.floor(cell / box.columns) * box.pitch,
  size: box.pitch - box.gap,
});

/** How many columns give `cells` squares the most room in a rectangle, without a ragged last row. */
export function columnsFor({ width, height }, cells) {
  const pitchOf = (columns) => Math.min(width / columns, height / Math.ceil(cells / columns));
  const all = Array.from({ length: cells }, (_, i) => i + 1);
  return all
    .filter((columns) => cells % columns === 0)
    .reduce((best, columns) => (pitchOf(columns) > pitchOf(best) ? columns : best));
}

/** A table of `cells` squares in the middle of a rectangle, as large as it can be. */
export function tableBox({ x, y, width, height }, cells, columns) {
  const rows = Math.ceil(cells / columns),
    room = Math.min(width / columns, height / rows);
  const pitch = room > 4 ? Math.floor(room) : room;
  const gap = pitch > 24 ? 2 : pitch > 4 ? 1 : 0;
  const [across, down] = [pitch * columns - gap, pitch * rows - gap];
  return {
    x: Math.round(x + (width - across) / 2),
    y: Math.round(y + (height - down) / 2),
    pitch,
    gap,
    columns,
    rows,
    width: across,
    height: down,
  };
}

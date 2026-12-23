// What a command printed, for a page that is narrower than a terminal. The words stay as they are.
// Only the lines break elsewhere.

const FULL = 80; // a line at least this long was broken by whoever wrote the message, not on purpose

/** Puts paragraphs back together that were broken at the width of a terminal. */
export function whole(output) {
  return output.split("\n").reduce((text, line, i, all) => {
    const before = all[i - 1] ?? "";
    const goesOn = before.length >= FULL && !before.startsWith(" ") && line !== "" && !line.startsWith(" ");
    return i === 0 ? line : `${text}${goesOn ? " " : "\n"}${line}`;
  }, "");
}

/** The second half of a line begins under its last column, or under its first word. */
export const belowColumn = (line) => line.match(/^ *(\S+ {2,})?/)[0].length;

/** A command in pieces that should stay together on a line, such as "--out try/north". */
export const piecesOf = (command) => command.split(/ (?=--)/);

// How to use long patterns without holding up the page. This file imports nothing, because the guard that anybody can copy
// into their website brings it along.

/**
 * A long pattern that is fast from the start. Chrome makes a slow form of a pattern first, and the fast one when it is
 * used again or for a text of a thousand letters. For a long pattern the slow form takes several times as long to make.
 * With a text it is made for signs like those in it, "ł" or "们", otherwise for plain letters.
 */
export const quick = (pattern, text = "") => {
  text.padEnd(1000, "~").search(pattern);
  return pattern;
};

/** What text.matchAll(pattern) finds. That works with a copy, and sooner or later a browser makes every copy from scratch. */
export function matchesOf(text, pattern) {
  const found = [];
  pattern.lastIndex = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    found.push(match);
    if (!match[0]) pattern.lastIndex += text.codePointAt(pattern.lastIndex) > 0xffff ? 2 : 1;
  }
  return found;
}

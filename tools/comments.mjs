// Our scripts and styles are written to be read, and about every sixth line only explains the others. A browser has no
// use for those lines, so the build empties them, and pages come sooner. No line moves: an error in line 40 of a page's
// script is in line 40 of the repository, too. What a page offers for reading keeps its comments.

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** These stay as they are: the organisers' runtime, and what visitors are asked to read, the kit and "Check our work" with the two files it links to. */
const AS_THEY_ARE = ["runtime/", "kit/", "check/", "count/compare.js", "js/pulled.js"];
/** Whether a file keeps its comments, by its path in a built website. */
export const staysAsItIs = (file) => AS_THEY_ARE.some((place) => file.startsWith(place));
/** The terms under which a file may be used belong to it. */
const TERMS = /copyright|licen[cs]e|spdx/i;

const SPACE = /\s+/y,
  COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//y;
const STRING = /"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'/y;
/** What follows a ` or the } of a ${…}, up to the next ` or ${. */
const TEMPLATE = /(?:[^`\\$]|\\[\s\S]|\$(?!\{))*(`|\$\{)/y;
const PATTERN = /\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/\w*/y;
const WORD = /[\p{L}\p{N}_$]+/uy;
/** After one of these words a "/" begins a pattern. After any other word it divides. */
const BEFORE_A_PATTERN = new Set([
  "return",
  "typeof",
  "case",
  "of",
  "in",
  "do",
  "else",
  "void",
  "delete",
  "instanceof",
  "new",
  "throw",
  "yield",
  "await",
]);

/**
 * Where the comments of a script are. Strings, templates and patterns are read as well, because "//" can stand in them.
 *
 * :return: a list of [start, end]
 */
export function commentsIn(code) {
  const found = [],
    braces = []; // for each open brace, whether it is the one of a ${ in a template
  let at = 0,
    isValue = false; // whether the last thing was a value, so that a "/" after it divides
  const take = (rule) => {
    rule.lastIndex = at;
    const hit = rule.exec(code);
    if (hit) at = rule.lastIndex;
    return hit;
  };
  const template = () => {
    const hit = take(TEMPLATE);
    if (!hit) throw new Error("a template that never ends");
    if (hit[1] === "${") braces.push(true);
    isValue = hit[1] === "`";
  };
  while (at < code.length) {
    if (take(SPACE)) continue;
    const start = at;
    let word;
    if (take(COMMENT)) found.push([start, at]);
    else if (take(STRING) || (!isValue && take(PATTERN))) isValue = true;
    else if ((word = take(WORD))) isValue = !BEFORE_A_PATTERN.has(word[0]);
    else {
      const sign = code[at];
      at += 1;
      if (sign === "`" || (sign === "}" && braces.pop())) template();
      else {
        if (sign === "{") braces.push(false);
        isValue = sign === ")" || sign === "]";
      }
    }
  }
  return found;
}

const commentsInStyle = (style) =>
  [...style.matchAll(/\/\*[\s\S]*?\*\//g)].map(({ 0: comment, index }) => [index, index + comment.length]);

/** The same script or style, with each comment emptied that has its lines to itself. */
export function withoutComments(text, { isStyle = false } = {}) {
  let left = "",
    from = 0;
  for (const [start, end] of isStyle ? commentsInStyle(text) : commentsIn(text)) {
    const line = text.lastIndexOf("\n", start - 1) + 1,
      next = text.indexOf("\n", end),
      lineEnd = next < 0 ? text.length : next;
    const hasMore = (text.slice(line, start) + text.slice(end, lineEnd)).trim() !== "";
    if (hasMore || TERMS.test(text.slice(start, end))) continue;
    left += text.slice(from, line) + text.slice(start, end).replace(/[^\n]+/g, "");
    from = lineEnd;
  }
  return left + text.slice(from);
}

/** Empties the comments in all scripts and styles of a website that has just been built into a folder. */
export async function emptyComments(folder) {
  const files = (await readdir(folder, { recursive: true, withFileTypes: true })).filter(
    (entry) => entry.isFile() && /\.(js|css)$/.test(entry.name),
  );
  await Promise.all(
    files.map(async ({ parentPath, name }) => {
      const file = path.join(parentPath, name);
      if (staysAsItIs(path.relative(folder, file).replaceAll(path.sep, "/"))) return;
      const text = await readFile(file, "utf8");
      try {
        const shorter = withoutComments(text, { isStyle: name.endsWith(".css") });
        if (shorter !== text) await writeFile(file, shorter);
      } catch (error) {
        throw new Error(`${path.relative(folder, file)}: ${error.message}`, { cause: error });
      }
    }),
  );
}

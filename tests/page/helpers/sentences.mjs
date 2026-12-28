// Reads what a file of ours says to people, without running it: every text in it, and whether it has the
// mark that puts it into the visitor's language, as t`...` has.

/** What a "/" can come after when it begins a pattern and does not divide. */
const BEFORE_PATTERN = /(?:^|[([{,;=:!&|?+*%<>~^}-]|\b(?:return|typeof|case|in|of|else))$/;
const MARK = /(?:^|[^\w$.])t$/,
  MARK_AND_BRACKET = /(?:^|[^\w$.])t\($/;
const SIGNS = { n: "\n", t: "\t" };

/**
 * :param code: a file of JavaScript
 * :return: [{ text, marked }] in the order in which the texts begin. The gaps have numbers, as in the
 *   files of the languages: "Yes, go on: {1} short questions"
 */
export function textsIn(code) {
  const found = [];
  let at = 0,
    before = ""; // the last signs of the code in front of this place

  function escaped() {
    const sign = code[at + 1];
    at += 2;
    if (sign !== "u") return SIGNS[sign] ?? sign;
    const [all, long, short] = /^(?:\{([\da-f]+)\}|([\da-f]{4}))/i.exec(code.slice(at, at + 10));
    at += all.length;
    return String.fromCodePoint(parseInt(long ?? short, 16));
  }

  function quoted(end) {
    const place = { text: "", marked: MARK_AND_BRACKET.test(before) };
    found.push(place);
    for (at += 1; code[at] !== end;) place.text += code[at] === "\\" ? escaped() : code[at++];
    at += 1;
  }

  function template() {
    const place = { text: "", marked: MARK.test(before) };
    found.push(place);
    let gaps = 0;
    for (at += 1; code[at] !== "`";) {
      if (code[at] === "\\") place.text += escaped();
      else if (code.startsWith("${", at)) {
        at += 2;
        read("}"); // which may have texts of its own
        at += 1;
        place.text += `{${++gaps}}`;
      } else place.text += code[at++];
    }
    at += 1;
  }

  function pattern() {
    let isSet = false;
    for (at += 1; code[at] !== "/" || isSet; at += 1) {
      if (code[at] === "\\") at += 1;
      else if (code[at] === "[") isSet = true;
      else if (code[at] === "]") isSet = false;
    }
    at += 1;
  }

  function read(end) {
    let depth = 0;
    before = "";
    while (at < code.length && (code[at] !== end || depth > 0)) {
      const sign = code[at],
        isEnd = (next) => (next < 0 ? code.length : next);
      if (code.startsWith("//", at)) at = isEnd(code.indexOf("\n", at));
      else if (code.startsWith("/*", at)) at = code.indexOf("*/", at) + 2;
      else if (sign === '"' || sign === "'") quoted(sign);
      else if (sign === "`") {
        const was = before;
        template();
        before = was;
      } else if (sign === "/" && BEFORE_PATTERN.test(before.trimEnd())) pattern();
      else {
        depth += { "{": 1, "}": -1 }[sign] ?? 0;
        before = `${/\s/.test(sign) ? before.trimEnd() : before}${sign.replace(/\s/, " ")}`.slice(-12);
        at += 1;
        continue;
      }
      before += '"'; // a text or a pattern stood there
    }
  }

  read(null);
  return found;
}

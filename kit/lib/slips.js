// Two answers that are probably the same one, once with a slip of the pen, such as "no truoble". Nobody
// but a person can tell for sure. So this only finds what somebody should be asked about.

/** In a shorter word, one letter often makes another word: "mild" and "wild". */
const SHORTEST = 5;
/** A slip happens to a few people. If many wrote it, it is an answer of its own. */
const RARE = 1 / 5;

const NOT =
  /\b(no|not|non|never|none|without|cannot|nicht|nie|kein\p{L}*|ohne|pas|sans|sin|nunca|niet|geen)\b|n['’]?t\b/iu;
const ROMAN = /\b[ivx]+$/i;

/** What is left of an answer without capitals, accents, spaces and full stops. */
const bare = (text) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
const numbersIn = (text) => (text.match(/[-\u2212]?\d+/g) ?? []).join(" ");

/** Whether two answers differ only in capitals, accents, spaces or full stops. A number is never a slip: -1 is not 1. */
export const looksTheSame = (one, other) =>
  /\p{L}/u.test(bare(one)) && bare(one) === bare(other) && numbersIn(one) === numbersIn(other);

/** Whether one of them may well be the other with one wrong letter, or with two that changed places. */
function isOneLetterOff(one, other) {
  const [a, b] = [bare(one), bare(other)];
  if (Math.min(a.length, b.length) < SHORTEST || /\d/.test(a + b)) return false;
  // "can't" is not a slip of "can", nor "atypical" of "typical", nor "type II" of "type I".
  if (NOT.test(one) !== NOT.test(other) || a.endsWith(b) || b.endsWith(a) || (ROMAN.test(one) && ROMAN.test(other)))
    return false;
  let start = 0,
    end = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start += 1;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end += 1;
  const [here, there] = [a, b].map((word) => word.slice(start, word.length - end));
  return Math.max(here.length, there.length) <= 1 || (here.length === 2 && here === [...there].reverse().join(""));
}

/**
 * Finds the answers that may be slips of others.
 *
 * :param values: all answers in a column, each { text, people }
 * :param known: answers that are spelled right for sure, because the catalogue has them
 * :return: a list of { text, people, meant }: `meant` is the more frequent answer, or the known one
 */
export function slipsIn(values, known = []) {
  const isKnown = new Set(known),
    all = [
      ...values,
      ...known.filter((text) => !values.some((value) => value.text === text)).map((text) => ({ text, people: 0 })),
    ];
  // What the catalogue has comes first, then the more frequent one.
  const inOrder = all.sort(
    (one, other) =>
      isKnown.has(other.text) - isKnown.has(one.text) || other.people - one.people || (one.text < other.text ? 1 : -1),
  );
  return values
    .filter(({ text }) => !isKnown.has(text))
    .flatMap((value) => {
      const better = inOrder.slice(
        0,
        inOrder.findIndex(({ text }) => text === value.text),
      );
      const meant =
        better.find(({ text }) => looksTheSame(text, value.text)) ??
        better.find(
          (other) =>
            (isKnown.has(other.text) || value.people <= other.people * RARE) && isOneLetterOff(other.text, value.text),
        );
      return meant ? [{ ...value, meant: meant.text }] : [];
    });
}

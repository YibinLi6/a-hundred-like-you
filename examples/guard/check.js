// Stands between what an AI wrote and your page. Every figure that none of your tools has given is struck out.
//
//   check("The mug is £11.99, and 3 are left.", { results: [{ price: 14.5, left: 3 }] })
//   → [{ type: "text", text: "The mug is " }, { type: "struck", text: "£11.99", why: "a price without a source" },
//      { type: "text", text: ", and 3 are left." }]
//
// Set each part as text, never as HTML.

import { factsIn, weekdayOf } from "./facts.js";
import { figuresIn, UNITS } from "./figures.js";

/** Why something was struck, by its kind, in words for the visitor. */
export const WHY = {
  money: "a price without a source",
  percent: "a percentage without a source",
  share: "a share without a source",
  number: "a number without a source",
  count: "a number without a source",
  rating: "a rating without a source",
  size: "a measure without a source",
  time: "a time without a source",
  clock: "a time without a source",
  date: "a date without a source",
  weekday: "a day without a source",
  phone: "a phone number nobody checked",
  link: "a web address nobody checked",
};

// What a tool's figure may be for the AI's to stand on it. "number" is one whose name says nothing.
const FROM = {
  money: ["money", "number"], percent: ["percent", "number"], count: ["count", "number"], rating: ["rating", "number"],
  number: ["number", "money", "percent", "count", "rating", "size", "time", "label", "length"],
};
const NEARLY = 0.1; // how far "about" may be off
const ABOUT = /(?:^|[\s(])(?:about|around|roughly|nearly|almost|approximately|approx\.?|circa|ca\.?|some|(?:just |a (?:little|bit) )?(?:over|under|(?:more|less) than)|etwa|rund|ungefähr|fast|knapp|environ|presque|près de|unos|unas|casi|cerca de|quasi|quase|około|prawie|aproximativ|aproape|yaklaşık)\s+$|[~≈]\s?$/iu;
// Their own budget may be said again as theirs. "Is it £10?" is no reason to say that it is.
const TO_THEM = /(?<!\p{L})(?:you|your|yours|budget|with|under|below|within|up to|usted|su|tu|tú|vous|votre|vos|ihr|ihre[nmr]?|sie|du|dein\p{L}*|lei|suo|sua|seu|você|twój|pan|pani|dumneavoastră|siz\p{L}*)(?!\p{L})/iu;

const isSame = (one, other) => Math.abs(one - other) < 1e-6 * Math.max(1, Math.abs(other));
const placesOf = (value) => (String(value).split(".")[1] ?? "").length;
const isRounded = (said, known) => isSame(said, Number(known.toFixed(placesOf(said))));
const isNear = (said, known) => Math.abs(said - known) <= NEARLY * Math.abs(known);
/** Whether one figure is another one, or rounds to it: 4.76 is "4.8", and with "about", 14.50 is "15". */
const fits = (said, known, isAbout) => isSame(said, known) || (placesOf(said) > 0 && isRounded(said, known)) || (isAbout && isNear(said, known));

const valuesOf = (facts, kinds) => facts.filter(({ kind }) => kinds.includes(kind)).flatMap(({ values }) => values);
const inUnit = (value, unit) => value * UNITS[unit][1];
const isTime = (said, known) => said.at === known.at || (!(said.isSure && known.isSure) && (said.at - known.at) % 720 === 0); // "at 7" may be 19:00
const isDate = (said, known) => said.day === known.day && [["month"], ["year"]].every(([part]) => said[part] === null || known[part] === null || said[part] === known[part]);
const digits = (text) => text.replace(/\P{Nd}/gu, "").slice(-9);
const address = (text) => text.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/.,;:!?]+$/, "");

/** Whether the tools have given this figure, as it is or in another unit. */
function isGiven(figure, facts, isAbout) {
  const { kind, values = [] } = figure, of = (wanted) => facts.filter((fact) => fact.kind === wanted);
  const some = (kinds) => values.every((value) => valuesOf(facts, kinds).some((known) => fits(value, known, isAbout)));
  if (kind === "time" || kind === "size") {
    const { unit } = figure, [base, factor] = UNITS[unit];
    if (values.includes("few")) return of(kind).some((fact) => UNITS[fact.unit][0] === base); // "in a few days"
    return values.every((value) => valuesOf(facts, ["number"]).some((known) => fits(value, known, isAbout)) || of(kind).some((fact) => UNITS[fact.unit][0] === base && fact.values.some((known) => {
      const here = inUnit(known, fact.unit) / factor;
      return fits(value, here, isAbout) || (fact.unit !== unit && isRounded(value, here) && isNear(value, here));
    })));
  }
  if (kind === "clock") return figure.times.every((time) => of("clock").some((fact) => fact.times.some((known) => isTime(time, known)))) || (figure.value !== undefined && valuesOf(facts, FROM.number).includes(figure.value));
  if (kind === "date") {
    const known = of("date").flatMap(({ dates }) => dates);
    return figure.dates.every((date) => [date, date.orElse].some((one) => one && known.some((other) => isDate(one, other) && (figure.weekday === undefined || !other.year || weekdayOf(other) === figure.weekday))));
  }
  if (kind === "weekday") return of(kind).some(({ weekday }) => weekday === figure.weekday);
  if (kind === "share") return of(kind).some(({ key }) => key === figure.key) || (values.length > 0 && values.every((value) => valuesOf(facts, FROM.number).some((known) => isSame(value, known))));
  if (kind === "phone") return of(kind).some(({ text }) => digits(text) === digits(figure.text));
  if (kind === "link") return of(kind).some(({ text }) => address(text).startsWith(address(figure.text)));
  if (kind === "percent" && values.every((value) => valuesOf(facts, FROM.percent).some((known) => known > 0 && known < 1 && isSame(value, known * 100)))) return true;
  return some(FROM[kind]);
}

const MOST_NAMED = 4;
const wordsOf = (text) => new Set(text.toLowerCase().match(/\p{L}{3,}/gu));
const isNamed = ({ names = [] }, said) => names.some((name) => [...said].some((word) => word.startsWith(name) || (name.length > 3 && name.startsWith(word))));

/**
 * Whether an amount is a sum of prices, such as "£18.45 with delivery": of things that are named there, as often as a
 * number there says, and with the amounts that stand there already.
 */
function isCounted(value, { prices, words, times, said }) {
  const named = [...new Set(prices.filter((price) => isNamed(price, words)).flatMap(({ values }) => values))];
  if (named.length > MOST_NAMED) return false;
  const sums = named.reduce((all, price) => all.flatMap((sum) => [0, 1, ...times].map((often) => sum + often * price)), [0]);
  return sums.some((sum) => (sum > 0 && isSame(sum, value)) || said.some((other) => (sum > 0 || other !== value) && (isSame(sum + other, value) || isSame(Math.abs(sum - other), value))));
}

const startOfSentence = (text, at) => Math.max(0, ...[...text.slice(0, at).matchAll(/[.!?…]\s+|\n/g)].map(({ 0: end, index }) => index + end.length));
const sentenceAt = (text, at) => { const from = startOfSentence(text, at), end = text.slice(at).search(/[.!?…](?:\s|$)|\n/); return text.slice(from, end < 0 ? text.length : at + end); };

/**
 * Checks what an AI wrote.
 *
 * :param text: the AI's words
 * :param results: a list of what your tools returned in this chat: objects, lists or texts, just as they are
 * :param visitor: what the visitor wrote. What they said may be said again
 * :param told: other things that are true, such as the text of your page or what you told the AI
 * :return: the text in parts: { type: "text", text } and { type: "struck", text, why }
 */
export function check(text, { results = [], visitor = "", told = "" } = {}) {
  const facts = factsIn([...[results].flat(), told]).slice(1); // without the number of these arguments
  const theirs = factsIn(visitor), figures = figuresIn(text);
  const isTheirs = (figure) => isGiven(figure, theirs, false) && (!["money", "percent"].includes(figure.kind) || TO_THEM.test(sentenceAt(text, figure.start)));
  const isOpen = ({ isTalk, start, ...figure }) => !isTalk && !isGiven(figure, facts, ABOUT.test(text.slice(0, start))) && !isTheirs({ start, ...figure });
  let struck = figures.filter(isOpen);

  // A sum of prices needs no source of its own. What was counted once may be part of the next sum.
  const prices = facts.filter(({ kind }) => kind === "money"), numbers = (list) => valuesOf(list, ["number", "count"]).filter((value) => Number.isInteger(value) && value > 1);
  for (let before = 0; before !== struck.length;) {
    before = struck.length;
    const said = [...valuesOf(figures.filter((figure) => !struck.includes(figure)), ["money"]), ...valuesOf(theirs, ["money"])];
    struck = struck.filter((figure) => {
      if (figure.kind !== "money") return true;
      const sentence = sentenceAt(text, figure.start), times = [...new Set([...numbers(figuresIn(sentence)), ...numbers(theirs)])];
      return !figure.values.every((value) => [sentence, text].some((where) => isCounted(value, { prices, said, times, words: wordsOf(where) })));
    });
  }

  const parts = [];
  let from = 0;
  for (const { start, end, kind } of struck) {
    if (start > from) parts.push({ type: "text", text: text.slice(from, start) });
    parts.push({ type: "struck", text: text.slice(start, end), why: WHY[kind] });
    from = end;
  }
  if (from < text.length) parts.push({ type: "text", text: text.slice(from) });
  return parts;
}

// Stands between what an AI wrote and your page. Every figure that none of your tools has given is struck out.
//
//   check("The mug is £11.99, and 3 are left.", { results: [{ price: 14.5, left: 3 }] })
//   → [{ type: "text", text: "The mug is " }, { type: "struck", text: "£11.99", why: "a price without a source" },
//      { type: "text", text: ", and 3 are left." }]
//
// Set each part as text, never as HTML.

import { factsIn, PLACES, weekdayOf, wordsOf } from "./facts.js";
import { figuresIn, UNITS } from "./figures.js";
import { areOfTwo, fits, isSameWord, isWorkedOut, namedBy } from "./sums.js";
import { whyIn } from "./words.js";

const ABOUT = new RegExp(`(?:^|[\\s(])(?:${[
  "about|around|roughly|nearly|almost|approximately|approx\\.?|circa|ca\\.?|some|over|under|(?:more|less) than|just before|just after",
  "etwa|rund|ungefähr|fast|knappe?|gute?|gegen|über|unter|(?:mehr|weniger) als|environ|presque|près de|vers|(?:plus|moins) de|à peine|unos|unas|casi|cerca de|sobre|hacia|(?:más|menos) de|quasi|verso|intorno a|(?:più|meno) di",
  "quase|około|prawie|aproximativ|aproape|yaklaşık",
].join("|")})\\s+(?:las?\\s+|le\\s+)?$|[~≈]\\s?$`, "iu");
// Their own budget may be said again as theirs. "Is it £10?" is no reason to say that it is.
const TO_THEM = /(?<!\p{L})(?:you|your|yours|budget|with|under|below|within|up to|usted|su|sus|tu|tus|tú|te|os|vuestr\p{L}*|vous|votre|vos|ihr|ihre[nmr]?|ihnen|sie|du|dir|dich|dein\p{L}*|euch|eu(?:er|re)\p{L}*|lei|suo|sua|suoi|ti|tuo\p{L}*|vi|vostr\p{L}*|seu|você|twój|pan|pani|dumneavoastră|siz\p{L}*)(?!\p{L})/iu;
// The tools say when it is open. On which days it is closed follows from that.
const CLOSED = /(?<!\p{L})(?:closed|shut|not|no|except|\p{L}+n['’]t|day off|geschlossen|zu|ruhetag\p{L}*|kein\p{L}*|nicht|außer|fermé\p{L}*|repos|sauf|pas|cerra\p{L}*|descans\p{L}*|excepto|chius\p{L}*|riposo|tranne|fechad\p{L}*|zamknięt\p{L}*|nieczynn\p{L}*|închis\p{L}*|kapalı)(?!\p{L})/iu;

const OWNED = ["money", "count", "size", "clock", "weekday", "date", "time", "rating"];
const OF_THIS = /^\s+(?:for|of|für|pour|de|para|per|di)\s[^,.;:!?\n]*|^(?:\s+[\p{L}'’-]+){1,4}/u; // "£32 for the mug", "3 mugs are left"
const AND_THIS = /^[\s,]*(?:(?:and|or|to|und|oder|bis|et|ou|à|y|o|a|e|[-–/])\s*)?(?:on|at|am|um|le|el|il|the)?\s*$/iu;
const OTHERS = /(?<!\p{L})(?:others?|another|else|instead|but|than|rather|ander\p{L}*|sonst|statt|aber|autres?|sinon|mais|otr[oa]s?|pero|altr[oaie]|invece|ma)(?!\p{L})/iu;

// Any of these gives a number that says no more. A size or a price does so too: "size 38".
const NUMBERS = ["number", "any", "money", "percent", "count", "rating", "size", "time", "label", "length", "address"];
const digits = (text) => text.replace(/\P{Nd}/gu, "").slice(-9);
const address = (text) => text.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/.,;:!?]+$/, "");
const isTime = (said, known) => said.at === known.at || (!(said.isSure && known.isSure) && (said.at - known.at) % 720 === 0); // "at 7" may be 19:00
const isDate = (said, known) => said.day === known.day && ["month", "year"].every((part) => said[part] === null || known[part] === null || said[part] === known[part]);

/**
 * The facts that may stand behind a figure of this kind. A number whose name we don't know, such as "portions", is no
 * price. It may be one when no tool marks its prices, when it has a decimal point, or when the sentence says its name.
 */
function sourcesOf(kind, facts, { words, isPlain }) {
  const own = facts.filter((fact) => fact.kind === kind), isOnlyWay = kind === "money" && !own.length;
  const isMeant = (fact) => isOnlyWay || (kind === "money" && !Number.isInteger(fact.values[0])) || fact.own.some((name) => words.some((word) => isSameWord(word, name)));
  return [...own, ...facts.filter((fact) => fact.kind === "any" || (fact.kind === "number" && isMeant(fact)) || (isPlain && fact.kind === "length"))];
}

/** Whether the tools have given this figure, as it is or in another unit. */
function isGiven(figure, facts, { words, isAbout, isPlain }) {
  if (figure.or && isGiven(figure.or, facts, { words, isAbout })) return true;
  const { kind, values = [], unit } = figure, of = (wanted) => facts.filter((fact) => fact.kind === wanted);
  const isOneOf = (value, list) => list.some((known) => known.values.some((one) => fits(value, one, isAbout)));
  if (kind === "clock") return figure.times.every((time) => of("clock").some((fact) => fact.times.some((known) => isTime(time, known))));
  if (kind === "date") return figure.dates.every((date) => [date, date.orElse].some((one) => one && of("date").some(({ dates: [known] }) => isDate(one, known) && (figure.weekday === undefined || !known.year || weekdayOf(known) === figure.weekday))));
  if (kind === "weekday") return of(kind).some(({ weekday }) => weekday === figure.weekday);
  if (kind === "phone") return of(kind).some(({ text }) => digits(text) === digits(figure.text));
  if (kind === "link") return of(kind).some(({ text }) => address(text).startsWith(address(figure.text)));
  if (kind === "code") return of("text").some(({ text }) => text.includes(figure.text.toLowerCase()));
  if (kind === "address") return isGiven({ kind: "number", values }, facts, {}) && of("text").some(({ text }) => text.includes(figure.street.toLowerCase()));
  if (kind === "number" || kind === "share") return of(kind).some(({ key }) => key && key === figure.key) || (values.length > 0 && values.every((value) => isOneOf(value, facts.filter((fact) => NUMBERS.includes(fact.kind)))));
  const sources = sourcesOf(kind, facts, { words, isPlain });
  if (kind === "percent" && values.every((value) => sources.some(({ values: [known] }) => known > 0 && known < 1 && fits(value, known * 100, isAbout)))) return true; // 0.2 is 20%
  if (!unit) return values.every((value) => isOneOf(value, sources));
  const [base, factor] = UNITS[unit], isHere = (fact) => !fact.unit || UNITS[fact.unit][0] === base;
  const known = sources.filter(isHere).flatMap((fact) => fact.values.map((value) => ({ value: fact.unit ? (value * UNITS[fact.unit][1]) / factor : value, isOther: Boolean(fact.unit) && fact.unit !== unit })));
  // "In a few days" is right for 2 to 4 days. "11 inches" is right for 28 cm, but "a week" is not for 4 days.
  return values.every((value) => known.some((one) => (value === "few" ? one.value >= 2 && one.value < 10 : fits(value, one.value, isAbout) || (one.isOther && fits(value, one.value, true) && Math.round(one.value) === value))));
}

/** A tool that has 1450 and 895 as prices, and none below 100 or with a decimal point, may mean £14.50 and £8.95. */
function inPounds(facts) {
  const mayBeInCoins = facts.every(({ kind, values }) => kind !== "money" || values.every((value) => value === 0 || (value >= 100 && Number.isInteger(value))));
  return facts.flatMap((fact) => (fact.kind !== "coins" ? [fact] : mayBeInCoins ? [{ ...fact, kind: "money" }] : []));
}

const startOf = (text, at) => Math.max(0, ...[...text.slice(0, at).matchAll(/[.!?…]\s+|\n/g)].map(({ 0: end, index }) => index + end.length));
const sentenceAt = (text, at) => { const end = text.slice(at).search(/[.!?…](?:\s|$)|\n/); return text.slice(startOf(text, at), end < 0 ? text.length : at + end); };

/**
 * Checks what an AI wrote.
 *
 * :param text: the AI's words
 * :param results: a list of what your tools returned in this chat: objects, lists or texts, just as they are
 * :param visitor: what the visitor wrote. What they said may be said again
 * :param told: other things that are true, such as the text of your page or what you told the AI
 * :param language: of the reasons, such as "de". They are there in English, German, French, Spanish and Italian
 * :return: the text in parts: { type: "text", text } and { type: "struck", text, why }
 */
export function check(text, { results = [], visitor = "", told = "", language = "en" } = {}) {
  // "In three sentences" in what the AI was told is no number that anything has.
  const facts = [...[results].flat().flatMap((one) => inPounds(factsIn(one))), ...factsIn(told).filter(({ kind }) => kind !== "any")];
  const theirs = factsIn(visitor), hasCounts = facts.some(({ kind }) => kind === "count");
  const figures = figuresIn(text).map((figure) => {
    const sentence = sentenceAt(text, figure.start), next = wordsOf(/^(?:\s+\p{L}+){1,2}/u.exec(text.slice(figure.end))?.[0] ?? "");
    // "7 places" is a claim once a tool counts places.
    const isCount = hasCounts && figure.kind === "number" && figure.isTalk && figure.values[0] > 1 && next.some((word) => PLACES.has(word));
    return { ...figure, sentence, words: wordsOf(sentence), isAbout: ABOUT.test(text.slice(0, figure.start)), isToThem: TO_THEM.test(sentence), ...(isCount && { isTalk: false, kind: "count", isPlain: true }) };
  });
  const isTheirs = (figure) => (figure.isPlain || !["count", "rating"].includes(figure.kind)) && (!["money", "percent"].includes(figure.kind) || figure.isToThem) && isGiven(figure, theirs, figure);
  const isClosed = ({ kind, sentence }) => kind === "weekday" && facts.some((fact) => fact.kind === kind) && CLOSED.test(sentence);
  // "The mug is £32", when that is the price of the vase in the same list. Only the first price after a name belongs to it for sure.
  const isOfAnother = (figure) => {
    const { kind, start, end, sentence } = figure, before = text.slice(startOf(text, start), start), after = OF_THIS.exec(text.slice(end))?.[0] ?? "";
    const last = figures.findLast((one) => one.kind === kind && one.sentence === sentence && one.end <= start);
    if (!OWNED.includes(kind) || OTHERS.test(before) || (last && !AND_THIS.test(text.slice(last.end, start)))) return false;
    const own = namedBy(wordsOf(`${before} ${after}`), facts.filter((fact) => fact.kind === kind), true);
    if (!own.length || isGiven(figure, [...own, ...facts.filter((fact) => fact.kind === "length")], figure)) return false;
    const givers = facts.filter((fact) => isGiven(figure, [fact], figure));
    return givers.length > 0 && givers.every((giver) => own.some((one) => areOfTwo(one, giver)));
  };
  let struck = figures.filter((figure) => !figure.isTalk && (!isGiven(figure, facts, figure) || isOfAnother(figure)) && !isTheirs(figure) && !isClosed(figure));

  // What the AI has worked out needs no source of its own. One result may be part of the next one.
  const everywhere = [wordsOf(text), wordsOf(`${text} ${visitor}`)]; // "That is £18.45 with delivery": the mug may be named in another sentence, or only by the visitor
  for (let before = 0; before !== struck.length;) {
    before = struck.length;
    const said = figures.filter((figure) => !struck.includes(figure));
    struck = struck.filter((figure) => ![figure.words, ...everywhere].some((words) => [figure, figure.or].some((one) => one && isWorkedOut({ ...figure, ...one }, { facts, said, theirs, words }))));
  }

  const parts = [];
  let from = 0;
  for (const { start, end, kind } of struck) {
    if (start > from) parts.push({ type: "text", text: text.slice(from, start) });
    parts.push({ type: "struck", text: text.slice(start, end), why: whyIn(language, kind) });
    from = end;
  }
  if (from < text.length) parts.push({ type: "text", text: text.slice(from) });
  return parts;
}

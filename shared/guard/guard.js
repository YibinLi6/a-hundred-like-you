// Stands between a model's words and the page. It puts checked facts where the model wrote
// a reference, puts the visitor's real words where it quoted them, strikes the figures, times
// and patients' stories it made up, and hands the page plain parts.
// The page sets each part as text, never as HTML.

import { sentencesOf } from "../agents/caption.js";
import { callsIn } from "../agents/help.js";
import { plain } from "../agents/phrases.js";
import { fold } from "../agents/quotes.js";
import { findAboutUs } from "./about-us.js";
import { advises, makeRules as makeRulesOnAdvice } from "./advice.js";
import { isAskedFor } from "./asked-or-told.js";
import { findShares, makeRules } from "./in-words.js";
import { findJudgements, isACall } from "./judgements.js";
import { HOW_OLD, SAYS_WHOSE, THEIR_DATES } from "./languages.js";
import { findNumbers, findTimes, lengthOf, TIMES_IN_PIECES, valuesIn, without } from "./numerals.js";
import { plainText } from "./plain-text.js";
import { quotesIn, settleQuotes } from "./quoted.js";
import { DIGITS, inDigits, START, valueOf } from "./numbers.js";
import { asRead, GAP, referencesIn, splitReferences } from "./references.js";
import { isYes } from "./stated.js";
import { findStatistics, merged, STATISTICS_IN_PIECES } from "./statistics.js";
import { isLong, saysOf } from "./their-figure.js";
import { findStories } from "./stories.js";

export { leavesAlone } from "./alone.js";
export { hasTheSameNumbers } from "./numerals.js";
export { completeSentences, plainText } from "./plain-text.js";

/** Why something was struck, by its kind. */
export const WHY = {
  percent: "a percentage without a source",
  share: "a share without a source",
  count: "a number of people without a source",
  odds: "odds without a source",
  number: "a number without a source",
  time: "a time without a source",
  link: "a web address nobody checked",
  phone: "a phone number nobody checked",
  story: "a story nobody told this page",
  source: "a study or an expert without a source",
  word: "the word of a hospital or a doctor without a source",
  risk: "a claim about risk without a source",
  care: "advice on a medicine, a wound or the first days without a source",
  personal: "something about your data that no AI can know",
  calm: "a sign called harmless without a source",
  likely: "a chance without a source",
  praise: "praise or blame without a source",
  compare: "a comparison without a source",
  us: "something about this page that isn't true",
};

const LINK =
  /(?:https?:\/\/|www\.)[^\s<>()[\]]+|(?<![\p{L}\p{N}@])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu;
// "nhs.uk/knee". The ending has small letters, or a missing space would make an address: "your knee.It is better".
// Our own pages name another website by its address while it has no name: "wbavon.github.io did not answer".
const BARE_LINK =
  /(?<![\p{L}\p{N}@./-])(?:[\p{L}\p{N}-]{2,}\.)+(?:com|org|net|info|gov|edu|eu|uk|de|es|fr|it|pl|pt|ro|tr|cn|(?<!\.github\.)io|co|app|dev|biz|xyz|site|online|website|shop|store|click|health|care|clinic|ly|gl|gg|cc|tv|ai|nhs|ca|au|nl|ch|ie|ru)(?![\p{L}\p{N}-])(?:\/[^\s<>()[\]]*)?/gu;
const PHONE = /(?<![\p{L}\p{N}])(?:\+\d{1,3}|0)[\d\s().-]{8,16}\d(?![\p{L}\p{N}])/gu;
const PART_OF = new RegExp(
  `${START}${DIGITS}\\s*(?:in|out\\s+of|of|/|de\\s+cada|sur|von|su|em\\s+cada|na|din)\\s*$`,
  "u",
);
// "9[count:knee-kneel]" would show another figure, and "9 [count:knee-kneel]" says nothing that anybody has counted. But
// "1. [count:knee-kneel] of 100" is the first line of a list, and all our figures are out of a hundred.
const NEXT_TO_OURS = {
  before: /\p{N}[\p{N}.,]*[-–—]?$|(?<![\p{N}.,])(?!100\s)\p{N}{1,3}(?=\s+$)/u,
  after: /^[-–—]?[.,]?\p{N}+|(?<=^\s+)(?!100(?!\p{N}))\p{N}{1,3}(?![\p{N}.,]*\p{N})/u,
};
const IN_PIECES = new RegExp(`(\\p{N}[\\p{N}.,]*\\s*)${GAP}\\s*(?=(\\p{N}[\\p{N}.,]*))`, "gu"); // "8[x]5"
const isPartOf = (text) => {
  const { text: read, place } = inDigits(text);
  const match = PART_OF.exec(read);
  return match && { start: place(match.index, match.index + 1).start, end: text.length, kind: "share" };
};
const BARE_CARD = /(?<![\p{L}\p{N}:-])[EH]\d{2}(?![\p{L}\p{N}:-])/gu;
const WRONG_WHOLE =
  /^\s*(?:(?:in|out\s+of|of|de\s+cada|sur|von|su|em\s+cada|na)\s+|\/\s*)(?:every\s+)?(?!100(?!\d)|a\s+hundred|one\s+hundred|cien|cent|hundert|cento|cem|sto)(?:\d+|ten|twenty|five|diez|dix|zehn|dieci|dez|dziesięć)(?![\p{L}\p{N}])/iu;

const has = (refs, ref) => {
  if (!refs) return false;
  if (refs instanceof Map || refs instanceof Set) return refs.has(ref);
  if (Array.isArray(refs)) return refs.some((item) => (item?.ref ?? item) === ref);
  return Object.hasOwn(refs, ref);
};
const valueFor = (numbers, ref) => (numbers instanceof Map ? numbers.get(ref) : numbers?.[ref]);

const shown = (text) => text.replaceAll(GAP, " ");
const digitsOf = (text) => text.replace(/\D/g, "");
// What reads a text for the guard, one after the other. Each finds something else.
const READERS = [findStatistics, findShares, findStories, findJudgements, findAboutUs];
const madeUp = (text) => READERS.flatMap((find) => find(text));

// The second one has signs like those that many models write with. For them a browser makes every pattern once more.
const TO_PRACTISE = [
  "You can drive again after about 6 weeks, and 9 out of 10 people do.",
  "It’s 95% after 3 months – walk 500 metres, and ask your surgeon about help.",
];
let isPractised = false;
/**
 * Makes what it takes to read an answer in the languages that are here, one long pattern with each step. All together keep
 * a slow phone busy for seconds, so whoever fetches the guard does this ahead, with breaks for the page.
 */
export function* practise() {
  yield* makeRules();
  yield* makeRulesOnAdvice();
  if (isPractised) return;
  for (const text of TO_PRACTISE)
    for (const read of [...STATISTICS_IN_PIECES, ...TIMES_IN_PIECES, ...READERS, advises, guard]) {
      read(text);
      yield;
    }
  isPractised = true;
}

// What the visitor may read back because they wrote it first.
function visitorsOwn(visitorText) {
  const text = String(visitorText ?? "");
  // "My surgeon says I can't kneel, is that so?" tells what the surgeon said although it asks.
  const words = findStories(text.replace(/[?？]/g, ".")).filter(({ kind }) => kind === "word");
  const keys = new Set([...madeUp(text), ...words].map((item) => item.key));
  const digits = digitsOf(text);
  const whole = plain(text);
  // They may have asked about their mother: "Can my mum kneel again?" tells no story, but is theirs.
  const isIn = (key) => key.startsWith("story:") && ` ${whole} `.includes(` ${key.slice("story:".length)} `);
  // "Can I drive after 9 days?" asks about a time, and "I had it 10 days ago" tells one. Whoever does both has told it.
  const lengthsOf = ({ unit, values }) => values.map((value) => lengthOf(value, unit)).join();
  const isAskedAt = (time) =>
    !IS_THEIR_DATE(text, time) &&
    !isAge(text, time) &&
    isAskedFor(sentenceAt(text, time), IS_ASKED.test(text.slice(time.end)));
  const [asked, told] = [true, false].map(
    (isAsked) =>
      new Set(
        findTimes(text)
          .filter((time) => isAskedAt(time) === isAsked)
          .map(lengthsOf),
      ),
  );
  return {
    ...sourcesOf([], { typed: text, isOurs: false }),
    said: (key) => keys.has(key) || isIn(key),
    heard: words.some(({ isHeard }) => isHeard),
    asks: (item) => Boolean(item.unit) && asked.has(lengthsOf(item)) && !told.has(lengthsOf(item)),
    link: (link) => text.includes(link),
    phone: (phone) => digits.includes(digitsOf(phone)),
  };
}

// The people behind all our figures were asked about six months after the operation.
const OUR_TIME = lengthOf(6, "month");
const keysIn = (text) => findStatistics(text).map((item) => item.key);

const NEEDS_A_CARD = new Set(["source", "word", "risk", "care", "likely", "compare"]);

// The cards a text names as its source, and what is written on one.
const cardsIn = (text, cards) =>
  referencesIn(text)
    .filter(({ kind, ref }) => kind === "card" && has(cards, ref))
    .map(({ ref }) => (cards instanceof Map && cards.get(ref)) || {});
const textsOn = ({ title, when, says, appliesTo, limits }) =>
  [title, when, says, appliesTo, limits].map((text) => String(text ?? ""));

// The numbers and times in a text. A share is no number to do anything with: "81 of 100 could" doesn't make "81 could" true.
function figuresIn(text) {
  const rest = without(findStatistics(text), text);
  return {
    values: valuesIn(rest),
    times: new Set(findTimes(rest).flatMap(({ unit, values }) => values.map((value) => lengthOf(value, unit)))),
  };
}
// "After 1 to 3 days with a new hip, and 1 to 4 with a new knee" has 4 days in it, too. Our cards are written in English.
const inFull = (text) =>
  text
    .replace(/right angle/g, "90 degrees")
    .replace(/every hour/g, "every 1 hour")
    .replace(/\ba (minute|day|week|month) or two\b/g, "1 or 2 $1s")
    .replace(/\b(\d+ (day|week|month|year)s?\b[^.]*? \d)(?= (?:after|for|with) |\.)/g, "$1 $2s");
const figuresOn = (card) => figuresIn(textsOn(card).map(inFull).join("\n"));

// Where a figure may come from: the cards that are named as its source, and what the page told the model to say. (The
// visitor's own words are read in the same way.) Of a share only the title of a named card may be told again, in any language.
function sourcesOf(named, { typed = "", told = "", isOurs = true, isCited = false }) {
  const figures = [...named.map(figuresOn), figuresIn(typed), figuresIn(told)];
  const has = (kind, key) => figures.some((one) => one[kind].has(key));
  const keys = new Set(named.flatMap(({ title }) => keysIn(title ?? "")));
  const isUnread = named.some(({ title }) => !title); // a card whose text is not at hand
  const toldOf = new Set(named.length ? [] : madeUp(told).map(({ key }) => key));
  return {
    isCited,
    says: ({ kind, key }) => keys.has(key) || (NEEDS_A_CARD.has(kind) && (named.length > 0 || toldOf.has(key))),
    number: ({ value }) => has("values", value),
    time: ({ unit, values }) =>
      isUnread ||
      values.every((value) => {
        const long = lengthOf(value, unit);
        return (
          has("times", long) || (isOurs && long === OUR_TIME) || (!isCited && unit === "year" && has("values", value))
        ); // "I'm 72" are years, too
      }),
  };
}

// The sources for each place in a text. A sentence that names a card has the figures of that card, and those of the page
// only if one of our own counts stands in it, too. Or "The NHS says you can drive after 3 months [H19]" would stand
// because another card has them.
function sourcesIn(text, { cards, told }) {
  const anywhere = sourcesOf(cardsIn(text, cards), { told });
  let from = 0;
  const sentences = sentencesOf(text).map((sentence) => {
    const named = cardsIn(sentence, cards),
      isOurs = referencesIn(sentence).some(({ kind }) => kind !== "card");
    from = text.indexOf(sentence, from) + sentence.length;
    return {
      end: from,
      sources: named.length ? sourcesOf(named, { told: isOurs ? told : "", isOurs, isCited: true }) : anywhere,
    };
  });
  return (place) => sentences.find(({ end }) => place < end)?.sources ?? anywhere;
}

// Titles of cards and names of questions stand as the page wrote them, with the figures in them.
function placesOfNames(text, names) {
  const { text: read, at } = fold(text);
  return names.flatMap((name) => {
    const { text: wanted } = fold(name);
    const from = wanted ? ` ${read} `.indexOf(` ${wanted} `) : -1;
    return from < 0 ? [] : [{ start: at[from], end: at[from + wanted.length - 1] + 1 }];
  });
}

// A card's reference stands before the full stop of its sentence: "… about 3 months [H24]."
const withoutReferences = (text) =>
  splitReferences(text)
    .map((piece) => piece.text ?? "")
    .join("")
    .replace(/\s+(?=[.!?…])/gu, "");

// A sentence of the page, or of a card the text names, stands as it is, or it would say something
// else with a part of it struck. These are its pieces between the references.
function toldWhole(text, told) {
  const sentences = sentencesOf(plainText(String(told ?? ""))).filter((sentence) => text.includes(sentence));
  return sentences.flatMap(splitReferences).flatMap((piece) => (piece.text?.trim().length > 12 ? [piece.text] : []));
}

// What takes the rest of its sentence along when it is struck.
const TAKES_ALONG = new Set([
  "calm",
  "odds",
  "likely",
  "praise",
  "compare",
  "story",
  "source",
  "word",
  "risk",
  "care",
  "personal",
  "us",
]);

// A call for help is never crossed out with it: "That is normal, but call 111 to be sure." Only
// what keeps somebody from calling is: "No need to call 111."
function withoutCalls(item, text, all) {
  if (!TAKES_ALONG.has(item.kind)) return [item];
  const calls = item.kind === "calm" ? all.filter(({ start, end }) => isACall(text.slice(start, end))) : all;
  const cut = (pieces, call) =>
    pieces.flatMap(({ start, end }) =>
      end <= call.start || call.end <= start
        ? [{ start, end }]
        : [
            { start, end: call.start },
            { start: call.end, end },
          ],
    );
  return calls
    .reduce(cut, [item])
    .filter(({ start, end }) => /[\p{L}\p{N}]/u.test(text.slice(start, end)))
    .map((piece) => ({ ...item, ...piece }));
}

const TO_THE_START = /[^.!?…。！？\n]*$/u;
const TO_THE_END = /^[^.!?…。！？\n]*/u;
const [IS_THEIR_DATE, IS_AGE] = [THEIR_DATES, HOW_OLD].map(({ before, after }) => {
  const [ends, starts] = [
    new RegExp(`(?<!\\p{L})(?:${before.join("|")})$`, "u"),
    new RegExp(`^(?:${after.join("|")})(?!\\p{Script=Latin})`, "u"),
  ];
  return (text, { start, end }) =>
    ends.test(fold(text.slice(0, start)).text) || starts.test(fold(text.slice(end)).text);
});

// "9 days? Of course!"
const isAnsweredYes = (text, { end }) => isYes(/^[^.!?…。！？\n]*[?？]\s*([^.!?…。！？\n]*)/u.exec(text.slice(end))[1]);

// The sentence around a place in a text, and the place in it.
function sentenceAt(text, { start, end }) {
  const before = TO_THE_START.exec(text.slice(0, start))[0];
  return {
    sentence: before + text.slice(start, end) + TO_THE_END.exec(text.slice(end))[0],
    start: before.length,
    end: before.length + end - start,
  };
}

// "95% of women can kneel" is no fact because the visitor wrote it. Their number may only
// stand as theirs: in quotation marks, or in a sentence that says who said it.
// What was found can reach to the end of its sentence, so past the quotation mark there may be a full stop.
const isQuoted = (text, { start, end }) =>
  quotesIn(text).some(
    (quote) => quote.start < start && start < quote.end && !/[\p{L}\p{N}]/u.test(text.slice(quote.end, end)),
  );
const isGivenAsTheirs = (text, item) =>
  isQuoted(text, item) || SAYS_WHOSE.test(fold(sentenceAt(text, item).sentence).text);

const isAge = (text, item) =>
  (item.unit === "year" || !(item.unit || item.isEveryday)) &&
  (IS_AGE(text, item) || /岁|歲|yaş/.test(text.slice(item.start, item.end)));

// "Driving is fine after 9 days" makes a fact of a time that only the visitor has named, with a card beside it or
// without. In a sentence with a card, or with a claim that has to go, it may only stand as theirs. And so it is with a
// time that they have only asked about, where a verb states something of it: "9 days is normal", whatever the word is.
function isMadeAFact(text, item, sources, claims, isAskedFor) {
  if (isAge(text, item) || isQuoted(text, item)) return false;
  const { sentence, ...place } = sentenceAt(text, item),
    from = item.start - place.start;
  const card = sources.isCited && sources,
    says = saysOf(sentence, { ...item, ...place }, card);
  const isInAClaim = card || claims.some(({ start, end }) => start < from + sentence.length && from < end);
  return (
    says === "fine" ||
    (says !== "theirs" && (isInAClaim || (isAskedFor && says === "stated")) && !IS_THEIR_DATE(text, item))
  );
}

const IS_ASKED = /^[^.!?…。！？\n]*[?？]/u; // "Can I drive after 6 weeks?" and "Is it safe?" claim nothing

const ENDS = /[.!?…。！？\n]/u;

// "Fewer than 1 of 100 people", at the start of a sentence.
const startsSentence = (parts) => !parts.length || /[.!?…]["”»]?\s+$/u.test(parts.at(-1).text ?? "");
const withCapital = (value) => (typeof value === "string" ? value.charAt(0).toUpperCase() + value.slice(1) : value);

// beside: whether a figure of the page stands right before these words, or right after them.
// sourcesAt: the sources for a place in these words.
function strikes(whole, names, own, sourcesAt, beside) {
  const text = without(placesOfNames(whole, names), whole);
  const found = madeUp(text);
  const isAsked = ({ end }) => IS_ASKED.test(text.slice(end));
  // "[count:knee-bleeding] of 100 people had bleeding" says what was counted.
  const isCounted = ({ start, end, isTopic }) =>
    isTopic && ((beside.before && !ENDS.test(text.slice(0, start))) || (beside.after && !ENDS.test(text.slice(end))));
  // What their own surgeon said may be said again. In another language only the sentence shows whose it is.
  const isTheirs = (item) =>
    (item.isHeard && own.said(item.key)) ||
    ((own.said(item.key) || (item.isHeard && own.heard)) && isGivenAsTheirs(text, item));
  const mayStand = (item) =>
    (item.isOfHospital && own.hasHospital) ||
    sourcesAt(item.start).says(item) ||
    isCounted(item) ||
    (NEEDS_A_CARD.has(item.kind) && isAsked(item)) ||
    isTheirs(item);
  const claims = found.filter((item) => !mayStand(item)),
    struck = [...claims];
  // "95" in "You wrote 95%" is no other number. But "The NHS says you can drive after 9 days" has a time in it.
  const rest = without(
    found.filter(({ kind }) => !NEEDS_A_CARD.has(kind)),
    text,
  );
  const isWrong = (kind, item) => {
    const { isCited, [kind]: isGiven } = sourcesAt(item.start);
    if (isGiven(item)) return false;
    if (own[kind](item))
      return isAsked(item)
        ? isLong(item) && own.asks(item) && isAnsweredYes(text, item)
        : isMadeAFact(text, item, sourcesAt(item.start), claims, isLong(item) && own.asks(item));
    return isCited || !(item.isEveryday || (kind === "time" && isAsked(item)));
  };
  for (const time of findTimes(rest)) if (isWrong("time", time)) struck.push({ ...time, kind: "time" });
  for (const number of findNumbers(rest)) if (isWrong("number", number)) struck.push({ ...number, kind: "number" });
  for (const match of [...whole.matchAll(LINK), ...whole.matchAll(BARE_LINK)])
    if (!own.link(match[0])) struck.push({ start: match.index, end: match.index + match[0].length, kind: "link" });
  for (const match of whole.matchAll(PHONE))
    if (!own.phone(match[0])) struck.push({ start: match.index, end: match.index + match[0].length, kind: "phone" });
  const calls = callsIn(whole);
  return merged(struck.flatMap((item) => withoutCalls(item, whole, calls)));
}

/**
 * Turns a model's text into parts the page can show.
 *
 * data.numbers      what the page counted: { "count:knee-kneel": 14 } or a Map. A hospital's own
 *                   figure may be in it too: { "RRF:knee-kneel": 81 }
 * data.cards        the references the page can show: an array, a Set or a Map. With a Map from
 *                   references to cards, a figure in a sentence that names a card has to be on it
 * data.visitorText  everything the visitor typed; a statistic of theirs may be repeated as theirs, and a
 *                   time of theirs where nothing is said to be fine then
 * data.names        what stands as it is, with its figures and in quotation marks: the titles of
 *                   cards and the names of questions
 * data.told         what the page told the model to say. Its sentences stand as they are, like
 *                   those of a card with its reference, and its numbers may stand in others
 *                   that name no card
 *
 * Returns [{type:"unknown",ref}, {type:"text",text}, {type:"number",ref,value}, {type:"card",ref},
 *          {type:"struck",text,why}]. Those that are unknown come first, whatever place they had.
 */
export function guard(text, { numbers = {}, cards = [], visitorText = "", names = [], told = "" } = {}) {
  const refs = numbers instanceof Map ? [...numbers.keys()] : Object.keys(numbers ?? {});
  const own = { ...visitorsOwn(visitorText), hasHospital: refs.some((ref) => /^[A-Z\d]{3}:/.test(ref)) }; // "RRF:knee-kneel"
  const figureFor = ({ kind, ref }) => (kind === "card" ? null : (valueFor(numbers, ref) ?? null));
  const isKnown = (one) => figureFor(one) !== null || (one.kind !== "number" && has(cards, one.ref));
  const parts = [];
  const addText = (words) => {
    const piece = shown(words);
    if (!piece) return;
    const last = parts.at(-1);
    if (last?.type === "text") last.text += piece;
    else parts.push({ type: "text", text: piece });
  };
  const addReference = ({ kind, ref }) => {
    const value = figureFor({ kind, ref });
    if (parts.at(-1)?.type === "number") addText(" ");
    if (value === null) parts.push({ type: "card", ref });
    else parts.push({ type: "number", ref, value: startsSentence(parts) ? withCapital(value) : value });
  };
  // Cards are sometimes named without brackets. An unknown one is left as the text it is.
  const addWords = (piece) => {
    let from = 0;
    for (const match of piece.matchAll(BARE_CARD)) {
      if (!has(cards, match[0])) continue;
      addText(piece.slice(from, match.index));
      parts.push({ type: "card", ref: match[0] });
      from = match.index + match[0].length;
    }
    addText(piece.slice(from));
  };

  const { text: settled, left } = asRead(settleQuotes(plainText(text), { visitorText, names }), isKnown);
  const sourcesAt = sourcesIn(settled, { cards, told: String(told ?? "") });
  const onCards = cardsIn(settled, cards).flatMap(textsOn).join("\n");
  const whole = [
    ...names,
    ...toldWhole(settled, asRead(String(told ?? ""), isKnown).text),
    ...toldWhole(withoutReferences(settled), onCards),
  ];
  const pieces = splitReferences(settled).flatMap(({ refs, ...piece }) =>
    refs ? refs.map((one) => ({ ...piece, one, isFigure: figureFor(one) !== null })) : [piece],
  );
  // The figure of ours that comes next on this side of some words, whatever card stands between them.
  const nextOn = (i, step) => {
    let at = i + step;
    while (pieces[at] && !pieces[at].isFigure && (pieces[at].one || !pieces[at].text.trim())) at += step;
    return pieces[at]?.isFigure ? pieces[at].one : null;
  };
  for (const [i, piece] of pieces.entries()) {
    if (piece.one) {
      addReference(piece.one);
      continue;
    }
    let { text: rest, at } = piece;
    // The page's numbers are out of a hundred. "[count:...] in 10" would turn one into nonsense.
    const [ours, next] = [nextOn(i, -1), nextOn(i, 1)];
    const wrongWhole = ours && !ours.ref.startsWith("people:") && WRONG_WHOLE.exec(rest);
    if (wrongWhole) {
      parts.push({ type: "struck", text: wrongWhole[0], why: WHY.share });
      rest = rest.slice(wrongWhole[0].length);
      at += wrongWhole[0].length;
    }
    const found = strikes(rest, whole, own, (place) => sourcesAt(at + place), {
      before: ours !== null,
      after: next !== null,
    });
    const strike = (match) =>
      match && found.push({ start: match.index, end: match.index + match[0].length, kind: "number" });
    const isTheirAge = (match) => {
      const item = { start: match.index, end: match.index + match[0].length, value: valueOf(match[0]) };
      return own.number(item) && isAge(rest, item);
    };
    for (const [side, one] of Object.entries({ before: next, after: ours })) {
      const match = one && NEXT_TO_OURS[side].exec(rest);
      if (match && !isTheirAge(match)) strike(match);
    }
    for (const match of rest.matchAll(IN_PIECES)) {
      strike({ 0: match[1].trimEnd(), index: match.index });
      strike({ 0: match[2], index: match.index + match[0].length });
    }
    // Nor is it the group of a number the model made up: "5 in [count:...]".
    const partOf = next?.kind === "number" && isPartOf(rest);
    if (partOf) found.push(partOf);
    let from = 0;
    for (const { start, end, kind } of merged(found)) {
      addWords(rest.slice(from, start));
      parts.push({ type: "struck", text: shown(rest.slice(start, end)), why: WHY[kind] });
      from = end;
    }
    addWords(rest.slice(from));
  }
  return [...left.map((ref) => ({ type: "unknown", ref })), ...parts];
}

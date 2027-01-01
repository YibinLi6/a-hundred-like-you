// Stands between a model's words and the page. It puts checked facts where the model wrote
// a reference, puts the visitor's real words where it quoted them, strikes the figures, times
// and patients' stories it made up, and hands the page plain parts.
// The page sets each part as text, never as HTML.

import { sentencesOf } from "../agents/caption.js";
import { callsForHelp, callsIn } from "../agents/help.js";
import { inClauses, plain } from "../agents/phrases.js";
import { fold } from "../agents/quotes.js";
import { findAboutUs } from "./about-us.js";
import { advises, makeRules as makeRulesOnAdvice } from "./advice.js";
import { isAskedFor } from "./asked-or-told.js";
import { findShares, makeRules, rulesFor } from "./in-words.js";
import { besideOurs, stretchesOf } from "./figures-of-ours.js";
import { findJudgements, isACall } from "./judgements.js";
import { SAYS_WHOSE } from "./languages.js";
import { findHowGood, HOW_GOOD_IN_PIECES } from "./how-good.js";
import { findNumbers, findTimes, lengthOf, TIMES_IN_PIECES, valuesIn, without } from "./numerals.js";
import { plainText, withoutInnerStops } from "./plain-text.js";
import { quotesIn, settleQuotes } from "./quoted.js";
import { asRead, GAP, referencesIn, splitReferences } from "./references.js";
import { isYes } from "./stated.js";
import { findStatistics, merged, STATISTICS_IN_PIECES } from "./statistics.js";
import { isLong, saysOf } from "./their-figure.js";
import { isAge, isTheirDate, sentenceAt, theirNumbers } from "./their-number.js";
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
const BARE_CARD = /(?<![\p{L}\p{N}:-])[EH]\d{2}(?![\p{L}\p{N}:-])/gu;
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
const READERS = [
  findStatistics,
  findShares,
  ...[findStories, findJudgements, findAboutUs].map((find) => (text) => find(withoutInnerStops(text))),
];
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
    for (const read of [
      ...STATISTICS_IN_PIECES,
      ...TIMES_IN_PIECES,
      ...HOW_GOOD_IN_PIECES,
      ...READERS,
      advises,
      guard,
    ]) {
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
    !isTheirDate(text, time) &&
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
    ...theirNumbers(text),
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

// Where a figure may come from: the cards that are named as its source, and what the page told the model to say. Of a share only the title of a named card may be told again, in any language.
function sourcesOf(named, { told = "", isOurs = true, isCited = false }) {
  const figures = [...named.map(figuresOn), figuresIn(told)];
  const has = (kind, key) => figures.some((one) => one[kind].has(key));
  const keys = new Set(named.flatMap(({ title }) => keysIn(title ?? "")));
  const isUnread = named.some(({ title }) => !title); // a card whose text is not at hand
  const toldOf = new Set(named.length ? [] : madeUp(told).map(({ key }) => key));
  return {
    isCited,
    says: ({ kind, key }) => keys.has(key) || (NEEDS_A_CARD.has(kind) && (named.length > 0 || toldOf.has(key))),
    number: ({ value }) => has("values", value),
    time: ({ unit, values, ...place }, text) =>
      isUnread ||
      values.every((value) => {
        const long = lengthOf(value, unit);
        return (
          has("times", long) ||
          (isOurs && long === OUR_TIME) ||
          (!isCited && has("values", value) && text && isAge(text, { unit, ...place }))
        ); // "People aged 80 or over" are 80 years old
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
    const { text: wanted } = fold(name),
      places = [];
    for (let from = -1; wanted && (from = ` ${read} `.indexOf(` ${wanted} `, from + 1)) >= 0;)
      places.push({ start: at[from], end: at[from + wanted.length - 1] + 1 });
    return places;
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
// "111 doctors checked this page" calls nobody.
const countsSomebody = (clause) => {
  const [, next = ""] = /\d{3}\s+(\p{L}.*)/su.exec(clause) ?? [];
  return rulesFor(clause).some(({ judged }) => inClauses(next).search(judged.medic) === 0);
};
// Each clause that says so, and only its own part of "The NHS runs this page and you can call 111".
const callsOf = (text) =>
  callsIn(text)
    .flatMap(({ start, end }) => {
      const clause = text.slice(start, end),
        ands = [...clause.matchAll(new RegExp(rulesFor(clause).at(-1).and, "giu"))];
      return [...ands, { index: clause.length }].map(({ index }, i) => {
        const from = i ? ands[i - 1].index + ands[i - 1][0].length : 0;
        return { start: start + from, end: start + index };
      });
    })
    .filter(({ start, end }) => callsForHelp(text.slice(start, end)) && !countsSomebody(text.slice(start, end)));
function withoutCalls(item, text, every) {
  if (!TAKES_ALONG.has(item.kind)) return [item];
  const all = item.kind === "calm" ? every.filter(({ start, end }) => isACall(text.slice(start, end))) : every;
  const cut = (pieces, call) =>
    pieces.flatMap(({ start, end }) =>
      end <= call.start || call.end <= start
        ? [{ start, end }]
        : [
            { start, end: call.start },
            { start: call.end, end },
          ],
    );
  return all
    .reduce(cut, [item])
    .filter(({ start, end }) => /[\p{L}\p{N}]/u.test(text.slice(start, end)))
    .map((piece) => ({ ...item, ...piece }));
}

// "9 days? Of course!"
const isAnsweredYes = (text, { end }) => isYes(/^[^.!?…。！？\n]*[?？]\s*([^.!?…。！？\n]*)/u.exec(text.slice(end))[1]);

// "95% of women can kneel" is no fact because the visitor wrote it. Their number may only
// stand as theirs: in quotation marks, or in a sentence that says who said it.
// What was found can reach to the end of its sentence, so past the quotation mark there may be a full stop.
const isQuoted = (text, { start, end }) =>
  quotesIn(text).some(
    (quote) => quote.start < start && start < quote.end && !/[\p{L}\p{N}]/u.test(text.slice(quote.end, end)),
  );
const isGivenAsTheirs = (text, item) =>
  isQuoted(text, item) || SAYS_WHOSE.test(fold(sentenceAt(text, item).sentence).text);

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
    (says !== "theirs" && (isInAClaim || (isAskedFor && says === "stated")) && !isTheirDate(text, item))
  );
}

const IS_ASKED = /^[^.!?…。！？\n]*[?？]/u; // "Can I drive after 6 weeks?" and "Is it safe?" claim nothing

const ENDS = /[.!?…。！？\n]/u;

// "Fewer than 1 of 100 people", at the start of a sentence.
const startsSentence = (parts) => !parts.length || /[.!?…]["”»]?\s+$/u.test(parts.at(-1).text ?? "");
const withCapital = (value) => (typeof value === "string" ? value.charAt(0).toUpperCase() + value.slice(1) : value);

// beside: whether a figure of the page stands right before these words, or right after them, and `rest` is what the sentence
// goes on with after that.
// sourcesAt: the sources for a place in these words.
function strikes(whole, names, own, sourcesAt, beside) {
  const text = without(placesOfNames(whole, names), whole);
  const found = madeUp(text);
  const isAsked = ({ end }) => IS_ASKED.test(withoutInnerStops(text.slice(end) + beside.rest));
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
    if (isGiven(item, text)) return false;
    if (own[kind](item, text) || (isQuoted(text, item) && own.wrote(item)))
      return isAsked(item)
        ? isLong(item) && own.asks(item) && isAnsweredYes(text, item)
        : isMadeAFact(text, item, sourcesAt(item.start), claims, isLong(item) && own.asks(item));
    return isCited || !(item.isEveryday || (kind === "time" && isAsked(item)));
  };
  for (const time of findTimes(rest)) if (isWrong("time", time)) struck.push({ ...time, kind: "time" });
  for (const number of findNumbers(rest)) if (isWrong("number", number)) struck.push({ ...number, kind: "number" });
  // "Your chance is about 8?" asks, and "you wrote 8" gives it back.
  const isEchoed = (item) => isAsked(item) || (own.wrote(item) && isGivenAsTheirs(text, item));
  for (const number of findHowGood(rest))
    if (!isEchoed(number) && isWrong("number", number)) struck.push({ ...number, kind: "number" });
  for (const match of [...whole.matchAll(LINK), ...whole.matchAll(BARE_LINK)])
    if (!own.link(match[0])) struck.push({ start: match.index, end: match.index + match[0].length, kind: "link" });
  for (const match of whole.matchAll(PHONE))
    if (!own.phone(match[0])) struck.push({ start: match.index, end: match.index + match[0].length, kind: "phone" });
  const calls = callsOf(whole);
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
 * data.withoutNames the text without the references that stand for no figure: they only name a question
 *
 * Returns [{type:"unknown",ref}, {type:"text",text}, {type:"number",ref,value}, {type:"card",ref},
 *          {type:"struck",text,why}]. Those that are unknown come first, whatever place they had.
 */
export function guard(
  text,
  { numbers = {}, cards = [], visitorText = "", names = [], told = "", withoutNames = (written) => written } = {},
) {
  const refs = numbers instanceof Map ? [...numbers.keys()] : Object.keys(numbers ?? {});
  const own = { ...visitorsOwn(visitorText), hasHospital: refs.some((ref) => /^[A-Z\d]{3}:/.test(ref)) }; // "RRF:knee-kneel"
  const figureFor = ({ kind, ref }) => (kind === "card" ? null : (valueFor(numbers, ref) ?? null));
  const isFigure = (one) => figureFor(one) !== null;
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

  const addPiece = (piece, why, isCut = false) => {
    if (!why || !/[\p{L}\p{N}]/u.test(piece)) return addWords(piece);
    const [, before, middle, after] = isCut ? /^(\s*)([^]*?)(\s*)$/.exec(piece) : ["", "", piece, ""];
    addText(before);
    parts.push({ type: "struck", text: shown(middle), why });
    addText(after);
  };

  const { text: settled, left } = asRead(settleQuotes(withoutNames(plainText(text)), { visitorText, names }), isKnown);
  const sourcesAt = sourcesIn(settled, { cards, told: String(told ?? "") });
  const onCards = cardsIn(settled, cards).flatMap(textsOn).join("\n");
  const whole = [
    ...names,
    ...toldWhole(settled, asRead(String(told ?? ""), isKnown).text),
    ...toldWhole(withoutReferences(settled), onCards),
  ];
  for (const stretch of stretchesOf(settled, isFigure)) {
    if (stretch.one) {
      addReference(stretch.one);
      continue;
    }
    const { words, at, cards: between, ours, next } = stretch;
    const found = strikes(words, whole, own, (place) => sourcesAt(at + place), {
      before: ours !== null,
      after: next !== null,
      rest: withoutReferences(settled.slice(at + words.length)),
    });
    found.push(...besideOurs(stretch, own));
    let from = 0;
    // A card stays where it stood, also in the middle of what is struck.
    const goOn = (until, why = null) => {
      const here = between.filter(({ start }) => start >= from && start < until);
      for (const { start, end, refs: some } of here) {
        addPiece(words.slice(from, start), why, true);
        some.forEach(addReference);
        from = end;
      }
      addPiece(words.slice(from, until), why, here.length > 0);
      from = Math.max(from, until);
    };
    for (const { start, end, kind } of merged(found)) {
      goOn(start);
      goOn(end, WHY[kind]);
    }
    goOn(Infinity);
  }
  return [...left.map((ref) => ({ type: "unknown", ref })), ...parts];
}

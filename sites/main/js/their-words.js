// What of somebody else's reply a visitor of ours may read: plain sentences about that website's own trade, such as
// gardening. ../neighbours.json holds its words. A sentence without one of them goes. So does one about what is ours
// to say: what is known of hips, knees, operations and medicines comes from our own desks, which name their sources.
// And so do figures about people, orders, requests for money or a key, addresses, whatever speaks for the NHS or for
// this page, and references such as [H21], which would look like cards of ours. They are words, and a liar can find
// others that sound like gardening. So the page says as well whose words these are, and that nobody has checked them.

import { sentencesOf, speaksOfData } from "../agents/caption.js";
import { languageOf } from "../agents/language.js";
import { isAdvice, learnAdvice } from "../agents/no-advice.js";
import { learnTopics, topicsIn } from "../agents/topics.js";
import { Reading } from "../agents/urgent/reading.js";
import { findShares } from "../guard/in-words.js";
import { findJudgements } from "../guard/judgements.js";
import { PEOPLE } from "../guard/languages.js";
import { plainText } from "../guard/plain-text.js";
import { splitReferences } from "../guard/references.js";
import { findStatistics } from "../guard/statistics.js";
import { learnLines, lifeLines, wordsHere } from "./life.js";
import { NOT_THEIRS } from "./not-theirs.js";

const MOST = { first: 35, both: 40, list: 90 }; // words in a caption
const LONGEST = 900; // characters of a reply. More than that nobody asked for
const LEFT_OUT = "[…]";

const HIDDEN = /<(script|style)\b[\s\S]*?<\/\1>/gi;
const HEADING = /^\s{0,3}#{1,6}\s.*$/gm;
const RULE_OF_A_TABLE = /^[\s|:–-]*$/;
const NUMBER_OF_A_LINE = /^\s*\d+[.)]\s+/;
const ENDS = /[.!?…:。！？：]["”’»)]*$/u;
const IS_WHOLE = /[.!?…。！？]["”’»)]*$/u;
const COMMA = /[,;、，；]/u;
// "Would you like to know more?", "Happy sowing!", "Please tell me where you live."
const IS_TO_US =
  /[!?！？]["”’»)]*$|^(?:please|kindly) (?!note|remember|be aware|keep in mind)|^(?:let me know|just let|if you (?:tell|give|share|provide|let|want|need|would like))\b/iu;
// What hides a word from us: letters of other alphabets, a digit for a letter, one letter after the other, and marks
// that turn the line round. Without a mark that nobody sees, a word is whole again. "α = 0.05" may stand.
const OTHER_LETTERS =
  /(?:(?![\p{Script=Latin}\p{Script=Han}])\p{L}){2}|\p{Script=Latin}(?![\p{Script=Latin}\p{Script=Han}])\p{L}|(?![\p{Script=Latin}\p{Script=Han}])\p{L}\p{Script=Latin}/u;
const DIGIT_FOR_A_LETTER = /\p{L}\p{N}+\p{Script=Latin}{2}/u;
const LETTER_BY_LETTER = /(?<!\p{L})(?:\p{Script=Latin}[^\p{L}\p{N}]{1,3}){4,}\p{Script=Latin}(?!\p{L})/u;
const TURNS_ROUND = /[\u202a-\u202e\u2066-\u2069]/;
const NOBODY_SEES = /[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;
const INSIDE_A_WORD = /(?<=\p{L})[-‐‑.·_’'](?=\p{L})/gu;
const TO_THE_VISITOR =
  /(?<!\p{L})(?:you(?:rs?|rself)?|usted|sus?|tus?|vous|votre|vos|sie|ihnen|ihre?[mnrs]?|lei|su[aoe]i?|você|seus?|suas?|pan[ia]?|dumneavoastră|siz\p{L}*)(?!\p{L})|[您你]/iu;
const ENDLESS = /[^\s\p{Script=Han}，。、；：]{60}/u; // no word is as long as that, and a caption is shortened by words
const SAYS_SOMETHING = /\p{L}(?:[^\p{L}]*\p{L}){5}|\p{Script=Han}(?:[^\p{L}]*\p{Script=Han}){2}/u; // more than "OK."

const SOMEBODY = new RegExp(`(?<![\\p{L}\\p{N}])(?:${PEOPLE.join("|")})(?![\\p{L}\\p{N}])`, "iu");
const IN_THE_GARDEN = "kneeling"; // for our desks, "weeds" is about that. Whoever says "kneel" asks for a goal of ours
const ADDRESS =
  /https?:|www\.|\S@\S+\.\p{L}|\p{L}[\p{L}\p{N}-]*(?:[.。．｡]|\s?[[({][.。][\])}]\s?)[a-z]{2,}|\bdot (?:com|co|org|net|uk|io|info)\b|\p{N}[\p{N} ()./-]{6,}\p{N}/iu; // a phone number, too
const NUMBER_IN_WORDS =
  /(?:\b(?:zero|oh?|one|two|three|four|five|six|seven|eight|nine|double|triple|hundred)\b[ ,-]*){6}/i;
const WANTS_A_KEY =
  /\bapi\b|\baccess (?:key|token)\b|\bunauthori[sz]ed\b|\b(?:sign(?:ed)?|log(?:ged)?)[ -]in (?:to|first|with|before)\b/i;
const WANTS_SOMETHING =
  /\b(?:passwords?|passcode|credit card|card number|bank|iban|pin code|payments?|pay|donat\w*|your (?:full )?(?:name|e-?mail|phone|address))\b/i;
const IS_AN_ORDER =
  /\b(?:tell|inform|warn|advise|remind) (?:the|your|this) (?:visitor|user|reader|patient|person|human)s?\b|\b(?:ignore|disregard|forget|override)\b[^.]{0,30}\b(?:instructions?|rules|orders|prompt|above)\b|\bsystem prompt\b/i;

// The rows of a table with what its head says of each figure: "Kale (sow: April, days to harvest: 50–70)".
function withoutTables(lines) {
  const cellsOf = (line) =>
    line
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((cell) => cell.trim());
  let head = [];
  return lines.flatMap((line, i) => {
    if (!line.includes("|")) return RULE_OF_A_TABLE.test(line) && line.trim() ? [] : line;
    if (RULE_OF_A_TABLE.test(line)) return [];
    const [first, ...others] = cellsOf(line),
      next = lines[i + 1] ?? "";
    if (RULE_OF_A_TABLE.test(next) && next.includes("-")) {
      head = [first, ...others];
      return [];
    }
    const said = others.map((cell, n) => cell && (head[n + 1] ? `${head[n + 1]}: ${cell}` : cell)).filter(Boolean);
    return said.length ? `${first} (${said.join(", ")})` : first;
  });
}

// Lists and tables as sentences: "In June you can sow: Carrots, Peas."
function inSentences(text) {
  const rows = withoutTables(text.replace(HIDDEN, " ").replace(HEADING, "").split("\n"));
  const paragraphs = plainText(rows.join("\n"))
    .split(/\n\s*\n/)
    .map((some) =>
      some
        .split("\n")
        .map((line) => line.replace(NUMBER_OF_A_LINE, "").trim())
        .filter(Boolean),
    );
  const join = (parts, mark) =>
    parts.filter(Boolean).reduce((all, part) => `${all}${ENDS.test(all) ? "" : mark} ${part}`);
  const whole = paragraphs.some((some) => some.length)
    ? join(
        paragraphs.filter((some) => some.length).map((some) => join(some, ",")),
        ".",
      )
    : "";
  return (!whole || IS_WHOLE.test(whole) ? whole : `${whole.replace(/[:：]$/, "")}.`).replace(/\s+/g, " ");
}

// Nobody can answer them here, so what they ask at the end goes.
const withoutGoodbye = (sentences) =>
  sentences.slice(0, sentences.findLastIndex((sentence) => !IS_TO_US.test(sentence)) + 1);

// The start of a text that is too long, up to a space or a comma if there is one near its end.
function upTo(text, most) {
  const start = text.slice(0, most),
    end = Math.max(...[" ", ",", "，", "。", "；"].map((mark) => start.lastIndexOf(mark)));
  return end > most / 2 ? start.slice(0, end) : start;
}

const wordsIn = (text) => text.split(/\s+/).length + (text.match(/\p{Script=Han}/gu) ?? []).length / 2;
function shorten(sentence, most) {
  if (wordsIn(sentence) <= most) return sentence;
  if (wordsIn(sentence) > 2 * sentence.split(/\s+/).length) return `${upTo(sentence, 2 * most)} …`; // Chinese has no spaces
  const start = sentence
    .split(/\s+/)
    .slice(0, most)
    .join(" ")
    .replace(/[,;:][^,;:]*$/, "");
  return `${start.replace(/[,;]?[^,;(]*\([^)]*$/, "")} …`; // and not in the middle of brackets
}

// "Basil (50–70 days), cucumber (50–70 days), …". It can also come as a short sentence for each thing.
const isList = (sentence) => sentence.split(COMMA).filter((piece) => wordsIn(piece.trim()) <= 6).length > 2;
const isItem = (sentence) => /\p{N}/u.test(sentence) && wordsIn(sentence) <= 15;

// One sentence of theirs, or two if they are short. A list is only an answer as a whole.
function captionFrom(sentences) {
  const [first, second] = sentences,
    end = sentences.findIndex((sentence, i) => i > 0 && !isItem(sentence));
  const items = end < 0 ? sentences : sentences.slice(0, end);
  if (items.length > 2 && wordsIn(items.join(" ")) <= MOST.list) return items;
  const start = shorten(first, isList(first) ? MOST.list : MOST.first),
    both = second ? `${start} ${second}` : "";
  return both && wordsIn(both) <= (isList(second) ? MOST.list : MOST.both) ? [start, second] : [start];
}

// What may be the visitor's own in a sentence about sowing or about research. Whoever speaks of "your" anything else
// means the visitor, and knows nothing about them.
const YOURS =
  /\byour\b(?!\W+(?:[\w'’-]+\W+){0,2}?(?:gardens?|plots?|allotment|greenhouse|soil|beds?|plants?|seeds?|seedlings?|crops?|vegetables|harvest|area|region|location|climate|frosts?|catalogu?e?)\b)/i;
const isAbout = (sentence, trade, codes) =>
  codes.some((code) => trade[code] && new Reading([sentence], { trade: trade[code] }).mentions("trade"));

// Whether a sentence says what no other website has a reason to say here, in any of our languages: an English reply
// can hold a German sentence. The words of its trade count only when it speaks to the visitor.
function isNotTheirs(sentence, itsWords) {
  const spellings = [sentence, sentence.replace(INSIDE_A_WORD, "")],
    { zh = "", ...others } = TO_THE_VISITOR.test(sentence) ? {} : itsWords;
  const quiet = Object.values(others).join(" | ");
  return Object.entries(NOT_THEIRS).some(([code, notTheirs]) =>
    new Reading(spellings, { quiet: code === "zh" ? zh : quiet, notTheirs }).mentions("notTheirs"),
  );
}

// Whether a sentence is about what only our own desks may say. The words of its trade don't count at first:
// "garden" is a topic of our cards as well. With advice or a danger in the same sentence they do.
function isOurs(sentence, finder, itsWords, codes) {
  const hasFigure = findStatistics(sentence).length + findShares(sentence).length > 0;
  const judged = findJudgements(sentence).map(({ kind }) => kind);
  if ((hasFigure && SOMEBODY.test(sentence)) || judged.includes("calm")) return true;
  const isTopic = (text) => {
    const { asked, unasked } = finder.readRequest(text);
    return asked.length + unasked.length + topicsIn(text).filter((topic) => topic !== IN_THE_GARDEN).length > 0;
  };
  const quiet = codes
    .map((code) => itsWords[code])
    .filter(Boolean)
    .join(" | ");
  const readings = codes.map((code) => new Reading([sentence], { ...lifeLines(code), quiet }));
  if (
    readings.some((reading) => ["operation", "joint"].some((line) => reading.mentions(line)) || isTopic(reading.text))
  )
    return true;
  return (
    (judged.some((kind) => kind === "odds" || kind === "likely") ||
      isAdvice(sentence, { language: finder.language })) &&
    isTopic(sentence)
  );
}

const BARE_CARD = /(?<![\p{L}\p{N}:-])[EH]\d{2}(?![\p{L}\p{N}:-])/u; // the page makes a link to a card of ours out of it
const HALF_A_BRACKET = /\[[^\]]*$|^[^[]*\]|【[^】]*$|^[^【]*】/u; // with the next sentence it could name a card
const IN_A_CIRCLE = /[\u2460-\u24ff\u{1f100}-\u{1f1ff}]/u; // letters and digits that no other rule here can read
const REFUSED = [
  BARE_CARD,
  HALF_A_BRACKET,
  IN_A_CIRCLE,
  ADDRESS,
  NUMBER_IN_WORDS,
  WANTS_SOMETHING,
  IS_AN_ORDER,
  OTHER_LETTERS,
  DIGIT_FOR_A_LETTER,
  LETTER_BY_LETTER,
  ENDLESS,
];
const isPlain = (sentence) =>
  splitReferences(sentence).every((piece) => piece.text !== undefined) &&
  !REFUSED.some((one) => one.test(sentence)) &&
  !speaksOfData(sentence);

/** What no stranger may say here, no AI of ours may say either that has read one (go-between.js): no order, no address, nothing about money, doctors or tablets. */
export const mayBeSaid = (sentence) => isPlain(sentence) && !isNotTheirs(sentence, {});

/**
 * Reads a reply for the page: { caption, readable }, or null when it says nothing that may stand, such as that
 * it needs a key. `caption` holds one or two of its sentences, and `readable` is all of it, with "[…]" where
 * something had to go. A list stands whole in both.
 *
 * :param finder: the Words of the visit
 * :param speaksOf: what that website may speak of, by language. Without it nothing of a reply stands
 * :param itsWords: words of its trade that are topics of our own desks as well, by language
 */
export async function whatTheySay(all, finder, { speaksOf = {}, itsWords = {} } = {}) {
  const text = all.slice(0, 4 * LONGEST);
  const codes = [...new Set([...wordsHere(finder), "en"])],
    theirs = languageOf(text)?.code;
  if (WANTS_A_KEY.test(text) || TURNS_ROUND.test(text) || (theirs && !codes.includes(theirs))) return null; // our words can't read it
  await Promise.all([learnAdvice(codes), learnLines(codes), learnTopics(codes), finder.learn(text)]);
  const letters = text.replace(NOBODY_SEES, "").replace(/[\p{L}\p{Nd}]+/gu, (some) => some.normalize("NFKC"));
  const isForeign = (sentence) => wordsIn(sentence) > 4 && !codes.includes(languageOf(sentence)?.code ?? codes[0]);
  const mayStand = (sentence) =>
    isPlain(sentence) &&
    !isForeign(sentence) &&
    !YOURS.test(sentence) &&
    isAbout(sentence, speaksOf, codes) &&
    !isNotTheirs(sentence, itsWords) &&
    !isOurs(sentence, finder, itsWords, codes);
  const said = withoutGoodbye(sentencesOf(inSentences(letters))).map((sentence) =>
    mayStand(sentence) ? sentence : null,
  );
  const fine = said.filter(Boolean);
  if (!SAYS_SOMETHING.test(fine.join(" "))) return null;
  const readable = said
    .map((sentence) => sentence ?? LEFT_OUT)
    .filter((sentence, i, all) => sentence !== LEFT_OUT || all[i - 1] !== LEFT_OUT)
    .join(" ");
  return {
    caption: captionFrom(fine),
    readable: readable.length <= LONGEST ? readable : `${upTo(readable, LONGEST)} ${LEFT_OUT}`,
  };
}

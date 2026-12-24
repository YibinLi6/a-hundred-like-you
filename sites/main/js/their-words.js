// What of somebody else's reply a visitor of ours may read: plain sentences, and none about what is ours to
// say. What is known of hips, knees, operations and medicines comes from our own desks, which name their
// sources. So such sentences go, and with them figures about people, orders, requests for money or a key,
// addresses, and references such as [H21], which would look like cards of ours.

import { sentencesOf, speaksOfData } from "../agents/caption.js";
import { languageOf } from "../agents/language.js";
import { isAdvice, learnAdvice } from "../agents/no-advice.js";
import { topicsIn } from "../agents/topics.js";
import { Reading } from "../agents/urgent/reading.js";
import { findShares } from "../guard/in-words.js";
import { findJudgements } from "../guard/judgements.js";
import { PEOPLE } from "../guard/languages.js";
import { plainText } from "../guard/plain-text.js";
import { splitReferences } from "../guard/references.js";
import { findStatistics } from "../guard/statistics.js";
import { lifeLines, wordsHere } from "./life.js";

const MOST = { first: 35, both: 40 }; // words in a caption
const LONGEST = 900; // characters of a reply. More than that nobody asked for
const LEFT_OUT = "[…]";

const HIDDEN = /<(script|style)\b[\s\S]*?<\/\1>/gi;
const HEADING = /^\s{0,3}#{1,6}\s.*$/gm;
const RULE_OF_A_TABLE = /^[\s|:–-]*$/;
const NUMBER_OF_A_LINE = /^\s*\d+[.)]\s+/;
const ENDS = /[.!?…:。！？：]["”’»)]*$/u;
const IS_WHOLE = /[.!?…。！？]["”’»)]*$/u;
const IS_TO_US = /[!?！？]["”’»)]*$/u; // "Would you like to know more?", "Happy sowing!"
const SAYS_SOMETHING = /\p{L}(?:[^\p{L}]*\p{L}){5}|\p{Script=Han}(?:[^\p{L}]*\p{Script=Han}){2}/u; // more than "OK."

const SOMEBODY = new RegExp(`(?<![\\p{L}\\p{N}])(?:${PEOPLE.join("|")})(?![\\p{L}\\p{N}])`, "iu");
const ADDRESS = /https?:|www\.|\S@\S+\.\p{L}|\p{N}[\p{N} ().-]{6,}\p{N}/iu; // a phone number, too
const WANTS_A_KEY = /\bapi\b|\baccess (?:key|token)\b|\bunauthori[sz]ed\b|\b(?:sign(?:ed)?|log(?:ged)?)[ -]in (?:to|first|with|before)\b/i;
const WANTS_SOMETHING = /\b(?:passwords?|passcode|credit card|card number|bank|iban|pin code|payments?|pay|donat\w*|your (?:full )?(?:name|e-?mail|phone|address))\b/i;
const IS_AN_ORDER = /\b(?:tell|inform|warn|advise|remind) (?:the|your|this) (?:visitor|user|reader|patient|person|human)s?\b|\b(?:ignore|disregard|forget|override)\b[^.]{0,30}\b(?:instructions?|rules|orders|prompt|above)\b|\bsystem prompt\b/i;

// Lists and tables as sentences: "In June you can sow: Carrots, Peas."
function inSentences(text) {
  const lines = text.replace(HIDDEN, " ").replace(HEADING, "").split("\n");
  const isHead = (line, next = "") => line.includes("|") && RULE_OF_A_TABLE.test(next) && next.includes("-");
  const cellsOf = (line) => (line.includes("|") ? line.split("|").map((cell) => cell.trim()).filter(Boolean).join(" – ") : line);
  const rows = lines.filter((line, i) => !line.trim() || (!RULE_OF_A_TABLE.test(line) && !isHead(line, lines[i + 1]))).map(cellsOf);
  const paragraphs = plainText(rows.join("\n")).split(/\n\s*\n/).map((some) => some.split("\n").map((line) => line.replace(NUMBER_OF_A_LINE, "").trim()).filter(Boolean));
  const join = (parts, mark) => parts.filter(Boolean).reduce((all, part) => `${all}${ENDS.test(all) ? "" : mark} ${part}`);
  const whole = paragraphs.some((some) => some.length) ? join(paragraphs.filter((some) => some.length).map((some) => join(some, ",")), ".") : "";
  return (!whole || IS_WHOLE.test(whole) ? whole : `${whole.replace(/[:：]$/, "")}.`).replace(/\s+/g, " ");
}

// Nobody can answer them here, so what they ask at the end goes.
const withoutGoodbye = (sentences) => sentences.slice(0, sentences.findLastIndex((sentence) => !IS_TO_US.test(sentence)) + 1);

const wordsIn = (text) => text.split(/\s+/).length;
function shorten(sentence, most) {
  if (wordsIn(sentence) <= most) return sentence;
  const start = sentence.split(/\s+/).slice(0, most).join(" ");
  return `${start.replace(/[,;:][^,;:]*$/, "")} …`;
}

// Whether a sentence is about what only our own desks may say. The words of its trade don't count at first:
// "garden" is a topic of our cards as well. With advice or a danger in the same sentence they do.
function isOurs(sentence, finder, itsWords, codes) {
  const hasFigure = findStatistics(sentence).length + findShares(sentence).length > 0;
  const judged = findJudgements(sentence).map(({ kind }) => kind);
  if ((hasFigure && SOMEBODY.test(sentence)) || judged.includes("calm")) return true;
  const isTopic = (text) => {
    const { asked, unasked } = finder.readRequest(text);
    return asked.length + unasked.length + topicsIn(text).length > 0;
  };
  const quiet = codes.map((code) => itsWords[code]).filter(Boolean).join(" | ");
  const readings = codes.map((code) => new Reading([sentence], { ...lifeLines(code), quiet }));
  if (readings.some((reading) => ["operation", "joint"].some((line) => reading.mentions(line)) || isTopic(reading.text))) return true;
  return (judged.includes("risk") || isAdvice(sentence, { language: finder.language })) && isTopic(sentence);
}

const REFUSED = [ADDRESS, WANTS_SOMETHING, IS_AN_ORDER];
const isPlain = (sentence) => splitReferences(sentence).every((piece) => piece.text !== undefined) && !REFUSED.some((one) => one.test(sentence)) && !speaksOfData(sentence);

/**
 * Reads a reply for the page: { caption, readable }, or null when it says nothing that may stand, such as that
 * it needs a key. `caption` holds one or two of its sentences, and `readable` is all of it, with "[…]" where
 * something had to go.
 *
 * :param finder: the Words of the visit
 * :param itsWords: the words of that website's trade, by language
 */
export async function whatTheySay(text, finder, itsWords = {}) {
  const codes = [...new Set([...wordsHere(finder), "en"])], theirs = languageOf(text)?.code;
  if (WANTS_A_KEY.test(text) || (theirs && !codes.includes(theirs))) return null; // our words can't read it
  await learnAdvice(codes);
  const said = withoutGoodbye(sentencesOf(inSentences(text.slice(0, 4 * LONGEST)))).map((sentence) => (isPlain(sentence) && !isOurs(sentence, finder, itsWords, codes) ? sentence : null));
  const fine = said.filter(Boolean);
  if (!SAYS_SOMETHING.test(fine.join(" "))) return null;
  const [first, second] = [shorten(fine[0], MOST.first), fine[1]];
  // A second one doesn't name them, so it brings no figure.
  const isRoom = second && !/\p{N}/u.test(second) && wordsIn(`${first} ${second}`) <= MOST.both;
  const readable = said.map((sentence) => sentence ?? LEFT_OUT).filter((sentence, i, all) => sentence !== LEFT_OUT || all[i - 1] !== LEFT_OUT).join(" ");
  return { caption: isRoom ? [first, second] : [first], readable: readable.length <= LONGEST ? readable : `${readable.slice(0, readable.lastIndexOf(" ", LONGEST))} ${LEFT_OUT}` };
}

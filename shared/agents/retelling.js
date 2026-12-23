// Whether a guide's own words still say what it was told. Small models drop a source or a figure,
// turn it around, count other people than they were told, forget the visitor's language or start
// to tell stories. Then the sentence they were told stands instead.

import { referencesIn, splitReferences } from "../guard/references.js";
import { sentencesOf } from "./caption.js";
import { isEnglish } from "./language.js";
import { contentWords, fold } from "./quotes.js";

// A guide that only passes something on needs few words of its own. With more it tells stories.
// In other languages the report is whole already: only "you" may have to become "she".
const OWN_WORDS = 10;
const OWN_WORDS_ABROAD = 4;

const HUNDRED = "(?:(?<!\\d)100(?!\\d)|(?<!\\p{L})(?:hundred|cien|cent|hundert|cento|cem|stu|sut[ăa]|yüz)(?!\\p{L})|百)";
const HUNDRED_BEFORE = new RegExp(`${HUNDRED}[^.!?]{0,120}$`, "iu");
const HUNDRED_AFTER = new RegExp(`^[\\s(]*(?:(?:out )?of|in|de|sur|von|su|em|na|z|din|/)?\\s*(?:every|each|cada|the|a|one|les|je)?\\s*${HUNDRED}`, "iu");
const GOES_ON = /^['’]?\s*[\p{Ll}\p{Lo}]/u;
const CLAUSE_END = /[,;:.!?，；。！？]|\s(?:but|pero|mais|aber|ma|mas|ale|dar|ama)\s/u;
const NOT = /(?<!\p{L})(?:not|never|no|none|cannot|unable|without|sin|ne|pas|sans|nicht|kein\p{L}*|ohne|non|senza|não|nao|sem|nie|bez|nu|fără|fara|değil|yok)(?!\p{L})|n['’]t(?!\p{L})|[不没沒]/iu;

// "People like you" are a group of their own. A hospital's figure is about everyone there.
const LIKE_THEM = /(?<!\p{L})(?:like (?:you|her|him|them|me|your|my)|como (?:tú|tu|usted|ella|él|su|mi|yo|você|ele|a sua|a dela|a dele|o seu|a minha)|comme (?:vous|elle|lui|toi|votre|ta|ton|ma|moi)|wie (?:sie|du|er|ihr|ihre|ihrer|deine|deiner|meine|meiner)|come (?:lei|te|lui|voi|sua|tua|mia)|(?:jak|co) (?:pani|pan|ty|ona|on|twoja|moja)|podobn\p{L}*|ca (?:și )?(?:dumneavoastră|ea|el|tine|mama|mine)|gibi|benzer)(?!\p{L})|像.{1,8}[一这這][样樣]|相似|[类類]似/iu;

// How much a figure is. A guide never sees the figure, so it can only guess: "a bit less than half".
const AMOUNTS = new Set(`
  half most majority minority many few fewer lot lots more less higher lower better worse above below average good bad high low large small often usually rarely nearly almost
  mitad mayoria minoria mucho mucha muchos muchas poco poca pocos pocas mas menos mejor peor alto alta bajo baja casi
  moitie plupart majorite minorite beaucoup peu plus moins mieux pire eleve faible presque
  halfte meisten mehrheit minderheit viele viel wenige wenig mehr weniger besser schlechter hoch niedrig fast gut schlecht
  meta maggior maggioranza minoranza molti molte molto pochi poche piu meno meglio peggio basso quasi
  metade maioria muitos muitas muito poucos poucas pouco mais melhor pior baixo quase
  polowa polowy wiekszosc mniejszosc wiele wielu duzo malo niewiele niewielu wiecej mniej lepiej gorzej prawie
  jumatate majoritatea multi multe mult putini putine putin mai bine rau aproape
  yarisi yari cogu cogunlugu cok az daha fazla iyi kotu neredeyse
`.trim().split(/\s+/));
const AMOUNT_SIGNS = /一半|[大]?多[数數]|少[数數]|很多|不少|很少|更多|更少|[几幾]乎/gu;

/** A text without the visitor's quoted words and without references: what a guide wrote itself. */
export const withoutQuotes = (text) => text.replace(/["“«][^"”»]*["”»]/g, " ").replace(/\[[^\]]*\]/g, " ");

// Numbers to call stay as they are.
const TO_CALL = /(?<!\d)(?:999|111|116 ?123)(?!\d)/g;
const keepsNumbersToCall = (reply, report) => (report.match(TO_CALL) ?? []).every((number) => reply.includes(number));

const figuresIn = (text) => referencesIn(text).filter(({ kind }) => kind !== "card");
// "[cant:1] of [count:knee-kneel] of 100 people": the first one stands for nothing.
const namesNothing = (text) => splitReferences(text).some(({ odd }) => odd !== undefined);

// Whether a retelling has all figures of the report, and a card of every desk that gave some.
function namesTheSame(reply, report) {
  const named = new Set(referencesIn(reply).map(({ ref }) => ref));
  const cards = referencesIn(report).filter(({ kind }) => kind === "card").map(({ ref }) => ref);
  const desks = new Set(cards.map((ref) => ref[0]));
  return figuresIn(report).every(({ ref }) => named.has(ref)) && [...desks].every((desk) => cards.some((ref) => ref[0] === desk && named.has(ref)));
}

// "[count:hip-socks] of 100 people like you could ..." may be said in other words. But the
// number has to stay a share of a hundred who could, and not become one of those who could not.
function keepsShare(sentence, ref, told) {
  const pieces = splitReferences(sentence);
  const at = pieces.findIndex((piece) => piece.refs?.some((one) => one.ref === ref));
  const before = pieces.slice(0, at).map((piece) => piece.text ?? "").join(" ");
  const after = pieces.slice(at + 1).map((piece) => piece.text ?? "").join(" ");
  if (!HUNDRED_AFTER.test(after) && !(HUNDRED_BEFORE.test(before) && GOES_ON.test(after))) return false;
  const rest = after.replace(HUNDRED_AFTER, "");
  const clause = rest.slice(0, rest.search(CLAUSE_END) < 0 ? undefined : rest.search(CLAUSE_END));
  return !NOT.test(`${before.split(CLAUSE_END).at(-1)} ${clause}`) || NOT.test(told);
}

function keepsShares(reply, report) {
  const told = sentencesOf(report);
  return sentencesOf(reply).every((sentence) => figuresIn(sentence).every(({ ref }) => {
    const original = told.find((one) => one.includes(`[${ref}]`));
    if (!original) return true;
    return keepsShare(sentence, ref, original) && (LIKE_THEM.test(original) || !LIKE_THEM.test(sentence));
  }));
}

// The share of a sentence's own words that a retelling still has.
function shareKept(reply, sentence) {
  const said = new Set(contentWords(reply));
  const words = [...new Set(contentWords(sentence.replace(/\[[^\]]*\]/g, " ")))];
  return words.length ? words.filter((word) => said.has(word)).length / words.length : 1;
}

// Quotes show that somebody listened. In a translation they stay letter by letter, because they
// are in the visitor's language already.
function keepsQuotes(reply, report, exactly) {
  const said = fold(reply).text;
  return [...report.matchAll(/"([^"]+)"/g)].every(([, quote]) => said.includes(fold(quote).text) || (!exactly && shareKept(reply, quote) >= 0.5));
}

// Whether a retelling says how much a figure is when the report does not.
function guessesAmounts(reply, report) {
  const words = (text) => fold(text).text.split(" ").filter((word) => AMOUNTS.has(word));
  const told = new Set([...words(report), ...(report.match(AMOUNT_SIGNS) ?? [])]);
  return [...words(reply), ...(reply.match(AMOUNT_SIGNS) ?? [])].some((word) => !told.has(word));
}

// A name nobody mentioned, such as "Margaret" or "Leeds", is the start of a story.
const namesSomebody = (reply, read) => [...reply.matchAll(/(?<=[\p{L},;] )\p{Lu}\p{Ll}+/gu)].some(([name]) => !read.includes(name));

// Whether a retelling in the same language still talks about the same thing: each counted
// sentence, or all of it when it was made for the visitor's own language.
function keepsTheMatter(reply, report, close) {
  const counted = sentencesOf(report).filter((one) => figuresIn(one).length > 0);
  if (counted.some((one) => LIKE_THEM.test(one)) && !LIKE_THEM.test(reply)) return false;
  return [...counted, ...(close ? [report] : [])].every((one) => shareKept(reply, one) >= 0.5);
}

/**
 * Whether a caption can stand for the report it was made from.
 *
 * :param foreign: true when the visitor writes in another language than English
 * :param translated: true when the report is in English and the caption should not be
 * :param read: everything the guide read in this turn, which its own words may come from
 */
export function tellsTheSame(caption, { report, foreign = false, translated = foreign, read = "" }) {
  if (caption === "" || namesNothing(caption) || !namesTheSame(caption, report) || !keepsNumbersToCall(caption, report) || !keepsShares(caption, report) || !keepsQuotes(caption, report, translated)) return false;
  if (translated) return !isEnglish(withoutQuotes(caption));
  if (figuresIn(report).length && guessesAmounts(caption, report)) return false;
  if (!foreign && namesSomebody(withoutQuotes(caption), `${read} ${report}`)) return false;
  const known = new Set(contentWords(read));
  const own = new Set(contentWords(caption).filter((word) => !known.has(word)));
  return own.size <= (foreign ? OWN_WORDS_ABROAD : OWN_WORDS) && keepsTheMatter(caption, report, foreign);
}

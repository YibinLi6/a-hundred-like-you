// What of a caption has to be put into the visitor's language, and whether a translation still says what
// our sentence said. Small models drop a source or a figure, turn it around, count other people, or answer
// in English after all. Then our sentence stands.

import { plainText } from "../guard/plain-text.js";
import { referencesIn, splitReferences } from "../guard/references.js";
import { captionOf, joined, sentencesOf } from "./caption.js";
import { hasTheSameNumbers } from "./checks.js";
import { OUR_PAGE } from "./desk-calls.js";
import { isEnglish, languageOf } from "./language.js";
import { fold } from "./quotes.js";

const HUNDRED =
  "(?:(?<!\\p{Nd})(?:100|١٠٠|۱۰۰|१००|১০০|੧੦੦|૧૦૦|௧௦௦)(?!\\p{Nd})|(?<!\\p{L})(?:hundred|cien|cent|hundert|cento|cem|stu|sto|ста|сто|sut[ăa]|yüz|honderd|hundra|hundre|boqol|سو|صد|مئة|مائة|सौ|ਸੌ|સો|একশ|εκατό)(?!\\p{L})|百)";
const HUNDRED_BEFORE = new RegExp(`${HUNDRED}[^.!?]{0,120}$`, "iu");
const HUNDRED_AFTER = new RegExp(`^[\\s(/]*(?:[\\p{L}\\p{M}]+\\s+){0,3}${HUNDRED}`, "iu"); // "out of every 100", "van de 100"
const GOES_ON = /^['’]?\s*[\p{Ll}\p{Lo}]/u;
const CLAUSE_END = /[,;:.!?，；。！？]|\s(?:but|pero|mais|aber|ma|mas|ale|dar|ama)\s/u;
// "Without help" turns nothing around, and "no joelho" is Portuguese for "in the knee".
const NOT =
  /(?<![\p{L}-])(?:not|never|no(?! (?:joelho|quadril|máximo|início|hospital))|none|cannot|unable|pas|nicht|kein\p{L}*|niet|geen|non|não|nao|nie|nu|değil|yok|inte|ikke|ei(?:vät)?|nem|ne|не|δεν|لا|لم|ليس|نہیں|नहीं|ਨਹੀਂ|નહીં|ন|না|ddim|ma)(?!\p{L})|n['’]t(?!\p{L})|(?<=\p{L})m(?:[iıuü]yor|ad[ıi]|ed[iı]|[ae]z(?!\p{L}))|[不没沒]/iu;
// In our own sentences: "58 could not". "No more than two nights" and "with a disability or not" are
// something else, and "without a limp" may become "did not limp".
const TURNED = /\b(?:(?<!\bor )not|never)\b|n['’]t\b/i;
const MAY_TURN = /\bwithout\b/i;

// "People like you" are a group of their own. A hospital's figure is about everyone there.
const LIKE_THEM =
  /(?<!\p{L})(?:(?:like|as) (?:you|her|him|them|me|your|my)|alike|como (?:tú|tu|usted|ella|él|su|mi|yo|você|ele|a sua|a dela|a dele|o seu|a minha)|comme (?:vous|elle|lui|toi|votre|ta|ton|ma|moi)|wie (?:sie|ihnen|du|dir|er|ihm|ihr|ihre|ihrer|deine|deiner|meine|meiner)|(?:ihnen|dir|ihr|ihm) (?:sonst )?ähnlich|même situation que|come (?:lei|te|lui|voi|sua|tua|mia)|simil[ei] a(?:lla)? (?:lei|te|lui|voi|sua|tua|mia)|(?:jak|co) (?:pani|pan|ty|ona|on|twoja|moja)|podobn\p{L}*|ca (?:și )?(?:dumneavoastră|ea|el|tine|mama|mine)|asemănăto\p{L}*|gibi|benze(?:r|yen))(?!\p{L})|像.{1,8}[一这這][样樣]|相[似近]|[类類]似/iu;

/** A text without the visitor's quoted words and without references. */
export const withoutQuotes = (text) => text.replace(/["“«][^"”»]*["”»]/g, " ").replace(/\[[^\]]*\]/g, " ");

// A text cut where its language changes: [{ text, isReady }]. A sentence too short to tell is in the
// language of the one before it, and where all of them are, the whole text tells.
function piecesOf(text, leads) {
  const sentences = sentencesOf(text).flatMap((sentence) => {
    const lead = leads.find((one) => sentence.startsWith(one));
    return lead ? [{ text: lead, isReady: true }, { text: sentence.slice(lead.length).trim() }] : { text: sentence };
  });
  const codeOf = (some) => languageOf(withoutQuotes(some))?.code;
  const codes = sentences.map((one) => (one.isReady ? null : codeOf(one.text)));
  let last = codes.find(Boolean) ?? codeOf(text);
  return sentences.map((one, i) => {
    last = codes[i] ?? last;
    return { isReady: last !== "en", ...one };
  });
}

/** A text cut where it changes between English and the visitor's language: [{ text, isReady }]. What is ready is in theirs. */
export function inLanguages(text, leads = []) {
  return piecesOf(text, leads).reduce((all, { text: next, isReady }) => {
    const last = all.at(-1);
    return last?.isReady === isReady
      ? [...all.slice(0, -1), { isReady, text: joined([last.text, next]) }]
      : [...all, { isReady, text: next }];
  }, []);
}

/**
 * What of a text has to be put into the visitor's language: { head, english, marks, tail }, or null when
 * nothing has. head and tail are ready. So is what stands in the middle of the English as a mark: [1] is
 * the first of `marks`. The visitor's own words in quotation marks are such, too.
 *
 * :param leads: what is ready in any case, such as "Nuestra página sobre la investigación médica dice:"
 */
export function toTranslate(text, leads = []) {
  const pieces = piecesOf(text, leads);
  const [from, to] = [pieces.findIndex(({ isReady }) => !isReady), pieces.findLastIndex(({ isReady }) => !isReady)];
  if (from < 0) return null;
  const marks = [],
    mark = (one) => `[${marks.push(one)}]`;
  const ready = (some) => joined(some.map((piece) => piece.text));
  const english = joined(
    pieces
      .slice(from, to + 1)
      .map((piece) => (piece.isReady ? mark(piece.text) : piece.text.replace(/"[^"]*"/g, mark))),
  );
  return { head: ready(pieces.slice(0, from)), english, marks, tail: ready(pieces.slice(to + 1)) };
}

/** A text with what its marks stand for. Other brackets than those of the `original` are left out. */
export const withMarks = (text, { english, marks }) =>
  text.replace(/\[[^\]]*\]/g, (one) => (english.includes(one) ? (marks[one.slice(1, -1) - 1] ?? one) : ""));

// Numbers to call stay as they are.
const TO_CALL = /(?<!\d)(?:999|111|116 ?123)(?!\d)/g;
const keepsNumbersToCall = (translation, original) =>
  (original.match(TO_CALL) ?? []).every((number) => translation.includes(number));

const figuresIn = (text) => referencesIn(text).filter(({ kind }) => kind !== "card");
// "[cant:1] of [count:knee-kneel] of 100 people": the first one stands for nothing.
const namesNothing = (text) => splitReferences(text).some(({ odd }) => odd !== undefined);

function namesTheSame(translation, original) {
  const named = new Set(referencesIn(translation).map(({ ref }) => ref));
  return referencesIn(original).every(({ ref }) => named.has(ref));
}

// Whether a figure is a share of a hundred in a sentence, and what is said of it there.
function around(sentence, ref) {
  const pieces = splitReferences(sentence);
  const at = pieces.findIndex((piece) => piece.refs?.some((one) => one.ref === ref));
  const before = pieces
    .slice(0, at)
    .map((piece) => piece.text ?? "")
    .join(" ");
  const after = pieces
    .slice(at + 1)
    .map((piece) => piece.text ?? "")
    .join(" ");
  const rest = after.replace(HUNDRED_AFTER, "");
  const clause = rest.slice(0, rest.search(CLAUSE_END) < 0 ? undefined : rest.search(CLAUSE_END));
  return {
    isShare: HUNDRED_AFTER.test(after) || (HUNDRED_BEFORE.test(before) && GOES_ON.test(after)),
    said: `${before.split(CLAUSE_END).at(-1)} ${clause}`,
  };
}

// The number of "[count:hip-socks] of 100 people like you could ..." has to stay a share of a
// hundred who could, and not become one of those who could not. Nor the other way round.
function keepsShare(sentence, ref, told) {
  const [theirs, ours] = [around(sentence, ref), around(told, ref)];
  if (ours.isShare && !theirs.isShare) return false;
  return (
    (!NOT.test(theirs.said) || NOT.test(told) || MAY_TURN.test(told)) && (!TURNED.test(ours.said) || NOT.test(sentence))
  );
}

function keepsShares(translation, original) {
  const told = sentencesOf(original);
  return sentencesOf(translation).every((sentence) =>
    figuresIn(sentence).every(({ ref }) => {
      const ours = told.find((one) => one.includes(`[${ref}]`));
      return !ours || (keepsShare(sentence, ref, ours) && (LIKE_THEM.test(ours) || !LIKE_THEM.test(sentence)));
    }),
  );
}

// Quotes are in the visitor's language already, so they stay letter by letter.
function keepsQuotes(translation, original) {
  const said = fold(translation).text;
  return [...original.matchAll(/"([^"]+)"/g)].every(([, quote]) => said.includes(fold(quote).text));
}

/** Whether a text in another language can stand for the English one it was made from. */
export function isTranslationOf(translation, original) {
  return (
    translation !== "" &&
    !isEnglish(withoutQuotes(translation)) &&
    !namesNothing(translation) &&
    namesTheSame(translation, original) &&
    keepsNumbersToCall(translation, original) &&
    keepsShares(translation, original) &&
    keepsQuotes(translation, original)
  );
}

// --- Asking an AI for it --------------------------------------------------------------------------

const TRANSLATOR = `You translate single sentences of the page "${OUR_PAGE}" for its visitors.`;
const LONGEST = 400, // characters of a short one
  GROWS = 1.5; // times as long as the English, in the languages with long words
const PATIENCE = 6_000; // milliseconds, then the English stays
// How each language speaks to somebody it doesn't know, where one word says it.
const YOU = { es: "usted", fr: "vous", de: "Sie", it: "Lei", ro: "dumneavoastră", tr: "siz", zh: "您" };
// Scripts that need far fewer signs for the same sentence.
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/**
 * Puts what toTranslate() found into another language, or comes to null when that did not work. It is a conversation of
 * its own, because small models lose a reference or the language in a longer one.
 *
 * :param language: { code, name }
 * :param ask(messages, tools, options): sends one request to an AI: see AiRequests.send()
 */
export async function translate(open, { name, code }, ask) {
  const { english, marks } = open;
  const you = YOU[code] ? `, and say "${YOU[code]}" for "you"` : "";
  const request = `Translate this into ${name}${you}. Leave everything in square brackets as it is. Answer with the translation only.\n\n${english}`;
  const long = sentencesOf(english).length;
  const reply = await ask(
    [
      { role: "system", content: TRANSLATOR },
      { role: "user", content: request },
    ],
    [],
    { brief: long, quiet: true, job: "translation", within: AbortSignal.timeout(PATIENCE) },
  );
  const content = reply?.content ?? "";
  if (!marks.every((_, i) => content.includes(`[${i + 1}]`))) return null;
  // Some models add something of their own in brackets, such as "[link to the evidence]".
  const original = withMarks(english, open),
    whole = captionOf(withMarks(plainText(content), open), "", long, LONGEST + GROWS * original.length);
  const isWhole = whole.length >= original.length * (DENSE.test(whole) ? 0.2 : 0.5);
  return isWhole && isTranslationOf(whole, original) && hasTheSameNumbers(withoutQuotes(whole), withoutQuotes(original))
    ? whole
    : null;
}

// Spots signs that need help now, in what the visitor typed. It runs in code, before any AI and
// also without one.
//
// The English phrases are always here. Those of another language are fetched when somebody
// writes in it, be it one sentence among English ones: "My mum says: me duele el pecho". And all of
// them are when a message is too short to tell its language: "dolore al petto" has no word that only
// Italian has. A file that doesn't come never holds up the message: the page shows the numbers to
// call anyway, and the guide knows them too.

import { LanguageFiles } from "./language-files.js";
import { isOnlyNamed, languageOf, languagesOf, languagesWithin } from "./language.js";
import { shareIn, vocabularyOf } from "./phrases.js";
import en from "./urgent/en.js";
import { inSaid, Reading, sentencesIn } from "./urgent/reading.js";
import { SIGNS } from "./urgent/signs.js";

// Without the second file there is one notice too many, and never one too few.
const withThePoint =
  (lang) =>
  ([{ default: file }, { THE_POINT = {} }]) => ({ default: { ...file, words: { ...file.words, ...THE_POINT[lang] } } });
const PHRASES = new LanguageFiles(
  en,
  (lang) =>
    Promise.all([import(`./urgent/${lang}.js`), import("./urgent/the-point.js").catch(() => ({}))]).then(
      withThePoint(lang),
    ),
  (lang) => `The words for urgent signs in "${lang}" did not load, so this message was not checked for them.`,
);
const ENGLISH = { lang: "en", ...en };
const BITS = 14; // words, at most, in the bits of sentences that belong together
const SPEECH = /["“„«「『]([^"“”„«»「」『』]{15,})["“”»」』]/g; // in quotation marks. What is shorter may be a single word
const HELPLINES = [
  { name: "Samaritans", call: "116 123" },
  { name: "NHS 111, mental health option", call: "111" },
];

/** The phrases of these languages, or of all of them when none is likely. The notice comes in the first that fits. */
async function phrasesIn(likely, first) {
  await PHRASES.learn(likely.length ? likely : undefined);
  const known = PHRASES.codes.filter((lang) => lang !== "en");
  return (likely.length ? likely.filter((lang) => known.includes(lang)) : known)
    .sort((one, other) => (other === first) - (one === first))
    .map((lang) => ({ lang, ...PHRASES.get(lang) }));
}

let vocabulary = null; // all words of the English phrases
// Whether most of these words are none that we know in English. Half of them are enough where a small one is in another
// language, too: "No reacciona". One word alone says nothing: somebody may still be typing it.
function isStrange(part, hits) {
  const words = part.replace(/\p{N}+/gu, " ").trim();
  if (!/\s/.test(words)) return false;
  const known = shareIn((vocabulary ??= vocabularyOf(Object.values(en.words))), words);
  return known < 0.5 || (known === 0.5 && hits > 0);
}

/** The words of a language for signs, for doubts and for what is past, when they are here. */
export const signWords = (code) => PHRASES.get(code)?.words;

// What each sign needs, taken apart: { isInTwo, lines: [{ mark, line, besides, over, elsewhere }] }. isInTwo: it may take
// two sentences to say. The lines with "-" go with the first line that has no mark, which is the sign itself, and those
// with "--", ">" and "<" with every line that has none.
const NEEDS = new Map(
  SIGNS.map((sign) => [
    sign,
    sign.when.map((when) => {
      const all = when.split(/[ ,]/).map((one) => {
        const [line, ...unless] = one.replace(/^\W+/, "").split("/");
        return { mark: one.match(/^\W*/)[0], line, unless };
      });
      const itself = all.find(({ mark }) => mark === ""),
        marked = (sign) => all.filter(({ mark }) => mark === sign).map(({ line }) => line);
      const against = { over: marked(">"), elsewhere: marked("<") };
      const partOf = (one) => ({
        ...one,
        ...against,
        besides: [...(one === itself ? marked("-") : []), ...marked("--")],
      });
      return {
        isInTwo: when.includes(" "),
        lines: all
          .filter(({ mark }) => !["-", "--", ">", "<"].includes(mark))
          .map((one) => (one.mark === "" ? partOf(one) : { ...one, sign: itself?.line })),
      };
    }),
  ]),
);

const IS_THERE = {
  "": ({ line, besides, over, elsewhere }, reading, { doubt, isDated }, message) =>
    reading.says(line, { doubt, isDated, besides }) &&
    (over.length + elsewhere.length === 0 || message().says(line, { doubt, isDated, besides, over, elsewhere })),
  "+": ({ line }, reading) => reading.mentions(line),
  "^": ({ line, sign }, reading) => reading.hasHappened(line, sign),
  "!": ({ line }, reading) => !reading.mentions(line),
  "=": ({ line }, reading, { isAll }) => isAll && reading.isAll(line),
  "&": ({ line }, reading, how, message) => message().mentions(line),
  "!&": ({ line, unless }, reading, how, message) =>
    !message().mentions(line) || unless.some((one) => message().says(one, { isDated: true })),
};
const holds = ({ lines }, { reading, message }, how) =>
  lines.every((line) => IS_THERE[line.mark](line, reading, how, message));

// Somebody frightened doesn't type as the phrases are written down. So each text is read in more ways than one:
// - as it is
// - with the short forms of a language that has them: "He is not breathing any more" as "He isn't breathing anymore"
// - with one letter for two, in the phrases too: "stoped breathing", "non appogia". It is the commonest slip. Vowels
//   stay as they are, because "wee" is not "we"
const shortened = (text, short) =>
  short.reduce(
    (made, [long, to]) => made.replace(new RegExp(`\\b(?:${long.replaceAll(" ", "\\s+")})\\b`, "gi"), to),
    text,
  );
const single = (text) => text.replace(/([b-df-hj-np-tv-z])\1/gi, "$1");

const singled = new WeakMap(); // the phrases of a language, with one letter for two
function singledWords(words) {
  if (!singled.has(words)) {
    const lines = Object.entries(words).map(([line, phrases]) => [line, line === "turn" ? phrases : single(phrases)]); // "denn" would become "den"
    singled.set(
      words,
      Object.fromEntries(
        lines.flatMap(([line, phrases]) => [
          [line, phrases],
          [single(line), phrases],
        ]),
      ),
    ); // a phrase may name a line
  }
  return singled.get(words);
}

// { alone, pairs } of [sentences, words, all the sentences]: what there is to read. Hardly any sentence is another one in
// short.
function waysToRead(sentences, { words, short = [] }) {
  const inShort = sentences.map((sentence) => shortened(sentence, short)),
    inPairs = (way) => way.slice(1).map((_, i) => together(way, i));
  const both = [sentences.map((one) => [one]), inPairs(sentences)],
    shorter = [inShort.map((one) => [one]), inPairs(inShort)],
    singles = inShort.map(single);
  const isNew = (some, i, at) => some.join("\n") !== both[at][i].join("\n"),
    singled = [singles.map((one) => [one]), inPairs(singles)];
  const [alone, pairs] = both.map((all, at) => [
    ...all.map((some) => [some, words, sentences]),
    ...shorter[at].filter((some, i) => isNew(some, i, at)).map((some) => [some, words, inShort]),
    ...singled[at].map((some) => [some, singledWords(words), singles]),
  ]);
  return { alone, pairs };
}

// { reading, message } for each of them. message() reads all the sentences at once. Few signs need that.
function readingsOf({ alone, pairs }, how) {
  const messages = new Map(); // all the sentences > how they are read
  const messageOf = (all, words) => {
    if (!messages.has(all)) messages.set(all, new Reading(all, words, how));
    return messages.get(all);
  };
  const read = ([some, words, all]) => ({
    reading: new Reading(some, words, how),
    message: () => messageOf(all, words),
  });
  return { alone: alone.map(read), pairs: pairs.map(read) };
}

// Each sentence is folded once, however often it is read.
function foldedOnce() {
  const folded = new Map();
  return (sentence) => {
    if (!folded.has(sentence)) folded.set(sentence, inSaid(sentence));
    return folded.get(sentence);
  };
}

// Two sentences that follow each other, and more of them while they are only bits: "Wife's leg. Lower bit. Swollen, shiny."
function together(sentences, from) {
  let end = from + 2;
  while (
    end < sentences.length &&
    sentences
      .slice(from, end + 1)
      .join(" ")
      .split(/\s+/).length <= BITS
  )
    end += 1;
  return sentences.slice(from, end);
}

// The most serious sign in a text, with the language it was found in.
function find(text, languages, signs = SIGNS) {
  const sentences = sentencesIn(text),
    folded = foldedOnce();
  for (const language of languages) {
    const ways = waysToRead(sentences, language),
      strictly = readingsOf(ways, { isStrict: true, folded }),
      readings = readingsOf(ways, { folded });
    const isAll = sentences.length === 1;
    const sign = signs.find((one) => {
      const { alone, pairs } = one.isStrict ? strictly : readings,
        how = { doubt: one.doubt, isDated: one.isDated, isAll };
      return NEEDS.get(one).some(
        (need) =>
          alone.some((one) => holds(need, one, how)) || (need.isInTwo && pairs.some((one) => holds(need, one, how))),
      );
    });
    if (sign) return { sign, language };
  }
  return null;
}

function notice({ id, call, or, alone }, { names, say }) {
  const what = alone ? [say.alone] : [say.start, say[id] ?? say[`${call}${or ? ` or ${or}` : ""}`]]; // a sign may have words of its own
  return [...what, say.end].join(say.between ?? " ").replace("{sign}", names[id]);
}

// The text without the sentences about wanting to die or to harm oneself.
function withoutDespair(text, languages) {
  const despair = SIGNS.filter(({ alone }) => alone);
  const sentences = sentencesIn(text);
  const others = sentences.filter((sentence) => !find(sentence, languages, despair));
  return others.length === sentences.length ? text : others.join(" ").trim();
}

/**
 * Looks for a sign of something urgent. With several it takes the most serious one. `language` is the code of the
 * one that the visitor has used so far, for a message that is too short to tell.
 *
 * Resolves to null, or to
 *   id, sign  which one, and its name in English
 *   call      "999" or "111"
 *   lines     [{ lang, text }] for the visitor: in the language they wrote in, then in English
 *   say       the same as one text
 *   alone     true when somebody wrote of wanting to die or to harm themselves. The words are
 *             different ones then
 *   also      [{ name, call }] others to talk to in that case, for a page that gives them buttons
 *   rest      the text without what they wrote about that. No AI gets those sentences
 */
export async function urgentSign(message, language = "en") {
  const text = String(message ?? ""); // another website may ask with something else
  const theirs = languageOf(text)?.code ?? language,
    inEnglish = find(text, [ENGLISH]);
  // Where a text may only be in a language that we have no phrases for, all are tried, as when nobody can tell.
  const may = inEnglish ? [theirs] : languagesOf(text).filter((code) => !isOnlyNamed(code)),
    within = languagesWithin(text, theirs === "en" ? isStrange : undefined);
  const languages = await phrasesIn(may.length ? [...new Set([...may, ...within])] : [], theirs),
    isWithin = ({ lang }) => may.length > 0 && !may.includes(lang);
  // What they say that somebody else says is a message of its own.
  const inWhole = find(
      text,
      languages.filter((one) => !isWithin(one)),
    ),
    inPart = find(text.replace(SPEECH, "\n$1\n"), languages.filter(isWithin));
  // The most serious one counts. "suicidarme" begins like the English word, and its writer still gets the notice in Spanish.
  const [found] = [inWhole, inPart, inEnglish]
    .filter(Boolean)
    .sort((one, other) => SIGNS.indexOf(one.sign) - SIGNS.indexOf(other.sign));
  if (!found) return null;
  const { sign, language: spoken } = found;
  const lines = [...new Set([spoken, ENGLISH])].map((one) => ({ lang: one.lang, text: notice(sign, one) }));
  return {
    id: sign.id,
    sign: en.names[sign.id],
    call: sign.call,
    lines,
    say: lines.map((line) => line.text).join("\n"),
    alone: Boolean(sign.alone),
    also: sign.alone ? HELPLINES : [],
    rest: withoutDespair(text, [...languages, ENGLISH]),
  };
}

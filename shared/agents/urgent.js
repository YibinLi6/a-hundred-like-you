// Spots signs that need help now, in what the visitor typed. It runs in code, before any AI and
// also without one.
//
// The English phrases are always here. Those of another language are fetched when somebody
// writes in it, and all of them when a message is too short to tell its language: "dolore al
// petto" has no word that only Italian has. A file that doesn't come never holds up the message:
// the page shows the numbers to call anyway, and the guide knows them too.

import { LanguageFiles } from "./language-files.js";
import { languagesOf } from "./language.js";
import en from "./urgent/en.js";
import { Reading, sentencesIn } from "./urgent/reading.js";
import { SIGNS } from "./urgent/signs.js";

const PHRASES = new LanguageFiles(en, (lang) => import(`./urgent/${lang}.js`), (lang) => `The words for urgent signs in "${lang}" did not load, so this message was not checked for them.`);
const ENGLISH = { lang: "en", ...en };
const HELPLINES = [{ name: "Samaritans", call: "116 123" }, { name: "NHS 111, mental health option", call: "111" }];

async function otherLanguagesFor(text) {
  const likely = languagesOf(text); // the likeliest first, and the notice comes in the first that fits
  await PHRASES.learn(likely.length ? likely : undefined);
  const known = PHRASES.codes.filter((lang) => lang !== "en");
  return (likely.length ? likely.filter((lang) => known.includes(lang)) : known).map((lang) => ({ lang, ...PHRASES.get(lang) }));
}

/** The words of a language for signs, for doubts and for what is past, when they are here. */
export const signWords = (code) => PHRASES.get(code)?.words;

const isInTwo = (when) => when.includes(" "); // it may take two sentences to say

function holds(when, reading, doubt) {
  const isThere = { "-": (line) => !reading.mentions(line), "+": (line) => reading.mentions(line) };
  return when.split(" ").every((line) => isThere[line[0]]?.(line.slice(1)) ?? reading.says(line, { doubt }));
}

// The most serious sign in a text, with the language it was found in.
function find(text, languages, signs = SIGNS) {
  const sentences = sentencesIn(text);
  for (const language of languages) {
    const single = sentences.map((sentence) => new Reading([sentence], language.words));
    const pairs = sentences.slice(1).map((sentence, i) => new Reading([sentences[i], sentence], language.words));
    const sign = signs.find(({ when, doubt }) => when.some((one) => [...single, ...(isInTwo(one) ? pairs : [])].some((reading) => holds(one, reading, doubt))));
    if (sign) return { sign, language };
  }
  return null;
}

function notice({ id, call, or, alone }, { names, say }) {
  const what = alone ? [say.alone] : [say.start, say[`${call}${or ? ` or ${or}` : ""}`]];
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
 * Looks for a sign of something urgent. With several it takes the most serious one.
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
export async function urgentSign(text) {
  let languages = [ENGLISH];
  let found = find(text, languages);
  if (!found) {
    languages = [...languages, ...await otherLanguagesFor(text)];
    found = find(text, languages);
  }
  if (!found) return null;
  const { sign, language } = found;
  const lines = [...new Set([language, ENGLISH])].map((one) => ({ lang: one.lang, text: notice(sign, one) }));
  return {
    id: sign.id, sign: en.names[sign.id], call: sign.call,
    lines, say: lines.map((line) => line.text).join("\n"),
    alone: Boolean(sign.alone), also: sign.alone ? HELPLINES : [],
    rest: withoutDespair(text, languages),
  };
}

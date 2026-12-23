// What people call the things that stand on the cards: "wee" for "pass water", "the loo" for
// "toilet". The desks' search looks for both, in ten languages: a small model that should put
// "merdiven" into English often just copies it.
//
// topics/ has one file per language. On the left is a topic as the cards have it, in English in every
// file, and on the right how people say it. phrases.js explains how the phrases are written.

import en from "./topics/en.js";
import { languagesOf } from "./language.js";
import { LanguageFiles } from "./language-files.js";
import { HAN, patternOf, plain } from "./phrases.js";

const SAID = new LanguageFiles(en, (code) => import(`./topics/${code}.js`), (code) => `The words for the desks' topics in "${code}" did not load, so an AI has to put them into English.`);
const patterns = new Map(); // language > [{ topic, find }]

function patternsOf(code) {
  if (!patterns.has(code)) {
    const whole = (phrases) => (HAN.test(phrases) ? patternOf(phrases) : `(?<= |^)(?:${patternOf(phrases)})(?= |$)`);
    patterns.set(code, Object.entries(SAID.get(code)).map(([topic, phrases]) => ({ topic, find: new RegExp(whole(code === "en" ? `${topic} | ${phrases}` : phrases), "u") })));
  }
  return patterns.get(code);
}

/** All topics that have words of their own. */
export const TOPICS = Object.keys(en);

/** Fetches the words of the languages a text may be in. It never fails. */
export const learnTopics = (codes) => SAID.learn(codes);

/** The topics a request is about, as the cards call them. */
export function topicsIn(request) {
  const text = plain(request);
  const codes = languagesOf(request);
  const here = SAID.codes.filter((code) => code === "en" || !codes.length || codes.includes(code));
  return TOPICS.filter((topic) => here.some((code) => patternsOf(code).some((one) => one.topic === topic && one.find.test(text))));
}

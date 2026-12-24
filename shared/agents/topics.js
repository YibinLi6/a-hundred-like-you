// What people call the things that stand on the cards: "wee" for "pass water", "the loo" for
// "toilet". The desks' search looks for both, in ten languages: a small model that should put
// "merdiven" into English often just copies it.
//
// topics/ has one file per language. On the left is a topic as the cards have it, in English in every
// file, and on the right how people say it. What stands in the line quiet only sounds like a topic, and the
// line joint has the words that may stand around "a new knee" in "How long …joint last?"
// phrases.js explains how the phrases are written.

import en from "./topics/en.js";
import { languagesOf } from "./language.js";
import { LanguageFiles } from "./language-files.js";
import { HAN, patternOf, plain } from "./phrases.js";

const SAID = new LanguageFiles(en, (code) => import(`./topics/${code}.js`), (code) => `The words for the desks' topics in "${code}" did not load, so an AI has to put them into English.`);
const ITSELF = "the operation itself";
const HELPERS = new Set(["quiet", "joint"]);
const patterns = new Map(); // language > { quiet, itself, finds: { topic: pattern } }

function patternsOf(code) {
  if (!patterns.has(code)) {
    const lines = SAID.get(code), topics = Object.fromEntries(Object.entries(lines).filter(([name]) => !HELPERS.has(name))), { quiet } = lines;
    const whole = (phrases, flags = "u") => new RegExp(HAN.test(phrases) ? patternOf(phrases, lines) : `(?<= |^)(?:${patternOf(phrases, lines)})(?= |$)`, flags);
    const finds = Object.fromEntries(Object.entries(topics).map(([topic, phrases]) => [topic, whole(code === "en" ? `${topic} | ${phrases}` : phrases)]));
    patterns.set(code, { quiet: quiet && whole(quiet, "gu"), itself: topics[ITSELF] && whole(topics[ITSELF], "gu"), finds });
  }
  return patterns.get(code);
}

/** All topics that have words of their own. */
export const TOPICS = Object.keys(en).filter((name) => !HELPERS.has(name));

/** Fetches the words of the languages a text may be in. It never fails. */
export const learnTopics = (codes) => SAID.learn(codes);

/** The topics a request is about, as the cards call them. */
export function topicsIn(request) {
  const codes = languagesOf(request);
  const here = SAID.codes.filter((code) => code === "en" || !codes.length || codes.includes(code)).map((code) => {
    const { quiet, itself, finds } = patternsOf(code), all = plain(request);
    return { finds, all, text: [quiet, itself].filter(Boolean).reduce((left, pattern) => left.replace(pattern, "~"), all) };
  });
  return TOPICS.filter((topic) => here.some(({ finds, all, text }) => finds[topic]?.test(topic === ITSELF ? all : text)));
}

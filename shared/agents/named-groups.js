// Whether some words name a part of the people, such as women or "people like me", in the languages of groups/. Unlike
// groups.js this doesn't tell what can be counted for them, so it needs none of what reads that.

import en from "./groups/en.js";
import { LanguageFiles } from "./language-files.js";
import { languagesOf } from "./language.js";
import { Reading, sentencesIn } from "./urgent/reading.js";

const LINES = ["woman", "man", "disabled", "anxious", "ill", "aged", "likeMe", "uncounted", "whoCant"];
const PHRASES = new LanguageFiles(
  en,
  (code) => import(`./groups/${code}.js`),
  (code) => `The words for groups of people in "${code}" did not load, so nobody hears that a figure is not about one.`,
);

/** Loads what the languages of a text need. */
export function learnGroups(text) {
  const codes = languagesOf(text);
  return PHRASES.learn(codes.length ? codes : undefined); // "Women there?" is too short to tell its language
}

/** Whether a text names some of the people, by the words that are loaded. */
export function namesAGroup(text) {
  const codes = languagesOf(text);
  return (codes.length ? codes : PHRASES.codes)
    .map((code) => PHRASES.get(code))
    .some((lines) =>
      sentencesIn(text).some((sentence) => {
        const read = new Reading([sentence], lines ?? {});
        return LINES.some((line) => read.mentions(line));
      }),
    );
}

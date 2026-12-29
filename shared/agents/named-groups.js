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

// A few words such as "Und Frauen?" don't tell their language. Then it is that of the visit, when that is known.
function codesOf(text, language) {
  const codes = languagesOf(text);
  if (language && (!codes.length || codes.includes(language))) return [language];
  return codes.length ? codes : undefined;
}

/** Loads what the languages of a text need, and nothing for no text. */
export const learnGroups = async (text, language) => {
  if (text.trim()) await PHRASES.learn(codesOf(text, language));
};

/** Whether a text names some of the people, by the words that are loaded. 70% is no age. */
export function namesAGroup(text, language) {
  const words = text.replace(/\d+\s*[%％]/g, " ");
  return (codesOf(words, language) ?? PHRASES.codes)
    .map((code) => PHRASES.get(code))
    .some((lines) =>
      sentencesIn(words).some((sentence) => {
        const read = new Reading([sentence], lines ?? {});
        return LINES.some((line) => read.mentions(line));
      }),
    );
}

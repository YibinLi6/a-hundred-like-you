// Finds what a model judges although it can't know: that a sign of the body is harmless ("a swollen
// calf is normal, just rest"), how good somebody's chances are, that a hospital or a surgeon is
// better or worse than others, and who does better than whom. A question judges nothing.
//
// The first kind is the most dangerous sentence there is on a page about an operation, so the whole
// sentence goes. The words are in claims/, one file for each language:
//
//   fair    what only sounds like one of these: "a good person to ask", "whether that is normal"
//   mind    feelings and questions. Those may be called normal
//   calm    what makes a sign look small. It counts together with a sign
//   sign    signs of the body. "Swelling is normal at first, but call 111 if" may stand
//   alarm   signs that need a call whatever else is said
//   soothe  what does so without naming one: "that is perfectly normal", "no need to call"
//   odds    how good the chances are, in words
//   likely  what is likely, or more likely than something else. A card may say that
//   place   hospitals, surgeons and those who work with them. It counts together with good
//   good    how good somebody is at their work
//   than    better or worse than others, whoever it is about
//   outdo   which people or which operations do better. A card may say that, too

import { callsForHelp } from "../agents/help.js";
import { readAs } from "../agents/phrases.js";
import { hide, rulesFor } from "./in-words.js";

const SENTENCE = /[^.!?…。！？\n]+[.!?…。！？]*/gu;

/** Whoever wrote them: [{ start, end, kind: "calm", "odds", "likely", "praise" or "compare", key }]. */
export function findJudgements(text) {
  if (!/\p{L}/u.test(text)) return [];
  const languages = rulesFor(text);
  return [...text.matchAll(SENTENCE)].filter(([sentence]) => !/[?？]/.test(sentence)).flatMap(({ 0: sentence, index }) => {
    const { text: read } = readAs(sentence);
    const start = index + sentence.search(/\S/);
    const end = index + sentence.trimEnd().length;
    return languages.flatMap(({ judged }) => {
      const left = read.replace(judged.fair, hide);
      const first = (line) => left.match(judged[line])?.[0];
      const isSign = () => read.search(judged.alarm) >= 0 || (read.search(judged.sign) >= 0 && !callsForHelp(sentence));
      const found = {
        calm: first("soothe") ?? (isSign() ? first("calm") : undefined),
        odds: first("odds"),
        likely: first("likely"),
        praise: first("than") ?? (left.search(judged.place) >= 0 ? first("good") : undefined),
        compare: first("outdo"),
      };
      return Object.entries(found).flatMap(([kind, made]) => (made ? [{ start, end, kind, key: `${kind}:${made}` }] : []));
    });
  });
}

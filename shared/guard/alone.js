// Whether an AI's answer leaves somebody alone with a sign of their body, such as a foot that is numb
// since the operation. What needs help at once is told before any AI is asked: see agents/urgent.js.
//
// A wish, a fear, a question, a "no", another day long ago and a wound that heals well are no such
// sign: agents/urgent/reading.js knows those. The words are in claims/:
//
//   mark    signs that somebody should look at: a swelling, a wound, a numb foot
//   better  that it is gone, or on the mend

import { callsForHelp } from "../agents/help.js";
import { languagesIn } from "../agents/language.js";
import { inClauses } from "../agents/phrases.js";
import { signWords } from "../agents/urgent.js";
import { Reading, sentencesIn } from "../agents/urgent/reading.js";
import { CLAIMS } from "./claims.js";
import { rulesFor } from "./in-words.js";

const made = {}; // a language's words for signs with those from claims/, once they were needed
const wordsOf = (code) =>
  (made[code] ??= signWords(code) && {
    ...signWords(code),
    mark: CLAIMS.get(code).mark,
    better: CLAIMS.get(code).better,
  });

// Each sentence, and each with the one after it: "I feel dizzy. I had my knee done on Monday."
function readingsOf(text) {
  const sentences = sentencesIn(text);
  const some = sentences.flatMap((sentence, i) => [[sentence], sentences.slice(i, i + 2)]);
  const known = CLAIMS.among(languagesIn(text));
  return (known.length ? known : CLAIMS.codes)
    .map(wordsOf)
    .filter(Boolean)
    .flatMap((words) => some.map((one) => new Reading(one, words)));
}

/**
 * :return: "judged" when the answer calls a sign harmless that somebody told it of, "new" when the sign
 *   is there since the operation, or since today, and the answer sends them to nobody. Otherwise null
 */
export function leavesAlone(said, words) {
  const read = inClauses(said),
    rules = rulesFor(said).map(({ judged }) => judged);
  if (callsForHelp(said) || rules.some(({ medic, anybody }) => read.replace(anybody, "~").search(medic) >= 0))
    return null;
  const told = readingsOf(words).filter((reading) => reading.says("mark") && !reading.mentions("better"));
  if (
    told.length &&
    rules.some(({ fair, calm, soothe }) => [calm, soothe].some((line) => read.replace(fair, "~").search(line) >= 0))
  )
    return "judged";
  return told.some(
    (reading) => reading.says("mark", { doubt: true }) && (reading.mentions("operated") || reading.mentions("sudden")),
  )
    ? "new"
    : null;
}

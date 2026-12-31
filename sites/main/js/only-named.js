// "Nobody was asked about riding horses, only about walking [hip-walk]." While nobody has counted that question, such a
// reference is no figure: it names what people were asked, and the guard leaves it out.

import { sentencesOf } from "../agents/caption.js";
import { fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";

/** Brackets right behind a word, at the end of a clause or before an "and". */
const BEHIND_A_WORD =
  /(?<=\p{L}["”»']?) ?\[[^[\]]+\](?=\s*(?:[.,;!?。，；！？]|$|(?:and|or|y|o|et|ou|und|oder|e|i|lub|și|sau|ve|veya|和|或)(?!\p{L})))/gu;
// What stands before them tells what was asked, in ten languages, and not how it went: "Of those asked, most could walk
// [hip-walk]." "It was [hip-walk]."
const ON_ASKING =
  /\b(?:ask(?:ed|s)?|question\w*|pregunt\w*|demand\w*|interrog\w*|frag\w*|[bg]efragt|chiest\w*|domand\w*|pergunt\w*|\w*pyta\w*|intreb\w*|sor[ud]\w*)\b|[问問]/;
const HOW_IT_WENT =
  /\b(?:can|could|able|most|pued\w*|pud\w*|pod\w*|peu(?:t|vent)|pouv\w*|konn(?:en|t|te|ten)|kann|poss\w*|riusc\w*|consegu\w*|mog\w*|pot|put\w*)\b|\w[ae]bil|[能会會]|\d|\b(?:is|was|es|fue|est|etait|ist|war|e|era|foi|jest|bylo|este|fost)$/;

const QUOTED = /["“„«][^"“”„«»]*["”“»]/gu; // the name of the question

/** A reply without the references that only name a question which nobody has counted yet. */
export function withoutNames(visit, said) {
  const isUncounted = ({ question }) => visit.questions.has(question) && !visit.shown(question);
  return sentencesOf(said)
    .map((sentence) =>
      sentence.replace(BEHIND_A_WORD, (one, at) => {
        const { text: before } = fold(sentence.slice(0, at).replace(QUOTED, " it "));
        return referencesIn(one).every(isUncounted) && ON_ASKING.test(before) && !HOW_IT_WENT.test(before) ? "" : one;
      }),
    )
    .join(" ");
}

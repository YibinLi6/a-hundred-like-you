// What the cards of a desk say in another language, as in its cards.es.json, and each sentence of it alone, too. A
// sheet has room for one sentence, and a guide tells those that answer a question.

import { sentencesOf } from "./caption.js";

/** { "the English text": "the other one" } becomes the same with a line for each sentence. A text has as many in both languages. */
export const bySentence = (lines) =>
  Object.fromEntries(
    Object.entries(lines).flatMap(([english, other]) => {
      const [ours, theirs] = [english, other].map(sentencesOf);
      return [
        [english, other],
        ...(ours.length > 1 && ours.length === theirs.length ? ours.map((sentence, i) => [sentence, theirs[i]]) : []),
      ];
    }),
  );

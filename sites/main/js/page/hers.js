// The page is in English. For somebody who writes in another language, the same sentence stands in theirs below the few
// that matter. her-language.js knows how. It comes with the first message that needs it, and until then nothing is added.

export const hers = {
  /** The same sentences in the visitor's language, one after the other, as an element with this class. Null when there is nothing to add. */
  line: (_look, ..._sentences) => null,
  /** Who translated them, in both languages. */
  madeBy: (_isAnswer) => null,
  /** What stands in the notice with 999 or 111, too (shared/ui/urgent.js): a function, as soon as there is something to say. */
  help: null,
};

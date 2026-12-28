// The start of a long reply, for large letters: each figure with what became of the others, and whatever
// the reply says before that, such as that nobody was asked about this. How it was counted comes after it.

const FIGURE = /\b\d+ of 100\b/;
const HOW_IT_WAS_COUNTED = /^(?:That|Each of these) was counted from /;

/** :return: { text, counted }. Without a figure in it, `text` is the whole reply but for its source. */
export function gist(reply) {
  const sentences = reply.split(/ Source: /)[0].split(/(?<=[.?])\s+/);
  const end = sentences.findIndex((sentence) => HOW_IT_WAS_COUNTED.test(sentence));
  return {
    text: sentences.slice(0, end === -1 ? undefined : end).join(" "),
    counted: sentences.some((sentence) => FIGURE.test(sentence)),
  };
}

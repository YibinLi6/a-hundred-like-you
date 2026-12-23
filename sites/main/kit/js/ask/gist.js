// The start of a long reply, up to its first figure. What it says before that comes along: that nobody
// was asked about this, for example. So does a second figure right behind it: one is for knees, one for hips.

const FIGURE = /\b\d+ of 100\b/;

/** :return: { text, counted }. Without a figure in it, `text` is the whole reply but for its source. */
export function gist(reply) {
  const sentences = reply.split(/ Source: /)[0].split(/(?<=[.?])\s+/);
  const first = sentences.findIndex((sentence) => FIGURE.test(sentence));
  if (first === -1) return { text: sentences.join(" "), counted: false };
  let end = first + 1;
  while (end < sentences.length && FIGURE.test(sentences[end])) end += 1;
  return { text: sentences.slice(0, end).join(" "), counted: true };
}

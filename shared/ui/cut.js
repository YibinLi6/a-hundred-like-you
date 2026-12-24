// Where a caption ends when there is no room for all of it.

/**
 * Cuts a text behind every space. Chinese has none: there it can end behind any sign, but no line begins with
 * a comma, a full stop or a closing mark.
 */
export const piecesOf = (text) => text.split(/(?<=\s)|(?<=[\p{Script=Han}，、；：）”])(?=[\p{Script=Han}（“])|(?<=[。！？][”’）]*)(?![”’）])/u);

export const endsSentence = (piece) => /[.!?]["”’)]*\s$|[。！？][”’）]*$/.test(piece);

/**
 * How many pieces of a text to show when only the first `most` have room. Sentences stay whole, because
 * "36 more could, but with …" leaves a number without its meaning. Only a sentence without a number may
 * be cut, and only when a short "Yes." would stand there alone otherwise.
 *
 * :param pieces: the text, as piecesOf() cuts it
 */
export function cutAt(pieces, most) {
  const ends = pieces.flatMap((piece, i) => (endsSentence(piece) ? [i + 1] : []));
  const whole = ends.findLast((end) => end <= most) ?? 0;
  const next = pieces.slice(whole, ends.find((end) => end > most)).join("");
  const length = (count) => pieces.slice(0, count).join("").length;
  return whole > 0 && (/\d/.test(next) || length(whole) * 2 >= length(most)) ? whole : most;
}

// Where a caption ends when there is no room for all of it.

/**
 * Cuts a text behind every space. Chinese has none: there it can end behind any sign, but no line begins with
 * a comma, a full stop or a closing mark.
 */
export const piecesOf = (text) =>
  text.split(
    /(?<=\s)|(?<=[\p{Script=Han}，、；：）”])(?=[\p{Script=Han}（“])|(?<=[。！？][”’）]*)(?![”’）。，、；：])/u,
  );

const endsSentence = (piece) => /[.!?]["“”’»)]*\s$|[。！？][”’）]*$/.test(piece);

/** Whether somebody's own words in quotes go on behind a text. German closes them with the mark that English opens them with. */
function isInQuotes(text) {
  let mark = "";
  for (const char of text)
    if (/[„«]/.test(char)) mark = char;
    else if (char === "“") mark = mark === "„" ? "" : char;
    else if (/[”»]/.test(char)) mark = "";
  return mark !== "";
}

/** Whether the first `count` pieces of a text end with a sentence of ours: “I love riding. Can I go on?” is theirs. */
export const endsAt = (pieces, count) =>
  count > 0 && endsSentence(pieces[count - 1]) && !isInQuotes(pieces.slice(0, count).join(""));

/** Behind a comma or somebody's own words in quotes a sentence can rest: "The desk did not answer …". */
const endsClause = (piece) => /[,;:][“”’»)]*\s$|[“”»)]\s$|[，；：”）]$/.test(piece);

/**
 * How many pieces of a text to show when only the first `most` have room. A thought stays whole, because
 * "36 more could, but with …" leaves a number without its meaning, and "so I don't …" says nothing. So it
 * ends with a sentence. If that would be none, or only a short "Yes.", the next one is there, too, as long as
 * the bar may grow for it. Otherwise that one ends behind a clause, but never if it has a number. Only a
 * sentence that leaves none of this is cut anywhere.
 *
 * :param pieces: the text, as piecesOf() cuts it
 * :param mayGrow: whether there is room for so many pieces if the bar takes a little more of the window
 */
export function cutAt(pieces, most, mayGrow = () => false) {
  const ends = pieces.flatMap((_, i) => (endsAt(pieces, i + 1) ? [i + 1] : []));
  const whole = ends.findLast((end) => end <= most) ?? 0,
    next = ends.find((end) => end > most) ?? pieces.length;
  const length = (count) => pieces.slice(0, count).join("").length,
    isEnough = (count) => count > 0 && length(count) * 2 >= length(most);
  if (isEnough(whole)) return whole;
  if (mayGrow(next)) return next;
  const clause = pieces.slice(0, most).findLastIndex(endsClause) + 1;
  if (clause > whole && isEnough(clause) && !/\d/.test(pieces.slice(whole, next).join(""))) return clause;
  return whole || most;
}

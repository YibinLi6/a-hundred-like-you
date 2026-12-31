// What the page says in place of an answer of an AI that nobody should read.

import { joined, sentencesOf, speaksOfData } from "../agents/caption.js";
import { isAdvice, notHarmless } from "../agents/no-advice.js";
import { contentWords, hasWord } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";
import { withoutNames } from "./only-named.js";
import { latestWords } from "./route/last-message.js";
import { sentencesIn } from "./sentences.js";

/** "hik" for "hikes" and "hiking". */
const bare = (word) => (word.length > 4 ? word.replace(/(?:ing|ed|e?s|e)$/, "") : word);

/**
 * An AI can take the figure of the closest question for that of the wish itself: "[count:knee-walk] of 100 could go
 * hiking", or "could do that". Returns what the page says instead, or null when the words may stand.
 */
export function takenForTheirs(visit, said) {
  const { finder, joint, questions } = visit,
    heard = (text) => finder.readRequest(text.replace(/\[[^\]]*\]/g, ""), joint); // a reference names its question, too
  const figures = (text) => referencesIn(text).filter(({ ref }) => /^(?:count|everyone):[\w-]+$/.test(ref));
  for (const { ref, question: id } of figures(said)) {
    const wishes = visit.standsFor(id);
    if (!wishes.length) continue;
    const say = sentencesIn(finder.language),
      question = questions.get(id),
      figure = say.figureOf(question, ref.startsWith("everyone:") ? "everyone" : "like_me");
    const own = contentWords(figure),
      theirs = contentWords(wishes.join(" ")).filter((word) => !hasWord(own, word)),
      bareTheirs = theirs.map(bare);
    const namesTheirs = (sentence) =>
      heard(sentence).unasked.length > 0 ||
      contentWords(sentence).some((word) => hasWord(theirs, word) || bareTheirs.includes(bare(word)));
    const isOfTheirs = sentencesOf(said).some(
      (sentence) => figures(sentence).some((one) => one.question === id) && namesTheirs(sentence),
    );
    const words = contentWords(said),
      saysWhat = heard(said).asked.includes(id) || own.filter((word) => hasWord(words, word)).length * 2 >= own.length;
    if (isOfTheirs || !saysWhat) return joined([say.whatWasHeard([], wishes), figure]);
  }
  return null;
}

/**
 * What the page says instead, or null when the answer may stand.
 *
 * :param isStruck: tells whether the guard has crossed out something of a kind in it, such as "calm"
 */
export function insteadOf(visit, said, isStruck) {
  const { finder, text: visitorText } = visit;
  const { notOurs, whatThisIs, noRanking, tapFirst } = sentencesIn(finder.language),
    unnamed = withoutNames(visit, said);
  if (speaksOfData(said)) return whatThisIs;
  if (isStruck("calm")) return notHarmless(finder.language);
  if (isStruck("praise")) return noRanking;
  if (unnamed !== said && isStruck()) return tapFirst; // it says how something went that nobody has counted yet
  return (
    takenForTheirs(visit, unnamed) ??
    (isAdvice(said, { asked: finder.isAboutTheChoice(latestWords(visit)), language: finder.language, visitorText })
      ? notOurs
      : null)
  );
}

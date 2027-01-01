// The visitor's last message. It can have two halves, what may hold a goal and a question that came next to it. The first
// part tells them apart. The second one finds out what of the message is for a desk: whether it asks for one at all, which
// one (by desks.js), and with which words.

import { knownAsks } from "../../agents/asks.js";
import { sentencesOf } from "../../agents/caption.js";
import { isAboutAPage } from "../../agents/on-a-screen.js";
import { contentWords, fold } from "../../agents/quotes.js";
import { halvesOf } from "../besides.js";
import { inHalves, isInTroubleToday, questionsIn } from "../told-and-asked.js";
import { mayBeAskedApart, TOOL_FOR, toolsFrom } from "./desks.js";
import { A_THING, asksAboutUs, namesAWish, tellsAWish, THINGS, WHERE_IT_ASKS } from "./kinds.js";

// --- Its two halves -------------------------------------------------------------------------------

export const latestWords = (visit) => visit.words.at(-1) ?? "";

const asksForTheSheet = ({ finder }, words) => finder.asksFor(words).includes("sheet");
// "My wound is red. Do I need the AI for this?" As long as no wish is there, the trouble comes before a question about the
// page, and before the sheet. This is all but that question, or nothing.
function troubleIn(visit, words) {
  const { finder, joint } = visit;
  if (!isInTroubleToday(finder, words)) return "";
  const isOnUs = (one) =>
      asksForTheSheet(visit, one) ||
      asksAboutUs(visit, one) ||
      isAboutAPage(one) ||
      finder.sentencesWith("doubt", one).length > 0,
    told = sentencesOf(words).filter((one) => !isOnUs(one)),
    said = told.join(" "),
    { goals, unasked } = finder.match(said, joint || "knee");
  const isNoWish = !unasked.length && goals.every(({ question }) => finder.byId.get(question).kind === "worry");
  return told.length < sentencesOf(words).length && isNoWish && isInTroubleToday(finder, said) ? said : "";
}

const read = new WeakMap(); // visit > { key, halves: { wish, question, trouble } } of its last message. A turn asks for them ten times, and a phone needs a while for them
function halves(visit) {
  const words = latestWords(visit),
    key = [visit.joint, visit.finder.language, knownAsks().length, words].join(" ");
  if (read.get(visit)?.key !== key) {
    const isForADesk = (piece) => toolsFrom(visit, piece, piece, mayBeAskedApart(visit, piece, words)).length > 0,
      trouble = troubleIn(visit, words);
    read.set(visit, {
      key,
      halves: trouble ? { wish: words, question: "", trouble } : halvesOf(visit, words, isForADesk),
    });
  }
  return read.get(visit).halves;
}

/** What may hold a goal in the visitor's last message, without a question that came next to it: see besides.js. */
export const wishIn = (visit) => halves(visit).wish;
/** The question that came next to a goal in the last message, or nothing. */
export const questionBesides = (visit) => halves(visit).question;
/** What the last message asks: that question, or else all of it, or the trouble that comes before a question about the page. */
export const questionIn = (visit) => questionBesides(visit) || halves(visit).trouble || latestWords(visit);

// "What does that mean?" right after the guide named a card is about that card.
export const cardMeant = (visit, named) =>
  (visit.finder.asksFor(latestWords(visit)).includes("meaning") &&
    visit.cards.find((card) => named.includes(card.ref))) ||
  null;

// --- What of it is for a desk ----------------------------------------------------------------------

const LONGEST_LETTER = 140; // characters, as in requests.js
// More than a letter has room for. What it is to be about has to be found first.
const isAStoryOfTheirs = ({ scene }, message) => WHERE_IT_ASKS.includes(scene) && message.length > LONGEST_LETTER;

// What a message asks next to all that it tells, as questionsIn() has it. `words` are a part of the message, or a question that stands for one.
function besides({ finder }, words, message) {
  if (!message.includes(words)) return questionsIn(finder, words);
  return questionsIn(finder, message).filter(({ question }) => words.includes(question) || question.includes(words));
}

/** What a letter to one of our desks is about: what the last message asks, without the story around it. */
export function wordsForADesk(visit, words = questionIn(visit), message = latestWords(visit)) {
  const about =
    isAStoryOfTheirs(visit, message) || tellsAWish(visit, message)
      ? besides(visit, words, message).map((one) => one.about)
      : [];
  return about.join(" ") || words;
}

// "Show me the ones who regret it" asks, too, and so does "crutches", which nobody wants to do again.
const SHOW_ME =
  /^(?:(?:please|can you|just) )?(?:tell|show|give|send|explain|find|help) (?:me|us)\b|^(?:info|information|advice|tips|anything) (?:on|about)\b/;
function asksForSomething(visit, message) {
  const { finder } = visit;
  if (sentencesOf(message).some((one) => inHalves(one)[1] || SHOW_ME.test(fold(one).text))) return true;
  return (
    contentWords(message).length <= A_THING &&
    finder.isRequest(message) &&
    finder.topicsIn(message).some((topic) => THINGS.includes(topic))
  );
}

// While the page asks what they want to do again, a message without a question brings a letter only if it tells of a
// trouble that they have now, and names no wish. With a question, the letter is about that.
function mayBeForADesk(visit, words, message) {
  if (WHERE_IT_ASKS.includes(visit.scene) && !asksForSomething(visit, message))
    return isInTroubleToday(visit.finder, message) && !namesAWish(visit, message);
  if (
    isAStoryOfTheirs(visit, message) &&
    sentencesOf(message).some((one) => inHalves(one)[1]) &&
    !besides(visit, words, message).length
  )
    return false;
  if (tellsAWish(visit, message) && !besides(visit, words, message).length) return false;
  return mayBeAskedApart(visit, words, message);
}

/**
 * The tools that answer what the visitor asks for, as far as their words tell.
 *
 * :param message: the whole message that the words are from
 */
export function toolsWanted(
  visit,
  words = questionIn(visit),
  message = words === questionIn(visit) ? latestWords(visit) : words,
) {
  const tools = toolsFrom(visit, words, wordsForADesk(visit, words, message), mayBeForADesk(visit, words, message));
  // "My leg is swollen since the operation. Can I show this to my doctor?" The letter is about the leg, and the sheet comes next.
  const isLeft = words === halves(visit).trouble && asksForTheSheet(visit, latestWords(visit));
  return isLeft ? [...new Set([...tools, TOOL_FOR.sheet])] : tools;
}

// Which desk some words of the visitor ask for, or whether they want the sheet: by the ways to ask that asks.js knows, or
// else by what they are about.

import { sentencesOf } from "../../agents/caption.js";
import { isAboutAPage } from "../../agents/on-a-screen.js";
import { isPersonal } from "../../agents/personal.js";
import { fold } from "../../agents/quotes.js";
import { isOpenQuestion } from "../../agents/questions.js";
import { desksOn, isDone, topicsIn, TROUBLES } from "../../agents/topics.js";
import { asksAtAPlace } from "../hospital-desk.js";
import { inHalves, IS_NORMAL, isInTroubleToday } from "../told-and-asked.js";
import { losesAJob } from "../figure-asked.js";
import { isInTheFirstWeeks, OTHER_JOINT, whatElse } from "../what-else.js";
import {
  asksAboutUs,
  asksForAFigure,
  asksForLeave,
  asksOnAWorry,
  isForThePage,
  neverAsked,
  shortAnswer,
  tellingTopic,
} from "./kinds.js";

// Who can answer what finder.asksFor() tells apart.
export const TOOL_FOR = {
  sheet: "sheet_writer",
  hospital: "my_hospital_desk",
  recovery: "recovery",
  evidence: "evidence",
};
export const PARTNERS = ["evidence", "recovery", "my_hospital_desk"];

/** The tools that some words ask for, by the ways to ask alone: "What helps?" "How did it go at Epsom?" */
export function plainlyWanted(visit, words) {
  const tools = visit.finder
    .asksFor(words)
    .filter((what) => what in TOOL_FOR)
    .map((what) => TOOL_FOR[what]);
  if (tools.includes("my_hospital_desk")) return tools;
  return asksAtAPlace(visit, words) ? ["my_hospital_desk", ...tools] : tools;
}

// Whoever tells one of these asks for help, without a question. But a knee swells and gives way before the operation, too, so
// that counts only after it. And "I live alone" only tells about them when it stands next to what they want to do again.
const ONCE_IT_IS_DONE = ["swelling", "giving way"],
  ASKS_FOR_HELP = [...TROUBLES.filter((topic) => !ONCE_IT_IS_DONE.includes(topic)), "told not to", "more help"];
const ASKS_ALONE = ["living alone", "a fall"];

// "I limp" is what should change. "I still limp after eight weeks" asks what to do, and no study says that.
const STILL =
  /\b(?:still|todavia|aun|sigo|sigue|encore|toujours|noch|ancora|ainda|continuo|nadal|wciaz|ciagle|inca|tot|hala|halen)\b|[还還仍]/;
const FOR_WEEKS =
  /\b(?:weeks?|months?|semanas?|mes(?:es)?|semaines?|mois|wochen?|monaten?|settiman\w*|mesi|tygodni\w*|miesi\w*|saptaman\w*|luni|hafta\w*|ay(?:dir|lar\w*)?)\b|[周週]|星期|[礼禮]拜|[个個]月/;
const isStillThere = (words, topic) => {
  const { text } = fold(words);
  return topic === "limping" && STILL.test(text) && FOR_WEEKS.test(text);
};

// Once a goal is on the page: "I lie awake thinking I won't wake up from the anaesthetic." "It hurts a lot the first nights."
function asksForComfort({ finder, goals }, words, topics) {
  const has = (topic) => topics.includes(topic);
  if (!goals.length) return false;
  return (
    (has("the anaesthetic") && has("insomnia")) ||
    (has("pain") && (isInTheFirstWeeks(finder, words) || finder.asks("afraid", words))) ||
    (has("back to work") && losesAJob(words)) ||
    (has("passenger") && has("living alone")) // "I have nobody to drive me home"
  );
}

function asksByTelling(visit, words, topics) {
  if (asksForComfort(visit, words, topics)) return true;
  const { goals, unasked } = visit.finder.match(words, visit.joint || "knee"),
    isAlone = !goals.length && !unasked.length;
  const asksForHelp = (topic) =>
    ASKS_FOR_HELP.includes(topic) || (ONCE_IT_IS_DONE.includes(topic) && isDone(words)) || isStillThere(words, topic);
  return topics.some(
    (topic) => (asksForHelp(topic) && (isAlone || visit.goals.length > 0)) || (isAlone && ASKS_ALONE.includes(topic)),
  );
}

// A question, a request or a trouble of theirs. Who tells of a death wants a kind word, and no desk.
const asksOrTells = (visit, words, topics) =>
  ((visit.finder.isRequest(words) && !shortAnswer(visit, words)) || asksByTelling(visit, words, topics)) &&
  !visit.finder.tellsOfADeath(words);

// The page has its own sentence for these.
const isForNoDesk = (visit, words) =>
  isForThePage(visit, words) ||
  asksAboutUs(visit, words) ||
  isAboutAPage(words) ||
  visit.finder.asksADoctor(words) ||
  visit.finder.asksAboutDying(words);

// Whether they will be able to do something, and how it went for others, has a figure, and that comes first. So does a
// goal as long as none is on the page. Nobody was asked about a bath, and a card has more on it than "wash and dry myself".
const isOnAFigure = (visit, words) =>
  !(visit.goals.length && topicsIn(words).includes("a bath")) &&
  !asksForLeave(visit, words) &&
  (!visit.goals.length || asksForAFigure(visit, words)) &&
  !asksOnAWorry(visit, words) &&
  visit.finder.match(visit.finder.subjectsIn(words).question, visit.joint || "knee").goals.some(({ strong }) => strong);

/**
 * The desk that has cards on what some words are about, in a list, or an empty one. No line of asks/ knows these ways to
 * ask: "Can I get sick pay?" "Can mum be left alone?" "My leg is swollen." "My doctor said never kneel."
 */
export function byTopic(visit, words) {
  const { finder } = visit,
    topics = finder.topicsIn(words),
    telling = tellingTopic(visit, words),
    isSoon = isInTheFirstWeeks(finder, words); // nobody was asked then, and one desk has cards on it
  if (
    !asksOrTells(visit, words, topics) ||
    isForNoDesk(visit, words) ||
    (!telling && !isSoon && isOnAFigure(visit, words)) ||
    (finder.asks("went", words) && neverAsked(visit, words))
  )
    return [];
  if (isStillThere(words, topics[0])) return ["recovery"];
  // "How big is the scar?" "Is a half knee better?" The desk for such things says itself that it has nothing on this,
  // if it may read these words. In ours it would tell of the scar what nobody asked.
  const instead = finder.asksWhatNoCardTells(words) && !isPersonal(words, finder.language) ? topicsIn(words) : [];
  const able = desksOn(telling ? [telling] : [...topics, ...instead]);
  if (isSoon && able.includes("recovery")) return ["recovery"];
  const [desk = topics.length ? "evidence" : undefined] = able;
  return desk ? [desk] : [];
}

/**
 * The tools that some words ask for: by the way they ask, or else by what they are about.
 *
 * :param about: what a letter would say of them (wordsForADesk in last-message.js)
 * :param isForOne: whether they ask for a desk at all
 */
export function toolsFrom(visit, words, about, isForOne) {
  if (visit.finder.onlyLeadsUp(words) || whatElse(visit.finder, words).notTold === OTHER_JOINT || !isForOne) return [];
  const tools = plainlyWanted(visit, about);
  // "I've got a temperature of 39, can I show this to my nurse?" What a desk knows about that comes before the sheet.
  // "What should I tell my doctor?" tells of none.
  const told = sentencesOf(about).map((one) => inHalves(one)[0]);
  if (tools.join() === TOOL_FOR.sheet && isInTroubleToday(visit.finder, told.join(" ")))
    return [...byTopic(visit, about), ...tools];
  return tools.length ? tools : byTopic(visit, about);
}

/**
 * Whether some words ask a desk for something. Whoever says what they want to do again may tell much else that there
 * are cards on: "I live alone", "I can't sleep". So next to goals only a question counts, and none about whether to
 * operate. When it names nothing of its own, it has to be an open one, such as "What helps?", or about something that a
 * card tells: "I can't sleep. Is that normal?" "My doctor said never kneel. Is he right?"
 *
 * :param message: the whole message that the words are from
 */
export function mayBeAskedApart(visit, words, message) {
  const { finder, joint } = visit;
  const told = sentencesOf(message)
      .map((one) => inHalves(one)[0])
      .join(" "),
    asked = sentencesOf(words)
      .map((one) => inHalves(one)[1])
      .filter(Boolean);
  const { goals, unasked } = finder.match(message, joint || "knee"),
    isCounted = goals.some(({ strong }) => strong);
  if (!asked.length || !(isCounted || unasked.length)) return true;
  // "We've booked a trip, how often should we stop?" "My bedroom's upstairs. Is that a problem?" What they tell besides their
  // wishes is what such a question is about.
  const hasASubject = sentencesOf(told).some(
    (one) => !finder.wordsFor("wish", one) && topicsIn(one).some((topic) => topic !== "living alone"),
  );
  const isOpen = isOpenQuestion,
    isOnThat = (one) => hasASubject && finder.asksFor(one).length > 0;
  const isOnTheChoice = (one) =>
    finder.asksWhetherToOperate(one) ||
    (finder.asksWhetherItHelps(one) && !isOpen(one)) ||
    (!topicsIn(one).length &&
      !isOnThat(one) &&
      (finder.isAboutTheChoice(one) || ["tooOld", "opinion"].some((kind) => finder.asks(kind, one))));
  const rest = asked.filter((one) => !isOnTheChoice(one));
  if (
    rest.some(
      (one) =>
        topicsIn(one).some((topic) => topic !== "expectations") ||
        finder.match(one, joint || "knee").goals.length > 0 ||
        isOpen(one),
    )
  )
    return true;
  const isNormal = rest.some((one) => IS_NORMAL.test(fold(one).text)),
    tells = topicsIn(told).some((topic) => TROUBLES.includes(topic) || (isNormal && topic !== "living alone"));
  return (
    rest.length > 0 &&
    (tells || hasASubject || Boolean(tellingTopic(visit, told)) || (!isCounted && asksForLeave(visit, message)))
  );
}

// A question next to a goal that has a topic of its own: "I still can't do my laces. Who sends me back to physio?"
function byItsOwnTopic(visit, words) {
  const { finder, joint } = visit,
    { asked, question } = finder.subjectsIn(words);
  const isApart =
    question.length < words.trim().length &&
    finder.asksSomething(question) &&
    !finder.match(question, joint || "knee").goals.length;
  return isApart && !asksForAFigure(visit, question) ? desksOn(asked).slice(0, 1) : [];
}

/** The desk of ours that some words of the visitor ask for and that has not been asked yet: { tool, input }, or null. */
export function deskAskedFor(visit, words, used) {
  const wanted = words ? plainlyWanted(visit, words) : [];
  const tool = (wanted.length || !words ? wanted : byItsOwnTopic(visit, words)).find(
    (one) => PARTNERS.includes(one) && !used.has(one),
  );
  return tool ? { tool, input: { request: words } } : null;
}

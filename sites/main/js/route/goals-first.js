// Whether the last message goes to the goal finder before anything else is done with it.

import { PAINS } from "../../agents/everyday-words.js";
import { suffixOf } from "../../agents/match-goals.js";
import { fold } from "../../agents/quotes.js";
import { figureAsked } from "../figure-asked.js";
import { OTHER_JOINT, whatElse } from "../what-else.js";
import { byTopic, PARTNERS, TOOL_FOR } from "./desks.js";
import {
  asksAboutUs,
  asksForLeave,
  asksOnAWorry,
  isCourtesy,
  isForThePage,
  isGoodbye,
  isOnlyAWorry,
  NEVER_AGAIN,
  onlyAsksOfUs,
  tellingTopic,
  tellsAGoal,
  wishesMore,
} from "./kinds.js";
import { latestWords, questionBesides, toolsWanted, wishIn } from "./last-message.js";
import { asksOnAnotherOperation } from "./other-operation.js";

/**
 * Whether key words alone find a goal in the visitor's last message, or a wish nobody was asked
 * about. A word such as "hurts" is a weak sign of a goal. onlyStrong leaves those out.
 */
export function findsGoals(visit, { onlyStrong = false } = {}) {
  const { goals, unasked } = visit.finder.match(wishIn(visit), visit.joint || "knee");
  return goals.some(({ strong }) => strong || !onlyStrong) || unasked.length > 0;
}

// What somebody may want to do with the page itself
const TO_DO_HERE = new Set(["startAgain", "fixing", "aloud", "bigger", "tongue", "withoutAi", "hiding"]);

const fearsForAGoal = (visit, words) =>
  visit.finder.english && NEVER_AGAIN.test(fold(words).text) && findsGoals(visit, { onlyStrong: true });

// "My other knee is just as bad." "My hip hurts too. Does that matter?" Next to goals that is about their figures, and no new one.
export function isOnAnotherJoint({ finder, joint, goals: there }, words) {
  const { goals, unasked } = finder.match(words, joint || "knee");
  return (
    there.length > 0 &&
    whatElse(finder, words).notTold === OTHER_JOINT &&
    !unasked.length &&
    goals.every(({ question }) => PAINS.has(suffixOf(question)))
  );
}

// "I want to wipe it and do one for my wife instead." "Be straight with me, human or computer?"
function isAWishForThePage({ finder, joint }, words) {
  const isOurs = TO_DO_HERE.has(finder.asksHowItWorks(words)) || finder.asksAboutThePage(words) === "guide";
  return isOurs && !finder.match(words, joint || "knee").goals.length;
}

// The goal finder comes first when somebody says what they want and it is not on the page yet. As
// long as there is no goal at all, it is enough that there may be something for it to find. For
// languages with few words in our lists only an AI can tell.
export function startsWithGoals(visit) {
  const { finder } = visit;
  const words = wishIn(visit);
  if (isCourtesy(words) || isGoodbye(visit, words)) return false;
  if (finder.isOnly("hello", words) || finder.isOnlyTheJoint(words)) return false;
  // "I want to dance again. Can I lie on my side after two weeks?" The question waits until the wish is on the page.
  if (
    (!questionBesides(visit) && asksForLeave(visit, words)) ||
    (finder.isRequest(words) && tellingTopic(visit, words) && !finder.isAboutTheChoice(words)) ||
    isOnAnotherJoint(visit, latestWords(visit))
  )
    return false;
  if (isAWishForThePage(visit, words) || onlyAsksOfUs(visit, words)) return false;
  // "What are my odds of kneeling after a shoulder replacement?" is no wish for after a new knee.
  if (finder.isRequest(words) && !questionBesides(visit) && asksOnAnotherOperation(visit, words)) return false;
  if (isOnlyAWorry(visit, words)) return false;
  if (wishesMore(visit, words)) return true;
  if (visit.goals.length) return false;
  if (tellsAGoal(visit, words) || fearsForAGoal(visit, words)) return true;
  if (finder.asksFor(words).some((what) => what in TOOL_FOR)) return false;
  if (finder.asks("wrong", words) || finder.asksAboutDying(words) || asksAboutUs(visit, words)) return false;
  if (asksOnAWorry(visit, words) && byTopic(visit, words).length) return false;
  if (findsGoals(visit)) return true;
  if (finder.tellsOfADeath(words)) return false;
  return (
    !finder.english &&
    !isForThePage(visit, words) &&
    !byTopic(visit, words).length &&
    (words.match(/\p{L}/gu) || []).length >= 8
  );
}

/**
 * "Will I ever kneel again?" is what somebody wants before it is a question. So as long as nothing is on the page, an
 * agent hears it like any other wish, and the figure stands right behind what it heard. "Will I, at 82?" asks for others.
 */
export const isAWish = (visit) =>
  !visit.goals.length &&
  !questionBesides(visit) &&
  startsWithGoals(visit) &&
  figureAsked(visit, latestWords(visit))?.isForecast === true &&
  !visit.comparison?.asked(latestWords(visit))?.by;

/** Whether the visitor's last message asks something that only a desk can answer, and brings no goal first. */
export const isForADesk = (visit) =>
  !startsWithGoals(visit) && toolsWanted(visit).some((tool) => PARTNERS.includes(tool));

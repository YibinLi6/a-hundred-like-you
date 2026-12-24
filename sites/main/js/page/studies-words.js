// What CiteGuard, another team's website, has said about the studies behind some questions. All of it is in our own
// words: of theirs we only read whether, how many and when (../../agents/withdrawn.js).

import { moment, t, together } from "../../ui/translate.js";
import { studiesBehind } from "../studies.js";

/** Who looked, and when. If that was on several days, the first of them counts. */
const sayWho = (said, name) => t`${name}, another team's website, looked on ${moment(new Date(Math.min(...said.map(({ at }) => at))), { day: "numeric", month: "long", year: "numeric" })}.`;

function sayNone(looked, all) {
  if (looked < all) {
    return looked === 1 ? t`${looked} of the ${all} studies behind these questions was looked up, and it has not been withdrawn.`
      : t`${looked} of the ${all} studies behind these questions were looked up, and none of them has been withdrawn.`;
  }
  if (all === 1) return t`The study behind these questions has not been withdrawn.`;
  return all === 2 ? t`Neither of the ${all} studies behind these questions has been withdrawn.` : t`None of the ${all} studies behind these questions has been withdrawn.`;
}

/** Works that they cite and that have been withdrawn. Our cards say what that means for them. */
function sayCited(studies, all) {
  if (studies === 0) return "";
  if (all === 1) return t`It cites a work that has been withdrawn.`;
  return studies === 1 ? t`One of them cites a work that has been withdrawn.` : t`${studies} of them cite a work that has been withdrawn.`;
}

/** Half an answer has to look like one. */
function sayHalf(studies, all) {
  if (studies === 0) return "";
  return studies === all ? t`It could only look in one of two registers of research.` : t`For ${studies} of them it could only look in one of two registers of research.`;
}

/**
 * What is known about the studies behind these cards:
 *   studies    all of them, as studiesBehind() has them
 *   open       those that nobody has looked up yet, or that got no answer
 *   says       the main sentence: "None of the 3 studies behind these questions has been withdrawn." Null while nothing is known
 *   who, more  what goes with it, one sentence and a list of some
 * A card with a withdrawn study behind it is never among them: its question is not on the page.
 *
 * :param name: what stands for the name of the website, such as a link to it
 */
export function sayStudies(visit, cards, name = "CiteGuard") {
  const studies = studiesBehind(cards), said = studies.map(({ url }) => visit.saidOf(url)).filter(Boolean), looked = said.length;
  const open = studies.filter(({ url }) => !visit.saidOf(url)), count = (which) => said.filter(which).length;
  if (looked === 0) return { studies, open, says: null };
  const more = [sayCited(count(({ bad }) => bad > 0), looked), sayHalf(count(({ isHalf }) => isHalf), looked)].filter(Boolean);
  return { studies, open, says: sayNone(looked, studies.length), who: sayWho(said, name), more };
}

/** The same for the paper, as one text, or "". */
export function onPaper(visit, cards) {
  const { says, who, more } = sayStudies(visit, cards);
  return says ? together(says, who, ...more) : "";
}

/** "Jenkins and others, Physical Therapy, 2008" */
export const nameOf = ({ source, year }) => [source, year].filter(Boolean).join(", ");
/** Those of the studies behind some cards that have been withdrawn. */
export const withdrawnIn = (visit, cards) => studiesBehind(cards).filter(({ url }) => visit.saidOf(url)?.isWithdrawn);
/** What the paper says of a study that a question on it came from, once it has been withdrawn. */
export const sayGone = (study) => t`This study has been withdrawn: ${nameOf(study)}. Don't rely on it. Its question is not on this page.`;

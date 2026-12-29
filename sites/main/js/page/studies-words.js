// What CiteGuard, another team's website, has said about the studies behind some questions or behind one card. All of
// it is in our own words: of theirs we only read whether, how many and when (../../agents/withdrawn.js).

import { nameOf, studiesBehind } from "../../agents/studies.js";
import { el } from "../../ui/dom.js";
import { moment, t, together } from "../../ui/translate.js";

/** A study's name as a link to it. */
export const source = (one) =>
  el("a", { href: one.url, target: "_blank", rel: "noopener noreferrer", lang: "en" }, nameOf(one));

/** What stands on the studies: the questions on the paper, all of the visitor's questions, those that wait below it, too, or a card. */
const ON_PAPER = {
  none: (n) =>
    n === 1
      ? t`The study behind these questions has not been withdrawn.`
      : n === 2
        ? t`Neither of the ${n} studies behind these questions has been withdrawn.`
        : t`None of the ${n} studies behind these questions has been withdrawn.`,
  some: (looked, n) =>
    looked === 1
      ? t`${looked} of the ${n} studies behind these questions was looked up, and it has not been withdrawn.`
      : t`${looked} of the ${n} studies behind these questions were looked up, and none of them has been withdrawn.`,
};
export const QUESTIONS = {
  ask: (n) =>
    n === 1
      ? t`Has the study behind your questions been withdrawn?`
      : t`Has one of the ${n} studies behind your questions been withdrawn?`,
  none: (n) =>
    n === 1
      ? t`The study behind your questions has not been withdrawn.`
      : n === 2
        ? t`Neither of the ${n} studies behind your questions has been withdrawn.`
        : t`None of the ${n} studies behind your questions has been withdrawn.`,
  some: (looked, n) =>
    looked === 1
      ? t`${looked} of the ${n} studies behind your questions was looked up, and it has not been withdrawn.`
      : t`${looked} of the ${n} studies behind your questions were looked up, and none of them has been withdrawn.`,
};
/** Where only one line has room for all the cards of a desk. */
export const THESE = {
  none: (n) =>
    n === 1
      ? t`The study has not been withdrawn.`
      : n === 2
        ? t`Neither of the ${n} studies has been withdrawn.`
        : t`None of the ${n} studies has been withdrawn.`,
  some: (looked, n) =>
    looked === 1
      ? t`${looked} of the ${n} studies was looked up, and it has not been withdrawn.`
      : t`${looked} of the ${n} studies were looked up, and none of them has been withdrawn.`,
};
export const CARD = {
  ask: (n) =>
    n === 1 ? t`Has this study been withdrawn?` : t`Has one of the ${n} studies behind this card been withdrawn?`,
  none: (n) =>
    n === 1
      ? t`This study has not been withdrawn.`
      : n === 2
        ? t`Neither of the ${n} studies behind this card has been withdrawn.`
        : t`None of the ${n} studies behind this card has been withdrawn.`,
  some: (looked, n) =>
    looked === 1
      ? t`${looked} of the ${n} studies behind this card was looked up, and it has not been withdrawn.`
      : t`${looked} of the ${n} studies behind this card were looked up, and none of them has been withdrawn.`,
};

/** Who looked, and when. If that was on several days, the first of them counts. */
const sayWho = (said) =>
  t`CiteGuard, another team's website, looked on ${moment(new Date(Math.min(...said.map(({ at }) => at))), { day: "numeric", month: "long", year: "numeric" })}.`;

/** Works that a study cites and that have been withdrawn. Where that matters, our card says what it means. */
const sayCited = (study, { bad, works }) =>
  bad === 1
    ? t`${nameOf(study)}: one of the ${works} works that it cites has been withdrawn.`
    : t`${nameOf(study)}: ${bad} of the ${works} works that it cites have been withdrawn.`;

/** Half an answer has to look like one. */
function sayHalf(studies, all) {
  if (studies === 0) return "";
  return studies === all
    ? t`It could only look in one of two registers of research.`
    : t`For ${studies} of them it could only look in one of two registers of research.`;
}

/**
 * What is known about the studies behind some cards:
 *   studies      all of them, as studiesBehind() has them
 *   open         those that nobody has looked up yet, or that got no answer
 *   says         the main sentence: "None of the 3 studies behind your questions has been withdrawn." Null while nothing is known
 *   who, more    what goes with it, one sentence and a list of some
 *   citesBad     whether one of them cites a work that has been withdrawn
 * It is not made for cards with a withdrawn study behind them: see Visit.withdrawnBehind().
 *
 * :param words: what stands on the studies: ON_PAPER, QUESTIONS, THESE or CARD
 */
export function sayStudies(visit, cards, words = QUESTIONS) {
  const studies = studiesBehind(cards),
    open = studies.filter(({ url }) => !visit.saidOf(url)),
    looked = studies.filter(({ url }) => visit.saidOf(url));
  if (looked.length === 0) return { studies, open, says: null };
  const said = looked.map(({ url }) => visit.saidOf(url)),
    cited = looked.filter((_, i) => said[i].bad > 0);
  return {
    studies,
    open,
    says: open.length > 0 ? words.some(looked.length, studies.length) : words.none(studies.length),
    who: sayWho(said),
    more: [
      ...cited.map((study) => sayCited(study, visit.saidOf(study.url))),
      sayHalf(said.filter(({ isHalf }) => isHalf).length, looked.length),
    ].filter(Boolean),
    citesBad: cited.length > 0,
  };
}

/** The same for the paper, as one text, or "". */
export function onPaper(visit, cards) {
  const { says, who, more } = sayStudies(visit, cards, ON_PAPER);
  return says ? together(says, who, ...more) : "";
}

/** Who found out that these have been withdrawn. */
export const whoFound = (visit, studies) => sayWho(studies.map(({ url }) => visit.saidOf(url)));
/** What the paper says of a study that a question on it came from, once it has been withdrawn. */
export const sayGone = (study) =>
  t`This study has been withdrawn: ${nameOf(study)}. Don't rely on it. Its question is not on this page.`;

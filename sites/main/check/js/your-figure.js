// The figure that the reader saw last on the main page, counted again from NHS England's files alone. This tab
// knows it from there: the question, and whom the figure is about. None of that stands in the address, where the
// browser's history would keep it, and none of it leaves this page.

import { describeGroup, sayFigure } from "../../count/say.js";
import { memory } from "../../js/page/memory.js";
import { ENOUGH_PEOPLE } from "../../kit/lib/answer.js";
import { el, list, number } from "../../ui/dom.js";
import { countAlike } from "./records.js";
import { capital, theRegion } from "./words.js";

const figureOf = ({ people, can }) => (people > 0 ? sayFigure({ share: can / people }) : "nobody");

/** What the main page showed last: { question, about, match, people, can, leftOut }, or null for somebody who saw none. */
export function figureSeen(catalogue) {
  const seen = memory.shown;
  const question = catalogue.questions.find(({ id }) => id === seen?.question);
  return question ? { ...seen, question } : null;
}

/** Before anything is counted. */
export const sayBefore = (seen) => `You saw ${figureOf(seen)} for "${seen.question.name}". Is that right?`;

/**
 * Counts the same people again, in the same regions, and says what came out. If it is something else, it says that first.
 *
 * :param seen: what figureSeen returned
 * :param sums: what the files add up to for its question: { region id: [people in each square] }
 * :param blanked: the same for those people only whose sex NHS England has blanked out
 * :param regions: all regions, each { id, name }
 * :return: { head: [two short lines], words: [sentences] }
 */
export function countAgain(seen, { catalogue, sums, blanked, regions }) {
  const { question, about, match, leftOut } = seen;
  const count = (all, who) => countAlike(question, catalogue, Object.entries(all).filter(([id]) => !leftOut.includes(id)).map(([, counts]) => counts), who);
  const now = count(sums, match);
  const [figure, before] = [now, seen].map(figureOf);
  const isSame = now.people === seen.people && now.can === seen.can;

  const words = [];
  if (!isSame) words.push(`You saw ${before}: ${number(seen.can)} of ${number(seen.people)} people. So these files and our page don't agree.`);
  words.push(`These files have ${number(now.people)} ${whom(question, match)}. About six months later, ${number(now.can)} of them ${question.can}.`);
  words.push(...sayBlanked({ about, match, known: count(sums, about).people, blanked: count(blanked, { ...(match.sex ? match : about), sex: "?" }).people }));
  if (leftOut.length > 0) {
    const names = list(regions.filter(({ id }) => leftOut.includes(id)).map(({ name }) => theRegion(name)));
    words.push(`The figure you saw was counted without ${names}, and so is this one.`);
  }
  return { head: [`${capital(figure)},`, isSame ? "the same again." : figure === before ? "but not the same people." : `not ${before}.`], words };
}

const whom = (question, match) => (Object.keys(match).length > 0 ? describeGroup(question, { match }) : `people who had a new ${question.joint} and answered this question`);

/**
 * The people whom the files can't tell apart. Where too few share their age and sex, NHS England has to blank out
 * both. So they are missing in a figure about women, and a small group can become too small for a figure at all.
 *
 * :param known: how many people like the reader the files have
 * :param blanked: how many more would be like them, or not. Nobody but their hospitals knows
 */
function sayBlanked({ about: { sex, ...others }, match, known, blanked }) {
  if (!sex || blanked === 0) return [];
  const had = el("a", { href: "#blank" }, "had to blank out");
  if (match.sex) return [[`${number(blanked)} more started out the same, but NHS England `, had, " whether they are women or men, so only their hospitals could count them."]];

  const isNext = Object.keys(others).every((trait) => match[trait]); // otherwise the reader wanted a wider group
  if (!isNext || known >= ENOUGH_PEOPLE) return [];
  return [[`Only ${number(known)} of them are known to be ${sex === "woman" ? "women" : "men"}, too few for a fair figure: for ${number(blanked)} more, NHS England `, had, " which of the two they are, and only their hospitals know."]];
}

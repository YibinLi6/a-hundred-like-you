// The figure that the reader saw last on the main page, counted again from NHS England's files alone. This tab
// knows it from there: the question, and whom the figure is about. None of that stands in the address, where the
// browser's history would keep it, and none of it leaves this page.

import { describeGroup, sayFigure } from "../../count/say.js";
import { memory } from "../../js/page/memory.js";
import { ENOUGH_PEOPLE } from "../../kit/lib/answer.js";
import { el, list, number } from "../../ui/dom.js";
import { countAlike } from "./records.js";
import { capital, theRegion } from "./words.js";

/** From this share on, some are "nearly all". */
const NEARLY_ALL = 0.9;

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
  const count = (all, who) =>
    countAlike(
      question,
      catalogue,
      Object.entries(all)
        .filter(([id]) => !leftOut.includes(id))
        .map(([, counts]) => counts),
      who,
    );
  const now = count(sums, match);
  const [figure, before] = [now, seen].map(figureOf);
  const isSame = now.people === seen.people && now.can === seen.can;
  const counted = `${number(now.can)} of ${number(now.people)} ${whom(question, match)}`;

  const words = isSame
    ? [`That is ${counted}.`]
    : [
        `You saw ${number(seen.can)} of ${number(seen.people)} people. These files give ${counted}. So our page and these files don't agree.`,
      ];
  const others = { ...(match.sex ? match : about), sex: "?" };
  words.push(
    ...sayUnknown({
      about,
      match,
      known: count(sums, about).people,
      unknown: count(sums, others).people,
      blanked: count(blanked, others).people,
    }),
  );
  if (leftOut.length > 0) {
    const names = list(regions.filter(({ id }) => leftOut.includes(id)).map(({ name }) => theRegion(name)));
    words.push(`The figure you saw was counted without ${names}, and so is this one.`);
  }
  return {
    head: [
      `${capital(figure)},`,
      isSame ? "the same again." : figure === before ? "but not the same people." : `not ${before}.`,
    ],
    words,
  };
}

const whom = (question, match) =>
  Object.keys(match).length > 0
    ? describeGroup(question, { match })
    : `people who had a new ${question.joint} and answered this question`;

/**
 * The people of whom the files don't say whether they are women or men. Where too few share their age and sex, NHS
 * England has to blank out both. Of a few more nobody wrote it down. All of them are missing in a figure about women,
 * and a small group can become too small for a figure at all.
 *
 * :param known: how many people like the reader the files have
 * :param unknown: how many more would be like them, or not
 * :param blanked: of how many of those NHS England has blanked it out
 */
function sayUnknown({ about: { sex, ...others }, match, known, unknown, blanked }) {
  if (!sex || unknown === 0) return [];
  const part = blanked === unknown ? "all" : blanked >= NEARLY_ALL * unknown ? "nearly all" : number(blanked);
  const why = blanked > 0 && [
    ` For ${part} of them NHS England `,
    el("a", { href: "#blank" }, "had to blank it out"),
    ".",
  ];
  if (match.sex)
    return [
      [`${number(unknown)} more started out the same, but the files don't say whether they are women or men.`, why],
    ];

  const isNext = Object.keys(others).every((trait) => match[trait]); // otherwise the reader wanted a wider group
  if (!isNext || known >= ENOUGH_PEOPLE) return [];
  return [
    [
      `Only ${number(known)} of them are known to be ${sex === "woman" ? "women" : "men"}, too few for a fair figure. For ${number(unknown)} more, the files don't say whether they are women or men.`,
      why,
    ],
  ];
}

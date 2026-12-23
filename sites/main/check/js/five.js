// From five squares to the answer on the main page: the same people in one region and in all nine.

import { levelsOf } from "../../kit/lib/layout.js";
import { likelyRange, ofHundred } from "../../kit/lib/answer.js";
import { el, fill, number } from "../../ui/dom.js";

/** The person in our example: a woman with a disability who can't kneel now. */
const ALIKE = { now: "0", disability: "yes", sex: "woman" };

/**
 * :param table: the element for the squares
 * :param sure: the element that says how sure the two figures are
 * :param regionId: the region to show next to all nine
 */
export function five({ table, sure }, { question, layout, counts, regions }, regionId) {
  const region = regions.find(({ id }) => id === regionId);
  const isWhole = regions.every(({ ok }) => ok);
  const count = (cells) => {
    const levels = levelsOf(layout, cells, ALIKE);
    return {
      levels,
      people: levels.reduce((sum, people) => sum + people, 0),
      can: layout.counted.reduce((sum, level) => sum + levels[level], 0),
    };
  };
  const row = (name, { levels, people, can }) => el("div", { role: "row" },
    el("div", { role: "rowheader" }, name),
    levels.map((alike, level) => el("div", { role: "cell", class: layout.counted.includes(level) && "counts" }, number(alike))),
    el("div", { role: "cell", class: "answer" }, `${ofHundred(can / people)} of 100`));

  const one = region.ok && count(region.counts);
  const all = count(counts);
  const heads = ["Where", ...question.answers, "The answer"];
  fill(table, el("div", { role: "table", "aria-label": "Women with a disability who could not kneel before the operation, by what they could do afterwards" },
    el("div", { role: "row", class: "heads" }, heads.map((head, i) => el("div", { role: "columnheader" }, i % (heads.length - 1) === 0 ? el("span", { class: "ears" }, head) : head))),
    one && row(region.name, one),
    row(isWhole ? "All nine regions" : "The regions that can be reached", all)));
  if (one && isWhole) sure.textContent = `With one region it most likely lies between ${range(one)}, with all nine between ${range(all)}.`;
}

/** "11 and 18", rounded outwards as on the main page. */
function range({ can, people }) {
  const { low, high } = likelyRange(can, people);
  return `${Math.floor(low * 100)} and ${Math.ceil(high * 100)}`;
}

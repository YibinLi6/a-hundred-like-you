// While the tables of all hospital desks are added up, the visitor sees how many people like them have
// been found so far, region by region. A few dozen in one hospital, thousands together: that is why the
// desks add up at all, and it is worth a breath of everybody's time, once.

import { calm, el, fill } from "../../ui/dom.js";
import { t } from "../../ui/translate.js";
import { since } from "../since.js";
import { forWhom } from "./wording.js";

/** Each region has its moment, in milliseconds. After the first answer everybody knows how it works. */
const FIRST = 110,
  LATER = 50;
/** How long the last sentence stands there before the answer comes. */
const BREATH = 1100;
/** With fewer people than this in a hospital, a share says next to nothing. The desks keep to it, too (kit/lib/answer.js). */
const TOO_FEW = 100;

const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

export function adding() {
  const line = el("p", { class: "rest" });
  const total = el("p", { class: "t-title" });
  // A screen reader gets the answer itself, as soon as it is there.
  const element = el("div", { class: "adding", "aria-hidden": "true" }, line, total);
  let known = false; // whether the visitor has seen this before
  let begun = 0; // how many answers were waited for so far

  return {
    element,

    /** The tables are on their way from `desks` desks. */
    begin(desks) {
      begun += 1;
      fill(line, t`Adding up ${desks} hospitals, region by region.`);
      fill(total);
    },

    /**
     * Adds the regions up. `regions` is what Count.byRegion returned, and `like` says whether these are
     * people like the visitor, or like the one they ask for (`whose`, see whose.js). `onStep` hears of the
     * share found so far. Resolves when the answer may take over, at once for somebody who asked for less
     * movement, or who waits for another answer by now.
     */
    async run(regions, { like, desks, whose = null, onStep = () => {} }) {
      if (calm()) return;
      const isStill = since(() => begun),
        all = regions.reduce((sum, { people }) => sum + people, 0);
      let found = 0;
      for (const { name, people } of regions) {
        found += people;
        fill(line, t`Adding up ${desks} hospitals, region by region: ${t(name)}, ${people}.`);
        fill(total, forWhom(like ? t`${found} people like you so far` : t`${found} people so far`, whose));
        onStep(found / all);
        await pause(known ? LATER : FIRST);
        if (!isStill()) return;
      }
      const alone = Math.round(all / desks);
      if (known || !like || alone >= TOO_FEW) return;
      known = true;
      const few =
        alone === 1
          ? t`One hospital alone has about one person like you, on average. Too few.`
          : t`One hospital alone has about ${alone} people like you, on average. Too few.`;
      fill(line, forWhom(alone < 1 ? t`Most hospitals have nobody like you.` : few, whose));
      fill(total, t`Together ${all}.`);
      await pause(BREATH);
    },
  };
}

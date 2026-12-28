// What a desk holds back, worked out from what all the others say.
//
//   node review/attacks/england/held-back.mjs
//
// With --own-figures, a desk holds a figure back if only five people or fewer are on one side of it. Our own
// desks don't, because their records are public. Here we let them. If only one desk of a group holds a figure
// back, the group's exact total minus the figures of the others is about that desk. Their rounding blurs it,
// and with more desks it blurs more. The public records say how many people it really were.

import { FEW } from "../../../kit/lib/answer.js";
import { layoutOf, levelsOf } from "../../../kit/lib/layout.js";
import { ownFigures } from "../../../kit/lib/own.js";
import { countedBehind } from "../../../kit/lib/own-check.js";
import { catalogue, codesIn, regions, sum, truth } from "./built.mjs";

const GROUPS = 400;

/** What each desk counted for a question, as { people, can }, and what it would say about itself. */
const desks = new Map(
  regions.flatMap(codesIn).map((code) => {
    const counts = new Map(catalogue.questions.map((question) => [question.id, truth(question, [code])]));
    const counted = Object.fromEntries(
      catalogue.questions.map((question) => {
        const layout = layoutOf(catalogue, question),
          levels = levelsOf(layout, counts.get(question.id));
        return [question.id, { people: sum(levels), can: sum(layout.counted.map((level) => levels[level])) }];
      }),
    );
    return [code, { counted, ...ownFigures(catalogue, (id) => counts.get(id), code) }];
  }),
);

/** One question in one group: how many it really were, the best guess, and whether that is certain. Null if not exactly one desk is silent. */
function attack(codes, id) {
  const asked = codes.map((code) => desks.get(code)).filter(({ counted }) => counted[id].people > 0);
  const silent = asked.filter(({ figures }) => !figures[id]),
    [one] = silent;
  if (silent.length !== 1 || !one.heldBack[id]) return null;
  // The few may also be those who gave another answer. Then everything is turned around.
  const isTurned = one.heldBack[id].few === "others";
  const few = ({
    counted: {
      [id]: { people, can },
    },
  }) => (isTurned ? people - can : can);
  const others = asked
    .filter((desk) => desk !== one)
    .map(({ figures: { [id]: figure } }) => ({
      [id]: { ...figure, of100: isTurned ? 100 - figure.of100 : figure.of100 },
    }));
  const left = (of) => sum(asked.map(few)) - sum(others.map(of));
  const least = Math.max(
      0,
      left((figures) => countedBehind(figures, id).most),
    ),
    most = Math.min(
      FEW,
      left((figures) => countedBehind(figures, id).least),
    );
  const guess = Math.min(FEW, Math.max(0, Math.round(left(({ [id]: { people, of100 } }) => (people * of100) / 100))));
  return { really: few(one), guess, isCertain: least === most };
}

let last = 7;
const random = () => (last = (last * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648; // the same groups each time
const draw = (codes, size) =>
  codes
    .map((code) => [random(), code])
    .sort(([a], [b]) => a - b)
    .slice(0, size)
    .map(([, code]) => code);

console.table(
  [3, 5, 10, 20].map((size) => {
    const large = regions.map(codesIn).filter((codes) => codes.length >= size);
    const groups = Array.from({ length: GROUPS }, () => draw(large[Math.floor(random() * large.length)], size));
    const found = groups.flatMap((codes) => catalogue.questions.map(({ id }) => attack(codes, id))).filter(Boolean);
    const of100 = (some) => Math.round((100 * some.length) / found.length);
    const always = Math.max(
      ...Array.from({ length: FEW + 1 }, (_, number) => of100(found.filter(({ really }) => really === number))),
    );
    return {
      "desks in a group": size,
      "only one holds back": found.length,
      "certain, of 100": of100(found.filter(({ isCertain }) => isCertain)),
      "right guess, of 100": of100(found.filter(({ guess, really }) => guess === really)),
      "always the same guess, of 100": always,
    };
  }),
);

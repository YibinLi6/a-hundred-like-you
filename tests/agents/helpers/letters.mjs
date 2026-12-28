// The letters that our main page sends to one of its two desks: one message with a question for each goal, because
// one yes goes to a website once.

import assert from "node:assert/strict";
import { catalogue, load } from "./source.mjs";

const { Offers } = await load("sites/main/js/offers.js");
const { Words } = await load("shared/agents/words.js");
const { referencesIn } = await load("shared/guard/references.js");
const questions = new Map(catalogue.questions.map((one) => [one.id, one])),
  finder = new Words(catalogue);

/** What the page would send about these goals, or null. `told` are kinds of things from js/life.js. */
function letterOn(desk, ids, told = []) {
  const offers = new Offers({
    joint: questions.get(ids[0]).joint,
    goals: ids.map((question) => ({ question, state: "kept" })),
    question: ids[0],
    questions,
    finder,
  });
  offers.restore({ told: told.map((kind) => [kind, "…"]) });
  return offers.letter(desk, ids)?.request ?? null;
}

/**
 * Sends every letter about two goals to a desk, from our main page, and looks whether a card on each of them comes back.
 * `bridge` is what openBridge(desk) resolves to.
 */
export async function eachGoalHasACard(desk, { ask, cards, main }) {
  const isOn = new Map(cards.map(({ ref, goals }) => [ref, goals]));
  let sent = 0;
  for (const told of [[], ["alone"]]) {
    for (const joint of ["knee", "hip"]) {
      const ids = catalogue.questions
        .filter((one) => one.joint === joint && letterOn(desk, [one.id]))
        .map(({ id }) => id);
      for (const [i, first] of ids.entries()) {
        for (const second of ids.slice(i + 1)) {
          const letter = letterOn(desk, [first, second], told),
            { report } = await ask(letter, { from: main }),
            refs = referencesIn(report).map(({ ref }) => ref);
          for (const id of [first, second]) {
            // Two worries can have the same answer, and that card names no goal.
            if (questions.get(id).kind === "worry" || !letter.includes(letterOn(desk, [id]))) continue;
            assert.ok(
              refs.some((ref) => isOn.get(ref).includes(id)),
              `${letter}\nbrings nothing on ${id}: ${report}`,
            );
          }
          sent += 1;
        }
      }
    }
  }
  return sent;
}

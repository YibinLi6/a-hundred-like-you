// "Add noise": how much it hides, and what it costs. Try it with groups of different sizes.

import { calm, el, fill, number } from "../../../ui/dom.js";
import { ofHundred } from "../kit.js";
import { switchOf } from "../switch.js";
import { Blur } from "./blur.js";
import { rangeFor, worth } from "./range.js";

const GROUPS = [30, 100, 300, 1000, 3000];
const AMOUNTS = [0, 5, 10, 20];

/** :param facts: shared/catalogue/facts.json, with what noise did to our own data */
export function startNoise(part, facts) {
  const find = (name) => part.querySelector(`[data-${name}]`);
  const blur = new Blur(find("blur"), { still: calm() });
  let people = 100,
    noise = 5;

  find("people").append(
    switchOf({
      label: "People in the group",
      options: GROUPS.map((value) => ({ value, name: number(value) })),
      chosen: people,
      pick: (value) => {
        people = value;
        show();
      },
    }),
  );
  find("amount").append(
    switchOf({
      label: "Noise",
      options: AMOUNTS.map((value) => ({ value, name: value === 0 ? "None" : String(value) })),
      chosen: noise,
      pick: (value) => {
        noise = value;
        show();
      },
    }),
  );

  function show() {
    const range = rangeFor(people, noise),
      low = ofHundred(range.low),
      high = ofHundred(range.high),
      left = worth(people, noise);
    fill(find("range"), String(low), " ", el("small", {}, "to"), " ", String(high));
    fill(
      find("bands"),
      [`${low} could`, `${high - low} perhaps`, `${100 - high} could not`].map((words) => el("li", {}, words)),
    );
    find("hides").textContent =
      noise === 0
        ? "Totals are exact. Somebody who knows everyone else's answers can tell whether one person took part."
        : `Each square of the total is off by about ${noise} people. Somebody who knows everyone else's answers now guesses right ${facts[`noise-${noise}-guess`].text} times whether one person took part. A coin is right half the time.`;
    find("own").textContent =
      noise === 0
        ? "A clinic can show figures of its own only if all agree, because they tell something about the others."
        : `A clinic can show blurred figures of its own, too. For its patients it is then ${facts[`noise-${noise}-own-guess`].text} times.`;
    find("worth").textContent =
      noise === 0
        ? "The answer is as sharp as it can be."
        : left === 1
          ? "As good as a single answer without noise."
          : `As good as ${number(left)} answers without noise.`;
    blur.show(low, high);
  }
  show();
}

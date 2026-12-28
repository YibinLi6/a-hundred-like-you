// How to count our example in Excel, without any of our code. The formulas and what they give for
// each file come from the build, which reads them off the files themselves.

import { ofHundred } from "../../kit/lib/answer.js";
import { fill, list, number } from "../../ui/dom.js";
import { breakable } from "./words.js";

/** :param about: the "recipe" part of numbers.json */
export function recipe(section, about) {
  const find = (name) => section.querySelector(`[data-${name}]`);
  const total = (what) => about.files.reduce((sum, file) => sum + file[what], 0);
  for (const what of ["people", "can"]) {
    fill(find(`formula="${what}"`), breakable(about[what]));
    find(`gives="${what}"`).textContent =
      `It gives ${list(about.files.map((file) => `${number(file[what])} for ${file.year}`))}.`;
    find(`copy="${what}"`).addEventListener("click", ({ currentTarget }) =>
      copy(find(`formula="${what}"`), currentTarget, find("aloud")),
    );
  }
  find("twice").textContent = number(about.twice);
  find("together").textContent =
    `${number(total("can"))} of ${number(total("people"))} is ${ofHundred(total("can") / total("people"))} of 100, as on the main page.`;
}

/** Copies the formula. Where the browser forbids that, it is selected, ready to be copied by hand. */
async function copy(formula, button, aloud) {
  try {
    await navigator.clipboard.writeText(formula.textContent);
    button.textContent = "Copied";
  } catch {
    getSelection().selectAllChildren(formula);
    button.textContent = "Selected";
  }
  aloud.textContent = `${button.textContent}.`;
}
